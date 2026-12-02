# proef383 (2 dec 2026, Marcel): Geomon - meer uit Koningsjacht (geomonwidget.js, geomongevecht.js, geomon.js, levensbalk.js).
#  A. types: je beer ziet dat de wilde beer immuun is voor 🌲 (zoals een wachter in Koningsjacht); Berenknuffel 🌲 staat
#     als "immuun" gemarkeerd
#  B. de blauwe schildbalk: bij verdedigen "de helft", na de klap "… opgevangen", met een zin hoeveel het schild ving
#  C. een aanval waar de ander immuun voor is: "immuun ... Het doet niets", geen schade
#  D. 🐢 rustige zetten: aan en bewaard op dit toestel
#  E. winnen: de teller 🏆 gaat naar 1 (verslagen), het potje staat in de scores (spelscores.js), tik op 🏆 = het scorebord
#  F. in het Engels: Immune to; geen paginafouten
# Op de oude versie mislukt A (geen types).
# python3 -I proef383.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000383'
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


SCHILD = "() => document.querySelector('.gmg-balk.mijn .lb-schild span')?.textContent || ''"

with sync_playwright() as p:
    b = browser(p)

    pg = open_home(b, 'A', stand(mon('b1', 'beer', 8)))
    start(pg)
    # ── A ── types
    im = pg.evaluate("() => document.querySelector('.gmg-balk.wild .gmg-immuun')?.textContent || ''")
    soort = pg.evaluate("() => document.querySelector('.gmg-wild').alt")
    check(soort == 'Beer' and 'Immuun voor' in im and '🌲' in im, 'A: de wilde beer is immuun voor 🌲 (%s, %s)' % (soort, im))
    eff = pg.evaluate("() => document.querySelector('.gmg-knop[data-aanval=berenknuffel]').dataset.effect")
    check(eff == 'immuun', 'A: Berenknuffel staat als immuun gemarkeerd (%s)' % eff)
    check('🌲' in pg.evaluate("() => document.querySelector('.gmg-balk.mijn .gmg-kop').textContent"), 'A: jouw type staat bij je naam')

    # ── B ── schildbalk
    pg.click('.gmg-knop[data-knop=verdedig]')
    check(wacht(pg, "() => /helft/.test(document.querySelector('.gmg-balk.mijn .lb-schild span').textContent)", 2000), 'B: schild: de helft (%s)' % pg.evaluate(SCHILD))
    check(wacht(pg, "() => /opgevangen/.test(document.querySelector('.gmg-balk.mijn .lb-schild span').textContent)", 4000), 'B: schild: … opgevangen (%s)' % pg.evaluate(SCHILD))
    check(wacht(pg, "() => /vangt \\d+ op/.test(document.querySelector('.gmg-tekst').textContent)", 2000), 'B: zin hoeveel het schild ving (%s)' % pg.evaluate(TEKST))
    wacht(pg, KLAAR, 6000)
    check(not any(c.isdigit() for c in pg.evaluate(SCHILD)), 'B: daarna is het schild weer leeg (%s)' % pg.evaluate(SCHILD))

    # ── C ── immuun
    wild0 = leven(pg, 'wild')
    pg.click('.gmg-knop[data-aanval=berenknuffel]')
    check(wacht(pg, "() => /immuun/.test(document.querySelector('.gmg-tekst').textContent)", 3000), 'C: "immuun" (%s)' % pg.evaluate(TEKST))
    wacht(pg, KLAAR, 6000)
    check(leven(pg, 'wild') == wild0, 'C: geen schade')

    # ── D ── rustige zetten
    pg.click('.gmg-rustig')
    check(pg.evaluate("() => document.querySelector('.gmg-rustig').getAttribute('aria-pressed')") == 'true'
          and pg.evaluate("() => localStorage.getItem('fibro_geomon_rustig')") == 'aan', 'D: 🐢 aan en bewaard')
    pg.click('.gmg-rustig')
    check(pg.evaluate("() => localStorage.getItem('fibro_geomon_rustig')") is None, 'D: 🐢 weer uit')

    pg.context.close()

    # ── E ── winnen: teller en scores
    pg = open_home(b, 'E', stand(mon('b1', 'beer', 8)))
    start(pg)
    uit, _ = vecht(pg, ['klauw'])
    check(uit == 'gewonnen', 'E: gewonnen (%s)' % uit)
    check('1 verslagen' in pg.evaluate(TEKST), 'E: de uitslag noemt de teller (%s)' % pg.evaluate(TEKST))
    check(pg.evaluate(ST).get('teller') == {'gevangen': 0, 'verslagen': 1}, 'E: teller bewaard (%s)' % pg.evaluate(ST).get('teller'))
    potjes = pg.evaluate("u => JSON.parse(localStorage.getItem('fibro_spelscores_v1_geomon_' + u) || '{}').potjes || []", UID)
    check(len(potjes) == 1 and potjes[0]['niveau'] == 'verslagen' and potjes[0]['gewonnen'], 'E: het potje staat in de scores (%s)' % potjes)
    pg.click('.gmg-knop[data-knop=klaar]')
    check(wacht(pg, "() => document.querySelector('.gmw-teller')?.textContent === '🏆 1'", 3000), 'E: 🏆 1 in de widget')
    pg.click('.gmw-teller')
    check(wacht(pg, "() => !!document.querySelector('dialog.nr-scoreboard[open]')", 5000), 'E: het scorebord gaat open')
    check('GEOMON' in pg.evaluate("() => document.querySelector('dialog.nr-scoreboard').textContent"), 'E: met Geomon erboven')
    pg.context.close()

    # ── F ── Engels
    pg = open_home(b, 'F', stand(mon('b1', 'beer', 8)), taal='en')
    start(pg)
    check('Immune to' in pg.evaluate("() => document.querySelector('.gmg-balk.wild .gmg-immuun').textContent"), 'F: Immune to')
    pg.context.close()
    b.close()

klaar()
