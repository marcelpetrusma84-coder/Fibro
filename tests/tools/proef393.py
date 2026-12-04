# proef393 (4 dec 2026, Marcel): Geomon - het radarscherm met signalen (geomonradarscherm.js, geomonsignalen.js,
# geomonwereld.js v2). De GPS is nagemaakt; de kaart is het proefkaartje met wegen (tests/fixtures/geomon-wegen).
#  A. knop 🗺️: het radarscherm met de getekende wereld (met de proefweg), drie signalen met Marcels markers; ✕ sluit;
#     onderaan: Geomon is gemaakt met behulp van OpenStreetMap (link naar de licentie)
#  A2. in de woonwijk: het proefpark en de echte huizen (rechthoekjes; het schuurtje niet)
#  B. tik op een signaal: hint, afstand, windstreek, koud-warm; Volgen aan
#  C. naar het gevolgde signaal lopen: warmer; binnen 40 m sluit de radar en verschijnt de wilde geomon
#  D. een nest (zeldzaam): erheen lopen geeft een geomon-ei in je tas
#  E. in het Engels; geen paginafouten
# Op de oude versie mislukt A al (geen knop 🗺️, geen radarscherm).
# python3 -I proef393.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000393'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
BEGIN = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'buik': 80, 'blij': 80, 'schoon': 80}], 'actief': 'k1', 'vrij': False, 'radar': True}

NEP_GPS = """
window.__gpsLog = { aan: 0, uit: 0 }
const kanalen = {}; let volg = 1
Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
  watchPosition(ok, nee) { const id = volg++; kanalen[id] = { ok, nee }; __gpsLog.aan++
    if (localStorage.getItem('test_gps_weiger') === '1') setTimeout(() => nee({ code: 1 }), 50); return id },
  clearWatch(id) { if (kanalen[id]) { delete kanalen[id]; __gpsLog.uit++ } },
  getCurrentPosition() {} } })
window.__gps = (lat, lon, nauw, tijd) => { for (const k of Object.values(kanalen)) k.ok({ coords: { latitude: lat, longitude: lon, accuracy: nauw }, timestamp: tijd }) }
window.__gpsOpen = () => Object.keys(kanalen).length
"""
M = 1 / 111194.9


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def nieuw_ctx(b, extra, taal='nl'):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    geomon_testkaart(ctx, 'tests/fixtures/geomon-wegen')
    ctx.add_init_script(NEP_GPS)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, **extra})
    return ctx


def open_home(ctx, wie, q='', taal='nl'):
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html' + q)
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    return pg



HIER = (52.0966, 5.1130)          # in het bos, ~70 m van de proefweg (N123)
WARM = "() => +(document.querySelector('.gmr-balk')?.getAttribute('aria-valuenow') ?? -1)"
STAND = "() => JSON.parse(localStorage.getItem('%s') || 'null')" % SLEUTEL


def gps(pg, lat, lon, t):
    pg.evaluate('a => __gps(...a)', [lat, lon, 8, t])


def start(pg, toeval):
    wacht(pg, "() => window.__gpsOpen && __gpsOpen() === 1", 15000)
    pg.evaluate('r => { Math.random = () => r }', toeval)
    for i in range(6):
        gps(pg, HIER[0], HIER[1], 1000 + i * 1000)
        if wacht(pg, "() => (document.querySelector('.gmw-info')?.dataset.aantal | 0) > 0", 700): break


def loop_naar(pg, doel, t0, van=HIER):
    m = (((doel[0] - van[0]) / M) ** 2 + ((doel[1] - van[1]) / M * 0.615) ** 2) ** 0.5
    n = max(1, int(m / 8) + 1)
    for i in range(1, n + 1):
        t0 += 8000
        gps(pg, van[0] + (doel[0] - van[0]) * i / n, van[1] + (doel[1] - van[1]) * i / n, t0)
        pg.wait_for_timeout(120)
        if pg.evaluate("() => !!document.querySelector('.gmo') || !!document.querySelector('.gmw-melding')"): break
    return t0


