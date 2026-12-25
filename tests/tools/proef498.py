# proef498 (25 dec 2026, Marcel): HexGL 🏁, de 3D-race (hexgl-ui.js, hexgl.js en vendor/hexgl/).
#  A. via spel.html: het startscherm van Stekky (Sprint, Grand Prix, Instellingen, Spelregels); de baan laadt erachter
#  B. liggend op een telefoon: Sprint → aftellen en racen; gas (pijltje omhoog) maakt je schip snel, de klok loopt
#  C. duimen: rechts neerhouden = gas, links opzij schuiven = sturen (de zeshoek licht op)
#  D. pauze via het ☰-menu (fibro-spel-pauze): de klok van de race staat stil, en loopt daarna weer; Esc = eigen
#     pauze met Verder, Opnieuw en Menu
#  E. finish: tijd en punten (50 seconden voor 1 ronde = 10.000), één keer naar het scorebord, nieuw record; kapot:
#     geen punten; ↻ Nog een keer en de Grand Prix
#  F. instellingen: kwaliteit en klasse blijven bewaard, de baan wordt opnieuw klaargezet
#  G. spelregels met de makers; dicht = de race stopt; Engels; de makers in de Store
# Op de oude versie (zonder HexGL) mislukt alles.
# python3 -I proef498.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
KLOK = "() => { const g = window.__hexgl.hexGL().gameplay; return g ? g.timer.time.elapsed : -1 }"
SNELHEID = "() => window.__hexgl.hexGL().components.shipControls.speed"
PIJL = """([soort, x, id]) => document.querySelector('.hx-buhne').dispatchEvent(new PointerEvent(soort, { pointerType: 'touch', pointerId: id, clientX: x, clientY: 200, bubbles: true }))"""
PIJL_W = """([soort, x, id]) => window.dispatchEvent(new PointerEvent(soort, { pointerType: 'touch', pointerId: id, clientX: x, clientY: 200, bubbles: true }))"""

