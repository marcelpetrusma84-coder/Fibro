# stijl_voertuigen.py (27 dec 2026, Marcel) - een blad met voertuigen op roze (4 bij 4: 8 voertuigen, elk eerst rijdend naar
# rechtsonder en dan naar rechtsboven) klaarmaken: het roze eruit, schaduw blijft, en 8 rijen van 2 onder elkaar.
#   python3 tests/gen/isocity/stijl_voertuigen.py
# stijl_karren: hooikar, huifkar, vaten, wachter / koets, paardenbus, kolenwagen, brandspuit (tijd.ts, karRij)
# stijl_handel: koopvaarder, driemaster / raderboot, containerschip / stoomlocomotief, wagon / diesellocomotief, vrachtwagen
import os, numpy as np
from PIL import Image
S = os.path.dirname(os.path.abspath(__file__)) + '/stijl/'
def losmaken(pad):
    a = np.asarray(Image.open(pad).convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    k = np.clip((np.minimum(r, b) - g) / 235, 0, 1); k[k < .13] = 0
    rgb = (a - k[..., None] * np.array([255, 0, 255])) / np.maximum(1 - k, .08)[..., None]
    te = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None); rgb[..., 0] -= te; rgb[..., 2] -= te
    al = 1 - k; al[al < .1] = 0
    return np.dstack([rgb.clip(0, 255), al * 255]).astype(np.uint8)
def onderElkaar(v, rijen=8):
    C = v.shape[0] // 4; blad = Image.new('RGBA', (2 * C, rijen * C))
    for i in range(8):
        for z in (0, 1): blad.paste(Image.fromarray(v[i // 2 * C:(i // 2 + 1) * C, (i % 2 * 2 + z) * C:(i % 2 * 2 + z + 1) * C]), (z * C, i * C))
    return blad
if __name__ == '__main__':
    for naam in ('stijl_karren', 'stijl_handel'):
        blad = onderElkaar(losmaken(S + 'bron/' + naam + '.jpg')); blad.save(S + naam + '.webp', 'WEBP', quality=86, alpha_quality=92, method=6); print(naam, blad.size, os.path.getsize(S + naam + '.webp'))
