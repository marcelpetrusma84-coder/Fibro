# proef402 (5 dec 2026, Marcel): Geomon - de radar met karakter (geomonsfeer.js, geomonradarscherm.js v7).
#  A. 's nachts: de laag is donker, met lantaarnpalen langs de straat en verlichte ramen (warme lichtjes)
#  B. overdag met regen: regendruppels; eendjes op het water; vlinders blijven binnen bij regen
#  C. overdag met zon: vlinders in het groen en wolkenschaduwen; de laag draait mee met de wereld
#  D. in de app (v2, 12 dec 2026: KNMI): het echte weer komt van het dichtstbijzijnde KNMI-station via de server van
#     Stekky (weer-ophalen), zonder je plek, en staat op de radar (hier: sneeuw); onderaan "Bron: KNMI"
#  F. zuinig (geomonsfeer.js v2): hooguit 30 beelden per seconde
#  E. geen paginafouten
# Op de oude versie mislukt A (geen laag).
# python3 -I proef402.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

OPEN = r"""async ([tijd, weer]) => {
  const R = await import('./geomonradarscherm.js?v=11')
  await R.laadTegels()
  const la = 52.1, lo = 5.1, mLon = 111320 * Math.cos(la * Math.PI / 180)
  const oost = m => lo + m / mLon, noord = m => la + m / 111320
  const wereld = {
    gebied: (a, b) => (b < oost(-40) ? 'water' : 'stad'), veilig: () => true,
    wegen: () => [{ soort: 2, punten: Float64Array.from([noord(-150), oost(10), noord(150), oost(10)]), vak: [0, 0, 0, 0] }],
    gebouwenKlaar: () => true,
    gebouwen: () => [0, 1, 2, 3, 4, 5].map(i => ({ lat: noord(-60 + i * 22), lon: oost(35), b: 10, l: 8, hoek: 0 })),
  }
  document.querySelector('.gmr')?.remove()
  const r = R.openRadarScherm({ wereld, nu: () => new Date(tijd), weerOphalen: async () => ({ weer, wolken: 60, wind: 10, richting: 240 }) })
  r.werkBij({ pos: { lat: la, lon: lo }, gebied: 'stad', signalen: [], automaten: [] })
  await new Promise(z => setTimeout(z, 1500))
  const c = document.querySelector('.gmr-sfeer'), x = c.getContext('2d'), n = c.width
  const proj = R.tekenWereld(document.createElement('canvas').getContext('2d'), n, { lat: la, lon: lo }, wereld)
  const lampen = proj.plekken.lampen.slice(0, 6).map(([px, py]) => x.getImageData(Math.round(px), Math.round(py), 1, 1).data.slice(0, 4))
  const leeg = x.getImageData(Math.round(n * 0.2), Math.round(n * 0.5), 1, 1).data.slice(0, 4)
  return { dagdeel: c.dataset.dagdeel, weer: c.dataset.weer, leven: (c.dataset.leven || '').split(',').map(Number), n, lampen, leeg: [...leeg],
    inWereld: !!c.closest('.gmr-wereld'), lampAantal: proj.plekken.lampen.length, huizen: proj.plekken.huizen.length, water: proj.plekken.water.length }
}"""

