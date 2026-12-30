# proef490 (24 dec 2026, Marcel): Edelmijn (edelmijn-ui.js, edelmijn.js, edelmijn-levels.js, edelmijn-teken.js).
#  A. het spel start via spel.html (demo, zonder account): de startkaart van level 1 met het doel; Spelen = het bord
#  B. op een telefoon van 360 x 640 passen de bovenbalk en het bord
#  C. vegen over een goede zet: een zet minder; vegen over een zet zonder match: de stenen gaan terug, geen zet minder
#  D. tikken op twee stenen naast elkaar; pijltjes + Enter + pijltje
#  E. vier op een rij maakt een boor (getekend op het bord)
#  F. level halen: "Level gehaald" met sterren, bewaard, het totaal één keer naar het scorebord; op de kaart is level 2
#     open en level 3 nog dicht
#  G. de zetten zijn op: "Geen zetten meer" met wat er nog te doen is
#  H. ❓ toont de spelregels met de maker van het origineel; Engels; de maker in de Store
#  I. geen paginafouten
#  J. Marcels plaatjes (27 dec 2026): geladen op het bord en in de iconen; lukt het plaatje niet, dan tekent het spel zelf
#  K. 90 levels (28 dec 2026): wie de eerste 30 al had, houdt zijn sterren en kan door met level 31; de kaart heeft 9 stukken;
#     level 90 past op 360 x 640 en heet in het Engels ook goed; pas na level 90 heb je alles gehaald
# python3 -I proef490.py <map>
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
VIER = [[0, 4, 0], [1, 4, 0], [3, 4, 0], [2, 5, 0]]

