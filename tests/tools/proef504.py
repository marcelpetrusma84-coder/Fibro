# proef504 (25 dec 2026, Marcel): HexGL 🏁 omploffen en terug op de baan, en de spelsoorten.
#  A. gewone race: schild op = omploffen (vuurbal, "Opgeblazen!"), even stil, dan terug op de baan met een vol schild;
#     de race gaat door. Van de baan vallen: ook terug
#  B. tegen de computer: een computerschip ploft om en komt ook terug (niet meer kapot)
#  C. 🎮 Spelsoorten op het startscherm: Uitschakelrace, Overleven, Tegen de klok, Kampioenschap
#  D. Overleven: jouw schild op = het einde ("… rondes overleefd", record); de computer komt wel terug
#  E. Uitschakelrace: heeft de eerste een ronde af, dan valt de laatste af; ben jij de laatste: eruit; blijf je over: gewonnen
#  F. Tegen de klok: de klok in beeld, checkpoints geven tijd, op = einde, record
#  G. Kampioenschap: 4 races, punten per plaats, de stand, kampioen
#  H. Engels
# Op de oude versie (kapot = einde, geen spelsoorten) mislukt alles.
# python3 -I proef504.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
def knop(q, k):
    hexgp_meer(q, k); q.locator('.hx-laag button[data-keus=%s]' % k).click()
def race(q):
    return wacht(q, "() => window.__hexgl.toestand() === 'race'", 8000)
def go(q):
    return wacht(q, "() => window.__hexgl.hexGL().components.shipControls.active", 20000)
