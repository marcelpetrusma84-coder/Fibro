# proef441 (15 dec 2026, Marcel): Geomon - slaapt hij, dan zie je zijn rug en staat hij stil, ook in zijn hok
# (geomonwidget.js slaaptHij). In het hok krijgt hij de Z's al als hij een beetje moe is (geomonsymbool.js 'slaapt').
#  A. in zijn hok, een beetje moe: Z's, zijn rug, stil; tik = gesnurk (geen sprongetje)
#  B. in zijn hok, uitgerust: geen Z's, van voren en hij beweegt; vrij en een beetje moe: ook van voren
# Op de oude versie mislukt A (Z's, maar hij stond van voren te ademen).
# python3 -I proef441.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000441'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def open_home(b, mon):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GEEN_GPS)
    g = {'id': 'g1', 'soort': 'kikker', 'level': 3, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90, 'moe': 0}
    vrij = mon.pop('vrij', True)
    g.update(mon)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': [g], 'actief': 'g1', 'vrij': vrij, 'radar': False, 'munten': 0, 'tas': {}}})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-mon')", 15000)
    pg.wait_for_timeout(300)
    return pg


MON = """() => { const m = document.querySelector('.gmw-mon'); return { src: m.src, houding: m.dataset.houding, anim: getComputedStyle(m).animationName,
  z: document.querySelector('.gmw-stem')?.dataset.symbool || '' } }"""

with sync_playwright() as p:
    b = browser(p)

    # ── A ──
    pg = open_home(b, {'moe': 30, 'vrij': False})
    m = pg.evaluate(MON)
    check(m['z'] == 'slaapt', 'A: in zijn hok, een beetje moe: Z\'s (%s)' % m)
    check(m['houding'] == 'achter' and 'kikker-achter' in m['src'], 'A: hij slaapt: je ziet zijn rug (%s)' % m)
    check(m['anim'] == 'none', 'A: hij staat stil (%s)' % m['anim'])
    pg.click('.gmw-sprong')
    check(wacht(pg, "() => (window.__geomonEffecten || []).includes('snurk')", 3000), 'A: tik: hij snurkt')
    check(not pg.evaluate("() => document.querySelector('.gmw-sprong').classList.contains('hop')"), 'A: geen sprongetje')

    # ── B ──
    pg = open_home(b, {'moe': 0, 'vrij': False})
    m = pg.evaluate(MON)
    check(m['z'] not in ('slaapt', 'moe') and m['houding'] == 'voor' and m['anim'] != 'none', 'B: in zijn hok, uitgerust: van voren en hij beweegt (%s)' % m)
    pg = open_home(b, {'moe': 30})
    m = pg.evaluate(MON)
    check(m['z'] not in ('slaapt', 'moe') and m['houding'] == 'voor' and m['anim'] != 'none', 'B: vrij en een beetje moe: wakker, van voren (%s)' % m)
    b.close()

klaar()
