# proef375 (2 dec 2026, Marcel): Geomon - de overgang en de muziek bij een wilde geomon (geomonwidget.js, titelmuziek.js).
#  A. een wilde geomon: eerst knippert het beeld (lange overgang), daarna pas zie je hem
#  B. het gevechtsdeuntje 'geomon' speelt
#  C. Vechten: een korte flits naar het gevechtsscherm; de muziek speelt door
#  D. na het gevecht (of Laat gaan) stopt de muziek
#  E. titelmuziek uit: geen muziek, wel de overgang; geen paginafouten
# Op de oude versie mislukken A en B (geen overgang, geen muziek).
# python3 -I proef375.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000375'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
STAND = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'level': 12, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}],
         'actief': 'k1', 'vrij': False, 'radar': True}
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
# dezelfde titelmuziek.js als de widget (met zijn ?v=), zodat we zien wat er speelt
SPEELT = """async () => { const e = performance.getEntriesByType('resource').find(x => x.name.includes('titelmuziek.js'))
  if (!e) return 'niet geladen'; const m = await import(e.name); return m.speeltNu() }"""


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def open_home(b, wie, extra=None):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    ctx.add_init_script(GEEN_GPS)
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: STAND, **(extra or {})})
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000)
    return pg


with sync_playwright() as p:
    b = browser(p)
    pg = open_home(b, 'A')
    pg.evaluate('() => { Math.random = () => 0.5 }')
    pg.click('.gmw-test:not([data-test-automaat]):not([data-test-geest])')
    # ── A ── eerst de overgang, dan de geomon
    check(pg.evaluate("() => !!document.querySelector('.gmw-flits[data-overgang=lang]') && document.querySelector('.gmo')?.classList.contains('wacht')"),
          'A: eerst knippert het beeld, de geomon wacht nog')
    check(wacht(pg, "() => !document.querySelector('.gmo').classList.contains('wacht')", 2000), 'A: daarna verschijnt de wilde geomon')
    check(wacht(pg, "() => !document.querySelector('.gmw-flits')", 2000), 'A: de overgang is weer weg')
    # ── B ── de muziek
    check(pg.evaluate(SPEELT) == 'geomon', 'B: het gevechtsdeuntje speelt (%s)' % pg.evaluate(SPEELT))
    # ── C ── vechten
    pg.click('.gmo [data-knop=vecht]')
    check(pg.evaluate("() => !!document.querySelector('.gmw-flits[data-overgang=kort]')"), 'C: Vechten: een korte flits')
    check(wacht(pg, "() => document.querySelectorAll('.gmg-knop[data-aanval]').length === 3", 2000), 'C: dan het gevechtsscherm')
    check(pg.evaluate(SPEELT) == 'geomon', 'C: de muziek speelt door')
    # ── D ── na het gevecht stopt hij
    for _ in range(30):
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        wacht(pg, "() => !!document.querySelector('.gmo')?.dataset.uitslag || !document.querySelector('.gmg-knop[data-aanval]')?.disabled", 8000)
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        pg.click('.gmg-knop[data-aanval=waterstraal]')
    check(wacht(pg, "() => !!document.querySelector('.gmo')?.dataset.uitslag", 8000) and pg.evaluate(SPEELT) is None, 'D: bij de uitslag stopt de gevechtsmuziek')
    pg.click('.gmg-knop[data-knop=klaar]')
    pg.click('.gmw-test:not([data-test-automaat]):not([data-test-geest])')
    wacht(pg, "() => !!document.querySelector('.gmo') && !document.querySelector('.gmo').classList.contains('wacht')", 3000)
    check(pg.evaluate(SPEELT) == 'geomon', 'D: een nieuwe geomon: weer muziek')
    pg.click('.gmo [data-knop=laat]')
    check(wacht(pg, "() => !document.querySelector('.gmo')", 2000) and pg.evaluate(SPEELT) is None, 'D: Laat gaan: de muziek stopt')
    pg.context.close()

    # ── E ── muziek uit
    pg = open_home(b, 'E', {'fibro_titelmuziek': 'uit'})
    pg.click('.gmw-test:not([data-test-automaat]):not([data-test-geest])')
    check(pg.evaluate("() => !!document.querySelector('.gmw-flits')"), 'E: met de muziek uit: wel de overgang')
    wacht(pg, "() => !!document.querySelector('.gmo') && !document.querySelector('.gmo').classList.contains('wacht')", 3000)
    check(pg.evaluate(SPEELT) is None, 'E: maar geen muziek')
    pg.context.close()
    b.close()

klaar()