IK = "window.__hexgl.hexGL().components.shipControls"

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 480, 270, has_touch=True)
        q = lege_spelpagina(ctx, 'a')
        q.evaluate("() => localStorage.removeItem('fibro_hexgl_modi')")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000), 'de baan is geladen')
        # ── A ──
        knop(q, 'sprint'); hexgp_door(q); race(q); check(go(q), 'A Go!')
        q.keyboard.down('ArrowUp'); q.wait_for_timeout(1500)
        q.evaluate("() => { %s.shield = 0 }" % IK)
        check(wacht(q, "() => window.__hexgl.herstart().bezig(%s)" % IK, 2000), 'A schild op: omploffen')
        st = q.evaluate("() => [%s.mesh.visible, %s.destroyed, %s.active, document.querySelector('.hx-melding').textContent, window.__hexgl.toestand()]" % (IK, IK, IK))
        check(st == [False, False, False, '💥 Opgeblazen!', 'race'], 'A stil, onzichtbaar, niet kapot, de race gaat door (%s)' % st)
        check(wacht(q, "() => !window.__hexgl.herstart().bezig(%s) && %s.active" % (IK, IK), 4000), 'A na een tijdje weer op de baan')
        st = q.evaluate("() => { const c = %s; return [c.mesh.visible, c.shield, c.destroyed] }" % IK)
        check(st == [True, 1, False], 'A zichtbaar, schild vol (%s)' % st)
        q.wait_for_timeout(1500)
        check(q.evaluate("() => %s.speed" % IK) > 0.5 and q.evaluate("() => window.__hexgl.toestand()") == 'race', 'A je rijdt weer verder')
        q.evaluate("() => %s.fall()" % IK)
        check(wacht(q, "() => window.__hexgl.herstart().bezig(%s)" % IK, 3000) and wacht(q, "() => !window.__hexgl.herstart().bezig(%s) && %s.active && !%s.falling" % (IK, IK, IK), 5000), 'A van de baan gevallen: ook terug')
        check(q.evaluate("() => [window.__hexgl.toestand(), %s.destroyed]" % IK) == ['race', False], 'A de race gaat door')
        q.keyboard.up('ArrowUp')
        # ── B ──
        q.evaluate("() => window.__hexgl.naarMenu()")
        knop(q, 'computer'); knop(q, 'normaal'); knop(q, 'aantal-1'); hexgp_door(q); race(q); go(q)
        q.wait_for_timeout(1500)
        q.evaluate("() => { window.__hexgl.race().schepen.find(s => !s.ik).ctrl.shield = 0 }")
        check(wacht(q, "() => { const s = window.__hexgl.race().schepen.find(s => !s.ik); return window.__hexgl.herstart().bezig(s.ctrl) }", 3000), 'B het computerschip ploft om')
        check(wacht(q, "() => { const s = window.__hexgl.race().schepen.find(s => !s.ik); return !window.__hexgl.herstart().bezig(s.ctrl) && s.ctrl.active && !s.kapot && s.ctrl.shield === 1 && s.mesh.visible }", 5000), 'B en komt terug (niet kapot)')
        # ── C ──
        q.evaluate("() => window.__hexgl.naarMenu()")
        hexgp_meer(q, 'modi')   # 29 dec 2026: achter Meer races
        check('modi' in keuzes(q), 'C 🎮 bij Meer races')
        knop(q, 'modi')
        check(keuzes(q) == ['uitschakel', 'overleven', 'klok', 'kampioen', 'terug'], 'C de spelsoorten: %s' % keuzes(q))
        # ── D ──
        knop(q, 'overleven'); knop(q, 'normaal'); hexgp_door(q); race(q); go(q)
        check(q.evaluate("() => [window.__hexgl.spelsoort(), window.__hexgl.computer().aantal, window.__hexgl.hexGL().maxLaps]") == ['overleven', 5, 99], 'D Overleven: 5 tegenstanders, zonder einde')
        q.evaluate("() => { window.__hexgl.race().schepen.find(s => !s.ik).ctrl.shield = 0 }")
        check(wacht(q, "() => window.__hexgl.race().schepen.some(s => !s.ik && window.__hexgl.herstart().bezig(s.ctrl))", 3000), 'D de computer komt wel terug')
        q.keyboard.down('ArrowUp'); q.wait_for_timeout(2500); q.keyboard.up('ArrowUp')
        q.evaluate("() => { %s.shield = 0 }" % IK)
        check(wacht(q, "() => window.__hexgl.toestand() === 'einde'", 10000), 'D jouw schild op: het einde')
        check('rondes overleefd' in laag(q) and 'Nieuw record' in laag(q) and q.evaluate("() => window.__hexgl.modi().overleven") > 0, 'D %s' % laag(q).replace('\n', ' / '))
        # ── E ──
        knop(q, 'menu'); knop(q, 'modi'); knop(q, 'uitschakel'); knop(q, 'normaal'); hexgp_door(q); race(q); go(q)
        check(q.evaluate("() => [window.__hexgl.spelsoort(), window.__hexgl.hexGL().maxLaps]") == ['uitschakel', 5], 'E Uitschakelrace: 5 rondes')
        # de eerste (een computerschip) heeft een ronde af: de laatste valt af
        q.evaluate("() => { const r = window.__hexgl.race(), s = r.schepen; s.find(x => x.id === 'c0').ronde = 1; s.find(x => x.id === 'c1').ronde = -3 }")
        check(wacht(q, "() => window.__hexgl.race().schepen.find(x => x.id === 'c1').uit === 6", 3000), 'E de laatste (c1) is eruit, als 6e')
        check(q.evaluate("() => { const c = window.__hexgl.race().schepen.find(x => x.id === 'c1'); return [c.mesh.visible, c.ctrl.active] }") == [False, False] and 'is eruit' in q.evaluate("() => document.querySelector('.hx-melding').textContent"), 'E weg van de baan, met een melding')
        # nu ben jij de laatste
        q.evaluate("() => { const s = window.__hexgl.race().schepen; s.find(x => x.ik).ronde = -9; s.find(x => x.id === 'c0').ronde = 2 }")
        check(wacht(q, "() => window.__hexgl.toestand() === 'einde'", 10000) and 'Eruit: 5e plaats' in laag(q), 'E jij bent eruit: %s' % laag(q).replace('\n', ' / '))
        knop(q, 'nogeens'); race(q); go(q)
        for k in range(1, 6):
            q.evaluate("k => { const s = window.__hexgl.race().schepen; for (const x of s) x.ronde = x.ik ? k : -9 }", k)
            q.wait_for_timeout(400)
        check(wacht(q, "() => window.__hexgl.toestand() === 'einde'", 10000) and 'Jij bent de laatste die over is' in laag(q) and q.evaluate("() => window.__hexgl.modi().uitschakel.normaal") == 1, 'E gewonnen: %s' % laag(q).replace('\n', ' / '))
        # ── F ──
        knop(q, 'menu'); knop(q, 'modi'); knop(q, 'klok'); hexgp_door(q); race(q)
        wacht(q, "() => document.querySelector('.hx-klok').textContent !== ''", 3000)
        check(q.evaluate("() => [window.__hexgl.spelsoort(), getComputedStyle(document.querySelector('.hx-klok')).display, document.querySelector('.hx-klok').textContent]") == ['klok', 'block', '22,1'], 'F de klok in beeld: 22,1')
        go(q)
        q.evaluate("() => { %s.active = false }" % IK)
        for i in range(0, 200, 20):
            q.evaluate("i => import('./hexgl-baan.js').then(B => { const c = %s, p = B.LIJN[i]; c.dummy.position.set(p[0], p[1], p[2]) })" % IK, i)
            q.wait_for_timeout(250)
        k = q.evaluate("() => window.__hexgl.klokRace().checkpoints()")
        check(k == 2 and q.evaluate("() => window.__hexgl.klokRace().bonus()") == 14800, 'F 2 checkpoints, 2 × 7,4 s erbij (%s)' % k)
        q.evaluate("() => { const t = window.__hexgl.hexGL().gameplay.timer; t.time.start -= 60000 }")
        check(wacht(q, "() => window.__hexgl.toestand() === 'einde'", 8000) and '2 checkpoints' in laag(q) and 'Nieuw record' in laag(q) and q.evaluate("() => window.__hexgl.modi().klok") == 2, 'F de tijd is op: %s' % laag(q).replace('\n', ' / '))
        # ── G ──
        knop(q, 'menu'); knop(q, 'modi'); knop(q, 'kampioen'); knop(q, 'normaal'); hexgp_door(q); race(q)
        check(q.evaluate("() => [window.__hexgl.rondes(), window.__hexgl.computer().aantal, window.__hexgl.kampioen().race]") == [1, 5, 1], 'G 1 ronde, 5 tegenstanders, race 1')
        for r in range(1, 5):
            race(q)
            q.evaluate("() => { for (const s of window.__hexgl.race().schepen) if (!s.ik) s.kapot = true }")
            q.evaluate("() => window.__hexgl.einde(70000, true, 1)")
            t = laag(q)
            if r == 1: check('Race 1 van 4: 1e' in t and '1. Jij  10 punten' in t, 'G na race 1: %s' % t.replace('\n', ' / '))
            if r < 4: knop(q, 'volgende')
        t = laag(q)
        check('Jij bent kampioen' in t and '1. Jij  40 punten' in t and q.evaluate("() => window.__hexgl.modi().kampioen.normaal") == 1, 'G kampioen: %s' % t.replace('\n', ' / '))
        check(q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_modi')).kampioen.normaal") == 1, 'G bewaard')
        q.close()
        # ── H ──
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__hexgl && document.querySelector('.hx-laag button[data-keus=meer]')", 10000)
        knop(q, 'modi')
        check('Game modes' in laag(q) and 'Elimination' in q.locator('.hx-laag button[data-keus=uitschakel]').text_content() and 'Champion: 1×' in q.locator('.hx-laag button[data-keus=kampioen]').text_content(), 'H Engels: %s' % laag(q))
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
