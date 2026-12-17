# proef410 (9 dec 2026, Marcel): Geomon - meer automaten bij elkaar, kopen vanaf de radar, de zorgkoffer en de rode melding
# (geomonwidget.js v43, geomonradarscherm.js v14, geomonsignalen.js v3, geomonkist.js v14).
#  A. bij de drogist staat ook een supermarkt (20 m verder): de knop heet "Automaten (2)" en opent een lijstje; daaruit
#     kies je de eten-automaat
#  B. de rode melding (honger) valt niet over de kaartknop 🗺️, de knop Automaten niet over het balkje met de signalen
#  C. op de radar: de knop "Automaten (2)" onder de radar; het lijstje en de automaat komen BOVEN de radar; dicht = de radar
#     is er nog. Tik op de automaat op de radar: 🛒 Kopen opent hem
#  D. een zorgkoffer in de stad: Marcels rode speld op de radar; erheen lopen: hij gaat open en de geneesmiddelen zitten in
#     je tas (geen wilde geomon)
#  E. geen paginafouten
# Op de oude versie mislukt A (één automaat), B (de melding lag over de kaartknop), C (niet kopen op de radar) en D.
# python3 -I proef410.py <map>
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

_bron = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'proef370.py')).read()
exec(_bron[_bron.index('UID = '):_bron.index('GEBIED_NL')].replace('000000000370', '000000000410'))
NU = int(time.time() * 1000)
BEGIN = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'buik': 0, 'blij': 80, 'schoon': 80, 'leven': 60, 'leegSinds': NU - 86_400_000}],
         'actief': 'k1', 'vrij': True, 'radar': True, 'munten': 50}
STAND = "() => JSON.parse(localStorage.getItem('%s') || 'null')" % SLEUTEL
DROGIST = (52.01058, 5.00212)
fouten = []


def rect(pg, sel):
    return pg.evaluate("s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] }", sel)


def overlapt(a, b):
    return bool(a and b) and a[0] < b[2] - 1 and b[0] < a[2] - 1 and a[1] < b[3] - 1 and b[1] < a[3] - 1


def bovenop(pg, sel):
    """ligt het midden van sel echt bovenop (niet onder de radar)?"""
    return pg.evaluate("""s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect()
      const x = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 40)); return !!x && e.contains(x) }""", sel)


