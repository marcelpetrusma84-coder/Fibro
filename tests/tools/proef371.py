# proef371 (1 dec 2026, Marcel): Geomon fase 3 - gevechten (geomongevecht.js, geomonwidget.js, geomon.js).
# Met de testmodus (?geomontest=1) en een vast "toeval" (Math.random) speelt deze proef echte gevechten:
#  A. de widget toont vier meters (❤️ Leven erbij) en het level (Lv 12)
#  B. een wilde geomon met zijn level; ⚔️ Vechten opent het gevecht: twee levensbalken, de drie aanvallen van de kikker
#  C. winnen tegen een beer van level 12: verslagen, +135 ervaring, en de kikker gaat naar level 13 (bewaard)
#  D. verliezen met weinig leven: uitgeput, leven 0, minder blij, +5 ervaring
#  E. te moe (leven 0): vechten kan niet, met uitleg
#  F. vangen in een gevecht na een aanval: gevangen, met het level en het leven van de wilde
#  G. vluchten: het gevecht stopt en de schade blijft
#  H. in het Engels: Fight, de aanvallen in het Engels; geen paginafouten
# Op de oude versie mislukken A en B (geen leven, geen level, geen knop Vechten).
# python3 -I proef371.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000371'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def stand(level=12, xp=250, leven=100, blij=90):
    return {'versie': 1, 'geomon': [{'id': 'k1', 'soort': 'kikker', 'level': level, 'xp': xp, 'leven': leven, 'buik': 90, 'blij': blij, 'schoon': 90}],
            'actief': 'k1', 'vrij': False, 'radar': True}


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

