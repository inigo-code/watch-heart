# Watch Heart's look: Poster and print

Step 4 and 5 of Story Heart's `design/finding-a-look.md`. Inigo's picks from `board.html` (2026-12-11):

> 1, 2, 3, 6, 7, 9, 10, 11, 12, 14, 17, 18, 19, 20, 21, 22, 25, 26, 27, 28, 29, 30, 32, 33, 35, 36

That is 26 of 36, from all four looks: Paper and print 6 of 9, Quiet dark 6 of 9, Loud colour blocks 7 of 9, Light
and soft 7 of 9. So the look is what the picks share, not one group.

## The picks, one line each

| # | What it is | Ground | Accent | Type | Picture | Mood |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Watch Diary concept: entries with your review and a score | white over a soft photo | none (ink button) | serif italic titles, big serif score | small posters in rows | literary |
| 2 | MUBI releases | cream paper | none | condensed caps printed on the stills | full-width stills, stacked | editorial |
| 3 | MUBI curated lists | cream paper | colour per tile | heavy caps | big tiles, some flat pink and blue | editorial, bold |
| 6 | Stories for Letterboxd styles | black | small red | serif and bold sans mixed | posters big, collage | editorial |
| 7 | Stories for Letterboxd quote card | black | none | big serif quote over the still | one big still | moody |
| 9 | Movie Journal | flat yellow block | yellow | big vertical caps | small posters | warm |
| 10 | Letterboxd home | slate dark | tiny green and orange | bold sans | poster rows | quiet |
| 11 | Letterboxd film page | slate dark | green stars | bold sans | backdrop leads | quiet |
| 12 | Letterboxd: Logged, Liked, Rated | dark | a colour per action | wide caps | big still | moody |
| 14 | Serializd review | dark teal | green stars | bold sans | big still leads | quiet |
| 17 | Overcast watchlist | warm brown-dark | soft orange and blue chips | big light sans | small posters | cosy |
| 18 | History movie player | sepia dark | one loud yellow | bold sans | big photo | cinematic |
| 19 | Cinema tickets | flat pink, orange, red, yellow screens | many | heavy sans, rotated | none | loud, playful |
| 20 | Cinema app | dark | one loud lime | bold sans | poster cards | bold |
| 21 | toubi | dark, beside a mint block | mint | bold rounded sans | big rounded posters | playful |
| 22 | IMDb watchlist | dark, on a yellow block | yellow | heavy condensed caps | poster grid | bold |
| 25 | Anime title page | hot pink | pink | huge condensed caps on the art | art fills the screen | loud |
| 26 | Moviebase title | warm dark | one loud orange | bold rounded sans, big numbers in rings | poster leads | bold |
| 27 | Mood app | cream | one coral red | big light caps | colourful cut-outs | playful |
| 28 | Letterboxd light | white on lilac | blue | bold sans | backdrop leads, rating bars | clean |
| 29 | Anime tracker | white | orange and red cards, sticker badges | bold sans | big poster | playful |
| 30 | Anime app | dark beside pink | one red | bold sans | one big poster in the middle | friendly |
| 32 | Movie matcher | white | black pills | bold sans | one big poster card | playful |
| 33 | Movie OS | dark | white pills | wide caps on the art | art leads | cinematic |
| 35 | FlickFocus shows | white, on a yellow block | green progress | bold sans | stills in rows | simple |
| 36 | Crunchyroll | dark, on cream | one loud orange | heavy sans, blackletter logo | art leads | bold |

## What they share (more than half, 14 or more of 26, becomes a rule)

| Trait | Count | Becomes |
| --- | --- | --- |
| Big, bold titles (heavy sans in sentence case 13, condensed or wide caps 7) | 20 | **Rule:** titles are big and bold. Sentence-case bold sans for pages; caps only when printed on a picture. |
| One big picture leads the screen (a still or poster, full width or near it) | 17 | **Rule:** every main screen opens with one big picture. |
| Dark ground | 16 (light 9, all colour 1) | **Rule:** dark stays the default; Paper (cream, light) stays a full look, not an afterthought. |
| One loud accent for what you press (yellow, orange, lime, mint, red), nothing else coloured | 15 | **Rule:** one loud colour, for the main action and your stars. |
| Pill buttons and chips | 15 | **Rule:** pills for buttons and chips. |
| Warm grounds (cream, sepia, brown-black, yellow, orange) | 13 | Option, nearly a rule: warm black and cream, never cool slate. |
| Flat bright colour blocks somewhere | 12 | **Signature:** one flat colour block per screen at most, for the moment that matters. |
| Rows of small posters with your words beside them | 8 | The Diary's and lists' layout. |
| Edge-to-edge stills with no card around them | 9 | How the big picture sits. |
| Serif for the person's own words (review, quote, journal) | 3 (all three such picks) | **Signature:** your reviews and notes are set in serif. |
| Numbers as the hero (rating bars, rings, big scores) | 5 | **Signature:** your ratings as bars; big numbers on Recap. |
| A colour or mark per action (Logged, Liked, Rated) | 3 | Option for the title page's action row. |
| Tickets, film strips, sprockets | 1 (19, as tickets only) | Not wanted as decoration any more. |

