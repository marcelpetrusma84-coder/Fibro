# icoon.py (26 dec 2026) - maakt het spelicoon van Stekstad (128 x 128, doorzichtige WebP) uit gebouwen van IsoCity (MIT).
#   python3 tests/gen/isocity/icoon.py <map met isometric-city> <uit.webp>
import sys
from PIL import Image, ImageDraw
B = sys.argv[1] + '/public/assets/buildings/'
S = 512
kleur = Image.new('RGBA', (1, S))
for y in range(S):
    t = y / S; a, b = ((139, 63, 209), (106, 43, 171)) if t < .5 else ((106, 43, 171), (26, 10, 46)); u = t * 2 % 1
    kleur.putpixel((0, y), tuple(int(p + (q - p) * u) for p, q in zip(a, b)) + (255,))
vlak = kleur.resize((S, S)); masker = Image.new('L', (S, S), 0); ImageDraw.Draw(masker).rounded_rectangle((0, 0, S - 1, S - 1), 116, fill=255)
d = ImageDraw.Draw(vlak); d.polygon([(256, 235), (490, 352), (256, 469), (22, 352)], fill=(110, 178, 74, 255)); d.polygon([(22, 352), (256, 469), (490, 352), (490, 372), (256, 489), (22, 372)], fill=(70, 120, 48, 255))
def zet(naam, breed, x, onder):
    im = Image.open(B + naam + '.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()); im = im.resize((breed, im.height * breed // im.width), Image.LANCZOS)
    vlak.alpha_composite(im, (x - breed // 2, onder - im.height))
zet('commercial', 190, 262, 345); zet('residential', 170, 128, 405); zet('house_medium', 200, 374, 430); zet('trees', 105, 254, 462)
vlak.putalpha(masker); vlak.resize((128, 128), Image.LANCZOS).save(sys.argv[2], 'WEBP', quality=90)
