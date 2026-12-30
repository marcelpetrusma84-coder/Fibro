# proef525 (30 dec 2026, Marcel: "een hele balk met alleen het hamburgermenu, zonde van de ruimte" en "een korte tutorial, die je
# kan wegklikken en weer terughalen, opnieuw of verder waar je gebleven was"): Citera. Op de oude versie mislukt alles.
#  A. geen lege balk meer: de stad begint bovenaan, en het ☰-menu ligt over geen enkele knop (telefoon 360 en 390, liggend, computer)
#  B. de uitleg komt vanzelf bij een nieuwe stad; de goede knop licht op; echt doen = vanzelf de volgende stap
#  C. wegklikken; ook na opnieuw openen weg; ☰ > Verder met de uitleg: verder waar je was, of opnieuw beginnen
#  D. overslaan tot het eind: klaar; ☰ > Uitleg opnieuw doen; de knop verdwijnt uit het menu als het spel stopt
#  E. Engels
# python3 -I proef525.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
venster = lambda q: [f for f in q.frames if 'vendor/isocity' in f.url][-1]
def open_(ctx, keuzes=('begin', 'tijd-n', 'beginnen')):
    q = nieuwe_pagina(ctx, 'citera'); q.add_init_script("window.__stekstadTest = 1"); q.goto(BASIS + 'spel.html?spel=isocity&demo=1')
    wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop'); wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
    for k in keuzes: q.locator('[data-keus=%s]' % k).click()
    f = venster(q); wacht(f, "() => document.querySelector('.sm-onder') && window.__stad && __stad.stand().speed === 1", 20000); q.wait_for_timeout(400)
    return q, f
stap = lambda f: f.evaluate("() => { const k = document.querySelector('.su'); return k && k.dataset.stap }")
wijs = lambda f: f.evaluate("() => [...document.querySelectorAll('.wijs')].map(e => e.dataset.tab || e.dataset.gereed || e.dataset.menu)")
def menu(q):
    q.click('#spelMenuKnop'); q.wait_for_timeout(150); return q.evaluate("() => { const b = document.querySelector('#spelMenuLijst [data-menu=eigen]'); return b && !b.hidden ? b.querySelector('.sm-tekst').textContent : '' }")
