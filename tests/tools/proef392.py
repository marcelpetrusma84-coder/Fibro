# proef392 (4 dec 2026, Marcel): Geomon - vlees als je een wilde geomon verslaat (geomon.js v10, geomongevecht.js v8).
#  A. versla een wilde beer (bos): je krijgt een biefstuk, met Marcels plaatje op het scherm, in je tas
#  B. in je tas staat de biefstuk met zijn plaatje; je kunt hem je geomon geven (eten)
#  C. tas vol biefstuk: melding dat hij bleef liggen
#  D. in het Engels: "You get a Steak!"; geen paginafouten
# Op de oude versie mislukt A al (geen vlees).
# python3 -I proef392.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000392'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def stand(tas=None):
    return {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'level': 12, 'xp': 0, 'leven': 100, 'buik': 50, 'blij': 90, 'schoon': 90}],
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


def ontmoet(pg, toeval):
    pg.evaluate('r => { Math.random = () => r }', toeval)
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


ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL
TEKST = "() => document.querySelector('.gmg-tekst')?.textContent || ''"

VLEES = "() => document.querySelector('.gmv-vlees')"

with sync_playwright() as p:
    b = browser(p)

    # ── A ── winnen = een biefstuk
    pg = open_home(b, 'A', stand())
    ontmoet(pg, 0.5)
    pg.click('.gmo [data-knop=vecht]')
    uit = vecht_tot_einde(pg, 'waterstraal')
    check(uit == 'gewonnen', 'A: gewonnen van de wilde beer (%s)' % uit)
    check(wacht(pg, VLEES + "?.dataset.vlees === 'biefstuk'", 3000), 'A: een beer (bos) geeft een biefstuk')
    check('vlees-biefstuk.webp' in (pg.evaluate("() => document.querySelector('.gmv-vlees img')?.getAttribute('src')") or ''), 'A: met Marcels plaatje')
    check('Je krijgt een Biefstuk!' in pg.evaluate("() => document.querySelector('.gmv-vlees').textContent"), 'A: tekst: Je krijgt een Biefstuk!')
    st = pg.evaluate(ST)
    check(st['tas'].get('biefstuk') == 1, 'A: de biefstuk zit in je tas (%s)' % st['tas'])
    pg.click('.gmg-knop[data-knop=klaar]')
    wacht(pg, "() => !document.querySelector('.gmo')", 3000)

    # ── B ── in de tas, en geven
    pg.click('.gmw-munt')
    check(wacht(pg, "() => !!document.querySelector('.gmt-item[data-item=biefstuk] img.gmi-plaatje')", 3000), 'B: de biefstuk met plaatje in je tas')
    pg.context.close()

    # ── C ── tas vol
    pg = open_home(b, 'C', stand({'biefstuk': 99}))
    ontmoet(pg, 0.5)
    pg.click('.gmo [data-knop=vecht]')
    vecht_tot_einde(pg, 'waterstraal')
    check('bleef liggen' in (pg.evaluate("() => document.querySelector('.gmv-vlees')?.textContent") or ''), 'C: tas vol: de biefstuk bleef liggen')
    check(pg.evaluate(ST)['tas']['biefstuk'] == 99, 'C: nog steeds 99')
    pg.context.close()

    # ── D ── Engels
    pg = open_home(b, 'D', stand(), taal='en')
    ontmoet(pg, 0.5)
    pg.click('.gmo [data-knop=vecht]')
    vecht_tot_einde(pg, 'waterstraal')
    check('You get a Steak!' in (pg.evaluate("() => document.querySelector('.gmv-vlees')?.textContent") or ''), 'D: You get a Steak!')
    pg.context.close()

    b.close()
klaar()
