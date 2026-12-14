# proef381 (2 dec 2026, Marcel): Geomon - vegen tussen je geomon en wisselen in een gevecht (geomonwidget.js, geomongevecht.js).
#  A. vegen op de widget: naar links = de volgende geomon (2/3), naar rechts = weer de vorige (1/3); een klein schuifje doet niets
#     en opent je geomon ook niet als grote foto (fotoviewer.js)
#  B. in een gevecht: 🔄 Wissel toont alleen wie kan vechten (niet de moeie beer); kies de haan: hij komt erin met zijn
#     eigen aanvallen, de wilde valt hem meteen aan; de haan wint en krijgt de ervaring, de kikker houdt zijn leven
#  C. jouw geomon is uitgeput: kies de volgende en vecht verder tot je wint; de kikker is uitgeput (leven 0, minder blij)
#  D. nog maar één geomon die kan vechten: Wissel staat uit
#  E. in het Engels: Switch; geen paginafouten
# Op de oude versie mislukken A en B (geen vegen, geen knop Wissel).
# python3 -I proef381.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000381'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def mon(id, soort, level, leven=100, blij=90):
    return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': leven, 'buik': 90, 'blij': blij, 'schoon': 90}


def stand(*geomon):
    return {'versie': 1, 'geomon': list(geomon), 'actief': geomon[0]['id'], 'vrij': False, 'radar': True}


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


def ontmoet(pg, toeval):
    pg.evaluate('r => { Math.random = () => r }', toeval)
    pg.click('.gmw-test')
    return wacht(pg, "() => !!document.querySelector('.gmo [data-knop=vecht]')", 4000)


def veeg(pg, dx):
    pg.evaluate("() => document.querySelector('.gmw-veld').scrollIntoView({ block: 'start' })")
    pg.wait_for_timeout(150)
    box = pg.locator('.gmw-veld').bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 3
    pg.mouse.move(x, y); pg.mouse.down()
    pg.mouse.move(x + dx / 2, y + 3); pg.mouse.move(x + dx, y + 5)
    pg.mouse.up()
    pg.wait_for_timeout(250)


ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL
TEL = "() => document.querySelector('.gmw-pijlen span')?.textContent || ''"
TEKST = "() => document.querySelector('.gmg-tekst')?.textContent || ''"
UITSLAG = "() => document.querySelector('.gmo')?.dataset.uitslag || ''"
KLAAR = "() => { const b = document.querySelector('.gmg-knop[data-aanval]'); return !!document.querySelector('.gmo')?.dataset.uitslag || (b && !b.disabled && !b.closest('[hidden]')) || !!document.querySelector('.gmg-kies:not([hidden]) .gmg-kandidaat') }"


def vecht(pg, aanvallen, kies=None, max_beurten=40):
    """Vecht tot het einde; verschijnt de lijst (uitgeput), kies dan de geomon 'kies'. Geeft (uitslag, gekozen)."""
    gekozen = False
    for _ in range(max_beurten):
        wacht(pg, KLAAR, 8000)
        if pg.evaluate(UITSLAG): break
        if pg.evaluate("() => !!document.querySelector('.gmg-kies:not([hidden]) .gmg-kandidaat')"):
            pg.click('.gmg-kandidaat[data-id=%s]' % kies); gekozen = True
            continue
        for a in aanvallen:
            if pg.evaluate("a => !!document.querySelector('.gmg-knop[data-aanval=' + a + ']')", a):
                pg.click('.gmg-knop[data-aanval=%s]' % a); break
    wacht(pg, UITSLAG, 8000)
    return pg.evaluate(UITSLAG), gekozen


