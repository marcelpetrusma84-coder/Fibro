# sprongbot_tegels.py (15 dec 2026) - maakt de plaatjes van Sprongbot uit Marcels Gemini-plaatjes in tests/gen/sprongbot-bronnen/:
#   tegelset.webp     het raster van tests (zelfde plek per vak als de mal uit de chat): muren, plank, blok, stekels, munt,
#                     de robot, de vriend, de vijand en de deur
#   personages.webp   het personageblad: de held, de vriend en de slijmvijand in al hun houdingen
#   achtergrond.webp  de fabriek zonder figuren (de achtergrond van het spel)
#   voorbeeld.webp    een voorbeeld van een level (de achtergrond van het startscherm)
# Uit: assets/sprongbot/tegels.webp (één atlas, 128 x 128 per vak; de plekken staan in ATLAS in sprongbot-ui.js en
# worden hieronder ook geprint), achtergrond.webp, start.webp en spelicoon/sprongbot.webp.
#   python3 tests/gen/sprongbot_tegels.py
# Een nieuwe tegelset uit Gemini (zelfde raster): vervang tegelset.webp en draai dit opnieuw. Staat het raster op een
# andere plek, pas dan K en B aan (begin van elk vak en de breedte, te vinden aan de roze lijnen).
import os
HIER = os.path.dirname(os.path.abspath(__file__)); BRON = os.path.join(HIER, 'sprongbot-bronnen'); REPO = os.path.join(HIER, '..', '..')
import numpy as np, json
from PIL import Image, ImageFilter
from scipy import ndimage
TEG = Image.open(os.path.join(BRON, 'tegelset.webp')).convert('RGB')
BLAD = Image.open(os.path.join(BRON, 'personages.webp')).convert('RGB')
K = [27, 193, 359, 525, 691, 858]; B = 139   # waar de vakken beginnen (kolommen = rijen), en hoe groot
def vak(r, k, h=1):
    x, y = K[k] + 3, K[r] + 3
    hoog = B - 6 if h == 1 else (K[r + 1] + B) - K[r] - 6
    return TEG.crop((x, y, x + B - 6, y + hoog))

def zonderAchtergrond(img, tol=34, rand=True):
    """maak de achtergrond die aan de rand vastzit doorzichtig (de donkere vlakken binnenin blijven)"""
    a = np.array(img.convert('RGB')).astype(int)
    h, w, _ = a.shape
    randpix = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(randpix, axis=0)
    lijkt = np.sqrt(((a - bg) ** 2).sum(-1)) < tol
    lab, n = ndimage.label(lijkt)
    randlab = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    weg = np.isin(lab, list(randlab))
    weg = ndimage.binary_opening(weg, iterations=1) | (weg & ndimage.binary_erosion(weg, iterations=2))
    alfa = np.where(weg, 0, 255).astype(np.uint8)
    # zachte rand
    alfa = np.array(Image.fromarray(alfa).filter(ImageFilter.GaussianBlur(0.7)))
    alfa[~ndimage.binary_dilation(~weg, iterations=1)] = 0
    out = np.dstack([a.astype(np.uint8), alfa])
    return Image.fromarray(out, 'RGBA')

def bbox(img):
    return img.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()

