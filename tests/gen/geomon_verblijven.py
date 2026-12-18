# geomon_verblijven.py <bronmap> <uitmap> [controlemap]
# 18 dec 2026 (Marcel): zeven nieuwe verblijven voor geomon, Marcels plaatjes (1024 x 1024, op een lichtblauwe achtergrond).
# Per verblijf twee plaatjes van 768 x 768, zoals mand en doos (zie assets/geomon/LEESMIJ.md):
#   verblijf-<id>.webp       het hele lege verblijf, de blauwe achtergrond doorzichtig
#   verblijf-<id>-voor.webp  alleen het stuk dat vóór je geomon hoort (de rest doorzichtig)
# Welk stuk "voor" is, staat per verblijf in VERBLIJVEN bij voor: een veelhoek (x, y op het bronplaatje van 1024 px); alles van het
# verblijf binnen die veelhoek komt in het voorstukje. GAT haalt er weer een stuk uit (de deuropening van het hondenhok).
# controlemap: per verblijf een plaatje op een donkere kamerkleur met een rondje waar je geomon zit, om te controleren.
# Nodig: Pillow, numpy, opencv-python.
import sys, os
import numpy as np, cv2
from PIL import Image, ImageDraw

BRON, UIT = sys.argv[1], sys.argv[2]
CONTROLE = sys.argv[3] if len(sys.argv) > 3 else None
MAAT = 768

# zit (onder, hoogte in %: waar je geomon zit, zoals in geomon.js; alleen voor de controle), bronbestand, voorstukje (veelhoeken), gat in het voorstukje
VERBLIJVEN = {
    'tent': dict(zit=(23, 40), bron='tent.jpg',          # de reistent (draagtas) met plaid en kussen
                 voor=[[(150, 560), (262, 560), (262, 800), (760, 800), (790, 760), (875, 560), (875, 880), (150, 880)]]),
    'kooi': dict(zit=(20, 45), bron='kooi.jpg',          # de vogelkooi van messing: de onderste ring en de voet
                 voor=[[(140, 705), (885, 705), (885, 1000), (140, 1000)]]),
    'krat': dict(zit=(28, 40), bron='krat.jpg',          # de houten krat met GEOMON-bordje: de voorste plank, de staanders en de plaid
                 voor=[[(70, 710), (950, 710), (950, 840), (70, 840)],
                       [(180, 560), (250, 560), (250, 720), (180, 720)],
                       [(780, 560), (850, 560), (850, 720), (780, 720)],
                       [(180, 600), (330, 600), (470, 720), (470, 840), (180, 840)]]),
    'aquarium': dict(zit=(29, 44), bron='aquarium.jpg',  # het aquarium: het grind vooraan en de onderrand van de lijst
                     voor=[[(95, 712), (930, 712), (930, 765), (95, 765)]]),
    'nestboven': dict(zit=(22, 45), bron='nestboven.jpg',  # het nest van bovenaf, met lantaarn: de onderste rand
                      voor=[[(60, 640), (200, 640), (330, 760), (512, 790), (700, 760), (830, 640), (980, 640),
                             (980, 1000), (60, 1000)]]),
    'hondenhok': dict(zit=(26, 36), bron='hondenhok.jpg',  # het houten hondenhok met lampjes: de voorgevel, zonder de deuropening
                      voor=[[(130, 280), (900, 280), (900, 830), (130, 830)]],
                      gat=[[(358, 790), (358, 470), (380, 430), (420, 405), (470, 392), (512, 388), (554, 392), (604, 405),
                            (644, 430), (666, 470), (666, 790)]]),
    'nest': dict(zit=(43, 42), bron='nest.jpg',          # het nest van opzij: de voorste rand
                 voor=[[(80, 470), (200, 470), (330, 500), (512, 510), (700, 500), (830, 470), (950, 470),
                        (950, 760), (80, 760)]]),
}


def achtergrond(a):
    """De kleur van de achtergrond per rij (die verloopt van boven naar onder): het midden van de buitenste kolommen."""
    rand = np.concatenate([a[:, :12], a[:, -12:]], axis=1).astype(np.float32)
    rij = np.median(rand, axis=1)                        # (H, 3)
    rij = cv2.GaussianBlur(rij[:, None, :], (1, 31), 0)[:, 0, :]
    return np.repeat(rij[:, None, :], a.shape[1], axis=1)