with sync_playwright() as p:
    b = browser(p)

    # ── A ── vegen
    pg = open_home(b, 'A', stand(mon('k1', 'kikker', 3), mon('h1', 'haan', 4), mon('b1', 'beer', 5)))
    check(pg.evaluate(TEL) == '1/3', 'A: 1/3 (%s)' % pg.evaluate(TEL))
    veeg(pg, -120)
    check(wacht(pg, "() => document.querySelector('.gmw-pijlen span')?.textContent === '2/3'", 2000), 'A: naar links geveegd: 2/3 (%s)' % pg.evaluate(TEL))
    check(pg.evaluate(ST)['actief'] == 'h1' and pg.evaluate("() => document.querySelector('.gmw-lv')?.textContent") == 'Lv 4', 'A: de haan woont nu in de widget (Lv 4)')
    veeg(pg, 120)
    check(wacht(pg, "() => document.querySelector('.gmw-pijlen span')?.textContent === '1/3'", 2000), 'A: naar rechts geveegd: weer 1/3')
    veeg(pg, 15)
    check(pg.evaluate(TEL) == '1/3' and pg.evaluate(ST)['actief'] == 'k1', 'A: een klein schuifje doet niets')
    check(not pg.evaluate("() => !!document.getElementById('fibro-fotoviewer') && getComputedStyle(document.getElementById('fibro-fotoviewer')).display !== 'none'"),
          'A: tikken op je geomon opent hem niet als grote foto')
    # 10 dec 2026: een klein schuifje is een tik: dat opent het verzorg-wolkje; ernaast tikken = weer dicht
    if pg.evaluate("() => !!document.querySelector('.gmw-menu')"):
        pg.click('.gmw-meters'); wacht(pg, "() => !document.querySelector('.gmw-menu')", 2000)
    # 12 dec 2026: achter je team staat nu de pagina van Dr. Geo (bewust: Marcel wil Dr. Geo na de opslag); daarna je laatste
    veeg(pg, 120)
    check(wacht(pg, "() => !!document.querySelector('.gmw-drgeo')", 2000), 'A: van de eerste naar rechts = Dr. Geo (de laatste pagina)')
    veeg(pg, 120)
    check(wacht(pg, "() => document.querySelector('.gmw-pijlen span')?.textContent === '3/3'", 2000), 'A: nog eens naar rechts = je laatste geomon (3/3)')
    pg.context.close()

    # ── B ── wisselen in een gevecht
    pg = open_home(b, 'B', stand(mon('k1', 'kikker', 12), mon('h1', 'haan', 16), mon('b1', 'beer', 9, leven=10)))
    ontmoet(pg, 0.5)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR, 4000)
    check(not pg.evaluate("() => document.querySelector('.gmg-knop[data-knop=wissel]').disabled"), 'B: 🔄 Wissel kan')
    pg.click('.gmg-knop[data-knop=wissel]')
    ids = pg.evaluate("() => [...document.querySelectorAll('.gmg-kandidaat')].map(b => b.dataset.id)")
    check(ids == ['h1'], 'B: alleen de haan kan erin, niet de moeie beer (%s)' % ids)
    check('kost je beurt' in pg.evaluate(TEKST), 'B: uitleg: wisselen kost je beurt')
    pg.click('.gmg-knop[data-knop=terug]')
    check(pg.evaluate("() => document.querySelectorAll('.gmg-knop[data-aanval]').length === 3 && document.querySelector('.gmg-kies').hidden"), 'B: Terug: weer de aanvallen')
    leven_wild = pg.evaluate("() => document.querySelector('.gmg-balk.wild .gmg-getal').textContent")
    pg.click('.gmg-knop[data-knop=wissel]')
    pg.click('.gmg-kandidaat[data-id=h1]')
    wacht(pg, KLAAR, 6000)
    namen = pg.evaluate("() => [...document.querySelectorAll('.gmg-knop[data-aanval]')].map(b => b.textContent)")
    check(pg.evaluate("() => document.querySelector('.gmo').dataset.mijn") == 'h1' and namen == ['Pikken', 'Vleugelslag', 'Kraaien'], 'B: de haan is erin, met zijn aanvallen (%s)' % namen)
    check('Haan · Lv 16' in pg.evaluate("() => document.querySelector('.gmg-balk.mijn .gmg-kop').textContent"), 'B: de balk toont de haan')
    mijn = pg.evaluate("() => document.querySelector('.gmg-balk.mijn .gmg-getal').textContent")
    check(mijn.split(' / ')[0] != mijn.split(' / ')[1] and pg.evaluate("() => document.querySelector('.gmg-balk.wild .gmg-getal').textContent") == leven_wild,
          'B: de wilde viel de haan meteen aan, zelf niet geraakt (%s, wild %s)' % (mijn, leven_wild))
    uit, _ = vecht(pg, ['vleugelslag'])
    check(uit == 'gewonnen', 'B: gewonnen (%s)' % uit)
    st = {g['id']: g for g in pg.evaluate(ST)['geomon']}
    check(st['h1']['xp'] > 0 or st['h1']['level'] > 16, 'B: de haan kreeg de ervaring (%s)' % st['h1'])
    check(st['k1']['xp'] == 0 and st['k1']['leven'] == 100 and st['k1']['level'] == 12, 'B: de kikker: geen ervaring, vol leven (%s)' % st['k1'])
    check(st['h1']['leven'] < 100 and pg.evaluate(ST)['actief'] == 'k1', 'B: de haan is wat leven kwijt; de kikker woont nog in de widget')
    pg.click('.gmg-knop[data-knop=klaar]')
    pg.context.close()

    # ── C ── uitgeput, dan de volgende
    pg = open_home(b, 'C', stand(mon('k1', 'kikker', 1, leven=30), mon('h1', 'haan', 12)))
    ontmoet(pg, 0)
    pg.click('.gmo [data-knop=vecht]')
    uit, gekozen = vecht(pg, ['tongzweep', 'pikken'], kies='h1')
    check(gekozen, 'C: de kikker raakte uitgeput en je kon de haan kiezen')
    check(uit == 'gewonnen', 'C: met de haan gewonnen (%s)' % uit)
    st = {g['id']: g for g in pg.evaluate(ST)['geomon']}
    check(st['k1']['leven'] == 0 and st['k1']['blij'] == 82, 'C: de kikker is uitgeput: leven 0, 8 minder blij (14 dec 2026: was 15) (%s)' % st['k1'])
    check(st['h1']['xp'] > 0, 'C: de haan kreeg de ervaring (%s)' % st['h1'])
    pg.click('.gmg-knop[data-knop=klaar]')
    pg.context.close()

    # ── D ── niemand om te wisselen
    pg = open_home(b, 'D', stand(mon('k1', 'kikker', 5), mon('b1', 'beer', 5, leven=5)))
    ontmoet(pg, 0.5)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR, 4000)
    check(pg.evaluate("() => document.querySelector('.gmg-knop[data-knop=wissel]').disabled"), 'D: Wissel staat uit als niemand anders kan vechten')
    pg.context.close()

    # ── E ── Engels
    pg = open_home(b, 'E', stand(mon('k1', 'kikker', 5), mon('h1', 'haan', 5)), taal='en')
    ontmoet(pg, 0.5)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR, 4000)
    check('Switch' in pg.evaluate("() => document.querySelector('.gmg-knop[data-knop=wissel]').textContent"), 'E: Switch')
    pg.click('.gmg-knop[data-knop=wissel]')
    check('costs your turn' in pg.evaluate(TEKST), 'E: Switching costs your turn')
    pg.context.close()
    b.close()

klaar()
