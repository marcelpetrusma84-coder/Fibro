# proef489 (24 dec 2026, Marcel): Torenbouw (torenbouw-ui.js op Tower Building in vendor/torenbouw/).
#  A. het spel start via spel.html (demo, zonder account): de plaatjes laden, een startscherm met ▶ Start
#  B. het canvas staat onder het ☰-menu en past op een telefoon van 360 x 640; op een breed scherm hoogstens 2 : 3
#  B. ook als de pagina pas na het starten zijn echte maat krijgt (iPhone), en tijdens het spelen als de maat verandert
#  C. met een kraan die stil hangt (alleen voor de test) valt elke verdieping perfect: tikken, spatie en pijltje omlaag
#     laten de verdieping vallen, de toren groeit en de punten tellen op (25, 75, 150: perfect op een rij geeft meer)
#  D. een tik op ❓ (of het ☰-menu) laat geen verdieping vallen; zolang een laag open is gebeurt er niets
#  E. drie keer mis = game over: "Nieuw record", de punten één keer naar het scorebord, ↻ Opnieuw begint een nieuw spel
#  F. ❓ toont de spelregels met de makers van het origineel; Engels; de makers in de Store
#  G. geen paginafouten
# python3 -I proef489.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.tbw-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
TB = "() => [window.__torenbouw.verdiepingen(), window.__torenbouw.punten()]"
def klaar_om_te_tikken(q):
    # de volgende verdieping hangt aan de kraan en zwaait (de haak is beneden)
    return wacht(q, """() => { const s = window.__torenbouw.spel(); const b = s.getInstance('block_' + s.getVariable('BLOCK_COUNT'))
        return !!b && b.status === 'SWING' && !s.checkTimeMovement('HOOK_DOWN_MOVEMENT') && !s.checkTimeMovement('MOVE_DOWN_MOVEMENT') }""", 8000)
def canvas_tik(q):
    r = q.locator('.tbw-vak canvas').bounding_box()
    q.mouse.click(r['x'] + r['width'] / 2, r['y'] + r['height'] * 0.55)