Mood across the picks: bold, but calm where you read. Four of them are loud (19, 22, 25, 27), most are dark and
quiet with one loud colour, and the paper ones are the ones you keep your own words in.

## The name

**Poster and print.** The pictures lead like posters, and what you write is kept like print: bold titles, warm
black or cream paper, one loud gold, your reviews in serif.

## What it breaks

Watch Heart has no `DESIGN.md` yet; its look is written in `PRODUCT.md` (Brand Commitments) and `HANDOFF.md`
(Rules to keep, "The look"). Poster and print breaks these:

| Now | In Poster and print |
| --- | --- |
| PRODUCT.md: "The cinema identity stays: tickets, the film-strip Diary, stories, gold accent, the logo." | Tickets and the film-strip Diary go as decoration. The gold, the logo and the stories stay. The cinema stays in the pictures and the printed titles, not in stubs and sprockets. |
| Bebas Neue for the wordmark, the tab pages' big titles and big numbers | Bebas only for titles printed on a picture (a poster's caps) and the wordmark. Page titles become Instrument Sans Bold in sentence case ("Your diary"); big numbers too. |
| Courier Prime on printed artefacts (Diary tickets, the stamp, stories and cards) | Courier goes. Your words (reviews, notes, quotes on story cards) are set in **Instrument Serif**, a new face (OFL) from the same family as Instrument Sans. |
| The Diary as ticket stubs, months as film strips (`Diary.tsx`, `TicketTear`) | The Diary is rows: date, small poster, title, stars, your line in serif. Each month opens with a big still of that month's best film, the month printed on it. |
| Home's This week as a film strip (`WeekStrip`), a movie night as a ticket (`MovieNightCard`) | This week is a plain row of seven days with posters. A movie night is a card with its poster and day. |
| LOGGED stamp on a ticket (`LoggedStamp`), empty pages as blank tickets (`EmptyScene`) | Logging slides your note out from under the poster (see motion). Empty pages show one big picture slot and one gold button. |
| Projector ground `#0B0A0D` (violet-black), cards `#16141A` | Warm black `#100E0C`, cards `#1B1815`. |
| Paper `#F3EDE1` with `#1A1714` ink | Kept, very close: cream `#F3EDE2`, ink `#16120E`. |
| Gold `#F2B84B` for the main action, stars and the current tab | Kept as the one loud colour, a touch warmer: `#F5B53D`. The accent choices (Velvet, Neon, Sakura and the rest) stay. |
| No coloured blocks; callouts are neutral cards | Still neutral, except one flat gold block per screen at most, for that screen's moment (Pick for me, This month). |
| Netflix-style Trending numerals (`numeral`, `numeralFill`) | Kept; they are a poster move. Set in Bebas outline as now. |

What stays as it is: the logo and icon, the tab structure (Home, Diary, Find, Watchlist, Recap) and Watch Heart's
own tab icons, Instrument Sans for everything you read and tap, sentence case, no glows, no page gradients, 48dp
targets, 4.5:1 contrast, haptics, reduced motion.

## Watch Heart's own six (section 5)

1. **The accent**, from the icon: the reel's gold, `#F5B53D` on warm black (a deeper `#8A5C00` on cream for text),
   and the heart's pink `#FF4D6D` for Liked only.
2. **The hero on Home**: what you're in the middle of. Up next fills the top of Home as a big still with the title
   printed on it, the next episode, how many are left, and one gold "Log S1 E9" button. With nothing in progress, it
   is the newest film you saved to watch.
3. **The material**: the cinema's poster and its printed programme. The pictures are posters, titles printed on
   them; your review is a programme note, a cream paper slip in serif tucked under the poster. It keeps Watch Heart
   in the cinema without tickets and film strips.
4. **Companion**: none (the mascot was removed on 2026-11-28 for a professional look).
5. **Signature motion** (both skipped with reduced motion):
   - *The note slides out*: when you log, the poster lifts a little and your programme note slides out from under
     it with the stars and the day, then settles. It replaces the LOGGED stamp.
   - *Your bar rises*: on the title page and Recap, the bar for the stars you just gave grows to its new height.
6. **The voice**: plain, warm, short, in sentence case. Home's first line is the evening greeting ("Good evening,
   Maya"); the hero says what's next ("Up next: S1 E9"); buttons say what happens ("Log S1 E9", "Pick for me").
   Titles printed on pictures are the only capitals.

## Type

| Role | Face | Size |
| --- | --- | --- |
| Page titles | Instrument Sans Bold, tight (-0.02em) | 30 |
| Titles printed on a picture | Bebas Neue | 40–56 |
| Section headings | Instrument Sans Bold | 20 |
| Body, buttons, chips | Instrument Sans 400–600 | 14–16 |
| Your words (review, note, quote) | Instrument Serif, italic for quotes | 17–22 |
| Big numbers | Instrument Sans Bold, tabular | 28–56 |

The screens in this look: `fresh/A.html` (and its picture `fresh/A.png`).
