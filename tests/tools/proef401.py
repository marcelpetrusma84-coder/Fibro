# proef401 (5 dec 2026, Marcel): Geomon - de radar als spelwereld (geomonradarscherm.js v6, assets/geomon/wereld/).
# Een nagemaakte wereld: gras, een straat, een huis van 10 x 8 m en een groot gebouw.
#  A. de tegels laden (laadTegels) en de wereld wordt ermee getekend (tegels: true)
#  B. het gras is een structuur (niet één egale kleur), de straat is asfalt met een witte streep, het huis heeft een
#     dak met pannen (oranje-rood, niet egaal), het grote gebouw een grijs plat dak
#  C. zonder tegels (nog niet geladen): de radar tekent zoals eerst (witte straat)
#  D. op het radarscherm wordt de legenda "wegen" asfaltkleurig zodra de tegels er zijn
# Op de oude versie mislukt A (geen tegels).
# python3 -I proef401.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

TEKEN = r"""async (laad) => {
  const R = await import('./geomonradarscherm.js?v=9' + (laad ? '' : '&zonder=1'))
  if (laad) await R.laadTegels()
  const la = 52.1, lo = 5.1, mLon = 111320 * Math.cos(la * Math.PI / 180)
  const oost = m => lo + m / mLon, noord = m => la + m / 111320
  const wereld = {
    gebied: () => 'platteland', veilig: () => true,
    wegen: () => [{ soort: 2, punten: Float64Array.from([la, oost(-150), la, oost(150)]), vak: [0, 0, 0, 0] }],
    gebouwenKlaar: () => true,
    gebouwen: () => [{ lat: noord(30), lon: oost(-60), b: 10, l: 8, hoek: 0 }, { lat: noord(-50), lon: oost(50), b: 60, l: 50, hoek: 0 }],
  }
  const n = 500, c = document.createElement('canvas'); c.width = c.height = n; document.body.append(c)
  const ctx = c.getContext('2d'), p = R.tekenWereld(ctx, n, { lat: la, lon: lo }, wereld)
  const blok = (lat, lon, r = 4) => { const d = ctx.getImageData(Math.round(p.naarX(lon)) - r, Math.round(p.naarY(lat)) - r, 2 * r, 2 * r).data, uit = []
    for (let i = 0; i < d.length; i += 4) uit.push([d[i], d[i + 1], d[i + 2]]); return uit }
  const gem = b => [0, 1, 2].map(k => Math.round(b.reduce((s, x) => s + x[k], 0) / b.length))
  const spreid = b => { const g = b.map(x => x[0] + x[1] + x[2]); const m = g.reduce((s, x) => s + x, 0) / g.length; return Math.sqrt(g.reduce((s, x) => s + (x - m) ** 2, 0) / g.length) }
  const gras = blok(noord(-60), oost(-60), 12), straat = blok(noord(1.5), oost(-75), 1), huis = blok(noord(30), oost(-60), 6), plat = blok(noord(-50), oost(30), 3)
  let streep = 0                                         // ergens op de middellijn een witte streep
  for (let m = -90; m < 90; m += 1) if (blok(la, oost(m), 2).some(([r, g, b]) => r > 160 && g > 160 && b > 160)) streep++
  return { tegels: p.tegels, gras: gem(gras), grasSpreid: spreid(gras), straat: gem(straat), huis: gem(huis), huisSpreid: spreid(huis), plat: gem(plat), streep }
}"""

with sync_playwright() as p:
    b = browser(p); ctx = context(b); pg = nieuwe_pagina(ctx, 'A')
    pg.goto(BASIS + 'over.html')
    k = pg.evaluate(TEKEN, True)
    check(k['tegels'] is True, 'A: met tegels getekend')
    check(k['grasSpreid'] > 3 and k['gras'][1] > k['gras'][0] and k['gras'][1] > k['gras'][2], 'B: gras is groen en geen egale kleur (%s, spreiding %.1f)' % (k['gras'], k['grasSpreid']))
    r, g, bl = k['straat']
    check(70 < r < 120 and abs(r - g) < 15 and bl >= r, 'B: de straat is grijs asfalt (%s)' % k['straat'])
    check(k['streep'] >= 30, 'B: met een witte streep in het midden (%d)' % k['streep'])
    r, g, bl = k['huis']
    check(r > g + 30 and r > bl + 50 and k['huisSpreid'] > 4, 'B: het huis heeft een oranje-rood dak met pannen (%s, spreiding %.1f)' % (k['huis'], k['huisSpreid']))
    r, g, bl = k['plat']
    check(abs(r - g) < 20 and abs(g - bl) < 20 and r > 120, 'B: het grote gebouw een grijs plat dak (%s)' % k['plat'])
    p2 = nieuwe_pagina(ctx, 'C'); p2.goto(BASIS + 'over.html')
    z = p2.evaluate(TEKEN, False)
    check(z['tegels'] is False and min(z['straat']) > 225, 'C: zonder tegels: de witte straat van eerst (%s)' % z['straat'])
    leg = pg.evaluate("""async () => {
      const R = await import('./geomonradarscherm.js?v=9')
      const r = R.openRadarScherm({ wereld: { gebied: () => 'onbekend', veilig: () => false, wegen: () => [] } }); r.werkBij({})
      await R.laadTegels(); await new Promise(z => setTimeout(z, 50))
      const i = [...document.querySelectorAll('.gmr-legenda span')].find(s => s.textContent.includes('wegen')).querySelector('i')
      const k = getComputedStyle(i).backgroundColor; r.sluit(); return k }""")
    check(leg == 'rgb(93, 99, 107)', 'D: de legenda "wegen" is asfalt (%s)' % leg)
    b.close()

klaar()
