# proef438 (14 dec 2026, Marcel): Geomon - 😴 het balkje Moe en de tekeningetjes bij zijn hoofd (geomon.js v22,
# geomonsymbool.js, geomonwidget.js).
#  A. het statusbord: Blij, Buik, Schoon, Moe, Leven; Moe paars; vol = moe (waarschuwing vanaf 75)
#  B. tekeningetjes bij zijn hoofd: alleen blij ✨ en moe 💤 (alleen Z's); honger, vies, verdrietig en gewoon: niets;
#     ze staan bovenaan het veld en bewegen
#  C. in zijn hok en wat moe: hij slaapt (Z's)
#  D. Engels: Tired; geen paginafouten
# Op de oude versie mislukt A (geen balkje Moe).
# python3 -I proef438.py <map> [--foto]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

FOTO = '--foto' in sys.argv
UID = 'aaaaaaaa-0000-4000-8000-000000000438'
S = sessie(UID)
WIDGETS = [{'id': 'geomon', 'icon': '🥚', 'titel': 'Geomon', 'w': 4, 'h': 4, 'volgorde': 0, 'aan': True}]
SLEUTEL = 'fibro_geomon_' + UID
GEEN_GPS = "Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition() { return 1 }, clearWatch() {}, getCurrentPosition() {} } })"


def open_home(b, mon, vrij=True, taal='nl'):
    ctx = context(b, breed=390, hoog=844, has_touch=True)
    nep_supabase(ctx, lambda route, u, body: route.fulfill(status=200, json=S['user']) if '/auth/v1/user' in u else None)
    ctx.add_init_script(GEEN_GPS)
    g = {'id': 'g1', 'soort': 'kikker', 'naam': 'Kwak', 'level': 3, 'xp': 0, 'leven': 100, 'buik': 90, 'blij': 90, 'schoon': 90, 'moe': 0}
    g.update(mon)
    inloggen(ctx, S, taal=taal, extra={'fibro_widgets_profiel_' + UID: WIDGETS, SLEUTEL: {'versie': 1, 'geomon': [g], 'actief': 'g1', 'vrij': vrij, 'radar': False, 'munten': 0, 'tas': {}}})
    pg = nieuwe_pagina(ctx, 'a' + taal)
    pg.goto(BASIS + 'index.html')
    try: pg.get_by_text('Later (via Profiel bewerken)' if taal == 'nl' else 'Later (via Edit profile)').click(timeout=3000)
    except Exception: pass
    wacht(pg, "() => !!document.querySelector('.gmw-status [data-meter=leven]')", 15000)
    pg.wait_for_timeout(300)
    return pg


SYM = """() => { const s = document.querySelector('.gmw-stem'), v = document.querySelector('.gmw-veld').getBoundingClientRect()
  const r = s.getBoundingClientRect()
  return { naam: s.dataset.symbool || '', svg: !!s.querySelector('svg'), zichtbaar: !s.hidden && r.width > 20,
    boven: r.top < v.top + v.height * 0.45, binnen: r.left >= v.left && r.right <= v.right + 1,
    beweegt: [...s.querySelectorAll('*')].some(e => getComputedStyle(e).animationName !== 'none') } }"""

with sync_playwright() as p:
    b = browser(p)

    # ── A ──
    pg = open_home(b, {'moe': 80})
    rijen = pg.evaluate("() => [...document.querySelectorAll('.gmw-status .gmw-meter')].map(m => m.dataset.meter)")
    check(rijen == ['blij', 'buik', 'schoon', 'moe', 'leven'], 'A: Blij, Buik, Schoon, Moe, Leven (%s)' % rijen)
    m = pg.evaluate("""() => { const m = document.querySelector('.gmw-status [data-meter=moe]'), v = m.querySelector('.gmw-vul')
      return [m.innerText.trim(), parseFloat(v.style.width), getComputedStyle(v).backgroundImage, v.classList.contains('laag')] }""")
    check(m[0] == 'Moe' and m[1] >= 79 and '124, 58, 237' in m[2] and m[3], 'A: Moe, paars, vol = moe, waarschuwing (%s)' % m)
    check('MOE' in pg.inner_text('.gmw-statusstem').upper(), 'A: op het bord staat MOE')

    # ── B ──
    for mon, naam in [({'moe': 0}, 'blij'), ({'moe': 80}, 'moe'), ({'buik': 10}, ''), ({'schoon': 10}, ''), ({'blij': 10}, ''), ({'blij': 50}, '')]:
        pg = open_home(b, mon)
        s = pg.evaluate(SYM)
        if naam:
            if naam == 'moe': check(pg.evaluate("() => !document.querySelector('.gmw-stem circle') && document.querySelectorAll('.gmw-stem text').length === 3"), 'B: moe: alleen Z\'s')
            check(s['naam'] == naam and s['svg'] and s['zichtbaar'] and s['boven'] and s['binnen'] and s['beweegt'], 'B: %s: het tekeningetje bij zijn hoofd, beweegt (%s)' % (naam, s))
        else:
            check(s['naam'] == '' and not s['zichtbaar'], 'B: %s: geen tekeningetje (%s)' % (mon, s))
        if FOTO and naam: pg.locator('.gmw-veld').first.screenshot(path='/tmp/sym-%s.png' % naam)
    pg = open_home(b, {'moe': 5})
    check(pg.evaluate("() => !document.querySelector('.gmw-status [data-meter=moe] .gmw-vul').classList.contains('laag')"), 'B: uitgerust: geen waarschuwing')

    # ── C ──
    pg = open_home(b, {'moe': 40}, vrij=False)
    check(pg.evaluate(SYM)['naam'] == 'slaapt', 'C: in zijn hok en wat moe: hij slaapt')
    if FOTO: pg.locator('.gmw-veld').first.screenshot(path='/tmp/sym-slaapt.png')

    # ── D ──
    pg = open_home(b, {'moe': 80}, taal='en')
    check(pg.evaluate("() => document.querySelector('.gmw-status [data-meter=moe]').innerText.trim()") == 'Tired', 'D: Engels: Tired')
    b.close()

klaar()
