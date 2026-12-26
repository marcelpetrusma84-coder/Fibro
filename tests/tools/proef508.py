# proef508 (26 dec 2026, Marcel): nieuwe combinaties in Edelmijn (edelmijn.js, edelmijn-ui.js, edelmijn-teken.js).
#  A. een vierkant van 2 bij 2 vegen: er ligt een vleermuis; gaat die af, dan vliegt hij en verschijnt "Vleermuis!"
#  B. elk paar speciale stenen: een eigen melding, en daarna kun je gewoon verder spelen
#  C. op 360 x 640: ❓ toont de vier speciale stenen en de tien dubbele klappen, en de lijst past in de breedte
#  D. Engels
#  E. goudkoorts: de balk vol = gouden bord, 3 zetten dubbele punten; de doelen en de punten lopen mee
#  F. level gehaald met zetten over: vuurwerk; de uitslag is dan al bewaard; tikken = overslaan; één keer naar het scorebord
#  G. minder beweging: geen vuurwerk, het bord schudt niet, meteen de uitslag
#  H. geen paginafouten
# python3 -I proef508.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.mijn-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def knop(q, tekst):
    q.locator('.mijn-laag .rij button', has_text=tekst).first.click()
def rust(q):
    return wacht(q, "() => !window.__mijn.bezig()", 10000)
def midden(q, p):
    r = q.locator('.mijn-bord').bounding_box(); s = q.evaluate("() => [window.__mijn.spel().b, window.__mijn.spel().h]")
    cel = r['width'] / s[0]
    return r['x'] + (p['x'] + 0.5) * cel, r['y'] + (p['y'] + 0.5) * cel
def veeg(q, a, b):
    x0, y0 = midden(q, a); x1, y1 = midden(q, b)
    q.mouse.move(x0, y0); q.mouse.down(); q.mouse.move((x0 + x1) / 2, (y0 + y1) / 2); q.mouse.move(x1, y1); q.mouse.up()
ZETTEN = "() => window.__mijn.spel().zetten"
# een bord met vaste kleuren (zoals in de Node-test): rij 4 = 0 0 _ 0 en (2,5) = 0 → omhoog vegen geeft een boor
BORD = """([extra, zetten, doelen]) => { const { M, LEVELS } = window.__mijn
    const basis = ['12341234', '23412341', '34123412', '41234123', '12341234', '23412341', '34123412', '41234123']
    const lv = { ...LEVELS[0], zetten, doelen: doelen || LEVELS[0].doelen, kleuren: 5 }
    const s = M.nieuwSpel(lv, Math.random)
    basis.forEach((r, y) => [...r].forEach((t, x) => { M.cel(s, x, y).s = { id: 2000 + y * 10 + x, k: +t, sp: null } }))
    for (const [x, y, k] of extra) M.cel(s, x, y).s.k = k
    window.__mijn.begin(1, s) }"""

# twee speciale stenen naast elkaar op (3, 3) en (4, 3)
PAAR = """([a, b]) => { const { M } = window.__mijn, s = window.__mijn.spel()
    M.cel(s, 3, 3).s.sp = a; M.cel(s, 4, 3).s.sp = b; window.__mijn.begin(1, s) }"""
RUIM = [{'soort': 'kleur', 'k': 0, 'n': 999}]
def open_spel(b):
    ctx = context(b, 360, 640, has_touch=True)
    q = lege_spelpagina(ctx, 'nl')
    q.evaluate("() => localStorage.removeItem('fibro_mijn')")
    start_spel(q, 'edelmijn-ui.js', {'solo': 'record:0'})
    wacht(q, "() => !!window.__mijn", 5000); q.locator('.mijn-laag .rij button').first.click(); rust(q)
    return ctx, q
