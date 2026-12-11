# proef413 (10 dec 2026, Marcel): Geomon - het gevechtsveld met diepte, een echte achtergrond per omgeving en het weer,
# en het gevecht rechtop én liggend (geomonveld.js, geomonwidget.js v45).
#  A. een gevecht (testknop ⚔️🧰): het veld heeft diepte; de tegenstander staat achteraan en is kleiner dan jouw geomon
#     vooraan; allebei met een schaduw op de grond; de kist staat links achteraan
#  B. er is een plaatje voor deze omgeving: het veld laat het zien (assets/geomon/veld/<omgeving>-zon.webp)
#  C. het weer: regen = vallende regen over het veld; nacht zonder nachtplaatje = donkerder
#  D. liggend (800 x 380): het veld links, de knoppen rechts, alles op het scherm; geen paginafouten
# Op de oude versie mislukt A al (geen diepte).
# python3 -I proef413.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000412'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
# een plaatje voor elke omgeving (in de test: het arena-plaatje), zodat B iets te zien heeft
PLAATJES = "(async () => (await import('./geomonveld.js?v=' + (await (await fetch('./geomonwidget.js')).text()).match(/geomonveld\.js\?v=(\d+)/)[1])))().then(V => { for (const o of V.OMGEVINGEN) V.VELD_PLAATJES.add(o + '-zon'); V.VELD_PLAATJES.delete('stad-nacht') })"   # zonder nachtplaatje: ook 's avonds het zonnige (B) en donkerder (C)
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
    pg.evaluate(PLAATJES)
    pg.evaluate('r => { Math.random = () => r }', 0.3)
    pg.click('[data-test-naast]')
    check(wacht(pg, "() => !!document.querySelector('.gmo[data-naast]:not(.wacht) [data-knop=vecht]')", 4000), 'een wilde geomon met een kist ernaast')
    pg.click('.gmo [data-knop=vecht]')
    check(wacht(pg, "() => !!document.querySelector('.gmg-knop[data-aanval]:not(:disabled)')", 6000), 'het gevecht begint')
    pg.wait_for_timeout(900)

    # ── A ──
    check(pg.evaluate("() => document.querySelector('.gmg-arena').classList.contains('gmv-diepte')"), 'A: het veld heeft diepte')
    w, m, k = pg.evaluate(RECHT, '.gmg-wild'), pg.evaluate(RECHT, '.gmg-mijn'), pg.evaluate(RECHT, '.gmg-kist2')
    check(w[3] < m[3] - 60, 'A: de tegenstander staat achteraan, hoger in het veld (%d tegen %d)' % (w[3], m[3]))
    check(w[4] < m[4] * 0.7, 'A: de tegenstander is kleiner (%d tegen %d)' % (w[4], m[4]))
    check(k[2] < w[0] + 20, 'A: de kist staat links van de tegenstander')
    sch = pg.evaluate("() => [...document.querySelectorAll('.gmg-arena .gmg-ballon')].map(b => getComputedStyle(b, '::before').backgroundImage)")
    check(len(sch) == 2 and all('radial-gradient' in x for x in sch), 'A: allebei een schaduw op de grond')

    # ── B ──
    bg = pg.evaluate("() => getComputedStyle(document.querySelector('.gmg-arena')).backgroundImage")
    check('veld/' in bg and '-zon.webp' in bg, 'B: het plaatje van de omgeving (%s)' % bg[:90])

    # ── C ──
    pg.evaluate("async () => (await import('./geomonveld.js?v=' + (await (await fetch('./geomonwidget.js')).text()).match(/geomonveld\.js\?v=(\d+)/)[1])).zetVeld(document.querySelector('.gmg-arena'), { gebied: 'stad', weer: 'regen', nacht: 0 })")
    regen = pg.evaluate("() => { const w = document.querySelector('.gmg-arena .gmv-weer'); return [w.dataset.weer, !!document.querySelector('.gmg-arena > canvas.gmv-voor')] }")
    check(regen == ['regen', True], 'C: regen valt over het veld (%s)' % regen)
    pg.evaluate("async () => (await import('./geomonveld.js?v=' + (await (await fetch('./geomonwidget.js')).text()).match(/geomonveld\.js\?v=(\d+)/)[1])).zetVeld(document.querySelector('.gmg-arena'), { gebied: 'stad', weer: 'zon', nacht: 1 })")
    d = pg.evaluate("() => parseFloat(getComputedStyle(document.querySelector('.gmg-arena')).getPropertyValue('--gmv-donker'))")
    check(d > 0.5, "C: 's nachts zonder nachtplaatje: donkerder (%s)" % d)

    # ── D ──
    pg.set_viewport_size({'width': 800, 'height': 380})
    pg.wait_for_timeout(700)
    a, kn = pg.evaluate(RECHT, '.gmg-arena'), pg.evaluate(RECHT, '.gmg-aanvallen')
    check(a[2] <= kn[0] + 2, 'D: liggend staat het veld links van de knoppen')
    laatste = pg.evaluate(RECHT, '.gmg-onder')
    check(laatste[3] <= 382, 'D: liggend past alles op het scherm (%d)' % laatste[3])
    pg.screenshot(path='/tmp/proef413.png')
    b.close()

klaar()
