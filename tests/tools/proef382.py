# proef382 (2 dec 2026, Marcel): Geomon - verdedigen en opladen, met de levensbalk van Koningsjacht (geomonwidget.js,
#   geomongevecht.js, levensbalk.js).
#  A. in een gevecht staan 3 aanvallen en 🛡️ Verdedigen; de twee levensbalken zijn die van Koningsjacht (met schadestreep)
#  B. verdedigen: de wilde wordt niet geraakt, jij wel maar met de helft (het schild zweeft); ⚡ 1 van 3
#  C. nog drie keer verdedigen: ⚡ blijft op 3; dan aanvallen: "opgeladen", veel schade, ⚡ weer leeg
#  D. in het Engels: Defend; geen paginafouten
# Op de oude versie mislukt A (geen knop Verdedigen, geen levensbalk).
# python3 -I proef382.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000382'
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


LADING = "() => document.querySelector('.gmg-lading')?.dataset.lading"
GETAL = "w => document.querySelector('.gmg-balk.' + w + ' .gmg-getal').textContent"
leven = lambda pg, w: int(pg.evaluate(GETAL, w).split(' / ')[0])


def start(pg):
    ontmoet(pg, 0.5)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR, 4000)


def verdedig(pg):
    pg.click('.gmg-knop[data-knop=verdedig]')
    pg.wait_for_timeout(200)
    wacht(pg, KLAAR, 6000)


with sync_playwright() as p:
    b = browser(p)

    # ── A ── knoppen en levensbalken
    pg = open_home(b, 'A', stand(mon('k1', 'kikker', 8)))
    start(pg)
    knoppen = pg.evaluate("() => [...document.querySelectorAll('.gmg-aanvallen .gmg-knop')].map(b => b.dataset.aanval || b.dataset.knop)")
    check(knoppen == ['tongzweep', 'waterstraal', 'bloemendans', 'verdedig'], 'A: drie aanvallen en Verdedigen (%s)' % knoppen)
    check(pg.evaluate("() => document.querySelectorAll('.gmg-balk .lb .lb-spoor').length") == 2, 'A: twee levensbalken met schadestreep')
    check(pg.evaluate("() => getComputedStyle(document.querySelector('.gmg-balk.wild .lb-vul')).backgroundImage.includes('gradient')"), 'A: groene glans zoals Koningsjacht')
    check(pg.evaluate(LADING) == '0', 'A: nog niet opgeladen')

    # ── B ── verdedigen
    wild0, mijn0 = leven(pg, 'wild'), leven(pg, 'mijn')
    pg.click('.gmg-knop[data-knop=verdedig]')
    check(wacht(pg, "() => /verdedigt en laadt op/.test(document.querySelector('.gmg-tekst').textContent)", 2000), 'B: "verdedigt en laadt op"')
    check(wacht(pg, "() => !!document.querySelector('.gmg-zweef.blauw')", 3000), 'B: het schild zweeft')
    wacht(pg, KLAAR, 6000)
    wild1, mijn1 = leven(pg, 'wild'), leven(pg, 'mijn')
    check(wild1 == wild0, 'B: de wilde is niet geraakt (%s)' % wild1)
    check(0 < mijn0 - mijn1 <= 12, 'B: jij wel, maar weinig (%s -> %s)' % (mijn0, mijn1))
    check(pg.evaluate(LADING) == '1' and pg.evaluate("() => document.querySelectorAll('.gmg-lading i.aan').length") == 1, 'B: ⚡ 1 van 3')

    # ── C ── opladen tot 3, dan een opgeladen aanval
    for _ in range(3): verdedig(pg)
    check(pg.evaluate(LADING) == '3', 'C: ⚡ blijft op 3 (%s)' % pg.evaluate(LADING))
    check(pg.evaluate("() => document.querySelector('.gmg-mijn').classList.contains('opgeladen')"), 'C: je geomon gloeit')
    wild2 = leven(pg, 'wild')
    pg.click('.gmg-knop[data-aanval=tongzweep]')
    check(wacht(pg, "() => /opgeladen/.test(document.querySelector('.gmg-tekst').textContent)", 3000), 'C: "opgeladen!"')
    wacht(pg, KLAAR, 6000)
    schade = wild2 - leven(pg, 'wild')
    check(schade >= 20, 'C: flinke schade (%s)' % schade)
    check(pg.evaluate(LADING) == '0', 'C: ⚡ weer leeg')
    pg.context.close()

    # ── D ── Engels
    pg = open_home(b, 'D', stand(mon('k1', 'kikker', 8)), taal='en')
    start(pg)
    check('Defend' in pg.evaluate("() => document.querySelector('.gmg-knop[data-knop=verdedig]').textContent"), 'D: Defend')
    verdedig(pg)
    check(pg.evaluate(LADING) == '1', 'D: ook in het Engels opgeladen')
    pg.context.close()
    b.close()

klaar()
