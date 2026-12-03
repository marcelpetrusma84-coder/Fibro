# muziekskins_bouw.py (3 dec 2026, Marcel) - tekent de eerste twee skins van de muziekspeler (muziekwidget.js) en
# drukt hun plekken af voor muziekskins.js:
#   cassette  een cassettedeck in Stekky-paars, met twee spoeltjes die draaien als de muziek speelt
#   platen    een platenspeler in hout, met een plaat die draait
# Een skin van Marcel zelf (bijvoorbeeld uit Gemini) heeft dit script niet nodig: zet het plaatje in muziekskins/ en
# de plekken in muziekskins.js (later met de skinmeter in Stekky Studio).
# Ook: muziekskins-mal.png, een "mal" met de vakken in kleur (schermpje, play-knop, draaiende delen) als voorbeeld
# voor wie zelf een skin ontwerpt.
# python3 -I tests/gen/muziekskins_bouw.py <map van de app>
import sys, os, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

UIT = sys.argv[1] if len(sys.argv) > 1 else '.'
S = 2                     # tekenen op dubbele grootte, dan verkleinen (gladde randen)
W, H = 640, 320


def rr(d, box, r, **kw): d.rounded_rectangle([v * S for v in box], radius=r * S, **kw)
def cirkel(d, cx, cy, r, **kw): d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], **kw)


def verloop(w, h, boven, onder):
    im = Image.new('RGB', (w, h))
    px = im.load()
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(round(boven[i] + (onder[i] - boven[i]) * t) for i in range(3))
        for x in range(w): px[x, y] = c
    return im


def spoel(d, cx, cy, r, licht, donker):
    """een spoeltje met zes tandjes, zodat je ziet dat het draait"""
    cirkel(d, cx, cy, r, fill=donker)
    cirkel(d, cx, cy, r * 0.78, fill=licht)
    cirkel(d, cx, cy, r * 0.42, fill=donker)
    for i in range(6):
        a = i * math.pi / 3
        x, y = cx + math.cos(a) * r * 0.3, cy + math.sin(a) * r * 0.3
        cirkel(d, x, y, r * 0.09, fill=licht)


def plek(box):            # [x0, y0, x1, y1] in pixels -> [links, boven, breedte, hoogte] in procenten
    x0, y0, x1, y1 = box
    return [round(x0 / W * 100, 2), round(y0 / H * 100, 2), round((x1 - x0) / W * 100, 2), round((y1 - y0) / H * 100, 2)]


def cassette():
    im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    lijf = verloop(W * S, H * S, (124, 58, 190), (42, 16, 72)).convert('RGBA')
    masker = Image.new('L', (W * S, H * S), 0); ImageDraw.Draw(masker).rounded_rectangle([4 * S, 4 * S, (W - 4) * S, (H - 4) * S], radius=28 * S, fill=255)
    im.paste(lijf, (0, 0), masker)
    rr(d, (4, 4, W - 4, H - 4), 28, outline=(192, 132, 252), width=3 * S)
    # het etiket (het schermpje): titel en "van open.audio"
    scherm = (40, 26, 600, 104)
    rr(d, scherm, 12, fill=(250, 240, 222), outline=(201, 168, 120), width=2 * S)
    for i, kleur in enumerate([(139, 63, 209), (192, 132, 252)]):
        d.rectangle([44 * S, (97 + i * 3) * S, 596 * S, (98 + i * 3) * S], fill=kleur)
    # het venster met de twee spoeltjes
    rr(d, (120, 122, 520, 236), 50, fill=(26, 10, 46), outline=(192, 132, 252), width=2 * S)
    rr(d, (250, 150, 390, 208), 8, fill=(58, 30, 30))                      # de band tussen de spoeltjes
    links, rechts = (190, 179, 44), (450, 179, 44)
    for cx, cy, r in (links, rechts): spoel(d, cx, cy, r, (236, 226, 255), (60, 30, 96))
    # schroefjes en de play-knop
    for x, y in [(22, 22), (W - 22, 22), (22, H - 22), (W - 22, H - 22)]: cirkel(d, x, y, 6, fill=(60, 30, 96), outline=(192, 132, 252), width=S)
    play = (270, 248, 370, 304)
    rr(d, play, 26, fill=(139, 63, 209), outline=(236, 226, 255), width=2 * S)
    d.polygon([(310 * S, 262 * S), (310 * S, 290 * S), (336 * S, 276 * S)], fill=(255, 255, 255))
    for x in (60, 92, 524, 556): rr(d, (x - 12, 262, x + 12, 290), 6, fill=(60, 30, 96), outline=(192, 132, 252), width=S)
    im = im.resize((W, H), Image.LANCZOS)
    r = 44
    vak = {'scherm': plek((48, 29, 592, 96)), 'speel': plek(play),        # het schermpje: het etiket boven de streepjes
           'draai': [plek((links[0] - r, links[1] - r, links[0] + r, links[1] + r)), plek((rechts[0] - r, rechts[1] - r, rechts[0] + r, rechts[1] + r))]}
    return im, vak


