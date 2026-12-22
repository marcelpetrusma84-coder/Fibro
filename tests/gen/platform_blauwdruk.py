# platform_blauwdruk.py (22 dec 2026, Marcel) - maakt van Marcels blauwdruk-achtergrond
# (tests/gen/platform-plekhouder-bronnen/blauwdruk.png, 1600 x 600) een naadloos rooster:
# assets/platform-plekhouder/blauwdruk.webp, 320 x 320 pixels = precies 3 x 3 grote vakjes (een vakje is 106,67 pixels).
# De lijn van een vakje ligt op de rand van het plaatje (0,0). De liniaal langs de rand en de donkere hoeken gaan eraf,
# anders zie je bij elke herhaling een naad. Gebruikt door platformblauwdruk.js.
#   python3 tests/gen/platform_blauwdruk.py
import os
import cv2, numpy as np
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.normpath(os.path.join(HIER, '..', '..'))
im = cv2.imread(os.path.join(HIER, 'platform-plekhouder-bronnen', 'blauwdruk.png'))[:, :, :3].astype(np.float32)
Z, X0, Y0, LIJN = 320, 640, 200, 320   # 3 vakjes; op x = 640 en y = 320 ligt een grote lijn
stuk = im[Y0:Y0+Z, X0:X0+Z]
# het verloop (licht in het midden) weg: per kanaal een vlak eraf dat alleen langzaam verandert
yy, xx = np.mgrid[0:Z, 0:Z] / Z - 0.5
A = np.stack([np.ones(Z * Z), xx.ravel(), yy.ravel(), (xx ** 2).ravel(), (yy ** 2).ravel()], 1)
for k in range(3):
    donker = stuk[:, :, k] <= np.percentile(stuk[:, :, k], 60)   # alleen de ondergrond, niet de lijnen
    c, *_ = np.linalg.lstsq(A[donker.ravel()], stuk[:, :, k].ravel()[donker.ravel()], rcond=None)
    stuk[:, :, k] -= (A @ c).reshape(Z, Z) - c[0]
stuk = np.roll(stuk, -(LIJN - Y0), axis=0)
uit = os.path.join(REPO, 'assets', 'platform-plekhouder', 'blauwdruk.webp')
cv2.imwrite(uit, np.clip(stuk, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92])
print(os.path.getsize(uit), 'bytes')
if os.environ.get('FOTO'): cv2.imwrite(os.environ['FOTO'], np.tile(cv2.imread(uit), (2, 3, 1)))
