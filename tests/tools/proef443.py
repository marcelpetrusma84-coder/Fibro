# proef443 (15 dec 2026, Marcel): Geomon begint met Dr. Geo en een geomon-ei (geomonwidget.js leegHok, eiOntmoeting,
# loopEieren; geomon.js loopMetEieren; geomonsignalen.js beginNest).
#  A. nog geen geomon: Dr. Geo vraagt je een geomon-ei te zoeken (met foto en 🔊); de eieren om uit te kiezen zijn weg
#  B. Open de radar: vlak bij ligt een nest; erheen lopen = het ei; vangen lukt altijd; het ei in de widget met een
#     balkje "nog 300 m", zonder verzorgen; tik = wiebelen
#  C. na 300 m lopen komt het ei uit: een verrassing; daarna gewoon verzorgen
#  D. al je geomon overleden: Dr. Geo en een nieuw ei
# Op de oude versie mislukt A (je koos uit eieren).
# python3 -I proef443.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000443'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID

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


def nieuw_ctx(b, extra):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    geomon_testkaart(ctx)
    ctx.add_init_script(NEP_GPS)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, **extra})
    return ctx


def open_home(ctx, wie, q=''):
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html' + q)
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    return pg


STAND = "() => JSON.parse(localStorage.getItem('%s') || 'null')" % SLEUTEL
WIDGET = "() => !!document.querySelector('.gmw')"

