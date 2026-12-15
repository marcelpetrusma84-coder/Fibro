# proef440 (15 dec 2026, Marcel): Geomon - de widget inklappen, en je hoort je geomon alleen op Home (geomonwidget.js).
#  A. de knop ▴ in de kop klapt de widget in: alleen een smal balkje (je geomon, zijn naam), het vakje op Home wordt laag;
#     na opnieuw openen is hij nog steeds ingeklapt; tik op het balkje = weer open
#  B. hij slaapt (moe) en snurkt vanzelf op Home; staat er een spel open (het spelvenster, of titelscherm.js meldt
#     'fibro-spel-open'), dan is hij stil; spel dicht = hij snurkt weer
#  C. ingeklapt snurkt hij niet vanzelf; geen paginafouten
# Op de oude versie mislukt A (er was geen knop om in te klappen) en B (hij snurkte ook tijdens een spel).
# python3 -I proef440.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000440'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
SNURK = "() => (window.__geomonEffecten || []).filter(n => n === 'snurk').length"


def open_home(ctx):
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-klap')", 15000)
    pg.wait_for_timeout(300)
    return pg


def stil_of_niet(pg):
    n = pg.evaluate(SNURK)
    pg.wait_for_timeout(7600)
    return pg.evaluate(SNURK) > n


BLOK = """() => { const b = document.querySelector('.widget-blok[data-id="geomon"]'); const d = document.querySelector('.gmw'), k = document.querySelector('.gmw-kort')
  return { h: b ? b.getBoundingClientRect().height : 0, doos: d && !d.hidden && d.getBoundingClientRect().height > 0, kort: k && !k.hidden && k.getBoundingClientRect().height > 0,
    naam: k ? k.textContent : '', klap: document.querySelector('.gmw-klap')?.getAttribute('aria-expanded') } }"""

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GEEN_GPS)
    g = {'id': 'g1', 'soort': 'kikker', 'naam': 'Kwakkie', 'level': 3, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90, 'moe': 85}
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': [g], 'actief': 'g1', 'vrij': True, 'radar': False, 'munten': 0, 'tas': {}}})
    pg = open_home(ctx)

    # ── A ──
    open_ = pg.evaluate(BLOK)
    check(open_['doos'] and not open_['kort'] and open_['klap'] == 'true', 'A: eerst is hij open (%s)' % open_)
    pg.click('.gmw-klap')
    dicht = pg.evaluate(BLOK)
    check(not dicht['doos'] and dicht['kort'] and dicht['klap'] == 'false', 'A: ingeklapt: alleen het balkje (%s)' % dicht)
    check('Kwakkie' in dicht['naam'], 'A: het balkje laat zijn naam zien (%s)' % dicht['naam'])
    check(dicht['h'] < open_['h'] * 0.6, 'A: het vakje op Home wordt laag (%d -> %d px)' % (open_['h'], dicht['h']))
    pg.locator('.widget-blok[data-id="geomon"]').screenshot(path='/tmp/proef440-dicht.png')
    pg.close()
    pg = open_home(ctx)
    check(pg.evaluate(BLOK)['kort'], 'A: opnieuw geopend: nog steeds ingeklapt')

    # ── C ── (ingeklapt: geen gesnurk)
    check(not stil_of_niet(pg), 'C: ingeklapt snurkt hij niet vanzelf')

    pg.click('.gmw-kort')
    weer = pg.evaluate(BLOK)
    check(weer['doos'] and not weer['kort'] and weer['h'] > dicht['h'], 'A: tik op het balkje: weer open (%s)' % weer)

    # ── B ──
    check(stil_of_niet(pg), 'B: op Home snurkt hij vanzelf')
    pg.evaluate("""() => { const f = document.createElement('div'); f.className = 'fibro-spelvenster'
      f.style.cssText = 'position:fixed;inset:0;z-index:10045;background:#08040f'; document.body.append(f) }""")
    check(not stil_of_niet(pg), 'B: er staat een spel open: hij is stil')
    pg.evaluate("() => document.querySelector('.fibro-spelvenster').remove()")
    pg.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-open'))")
    check(not stil_of_niet(pg), 'B: het titelscherm van een spel staat open: hij is stil')
    pg.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-dicht'))")
    check(stil_of_niet(pg), 'B: spel dicht: hij snurkt weer')
    b.close()

klaar()
