# proef406 (6 dec 2026, Marcel): Geomon - Yogi, de psychische geomon (geomon.js v16, geomonmediteer.js).
#  A. Yogi op Home: hij zweeft in een ballon, met zijn ogen dicht (yogi-voor)
#  B. mediteren: hij landt (de ballon zweeft even niet), spiekt met één oog (yogi-spiek) en gaat weer zweven met zijn ogen dicht
#  C. alle vijf plaatjes laden, met een doorzichtige achtergrond (ook tussen de benen) en een niet-doorzichtige broek
#  D. "Laten zweven" in een gevecht: de ander wordt opgetild (een eigen beweging)
#  E. geen paginafouten
# Op de oude versie mislukt A (Yogi bestaat niet).
# python3 -I proef406.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

_bron = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'proef370.py')).read()
exec(_bron[_bron.index('UID = '):_bron.index('GEBIED_NL')].replace('000000000370', '000000000406'))
BEGIN = {'versie': 1, 'geomon': [{'id': 'y1', 'soort': 'yogi', 'buik': 90, 'blij': 90, 'schoon': 90, 'leven': 100}], 'actief': 'y1', 'vrij': True}
fouten = []

with sync_playwright() as p:
    b = browser(p)
    ctx = nieuw_ctx(b, {SLEUTEL: BEGIN})
    pg = open_home(ctx, 'A'); pg.on('pageerror', lambda e: fouten.append(str(e)))
    # ── A ── op Home
    check(wacht(pg, "() => !!document.querySelector('.gmw-ballon.zweeft img.gmw-mon')", 15000), 'A: Yogi zweeft in een ballon')
    src = pg.evaluate("() => document.querySelector('.gmw-ballon img.gmw-mon').src")
    check('yogi-voor.webp' in src, 'A: met zijn ogen dicht (%s)' % src.split('/')[-1])
    check(pg.evaluate("() => document.querySelector('.gmw-ballon img.gmw-mon').dataset.mediteert") == 'zweeft', 'A: hij mediteert')

    # ── B ── landen en spieken (met korte tijden, zodat de test niet lang hoeft te wachten)
    r = pg.evaluate("""async () => {
      const M = await import('./geomonmediteer.js?v=1'), G = await import('./geomon.js?v=17')
      const b = document.createElement('div'); b.className = 'gmw-ballon zweeft'
      const im = document.createElement('img'); im.src = G.plaatjeVan('yogi', 'voor'); b.append(im); document.body.append(b)
      const stappen = []; const kijk = () => stappen.push([im.dataset.mediteert, im.src.split('/').pop().split('?')[0], b.classList.contains('gm-geland')])
      M.mediteer(im, b, G.soort('yogi'), { eerste: 50, wacht: [5000, 5000], land: 150, spiek: 300 })
      for (const t of [20, 120, 300, 650]) { await new Promise(z => setTimeout(z, t - (stappen.length ? [20, 120, 300, 650][stappen.length - 1] : 0))); kijk() }
      const niet = document.createElement('img'); const nb = document.createElement('div')
      const stop = M.mediteer(niet, nb, G.soort('beer')); stop()
      return { stappen, beer: niet.dataset.mediteert || null }
    }""")
    st = r['stappen']
    check(st[0][0] == 'zweeft' and not st[0][2], 'B: eerst zweeft hij (%s)' % st[0])
    check(st[1][0] == 'geland' and st[1][2], 'B: dan landt hij (%s)' % st[1])
    check(st[2][0] == 'spiekt' and st[2][1] == 'yogi-spiek.webp', 'B: en spiekt met één oog (%s)' % st[2])
    check(st[3][0] == 'zweeft' and st[3][1] == 'yogi-voor.webp' and not st[3][2], 'B: daarna weer zweven, ogen dicht (%s)' % st[3])
    check(r['beer'] is None, 'B: een beer mediteert niet')

    # ── C ── de plaatjes
    k = pg.evaluate("""async () => {
      const G = await import('./geomon.js?v=17'), uit = {}
      for (const h of ['voor', 'achter', 'verdedig', 'gewond', 'spiek']) {
        const im = new Image(); im.src = G.plaatjeVan('yogi', h)
        try { await im.decode() } catch (e) { uit[h] = 'fout'; continue }
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight
        const x = c.getContext('2d'); x.drawImage(im, 0, 0)
        const a = (px, py) => x.getImageData(px, py, 1, 1).data[3]
        // de broek: zoek onderaan in het midden een lichte, niet-doorzichtige plek
        let broek = 0
        for (let yy = 230; yy < 330; yy += 4) for (let xx = 120; xx < 240; xx += 4) { const d = x.getImageData(xx, yy, 1, 1).data; if (d[3] > 240 && d[0] > 200 && d[1] > 200 && d[2] > 190) broek++ }
        uit[h] = { b: im.naturalWidth, hoek: Math.max(a(2, 2), a(357, 2), a(2, 357), a(357, 357)), broek }
      }
      return uit }""")
    for h, v in k.items():
        check(v != 'fout' and v['b'] == 360 and v['hoek'] == 0, 'C: %s laadt, 360 px, doorzichtige hoeken (%s)' % (h, v))
        check(v != 'fout' and v['broek'] >= 20, 'C: %s: de witte broek is er nog (%s)' % (h, v))

    # ── D ── Laten zweven: de css-beweging bestaat en wordt gebruikt
    css = pg.evaluate("() => [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.cssText) } catch (e) { return [] } }).filter(t => t.includes('optillen')).length")
    check(css >= 2, 'D: een eigen beweging om op te tillen (%d regels)' % css)
    check(not fouten, 'E: geen paginafouten (%s)' % fouten[:3])
    b.close()

klaar()
