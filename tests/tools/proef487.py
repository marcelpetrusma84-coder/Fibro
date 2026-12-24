# proef487 (24 dec 2026, Marcel): Parity (parity-ui.js, parity.js, parity-levels.js).
#  A. het spel start via spel.html (demo, zonder account): eerst de uitleg (3 schermen), dan level 1 met 9 vakjes
#  B. op een telefoon van 360 px past het bord; de knoppen zijn groot genoeg
#  C. vegen, tikken op een vakje ernaast en de pijltjes verplaatsen de keuze; het vakje krijgt er 1 bij; schuin tikken
#     en tegen de rand lopen doet niets
#  D. level 1 uitspelen: "Level 1 gehaald", het level gaat naar het scorebord, Volgend level = level 2
#  E. je voortgang blijft bewaard (weg en terug = level 2); Levels: 1 en 2 te kiezen, 3 nog niet
#  F. level 51: eerst de uitleg over zwart en wit; op een zwart vakje gaat er 1 af
#  G. ↻ zet het level terug; ❓ toont de spelregels met de maker van het origineel; Engels
#  H. in de Store: de maker en de licentie
#  I. geen paginafouten
# python3 -I proef487.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

GETALLEN = "() => window.__parity.spel().getallen"
PLEK = "() => { const s = window.__parity.spel(); return [s.x, s.y] }"
def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.par-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def knop(q, tekst):
    q.locator('.par-laag .rij button', has_text=tekst).click()
def veeg(q, dx, dy):
    r = q.locator('.par-bord').bounding_box()
    x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
    q.mouse.move(x, y); q.mouse.down(); q.mouse.move(x + dx / 2, y + dy / 2); q.mouse.move(x + dx, y + dy); q.mouse.up()
def cel(q, x, y):
    q.click('.par-cel[data-x="%d"][data-y="%d"]' % (x, y))

