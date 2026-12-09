# proef385 (2 dec 2026, Marcel): Geomon - de kaart in tegels (geomonwereld.js): zuinig met data.
#  A. radar uit: er wordt geen kaart opgehaald
#  B. radar aan: pas bij je eerste plek de index en alleen de tegel waar je bent; de automaat verschijnt zodra de tegel
#     binnen is; verder lopen in dezelfde tegel of op zee: niets nieuws; de tegel staat in de kast
#  C. de app opnieuw openen: alles uit de kast, niets van internet
# Op de oude versie mislukt B (die haalde de hele kaart van Nederland op).
# python3 -I proef385.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000385'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
NEP_GPS = """
const kanalen = {}; let volg = 1
Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
  watchPosition(ok, nee) { const id = volg++; kanalen[id] = { ok, nee }; return id },
  clearWatch(id) { delete kanalen[id] }, getCurrentPosition() {} } })
window.__gps = (lat, lon, nauw, tijd) => { for (const k of Object.values(kanalen)) k.ok({ coords: { latitude: lat, longitude: lon, accuracy: nauw }, timestamp: tijd }) }
"""
M = 1 / 111194.9



def stand(**extra):
    d = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'level': 5, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}],
         'actief': 'k1', 'vrij': False, 'radar': True}
    d.update(extra)
    return d


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def nieuwe_ctx(b, geteld, st):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    geomon_testkaart(ctx, geteld=geteld)
    ctx.add_init_script(NEP_GPS)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    return ctx


def open_home(ctx, wie):
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-munt')", 15000)
    pg.wait_for_timeout(500)
    return pg


def gps(pg, lat, lon, t):
    pg.evaluate('a => __gps(...a)', [lat, lon, 8, t])
    if pg.evaluate("() => !!document.querySelector('.gmo [data-knop=laat]')"): pg.click('.gmo [data-knop=laat]')
    if pg.evaluate("() => !!document.querySelector('.gmo[data-scherm=koffer]')"): pg.click('.gmo[data-scherm=koffer] [data-knop=ok]')   # 9 dec 2026: een zorgkoffer in de stad


TEGELS = lambda g: [x for x in g if x != 'index.json']

with sync_playwright() as p:
    b = browser(p)

    # ── A ── radar uit: niets ophalen
    geteld = []
    ctx = nieuwe_ctx(b, geteld, stand(radar=False))
    pg = open_home(ctx, 'A')
    pg.wait_for_timeout(800)
    check(geteld == [], 'A: radar uit: geen kaart opgehaald (%s)' % geteld)
    ctx.close()

    # ── B ── radar aan: pas bij je eerste plek, en alleen die ene tegel
    geteld = []
    ctx = nieuwe_ctx(b, geteld, stand())
    pg = open_home(ctx, 'B')
    check(geteld == [], 'B: radar aan maar nog geen plek: nog niets (%s)' % geteld)
    gps(pg, 52.0150, 5.0060, 1_000_000)          # bij de supermarkt van het testkaartje
    check(wacht(pg, "() => document.querySelector('.gmw-automaat')?.dataset.winkel === 'supermarkt'", 5000),
          'B: zodra de tegel binnen is: 🛒 Automaat (zonder nog een stap)')
    check(sorted(geteld) == ['16_10.bin.gz', '16_10.json', 'index.json'], 'B: alleen de index en tegel 16_10 (%s)' % geteld)
    t = 1_000_000
    for i in range(1, 13):                          # 300 m verder lopen, in dezelfde tegel
        t += 25_000; gps(pg, 52.0150 - i * 25 * M, 5.0060, t)
    pg.wait_for_timeout(300)
    check(len(geteld) == 3, 'B: verder lopen in dezelfde tegel: niets nieuws (%d keer opgehaald)' % len(geteld))
    gps(pg, 53.95, 3.10, t + 25_000)               # op zee: daar is geen tegel
    pg.wait_for_timeout(400)
    check(len(geteld) == 3, 'B: op zee: niets gevraagd (%s)' % geteld)
    kast = pg.evaluate("async () => (await (await caches.open('fibro-geomon-kaart')).keys()).map(r => r.url.split('/kaart/')[1]).sort()")
    check(len(kast) == 3 and kast[0].startswith('16_10.bin.gz?v=') and kast[1].startswith('16_10.json?v='), 'B: de tegel staat in de kast (%s)' % kast)

    # ── C ── de app opnieuw openen: de tegel komt uit de kast
    geteld.clear()
    pg.goto('about:blank'); pg.close()
    pg = open_home(ctx, 'C')
    gps(pg, 52.0150, 5.0060, 5_000_000)
    check(wacht(pg, "() => document.querySelector('.gmw-automaat')?.dataset.winkel === 'supermarkt'", 5000), 'C: 🛒 Automaat, uit de kast')
    check(geteld == [], 'C: niets van internet (%s)' % geteld)
    ctx.close()
    b.close()

klaar()
