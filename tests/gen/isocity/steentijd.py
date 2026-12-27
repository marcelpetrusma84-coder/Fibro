# steentijd.py (27 dec 2026, Marcel) - de steentijd van Stekstad, door Marcel getekend met Gemini, klaarmaken.
#   python3 tests/gen/isocity/steentijd.py
# stijl/bron/stijl_steentijd.jpg (5 bij 4 gebouwen op roze) -> elk gebouw op de plek van IsoCity (5 bij 6, zie PLEK) in
# stijl/bron/tijd_o.png, en stijl.py zet ze daarna even breed en op dezelfde plek als het gewone blad (stijl/tijd_o.webp).
# stijl/bron/stijl_oer.jpg (4 bij 3: drager, slee / ossenslee, jager / vlot, kano; steeds van voren en van achteren)
# -> stijl/stijl_oer.webp (6 rijen van 2). De eerste kano voer naar linksonder en is gespiegeld; mensen zijn wat kleiner.
import os, sys, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from stijl_voertuigen import losmaken
HIER = os.path.dirname(os.path.abspath(__file__)); S = HIER + '/stijl/'
# rij en kolom op het blad van IsoCity : nummer van het gebouw (0 tot 19, van linksboven naar rechtsonder)
PLEK = {'00': 3, '01': 6, '03': 14, '04': 12, '13': 0, '14': 13, '20': 15, '21': 11, '22': 10, '31': 1, '32': 2, '33': 0, '34': 6, '40': 5, '41': 9, '42': 7, '43': 8, '44': 4, '50': 19, '52': 17, '53': 16, '54': 18}
b = Image.open(S + 'bron/stijl_steentijd.jpg').convert('RGB'); B, H = b.width / 5, b.height / 4
a = np.asarray(b).astype(int); vol = np.minimum(a[..., 0], a[..., 2]) - a[..., 1] < 150; los, n = nd.label(vol, np.ones((3, 3))); mid = nd.center_of_mass(vol, los, range(1, n + 1))
def gebouw(i):   # alles wat bij dit gebouw hoort, ook losse rook en vonken
    m = np.isin(los, [k + 1 for k, (y, x) in enumerate(mid) if int(y / H) * 5 + int(x / B) == i]); ruim = nd.binary_dilation(m, iterations=5) & ((los == 0) | m)
    ys, xs = np.where(ruim); c = np.where(ruim[..., None], a, [255, 0, 255])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; return Image.fromarray(c.astype(np.uint8))
W = 2050; uit = Image.new('RGB', (W, 2052), (255, 0, 255))
for plek, i in PLEK.items():
    im = gebouw(i); f = min(1.7, 334 / im.height); im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
    uit.paste(im, (int(plek[1]) * 410 + (410 - im.width) // 2, (int(plek[0]) + 1) * 342 - im.height - 4))
uit.save(S + 'bron/tijd_o.png')   # tussenstap, hieronder weer weg
subprocess.run([sys.executable, HIER + '/stijl.py', 'tijd_o', S + 'sprites_red_water_new.webp', '--q=76', '--uitsnee', '--als=44:42', '--vol=00,01,21'], check=True); os.remove(S + 'bron/tijd_o.png')

v = Image.fromarray(losmaken(S + 'bron/stijl_oer.jpg')); C = v.width // 4; blad = Image.new('RGBA', (512, 6 * 256))
MAAT = [.66, .92, .92, .66, .9, .92]
for i in range(6):
    for z in (0, 1):
        c = v.crop(((i % 2 * 2 + z) * C, i // 2 * C, (i % 2 * 2 + z + 1) * C, (i // 2 + 1) * C))
        if (i, z) == (5, 0): c = c.transpose(Image.FLIP_LEFT_RIGHT)
        c = c.crop(c.getbbox()); f = min(236 / c.width, 200 / c.height) * MAAT[i]; c = c.convert('RGBa').resize((round(c.width * f), round(c.height * f)), Image.LANCZOS).convert('RGBA')
        blad.paste(c, (z * 256 + (256 - c.width) // 2, i * 256 + 214 - c.height if i in (0, 3) else i * 256 + 140 - c.height // 2))   # mensen staan met hun voeten op het pad
blad.save(S + 'stijl_oer.webp', 'WEBP', quality=88, alpha_quality=92, method=6)
