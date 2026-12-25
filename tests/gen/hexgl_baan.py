# hexgl_baan.py (25 dec 2026, Marcel) - maakt de lijn over de baan van HexGL (hexgl-baan.js), voor de computerschepen,
# de power-ups en je plaats in de race.
#
#   python3 -I tests/gen/hexgl_baan.py vendor/hexgl hexgl-baan.js
#
# Hoe: de botsingskaart van de baan (textures/tracks/cityscape/collision.webp, 2048 x 2048, wit = baan) is één gesloten
# lus. Vanaf de startplek lopen we in kleine stapjes door het midden van die gang (op een cirkel om het punt zoeken we
# het witte stuk recht vooruit en nemen het midden daarvan), tot we weer bij de start zijn. Daarna maken we de lijn
# glad, leggen de punten op gelijke afstand, meten hoe breed de baan is en hoe hoog (de hoogtekaart, zoals
# ShipControls.heightCheck rekent). Een wereldpunt (x, z) ligt op pixel (1024 + x * 2048/6000, 1024 + z * 2048/6000).
# Nodig: pip install pillow numpy
import math, sys, json
import numpy as np
from PIL import Image

RATIO = 2048.0 / 6000.0
SPAWN = (-1134 * 2, -443 * 2)       # Cityscape.spawn (x, z)
AFSTAND = 40.0                      # wereldeenheden tussen twee punten van de lijn


def laad(map_, naam):
    return np.asarray(Image.open(map_ + '/textures/tracks/cityscape/' + naam + '.webp').convert('RGB'), dtype=np.int64)


def main(map_, uit):
    col = laad(map_, 'collision')
    wit = col[..., 0] >= 255
    hoog = laad(map_, 'height')
    H, W = wit.shape
    naar_px = lambda x, z: (W / 2 + x * RATIO, H / 2 + z * RATIO)
    naar_wereld = lambda px, pz: ((px - W / 2) / RATIO, (pz - H / 2) / RATIO)
    is_wit = lambda px, pz: 0 <= int(round(px)) < W and 0 <= int(round(pz)) < H and wit[int(round(pz)), int(round(px))]

    px, pz = naar_px(*SPAWN)
    assert is_wit(px, pz), 'de startplek ligt niet op de baan'
    richting = math.pi / 2            # naar onderen in het plaatje (z groter): zo rijdt het schip bij de start
    R, STAP = 26.0, 6.0
    punten = [(px, pz)]
    for stap in range(20000):
        hoeken = [richting + math.radians(a) for a in range(-100, 101, 2)]
        aan = [is_wit(px + R * math.cos(h), pz + R * math.sin(h)) for h in hoeken]
        stukken, begin = [], None
        for i, w in enumerate(aan + [False]):
            if w and begin is None: begin = i
            if not w and begin is not None: stukken.append((begin, i - 1)); begin = None
        if not stukken: raise SystemExit('vast op stap %d bij (%d, %d)' % (stap, px, pz))
        beste = min(stukken, key=lambda s: abs((s[0] + s[1]) / 2 - 50))
        h = hoeken[(beste[0] + beste[1]) // 2]
        richting = h
        px, pz = px + STAP * math.cos(h), pz + STAP * math.sin(h)
        punten.append((px, pz))
        if stap > 300 and math.dist((px, pz), punten[0]) < STAP * 1.5:
            break
    else:
        raise SystemExit('de lus sluit niet')
    p = np.array(punten[:-1])
    # glad maken (rondom, want het is een lus)
    for _ in range(3):
        p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
    # op gelijke afstand (in wereldeenheden)
    w = np.array([naar_wereld(a, b) for a, b in p])
    seg = np.linalg.norm(np.roll(w, -1, 0) - w, axis=1)
    totaal = seg.sum()
    n = int(totaal // AFSTAND)
    cum = np.concatenate([[0], np.cumsum(seg)])
    lijn = []
    for i in range(n):
        d = i * totaal / n
        k = np.searchsorted(cum, d, side='right') - 1
        t = (d - cum[k]) / seg[k]
        a, b = w[k], w[(k + 1) % len(w)]
        lijn.append(a + (b - a) * t)
    lijn = np.array(lijn)
    # breedte en hoogte
    uit_punten = []
    for i, (x, z) in enumerate(lijn):
        dx, dz = lijn[(i + 1) % n] - lijn[i - 1]
        L = math.hypot(dx, dz); nx, nz = -dz / L, dx / L
        def tot_rand(teken):
            for s in range(0, 400, 2):
                qx, qz = naar_px(x + teken * nx * s, z + teken * nz * s)
                if not is_wit(qx, qz): return s
            return 400
        links, rechts = tot_rand(1), tot_rand(-1)
        hx, hz = naar_px(x, z)
        c = hoog[min(H - 1, max(0, int(round(hz)))), min(W - 1, max(0, int(round(hx))))]
        y = (c[0] + c[1] * 255 + c[2] * 255 * 255) / 10.0 + 4.0
        uit_punten.append([round(float(x), 1), round(float(y), 1), round(float(z), 1), min(links, rechts)])
    lengte = round(float(totaal), 1)
    smal = min(q[3] for q in uit_punten)
    tekst = ('// hexgl-baan.js - de lijn over de baan Cityscape van HexGL: ' + str(n) + ' punten op ' + str(int(AFSTAND)) +
             ' eenheden van elkaar, als [x, y, z, halve breedte].\n// GEMAAKT door tests/gen/hexgl_baan.py uit de botsing- en hoogtekaart'
             ' (vendor/hexgl/textures/tracks/cityscape/). Niet met de hand veranderen.\n'
             'export const LENGTE = ' + str(lengte) + '\nexport const LIJN = ' + json.dumps(uit_punten, separators=(',', ':')) + '\n')
    open(uit, 'w').write(tekst)
    print('%d punten, lengte %.0f, smalste halve breedte %d, hoogte %.0f-%.0f' % (n, lengte, smal, min(q[1] for q in uit_punten), max(q[1] for q in uit_punten)))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('gebruik: python3 -I tests/gen/hexgl_baan.py vendor/hexgl hexgl-baan.js')
    main(sys.argv[1], sys.argv[2])
