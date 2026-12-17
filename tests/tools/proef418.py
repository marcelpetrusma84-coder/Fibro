# proef418 (10 dec 2026, Marcel): Geomon - tik op je geomon: zijn dierengeluidje en het wolkje "Wat wil je doen?" met
# ❤️ Liefde, 💩 Opruimen, 🍗 Voeren en 🎾 Spelen (geomonwidget.js v50, geomongeluid.js); een wilde geomon maakt zijn
# geluid (lager: wild).
#  A. tik op je geomon (in zijn verblijf): het geluidje van de kikker en het wolkje met de vier knoppen, bóven je geomon
#     (niet eroverheen; je geomon blijft even groot, het wolkje mag boven de widget uitsteken)
#  B. ❤️ Liefde: je geomon komt vrij en wordt blijer; 💩 Opruimen: schoner; 🎾 Spelen: blijer; 🍗 Voeren: de tas met eten
#  C. nog een keer tikken = het wolkje weer weg; tikken ernaast ook
#  D. een wilde geomon (testknop ⚔️🧰): zijn geluid, wild; in het Engels "What do you want to do?"; het geluidsbestand bestaat
#  E. het statusbord: naam, level en hoe hij zich voelt, en vijf balken met een naam (Blij, Buik, Schoon, Moe, Leven); geen paginafouten
# Op de oude versie mislukt A al (geen wolkje, geen geluid).
# python3 -I proef418.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000418'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
ST = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'level': 3, 'xp': 0, 'leven': 100, 'buik': 50, 'blij': 40, 'schoon': 40}],
      'actief': 'k1', 'vrij': False, 'radar': True, 'munten': 0, 'tas': {'appel': 2}}
STAND = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL


def open_home(b, taal='nl'):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script("Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })")
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: ST})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-sprong')", 15000)
    return pg


GELUID = "() => globalThis.__geomonGeluid ? globalThis.__geomonGeluid.naam + (globalThis.__geomonGeluid.wild ? ':wild' : '') : ''"

with sync_playwright() as p:
    b = browser(p)
    pg = open_home(b)

    # ── A ──
    # 17 dec 2026: eerst de widget midden in beeld (anders scrolt de klik soms zo ver dat het wolkje bovenaan geen plek heeft)
    pg.evaluate("() => document.querySelector('.gmw-veld').scrollIntoView({ block: 'center' })")
    pg.click('.gmw-sprong')
    check(wacht(pg, "() => document.querySelectorAll('.gmw-menu .gmw-menuknop').length === 5", 3000), 'A: het wolkje met vijf knoppen')
    check(pg.evaluate("() => document.querySelector('.gmw-menuvraag').textContent") == 'Wat wil je doen?', 'A: "Wat wil je doen?"')
    check(wacht(pg, GELUID.replace("=> ", "=> (") + ") === 'kikker'", 3000), 'A: het geluidje van de kikker (%s)' % pg.evaluate(GELUID))
    check(pg.evaluate("() => [...document.querySelectorAll('.gmw-menuknop')].map(b => b.dataset.actie).join(',')") == 'liefde,opruimen,voeren,spelen,tas', 'A: Liefde, Opruimen, Voeren, Spelen, Tas')
    pg.wait_for_timeout(400)
    r = pg.evaluate("() => { const m = document.querySelector('.gmw-menu').getBoundingClientRect(), g = document.querySelector('.gmw-mon').getBoundingClientRect(); return [m.bottom, g.top, g.height] }")
    check(r[0] <= r[1] + r[2] * 0.15 and r[2] > 130, 'A: het wolkje staat boven je geomon, die even groot blijft (%s)' % r)   # 17 dec 2026: in zijn verblijf staat je geomon nu iets kleiner midden in de kamer (was > 150)

    # ── B ──
    voor = pg.evaluate(STAND)['geomon'][0]
    pg.click('.gmw-menuknop[data-actie=liefde]')
    st = pg.evaluate(STAND)
    check(st['vrij'] is True and st['geomon'][0]['blij'] > voor['blij'], 'B: ❤️ Liefde: vrij en blijer (%s -> %s)' % (voor['blij'], st['geomon'][0]['blij']))
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=opruimen]')
    st2 = pg.evaluate(STAND)
    check(st2['geomon'][0]['schoon'] > st['geomon'][0]['schoon'], '💩 Opruimen: schoner')
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=spelen]')
    # 14 dec 2026 (Marcel): 🎾 Spelen opent het penaltyspel (eerst: woonkamer of achtertuin); blijer pas na het spel (proef435)
    check(wacht(pg, "() => document.querySelectorAll('.gmp[data-scherm=penalty-kies] [data-plek]').length === 2", 4000), '🎾 Spelen: kies de woonkamer of de achtertuin')
    pg.click('.gmp [data-knop=terug]')
    wacht(pg, "() => !document.querySelector('.gmp')", 2000)
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=voeren]')
    check(wacht(pg, "() => !!document.querySelector('.gmo[data-scherm=tas] [data-item=appel]')", 3000), '🍗 Voeren: de tas met eten')
    pg.click('.gmo[data-scherm=tas] [data-item=appel]')
    pg.wait_for_timeout(300)
    if pg.evaluate("() => !!document.querySelector('.gmo[data-scherm=tas]')"): pg.mouse.click(5, 5)

    # ── C ──
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-sprong')
    check(wacht(pg, "() => !document.querySelector('.gmw-menu')", 2000), 'C: nog een keer tikken = weg')
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-meters')
    check(wacht(pg, "() => !document.querySelector('.gmw-menu')", 2000), 'C: ernaast tikken = weg')

    # ── D ──
    pg.evaluate('() => { Math.random = () => 0.3 }')
    pg.click('[data-test-naast]')
    check(wacht(pg, "() => (globalThis.__geomonGeluid?.wild === true)", 3000), 'D: een wilde geomon maakt zijn geluid, wild (%s)' % pg.evaluate(GELUID))
    r = pg.evaluate("async () => { const r = await fetch('./assets/geomon/geluid/haan.mp3?v=1'); return [r.status, (await r.arrayBuffer()).byteLength] }")
    check(r[0] == 200 and r[1] > 2000, 'D: het geluidsbestand bestaat (%s)' % r)
    # ── E ──
    pg.evaluate("() => document.querySelector('.gmo [data-knop=laat]')?.click()")
    k = pg.evaluate("() => [document.querySelector('.gmw-statusnaam')?.textContent, document.querySelector('.gmw-statuslv')?.textContent, [...document.querySelectorAll('.gmw-status .gmw-meternaam')].map(e => e.textContent).join(',')]")
    # 14 dec 2026 (Marcel): er kwam een balkje Moe bij (proef438)
    check(k == ['Kikker', 'Lv 3', 'Blij,Buik,Schoon,Moe,Leven'], 'E: het statusbord (%s)' % k)
    pg.close()
    pg = open_home(b, taal='en')
    pg.click('.gmw-sprong')
    check(wacht(pg, "() => document.querySelector('.gmw-menuvraag')?.textContent === 'What do you want to do?'", 3000), 'D: in het Engels')
    b.close()

klaar()
