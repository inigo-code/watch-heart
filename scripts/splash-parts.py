"""Cuts assets/splash-icon.png into the opening's two pictures (src/components/SplashOverlay.tsx):
assets/splash/reel.png, the gold reel with an empty centre, and assets/splash/heart.png, the heart.

In the 1024 px icon the reel fills 152 to 872 and the heart lies within 94 px of the centre, the gold within
107.5, so a circle of 100 px splits them cleanly. Run again after changing the icon:

    python scripts/splash-parts.py
"""

import math
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CENTRE = 511.5
SPLIT = 100

icon = Image.open(ROOT / 'assets' / 'splash-icon.png').convert('RGBA')
out = ROOT / 'assets' / 'splash'
out.mkdir(exist_ok=True)

reel = icon.crop((152, 152, 872, 872))
px = reel.load()
for y in range(reel.height):
    for x in range(reel.width):
        if math.hypot(x + 152 - CENTRE, y + 152 - CENTRE) < SPLIT:
            px[x, y] = (0, 0, 0, 0)
reel.save(out / 'reel.png', optimize=True)

heart = icon.crop((412, 412, 612, 612))
px = heart.load()
for y in range(heart.height):
    for x in range(heart.width):
        if math.hypot(x + 412 - CENTRE, y + 412 - CENTRE) >= SPLIT:
            px[x, y] = (0, 0, 0, 0)
heart.save(out / 'heart.png', optimize=True)
print('reel.png and heart.png written to', out)