UID = 'aaaaaaaa-0000-4000-8000-000000000487'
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
        q.goto(BASIS + 'spel.html?spel=parity&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!document.querySelector('.par-bord')", 10000), 'A Parity start via spel.html')
        check('Zo speel je' in laag(q), 'A eerst de uitleg: %s' % laag(q)[:60])
        knop(q, 'Verder'); knop(q, 'Verder')
        check('er 1 bij' in laag(q), 'A derde scherm van de uitleg')
        knop(q, 'Begrepen')
        check(laag(q) == '' and q.evaluate("() => document.querySelectorAll('.par-cel').length") == 9, 'A level 1 met 9 vakjes')
        check(q.locator('.par-level').text_content() == 'Level 1/100', 'A Level 1/100')
        ctx.close()

        # ── B, C, D, E ── op een kleine telefoon, met een nagemaakte solo
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'parity')
        q.evaluate("() => { localStorage.removeItem('fibro_parity'); localStorage.setItem('fibro_parity_uitleg', '[1]') }")
        start_spel(q, 'parity-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__parity", 5000)
        r = q.locator('.par-bord').bounding_box()
        check(r['x'] >= 0 and r['x'] + r['width'] <= 360 and r['y'] + r['height'] <= 640 and r['width'] >= 260, 'B het bord past op 360 x 640 (%s)' % r)
        check(all(q.locator(s).bounding_box()['height'] >= 44 for s in ['.par-kies', '.par-hulp', '.par-opnieuw']), 'B de knoppen zijn groot genoeg')
        check(laag(q) == '', 'B de uitleg is al gezien: meteen spelen')
        # level 1: [1,0,0 / 1,1,0 / 1,1,0], begin linksboven
        check(q.evaluate(PLEK) == [0, 0], 'C begin linksboven')
        q.keyboard.press('ArrowLeft')
        check(q.evaluate(PLEK) == [0, 0] and q.evaluate("() => window.__parity.spel().stappen") == 0, 'C tegen de rand: niets')
        cel(q, 1, 1)
        check(q.evaluate(PLEK) == [0, 0], 'C schuin tikken: niets')
        veeg(q, 150, 0)
        check(q.evaluate(PLEK) == [1, 0] and q.evaluate(GETALLEN)[1] == 1, 'C vegen naar rechts: het vakje krijgt er 1 bij')
        check(q.evaluate("() => document.querySelector('.par-cel.gekozen').dataset.x") == '1', 'C de keuze staat op het goede vakje')
        cel(q, 2, 0)
        check(q.evaluate(PLEK) == [2, 0] and q.evaluate(GETALLEN)[2] == 1, 'C tikken op een vakje ernaast')
        q.keyboard.press('ArrowDown')
        check(q.evaluate(PLEK) == [2, 1] and q.evaluate(GETALLEN)[5] == 1, 'C pijltje omlaag')
        check(q.locator('.par-stappen').text_content() == 'Stappen 3', 'C Stappen 3')
        q.keyboard.press('s')
        check(q.evaluate("() => window.__parity.spel().getallen.every(g => g === 1)"), 'D alle negen gelijk')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.par-laag')).display !== 'none'", 2000) and 'Level 1 gehaald' in laag(q), 'D %s' % laag(q))
        check(q.evaluate("() => window.__scores") == [1], 'D level 1 naar het scorebord')
        q.keyboard.press('ArrowRight')
        check(q.evaluate("() => window.__parity.spel().nummer") == 1, 'D zolang de melding er staat, gebeurt er niets')
        knop(q, 'Volgend level')
        check(q.locator('.par-level').text_content() == 'Level 2/100', 'D Volgend level = level 2')
        # E: bewaard
        q.evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }")
        start_spel(q, 'parity-ui.js', {'solo': 'record:1'})
        wacht(q, "() => document.querySelectorAll('.par-cel').length === 9", 3000)
        check(q.evaluate("() => window.__parity.spel().nummer") == 2, 'E weg en terug: verder bij level 2')
        q.click('.par-kies')
        check(q.evaluate("() => [...document.querySelectorAll('.par-levels button')].slice(0, 3).map(b => b.disabled)") == [False, False, True], 'E Levels: 1 en 2 te kiezen, 3 nog niet')
        q.locator('.par-levels button').first.click()
        check(q.evaluate("() => window.__parity.spel().nummer") == 1 and laag(q) == '', 'E level 1 nog een keer spelen')
        # het scorebord krijgt een al gehaald level niet nog een keer (de nagemaakte solo begon opnieuw: leeg)
        for k in ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown']: q.keyboard.press(k)
        q.wait_for_timeout(700)
        check(q.evaluate("() => window.__scores") == [], 'E een level opnieuw halen telt niet nog een keer (%s)' % q.evaluate("() => window.__scores"))
        ctx.close()

        # ── F, G ── level 51 (zwart en wit), ↻ en de regels
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'parity51')
        q.evaluate("() => { localStorage.setItem('fibro_parity', JSON.stringify({ gehaald: 50 })); localStorage.setItem('fibro_parity_uitleg', '[1]') }")
        start_spel(q, 'parity-ui.js', {'solo': 'record:50'})
        wacht(q, "() => !!window.__parity", 5000)
        check(q.evaluate("() => window.__parity.spel().nummer") == 51 and 'Zwart en wit' in laag(q), 'F level 51 begint met de uitleg over zwart en wit')
        knop(q, 'Verder'); knop(q, 'Daar gaan we')
        check(q.evaluate("() => document.querySelectorAll('.par-cel.zwart').length") == 4, 'F vier zwarte vakjes')
        # [0,3,0 / 3,-2,3 / 0,2,0], begin rechtsonder; links = (1,2), zwart, 2 → 1
        q.keyboard.press('ArrowLeft')
        check(q.evaluate(GETALLEN)[7] == 1, 'F op een zwart vakje gaat er 1 af')
        q.click('.par-opnieuw')
        check(q.evaluate(GETALLEN)[7] == 2 and q.evaluate(PLEK) == [2, 2] and q.evaluate("() => window.__parity.spel().stappen") == 0, 'G ↻ zet het level terug')
        q.click('.par-hulp')
        check('Abe Fehr' in laag(q) and 'zwarte vakjes' in laag(q), 'G ❓ toont de spelregels met de maker van het origineel')
        q.keyboard.press('Escape')
        check(laag(q) == '', 'G Esc sluit de regels')
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'parity-en')
        q.goto(BASIS + 'spel.html?spel=parity&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__parity", 8000)
        check('How to play' in laag(q) and 'numbers puzzle' in laag(q), 'G Engels: de uitleg (%s)' % laag(q)[:60])
        for t in ['Continue', 'Continue', 'Got it']: knop(q, t)
        q.click('.par-hulp')
        check('Swipe' in laag(q) and 'Abe Fehr' in laag(q), 'G Engels: de spelregels')
        ctx.close()

        # ── H ── de Store
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=parity] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=parity] .item-bron'); return [e.textContent, e.querySelector('a').href] }")
        check('Gebaseerd op Parity van Abe Fehr (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/abejfehr/parity', 'H Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