fouten = []
with sync_playwright() as p:
    b = browser(p); ctx = context(b); pg = nieuwe_pagina(ctx, 'A')
    pg.on('pageerror', lambda e: fouten.append(str(e)))
    pg.goto(BASIS + 'over.html')
    # ── A ── nacht
    k = pg.evaluate(OPEN, ['2026-12-05T23:00:00Z', 'zon'])
    check(k['dagdeel'] == 'nacht', 'A: om middernacht is het nacht (%s)' % k['dagdeel'])
    check(k['lampAantal'] >= 6 and k['huizen'] == 6, 'A: lantaarnpalen langs de straat (%d) en huizen (%d)' % (k['lampAantal'], k['huizen']))
    licht = [l for l in k['lampen'] if l[0] > 150 and l[0] > l[2] + 30 and l[3] > 150]
    check(len(licht) >= 4, 'A: de lantaarnpalen branden (warm licht) (%s)' % k['lampen'][:3])
    check(k['leeg'][2] > k['leeg'][0] and k['leeg'][3] > 100, 'A: verder is het donkerblauw (%s)' % k['leeg'])
    check(k['inWereld'], 'A: de laag zit in de wereld (draait mee)')
    # ── B ── regen overdag
    k = pg.evaluate(OPEN, ['2026-12-05T11:00:00Z', 'regen'])
    vogels, eenden, vlinders, wolken, druppels = k['leven']
    check(k['dagdeel'] == 'dag' and k['weer'] == 'regen', 'B: dag en regen (%s, %s)' % (k['dagdeel'], k['weer']))
    check(druppels >= 80, 'B: regendruppels (%d)' % druppels)
    check(eenden >= 1 and k['water'] >= 1, 'B: eendjes op het water (%d)' % eenden)
    check(vlinders == 0, 'B: geen vlinders in de regen')
    check(wolken >= 3, 'B: veel wolken (%d)' % wolken)
    # ── C ── zon
    k = pg.evaluate(OPEN, ['2026-06-20T11:00:00Z', 'zon'])
    check(k['weer'] == 'zon' and k['leven'][4] == 0, 'C: zon: geen regen of sneeuw')
    check(k['leven'][3] >= 1, 'C: wolkenschaduwen (%d)' % k['leven'][3])
    check(k['leeg'][3] < 60, 'C: overdag is de laag bijna doorzichtig (%s)' % k['leeg'])
    # ── F ── hooguit 30 beelden per seconde
    f = pg.evaluate("""async () => { const c = document.querySelector('.gmr-sfeer'); const a = Number(c.dataset.beelden)
      const t0 = performance.now(); await new Promise(z => setTimeout(z, 2000)); return [Number(c.dataset.beelden) - a, performance.now() - t0] }""")
    per = f[0] / (f[1] / 1000)
    check(10 <= per <= 33, 'F: hooguit 30 beelden per seconde (%.1f)' % per)

    # ── D ── in de app: het echte weer
    _bron = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'proef370.py')).read()
    exec(_bron[_bron.index('UID = '):_bron.index('GEBIED_NL')].replace('000000000370', '000000000402'))
    gevraagd = []
    STATIONS = [{'id': '06260', 'naam': 'De Bilt', 'lat': 52.1, 'lon': 5.18, 't': -1, 'wind': 3, 'richting': 200, 'regen': 0.5, 'vocht': 95, 'ww': 71, 'wolken': 8},
                {'id': '06380', 'naam': 'Maastricht', 'lat': 50.91, 'lon': 5.77, 't': 9, 'wind': 2, 'richting': 180, 'regen': 0, 'vocht': 70, 'ww': None, 'wolken': 1}]
    def weer(route):
        gevraagd.append([route.request.url, route.request.post_data or ''])
        if route.request.method == 'OPTIONS': return route.fulfill(status=200, body='ok', headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'})
        route.fulfill(status=200, json={'ok': True, 'tijd': 1, 'stations': STATIONS, 'bron': 'KNMI'},
                      headers={'access-control-allow-origin': '*'})
    buiten = []
    ctx2 = nieuw_ctx(b, {SLEUTEL: BEGIN})
    ctx2.route('**/functions/v1/weer-ophalen', weer)
    ctx2.on('request', lambda r: buiten.append(r.url) if 'meteo' in r.url else None)
    p2 = open_home(ctx2, 'D'); p2.on('pageerror', lambda e: fouten.append(str(e)))
    check(wacht(p2, "() => window.__gpsOpen && __gpsOpen() === 1", 15000), 'D: radar aan')
    for i in range(4): p2.evaluate('a => __gps(...a)', [52.0010, 5.0050, 8, 900_000 + i * 1000]); p2.wait_for_timeout(400)
    p2.click('[data-knop=radarscherm]')
    p2.evaluate('a => __gps(...a)', [52.0010, 5.0050, 8, 905_000])
    check(wacht(p2, "() => document.querySelector('.gmr-sfeer')?.dataset.weer === 'sneeuw'", 6000), 'D: het weer van het KNMI (De Bilt) staat op de radar: sneeuw')
    check(gevraagd and not any('52.0' in u + d or '5.00' in u + d for u, d in gevraagd), 'D: je plek gaat niet mee (%s)' % gevraagd[:1])
    check(not buiten, 'D: nooit Open-Meteo gevraagd (%s)' % buiten[:1])
    check('Bron: KNMI' in p2.evaluate("() => document.querySelector('.gmr').textContent"), 'D: onderaan de bron van het weer: KNMI')
    check(not fouten, 'E: geen paginafouten (%s)' % fouten[:3])
    b.close()

klaar()