with sync_playwright() as p:
    b = browser(p)
    ctx = nieuw_ctx(b, {SLEUTEL: BEGIN})
    # een supermarkt 20 m naast de drogist (de tegel van het testkaartje, met één plek erbij)
    tegel = json.load(open(os.path.join(MAP, 'tests/fixtures/geomon-mini-kaart/16_10.json')))
    tegel['supermarkt'] = tegel.get('supermarkt', []) + [[5201070, 500235]]
    ctx.route('**/assets/geomon/kaart/16_10.json*', lambda r: r.fulfill(status=200, body=json.dumps(tegel), headers={'content-type': 'application/json'}))
    pg = open_home(ctx, 'A')
    pg.set_viewport_size({'width': 360, 'height': 780})
    pg.on('pageerror', lambda e: fouten.append(str(e)))
    check(wacht(pg, "() => window.__gpsOpen && __gpsOpen() === 1 && !!document.querySelector('.gmw-info')", 15000), 'radar aan')
    pg.evaluate('() => { Math.random = () => 0.75 }')          # 0,75: een zorgkoffer (alleen in de stad)

    # ── A ── twee automaten bij elkaar
    for i in range(10):
        pg.evaluate('a => __gps(...a)', [DROGIST[0], DROGIST[1], 8, 900_000 + i * 1000])
        if wacht(pg, "() => document.querySelector('.gmw-automaat')?.dataset.aantal === '2'", 700): break
    knop = pg.evaluate("() => { const a = document.querySelector('.gmw-automaat'); return a ? [a.textContent, a.dataset.aantal] : null }")
    check(knop and knop[1] == '2' and 'Automaten (2)' in knop[0], 'A: de knop "Automaten (2)" (%s)' % (knop,))

    # ── B ── niets over elkaar
    check(wacht(pg, "() => !!document.querySelector('.gmw-gevaar')", 3000), 'B: de rode melding (honger) staat er')
    gevaar, kaart, aut, info = rect(pg, '.gmw-gevaar'), rect(pg, '.gmw-radarkaart'), rect(pg, '.gmw-automaat'), rect(pg, '.gmw-info')
    check(not overlapt(gevaar, kaart), 'B: de rode melding valt niet over de kaartknop (%s / %s)' % (gevaar, kaart))
    check(not overlapt(aut, info), 'B: de knop Automaten valt niet over het signalenbalkje (%s / %s)' % (aut, info))
    check(not overlapt(aut, gevaar) and not overlapt(aut, kaart), 'B: de knop Automaten valt niet over de melding of de kaartknop')

    pg.click('.gmw-automaat')
    check(wacht(pg, "() => document.querySelectorAll('.gmo[data-scherm=automaten] .gmw-automaatlijst button').length === 2", 3000), 'A: een lijstje met 2 automaten')
    soorten = pg.evaluate("() => [...document.querySelectorAll('.gmw-automaatlijst button')].map(b => b.dataset.automaat).sort()")
    check(soorten == ['eten', 'zorg'], 'A: de zorg- en de eten-automaat (%s)' % soorten)
    tekst = pg.evaluate("() => document.querySelector('.gmw-automaatlijst').textContent")
    check('Bij de drogist' in tekst and 'Bij de supermarkt' in tekst, 'A: met de plek erbij (%s)' % tekst)
    pg.click('.gmw-automaatlijst button[data-automaat=eten]')
    check(wacht(pg, "() => document.querySelector('.gmo[data-scherm=automaat]')?.dataset.automaat === 'eten'", 3000), 'A: de eten-automaat gaat open')
    pg.evaluate("() => document.querySelector('.gmo[data-scherm=automaat] [data-knop=sluit]').click()")
    check(wacht(pg, "() => !document.querySelector('.gmo')", 2000), 'A: automaat dicht')

    # ── C ── kopen vanaf de radar
    pg.click('[data-knop=radarscherm]')
    # 17 dec 2026 (geomonradarscherm.js v20, Marcel: "zet de melding automaten in het groene scherm"): de melding staat nu
    # op het schermpje ("2 automaten hier") met de knop 🛒 Kopen ernaast, in plaats van de knop "Automaten (2)" onder de radar
    check(wacht(pg, "() => { const k = document.querySelector('.gmr-lcd .gmr-automaat'); return k && !k.hidden && k.textContent.includes('Kopen') && document.querySelector('.gmr-lcd .gmr-hier')?.textContent.includes('2') }", 4000),
          'C: op het schermpje "2 automaten hier" met de knop Kopen')
    pg.click('.gmr-automaat')
    check(wacht(pg, "() => !!document.querySelector('.gmo.boven[data-scherm=automaten]')", 3000), 'C: het lijstje gaat open')
    check(bovenop(pg, '.gmo[data-scherm=automaten] .gmo-kaart'), 'C: het lijstje ligt boven de radar')
    pg.click('.gmw-automaatlijst button[data-automaat=zorg]')
    check(wacht(pg, "() => document.querySelector('.gmo.boven[data-scherm=automaat]')?.dataset.automaat === 'zorg'", 3000), 'C: de zorg-automaat gaat open')
    check(bovenop(pg, '.gmo[data-scherm=automaat] .gma-kast'), 'C: de automaat ligt boven de radar')
    voor = pg.evaluate(STAND).get('munten')
    pg.evaluate("() => document.querySelector('.gmo[data-scherm=automaat] .gma-vakken button:not([disabled])')?.click()")
    check(wacht(pg, "() => (JSON.parse(localStorage.getItem('%s') || '{}').munten | 0) < %d" % (SLEUTEL, voor), 2000), 'C: kopen lukt (munten %s -> %s)' % (voor, pg.evaluate(STAND).get('munten')))
    pg.evaluate("() => document.querySelector('.gmo[data-scherm=automaat] [data-knop=sluit]').click()")
    check(wacht(pg, "() => !document.querySelector('.gmo') && !!document.querySelector('.gmr')", 2000), 'C: automaat dicht, de radar is er nog')
    pg.evaluate("() => document.querySelector('.gmr-marker.automaat').click()")
    check(wacht(pg, "() => !!document.querySelector('.gmr-paneel [data-knop=kopen]')", 2000), 'C: tik op de automaat op de radar: 🛒 Kopen')
    pg.click('.gmr-paneel [data-knop=kopen]')
    check(wacht(pg, "() => !!document.querySelector('.gmo.boven[data-scherm=automaat]')", 2000), 'C: Kopen opent de automaat')
    pg.evaluate("() => document.querySelector('.gmo[data-scherm=automaat] [data-knop=sluit]').click()")

    # ── D ── een zorgkoffer in de stad
    pg.evaluate('a => __gps(...a)', [DROGIST[0], DROGIST[1], 8, 940_000])      # een nieuwe meting: de signalen (de kaart is er nu)
    check(wacht(pg, "() => !!document.querySelector('.gmr-marker[data-soort=koffer] img')", 4000), 'D: de rode speld van de zorgkoffer op de radar')
    check('marker-koffer.webp' in (pg.evaluate("() => document.querySelector('.gmr-marker[data-soort=koffer] img')?.src") or ''), 'D: marker-koffer.webp')
    check(wacht(pg, "() => document.querySelector('.gmr-marker[data-soort=koffer] img').naturalWidth > 0", 3000), 'D: het plaatje laadt')
    pg.click('.gmr-dicht')
    sig = (pg.evaluate("() => document.querySelector('.gmw-info')?.dataset.signaal || ''") or '').split(',')
    check(len(sig) >= 4 and sig[2] == 'koffer' and sig[3] == 'stad', 'D: het signaal is een zorgkoffer in de stad (%s)' % sig)
    doel = (float(sig[0]), float(sig[1])) if len(sig) >= 4 else DROGIST
    t = 950_000
    for i in range(1, 13):
        t += 10_000
        pg.evaluate('a => __gps(...a)', [DROGIST[0] + (doel[0] - DROGIST[0]) * i / 12, DROGIST[1] + (doel[1] - DROGIST[1]) * i / 12, 8, t])
        if wacht(pg, "() => !!document.querySelector('.gmo[data-scherm=koffer]')", 300): break
    check(wacht(pg, "() => !!document.querySelector('.gmo[data-scherm=koffer] img.gmk-koffer')", 2000), 'D: "Je vond een zorgkoffer!" met Marcels koffer')
    check(wacht(pg, "() => document.querySelector('.gmo[data-scherm=koffer] img.gmk-koffer').naturalWidth > 0", 3000), 'D: koffer.webp laadt')
    tas = pg.evaluate(STAND).get('tas') or {}
    check(tas.get('vitamine', 0) >= 2, 'D: de geneesmiddelen zitten in je tas (%s)' % tas)
    pg.click('.gmo[data-scherm=koffer] [data-knop=ok]')
    check(wacht(pg, "() => !document.querySelector('.gmo')", 2000), 'D: dicht, geen wilde geomon')
    check(not fouten, 'E: geen paginafouten (%s)' % fouten[:3])
    b.close()

klaar()
