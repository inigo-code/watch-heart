---
name: Watch Heart
description: A diary for films, series and anime. "Poster and print": the pictures lead like posters, with their titles printed on them; what you write is kept like print, on a cream programme note. Warm black or cream paper, one loud gold from the icon's reel.
colors:
  # Projector (dark, the default)
  bg: "#100E0C"
  card: "#1B1815"
  elevated: "#25211D"
  text: "#F4EEE4"
  text-muted: "#A69C90"
  border: "#2E2924"
  accent: "#F5B53D"
  on-accent: "#1A1206"
  accent-soft: "#3A2C10"
  like: "#FF4D6D"
  danger: "#FF6464"
  paper: "#F3EDE2"
  paper-ink: "#2A2118"
  paper-muted: "#6B5D4D"
  paper-star: "#8A5C00"
  # Paper (light)
  paper-bg: "#F3EDE2"
  paper-card: "#FBF7F0"
  paper-text: "#16120E"
  paper-text-muted: "#6B6156"
  paper-border: "#DDD3C3"
  paper-accent: "#8A5C00"
  paper-on-accent: "#FFFFFF"
  paper-like: "#E0314B"
typography:
  poster: "Bebas Neue: titles printed on a picture, the wordmark, story cards"
  heading: "Instrument Sans Bold, 30/36, -0.6 tracking: page titles, sentence case"
  section: "Instrument Sans SemiBold 17: section heads"
  body: "Instrument Sans 400-600, 13-17"
  number: "Instrument Sans Bold, tabular: stats, scores, counts"
  note: "Instrument Serif (and Italic): your own words, reviews, notes, quotes"
  ticket: "Courier Prime: only on parts not yet redrawn (Diary tickets, story cards)"
---

# Design System: Watch Heart

Found the Heart Apps way (`design/README.md`, `design/look.md`): Inigo picked 26 of a numbered board of 36 real
designs on 2026-12-11, from all four groups. This file is the system that came out of it. The screens drawn in it are
`design/fresh/A.html`.

## Overview

**Poster and print.** Watch Heart is a cinema you keep: the pictures lead every screen like posters, the title
printed on them in poster capitals; what you write is kept like print, set in a serif on a cream programme note. Dark
warm black by default (Projector), cream paper by choice (Paper), both full looks. One loud colour, the gold of the
icon's reel, for what you press and your stars. The heart's pink is for Liked only.

What changed from the cinema look before it: the marquee capitals left the page titles (they're on pictures now),
and tickets and film strips are being retired as decoration, screen by screen. The gold, the logo, the stories and
the tab structure stay.

## Colors

### Primary
- **Gold** `#F5B53D` on warm black, `#8A5C00` on cream (it reads at 4.5:1 there). The main action of a screen, your
  stars, the tab you're on, today in the week. The accent choices in Settings (Marquee, Velvet, Neon, Sakura, Noir,
  and the perks Emerald, Platinum) replace it.

### Secondary
- **Like pink** `#FF4D6D` (`#E0314B` on cream): the heart, and nothing else.

### Neutral
- Warm black `#100E0C`, cards `#1B1815`, raised `#25211D`, lines `#2E2924`, text `#F4EEE4`, muted `#A69C90`.
- Cream `#F3EDE2`, cards `#FBF7F0`, lines `#DDD3C3`, ink `#16120E`, muted `#6B6156`.
- The programme note is always cream (`paper`), with its own ink, in both looks.

### Named Rules
- **One gold per screen.** One gold button at most. When the hero carries the gold button, every other button on the
  screen is plain (card ground, a line, text colour). A selected chip is the page's ink, never gold.
- **Warm, never slate.** No cool greys, no violet-black. Grounds are warm black or cream.
- **One flat gold block, at most,** for the screen's moment (Pick for me on the Watchlist). Never two.

## Typography

### Hierarchy
| Role | Face | Size |
| --- | --- | --- |
| Page title | Instrument Sans Bold, sentence case (`pageTitle`) | 30 |
| Title printed on a picture | Bebas Neue, capitals (`fonts.poster`) | 40-56 |
| Section head | Instrument Sans SemiBold (`SectionLabel`) | 17 |
| Body, buttons, chips | Instrument Sans 400-700 | 13-17 |
| Big numbers | Instrument Sans Bold, tabular (`bigNumber`) | 20-40 |
| Your words | Instrument Serif, Italic for quotes (`fonts.note`, `fonts.noteItalic`) | 17-22 |

### Named Rules
- **Capitals only on pictures.** Bebas sets a title printed on a still or poster, the wordmark and story cards. Page
  titles, buttons and labels are sentence case.
- **Serif is for your words.** Reviews, notes and quotes. Never for labels, dates or interface text: at small sizes it
  is too thin (found in the build: Courier labels switched to serif read worse, so they were put back).
- **Courier until redrawn.** `fonts.ticket` stays Courier Prime on the parts that haven't been redrawn yet; each one
  moves to Sans or Serif when its screen is, never by a blanket swap.

## Layout

- 16dp page margin; the hero picture runs edge to edge (it cancels the margin).
- Each main screen opens with one big picture: Home's Up next, the title page's backdrop, Episodes' still.
- Sections 32dp apart on Home; a section head, then its row.

