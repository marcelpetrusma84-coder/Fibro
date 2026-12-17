#!/usr/bin/env python3
"""Maakt het apparaat van de Geomon-radar uit Marcels plaatje (17 dec 2026, met Gemini gemaakt).

    python3 tests/gen/geomon_radartoestel.py <plaatje.jpg>

- assets/geomon/radar-toestel.webp  het apparaat; de twee magenta vlakken (het ronde glas en het schermpje) doorzichtig

Marcels plaatje is 672 x 1456 met een donkerpaarse achtergrond (#1A0A2E) en twee vlakken in effen magenta (#FF00FF).
Het script haalt de bovenste 165 pixels achtergrond weg (de antenne is eraf, dus daar staat niets), maakt het magenta
doorzichtig (ook het randje van de jpeg), wist het naaldje van de meter (dat tekent de radar zelf: hij wijst van koud
naar warm) en maakt het 1,5 keer zo groot. De plekken in geomonradarscherm.js (TOESTEL_B x TOESTEL_H = 672 x 1291)
horen bij deze uitsnede: maak je een nieuw plaatje, meet dan de vlakken opnieuw.
"""
import sys
from pathlib import Path
import numpy as np
import cv2

BOVEN = 165                                   # zoveel pixels achtergrond boven het apparaat
UIT = Path(__file__).resolve().parents[2] / 'assets' / 'geomon' / 'radar-toestel.webp'


def maak(bron, uit=UIT):
    im = cv2.imread(str(bron))[BOVEN:, :, :]
    b, g, r = [im[:, :, i].astype(np.float32) for i in range(3)]
    k = np.minimum(r, b) - g                  # hoe magenta: hoog = doorzichtig
    alfa = np.clip((170 - k) / 90, 0, 1)
    gat = cv2.dilate((alfa < 0.5).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    alfa[gat] = 0
    zweem = np.clip(k, 0, None) * (alfa < 0.999)          # het roze randje eruit
    beeld = np.dstack([np.clip(b - zweem * 0.8, 0, 255), g, np.clip(r - zweem * 0.8, 0, 255)]).astype(np.uint8)
    # het naaldje van de meter (in het origineel x 392..428, y 1262..1285) wegpoetsen
    y0, y1 = 1262 - BOVEN, 1285 - BOVEN
    grijs = cv2.cvtColor(beeld[y0:y1, 392:428], cv2.COLOR_BGR2GRAY)
    masker = np.zeros(beeld.shape[:2], np.uint8)
    masker[y0:y1, 392:428] = (grijs < 140).astype(np.uint8) * 255
    beeld = cv2.inpaint(beeld, cv2.dilate(masker, np.ones((3, 3), np.uint8)), 3, cv2.INPAINT_TELEA)
    rgba = np.dstack([beeld, (alfa * 255).astype(np.uint8)])
    rgba = cv2.resize(rgba, (1008, int(rgba.shape[0] * 1.5)), interpolation=cv2.INTER_LANCZOS4)
    cv2.imwrite(str(uit), rgba, [cv2.IMWRITE_WEBP_QUALITY, 85])
    print(uit, rgba.shape[1], 'x', rgba.shape[0])


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    maak(sys.argv[1])