def platen():
    im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    hout = verloop(W * S, H * S, (150, 96, 56), (88, 52, 28)).convert('RGBA')
    masker = Image.new('L', (W * S, H * S), 0); ImageDraw.Draw(masker).rounded_rectangle([4 * S, 4 * S, (W - 4) * S, (H - 4) * S], radius=22 * S, fill=255)
    im.paste(hout, (0, 0), masker)
    for y in range(12, H - 8, 9):                                             # nerven in het hout
        d.line([(10 * S, y * S), ((W - 10) * S, (y + 3) * S)], fill=(120, 74, 40), width=S)
    rr(d, (4, 4, W - 4, H - 4), 22, outline=(60, 34, 16), width=3 * S)
    # de plaat
    cx, cy, R = 168, 160, 136
    cirkel(d, cx, cy, R + 6, fill=(40, 28, 20))
    cirkel(d, cx, cy, R, fill=(18, 16, 20))
    for rr_ in range(R - 8, 46, -7): cirkel(d, cx, cy, rr_, outline=(44, 42, 50), width=S)
    cirkel(d, cx, cy, 44, fill=(255, 120, 80))
    d.pieslice([(cx - 44) * S, (cy - 44) * S, (cx + 44) * S, (cy + 44) * S], 200, 250, fill=(255, 220, 160))   # zodat je het draaien ziet
    cirkel(d, cx, cy, 6, fill=(30, 30, 30))
    # de arm
    d.line([(352 * S, 52 * S), (318 * S, 176 * S)], fill=(210, 210, 216), width=6 * S)   # de arm stopt net naast de plaat (de plaat draait)
    cirkel(d, 352, 52, 14, fill=(170, 170, 178))
    # het schermpje (een messing plaatje) en de knop
    scherm = (340, 70, 616, 176)
    rr(d, scherm, 10, fill=(32, 22, 14), outline=(212, 175, 95), width=3 * S)
    play = (420, 210, 536, 290)
    rr(d, play, 18, fill=(212, 175, 95), outline=(90, 60, 24), width=2 * S)
    d.polygon([(466 * S, 232 * S), (466 * S, 268 * S), (498 * S, 250 * S)], fill=(60, 34, 16))
    im = im.resize((W, H), Image.LANCZOS)
    vak = {'scherm': plek(scherm), 'speel': plek(play), 'draai': [plek((cx - R, cy - R, cx + R, cy + R))]}
    return im, vak


def mal(vakken):
    """de vakken in kleur, met hun naam: een voorbeeld voor wie zelf een skin maakt"""
    im = Image.new('RGB', (W, H), (40, 20, 60))
    d = ImageDraw.Draw(im)
    kleur = {'scherm': (80, 200, 120), 'speel': (230, 60, 200), 'draai': (60, 160, 240)}
    for naam, p in vakken.items():
        for q in (p if isinstance(p[0], list) else [p]):
            x0, y0 = q[0] / 100 * W, q[1] / 100 * H
            d.rectangle([x0, y0, x0 + q[2] / 100 * W, y0 + q[3] / 100 * H], fill=kleur[naam], outline=(255, 255, 255))
            d.text((x0 + 6, y0 + 4), naam, fill=(0, 0, 0))
    return im


if __name__ == '__main__':
    os.makedirs(os.path.join(UIT, 'muziekskins'), exist_ok=True)
    for naam, maak in (('cassette', cassette), ('platen', platen)):
        im, vak = maak()
        im.save(os.path.join(UIT, 'muziekskins', naam + '.webp'), 'WEBP', quality=86, method=6)
        print(naam, vak)
        if naam == 'cassette': mal(vak).save(os.path.join(UIT, 'tests', 'gen', 'muziekskins-mal.png'))
