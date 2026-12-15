# proef433 (12 dec 2026, Marcel): "ik wil de 3d doos op de geomon laten vallen om ze te vangen. de doos ploft neer en dan zie je
# een stofwolk. de doos wordt weggegooid als de geomon te sterk is. de afbeelding van de doos vervangen door de doos. en na de
# doos ook Dr. Geo voor tips, een Geopedia en de optie om samen te spelen" (geomondoos.js v1, geomonwidget.js, geomon.js).
#  A. vangen mislukt: de doos valt op de wilde geomon (die zit eronder), plof met een stofwolk, wiebelen, en de doos wordt
#     weggegooid ("Te sterk! Hij gooide de doos weg."); daarna staat de geomon er weer en is de doos weg
#  B. vangen lukt: de doos valt, klik, en blijft dicht op de geomon (geen digitaliseren meer), "Gevangen!"; de Geopedia weet dat je hem ving
#  C. de opslag (achter je team): de kartonnen doos met het briefje "Opslag: 2 geomon"; het briefje staat op het papier van de doos
#  D. daarna de pagina van Dr. Geo: zijn foto, het bordje DR. GEO en drie knoppen naast elkaar
#  E. Geopedia: alle 10 soorten (15 dec 2026: + draak, stekelwasbeer, kusvis), gevangen in kleur, gezien in grijs, onbekend als schaduw met ???; Handige tips (10);
#     Samen spelen: Samen lopen aan/uit (bewaard) en de Geomon Arena
#  F. in het Engels: "Storage: 2 geomon", "Playing together", "Too strong! It threw the box away."
# Op de oude versie mislukt alles (geen doos, geen Dr. Geo).
# python3 -I proef433.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000433'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
SOORTEN = ['beer', 'haan', 'kikker', 'beer', 'haan', 'kikker', 'beer', 'haan']
def mon(i): return {'id': 'g%d' % i, 'soort': SOORTEN[i - 1], 'level': 10, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90}
ST8 = {'versie': 1, 'geomon': [mon(i) for i in range(1, 9)], 'actief': 'g1', 'vrij': False, 'radar': True, 'munten': 0, 'tas': {},
       'pedia': {'gezien': ['schildpad'], 'gevangen': []}}
ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL
TEL = "() => document.querySelector('.gmw-pijlen span')?.textContent"

def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None

def open_home(b, taal='nl', stand=ST8):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase); ctx.add_init_script(GEEN_GPS)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: stand})
    pg = nieuwe_pagina(ctx, 'a' + taal)
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-test')", 15000)
    return pg

def ontmoet(pg):
    pg.evaluate('() => { Math.random = () => 0.5 }')
    pg.click('.gmw-test:not([data-test-automaat]):not([data-test-geest]):not([data-test-kist]):not([data-test-naast]):not([data-test-dubbel]):not([data-test-dubbel-kist]):not([data-test-weer]):not([data-test-park])')
    return wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vang]')", 4000)

