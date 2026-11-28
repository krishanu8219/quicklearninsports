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

## Still placeholder in this draft

- Lesson counts, drill counts and "first trick in X min" numbers on the sport cards.
- The early-access form only shows a thank-you message. It isn't connected to anything yet.
- Social links in the footer point to `#`.
- Film credits: confirm the wording for Braj Sports Foundation and Bhadrankar.
