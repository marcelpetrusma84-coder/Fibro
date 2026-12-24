# proef486 (24 dec 2026, Marcel): 2048 (tegels2048-ui.js en tegels2048.js).
#  A. het spel start via spel.html (demo, zonder account): 16 vakjes en 2 tegels
#  B. op een telefoon van 360 px past het bord helemaal; knoppen ❓ en ↻ zijn groot genoeg
#  C. vegen met je vinger schuift de tegels; de pijltjes en W/A/S/D ook
#  D. samenvoegen geeft punten (+ erbij te zien)
#  E. 2048 halen: "Je hebt 2048 gehaald!", Doorspelen werkt
#  F. geen zetten meer: het spel is voorbij, de score gaat naar het scorebord (één keer), ↻ Nieuw spel
#  G. je potje blijft bewaard: weg en terug = verder spelen
#  H. ❓ toont de spelregels (met de naam van de maker van het origineel), in het Engels ook
#  J. in de Stekky Store staat bij 2048 de maker en de licentie, met een link naar de broncode (ook in het Engels)
#  I. geen paginafouten
# python3 -I proef486.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

SPEL = "() => window.__tegels2048.spel()"
RIJEN = "() => { const s = window.__tegels2048.spel(); return [0,1,2,3].map(y => [0,1,2,3].map(x => s.bord[x][y] ? s.bord[x][y].waarde : 0)) }"
def bord(q, rijen, punten=0):
    b = [[rijen[y][x] for y in range(4)] for x in range(4)]
    q.evaluate("([b, p]) => window.__tegels2048.zet({ bord: b, punten: p })", [b, punten])
def veeg(q, dx, dy):
    r = q.locator('.t48-bord').bounding_box()
    x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
    q.mouse.move(x, y); q.mouse.down(); q.mouse.move(x + dx / 2, y + dy / 2); q.mouse.move(x + dx, y + dy); q.mouse.up()
def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.t48-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")

UID = 'aaaaaaaa-0000-4000-8000-000000000486'
S_ = sessie(UID)
def supabase(route, u, body):
    if '/auth/v1/user' in u: return route.fulfill(status=200, json=S_['user'])
    return None
def store(b, taal):
    ctx = context(b, 390, 844, has_touch=True)
    nep_supabase(ctx, supabase)
    inloggen(ctx, S_, taal=taal)
    pg = nieuwe_pagina(ctx, 'store-' + taal)
    pg.goto(BASIS + 'store.html')
    wacht(pg, "() => !!document.querySelector('.item[data-id=tegels2048]')", 15000)
    return ctx, pg
