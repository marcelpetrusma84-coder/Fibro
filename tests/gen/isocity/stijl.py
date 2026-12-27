# stijl.py (26 dec 2026, Marcel) - een blad met gebouwen dat Marcel in Gemini een eigen stijl gaf, passend maken voor Stekstad.
#   python3 tests/gen/isocity/stijl.py <naam> <origineel.webp> [rijen] [--recht] [--rood]
# --recht: alles staat al op de goede plek (controleer dat), dus niets verschuiven. Nodig als gebouwen elkaar bijna raken.
# --haven=<blad>  neem de jachthaven (kolom 1, rij 5) uit dat andere blad: daar heeft hij geen eigen water, en dat hoort,
#   want het spel legt er zelf water onder.
# --q=<getal>  hoe scherp het plaatje bewaard wordt (gewoon 80; lager is een kleiner bestand).
# --vol=00,01  deze gebouwen (rij en kolom) niet kleiner maken dan ze getekend zijn (het kasteel van tijdperk.py).
# --als=44:42  zet het gebouw van vakje 44 zo neer als vakje 42 (zelfde rij): de akker is een kleine fabriek.
# --lijn: een dunne donkere rand eromheen en iets warmere kleuren (de vliegtuigen).
# --rood: rode randjes langs het roze (een restje van het origineel) krijgen de kleur van wat ernaast staat.
# Leest tests/gen/isocity/stijl/bron/<naam>.jpg of .png (5 kolommen, felroze achtergrond) en schrijft stijl/<naam>.webp.
# Het haalt het roze eruit (ook uit rook en randjes), en zet elk gebouw even breed en op dezelfde plek als in het
# origineel van IsoCity: dan staan ze in het spel meteen goed op hun vakje. bouw.mjs gebruikt stijl/<naam>.webp vanzelf.
import sys, os, glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HIER = os.path.dirname(os.path.abspath(__file__)) + '/stijl/'
los_ = [x for x in sys.argv[1:] if not x.startswith('--')]; naam, orig = los_[:2]; RIJ = int(los_[2]) if len(los_) > 2 else 6; KOL = 5
bron = Image.open(glob.glob(HIER + 'bron/' + naam + '.*')[0]).convert('RGB')
keus = dict(x[2:].split('=') for x in sys.argv if x.startswith('--') and '=' in x); Q = int(keus.get('q', 80))
if 'haven' in keus:
    ander = Image.open(glob.glob(HIER + 'bron/' + keus['haven'] + '.*')[0]).convert('RGB').resize(bron.size); vak = [round(v * bron.width / 1024) for v in (0, 698, 204, 853)]
    bron.paste(ander.crop(vak), vak[:2])
f = max(1, round(2048 / bron.width)); bron = bron.resize((bron.width * f, bron.height * f), Image.LANCZOS)
a = np.asarray(bron).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
k = np.clip((np.minimum(r, b) - g) / 235, 0, 1); k[k < .13] = 0            # hoeveel roze zit erin
rgb = (a - k[..., None] * np.array([255, 0, 255])) / np.maximum(1 - k, .08)[..., None]
te = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None); rgb[..., 0] -= te; rgb[..., 2] -= te   # de roze gloed in rook en randjes
al = np.clip(1 - k, 0, 1); al[al < .1] = 0
zacht = (al > 0) & (al < .97); rgb[..., 0] = np.where(zacht, np.minimum(rgb[..., 0], rgb[..., 1] * 1.25 + 12), rgb[..., 0]); rgb[..., 2] = np.where(zacht, np.minimum(rgb[..., 2], rgb[..., 1] * 1.1 + 12), rgb[..., 2])
if '--rood' in sys.argv:
    rand = nd.distance_transform_edt(al > .5) < 26; R, G, Bl = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    fout = rand & (al > 0) & (R - G > 40) & (Bl - G > -4) & (R > 70); fout = nd.binary_dilation(fout, iterations=2) & (al > 0) & (R - G > 25)
    goed = ((al > .9) & ~fout).astype(float); w = nd.gaussian_filter(goed, 9) + 1e-6
    buur = np.dstack([nd.gaussian_filter(rgb[..., c] * goed, 9) / w for c in range(3)]); licht = lambda v: v @ np.array([.4, .45, .15])
    nieuw = buur * np.clip((licht(rgb) + 6) / (licht(buur) + 6), .35, 1.7)[..., None]; rgb = np.where((fout & (w > .01))[..., None], nieuw, rgb)