def melding(q): return q.locator('.mijn-melding').text_content()

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx, q = open_spel(b)
        # ── A ──
        q.evaluate(BORD, [[[2, 3, 0], [3, 3, 0], [2, 4, 0], [3, 5, 0]], 30, RUIM]); rust(q)
        veeg(q, {'x': 3, 'y': 5}, {'x': 3, 'y': 4}); rust(q)
        check(q.evaluate("() => window.__mijn.spel().cellen.some(c => c.s && c.s.sp === 'vleermuis')") and q.evaluate(ZETTEN) == 29, 'A een vierkant van 2 bij 2: er ligt een vleermuis')
        q.evaluate(BORD, [[[0, 4, 0], [1, 4, 0], [2, 5, 0]], 30, RUIM])
        q.evaluate("() => { const { M } = window.__mijn, s = window.__mijn.spel(); M.cel(s, 1, 4).s.sp = 'vleermuis'; window.__mijn.begin(1, s) }"); rust(q)
        veeg(q, {'x': 2, 'y': 5}, {'x': 2, 'y': 4})
        check(wacht(q, "() => document.querySelector('.mijn-melding').textContent === 'Vleermuis!'", 4000), 'A de vleermuis gaat af (%s)' % melding(q))
        rust(q)
        # ── B ──
        for x, y, tekst in [('boorH', 'boorV', 'Kruisboring!'), ('boorH', 'tnt', 'Megaboor!'), ('tnt', 'tnt', 'Superdynamiet!'),
                            ('vleermuis', 'boorV', 'Vliegende boor!'), ('vleermuis', 'tnt', 'Luchtbom!'), ('vleermuis', 'vleermuis', 'Vleermuizenzwerm!'),
                            ('nuke', 'boorH', 'Borenregen!'), ('nuke', 'tnt', 'TNT-regen!'), ('nuke', 'vleermuis', 'Vleermuizenplaag!'), ('nuke', 'nuke', 'Kernklap!')]:
            q.evaluate(BORD, [[], 30, RUIM]); q.evaluate(PAAR, [x, y])
            veeg(q, {'x': 3, 'y': 3}, {'x': 4, 'y': 3})
            goed = wacht(q, "() => document.querySelector('.mijn-melding').textContent === '%s'" % tekst, 4000)
            klaar_ = wacht(q, "() => !window.__mijn.bezig()", 30000)
            gelijk = q.evaluate("() => window.__mijn.stukken() === window.__mijn.spel().cellen.filter(c => c.s).length")
            check(goed and klaar_ and gelijk and q.evaluate(ZETTEN) == 29, 'B %s + %s: %s (%s)' % (x, y, tekst, melding(q)))
        # ── E ──
        q.evaluate(BORD, [[[0, 4, 0], [1, 4, 0], [2, 5, 0]], 30, RUIM]); q.evaluate("() => { const s = window.__mijn.spel(); s.koorts = 59; window.__mijn.begin(1, s) }")
        veeg(q, {'x': 2, 'y': 5}, {'x': 2, 'y': 4}); rust(q)
        check(q.evaluate("() => window.__mijn.spel().koortsZetten") == 3 and q.evaluate("() => document.querySelector('.mijn').classList.contains('koorts')") and 'nog 3×' in q.locator('.mijn-koorts').text_content(), 'E goudkoorts (%s)' % q.locator('.mijn-koorts').text_content())
        check(wacht(q, "() => document.querySelector('.mijn-score').textContent.replace(/\\D/g, '') === String(window.__mijn.spel().punten)", 5000), 'E de punten zijn opgelopen (%s)' % q.locator('.mijn-score').text_content())
        check(q.evaluate("() => +document.querySelector('.mijn-doel').dataset.over === window.__mijn.M.doelenStand(window.__mijn.spel())[0].over"), 'E het doel klopt')
        # ── F ──
        WIN = [[[0, 4, 0], [1, 4, 0], [2, 5, 0]], 12, [{'soort': 'kleur', 'k': 0, 'n': 3}]]
        q.evaluate(BORD, WIN); rust(q); q.wait_for_timeout(500)
        veeg(q, {'x': 2, 'y': 5}, {'x': 2, 'y': 4})
        check(wacht(q, "() => window.__mijn.inFinale()", 6000) and q.evaluate("() => window.__mijn.voortgang().gehaald") == 1, 'F vuurwerk, en de uitslag is al bewaard')
        q.mouse.click(180, 600)
        check(wacht(q, "() => getComputedStyle(document.querySelector('.mijn-laag')).display !== 'none'", 1500) and 'Level gehaald' in laag(q), 'F tikken slaat het vuurwerk over (%s)' % laag(q)[:30])
        check(len(q.evaluate("() => window.__scores")) == 1, 'F één keer naar het scorebord')
        # ── G ──
        q.emulate_media(reduced_motion='reduce'); q.evaluate(BORD, WIN); rust(q); q.wait_for_timeout(500)
        q.evaluate("() => { window.__gezien = []; const k = setInterval(() => { window.__gezien.push(window.__mijn.inFinale() || !!document.querySelector('.mijn-bord').style.transform) }, 15) }")
        veeg(q, {'x': 2, 'y': 5}, {'x': 2, 'y': 4})
        check(wacht(q, "() => getComputedStyle(document.querySelector('.mijn-laag')).display !== 'none'", 6000) and not q.evaluate("() => window.__gezien.includes(true)"), 'G minder beweging: geen vuurwerk en geen schudden')
        q.emulate_media(reduced_motion='no-preference'); q.evaluate(BORD, [[], 30, RUIM]); rust(q)
        # ── C ──
        q.click('.mijn-hulp')
        check(q.locator('.mijn-lijst > div').count() == 15 and 'Vleermuizenplaag' in q.locator('.mijn-lijst').text_content(), 'C ❓: vier speciale stenen, de goudkoorts en tien dubbele klappen')
        r = q.locator('.mijn-lijst').bounding_box()
        check(r['x'] >= 0 and r['x'] + r['width'] <= 360 and q.evaluate("() => { const l = document.querySelector('.mijn-laag'); return l.scrollWidth <= l.clientWidth }"), 'C de lijst past op 360 breed')
        ctx.close()
        # ── D ──
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=edelmijn&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__mijn", 8000); q.locator('.mijn-laag .rij button').first.click(); rust(q)
        q.click('.mijn-hulp'); t = q.locator('.mijn-lijst').text_content()
        check('A 2 by 2 square: a bat' in t and 'Bat plague!' in t and 'vleermui' not in t and 'stenen' not in t, 'D Engels')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