try:
    with sync_playwright() as p:
        b = browser(p)
        pg = open_home(b)
        # ── A ── mislukt
        check(ontmoet(pg), 'A: een wilde geomon')
        soort = pg.evaluate("() => document.querySelector('.gmo').dataset.soort")
        pg.evaluate('() => { Math.random = () => 0.99 }')     # vangen mislukt
        pg.click('.gmo [data-knop=vang]')
        check(wacht(pg, "() => !!document.querySelector('.gmo-veld .gm-doos img[src*=\"doos.webp\"]')", 1500), 'A: de doos verschijnt boven de geomon')
        check(wacht(pg, "() => document.querySelector('.gm-doos')?.dataset.stap === 'plof'", 1500), 'A: plof')
        check(pg.evaluate("() => document.querySelectorAll('.gmo-veld .gm-stof i').length") >= 5, 'A: een stofwolk')
        check(pg.evaluate("() => document.querySelector('.gmo-mon.wild').classList.contains('gm-doos-onder')"), 'A: de geomon zit onder de doos')
        r = pg.evaluate("""() => { const d = document.querySelector('.gm-doos').getBoundingClientRect(), m = document.querySelector('.gmo-mon.wild').getBoundingClientRect()
            return [Math.round(d.left + d.width / 2 - (m.left + m.width / 2)), Math.round(d.bottom - m.bottom), Math.round(d.width), Math.round(m.width)] }""")
        check(abs(r[0]) < 8 and abs(r[1]) < 30 and r[2] >= r[3], 'A: de doos staat precies op de geomon (%s)' % r)
        pg.wait_for_timeout(250); pg.screenshot(path='/tmp/doos-plof.png')
        check(wacht(pg, "() => document.querySelector('.gm-doos')?.dataset.stap === 'worstel'", 3000), 'A: de geomon worstelt')
        check(wacht(pg, "() => document.querySelector('.gm-doos')?.dataset.stap === 'weg'", 2000), 'A: de doos wordt weggegooid')
        check(wacht(pg, "() => !document.querySelector('.gm-doos') && !document.querySelector('.gmo-mon.wild').classList.contains('gm-doos-onder')", 2500), 'A: daarna is de doos weg en staat de geomon er weer')
        check('Te sterk! Hij gooide de doos weg.' in pg.inner_text('.gmo-tekst'), 'A: "Te sterk! Hij gooide de doos weg."')
        check(soort in pg.evaluate(ST)['pedia']['gezien'], 'A: de Geopedia weet dat je hem zag (%s)' % soort)
        # ── B ── gelukt
        wacht(pg, "() => !document.querySelector('.gmo [data-knop=vang]').disabled", 3000)
        pg.evaluate('() => { Math.random = () => 0 }')
        pg.click('.gmo [data-knop=vang]')
        check(wacht(pg, "() => document.querySelector('.gm-doos')?.dataset.stap === 'klik'", 4000), 'B: klik')
        check(pg.evaluate("() => document.querySelector('.gm-doos').dataset.uitslag") == 'gelukt', 'B: de doos weet dat het lukt')
        check(wacht(pg, "() => document.querySelector('.gm-doos')?.dataset.dicht === '1'", 3000), 'B: de doos blijft dicht staan')
        check(pg.evaluate("() => document.querySelector('.gmo-mon.wild').classList.contains('gm-doos-onder') && !document.querySelector('.gmo-veld').classList.contains('digi')"), 'B: de geomon zit in de doos, geen digitaliseren')
        check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'gevangen'", 4000), 'B: gevangen')
        check(soort in pg.evaluate(ST)['pedia']['gevangen'], 'B: de Geopedia weet dat je hem ving')
        check(pg.evaluate("() => !!document.querySelector('.gm-doos[data-dicht=\"1\"]')"), 'B: bij "Gevangen!" staat de doos er nog')
        pg.screenshot(path='/tmp/doos-gevangen.png')
        pg.click('.gmo [data-knop=klaar]')
        # ── C ── de opslag
        for _ in range(8):
            if pg.evaluate("() => !!document.querySelector('.gmw-opslag')"): break
            pg.click('.gmw-pijlen [data-pijl=verder]'); pg.wait_for_timeout(150)
        check(wacht(pg, "() => !!document.querySelector('.gmw-opslag .gmw-doosplaatje[src*=\"opslag-doos.webp\"]')", 3000), 'C: de opslag is de kartonnen doos')
        t = pg.inner_text('.gmw-briefje')
        check('OPSLAG: 3 GEOMON' in t.upper() and 'SLAPEN' in t.upper(), 'C: het briefje: "Opslag: 3 geomon", "Ze slapen" (%s)' % t.replace('\n', ' | '))
        pos = pg.evaluate("""() => { const v = document.querySelector('.gmw-doosvak').getBoundingClientRect(), b = document.querySelector('.gmw-briefje').getBoundingClientRect(), t = document.querySelector('.gmw-opslagtekst').getBoundingClientRect()
            return [(b.left - v.left) / v.width, (b.top - v.top) / v.height, t.width <= b.width + 1, v.width > 200] }""")
        check(0.3 < pos[0] < 0.4 and 0.42 < pos[1] < 0.52 and pos[2] and pos[3], 'C: het briefje staat op het papier van de doos en de tekst past (%s)' % pos)
        pg.screenshot(path='/tmp/opslag-doos.png')
        pg.click('[data-knop=opslag]')
        check(wacht(pg, "() => !!document.querySelector('.gmo[data-scherm=opslag]')", 3000), 'C: tik: de lijst met slapers')
        pg.click('.gmo[data-scherm=opslag] [data-knop=sluit]')
        # ── D ── Dr. Geo
        pg.click('.gmw-pijlen [data-pijl=verder]')
        check(wacht(pg, "() => !!document.querySelector('.gmw-drgeo .gmw-drgeo-foto[src*=\"dr-geo.webp\"]')", 3000), 'D: na de opslag Dr. Geo')
        check(pg.inner_text('.gmw-drgeo-bord') == 'DR. GEO' and pg.evaluate(TEL) == '🧑‍🔬', 'D: het bordje DR. GEO')
        k = pg.evaluate("[...document.querySelectorAll('.gmw-drgeo-knop')].map(b => { const r = b.getBoundingClientRect(); return [b.dataset.knop, Math.round(r.top), b.innerText.replace(/\\n/g, ' ')] })")
        check([x[0] for x in k] == ['geopedia', 'tips', 'samen'] and len(set(x[1] for x in k)) == 1, 'D: drie knoppen naast elkaar (%s)' % k)
        check('GEOPEDIA' in k[0][2].upper() and 'HANDIGE TIPS' in k[1][2].upper() and 'SAMEN SPELEN' in k[2][2].upper(), 'D: Geopedia, Handige tips, Samen spelen')
        past = pg.evaluate("(() => { const v = document.querySelector('.gmw-drgeo').getBoundingClientRect(); return [...document.querySelectorAll('.gmw-drgeo-knop, .gmw-drgeo-bord')].every(e => { const r = e.getBoundingClientRect(); return r.left >= v.left - 1 && r.right <= v.right + 1 && r.bottom <= v.bottom + 1 }) })()")
        check(past, 'D: alles past in de widget')
        pg.screenshot(path='/tmp/drgeo.png')
        # ── E ── Geopedia, tips, samen
        pg.click('.gmw-drgeo-knop[data-knop=geopedia]')
        check(wacht(pg, "() => !!document.querySelector('.gmo[data-scherm=geopedia]')", 3000), 'E: de Geopedia')
        kaarten = pg.evaluate("[...document.querySelectorAll('.gmo-pedia-kaart')].map(k => [k.dataset.soort, k.dataset.stand, k.querySelector('b').textContent])")
        stand = {k[0]: k[1] for k in kaarten}
        check(len(kaarten) == 10, 'E: alle 10 soorten (%d)' % len(kaarten))
        check(stand.get('beer') == 'gevangen' and stand.get('schildpad') == 'gezien' and stand.get('yogi') == 'onbekend' and stand.get('schildvuist') == 'onbekend', 'E: gevangen / gezien / onbekend (%s)' % stand)
        check(any(k[0] == 'yogi' and k[2] == '???' for k in kaarten), 'E: onbekend = ???')
        t = pg.inner_text('.gmo[data-scherm=geopedia]')
        check('van de 10 soorten gevangen' in t and 'Psyche' not in t, 'E: de teller, en niets verraden over onbekende soorten')
        pg.wait_for_timeout(600); pg.screenshot(path='/tmp/geopedia.png')
        pg.click('.gmo[data-scherm=geopedia] [data-knop=sluit]')
        pg.click('.gmw-drgeo-knop[data-knop=tips]')
        check(wacht(pg, "() => document.querySelectorAll('.gmo[data-scherm=tips] .gmo-tips-lijst li').length === 10", 3000), 'E: Handige tips: 10')
        check('Dr. Geo' in pg.inner_text('.gmo[data-scherm=tips]'), 'E: Dr. Geo stelt zich voor')
        pg.click('.gmo[data-scherm=tips] [data-knop=sluit]')
        pg.click('.gmw-drgeo-knop[data-knop=samen]')
        check(wacht(pg, "() => !!document.querySelector('.gmo[data-scherm=samen] [data-knop=arena]')", 3000), 'E: Samen spelen met de Geomon Arena')
        check('Samen lopen: uit' in pg.inner_text('.gmo[data-scherm=samen]'), 'E: Samen lopen: uit')
        pg.click('.gmo[data-scherm=samen] [data-knop=samen-lopen]')
        check(wacht(pg, "() => document.querySelector('.gmo[data-scherm=samen]').innerText.includes('Samen lopen: aan')", 2000) and pg.evaluate(ST).get('samen') is True, 'E: Samen lopen aan (bewaard)')
        pg.click('.gmo[data-scherm=samen] [data-knop=sluit]')
        pg.context.close()
        # ── F ── Engels
        st3 = dict(ST8); st3['geomon'] = [mon(i) for i in range(1, 9)]
        pg = open_home(b, 'en', st3)
        for _ in range(8):
            if pg.evaluate("() => !!document.querySelector('.gmw-opslag')"): break
            pg.click('.gmw-pijlen [data-pijl=verder]'); pg.wait_for_timeout(150)
        check('STORAGE: 2 GEOMON' in pg.inner_text('.gmw-briefje').upper(), 'F: "Storage: 2 geomon"')
        pg.click('.gmw-pijlen [data-pijl=verder]')
        check(wacht(pg, "() => !!document.querySelector('.gmw-drgeo')", 3000) and 'PLAYING TOGETHER' in pg.inner_text('.gmw-drgeo').upper(), 'F: "Playing together"')
        pg.click('.gmw-pijlen [data-pijl=verder]'); pg.wait_for_timeout(200)
        check(ontmoet(pg), 'F: een wilde geomon')
        pg.evaluate('() => { Math.random = () => 0.99 }'); pg.click('.gmo [data-knop=vang]')
        check(wacht(pg, "() => document.querySelector('.gmo-tekst')?.innerText.includes('Too strong! It threw the box away.')", 5000), 'F: "Too strong! It threw the box away."')
        pg.context.close()
        b.close()
except Exception as e:
    check(False, 'onverwachte fout: %s' % e)
klaar()
