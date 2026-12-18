# platform_plekhouder.py (18 dec 2026, Marcel) - maakt de PLEKHOUDERS van het kale platformspel uit Stekky Studio uit
# Marcels twee blauwdruktekeningen in tests/gen/platform-plekhouder-bronnen/:
#   tegels.png   de 14 vakjes (Speler, Vijand, Muur, Plank, Stekels, Munt, Deur, Bewegend platform, Wegvallend platform,
#                Ladder, Trampoline, Superster, Extra leven, Checkpoint), elk in een gestippeld vak
#   speler.png   de speler in 4 rijen van 4: lopen, rennen, springen (buigen, afzet, zweven, landen), ladder op en neer
# Uit: assets/platform-plekhouder/atlas.webp (alles in één plaatje) en de plekken in platformplekhouder-plekken.js.
#   python3 tests/gen/platform_plekhouder.py
# Nieuwe tekeningen in hetzelfde raster: vervang de twee png's en draai dit opnieuw. Staan de vakken op een andere plek,
# pas dan VAKKEN en FRAMES aan (de gestippelde lijnen: links, boven, rechts, onder).
import os, json
HIER = os.path.dirname(os.path.abspath(__file__)); BRON = os.path.join(HIER, 'platform-plekhouder-bronnen')
REPO = os.path.normpath(os.path.join(HIER, '..', '..'))
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

# naam: (links, boven, rechts, onder) van het gestippelde vak, en hoe het in het spel staat:
#   vul   = het hele vak is de tegel (muur, plank, ...: precies één tegel, of 1 x 2 tegels)
#   figuur = alleen de figuur zelf (bijgesneden; het spel zet hem onderaan in het midden, met de goede verhouding)
VAKKEN = {
  'speler': ((68, 201, 202, 336), 'figuur'), 'vijand': ((246, 200, 381, 336), 'figuur'),
  'muur': ((426, 202, 559, 335), 'vul'), 'plank': ((604, 200, 739, 336), 'vul'),
  'stekels': ((783, 200, 918, 334), 'vul'), 'munt': ((962, 200, 1096, 336), 'figuur'),
  'deur': ((1140, 126, 1275, 335), 'figuur'),
  'bewegend': ((68, 526, 202, 661), 'vul'), 'wankel': ((246, 526, 381, 662), 'vul'),
  'ladder': ((425, 466, 560, 661), 'ladder'), 'veer': ((604, 526, 739, 661), 'vul'),
  'ster': ((783, 526, 917, 661), 'figuur'), 'hart': ((962, 526, 1096, 661), 'figuur'),
  'checkpoint': ((1140, 428, 1275, 661), 'figuur'),
}
FX = [397, 586, 776, 965]; FY = [37, 215, 393, 574]; FB = 145   # de frames van de speler
RIJEN = ['lopen', 'rennen', 'springen', 'klimmen']

def maak_vrij(bron, vak, marge, labelHoek=False, gaten=False, tol=30):
    """snijd het vak (met marge) uit, haal de gestippelde lijn en de achtergrond weg; geeft (RGBA, linksboven)"""
    L, T, R, B = vak
    x0, y0 = max(0, L - marge[0]), max(0, T - marge[1]); x1, y1 = min(bron.shape[1], R + 1 + marge[2]), min(bron.shape[0], B + 1 + marge[3])
    a = bron[y0:y1, x0:x1].copy()
    h, w, _ = a.shape
    lum = a.mean(-1)
    bg = np.median(np.concatenate([bron[0], bron[-1], bron[:, 0], bron[:, -1]]), axis=0)   # de kleur van het hele vel
    ys, xs = np.mgrid[0:h, 0:w]; X, Y = xs + x0, ys + y0
    binnenY = (Y >= T - 3) & (Y <= B + 3); binnenX = (X >= L - 3) & (X <= R + 3)
    band = (((abs(X - L) <= 3) | (abs(X - R) <= 3)) & binnenY) | (((abs(Y - T) <= 3) | (abs(Y - B) <= 3)) & binnenX)
    a[band & (lum < 200)] = bg                                    # de streepjes (de figuur zelf is lichter)
    if labelHoek: a[(X >= L + 3) & (X <= L + 34) & (Y >= T + 3) & (Y <= T + 22)] = bg   # "F01"
    lijkt = np.sqrt(((a.astype(int) - bg) ** 2).sum(-1)) < tol
    lab, n = ndimage.label(lijkt)
    randlab = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    weg = np.isin(lab, list(randlab))
    if gaten: weg |= lijkt & ndimage.binary_erosion(lijkt, iterations=1)   # ook de gaten (tussen de sporten)
    # losse kruimels (resten van de streepjes) weg
    vast, m = ndimage.label(~weg)
    if m:
        groot = ndimage.sum(np.ones_like(vast), vast, range(1, m + 1))
        for i, g in enumerate(groot, 1):
            if g < 40: weg[vast == i] = True
    alfa = np.where(weg, 0, 255).astype(np.uint8)
    alfa = np.array(Image.fromarray(alfa).filter(ImageFilter.GaussianBlur(0.6)))
    alfa[~ndimage.binary_dilation(~weg, iterations=1)] = 0
    return Image.fromarray(np.dstack([a.astype(np.uint8), alfa]), 'RGBA'), (x0, y0)