blad = np.dstack([rgb.clip(0, 255), al * 255]).astype(np.uint8); H, W = al.shape
if '--recht' in sys.argv:
    klein = Image.fromarray(blad).convert('RGBa').resize(Image.open(orig).size, Image.LANCZOS).convert('RGBA')
    if '--lijn' in sys.argv:
        p = np.asarray(klein).astype(float); d = p[..., 3:] / 255; om = np.clip(5.5 - nd.distance_transform_edt(p[..., 3] <= 128), 0, 1)[..., None]
        k = p[..., :3]; g = k.mean(2, keepdims=True); k = g + (k - g) * 1.15; k = (k - 128) * 1.08 + 128 + np.array([7, 2, -9])   # iets warmer en voller
        t = np.maximum(om, d); klein = Image.fromarray(np.dstack([(k * d + np.array([62, 46, 48]) * (1 - d)), t * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    klein.save(HIER + naam + '.webp', 'WEBP', quality=Q, alpha_quality=90, method=6); sys.exit()
los, n = nd.label(al > .35, np.ones((3, 3))); maat = np.bincount(los.ravel()); mid = nd.center_of_mass(al > .35, los, range(1, n + 1))
o = Image.open(orig).convert('RGBA'); oa = np.asarray(o)[..., 3] > 128; OH, OW = oa.shape
STERK = al > .75   # een schaduw telt niet mee
def onder(m):   # de breedte van het grondvlak en het onderste punt (zonder rook, vliegtuigen en losse spikkels)
    l, c = nd.label(m & STERK if m.shape == STERK.shape and (m & STERK).any() else m); g_ = np.argmax(np.bincount(l.ravel())[1:]) + 1; y, x = np.where(l == g_); return x.min(), x.max() + 1, y.min(), y.max() + 1
uit = Image.new('RGBA', (OW, OH))
UITSNEE = [0, .1, .2, .1, .05, 0]   # zoveel cel lager begint IsoCity met lezen (getSpriteCoords): --uitsnee houdt daar rekening mee
ALS = dict(x.split(':') for x in keus.get('als', '').split(',') if x)
for ry in range(RIJ):
    for kx in range(KOL):
        cel = np.isin(los, [i + 1 for i, (y, x) in enumerate(mid) if maat[i + 1] > 12 and int(y * RIJ / H) == ry and int(x * KOL / W) == kx])
        if not cel.any(): continue
        ruim = nd.binary_dilation(cel, iterations=4) & ((los == 0) | cel)
        st = blad.copy(); st[~ruim, 3] = 0
        qx = int(ALS.get(f'{ry}{kx}', f'{ry}{kx}')[1])
        x0, x1, y0, y1 = onder(cel); X0, X1, Y0, Y1 = [v + d for v, d in zip(onder(oa[ry * OH // RIJ:(ry + 1) * OH // RIJ, qx * OW // KOL:(qx + 1) * OW // KOL]), (kx * OW // KOL,) * 2 + (ry * OH // RIJ,) * 2)]
        s = (X1 - X0) / (x1 - x0)
        if f'{ry}{kx}' in keus.get('vol', '').split(','): s = max(s, 1)
        celb, celh = OW / KOL, OH / RIJ; bo = np.where(ruim.any(1))[0]; s = min(s, (Y1 - (ry + (UITSNEE[ry] if '--uitsnee' in sys.argv else 0)) * celh - 2) / (y1 - bo[0]))   # niet boven de cel uit
        ys, xs = np.where(ruim); L, B, R_, O = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        im = Image.fromarray(st[B:O, L:R_]); im = im.convert('RGBa').resize((max(1, round((R_ - L) * s)), max(1, round((O - B) * s))), Image.LANCZOS).convert('RGBA')
        px = round((X0 + X1) / 2 - ((x0 + x1) / 2 - L) * s); py = round(Y1 - (y1 - B) * s)
        laag = Image.new('RGBA', (OW, OH)); laag.paste(im, (px, py)); uit = Image.alpha_composite(uit, laag)
        print(ry, kx, 'schaal %.2f' % s, 'hoogte %d (was %d)' % ((y1 - y0) * s, Y1 - Y0))
uit.save(HIER + naam + '.webp', 'WEBP', quality=Q, alpha_quality=90, method=6)
