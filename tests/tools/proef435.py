# proef435 (14 dec 2026, Marcel): Geomon - 🎾 Spelen = penalty's schieten (geomonpenalty.js, geomon.js v21).
#  A. Spelen in het wolkje: kies de woonkamer of de achtertuin (met plaatjes)
#  B. achtertuin: schermvullend, je geomon op doel, de bal op de stip; links/midden/rechts; vijf schoten met een
#     stand bovenaan; de keeper duikt (zelfde kant = gestopt, anders goal); daarna een uitslag
#  C. na het spel: blijer, hongeriger en viezer (bewaard); ↻ Nog een keer en Klaar
#  D. woonkamer: blij maar niet viezer; Stoppen na één schot telt ook; staand en liggend; Engels; geen paginafouten
# Op de oude versie mislukt A (Spelen maakte hem meteen blij, zonder spel).
# python3 -I proef435.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UID = 'aaaaaaaa-0000-4000-8000-000000000435'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"
STAND = "k => JSON.parse(localStorage.getItem(k)).geomon[0]"


def open_home(b, taal=None, breed=390, hoog=844):
    ctx = context(b, breed=breed, hoog=hoog, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GPS)
    ctx.add_init_script("window.__geomonSnel = true")
    mon = {'id': 'k1', 'soort': 'kikker', 'naam': 'Kwak', 'level': 3, 'xp': 4, 'leven': 90, 'buik': 70, 'blij': 40, 'schoon': 80}
    extra = {'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': [mon], 'actief': 'k1', 'vrij': True, 'radar': False, 'munten': 5, 'tas': {}}}
    if taal: extra['fibro_taal'] = taal
    inloggen(ctx, S, extra=extra)
    pg = nieuwe_pagina(ctx, 'a')
    pg.goto(BASIS + 'index.html')
    try: pg.locator('#eigenNaamVraag button').filter(has_text='Later').first.click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-sprong')", 15000)
    return pg


def kies(pg, plek):
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=spelen]')
    ok = wacht(pg, "() => document.querySelectorAll('.gmp[data-scherm=penalty-kies] [data-plek]').length === 2", 4000)
    pg.click('.gmp [data-plek=%s]' % plek)
    return ok and wacht(pg, "() => !!document.querySelector('.gmp[data-scherm=penalty] [data-richting]:not(:disabled)')", 4000)


def schiet(pg, r):
    n = pg.evaluate("() => +(document.querySelector('.gmp[data-scherm=penalty]').dataset.schot || 0)")
    pg.click('.gmp [data-richting=%s]' % r)
    pg.wait_for_function("n => +(document.querySelector('.gmp[data-scherm=penalty]')?.dataset.schot || 0) > n && (!!document.querySelector('.gmp [data-richting]:not(:disabled)') || !!document.querySelector('.gmp')?.dataset.uitslag)", arg=n, timeout=5000)


