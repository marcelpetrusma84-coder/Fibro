# proef442 (15 dec 2026, Marcel): Geomon - drie nieuwe geomon: de draak, de stekelwasbeer en de kusvis (geomon.js SOORTEN,
# geomongevecht.js, geomongeluid.js, plaatjes uit tests/gen/geomon_houdingen.py).
#  A. elk staat in de widget met zijn eigen plaatje van voren (geladen), tik = zijn eigen geluidje
#  B. slaapt hij (moe), dan zie je zijn rug (het achter-plaatje, geladen); de plaatjes voor verdedigen en gewond bestaan
# Op de oude versie mislukt A (de soorten bestonden niet).
# python3 -I proef442.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000442'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def open_home(b, mon):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GEEN_GPS)
    g = {'id': 'g1', 'soort': 'kikker', 'level': 3, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90, 'moe': 0}
    g.update(mon)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': [g], 'actief': 'g1', 'vrij': True, 'radar': False, 'munten': 0, 'tas': {}}})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-mon')", 15000)
    pg.wait_for_timeout(300)
    return pg


MON = """() => { const m = document.querySelector('.gmw-mon'); return { src: m.src, houding: m.dataset.houding, geladen: m.complete && m.naturalWidth > 0 } }"""

with sync_playwright() as p:
    b = browser(p)
    for soort in ['draak', 'stekelwasbeer', 'kusvis']:
        pg = open_home(b, {'soort': soort})
        pg.wait_for_function("() => { const m = document.querySelector('.gmw-mon'); return m && m.complete && m.naturalWidth > 0 }", timeout=8000)
        m = pg.evaluate(MON)
        check(m['houding'] == 'voor' and soort + '-voor' in m['src'] and m['geladen'], 'A: %s staat er, van voren (%s)' % (soort, m))
        pg.click('.gmw-sprong')
        check(wacht(pg, "() => (window.__geomonGeluid || {}).naam === '%s'" % soort, 3000), 'A: %s: tik = zijn eigen geluidje' % soort)
        ok = pg.evaluate("async s => { for (const h of ['verdedig', 'gewond']) { if (!(await fetch('./assets/geomon/' + s + '-' + h + '.webp?v=1')).ok) return false } return (await fetch('./assets/geomon/geluid/' + s + '.mp3?v=1')).ok }", soort)
        check(ok, 'B: %s: plaatjes voor verdedigen en gewond en het geluidje bestaan' % soort)
        pg = open_home(b, {'soort': soort, 'moe': 85})
        pg.wait_for_function("() => { const m = document.querySelector('.gmw-mon'); return m && m.complete && m.naturalWidth > 0 }", timeout=8000)
        m = pg.evaluate(MON)
        check(m['houding'] == 'achter' and soort + '-achter' in m['src'] and m['geladen'], 'B: %s slaapt: zijn rug (%s)' % (soort, m))
    b.close()

klaar()
