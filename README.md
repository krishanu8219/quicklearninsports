# QuickLearnInSports — landing page (first draft)

Static site, no build step: `index.html`, `styles.css`, `main.js`.

## Run it

```bash
node serve.mjs
```

Then open http://localhost:5180. `serve.mjs` is a tiny zero-dependency static server with HTTP Range support. Video looping and seeking need Range support, so opening `index.html` straight from disk is less reliable.

## Assets (all cut from `~/Downloads/final.mp4`)

| File | What | Size |
| --- | --- | --- |
| `assets/video/hero-loop-1600.mp4` | Muted hero loop, desktop (≥901px) | ~7.5 MB |
| `assets/video/hero-loop-960.mp4` | Muted hero loop, mobile | ~3.6 MB |
| `assets/video/film.mp4` | Full film with sound, opened by "Watch the film" | ~24 MB |
| `assets/audio/hero-music.m4a` | 16 s seamless music loop for the "Music" toggle | ~270 KB |
| `assets/img/hero-poster.jpg` | First frame of the loop, shown while the video loads | — |
| `assets/img/*.jpg` | Stills for the sport cards, lesson ticket, mosaic, join section | — |

The source is HEVC, which Firefox and some Chrome setups can't play, so everything is re-encoded to H.264.

### Hero loop cut points (seconds in `final.mp4`)

The loop skips the studio intro, the "QUICKLEARNINSPORTS PRESENTS" card, a black gap with glitch flashes (11.1–12.2s) and the end title cards:

- `4.06 → 5.78` elders in front of the blue shop shutters
- `7.51 → 11.06` sunset silhouette, galli juggling, boxing
- `12.22 → 39.50` ghats → ground → gallis → crew on the wall

To re-cut (e.g. after a new edit of the film):

```bash
ffmpeg -i final.mp4 -filter_complex "[0:v:0]trim=start=4.06:end=5.78,setpts=PTS-STARTPTS[e];[0:v:0]trim=start=7.51:end=11.06,setpts=PTS-STARTPTS[a];[0:v:0]trim=start=12.22:end=39.50,setpts=PTS-STARTPTS[b];[e][a][b]concat=n=3:v=1:a=0,scale=1600:-2,format=yuv420p[v]" -map "[v]" -c:v libx264 -preset slower -crf 28 -tune film -movflags +faststart -an assets/video/hero-loop-1600.mp4
```

### Music loop

The "Music" buttons (in the nav and the hero) play an 8-bar loop of the film's track. Music is off until a visitor clicks, and it pauses while the full film plays.

- The beat drops at **24.035 s**. The track is **120 BPM**, so 8 bars is exactly **16.000 s** (24.035 → 40.035).
- The seam is crossfaded over 0.1 s. The file starts 0.1 s after the drop and ends on the drop, so it loops with no gap.
- It's turned down 4.3 dB to about −16 LUFS.
- `main.js` plays it through the Web Audio API (sample-accurate looping, smooth fades), with a plain `<audio>` element as a fallback.

```bash
ffmpeg -i final.mp4 -filter_complex "[0:a:0]atrim=start=24.135:end=40.135,asetpts=PTS-STARTPTS[a1];[0:a:0]atrim=start=24.035:end=24.135,asetpts=PTS-STARTPTS[a2];[a1][a2]acrossfade=d=0.1:c1=tri:c2=tri,volume=-4.3dB" -c:a aac -b:a 128k -ar 48000 -movflags +faststart assets/audio/hero-music.m4a
```

## Still placeholder in this draft

- Lesson counts, drill counts and "first trick in X min" numbers on the sport cards.
- The early-access form only shows a thank-you message. It isn't connected to anything yet.
- Social links in the footer point to `#`.
- Film credits: confirm the wording for Braj Sports Foundation and Bhadrankar.
