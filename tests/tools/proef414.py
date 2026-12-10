# proef414 (10 dec 2026, Marcel): Geomon 2 tegen 2 (geomondubbel.js, geomonwidget.js v46).
#  A. met drie geomon: testknop 👥 = twee wilde geomon tegelijk; vangen zonder vechten kan dan niet
#  B. het gevecht: twee tegenstanders achteraan, jouw twee vooraan; tik op de rechter = je valt die aan (🎯);
#     je kiest voor allebei jouw geomon een aanval; alleen de gekozen tegenstander raakt leven kwijt
#  C. doorvechten tot het einde: gewonnen, twee keer vlees, de teller telt 2 verslagen
#  D. testknop 👥🧰: een wilde met een kist ernaast, de kist links; tegen de kist de kist-acties
#  E. met maar één geomon: altijd 1 tegen 1; in het Engels de titel "Two wild geomon"; geen paginafouten
# Op de oude versie mislukt A al (geen 2 tegen 2).
# python3 -I proef414.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000414'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def mon(id, soort, level):
    return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}


def stand(*geomon):
    return {'versie': 1, 'geomon': list(geomon), 'actief': geomon[0]['id'], 'vrij': False, 'radar': True, 'munten': 0, 'tas': {}}


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def open_home(b, st, taal='nl'):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase)
    ctx.add_init_script(GEEN_GPS)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000)
    pg.evaluate('() => { Math.random = () => 0.5 }')
    return pg


ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL
KIEZEN = "() => !!document.querySelector('.gmg-aanvallen button:not(:disabled)') || !!document.querySelector('.gmo')?.dataset.uitslag || !document.querySelector('.gmg-kies')?.hidden"
LEVEN = "() => [...document.querySelectorAll('.gmd-balk.tegen .gmg-getal')].map(e => e.textContent)"


def kies_beide(pg, knop='.gmg-aanvallen [data-aanval]'):
    for _ in range(2):
        if not wacht(pg, KIEZEN, 12000): return False
        b = pg.query_selector(knop + ':not(:disabled)')
        if not b: return True
        b.click(); pg.wait_for_timeout(150)
    return True


with sync_playwright() as p:
    b = browser(p)
    pg = open_home(b, stand(mon('m1', 'beer', 20), mon('m2', 'beer', 20), mon('m3', 'haan', 6)))

    # ── A ──
    pg.click('[data-test-dubbel]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.dubbel === '1' && document.querySelectorAll('.gmo-veld .gmo-mon').length === 2", 4000), 'A: twee wilde geomon')
    check(pg.evaluate("() => document.querySelector('.gmo [data-knop=vang]').hidden"), 'A: vangen zonder vechten kan niet bij 2 tegen 2')

    # ── B ──
    pg.click('.gmo [data-knop=vecht]')
    check(wacht(pg, "() => document.querySelectorAll('.gmd-tegen').length === 2 && document.querySelectorAll('.gmd-mijn:not([hidden])').length === 2", 5000), 'B: twee tegen twee op het veld')
    wacht(pg, KIEZEN, 6000)
    pg.click('.gmd-tegen[data-i="1"]')
    check(pg.evaluate("() => document.querySelector('.gmo').dataset.doel") == '1', 'B: tik op de rechter = die is je doel')
    voor = pg.evaluate(LEVEN)
    kies_beide(pg)
    wacht(pg, KIEZEN, 15000)
    na = pg.evaluate(LEVEN)
    check(na[0] == voor[0] and na[1] != voor[1], 'B: alleen de gekozen tegenstander raakt leven kwijt (%s -> %s)' % (voor, na))

    # ── C ──
    pg.evaluate("() => localStorage.setItem('fibro_geomon_rustig', 'uit')")
    for _ in range(40):
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        if pg.evaluate("() => !document.querySelector('.gmg-kies')?.hidden"): pg.click('.gmg-kies button'); continue
        kies_beide(pg); pg.wait_for_timeout(200)
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'gewonnen'", 15000), 'C: gewonnen (%s)' % pg.evaluate("() => document.querySelector('.gmo')?.dataset.uitslag + ' ' + document.querySelector('.gmg-tekst')?.textContent"))
    st = pg.evaluate(ST)
    check(st.get('teller', {}).get('verslagen') == 2, 'C: 2 verslagen (%s)' % st.get('teller'))
    check(sum(st['tas'].get(x, 0) for x in ['biefstuk', 'zalm', 'kippenpoot', 'kruiden']) >= 2, 'C: twee keer vlees (%s)' % st['tas'])
    pg.close()

    # ── D ──
    pg = open_home(b, stand(mon('m1', 'beer', 20), mon('m2', 'kikker', 20)))
    pg.click('[data-test-dubbel-kist]')
    wacht(pg, "() => !!document.querySelector('.gmo[data-dubbel] [data-knop=vecht]')", 4000)
    pg.click('.gmo [data-knop=vecht]')
    check(wacht(pg, "() => !!document.querySelector('.gmd-tegen[data-i=\"0\"] .gmd-plaatje.kist')", 5000), 'D: de kist staat links')
    wacht(pg, KIEZEN, 6000)
    pg.click('.gmd-tegen[data-i="0"]')
    check(wacht(pg, "() => document.querySelectorAll('.gmg-aanvallen [data-kist-actie]').length === 4 && !!document.querySelector('.gmg-aanvallen [data-knop=openen]')", 3000), 'D: tegen de kist de kist-acties en Openen')
    pg.click('.gmo [data-knop=vlucht]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'gevlucht'", 8000), 'D: vluchten = klaar')
    pg.close()

    # ── E ──
    pg = open_home(b, stand(mon('m1', 'beer', 5)), taal='en')
    pg.click('[data-test-dubbel]')
    check(wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vecht]')", 4000) and pg.evaluate("() => !document.querySelector('.gmo').dataset.dubbel"), 'E: met één geomon 1 tegen 1')
    pg.click('.gmo [data-knop=laat]')
    pg.close()
    pg = open_home(b, stand(mon('m1', 'beer', 5), mon('m2', 'haan', 5)), taal='en')
    pg.click('[data-test-dubbel]')
    wacht(pg, "() => !!document.querySelector('.gmo-titel')", 4000)
    t = pg.evaluate("() => document.querySelector('.gmo-titel').textContent")
    check(t.startswith('Two wild geomon'), 'E: in het Engels (%s)' % t)
    b.close()

klaar()
