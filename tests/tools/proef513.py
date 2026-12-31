# proef513 (27 dec 2026, Marcel): Tanks of Freedom gaat eerst rechtstreeks (p2p, echte WebRTC), met de server als reserve
# (p2pkanaal.js). Het spelkanaal is een BroadcastChannel; we tellen welke berichten daar nog overheen gaan.
#  A. de telefoons verbinden rechtstreeks; het ⚙️-menu zegt het
#  B. Einde beurt gaat rechtstreeks: niets via het spelkanaal; van lopen in de mist hoort de ander niets
#  C. de lijn valt stil zonder melding: de zet komt alsnog aan, via het spelkanaal
#  D. de ander opent het spel opnieuw: weer rechtstreeks, en hetzelfde potje
#  E. een toestel zonder WebRTC: alles via het spelkanaal, en je kunt gewoon spelen
# python3 -I proef513.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

# 31 dec 2026: speler 1 heeft het echte veld; speler 2 alleen wat hij kan zien (tanks-lijn.js). Dat laatste moet gelijk zijn
STAND = "() => { const t = window.__tanks, v = t.spel(), s = v && t.L.geheim.verberg({ ...v, gebeurd: [] }); return s && [s.kaart, s.speler, s.beurt, s.ap, s.eenheden.map(u => [u.id, u.x, u.y, u.ap]), t.online.nr(), t.online.spelId()] }"
def gelijk(a, b, ms=10000):
    for _ in range(ms // 100):
        if not a.evaluate("() => window.__tanks.bezig()") and not b.evaluate("() => window.__tanks.bezig()") and a.evaluate(STAND) == b.evaluate(STAND): return True
        a.wait_for_timeout(100)
    print(a.evaluate(STAND), b.evaluate(STAND)); return False
def lijn(q, wat, ms=15000): return wacht(q, "() => window.__tanks && window.__tanks.online.lijn() === '%s'" % wat, ms)
def tel(q): return q.evaluate("() => window.__tel")
def open_spel(q, een, kanaal):
    q.evaluate("naam => { window.__tel = 0; const bc = new BroadcastChannel(naam); bc.onmessage = e => { if (['zet', 'stand', 'vraag-stand', 'actie'].includes(e.data.event)) window.__tel++ } }", kanaal)
    start_spel(q, 'tanks-ui.js', {'kanaal': [1 if een else 2, kanaal], 'benIkSpeler1': een, 'vriendNaam': 'Tijn' if een else 'Marcel'})
    wacht(q, "() => !!window.__tanks", 10000)
def loop(q):
    q.evaluate("""() => { const t = window.__tanks, s = t.spel()
      for (const u of s.eenheden) if (u.speler === s.speler) { const v = [...t.S.bereik(s, u).values()][0]; if (v) { t.kijk(u.x, u.y); window.__loop = [[u.x, u.y], [v.x, v.y]]; return } } }""")
    for x, y in q.evaluate("() => window.__loop"):
        p = q.evaluate("([x, y]) => { window.__tanks.kijk(x, y); return window.__tanks.scherm(x, y) }", [x, y])
        q.mouse.click(p['x'], p['y']); q.wait_for_timeout(80)
def menutekst(q):
    q.locator('.tk-menu').click(); t = q.locator('.tk-laag').text_content(); q.locator('.tk-laag button').first.click(); return t

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 360, 640, has_touch=True)
        q1 = lege_spelpagina(ctx, 'speler1'); q2 = lege_spelpagina(ctx, 'speler2')
        open_spel(q1, True, 'tk513'); open_spel(q2, False, 'tk513')
        # ── A ──
        check(lijn(q1, 'direct') and lijn(q2, 'direct'), 'A allebei rechtstreeks verbonden')
        q1.locator('.tk-laag button[data-keus=kaart-crossroad]').click()
        check(wacht(q2, "() => !!window.__tanks.spel() && window.__tanks.klaar()", 10000) and gelijk(q1, q2), 'A allebei hetzelfde spel')
        check('Rechtstreeks verbonden met Tijn' in menutekst(q1), 'A het menu zegt: rechtstreeks')
        # ── B ──
        voor = (tel(q1), tel(q2)); nr = q1.evaluate("() => window.__tanks.online.nr()")
        wissel = "() => window.__tanks.spel().eenheden.filter(u => u.speler === 0).map(u => [u.x, u.y]).join()"; stond = q1.evaluate(wissel)
        loop(q1); check(gelijk(q1, q2) and q1.evaluate(wissel) != stond and q2.evaluate("() => window.__tanks.online.nr()") == nr, 'B lopen in de mist: de ander hoort er niets van')
        q1.wait_for_timeout(3500)
        q1.locator('.tk-einde').click()
        check(wacht(q2, "() => window.__tanks.spel().speler === 1", 8000) and gelijk(q1, q2) and q2.evaluate("() => window.__tanks.online.nr()") == nr + 1, 'B Einde beurt komt aan')
        check((tel(q1), tel(q2)) == voor, 'B niets via het spelkanaal (%s, %s)' % (voor, (tel(q1), tel(q2))))
        # ── C ──
        for q in (q1, q2): q.evaluate("() => { window.__echt = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = () => {} }")
        loop(q2)
        check(gelijk(q1, q2, 14000), 'C de lijn viel stil: de zet kwam toch aan')
        check(tel(q1) > voor[0] and q2.evaluate("() => window.__tanks.online.lijn()") == 'server', 'C via het spelkanaal')
        check('via de server' in menutekst(q2), 'C het menu zegt: via de server')
        for q in (q1, q2): q.evaluate("() => { RTCDataChannel.prototype.send = window.__echt }")
        check(lijn(q1, 'direct', 45000) and lijn(q2, 'direct'), 'C daarna weer rechtstreeks')
        # ── D ──
        q2.close(); q2 = lege_spelpagina(ctx, 'speler2b'); open_spel(q2, False, 'tk513')
        check(wacht(q2, "() => !!window.__tanks.spel()", 15000) and gelijk(q1, q2), 'D de ander opende opnieuw: hetzelfde potje')
        check(lijn(q1, 'direct') and lijn(q2, 'direct'), 'D weer rechtstreeks')
        q2.locator('.tk-einde').click()
        check(wacht(q1, "() => window.__tanks.spel().speler === 0", 10000) and gelijk(q1, q2), 'D en verder spelen')
        q1.close(); q2.close()
        # ── E ──
        q1 = lege_spelpagina(ctx, 'speler1e'); q2 = lege_spelpagina(ctx, 'speler2e')
        q2.evaluate("() => { delete window.RTCPeerConnection; window.RTCPeerConnection = undefined }")
        open_spel(q1, True, 'tk513e'); open_spel(q2, False, 'tk513e')
        q1.locator('.tk-laag button[data-keus=kaart-crossroad]').click()
        check(wacht(q2, "() => !!window.__tanks.spel() && window.__tanks.klaar()", 10000) and gelijk(q1, q2), 'E zonder WebRTC: meteen hetzelfde spel, zonder wachten')
        loop(q1); q1.wait_for_timeout(200); wacht(q1, "() => !window.__tanks.bezig()", 5000); q1.locator('.tk-einde').click()
        check(wacht(q2, "() => window.__tanks.spel().speler === 1", 8000) and gelijk(q1, q2) and q1.evaluate("() => window.__tanks.online.lijn()") == 'server', 'E alles via het spelkanaal')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
