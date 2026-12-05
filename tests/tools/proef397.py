# proef397 (5 dec 2026, Marcel): Geomon - de wegen op de radar zijn goed te zien (geomonradarscherm.js v4).
# Een nagemaakte wereld met één straat, één pad en een gebouw dat (als rechthoekje) net over de straat valt.
#  A. midden op de straat, ook waar het gebouw eroverheen valt: de witte straat (niet het dak)
#  B. midden op het pad: zandkleur; naast de straat: het dak van het gebouw
#  C. de legenda "wegen" heeft dezelfde kleur als de straat
# Op de oude versie mislukt A (het dak lag over de straat) en C (een grijzige kleur).
# python3 -I proef397.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

TEKEN = """async () => {
  const R = await import('./geomonradarscherm.js?v=6')
  const la = 52.1, lo = 5.1, mLon = 111320 * Math.cos(la * Math.PI / 180)
  const oost = m => lo + m / mLon, noord = m => la + m / 111320
  const lijn = (soort, pts) => ({ soort, punten: Float64Array.from(pts), vak: [0, 0, 0, 0] })
  const wereld = {
    gebied: () => 'stad', veilig: () => true,
    wegen: () => [lijn(2, [la, oost(-150), la, oost(150)]), lijn(3, [noord(-150), oost(60), noord(150), oost(60)])],
    gebouwenKlaar: () => true,
    // 12 x 10 m, het midden 3 m boven de straat: valt voor een groot deel over de straat
    gebouwen: () => [{ lat: noord(3), lon: oost(-40), b: 12, l: 10, hoek: 0 }, { lat: noord(30), lon: oost(-80), b: 14, l: 10, hoek: 0 }],
  }
  const n = 500, c = document.createElement('canvas'); c.width = c.height = n; document.body.append(c)
  const ctx = c.getContext('2d'), p = R.tekenWereld(ctx, n, { lat: la, lon: lo }, wereld)
  const kleur = (lat, lon) => { const d = ctx.getImageData(Math.round(p.naarX(lon)), Math.round(p.naarY(lat)), 1, 1).data; return [d[0], d[1], d[2]] }
  return { straat: kleur(la, oost(-40)), straatLeeg: kleur(la, oost(80)), pad: kleur(noord(-60), oost(60)), dak: kleur(noord(30), oost(-80)) }
}"""

with sync_playwright() as p:
    b = browser(p); ctx = context(b); pg = nieuwe_pagina(ctx, 'A')
    pg.goto(BASIS + 'over.html')
    k = pg.evaluate(TEKEN)
    wit = lambda c: min(c) >= 225
    check(wit(k['straatLeeg']), 'A: de straat is wit (%s)' % k['straatLeeg'])
    check(wit(k['straat']), 'A: ook waar een gebouw over de straat valt: de straat, niet het dak (%s)' % k['straat'])
    r, g, bl = k['pad']
    check(r > 200 and 150 < g < 220 and bl < 150, 'B: het pad is zandkleurig (%s)' % k['pad'])
    check(not wit(k['dak']) and k['dak'][0] > k['dak'][2], 'B: naast de straat: het dak (%s)' % k['dak'])
    # C. de legenda: open het radarscherm zonder plek
    leg = pg.evaluate("""async () => {
      const R = await import('./geomonradarscherm.js?v=6')
      const w = { gebied: () => 'onbekend', veilig: () => false, wegen: () => [] }
      const r = R.openRadarScherm({ wereld: w }); r.werkBij({})
      const i = [...document.querySelectorAll('.gmr-legenda span')].find(s => s.textContent.includes('wegen')).querySelector('i')
      const k = getComputedStyle(i).backgroundColor; r.sluit(); return k }""")
    check(leg == 'rgb(251, 248, 241)', 'C: de legenda "wegen" heeft de kleur van de straat (%s)' % leg)
    b.close()

klaar()
