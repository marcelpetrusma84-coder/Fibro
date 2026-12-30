# proef500 (25 dec 2026, Marcel): HexGL 🏁 racen met de groep. Twee telefoons en een computer (zetel 3) op één
# groepskanaal (een BroadcastChannel, zoals groepkaartspel.js het spel start: spelers + mijnZetel).
#  A. zetel 1 (Marcel) kiest de race en ziet dat de computer meerijdt; zetel 2 (Tijn) wacht
#  B. Marcel kiest de sprint: als iedereen de baan geladen heeft, beginnen ze tegelijk, met 3 schepen.
#     Marcel rijdt het computerschip; bij Tijn is het een schip dat volgt wat Marcel stuurt
#  C. elk schip begint op een eigen strook (niet op elkaar)
#  D. het computerschip van Marcel rijdt bij Tijn mee in beeld, op de plek waar het bij Marcel echt is
#  E. een raket van Tijn op het computerschip: die komt aan bij Marcel (hij rijdt het)
#  F. finish: Marcel is binnen, de computer krijgt een (geschatte) tijd die ook bij Tijn aankomt; daarna de uitslag
#     met alle drie de namen, bij allebei dezelfde winnaar
#  G. wie halverwege naar het menu gaat, telt als kapot (de anderen wachten niet op hem)
#  H. HexGL staat bij de spellen voor de groep (studio-spellen: max 6)
# Op de oude versie (alleen met een vriend) mislukt alles.
# python3 -I proef500.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")

