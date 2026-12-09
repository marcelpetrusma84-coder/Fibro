#!/usr/bin/env python3
"""Maakt de plaatjes van de zorgkoffer van Geomon uit Marcels tekening (9 dec 2026).

    python3 tests/gen/geomon_koffer.py <tekening.jpg>

- assets/geomon/koffer.webp         de koffer zonder achtergrond (voor het scherm "Je vond een zorgkoffer")
- assets/geomon/marker-koffer.webp  een rode speld voor de radar, in dezelfde vorm als marker-kist.webp

De achtergrond (donker blauwgroen) wordt vanaf de rand weggehaald: alles wat blauwgroen is en aan de rand vastzit.
De zwarte lijnen om de koffer houden dat tegen, dus de koffer zelf blijft heel.
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
UIT = ROOT / 'assets' / 'geomon'


def zonder_achtergrond(im):
    a = np.asarray(im.convert('RGB')).astype(int)
    h, w, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # blauwgroen: groen en blauw duidelijk boven rood, niet fel (de groene lamp op de koffer is fel en zit binnen de lijnen)
    bg = (g - r > 4) & (b - r > 8) & (np.abs(g - b) < 35) & (r < 110)
    weg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if bg[y, x]: weg[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if bg[y, x] and not weg[y, x]: weg[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and bg[ny, nx] and not weg[ny, nx]:
                weg[ny, nx] = True; q.append((ny, nx))
    # ook blauwgroene gaten binnen de lijnen (in het handvat, de karabijnhaak): elk groot stuk achtergrond
    from scipy import ndimage
    stukken, n = ndimage.label(bg & ~weg)
    if n:
        maten = ndimage.sum(np.ones_like(stukken), stukken, range(1, n + 1))
        for i, m in enumerate(maten, 1):
            if m > 250: weg |= stukken == i
    # alleen de koffer zelf (het grootste stuk), geen losse spikkels
    vol, n = ndimage.label(~weg)
    if n > 1:
        maten = ndimage.sum(np.ones_like(vol), vol, range(1, n + 1))
        weg |= vol != (int(np.argmax(maten)) + 1)
    alfa = Image.fromarray(np.where(weg, 0, 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    uit = im.convert('RGBA'); uit.putalpha(alfa)
    return uit.crop(uit.getbbox())


def speld(koffer):
    """De speld van de kist, maar rood, met de koffer erin."""
    kist = Image.open(UIT / 'marker-kist.webp').convert('RGBA')
    a = np.asarray(kist).astype(float)
    rgb, alfa = a[..., :3], a[..., 3:]
    licht = rgb.mean(axis=2, keepdims=True) / 255
    goud = (rgb[..., 0] > rgb[..., 2] + 40)[..., None]                    # de gouden rand en de gouden kist
    rood = np.concatenate([np.clip(licht * 330, 0, 255), np.clip(licht * 70, 0, 255), np.clip(licht * 70, 0, 255)], axis=2)
    rgb = np.where(goud, rood, rgb)
    pin = Image.fromarray(np.concatenate([rgb, alfa], axis=2).astype('uint8'), 'RGBA')
    # het rondje van binnen licht verven (de kist eruit; een rode koffer valt op wit het best op) en de koffer erin
    w, h = pin.size
    cx, cy, rb = w / 2, h * 0.41, w * 0.40
    d = ImageDraw.Draw(pin)
    d.ellipse([cx - rb, cy - rb, cx + rb, cy + rb], fill=(255, 244, 238, 255), outline=(150, 20, 24, 255), width=2)
    k = koffer.copy(); k.thumbnail((int(rb * 1.62), int(rb * 1.62)), Image.LANCZOS)
    pin.alpha_composite(k, (int(cx - k.width / 2), int(cy - k.height / 2)))
    return pin


def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    koffer = zonder_achtergrond(Image.open(sys.argv[1]))
    groot = koffer.copy(); groot.thumbnail((400, 400), Image.LANCZOS)
    groot.save(UIT / 'koffer.webp', quality=88, method=6)
    speld(koffer).save(UIT / 'marker-koffer.webp', quality=90, method=6)
    print('klaar:', groot.size)


if __name__ == '__main__':
    main()
