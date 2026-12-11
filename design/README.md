# Watch Heart: finding its look (December 2026)

Following Story Heart's `design/finding-a-look.md`, step by step.

## The problem, in one line

Watch Heart looks like the cinema itself (gold on black, marquee capitals, ticket stubs and film strips), which is what
the whole film-app field already wears, so it reads as one more dark movie app rather than as a diary of your own.

(Claude's draft, 2026-12-10. Inigo: correct it in your own words if it's off; every round is checked against it.)

## Step 1 and 2: gathered and narrowed

| Source | What | Used |
| --- | --- | --- |
| Dribbble | 14 searches (movie tracker, TV show tracker, watchlist, anime app and tracker, streaming, movie review, cinema, movie app, Letterboxd, film diary, movie journal, Netflix redesign): about 450 shots listed | 136 on-topic shots saved and looked at |
| Google Play | 24 searches; 28 shipped apps' listings (Letterboxd, MUBI, Serializd, TV Time, Trakt, Showly, Moviebase, Hobi, Simkl, IMDb, JustWatch, Crunchyroll, MyAnimeList, Netflix, JioHotstar, Prime Video, Plex and others) | 4 screenshots each, 112 |
| Uizze | Film, TV, anime and streaming queries | 4 (JustWatch, Netflix, Disney+, iQIYI); its other answers were off-topic |
| Mobbin | Not connected in this session | none |
| Threads | Needs Inigo's own sign-in | none |
| awesome-design-md | Spotify, PlayStation, Nintendo, The Verge, Wired, RunwayML, Apple | kept for writing `DESIGN.md` later |

What the field wears: almost everything is dark with posters and one bright accent (gold, red, purple, teal), which is
where Watch Heart sits now. The few that stand apart: paper and print (MUBI, Stories for Letterboxd, a "Watch Diary"
concept), quiet data-rich dark (Letterboxd, Serializd), flat loud colour (IMDb, TV Time, Anime.com) and light, soft
layouts.

The board: 36, numbered straight through, in four looks of nine: 1–9 Paper and print, 10–18 Quiet dark, 19–27 Loud
colour blocks, 28–36 Light and soft.

## Files

| What | Where |
| --- | --- |
| The numbered board | `board.html` (open it in the Browser pane: `file:///C:/Users/Inigo/Desktop/Projects/Heart%20Apps/Watch%20Heart/design/board.html`), `board.png` (not in git) |
| Builds the board | `make_board.py` (`python -I design/make_board.py`) |
| Inigo's picks, the traits table, the look's name (Poster and print), what it breaks, the six decisions | `look.md` |
| Watch Heart's screens in the look | `fresh/A.html` (open: `file:///C:/Users/Inigo/Desktop/Projects/Heart%20Apps/Watch%20Heart/design/fresh/A.html`), `fresh/A.png`; built by `python -I design/fresh/make_A.py` with `fresh/A.css`, the app's own fonts and icons, and posters cut from `store/make/screens` into `fresh/art/` |
| Every reference gathered, with its source | `references/references.json`, `references/dribbble.tsv`, `references/play-shots.json`, `references/play-search.json` (Play search results with icons, for the icon step) |
| The pictures (other designers' work, reference only, not in git) | `references/img/`, downloaded again by `python -I design/references/fetch.py` |
