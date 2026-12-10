# Downloads the reference pictures into img/ (reference only, not committed).
import json, os, sys, urllib.request, concurrent.futures as cf
here = os.path.dirname(os.path.abspath(__file__)); img = os.path.join(here, 'img'); os.makedirs(img, exist_ok=True)
jobs = []
for line in open(os.path.join(here, 'dribbble.tsv'), encoding='utf-8'):
    if not line.strip(): continue
    sid, title, author, path = line.rstrip('\n').split('|')
    ext = os.path.splitext(path)[1]
    jobs.append((f'd{sid}{".gif" if ext==".gif" else ".jpg" if ext in (".jpg",".jpeg") else ".png"}', 'https://cdn.dribbble.com/userupload/' + path.replace('/', '/file/', 1) + '?resize=1200x'))
shots = json.load(open(os.path.join(here, 'play-shots.json'), encoding='utf-8'))
for pid, v in shots.items():
    for i, u in enumerate(v['shots'][:4]):
        jobs.append((f'p_{pid}_{i}.png', u + '=h1200'))
for name, u in [('u_justwatch.webp','https://media.uizze.com/web-captures/ios-justwatch/20261028T012325674Z-pace-4f9ed0137bfccd0e-webp-v1/season.webp'),('u_iqiyi.webp','https://media.uizze.com/web-captures/athena-v2-a7fd8a54/20261201T122111241Z/image-62bc3f71f4a1f4902e912c3a.webp'),('u_netflix.webp','https://media.uizze.com/web-captures/athena-v2-81c35e63/20261129T172836309Z/image-d6e51827198be661bff54838.webp'),('u_disney.webp','https://media.uizze.com/web-captures/athena-v2-2a144d20/20261129T172800513Z/image-84e287487106fcf44d5cc37b.webp')]:
    jobs.append((name, u))
def get(j):
    name, u = j; p = os.path.join(img, name)
    if os.path.exists(p) and os.path.getsize(p) > 1000: return 'have'
    try:
        req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
        data = urllib.request.urlopen(req, timeout=40).read(); open(p, 'wb').write(data)
        if p.endswith('.png') and data[:3] == b'\xff\xd8\xff':  # Play serves JPEG; the Browser pane wants the name to match
            from PIL import Image; Image.open(p).convert('RGB').save(p, 'PNG')
        return 'ok'
    except Exception as e: return 'fail ' + name + ' ' + str(e)[:60]
with cf.ThreadPoolExecutor(8) as ex:
    res = list(ex.map(get, jobs))
print(len(jobs), sum(r in ('ok','have') for r in res)); [print(r) for r in res if r.startswith('fail')]
