# stijl_grond.py (26 dec 2026, Marcel) - de grond en de voertuigen van Stekstad, door Marcel getekend met Gemini, klaarmaken.
#   python3 tests/gen/isocity/stijl_grond.py
# Leest stijl/bron/stijl_grond.jpg (3 bij 3 vlakken op roze: gras, bloemen, aarde / zand, water, asfalt / stoep, grind,
# plein) en stijl/bron/stijl_voertuigen.jpg (4 bij 4: rood, blauw / taxi, politie / bus, vrachtwagen / brandweer,
# ambulance; steeds voor- en achterkant). Schrijft stijl/stijl_grond.webp (9 naast elkaar, elk herhaalbaar zonder naad)
# en stijl/stijl_voertuigen.webp (10 rijen van 2: de 8 hierboven, plus een groene en een paarse auto).
import os, numpy as np, colorsys
from PIL import Image
from scipy import ndimage as nd
S = os.path.dirname(os.path.abspath(__file__)) + '/stijl/'
N = 300
a = np.asarray(Image.open(S + 'bron/stijl_grond.jpg').convert('RGB')).astype(float)
roze = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) > 90
los, n = nd.label(~nd.binary_opening(roze, iterations=2)); vak = sorted((s for s in nd.find_objects(los) if s[0].stop - s[0].start > 150), key=lambda s: (round(s[0].start / 100), s[1].start))
assert len(vak) == 9, len(vak)
uit = Image.new('RGB', (N * 9, N))
for i, (sy, sx) in enumerate(vak):
    rand = 3 if i in (6, 8) else 7   # het roze randje eraf (bij tegels blijft de voeg staan)
    t = np.asarray(Image.fromarray(a[sy.start + rand:sy.stop - rand, sx.start + rand:sx.stop - rand].astype(np.uint8)).resize((N, N), Image.LANCZOS)).astype(float)
    if i not in (6, 8):              # naadloos: langs de rand langzaam over naar hetzelfde plaatje, een halve slag verschoven
        d = np.minimum(np.arange(N), N - 1 - np.arange(N)); w = np.clip((d - 2) / 34, 0, 1); w = w * w * (3 - 2 * w); w = np.minimum.outer(w, w)[..., None]
        t = t * w + np.roll(t, (N // 2, N // 2), (0, 1)) * (1 - w)
        z, kracht = (22, 1) if i < 2 else (45, .75); glad = nd.gaussian_filter(t, (z, z, 0), mode='wrap'); t = t - (glad - glad.mean((0, 1))) * kracht   # grote vlekken vallen op bij herhalen
    uit.paste(Image.fromarray(t.clip(0, 255).astype(np.uint8)), (N * i, 0))
uit.save(S + 'stijl_grond.webp', 'WEBP', quality=86, method=6)

a = np.asarray(Image.open(S + 'bron/stijl_voertuigen.jpg').convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
k = np.clip((np.minimum(r, b) - g) / 235, 0, 1); k[k < .13] = 0
rgb = (a - k[..., None] * np.array([255, 0, 255])) / np.maximum(1 - k, .08)[..., None]
te = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None); rgb[..., 0] -= te; rgb[..., 2] -= te
al = 1 - k; al[al < .1] = 0
v = np.dstack([rgb.clip(0, 255), al * 255]).astype(np.uint8); C = v.shape[0] // 4
blad = Image.new('RGBA', (2 * C, 10 * C))
def kleur(im, dh):
    h = np.asarray(im.convert('RGB').convert('HSV')).astype(int).copy(); m = (h[..., 1] > 70) & ((h[..., 0] < 22) | (h[..., 0] > 235)); h[..., 0] = np.where(m, (h[..., 0] + dh) % 256, h[..., 0]); h[..., 1] = np.where(m, h[..., 1] * .7, h[..., 1])
    o = Image.fromarray(h.astype(np.uint8), 'HSV').convert('RGB'); o.putalpha(im.getchannel('A')); return o
for i in range(8):
    for z in (0, 1): blad.paste(Image.fromarray(v[i // 2 * C:(i // 2 + 1) * C, (i % 2 * 2 + z) * C:(i % 2 * 2 + z + 1) * C]), (z * C, i * C))
for j, dh in ((8, 80), (9, 195)):
    for z in (0, 1): blad.paste(kleur(blad.crop((z * C, 0, z * C + C, C)), dh), (z * C, j * C))
blad.save(S + 'stijl_voertuigen.webp', 'WEBP', quality=88, alpha_quality=95, method=6)
print(uit.size, blad.size)
