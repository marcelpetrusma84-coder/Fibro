# logo.py (28 dec 2026) - het logo van Citera, door Marcel gemaakt met Gemini (op felroze): uitknippen, en het spelicoon
# (de C op een stukje eiland, voor een avondlucht).   python3 tests/gen/isocity/logo.py
#   bron: stijl/bron/logo.png   uit: stijl/logo.webp (bouw.mjs zet hem in vendor/isocity/) en spelicoon/isocity.webp
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); WORTEL = os.path.join(H, '..', '..', '..')
a = np.asarray(Image.open(os.path.join(H, 'stijl', 'bron', 'logo.png')).convert('RGB')).astype(float)
bg = np.median(a[:40].reshape(-1, 3), 0)
roze = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / (min(bg[0], bg[2]) - bg[1])      # 1 = achtergrond, 0 = logo
dek = 1 - np.clip((roze - .06) / .86, 0, 1)
kleur = (a - bg * (1 - dek[..., None])) / np.maximum(dek[..., None], .05)                  # het roze uit de randen halen
te = np.minimum(kleur[..., 0], kleur[..., 2]) - kleur[..., 1]; rand = np.asarray(Image.fromarray(((dek < .98) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
for k in (0, 2): kleur[..., k] = np.where(rand & (te > 0), kleur[..., k] - te, kleur[..., k])
im = Image.fromarray(np.dstack([np.clip(kleur, 0, 255), dek * 255]).astype('uint8'), 'RGBA')
vak = im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox(); im = im.crop((vak[0] - 4, vak[1] - 4, vak[2] + 4, vak[3] + 4))
im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS).save(os.path.join(H, 'stijl', 'logo.webp'), quality=88, method=6)
print('logo', im.size, os.path.getsize(os.path.join(H, 'stijl', 'logo.webp')))

# ── het icoon ──
# de C met de grond eronder; rechts eindigt de grond met het gespiegelde linkeruiteinde, zodat het een eigen eilandje is
S = 512; lucht = Image.open(os.path.join(H, 'stijl', 'bron', 'lucht_avond.jpg')).convert('RGB').resize((S, S)).convert('RGBA')
GROND = 272; ca = np.asarray(im.crop((0, 0, 268, im.height))).copy(); x = np.arange(268)
ca[GROND:, :, 3] = (ca[GROND:, :, 3] * np.clip((236 - x) / 16, 0, 1)[None, :]).astype('uint8')
ca[243:GROND, :, 3] = (ca[243:GROND, :, 3] * np.clip((262 - x) / 16, 0, 1)[None, :]).astype('uint8')   # een plukje gras van de I weg
eind = np.asarray(im.crop((0, GROND - 12, 100, im.height)).transpose(Image.FLIP_LEFT_RIGHT)).copy()
c = Image.new('RGBA', (312, im.height)); c.alpha_composite(Image.fromarray(eind), (212, GROND - 12)); c.alpha_composite(Image.fromarray(ca), (0, 0))
c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS)
c.thumbnail((452, 452), Image.LANCZOS); lucht.alpha_composite(c, ((S - c.width) // 2, (S - c.height) // 2))
m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, S - 1, S - 1), 116, fill=255); lucht.putalpha(m)
lucht.resize((128, 128), Image.LANCZOS).save(os.path.join(WORTEL, 'spelicoon', 'isocity.webp'), quality=92)