with sync_playwright() as p:
    b = browser(p)

    # ── A ── het radarscherm
    ctx = nieuw_ctx(b, {SLEUTEL: BEGIN})
    pg = open_home(ctx, 'A')
    start(pg, 0.95)                   # 0,95: een gewone geomon, ~100 m naar het noorden (in het bos)
    check(pg.evaluate("() => !!document.querySelector('[data-knop=radarscherm]')"), 'A: knop 🗺️ in de widget')
    pg.click('[data-knop=radarscherm]')
    check(wacht(pg, "() => !!document.querySelector('.gmr canvas')", 3000), 'A: het radarscherm gaat open')
    gps(pg, HIER[0], HIER[1], 20_000)
    check(wacht(pg, "() => +(document.querySelector('.gmr')?.dataset.wegen || 0) >= 1", 4000), 'A: de proefweg wordt getekend')
    check(pg.evaluate("() => document.querySelectorAll('.gmr-marker[data-signaal]').length") >= 2, 'A: signalen op de radar')
    check(pg.evaluate("() => document.querySelector('.gmw-info').dataset.aantal") >= '2', 'A: en in de widget')
    src = pg.evaluate("() => document.querySelector('.gmr-marker[data-signaal] img').getAttribute('src')")
    check('marker-geomon.webp' in src, 'A: met Marcels marker (pootafdruk) (%s)' % src)
    leeg = pg.evaluate("""() => { const c = document.querySelector('.gmr canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      let n = 0; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) n++; return n }""")
    check(leeg > 100, 'A: de wereld is getekend (%d)' % leeg)
    check('In het bos' in pg.evaluate("() => document.querySelector('.gmr-status').textContent"), 'A: je staat in het bos')
    check('Tik op een signaal' in pg.evaluate("() => document.querySelector('.gmr-paneel').textContent"), 'A: uitleg: tik op een signaal')
    bron = pg.evaluate("() => [document.querySelector('.gmr-bron').textContent, document.querySelector('.gmr-bron').getAttribute('href')]")
    check('Geomon is gemaakt met behulp van OpenStreetMap' in bron[0] and 'ODbL' in bron[0] and bron[1] == 'https://www.openstreetmap.org/copyright',
          'A: "Geomon is gemaakt met behulp van OpenStreetMap", met een link naar de licentie (%s)' % bron)
    pg.click('.gmr [data-knop=sluit]')
    check(wacht(pg, "() => !document.querySelector('.gmr')", 2000), 'A: ✕ sluit de radar')

    # ── A2 ── in de woonwijk: het park en de echte huizen (4 dec 2026)
    gps(pg, 52.0931, 5.1268, 25_000)
    pg.click('[data-knop=radarscherm]')
    check(wacht(pg, "() => +(document.querySelector('.gmr')?.dataset.parken || 0) >= 1", 4000), 'A2: het Proefpark wordt getekend')
    check(wacht(pg, "() => document.querySelector('.gmr')?.dataset.gebouwen === '3'", 4000),
          'A2: de drie echte huizen (geen schuurtje, geen zelfgetekende huisjes) (%s)' % pg.evaluate("() => document.querySelector('.gmr')?.dataset.gebouwen"))
    pg.click('.gmr [data-knop=sluit]')
    gps(pg, HIER[0], HIER[1], 26_000)

    # ── B ── een signaal kiezen en volgen
    pg.click('[data-knop=radarscherm]')
    wacht(pg, "() => !!document.querySelector('.gmr-marker[data-signaal]')", 3000)
    pg.click('.gmr-marker[data-signaal]', force=True)
    tekst = pg.evaluate("() => document.querySelector('.gmr-paneel').textContent")
    check('Gekozen signaal' in tekst and 'ritselt in het bos' in tekst and ' m' in tekst, 'B: hint en afstand (%s)' % tekst)
    check(any(w in pg.evaluate("() => document.querySelector('.gmr-richting').textContent") for w in ['N', 'O', 'Z', 'W']), 'B: welke kant')
    w0 = pg.evaluate(WARM)
    check(0 <= w0 < 60, 'B: nog koud (%s)' % w0)
    pg.click('[data-knop=volg]')
    check(pg.evaluate("() => document.querySelector('[data-knop=volg]').getAttribute('aria-pressed')") == 'true', 'B: Volgen staat aan')

    # ── C ── erheen lopen: warmer, en dan de geomon
    sid = pg.evaluate("() => document.querySelector('.gmr-paneel').dataset.signaal")
    s = pg.evaluate("() => document.querySelector('.gmw-info').dataset.signaal").split(',')
    doel = (float(s[0]), float(s[1]))
    halfweg = (HIER[0] + (doel[0] - HIER[0]) * 0.4, HIER[1] + (doel[1] - HIER[1]) * 0.4)
    gps(pg, halfweg[0], halfweg[1], 40_000)
    check(wacht(pg, WARM + " > %d" % w0, 2000), 'C: dichterbij: warmer (%s -> %s)' % (w0, pg.evaluate(WARM)))
    loop_naar(pg, doel, 40_000, van=halfweg)
    check(wacht(pg, "() => !!document.querySelector('.gmo') && !document.querySelector('.gmr')", 3000), 'C: bij het signaal: de radar sluit en de wilde geomon verschijnt')
    check('Een wilde' in pg.evaluate("() => document.querySelector('.gmo-titel').textContent"), 'C: Een wilde ...!')
    pg.close()

    # ── D ── een nest
    pg = open_home(ctx, 'D')
    start(pg, 0.01)                   # 0,01: een nest, ~60 m naar het noorden
    s = pg.evaluate("() => document.querySelector('.gmw-info').dataset.signaal").split(',')
    check(s[2] == 'nest', 'D: een nest-signaal (%s)' % s)
    pg.click('[data-knop=radarscherm]')
    check(wacht(pg, "() => (document.querySelector('.gmr-marker[data-soort=nest] img')?.getAttribute('src') || '').includes('marker-nest.webp')", 3000), 'D: met de ei-marker')
    loop_naar(pg, (float(s[0]), float(s[1])), 100_000)
    check(wacht(pg, "() => (document.querySelector('.gmw-melding')?.textContent || '').includes('nest')", 3000), 'D: melding: je vond een nest')
    check(pg.evaluate(STAND)['tas'].get('ei') == 1, 'D: een geomon-ei in je tas')
    pg.close()

    # ── E ── Engels
    ctx2 = nieuw_ctx(b, {SLEUTEL: BEGIN}, taal='en')
    pg = open_home(ctx2, 'E', taal='en')
    start(pg, 0.95)                   # 0,95: een gewone geomon, ~100 m naar het noorden (in het bos)
    pg.click('[data-knop=radarscherm]')
    wacht(pg, "() => !!document.querySelector('.gmr')", 3000)
    check('Geomon radar' in pg.evaluate("() => document.querySelector('.gmr-titel').textContent"), 'E: Geomon radar')
    check('Tap a signal' in pg.evaluate("() => document.querySelector('.gmr-paneel').textContent"), 'E: Tap a signal...')
    pg.close()
    b.close()

klaar()
