# proef436 (14 dec 2026, Marcel): Geomon - ⚔️ Oefengevecht ook onder 🎾 Spelen (geomonpenalty.js v2 kiesPlek extra,
# geomonwidget.js oefenGevecht('park')).
#  A. Spelen: woonkamer, achtertuin én ⚔️ Oefengevecht; met maar één geomon kan oefenen niet (en dat staat erbij)
#  B. met twee geomon: thuis (zonder GPS) kiezen wie tegen wie; het gevecht is in het park
#  C. Stoppen: allebei blijer (en hongeriger en viezer), geen ervaring; terug op Home; geen paginafouten
# Op de oude versie mislukt A (geen Oefengevecht onder Spelen).
# python3 -I proef436.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000436'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
STAND = "k => JSON.parse(localStorage.getItem(k)).geomon"


def mon(id, soort, **x):
    g = {'id': id, 'soort': soort, 'level': 4, 'xp': 2, 'leven': 80, 'buik': 70, 'blij': 40, 'schoon': 70}
    g.update(x); return g


def open_home(b, geomon):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GPS)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': geomon, 'actief': geomon[0]['id'], 'vrij': True, 'radar': False, 'munten': 5, 'tas': {}}})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-sprong')", 15000)
    return pg


def spelen(pg):
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=spelen]')
    return wacht(pg, "() => !!document.querySelector('.gmp[data-scherm=penalty-kies] [data-knop=oefenen]')", 4000)


with sync_playwright() as p:
    b = browser(p)

    # ── A ──
    pg = open_home(b, [mon('m1', 'kikker')])
    check(spelen(pg), 'A: onder Spelen: Oefengevecht')
    check(pg.evaluate("() => document.querySelectorAll('.gmp [data-plek]').length") == 2, 'A: en nog steeds de woonkamer en de achtertuin')
    check(pg.evaluate("() => document.querySelector('.gmp [data-knop=oefenen]').disabled"), 'A: met één geomon: kan niet')
    check('twee geomon' in pg.inner_text('.gmp [data-knop=oefenen]'), 'A: en dat staat erbij')

    # ── B ──
    pg = open_home(b, [mon('m1', 'kikker'), mon('m2', 'haan')])
    check(spelen(pg), 'B: Spelen')
    check(not pg.evaluate("() => document.querySelector('.gmp [data-knop=oefenen]').disabled"), 'B: met twee geomon: kan wel')
    pg.click('.gmp [data-knop=oefenen]')
    check(wacht(pg, "() => !document.querySelector('.gmp') && document.querySelectorAll('.gmo [data-knop=oefen-kies]').length === 2", 4000), 'B: kies wie er vecht (zonder GPS)')
    pg.click('[data-knop=oefen-kies][data-id=m1]'); pg.click('[data-knop=oefen-kies][data-id=m2]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.modus === 'oefen' && !!document.querySelector('.gmg-onder [data-knop=vlucht]:not(:disabled)')", 6000), 'B: het oefengevecht')
    check(pg.evaluate("() => document.querySelector('.gmg-arena').dataset.veld").startswith('park-'), 'B: in het park')

    # ── C ──
    pg.click('.gmg-onder [data-knop=vlucht]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'oefen-gevlucht'", 4000), 'C: gestopt')
    na = {g['id']: g for g in pg.evaluate(STAND, SLEUTEL)}
    for i in ('m1', 'm2'):
        check(na[i]['blij'] > 40 and na[i]['buik'] < 70 and na[i]['schoon'] < 70 and na[i]['xp'] == 2, 'C: %s blijer, hongeriger, viezer, geen ervaring (%s)' % (i, na[i]))
    pg.click('[data-knop=klaar]')
    check(wacht(pg, "() => !document.querySelector('.gmo') && !!document.querySelector('.gmw-sprong')", 3000), 'C: terug op Home')
    b.close()

klaar()
