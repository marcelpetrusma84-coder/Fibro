# stijl_zes.py (27 dec 2026, Marcel) - zes plaatjes hadden rechtsonder een sterretje (een watermerk dat al in de plaatjes
# van IsoCity zat). Marcel heeft ze opnieuw laten tekenen: stijl/bron/stijl_zes.jpg, 3 bij 2.
#   python3 tests/gen/isocity/stijl_zes.py      daarna stijl.py voor deze zes bladen
# Zet elk plaatje in de hoek rechtsonder van zijn eigen blad, precies op de maat en de plek van het oude.
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
B = os.path.dirname(os.path.abspath(__file__)) + '/stijl/bron/'; P = 'sprites_red_water_new_'
def grootste(im):
    a = np.asarray(im).astype(int); los, n = nd.label((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 110); g = np.bincount(los.ravel()); g[0] = 0
    s = nd.find_objects(los)[g.argmax() - 1]; return los == g.argmax(), (s[1].start, s[0].start, s[1].stop, s[0].stop)
zes = Image.open(B + 'stijl_zes.jpg').convert('RGB').resize((2048, 2048), Image.LANCZOS)
for i, naam in enumerate([P + 'modern', P + 'parks', P + 'parks_construction', 'mansion_alternates', P + 'farm', P + 'dense']):
    blad = Image.open(B + naam + '.jpg').convert('RGB').resize((2048, 2048), Image.LANCZOS)
    x, y = 1638, 1660; m, d = grootste(blad.crop((x, y, 2048, 2048)))
    X, Y = 20 + i % 3 * 665, 100 + i // 3 * 640; cel = zes.crop((X, Y, X + 660, Y + 600)); _, s = grootste(cel)
    leeg = Image.fromarray((nd.binary_dilation(m, iterations=8) * 255).astype(np.uint8)); blad.paste((255, 0, 255), (x, y), leeg)
    sx, sy = (d[2] - d[0]) / (s[2] - s[0]), (d[3] - d[1]) / (s[3] - s[1]); print(naam, d, 'schaal %.3f %.3f' % (sx, sy))
    nieuw = cel.crop(s).resize((d[2] - d[0], d[3] - d[1]), Image.LANCZOS); blad.paste(nieuw, (x + d[0], y + d[1]))
    blad.save(B + naam + '.jpg', quality=92)
