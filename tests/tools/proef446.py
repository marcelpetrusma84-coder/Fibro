# proef446 (15 dec 2026, Marcel): rust in een spel (spelrust.js en swipe.js).
#  A. in een spel (spel.html, Sprongbot) kun je geen tekst selecteren met je vinger; lang drukken geeft geen menuutje
#  B. een invulvak in een spel mag wel geselecteerd worden
#  C. een veeg die aan de rand van het scherm begint (terug naar de vorige pagina) wordt tegengehouden; in het midden niet
#  D. op Home met het spelvenster open: vegen gaat niet naar een andere pagina (swipe.js); zonder spel wel
#  E. zonder spel (een gewone pagina met een chat-overlay die dicht is): gewoon selecteren en vegen
#  F. (16 dec 2026, iPhone van Marcel) ook buiten het spelscherm is niets te selecteren zolang het spel open is: het
#     menu ☰ en de titel staan buiten het spelscherm, en lang drukken daarop selecteerde de tekst van het spel
#  G. geen paginafouten
# Op de oude versie mislukken A, C en D.
# python3 -I proef446.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

RAAK = """([x, y, sel]) => { const el = sel ? document.querySelector(sel) : document.elementFromPoint(x, y)
    const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y })
    const e = new TouchEvent('touchstart', { touches: [t], targetTouches: [t], changedTouches: [t], bubbles: true, cancelable: true })
    el.dispatchEvent(e); return e.defaultPrevented }"""
SELECT = """sel => { const el = document.querySelector(sel); const e = new Event('selectstart', { bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented }"""
MENU = """sel => { const el = document.querySelector(sel); const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented }"""
try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 844, has_touch=True)
        # ── A, B, C ── spel.html met Sprongbot (demo, zonder account)
        q = nieuwe_pagina(ctx, 'spel')
        q.goto(BASIS + 'spel.html?spel=sprongbot&demo=1')
        wacht(q, "() => !!document.getElementById('startKnop')", 10000); q.click('#startKnop')
        check(wacht(q, "() => !!document.querySelector('.spb-bord h2')", 10000), 'A Sprongbot staat open')
        # tekst zoals elk spel die heeft (niet alleen Sprongbot, dat het zelf al regelde)
        q.evaluate("() => { const t = document.createElement('p'); t.id = 'proefTekst'; t.textContent = 'Jij bent aan de beurt'; document.getElementById('spelInhoud').appendChild(t) }")
        check(q.evaluate("() => getComputedStyle(document.getElementById('proefTekst')).userSelect") == 'none', 'A tekst in een spel is niet te selecteren')
        check(q.evaluate(SELECT, '#proefTekst') is True, 'A selecteren begint niet')
        check(q.evaluate(MENU, '#proefTekst') is True, 'A lang drukken: geen menuutje')
        q.evaluate("() => { const i = document.createElement('input'); i.id = 'proefVak'; i.value = 'hallo'; document.getElementById('spelInhoud').appendChild(i) }")
        check(q.evaluate("() => getComputedStyle(document.getElementById('proefVak')).userSelect") != 'none' and q.evaluate(SELECT, '#proefVak') is False, 'B een invulvak mag wel')
        check(q.evaluate(RAAK, [5, 400, None]) is True, 'C veeg vanaf de linkerrand: tegengehouden')
        check(q.evaluate(RAAK, [386, 400, None]) is True, 'C veeg vanaf de rechterrand: tegengehouden')
        check(q.evaluate(RAAK, [195, 400, None]) is False, 'C in het midden: gewoon (het spel krijgt hem)')
        check(q.evaluate("() => document.documentElement.classList.contains('spelrust-open')"), 'C de pagina schuift niet terug over de rand (overscroll)')
        # ── F ── het menu ☰ staat buiten het spelscherm
        buiten = q.evaluate("""() => [...document.body.children].filter(el => el.id !== 'spelOverlay' && !['SCRIPT', 'STYLE'].includes(el.tagName) && getComputedStyle(el).display !== 'none').map(el => el.tagName + '.' + el.className)""")
        check(len(buiten) > 0, 'F het menu ☰ staat buiten het spelscherm (%s)' % buiten)
        check(q.evaluate("""() => [...document.body.querySelectorAll('*')].filter(el => !el.closest('#spelOverlay') && !el.matches('input,textarea,select,script,style')).every(el => getComputedStyle(el).userSelect === 'none')"""), 'F niets buiten het spelscherm is te selecteren')
        q.evaluate("() => { const b = document.createElement('b'); b.id = 'buitenTekst'; b.textContent = 'Level 1 Fabriekshal'; document.body.appendChild(b) }")
        check(q.evaluate(SELECT, '#buitenTekst') is True and q.evaluate(MENU, '#buitenTekst') is True, 'F lang drukken buiten het spelscherm: geen selectie en geen menuutje')
        check(q.evaluate("() => { const s = document.getSelection(); s.selectAllChildren(document.getElementById('buitenTekst')); return new Promise(ok => setTimeout(() => ok(document.getSelection().toString()), 100)) }") == '', 'F een selectie die er toch komt, verdwijnt meteen')
        check(q.evaluate("() => { const v = document.getElementById('proefVak'); v.focus(); v.select(); return new Promise(ok => setTimeout(() => ok(v.selectionEnd - v.selectionStart), 100)) }") > 0, 'F in een invulvak mag selecteren nog steeds')
        # ── D, E ── een pagina met swipe.js (zoals Home): met en zonder spelvenster
        q = nieuwe_pagina(ctx, 'home')
        q.goto(BASIS + 'manifest.json')
        q.evaluate("""() => new Promise(ok => { document.body.innerHTML = '<p id=tekst>Hallo vrienden</p><div class="spel-overlay" id="spelOverlay"><b id=spelTekst>Spel</b></div>'
            let n = 0; for (const src of ['spelrust.js?v=1', 'swipe.js?v=1']) { const s = document.createElement('script'); s.src = src; s.onload = () => { if (++n === 2) ok() }; document.head.appendChild(s) } })""")
        q.evaluate("() => { history.replaceState(null, '', 'index.html') }")
        VEEG = """() => { const el = document.body, mk = x => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 })
            el.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(300)], changedTouches: [mk(300)], bubbles: true }))
            el.dispatchEvent(new TouchEvent('touchmove', { touches: [mk(150)], changedTouches: [mk(150)], bubbles: true })) }"""
        q.evaluate("() => { const f = document.createElement('iframe'); f.className = 'fibro-spelvenster'; f.src = 'about:blank'; document.body.appendChild(f) }")
        q.evaluate(VEEG); q.wait_for_timeout(600)
        check(q.url.endswith('index.html'), 'D spelvenster open: vegen gaat niet naar een andere pagina (%s)' % q.url)
        # 16 dec 2026: met het spelvenster open is ook de rest van de pagina niet te selecteren (F); daarna weer wel (E)
        check(q.evaluate(SELECT, '#tekst') is True, 'F spelvenster open: ook de pagina eromheen is niet te selecteren')
        q.evaluate("() => document.querySelector('.fibro-spelvenster').remove()")
        q.wait_for_timeout(200)
        check(q.evaluate(SELECT, '#tekst') is False and q.evaluate("() => getComputedStyle(document.getElementById('tekst')).userSelect") != 'none', 'E spel dicht: tekst mag je weer selecteren')
        q.evaluate(VEEG); q.wait_for_timeout(1200)
        check(not q.url.endswith('index.html'), 'E zonder spel: vegen gaat gewoon naar Vrienden (zonder account door naar inloggen: %s)' % q.url)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
