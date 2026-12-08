# proef398 (5 dec 2026, Marcel): Geomon - Marcels beer en kikker in vier houdingen (geomon.js v13, tests/gen/geomon_houdingen.py).
#  A. de beer en de kikker hebben elk een eigen plaatje voor voor, achter, verdedigen en gewond, en ze laden allemaal (360 x 360)
#  B. de achtergrond is doorzichtig (de hoeken en tussen de benen), de beer zelf niet
# Op de oude versie mislukt A (de beer, later de kikker, had maar één plaatje).
# python3 -I proef398.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

KIJK = """async () => {
  const G = await import('./geomon.js?v=15')
  const uit = {}
  for (const id of ['beer', 'kikker']) for (const hh of ['voor', 'achter', 'verdedig', 'gewond']) {
    const h = id + '-' + hh, src = G.plaatjeVan(id, hh), im = new Image(); im.src = src
    try { await im.decode() } catch (e) { uit[h] = { src, fout: true }; continue }
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight
    const x = c.getContext('2d'); x.drawImage(im, 0, 0)
    const a = (px, py) => x.getImageData(px, py, 1, 1).data[3]
    uit[h] = { src, b: im.naturalWidth, h: im.naturalHeight, hoek: Math.max(a(2, 2), a(357, 2), a(2, 357), a(357, 357)), midden: a(180, 200) }
  }
  return uit
}"""

with sync_playwright() as p:
    b = browser(p); ctx = context(b); pg = nieuwe_pagina(ctx, 'A')
    pg.goto(BASIS + 'over.html')
    k = pg.evaluate(KIJK)
    for h, v in k.items():
        check((h + '.webp') in v['src'] and not v.get('fout'), 'A: %s: eigen plaatje dat laadt (%s)' % (h, v['src']))
        check(v.get('b') == 360 and v.get('h') == 360, 'A: %s: 360 x 360 (%s x %s)' % (h, v.get('b'), v.get('h')))
        check(v.get('hoek') == 0 and v.get('midden', 0) > 200, 'B: %s: doorzichtige achtergrond, de beer niet (hoek %s, midden %s)' % (h, v.get('hoek'), v.get('midden')))
    b.close()

klaar()
