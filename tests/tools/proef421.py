# proef421 (10 dec 2026, Marcel): Geomon - het bewegende weer in het gevecht (geomonweer.js), met de testknop voor het weer.
#  A. regen: een tekenlaag achter de geomon en een ervoor, er beweegt iets, en je hoort de regen
#  B. mist, sneeuw en nacht: iets anders te zien; overdag met zon: lege lagen en geen geluid
#  C. spelgeluid uit: stil
#  D. "minder beweging": een stilstaand beeld
#  E. veld weg: alles uit; geen paginafouten
# python3 -I proef421.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000421'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
ARENA_WEBP = open(os.path.join(sys.argv[1] if len(sys.argv) > 1 else '.', 'assets/geomon/arena-neon.webp'), 'rb').read()


def mon(id, soort, level):
    return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


RECHT = "(s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.height] }"

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase)
    ctx.add_init_script(GEEN_GPS)
    ctx.route('**/assets/geomon/veld/*.webp*', lambda r: r.fulfill(status=200, body=ARENA_WEBP, headers={'content-type': 'image/webp'}))
    st = {'versie': 1, 'geomon': [mon('m1', 'kikker', 8), mon('m2', 'haan', 6)], 'actief': 'm1', 'vrij': False, 'radar': True, 'munten': 0, 'tas': {}}
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    check(wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000), 'de widget met testknoppen')
    for w in ['zon', 'bewolkt', 'mist', 'regen']: pg.click('[data-test-weer]')
    check('regen' in pg.inner_text('[data-test-weer]'), 'de testknop kiest regen')
    pg.evaluate('r => { window.__echt = Math.random; Math.random = () => r }', 0.3)
    pg.click('[data-test-naast]')
    check(wacht(pg, "() => !!document.querySelector('.gmo[data-naast]:not(.wacht) [data-knop=vecht]')", 4000), 'een wilde geomon met een kist ernaast')
    pg.click('.gmo [data-knop=vecht]')
    check(wacht(pg, "() => !!document.querySelector('.gmg-knop[data-aanval]:not(:disabled)')", 6000), 'het gevecht begint')
    pg.wait_for_timeout(900)

    LAAG = """k => { const c = document.querySelector('.gmg-arena > canvas.' + k); if (!c || !c.width) return null
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, som = 0
      for (let i = 3; i < d.length; i += 4) if (d[i]) { n++; som = (som * 31 + i) % 1000003 } return [n, som] }"""
    STAAT = "async () => (await import('./geomonweer.js?v=1')).weerStaat()"
    zet = lambda w, n=0: pg.evaluate("async ([w, n]) => (await import('./geomonveld.js?v=' + (await (await fetch('./geomonwidget.js')).text()).match(/geomonveld\.js\?v=(\d+)/)[1])).zetVeld(document.querySelector('.gmg-arena'), { gebied: 'platteland', weer: w, nacht: n })", [w, n])

    # ── A ──
    pg.evaluate('() => { Math.random = window.__echt }'); zet('zon'); zet('regen'); pg.wait_for_timeout(600)   # weer echt toeval: druppels overal
    a1, v1 = pg.evaluate(LAAG, 'gmv-achter'), pg.evaluate(LAAG, 'gmv-voor')
    check(a1 and a1[0] > 50 and v1 and v1[0] > 50, 'A: regen achter en voor de geomon (%s, %s)' % (a1, v1))
    pg.wait_for_timeout(300)
    check(pg.evaluate(LAAG, 'gmv-voor') != v1, 'A: het beweegt')
    check(pg.evaluate("() => getComputedStyle(document.querySelector('.gmv-voor')).pointerEvents") == 'none', 'A: je tikt er doorheen')
    pg.wait_for_timeout(900)
    check(pg.evaluate(STAAT)['geluid'] == 'regen', 'A: je hoort de regen (%s)' % pg.evaluate(STAAT))

    # ── B ──
    for w, n in [('mist', 0), ('sneeuw', 0), ('zon', 1)]:
        zet(w, n); pg.wait_for_timeout(2200 if n else 500)
        x = pg.evaluate(LAAG, 'gmv-achter')
        check(x and x[0] > 20, 'B: %s%s is te zien (%s)' % (w, ' (nacht)' if n else '', x))
    zet('zon'); pg.wait_for_timeout(800)
    check(pg.evaluate(LAAG, 'gmv-achter')[0] == 0 and pg.evaluate(LAAG, 'gmv-voor')[0] == 0, 'B: zon overdag: niets getekend')
    check(pg.evaluate(STAAT)['geluid'] is None, 'B: en geen geluid')

    # ── C ──
    pg.evaluate("() => localStorage.setItem('fibro_spelgeluid', 'uit')")
    zet('regen'); pg.wait_for_timeout(1200)
    check(pg.evaluate(STAAT)['geluid'] is None, 'C: geluid uit: stil')
    pg.evaluate("() => localStorage.removeItem('fibro_spelgeluid')")

    # ── D ──
    pg.emulate_media(reduced_motion='reduce'); zet('sneeuw'); pg.wait_for_timeout(400)
    s1 = pg.evaluate(LAAG, 'gmv-achter'); pg.wait_for_timeout(400)
    check(s1[0] > 20 and pg.evaluate(LAAG, 'gmv-achter') == s1, 'D: minder beweging: een stilstaand beeld')

    # ── E ──
    zet('regen'); pg.wait_for_timeout(900)
    pg.evaluate("() => document.querySelector('.gmo').remove()"); pg.wait_for_timeout(700)
    e = pg.evaluate(STAAT)
    check(e['velden'] == 0 and e['geluid'] is None, 'E: het veld weg: alles uit (%s)' % e)
    b.close()

klaar()
