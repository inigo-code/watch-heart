# Draws design/fresh/A.html: Watch Heart's main screens in "Poster and print" (see design/look.md).
# Posters and stills are cut from the store screenshots (store/make/screens, the demo diary) into fresh/art/.
#   python -I design/fresh/make_A.py
import os, re

here = os.path.dirname(os.path.abspath(__file__))
icons_dir = os.path.join(here, '..', '..', 'assets', 'icons', 'src')

def app_icon(name, size=24):
    s = open(os.path.join(icons_dir, name + '.svg'), encoding='utf-8').read()
    s = s.replace('#000', 'currentColor')
    return re.sub(r'width="96" height="96"', f'width="{size}" height="{size}"', s)

def ic(path, size=22, fill='none', sw=1.75):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="{fill}" stroke="currentColor" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{path}</svg>')

HEART = '<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z"/>'
I = {
    'back': ic('<path d="M15 5l-7 7 7 7"/>'),
    'bookmark': ic('<path d="M6.5 4.5h11v15l-5.5-4-5.5 4z"/>'),
    'heart': ic(HEART),
    'heart-on': ic(HEART, fill='currentColor'),
    'eye': ic('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
    'check': ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>', sw=2.25),
    'plus': ic('<path d="M12 5v14M5 12h14"/>', sw=2),
    'search': ic('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>'),
    'grid': ic('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
    'people': ic('<circle cx="9" cy="8.5" r="3.25"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.3c1.8.7 3 2.3 3.5 4.7"/>'),
    'shuffle': ic('<path d="M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.6 0 2.7-1.6 3.6-3.6M13 9.6C13.9 8.2 15 7 16.5 7H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"/>'),
    'close': ic('<path d="M6 6l12 12M18 6 6 18"/>'),
    'share': ic('<path d="M12 4v11M8 8l4-4 4 4"/><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13"/>'),
    'more': ic('<circle cx="5.5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18.5" cy="12" r="1" fill="currentColor"/>'),
    'gear': ic('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6"/>'),
}

def star(fill, size):
    # fill: 1 full, .5 half, 0 empty
    pid = f's{abs(hash((fill, size))) % 99999}'
    pts = '12 3.2 14.6 8.9 20.8 9.5 16.1 13.6 17.5 19.7 12 16.5 6.5 19.7 7.9 13.6 3.2 9.5 9.4 8.9'
    if fill == 1:
        return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><polygon points="{pts}" fill="currentColor"/></svg>'
    if fill == 0.5:
        return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><defs><clipPath id="{pid}"><rect x="0" y="0" width="12" height="24"/></clipPath></defs>'
                f'<polygon points="{pts}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'
                f'<polygon points="{pts}" fill="currentColor" clip-path="url(#{pid})"/></svg>')
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><polygon points="{pts}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'

def stars(half, size=14, empty=False):
    out = []
    for i in range(5):
        v = half - i * 2
        f = 1 if v >= 2 else 0.5 if v == 1 else 0
        if f == 0 and not empty:
            continue
        out.append(star(f, size))
    return f'<span class="stars">{"".join(out)}</span>'

def status(light=False):
    return '<div class="status"><span>9:41</span><span class="sys">▴ ◖ ▮</span></div>'

TABS = [('home', 'Home'), ('diary', 'Diary'), ('find', 'Find'), ('watchlist', 'Watchlist'), ('recap', 'Recap')]
def tabbar(active):
    items = []
    for key, label in TABS:
        on = key == active
        items.append(f'<div class="tab{" on" if on else ""}">{app_icon(key + ("-on" if on else ""), 24)}<span>{label}</span></div>')
    return f'<nav class="tabbar">{"".join(items)}</nav>'

def phone(cls, body, label, note):
    return f'''<div class="slot"><div class="phone {cls}">{body}</div><p class="label">{label}</p><p class="note">{note}</p></div>'''

A = 'art/'

# ---------- Home ----------
def home(light=False):
    week = [('Mon', 'perfectdays-poster.jpg'), ('Tue', None), ('Wed', 'manjummel-poster.jpg'), ('Thu', 'severance-poster.jpg'),
            ('Fri', 'perfectdays-poster.jpg'), ('Sat', 'frieren-poster-s.jpg'), ('Sun', None)]
    days = ''.join(
        f'<div class="day{" today" if d == "Sat" else ""}"><span>{d}</span>'
        + (f'<img src="{A}{p}">' if p else '<i></i>') + '</div>' for d, p in week)
    return f'''{status(light)}
<div class="pad top-row"><div class="wordmark"><img src="{A}logo.png"><b>WATCH HEART</b></div><div class="row gap12 muted">{I["people"]}<div class="avatar">M</div></div></div>
<h1 class="pad greet">Good evening, Maya</h1>
<div class="hero">
  <img src="{A}frieren-still.jpg">
  <div class="scrim"></div>
  <div class="on-pic"><span class="tag">Up next: S1 E9</span><b class="poster-title">Frieren: Beyond<br>Journey’s End</b></div>
</div>
<div class="pad">
  <div class="progress"><i style="width:21%"></i></div>
  <div class="row between small muted mt6"><span>8 of 38 episodes</span><span>30 to go</span></div>
  <div class="row gap10 mt14"><div class="btn gold grow">{app_icon("log", 20)}Log S1 E9</div><div class="round">{I["plus"]}</div></div>
  <div class="row between mt24"><h2>This week</h2><span class="small muted">4 titles, 5 h</span></div>
  <div class="week">{days}</div>
  <div class="row between mt24"><h2>In cinemas</h2><span class="small muted">See all</span></div>
  <div class="posters"><img src="{A}dune-poster.jpg"><img src="{A}avengers-poster.jpg"><img src="{A}manjummel-poster.jpg"></div>
</div>
{tabbar("home")}'''

# ---------- Diary ----------
def diary(light=False):
    def entry(dow, d, poster, title, year, kind, half, liked, line=None, extra=''):
        heart = f'<span class="like">{I["heart-on"]}</span>' if liked else ''
        ln = f'<p class="words">{line}</p>' if line else ''
        return f'''<div class="entry"><div class="date"><span>{dow}</span><b>{d}</b></div><img class="thumb" src="{A}{poster}">
<div class="grow"><div class="t"><b>{title}</b> <span class="muted">{year}</span></div>
<div class="row gap8 meta"><span class="kind">{kind}</span>{extra}{stars(half, 13)}{heart}</div>{ln}</div></div>'''
    return f'''{status(light)}
<div class="pad row between mt8"><h1>Your diary</h1><div class="row gap16 muted">{I["search"]}{I["grid"]}</div></div>
<div class="pad numbers"><div><b>23</b><span>In 2026</span></div><div><b>35 h</b><span>Watched</span></div><div><b>4.5</b><span>Average</span></div><div><b>11</b><span>Loved</span></div></div>
<div class="band">
  <img src="{A}dune-still.jpg"><div class="scrim"></div>
  <div class="on-pic row between end"><div><b class="poster-title big">December</b><span class="kicker">2026, 4 titles</span></div><div class="pill glass">Story</div></div>
</div>
<div class="pad">
{entry("Sat", 5, "frieren-poster-s.jpg", "Frieren: Beyond Journey’s End", 2023, "Anime", 10, True, extra='<span class="muted small">S1 Ep 7–8</span>')}
{entry("Fri", 4, "perfectdays-poster.jpg", "Perfect Days", 2023, "Film", 9, True, "Toilets, trees and Lou Reed. I want to live like Hirayama for a week.")}
{entry("Thu", 3, "severance-poster.jpg", "Severance", 2022, "Series", 9, False, extra='<span class="muted small">S2</span>')}
{entry("Wed", 2, "manjummel-poster.jpg", "Manjummel Boys", 2024, "Film", 8, False, "The cave scenes had the whole hall holding its breath.")}
</div>
<div class="fab">{app_icon("log", 26)}</div>
{tabbar("diary")}'''

# ---------- Title page ----------
def title():
    bars = [2, 3, 4, 6, 9, 14, 22, 34, 46, 30]
    mine = 8  # 4.5 stars, the 9th half-step
    hist = ''.join(f'<i class="{"mine" if k == mine else ""}" style="height:{h * 1.3:.0f}px"></i>' for k, h in enumerate(bars))
    return f'''<div class="hero tall">
  <img src="{A}dune-still.jpg"><div class="scrim"></div>
  {status()}
  <div class="pic-buttons"><div class="disc">{I["back"]}</div><div class="disc">{I["share"]}</div></div>
  <div class="on-pic"><b class="poster-title huge">Dune: Part Two</b><span class="kicker">2024&nbsp;&nbsp; 2 h 47 m&nbsp;&nbsp; Denis Villeneuve</span></div>
</div>
<div class="pad">
  <div class="row gap8 mt12"><span class="chip">Science fiction</span><span class="chip">Adventure</span><span class="chip">Film</span></div>
  <div class="row gap10 mt14"><div class="btn gold grow">{app_icon("log", 20)}Log again</div><div class="round on-gold" title="Watched">{I["eye"]}</div><div class="round like-ring">{I["heart-on"]}</div><div class="round">{I["bookmark"]}</div></div>
  <div class="slip mt18">
    <div class="row between"><span class="slip-head">Your note, Sat 14 Nov</span><span class="deep">{stars(9, 14)}</span></div>
    <p class="slip-words">“Bigger than the first. The sandworm ride had our whole row holding the armrests.”</p>
  </div>
  <div class="row between end mt20"><div><h2>Ratings</h2><div class="hist">{hist}</div><div class="row between tiny muted"><span>½</span><span>5</span></div></div>
  <div class="scores"><div><b>8.4</b><span>IMDb</span></div><div><b>79</b><span>Metacritic</span></div></div></div>
</div>'''

# ---------- Log ----------
def log():
    big = ''.join(star(1, 40) for _ in range(4)) + star(0.5, 40)
    return f'''{status()}
<div class="pad row between mt8"><div class="muted">{I["close"]}</div><b class="hdr">Log</b><div style="width:22px"></div></div>
<div class="center mt12"><img class="poster-lg" src="{A}samurai-poster.jpg"></div>
<div class="center mt12"><b class="t20">Blue Eye Samurai</b><div class="small muted">Season 1&nbsp;&nbsp; 2023&nbsp;&nbsp; Netflix</div></div>
<div class="row center gap14 mt14"><span class="gold-text bigstars">{big}</span><span class="like">{ic(HEART, 34, "currentColor")}</span></div>
<div class="pad mt16"><div class="small muted mb6">Watched on</div><div class="row gap8"><span class="chip on">Today</span><span class="chip">Yesterday</span><span class="chip">Pick a day</span></div></div>
<div class="pad mt14"><div class="slip">
  <span class="slip-head">Your note</span>
  <p class="slip-words">Mizu’s fights look like woodblock prints come alive<span class="caret"></span></p>
</div></div>
<div class="pad mt14 row gap8"><span class="chip on">At home</span><span class="chip">In a cinema</span><span class="chip">Rewatch</span></div>
<div class="dock"><div class="btn gold wide">{I["check"]}Log it</div></div>'''

# ---------- Logged (the note slides out) ----------
def logged():
    return f'''{status()}
<div class="pad row between mt8"><div class="muted">{I["close"]}</div><div class="muted">{I["more"]}</div></div>
<div class="stack">
  <img class="poster-lg lifted" src="{A}samurai-poster.jpg">
  <div class="slip slid">
    <div class="row between"><span class="slip-head">Logged, Sat 5 Dec</span><span class="deep">{stars(9, 14)}</span></div>
    <p class="slip-words">“Mizu’s fights look like woodblock prints come alive.”</p>
    <div class="row between slip-foot"><span>Blue Eye Samurai, S1</span><span class="like-deep">{ic(HEART, 16, "currentColor")}</span></div>
  </div>
</div>
<div class="pad center mt20"><b class="t20">In your diary</b><p class="small muted mt4">Your 24th this year. Season 1 is done.</p></div>
<div class="dock col"><div class="btn gold wide">{I["share"]}Share as a story</div><div class="btn ghost wide">Done</div></div>'''

# ---------- Watchlist ----------
def watchlist():
    items = [('samurai-poster.jpg', 'Blue Eye Samurai', 'Series, Netflix'), ('dune-poster.jpg', 'Dune: Part Two', 'Film, Prime Video'),
             ('frieren-poster.jpg', 'Frieren', 'Anime, Crunchyroll'), ('avengers-poster.jpg', 'Avengers: Doomsday', 'Film, in cinemas'),
             ('manjummel-poster.jpg', 'Manjummel Boys', 'Film, JioHotstar'), ('severance-poster.jpg', 'Severance', 'Series, Apple TV')]
    grid = ''.join(f'<div class="cell"><img src="{A}{p}"><b>{t}</b><span>{s}</span></div>' for p, t, s in items)
    return f'''{status()}
<div class="pad row between mt8"><h1>Watchlist</h1><div class="pill quiet">My lists</div></div>
<div class="pad row gap8 mt10"><span class="chip on">Up next <em>9</em></span><span class="chip">Watching <em>1</em></span><span class="chip">Films</span><span class="chip">Series</span></div>
<div class="pad mt14"><div class="block">
  <div><b class="t20 ink">Can’t decide?</b><p class="small ink-soft">One from your 9, picked for tonight.</p></div>
  <div class="btn dark">{I["shuffle"]}Pick for me</div>
</div></div>
<div class="pad grid3 mt16">{grid}</div>
{tabbar("watchlist")}'''

# ---------- Episodes ----------
def episodes():
    eps = [(7, 'A Real Hero', 'Fri 29 Sep 2023, 26 min', True), (8, 'Frieren the Slayer', 'Fri 29 Sep 2023, 26 min', True),
           (9, 'Aura the Guillotine', 'Next up, 25 min', False), (10, 'A Powerful Mage', '25 min', False), (11, 'Winter in the Northern Lands', '25 min', False)]
    rows = ''.join(
        f'<div class="ep{" next" if n == 9 else ""}"><b class="n">{n}</b><div class="grow"><b>{t}</b><span>{s}</span></div>'
        f'<div class="tick{" on" if seen else ""}">{I["check"] if seen else ""}</div></div>' for n, t, s, seen in eps)
    return f'''<div class="hero mid">
  <img src="{A}frieren-still.jpg"><div class="scrim"></div>
  {status()}
  <div class="pic-buttons"><div class="disc">{I["back"]}</div><div class="disc">{I["more"]}</div></div>
  <div class="on-pic"><span class="kicker">Anime&nbsp;&nbsp; 8 of 38 aired episodes seen</span><b class="poster-title">Frieren: Beyond<br>Journey’s End</b></div>
</div>
<div class="pad">
  <div class="progress mt12"><i style="width:21%"></i></div>
  <div class="row gap10 mt14"><div class="btn gold grow">{app_icon("log", 20)}Log S1 E9</div><div class="round">{I["more"]}</div></div>
  <div class="row gap8 mt16"><span class="chip on">Season 1</span><span class="chip">Season 2</span><span class="chip">Mark season seen</span></div>
  <div class="eps mt10">{rows}</div>
</div>
{tabbar("diary")}'''

# ---------- Recap ----------
def recap():
    bars = [0, 1, 0, 2, 1, 3, 5, 9, 12, 7]
    labels = ['½', '1', '', '2', '', '3', '', '4', '', '5']
    hist = ''.join(f'<div class="col"><i class="{"mine" if k == 8 else ""}" style="height:{max(4, h * 9)}px"></i><span>{labels[k]}</span></div>' for k, h in enumerate(bars))
    return f'''{status()}
<div class="pad row between mt8"><h1>Recap</h1><div class="row gap8"><span class="chip on">2026</span><span class="chip">December</span></div></div>
<div class="pad mt10"><div class="bignum"><b>23</b><span>titles this year</span></div>
<div class="row gap24 mt6"><div class="mini"><b>35 h</b><span>watched</span></div><div class="mini"><b>11</b><span>loved</span></div><div class="mini"><b>6</b><span>series finished</span></div></div></div>
<div class="pad mt20"><h2>Your stars</h2><div class="rhist">{hist}</div><p class="small muted">Most often 4½. You loved 11.</p></div>
<div class="band small-band mt16">
  <img src="{A}frieren-still.jpg"><div class="scrim"></div>
  <div class="on-pic row between end"><div><span class="kicker">Most watched</span><b class="poster-title">Frieren</b></div><div class="btn gold sm">{I["share"]}Story</div></div>
</div>
<div class="pad row gap8 mt14"><span class="chip">Anime 9</span><span class="chip">Drama 6</span><span class="chip">Sci-fi 4</span></div>
{tabbar("recap")}'''

screens = [
    phone('dark', home(), '1. Home', 'Up next is the hero: the still with its title printed on it, how far you are, one gold button. This week is a plain row of days, no film strip.'),
    phone('dark', diary(), '2. Diary', 'Each month opens with a big still of its best film, the month printed on it. Entries are rows; your line is in serif.'),
    phone('dark', title(), '3. Title page', 'The backdrop leads with the title printed in Bebas. Your note is a cream programme slip. Ratings as bars, yours in gold.'),
    phone('dark', log(), '4. Log', 'The doing screen: poster, big half stars, the heart, the day, your note on a paper slip, Log it docked at the bottom.'),
    phone('dark', logged(), '5. Logged', 'Signature motion: the poster lifts and your note slides out from under it with the stars and the day. Replaces the LOGGED stamp.'),
    phone('dark', watchlist(), '6. Watchlist', 'The one flat gold block on the screen is Pick for me. Posters three across.'),
    phone('dark', episodes(), '7. Episodes', 'The still leads again. Next up is marked; seen episodes get a gold tick.'),
    phone('dark', recap(), '8. Recap', 'Big numbers in bold sans. Your stars as bars; the bar you give most is gold, and it rises when you add one.'),
    phone('light', home(True), '9. Home in Paper', 'The light look: cream paper, ink, the same gold for what you press.'),
    phone('light', diary(True), '10. Diary in Paper', 'Paper is a full look of its own, not an afterthought.'),
]

css = open(os.path.join(here, 'A.css'), encoding='utf-8').read()
page = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Watch Heart: Poster and print</title>
<style>{css}</style></head><body>
<header class="board-head">
  <h1>Watch Heart in “Poster and print”</h1>
  <p>From Inigo’s 26 picks: big bold titles, one big picture leading each screen, dark by default with a full cream Paper look, one loud gold for what you press, pills, warm grounds. Watch Heart’s own: posters and programme notes (your words in serif on a cream slip), no tickets or film strips, no mascot. Demo diary; posters and stills from the app’s own store screens.</p>
</header>
<main class="board">{"".join(screens)}</main>
</body></html>'''
open(os.path.join(here, 'A.html'), 'w', encoding='utf-8', newline='\n').write(page)
print('A.html written,', len(screens), 'screens')
