# proef422 (11 dec 2026, Marcel): Geomon-radar - regen en sneeuw vallen altijd van boven naar beneden over het scherm,
# ook als de wereld met je meedraait (geomonradarscherm.js v15, geomonsfeer.js v3).
#  A. het weer staat op een eigen doek dat niet meedraait (niet in .gmr-wereld), ook als je naar het oosten kijkt
#  B. de regendruppels bewegen over het scherm naar beneden (niet opzij), wat de kompasrichting ook is (oost, zuid, west)
#  C. de rest van de sfeer (wolken, eendjes) draait nog wel mee
#  D. geen paginafouten
# Op de oude versie mislukt A (geen eigen weerdoek) en B (bij oost valt de regen opzij).
# python3 -I proef422.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

OPEN = r"""async () => {
  const R = await import('./geomonradarscherm.js?v=' + (await (await fetch('./geomonwidget.js')).text()).match(/geomonradarscherm\.js\?v=(\d+)/)[1])
  await R.laadTegels()
  const la = 52.1, lo = 5.1
  const wereld = { gebied: () => 'stad', veilig: () => true, wegen: () => [], gebouwenKlaar: () => true, gebouwen: () => [] }
  document.querySelector('.gmr')?.remove()
  window.__r = R.openRadarScherm({ wereld, nu: () => new Date('2026-12-05T11:00:00Z'), weerOphalen: async () => ({ weer: 'regen', wolken: 90, wind: 10, richting: 270 }) })
  __r.werkBij({ pos: { lat: la, lon: lo }, gebied: 'stad', signalen: [], automaten: [] })
  await new Promise(z => setTimeout(z, 1200))
}"""

# hoe ver verschuift de regen tussen twee beelden (50 ms)? Het best passende verschil in x en y
SCHUIF = r"""async richting => {
  __r.werkBij({ richting }); await new Promise(z => setTimeout(z, 400))
  const doeken = [...document.querySelectorAll('.gmr canvas')]
  const c = doeken.find(d => !d.closest('.gmr-wereld') && d.classList.contains('gmr-sfeer')) || document.querySelector('.gmr-sfeer')
  const n = c.width, x = c.getContext('2d')
  const t = performance.now() + 5000
  __r.sfeer.teken(t); const a = x.getImageData(0, 0, n, n).data
  __r.sfeer.teken(t + 50); const b = x.getImageData(0, 0, n, n).data
  // per rij en per kolom optellen (zonder het gelijkmatige donkere laagje), dan het best passende verschil zoeken
  const prof = (d, rij) => { const p = new Float64Array(n); for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) p[rij ? yy : xx] += d[(yy * n + xx) * 4 + 3]
    const g = p.reduce((s, v) => s + v, 0) / n; return p.map(v => v - g) }
  const zoek = (p, q) => { let best = [0, -Infinity]; const M = 40
    for (let d = -M; d <= M; d++) { let s = 0; for (let i = M; i < n - M; i++) s += p[i] * q[i + d]; if (s > best[1]) best = [d, s] } return best[0] }
  const dy = zoek(prof(a, true), prof(b, true)), dx = zoek(prof(a, false), prof(b, false))
  const best = [dx, dy]
  return { dx: best[0], dy: best[1], k: n / 600, draai: document.querySelector('.gmr').dataset.draai,
    los: !c.closest('.gmr-wereld'), weer: !!document.querySelector('.gmr-weer') }
}"""

fouten = []
with sync_playwright() as p:
    b = browser(p); ctx = context(b, reduced_motion='reduce'); pg = nieuwe_pagina(ctx, 'A')
    pg.on('pageerror', lambda e: fouten.append(str(e)))
    pg.goto(BASIS + 'over.html')
    pg.evaluate(OPEN)
    for naam, r in [('oost', 90), ('zuid', 180), ('west', 270), ('noord', 0)]:
        k = pg.evaluate(SCHUIF, r)
        if naam == 'oost':
            check(k['weer'] and k['los'], 'A: het weer staat op een eigen doek dat niet meedraait')
            check(k['draai'] == '90', 'A: de wereld is gedraaid naar het oosten (%s)' % k['draai'])
        check(k['dy'] > 10 * k['k'] and abs(k['dx']) < k['dy'] * 0.5,
              'B: naar het %s kijkend valt de regen naar beneden over het scherm (dx %d, dy %d)' % (naam, k['dx'], k['dy']))
    c = pg.evaluate("() => { const s = document.querySelector('.gmr-wereld .gmr-sfeer'); return { er: !!s, leven: s?.dataset.leven } }")
    check(c['er'], 'C: de wolken en eendjes draaien nog mee met de wereld (%s)' % c['leven'])
    check(not fouten, 'D: geen paginafouten (%s)' % fouten[:3])
    b.close()
klaar()