with sync_playwright() as p:
    b = browser(p)

    # ── A ── nog geen geomon: Dr. Geo vraagt je een ei te zoeken; geen eieren om uit te kiezen
    ctx = nieuw_ctx(b, {SLEUTEL: {'versie': 1, 'geomon': [], 'actief': '', 'vrij': False, 'radar': False, 'munten': 0, 'tas': {}}})
    pg = open_home(ctx, 'A')
    check(wacht(pg, "() => !!document.querySelector('.gmw-begin-wolk')", 15000), 'A: het begin: Dr. Geo')
    t = pg.evaluate("() => document.querySelector('.gmw-begin-wolk').textContent")
    check('Dr. Geo' in t and 'geomon-ei' in t and 'radar' in t, 'A: hij vraagt je een geomon-ei te zoeken (%s)' % t)
    check(pg.evaluate("() => document.querySelector('.gmw-begin-foto').complete && document.querySelector('.gmw-begin-foto').naturalWidth > 0"), 'A: met zijn foto')
    check(pg.evaluate("() => !document.querySelector('.gmw-kies') && !document.querySelectorAll('.gmw-ei').length"), 'A: geen eieren meer om uit te kiezen')
    check(pg.evaluate("() => !!document.querySelector('[data-actie=lees-voor]')"), 'A: 🔊 voorlezen')

    # ── B ── Open de radar: vlak bij ligt een nest; erheen lopen = het ei, vangen lukt altijd
    pg.click('[data-actie=zoek-ei]')
    check(wacht(pg, "() => (JSON.parse(localStorage.getItem('%s') || '{}')).radar === true" % SLEUTEL, 3000), 'B: de radar staat aan')
    pg.evaluate('() => { Math.random = () => 0.5 }')        # 0,5: het nest ligt 57,5 m naar het zuiden
    lat, lon, t0 = 52.0010, 5.0050, 3_000_000
    for i in range(8):
        t0 += 1000
        pg.evaluate('a => __gps(...a)', [lat, lon, 8, t0])
        if wacht(pg, "() => (document.querySelector('.gmw-info')?.dataset.aantal | 0) > 0", 700): break
    check(pg.evaluate("() => (document.querySelector('.gmw-info')?.dataset.aantal | 0) > 0"), 'B: signalen op de radar')
    gevonden = False
    for i in range(1, 16):
        t0 += 5000
        pg.evaluate('a => __gps(...a)', [lat - i * 5 * M, lon, 8, t0])
        if wacht(pg, "() => !!document.querySelector('.gmo')", 300): gevonden = True; break
    check(gevonden and pg.evaluate("() => document.querySelector('.gmo').dataset.scherm") == 'ei', 'B: bij het nest: een geomon-ei (%d m)' % (i * 5))
    check(i * 5 >= 25, 'B: je moet er wel naartoe lopen (%d m)' % (i * 5))
    pg.click('.gmo [data-knop=vang]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'gevangen'", 5000), 'B: vangen lukt altijd')
    check('300 m' in pg.evaluate("() => document.querySelector('.gmo-tekst').textContent"), 'B: loop 300 m met het ei')
    pg.click('.gmo [data-knop=klaar]')
    st = pg.evaluate(STAND)
    check(len(st['geomon']) == 1 and st['geomon'][0]['soort'] == 'ei' and st['geomon'][0]['teLopen'] == 300, 'B: het ei is van jou (%s)' % st['geomon'])
    check(wacht(pg, "() => document.querySelector('.gmw-eibalk')?.dataset.teLopen === '300'", 3000), 'B: een balkje: nog 300 m')
    check('ei.webp' in pg.evaluate("() => document.querySelector('.gmw-mon').src"), 'B: je ziet je ei')
    check(pg.evaluate("() => !document.querySelector('[data-meter=buik]')"), 'B: een ei hoeft niet te eten (geen balken voor verzorgen)')
    pg.click('.gmw-sprong')
    check(wacht(pg, "() => (document.querySelector('.gmw-melding')?.textContent || '').includes('300 m')", 2000) and not pg.evaluate("() => !!document.querySelector('.gmw-menu')"), 'B: tik op het ei: hij wiebelt (geen menu)')
    ctx.close()

    # ── C ── lopen: na 300 m komt hij uit (testknop 🚶 +100 m)
    ei = {'id': 'e1', 'soort': 'ei', 'teLopen': 300, 'eiTotaal': 300}
    ctx = nieuw_ctx(b, {SLEUTEL: {'versie': 1, 'geomon': [ei], 'actief': 'e1', 'vrij': True, 'radar': True, 'munten': 0, 'tas': {}}})
    pg = open_home(ctx, 'C', '?geomontest=1')
    check(wacht(pg, "() => !!document.querySelector('.gmw-eibalk')", 15000), 'C: je ei')
    for n in range(3):
        pg.evaluate('() => { Math.random = () => 0.5 }')
        pg.click('.gmw-test >> nth=0')
        pg.wait_for_timeout(400)
        if n < 2:
            check(wacht(pg, "() => document.querySelector('.gmw-eibalk')?.dataset.teLopen === '%d'" % (200 - n * 100), 3000), 'C: nog %d m' % (200 - n * 100))
            if pg.evaluate("() => !!document.querySelector('.gmo [data-knop=laat]')"): pg.click('.gmo [data-knop=laat]')
            wacht(pg, "() => !document.querySelector('.gmo')", 3000)
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitkomen === '1'", 4000), 'C: 300 m: het ei komt uit!')
    check(wacht(pg, "() => !document.querySelector('.gmo [data-knop=ok]')?.hidden", 5000), 'C: wat is het?')
    naar = pg.evaluate("() => document.querySelector('.gmo').dataset.naar")
    pg.click('.gmo [data-knop=ok]')
    st = pg.evaluate(STAND)
    check(st['geomon'][0]['soort'] == naar and naar != 'ei' and 'teLopen' not in st['geomon'][0], 'C: een verrassing: een %s' % naar)
    check(wacht(pg, "() => !!document.querySelector('[data-meter=buik]') && !document.querySelector('.gmw-eibalk')", 3000), 'C: nu wel verzorgen')
    ctx.close()

    # ── D ── al je geomon zijn overleden: Dr. Geo, en weer een ei zoeken
    ctx = nieuw_ctx(b, {SLEUTEL: {'versie': 1, 'geomon': [], 'actief': '', 'vrij': False, 'radar': False, 'munten': 3, 'tas': {},
                                  'overleden': [{'id': 'h1', 'soort': 'haan', 'naam': 'Kukel', 'level': 2, 'overleden': 1}], 'laatsteOverleden': 'h1'}})
    pg = open_home(ctx, 'D')
    check(wacht(pg, "() => !!document.querySelector('.gmw-begin-wolk')", 15000), 'D: Dr. Geo')
    t = pg.evaluate("() => document.querySelector('.gmw-begin-wolk').textContent")
    check('Kukel is overleden' in t and 'nieuw geomon-ei' in t, 'D: overleden: zoek een nieuw ei (%s)' % t)
    check(pg.evaluate("() => !!document.querySelector('.gmw-graf')"), 'D: met het grafje')
    ctx.close()
    b.close()

klaar()