UID = 'aaaaaaaa-0000-4000-8000-000000000490'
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
        q.goto(BASIS + 'spel.html?spel=edelmijn&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!window.__mijn", 10000) and 'Level 1' in laag(q) and 'In 15 zetten' in laag(q), 'A de startkaart van level 1 (%s)' % laag(q))
        check('Verzamel 15 robijnen' in q.locator('.mijn-lijst').text_content(), 'A het doel staat erbij')
        knop(q, 'Spelen')
        check(wacht(q, "() => window.__mijn.plaatjes()", 8000), 'J de plaatjes zijn geladen')
        # de lantaarn van het schilderij: fel oranje licht (linksboven op het staande plaatje)
        LICHT = "([x0, x1, y0, y1]) => { const c = document.querySelector('.mijn-achter'), w = c.width, h = c.height, d = c.getContext('2d').getImageData(w * x0, h * y0, w * (x1 - x0), h * (y1 - y0)).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 110 && d[i + 2] < 150) n++; return n / (d.length / 4) }"
        check(wacht(q, "() => (%s)([0.1, 0.35, 0.12, 0.19]) > 0.03" % LICHT, 8000), 'J staand: het schilderij van de mijn staat erachter')
        q.set_viewport_size({'width': 1100, 'height': 620})
        check(wacht(q, "() => (%s)([0.13, 0.21, 0.2, 0.33]) > 0.03" % LICHT, 8000), 'J liggend: het brede schilderij')
        q.set_viewport_size({'width': 390, 'height': 844}); q.wait_for_timeout(300)
        check(laag(q) == '' and q.evaluate("() => [window.__mijn.spel().b, window.__mijn.spel().h]") == [8, 8], 'A het bord van 8 bij 8')
        check(q.locator('.mijn-zetten').text_content() == '15' and q.locator('.mijn-doel b').first.text_content() == '15', 'A bovenin: 15 zetten en 15 robijnen')
        ctx.close()
        # ── J ── zonder het plaatje: gewoon spelen, met de getekende stenen
        ctx = context(b, 390, 844, has_touch=True)
        ctx.route('**/assets/edelmijn/**', lambda r: r.fulfill(status=404, body=''))
        q = lege_spelpagina(ctx, 'zonder')
        start_spel(q, 'edelmijn-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__mijn", 5000); knop(q, 'Spelen'); rust(q); q.wait_for_timeout(300)
        vol = q.evaluate("() => { const c = document.querySelector('.mijn-doel canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n / (c.width * c.height) }")
        check(not q.evaluate("() => window.__mijn.plaatjes()") and vol > 0.3, 'J zonder plaatje tekent het spel zelf (%.2f)' % vol)
        ctx.close()

        # ── B … G ── op een kleine telefoon
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'klein')
        q.evaluate("() => localStorage.removeItem('fibro_mijn')")
        start_spel(q, 'edelmijn-ui.js', {'solo': 'record:0'})
        wacht(q, "() => !!window.__mijn", 5000); knop(q, 'Spelen'); rust(q)
        for s in ['.mijn-kop', '.mijn-bord']:
            r = q.locator(s).bounding_box()
            check(r['x'] >= 0 and r['x'] + r['width'] <= 360 and r['y'] >= 56 and r['y'] + r['height'] <= 640, 'B %s past op 360 x 640 (%s)' % (s, r))
        check(q.locator('.mijn-bord').bounding_box()['width'] >= 300, 'B het bord is groot genoeg')
        # C: een goede zet en een zet zonder match
        # 30 dec 2026: met een doel dat je niet kunt halen. In het echte level 1 heb je na drie zetten soms al gewonnen (6 op de
        # 100 keer); dan stond er bij F een tweede score.
        q.evaluate("() => { const { M, LEVELS } = window.__mijn; window.__mijn.begin(1, M.nieuwSpel({ ...LEVELS[0], doelen: [{ soort: 'kleur', k: 0, n: 999 }] }, Math.random)) }"); rust(q)
        z = q.evaluate("() => window.__mijn.M.eenZet(window.__mijn.spel())")
        veeg(q, z[0], z[1]); rust(q)
        check(q.evaluate(ZETTEN) == 14, 'C vegen over een goede zet: 14 zetten over')
        geen = q.evaluate("""() => { const s = window.__mijn.spel(), M = window.__mijn.M
            for (let y = 0; y < s.h; y++) for (let x = 0; x + 1 < s.b; x++) { const r = M.zet(s, { x, y }, { x: x + 1, y }); if (!r.ok) return [{ x, y }, { x: x + 1, y }] } return null }""")
        voor = q.evaluate("() => window.__mijn.spel().cellen.map(c => c.s && c.s.id).join(',')")
        veeg(q, geen[0], geen[1]); rust(q)
        check(q.evaluate(ZETTEN) == 14 and q.evaluate("() => window.__mijn.spel().cellen.map(c => c.s && c.s.id).join(',')") == voor, 'C zonder match: de stenen gaan terug, geen zet minder')
        # D: tikken, en de toetsen
        z = q.evaluate("() => window.__mijn.M.eenZet(window.__mijn.spel())")
        x0, y0 = midden(q, z[0]); x1, y1 = midden(q, z[1])
        q.mouse.click(x0, y0); q.mouse.click(x1, y1); rust(q)
        check(q.evaluate(ZETTEN) == 13, 'D tikken op twee stenen naast elkaar')
        z = q.evaluate("() => window.__mijn.M.eenZet(window.__mijn.spel())")
        # de cursor begint in het midden (4, 4): loop naar de eerste steen
        tx, ty = z[0]['x'], z[0]['y']
        q.keyboard.press('ArrowLeft'); q.keyboard.press('ArrowRight')   # nu staat de cursor op (4, 4)
        for _ in range(abs(tx - 4)): q.keyboard.press('ArrowRight' if tx > 4 else 'ArrowLeft')
        for _ in range(abs(ty - 4)): q.keyboard.press('ArrowDown' if ty > 4 else 'ArrowUp')
        q.keyboard.press('Enter')
        q.keyboard.press('ArrowRight' if z[1]['x'] > tx else 'ArrowLeft' if z[1]['x'] < tx else 'ArrowDown' if z[1]['y'] > ty else 'ArrowUp')
        rust(q)
        check(q.evaluate(ZETTEN) == 12, 'D met de toetsen: pijltjes, Enter en een pijltje')
        # E: vier op een rij
        q.evaluate(BORD, [VIER, 10, None]); rust(q)
        veeg(q, {'x': 2, 'y': 5}, {'x': 2, 'y': 4}); rust(q)
        check(q.evaluate("() => window.__mijn.spel().cellen.some(c => c.s && (c.s.sp === 'boorH' || c.s.sp === 'boorV'))"), 'E vier op een rij: er is een boor')
        # F: level halen (doel: 1 robijn = kleur 0)
        q.evaluate(BORD, [[[0, 4, 0], [1, 4, 0], [2, 5, 0]], 10, [{'soort': 'kleur', 'k': 0, 'n': 3}]]); rust(q)
        veeg(q, {'x': 2, 'y': 5}, {'x': 2, 'y': 4})
        check(wacht(q, "() => getComputedStyle(document.querySelector('.mijn-laag')).display !== 'none'", 8000) and 'Level gehaald' in laag(q), 'F %s' % laag(q))
        check(q.evaluate("() => document.querySelectorAll('.mijn-sterren span').length") == 3, 'F drie sterren (gekleurd of grijs)')
        v = q.evaluate("() => JSON.parse(localStorage.getItem('fibro_mijn'))")
        check(v['gehaald'] == 1 and v['best']['1']['punten'] > 0, 'F bewaard: level 1 gehaald (%s)' % v)
        check(q.evaluate("() => window.__scores") == [v['best']['1']['punten']], 'F het totaal één keer naar het scorebord (%s)' % q.evaluate("() => window.__scores"))
        knop(q, 'Kaart')
        check(q.evaluate("() => [2, 3].map(n => document.querySelector('.mijn-levels button[data-level=\"' + n + '\"]').disabled)") == [False, True], 'F op de kaart: level 2 open, level 3 dicht')
        # G: de zetten zijn op
        q.locator('.mijn-levels button[data-level="1"]').click(); knop(q, 'Spelen'); rust(q)
        q.evaluate(BORD, [[[0, 4, 3], [1, 4, 3], [2, 5, 3]], 1, [{'soort': 'kleur', 'k': 0, 'n': 50}]]); rust(q)
        veeg(q, {'x': 2, 'y': 5}, {'x': 2, 'y': 4})
        check(wacht(q, "() => getComputedStyle(document.querySelector('.mijn-laag')).display !== 'none'", 8000) and 'Geen zetten meer' in laag(q) and 'robijnen' in laag(q), 'G %s' % laag(q))
        # H: regels
        knop(q, 'Opnieuw'); knop(q, 'Spelen'); rust(q)
        q.click('.mijn-hulp')
        check('remarkablegames' in laag(q) and 'nucleair' in q.locator('.mijn-lijst').text_content(), 'H ❓ toont de spelregels met de maker van het origineel')
        q.keyboard.press('Escape')
        check(laag(q) == '', 'H Esc: terug naar het spel')
        ctx.close()

        # ── K ── 90 levels
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'negentig')
        OUD = "g => localStorage.setItem('fibro_mijn', JSON.stringify({ gehaald: g, best: { 1: { punten: 5000, sterren: 3 }, 30: { punten: 9000, sterren: 2 } } }))"
        q.evaluate(OUD, 30)
        start_spel(q, 'edelmijn-ui.js', {'solo': 'record:0'}); wacht(q, "() => !!window.__mijn", 5000)
        check(q.evaluate("() => [document.querySelectorAll('.mijn-stuk').length, document.querySelectorAll('.mijn-levels button').length]") == [9, 90], 'K de kaart: 9 stukken, 90 levels')
        check(q.evaluate("() => [31, 32].map(n => document.querySelector('.mijn-levels button[data-level=\"' + n + '\"]').disabled)") == [False, True] and 'Totaal 5' in laag(q), 'K na level 30 kun je door met 31, je sterren blijven (%s)' % laag(q))
        q.wait_for_timeout(200)
        r = q.locator('.mijn-levels button[data-level="31"]').bounding_box()
        check(r['y'] >= 0 and r['y'] + r['height'] <= 640, 'K de kaart staat bij het level waar je bent (%s)' % r)
        q.locator('.mijn-levels button[data-level="31"]').click()
        check('De Oude Spoorlijn' in laag(q), 'K %s' % laag(q))
        for n in [40, 90]:
            q.evaluate("n => window.__mijn.begin(n)", n); rust(q)
            r = q.locator('.mijn-bord').bounding_box(); kop = q.locator('.mijn-kop').bounding_box()
            check(r['x'] >= 0 and r['x'] + r['width'] <= 360 and r['y'] + r['height'] <= 640 and r['y'] >= kop['y'] + kop['height'] and kop['x'] >= 0 and kop['x'] + kop['width'] <= 360, 'K level %d past op 360 x 640 (%s)' % (n, r))
        for n, kopje in [(30, 'Level gehaald'), (90, 'alle levels gehaald')]:
            q.evaluate(BORD.replace('LEVELS[0], zetten', 'LEVELS[0], nummer: %d, zetten' % n), [[[0, 4, 0], [1, 4, 0], [2, 5, 0]], 1, [{'soort': 'kleur', 'k': 0, 'n': 3}]]); rust(q)
            veeg(q, {'x': 2, 'y': 5}, {'x': 2, 'y': 4})
            check(wacht(q, "() => getComputedStyle(document.querySelector('.mijn-laag')).display !== 'none'", 8000) and kopje in laag(q), 'K na level %d: %s' % (n, laag(q)))
        ctx.close()

        # ── H ── Engels en de Store
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'en')
        q.goto(BASIS + 'spel.html?spel=edelmijn&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__mijn", 8000)
        check('The Upper Mine' in laag(q) and 'In 15 moves' in laag(q) and 'Collect 15 rubies' in q.locator('.mijn-lijst').text_content(), 'H Engels: %s' % laag(q))
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=edelmijn] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=edelmijn] .item-bron'); return [e.textContent, e.querySelector('a').href] }")
        check('Gebaseerd op match3 van remarkablegames (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/remarkablegames/match3', 'H Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
