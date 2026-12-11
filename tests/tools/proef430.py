# proef430 (11 dec 2026, Marcel): Geomon - vechten in het park (geomonveld.js 'park', geomonwereld.js inPark,
# geomonwidget.js v58). Met een nagemaakte GPS en het proefkaartje met het Proefpark (tests/fixtures/geomon-wegen).
#  A. midden in het Proefpark, sneeuw: het gevecht speelt zich af op Marcels stadspark in de sneeuw (park-sneeuw)
#  B. op de straat naast het park: niet het park
#  C. testknop 🌳: ook buiten het park het park; nog een keer tikken = weer gewoon
#  D. het echte plaatje laadt; geen paginafouten
# Op de oude versie mislukt A (er was geen park).
# python3 -I proef430.py <map>
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000428'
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


def mon(id, soort, level):
    return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


VELD = "() => { const v = document.querySelector('.gmo .gmo-veld'); return v ? v.dataset.veld : null }"

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase)
    geteld = []
    geomon_testkaart(ctx, 'tests/fixtures/geomon-wegen', geteld)
    ctx.add_init_script(NEP_GPS)
    st = {'versie': 1, 'geomon': [mon('m1', 'kikker', 8)], 'actief': 'm1', 'vrij': False, 'radar': True, 'munten': 0, 'tas': {}}
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    check(wacht(pg, "() => !!document.querySelector('.gmw-test') && typeof window.__gps === 'function'", 15000), 'de widget met testknoppen')
    pg.wait_for_timeout(500)

    def ontmoet():
        pg.evaluate("() => document.querySelectorAll('.gmo').forEach(e => e.remove())")
        pg.evaluate('r => { window.__echt ||= Math.random; Math.random = () => r }', 0.3)
        pg.click('[data-test-naast]')
        ok = wacht(pg, "() => !!document.querySelector('.gmo .gmo-veld[data-veld]')", 5000)
        pg.evaluate('() => { Math.random = window.__echt }')
        return ok

    # ── A ──
    for i in range(30):
        pg.evaluate('() => window.__gps(52.094, 5.127)')
        if any(n.startswith('wegen/') for n in geteld): break
        pg.wait_for_timeout(300)
    check(any(n.startswith('wegen/17_10_0_2') for n in geteld), 'A: de wegtegel met het park wordt opgehaald, ook zonder radarscherm (%s)' % geteld)
    pg.wait_for_timeout(800)
    for _ in range(5): pg.click('[data-test-weer]')
    check('sneeuw' in pg.inner_text('[data-test-weer]'), 'A: de testknop kiest sneeuw')
    check(ontmoet(), 'A: een wilde geomon')
    check(pg.evaluate(VELD) == 'park-sneeuw', 'A: in het Proefpark: het park in de sneeuw (%s)' % pg.evaluate(VELD))

    # ── B ──
    pg.evaluate("() => document.querySelectorAll('.gmo').forEach(e => e.remove())")
    pg.evaluate('() => window.__gps(52.093, 5.127)'); pg.wait_for_timeout(500)
    check(ontmoet(), 'B: een wilde geomon')
    check(not (pg.evaluate(VELD) or '').startswith('park'), 'B: op de straat: niet het park (%s)' % pg.evaluate(VELD))

    # ── C ──
    pg.evaluate("() => document.querySelectorAll('.gmo').forEach(e => e.remove())")
    check(pg.get_attribute('[data-test-park]', 'data-test-park') == 'uit', 'C: de testknop 🌳 staat uit')
    pg.click('[data-test-park]')
    check(pg.get_attribute('[data-test-park]', 'data-test-park') == 'aan', 'C: aan')
    check(ontmoet(), 'C: een wilde geomon')
    check(pg.evaluate(VELD) == 'park-sneeuw', 'C: met 🌳 ook buiten het park het park (%s)' % pg.evaluate(VELD))
    pg.evaluate("() => document.querySelectorAll('.gmo').forEach(e => e.remove())")
    pg.click('[data-test-park]')
    check(ontmoet(), 'C: nog een wilde geomon')
    check(not (pg.evaluate(VELD) or '').startswith('park'), 'C: 🌳 uit: weer gewoon (%s)' % pg.evaluate(VELD))

    # ── D ──
    ok = pg.evaluate("""async () => { const r = await fetch('./assets/geomon/veld/park-nacht.webp'); const b = await createImageBitmap(await r.blob()); return [r.ok, b.width, b.height] }""")
    check(ok[0] and ok[1] > 1000 and ok[2] > 500, 'D: het echte parkplaatje laadt (%s)' % ok)
    b.close()

klaar()
