"""Stekky app-icoon: vier herkenbare widgets, leesbaar vanaf 48 px."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

N = 1024
WIT = (255, 255, 255, 255)
LEEG = (0, 0, 0, 0)
FONTEN = [
    'C:/Windows/Fonts/arialbd.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/opentype/inter/Inter-Bold.otf',
]


def _letter(d, box, kleur):
    x0, y0, x1, y1 = box
    fontpad = next((p for p in FONTEN if os.path.exists(p)), None)
    if not fontpad:
        raise FileNotFoundError('Geen vet lettertype voor het Stekky-icoon')
    size = int((y1-y0) * .78)
    font = ImageFont.truetype(fontpad, size)
    bb = d.textbbox((0, 0), 'S', font=font)
    d.text((x0 + (x1-x0-bb[2]+bb[0])/2-bb[0],
            y0 + (y1-y0-bb[3]+bb[1])/2-bb[1]-size*.025), 'S', font=font, fill=kleur)


def _achtergrond():
    beeld = Image.new('RGBA', (N, N))
    d = ImageDraw.Draw(beeld)
    for y in range(N):
        t = y/(N-1)
        a = (143, 67, 219) if t < .4 else (117, 47, 183)
        b = (117, 47, 183) if t < .4 else (19, 10, 46)
        q = t/.4 if t < .4 else (t-.4)/.6
        d.line((0, y, N, y), fill=tuple(round(x+(z-x)*q) for x,z in zip(a,b)) + (255,))
    return beeld


def teken(schaal=1.0, achtergrond=True, hoek=0.0, mono=False):
    beeld = Image.new('RGBA', (N, N), LEEG)
    if achtergrond and not mono:
        masker = Image.new('L', (N, N), 0)
        ImageDraw.Draw(masker).rounded_rectangle((0, 0, N-1, N-1), radius=int(N*hoek), fill=255)
        beeld.paste(_achtergrond(), (0, 0), masker)
    elif achtergrond:
        ImageDraw.Draw(beeld).rounded_rectangle((0, 0, N-1, N-1), radius=int(N*hoek), fill=(35, 13, 69, 255))

    midden = N/2
    blok = 322*schaal
    ruimte = 28*schaal
    links = midden - blok - ruimte/2
    rechts = midden + ruimte/2
    vakken = [(links, links), (rechts, links), (links, rechts), (rechts, rechts)]
    dozen = [(round(x), round(y), round(x+blok), round(y+blok)) for x,y in vakken]
    r = round(65*schaal)

    if mono:
        d = ImageDraw.Draw(beeld)
        for i, vak in enumerate(dozen):
            if i in (0, 3):
                d.rounded_rectangle(vak, radius=r, outline=WIT, width=round(31*schaal))
            else:
                d.rounded_rectangle(vak, radius=r, fill=WIT)
        _letter(d, (dozen[0][0]+60*schaal, dozen[0][1]+40*schaal,
                    dozen[0][2]-60*schaal, dozen[0][3]-40*schaal), WIT)
        return beeld

    schaduw = Image.new('RGBA', (N, N), LEEG)
    sd = ImageDraw.Draw(schaduw)
    for vak in dozen:
        sd.rounded_rectangle((vak[0]+8, vak[1]+18, vak[2]+8, vak[3]+18), radius=r, fill=(0, 0, 0, 170))
    beeld = Image.alpha_composite(beeld, schaduw.filter(ImageFilter.GaussianBlur(24)))
    d = ImageDraw.Draw(beeld)
    kleuren = [(251, 247, 255), (194, 139, 255), (246, 139, 217), (72, 30, 119)]
    for i, vak in enumerate(dozen):
        d.rounded_rectangle(vak, radius=r, fill=kleuren[i] + (255,), outline=(255,255,255,110), width=round(4*schaal))
        d.line((vak[0]+75*schaal, vak[1]+17*schaal, vak[2]-75*schaal, vak[1]+17*schaal),
               fill=(255,255,255,170), width=round(8*schaal))
    # Chat, vrienden en ontdekking als grote, rustige vormen.
    x,y,x2,y2 = dozen[1]
    d.rounded_rectangle((x+65*schaal,y+78*schaal,x2-65*schaal,y2-88*schaal),
                        radius=round(38*schaal), fill=(68,21,124,255))
    d.polygon([(x+115*schaal,y2-98*schaal),(x+105*schaal,y2-45*schaal),
               (x+177*schaal,y2-99*schaal)], fill=(68,21,124,255))
    for k in (0,1,2):
        cx=x+(115+46*k)*schaal
        cy=y+153*schaal
        d.ellipse((cx-9*schaal,cy-9*schaal,cx+9*schaal,cy+9*schaal), fill=WIT)
    x,y,x2,y2 = dozen[2]
    d.ellipse((x+85*schaal,y+72*schaal,x+154*schaal,y+141*schaal), fill=(95,25,127,255))
    d.ellipse((x+172*schaal,y+86*schaal,x+237*schaal,y+151*schaal), fill=(95,25,127,255))
    d.rounded_rectangle((x+60*schaal,y+160*schaal,x+178*schaal,y+237*schaal), radius=round(38*schaal), fill=(95,25,127,255))
    d.rounded_rectangle((x+166*schaal,y+171*schaal,x+260*schaal,y+237*schaal), radius=round(34*schaal), fill=(95,25,127,255))
    x,y,x2,y2 = dozen[3]
    cx=(x+x2)/2; cy=(y+y2)/2
    d.polygon([(cx,cy-114*schaal),(cx+31*schaal,cy-30*schaal),(cx+114*schaal,cy),
               (cx+31*schaal,cy+30*schaal),(cx,cy+114*schaal),(cx-31*schaal,cy+30*schaal),
               (cx-114*schaal,cy),(cx-31*schaal,cy-30*schaal)], fill=(245,214,255,255))
    _letter(d, (dozen[0][0]+45*schaal, dozen[0][1]+24*schaal,
                dozen[0][2]-45*schaal, dozen[0][3]-24*schaal), (70,24,126,255))
    return beeld


def bewaar(im, pad, maat):
    im.resize((maat, maat), Image.Resampling.LANCZOS).save(pad, optimize=True)
