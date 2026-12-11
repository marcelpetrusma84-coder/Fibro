# naar_webp.py (11 dec 2026) - maakt van een groot PNG-plaatje een WebP dat er hetzelfde uitziet, maar 5 tot 10 keer
# kleiner is. Gebruikt voor de tafels, bierpullen en kaarsen van Koningsjacht en de schaakkamer (30 MB -> 3,5 MB).
#
#   python3 tests/gen/naar_webp.py assets/koningsjacht/nieuw-plaatje.png [meer.png ...]
#
# Per plaatje: zet <naam>.webp naast de PNG en meet hoeveel het verschilt (PSNR; boven 35 dB zie je geen verschil,
# bij doorzichtige plaatjes alleen gemeten waar het plaatje te zien is). Is het verschil te groot, dan probeert hij een
# hogere kwaliteit. De PNG blijft staan: haal hem zelf weg (git rm) als de app hem niet meer gebruikt, en zet in de
# code .png -> .webp (met een hoger ?v= bij het script, zie tests/tools/controleer-versies.mjs).
# Nodig: pip install pillow numpy
import os, sys
import numpy as np
from PIL import Image


def psnr(origineel, nieuw):
    a = np.asarray(origineel.convert('RGBA'), dtype=np.float64)
    b = np.asarray(nieuw.convert('RGBA'), dtype=np.float64)
    if origineel.mode == 'RGBA':  # alleen wat te zien is telt
        a3, b3 = a[..., :3] * a[..., 3:4] / 255, b[..., :3] * b[..., 3:4] / 255
    else:
        a3, b3 = a[..., :3], b[..., :3]
    mse = ((a3 - b3) ** 2).mean()
    return 99.0 if mse == 0 else 10 * np.log10(255 ** 2 / mse)


def naar_webp(pad, minimum_psnr=35.0):
    im = Image.open(pad)
    im.load()
    doorzichtig = im.mode in ('RGBA', 'LA', 'P') and 'A' in im.convert('RGBA').getbands()
    uit = os.path.splitext(pad)[0] + '.webp'
    for kwaliteit in (85, 90, 95):
        if doorzichtig:
            im.convert('RGBA').save(uit, 'WEBP', quality=kwaliteit, method=6, alpha_quality=100)
        else:
            im.convert('RGB').save(uit, 'WEBP', quality=kwaliteit, method=6)
        terug = Image.open(uit)
        terug.load()
        p = psnr(im if doorzichtig else im.convert('RGB'), terug)
        if p >= minimum_psnr:
            break
    voor, na = os.path.getsize(pad), os.path.getsize(uit)
    print('%-50s %6d KB -> %5d KB  (kwaliteit %d, PSNR %.1f dB)' % (pad, voor // 1024, na // 1024, kwaliteit, p))
    return uit


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__ or 'gebruik: python3 tests/gen/naar_webp.py plaatje.png [...]')
    for pad in sys.argv[1:]:
        naar_webp(pad)
