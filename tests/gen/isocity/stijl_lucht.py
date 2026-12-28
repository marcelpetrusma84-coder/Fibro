# stijl_lucht.py (28 dec 2026) - maakt de vier luchten van Marcel (Gemini) klaar voor Stekstad: dag, avond, nacht en regen.
# Ze passen precies op elkaar, zodat het spel ze in elkaar kan laten overlopen (lucht.tsx).
#   python3 tests/gen/isocity/stijl_lucht.py     bron: stijl/bron/lucht_*.jpg, uit: stijl/lucht_*.webp
import os
from PIL import Image
HIER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stijl')
for n in ('dag', 'avond', 'nacht', 'regen'):
    im = Image.open(os.path.join(HIER, 'bron', 'lucht_%s.jpg' % n)).convert('RGB').resize((540, 960), Image.LANCZOS)
    uit = os.path.join(HIER, 'lucht_%s.webp' % n); im.save(uit, quality=86, method=6); print(uit, os.path.getsize(uit))