## Elevation & Depth

- Flat. Cards sit on a 1dp line, not a shadow. The programme note is the one thing with a soft shadow, a paper slip
  on the table.
- Text over pictures sits on a dark fade at the foot of the picture (0.88 at the bottom), never a see-through bar.

## Shapes

- Buttons and chips are pills (height 48-52, radius half). Cards 12-18. Posters 4-10. The note has a 4dp top and 14dp
  bottom radius with a gold top edge.

## Components

### Hero (signature)
Home's top: the show you're in the middle of. Its still edge to edge, 250dp tall, a gold "Up next: S1 E10" tag and the
title in poster capitals on it; under it a 6dp progress bar, "9 of 38 episodes" and "29 to go", and one gold "Log S1
E10" button (hold it to choose the day). Tapping the picture opens Episodes. "Up next" with "All" heads it. With
nothing in progress there's no hero and This week's Log button is the gold one (`UpNextHero`).

### This week
Seven days in a plain row: the day name, a poster frame (2:3, radius 6); today ringed in gold with a + when empty;
future days dimmed. A day with several titles shows a count and opens a tray. Then "Log what you watched": gold when
there's no hero, plain when there is (`WeekStrip`).

### Programme note (signature, to build)
Your words on cream paper: a small label (the day), your stars in deep gold, your review in Instrument Serif 21. On
the title page under the actions, in Log as the note field, and sliding out from under the poster when you log.

### Buttons
Gold pill for the screen's main action; plain pill (card ground, 1dp line, text colour) for the rest; round 52dp
discs for icon actions. 48dp touch targets always.

### Chips and segments
Pills on card ground with a line; selected is the page's ink with the ground's colour as text.

### Navigation
Five tabs with Watch Heart's own icons (Home, Diary, Find, Watchlist, Recap); the tab you're on in gold.

### Motion
- **The note slides out** (to build): when you log, the poster lifts a little and your note slides out from under it
  with the stars and the day. Replaces the LOGGED stamp.
- **Your bar rises** (to build): on the title page and Recap, the bar for the stars you just gave grows.
- Rise on lists, Tap scale on press, haptics as now. Everything respects reduced motion.

## Do's and Don'ts

### Do:
- Let the picture lead; print the title on it.
- Keep one gold per screen.
- Set your own words in serif on the cream note.
- Check every changed screen before and after, Projector and Paper, 100% and 200% text, and keep everything it had.

### Don't:
- Don't add tickets, film strips or sprockets as decoration on screens being redrawn.
- Don't use the serif for labels, or capitals for page titles.
- Don't put text on a see-through bar, or use glows, gradient text, emoji labels or purple.
- Don't show technical errors; use `shownError`.

## Built so far (2026-12-12)

Tokens (`src/lib/theme.ts`: warm black, cream, gold `#F5B53D`, `paper*`, `fonts.poster/heading/number/note`,
`pageTitle`, `bigNumber`), Instrument Serif loaded, page titles in sentence-case bold sans (Diary, Find, Watchlist,
Recap, set-up), big numbers in bold sans (Diary, Recap, profile, friend, lists, Episodes, Log, ratings, scores), Home's
Up next hero and plain This week, the Diary as rows under a month band (`DiaryRow`, `MonthBand`), the title page's
programme note (`ProgrammeNote`: your newest review on cream above the viewing rows), the Log flourish (`LoggedStamp`:
the poster lifts and your note slides out from under it), the Watchlist's Pick for me as the screen's one gold block,
Episodes led by the show's still with its title in poster capitals, reviews in the serif (entry, friend, friend's
entry, friends on a title; italic runs use the serif's italic), empty pages as one dashed poster slot with the tab's
icon and one gold button (`EmptyScene`), the entry page's viewing as a plain card (the day as a big number beside
what you noted, sentence case, no typewriter), and Recap's titles as a poster row "In the order you watched" with the
day under each and the busiest day ringed in gold (`RecapReel`, no black strip or sprockets). Stage 5: a planned
watch is a plain card with its day as a big number (`MovieNightCard`), About's header card lost its sprocket edges,
and story cards set labels in bold sans capitals and your words in the serif (`CARD_TYPE.body`/`quote`); the month's
story layouts are Posters and List (stored values `strip` and `tickets` kept), the memory is a cream-bordered print,
and a card's foot is a hairline with who was there (`party()`: JUST ME, THE THREE OF US) and the day. `fitReview`
counts the serif at 0.5 em. Nothing in the app uses Courier now except the widget (native, until the next build).

Left as they were, on purpose: the title page has no rating bars (there is no per-title rating spread to draw, and
inventing one would lie), Recap keeps its order (it is mostly the story maker; moving the numbers up pushes the share
preview off screen), and the widget keeps its native fonts until the next app build.

watchheart.in has the same look by hand (it has its own CSS, not the app's theme): the tokens and gold, Instrument
Serif, page titles and numbers in bold sans, Home's Up next hero and plain This week, Diary rows under month bands,
the title page's notes, the Watchlist's gold block, reviews in the serif, empty pages as a dashed poster slot, the
entry page's plain viewing card in sentence case, and Recap's posters in plain rows "In the order you watched".