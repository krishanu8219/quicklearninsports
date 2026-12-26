#!/usr/bin/env python3
"""Turns podcast episodes into blog posts. See docs/BLOG.md for the steps and the writing rules.

    python3 scripts/podcast.py queue               episodes with no story or post yet, newest first
    python3 scripts/podcast.py fetch ID DIR        captions, details and pictures of one episode into DIR
    python3 scripts/podcast.py cover ID PIC X Y W  cuts a 4:5 portrait (left, top, width) from a 1280x720 picture
    python3 scripts/podcast.py check [FILE ...]    checks posts; add --captions DIR to compare quotes too

Needs yt-dlp and pillow. YouTube limits caption downloads: fetch one episode at a time, wait 30 seconds
between two, and stop for the day if it answers 429. Do not try to get around it.
"""
import glob, io, json, os, re, shutil, subprocess, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAYLISTS = ["PL_ymZwnSkFZasQ9cF_17Sfbp02gyCwqBQ", "PL_ymZwnSkFZYR6iqxATdeTEfSR5HmYxIO"]
MIN = 480
SKIP = {
    "1G8p16a9Vjc",   # GESP: stays off the site
    "jXgHCLBmMYM", "fs9nYC4Wnww", "kU8K3tXpmLU",   # films, not conversations
}
CATS = ["Pathways", "Training", "Indian football", "Para sport", "Mind", "Other sports"]


def yt():
    return ["yt-dlp"] if shutil.which("yt-dlp") else [sys.executable, "-m", "yt_dlp"]


def front(path):
    t = open(path, encoding="utf8").read()
    m = re.match(r"---\n(.*?)\n---\n(.*)", t, re.S)
    return (m[1], m[2]) if m else ("", t)


def field(fm, k):
    m = re.search(rf'^{k}:\s*"?(.*?)"?\s*$', fm, re.M)
    return m[1] if m else ""


def queue():
    done = set(SKIP)
    for p in glob.glob(ROOT + "/_blog/*.md") + glob.glob(ROOT + "/_stories/*.md"):
        done.add(field(front(p)[0], "video"))
    seen = set()
    for pl in PLAYLISTS:
        r = subprocess.run(yt() + ["--flat-playlist", "--no-warnings", "--print", "%(id)s\t%(duration)s\t%(title)s",
                                   f"https://www.youtube.com/playlist?list={pl}"], capture_output=True, text=True, timeout=120)
        if r.returncode and not r.stdout:
            sys.exit("YouTube refused the list: " + r.stderr.strip()[-200:])
        for line in r.stdout.splitlines():
            i, d, t = line.split("\t", 2)
            if i in done or i in seen or d in ("NA", "") or float(d) < MIN:
                continue
            seen.add(i)
            print(i, f"{int(float(d))//60} min", t, sep=" | ")


def seconds(v):
    n = 0
    for p in v.split(":"):
        n = n * 60 + int(p)
    return n


def fetch(vid, out):
    os.makedirs(out, exist_ok=True)
    r = subprocess.run(yt() + ["--no-warnings", "--skip-download", "--write-auto-subs", "--write-subs", "--sub-langs", ".*-orig",
                               "--sub-format", "vtt", "--print", "%(id)s | %(upload_date)s | %(duration_string)s | %(title)s\n\n%(description)s",
                               "--no-simulate", "-o", os.path.join(out, "%(id)s.%(ext)s"), f"https://www.youtube.com/watch?v={vid}"],
                       capture_output=True, text=True, timeout=180)
    if r.returncode:
        sys.exit("YouTube said no: " + r.stderr.strip()[-300:])
    open(os.path.join(out, vid + ".desc"), "w", encoding="utf8").write(r.stdout)
    for f in sorted(glob.glob(os.path.join(out, vid + ".*.vtt"))):
        lines, last, cur = [], "", -99
        for block in re.split(r"\n\n+", open(f, encoding="utf8").read()):
            m = re.search(r"(\d+):(\d+):(\d+)\.\d+ --> ", block)
            if not m:
                continue
            s = int(m[1]) * 3600 + int(m[2]) * 60 + int(m[3])
            for ln in block.split("\n"):
                if "-->" in ln:
                    continue
                ln = re.sub(r"<[^>]+>", "", ln).replace("&gt;&gt;", ">>").replace("&nbsp;", " ").strip()
                if not ln or ln == last:
                    continue
                last = ln
                if s - cur >= 60:
                    lines.append(f"\n[{s//60}:{s%60:02d} = {s}] ")
                    cur = s
                lines.append(ln + " ")
        txt = "".join(lines).strip()
        name = f[:-4] + ".txt"
        open(name, "w", encoding="utf8").write(txt)
        print(name, len(txt.split()), "words")
    for n, u in (("thumb", "maxresdefault"), ("1", "maxres1"), ("2", "maxres2"), ("3", "maxres3")):
        try:
            open(os.path.join(out, f"{vid}-{n}.jpg"), "wb").write(
                urllib.request.urlopen(f"https://i.ytimg.com/vi/{vid}/{u}.jpg", timeout=30).read())
        except Exception as e:
            print("no picture", n, e)


