# proef488 (24 dec 2026, Marcel): Sudoku (sudoku-ui.js, sudoku.js, sudoku-worker.js).
#  A. het spel start via spel.html (demo, zonder account): eerst een niveau kiezen; de puzzel wordt gemaakt (in de worker)
#  B. op een telefoon van 360 x 640 passen het bord, de cijfers en de knoppen
#  C. tik op een leeg vakje en een cijfer; wat daar niet kan is grijs; een vakje van de puzzel kun je niet veranderen;
#     ⌫ maakt leeg; de pijltjes en de cijfertoetsen werken ook
#  D. Proberen: blauwe cijfers; Weghalen haalt ze weg, Houden houdt ze
#  E. Fouten tonen: het foute vakje wordt rood
#  F. de puzzel oplossen: "Opgelost", punten naar het scorebord (één keer); het potje is daarna niet meer bewaard
#  G. je potje blijft bewaard (weg en terug = hetzelfde bord en dezelfde tijd); Oplossen = geen punten
#  H. ❓ toont de spelregels met de maker van het origineel; Engels; de maker in de Store
#  I. geen paginafouten
# python3 -I proef488.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def laag(q):
    return q.evaluate("() => { const l = document.querySelector('.sdk-laag'); return l && getComputedStyle(l).display !== 'none' ? l.querySelector('h2').textContent + ' | ' + l.querySelector('p').textContent : '' }")
def knop(q, tekst):
    q.locator('.sdk-laag .rij button', has_text=tekst).first.click()
def cel(q, i):
    q.click('.sdk-cel[data-i="%d"]' % i)
def cijfer(q, c):
    q.click('.sdk-pad button[data-c="%d"]' % c)
BORD = "() => window.__sudoku.spel().bord"
# een vaste makkelijke puzzel, op alles na een paar vakjes ingevuld (zo kunnen we snel uitspelen)
MAAK = """(open) => { const S = window.__sudoku.S; const { puzzel, oplossing } = S.maakPuzzel('makkelijk')
    let s = S.nieuwSpel(puzzel, oplossing, 'makkelijk'); const leeg = puzzel.map((c, i) => c ? -1 : i).filter(i => i >= 0)
    for (const i of leeg.slice(open)) s = S.zet(s, i, oplossing[i])
    window.__sudoku.zet(s, 30); return leeg.slice(0, open) }"""

