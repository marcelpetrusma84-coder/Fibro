# platform_knoppen.py (22 dec 2026, Marcel) - knipt de speelknoppen voor platformspellen uit Marcels plaat
# (tests/gen/platform-knoppen-bronnen/knoppen.png, zwarte achtergrond) en zet ze in één atlas:
# assets/platform-knoppen/atlas.webp en de plekken in platformknoppen-plekken.js. Gebruikt door platformknoppen.js.
#   python3 tests/gen/platform_knoppen.py
# De joystick wordt twee plaatjes: 'stok' (de schijf, het midden dichtgemaakt) en 'dop' (het knopje dat beweegt).
# Swap staat wel op de plaat, maar het spel kent die actie (nog) niet: die gaat niet mee.
import json, os
import cv2, numpy as np
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.normpath(os.path.join(HIER, '..', '..'))
im = cv2.imread(os.path.join(HIER, 'platform-knoppen-bronnen', 'knoppen.png'))[:, :, :3]

# naam: een punt in de knop
PUNTEN = {
  'kruis-op': (159, 85), 'kruis-links': (90, 159), 'kruis-rechts': (228, 159), 'kruis-neer': (159, 234),
  'wijd-op': (485, 80), 'wijd-links': (395, 159), 'wijd-rechts': (578, 159), 'wijd-neer': (485, 235),
  'rond-links': (409, 394), 'rond-rechts': (565, 394), 'balk': (120, 388), 'stok': (90, 540),
  'ladder-op': (409, 510), 'ladder-neer': (409, 690), 'dubbel': (565, 500), 'zak': (565, 640),
  'schoen': (777, 113), 'vleugel': (929, 113), 'pijl': (1081, 113), 'a': (1230, 70),
  'dash': (777, 271), 'ren': (929, 271), 'zwaard': (1081, 271), 'b': (1230, 230),
  'schiet': (766, 417), 'pak': (885, 417), 'glij': (1005, 417), 'knal': (1125, 417), 'vuist': (985, 645), 'x': (1143, 600), 'y': (1200, 545),
}
_, lab, stats, _ = cv2.connectedComponentsWithStats((im.max(axis=2) > 12).astype(np.uint8), connectivity=8)

def knip(punt):
    n = lab[punt[1], punt[0]]
    assert n, punt
    x, y, w, h = [int(v) for v in stats[n][:4]]
    x, y, w, h = x - 2, y - 2, w + 4, h + 4
    m = (lab[y:y+h, x:x+w] == n).astype(np.uint8) * 255
    # gaten dicht (de donkere lijnen in de knop), behalve echte openingen: die zijn groter (tussen de sporten van de ladder)
    k, gl, gs, _ = cv2.connectedComponentsWithStats((m == 0).astype(np.uint8), connectivity=4)
    for i in range(1, k):
        gx, gy, gw, gh, ga = gs[i]
        if gx > 0 and gy > 0 and gx + gw < w and gy + gh < h and ga < 25: m[gl == i] = 255
    glad = ((cv2.GaussianBlur(m, (9, 9), 0) > 165).astype(np.uint8)) * 255   # het rafelrandje van de donkere lijn glad
    alfa = cv2.GaussianBlur(glad, (3, 3), 0)
    return np.dstack([im[y:y+h, x:x+w], alfa]), (x, y)

stuk = {}
for naam, p in PUNTEN.items():
    s, (x0, y0) = knip(p)
    if naam == 'balk':   # de balk: twee helften, met de naad ertussen
        midden = 159 - x0
        stuk['balk-links'], stuk['balk-rechts'] = s[:, :midden], s[:, midden:]
    elif naam == 'stok':
        cx, cy, r = 159 - x0, 609 - y0, 49
        dop = s[cy-r-1:cy+r+2, cx-r-1:cx+r+2].copy()
        a = np.zeros(dop.shape[:2], np.uint8); cv2.circle(a, (r + 1, r + 1), r - 1, 255, -1, cv2.LINE_AA)
        dop[:, :, 3] = a; stuk['dop'] = dop
        rand = s[cy, cx + r + 6, :3].tolist()
        cv2.circle(s, (cx, cy), r + 3, [int(v * 0.72) for v in rand] + [255], -1, cv2.LINE_AA)
        stuk['stok'] = s
    else: stuk[naam] = s

B, x, y, rij = 768, 0, 0, 0
plek = {}
for naam in sorted(stuk, key=lambda n: -stuk[n].shape[0]):
    h, w = stuk[naam].shape[:2]
    if x + w > B: x, y, rij = 0, y + rij + 2, 0
    plek[naam] = [x, y, w, h]; x += w + 2; rij = max(rij, h)
vel = np.zeros((y + rij, B, 4), np.uint8)
for naam, (px, py, w, h) in plek.items(): vel[py:py+h, px:px+w] = stuk[naam]
uit = os.path.join(REPO, 'assets', 'platform-knoppen', 'atlas.webp')
os.makedirs(os.path.dirname(uit), exist_ok=True)
cv2.imwrite(uit, vel, [cv2.IMWRITE_WEBP_QUALITY, 90])
with open(os.path.join(REPO, 'platformknoppen-plekken.js'), 'w', encoding='utf-8') as f:
    f.write('// platformknoppen-plekken.js - GEMAAKT door tests/gen/platform_knoppen.py (niet met de hand veranderen).\n'
            '// Waar elke knop in assets/platform-knoppen/atlas.webp staat: [x, y, breed, hoog] in pixels; VEL = de maat van het vel.\n'
            'export const VEL = ' + json.dumps([B, vel.shape[0]]) + '\nexport const PLEKKEN = ' + json.dumps(plek) + '\n')
print(vel.shape, os.path.getsize(uit) // 1024, 'KB', len(plek), 'knoppen')
if os.environ.get('FOTO'):
    a = vel[:, :, 3:] / 255.0; cv2.imwrite(os.environ['FOTO'], (vel[:, :, :3] * a + np.array([200, 230, 200]) * (1 - a)).astype(np.uint8))
