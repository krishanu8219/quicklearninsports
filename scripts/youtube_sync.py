#!/usr/bin/env python3
"""Adds new videos from the QuickLearnInSports YouTube channel to the site.

Run by .github/workflows/youtube.yml on the 1st and 16th of each month. By hand:
    pip install yt-dlp pillow
    python3 scripts/youtube_sync.py            # --dry shows what it would add

What it does
  1. Lists the newest long videos and Shorts on the channel.
  2. Skips every video the site already knows (topic pages, docs/channel-map.csv, _data/videos.json).
  3. Cleans the title, picks a topic, saves the thumbnail, adds an entry to _data/videos.json.

It only ever adds entries. Change a title, topic or "hide": true in _data/videos.json and it stays changed.
"""
import csv, glob, html, io, json, os, re, shutil, subprocess, sys, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HANDLE = "https://www.youtube.com/@quicklearninsports"
CHANNEL = "UCKclt94fNtZ9g5XA84kQ6ZQ"
FEEDS = {"video": "UULF" + CHANNEL[2:], "short": "UUSH" + CHANNEL[2:]}
PODCASTS = ["PL_ymZwnSkFZasQ9cF_17Sfbp02gyCwqBQ",   # Sports Interviews
            "PL_ymZwnSkFZYR6iqxATdeTEfSR5HmYxIO"]   # Sports Podcast
PODCAST_MIN = 480                                    # seconds: shorter clips in those playlists are not episodes
SKIP = {"1G8p16a9Vjc"}                               # GESP: the team asked for it to stay off the site
BRANDS = r"caresmith|biofrost|hummel|disipin|daryse"  # paid or partner clips get a "Partner" label

# First match wins. Slugs are the file names in _watch/.
TOPICS = [
    ("football-trials-india", r"\btrials?\b|\bselect|\bscout"),
    ("2v2-football-challenge", r"\b[23]v[23]\b"),
    ("kudo-rugby-squash-india", r"\bkudo|\brugby|\bsquash"),
    ("para-sport-india", r"\bpara\b|paralymp|wheelchair|\bblind\b|disab"),
    ("football-challenges", r"challenge"),
    ("best-football-boots-india", r"\bboots?\b|\bshoes?\b|\bstuds?\b"),
    ("football-warm-up-and-injury-prevention", r"recover|injur|\bknee|\bankle|warm.?up|\bgym\b|stretch|cramp"),
    ("set-pieces-and-heading", r"\bheaders?\b|heading|free.?kick|penalt|\bcorners?\b"),
    ("how-to-defend-in-football", r"cent(re|er).?back|full.?back|how to defend|defending|\btackl|stop a|interception"),
    ("how-to-shoot-a-football", r"\bshot|shoot|finish|volley|finesse|knuckle|\bstrike\b"),
    ("football-first-touch", r"receiv|first touch|\btrap|ball control|\bcontrol\b"),
    ("winger-tips-and-crossing", r"winger|\bcross(es|ing)?\b"),
    ("striker-tips", r"striker|\bno\.? ?9\b"),
    ("midfielder-tips", r"midfield|\bcdm\b|\bcam\b|\bturns?\b|scanning"),
    ("football-passing-and-long-balls", r"\bpass|long ball"),
    ("football-dribbling-skills", r"dribbl|beat|elastico|step.?over|\bcut\b|\bskills?\b|nutmeg|\bfeint"),
    ("how-to-play-football-in-europe-from-india", r"europe|\bspain\b|germany|\bitaly\b|abroad"),
]

IMG = os.path.join(ROOT, "assets", "img", "v")
DATA = os.path.join(ROOT, "_data", "videos.json")
IMAGES = os.path.join(ROOT, "_data", "images.json")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (site sync)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def listing(url, end):
    """One page of a channel tab or playlist, newest first. Returns [] if YouTube says no: we do not insist."""
    cmd = ["yt-dlp"] if shutil.which("yt-dlp") else [sys.executable, "-m", "yt_dlp"]
    r = subprocess.run(cmd + ["--flat-playlist", "--no-warnings", "--playlist-end", str(end),
                        "--print", "%(id)s\t%(duration)s\t%(title)s", url], capture_output=True, text=True, timeout=120)
    out = []
    for line in r.stdout.splitlines():
        p = line.split("\t", 2)
        if len(p) == 3 and len(p[0]) == 11:
            out.append({"id": p[0], "sec": int(float(p[1])) if p[1] not in ("NA", "") else 0, "raw": p[2]})
    if not out:
        print("listing refused or empty:", url, (r.stderr or "").strip()[-160:])
    return out


def feed(playlist):
    """YouTube's public feed: the newest 15 entries, with dates."""
    ns = {"a": "http://www.w3.org/2005/Atom", "y": "http://www.youtube.com/xml/schemas/2015"}
    try:
        root = ET.fromstring(get(f"https://www.youtube.com/feeds/videos.xml?playlist_id={playlist}"))
    except Exception as e:
        print("feed failed:", playlist, e)
        return []
    return [{"id": e.find("y:videoId", ns).text, "date": e.find("a:published", ns).text[:10],
             "raw": e.find("a:title", ns).text, "sec": 0} for e in root.findall("a:entry", ns)]


