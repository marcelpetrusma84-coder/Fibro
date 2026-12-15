# proef390 (4 dec 2026, Marcel): Geomon - kisten (lootboxen) en het geomon-ei (geomonkist.js, geomonwidget.js, geomongevecht.js).
#  A. testknop 🧰: een roestige kist (Marcels plaatje), knoppen Openbreken en Laat liggen; Laat liggen sluit
#  B. openbreken met een beer: eigen levensbalk met het gele stuk, ⏳ 8, de vier acties (geen gewone aanvallen, geen Vangen);
#     Openen pas in het gele stuk; de kist gaat open (plaatje van de open kist): munten en een donut in je tas,
#     de beer heeft geen schade en krijgt ervaring
#  C. te hard (3x gooien): de kist is kapot, je krijgt niks
#  C2. alleen schudden (te langzaam): de kist telt af (⏳ 8, 7, ...) en zakt na 8 beurten weg; niets erbij
#  D. lopen met de radar: een kist onderweg (zorgkist); in de testmodus alleen met fibro_geomon_kist = 'altijd'
#  E. een geomon-ei in je tas: tik = het ei gaat met je mee (15 dec 2026: het komt uit als je er 1 km mee loopt)
#  F. in het Engels: Break open, Leave it; geen paginafouten
# Op de oude versie mislukt A al (geen knop 🧰, geen kisten).
# python3 -I proef390.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000390'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def mon(id, soort, level, leven=100):
    return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': leven, 'buik': 90, 'blij': 90, 'schoon': 90}


def stand(*geomon, **meer):
    return {'versie': 1, 'geomon': list(geomon), 'actief': geomon[0]['id'], 'vrij': False, 'radar': True, 'munten': 0, 'tas': {}, **meer}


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


ST = "() => JSON.parse(localStorage.getItem('%s'))" % SLEUTEL
TEKST = "() => (document.querySelector('.gmg-tekst') || document.querySelector('.gmo-tekst'))?.textContent || ''"
UITSLAG = "() => document.querySelector('.gmo')?.dataset.uitslag || ''"
OVER = "() => document.querySelector('.gmg-over')?.textContent || ''"
KLAAR = "() => { const b = document.querySelector('.gmg-knop[data-aanval], .gmg-knop[data-kist-actie]'); return !!document.querySelector('.gmo')?.dataset.uitslag || (b && !b.disabled) }"
OPEN_KAN = "() => !document.querySelector('.gmg-knop[data-knop=openen]').disabled"


def kist(pg, toeval):
    pg.evaluate('r => { Math.random = () => r }', toeval)
    pg.click('[data-test-kist]')
    return wacht(pg, "() => !!document.querySelector('.gmo[data-soort=kist]:not(.wacht) [data-knop=vecht]')", 4000)


def doe(pg, acties, klik=True):
    # acties: 'slaan', 'gooien', 'schudden', 'trekken' of 'openen'
    if klik: pg.click('.gmo [data-knop=vecht]')
    overs = []
    for a in acties:
        wacht(pg, KLAAR, 8000)
        if pg.evaluate(UITSLAG): break
        overs.append(pg.evaluate(OVER))
        if a == 'openen': pg.click('.gmg-knop[data-knop=openen]', force=True)   # hij knippert (geel) als hij kan
        else: pg.click('.gmg-knop[data-kist-actie=%s]' % a)
    wacht(pg, UITSLAG, 8000)
    return pg.evaluate(UITSLAG), overs


