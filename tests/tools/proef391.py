# proef391 (4 dec 2026, Marcel): Geomon - een kist NAAST een wilde geomon, tikken om te kiezen wie je aanvalt, en het gevecht
# op het hele scherm (geomonwidget.js, geomongevecht.js v7, geomonkist.js).
#  A. testknop ⚔️🧰: een wilde geomon met een roestige kist ernaast; in het gevecht vult het speelveld het hele scherm;
#     🎯 eerst op de geomon; tik op de kist = de kist, tik op de geomon = weer de geomon
#  B. de kist met de kist-acties in het gele stuk krijgen en openen (open plaatje, buit meteen in je tas), daarna weer de wilde; vluchten: de buit en ervaring blijven
#  C. de wilde gevangen terwijl de kist er nog ligt: Vangen kan niet meer, 🎯 op de kist, openbreken = klaar (gevangen + buit)
#  D. alleen verdedigen: de kist telt af (8) en zakt weg, daarna kun je hem niet meer kiezen
#  F. te hard (3x gooien): de kist naast de wilde is kapot, je krijgt niks en gaat door tegen de geomon
#  E. in het Engels: de uitleg om te tikken; geen paginafouten
# Op de oude versie mislukt A al (geen knop ⚔️🧰, geen kist naast de wilde).
# python3 -I proef391.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000391'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def mon(id, soort, level, leven=100):
    return {'id': id, 'soort': soort, 'level': level, 'xp': 0, 'leven': leven, 'buik': 90, 'blij': 90, 'schoon': 90}


def stand(*geomon):
    return {'versie': 1, 'geomon': list(geomon), 'actief': geomon[0]['id'], 'vrij': False, 'radar': True, 'munten': 0, 'tas': {}}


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
TEKST = "() => document.querySelector('.gmg-tekst')?.textContent || ''"
UITSLAG = "() => document.querySelector('.gmo')?.dataset.uitslag || ''"
DOEL = "() => document.querySelector('.gmo')?.dataset.doel || ''"
KLAAR = "() => { const b = document.querySelector('.gmg-knop[data-aanval], .gmg-knop[data-kist-actie]'); return !!document.querySelector('.gmo')?.dataset.uitslag || (b && !b.disabled) }"


def gevecht(pg, toeval):
    pg.evaluate('r => { Math.random = () => r }', toeval)
    pg.click('[data-test-naast]')
    wacht(pg, "() => !!document.querySelector('.gmo[data-naast]:not(.wacht) [data-knop=vecht]')", 4000)
    pg.click('.gmo [data-knop=vecht]')
    return wacht(pg, KLAAR, 4000)


def doe(pg, acties):
    # tegen de kist: 'slaan', 'gooien', 'schudden', 'trekken' of 'openen'
    for a in acties:
        wacht(pg, KLAAR, 9000)
        if a == 'openen': pg.click('.gmg-knop[data-knop=openen]', force=True)   # hij knippert (geel) als hij kan
        else: pg.click('.gmg-knop[data-kist-actie=%s]' % a)
    wacht(pg, KLAAR, 9000)


def tot_einde(pg, aanval, max_beurten=40):
    for _ in range(max_beurten):
        wacht(pg, KLAAR, 9000)
        if pg.evaluate(UITSLAG): break
        pg.click('.gmg-knop[data-aanval=%s]' % aanval)
    return wacht(pg, UITSLAG, 9000) and pg.evaluate(UITSLAG)


