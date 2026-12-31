# QuickLearnInSports website

Live: https://quicklearninsports.com/ (the old https://krishanu8219.github.io/quicklearninsports/ forwards there)

Black-and-white site built from the team's Developer Brief (29 Nov 2026). Jekyll, built by GitHub Pages on every push to `main`. No build step, no dependencies. Team guide: [docs/HOWTO.md](docs/HOWTO.md).

| Where | What |
| --- | --- |
| `index.html`, `_data/next.yml`, `_data/players.yml`, `assets/js/ball.js`, `next.js`, `assets/css/next.css` | Home: opens on the film, which closes into a 3D football; a player from the film volleys it into a 3D goal; the ball then follows one path to the end of the page; player cards. `next` is only its working name. |
| `players/`, `_data/players.yml`, `assets/css/cards.css`, `assets/js/cards.js` | Our Players: real players, scored out of 5 by their coaches. The homepage cards use the same files. |
| `_stories/`, `_athletes/`, `_services/` | Content the team edits |
| `_watch/` | Topic pages for search, built from the YouTube channel. Answers come from the channel's own videos |
| `_blog/`, `blog/` | Podcast episodes written as articles. Rules and steps: [docs/BLOG.md](docs/BLOG.md) |
| `_data/videos.json`, `scripts/`, `.github/workflows/youtube.yml` | New videos, added from YouTube on the 1st and 16th of each month |
| `_data/support.yml` | Donation block on the Support page (Braj Sports Foundation) |
| `docs/channel-map.csv` | Every channel video by niche, with views on 29 Nov 2026 |
| `_data/settings.yml`, `journeys.yml`, `gallery.yml` | Homepage text, stats, cards, photos |
| `_data/images.json` | Sizes of the prepared images (`_includes/pic.html` uses it) |
| `assets/css/site.css`, `assets/js/site.js` | All styles and behaviour |
| `.pages.yml` | Pages CMS set-up |

## The old homepage

Replaced on 24 Dec 2026. It is saved under the git tag `homepage-nov-2026`. `/next/`, the preview link, now forwards to the homepage. The old homepage's Next Gen, Beyond Limits and Journey blocks in `_data/settings.yml` and `_data/journeys.yml` are no longer shown there.

## How the football moves

`assets/js/next.js` keeps one ball with one orientation for the whole homepage. Each scene asks for a spin (`spinTo`, radians a second) and the ball eases towards it; `cap` limits rolling to 4. The scenes follow the scroll exactly, down and up, on every device; the browser already smooths a wheel or a finger, so nothing is smoothed twice. To change how long a scene lasts, change its height in `assets/css/next.css` (`.k-open`, `.k-say`, `.k-city`, `.k-goal`, and the `1.35` in `.k-track`).

Keep it smooth:

- The two canvases are part of the page (`.k-rail`), never `position: fixed` and moved by script. A phone scrolls the page and runs the script separately, so a fixed ball shakes against everything around it.
- Pinned scenes are `100vh`, which on a phone never changes. `--bar` is the part the address bar can cover: anything a visitor must read or tap stays above it.
- No scene has a clock of its own. The shot at the goal follows the scroll too, so the same place on the page is the same picture in both directions.
- The ball stays at the edge and crosses the page only where it must. Faster than about one and a half screens of ball for one screen of scroll feels rushed.
- Nothing is drawn while nothing moves (`idle`).
- `/?plain` shows the page without the 3D ball. If a phone is smooth there and rough on `/`, the ball is too heavy for it.

Positions are measured in `survey` and `measure`, never inside a frame, and `warm` draws every scene once after loading. The drawing has a pixel budget and drops resolution by itself on a slow device.

## Media

Photos are stored in colour and toned to black and white in CSS (`--tone`). The film has a cut for each mode, from `final.mp4` (Lafangey Parindey):

| File | Size |
| --- | --- |
| `assets/video/hero-1080.mp4` / `.webm` | 14 s, 1920x1080, 4.9 MB each |
| `assets/video/hero-720.mp4` / `.webm` | 14 s, 720x1280, 3.0 / 2.2 MB |
| `assets/video/hero-colour-1080.mp4` / `-720.mp4` | Colour cut, the one the site opens with, 4.9 / 3.1 MB. The other cuts load only in B&W mode |
| `assets/audio/hero-music.m4a` | 16 s loop for the Music button |

Hero cuts, in seconds of `final.mp4`: 24.16-25.66, 9.96-11.06, 30.84-31.36, 31.45-32.10, 33.03-33.75, 9.32-9.74, 8.92-9.24, 7.55-8.85, 17.10-18.66, 4.10-5.50, 33.84-34.68, 34.90-36.90, 37.50-39.40. Black-and-white grade: `hue=s=0,curves=all='0/0 0.1/0.065 0.5/0.57 0.82/0.94 1/1'`.

Story covers, athlete photos and Journey photos are stills from the channel's own YouTube videos. Replace them with originals when they arrive.

## Waiting on the team

- Player cards: names, positions and ratings from the coaches, and parents' consent for public ratings of players under 18.
- Check the city list and the places in `_data/next.yml`. The photo files have no location.
- Photos from the Drive folder "QUICKLEARNINSPORTS - WEBSITE" (Dec 2026): Krishanu confirmed on 21 Dec 2026 that consent is in place. Ask again for any new photo of a child.
- Original photos for the stories (still 720p video frames), 3 to 6 per story.
- GA4 ID, domain.
- Lost Heroes teaser link and release date, if a new film is coming. The section currently plays the 2022 documentary.
- Episode numbers (now in site order), services copy and selected work.
