# Builds design/board.html (the numbered board) and design/references/references.json (everything gathered).
# Run from anywhere: python -I design/make_board.py
import html, json, os

here = os.path.dirname(os.path.abspath(__file__))
ref = os.path.join(here, 'references')

# Everything gathered, with its source.
dribbble = {}
for line in open(os.path.join(ref, 'dribbble.tsv'), encoding='utf-8'):
    if line.strip():
        sid, title, author, path = line.rstrip('\n').split('|')
        ext = os.path.splitext(path)[1]
        f = f'd{sid}' + ('.gif' if ext == '.gif' else '.jpg' if ext in ('.jpg', '.jpeg') else '.png')
        dribbble[f] = {'source': 'Dribbble', 'title': title, 'by': author, 'url': f'https://dribbble.com/shots/{sid}'}
play = json.load(open(os.path.join(ref, 'play-shots.json'), encoding='utf-8'))
playrefs = {}
for pid, v in play.items():
    for i, u in enumerate(v['shots']):
        playrefs[f'p_{pid}_{i}.png'] = {'source': 'Google Play', 'title': html.unescape(v['title']), 'by': pid,
                                        'url': f'https://play.google.com/store/apps/details?id={pid}', 'image': u}
uizze = {
    'u_justwatch.webp': {'source': 'Uizze', 'title': 'JustWatch: season page (iOS)', 'by': 'JustWatch', 'url': 'https://uizze.com/packs/d6127af3-8cfa-4fc4-b947-6ac77e0811b4'},
    'u_netflix.webp': {'source': 'Uizze', 'title': 'Netflix: landing page', 'by': 'Netflix', 'url': 'https://uizze.com/packs/81c35e63-5451-4011-b01d-084a87ca1451'},
    'u_disney.webp': {'source': 'Uizze', 'title': 'Disney+: landing page', 'by': 'Disney+', 'url': 'https://uizze.com/packs/2a144d20-abc4-4f33-93d6-3583f23fff94'},
    'u_iqiyi.webp': {'source': 'Uizze', 'title': 'iQIYI: High popularity', 'by': 'iQIYI', 'url': 'https://uizze.com/packs/a7fd8a54-2930-4c0e-862c-71a04678b5b2'},
}
everything = {**dribbble, **playrefs, **uizze}
for f, v in everything.items():
    v['file'] = f'img/{f}'
    v['saved'] = os.path.exists(os.path.join(ref, 'img', f))