SPELERS = [{'naam': 'Marcel', 'id': 'a'}, {'naam': 'Tijn', 'id': 'b'}, {'naam': 'Computer 1', 'computer': True}]
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 480, 270, has_touch=True)
        q1 = lege_spelpagina(ctx, 'marcel'); q2 = lege_spelpagina(ctx, 'tijn')
        start_spel(q1, 'hexgl-ui.js', {'kanaal': [1, 'hx500'], 'spelers': SPELERS, 'mijnZetel': 1, 'groepId': 'g'})
        start_spel(q2, 'hexgl-ui.js', {'kanaal': [2, 'hx500'], 'spelers': SPELERS, 'mijnZetel': 2, 'groepId': 'g'})
        # ── A ──
        check(wacht(q1, "() => window.__hexgl && window.__hexgl.samen().groep", 10000) and keuzes(q1) == ['sprint', 'grandprix', 'instellingen', 'regels']
              and 'Racen met de groep' in laag(q1) and 'De computer rijdt mee op de lege plek' in laag(q1), 'A Marcel kiest de race (%s)' % laag(q1).replace('\n', ' / '))
        check(wacht(q2, "() => window.__hexgl && window.__hexgl.samen().vriendGezien", 15000) and 'Wachten tot Marcel een race kiest' in laag(q2) and 'sprint' not in keuzes(q2), 'A Tijn wacht (%s)' % laag(q2))
        check(wacht(q1, "() => window.__hexgl.klaar()", 90000) and wacht(q2, "() => window.__hexgl.klaar()", 90000), 'A allebei de baan geladen')
        # ── B ──
        q1.locator('.hx-laag button[data-keus=sprint]').click(); hexgp_door(q1)
        check(wacht(q1, "() => window.__hexgl.toestand() === 'race'", 15000) and wacht(q2, "() => window.__hexgl.toestand() === 'race'", 15000), 'B allebei racen')
        st = [q.evaluate("() => { const r = window.__hexgl.race(); return [window.__hexgl.rondes(), r.schepen.length, r.schepen.filter(s => s.vriend).map(s => s.naam).sort(), r.schepen.filter(s => !s.ik && !s.vriend).map(s => s.id + ':' + s.naam)] }") for q in (q1, q2)]
        check(st[0] == [1, 3, ['Tijn'], ['z3:Computer 1']] and st[1] == [1, 3, ['Computer 1', 'Marcel'], []], 'B 1 ronde, 3 schepen, Marcel rijdt de computer: %s' % st)
        check(q1.evaluate("() => document.querySelector('.hx-plaats').textContent").endswith('/3'), 'B de plaats is van de 3')
        # ── C ──
        x = [q.evaluate("() => window.__hexgl.hexGL().components.shipControls.dummy.position.x") for q in (q1, q2)]
        check(abs(x[0] - x[1]) > 15, 'C eigen stroken: x %.0f en %.0f' % tuple(x))
        # ── D ──
        q1.evaluate("() => { const h = window.__hexgl.hexGL(); h.versnel = 3; window.__hexgl.race().automaat(true) }")
        check(wacht(q1, "() => window.__hexgl.hexGL().components.shipControls.active", 20000), 'D Go!')
        q1.wait_for_timeout(5000)
        echt = q1.evaluate("() => { const c = window.__hexgl.race().schepen.find(s => s.id === 'z3'), p = c.ctrl.dummy.position; return [p.x, p.z, c.index] }")
        gezien = q2.evaluate("() => { const v = window.__hexgl.race().schepen.find(s => s.id === 'z3'); return [v.mesh.visible, v.mesh.position.x, v.mesh.position.z, v.index] }")
        d = ((echt[0] - gezien[1]) ** 2 + (echt[1] - gezien[2]) ** 2) ** 0.5
        check(gezien[0] and d < 1000 and echt[2] > 10 and abs(echt[2] - gezien[3]) < 25, 'D het computerschip rijdt bij Tijn mee (%.0f eenheden ernaast, punt %d / %d)' % (d, echt[2], gezien[3]))
        # ── E ──
        q1.evaluate("() => { window.__hexgl.hexGL().versnel = 1; window.__hexgl.race().automaat(false) }")
        q1.evaluate("() => { const r = window.__hexgl.race(), o = r.ontvang; window.__ontvangen = []; r.ontvang = m => { window.__ontvangen.push(m); return o(m) } }")
        # geen eigen schild of power-up op het computerschip (anders kan de raket niets doen)
        schild = q1.evaluate("() => { const c = window.__hexgl.race().schepen.find(s => s.id === 'z3'); c.effect = {}; c.item = null; c.ctrl.shield = 1; return c.ctrl.shield }")
        # op een trage computer (GitHub) kan een raket missen: dan schiet hij opnieuw (30 dec 2026). Aankomen en het schild moeten nog steeds.
        for _ in range(5):
            q2.evaluate("""() => { const r = window.__hexgl.race(), c = r.schepen.find(s => s.id === 'z3'), ik = r.schepen[0]
                r.geefItem('raket'); ik.index = (c.index + 801) % 802; ik.ronde = c.ronde; r.gebruik() }""")
            raak = wacht(q1, "() => window.__ontvangen.some(m => m.t === 'raak' && m.naar === 'z3')", 8000)
            if raak: break
        check(raak, 'E de raket van Tijn op het computerschip komt aan bij Marcel')
        wacht(q1, "() => window.__hexgl.race().schepen.find(s => s.id === 'z3').ctrl.shield < 0.99", 3000)
        nu = q1.evaluate("() => window.__hexgl.race().schepen.find(s => s.id === 'z3').ctrl.shield")
        check(nu < schild, 'E het computerschip is geraakt (schild %.2f -> %.2f)' % (schild, nu))
        # ── F ──
        q1.evaluate("() => window.__hexgl.einde(50000, true, 1)")
        check('Wachten op de anderen' in laag(q1) and 'Tijn' in laag(q1), 'F Marcel is binnen en wacht op Tijn (%s)' % laag(q1).replace('\n', ' / '))
        check(wacht(q2, "() => window.__hexgl.race().schepen.find(s => s.id === 'z3').binnen > 0", 5000), 'F de tijd van de computer komt aan bij Tijn')
        q2.evaluate("() => window.__hexgl.einde(56000, true, 1)")
        check(wacht(q1, "() => document.querySelector('.hx-laag h2').textContent.includes('Jij wint')", 5000), 'F Marcel: Jij wint! (%s)' % laag(q1))
        wacht(q2, "() => document.querySelector('.hx-laag h2').textContent.includes('Marcel wint')", 10000)
        t2 = laag(q2)
        check('Marcel wint' in t2 and '0:50,00' in t2 and '0:56,00' in t2 and 'Computer 1' in t2, 'F Tijn: Marcel wint, met de tijden (%s)' % t2.replace('\n', ' / '))
        # ── G ──
        q2.locator('.hx-laag button[data-keus=nogeens]').click()
        check(wacht(q1, "() => window.__hexgl.toestand() === 'race'", 15000) and wacht(q2, "() => window.__hexgl.toestand() === 'race'", 15000), 'G nog een keer: allebei racen weer')
        q2.evaluate("() => window.__hexgl.naarMenu()")
        check(wacht(q1, "() => window.__hexgl.race().schepen.find(s => s.id === 'z2').kapot", 5000), 'G Tijn gaat naar het menu: bij Marcel is zijn schip kapot')
        ctx.close()
        # ── H ──
        globaal = open(os.path.join(MAP, 'studio-spellen.js'), encoding='utf-8').read()
        regel = globaal[globaal.index('"id":"hexgl"'):globaal.index('"id":"hexgl"') + 3000]
        check('"max":6' in regel and '"vriend":true' in regel, 'H studio-spellen: HexGL met de groep (max 6)')
        gk = open(os.path.join(MAP, 'groepkaartspel.js'), encoding='utf-8').read()
        check("s.soort === 'arcade'" in gk, 'H groepkaartspel: ook arcadespellen')
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
