# tijdperk.py (27 dec 2026, Marcel) - een blad met oude gebouwen van IsoCity (public/assets/ages/) klaarmaken voor Stekstad.
#   python3 tests/gen/isocity/tijdperk.py <map met isometric-city>
# Die bladen hebben een rode achtergrond, en veel daken zijn ook roodachtig: gewoon "rood eruit" geeft gaten in de daken.
# Daarom alleen het rood dat aan de rand vastzit (of heel zuiver rood is), en de randjes krijgen de kleur van het gebouw.
# Het resultaat gaat met een roze achtergrond naar stijl/bron/, en stijl.py zet elk gebouw daarna op dezelfde plek als in
# het gewone blad. Het sterretje van Gemini rechtsonder wordt bedekt met een stukje gras van de andere kant.
# Tekent Marcel een tijdperk zelf opnieuw? Zet dat in stijl/bron/<naam>.jpg en draai alleen stijl.py.
import sys, os, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HIER = os.path.dirname(os.path.abspath(__file__)); BRON = sys.argv[1] + '/public/assets/ages/'
vak = lambda ry, kx, H, W: (slice(ry * H // 6, (ry + 1) * H // 6), slice(kx * W // 5, (kx + 1) * W // 5))
for naam, blad in (('tijd_m', 'medeival'), ('tijd_s', 'industrial')):
    p = BRON + blad; im = Image.open(p + ('.webp' if os.path.exists(p + '.webp') else '.png')).convert('RGB'); a = np.asarray(im).astype(float)
    r, m = a[..., 0], np.maximum(a[..., 1], a[..., 2])
    # zuiver rood, ook als er schaduw op ligt. Waar je door iets heen kijkt (palen, buizen, blaadjes) is het rood wat doffer
    H, W = r.shape; grens = np.full((H, W), .36 if naam == 'tijd_s' else .2)
    if naam == 'tijd_m':
        for ry, kx in ((2, 1), (3, 0), (4, 4)): grens[vak(ry, kx, H, W)] = .36
    else: grens[vak(0, 3, H, W)] = .1   # de rode deuren van de brandweer blijven
    rood = (r > 45) & (m < r * grens)
    los, n = nd.label(rood); rand = set(np.unique(np.r_[los[0], los[-1], los[:, 0], los[:, -1]])) - {0}
    licht = nd.maximum(r, los, range(n + 1)); dik = np.bincount(los.ravel()); weg = np.isin(los, [i for i in range(1, n + 1) if i in rand or (licht[i] > 140 and dik[i] > 6)])
    # rood met schaduw wordt een doorzichtige zwarte schaduw (roze maal hoe licht het rood nog was), iets zachter
    s = 1 - (1 - np.clip(r / 245, 0, 1)) * .75
    bij = nd.binary_dilation(weg, iterations=4) & ~weg
    k = np.where(bij, np.clip((r - m * 1.3 - 18) / 190, 0, 1), 0)[..., None]
    kleur = np.clip((a - k * np.array([255, 0, 0])) / np.maximum(1 - k, .15), 0, 255)
    te = np.where(bij, np.clip(kleur[..., 0] - np.maximum(kleur[..., 1], kleur[..., 2]) * 1.45, 0, None), 0); kleur[..., 0] -= te
    # rode randjes aan blaadjes en palen
    ver = nd.distance_transform_edt(~weg) < 14; top = kleur[..., 1] * 1.08 + 4
    gloed = ver & ~weg & (kleur[..., 0] > np.maximum(kleur[..., 1], kleur[..., 2]) * 1.6); groen = np.zeros((H, W), bool)
    for ry, kx in ((3, 0), (3, 1), (3, 2), (2, 4), (1, 1), (1, 2), (5, 2), (5, 3), (2, 1)) if naam == 'tijd_m' else ((1, 0), (1, 1), (3, 0), (2, 1), (2, 4), (5, 4)): groen[vak(ry, kx, H, W)] = True
    kleur[..., 0] = np.where(gloed & groen, np.minimum(kleur[..., 0], top), kleur[..., 0])
    uit = np.where(weg[..., None], np.dstack([s * 255, s * 0, s * 255]), kleur * (1 - k) + np.array([255, 0, 255]) * k).astype(np.uint8)
    # het sterretje: gespiegeld stuk van de linkerkant van hetzelfde gebouw
    cb, ch = W / 5, H / 6; x0, x1, y0, y1 = [round(v) for v in (4.62 * cb, 4.94 * cb, 5.5 * ch, 5.86 * ch)]
    d = round(9 * cb); uit[y0:y1, x0:x1] = uit[y0:y1, d - x1:d - x0][:, ::-1]
    Image.fromarray(uit).save(f'{HIER}/stijl/bron/{naam}.jpg', quality=93, subsampling=0)
    subprocess.run([sys.executable, HIER + '/stijl.py', naam, HIER + '/stijl/sprites_red_water_new.webp', '--q=74', '--vol=00,01', '--uitsnee'], check=True)
