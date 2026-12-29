# proef501 (25 dec 2026, Marcel): HexGL 🏁 tegen een spookschip.
#  A. op het startscherm 👻 Tegen een spookschip; zonder rit: uitleg hoe je er een krijgt (alleen de baan en Terug)
#  B. een sprint rijden: je rit wordt opgenomen; na de finish "Je nieuwe spookschip: deze rit" en hij is bewaard
#  C. 👻 je eigen beste sprint kiezen: het spook staat bij de start, rijdt na Go! waar jij toen reed, met 👻 erboven
#  D. sneller dan je spook: "… sneller dan je eigen spook!" en de nieuwe rit wordt je spookschip; langzamer: niet
#  E. samen met een vriend in de chat: jullie krijgen elkaars beste rit (ook een lange Grand Prix, in stukjes)
#  F. daarna staat het spookschip van de vriend in de lijst, en racen ertegen kan (zijn klasse telt)
#  G. Engels
# Op de oude versie (zonder spookschip) mislukt alles.
# python3 -I proef501.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.hx-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def keuzes(q):
    return q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus)")
def knop(q, k):
    hexgp_meer(q, k); q.locator('.hx-laag button[data-keus=%s]' % k).click()

# een nagemaakte rit: rechtdoor vanaf de start (n punten), ms lang
MAAK = """([n, ms, rondes, klasse]) => import('./hexgl.js').then(H => { const p = []
    for (let i = 0; i < n; i++) p.push([-2268 + (i % 7), 386, -886 + i * 4, 0, 0, 0, 1])
    return H.pakSpook({ rondes, klasse, ms, punten: p }) })"""

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 480, 270, has_touch=True)
        q = lege_spelpagina(ctx, 'solo')
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        # ── A ──
        check(wacht(q, "() => window.__hexgl", 10000) and keuzes(q) == ['snel', 'computer', 'dag', 'meer', 'instellingen', 'regels'], 'A het startscherm (%s)' % keuzes(q))
        knop(q, 'spook')
        check('nog geen spookschip' in laag(q) and 'samen met een vriend' in laag(q) and keuzes(q) == ['baan', 'terug'], 'A zonder rit: uitleg (%s)' % laag(q).replace('\n', ' / '))
        knop(q, 'terug')
        check(wacht(q, "() => window.__hexgl.klaar()", 90000), 'A de baan is geladen')
        # ── B ──
        knop(q, 'sprint'); hexgp_door(q)
        check(wacht(q, "() => window.__hexgl.hexGL().components.shipControls.active", 20000), 'B Go!')
        q.keyboard.down('ArrowUp'); q.wait_for_timeout(4000); q.keyboard.up('ArrowUp')
        n = q.evaluate("() => window.__hexgl.opnemer().aantal()")
        check(n >= 20, 'B je rit wordt opgenomen (%d punten)' % n)
        q.evaluate("() => window.__hexgl.einde(60000, true, 1)")
        check('Je nieuwe spookschip: deze rit' in laag(q), 'B na de finish: %s' % laag(q).replace('\n', ' / '))
        bewaard = q.evaluate("() => { const x = JSON.parse(localStorage.getItem('fibro_hexgl_spook')); return x && x.eigen && x.eigen['1'] ? x.eigen['1'].split(';').slice(0, 4).join(';') : null }")
        check(bewaard == 's1;1;0;60000', 'B bewaard: %s' % bewaard)
        # ── C ──
        knop(q, 'menu'); knop(q, 'spook')
        check(keuzes(q) == ['baan', 'eigen-1', 'terug'] and '1:00,00' in q.locator('.hx-laag button[data-keus=eigen-1]').text_content(), 'C de lijst: %s' % keuzes(q))
        knop(q, 'eigen-1'); hexgp_door(q)
        check(wacht(q, "() => window.__hexgl.toestand() === 'race' && window.__hexgl.spookSchip()", 5000), 'C racen tegen je eigen spook')
        start = q.evaluate("() => { const s = window.__hexgl.spookSchip(), p = window.__hexgl.hexGL().components.shipControls.dummy.position; return [s.mesh.visible, Math.round(s.mesh.position.distanceTo(p)), s.mesh.children.length] }")
        check(start[0] and start[1] < 20 and start[2] >= 1, 'C het spook staat bij de start, met een bordje (%s)' % start)
        check(wacht(q, "() => window.__hexgl.hexGL().components.shipControls.active", 20000), 'C Go!')
        q.wait_for_timeout(2500)
        ver = q.evaluate("""() => { const s = window.__hexgl.spookSchip(), t = window.__hexgl.H.spookOp(s.spook, window.__hexgl.hexGL().gameplay.timer.time.elapsed)
            return [s.mesh.visible, Math.round(Math.hypot(s.mesh.position.x - t[0], s.mesh.position.z - t[2])), Math.round(Math.hypot(s.mesh.position.x - s.spook.punten[0][0], s.mesh.position.z - s.spook.punten[0][2]))] }""")
        check(ver[0] and ver[1] < 150 and ver[2] > 50, 'C het spook rijdt waar jij toen reed (%s)' % ver)
        # ── D ──
        q.evaluate("() => window.__hexgl.einde(55000, true, 1)")
        t = laag(q)
        check('5,00 s sneller dan je eigen spook' in t and 'Je nieuwe spookschip' in t, 'D sneller: %s' % t.replace('\n', ' / '))
        check(q.evaluate("() => window.__hexgl.spoken().eigen['1'].split(';')[3]") == '55000', 'D de snellere rit is nu je spook')
        knop(q, 'menu'); knop(q, 'spook'); knop(q, 'eigen-1'); hexgp_door(q)
        wacht(q, "() => window.__hexgl.toestand() === 'race'", 5000)
        q.evaluate("() => window.__hexgl.einde(58000, true, 1)")
        t = laag(q)
        check('3,00 s langzamer dan je eigen spook' in t and 'Je nieuwe spookschip' not in t and q.evaluate("() => window.__hexgl.spoken().eigen['1'].split(';')[3]") == '55000', 'D langzamer: %s' % t.replace('\n', ' / '))
        q.close()
        # ── E ──
        q1 = lege_spelpagina(ctx, 'marcel'); q2 = lege_spelpagina(ctx, 'tijn')
        sprint = q1.evaluate(MAAK, [400, 41000, 1, 1]); gp = q1.evaluate(MAAK, [1500, 150000, 3, 1])
        check(len(gp) > 12000, 'E de Grand Prix is groot (%d tekens: in stukjes)' % len(gp))
        # (één browser = één localStorage: Tijn begint eerst, zonder ritten; daarna krijgt Marcel de zijne)
        q2.evaluate("() => localStorage.removeItem('fibro_hexgl_spook')")
        start_spel(q2, 'hexgl-ui.js', {'kanaal': [2, 'hx501'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
        q1.evaluate("([a, b]) => localStorage.setItem('fibro_hexgl_spook', JSON.stringify({ eigen: { 1: a, 3: b }, vrienden: {} }))", [sprint, gp])
        start_spel(q1, 'hexgl-ui.js', {'kanaal': [1, 'hx501'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
        check(wacht(q2, "() => { const v = window.__hexgl.spoken().vrienden.Marcel; return v && v['1'] && v['3'] }", 30000), 'E Tijn krijgt de sprint en de Grand Prix van Marcel')
        check(q2.evaluate("([a, b]) => { const v = window.__hexgl.spoken().vrienden.Marcel; return v['1'] === a && v['3'] === b }", [sprint, gp]), 'E precies dezelfde ritten')
        check(q1.evaluate("() => Object.keys(window.__hexgl.spoken().vrienden).length") == 0, 'E Tijn heeft nog geen rit, dus Marcel krijgt niets')
        q1.close(); q2.close()
        q1 = None
        nu = lege_spelpagina(ctx, 'opslag')   # wat Tijn bewaarde (alleen zijn telefoon schreef)
        check(nu.evaluate("() => { const x = JSON.parse(localStorage.getItem('fibro_hexgl_spook')); return Boolean(x && x.vrienden.Marcel && !x.eigen['1']) }"), 'E bewaard bij Tijn')
        nu.close()
        # ── F ──
        q = lege_spelpagina(ctx, 'tijn2')
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__hexgl", 10000); knop(q, 'spook')
        lijst = q.evaluate("() => [...document.querySelectorAll('.hx-laag .rij button')].map(b => b.dataset.keus + ':' + b.textContent)")
        check(len(lijst) == 4 and 'Marcel' in lijst[1] and '0:41,00' in lijst[1] and 'Grand Prix' in lijst[2], 'F het spook van Marcel in de lijst (%s)' % lijst)
        check(wacht(q, "() => window.__hexgl.klaar()", 90000), 'F geladen')
        knop(q, 'vriend-1'); hexgp_door(q)
        check(wacht(q, "() => window.__hexgl.toestand() === 'race' && window.__hexgl.spookSchip()", 5000), 'F racen tegen het spook van Marcel')
        check(q.evaluate("() => [window.__hexgl.hexGL().difficulty, window.__hexgl.instellingen().klasse]") == [1, 0], 'F zijn klasse (Snel) telt, je eigen instelling blijft')
        q.evaluate("() => window.__hexgl.einde(45000, true, 1)")
        check('4,00 s langzamer dan het spook van Marcel' in laag(q), 'F de uitslag: %s' % laag(q).replace('\n', ' / '))
        q.close()
        # ── G ──
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=hexgl&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__hexgl && document.querySelector('.hx-laag button[data-keus=meer]')", 10000); hexgp_meer(q)
        check('Against a ghost ship' in q.locator('.hx-laag button[data-keus=spook]').text_content(), 'G Engels: Against a ghost ship')
        knop(q, 'spook')
        check("Marcel" in q.locator('.hx-laag').text_content() and 'Race an earlier run' in laag(q), 'G Engels: %s' % laag(q))
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
