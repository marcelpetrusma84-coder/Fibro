"""sticker_rand.py (1 dec 2026) - geeft een sticker een nieuwe, gladde witte rand.
Gebruik: python3 tests/tools/sticker_rand.py in.webp uit.webp [los]
1. Het plaatje zelf (zonder de oude witte/beige rand) zoeken.
2. Daar een rand van vaste breedte omheen leggen, met ronde, zachte (anti-aliased) randen; kleine deukjes dicht.
3. Wit vlak met die omtrek, het plaatje er weer bovenop.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, dst = sys.argv[1], sys.argv[2]
LOS = len(sys.argv) > 3 and sys.argv[3] == 'los'   # 'los': ook crème/beige restjes (vel Winter)
R = 9.0   # randbreedte in pixels (bij 384 px)
GLAD = 6.0                                              # deukjes tot zo breed worden dichtgemaakt

im = Image.open(src).convert('RGBA')
a = np.asarray(im).astype(np.float32)
rgb, al = a[..., :3], a[..., 3]
mx, mn = rgb.max(-1), rgb.min(-1)

zichtbaar = al > 128
# oude rand: licht en bijna kleurloos (wit, crème, lichtgrijs)
randachtig = (mn > 150) & ((mx - mn) < 62) if LOS else (mn > 185) & ((mx - mn) < 45)
# oude schaduw/rand die grijzer is: alleen als hij vanaf buiten bereikbaar is (niet binnen een zwarte lijn)
def vanaf_buiten(pad):
    lab0, _ = nd.label(pad)
    ids = np.unique(lab0[~zichtbaar]); ids = ids[ids > 0]
    return np.isin(lab0, ids)
# schaduw: grijs, BUITEN de witte rand (bereikbaar vanaf doorzichtig zonder door wit te gaan)
grijs = (mn > 70) & ((mx - mn) < 45) & ~randachtig
schaduw = vanaf_buiten(~zichtbaar | grijs) & zichtbaar
# de oude witte rand: wit, bereikbaar vanaf buiten (eventueel via de schaduw)
oude_rand = vanaf_buiten(~zichtbaar | schaduw | randachtig) & randachtig
kunst = zichtbaar & ~schaduw & ~oude_rand
# gaten in de kunst (witte baard, sneeuwpop, schuim) horen bij de kunst
kunst = nd.binary_fill_holes(kunst)
# piepkleine losse stukjes (ruis van het knippen) weg
lab, n = nd.label(kunst)
if n:
    groot = nd.sum(kunst, lab, range(1, n + 1))
    hoofd = lab == (np.argmax(groot) + 1)
    afst = nd.distance_transform_edt(~hoofd)
    dichtst = nd.minimum(afst, lab, range(1, n + 1))
    houd = np.zeros(n + 1, bool)
    houd[1:] = (groot >= 15) & ~((groot < 200) & (dichtst > 35))   # verdwaalde spikkels ver weg: weg
    kunst = houd[lab]

# omtrek: kunst + R pixels, daarna sluiten (dilate GLAD, erode GLAD) voor een gladde lijn
d_kunst = nd.distance_transform_edt(~kunst)
ruim = d_kunst <= R + GLAD
d_buiten = nd.distance_transform_edt(ruim)        # afstand tot buiten de ruime vorm
vorm = d_buiten > GLAD
vorm = nd.binary_fill_holes(vorm)
# zachte rand: afstand tot de vormrand, met halve-pixel precisie via de afstand aan beide kanten
d_in = nd.distance_transform_edt(vorm)
d_uit = nd.distance_transform_edt(~vorm)
sd = np.where(vorm, d_in - 0.5, -(d_uit - 0.5))    # >0 binnen
alpha = np.clip(sd + 0.5, 0, 1)
# nog iets zachter
alpha = np.clip(nd.gaussian_filter(alpha, 0.6), 0, 1)

# kunst-dekking: kunst 1 pixel ruimer, zacht, zodat de oude antialiasing met wit meekomt
k = nd.binary_dilation(kunst, iterations=1)
kd = np.clip(nd.gaussian_filter(k.astype(np.float32), 0.7) * 1.4, 0, 1) * (al / 255.0)

wit = np.full_like(rgb, 255.0)
kleur = rgb * kd[..., None] + wit * (1 - kd[..., None])
uit = np.dstack([kleur, alpha * 255]).round().clip(0, 255).astype(np.uint8)

# past het nog in het vak? anders klein beetje verkleinen
ys, xs = np.nonzero(alpha > 0.01)
h, w = alpha.shape
img = Image.fromarray(uit, 'RGBA')
if ys.min() < 1 or xs.min() < 1 or ys.max() > h - 2 or xs.max() > w - 2:
    bbox = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    crop = img.crop(bbox)
    s = min((w - 4) / crop.width, (h - 4) / crop.height, 1)
    crop = crop.resize((max(1, round(crop.width * s)), max(1, round(crop.height * s))), Image.LANCZOS)
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    img.alpha_composite(crop, ((w - crop.width) // 2, (h - crop.height) // 2))
    print('verkleind', src)
img.save(dst, 'WEBP', quality=90, method=6)
