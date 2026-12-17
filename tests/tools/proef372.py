# proef372 (1 dec 2026, Marcel): Geomon fase 4 - munten, de tas en de automaten (geomonwidget.js, geomon.js, geomonwinkels.js).
#  A. de widget toont je munten (🪙 10); vrij: Voeren, Borstelen, Spelen en 🎒 Tas
#  B. Voeren = eten uit je tas: Appel ×3, geven -> de buik vult, nog 2 appels
#  C. de eten-automaat (testknop 🛒): 4 soorten eten; Visje en Groentebak kopen, daarna is Koekje te duur
#  D. de zorg-automaat (testknop 💊): Pleister, Opknapper, Vitamine-boost, Verzorgborstel
#  E. met de radar naar de supermarkt lopen (nagemaakte GPS, testkaartje): de knop 🛒 Automaat verschijnt, en 100 m lopen = +1 munt
#     (4 dec 2026: zonder geomon; die vind je nu bij de signalen)
#  F. een gevecht winnen geeft munten
#  G. geen eten in je tas: Voeren legt uit waar je eten haalt
#  H. in het Engels (Food machine)
#  I. de Store: Geomon staat bij Games én bij Widgets; geen paginafouten
# Op de oude versie mislukken A en B (geen munten, voeren was gratis).
# python3 -I proef372.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000372'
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
    d = {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'level': 12, 'xp': 0, 'leven': 100, 'buik': 50, 'blij': 90, 'schoon': 90}],
         'actief': 'k1', 'vrij': True, 'radar': True}
    d.update(extra)
    return d


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


def open_home(b, wie, st, taal='nl'):
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    geomon_testkaart(ctx)
    ctx.add_init_script(NEP_GPS)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, wie)
    pg.goto(BASIS + 'index.html?geomontest=1')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-munt')", 15000)
    # 17 dec 2026: de widget midden in beeld. Je geomon staat nu iets lager (midden in de kamer); zonder dit viel het
    # tikpunt van een klik met force=True soms onder de menubalk onderaan.
    pg.evaluate("() => document.querySelector('.gmw-veld')?.scrollIntoView({ block: 'center' })")
    return pg


ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL
MUNT = "() => document.querySelector('.gmw-munt')?.textContent || ''"
BUIK = "() => document.querySelector('.gmw-meter[data-meter=buik] .gmw-vul')?.style.width"


def wolkje(pg, actie):
    """10 dec 2026: de verzorging zit in het wolkje als je op je geomon tikt (geen knoppen meer onder de widget)"""
    if not pg.evaluate("() => !!document.querySelector('.gmw-menu')"): pg.click('.gmw-sprong', force=True)
    wacht(pg, "() => !!document.querySelector('.gmw-menu')", 3000)
    pg.click('.gmw-menuknop[data-actie=%s]' % actie)