UID = 'aaaaaaaa-0000-4000-8000-000000000498'
S_ = sessie(UID)
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S_['user'])
    return None

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ── via spel.html
        ctx = context(b, 844, 390, has_touch=True)
        q = nieuwe_pagina(ctx, 'spel')
        q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!window.__hexgl", 10000), 'A spel.html start HexGL')
        check(keuzes(q) == ['sprint', 'grandprix', 'instellingen', 'regels'] and 'HexGL' in laag(q), 'A het startscherm: %s' % keuzes(q))
        check(wacht(q, "() => window.__hexgl.klaar()", 60000), 'A de baan is geladen (achter het startscherm)')
        ctx.close()

        # ── B t/m F ── op een liggende telefoon
        ctx = context(b, 844, 390, has_touch=True)
        q = lege_spelpagina(ctx, 'race')
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:100'})
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 60000), 'B geladen')
        q.locator('.hx-laag button[data-keus=sprint]').click()
        check(q.evaluate("() => window.__hexgl.toestand()") == 'race' and laag(q) == '', 'B Sprint: de race begint meteen (geen laadscherm)')
        check(wacht(q, "() => window.__hexgl.hexGL().gameplay && window.__hexgl.hexGL().components.shipControls.active", 15000), 'B na het aftellen (3, 2, 1, Go!) mag je rijden')
        q.keyboard.down('ArrowUp'); q.wait_for_timeout(2500)
        v = q.evaluate(SNELHEID); q.keyboard.up('ArrowUp')
        check(v > 1 and q.evaluate(KLOK) > 2000, 'B gas: het schip gaat vooruit (snelheid %.2f), de klok loopt' % v)
        check(q.evaluate("() => document.querySelectorAll('.hx-main canvas, .hx-overlay canvas').length") == 2, 'B het 3D-beeld en de meters')
        # ── C ── duimen
        q.evaluate(PIJL, ['pointerdown', 700, 11])
        check(q.evaluate("() => bkcore.touch.gas") and q.evaluate("() => document.querySelector('.hx-gas').classList.contains('on')"), 'C rechts neerhouden = gas')
        q.evaluate(PIJL, ['pointerdown', 120, 12]); q.evaluate(PIJL_W, ['pointermove', 160, 12])
        st = q.evaluate("() => [bkcore.touch.steer, document.querySelector('.hx-stuur').classList.contains('on')]")
        check(st[0] > 0.5 and st[1], 'C links opzij = sturen (%s)' % st)
        q.evaluate(PIJL_W, ['pointerup', 160, 12]); q.evaluate(PIJL_W, ['pointerup', 700, 11])
        check(q.evaluate("() => !bkcore.touch.gas && bkcore.touch.steer === 0"), 'C loslaten')
        q.wait_for_timeout(400)
        check(q.evaluate("() => getComputedStyle(document.querySelector('.hx-gas')).opacity") == '1', 'C de zeshoeken staan in beeld als je met je vinger speelt')
        # ── D ── pauze
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))")
        t1 = q.evaluate(KLOK); q.wait_for_timeout(1200); t2 = q.evaluate(KLOK)
        check(q.evaluate("() => window.__hexgl.pauze().hexgl") and abs(t2 - t1) < 50, 'D ☰ pauze: de klok staat stil (%d → %d)' % (t1, t2))
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))")
        q.wait_for_timeout(800)
        check(q.evaluate(KLOK) > t2 + 300 and not q.evaluate("() => window.__hexgl.pauze().hexgl"), 'D Verder: de klok loopt weer')
        q.keyboard.press('Escape')
        check('Pauze' in laag(q) and keuzes(q) == ['verder', 'opnieuw', 'menu'], 'D Esc: eigen pauze (%s)' % keuzes(q))
        q.locator('.hx-laag button[data-keus=verder]').click()
        check(laag(q) == '' and not q.evaluate("() => window.__hexgl.pauze().hexgl"), 'D Verder')
        # ── E ── finish
        q.evaluate("() => window.__hexgl.einde(50000, true, 1)")
        check(('Gefinisht' in laag(q) or 'Nieuw record' in laag(q)) and 'Tijd 0:50,00' in laag(q) and '10.000 punten' in laag(q), 'E finish: %s' % laag(q))
        check(q.evaluate("() => window.__scores") == [10000], 'E de punten één keer naar het scorebord (%s)' % q.evaluate("() => window.__scores"))
        check(keuzes(q) == ['nogeens', 'wissel', 'menu'], 'E knoppen: %s' % keuzes(q))
        q.locator('.hx-laag button[data-keus=nogeens]').click()
        check(q.evaluate("() => window.__hexgl.toestand()") == 'race' and laag(q) == '', 'E ↻ Nog een keer')
        q.evaluate("() => window.__hexgl.einde(0, false, 1)")
        check('Schip kapot' in laag(q) and q.evaluate("() => window.__scores.length") == 1, 'E kapot: geen punten (%s)' % laag(q))
        q.locator('.hx-laag button[data-keus=wissel]').click()
        check(q.evaluate("() => [window.__hexgl.toestand(), window.__hexgl.rondes(), window.__hexgl.hexGL().gameplay.maxLaps]") == ['race', 3, 3], 'E de Grand Prix: 3 rondes')
        q.evaluate("() => window.__hexgl.einde(120000, true, 3)")
        check('12.500 punten' in laag(q), 'E Grand Prix in 2 minuten = 12.500 punten (%s)' % laag(q))
        q.locator('.hx-laag button[data-keus=menu]').click()
        check(keuzes(q) == ['sprint', 'grandprix', 'instellingen', 'regels'] and 'Record 100' in laag(q), 'E Menu: het startscherm met je record (%s)' % laag(q))
        # ── F ── instellingen
        q.locator('.hx-laag button[data-keus=instellingen]').click()
        oud = q.evaluate("() => window.__hexgl.instellingen()")
        q.locator('.hx-laag button[data-keus=klasse]').click(); q.locator('.hx-laag button[data-keus=kwaliteit]').click()
        nieuw = q.evaluate("() => window.__hexgl.instellingen()")
        check(nieuw['klasse'] == 1 - oud['klasse'] and nieuw['kwaliteit'] == (oud['kwaliteit'] + 1) % 4 and 'Snel' in q.locator('.hx-laag button[data-keus=klasse]').text_content(), 'F klasse en kwaliteit veranderd (%s → %s)' % (oud, nieuw))
        bewaard = q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_instellingen'))")
        check(bewaard['klasse'] == nieuw['klasse'] and bewaard['kwaliteit'] == nieuw['kwaliteit'], 'F bewaard (%s)' % bewaard)
        check(wacht(q, "() => !window.__hexgl.klaar()", 3000) and wacht(q, "() => window.__hexgl.klaar()", 60000), 'F de baan wordt opnieuw klaargezet in de nieuwe kwaliteit')
        check(q.evaluate("() => window.__hexgl.hexGL().quality") == nieuw['kwaliteit'], 'F met de nieuwe kwaliteit')
        q.locator('.hx-laag button[data-keus=terug]').click()
        # ── G ── spelregels, dicht
        q.locator('.hx-laag button[data-keus=regels]').click()
        check('Thibaut Despoulain' in laag(q) and 'Marat Arguinbaev' in laag(q) and 'Charnel' in laag(q) and 'Nobiax' in laag(q), 'G spelregels met de makers')
        q.locator('.hx-laag button[data-keus=terug]').click()
        q.locator('.hx-laag button[data-keus=sprint]').click()
        check(q.evaluate("() => window.__hexgl.toestand()") == 'race', 'G nog een race')
        q.evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }")
        check(wacht(q, "() => !window.__hexgl.hexGL().active", 3000), 'G spel dicht: de race stopt')
        ctx.close()

        ctx = context(b, 844, 390, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__hexgl", 10000)
        check('Sprint · 1 lap' in q.locator('.hx-laag button[data-keus=sprint]').text_content() and 'Race your hovering ship' in laag(q), 'G Engels: %s' % laag(q)[:60])
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=hexgl] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=hexgl] .item-bron'); return e && [e.textContent, e.querySelector('a').href] }")
        check(bron and 'Gebaseerd op HexGL van Thibaut Despoulain en Marat Arguinbaev (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/marginsystems/HexGL', 'G Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
