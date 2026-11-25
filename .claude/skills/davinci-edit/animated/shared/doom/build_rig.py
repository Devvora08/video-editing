"""Cut Dr. Zeroday's cutout into rig layers (run once; outputs sit next to this file).

  python build_rig.py   (reads characters/dr-zeroday/cutout.png from the repo root)

NOTE: every coordinate here (HEAD, JAW, PUPILS, MOUTH_BOX) and in doom.js (the RIG block: eyes, lid line,
mouth, cube FX) is measured on one specific drawing, the 321x677 cutout of the 2026-11-24 redesign.
New character art means re-measuring them.

body.png  - everything but the head; the strip under the jaw is backed by a neck-shadow band so a
            tilted head never shows a hole.
head.png  - hair, face and visor above the jaw cut, with the mouth line and both pupils painted out
            (doom.js draws them live: mouth from the voice, pupils for eye direction, lids for blinks).
armC.png  - cube forearm + hand + cube (rotates about the left cuff, ARM_C pivot)
armG.png  - the extra "glitch" forearm below the left cuff (ARM_G pivot), handG.png its hand (WRIST pivot)
cuff.png  - the left cuff again, drawn over both forearms so they always vanish into the sleeve
legL/R.png- trousers + boots below the coat hem, extended up under the coat (hip pivots in doom.js)
All layers are full 321x677 canvases, so they stack at the same origin.
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, *[os.pardir] * 6))
SRC = os.path.join(ROOT, 'characters', 'dr-zeroday', 'cutout.png')

JAW = [(168, 170), (176, 180), (186, 186), (200, 190), (216, 191), (232, 189), (248, 184), (260, 176), (270, 166)]
HEAD = [(100, 0), (321, 0), (321, 164)] + JAW[::-1] + [(100, 170)]
PUPILS = [(192.6, 103.8), (241.5, 103.8)]      # original pupil centres (half-hidden under the lid line at y 101.5)
MOUTH_BOX = (193, 152, 239, 159)               # x0, y0, x1, y1 of the original mouth line

im = Image.open(SRC).convert('RGBA')
W, H = im.size
# shave 1 px off the whole silhouette: removes the speckled grey-background rim (his outlines are 2-3 px, so they stay)
from PIL import ImageFilter
im.putalpha(im.getchannel('A').filter(ImageFilter.MinFilter(3)))
mask = Image.new('L', (W, H), 0)
ImageDraw.Draw(mask).polygon(HEAD, fill=255)

head = Image.new('RGBA', (W, H), (0, 0, 0, 0)); head.paste(im, (0, 0), mask)
body = im.copy(); body.paste((0, 0, 0, 0), (0, 0), mask)

band = [(x, y - 12) for x, y in JAW] + [(x, y + 3) for x, y in JAW[::-1]]
neck = Image.new('RGBA', (W, H), (0, 0, 0, 0))
ImageDraw.Draw(neck).polygon(band, fill=(176, 140, 124, 255))
neck.putalpha(Image.composite(neck.getchannel('A'), Image.new('L', (W, H), 0), im.getchannel('A')))  # never outside his silhouette
body = Image.alpha_composite(neck, body)

hp = head.load()
white = hp[192, 112]
for cx, cy in PUPILS:
    for y in range(int(cy - 5), int(cy + 6)):
        for x in range(int(cx - 6), int(cx + 7)):
            if (x - cx) ** 2 + (y - cy) ** 2 <= 4.8 ** 2 and y >= 103:
                r, g, b, a = hp[x, y]
                if r + g + b < 420: hp[x, y] = white

# brows: painted out so doom.js can draw them live (angry / sad / surprised / skeptical); dark pixels in the brow band
# become the forehead skin from just above them
BROWS = [(168, 72, 210, 84), (221, 72, 257, 84)]
src = hp   # sample from the untouched forehead row two pixels above each band, smoothed across 9 px so there's no banding
for bx0, by0, bx1, by1 in BROWS:
    row = [src[x, by0 - 2] for x in range(bx0 - 4, bx1 + 5)]
    smooth = [tuple(sum(c[i] for c in row[k:k + 9]) // 9 for i in range(3)) for k in range(len(row) - 8)]
    edge = src[215, by1 - 1]   # the visor's top edge colour where no brow crosses it
    for x in range(bx0, bx1 + 1):
        skin = smooth[x - bx0]
        for y in range(by0, by1 + 1):
            r, g, b, a = hp[x, y]
            if a == 0: continue
            if y <= by1 - 2: hp[x, y] = skin + (255,)
            elif r + g + b < 590: hp[x, y] = edge[:3] + (255,)

x0, y0, x1, y1 = MOUTH_BOX
for x in range(x0, x1 + 1):
    top, bot = hp[x, y0 - 1], hp[x, y1 + 1]
    for y in range(y0, y1 + 1):
        k = (y - y0 + 1) / (y1 - y0 + 2)
        hp[x, y] = tuple(round(top[i] * (1 - k) + bot[i] * k) for i in range(3)) + (255,)

head.save(os.path.join(HERE, 'head.png'), optimize=True)
body.save(os.path.join(HERE, 'body.png'), optimize=True)
print('wrote head.png, body.png', W, H, 'eye white', white)

# ---------- arms and legs (2026-11-25) ----------
ARM_C_CUT = 318          # cube forearm: everything left of the coat above this row
ARM_G_TOP, WRIST, ARM_G_BOT = 353, 426, 489
LEG_TOP = 536
A = im.getchannel('A').load()
def first_run_end(y, x0):
    x = x0
    while x < W and A[x, y] <= 128: x += 1
    while x < W and A[x, y] > 128: x += 1
    return x                                  # first transparent x after the run that starts at/after x0
def take(src, rows, xr):
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sp, op = src.load(), out.load()
    for y in rows:
        x0, x1 = xr(y)
        for x in range(max(0, x0), min(W, x1)): op[x, y] = sp[x, y]
    return out
def clear(img, rows, xr):
    p = img.load()
    for y in rows:
        x0, x1 = xr(y)
        for x in range(max(0, x0), min(W, x1)): p[x, y] = (0, 0, 0, 0)

def cube_x(y):        # right edge of the cube arm: where the coat starts (x >= 106); the arm merges into the sleeve below y 297
    if y < 297:
        x = 106
        while x < W and A[x, y] <= 128: x += 1
        return (0, x)
    return (0, 107)
armC = take(body, range(100, ARM_C_CUT), cube_x); clear(body, range(100, ARM_C_CUT), cube_x)
def g_x(y):           # the glitch arm is everything from x 60 up to where the coat starts (always x >= 134 on these rows)
    x = 134
    while x < W and A[x, y] <= 128: x += 1
    return (60, x)
armG = take(body, range(ARM_G_TOP, WRIST + 1), g_x)
handG = take(body, range(WRIST + 1, ARM_G_BOT), g_x)
clear(body, range(ARM_G_TOP, ARM_G_BOT), g_x)
# stub: repeat the forearm's top row up into the cuff so a raised arm never shows its cut end
gp = armG.load()
for y in range(338, ARM_G_TOP):
    for x in range(60, 160): gp[x, y] = gp[x, ARM_G_TOP + 2]
cuff = Image.new('RGBA', (W, H), (0, 0, 0, 0)); cuff.paste(body.crop((86, 300, 147, 357)), (86, 300))
legs = {}
for name, (x0, x1) in {'legL': (110, 207), 'legR': (207, 310)}.items():
    lg = take(body, range(LEG_TOP, H), lambda y, a=x0, b=x1: (a, b)); lp = lg.load()
    for y in range(470, LEG_TOP):                       # extend the trouser leg up under the coat
        for x in range(x0, x1): lp[x, y] = lp[x, LEG_TOP + 4]
    legs[name] = lg
clear(body, range(LEG_TOP, H), lambda y: (0, W))
for n, img in [('armC', armC), ('armG', armG), ('handG', handG), ('cuff', cuff)] + list(legs.items()):
    img.save(os.path.join(HERE, n + '.png'), optimize=True)
body.save(os.path.join(HERE, 'body.png'), optimize=True)
print('wrote armC armG handG cuff legL legR; body re-saved without them')
