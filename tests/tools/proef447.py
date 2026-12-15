# proef447 (15 dec 2026, Marcel): het sjabloon voor een platformspel (sjabloon-platform-ui.js, BLAUWDRUK-PLATFORM.md).
# Het beginspel "Springer" dat Stekky Studio voor een nieuw platformspel neerzet, moet meteen speelbaar zijn:
#  A. startscherm met de knop; na de knop: punten en 3 levens
#  B. vinger naar rechts schuiven = lopen (platformvinger.js); loslaten = stoppen
#  C. tikken = springen
#  D. ❓ laat de spelregels zien, en terug
#  E. game over: de score gaat naar solo.nieuweScore (scorebord) en ↻ Opnieuw spelen werkt
#  F. pc: pijltje = lopen, een korte druk op spatie = springen
#  G. zonder plaatje tekent het zelf (er komt iets op het doek), en geen paginafouten
# Op de oude versie mislukt alles (het sjabloon bestond niet).
# python3 -I proef447.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

STAND = "document.querySelector('.sjp').sjpStand()"
def vinger(q, soort, id, x, y):
    q.evaluate("""([soort, id, x, y]) => { const c = document.querySelector('.sjp canvas'), r = c.getBoundingClientRect()
        c.dispatchEvent(new PointerEvent(soort, { pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, buttons: soort === 'pointerup' ? 0 : 1 })) }""", [soort, id, x, y])
def x(q): return q.evaluate("() => " + STAND + ".w.speler.x")

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 360, 740, has_touch=True)
        q = lege_spelpagina(ctx, 'sjabloonplatform')
        start_spel(q, 'sjabloon-platform-ui.js?v=1', {'solo': 'record:7'})
        # ── A ──
        check(wacht(q, "() => getComputedStyle(document.querySelector('.sjp-bord')).display !== 'none' && document.querySelector('.sjp-start').textContent.length > 0", 8000), 'A startscherm')
        q.click('.sjp-start')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.sjp-bord')).display === 'none' && document.querySelector('.sjp-levens').textContent === '❤️❤️❤️' && document.querySelector('.sjp-score').textContent.includes('0')", 3000), 'A gestart: score en 3 levens')
        q.wait_for_timeout(500)
        # ── G ── het tekent zelf
        check(q.evaluate("""() => { const c = document.querySelector('.sjp canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
            const kleuren = new Set(); for (let i = 0; i < d.length; i += 4 * 97) kleuren.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return kleuren.size >= 3 }"""), 'G zonder plaatje tekent het zelf')
        # ── B ──
        x0 = x(q)
        vinger(q, 'pointerdown', 1, 120, 500)
        for dx in (10, 20, 30, 40): vinger(q, 'pointermove', 1, 120 + dx, 500); q.wait_for_timeout(16)
        q.wait_for_timeout(450)
        x1 = x(q)
        check(x1 > x0 + 1.5, 'B schuiven naar rechts = lopen (%.2f -> %.2f)' % (x0, x1))
        vinger(q, 'pointerup', 1, 160, 500); q.wait_for_timeout(500)
        x2 = x(q); q.wait_for_timeout(300)
        check(abs(x(q) - x2) < 0.05, 'B loslaten = stoppen')
        # ── C ──
        q.wait_for_timeout(300)
        vinger(q, 'pointerdown', 2, 200, 400); q.wait_for_timeout(60); vinger(q, 'pointerup', 2, 200, 400)
        check(wacht(q, "() => " + STAND + ".w.speler.vy < 0 || !" + STAND + ".w.speler.opGrond", 1500), 'C tik = springen')
        # ── D ──
        q.click('.sjp-hulp')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.sjp-bord')).display !== 'none' && document.querySelector('.sjp-sub').textContent.length > 60", 2000), 'D de spelregels')
        q.click('.sjp-start'); q.wait_for_timeout(200); q.click('.sjp-start')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.sjp-bord')).display === 'none'", 2000), 'D terug en weer spelen')
        # ── E ──
        q.evaluate("() => { const s = " + STAND + "; s.levens = 1; s.punten = 60; s.w.speler.y = 99 }")
        check(wacht(q, "() => getComputedStyle(document.querySelector('.sjp-bord')).display !== 'none' && document.querySelector('.sjp-start').textContent.includes('↻') && (window.__scores || []).length === 1 && window.__scores[0] === 60", 4000),
              'E game over: score naar het scorebord (%s) en ↻ Opnieuw spelen' % q.evaluate("() => JSON.stringify(window.__scores)"))
        q.click('.sjp-start')
        check(wacht(q, "() => getComputedStyle(document.querySelector('.sjp-bord')).display === 'none' && " + STAND + ".levens === 3 && " + STAND + ".punten === 0", 2000), 'E opnieuw spelen')
        # ── F ── pc
        ctx2 = context(b, 1366, 768)
        q2 = lege_spelpagina(ctx2, 'pc')
        start_spel(q2, 'sjabloon-platform-ui.js?v=1', {'solo': 'record:7'})
        wacht(q2, "() => getComputedStyle(document.querySelector('.sjp-bord')).display !== 'none'", 6000); q2.click('.sjp-start'); q2.wait_for_timeout(600)
        x0 = x(q2)
        q2.keyboard.down('ArrowRight'); q2.wait_for_timeout(400); q2.keyboard.up('ArrowRight'); q2.wait_for_timeout(300)
        check(x(q2) > x0 + 1.5, 'F pijltje = lopen')
        q2.keyboard.press('Space')
        check(wacht(q2, "() => " + STAND + ".w.speler.vy < -3", 1500), 'F korte druk op spatie = springen')
        ctx.close(); ctx2.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
