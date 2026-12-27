# edelmijn_plaatjes.py (27 dec 2026) - maakt de plaatjes van Edelmijn uit Marcels Gemini-blad tests/gen/edelmijn-bronnen/blad.jpg:
#   6 bij 6 vakken op roze (#FF00FF): de edelstenen, de boren, TNT, de vleermuizen (elk in 6 kleuren), dan nucleair, rots,
#   graniet, graniet met barst, steen in rots, steen in rots x2, en stut, aarde, dikke aarde, karretje (de laatste twee leeg).
# Uit: assets/edelmijn/stenen.webp (één atlas van 6 bij 6 vakken van 160 pixels; de plekken staan in PLEKKEN in
# edelmijn-teken.js) en spelicoon/edelmijn.webp.
#   python3 tests/gen/edelmijn_plaatjes.py
# Een nieuw blad uit Gemini (zelfde plek per vak, vierkant): vervang blad.jpg en draai dit opnieuw.
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HIER, '..', '..')
VAK = 160; W = 2048; CEL = 341; M = 290; RAND = (CEL - M) / 2     # zo stonden de vakken op het blad dat naar Gemini ging
a = np.asarray(Image.open(os.path.join(HIER, 'edelmijn-bronnen', 'blad.jpg')).convert('RGB').resize((W, W), Image.LANCZOS)).astype(np.float32)
roze = np.median(a[W - 300:W - 100, W - 300:W - 100].reshape(-1, 3), axis=0)
los = np.sqrt(((a - roze) ** 2).sum(-1)) > 105
# de gloed om nucleair is door het roze heen gemengd: alleen de munt zelf houden (het spel tekent de gloed)
yy, xx = np.mgrid[:W, :W]; mx, my = CEL / 2, 4 * CEL + CEL / 2
vak = (xx < CEL) & (yy >= 4 * CEL) & (yy < 5 * CEL)
los[vak] = (np.hypot(xx - mx, yy - my) < 119)[vak]
los = nd.binary_opening(los, iterations=1)
gat, n = nd.label(~los)     # kleine gaatjes (een donkerpaars vlekje dat op roze lijkt) dicht; het gat in de rots blijft
los |= np.isin(gat, 1 + np.flatnonzero(nd.sum(~los, gat, range(1, n + 1)) < 600))
# de rand: twee pixels eraf (daar zit roze in), de kleur van binnen naar buiten laten lopen, en zacht maken
kern = nd.binary_erosion(los, iterations=5)
kern |= nd.binary_erosion(los, iterations=2) & ~nd.binary_dilation(kern, iterations=8)     # dunne delen (lont, vonkje) blijven heel
ix = nd.distance_transform_edt(~kern, return_distances=False, return_indices=True)
kleur = a[ix[0], ix[1]].clip(0, 255).astype(np.uint8)
alfa = Image.fromarray((nd.binary_erosion(los, iterations=2) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
blad = Image.fromarray(np.dstack([kleur, np.asarray(alfa)]), 'RGBA')

atlas = Image.new('RGBA', (VAK * 6, VAK * 6), (0, 0, 0, 0))
for r in range(6):
    for k in range(6):
        if r == 5 and k > 3: continue
        x, y = k * CEL + RAND, r * CEL + RAND
        s = blad.crop((round(x), round(y), round(x) + M, round(y) + M)).resize((VAK, VAK), Image.LANCZOS)
        if r in (0, 1) or (r == 4 and 1 <= k <= 3):     # een zachte schaduw onder de stenen en de rotsen
            sch = Image.new('RGBA', (VAK, VAK), (0, 0, 0, 0))
            sch.paste((0, 0, 0, 255), (4, 7), s.getchannel('A').point(lambda v: int(v * 0.4)))
            s = Image.alpha_composite(sch.filter(ImageFilter.GaussianBlur(2)), s)
        atlas.paste(s, (k * VAK, r * VAK))
os.makedirs(os.path.join(REPO, 'assets', 'edelmijn'), exist_ok=True)
atlas.save(os.path.join(REPO, 'assets', 'edelmijn', 'stenen.webp'), quality=88, method=6)

# het spelicoon: het karretje met drie edelstenen, in een donkere mijn
stuk = lambda k, r, m: atlas.crop((k * VAK, r * VAK, (k + 1) * VAK, (r + 1) * VAK)).resize((m, m), Image.LANCZOS)
yy, xx = np.mgrid[:512, :512]; f = np.clip(1 - np.hypot(xx - 256, yy - 200) / 380, 0, 1)[..., None]
ic = Image.fromarray((np.array([24, 13, 7]) + f * np.array([120, 72, 30])).astype(np.uint8), 'RGB').convert('RGBA')
for k, r, m, x, y in [(0, 0, 210, 0, 40), (2, 0, 210, 302, 40), (1, 0, 230, 141, 0), (3, 5, 370, 71, 165)]:
    v = Image.new('RGBA', ic.size, (0, 0, 0, 0)); v.paste(stuk(k, r, m), (x, y)); ic = Image.alpha_composite(ic, v)
hoek = Image.new('L', ic.size, 0); ImageDraw.Draw(hoek).rounded_rectangle((0, 0, 511, 511), 96, fill=255); ic.putalpha(hoek)     # ronde, doorzichtige hoeken
ic.resize((128, 128), Image.LANCZOS).save(os.path.join(REPO, 'spelicoon', 'edelmijn.webp'), quality=90, method=6)
