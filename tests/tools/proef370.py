# proef370 (1 dec 2026, Marcel): Geomon buiten - de radar, wilde geomon en vangen (geomonwidget.js, geomonradar.js,
# geomongebied.js). De GPS is nagemaakt; de gebiedskaart is het kleine testkaartje (tests/fixtures/geomon-mini-gebieden.bin.gz).
#  A. radar aan: de GPS gaat aan en de widget toont het gebied en de signalen (4 dec 2026: signalen, geomonsignalen.js)
#  B. naar een signaal lopen in het weiland: binnen 40 m verschijnt een wilde Draak (platteland; 15 dec 2026, was de Haan); zomaar 140 m lopen niet
#  C. vangen lukt: de doos blijft dicht (12 dec 2026: geen digitaliseren meer, bewust: Marcel), "Gevangen!", daarna twee geomon in de widget (◀ 1/2 ▶) en wisselen werkt
#  D. naar het volgende signaal: drie keer mis, dan loopt hij weg; stilstaan met een verspringende GPS geeft geen geomon
#  E. radar uit: de GPS gaat uit
#  F. geen toestemming voor je locatie: radar gaat uit, met uitleg
#  G. testmodus (?geomontest=1): knop 🚶 +100 m geeft een geomon
#  H. geen paginafouten
# Op de oude versie mislukt A (geen GPS, geen gebied).
# python3 -I proef370.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000370'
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


def loop(pg, lat, lon, meter, stap=25, sec=25, t0=[1_000_000]):
    """loop `meter` naar het noorden in stapjes, 1 m/s"""
    for i in range(0, int(meter / stap) + 1):
        t0[0] += sec * 1000
        pg.evaluate('a => __gps(...a)', [lat + i * stap * M, lon, 8, t0[0]])
        if pg.evaluate("() => !!document.querySelector('.gmo')"): return True
    return pg.evaluate("() => !!document.querySelector('.gmo')")


def naar_signaal(pg, van, t0=[2_000_000]):
    """Loop van `van` (lat, lon) naar het dichtstbijzijnde signaal, 1 m/s. Geeft (er verscheen iets, signaal)."""
    for i in range(8):                                  # de eerste keer moet de kaart er nog zijn
        t0[0] += 1000
        pg.evaluate('a => __gps(...a)', [van[0], van[1], 8, t0[0]])
        if wacht(pg, "() => (document.querySelector('.gmw-info')?.dataset.aantal | 0) > 0", 700): break
    s = (pg.evaluate("() => document.querySelector('.gmw-info')?.dataset.signaal || ''") or '').split(',')
    if len(s) < 4: return False, None
    doel = (float(s[0]), float(s[1]))
    m = ((doel[0] - van[0]) / M) ** 2 + ((doel[1] - van[1]) / M * 0.616) ** 2
    n = max(1, int(m ** 0.5 / 10) + 1)
    for i in range(1, n + 1):
        t0[0] += 10_000
        pg.evaluate('a => __gps(...a)', [van[0] + (doel[0] - van[0]) * i / n, van[1] + (doel[1] - van[1]) * i / n, 8, t0[0]])
        if wacht(pg, "() => !!document.querySelector('.gmo')", 300): return True, s
    return pg.evaluate("() => !!document.querySelector('.gmo')"), s


GEBIED_NL = {'platteland': 'Op het platteland', 'bos': 'In het bos of park', 'stad': 'In de stad', 'water': 'Bij het water'}
STAND = "() => JSON.parse(localStorage.getItem('%s') || 'null')" % SLEUTEL