with sync_playwright() as p:
    b = browser(p)
    pg = open_home(b)
    voor = pg.evaluate(STAND, SLEUTEL)

    # ── A ──
    pg.click('.gmw-sprong'); wacht(pg, "() => !!document.querySelector('.gmw-menu')", 2000)
    pg.click('.gmw-menuknop[data-actie=spelen]')
    check(wacht(pg, "() => document.querySelectorAll('.gmp[data-scherm=penalty-kies] [data-plek]').length === 2", 4000), 'A: kies de woonkamer of de achtertuin')
    check(pg.evaluate("() => [...document.querySelectorAll('.gmp [data-plek] img')].every(i => i.complete && i.naturalWidth > 1000)"), 'A: met plaatjes')
    check(pg.evaluate(STAND, SLEUTEL)['blij'] == voor['blij'], 'A: nog niet blijer (eerst spelen)')
    pg.click('.gmp [data-plek=tuin]')

    # ── B ──
    check(wacht(pg, "() => !!document.querySelector('.gmp[data-scherm=penalty][data-plek=tuin] [data-richting]:not(:disabled)')", 4000), 'B: het spel in de achtertuin')
    r = pg.evaluate("""() => { const v = document.querySelector('.gmp-veld').getBoundingClientRect(), k = document.querySelector('.gmp-keeper').getBoundingClientRect(),
      b = document.querySelector('.gmp-bal').getBoundingClientRect(), l = document.querySelector('.gmp').getBoundingClientRect()
      return { scherm: l.width === innerWidth && l.height === innerHeight, keeperMidden: Math.abs((k.left + k.right) / 2 - (v.left + v.right) / 2) < 20,
        keeperBoven: k.bottom < b.top, balOnder: b.top > v.top + v.height * 0.6, keeperHoog: k.height > 40,
        plaatje: document.querySelector('.gmp-keeper').src.includes('kikker') } }""")
    check(all(r.values()), 'B: schermvullend, je kikker op doel, de bal op de stip (%s)' % r)
    check(pg.evaluate("() => [...document.querySelectorAll('.gmp [data-richting]')].map(b => b.dataset.richting).join()") == 'links,midden,rechts', 'B: links, midden, rechts')
    # de keeper: eerst 0.1 (links), dan 0.5 (midden), dan 0.9 (rechts) ...
    pg.evaluate("() => { const v = [0.1, 0.5, 0.9, 0.1, 0.9]; let i = 0; window.__geomonPenaltyKeeper = () => v[i++ % v.length] }")
    schiet(pg, 'links')
    d = pg.evaluate("() => { const l = document.querySelector('.gmp'); return [l.dataset.richting, l.dataset.duik, document.querySelector('.gmp-ballen span').className] }")
    check(d == ['links', 'links', 'gestopt'], 'B: links geschoten, hij dook links: gestopt (%s)' % d)
    schiet(pg, 'links')
    d = pg.evaluate("() => [document.querySelector('.gmp').dataset.duik, document.querySelectorAll('.gmp-ballen span')[1].className]")
    check(d == ['midden', 'raak'], 'B: links geschoten, hij dook naar het midden: goal (%s)' % d)
    schiet(pg, 'midden'); schiet(pg, 'rechts'); schiet(pg, 'midden')
    pg.evaluate("() => { delete window.__geomonPenaltyKeeper }")
    check(wacht(pg, "() => !!document.querySelector('.gmp')?.dataset.uitslag", 4000), 'B: na vijf schoten een uitslag')
    st = pg.evaluate("() => [...document.querySelectorAll('.gmp-ballen span')].map(s => s.className).join()")
    check(st == 'gestopt,raak,raak,raak,raak', 'B: de stand (%s)' % st)
    check(pg.evaluate("() => document.querySelector('.gmp').dataset.uitslag") == 'jij' and '4 van de 5' in pg.inner_text('.gmp-tekst'), 'B: jij wint, 4 van de 5')
    check(pg.evaluate("() => !document.querySelector('.gmp [data-richting]')"), 'B: niet meer schieten')

    # ── C ──
    na = pg.evaluate(STAND, SLEUTEL)
    check(na['blij'] > voor['blij'] and na['schoon'] < voor['schoon'] and na['buik'] < voor['buik'], 'C: achtertuin: blijer, viezer, hongeriger (%s -> %s)' % (voor, na))
    check(na['xp'] == 4, 'C: geen ervaring')
    check(pg.evaluate("() => !!document.querySelector('.gmp [data-knop=opnieuw]') && !!document.querySelector('.gmp [data-knop=klaar]')"), 'C: Nog een keer en Klaar')
    pg.click('.gmp [data-knop=opnieuw]')
    check(wacht(pg, "() => !!document.querySelector('.gmp[data-plek=tuin] [data-richting]:not(:disabled)') && !document.querySelector('.gmp').dataset.uitslag", 3000), 'C: nog een keer: een nieuw spel')
    pg.click('.gmp [data-knop=stop]')
    check(wacht(pg, "() => !document.querySelector('.gmp')", 3000), 'C: Stoppen: dicht')
    check(pg.evaluate(STAND, SLEUTEL)['blij'] == na['blij'], 'C: stoppen zonder te schieten telt niet')

    # ── D ──
    v2 = pg.evaluate(STAND, SLEUTEL)
    check(kies(pg, 'woonkamer'), 'D: het spel in de woonkamer')
    schiet(pg, 'rechts')
    pg.click('.gmp [data-knop=stop]')
    wacht(pg, "() => !document.querySelector('.gmp')", 3000)
    n2 = pg.evaluate(STAND, SLEUTEL)
    check(n2['blij'] > v2['blij'] and abs(n2['schoon'] - v2['schoon']) < 1, 'D: woonkamer (gestopt na één schot): blijer, niet viezer (%s -> %s)' % (v2, n2))
    check((n2['blij'] - v2['blij']) < (na['blij'] - voor['blij']), 'D: binnen minder blij dan in de tuin')

    pg2 = open_home(b, 'en', breed=844, hoog=390)
    check(kies(pg2, 'tuin'), 'D: liggend: het spel')
    r = pg2.evaluate("""() => { const k = document.querySelector('.gmp-keeper').getBoundingClientRect(), v = document.querySelector('.gmp-veld').getBoundingClientRect()
      return [k.top >= v.top - 2, k.bottom <= v.bottom, document.querySelector('.gmp [data-richting=rechts]').textContent] }""")
    check(r[0] and r[1] and 'Right' in r[2], 'D: liggend past alles, en in het Engels (%s)' % r)
    b.close()

klaar()
