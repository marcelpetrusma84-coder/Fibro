# proef419 (10 dec 2026, Marcel): Geomon - één radarknop, vliegjes, wassen en een knorrende maag (geomonwidget.js v52,
# geomongeluid.js v2, geomonradarscherm.js).
#  A. één knop voor de radar (geen 🗺️ meer): tik = de radar aan en meteen het radarscherm; ⏻ in het radarscherm = uit
#  B. heel vies: vliegjes om je geomon heen, en tikken = je hoort de vliegjes
#  C. schoonmaken (💩 Opruimen): water en bubbels over je geomon, met het watergeluid; daarna geen vliegjes meer
#  D. heel erge honger: tikken = zijn maag knort; geen paginafouten
# Op de oude versie mislukt A al (twee knoppen).
# python3 -I proef419.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000419'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def open_home(b, mon):
    ctx = context(b, breed=390, hoog=1100, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GPS)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': [mon], 'actief': mon['id'], 'vrij': True, 'radar': False, 'tas': {}}})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-sprong')", 15000)
    return pg



with sync_playwright() as p:
    b = browser(p)
    pg = open_home(b, {'id': 'k1', 'soort': 'kikker', 'level': 3, 'leven': 100, 'buik': 90, 'blij': 80, 'schoon': 8})

    # ── A ──
    check(pg.evaluate("() => !document.querySelector('.gmw-radarkaart') && document.querySelectorAll('.gmw-radar').length === 1"), 'A: één knop voor de radar')
    pg.click('.gmw-radar')
    check(wacht(pg, "() => !!document.querySelector('.gmr') && document.querySelector('.gmw-radar').classList.contains('aan')", 4000), 'A: tik = radar aan en meteen het radarscherm')
    pg.click('.gmr [data-knop=uit]')
    check(wacht(pg, "() => !document.querySelector('.gmr') && !document.querySelector('.gmw-radar').classList.contains('aan')", 3000), 'A: ⏻ = de radar uit')

    # ── B ──
    check(wacht(pg, "() => document.querySelectorAll('.gmw-vliegjes .gmw-vlieg').length === 4", 3000), 'B: heel vies: vliegjes om hem heen')
    pg.wait_for_timeout(500); pg.locator('.gmw').first.screenshot(path='/tmp/proef419-vliegjes.png')
    pg.click('.gmw-sprong')
    check(wacht(pg, "() => (globalThis.__geomonEffecten || []).includes('vliegjes')", 3000), 'B: je hoort de vliegjes')

    # ── C ──
    wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=opruimen]')
    check(wacht(pg, "() => document.querySelectorAll('.gmw-was .gmw-bel').length > 5", 2000), 'C: water en bubbels')
    pg.wait_for_timeout(400); pg.locator('.gmw').first.screenshot(path='/tmp/proef419-wassen.png')
    check(wacht(pg, "() => (globalThis.__geomonEffecten || []).includes('water')", 3000), 'C: het watergeluid')
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=opruimen]')
    check(wacht(pg, "() => !document.querySelector('.gmw-vliegjes')", 3000), 'C: schoon genoeg: geen vliegjes meer')
    pg.close()

    # ── D ──
    pg = open_home(b, {'id': 'b1', 'soort': 'beer', 'level': 3, 'leven': 100, 'buik': 6, 'blij': 80, 'schoon': 90})
    pg.click('.gmw-sprong')
    check(wacht(pg, "() => (globalThis.__geomonEffecten || []).includes('maag')", 3000), 'D: heel erge honger: zijn maag knort')
    r = pg.evaluate("async () => Promise.all(['vliegjes', 'maag', 'water'].map(n => fetch('./assets/geomon/geluid/' + n + '.mp3').then(r => r.ok)))")
    check(all(r), 'D: de geluidsbestanden bestaan')
    b.close()

klaar()