with sync_playwright() as p:
    b = browser(p)

    # ── A ── de testknop: een kist
    pg = open_home(b, 'A', stand(mon('b1', 'beer', 30)))
    check(kist(pg, 0.5), 'A: er verschijnt een kist')
    check(pg.evaluate("() => document.querySelector('.gmo').dataset.kist") == 'roestig', 'A: een roestige kist')
    check('kist-roestig-onderweg.webp' in pg.evaluate("() => document.querySelector('.gmo-mon.kist').getAttribute('src')"), 'A: met Marcels plaatje van voren (onderweg)')
    check('Roestige kist' in pg.evaluate("() => document.querySelector('.gmo-titel').textContent"), 'A: titel "Een Roestige kist!"')
    check('8 beurten' in pg.evaluate(TEKST), 'A: uitleg: je hebt 8 beurten')
    pg.click('.gmo [data-knop=laat]')
    check(wacht(pg, "() => !document.querySelector('.gmo')", 3000), 'A: Laat liggen sluit')
    pg.context.close()

    # ── B ── openbreken
    pg = open_home(b, 'B', stand(mon('b1', 'beer', 30)))
    kist(pg, 0.5)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR, 4000)
    check('kist-roestig-onderweg.webp' in pg.evaluate("() => document.querySelector('.gmg-wild.kist').getAttribute('src')"), 'B: ook in het gevecht van voren')
    check(pg.evaluate(OVER) == '⏳ 8', 'B: ⏳ 8 beurten (%s)' % pg.evaluate(OVER))
    acties = pg.evaluate("() => [...document.querySelectorAll('.gmg-knop[data-kist-actie]')].map(b => b.textContent)")
    check(acties == ['👊 Slaan9–13', '🤾 Gooien14–26', '💫 Schudden2–5', '🪢 Trekken7'], 'B: vier acties met hun schade (%s)' % acties)
    check(not pg.evaluate("() => !!document.querySelector('.gmg-knop[data-aanval]')"), 'B: geen gewone aanvallen tegen een kist')
    check(not pg.evaluate(OPEN_KAN), 'B: Openen kan nog niet')
    check(pg.evaluate("() => !!document.querySelector('.gmg-balk.wild .gmk-zone')"), 'B: het gele stuk op de balk')
    check(pg.evaluate("() => !!document.querySelector('.gmg-balk.wild .gmg-getal')"), 'B: de kist heeft een eigen levensbalk')
    check(not pg.evaluate("() => !!document.querySelector('.gmg-knop[data-knop=vang]')"), 'B: een kist vang je niet (geen Vangen)')
    check(pg.evaluate("() => document.querySelector('.gmg-knop[data-knop=vlucht]').textContent").endswith('Laat liggen'), 'B: Laat liggen in plaats van Vluchten')
    doe(pg, ['gooien', 'slaan', 'trekken'], klik=False)          # 55 -> 35 -> 24 -> 17
    wacht(pg, KLAAR, 8000)
    check(not pg.evaluate(OPEN_KAN) and pg.evaluate("() => document.querySelector('.gmg-balk.wild .gmg-getal').textContent") == '17 / 55', 'B: 17 over: nog niet geel')
    doe(pg, ['trekken'], klik=False)                             # -> 10: geel
    wacht(pg, KLAAR, 8000)
    check(pg.evaluate(OPEN_KAN), 'B: 10 over (geel): nu kan Openen')
    check('kan open' in pg.evaluate(TEKST), 'B: uitleg: de kist kan open')
    uitslag, _ = doe(pg, ['openen'], klik=False)
    check(uitslag == 'open', 'B: de kist is open (%s)' % uitslag)
    check(wacht(pg, "() => (document.querySelector('.gmg-wild.kist')?.getAttribute('src') || '').includes('kist-roestig-onderweg-open.webp')", 3000),
          'B: nu het plaatje van de open kist (van voren)')
    st = pg.evaluate(ST)
    check(st['munten'] == 18, 'B: 18 munten erbij (%s)' % st['munten'])
    check(st['tas'] == {'donut': 1}, 'B: een donut in je tas (%s)' % st['tas'])
    check(st['geomon'][0]['leven'] == 100, 'B: de beer heeft geen schade (%s)' % st['geomon'][0]['leven'])
    check(st['geomon'][0]['xp'] > 0 or st['geomon'][0]['level'] > 30, 'B: de beer kreeg ervaring')
    buit = pg.evaluate("() => [...document.querySelectorAll('.gmk-buit span')].map(s => s.textContent)")
    check(len(buit) == 2 and '+18' in buit[0] and 'Donut' in buit[1], 'B: de buit staat op het scherm (%s)' % buit)
    pg.click('.gmg-knop[data-knop=klaar]')
    check(wacht(pg, "() => !document.querySelector('.gmo')", 3000), 'B: Mooi! sluit')
    pg.context.close()

    # ── C ── te hard: kapot
    pg = open_home(b, 'C', stand(mon('h1', 'haan', 3)))
    kist(pg, 0.5)
    uitslag, _ = doe(pg, ['gooien', 'gooien', 'gooien'])        # 55 -> 35 -> 15 -> kapot
    check(uitslag == 'kapot', 'C: te hard gegooid: de kist is kapot (%s)' % uitslag)
    check('kapot' in pg.evaluate(TEKST) and 'niks' in pg.evaluate(TEKST), 'C: melding: kapot, je krijgt niks')
    st = pg.evaluate(ST)
    check(st['munten'] == 0 and st['tas'] == {} and st['geomon'][0]['xp'] == 0, 'C: niets erbij, geen ervaring')
    check(pg.evaluate("() => document.querySelector('.gmg-wild.kist').classList.contains('kapot')"), 'C: de kist valt uit elkaar')
    pg.context.close()

    # ── C2 ── te lang wachten: de kist zakt weg
    pg = open_home(b, 'C2', stand(mon('h1', 'haan', 3)))
    kist(pg, 0.99)          # 0,99: geen zorgkist, een reiskist
    uitslag, overs = doe(pg, ['schudden'] * 10)                   # steeds een beetje schudden: te langzaam
    check(uitslag == 'weg', 'C2: de kist is weggezakt (%s)' % uitslag)
    check(overs == ['⏳ %d' % n for n in range(8, 0, -1)], 'C2: telt af van 8 tot 1 (%s)' % overs)
    st = pg.evaluate(ST)
    check(st['munten'] == 0 and st['tas'] == {} and st['geomon'][0]['leven'] == 100, 'C2: niets erbij, en geen schade')
    check('weggezakt' in pg.evaluate(TEKST), 'C2: melding: weggezakt')
    pg.context.close()

    # ── D ── lopen met de radar
    pg = open_home(b, 'D', stand(mon('b1', 'beer', 5)))
    pg.evaluate("() => { Math.random = () => 0.01; localStorage.setItem('fibro_geomon_kist', 'altijd') }")   # testmodus: kist aan
    pg.click('.gmw-test')
    check(wacht(pg, "() => document.querySelector('.gmo:not(.wacht)')?.dataset.kist === 'zorg'", 4000), 'D: onderweg een kist (zorgkist)')
    pg.click('.gmo [data-knop=laat]')
    wacht(pg, "() => !document.querySelector('.gmo')", 3000)
    pg.evaluate("() => { Math.random = () => 0.01; localStorage.removeItem('fibro_geomon_kist') }")   # testmodus zonder: nooit een kist
    pg.click('.gmw-test')
    check(wacht(pg, "() => { const o = document.querySelector('.gmo:not(.wacht)'); return o && o.dataset.soort !== 'kist' && !o.dataset.kist }", 4000), 'D: testmodus zonder kist-schakelaar: een wilde geomon, ook met toeval 0,01')
    pg.context.close()

    # ── E ── een ei uitbroeden
    pg = open_home(b, 'E', stand(mon('k1', 'kikker', 2), tas={'ei': 1}))
    pg.click('.gmw-munt')
    wacht(pg, "() => !!document.querySelector('.gmt-item[data-item=ei]')", 3000)
    check(not pg.evaluate("() => document.querySelector('.gmt-item[data-item=ei]').disabled"), 'E: het ei kun je aantikken (ook als je geomon in zijn verblijf is)')
    # 15 dec 2026 (Marcel): het ei komt niet meteen uit: het gaat met je mee (1 km lopen; zie proef443)
    pg.click('.gmt-item[data-item=ei]')
    check(wacht(pg, "() => document.querySelector('.gmo').dataset.uitgebroed === 'ei'", 3000), 'E: het ei gaat met je mee')
    st = pg.evaluate(ST)
    check(len(st['geomon']) == 2 and st['geomon'][1]['soort'] == 'ei' and st['geomon'][1]['teLopen'] == 1000 and 'ei' not in st['tas'], 'E: het ei is nu van jou (1 km lopen), het ei in je tas is op')
    check(st['actief'] == 'k1', 'E: je kikker blijft in de widget')
    pg.click('.gmo [data-knop=sluit]')
    check(wacht(pg, "() => (document.querySelector('.gmw-pijlen span')?.textContent || '') === '1/2'", 3000), 'E: de widget telt nu 2 geomon')
    pg.context.close()

    # ── F ── Engels
    pg = open_home(b, 'F', stand(mon('b1', 'beer', 30)), taal='en')
    kist(pg, 0.5)
    check(pg.evaluate("() => document.querySelector('.gmo [data-knop=vecht]').textContent").endswith('Break open'), 'F: Break open')
    check(pg.evaluate("() => document.querySelector('.gmo [data-knop=laat]').textContent").endswith('Leave it'), 'F: Leave it')
    check('Rusty chest' in pg.evaluate("() => document.querySelector('.gmo-titel').textContent"), 'F: Rusty chest')
    pg.context.close()

    b.close()
klaar()
