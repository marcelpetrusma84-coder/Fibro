# proef400 (5 dec 2026, Marcel): Geomon - geneeskrachtige kruiden en een automaat kiezen op de radar
# (geomonsignalen.js v2, geomonradarscherm.js v5, geomon.js v15).
#  A. een kruidensignaal op het platteland: op het radarscherm Marcels groene speld (marker-kruiden), met de hint
#     "Het ruikt hier naar kruiden..."
#  B. erheen lopen: de kruiden gaan in je tas (met een melding), er komt geen wilde geomon
#  C. de kruiden geven: de levensbalk van je geomon gaat 40 omhoog
#  D. op het radarscherm op een automaat tikken: onderin welke automaat, bij welke plek, hoe ver en welke kant
#  E. geen paginafouten
# Op de oude versie mislukt A (geen kruiden) en D (een automaat kon je niet kiezen).
# python3 -I proef400.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

_bron = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'proef370.py')).read()
exec(_bron[_bron.index('UID = '):_bron.index('GEBIED_NL')].replace('000000000370', '000000000400'))
BEGIN = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'buik': 80, 'blij': 80, 'schoon': 80, 'leven': 30}],
         'actief': 'k1', 'vrij': True, 'radar': True}
STAND = "() => JSON.parse(localStorage.getItem('%s') || 'null')" % SLEUTEL
fouten = []

with sync_playwright() as p:
    b = browser(p)
    ctx = nieuw_ctx(b, {SLEUTEL: BEGIN})
    pg = open_home(ctx, 'A')
    pg.on('pageerror', lambda e: fouten.append(str(e)))
    check(wacht(pg, "() => window.__gpsOpen && __gpsOpen() === 1 && !!document.querySelector('.gmw-info')", 15000), 'radar aan')
    pg.evaluate('() => { Math.random = () => 0.66 }')          # 0,66: kruiden (alleen in het groen)
    van = (52.0010, 5.0050)
    for i in range(8):
        pg.evaluate('a => __gps(...a)', [van[0], van[1], 8, 900_000 + i * 1000])
        if wacht(pg, "() => (document.querySelector('.gmw-info')?.dataset.aantal | 0) > 0", 700): break
    sig = (pg.evaluate("() => document.querySelector('.gmw-info')?.dataset.signaal || ''") or '').split(',')
    check(len(sig) >= 4 and sig[2] == 'kruiden' and sig[3] in ('platteland', 'bos'), 'A: een kruidensignaal in het groen (%s)' % sig)

    # ── A ── op het radarscherm
    pg.click('[data-knop=radarscherm]')
    check(wacht(pg, "() => !!document.querySelector('.gmr-marker[data-soort=kruiden] img')", 4000), 'A: een kruidenmarker op de radar')
    check('marker-kruiden.webp' in pg.evaluate("() => document.querySelector('.gmr-marker[data-soort=kruiden] img').src"), 'A: Marcels groene speld')
    check(pg.evaluate("() => document.querySelector('.gmr-marker[data-soort=kruiden] img').naturalWidth") > 0
          or wacht(pg, "() => document.querySelector('.gmr-marker[data-soort=kruiden] img').naturalWidth > 0", 3000), 'A: het plaatje laadt')
    pg.evaluate("() => document.querySelector('.gmr-marker[data-soort=kruiden]').click()")   # (alle signalen liggen op dezelfde plek)
    check('Het ruikt hier naar kruiden...' in pg.evaluate("() => document.querySelector('.gmr-paneel')?.textContent || document.body.textContent"),
          'A: de hint "Het ruikt hier naar kruiden..."')

    pg.click('.gmr-dicht')

    # ── B ── erheen lopen
    doel = (float(sig[0]), float(sig[1])) if len(sig) >= 4 else van
    t = 950_000
    for i in range(1, 13):
        t += 10_000
        pg.evaluate('a => __gps(...a)', [van[0] + (doel[0] - van[0]) * i / 12, van[1] + (doel[1] - van[1]) * i / 12, 8, t])
        if wacht(pg, "() => (JSON.parse(localStorage.getItem('%s') || '{}').tas || {}).kruiden > 0" % SLEUTEL, 300): break
    st = pg.evaluate(STAND)
    check((st.get('tas') or {}).get('kruiden') == 1, 'B: de kruiden zitten in je tas (%s)' % st.get('tas'))
    check(not pg.evaluate("() => !!document.querySelector('.gmo')"), 'B: geen wilde geomon')
    check(wacht(pg, "() => [...document.querySelectorAll('.gmw-melding')].some(m => m.textContent.includes('geneeskrachtige kruiden'))", 2000),
          'B: een melding "Je plukte geneeskrachtige kruiden!"')

    # ── C ── geven (zoals een pleister uit je tas)
    r = pg.evaluate("""async () => { const G = await import('./geomon.js?v=16'); const k = 'fibro_geomon_aaaaaaaa-0000-4000-8000-000000000400'
      const s = JSON.parse(localStorage.getItem(k)); const u = G.gebruik(s, 'kruiden'); return [u.gelukt, u.st.geomon[0].leven, u.st.tas.kruiden || 0] }""")
    check(r[0] and 69 <= r[1] <= 71 and r[2] == 0, 'C: levensbalk 30 -> 70 en de kruiden zijn op (%s)' % r)

    # ── D ── een automaat kiezen op het radarscherm (los, met een nagemaakte wereld en een drogist 70 m ten oosten)
    p2 = nieuwe_pagina(ctx, 'D'); p2.on('pageerror', lambda e: fouten.append(str(e)))
    p2.goto(BASIS + 'over.html')
    d = p2.evaluate(r"""async () => {
      const R = await import('./geomonradarscherm.js?v=8')
      const w = { gebied: () => 'stad', veilig: () => true, wegen: () => [] }
      const la = 52.0010, lo = 5.0050, oost = lo + 70 / (111320 * Math.cos(la * Math.PI / 180))
      const r = R.openRadarScherm({ wereld: w })
      r.werkBij({ pos: { lat: la, lon: lo }, gebied: 'stad', signalen: [], automaten: [{ soort: 'drogist', lat: la, lon: oost, afstand: 70,
        sleutel: 'drogist:test', automaat: 'zorg', naam: 'Geo-zorg automaat', icoon: '\u{1F48A}' }] })
      const k = document.querySelector('.gmr-marker.automaat'); if (!k) return { geen: true }
      k.click()
      const p = document.querySelector('.gmr-paneel')
      return { tekst: p.textContent, automaat: p.dataset.automaat, gekozen: document.querySelector('.gmr-marker.automaat').classList.contains('gekozen') }
    }""")
    check(not d.get('geen'), 'D: een automaat op de radar')
    check(d.get('gekozen'), 'D: na een tik is de automaat gekozen')
    t = d.get('tekst', '')
    check('Geo-zorg automaat' in t and 'Bij de drogist' in t, 'D: welke automaat en bij welke plek (%s)' % t)
    check('70 m' in t and '\u2b06\ufe0f O' in t, 'D: hoe ver en welke kant: oost (%s)' % t)
    check(d.get('automaat') == 'zorg', 'D: data-automaat = zorg')
    check(not fouten, 'E: geen paginafouten (%s)' % fouten[:3])
    b.close()

klaar()