UID = 'aaaaaaaa-0000-4000-8000-000000000488'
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
        q.goto(BASIS + 'spel.html?spel=sudoku&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!window.__sudoku", 10000) and 'Kies een niveau' in laag(q), 'A eerst een niveau kiezen: %s' % laag(q))
        check(q.locator('.sdk-laag .rij button').count() == 5, 'A vier niveaus, en de Puzzel van de dag (30 dec 2026)')
        knop(q, 'Makkelijk')
        check(wacht(q, "() => !!window.__sudoku.spel()", 15000), 'A de puzzel is gemaakt')
        check(laag(q) == '' and q.evaluate("() => document.querySelectorAll('.sdk-cel').length") == 81, 'A 81 vakjes, de laag is weg')
        n_vast = q.evaluate("() => document.querySelectorAll('.sdk-cel.vast').length")
        check(20 <= n_vast <= 40, 'A een puzzel met %d gegeven cijfers' % n_vast)
        check(q.locator('.sdk-niveau').text_content() == 'Makkelijk', 'A het niveau staat erboven')
        ctx.close()

        # ── B … G ── op een kleine telefoon, met een nagemaakte solo (record 100)
        ctx = context(b, 360, 640, has_touch=True)
        q = lege_spelpagina(ctx, 'sudoku')
        q.evaluate("() => localStorage.removeItem('fibro_sudoku_potje')")
        start_spel(q, 'sudoku-ui.js', {'solo': 'record:100'})
        wacht(q, "() => !!window.__sudoku", 5000)
        leeg = q.evaluate(MAAK, 3)
        for s in ['.sdk-bord', '.sdk-pad', '.sdk-acties']:
            r = q.locator(s).bounding_box()
            check(r['x'] >= 0 and r['x'] + r['width'] <= 360 and r['y'] + r['height'] <= 640, 'B %s past op 360 x 640 (%s)' % (s, r))
        check(q.locator('.sdk-bord').bounding_box()['width'] >= 250, 'B het bord is groot genoeg')
        check(q.locator('.sdk-pad button').first.bounding_box()['height'] >= 44, 'B de cijferknoppen zijn groot genoeg')

        opl = q.evaluate("() => window.__sudoku.spel().oplossing")
        a, bb, c = leeg
        cel(q, a)
        mag = q.evaluate("() => [...document.querySelectorAll('.sdk-pad button[data-c]')].filter(b => !b.disabled).map(b => +b.dataset.c)")
        check(opl[a] in mag, 'C het goede cijfer kan')
        check(len(mag) < 9, 'C cijfers die al in de rij, kolom of het blok staan zijn grijs (%s)' % mag)
        cijfer(q, opl[a])
        check(q.evaluate(BORD)[a] == opl[a] and q.locator('.sdk-cel[data-i="%d"]' % a).text_content() == str(opl[a]), 'C het cijfer staat erin')
        q.click('.sdk-pad button:not([data-c])')
        check(q.evaluate(BORD)[a] == 0, 'C ⌫ maakt het vakje leeg')
        vast_i = q.evaluate("() => window.__sudoku.spel().puzzel.findIndex(c => c > 0)")
        cel(q, vast_i)
        check(q.evaluate("() => [...document.querySelectorAll('.sdk-pad button')].every(b => b.disabled)"), 'C een vakje van de puzzel: alle cijfers grijs')
        cel(q, a); q.keyboard.press(str(opl[a]))
        check(q.evaluate(BORD)[a] == opl[a], 'C een cijfertoets')

        # D proberen
        q.click('.sdk-proberen')
        cel(q, bb); cijfer(q, opl[bb])
        check(q.evaluate("() => document.querySelector('.sdk-cel[data-i=\"%d\"]').classList.contains('proef')" % bb), 'D Proberen: het cijfer is blauw')
        check(q.locator('.sdk-houden').is_visible() and q.locator('.sdk-weghalen').is_visible(), 'D Houden en Weghalen staan er')
        q.click('.sdk-weghalen')
        check(q.evaluate(BORD)[bb] == 0 and q.evaluate(BORD)[a] == opl[a], 'D Weghalen: het blauwe cijfer is weg, het gewone blijft')
        q.click('.sdk-proberen'); cel(q, bb); cijfer(q, opl[bb]); q.click('.sdk-houden')
        check(q.evaluate(BORD)[bb] == opl[bb] and not q.evaluate("() => window.__sudoku.spel().proef.some(Boolean)"), 'D Houden: het cijfer blijft, en is niet meer blauw')

        # G bewaard: weg en terug
        q.wait_for_timeout(300)
        voor = q.evaluate(BORD)
        q.evaluate("() => { document.getElementById('spelInhoud').innerHTML = '' }")
        start_spel(q, 'sudoku-ui.js', {'solo': 'record:100'})
        wacht(q, "() => !!(window.__sudoku && window.__sudoku.spel())", 3000)
        check(q.evaluate(BORD) == voor and q.evaluate("() => window.__sudoku.seconden()") >= 30 and laag(q) == '', 'G weg en terug: hetzelfde bord en dezelfde tijd')

        # F oplossen: het laatste vakje
        cel(q, c); cijfer(q, opl[c])
        check(wacht(q, "() => getComputedStyle(document.querySelector('.sdk-laag')).display !== 'none'", 3000), 'F de melding komt')
        check(('Opgelost' in laag(q) or 'Nieuw record' in laag(q)) and 'punten' in laag(q), 'F %s' % laag(q))
        sc = q.evaluate("() => window.__scores")
        check(len(sc) == 1 and sc[0] >= 100, 'F de punten gingen één keer naar het scorebord (%s)' % sc)
        check(q.evaluate("() => localStorage.getItem('fibro_sudoku_potje')") is None, 'F een opgeloste puzzel is niet meer bewaard')
        q.locator('.sdk-laag .rij button').first.click()
        check('Kies een niveau' in laag(q), 'F ↻ Nieuwe puzzel: een niveau kiezen')

        # G Oplossen = geen punten
        # Esc op "Kies een niveau" na een opgeloste puzzel: geen nieuwe puzzel beginnen (dat deed hij eerst wel: het
        # moeilijkste niveau, dat later het spel verving; 24 dec 2026)
        q.keyboard.press('Escape')
        q.wait_for_timeout(300)
        check('Kies een niveau' in laag(q), 'F Esc op "Kies een niveau": er begint geen nieuwe puzzel (%s)' % laag(q))
        leeg = q.evaluate(MAAK, 5)
        q.click('.sdk-oplossen')
        check('geen punten' in laag(q), 'G Oplossen vraagt het eerst')
        knop(q, 'Ja, oplossen')
        check(q.evaluate("() => window.__sudoku.spel().opgelost") and q.evaluate("() => window.__scores") == sc, 'G Oplossen: het bord is vol, geen punten')

        # E fouten tonen: een cijfer dat in het vakje wel kan, maar niet de oplossing is
        q.evaluate(MAAK, 30)
        plek = q.evaluate("""() => { const s = window.__sudoku.spel(), S = window.__sudoku.S
            for (let i = 0; i < 81; i++) { if (s.bord[i]) continue; const f = S.kan(s.bord, i).find(x => x !== s.oplossing[i]); if (f) return [i, f] } return null }""")
        check(plek is not None, 'E een vakje waar een fout cijfer kan')
        cel(q, plek[0]); cijfer(q, plek[1])
        q.click('.sdk-fouten')
        check(q.evaluate("(i) => document.querySelector('.sdk-cel[data-i=\"' + i + '\"]').classList.contains('fout')", plek[0]) and '1 fout' in q.locator('.sdk-tip').text_content(), 'E Fouten tonen: het vakje is rood (%s)' % q.locator('.sdk-tip').text_content())
        check(q.evaluate("() => window.__sudoku.spel().foutenGetoond") == 1, 'E Fouten tonen telt (kost punten)')
        cel(q, plek[0]); q.click('.sdk-pad button:not([data-c])')
        check(not q.evaluate("(i) => document.querySelector('.sdk-cel[data-i=\"' + i + '\"]').classList.contains('fout')", plek[0]), 'E leeg gemaakt: niet meer rood')
        ctx.close()

        # ── H ── regels, Engels, Store
        ctx = context(b, 390, 844, has_touch=True)
        ctx.add_init_script("try { localStorage.setItem('fibro_taal', 'en') } catch (e) {}")
        q = nieuwe_pagina(ctx, 'sudoku-en')
        q.goto(BASIS + 'spel.html?spel=sudoku&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        wacht(q, "() => !!window.__sudoku", 8000)
        check('Choose a level' in laag(q) and q.locator('.sdk-laag .rij button').first.text_content() == 'Easy', 'H Engels: Choose a level, Easy')
        q.evaluate(MAAK, 2)
        q.click('.sdk-hulp')
        check('Thomas Baruchel' in laag(q) and 'Fill every empty square' in laag(q), 'H Engels: de spelregels met de maker')
        check(q.locator('.sdk-proberen').text_content().endswith('Try'), 'H Engels: Try')
        ctx.close()
        ctx = context(b, 390, 844, has_touch=True)
        nep_supabase(ctx, supabase); inloggen(ctx, S_)
        q = nieuwe_pagina(ctx, 'store')
        q.goto(BASIS + 'store.html')
        wacht(q, "() => !!document.querySelector('.item[data-id=sudoku] .item-bron')", 15000)
        bron = q.evaluate("() => { const e = document.querySelector('.item[data-id=sudoku] .item-bron'); return [e.textContent, e.querySelector('a').href] }")
        check('Gebaseerd op sudoku-js van Thomas Baruchel (MIT-licentie).' in bron[0] and bron[1] == 'https://github.com/baruchel/sudoku-js', 'H Store: %s' % bron)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
