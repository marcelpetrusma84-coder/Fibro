# hexgl_cockpit.py (26 dec 2026, Marcel) - maakt van de twee cockpitplaatjes (Gemini, met een felgroen raam) een WebP
# met een doorzichtig raam, voor HexGP: vendor/hexgl/cockpit/liggend.webp en staand.webp.
# python3 tests/gen/hexgl_cockpit.py <liggend.jpg> <staand.jpg>
import os, sys
import numpy as np
from PIL import Image

UIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vendor', 'hexgl', 'cockpit')

def raamWeg(bestand):
    a = np.asarray(Image.open(bestand).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    groen = g - np.maximum(r, b)                       # hoeveel groen er "te veel" is: 255 in het raam, 0 op de cockpit
    alfa = 1 - np.clip((groen - 18) / 170, 0, 1)       # de rand loopt zacht over
    alfa = np.clip((alfa - 0.12) / 0.88, 0, 1)
    g = np.minimum(g, np.maximum(r, b))                # geen groene gloed op de rand
    return Image.fromarray(np.dstack([r, g, b, alfa * 255]).astype(np.uint8))

if __name__ == '__main__':
    os.makedirs(UIT, exist_ok=True)
    for bestand, naam in zip(sys.argv[1:3], ('liggend', 'staand')):
        pad = os.path.join(UIT, naam + '.webp')
        raamWeg(bestand).save(pad, quality=84, method=6)
        print(naam, os.path.getsize(pad) // 1000, 'KB')
