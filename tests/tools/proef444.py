# proef444 (15 dec 2026, Marcel): Sprongbot, het platformspel (sprongbot-ui.js), goed te spelen op een telefoon.
#  A. het startscherm met ▶ Start en ❓ Spelregels; na Start is het bord weg en zie je punten, level en 3 levens
#  B. vinger naar rechts schuiven = de robot loopt naar rechts (en blijft lopen zolang je vasthoudt); loslaten = stoppen
#  C. tikken = springen
#  D. 🧱 bouwen: het spel staat stil, tik = een blok, nog een tik op hetzelfde vakje = weer weg; nog eens 🧱 = verder
#  E. ❓ laat de spelregels zien en ▶ speelt verder
#  F. game over: solo.nieuweScore krijgt de score, en ↻ Opnieuw spelen staat klaar
#  G. Marcels plaatjes (de atlas, de achtergrond en het startscherm) worden geladen
#  H. op een pc met het toetsenbord: blijft netjes op de grond staan, pijltje = lopen, spatie = springen
#  I. geen paginafouten
# Op de oude versie mislukt alles (Sprongbot bestond niet).
# python3 -I proef444.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

STAND = "document.querySelector('.spb').spbStand()"
def vinger(q, soort, id, x, y):
    q.evaluate("""([soort, id, x, y]) => { const d = document.querySelector('.spb'), r = d.getBoundingClientRect()
        d.dispatchEvent(new PointerEvent(soort, { pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, buttons: soort === 'pointerup' ? 0 : 1 })) }""", [soort, id, x, y])

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'sprongbot')
        start_spel(q, 'sprongbot-ui.js?v=1', {'solo': 'record:7'})
        # ── A ──
        check(wacht(q, "() => !document.querySelector('.spb-bord').hidden && document.querySelector('.spb-start').textContent.includes('Start') && document.querySelector('.spb-regels').textContent.includes('Spelregels')", 8000),
              'A startscherm met Start en Spelregels')
        q.click('.spb-start')
        check(wacht(q, "() => document.querySelector('.spb-bord').hidden && document.querySelector('.spb-levens').textContent === '❤❤❤' && document.querySelector('.spb-level').textContent.includes('Fabriekshal')", 4000),
              'A gestart: 3 levens en het eerste level')
        check(wacht(q, "() => ['tegels.webp', 'achtergrond.webp', 'start.webp'].every(n => performance.getEntriesByType('resource').some(e => e.name.includes('assets/sprongbot/' + n) && (e.responseStatus || 200) === 200))", 6000),
              'G de plaatjes van Marcel zijn geladen')
        q.wait_for_timeout(600)
        # ── B ── schuiven
        x0 = q.evaluate("() => " + STAND + ".w.speler.x")
        vinger(q, 'pointerdown', 1, 150, 600)
        for dx in (10, 20, 30, 40): vinger(q, 'pointermove', 1, 150 + dx, 600); q.wait_for_timeout(16)
        q.wait_for_timeout(500)
        x1, kijk = q.evaluate("() => [" + STAND + ".w.speler.x, " + STAND + ".w.speler.kijk]")
        check(x1 > x0 + 1.5 and kijk == 1, 'B schuiven naar rechts = lopen (%.2f -> %.2f)' % (x0, x1))
        q.wait_for_timeout(300)
        x2 = q.evaluate("() => " + STAND + ".w.speler.x")
        check(x2 > x1 + 0.5, 'B blijft lopen zolang je vasthoudt')
        vinger(q, 'pointerup', 1, 190, 600)
        q.wait_for_timeout(500)
        x3 = q.evaluate("() => " + STAND + ".w.speler.x"); q.wait_for_timeout(300)
        check(abs(q.evaluate("() => " + STAND + ".w.speler.x") - x3) < 0.05, 'B loslaten = stoppen')
        # ── C ── tik = springen
        vinger(q, 'pointerdown', 2, 200, 500); q.wait_for_timeout(60); vinger(q, 'pointerup', 2, 200, 500)
        check(wacht(q, "() => " + STAND + ".w.speler.vy < 0 || !" + STAND + ".w.speler.opGrond", 1500), 'C tik = springen')
        q.wait_for_timeout(1200)
        # ── D ── bouwen
        q.click('.spb-bouw')
        check(wacht(q, "() => " + STAND + ".bouwen === true && document.querySelector('.spb-bouw').classList.contains('aan') && getComputedStyle(document.querySelector('.spb-bouwtip')).display !== 'none'", 2000), 'D bouwen staat aan')
        xs = q.evaluate("() => " + STAND + ".w.speler.x"); q.wait_for_timeout(300)
        check(q.evaluate("() => " + STAND + ".w.speler.x") == xs, 'D het spel staat stil')
        vinger(q, 'pointerdown', 3, 300, 300); q.wait_for_timeout(50); vinger(q, 'pointerup', 3, 300, 300)
        check(wacht(q, "() => " + STAND + ".w.blokken === 1", 1500), 'D tik = een blok')
        vinger(q, 'pointerdown', 4, 300, 300); q.wait_for_timeout(50); vinger(q, 'pointerup', 4, 300, 300)
        check(wacht(q, "() => " + STAND + ".w.blokken === 0", 1500), 'D nog een tik op hetzelfde vakje = weer weg')
        vinger(q, 'pointerdown', 5, 300, 300); q.wait_for_timeout(50); vinger(q, 'pointerup', 5, 300, 300)
        q.click('.spb-bouw')
        check(wacht(q, "() => " + STAND + ".bouwen === false && " + STAND + ".w.blokken === 1", 2000), 'D nog eens 🧱 = verder spelen (het blok blijft staan)')
        # ── E ── spelregels
        q.click('.spb-hulp')
        check(wacht(q, "() => !document.querySelector('.spb-bord').hidden && document.querySelectorAll('.spb-regeltekst p').length >= 5 && document.querySelector('.spb-start').textContent.includes('Verder')", 2000), 'E de spelregels')
        q.click('.spb-start')
        check(wacht(q, "() => document.querySelector('.spb-bord').hidden", 2000), 'E verder spelen')
        # ── F ── game over
        q.evaluate("() => { const s = " + STAND + "; s.levens = 1; s.w.speler.y = 99 }")
        check(wacht(q, "() => !document.querySelector('.spb-bord').hidden && document.querySelector('.spb-start').textContent.includes('Opnieuw') && (window.__scores || []).length === 1", 4000),
              'F game over: score naar solo.nieuweScore (%s) en Opnieuw spelen' % q.evaluate("() => JSON.stringify(window.__scores)"))
        q.click('.spb-start')
        check(wacht(q, "() => document.querySelector('.spb-bord').hidden && " + STAND + ".levens === 3", 2000), 'F opnieuw spelen')
        # ── H ── pc met toetsenbord (15 dec 2026, Marcel: "het poppetje gedraagt zich gek" op de pc)
        ctx = context(b, 1366, 768)
        q = lege_spelpagina(ctx, 'pc')
        start_spel(q, 'sprongbot-ui.js?v=1', {'solo': 'record:7'})
        wacht(q, "() => !document.querySelector('.spb-bord').hidden", 6000); q.click('.spb-start'); q.wait_for_timeout(600)
        grond = [q.evaluate("() => " + STAND + ".w.speler.opGrond") for _ in range(12) if not q.wait_for_timeout(40)]
        check(all(grond), 'H stilstaan: steeds op de grond (%s)' % grond)
        x0 = q.evaluate("() => " + STAND + ".w.speler.x")
        q.keyboard.down('ArrowRight'); q.wait_for_timeout(500); q.keyboard.up('ArrowRight'); q.wait_for_timeout(300)
        x1 = q.evaluate("() => " + STAND + ".w.speler.x")
        check(x1 > x0 + 2 and q.evaluate("() => " + STAND + ".fase") == 'speel', 'H pijltje rechts = lopen (%.2f -> %.2f), niet in een put' % (x0, x1))
        q.keyboard.press('Space')
        check(wacht(q, "() => " + STAND + ".w.speler.vy < -3", 1500), 'H spatie = springen')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
