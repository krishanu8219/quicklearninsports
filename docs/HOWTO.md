# How to run the site

The site lives on GitHub Pages. Every save to `main` rebuilds it in about a minute.

## Publish a story (no developer needed)

1. Go to https://app.pagescms.org, sign in with GitHub and open `quicklearninsports`. The first time, the repo owner has to install the Pages CMS app on this repo and invite the team.
2. Stories → Add. Fill in the fields, write the story, press Save.
3. Keep titles under 6 words and paragraphs under 30. Use Quote for the big lines and drop in 3 to 6 photos.
4. Wait a minute, then check the homepage. The three newest stories show there.

Without Pages CMS: copy any file in `_stories/` on github.com, change it and commit.

## Change homepage text and stats

Edit `_data/settings.yml` (headline, intro, stats, Lost Heroes line, links). Journey cards are in `_data/journeys.yml`, gallery photos in `_data/gallery.yml`.

## Add a video to a topic

Watch topics → pick one → add its YouTube ID, title and kind. The picture comes from YouTube until a prepared thumbnail is added. `docs/channel-map.csv` lists all 1,105 videos by niche (29 Nov 2026).

## New videos and blog posts
New videos arrive by themselves on the 1st and 16th of each month. To fetch them today: GitHub > Actions > New videos from YouTube > Run workflow. The blog is for podcasts only. Everything about both is in [BLOG.md](BLOG.md).

## Donation details
The yellow block on the Support page reads `_data/support.yml` (Pages CMS: Donation details). Bank details, the 80G line and fundraisers stay hidden until you fill them in. Check every digit twice: it is where people send money.

## Write or update a guide

Watch topics → pick one → Written guide. Each step needs a title and a few short lines. Add the YouTube ID and the second it starts at, and the step gets a "Watch at 1:24" link. Set "Last checked" whenever you re-check fees, dates or prices. Recheck the trials guide at the start of each season (IKF fee and birth years, AIFF rules).

## Homepage and player cards

Edit `_data/players.yml`. Yellow cards are club players, white cards are para athletes.

- Each of the four first cards needs a name, position, shirt number, foot, level and six ratings from 1 to 99: Pace, Finish, Vision, Touch, Press, Engine. The big number is their average.
- The four yellow cards (The Winger, The Captain, The Playmaker, The Engine) are roles, not named players. Do not put a real name on one of them without the ratings the coaches gave that player.
- The Our Players page (`/players/`) is the `squad` list: real players with the coaches' own scores out of 5. `scores` are the four averages in the coaches' sheet (Physical, Technical, Tactical, Mental) and `overall` is the average of all 22 scores. When a coach changes the sheet, change these too.
- Never copy ID numbers, phone numbers, birth dates or parents' names from the sheet. This repository is public.
- Leave `ratings` out for a player who has not been assessed yet.
- For players under 18, get written consent from a parent for the photo, the name and the public ratings. A first name is enough. Keep the parents' written yes for everyone on Our Players, and take a card down if a parent asks.
- A new photo needs its background removed and saved as `assets/img/cut/<name>.webp`, with its size in `_data/images.json`.

All headlines are in `_data/next.yml` and read as one story from top to bottom, so change them together. City names and timestamps are there too. If you change the number of cities, change "Ten cities" too. The times come from the photo files.

Trials opens with a goal, then fades into the poster of three trialists (`c-six.webp`). The kick is 19 frames of the film `final.mp4` (33.0 to 33.75 s) plus two in-betweens, cut out and packed in `assets/img/cut/kick.webp`, 7 across and 3 down.

## Black and white, or colour

Upload photos in colour. The site opens in colour, and the B&W button in the header switches every photo and the film to black and white. The visitor's choice is remembered.

## Search on the blog

Nothing to do: search reads every post by itself (`blog/search.json`, `assets/js/blog.js`). Each post needs a Subject and "Who is talking" for the filters. A search can be shared as a link, for example `/blog/?q=trials&who=scouts`.

## Music

The first visit to the homepage opens with a question, "You won the toss": Full stadium (music) or Closed doors (no music). Browsers do not allow sound before a visitor's click, and the answer is that click, so the music starts right away. It is asked once; to see it again open `/?kickoff`. The words are in `_includes/toss.html`. Someone who arrives at a section link such as `/#trials` is not asked, and the music starts with their first tap. It stops when a video opens or the tab is hidden, and a visitor who turns it off is not played to again.

## Connect the forms

Done on 26 Dec 2026 with Resend: the visitor presses Send and the email arrives at contact@quicklearninsports.com. If the Worker does not answer, Send opens an email with everything filled in, and offers the Instagram DM as a backup.

### With Resend: the visitor presses Send and the email arrives

Resend sends the email. A small free Cloudflare Worker sits in between and keeps the Resend key secret. Never put the key in this repository.

1. resend.com: done on 26 Dec 2026. The domain is added and these records are in Squarespace (Domains > DNS settings): TXT `resend._domainkey`,
   CNAME `rsend`, CNAME `send`, TXT `_dmarc`. Leave them there, and leave the Google MX, `v=spf1` and `google._domainkey` records alone.
   Never turn on "Enable receiving" in Resend or add its MX record: the team's email would stop arriving in Google.
2. Resend key "Website forms": sending only, only from this domain. To replace it: Resend > API keys > Create API key with the same choices.
3. cloudflare.com, signed in as contact@quicklearninsports.com: the Worker is called `forms`. Its code is `docs/forms-resend-worker.js` on one line.
   To change it: edit that file, then Workers & Pages > forms > Edit code > paste > Deploy.
4. The key is the Worker's secret `RESEND_API_KEY` (forms > Settings > Variables and secrets).
5. The Worker's address is `form_endpoint` in `_config.yml`. After any change, send a test from the contact page.

If the Worker does not answer, the form falls back to opening an email.

### Or with a Google Sheet

1. Make a Google Sheet. Extensions → Apps Script. Paste `docs/forms-apps-script.gs`. It sends to `TEAM_EMAIL`, already set.
2. Deploy → New deployment → Web app. Execute as: Me. Access: Anyone.
3. Copy the web app URL into `form_endpoint` in `_config.yml`.

## Turn on analytics

Put the GA4 ID in `ga4_id` in `_config.yml`. Events already wired: `youtube_click`, `story_read`, `support_submit`, `contact_submit`, `teaser_play`, `film_play`, `podcast_play`, `journey_play`, `share`, `tone_change`.

## The domain

quicklearninsports.com has opened this site since 26 Dec 2026. The `CNAME` file and `url` in `_config.yml` must keep that name.
In Squarespace (Domains > DNS settings) the website records are: four A records and four AAAA records on `@` for GitHub Pages
(185.199.108.153, .109.153, .110.153, .111.153 and 2606:50c0:8000::153, 8001, 8002, 8003), and CNAME `www` to `krishanu8219.github.io`.
Do not add the "Squarespace Defaults" preset again: it would send visitors back to the Squarespace page.

## Add Hindi later

Make a `_stories_hi` collection with the same fields, and a `hi` copy of `_data/settings.yml`. Layouts need no change to their structure.