with sync_playwright() as p:
    b = browser(p)
    ctx = nieuw_ctx(b, {SLEUTEL: BEGIN})

    # ── A ── radar aan
    pg = open_home(ctx, 'A')
    check(wacht(pg, "() => window.__gpsOpen && __gpsOpen() === 1 && !!document.querySelector('.gmw-info')", 15000), 'A: radar aan: de GPS staat aan')
    check('De radar zoekt' in pg.evaluate("() => document.querySelector('.gmw-info').textContent"), 'A: "De radar zoekt..."')
    pg.evaluate('() => { Math.random = () => 0.5 }')          # 0,5: een gewone geomon, 80 m naar het zuiden
    pg.evaluate('a => __gps(...a)', [52.0010, 5.0050, 8, 900_000]); pg.wait_for_timeout(600)   # de gebiedskaart laden
    pg.evaluate('a => __gps(...a)', [52.0010, 5.0050, 8, 901_000])
    check(wacht(pg, "() => (document.querySelector('.gmw-info')?.dataset.aantal | 0) >= 2", 3000)
          and 'signalen' in pg.evaluate("() => document.querySelector('.gmw-info').textContent"), 'A: de radar toont signalen (%s)' % pg.evaluate("() => document.querySelector('.gmw-info').textContent"))
    check(pg.evaluate("() => !!document.querySelector('[data-knop=radarscherm]')"), 'A: met de knop 🗺️ voor het radarscherm')

    # ── B ── naar een signaal lopen (zomaar ergens heen lopen geeft niets)
    pg.evaluate('() => { Math.random = () => 0.5 }')
    check(not loop(pg, 52.0010, 5.0230, 140), 'B: zomaar 140 m de andere kant op lopen: geen geomon (de oude 100 m-regel is weg)')
    gelukt, sig = naar_signaal(pg, (52.0010, 5.0050))
    check(gelukt, 'B: bij het signaal verschijnt een wilde geomon (%s)' % (sig,))
    titel = pg.evaluate("() => document.querySelector('.gmo-titel')?.textContent || ''")
    plek = pg.evaluate("() => document.querySelector('.gmo-gebied')?.textContent || ''")
    check(sig and sig[2] == 'geomon' and 'Een wilde Draak!' in titel and GEBIED_NL.get(sig[3], '?') in plek and 'Op het platteland' in plek,
          'B: een wilde Draak (15 dec 2026: 0,5 = de tweede op het platteland), op het platteland, net als het signaal (%s / %s)' % (titel, plek))
    check(pg.evaluate("() => document.querySelector('.gmo-veld').dataset.gebied") == 'platteland', 'B: met een weiland erachter')

    # ── C ── vangen lukt
    pg.evaluate('() => { Math.random = () => 0 }')
    pg.click('.gmo-knop[data-knop=vang]')
    check(wacht(pg, "() => document.querySelector('.gmo-veld .gm-doos')?.dataset.dicht === '1'", 4000), 'C: de doos blijft dicht op de geomon')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'gevangen'", 4000), 'C: gevangen')
    check('Gevangen! Draak woont nu in je verblijf.' in pg.evaluate("() => document.querySelector('.gmo-tekst').textContent"), 'C: "Gevangen! Draak woont nu in je verblijf."')
    pg.click('.gmo-knop[data-knop=klaar]')
    st = pg.evaluate(STAND)
    check(len(st['geomon']) == 2 and st['geomon'][1]['soort'] == 'draak' and st['actief'] == 'k1', 'C: twee geomon bewaard, de kikker blijft actief')
    check(wacht(pg, "() => document.querySelector('.gmw-pijlen span')?.textContent === '1/2'", 3000), 'C: ◀ 1/2 ▶ in de widget')
    pg.click('.gmw-pijlen button[data-pijl=verder]')
    check(wacht(pg, "() => document.querySelector('.gmw-mon')?.src.includes('draak-voor.webp')", 3000), 'C: ▶ toont de draak')
    check(pg.evaluate("() => __gpsOpen()") == 1, 'C: nog steeds één GPS-kanaal (niet dubbel)')

    # ── D ── naar het volgende signaal: mis, mis, mis -> weg; stilstaan geeft niets
    pg.evaluate('() => { Math.random = () => 0.99 }')         # 0,99: een signaal ~100 m naar het noorden, en vangen mist
    gelukt, sig = naar_signaal(pg, (52.0010 - 45 * M, 5.0050))
    check(gelukt, 'D: weer een geomon bij het volgende signaal')
    for i in range(3):
        wacht(pg, "() => !document.querySelector('.gmo-knop[data-knop=vang]')?.disabled", 3000)
        if not pg.evaluate("() => !!document.querySelector('.gmo-knop[data-knop=vang]')"): break
        pg.click('.gmo-knop[data-knop=vang]')
        pg.wait_for_timeout(700)
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'weg'", 3000), 'D: na drie keer mis loopt hij weg')
    pg.click('.gmo-knop[data-knop=klaar]')
    check(len(pg.evaluate(STAND)['geomon']) == 2, 'D: niets gevangen')
    hier = (52.0030, 5.0050 + 300 * M / 0.616)          # een eind verderop: de oude signalen zijn daar weg, de nieuwe ~100 m verder
    for i in range(60):
        pg.evaluate('a => __gps(...a)', [hier[0] + (9 if i % 2 else -9) * M, hier[1], 15, 5_000_000 + i * 5000])
    check(not pg.evaluate("() => !!document.querySelector('.gmo')"), 'D: stilstaan met een verspringende GPS geeft geen geomon')

    # ── E ── radar uit (10 dec 2026: in het radarscherm, ⏻)
    pg.click('.gmw-radar')
    wacht(pg, "() => !!document.querySelector('.gmr [data-knop=uit]')", 3000)
    pg.click('.gmr [data-knop=uit]')
    check(wacht(pg, "() => __gpsOpen() === 0 && !document.querySelector('.gmw-info')", 3000), 'E: radar uit: de GPS staat uit')
    check(pg.evaluate(STAND)['radar'] is False, 'E: bewaard')
    pg.close()

    # ── F ── geen toestemming
    pg = open_home(ctx, 'F')
    pg.evaluate("() => localStorage.setItem('test_gps_weiger', '1')")
    wacht(pg, "() => !!document.querySelector('.gmw-radar')", 15000)
    pg.click('.gmw-radar')
    check(wacht(pg, "() => !!document.querySelector('.gmw-melding') && !document.querySelector('.gmw-radar').classList.contains('aan') && !document.querySelector('.gmr')", 4000),
          'F: geen toestemming: radar weer uit (en het radarscherm dicht)')
    check('locatie' in pg.evaluate("() => document.querySelector('.gmw-melding').textContent"), 'F: met uitleg over je locatie')
    pg.evaluate("() => localStorage.removeItem('test_gps_weiger')")
    pg.close()

    # ── G ── testmodus
    ctx2 = nieuw_ctx(b, {SLEUTEL: BEGIN})
    pg = open_home(ctx2, 'G', '?geomontest=1')
    check(wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000), 'G: testmodus: knop 🚶 +100 m')
    pg.click('.gmw-test')
    check(wacht(pg, "() => !!document.querySelector('.gmo')", 3000), 'G: +100 m geeft een wilde geomon')
    pg.click('.gmo-knop[data-knop=laat]')
    check(wacht(pg, "() => !document.querySelector('.gmo')", 3000), 'G: Laat gaan sluit het scherm')
    pg.close()
    b.close()

klaar()
