# proef374 (1 dec 2026, Marcel): Geomon - overlijden, een leeg hok en geesten bij het kerkhof (geomon.js, geomonwidget.js,
# geomonwinkels.js). Met een nagemaakte GPS en het testkaartje (tests/fixtures/geomon-mini-*, met een kerkhof).
#  A. buik al 2 dagen leeg: "nog 5 dagen om hem eten te geven"; 6 dagen en 14 uur: "nog 10 uur"
#  B. buik een week en een uur leeg: overleden; een leeg hok met een grafje en "Kikker is overleden" (geen eieren); bewaard
#  C. opnieuw openen: het hok blijft leeg
#  D. nog een geomon in je verzameling: "Kies een andere geomon" zet die in het hok
#  E. leeg hok, radar aan: een wilde geomon; vechten kan niet, vangen wel; daarna woont hij in het hok
#  F. bij het kerkhof: de geest van je overleden kikker (doorzichtig, met een stralenkrans); zwaaien; niet nog eens bij
#     hetzelfde kerkhof
#  G. testmodus: knop 👻; geen paginafouten
# Op de oude versie mislukken A en B (geen waarschuwing, een geomon gaat nooit dood).
# python3 -I proef374.py <map>
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000374'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
NEP_GPS = """
const kanalen = {}; let volg = 1
Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
  watchPosition(ok, nee) { const id = volg++; kanalen[id] = { ok, nee }; return id },
  clearWatch(id) { delete kanalen[id] }, getCurrentPosition() {} } })
window.__gps = (lat, lon, nauw, tijd) => { for (const k of Object.values(kanalen)) k.ok({ coords: { latitude: lat, longitude: lon, accuracy: nauw }, timestamp: tijd }) }
"""
M = 1 / 111194.9
NU = int(time.time() * 1000)
UUR = 3600000


def kikker(leeg_uren, **extra):
    g = {'id': 'k1', 'soort': 'kikker', 'level': 3, 'buik': 0, 'blij': 50, 'schoon': 50, 'leven': 100,
         'bijgewerkt': NU - leeg_uren * UUR, 'leegSinds': NU - leeg_uren * UUR}
    g.update(extra)
    return g


def stand(geomon, **extra):
    d = {'versie': 1, 'geomon': geomon, 'actief': geomon[0]['id'] if geomon else '', 'vrij': True, 'radar': False}
    d.update(extra)
    return d


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def open_home(b, wie, st, q=''):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    geomon_testkaart(ctx)
    ctx.add_init_script(NEP_GPS)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html' + q)
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw')?.dataset.modus", 15000)
    return pg


ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL
MODUS = "() => document.querySelector('.gmw')?.dataset.modus"

