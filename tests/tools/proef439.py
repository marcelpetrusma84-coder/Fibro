# proef439 (14 dec 2026, Marcel): Geomon - moe = hij slaapt (geomonwidget.js, geomongeluid.js v3 'snurk').
#  A. moe: je ziet zijn rug (het achter-plaatje), hij staat stil (geen ademen), Z's bij zijn hoofd
#  B. hij snurkt: tik op hem = gesnurk (geen sprongetje, geen dierengeluid); en vanzelf af en toe (elke 7 s)
#  C. de kip zweeft niet als hij slaapt; niet moe: weer van voren en hij beweegt; het snurkgeluid bestaat; geen paginafouten
# Op de oude versie mislukt A (hij stond gewoon van voren te ademen).
# python3 -I proef439.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000439'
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


MON = """() => { const m = document.querySelector('.gmw-mon'); return { src: m.src, houding: m.dataset.houding, anim: getComputedStyle(m).animationName,
  moe: m.classList.contains('moe'), z: document.querySelector('.gmw-stem')?.dataset.symbool, ballon: !!document.querySelector('.gmw-ballon') } }"""
EFFECT = "() => (window.__geomonEffecten || []).filter(n => n === 'snurk').length"

with sync_playwright() as p:
    b = browser(p)

    # ── A ──
    pg = open_home(b, {'moe': 85})
    m = pg.evaluate(MON)
    check(m['moe'] and m['houding'] == 'achter' and 'kikker-achter' in m['src'], 'A: moe: je ziet zijn rug (%s)' % m)
    check(m['anim'] == 'none', 'A: hij staat stil (%s)' % m['anim'])
    check(m['z'] == 'moe', 'A: Z\'s bij zijn hoofd')

    # ── B ──
    voor = pg.evaluate(EFFECT)
    pg.click('.gmw-sprong')
    check(wacht(pg, "() => (window.__geomonEffecten || []).filter(n => n === 'snurk').length > %d" % voor, 3000), 'B: tik: hij snurkt')
    check(not pg.evaluate("() => document.querySelector('.gmw-sprong').classList.contains('hop')"), 'B: geen sprongetje')
    check(pg.evaluate("() => (window.__geomonGeluid || {}).naam") == 'snurk', 'B: geen dierengeluid, wel gesnurk')
    pg.keyboard.press('Escape')
    pg.evaluate("() => document.querySelector('.gmw-menu')?.sluit?.()")
    n1 = pg.evaluate(EFFECT)
    pg.wait_for_timeout(7600)
    check(pg.evaluate(EFFECT) > n1, 'B: vanzelf snurkt hij af en toe (elke 7 s)')
    ok = pg.evaluate("async () => (await fetch('./assets/geomon/geluid/snurk.mp3?v=1')).ok")
    check(ok, 'C: het snurkgeluid bestaat')

    # ── C ──
    pg = open_home(b, {'soort': 'haan', 'moe': 85})
    m = pg.evaluate(MON)
    check(m['houding'] == 'achter' and not m['ballon'], 'C: de kip slaapt op de grond, van achteren (%s)' % m)
    pg = open_home(b, {'moe': 0})
    m = pg.evaluate(MON)
    check(m['houding'] == 'voor' and 'kikker-voor' in m['src'] and m['anim'] != 'none' and not m['moe'], 'C: niet moe: van voren en hij beweegt (%s)' % m)
    n = pg.evaluate(EFFECT)
    pg.wait_for_timeout(7600)
    check(pg.evaluate(EFFECT) == n, 'C: niet moe: geen gesnurk')
    b.close()

klaar()