def plaats(img, schaal, onder=True, maat=128):
    """bijsnijden tot de figuur, schalen, en onderaan in het midden van een vak van maat x maat zetten"""
    bb = bbox(img); fig = img.crop(bb)
    w, h = max(1, round(fig.width * schaal)), max(1, round(fig.height * schaal))
    if h > maat or w > maat:
        f = min(maat / h, maat / w); w, h = round(w * f), round(h * f)
    fig = fig.resize((w, h), Image.LANCZOS)
    v = Image.new('RGBA', (maat, maat), (0, 0, 0, 0))
    v.paste(fig, ((maat - w) // 2, maat - h if onder else (maat - h) // 2), fig)
    return v

def tegel(img): return img.convert('RGBA').resize((128, 128), Image.LANCZOS)
uit = {}
uit['muurBoven'] = tegel(vak(0, 0)); uit['muurBinnen'] = tegel(vak(0, 1)); uit['blok'] = tegel(vak(0, 3))
uit['plank'] = tegel(zonderAchtergrond(vak(0, 2)))
for i, r in enumerate(['op', 'rechts', 'neer', 'links']): uit['stekel_' + r] = tegel(zonderAchtergrond(vak(1, i)))
for i in range(4): uit['munt%d' % i] = tegel(zonderAchtergrond(vak(2, i)))
deur = vak(0, 5, 2)
uit['deur'] = deur.convert('RGBA').resize((128, 256), Image.LANCZOS)
# figuren uit het personageblad (Marcel, 15 dec 2026: "ik wil deze characters in het spel"): per figuur één schaal
# (van de eerste stand), zodat springen en vallen echt anders blijven. Alleen het grootste stuk blijft (geen losse
# streepjes, sterretjes of krullen eromheen).
def blad(box, tol=30, dunWeg=False):
    img = zonderAchtergrond(BLAD.crop(box), tol=tol)
    a = np.array(img); alfa = a[..., 3] > 40
    if dunWeg:   # dunne lijntjes (van de uitleg op het blad) eraf: een dik figuur blijft heel
        alfa = ndimage.binary_opening(alfa, iterations=3)
        a[..., 3] = np.where(ndimage.binary_dilation(alfa, iterations=1), a[..., 3], 0)
    lab, n = ndimage.label(alfa)
    if n > 1:
        groot = np.argmax(ndimage.sum(alfa, lab, range(1, n + 1))) + 1
        hou = ndimage.binary_dilation(lab == groot, iterations=2)
        a[..., 3] = np.where(hou, a[..., 3], 0)
    return Image.fromarray(a, 'RGBA')
FIGUREN = {   # naam in de atlas: vak op het personageblad (links, boven, rechts, onder)
  'held': [('held_staat', (100, 385, 215, 515)), ('held_loop1', (265, 385, 380, 515)), ('held_loop2', (100, 385, 215, 515)),
           ('held_spring', (430, 375, 545, 515)), ('held_val', (100, 560, 215, 680)), ('held_juich', (255, 545, 395, 685)),
           ('held_au', (420, 545, 560, 685))],
  'vriend': [('vriend_staat', (700, 370, 800, 475)), ('vriend_loop1', (795, 370, 895, 475)), ('vriend_loop2', (700, 370, 800, 475)),
             ('vriend_spring', (895, 365, 990, 475)), ('vriend_val', (995, 365, 1085, 475)), ('vriend_juich', (1085, 365, 1185, 475)),
             ('vriend_au', (1180, 365, 1290, 475))],
  # de slijmvijand: lopen = om de beurt "patrol" en "hop" (hij huppelt), plat = verslagen
  'vijand': [('vijand_loop1', (990, 600, 1075, 672)), ('vijand_loop2', (1085, 590, 1170, 668)), ('vijand_plat', (1175, 610, 1280, 672))],
}
HOOG = {'held': 118, 'vriend': 118, 'vijand': 92}
for wie, lijst in FIGUREN.items():
    dun = wie == 'vijand'
    eerste = blad(lijst[0][1], dunWeg=dun); bb = bbox(eerste)
    schaal = HOOG[wie] / (bb[3] - bb[1])
    for naam, box in lijst: uit[naam] = plaats(blad(box, dunWeg=dun), schaal)

# de atlas: 8 kolommen, vakken van 128; de deur is 1 breed en 2 hoog
namen = [n for n in uit if n != 'deur']
KOL = 8
plek = {}
for i, n in enumerate(namen): plek[n] = [i % KOL, i // KOL, 1, 1]
rijen = (len(namen) + KOL - 1) // KOL
plek['deur'] = [KOL, 0, 1, 2]
atlas = Image.new('RGBA', ((KOL + 1) * 128, max(rijen, 2) * 128), (0, 0, 0, 0))
for n, (k, r, b, h) in plek.items(): atlas.paste(uit[n], (k * 128, r * 128))
UIT = os.path.join(REPO, 'assets', 'sprongbot'); os.makedirs(UIT, exist_ok=True)
atlas.save(os.path.join(UIT, 'tegels.webp'), 'WEBP', quality=88, method=6)
print('ATLAS =', json.dumps(plek, separators=(',', ':')))
# de achtergronden
achter = Image.open(os.path.join(BRON, 'achtergrond.webp')).convert('RGB')
achter.save(os.path.join(UIT, 'achtergrond.webp'), 'WEBP', quality=80, method=6)
Image.open(os.path.join(BRON, 'voorbeeld.webp')).convert('RGB').save(os.path.join(UIT, 'start.webp'), 'WEBP', quality=78, method=6)
# het spelicoon: de juichende robot op de fabrieksvloer, met een munt
from PIL import ImageDraw
S = 512
sp = lambda n: uit[n]
bg = achter.resize((int(achter.width * S / achter.height), S)).crop((300, 0, 300 + S, S)).convert('RGBA')
ic = bg.copy()
for x in range(0, S, 128): ic.alpha_composite(sp('muurBoven'), (x, S - 128))
ic.alpha_composite(sp('munt0').resize((150, 150)), (320, 90))
ic.alpha_composite(sp('held_juich').resize((300, 300)), (70, S - 128 - 290))
mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=110, fill=255)
rond = Image.new('RGBA', (S, S), (0, 0, 0, 0)); rond.paste(ic, (0, 0), mask)
rond.resize((128, 128), Image.LANCZOS).save(os.path.join(REPO, 'spelicoon', 'sprongbot.webp'), 'WEBP', quality=90)
print(atlas.size, len(plek), 'plaatjes')
