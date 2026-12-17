# proef429 (11 dec 2026, Marcel): Geomon - oefenen met je eigen geomon via de radar (geomon.js v20, geomonwidget.js v59,
# geomonradarscherm.js v16). Met een nagemaakte GPS en het proefkaartje met het Proefpark (tests/fixtures/geomon-wegen).
#  17 dec 2026 (Marcel: "de knop oefenen is overbodig", geomonradarscherm.js v20): de knop is van de radar af; oefenen
#  gaat nu alleen thuis via 🎾 Spelen (altijd in het park). Deze test is daarop aangepast; Stoppen staat in proef436.
#  A. op de radar is er geen knop ⚔️ Oefenen meer: niet in het Proefpark, niet in het bos en niet in de stad
#  B. via Spelen kiezen: eerst wie jij bent, dan tegen wie; wie te veel honger heeft, staat er niet bij; het gevecht is in het park
#  C. vechten tot het einde: geen ervaring, geen schade, geen munten; wel blijer, hongeriger en viezer (bewaard); geen paginafouten
# python3 -I proef429.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000429'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
NEP_GPS = """
const kanalen = {}; let volg = 1
Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
  watchPosition(ok, nee) { const id = volg++; kanalen[id] = { ok, nee }; return id },
  clearWatch(id) { delete kanalen[id] }, getCurrentPosition() {} } })
window.__gps = (lat, lon) => { for (const k of Object.values(kanalen)) k.ok({ coords: { latitude: lat, longitude: lon, accuracy: 5 }, timestamp: Date.now() }) }
"""


def mon(id, soort, level, **extra):
    g = {'id': id, 'soort': soort, 'level': level, 'xp': 3, 'leven': 70, 'buik': 60, 'blij': 50, 'schoon': 60}
    g.update(extra)
    return g


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


STAND = "k => JSON.parse(localStorage.getItem(k))"

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase)
    geteld = []
    geomon_testkaart(ctx, 'tests/fixtures/geomon-wegen', geteld)
    ctx.add_init_script(NEP_GPS)
    st = {'versie': 1, 'geomon': [mon('m1', 'kikker', 6), mon('m2', 'haan', 5), mon('m3', 'beer', 4, buik=5)],
          'actief': 'm1', 'vrij': True, 'radar': True, 'munten': 11, 'tas': {}}
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    check(wacht(pg, "() => typeof window.__gps === 'function' && !!document.querySelector('[data-knop=radarscherm]')", 15000), 'de widget met de radar')

    def ga(lat, lon):
        for _ in range(20):
            pg.evaluate('([a, o]) => window.__gps(a, o)', [lat, lon]); pg.wait_for_timeout(250)
        pg.wait_for_timeout(400)

    knop = "() => !!document.querySelector('.gmr') && !document.querySelector('.gmr [data-knop=oefenen]')"

    # ── A ──
    ga(52.094, 5.127)
    pg.click('[data-knop=radarscherm]')
    check(wacht(pg, "() => !!document.querySelector('.gmr')", 4000), 'A: het radarscherm')
    ga(52.094, 5.127)
    check(pg.evaluate(knop), 'A: in het Proefpark: geen knop Oefenen op de radar')
    ga(52.092, 5.100)
    check(pg.evaluate(knop), 'A: in het bos: geen knop Oefenen')
    ga(52.093, 5.127)
    check(pg.evaluate(knop), 'A: in de stad: geen knop Oefenen')
    pg.click('.gmr [data-knop=sluit]')
    check(wacht(pg, "() => !document.querySelector('.gmr')", 3000), 'A: radar dicht')

    # ── B ── thuis via Spelen
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=spelen]')
    check(wacht(pg, "() => !!document.querySelector('.gmp [data-knop=oefenen]:not(:disabled)')", 4000), 'B: onder Spelen: Oefengevecht')
    pg.click('.gmp [data-knop=oefenen]')
    check(wacht(pg, "() => !!document.querySelector('.gmo [data-knop=oefen-kies]')", 4000), 'B: het keuzescherm')
    ids = pg.evaluate("() => [...document.querySelectorAll('[data-knop=oefen-kies]')].map(b => b.dataset.id)")
    check(ids == ['m1', 'm2'], 'B: de beer met te veel honger staat er niet bij (%s)' % ids)
    check('honger' in pg.inner_text('.gmo-oefenmoe'), 'B: en dat staat erbij')
    pg.click('[data-knop=oefen-kies][data-id=m1]')
    ids = pg.evaluate("() => [...document.querySelectorAll('[data-knop=oefen-kies]')].map(b => b.dataset.id)")
    check(ids == ['m2'], 'B: tegen wie: niet zichzelf (%s)' % ids)
    pg.click('[data-knop=oefen-kies][data-id=m2]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.modus === 'oefen' && !!document.querySelector('.gmg-knop[data-aanval]:not(:disabled)')", 6000), 'B: het oefengevecht begint')
    check(pg.evaluate("() => document.querySelector('.gmg-arena').dataset.veld") .startswith('park-'), 'B: in het park')
    check(pg.evaluate("() => !document.querySelector('.gmg-onder [data-knop=vang]') && !document.querySelector('.gmg-onder [data-knop=wissel]')"), 'B: niet vangen of wisselen')
    check(pg.evaluate("() => document.querySelector('.gmg-wild').src.includes('haan')"), 'B: de tegenstander is je eigen haan')

    # ── C ──
    for _ in range(60):
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        pg.evaluate("() => { const b = document.querySelector('.gmg-knop[data-aanval]:not(:disabled)'); if (b) b.click() }")
        pg.wait_for_timeout(400)
    uit = pg.evaluate("() => document.querySelector('.gmo')?.dataset.uitslag")
    check(uit in ('oefen-gewonnen', 'oefen-verloren'), 'C: tot het einde gevochten (%s)' % uit)
    check('Geen ervaring' in pg.inner_text('.gmg-tekst'), 'C: geen ervaring')
    na = pg.evaluate(STAND, SLEUTEL)
    g = {x['id']: x for x in na['geomon']}
    for i in ('m1', 'm2'):
        check(g[i]['xp'] == 3 and abs(g[i]["leven"] - 70) < 1, 'C: %s: geen ervaring en geen schade (%s)' % (i, g[i]))
        check(g[i]['blij'] > 50 and g[i]['buik'] < 60 and g[i]['schoon'] < 60, 'C: %s: blijer, hongeriger en viezer (%s)' % (i, g[i]))
    check(g['m3']['blij'] <= 50, 'C: de beer deed niet mee')
    check(na['munten'] == 11, 'C: geen munten')
    pg.click('[data-knop=klaar]')
    check(wacht(pg, "() => !document.querySelector('.gmo')", 3000), 'C: Klaar: het gevecht is dicht')

    b.close()

klaar()