def cover(vid, pic, x, y, w):
    from PIL import Image
    x, y, w = int(x), int(y), int(w)
    h = round(w * 1.25)
    im = Image.open(pic).convert("RGB")
    if x < 0 or y < 0 or x + w > im.width or y + h > im.height:
        sys.exit(f"box {x},{y} {w}x{h} does not fit in {im.size}")
    im = im.crop((x, y, x + w, y + h))
    d = os.path.join(ROOT, "assets", "img", "b")
    os.makedirs(d, exist_ok=True)
    for W in (400, 800):
        o = im.resize((W, W * 5 // 4), Image.LANCZOS)
        o.save(f"{d}/{vid}-{W}.jpg", quality=80, optimize=True, progressive=True)
        o.save(f"{d}/{vid}-{W}.webp", quality=76, method=6)
    p = os.path.join(ROOT, "_data", "images.json")
    data = json.load(open(p, encoding="utf8"))
    data["b/" + vid] = {"w": [400, 800], "ow": 800, "oh": 1000}
    if data.get("v/" + vid, {}).get("ow", 0) < 1280:   # the wide picture on the video player
        raw = urllib.request.urlopen(f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg", timeout=30).read()
        im = Image.open(io.BytesIO(raw)).convert("RGB")
        for W in (640, 1280):
            o = im.resize((W, W * 9 // 16), Image.LANCZOS)
            o.save(f"{ROOT}/assets/img/v/{vid}-{W}.jpg", quality=78, optimize=True, progressive=True)
            o.save(f"{ROOT}/assets/img/v/{vid}-{W}.webp", quality=74, method=6)
        data["v/" + vid] = {"w": [640, 1280], "ow": 1280, "oh": 720}
    json.dump(data, open(p, "w", encoding="utf8"), indent=1)
    print("saved b/" + vid)


def check(files, capdir):
    topics = {os.path.basename(p)[:-3] for p in glob.glob(ROOT + "/_watch/*.md")}
    images = json.load(open(ROOT + "/_data/images.json", encoding="utf8"))
    bad = 0
    for p in files:
        fm, body = front(p)
        e, vid = [], field(fm, "video")
        for k, lo, hi in (("title", 10, 70), ("seo_title", 10, 60), ("description", 70, 160), ("lead", 40, 320)):
            n = len(field(fm, k))
            if not lo <= n <= hi:
                e.append(f"{k} is {n} characters, wanted {lo} to {hi}")
        for k in ("date", "video_date", "length", "guest", "role", "video_title"):
            if not field(fm, k):
                e.append(k + " is missing")
        if field(fm, "category") not in CATS:
            e.append("unknown category")
        if field(fm, "topic") not in topics:
            e.append("topic is not a page in _watch/")
        if not re.fullmatch(r"[\w-]{11}", vid):
            e.append("video id is wrong")
        if "b/" + vid not in images:
            e.append("no cover: run podcast.py cover")
        words = len(body.split())
        if not 380 <= words <= 1100:
            e.append(f"{words} words, wanted 400 to 1100")
        for c, n in (("\u2014", "long dash"), ("\u2013", "short dash"), ("!", "exclamation mark")):
            if c in fm + re.sub(r"\]\([^)]*\)", "", body):
                e.append("contains a " + n)
        end = seconds(field(fm, "length") or "0")
        for lab, v, t in re.findall(r"\[Watch at ([\d:]+)\]\(https://www\.youtube\.com/watch\?v=([\w-]{11})&t=(\d+)s\)", body):
            if v != vid:
                e.append(f"link to another video: {v}")
            if seconds(lab) != int(t):
                e.append(f"link says {lab} but opens at {t}s")
            if int(t) >= end:
                e.append(f"{lab} is after the end of the video")
        quotes = re.findall(r"^> (.+)$", body, re.M)
        eng = glob.glob(os.path.join(capdir, vid + ".en*.txt")) if capdir else []
        for q in quotes:
            if not eng:
                continue
            words_ = re.findall(r"[a-z']+", q.lower())
            text = re.findall(r"[a-z']+", re.sub(r"\[[^\]]*\]", " ", open(eng[0], encoding="utf8").read().lower()))
            n = len(words_)
            best = max((sum(1 for w in words_ if w in set(text[i:i + n + 12])) / n for i in range(0, max(1, len(text) - n), 3)), default=0)
            if best < 0.85:
                e.append(f"quote matches the captions only {best:.0%}: {q[:70]}")
        print(("FAIL " if e else "ok   ") + os.path.basename(p), f"{words} words, {len(quotes)} quotes")
        for x in e:
            print("      -", x)
        bad += bool(e)
    sys.exit(1 if bad else 0)


a = sys.argv[1:]
if a[:1] == ["queue"]:
    queue()
elif a[:1] == ["fetch"] and len(a) == 3:
    fetch(a[1], a[2])
elif a[:1] == ["cover"] and len(a) == 6:
    cover(*a[1:])
elif a[:1] == ["check"]:
    rest, cap = a[1:], ""
    if "--captions" in rest:
        i = rest.index("--captions")
        cap = rest[i + 1]
        del rest[i:i + 2]
    check(rest or sorted(glob.glob(ROOT + "/_blog/*.md")), cap)
else:
    print(__doc__)
