# hexgl_plaatjes.py (25 dec 2026, Marcel) - maakt de plaatjes van HexGL lichter voor de telefoon.
#
#   python3 -I tests/gen/hexgl_plaatjes.py vendor/hexgl
#
# Eerst kopieer je textures/ en textures.full/ uit HexGL (github.com/marginsystems/HexGL, MIT) naar vendor/hexgl/.
# Dit script zet dan elk JPG- en PNG-plaatje om naar WebP: de laagste kwaliteit die er nog hetzelfde uitziet (PSNR van
# minstens 38 dB; bij doorzichtige plaatjes alleen gemeten waar het plaatje te zien is). Wordt het niet kleiner, dan
# blijft het origineel. De botsingskaart en de hoogtekaart (collision.png, height.png) worden verliesvrije WebP: daar
# leest het spel de pixels zelf uit, en die moeten precies kloppen (in de browser nagemeten: elke pixel gelijk). Het
# origineel wordt weggehaald; zet daarna in
# vendor/hexgl/bkcore/hexgl/tracks/Cityscape.js .jpg/.png -> .webp (de lijst hieronder zegt welke).
# Nodig: pip install pillow numpy
import os, sys
import numpy as np
from PIL import Image

BLIJFT = {'collision.png', 'height.png'}


def psnr(a, b, doorzichtig):
    x = np.asarray(a.convert('RGBA'), dtype=np.float64)
    y = np.asarray(b.convert('RGBA'), dtype=np.float64)
    if doorzichtig:
        x3, y3 = x[..., :3] * x[..., 3:4] / 255, y[..., :3] * y[..., 3:4] / 255
        alfa = ((x[..., 3] - y[..., 3]) ** 2).mean()
    else:
        x3, y3, alfa = x[..., :3], y[..., :3], 0
    mse = ((x3 - y3) ** 2).mean() + alfa
    return 99.0 if mse == 0 else 10 * np.log10(255 ** 2 / mse)


def zet_om(pad):
    im = Image.open(pad); im.load()
    doorzichtig = 'A' in im.convert('RGBA').getbands() and im.convert('RGBA').getextrema()[3][0] < 255
    bron = im.convert('RGBA' if doorzichtig else 'RGB')
    doel = os.path.splitext(pad)[0] + '.webp'
    for q in (80, 85, 90, 95):
        bron.save(doel, 'WEBP', quality=q, method=6, alpha_quality=100)
        nieuw = Image.open(doel); nieuw.load()
        if psnr(bron, nieuw, doorzichtig) >= 38:
            break
    oud, kl = os.path.getsize(pad), os.path.getsize(doel)
    if kl >= oud:
        os.remove(doel)
        return pad, oud, oud
    os.remove(pad)
    return doel, oud, kl


def main(map_):
    totaal_oud = totaal_nieuw = 0
    for wortel in ('textures', 'textures.full'):
        for d, _, namen in os.walk(os.path.join(map_, wortel)):
            for n in sorted(namen):
                if not n.lower().endswith(('.jpg', '.jpeg', '.png')):
                    continue
                pad = os.path.join(d, n)
                if n in BLIJFT:   # verliesvrij: elke pixel blijft precies gelijk
                    oud = os.path.getsize(pad); doel = os.path.splitext(pad)[0] + '.webp'
                    Image.open(pad).convert('RGB').save(doel, 'WEBP', lossless=True, method=6, exact=True)
                    os.remove(pad); kl = os.path.getsize(doel); totaal_oud += oud; totaal_nieuw += kl
                    print('%-60s %7d -> %7d  %s (verliesvrij)' % (os.path.relpath(pad, map_), oud, kl, os.path.basename(doel)))
                    continue
                nieuw, oud, kl = zet_om(pad)
                totaal_oud += oud; totaal_nieuw += kl
                print('%-60s %7d -> %7d  %s' % (os.path.relpath(pad, map_), oud, kl, os.path.basename(nieuw)))
    print('samen: %.1f MB -> %.1f MB' % (totaal_oud / 1e6, totaal_nieuw / 1e6))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('gebruik: python3 -I tests/gen/hexgl_plaatjes.py vendor/hexgl')
    main(sys.argv[1])