UID = 'aaaaaaaa-0000-4000-8000-000000000489'
S_ = sessie(UID)
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S_['user'])
    return None

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ── via spel.html
        ctx = context(b, 390, 844, has_touch=True)
        q = nieuwe_pagina(ctx, 'spel')
        q.goto(BASIS + 'spel.html?spel=torenbouw&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => window.__torenbouw && window.__torenbouw.geladen()", 15000), 'A de plaatjes en geluiden zijn geladen')
        check('Torenbouw' in laag(q) and q.locator('.tbw-laag .rij button').text_content().endswith('Start'), 'A startscherm met ▶ Start (%s)' % laag(q))
        check(q.evaluate("() => ['background', 'block', 'hook', 'c1', 'f1', 'heart'].every(n => !!window.__torenbouw.spel().getImg(n))"), 'A de plaatjes van het origineel zijn er')
        ctx.close()

        # ── B ── maat
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'klein')
        start_spel(q, 'torenbouw-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__torenbouw && window.__torenbouw.geladen()", 15000)
        r = q.locator('.tbw-vak canvas').bounding_box()
        check(r['y'] >= 56 and r['x'] >= 0 and r['x'] + r['width'] <= 360 and r['y'] + r['height'] <= 640.5, 'B het canvas staat onder het ☰-menu en past op 360 x 640 (%s)' % r)
        ctx.close()
        ctx = context(b, 1280, 800)
        q = lege_spelpagina(ctx, 'breed')
        start_spel(q, 'torenbouw-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__torenbouw && window.__torenbouw.geladen()", 15000)
        r = q.locator('.tbw-vak canvas').bounding_box()
        check(r['height'] / r['width'] >= 1.49 and abs((r['x'] + r['width'] / 2) - 640) < 2, 'B op een breed scherm: 2 : 3 in het midden (%s)' % r)
        ctx.close()
        # iPhone (24 dec 2026): bij het starten is de pagina soms nog maar een klein stukje hoog; daarna krijgt hij zijn
        # echte maat. Het veld moet dan groot worden (niet een klein blokje onderin), en ook bij draaien meegaan.
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'iphone')
        q.evaluate("() => { const i = document.getElementById('spelInhoud'); i.style.height = '160px'; i.style.position = 'relative' }")
        start_spel(q, 'torenbouw-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__torenbouw && window.__torenbouw.geladen()", 15000)
        q.evaluate("() => { document.getElementById('spelInhoud').style.height = '844px' }")
        check(wacht(q, "() => document.querySelector('.tbw-vak canvas').getBoundingClientRect().height > 700", 3000), 'B iPhone: de pagina wordt pas later groot, het veld groeit mee (%s)' % q.locator('.tbw-vak canvas').bounding_box())
        q.wait_for_timeout(500)   # het veld wordt nog één keer opnieuw opgebouwd; precies dan is er even geen canvas (30 dec 2026)
        r = q.locator('.tbw-vak canvas').bounding_box()
        check(r['y'] >= 56 and r['width'] >= 380, 'B iPhone: het veld vult het scherm onder het ☰-menu (%s)' % r)
        q.locator('.tbw-laag .rij button').click()
        q.wait_for_timeout(300)
        q.evaluate("() => { document.getElementById('spelInhoud').style.height = '600px' }")
        check(wacht(q, "() => document.querySelector('.tbw-vak canvas').getBoundingClientRect().height < 560", 3000) and q.evaluate("() => window.__torenbouw.spel().getVariable('GAME_START_NOW')"), 'B tijdens het spelen kleiner: het veld past zich aan, het spel gaat door (%s)' % q.locator('.tbw-vak canvas').bounding_box())
        ctx.close()

        # ── C, D, E ── met een kraan die stil hangt
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'stil')
        start_spel(q, 'torenbouw-ui.js', {'solo': 'record:60', 'torenTest': {'stil': True}})
        wacht(q, "() => window.__torenbouw && window.__torenbouw.geladen()", 15000)
        canvas_tik(q)
        check(q.evaluate(TB) == [0, 0] and laag(q) != '', 'D een tik terwijl het startscherm er staat: niets')
        q.locator('.tbw-laag .rij button').click()
        check(klaar_om_te_tikken(q), 'C de eerste verdieping hangt aan de kraan')
        canvas_tik(q)
        check(wacht(q, "() => window.__torenbouw.verdiepingen() === 1", 6000) and q.evaluate(TB)[1] == 25, 'C tikken: de eerste verdieping staat, 25 punten (%s)' % q.evaluate(TB))
        check(klaar_om_te_tikken(q), 'C de tweede verdieping hangt aan de kraan')
        q.keyboard.press('Space')
        check(wacht(q, "() => window.__torenbouw.verdiepingen() === 2", 6000) and q.evaluate(TB)[1] == 75, 'C spatie: perfect, 25 + 50 = 75 punten (%s)' % q.evaluate(TB))
        check(klaar_om_te_tikken(q), 'C de derde verdieping hangt aan de kraan')
        q.click('.tbw-hulp')
        q.wait_for_timeout(1500)
        check(q.evaluate(TB)[0] == 2 and 'Spelregels' in laag(q), 'D een tik op ❓ laat geen verdieping vallen')
        q.keyboard.press('Escape')
        check(laag(q) == '', 'D Esc: terug naar het spel')
        q.keyboard.press('ArrowDown')
        check(wacht(q, "() => window.__torenbouw.verdiepingen() === 3", 6000) and q.evaluate(TB)[1] == 150, 'C pijltje omlaag: nog een keer perfect, 150 punten (%s)' % q.evaluate(TB))
        # E: drie keer mis (zoals het spel dat telt)
        q.evaluate("async () => { const { addFailedCount } = await import('./vendor/torenbouw/spel/utils.js?v=1'); const s = window.__torenbouw.spel(); addFailedCount(s); addFailedCount(s); addFailedCount(s) }")
        check(wacht(q, "() => window.__torenbouw.voorbij()", 3000), 'E drie keer mis: het spel is voorbij')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.tbw-laag')).display !== 'none'", 4000) and 'Nieuw record: 150' in laag(q) and '3 verdiepingen' in laag(q), 'E %s' % laag(q))
        check(q.evaluate("() => window.__scores") == [150], 'E de punten één keer naar het scorebord (%s)' % q.evaluate("() => window.__scores"))
        q.locator('.tbw-laag .rij button').click()
        check(klaar_om_te_tikken(q) and q.evaluate(TB) == [0, 0] and not q.evaluate("() => window.__torenbouw.voorbij()") and laag(q) == '', 'E ↻ Opnieuw: een nieuw spel, zonder laag ervoor')
        check(q.evaluate("() => window.__scores") == [150], 'E en niet nog een keer naar het scorebord')
        q.click('.tbw-hulp')
        check('BMQB' in laag(q) and 'iamkun' in laag(q), 'F ❓ toont de spelregels met de makers van het origineel')
        ctx.close()

        # ── F ── Engels en de Store
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=torenbouw&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => window.__torenbouw && window.__torenbouw.geladen()", 15000)
        check('Tower Building' in laag(q) and 'Build the tallest tower' in laag(q), 'F Engels: %s' % laag(q)[:60])
        check(q.evaluate("() => window.__torenbouw.spel().getVariable('GAME_USER_OPTION').tekstVerdieping") == 'floor', 'F Engels: floor')
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=torenbouw] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=torenbouw] .item-bron'); return [e.textContent, e.querySelector('a').href] }")
        check('Gebaseerd op Tower Building van BMQB (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/iamkun/tower_game', 'F Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
