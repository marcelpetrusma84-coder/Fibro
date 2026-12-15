# proef445 (15 dec 2026, Marcel): Sprongbot samen met een vriend (twee telefoons, via spelnet.js en het spelkanaal).
#  A. Marcel (host) ziet "Samen met Tijn" en kan op Start drukken zodra Tijn er is; Tijn wacht op Marcel
#  B. na Start spelen ze allebei in level 1 en zien ze elkaars robot (Tijn ziet Marcel lopen)
#  C. Tijn pakt een munt: bij Marcel is hij ook weg en de punten (samen) gaan bij allebei omhoog
#  D. Tijn bouwt een blok: Marcel ziet het ook
#  E. allebei bij de deur = level gehaald, en dan staan ze allebei in level 2
#  F. dubbel springen met twee tikken
#  G. geen paginafouten
# Op de oude versie mislukt alles (Sprongbot kon alleen alleen).
# python3 -I proef445.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

STAND = "document.querySelector('.spb').spbStand()"
def vinger(q, soort, id, x, y):
    q.evaluate("""([soort, id, x, y]) => { const d = document.querySelector('.spb'), r = d.getBoundingClientRect()
        d.dispatchEvent(new PointerEvent(soort, { pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, buttons: soort === 'pointerup' ? 0 : 1 })) }""", [soort, id, x, y])
def tik(q, id, x=200, y=500):
    vinger(q, 'pointerdown', id, x, y); q.wait_for_timeout(40); vinger(q, 'pointerup', id, x, y)

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 844, has_touch=True)
        m = lege_spelpagina(ctx, 'Marcel'); t = lege_spelpagina(ctx, 'Tijn')
        start_spel(m, 'sprongbot-ui.js?v=1', {'kanaal': [1, 'spb445'], 'benIkSpeler1': True, 'vriendNaam': 'Tijn'})
        start_spel(t, 'sprongbot-ui.js?v=1', {'kanaal': [2, 'spb445'], 'benIkSpeler1': False, 'vriendNaam': 'Marcel'})
        # ── A ──
        check(wacht(m, "() => document.querySelector('.spb-sub').textContent.includes('Samen met Tijn') && !document.querySelector('.spb-start').disabled && document.querySelector('.spb-start').textContent.includes('Start')", 20000),
              'A Marcel: Samen met Tijn, en Start kan (%s)' % m.evaluate("() => document.querySelector('.spb-start').textContent"))
        check(wacht(t, "() => document.querySelector('.spb-uitleg').textContent.includes('Wachten tot Marcel op Start drukt') && document.querySelector('.spb-start').hidden", 5000), 'A Tijn wacht op Marcel')
        m.click('.spb-start')
        # ── B ──
        check(wacht(m, "() => document.querySelector('.spb-bord').hidden && " + STAND + ".fase === 'speel'", 8000) and wacht(t, "() => document.querySelector('.spb-bord').hidden && " + STAND + ".fase === 'speel' && " + STAND + ".levelNr === 0", 8000),
              'B allebei in level 1')
        x0 = m.evaluate("() => " + STAND + ".w.speler.x")
        vinger(m, 'pointerdown', 1, 150, 600)
        for dx in (10, 20, 30): vinger(m, 'pointermove', 1, 150 + dx, 600); m.wait_for_timeout(16)
        m.wait_for_timeout(350); vinger(m, 'pointerup', 1, 180, 600)
        x1 = m.evaluate("() => " + STAND + ".w.speler.x")
        check(x1 > x0 + 1, 'B Marcel loopt (%.2f -> %.2f)' % (x0, x1))
        check(wacht(t, "() => { const a = " + STAND + ".samen.ander; return a && Math.abs(a.x - %f) < 0.6 }" % x1, 5000), 'B Tijn ziet Marcel op zijn nieuwe plek')
        # ── C ── Tijn pakt een munt
        t.evaluate("() => { const s = " + STAND + ", mu = s.w.munten[0]; s.w.speler.x = mu.x; s.w.speler.y = mu.y + 0.4; s.w.speler.vy = 0 }")
        check(wacht(m, "() => " + STAND + ".w.munten[0].weg && " + STAND + ".punten === 10", 6000), 'C de munt is ook bij Marcel weg en Marcel telt 10 punten')
        check(wacht(t, "() => " + STAND + ".punten === 10 && document.querySelector('.spb-punten').textContent === '10'", 6000), 'C Tijn ziet ook 10 punten')
        # ── D ── Tijn bouwt een blok
        t.click('.spb-bouw')
        ZOEK_B = "() => { const r = " + STAND + ".w.lv.rijen; for (let y = 0; y < r.length; y++) { const x = r[y].indexOf('B'); if (x >= 0) return [x, y] } return null }"
        for i, (x, y) in enumerate([(300, 300), (200, 250), (100, 200), (250, 380), (150, 420)]):   # een leeg vakje zoeken
            tik(t, 7 + i, x, y); t.wait_for_timeout(120)
            if t.evaluate(ZOEK_B): break
        blok = t.evaluate("() => { const r = " + STAND + ".w.lv.rijen; for (let y = 0; y < r.length; y++) { const x = r[y].indexOf('B'); if (x >= 0) return [x, y] } return null }")
        check(blok is not None, 'D Tijn zet een blok neer (%s)' % blok)
        if blok: check(wacht(m, "() => " + STAND + ".w.lv.rijen[%d][%d] === 'B'" % (blok[1], blok[0]), 6000), 'D Marcel ziet het blok ook')
        t.click('.spb-bouw')
        # ── E ── allebei bij de deur
        for q in (m, t): q.evaluate("() => { const s = " + STAND + ", d = s.w.lv.deur; s.samen.ikAf = 0; s.w.speler.x = d.x; s.w.speler.y = d.y; s.w.speler.vy = 0 }")
        check(wacht(m, "() => " + STAND + ".levelNr === 1 && " + STAND + ".fase === 'speel'", 10000) and wacht(t, "() => " + STAND + ".levelNr === 1 && " + STAND + ".fase === 'speel'", 10000),
              'E level gehaald: allebei in level 2')
        check(wacht(t, "() => document.querySelector('.spb-level').textContent.includes('Level 2') && document.querySelector('.spb-level').textContent.includes('Stekelput')", 3000), 'E Tijn ziet Level 2 · Stekelput')
        # ── F ── dubbel springen
        m.wait_for_timeout(1500)
        tik(m, 20); m.wait_for_timeout(220); tik(m, 21)
        check(wacht(m, "() => " + STAND + ".w.speler.dubbel === 0", 2000), 'F twee tikken = dubbel springen')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
