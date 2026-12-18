# proef471 (18 dec 2026, Marcel: "werkt mijn level builder ook op lichte/trage telefoons?"): de leveleditor op een
# trage telefoon (leveleditor.js, levelproef.js, uitTeSpelenLos in platformmotor.js).
#  A. de controle "is het einde te halen?" werkt nog (✅), ook na tekenen (in stukjes, uitTeSpelenLos)
#  B. veel vingerbewegingen tegelijk = hooguit één keer per beeldje tekenen (niet bij elke beweging opnieuw)
#  C. in de lichte stand (window.stekkyLicht.aan) tekent de editor met gewone scherpte, ook op een scherp scherm (2x);
#     zonder lichte stand blijft het 2x
#  D. geen paginafouten
# Op de oude versie mislukken B en C (de editor tekende bij elke beweging en altijd op 2x).
# python3 -I proef471.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

LICHT = "window.stekkyLicht = { aan: true, reden: 'test' }"

def open_editor(b, licht):
    ctx = context(b, 360, 740, has_touch=True, device_scale_factor=2)
    if licht: ctx.add_init_script(LICHT)
    q = lege_spelpagina(ctx, 'licht' if licht else 'gewoon')
    start_spel(q, 'sprongbot-ui.js?v=1', {'solo': 'record:7'})
    wacht(q, "() => !document.querySelector('.spb-bord').hidden", 8000)
    q.click('.spb-maak')
    wacht(q, "() => document.querySelector('.lved') && document.querySelector('.lved').dataset.status === 'goed'", 6000)
    return ctx, q

def scherpte(q):
    return q.evaluate("() => { const c = document.querySelector('.lved-veld canvas'); return c.width / c.getBoundingClientRect().width }")

try:
    with sync_playwright() as p:
        b = browser(p)
        # ── zonder lichte stand ──
        ctx, q = open_editor(b, False)
        check(abs(scherpte(q) - 2) < 0.05, 'C zonder lichte stand: 2x scherp (%.2f)' % scherpte(q))
        # ── B ── 40 bewegingen met twee vingers in één keer: tel hoe vaak het hele veld opnieuw getekend wordt
        n = q.evaluate("""async () => {
            const v = document.querySelector('.lved-veld'), c = v.querySelector('canvas'), r = v.getBoundingClientRect()
            const ctx = c.getContext('2d'), echt = ctx.fillRect.bind(ctx); let keer = 0
            ctx.fillRect = (x, y, w, h) => { if (x === 0 && y === 0 && w === c.width && h === c.height) keer++; return echt(x, y, w, h) }
            const ev = (soort, id, x, y) => v.dispatchEvent(new PointerEvent(soort, { pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, cancelable: true, buttons: 1 }))
            ev('pointerdown', 1, 100, 200); ev('pointerdown', 2, 200, 200)
            keer = 0
            for (let i = 0; i < 40; i++) { ev('pointermove', 1, 100 - i, 200); ev('pointermove', 2, 200 + i, 200) }
            const meteen = keer
            await new Promise(k => requestAnimationFrame(() => requestAnimationFrame(k)))
            ev('pointerup', 1, 60, 200); ev('pointerup', 2, 240, 200)
            ctx.fillRect = echt
            return [meteen, keer] }""")
        check(n[0] == 0 and 1 <= n[1] <= 3, 'B 80 bewegingen: %d keer meteen getekend, %d keer in totaal (per beeldje)' % (n[0], n[1]))
        # ── A ── tekenen, daarna komt de controle nog steeds terug
        q.click('.lved-tab[data-groep="blokken"]'); q.click('.lved-item[data-teken="#"]')
        q.evaluate("""() => { const v = document.querySelector('.lved-veld'), r = v.getBoundingClientRect()
            const ev = (soort, x) => v.dispatchEvent(new PointerEvent(soort, { pointerId: 5, pointerType: 'touch', clientX: r.left + x, clientY: r.top + r.height * 0.3, bubbles: true, cancelable: true, buttons: 1 }))
            ev('pointerdown', 40); for (let x = 40; x < 200; x += 8) ev('pointermove', x); ev('pointerup', 200) }""")
        check(wacht(q, "() => document.querySelector('.lved').dataset.status === 'goed' && document.querySelector('.lved-status').textContent.includes('✅')", 6000),
              'A na het tekenen: ✅ het einde is te halen')
        ctx.close()
        # ── C ── met lichte stand
        ctx, q = open_editor(b, True)
        check(abs(scherpte(q) - 1) < 0.05, 'C lichte stand: gewone scherpte (%.2f)' % scherpte(q))
        check(q.evaluate("() => document.querySelector('.lved').dataset.status === 'goed'"), 'A lichte stand: ✅ het einde is te halen')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