with sync_playwright() as p:
    b = browser(p)

    # ── A ── munten en de knoppen
    pg = open_home(b, 'A', stand())
    check(pg.evaluate(MUNT) == '🪙 10', 'A: je begint met 🪙 10 (%s)' % pg.evaluate(MUNT))
    pg.click('.gmw-sprong', force=True); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 3000)
    acties = pg.evaluate("() => [...document.querySelectorAll('.gmw-menuknop[data-actie]')].map(k => k.dataset.actie)")
    check(acties == ['liefde', 'opruimen', 'voeren', 'spelen', 'tas'], 'A: in het wolkje: Liefde, Opruimen, Voeren, Spelen en Tas (%s)' % acties)

    # ── B ── voeren uit je tas
    voor = pg.evaluate(BUIK)
    wolkje(pg, 'voeren')
    check(wacht(pg, "() => document.querySelector('.gmo[data-scherm=tas] .gmt-item[data-item=appel]')?.textContent.includes('×3')", 3000), 'B: Voeren laat je eten zien: Appel ×3')
    pg.click('.gmt-item[data-item=appel]')
    check(wacht(pg, "() => !document.querySelector('.gmo')", 3000), 'B: het tasje gaat dicht')
    na = pg.evaluate(BUIK)
    check(voor == '50%' and na == '75%', 'B: de buik vult (%s -> %s)' % (voor, na))
    check(pg.evaluate(ST)['tas'] == {'appel': 2}, 'B: nog 2 appels')

    # ── C ── de eten-automaat
    pg.click('.gmw-test[data-test-automaat=supermarkt]')
    check(wacht(pg, "() => document.querySelectorAll('.gmo[data-winkel=supermarkt] .gma-vak').length === 4", 3000), 'C: de eten-automaat met 4 soorten eten')
    check('Tegoed: 10 munten' in pg.evaluate("() => document.querySelector('.gma-tegoed').textContent"), 'C: Tegoed: 10 munten')
    pg.click('.gma-vak[data-item=visje] .gma-koop')
    pg.click('.gma-vak[data-item=groentebak] .gma-koop')
    st = pg.evaluate(ST)
    check(st['munten'] == 1 and st['tas'].get('visje') == 1 and st['tas'].get('groentebak') == 1, 'C: Visje (4) en Groentebak (5) gekocht, 1 munt over (%s)' % st['tas'])
    check(pg.evaluate("() => document.querySelector('.gma-vak[data-item=koekje] .gma-koop').disabled"), 'C: Koekje (3) is nu te duur')
    check('zit in je tas' in pg.evaluate("() => document.querySelector('.gma-tekst').textContent"), 'C: "... zit in je tas"')
    pg.click('.gma-sluit')
    check(wacht(pg, "() => document.querySelector('.gmw-munt')?.textContent === '🪙 1'", 3000), 'C: de widget toont 🪙 1')

    # ── D ── de zorg-automaat
    pg.click('.gmw-test[data-test-automaat=drogist]')
    wacht(pg, "() => !!document.querySelector('.gmo[data-winkel=drogist]')", 3000)
    items = pg.evaluate("() => [...document.querySelectorAll('.gma-vak')].map(v => v.dataset.item)")
    check(items == ['pleister', 'opknapper', 'vitamine', 'verzorgborstel'], 'D: Pleister, Opknapper, Vitamine-boost, Verzorgborstel (%s)' % items)
    check('Geo-zorg automaat' in pg.evaluate("() => document.querySelector('.gma-kop').textContent"), 'D: Geo-zorg automaat')
    pg.click('.gma-sluit')
    pg.context.close()

    # ── E ── naar de supermarkt lopen
    pg = open_home(b, 'E', stand(munten=3))
    pg.wait_for_timeout(700)   # kaart en winkels laden
    t = 1_000_000
    for i in range(0, 6):
        t += 25_000
        pg.evaluate('a => __gps(...a)', [52.0140 + i * 25 * M, 5.0060, 8, t])
    check(wacht(pg, "() => document.querySelector('.gmw-automaat')?.dataset.winkel === 'supermarkt'", 3000), 'E: bij de supermarkt verschijnt 🛒 Automaat')
    # 4 dec 2026: geen geomon meer na 100 m (die vind je nu bij de signalen op de radar), wel nog +1 munt
    check(wacht(pg, "() => JSON.parse(localStorage.getItem('%s')).munten === 4" % SLEUTEL, 3000) and not pg.evaluate("() => !!document.querySelector('.gmo')"),
          'E: 100 m gelopen: +1 munt, en geen geomon zomaar (%s)' % pg.evaluate(ST)['munten'])
    pg.click('.gmw-automaat')
    check(wacht(pg, "() => !!document.querySelector('.gmo[data-winkel=supermarkt]')", 3000), 'E: de knop opent de eten-automaat')
    pg.click('.gma-sluit')
    for i in range(6, 14):   # verder lopen, weg van de winkel
        t += 25_000
        pg.evaluate('a => __gps(...a)', [52.0140 + i * 25 * M, 5.0060, 8, t])
        if pg.evaluate("() => !!document.querySelector('.gmo [data-knop=laat]')"): pg.click('.gmo [data-knop=laat]')
        if pg.evaluate("() => !!document.querySelector('.gmo[data-scherm=koffer]')"): pg.click('.gmo[data-scherm=koffer] [data-knop=ok]')   # 9 dec 2026: een zorgkoffer in de stad
    check(wacht(pg, "() => !document.querySelector('.gmw-automaat')", 3000), 'E: verder weg is de automaat weer weg')
    pg.context.close()

    # ── F ── winnen geeft munten
    pg = open_home(b, 'F', stand(munten=0, vrij=False))
    pg.evaluate('() => { Math.random = () => 0.5 }')
    pg.click('.gmw-test:not([data-test-automaat])')
    wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vecht]')", 3000)
    pg.click('.gmo [data-knop=vecht]')
    for _ in range(20):
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        wacht(pg, "() => !!document.querySelector('.gmo')?.dataset.uitslag || !document.querySelector('.gmg-knop[data-aanval]')?.disabled", 8000)
        if pg.evaluate("() => !!document.querySelector('.gmo')?.dataset.uitslag"): break
        pg.click('.gmg-knop[data-aanval=waterstraal]')
    wacht(pg, "() => !!document.querySelector('.gmo')?.dataset.uitslag", 8000)
    tekst = pg.evaluate("() => document.querySelector('.gmg-tekst').textContent")
    st = pg.evaluate(ST)
    check(st['munten'] == 1 + 7 and '+7 munten' in tekst, 'F: winnen van een beer (level 12): +7 munten, plus 1 van het lopen (%s / %s)' % (st['munten'], tekst.replace('\n', ' / ')))
    pg.click('.gmg-knop[data-knop=klaar]')
    pg.context.close()

    # ── G ── geen eten
    pg = open_home(b, 'G', stand(tas={'pleister': 1}))
    wolkje(pg, 'voeren')
    check(wacht(pg, "() => (document.querySelector('.gmo[data-scherm=tas] .gmt-leeg')?.textContent || '').includes('supermarkt')", 3000), 'G: geen eten: uitleg dat je naar een supermarkt moet')
    pg.click('.gmo [data-knop=sluit]')
    wolkje(pg, 'tas')
    check(wacht(pg, "() => !!document.querySelector('.gmt-item[data-item=pleister]')", 3000), 'G: 🎒 Tas toont de pleister')
    pg.context.close()

    # ── H ── Engels
    pg = open_home(b, 'H', stand(), taal='en')
    pg.click('.gmw-test[data-test-automaat=supermarkt]')
    check(wacht(pg, "() => (document.querySelector('.gma-kop')?.textContent || '').includes('Food machine')", 3000), 'H: Food machine')
    check('Apple' in pg.evaluate("() => document.querySelector('.gma-vak[data-item=appel] .gma-naam').textContent"), 'H: Apple')
    pg.context.close()

    # ── I ── de Store: bij Games en bij Widgets
    ctx = context(b, has_touch=True)
    nep_supabase(ctx, supabase)
    inloggen(ctx, S)
    pg = nieuwe_pagina(ctx, 'I')
    pg.goto(BASIS + 'store.html')
    check(wacht(pg, "() => !!document.querySelector('.item[data-id=geomon]') && !!document.querySelector('.item[data-id=pesten]')", 15000),
          'I: Geomon staat bij Games (naast Pesten)')
    pg.click('[data-soort=widget]')
    check(wacht(pg, "() => !!document.querySelector('.item[data-id=geomon]') && !document.querySelector('.item[data-id=pesten]')", 5000),
          'I: en bij Widgets')
    ctx.close()
    b.close()

klaar()
