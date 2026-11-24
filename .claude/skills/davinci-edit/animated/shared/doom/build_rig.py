"""Cut Dr. Doom's cutout into rig layers (run once; outputs sit next to this file).

  python build_rig.py   (reads characters/dr-doom/doom-cutout.png from the repo root)

body.png  - everything but the head; the face area under the jaw is backed by a neck-shadow band so a
            tilted head never shows a hole.
head.png  - hair + face above the jaw cut, with the mouth line and both pupils painted out
            (doom.js draws them live: mouth from the voice, pupils for eye direction, lids for blinks).
All coordinates below are in the 476x732 cutout's pixel space; doom.js uses the same numbers.
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, *[os.pardir] * 6))
SRC = os.path.join(ROOT, 'characters', 'dr-doom', 'doom-cutout.png')

JAW = [(208, 203), (214, 210), (219, 220), (226, 229), (234, 235), (244, 239), (252, 237), (262, 231),
       (272, 222), (282, 214), (288, 206)]
HEAD = [(145, 0), (420, 0), (420, 203), (300, 206)] + JAW[::-1] + [(165, 203), (165, 180), (145, 180)]
EYES = [(227.7, 163.4), (270.7, 163.4)]          # original pupil centres
MOUTH_BOX = (228, 204, 268, 217)                 # x0, y0, x1, y1 of the original mouth line

im = Image.open(SRC).convert('RGBA')
W, H = im.size

# defringe: the cutout keeps a 1-2 px rim of the light grey studio background, which reads as a halo on
# dark gradients. Peel edge pixels that are light and unsaturated (his real edges are black outlines).
px = im.load()
for _ in range(2):
    kill = []
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            if not a or min(r, g, b) < 170 or max(r, g, b) - min(r, g, b) > 28: continue
            if any(not (0 <= x + dx < W and 0 <= y + dy < H) or px[x + dx, y + dy][3] == 0
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): kill.append((x, y))
    for x, y in kill: px[x, y] = (0, 0, 0, 0)
mask = Image.new('L', (W, H), 0)
ImageDraw.Draw(mask).polygon(HEAD, fill=255)

head = Image.new('RGBA', (W, H), (0, 0, 0, 0)); head.paste(im, (0, 0), mask)
body = im.copy(); body.paste((0, 0, 0, 0), (0, 0), mask)

# neck band behind the jaw: the strip a tilted head could uncover
band = [(x, y - 14) for x, y in JAW] + [(x, y + 3) for x, y in JAW[::-1]]
neck = Image.new('RGBA', (W, H), (0, 0, 0, 0))
ImageDraw.Draw(neck).polygon(band, fill=(74, 50, 62, 255))
body = Image.alpha_composite(neck, body)          # band sits behind whatever hoodie pixels remain

hp = head.load()
# pupils out: dark pixels near each pupil become sclera
sclera = hp[219, 169]
for cx, cy in EYES:
    for y in range(int(cy - 5), int(cy + 6)):
        for x in range(int(cx - 5), int(cx + 6)):
            if (x - cx) ** 2 + (y - cy) ** 2 <= 4.6 ** 2 and y >= 160:
                r, g, b, a = hp[x, y]
                if r + g + b < 560: hp[x, y] = sclera

# mouth line out: each column blended between the skin just above and just below
x0, y0, x1, y1 = MOUTH_BOX
for x in range(x0, x1 + 1):
    top, bot = hp[x, y0 - 1], hp[x, y1 + 1]
    for y in range(y0, y1 + 1):
        k = (y - y0 + 1) / (y1 - y0 + 2)
        hp[x, y] = tuple(round(top[i] * (1 - k) + bot[i] * k) for i in range(3)) + (255,)

head.save(os.path.join(HERE, 'head.png'), optimize=True)
body.save(os.path.join(HERE, 'body.png'), optimize=True)
print('wrote head.png, body.png', W, H, 'sclera', sclera)