ZET = "([soort, wijk, rij, n]) => window.dispatchEvent(new CustomEvent('stekky-stand', { detail: p => ({ ...p, grid: p.grid.map((r, y) => y !== rij ? r : r.map((t, x) => x >= n ? t : { ...t, zone: wijk || t.zone, building: soort ? { ...t.building, type: soort, constructionProgress: 100 } : t.building })) }) }))"

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ──
        for naam, w, h, extra in (('klein', 360, 640, {'has_touch': True, 'user_agent': UA}), ('telefoon', 390, 844, {'has_touch': True, 'user_agent': UA}), ('liggend', 844, 390, {'has_touch': True, 'user_agent': UA}), ('computer', 1280, 720, {})):
            ctx = context(b, w, h, **extra); q, f = open_(ctx)
            check(q.locator('.stk iframe').bounding_box()['y'] == 0, 'A %s: geen lege balk boven de stad' % naam)
            r = q.evaluate("() => { const r = document.getElementById('spelMenuKnop').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] }")
            raak = f.evaluate("""([l, t, r, b]) => [...document.querySelectorAll('button, [role=slider], h1, .sm-boven span')].filter(e => { const o = e.getBoundingClientRect(); return o.width && o.left < r && o.right > l && o.top < b && o.bottom > t }).map(e => e.outerHTML.slice(0, 90))""", r)
            check(not raak, 'A %s: het ☰-menu ligt over geen knop (%s)' % (naam, raak))
            k = f.evaluate("() => { const r = document.querySelector('.su').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top > 40 && r.bottom < innerHeight }"); check(k and stap(f) == 'kijk', 'B %s: de uitleg staat er vanzelf, helemaal in beeld' % naam)
            if naam != 'telefoon': ctx.close(); continue
            # ── B ──
            f.evaluate("() => { const s = __stad.stand(); for (const r of s.grid) for (const t of r) { t.building = { ...t.building, type: 'grass' }; t.zone = 'none' } }")
            q.wait_for_timeout(1000); cdp = ctx.new_cdp_session(q)
            def veeg(x0, y0, x1, y1):
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
                for i in range(1, 13): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * i / 12, 'y': y0 + (y1 - y0) * i / 12}]}); q.wait_for_timeout(25)
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); q.wait_for_timeout(200)
            veeg(200, 400, 120, 330); check(wacht(f, "() => document.querySelector('.su').dataset.stap === 'weg'", 6000), 'B rondkijken: vanzelf naar stap 2')
            check(wijs(f) == ['road'], 'B de knop Weg licht op (%s)' % wijs(f)); f.locator('[data-menu=road]').tap(); q.wait_for_timeout(200); check(wijs(f) == [], 'B gekozen: hij licht niet meer op')
            veeg(110, 330, 260, 420); check(wacht(f, "() => document.querySelector('.su').dataset.stap === 'wonen'", 6000), 'B een weg gesleept: naar stap 3')
            check(wijs(f) == ['bouw'], 'B eerst licht Bouwen op'); f.locator('[data-menu=bouw]').tap(); f.locator('[data-tab=parken]').tap(); q.wait_for_timeout(200)
            check(wijs(f) == ['basis'], 'B op het verkeerde tabblad licht Basis op'); f.locator('[data-tab=basis]').tap(); q.wait_for_timeout(200); check(wijs(f) == ['zone_residential'], 'B en dan Wonen')
            f.evaluate(ZET, [None, 'residential', 20, 2]); q.wait_for_timeout(300); check('2/4' in f.locator('.su').inner_text(), 'B je ziet hoe ver je bent')
            f.evaluate(ZET, [None, 'residential', 20, 4]); check(wacht(f, "() => document.querySelector('.su').dataset.stap === 'stroom'", 6000), 'B huizen: naar stap 4')
            # ── C ──
            check(menu(q) == 'Uitleg verbergen', 'C ☰: Uitleg verbergen'); q.keyboard.press('Escape')
            f.locator('.su-dicht').tap(); q.wait_for_timeout(300); check(stap(f) is None and wijs(f) == [], 'C ✕: de uitleg is weg')
            q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))"); q.wait_for_timeout(500); q.close()
            q, f = open_(ctx, ('verder',)); check(stap(f) is None, 'C ook na opnieuw openen')
            check(menu(q) == 'Verder met de uitleg', 'C ☰: Verder met de uitleg'); q.click('[data-menu=eigen]')
            check('Je was bij stap 4 van 8' in q.locator('.sl-laag').inner_text(), 'C je was bij stap 4'); q.click('[data-keus=uitleg-verder]'); q.wait_for_timeout(400); check(stap(f) == 'stroom', 'C verder waar je was')
            f.locator('.su-dicht').tap(); menu(q); q.click('[data-menu=eigen]'); q.click('[data-keus=uitleg-opnieuw]'); q.wait_for_timeout(400); check(stap(f) == 'kijk', 'C of opnieuw beginnen')
            # ── D ──
            for _ in range(7): f.locator('[data-uitleg-verder]').tap(); q.wait_for_timeout(200)
            check(stap(f) == 'klaar' and 'Je stad leeft' in f.locator('.su').inner_text(), 'D overslaan tot het eind'); f.locator('[data-uitleg-verder]').tap(); q.wait_for_timeout(300)
            check(stap(f) is None and menu(q) == 'Uitleg opnieuw doen', 'D klaar, en ☰: Uitleg opnieuw doen'); q.click('[data-menu=eigen]'); q.wait_for_timeout(400); check(stap(f) == 'kijk', 'D meteen weer bij stap 1')
            q.evaluate("() => __stekstad.stop()"); check(q.evaluate("() => !window.fibroSpelItem"), 'D het spel stopt: de knop is weg uit het menu'); ctx.close()
        # ── E ──
        ctx = context(b, 1280, 720); ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}"); q, f = open_(ctx)
        check('Step 1 of 8' in f.locator('.su').inner_text() and 'Look around' in f.locator('.su').inner_text() and menu(q) == 'Hide the guide', 'E Engels'); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
