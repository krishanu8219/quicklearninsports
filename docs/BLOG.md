# The blog and the automatic videos

## Videos: fully automatic
`.github/workflows/youtube.yml` runs on GitHub on the 1st and 16th of each month (about every 15 days). It runs
`scripts/youtube_sync.py`, which lists the channel, adds every new long video and Short to `_data/videos.json`, saves the
thumbnails, picks a Watch topic from the title, and publishes. No computer has to be on.

- Run it now: GitHub > Actions > New videos from YouTube > Run workflow.
- Wrong topic or title? Edit the entry in `_data/videos.json`. `"hide": true` takes a video off the site. The robot never changes old entries.
- To teach it new words, edit `TOPICS` in the script. Brands that need a "Partner" label are in `BRANDS`.

## Blog: podcasts only
Each post is one podcast episode, written from its captions. An episode is a talk of 8 minutes or more, in the playlists "Sports Interviews"
and "Sports Podcast" or anywhere else on the channel. Episodes with a story in `_stories/` are not written twice: the story shows on the
blog page when it has a `video_date` and a `category`.

New posts are written by a scheduled task in the Claude app on the site owner's Mac ("QLS blog: new podcasts"), on the 1st and 16th at 10:00,
after the video robot. It needs the app open and the Mac awake. If it was closed, the task runs when the app opens next.

### Steps for one post
On that Mac use `.venv/bin/python` instead of `python3`: it has the picture tool.
1. `python3 scripts/podcast.py queue` lists the episodes without a post, then long videos that may be one. Read the description of those first.
2. `python3 scripts/podcast.py fetch ID DIR` saves captions (`.txt`, with `[m:ss = seconds]` marks), details (`.desc`) and four
   pictures. Wait 30 seconds before the next episode. If YouTube answers 429 or asks for a sign-in, stop. Do not work around it.
   Then the site owner can open the video in their own browser, signed in, and use "Show transcript" under the description.
   No transcript there means the video has no captions: the team adds them in YouTube Studio first (Zy-0Xcwk4xY waits for this).
3. Read the whole transcript. `hi-orig` is what was said. An `en-orig` file next to it is a machine translation: a help, not a source.
4. Write `_blog/short-search-phrase.md` in the shape below.
5. `python3 scripts/podcast.py thumb ID` saves the video's own thumbnail. It is the picture of the post, on the card and at the top.
6. `python3 scripts/podcast.py check --captions DIR _blog/FILE.md` must say ok.
7. Read the post against the transcript once more: every quote, number, name and date.
8. Commit, push, wait for the Pages build, open the live page.

### Shape
Copy the top part of any file in `_blog/`. Category is one of: Pathways, Training, Indian football, Para sport, Mind, Other sports.
`who` says who is talking, for the filter on the blog page: one or more of players, coaches, scouts, founders, experts, as in `who: [coaches, founders]`,
or `who: [none]` if nothing fits. Go by the guest's `role`. Players covers athletes, scouts covers agents, founders covers officials, experts covers media.
Search needs nothing: it reads the whole post by itself.
Topic is a file name from `_watch/` without `.md`. `date` is the day of publishing, `video_date` the day of the video.

### Writing rules
- 500 to 950 words, four to seven `##` headings that say something. Two or three questions people really type into Google.
- One to three quotes as `>`. English quotes word for word. Hindi quotes are a faithful, short translation.
- After most sections: `[Watch at 12:40](https://www.youtube.com/watch?v=ID&t=760s)`.
- Plain English, short sentences. No hype, no long dashes, no exclamation marks, no emoji.
- Only what is in the episode. Say whose claim it is. Captions mishear names and numbers: check them in the description, or leave them out.
- Do not guess anyone's pronouns. Use the name or "they".
- Never say or hint that a named person, club, school or association broke a rule or a law, even if the guest does.
- No private details: health, family trouble, money deals, addresses. No medical promises.

### Do not publish on your own. Ask the team first when
- the guest is under 18, or the episode is mainly about a child
- the episode is mostly an accusation against someone
- the captions are too poor to be sure of the main facts
- it is about GESP (the team took it off the site)
