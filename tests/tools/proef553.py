# proef553 (31 dec 2026, Marcel): HexGP 🏁 het eindbeeld (hexgl-beeld.js), voor het beste beeld op een telefoon.
#  A. op een scherp telefoonscherm tekent HexGP met meer puntjes dan één per schermpunt, en het beeld blijft even groot
#     op de pc bij Ultra 1,5 (geen kartelrandjes) en een zachter motorlicht
#  B. neon gloeit: naast de lichtlijnen is het beeld lichter dan zonder gloed; de hoeken zijn donker en niet grijs
#  C. een boost geeft een snelheidsvervaging die daarna weer weggaat; bij "minder beweging" niet
#  D. hapert het, dan gaat het beeld lager en weer hoog, zonder dat er iets misgaat; Laag tekent licht en zonder gloed
#  E. Klassiek houdt het oude beeld    F. winnen van de computer geeft snippers    G. geen paginafouten
# Op de oude versie mislukt alles (hexgl-beeld.js bestond niet).
# python3 -I proef553.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

ZET = "([k, look]) => { localStorage.setItem('fibro_hexgl_baan', 'stad'); localStorage.setItem('fibro_hexgl_instellingen', JSON.stringify({ kwaliteit: k, klasse: 0, look, automatisch: false })) }"
def open_spel(b, kwaliteit=1, look='neon', **extra):
    ctx = context(b, 640, 360, has_touch=True, device_scale_factor=2, **extra)
    q = lege_spelpagina(ctx, 'hexgp'); q.evaluate(ZET, [kwaliteit, look])
    start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
    check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000), 'geladen (kwaliteit %s, %s)' % (kwaliteit, look))
    q.evaluate("""() => { const h = window.__hexgl.hexGL(); h.active = false; h.eindbeeld && h.eindbeeld.tempo(0, false)
        window.teken = () => { h.composers.game.render(0); const g = h.renderer.context, b = h.width, k = h.height, p = new Uint8Array(b * k * 4); g.readPixels(0, 0, b, k, g.RGBA, g.UNSIGNED_BYTE, p); return { b, k, p } }
        window.som = () => { const { b, k, p } = window.teken(); let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i] + p[i + 1] + p[i + 2]; return s / (b * k * 3) }
        window.eind = () => h.composers.game.passes[h.composers.game.passes.length - 1].uniforms }""")
    return ctx, q

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx, q = open_spel(b)
        r = q.evaluate("() => { const h = window.__hexgl.hexGL(), c = h.canvas, m = c.getBoundingClientRect(), d = c.parentElement.getBoundingClientRect(); return [h.width / m.width, Math.abs(m.width - d.width)] }")
        check(abs(r[0] - 1.6) < 0.02 and r[1] < 2, 'A 1,6 puntjes per schermpunt, en het beeld vult het scherm (%s)' % r)
        met, zonder = q.evaluate("() => { const a = window.som(), u = window.eind(), g = u.gloed.value; u.gloed.value = 0; const z = window.som(); u.gloed.value = g; return [a, z] }")
        check(met > zonder * 1.01 and met > 5, 'B het neon gloeit (%.1f tegen %.1f)' % (met, zonder))
        t = q.evaluate("() => { const e = window.__hexgl.hexGL().eindbeeld, a = []; for (let i = 0; i < 40; i++) e.tempo(1, true); a.push(window.eind().tempo.value, window.som()); for (let i = 0; i < 80; i++) e.tempo(0.3, false); a.push(window.eind().tempo.value); return a }")
        check(t[0] > 0.9 and t[1] > 5 and t[2] == 0, 'C een boost vervaagt de randen, daarna is het weer scherp (%s)' % t)
        d = q.evaluate("() => { const h = window.__hexgl.hexGL(), a = []; for (const s of [0.75, 0.55, 1]) { h.zetScherpte(s); a.push([h.width, window.som() > 5]) } return a }")
        check([x[0] for x in d] == [768, 563, 1024] and all(x[1] for x in d), 'D lager en weer hoog beeld (%s)' % d)
        ctx.close()
        ctx, q = open_spel(b, 1, 'neon', reduced_motion='reduce')
        check(q.evaluate("() => { const e = window.__hexgl.hexGL().eindbeeld; for (let i = 0; i < 40; i++) e.tempo(1, true); return window.eind().tempo.value }") == 0, 'C minder beweging: geen vervaging')
        ctx.close()
        ctx, q = open_spel(b, 0)
        check(q.evaluate("() => [window.__hexgl.hexGL().width, window.eind().gloed.value, !window.__hexgl.hexGL().extras.gloed, window.som() > 5]") == [320, 0, True, True], 'D Laag: weinig puntjes en geen gloed')
        ctx.close()
        ctx = context(b, 640, 360); q = lege_spelpagina(ctx, 'pc'); q.evaluate(ZET, [3, 'neon'])
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000) and q.evaluate("() => [window.__hexgl.hexGL().width, !!window.__hexgl.hexGL().extras.gloed, !!window.__hexgl.weglicht()]") == [960, True, True], 'A pc bij Ultra: anderhalf keer zoveel puntjes breed, met gloed en motorlicht')
        ctx.close()
        ctx, q = open_spel(b, 1, 'klassiek')
        check(q.evaluate("() => [!window.__hexgl.hexGL().eindbeeld, !!window.eind().tHex, window.som() > 5]") == [True, True, True], 'E Klassiek: het beeld van HexGL')
        ctx.close()
        ctx, q = open_spel(b)
        q.evaluate("() => { window.__hexgl.hexGL().active = true; window.__hexgl.naarMenu() }")
        hexgp_meer(q, 'computer'); q.locator('.hx-laag button[data-keus=computer]').click(); q.locator('.hx-laag button[data-keus=makkelijk]').click(); q.locator('.hx-laag button[data-keus=aantal-1]').click(); hexgp_door(q)
        check(wacht(q, "() => window.__hexgl.race() && window.__hexgl.hexGL().components.shipControls.active", 40000), 'F de race is begonnen')
        check(q.evaluate("() => !!window.__hexgl.weglicht()"), 'F het motorlicht op de weg is er')
        q.evaluate("() => window.__hexgl.einde(30000, true)")
        check(wacht(q, "() => document.querySelector('canvas.fst')", 5000), 'F gewonnen: snippers')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'onverwachte fout: %r' % e)
klaar()