with sync_playwright() as p:
    b = browser(p)

    # ── A ── waarschuwing
    pg = open_home(b, 'A', stand([kikker(48)]))
    tekst = pg.evaluate("() => document.querySelector('.gmw-gevaar')?.textContent || ''")
    check('nog 5 dagen' in tekst.lower(), 'A: een waarschuwing: nog 5 dagen om hem eten te geven (%s)' % tekst)
    pg.context.close()
    pg = open_home(b, 'A2', stand([kikker(158)]))
    tekst = pg.evaluate("() => document.querySelector('.gmw-gevaar')?.textContent || ''")
    check('nog 10 uur' in tekst.lower(), 'A: bijna te laat: nog 10 uur (%s)' % tekst)
    pg.context.close()

    # ── B ── overleden
    pg = open_home(b, 'B', stand([kikker(169)]))
    check(pg.evaluate(MODUS) == 'leeg', 'B: een leeg hok (%s)' % pg.evaluate(MODUS))
    check(pg.evaluate("() => !!document.querySelector('.gmw-graf') && !document.querySelector('.gmw-ei') && !document.querySelector('.gmw-mon')"),
          'B: met een grafje, zonder eieren en zonder geomon')
    check('Kikker is overleden' in pg.evaluate("() => document.querySelector('.gmw-begin-wolk')?.textContent || ''"), 'B: "Kikker is overleden" (15 dec 2026: in de tekstwolk van Dr. Geo)')
    st = pg.evaluate(ST)
    check(st['actief'] == '' and len(st['overleden']) == 1 and st['overleden'][0]['soort'] == 'kikker', 'B: bewaard bij de overleden geomon')

    # ── C ── opnieuw openen
    pg.goto(BASIS + 'index.html')
    check(wacht(pg, "() => document.querySelector('.gmw')?.dataset.modus === 'leeg'", 15000), 'C: na opnieuw openen nog steeds een leeg hok')
    pg.context.close()

    # ── D ── een andere kiezen
    pg = open_home(b, 'D', stand([kikker(169), {'id': 'b1', 'soort': 'beer', 'level': 4, 'bijgewerkt': NU}]))
    check(pg.evaluate(MODUS) == 'leeg', 'D: leeg hok, ook met een beer in je verzameling')
    pg.click('[data-actie=kies-ander]')                # 15 dec 2026: een knop onder Dr. Geo
    check(wacht(pg, "() => document.querySelector('.gmw-mon')?.src.includes('/geomon/beer')", 3000), 'D: "Kies een andere geomon": de beer woont nu in het hok')
    pg.context.close()

    # ── E ── een nieuwe vangen
    pg = open_home(b, 'E', stand([kikker(169)], radar=True), '?geomontest=1')
    wacht(pg, "() => !!document.querySelector('.gmw-test')", 5000)
    pg.evaluate('() => { Math.random = () => 0 }')
    pg.click('.gmw-test:not([data-test-automaat]):not([data-test-geest])')
    check(wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vecht]')", 3000) and pg.evaluate("() => document.querySelector('.gmo [data-knop=vecht]').disabled"),
          'E: een wilde geomon; vechten kan niet zonder eigen geomon')
    pg.click('.gmo [data-knop=vang]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'gevangen'", 5000), 'E: vangen lukt wel')
    pg.click('.gmo [data-knop=klaar]')
    check(wacht(pg, "() => document.querySelector('.gmw')?.dataset.modus === 'verblijf' && !!document.querySelector('.gmw-mon')", 3000), 'E: de nieuwe geomon woont in het hok')
    check('laatsteOverleden' not in pg.evaluate(ST), 'E: de melding over het overlijden is weg')

    # ── G ── testknop 👻
    check(pg.evaluate("() => !!document.querySelector('.gmw-test[data-test-geest]')"), 'G: testmodus: knop 👻')
    pg.click('.gmw-test[data-test-geest]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.scherm === 'geest'", 3000), 'G: 👻 laat de geest zien')
    pg.click('.gmo [data-knop=zwaai]')
    pg.context.close()

    # ── F ── naar het kerkhof lopen
    pg = open_home(b, 'F', stand([{'id': 'h1', 'soort': 'haan', 'bijgewerkt': NU}], radar=True,
                                 overleden=[{'id': 'k0', 'soort': 'kikker', 'naam': '', 'level': 3, 'overleden': NU - 48 * UUR}]))
    pg.wait_for_timeout(700)   # kaart en winkels laden
    t = 1_000_000
    for i in range(0, 9):     # van 300 m ten zuiden naar het kerkhof (52.0063, 5.0104); een wilde geomon onderweg laten we gaan
        t += 30_000
        pg.evaluate('a => __gps(...a)', [52.0036 + i * 30 * M, 5.0104, 8, t])
        if pg.evaluate("() => !!document.querySelector('.gmo [data-knop=laat]')"): pg.click('.gmo [data-knop=laat]')
        if pg.evaluate("() => !!document.querySelector('.gmo[data-scherm=koffer]')"): pg.click('.gmo[data-scherm=koffer] [data-knop=ok]')   # 9 dec 2026: een zorgkoffer in de stad
        if pg.evaluate("() => document.querySelector('.gmo')?.dataset.scherm === 'geest'"): break
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.scherm === 'geest'", 4000), 'F: bij het kerkhof verschijnt een geest')
    titel = pg.evaluate("() => document.querySelector('.gmo-titel')?.textContent || ''")
    check('De geest van Kikker' in titel, 'F: de geest van je overleden kikker (%s)' % titel)
    stijl = pg.evaluate("() => { const i = document.querySelector('.gmo-geestmon'); return [Number(getComputedStyle(i).opacity), !!document.querySelector('.gmo-halo')] }")
    check(stijl[0] < 1 and stijl[1], 'F: doorzichtig, met een stralenkrans (%s)' % stijl)
    pg.click('.gmo [data-knop=zwaai]')
    check('zwaait terug' in pg.evaluate("() => document.querySelector('.gmo-tekst').textContent"), 'F: zwaaien: hij zwaait terug en verdwijnt')
    pg.click('.gmo [data-knop=klaar]')
    for i in range(9, 12):    # nog wat rondlopen bij hetzelfde kerkhof
        t += 30_000
        pg.evaluate('a => __gps(...a)', [52.0036 + i * 30 * M, 5.0104, 8, t])
        if pg.evaluate("() => !!document.querySelector('.gmo [data-knop=laat]')"): pg.click('.gmo [data-knop=laat]')
        if pg.evaluate("() => !!document.querySelector('.gmo[data-scherm=koffer]')"): pg.click('.gmo[data-scherm=koffer] [data-knop=ok]')   # 9 dec 2026: een zorgkoffer in de stad
    check(not pg.evaluate("() => document.querySelector('.gmo')?.dataset.scherm === 'geest'"), 'F: bij hetzelfde kerkhof niet nog eens')
    pg.context.close()
    b.close()

klaar()
