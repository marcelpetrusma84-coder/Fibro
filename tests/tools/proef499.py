# proef499 (25 dec 2026, Marcel): HexGL 🏁 samen met een vriend. Twee telefoons op één spelkanaal (een BroadcastChannel,
# zoals in de chat), met spelnet.js.
#  A. allebei het samen-scherm: speler 1 kiest de race, speler 2 wacht ("Wachten tot Marcel een race kiest")
#  B. speler 1 kiest de sprint: als allebei de baan geladen hebben, beginnen ze tegelijk (1 ronde, 2 schepen)
#  C. het schip van de vriend rijdt mee in beeld: het volgt waar zijn schip echt is
#  D. power-ups tussen de telefoons: storing van speler 1 komt aan bij speler 2, een mijn van speler 2 ligt ook bij
#     speler 1 op de baan, een raket die raakt geeft "Geraakt!" bij de ander
#  E. pauze via ☰ zet de race samen niet stil (de klok van de ander loopt door)
#  F. finish: wie eerst binnen is, ziet "Wachten op …"; daarna allebei de uitslag: wie wint en de tijden
#  G. ↻ Nog een keer (van speler 2): speler 1 kiest dezelfde race opnieuw en ze racen weer samen
#  H. HexGL staat in de chat bij de spellen met een vriend
#  I. (2 jan 2027) komt de vriend erbij terwijl speler 1 een baan kiest of de spelregels leest, dan blijft dat scherm staan
#     (eerst sprong het terug naar het begin; daardoor mislukte ook B soms)
# Op de oude versie (HexGL alleen) mislukt alles.
# python3 -I proef499.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 480, 270, has_touch=True)
        q1 = lege_spelpagina(ctx, 'speler1'); q2 = lege_spelpagina(ctx, 'speler2')
        start_spel(q1, 'hexgl-ui.js', {'kanaal': [1, 'hx499'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
        start_spel(q2, 'hexgl-ui.js', {'kanaal': [2, 'hx499'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
        # ── A ──
        check(wacht(q1, "() => window.__hexgl && window.__hexgl.samen().samen", 40000) and keuzes(q1) == ['sprint', 'grandprix', 'instellingen', 'regels'] and 'Samen racen met Tijn' in laag(q1), 'A speler 1 kiest de race (%s)' % keuzes(q1))
        check(wacht(q2, "() => window.__hexgl && window.__hexgl.samen().vriendGezien", 40000) and 'Wachten tot Marcel een race kiest' in laag(q2) and 'sprint' not in keuzes(q2), 'A speler 2 wacht (%s)' % laag(q2))
        check(wacht(q1, "() => window.__hexgl.klaar()", 90000) and wacht(q2, "() => window.__hexgl.klaar()", 90000), 'A allebei de baan geladen')
        # ── B ──
        q1.locator('.hx-laag button[data-keus=sprint]').click(); hexgp_door(q1)
        check(wacht(q1, "() => window.__hexgl.toestand() === 'race'", 15000) and wacht(q2, "() => window.__hexgl.toestand() === 'race'", 15000), 'B allebei racen')
        st = [q.evaluate("() => [window.__hexgl.rondes(), window.__hexgl.race().schepen.length, window.__hexgl.race().schepen.filter(s => s.vriend).map(s => s.naam)]") for q in (q1, q2)]
        check(st[0] == [1, 2, ['Tijn']] and st[1] == [1, 2, ['Marcel']], 'B 1 ronde, 2 schepen: %s' % st)
        # ── C ──
        q1.evaluate("() => { const h = window.__hexgl.hexGL(); h.versnel = 3; window.__hexgl.race().automaat(true) }")
        check(wacht(q1, "() => window.__hexgl.hexGL().components.shipControls.active", 20000), 'C Go!')
        wacht(q1, "() => window.__hexgl.race().schepen[0].index > 12", 40000); q1.wait_for_timeout(500)   # 2 jan 2027: tot hij echt een stuk gereden heeft, geen vaste tijd
        echt = q1.evaluate("() => { const p = window.__hexgl.hexGL().components.shipControls.dummy.position; return [p.x, p.z, window.__hexgl.race().schepen[0].index] }")
        gezien = q2.evaluate("() => { const v = window.__hexgl.race().schepen.find(s => s.vriend); return [v.mesh.visible, v.mesh.position.x, v.mesh.position.z, v.index] }")
        d = ((echt[0] - gezien[1]) ** 2 + (echt[1] - gezien[2]) ** 2) ** 0.5
        check(gezien[0] and d < 1000 and echt[2] > 10 and abs(echt[2] - gezien[3]) < 25, 'C het schip van Marcel rijdt mee bij Tijn (%.0f eenheden ernaast, punt %d / %d)' % (d, echt[2], gezien[3]))
        # ── D ──
        # 2 jan 2027: alle meldingen onthouden; op een drukke computer kwam er soms meteen "Geraakt!" overheen en zag de proef "Storing!" niet
        q2.evaluate("() => { window.__meldingen = []; new MutationObserver(l => l.forEach(r => r.addedNodes.forEach(n => window.__meldingen.push(n.textContent)))).observe(document.querySelector('.hx-melding'), { childList: true }) }")
        q2.evaluate("() => { window.__hexgl.race().geefItem('mijn'); window.__hexgl.race().gebruik() }")
        check(wacht(q1, "() => window.__hexgl.race().projectielen().mijnen >= 1", 5000), 'D de mijn van Tijn ligt ook bij Marcel op de baan')
        q1.evaluate("() => { window.__hexgl.hexGL().versnel = 1; window.__hexgl.race().automaat(false); const s = window.__hexgl.race().schepen[0]; s.ctrl.speed = 0 }")
        # storing: ver weg werkt hij niet, dus zet speler 2 vlak bij speler 1
        q2.evaluate("() => { const r = window.__hexgl.race(); r.ontvang({ t: 's', x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, d: 1, i: 0, r: 0 }) }")
        q1.evaluate("""() => { const r = window.__hexgl.race(), v = r.schepen.find(s => s.vriend), ik = r.schepen[0]; v.index = ik.index; v.ronde = ik.ronde; r.geefItem('storing'); r.gebruik() }""")
        check(wacht(q2, "() => window.__meldingen.some(m => m.includes('Storing'))", 10000), 'D de storing van Marcel komt aan bij Tijn')
        q1.evaluate("() => window.__hexgl.race().ontvang({ t: 'raak', door: 'raket' })")
        check('Geraakt' in q1.locator('.hx-melding').text_content(), 'D een raket die raakt: "Geraakt!"')
        # ── E ──
        q2.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))")
        check(not q2.evaluate("() => window.__hexgl.pauze().hexgl"), 'E ☰ pauze: de race samen loopt door')
        q2.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))")
        # ── F ──
        q1.evaluate("() => window.__hexgl.einde(50000, true, 1)")
        check('Wachten op Tijn' in laag(q1) and 'nog onderweg' in laag(q1), 'F Marcel is eerst binnen en wacht (%s)' % laag(q1))
        q2.evaluate("() => window.__hexgl.einde(56000, true, 1)")
        check(wacht(q1, "() => document.querySelector('.hx-laag h2').textContent.includes('Jij wint')", 5000), 'F Marcel: Jij wint! (%s)' % laag(q1))
        wacht(q2, "() => document.querySelector('.hx-laag h2').textContent.includes('Marcel wint')", 10000)
        t2 = laag(q2)
        check('Marcel wint' in t2 and '0:50,00' in t2 and '0:56,00' in t2, 'F Tijn: Marcel wint, met de tijden (%s)' % t2.replace('\n', ' / '))
        check(keuzes(q2) == ['nogeens', 'menu'], 'F knoppen: %s' % keuzes(q2))
        # ── G ──
        q2.locator('.hx-laag button[data-keus=nogeens]').click()
        check(wacht(q1, "() => window.__hexgl.toestand() === 'race'", 15000) and wacht(q2, "() => window.__hexgl.toestand() === 'race'", 15000), 'G nog een keer: allebei racen weer')
        check(q2.evaluate("() => window.__hexgl.race().schepen.length") == 2 and q1.evaluate("() => window.__hexgl.rondes()") == 1, 'G dezelfde race')
        ctx.close()
        # ── I ──
        for scherm, zie in (('baan', '.hx-laag [data-keus=baan-stad]'), ('regels', '.hx-laag')):
            ctx = context(b, 480, 270, has_touch=True); q1 = lege_spelpagina(ctx, 'vroeg'); q2 = lege_spelpagina(ctx, 'laat')
            start_spel(q1, 'hexgl-ui.js', {'kanaal': [1, 'hx499i'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
            wacht(q1, "() => window.__hexgl && window.__hexgl.klaar() && !!document.querySelector('.hx-laag [data-keus=sprint]')", 90000)
            if scherm == 'baan':
                q1.locator('.hx-laag button[data-keus=sprint]').click(); q1.locator('[data-keus=hangar-kies]').click()
            else: q1.locator('.hx-laag button[data-keus=regels]').click()
            voor = laag(q1); eerst = not q1.evaluate("() => window.__hexgl.samen().vriendGezien")
            start_spel(q2, 'hexgl-ui.js', {'kanaal': [2, 'hx499i'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
            check(eerst and wacht(q1, "() => window.__hexgl.samen().vriendGezien", 20000), 'I %s: de vriend komt er later bij' % scherm)
            check(voor and laag(q1) == voor and q1.locator(zie).count() == 1, 'I %s: het scherm blijft staan (%s)' % (scherm, laag(q1)[:60].replace('\n', ' / ')))
            ctx.close()
        # ── H ──
        globaal = open(os.path.join(MAP, 'studio-spellen.js'), encoding='utf-8').read()
        check('"id":"hexgl"' in globaal and '"vriend":true' in globaal[globaal.index('"id":"hexgl"'):globaal.index('"id":"hexgl"') + 2000], 'H studio-spellen: HexGL met een vriend')
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
