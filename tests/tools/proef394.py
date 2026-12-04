# proef394 (4 dec 2026, Marcel): Geomon - de radar draait met je mee (geomonradarscherm.js v3).
#  A. de radar opent met "de wereld draait mee" aan (🧭 ingedrukt), en jij hebt een kijkrichting
#  B. kompas naar het oosten: de wereld draait (N staat links), de markers blijven rechtop; de pijl bij het signaal draait mee
#  C. zonder kompas: de radar draait met de richting waarin je loopt
#  D. 🧭 uit: noord boven, en dat blijft zo als je de radar opnieuw opent
# Op de oude versie mislukt A al (geen knop 🧭).
# python3 -I proef394.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000394'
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



KOMPAS = "h => { for (let i = 0; i < 20; i++) { const e = new Event('deviceorientationabsolute'); Object.assign(e, { alpha: (360 - h) % 360, absolute: true }); window.dispatchEvent(e) } }"
DRAAI = "() => +(document.querySelector('.gmr')?.dataset.draai ?? -1)"
NOORD_X = """() => { const r = document.querySelector('.gmr-rond').getBoundingClientRect(), n = document.querySelector('.gmr-n').getBoundingClientRect()
  return Math.round((n.left + n.width / 2 - r.left) / r.width * 100) }"""

with sync_playwright() as p:
    b = browser(p)
    ctx = nieuw_ctx(b, {SLEUTEL: BEGIN})

    # ── A ── draait mee
    pg = open_home(ctx, 'A')
    start(pg, 0.95)
    pg.click('[data-knop=radarscherm]')
    wacht(pg, "() => !!document.querySelector('.gmr-marker[data-signaal]')", 3000)
    check(pg.evaluate("() => document.querySelector('[data-knop=draai]').getAttribute('aria-pressed')") == 'true', 'A: 🧭 "de wereld draait mee" staat aan')
    check(pg.evaluate("() => document.querySelector('.gmr-ik').classList.contains('kijkt')"), 'A: jij hebt een kijkrichting')
    check(pg.evaluate(DRAAI) == 0, 'A: nog geen richting: noord boven (%s)' % pg.evaluate(DRAAI))

    # ── B ── kompas naar het oosten
    pg.evaluate(KOMPAS, 90)
    check(wacht(pg, DRAAI + " >= 87 && " + DRAAI.replace('() => ', '') + " <= 93", 2000), 'B: kompas oost: de wereld draait 90 graden (%s)' % pg.evaluate(DRAAI))
    pg.wait_for_timeout(500)
    x = pg.evaluate(NOORD_X)
    check(x < 20, 'B: de N staat nu links (%s%%)' % x)
    tegen = pg.evaluate("() => getComputedStyle(document.querySelector('.gmr-marker[data-signaal]')).getPropertyValue('--tegen').trim()")
    check(tegen.startswith('9'), 'B: de markers draaien terug, dus ze staan rechtop (%s)' % tegen)
    pg.click('.gmr-marker[data-signaal]', force=True)
    pijl = pg.evaluate("() => document.querySelector('.gmr-pijl')?.style.transform || ''")
    s = pg.evaluate("() => document.querySelector('.gmw-info').dataset.signaal").split(',')
    check('rotate(' in pijl, 'B: de pijl naar het signaal draait mee (%s)' % pijl)
    # kompas weer naar het noorden: over de kortste kant terug
    pg.evaluate(KOMPAS, 350)
    check(wacht(pg, DRAAI + " >= 347 && " + DRAAI.replace('() => ', '') + " <= 353", 2000), 'B: kompas 350: netjes terug (%s)' % pg.evaluate(DRAAI))
    pg.close()

    # ── C ── zonder kompas: de looprichting
    pg = open_home(ctx, 'C')
    start(pg, 0.95)
    pg.click('[data-knop=radarscherm]')
    wacht(pg, "() => !!document.querySelector('.gmr canvas')", 3000)
    for i in range(1, 5):
        gps(pg, HIER[0], HIER[1] + i * 10 * M / 0.615, 50_000 + i * 10_000)        # naar het oosten lopen
        pg.wait_for_timeout(250)
    check(wacht(pg, DRAAI + " >= 80 && " + DRAAI.replace('() => ', '') + " <= 100", 2000), 'C: naar het oosten lopen: de radar draait mee (%s)' % pg.evaluate(DRAAI))

    # ── D ── noord boven
    pg.click('[data-knop=draai]')
    check(pg.evaluate(DRAAI) == 0 and pg.evaluate("() => document.querySelector('[data-knop=draai]').getAttribute('aria-pressed')") == 'false', 'D: 🧭 uit: noord boven')
    pg.wait_for_timeout(500)
    check(40 <= pg.evaluate(NOORD_X) <= 60, 'D: de N staat weer boven')
    gps(pg, HIER[0], HIER[1] + 60 * M / 0.615, 100_000)
    check(pg.evaluate(DRAAI) == 0, 'D: ook als je loopt blijft noord boven')
    pg.click('.gmr [data-knop=sluit]')
    pg.click('[data-knop=radarscherm]')
    check(wacht(pg, "() => document.querySelector('[data-knop=draai]')?.getAttribute('aria-pressed') === 'false'", 2000), 'D: bewaard: opnieuw open = noord boven')
    pg.close()
    b.close()

klaar()