def knip(a):
    """Alfa: 0 waar de achtergrond is (blauw en vanaf de rand bereikbaar, of een ingesloten stukje achtergrondkleur)."""
    f = a.astype(np.float32); bg = achtergrond(a)
    afstand = np.sqrt(((f - bg) ** 2).sum(2))
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    blauwig = (b - r > 45) & (b >= g) & (afstand < 120)  # achtergrond of de schaduw erop
    n, lab = cv2.connectedComponents(blauwig.astype(np.uint8), connectivity=4)
    randlabels = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    weg = np.isin(lab, list(randlabels))
    weg |= blauwig & (afstand < 34)                       # ingesloten gaatjes (tussen de tralies, takjes)
    vast = (~weg).astype(np.uint8)
    # zachte rand: 1 px kleiner en dan een beetje vervagen
    vast = cv2.morphologyEx(vast, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    alfa = cv2.GaussianBlur(cv2.erode(vast, np.ones((2, 2), np.uint8)).astype(np.float32), (3, 3), 0.8)
    # blauwe zweem aan de rand eruit halen: kleur = (pixel - (1 - alfa) * achtergrond) / alfa
    al = np.clip(alfa, 1e-3, 1)[..., None]
    schoon = np.where(al < 0.999, (f - (1 - al) * bg) / al, f)
    # de schaduw onder het verblijf (blauwig en donkerder dan de achtergrond, vast aan de achtergrond): zwart en
    # half doorzichtig, zodat hij op de vloer van de kamer gewoon een schaduw is (geen blauwe vlek)
    zweem = ((b - r > 10) & (b >= g - 5)).astype(np.uint8)
    n, lab = cv2.connectedComponents(zweem, connectivity=8)
    randlabels = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    schaduw = np.isin(lab, list(randlabels)) & (alfa > 0.01)
    L = f.mean(2); Lbg = bg.mean(2)
    sa = np.clip((1 - L / Lbg) * 0.8, 0, 0.35)   # licht: de widget tekent zelf ook een schaduw
    schoon[schaduw] = 0
    alfa = np.where(schaduw, np.minimum(alfa, sa), alfa)
    out = np.dstack([np.clip(schoon, 0, 255), alfa * 255]).astype(np.uint8)
    return out


def masker(vlakken, maat=1024):
    m = Image.new('L', (maat, maat), 0); d = ImageDraw.Draw(m)
    for v in vlakken: d.polygon(v, fill=255)
    return np.asarray(m)


os.makedirs(UIT, exist_ok=True)
if CONTROLE: os.makedirs(CONTROLE, exist_ok=True)
for vid, v in VERBLIJVEN.items():
    a = np.asarray(Image.open(os.path.join(BRON, v['bron'])).convert('RGB'))
    heel = knip(a)
    m = masker(v['voor']).astype(np.float32) / 255
    if v.get('gat'): m *= 1 - masker(v['gat']).astype(np.float32) / 255
    m = cv2.GaussianBlur(m, (3, 3), 0.7)
    voor = heel.copy(); voor[..., 3] = (heel[..., 3].astype(np.float32) * m).astype(np.uint8)
    for naam, plaatje in ((f'verblijf-{vid}', heel), (f'verblijf-{vid}-voor', voor)):
        im = Image.fromarray(plaatje, 'RGBA').resize((MAAT, MAAT), Image.LANCZOS)
        im.save(os.path.join(UIT, naam + '.webp'), 'WEBP', quality=82, method=6)
    if CONTROLE:
        bg = Image.new('RGBA', (1024, 1024), (216, 200, 173, 255))
        bg.alpha_composite(Image.fromarray(heel, 'RGBA'))
        rood = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); o, h = v['zit']; y1 = 1024 * (1 - o / 100); y0 = y1 - 1024 * h / 100; bw = 0.4 * (y1 - y0)
        ImageDraw.Draw(rood).ellipse((512 - bw, y0, 512 + bw, y1), fill=(220, 40, 40, 255))
        bg.alpha_composite(rood)
        bg.alpha_composite(Image.fromarray(voor, 'RGBA'))
        bg.convert('RGB').resize((512, 512)).save(os.path.join(CONTROLE, vid + '.png'))
    print('klaar:', vid)
