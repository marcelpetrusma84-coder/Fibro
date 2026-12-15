# proef395 (4 dec 2026, Marcel): Geomon - Marcels kip in het gevecht (geomon.js v11, geomongevecht.js v10).
#  A. je eigen kip zie je van achteren, de wilde kip van voren; allebei zweven ze als een ballonnetje (en flapperen)
#  B. ben jij opgeladen, dan verdedigt de wilde vaak: hij staat in zijn verdedigingshouding
#  C. bijna leeg (rood): de wilde staat er gewond bij
#  D. verslagen: poef, een wolkje, en op zijn plek ligt een kippenpoot
#  E. op Home zweeft je kip ook; in het Engels: "is defeated! Poof!"
# Op de oude versie mislukt A al (geen achterkant).
# python3 -I proef395.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000395'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def stand(tas=None, soort='haan'):
    return {'versie': 1, 'geomon': [{'id': 'k1', 'soort': soort, 'level': 12, 'xp': 0, 'leven': 100, 'buik': 50, 'blij': 90, 'schoon': 90}],
            'actief': 'k1', 'vrij': False, 'radar': True, 'tas': tas or {}}


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def open_home(b, wie, st, taal='nl'):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    ctx.add_init_script(GEEN_GPS)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000)
    return pg


KIP = 'kip'   # 15 dec 2026: op het platteland wonen nu de haan en de draak: 0,8 = het platteland, en bij de derde keer 0,3 = de haan


def ontmoet(pg, toeval):
    if toeval == KIP: pg.evaluate("() => { let i = 0; Math.random = () => (i++ === 2 ? 0.3 : 0.8) }")
    else: pg.evaluate('r => { Math.random = () => r }', toeval)
    pg.click('.gmw-test')
    return wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vecht]')", 4000)


KLAAR_VOOR_BEURT = "() => { const b = document.querySelector('.gmg-knop[data-aanval]'); return !!document.querySelector('.gmo')?.dataset.uitslag || (b && !b.disabled) }"


def vecht_tot_einde(pg, aanval, max_beurten=30):
    for _ in range(max_beurten):
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        wacht(pg, KLAAR_VOOR_BEURT, 8000)
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        pg.click('.gmg-knop[data-aanval=%s]' % aanval)
    wacht(pg, "() => !!document.querySelector('.gmo')?.dataset.uitslag", 8000)
    return pg.evaluate("() => document.querySelector('.gmo')?.dataset.uitslag || ''")



TEKST = "() => document.querySelector('.gmg-tekst')?.textContent || ''"
AANVAL_BEER = 'klauw'
SRC = "s => document.querySelector(s)?.getAttribute('src') || ''"
VOLG = """() => { window.__h = []; const l = document.querySelector('.gmo')
  new MutationObserver(() => { const h = l.dataset.houding; if (h && window.__h.at(-1) !== h) window.__h.push(h) }).observe(l, { attributes: true, attributeFilter: ['data-houding'] }) }"""

with sync_playwright() as p:
    b = browser(p)

    # ── A ── van achteren en van voren
    pg = open_home(b, 'A', stand())
    check(wacht(pg, "() => !!document.querySelector('.gmw-ballon.zweeft img[src*=haan-voor]')", 3000), 'E: op Home zweeft je kip (van voren, flapperend)')
    ontmoet(pg, KIP)
    check('haan-voor' in pg.evaluate(SRC, '.gmo-mon'), 'A: de wilde kip verschijnt van voren')
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR_VOOR_BEURT, 5000)
    check('haan-achter' in pg.evaluate(SRC, '.gmg-mijn'), 'A: je eigen kip zie je van achteren (%s)' % pg.evaluate(SRC, '.gmg-mijn'))
    check('haan-voor' in pg.evaluate(SRC, '.gmg-wild'), 'A: de wilde kip van voren')
    check(pg.evaluate("() => !!document.querySelector('.gmg-ballon.wild.zweeft') && !!document.querySelector('.gmg-ballon.mijn.zweeft')"), 'A: allebei zweven ze')
    pg.evaluate(VOLG)

    # ── B ── jij laadt op, de wilde verdedigt
    pg.click('.gmg-knop[data-knop=verdedig]')
    wacht(pg, KLAAR_VOOR_BEURT, 8000)
    pg.evaluate('() => { Math.random = () => 0.3 }')
    pg.click('.gmg-knop[data-aanval=pikken]')
    check(wacht(pg, "() => (window.__h || []).includes('verdedig')", 4000), 'B: de wilde verdedigt: verdedigingshouding (%s)' % pg.evaluate("() => window.__h"))
    check(wacht(pg, "() => /verdedigt en laadt op/.test(document.querySelector('.gmg-tekst')?.textContent || '') || (window.__h || []).length > 1", 3000), 'B: tekst: de wilde verdedigt')
    wacht(pg, KLAAR_VOOR_BEURT, 8000)
    check('haan-verdedig' not in pg.evaluate(SRC, '.gmg-wild'), 'B: na de beurt staat hij weer gewoon')
    pg.context.close()

    # ── C + D ── met een beer tegen een wilde kip: gewond, dan poef en een kippenpoot
    pg = open_home(b, 'C', stand(soort='beer'))
    ontmoet(pg, KIP)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR_VOOR_BEURT, 5000)
    pg.evaluate(VOLG)
    uit = vecht_tot_einde(pg, AANVAL_BEER)
    check(uit == 'gewonnen', 'D: gewonnen (%s)' % uit)
    check(pg.evaluate("() => window.__h")[-1:] == ['gewond'], 'C: bijna leeg: de wilde stond er gewond bij (%s)' % pg.evaluate("() => window.__h"))
    check(pg.evaluate("() => document.querySelector('.gmo').dataset.poef") == '1', 'D: poef!')
    check(wacht(pg, "() => (document.querySelector('.gmg-wild')?.getAttribute('src') || '').includes('vlees-kippenpoot')", 3000), 'D: op zijn plek ligt een kippenpoot')
    check(pg.evaluate("() => document.querySelector('.gmg-wild').classList.contains('vlees') && !document.querySelector('.gmg-ballon.wild.zweeft')"), 'D: de kippenpoot zweeft niet')
    check('is verslagen! Poef!' in pg.evaluate(TEKST), 'D: tekst: is verslagen! Poef!')
    check(pg.evaluate("() => document.querySelector('.gmv-vlees')?.dataset.vlees") == 'kippenpoot', 'D: en de kippenpoot zit in je tas')
    pg.context.close()

    # ── E ── Engels
    pg = open_home(b, 'E2', stand(soort='beer'), taal='en')
    ontmoet(pg, KIP)
    pg.click('.gmo [data-knop=vecht]')
    vecht_tot_einde(pg, AANVAL_BEER)
    check('is defeated! Poof!' in pg.evaluate(TEKST), 'E: Engels: is defeated! Poof!')
    pg.context.close()

    b.close()
klaar()