with sync_playwright() as p:
    b = browser(p)

    # ── A ── vier meters en het level   (10 dec 2026: het statusbord: Blij, Buik, Schoon, Leven)
    pg = open_home(b, 'A', stand())
    meters = pg.evaluate("() => [...document.querySelectorAll('.gmw-meter')].map(m => m.dataset.meter)")
    # 14 dec 2026 (Marcel): er kwam een vijfde balkje bij, Moe (proef438)
    check(meters == ['blij', 'buik', 'schoon', 'moe', 'leven'], 'A: de meters, ❤️ Leven erbij (%s)' % meters)
    check(pg.evaluate("() => document.querySelector('.gmw-lv')?.textContent") == 'Lv 12', 'A: Lv 12')

    # ── B ── een wilde geomon, vechten
    check(ontmoet(pg, 0.5), 'B: een wilde geomon met de knop ⚔️ Vechten')
    check('Beer' in pg.evaluate("() => document.querySelector('.gmo-titel').textContent")
          and 'Level 12' in pg.evaluate("() => document.querySelector('.gmo-gebied').textContent"), 'B: een wilde Beer met zijn level (12)')
    pg.click('.gmo [data-knop=vecht]')
    check(wacht(pg, "() => document.querySelectorAll('.gmg-knop[data-aanval]').length === 3", 3000), 'B: het gevecht begint')
    namen = pg.evaluate("() => [...document.querySelectorAll('.gmg-knop[data-aanval]')].map(b => b.textContent)")
    check(namen == ['Tongzweep', 'Waterstraal', 'Bloemendans'], 'B: de aanvallen van de kikker (%s)' % namen)
    check(pg.evaluate("() => document.querySelectorAll('.gmg-balk .gmg-hpvul').length") == 2, 'B: twee levensbalken')
    check('20%' in pg.evaluate("() => document.querySelector('.gmg-knop[data-knop=vang]').textContent"), 'B: vangen 20% zolang hij nog vol leven heeft')

    # ── C ── winnen en een level omhoog
    uit = vecht_tot_einde(pg, 'waterstraal')
    check(uit == 'gewonnen', 'C: gewonnen (%s)' % uit)
    t = pg.evaluate(TEKST)
    check('is verslagen! Poef!' in t and '+135 ervaring' in t and 'is nu level 13' in t, 'C: verslagen, +135 ervaring, level 13 (%s)' % t.replace('\n', ' / '))
    st = pg.evaluate(ST)['geomon'][0]
    check(st['level'] == 13 and st['xp'] == 105 and st['leven'] < 100, 'C: bewaard: level 13, 105 xp, wat leven kwijt (%s)' % {k: st[k] for k in ('level', 'xp', 'leven')})
    pg.click('.gmg-knop[data-knop=klaar]')
    check(wacht(pg, "() => !document.querySelector('.gmo') && document.querySelector('.gmw-lv')?.textContent === 'Lv 13'", 3000), 'C: de widget toont Lv 13')
    pg.context.close()

    # ── D ── verliezen
    pg = open_home(b, 'D', stand(level=1, xp=0, leven=30, blij=90))
    ontmoet(pg, 0)
    pg.click('.gmo [data-knop=vecht]')
    uit = vecht_tot_einde(pg, 'tongzweep')
    check(uit == 'verloren', 'D: verloren (%s)' % uit)
    check('is uitgeput' in pg.evaluate(TEKST) and '+5 ervaring' in pg.evaluate(TEKST), 'D: uitgeput, +5 ervaring')
    st = pg.evaluate(ST)['geomon'][0]
    check(st['leven'] == 0 and st['blij'] == 82 and st['xp'] == 5, 'D: leven 0, 8 minder blij (14 dec 2026: was 15), 5 xp (%s)' % {k: st[k] for k in ('leven', 'blij', 'xp')})
    pg.click('.gmg-knop[data-knop=klaar]')

    # ── E ── te moe
    ontmoet(pg, 0)
    pg.click('.gmo [data-knop=vecht]')
    pg.wait_for_timeout(300)
    check('te moe om te vechten' in pg.evaluate("() => document.querySelector('.gmo-tekst').textContent")
          and not pg.evaluate("() => !!document.querySelector('.gmg')"), 'E: te moe: geen gevecht, met uitleg')
    pg.click('.gmo [data-knop=laat]')
    pg.context.close()

    # ── F ── vangen in een gevecht
    pg = open_home(b, 'F', stand(level=5, xp=0))
    ontmoet(pg, 0)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR_VOOR_BEURT, 4000)
    pg.click('.gmg-knop[data-aanval=tongzweep]')   # 2 dec 2026: niet Waterstraal, daar is een wilde kikker immuun voor
    wacht(pg, KLAAR_VOOR_BEURT, 8000)
    kans = pg.evaluate("() => document.querySelector('.gmg-knop[data-knop=vang]').textContent")
    check('20%' not in kans, 'F: na een aanval is vangen makkelijker (%s)' % kans)
    pg.click('.gmg-knop[data-knop=vang]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'gevangen'", 6000), 'F: gevangen')
    st = pg.evaluate(ST)['geomon']
    check(len(st) == 2 and st[1]['soort'] == 'kikker' and st[1]['level'] == 4 and 0 < st[1]['leven'] < 100,
          'F: de nieuwe kikker heeft level 4 en het leven dat hij nog had (%s)' % st[1:])
    pg.click('.gmg-knop[data-knop=klaar]')

    # ── G ── vluchten
    ontmoet(pg, 0)
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR_VOOR_BEURT, 4000)
    pg.click('.gmg-knop[data-aanval=tongzweep]')
    wacht(pg, KLAAR_VOOR_BEURT, 8000)
    voor = pg.evaluate(ST)['geomon'][0]['leven']
    pg.click('.gmg-knop[data-knop=vlucht]')
    check(wacht(pg, "() => document.querySelector('.gmo')?.dataset.uitslag === 'gevlucht'", 4000), 'G: gevlucht')
    na = pg.evaluate(ST)['geomon'][0]['leven']
    check(na < 100, 'G: de schade blijft (leven %s)' % na)
    pg.click('.gmg-knop[data-knop=klaar]')
    pg.context.close()

    # ── H ── Engels
    pg = open_home(b, 'H', stand(), taal='en')
    check(ontmoet(pg, 0), 'H: a wild geomon (%s)' % pg.evaluate("() => [document.querySelector('.gmw-test')?.textContent, document.querySelector('.gmo')?.innerText]"))
    check('Fight' in pg.evaluate("() => document.querySelector('.gmo [data-knop=vecht]').textContent"), 'H: Fight')
    pg.click('.gmo [data-knop=vecht]')
    wacht(pg, KLAAR_VOOR_BEURT, 4000)
    namen = pg.evaluate("() => [...document.querySelectorAll('.gmg-knop[data-aanval]')].map(b => b.textContent)")
    check(namen == ['Tongue whip', 'Water jet', 'Flower dance'], 'H: de aanvallen in het Engels (%s)' % namen)
    check('What will' in pg.evaluate(TEKST), 'H: "What will ... do?"')
    pg.context.close()
    b.close()

klaar()