def clean(t):
    t = html.unescape(t)
    t = re.sub(r"#\w+", " ", t)
    t = re.sub("[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D\U000E0000-\U000E007F]", " ", t)
    t = re.sub(r"\s*[|\u2013\u2014]\s*(quick ?learn ?in ?sports( podcast)?|podcast|shorts)\s*(?=$|\|)", "", t, flags=re.I)
    t = re.sub(r"([!?.])\1+", r"\1", t)
    t = re.sub(r"\s+([?!.,])", r"\1", t)
    t = re.sub(r"\s*\|\s*", " / ", t)
    t = re.sub(r"\s+", " ", t).replace("FIFA- L", "FIFA-L").strip(" |/-:!")
    return t


def topic(title):
    for slug, pat in TOPICS:
        if re.search(pat, title, re.I):
            return slug
    return ""


def clock(s):
    return f"{s//3600}:{s%3600//60:02d}:{s%60:02d}" if s >= 3600 else f"{s//60}:{s%60:02d}"


def known():
    ids = set(SKIP)
    with open(os.path.join(ROOT, "docs", "channel-map.csv"), encoding="utf8") as f:
        ids |= {r["url"][-11:] for r in csv.DictReader(f)}
    for p in glob.glob(os.path.join(ROOT, "_watch", "*.md")):
        ids |= set(re.findall(r'id: "?([\w-]{11})"?', open(p, encoding="utf8").read()))
    return ids


def thumb(vid, short):
    """Saves the thumbnail as webp and jpg. Returns the images.json entry, or None."""
    from PIL import Image
    names = ["oardefault", "maxresdefault", "hqdefault"] if short else ["maxresdefault", "sddefault", "hqdefault"]
    for n in names:
        try:
            im = Image.open(io.BytesIO(get(f"https://i.ytimg.com/vi/{vid}/{n}.jpg"))).convert("RGB")
        except Exception:
            continue
        if im.width < 200:
            continue
        w, h = im.size
        r = 9 / 16 if short else 16 / 9
        if w / h > r:
            nw = round(h * r); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        elif w / h < r:
            nh = round(w / r); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
        W = 480 if short else 640
        H = round(W / r)
        im = im.resize((W, H), Image.LANCZOS)
        im.save(os.path.join(IMG, f"{vid}-{W}.jpg"), quality=78, optimize=True, progressive=True)
        im.save(os.path.join(IMG, f"{vid}-{W}.webp"), quality=74, method=6)
        return {"w": [W], "ow": W, "oh": H}
    return None


def main():
    dry = "--dry" in sys.argv
    have = json.load(open(DATA, encoding="utf8")) if os.path.exists(DATA) else []
    seen = known() | {v["id"] for v in have}
    new, failed = [], 0
    pods = set()
    for p in PODCASTS:
        pods |= {v["id"] for v in listing(f"https://www.youtube.com/playlist?list={p}", 60)}
    for kind, tab, end in (("video", "videos", 40), ("short", "shorts", 60)):
        fd = feed(FEEDS[kind])
        ls = listing(f"{HANDLE}/{tab}", end)
        if not fd and not ls:
            failed += 1
            continue
        dates = {v["id"]: v["date"] for v in fd}
        rows = ls or fd
        rows += [v for v in fd if v["id"] not in {r["id"] for r in rows}]
        for v in rows:
            if v["id"] in seen:
                continue
            seen.add(v["id"])
            title = clean(v["raw"])
            e = {"id": v["id"], "title": title, "kind": kind, "date": dates.get(v["id"], ""), "topic": topic(title)}
            if v["sec"] and kind == "video":
                e["length"] = clock(v["sec"])
            if kind == "video" and (v["id"] in pods or re.search("podcast|interview|conversation", v["raw"], re.I)) and (v["sec"] >= PODCAST_MIN or not v["sec"]):
                e["podcast"] = True
                e["topic"] = "indian-sports-podcast"
            if re.search(BRANDS, v["raw"], re.I):
                e["partner"] = True
            new.append(e)
    if failed == 2:
        sys.exit("YouTube gave no list at all. Nothing changed.")
    for e in new:
        print(("  + " if dry else "added "), e["kind"], e["id"], e.get("date") or "no date", "|", e["title"], "|", e["topic"] or "-",
              "| podcast" if e.get("podcast") else "", "| partner" if e.get("partner") else "")
    print(len(new), "new")
    if dry or not new:
        return
    images = json.load(open(IMAGES, encoding="utf8"))
    todo = [e for e in new if "v/" + e["id"] not in images]
    with ThreadPoolExecutor(4) as ex:
        for e, m in zip(todo, ex.map(lambda e: thumb(e["id"], e["kind"] == "short"), todo)):
            if m:
                images["v/" + e["id"]] = m
    json.dump(images, open(IMAGES, "w", encoding="utf8"), indent=1)
    json.dump(new + have, open(DATA, "w", encoding="utf8"), indent=1, ensure_ascii=False)


main()
