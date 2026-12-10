# proef420 (9 dec 2026, Marcel): Geomon - een wilde geomon kom je pas tegen als je bij de pootafdruk staat (geomonsignalen.js
# v4: RAAK_GEOMON = 15 m; kisten, nesten, kruiden en zorgkoffers nog steeds op 40 m).
#  A. op de radar staat een pootafdruk; je loopt tot 30 m ervan: nog geen geomon, de pootafdruk staat er nog
#  B. tot 10 m: daar is hij (een wilde geomon)
#  C. geen paginafouten
# Op de oude versie mislukt A (op 30 m begon de ontmoeting al).
# python3 -I proef420.py <map>
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

_bron = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'proef370.py')).read()
exec(_bron[_bron.index('UID = '):_bron.index('GEBIED_NL')].replace('000000000370', '000000000413'))
BEGIN = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'buik': 80, 'blij': 80, 'schoon': 80, 'leven': 100}],
         'actief': 'k1', 'vrij': True, 'radar': True, 'munten': 5}
START = (52.01058, 5.00212)
fouten = []


def bij(doel, meter):
    """een punt op 'meter' m van doel, aan de kant van START"""
    d = math.hypot((START[0] - doel[0]) * 111320, (START[1] - doel[1]) * 111320 * math.cos(math.radians(doel[0])))
    f = meter / d
    return (doel[0] + (START[0] - doel[0]) * f, doel[1] + (START[1] - doel[1]) * f)


with sync_playwright() as p:
    b = browser(p)
    ctx = nieuw_ctx(b, {SLEUTEL: BEGIN})
    pg = open_home(ctx, 'A')
    pg.on('pageerror', lambda e: fouten.append(str(e)))
    check(wacht(pg, "() => window.__gpsOpen && __gpsOpen() === 1 && !!document.querySelector('.gmw-info')", 15000), 'radar aan')
    pg.evaluate('() => { Math.random = () => 0.5 }')          # 0,5: alle signalen zijn een geomon (een pootafdruk)
    t = 900_000
    for i in range(6):
        t += 1000; pg.evaluate('a => __gps(...a)', [START[0], START[1], 8, t])
        if wacht(pg, "() => !!document.querySelector('.gmw-info')?.dataset.signaal", 700): break
    sig = (pg.evaluate("() => document.querySelector('.gmw-info')?.dataset.signaal || ''") or '').split(',')
    check(len(sig) >= 3 and sig[2] == 'geomon', 'A: een pootafdruk op de radar (%s)' % sig)
    doel = (float(sig[0]), float(sig[1])) if len(sig) >= 3 else START

    # ── A ── op 30 m: nog niet
    for m in (50, 40, 30):
        t += 15_000; pg.evaluate('a => __gps(...a)', [*bij(doel, m), 8, t]); pg.wait_for_timeout(300)
    check(not pg.evaluate("() => !!document.querySelector('.gmo')"), 'A: op 30 m van de pootafdruk nog geen geomon')
    pg.click('[data-knop=radarscherm]')
    check(wacht(pg, "() => !!document.querySelector('.gmr-marker[data-soort=geomon]')", 4000), 'A: de pootafdruk staat er nog')
    pg.click('.gmr-dicht')

    # ── B ── op 10 m: daar is hij
    for m in (20, 10):
        t += 15_000; pg.evaluate('a => __gps(...a)', [*bij(doel, m), 8, t]); pg.wait_for_timeout(300)
    check(wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vecht]')", 4000), 'B: bij de pootafdruk: een wilde geomon')
    check(not fouten, 'C: geen paginafouten (%s)' % fouten[:3])
    b.close()

klaar()
