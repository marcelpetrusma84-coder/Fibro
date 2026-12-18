# proef465 (18 dec 2026, Marcel): Geomon - zeven nieuwe verblijven (reistent, vogelkooi, krat, aquarium, hondenhok, nest,
# nest van boven), naast de mand en de doos.
#  A. nog een keer op 🏠 Verblijf tikken = alle negen verblijven staan in de keuze, met hun plaatje
#  B. elk nieuw verblijf kiezen: je geomon zit erin, met het voorstukje erover, en de plaatjes laden
#  C. het laatst gekozen verblijf wordt bewaard; geen paginafouten
# Op de oude versie mislukt A (er waren maar twee verblijven).
# python3 -I proef465.py <map>
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000465'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
NIEUW = ['tent', 'kooi', 'krat', 'aquarium', 'hondenhok', 'nest', 'nestboven']


def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S['user'])
    return None


GELADEN = "() => [...document.querySelectorAll('.gmw-thuis img, .gmw-verblijfkeuze img')].every(i => i.complete && i.naturalWidth > 0)"

with sync_playwright() as p:
    b = browser(p)
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, supabase)
    mon = {'id': 'm1', 'soort': 'kikker', 'level': 7, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90, 'moe': 0}
    st = {'versie': 1, 'geomon': [mon], 'actief': 'm1', 'vrij': False, 'radar': False, 'munten': 0, 'tas': {}}
    inloggen(ctx, S, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: st})
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)').click(timeout=3000)
    except Exception: pass
    check(wacht(pg, "() => !!document.querySelector('.gmw-veld.met-verblijf .gmw-thuis')", 15000), 'de widget toont een verblijf')

    for i, vid in enumerate(NIEUW):
        pg.click('.gmw-wissel [data-modus=verblijf]')
        wacht(pg, "() => document.querySelectorAll('.gmw-verblijfkeuze button[data-verblijf]').length", 4000)
        if i == 0:
            ids = pg.evaluate("() => [...document.querySelectorAll('.gmw-verblijfkeuze button[data-verblijf]')].map(b => b.dataset.verblijf)")
            check(len(ids) == 9 and all(v in ids for v in NIEUW + ['mand', 'doos']), 'A. negen verblijven in de keuze ' + json.dumps(ids))
            wacht(pg, GELADEN, 8000)
            check(pg.evaluate(GELADEN), 'A. de plaatjes in de keuze laden')
            pg.locator('.gmw-veld').screenshot(path='/tmp/proef465-keuze.png')
        pg.locator('.gmw-verblijfkeuze button[data-verblijf=%s]' % vid).click()
        check(wacht(pg, "() => document.querySelector('.gmw-veld')?.dataset.verblijf === '%s' && !document.querySelector('.gmw-verblijfkeuze')" % vid, 4000),
              'B. hij zit in: ' + vid)
        wacht(pg, GELADEN, 8000)
        s = pg.evaluate("""() => { const v = document.querySelector('.gmw-veld.met-verblijf'), sp = v.querySelector('.gmw-sprong'), voor = v.querySelector('.gmw-voorstuk')
          return { erin: !!v.querySelector('.gmw-thuis')?.contains(sp), voor: !!voor && voor.src.includes('-voor.webp'),
                   boven: !!voor && +getComputedStyle(voor).zIndex > +getComputedStyle(sp).zIndex } }""")
        check(s['erin'] and s['voor'] and s['boven'] and pg.evaluate(GELADEN), 'B. %s: erin, met het voorstukje erover, plaatjes laden %s' % (vid, json.dumps(s)))
        pg.wait_for_timeout(200)
        pg.locator('.gmw-veld').screenshot(path='/tmp/proef465-%s.png' % vid)

    bewaard = pg.evaluate("k => JSON.parse(localStorage.getItem(k)).geomon[0].verblijf", SLEUTEL)
    check(bewaard == NIEUW[-1], 'C. het laatst gekozen verblijf wordt bewaard (' + str(bewaard) + ')')
    b.close()
klaar()