with sync_playwright() as p:
    b = browser(p)

    # ── A ── een kist naast de wilde, kiezen, en het hele scherm
    pg = open_home(b, 'A', stand(mon('b1', 'beer', 30)))
    pg.evaluate('() => { Math.random = () => 0.5 }')
    pg.click('[data-test-naast]')
    wacht(pg, "() => !!document.querySelector('.gmo[data-naast]:not(.wacht)')", 4000)
    check(pg.evaluate("() => document.querySelector('.gmo').dataset.naast") == 'roestig', 'A: een roestige kist naast de wilde geomon')
    check('kist-roestig.webp' in (pg.evaluate("() => document.querySelector('.gmo-naast')?.getAttribute('src')") or ''), 'A: de kist staat al bij de ontmoeting')
    check('Er ligt ook een Roestige kist' in pg.evaluate("() => document.querySelector('.gmo-tekst').textContent"), 'A: uitleg: er ligt ook een kist')
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR, 4000)
    maat = pg.evaluate("() => { const r = document.querySelector('.gmo-kaart').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), innerWidth, innerHeight] }")
    check(maat[0] == maat[2] and abs(maat[1] - maat[3]) <= 2, 'A: het gevecht vult het hele scherm (%s)' % maat)
    arena = pg.evaluate("() => document.querySelector('.gmg-arena').getBoundingClientRect().height")
    check(arena > 300, 'A: het speelveld is groot (%d px hoog)' % arena)
    check(pg.evaluate(DOEL) == 'wild' and pg.evaluate("() => document.querySelector('.gmg-wild').classList.contains('doelwit')"), 'A: eerst val je de geomon aan (🎯)')
    check('Tik op de kist of de geomon' in pg.evaluate(TEKST), 'A: uitleg: tik om te kiezen')
    check(pg.evaluate("() => !!document.querySelector('.gmg-kistvak .gmg-getal') && document.querySelector('.gmg-kistvak .gmg-over').textContent === '⏳ 8'"),
          'A: de kist heeft een eigen levensbalk en ⏳ 8')
    check(pg.evaluate("() => !!document.querySelector('.gmg-kistvak .gmk-zone')"), 'A: met het gele stuk')
    pg.click('.gmg-kistvak')
    check(pg.evaluate(DOEL) == 'kist' and 'Je valt de Roestige kist aan' in pg.evaluate(TEKST), 'A: tik op de kist: nu val je de kist aan')
    check(pg.evaluate("() => document.querySelector('.gmg-doelpijl').dataset.op") == 'kist', 'A: 🎯 staat bij de kist')
    check(pg.evaluate("() => document.querySelectorAll('.gmg-knop[data-kist-actie]').length") == 4 and not pg.evaluate("() => !!document.querySelector('.gmg-knop[data-aanval]')"),
          'A: tegen de kist: de vier kist-acties')
    pg.click('.gmg-wild', force=True)   # hij ademt (beweegt): niet wachten tot hij stilstaat
    check(pg.evaluate(DOEL) == 'wild', 'A: tik op de geomon: weer de geomon')
    check(pg.evaluate("() => document.querySelectorAll('.gmg-knop[data-aanval]').length") == 3, 'A: tegen de geomon: de gewone aanvallen')
    pg.context.close()

    # ── B ── de kist openbreken, dan de wilde verslaan
    pg = open_home(b, 'B', stand(mon('b1', 'beer', 30)))
    gevecht(pg, 0.5)
    leven_wild = pg.evaluate("() => document.querySelector('.gmg-balk.wild .gmg-getal').textContent")
    pg.click('.gmg-kistvak')
    doe(pg, ['gooien', 'slaan', 'trekken', 'trekken'])          # 55 -> 35 -> 24 -> 17 -> 10: geel
    check(pg.evaluate("() => !document.querySelector('.gmg-knop[data-knop=openen]').disabled"), 'B: in het gele stuk: Openen kan')
    doe(pg, ['openen'])
    check(wacht(pg, "() => document.querySelector('.gmo').dataset.kistOpen === '1'", 6000), 'B: de kist is open')
    check(wacht(pg, "() => (document.querySelector('.gmg-kist2')?.getAttribute('src') || '').includes('kist-roestig-open.webp')", 3000), 'B: met het plaatje van de open kist')
    st = pg.evaluate(ST)
    check(st['munten'] == 18 and st['tas'] == {'donut': 1}, 'B: de buit zit meteen in je tas (%s, %s)' % (st['munten'], st['tas']))
    check(pg.evaluate("() => document.querySelector('.gmg-balk.wild .gmg-getal').textContent") == leven_wild, 'B: de wilde is niet geraakt')
    wacht(pg, KLAAR, 9000)
    check(pg.evaluate(DOEL) == 'wild', 'B: de kist is open: je valt weer de geomon aan')
    pg.click('.gmg-knop[data-aanval=klauw]')            # een klap op de wilde
    wacht(pg, KLAAR, 9000)
    check(pg.evaluate("() => document.querySelector('.gmg-balk.wild .gmg-getal').textContent") != leven_wild, 'B: nu is de wilde geraakt')
    pg.click('.gmg-knop[data-knop=vlucht]')
    check(wacht(pg, UITSLAG, 9000) and pg.evaluate(UITSLAG) == 'gevlucht', 'B: gevlucht (%s)' % pg.evaluate(UITSLAG))
    buit = pg.evaluate("() => [...document.querySelectorAll('.gmk-buit span')].map(s => s.textContent)")
    check(len(buit) == 2 and '+18' in buit[0], 'B: de buit van de kist staat erbij, ook na vluchten (%s)' % buit)
    st = pg.evaluate(ST)
    check(st['munten'] == 18 and st['tas'] == {'donut': 1} and st['geomon'][0]['xp'] > 0, 'B: de buit blijft, en ervaring voor de kist (%s)' % st['geomon'][0])
    pg.context.close()

    # ── C ── de wilde gevangen, de kist ligt er nog
    pg = open_home(b, 'C', stand(mon('b1', 'beer', 30)))
    gevecht(pg, 0.01)               # 0,01: een zorgkist, en vangen lukt
    check(pg.evaluate("() => document.querySelector('.gmo').dataset.naast") == 'zorg', 'C: een zorgkist')
    pg.click('.gmg-knop[data-knop=vang]')
    check(wacht(pg, "() => document.querySelector('.gmo').dataset.doel === 'kist' && !document.querySelector('.gmg-knop[data-kist-actie]')?.disabled", 9000),
          'C: gevangen, nu sla je de kist (%s)' % pg.evaluate(DOEL))
    check('ligt er nog' in pg.evaluate(TEKST) or 'Sla de Zorgkist open' in pg.evaluate(TEKST), 'C: uitleg: sla de kist open (%s)' % pg.evaluate(TEKST))
    check(pg.evaluate("() => document.querySelector('.gmg-knop[data-knop=vang]').disabled"), 'C: vangen kan niet meer')
    check(not pg.evaluate(UITSLAG), 'C: het gevecht is nog niet klaar')
    doe(pg, ['gooien', 'gooien', 'slaan', 'openen'])            # 45 -> 31 -> 17 -> 8: geel, open
    uitslag = wacht(pg, UITSLAG, 9000) and pg.evaluate(UITSLAG)
    check(uitslag == 'gevangen', 'C: klaar: gevangen (%s)' % uitslag)
    st = pg.evaluate(ST)
    check(len(st['geomon']) == 2, 'C: de gevangen geomon woont in je verblijf')
    check(any(k in st['tas'] for k in ['pleister', 'opknapper', 'vitamine', 'verzorgborstel']), 'C: zorgspullen uit de kist (%s)' % st['tas'])
    pg.context.close()

    # ── D ── alleen verdedigen: de kist zakt weg
    pg = open_home(b, 'D', stand(mon('b1', 'beer', 30)))
    gevecht(pg, 0.5)
    for i in range(8):
        wacht(pg, KLAAR, 9000)
        pg.click('.gmg-knop[data-knop=verdedig]')
    check(wacht(pg, "() => document.querySelector('.gmg-kist2').classList.contains('weg')", 9000), 'D: de kist is weggezakt')
    wacht(pg, KLAAR, 9000)
    check(pg.evaluate("() => document.querySelector('.gmg-kistvak').disabled") and pg.evaluate(DOEL) == 'wild', 'D: de kist kun je niet meer kiezen')
    check(pg.evaluate("() => document.querySelector('.gmg-doelpijl').hidden"), 'D: geen 🎯 meer')
    check(not pg.evaluate(UITSLAG), 'D: het gevecht met de wilde gaat door')
    pg.context.close()

    # ── F ── te hard: de kist naast de wilde is kapot, je gaat door tegen de geomon
    pg = open_home(b, 'F', stand(mon('b1', 'beer', 30)))
    gevecht(pg, 0.5)
    pg.click('.gmg-kistvak')
    doe(pg, ['gooien', 'gooien', 'gooien'])                     # 55 -> 35 -> 15 -> kapot
    check(wacht(pg, "() => document.querySelector('.gmo').dataset.kistKapot === '1'", 6000), 'F: de kist is kapot')
    check(pg.evaluate("() => document.querySelector('.gmg-kist2').classList.contains('kapot')"), 'F: hij valt uit elkaar')
    check(pg.evaluate(ST)['tas'] == {} and pg.evaluate(ST)['munten'] == 0, 'F: je krijgt niks')
    check(pg.evaluate(DOEL) == 'wild' and pg.evaluate("() => document.querySelectorAll('.gmg-knop[data-aanval]').length") == 3, 'F: verder tegen de geomon')
    check(not pg.evaluate(UITSLAG), 'F: het gevecht gaat door')
    pg.context.close()

    # ── E ── Engels
    pg = open_home(b, 'E', stand(mon('b1', 'beer', 30)), taal='en')
    gevecht(pg, 0.5)
    check('Tap the chest or the geomon' in pg.evaluate(TEKST), 'E: Tap the chest or the geomon (%s)' % pg.evaluate(TEKST))
    pg.context.close()

    b.close()
klaar()
