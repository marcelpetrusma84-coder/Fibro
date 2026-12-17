# proef459 (17 dec 2026, Marcel): Geomon - de widget blijft even groot. Bij je geomon, bij de doos (opslag), bij
# Dr. Geo en bij een ei (één balkje) is hij even hoog; hij wordt nooit kleiner als je bladert.
# Op de oude versie mislukt dit (bij de doos en Dr. Geo werd hij een stuk kleiner).
# python3 -I proef459.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000459'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID


def mon(id, soort):
    return {'id': id, 'soort': soort, 'level': 7, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90, 'moe': 0}


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


HOOGTE = "() => { const g = document.querySelector('.gmw'), v = document.querySelector('.gmw-veld'); return [Math.round(g.getBoundingClientRect().height), v.className] }"

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase)
    team = [mon('m%d' % i, s) for i, s in enumerate(['kikker', 'beer', 'haan', 'kikker', 'beer', 'haan'])]
    ei = {'id': 'e1', 'soort': 'ei', 'level': 1, 'leven': 100, 'buik': 80, 'blij': 80, 'schoon': 80, 'teLopen': 300, 'eiTotaal': 300}
    st = {'versie': 1, 'geomon': team[:5] + [ei, mon('m9', 'kikker')], 'team': ['m0', 'm1', 'm2', 'm3', 'm4', 'e1'],
          'actief': 'm0', 'vrij': False, 'radar': False, 'munten': 0, 'tas': {}}
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    check(wacht(pg, "() => !!document.querySelector('.gmw-veld .gmw-pijlen')", 15000), 'de widget met pijltjes')
    pg.wait_for_timeout(600)
    begin, _ = pg.evaluate(HOOGTE)
    gezien = {}
    for i in range(9):
        pg.click('.gmw-pijlen [data-pijl=verder]')
        pg.wait_for_timeout(350)
        h, klas = pg.evaluate(HOOGTE)
        soort = 'opslag' if 'gmw-opslag' in klas else 'drgeo' if 'gmw-drgeo' in klas else ('ei' if pg.evaluate("() => !!document.querySelector('.gmw-eibalk')") else 'geomon')
        gezien.setdefault(soort, []).append(h)
    check(set(gezien) >= {'geomon', 'ei', 'opslag', 'drgeo'}, 'langs geomon, ei, doos en Dr. Geo (%s)' % sorted(gezien))
    for soort, hs in gezien.items():
        check(all(abs(h - begin) <= 2 for h in hs), '%s: even hoog als bij je geomon (%d, %s)' % (soort, begin, hs))
    b.close()
klaar()