def bijgesneden(img):
    bb = img.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    return img.crop(bb), bb

tegels = np.asarray(Image.open(os.path.join(BRON, 'tegels.png')).convert('RGB'))
blad = np.asarray(Image.open(os.path.join(BRON, 'speler.png')).convert('RGB'))
stukken = {}   # naam -> (RGBA, soort)
for naam, (vak, soort) in VAKKEN.items():
    L, T, R, B = vak
    if soort == 'vul':
        img, _ = maak_vrij(tegels, vak, (0, 0, 0, 0), gaten=(naam != 'muur'))
        if naam == 'muur': img.putalpha(255)   # de muur is helemaal dicht (anders zie je naden tussen de stenen)
        stukken[naam] = (img.resize((128, 128), Image.LANCZOS), 'vul')
    elif soort == 'ladder':   # één tegel uit het midden van de ladder (boven en onder sluit hij aan)
        img, _ = maak_vrij(tegels, vak, (0, 0, 0, 0), gaten=True)
        midden = (B - T) // 2; z = R - L + 1
        stukken[naam] = (img.crop((0, midden - z // 2, z, midden - z // 2 + z)).resize((128, 128), Image.LANCZOS), 'vul')
    else:
        img, _ = maak_vrij(tegels, vak, (14, 34, 14, 3), gaten=(naam == 'checkpoint'))
        stukken[naam], _ = bijgesneden(img), None
        stukken[naam] = (stukken[naam][0], 'figuur')

# de frames: allemaal met dezelfde uitsnede (dan staat de speler in elk frame even groot en op dezelfde plek)
ruw = {}
for r, rij in enumerate(RIJEN):
    for k in range(4):
        vak = (FX[k], FY[r], FX[k] + FB, FY[r] + FB)
        img, _ = maak_vrij(blad, vak, (0, 0, 0, 0), labelHoek=True, gaten=(rij == 'klimmen'))
        ruw[rij + str(k)] = img
samen = None
for img in ruw.values():
    bb = img.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    samen = bb if samen is None else (min(samen[0], bb[0]), min(samen[1], bb[1]), max(samen[2], bb[2]), max(samen[3], bb[3]))
for n, img in ruw.items(): stukken[n] = (img.crop(samen), 'frame')
# hoe groot de robot zelf in een loopframe is (zonder streepjes en schaduw), zodat het spel hem even groot tekent als stil
hoogtes, onders = [], []
for k in range(4):
    a = np.asarray(stukken['lopen' + str(k)][0].getchannel('A')) > 40
    rijen = np.where(a.sum(1) > 6)[0]          # rijen met echt iets erin (niet alleen een dun schaduwstreepje)
    hoogtes.append(rijen[-1] - rijen[0] + 1); onders.append(a.shape[0] - 1 - rijen[-1])
ROBOT = {'hoog': int(np.median(hoogtes)), 'onder': int(np.median(onders))}

# alles in één atlas (rijen van links naar rechts)
BREED, RUIMTE = 1024, 4
plekken, x, y, rijhoog, plaats = {}, 0, 0, 0, []
for naam, (img, soort) in stukken.items():
    if x + img.width > BREED: x, y, rijhoog = 0, y + rijhoog + RUIMTE, 0
    plaats.append((naam, img, x, y)); plekken[naam] = [x, y, img.width, img.height]
    x += img.width + RUIMTE; rijhoog = max(rijhoog, img.height)
atlas = Image.new('RGBA', (BREED, y + rijhoog), (0, 0, 0, 0))
for naam, img, px, py in plaats: atlas.paste(img, (px, py))
uitmap = os.path.join(REPO, 'assets', 'platform-plekhouder'); os.makedirs(uitmap, exist_ok=True)
atlas.save(os.path.join(uitmap, 'atlas.webp'), 'WEBP', quality=88, method=6)
soorten = {n: s for n, (_, s) in stukken.items()}
with open(os.path.join(REPO, 'platformplekhouder-plekken.js'), 'w') as f:
    f.write('// platformplekhouder-plekken.js - GEMAAKT door tests/gen/platform_plekhouder.py (niet met de hand veranderen).\n')
    f.write('// Waar elk plaatje in assets/platform-plekhouder/atlas.webp staat: [x, y, breed, hoog] in pixels, en de soort\n')
    f.write('// (vul = precies de tegel, figuur = bijgesneden figuur, frame = een frame van de speler, allemaal even groot).\n')
    f.write('export const PLEKKEN = ' + json.dumps(plekken) + '\n')
    f.write('export const SOORTEN = ' + json.dumps(soorten) + '\n')
    f.write('// de robot in een frame: zo hoog (pixels) en zoveel pixels boven de onderkant van het frame\n')
    f.write('export const ROBOT = ' + json.dumps(ROBOT) + '\n')
print('atlas', atlas.size, os.path.getsize(os.path.join(uitmap, 'atlas.webp')) // 1024, 'kB')