json.dump(list(everything.values()), open(os.path.join(ref, 'references.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)

GROUPS = [
    ('Paper and print',
     'Cream paper, black ink, serif titles, magazine pages. A diary you could print.',
     'Breaks: Projector dark as the default look, Bebas Neue marquee titles, gold as the main colour.',
     ['d27210163.png', 'p_com.mubi_1.png', 'p_com.mubi_2.png', 'd3847103.jpg', 'd4384863.png',
      'p_com.heterochromia.storiesforletterboxd_1.png', 'p_com.heterochromia.storiesforletterboxd_3.png',
      'd25477568.png', 'd6824623.png']),
    ('Quiet dark',
     'Calm near-black, small type, the posters and your own numbers carry the page. How the shipped trackers look.',
     'Breaks least: keeps the dark look; drops the ticket stubs, film strips and marquee capitals as decoration.',
     ['p_com.letterboxd.letterboxd_0.png', 'p_com.letterboxd.letterboxd_1.png', 'd2587620.jpg', 'd2002001.png',
      'p_com.serializdmobile_1.png', 'd5952333.jpg', 'd27064476.png', 'd26639951.png', 'd24322125.png']),
    ('Loud colour blocks',
     'Flat bright colour behind dark or white screens, heavy sans titles, one colour per job.',
     'Breaks: gold on black, the restrained accent rule (one accent for the main action), Courier on tickets.',
     ['d21083441.png', 'd25679641.png', 'd27350293.png', 'p_com.imdb.mobile_1.png',
      'p_com.tozelabs.tvshowtime_0.png', 'p_com.anime.dotcom_0.png', 'd25485234.png', 'p_com.moviebase_3.png',
      'd26854387.png']),
    ('Light and soft',
     'White or pastel pages, rounded cards, posters as the only strong colour. Friendly, airy.',
     'Breaks: Projector dark as the default, the cinema metaphors, Bebas Neue. Paper (light) would lead instead.',
     ['d14830135.png', 'd20791257.png', 'd25512918.png', 'd26636492.png', 'd26894339.jpg', 'd27220008.png',
      'd26081828.png', 'p_com.flickfocus.flickfocus_2.png', 'p_com.crunchyroll.crunchyroid_0.png']),
]

def card(n, f):
    r = everything[f]
    by = r['by'] if r['source'] == 'Dribbble' else r['source']
    src = f"{html.escape(r['source'])} · {html.escape(r['by'])}" if r['source'] == 'Dribbble' else html.escape(r['source'])
    return f'''<figure class="card" id="n{n}">
  <a class="pic" href="references/{r['file']}" target="_blank"><img src="references/{r['file']}" alt=""></a>
  <div class="num">{n}</div>
  <figcaption><b>{html.escape(r['title'])}</b><a href="{html.escape(r['url'])}" target="_blank">{src}</a></figcaption>
</figure>'''

n = 0
sections = []
for name, line, breaks, files in GROUPS:
    first = n + 1
    cards = []
    for f in files:
        n += 1
        cards.append(card(n, f))
    sections.append(f'''<section>
  <header><h2><span>{first}–{n}</span> {html.escape(name)}</h2><p>{html.escape(line)}</p><p class="breaks">{html.escape(breaks)}</p></header>
  <div class="grid">{''.join(cards)}</div>
</section>''')

counts = {k: sum(1 for v in everything.values() if v['source'] == k and v['saved']) for k in ('Dribbble', 'Google Play', 'Uizze')}
page = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Watch Heart: the numbered board</title>
<style>
:root {{ color-scheme: light; --ink:#16130f; --muted:#6b6358; --line:#ddd5c7; --bg:#f4f0e8; }}
* {{ box-sizing: border-box; }}
body {{ margin:0; background:var(--bg); color:var(--ink); font:15px/1.45 system-ui, "Segoe UI", sans-serif; }}
.top {{ padding:32px 40px 8px; max-width:1500px; margin:auto; }}
h1 {{ font-size:30px; margin:0 0 6px; letter-spacing:-0.01em; }}
.top p {{ margin:4px 0; color:var(--muted); max-width:900px; }}
.top .q {{ color:var(--ink); font-weight:600; margin-top:14px; font-size:17px; }}
section {{ max-width:1500px; margin:auto; padding:28px 40px 8px; }}
section header {{ border-top:2px solid var(--ink); padding-top:14px; margin-bottom:16px; }}
h2 {{ margin:0 0 4px; font-size:22px; }}
h2 span {{ font-variant-numeric: tabular-nums; color:var(--muted); font-weight:600; margin-right:8px; }}
header p {{ margin:2px 0; }}
.breaks {{ color:var(--muted); font-size:14px; }}
.grid {{ display:grid; grid-template-columns:repeat(3, 1fr); gap:18px; }}
@media (max-width: 900px) {{ .grid {{ grid-template-columns:repeat(2, 1fr); }} }}
.card {{ margin:0; position:relative; background:#fff; border:1px solid var(--line); border-radius:10px; overflow:hidden; }}
.pic {{ display:flex; align-items:center; justify-content:center; height:460px; background:#e9e3d8; }}
.pic img {{ max-width:100%; max-height:100%; object-fit:contain; display:block; }}
.num {{ position:absolute; top:8px; left:8px; min-width:52px; height:52px; padding:0 10px; border-radius:26px; background:var(--ink); color:#fff;
       font:700 30px/52px system-ui, sans-serif; text-align:center; font-variant-numeric: tabular-nums; }}
figcaption {{ padding:10px 12px 12px; font-size:13px; }}
figcaption b {{ display:block; font-weight:600; margin-bottom:2px; }}
figcaption a {{ color:var(--muted); text-decoration:none; }}
figcaption a:hover {{ text-decoration:underline; }}
.foot {{ max-width:1500px; margin:auto; padding:24px 40px 60px; color:var(--muted); font-size:13px; }}
</style></head><body>
<div class="top">
  <h1>Watch Heart: the numbered board</h1>
  <p><b>The problem:</b> Watch Heart looks like the cinema itself (gold on black, marquee capitals, ticket stubs and film strips), which is what the whole film-app field already wears, so it reads as one more dark movie app rather than as a diary of your own.</p>
  <p>36 designs, narrowed from {sum(counts.values())} film, series, anime and streaming references (picked from about 450 Dribbble shots and 330 Play screenshots listed): {counts['Dribbble']} Dribbble shots, {counts['Google Play']} Google Play screenshots from 28 shipped apps (Letterboxd, MUBI, Serializd, TV Time, Trakt, IMDb, Crunchyroll, JioHotstar and more), and {counts['Uizze']} Uizze captures. Judge the phone screens, not the poster around them. Click a picture to open it full size.</p>
  <p class="q">Which numbers do you like, and what is it about them: the colour, the type, the layout or the mood?</p>
</div>
{''.join(sections)}
<div class="foot">Reference only: these are other designers' and companies' work. Watch Heart's own screens get drawn new from what the picks share. Everything gathered, with sources: <code>design/references/references.json</code>. Rebuild this page with <code>python -I design/make_board.py</code>.</div>
</body></html>'''
open(os.path.join(here, 'board.html'), 'w', encoding='utf-8', newline='\n').write(page)
print('board:', n, 'cards;', 'gathered:', counts, sum(counts.values()))