BRON = "() => { const e = document.querySelector('.item[data-id=tegels2048] .item-bron'); const a = e && e.querySelector('a'); return e ? [e.textContent, a && a.href, a && a.target, a && a.rel] : null }"

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── A ── via spel.html, zoals in de app
        ctx = context(b, 390, 844, has_touch=True)
        q = nieuwe_pagina(ctx, 'spel')
        q.goto(BASIS + 'spel.html?spel=tegels2048&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!document.querySelector('.t48-bord')", 10000), 'A 2048 start via spel.html')
        check(q.evaluate("() => document.querySelectorAll('.t48-cel').length") == 16, 'A 16 vakjes')
        check(wacht(q, "() => document.querySelectorAll('.t48-tegel').length === 2", 3000), 'A 2 tegels om te beginnen')
        ctx.close()

        # ── B, C, D, E, F ── op een kleine telefoon, met een nagemaakte solo (record 50)
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, '2048')
        q.evaluate("() => localStorage.removeItem('fibro_2048_potje')")
        start_spel(q, 'tegels2048-ui.js', {'solo': 'record:50'})
        wacht(q, "() => !!window.__tegels2048", 5000)
        r = q.locator('.t48-bord').bounding_box()
        check(r['x'] >= 0 and r['x'] + r['width'] <= 360 and r['y'] + r['height'] <= 640 and r['width'] >= 280, 'B het bord past op 360 x 640 (%s)' % r)
        knop = q.locator('.t48-opnieuw').bounding_box()
        check(knop['width'] >= 44 and knop['height'] >= 44, 'B ↻ is groot genoeg')
        check(q.locator('.t48-record').text_content() == '50', 'B het record staat erboven')

        bord(q, [[0, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])
        veeg(q, -150, 0)
        check(q.evaluate(RIJEN)[0][0] == 2, 'C vegen naar links schuift de tegel naar links')
        check(q.evaluate("() => window.__tegels2048.spel().zetten") == 1, 'C één zet, er kwam een tegel bij')
        bord(q, [[0, 0, 0, 0], [0, 0, 0, 0], [0, 2, 0, 0], [0, 0, 0, 0]])
        q.keyboard.press('ArrowUp')
        check(q.evaluate(RIJEN)[0][1] == 2, 'C pijltje omhoog')
        bord(q, [[0, 0, 0, 0], [0, 0, 0, 0], [0, 2, 0, 0], [0, 0, 0, 0]])
        q.keyboard.press('d')
        check(q.evaluate(RIJEN)[2][3] == 2, 'C D = naar rechts')
        bord(q, [[0, 0, 0, 0], [0, 0, 0, 0], [0, 2, 0, 0], [0, 0, 0, 0]])
        veeg(q, 0, 150)
        check(q.evaluate(RIJEN)[3][1] == 2, 'C vegen omlaag')

        bord(q, [[4, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])
        q.keyboard.press('ArrowLeft')
        check(q.evaluate(RIJEN)[0][0] == 8 and q.evaluate("() => window.__tegels2048.spel().punten") == 8, 'D 4 en 4 worden 8, 8 punten')
        check(q.locator('.t48-score').text_content() == '8', 'D de score staat erboven')
        check(q.evaluate("() => !!document.querySelector('.t48-erbij')"), 'D +8 vliegt omhoog')
        q.wait_for_timeout(300)
        check(q.evaluate("() => document.querySelectorAll('.t48-tegel').length") == 2, 'D na de animatie: alleen de 8 en de nieuwe tegel')

        bord(q, [[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 100)
        q.keyboard.press('ArrowLeft')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.t48-laag')).display !== 'none'", 2000) and 'Je hebt 2048 gehaald' in laag(q), 'E gewonnen: %s' % laag(q))
        q.keyboard.press('ArrowRight')
        check(q.evaluate(RIJEN)[0][0] == 2048, 'E zolang de melding er staat, schuift er niets')
        q.locator('.t48-laag button', has_text='Doorspelen').click()
        check(laag(q) == '', 'E Doorspelen: de melding is weg')
        z = q.evaluate("() => window.__tegels2048.spel().zetten")
        q.keyboard.press('ArrowDown')
        check(q.evaluate("() => window.__tegels2048.spel().zetten") == z + 1, 'E na Doorspelen kun je weer schuiven')

        bord(q, [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [2, 4, 0, 8]], 120)
        q.evaluate("() => { Math.__echt = Math.random; Math.random = () => 0.99 }")   # de nieuwe tegel wordt een 4 → vast
        q.keyboard.press('ArrowRight')
        q.evaluate("() => { Math.random = Math.__echt }")
        check(q.evaluate("() => window.__tegels2048.spel().over"), 'F geen zetten meer: het spel is voorbij')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.t48-laag')).display !== 'none'", 2000), 'F de melding staat er: %s' % laag(q))
        check('Nieuw record' in laag(q) and 'Hoogste tegel' in laag(q), 'F nieuw record (120 > 50) en de hoogste tegel')
        check(q.evaluate("() => window.__scores") == [120], 'F de score ging één keer naar het scorebord (%s)' % q.evaluate("() => window.__scores"))
        check(q.evaluate("() => localStorage.getItem('fibro_2048_potje')") is None, 'F een afgelopen potje wordt niet bewaard')
        q.locator('.t48-laag button').first.click()
        check(laag(q) == '' and q.evaluate("() => window.__tegels2048.spel().punten") == 0 and q.evaluate("() => document.querySelectorAll('.t48-tegel').length") == 2, 'F ↻ Nieuw spel: leeg bord met 2 tegels')
        check(q.evaluate("() => window.__scores") == [120], 'F en niet nog een keer naar het scorebord')

        # ── G ── bewaren en verder spelen
        bord(q, [[0, 8, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 40)
        q.keyboard.press('ArrowLeft')
        voor = q.evaluate(RIJEN)
        q.evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }")
        start_spel(q, 'tegels2048-ui.js', {'solo': 'record:50'})
        wacht(q, "() => document.querySelectorAll('.t48-tegel').length > 0", 3000)
        check(q.evaluate(RIJEN) == voor and q.evaluate("() => window.__tegels2048.spel().punten") == 40, 'G weg en terug: hetzelfde bord en dezelfde punten')
        # ↻ midden in een potje vraagt eerst
        q.click('.t48-opnieuw')
        check('Begin je opnieuw' in laag(q), 'G ↻ midden in een potje vraagt het eerst')
        q.locator('.t48-laag button', has_text='Nee').click()
        check(q.evaluate(RIJEN) == voor, 'G Nee: het potje blijft')

        # ── H ── de spelregels, ook in het Engels
        q.click('.t48-hulp')
        check('Gabriele Cirulli' in laag(q) and 'Veeg' in laag(q), 'H ❓ toont de spelregels met de maker van het origineel')
        q.keyboard.press('Escape')
        check(laag(q) == '', 'H Esc sluit de regels')
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, '2048-en')
        q.goto(BASIS + 'spel.html?spel=tegels2048&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__tegels2048", 8000)
        q.click('.t48-hulp')
        check('Swipe' in laag(q) and 'Gabriele Cirulli' in laag(q), 'H Engels: %s' % laag(q)[:80])
        check(q.locator('.t48-vak small').first.text_content() == 'Score' and q.locator('.t48-vak small').nth(1).text_content() == 'Best', 'H Engels: Score en Best')
        ctx.close()

        # ── J ── de Store
        ctx, pg = store(b, 'nl')
        bron = pg.evaluate(BRON)
        check(bron is not None and 'Gebaseerd op 2048 van Gabriele Cirulli (MIT-licentie).' in bron[0], 'J Store: de maker en de licentie (%s)' % bron)
        check(bron is not None and bron[1] == 'https://github.com/gabrielecirulli/2048' and bron[2] == '_blank' and 'noopener' in (bron[3] or ''), 'J Store: link naar de broncode, in een nieuw venster')
        check(pg.evaluate("() => !document.querySelector('.item[data-id=sprongbot] .item-bron')"), 'J Store: een eigen spel (Sprongbot) heeft geen regel over een maker')
        ctx.close()
        ctx, pg = store(b, 'en')
        bron = pg.evaluate(BRON)
        check(bron is not None and 'Based on 2048 by Gabriele Cirulli (MIT licence).' in bron[0] and 'Source code' in bron[0], 'J Store Engels: %s' % (bron and bron[0]))
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
