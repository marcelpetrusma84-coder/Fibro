# proef416 (10 dec 2026, Marcel): Geomon - je team van 6, de opslag (het zevende vakje) en wisselen door te vegen
# (geomon.js v19, geomonwidget.js v48, geomondubbel.js v2).
#  A. met 8 geomon: ◀ ▶ bladert door je team (1/6 .. 6/6), het zevende vakje is de opslag met 2 geomon
#  B. tik op de opslag: de lijst met de 2 slapers; ⇄ In je team, kies wie eruit gaat: de wissel is bewaard
#  C. een gevecht: veeg over je geomon = een ander uit je team erin (alleen uit je team, niet uit de opslag)
#  D. 2 tegen 2: veeg over je geomon = hij wordt gewisseld met een ander uit je team
#  E. in het Engels: "Storage: 2 geomon"; geen paginafouten
# Op de oude versie mislukt A al (geen opslag).
# python3 -I proef416.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000416'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
SOORTEN = ['beer', 'haan', 'kikker', 'beer', 'haan', 'kikker', 'schildpad', 'beer']


def mon(i):
    return {'id': 'g%d' % i, 'soort': SOORTEN[i - 1], 'level': 10, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}


ST8 = {'versie': 1, 'geomon': [mon(i) for i in range(1, 9)], 'actief': 'g1', 'vrij': False, 'radar': True, 'munten': 0, 'tas': {}}
ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def open_home(b, taal='nl'):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase)
    ctx.add_init_script(GEEN_GPS)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: ST8})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000)
    pg.evaluate('() => { Math.random = () => 0.5 }')
    return pg


def veeg(pg, sel, dx=-120):
    r = pg.evaluate("s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * 0.8] }", sel)
    pg.mouse.move(r[0], r[1]); pg.mouse.down(); pg.mouse.move(r[0] + dx / 2, r[1], steps=4); pg.mouse.move(r[0] + dx, r[1], steps=4); pg.mouse.up()


TEL = "() => document.querySelector('.gmw-pijlen span')?.textContent"

with sync_playwright() as p:
    b = browser(p)
    pg = open_home(b)

    # ── A ──
    check(pg.evaluate(TEL) == '1/6', 'A: 1/6 (%s)' % pg.evaluate(TEL))
    for _ in range(5): pg.click('.gmw-pijlen [data-pijl=verder]'); pg.wait_for_timeout(120)
    check(pg.evaluate(TEL) == '6/6', 'A: 6/6')
    pg.click('.gmw-pijlen [data-pijl=verder]')
    check(wacht(pg, "() => !!document.querySelector('.gmw-opslag') && document.querySelector('.gmw-opslagtekst').textContent.includes('2 geomon')", 3000), 'A: het zevende vakje is de opslag met 2 geomon')

    # ── B ──
    pg.click('[data-knop=opslag]')
    check(wacht(pg, "() => document.querySelectorAll('.gmo[data-scherm=opslag] [data-knop=inteam]').length === 2", 3000), 'B: de lijst met de 2 slapers')
    pg.click('.gmo[data-scherm=opslag] [data-knop=inteam][data-id=g7]')
    check(wacht(pg, "() => document.querySelectorAll('.gmo[data-scherm=opslag] [data-knop=uit]').length === 6", 3000), 'B: kies wie eruit gaat (6)')
    pg.click('.gmo[data-scherm=opslag] [data-knop=uit][data-id=g3]')
    wacht(pg, "() => !!document.querySelector('.gmo[data-scherm=opslag] [data-knop=inteam][data-id=g3]')", 3000)
    st = pg.evaluate(ST)
    check(st['team'][2] == 'g7' and 'g3' not in st['team'], 'B: g7 in je team op de plek van g3 (%s)' % st['team'])
    pg.click('.gmo[data-scherm=opslag] [data-knop=sluit]')

    # ── C ──
    # 12 dec 2026: na de opslag komt Dr. Geo (bewust, Marcel), daarna weer 1/6
    pg.click('.gmw-pijlen [data-pijl=verder]')
    check(wacht(pg, "() => !!document.querySelector('.gmw-drgeo')", 3000), 'A: na de opslag de pagina van Dr. Geo')
    pg.click('.gmw-pijlen [data-pijl=verder]'); pg.wait_for_timeout(200)   # terug naar 1/6
    pg.click('[data-test-naast]')
    wacht(pg, "() => !!document.querySelector('.gmo:not(.wacht) [data-knop=vecht]')", 4000)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, "() => !!document.querySelector('.gmg-knop[data-aanval]:not(:disabled)')", 6000)
    voor = pg.evaluate("() => document.querySelector('.gmo').dataset.mijn")
    veeg(pg, '.gmg-arena')
    check(wacht(pg, "() => document.querySelector('.gmo').dataset.mijn !== '%s'" % voor, 6000), 'C: vegen = een ander erin (%s -> %s)' % (voor, pg.evaluate("() => document.querySelector('.gmo').dataset.mijn")))
    na = pg.evaluate("() => document.querySelector('.gmo').dataset.mijn")
    check(na in st['team'], 'C: uit je team (%s)' % na)
    pg.close()

    # ── D ──
    pg = open_home(b)
    pg.click('[data-test-dubbel]')
    wacht(pg, "() => !!document.querySelector('.gmo[data-dubbel] [data-knop=vecht]')", 4000)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, "() => !!document.querySelector('.gmg-aanvallen button:not(:disabled)')", 6000)
    voor = pg.evaluate("() => document.querySelector('.gmd-mijn[data-i=\"0\"]').dataset.id")
    veeg(pg, '.gmd-veld')
    pg.wait_for_timeout(300)
    k = pg.query_selector('.gmg-aanvallen [data-aanval]:not(:disabled)')
    if k: k.click()
    check(wacht(pg, "() => document.querySelector('.gmd-mijn[data-i=\"0\"]').dataset.id !== '%s'" % voor, 12000), 'D: 2 tegen 2: vegen wisselt je geomon (%s -> %s)' % (voor, pg.evaluate("() => document.querySelector('.gmd-mijn[data-i=\"0\"]').dataset.id")))
    pg.close()

    # ── E ──
    pg = open_home(b, taal='en')
    for _ in range(6): pg.click('.gmw-pijlen [data-pijl=verder]'); pg.wait_for_timeout(120)
    t = pg.evaluate("() => document.querySelector('.gmw-opslagtekst')?.textContent")
    check(t == 'Storage: 2 geomon', 'E: in het Engels (%s)' % t)
    b.close()

klaar()
