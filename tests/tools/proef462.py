# proef462.py (17 dec 2026, Marcel: "Kan je Stekky ook optimaliseren voor lichtere/trage telefoons"): de lichte stand
# (lichtestand.js) gaat vanzelf aan op een telefoon met weinig geheugen, en doet dan alsof "minder beweging" aan staat.
# De proefpagina (lsproef.html) heeft een draaiend blokje dat stopt met @media (prefers-reduced-motion: reduce), en
# zet na het laden nog een eigen <style> neer met zo'n regel (zoals de spellen en widgets doen).
#   A  weinig geheugen (deviceMemory 2): licht aan, matchMedia zegt "minder beweging", beide CSS-regels werken
#   B  gewoon toestel (deviceMemory 8): niets verandert
#   C  op de echte Home (index.html) met weinig geheugen: licht aan en geen paginafouten
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PAGINA = ('<!DOCTYPE html><html><head><meta charset="UTF-8"><script src="lichtestand.js?v=1"></script>'
          '<style>#blok{animation:draai 1s linear infinite}@keyframes draai{to{transform:rotate(360deg)}}'
          '@media (prefers-reduced-motion: reduce){#blok{animation:none}}</style></head><body>'
          '<div id="blok" style="width:50px;height:50px;background:#8b3fd1"></div><div id="laat">laat</div>'
          '<script>setTimeout(() => { const s = document.createElement("style");'
          ' s.textContent = "#laat{color:rgb(1,2,3)}@media (prefers-reduced-motion: reduce){#laat{color:rgb(9,9,9)}}";'
          ' document.head.appendChild(s); window.klaar = true }, 300)</script></body></html>')


def geheugen(ctx, gb):
    ctx.add_init_script("Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => %d, configurable: true })" % gb)


ANIM = "() => getComputedStyle(document.getElementById('blok')).animationName"
LAAT = "() => getComputedStyle(document.getElementById('laat')).color"

try:
    with sync_playwright() as p:
        b = browser(p)
        for wie, gb in (('A', 2), ('B', 8)):
            ctx = context(b)
            geheugen(ctx, gb)
            ctx.route(re.compile(r'.*/lsproef\.html.*'), lambda r: r.fulfill(status=200, content_type='text/html', body=PAGINA))
            q = nieuwe_pagina(ctx, wie)
            q.goto(BASIS + 'lsproef.html')
            wacht(q, "() => window.klaar === true", 5000)
            aan = q.evaluate("() => window.stekkyLicht.aan")
            mm = q.evaluate("() => matchMedia('(prefers-reduced-motion: reduce)').matches")
            klas = q.evaluate("() => document.documentElement.classList.contains('stekky-licht')")
            if wie == 'A':
                check(aan and klas, 'A weinig geheugen: lichte stand aan (%s)' % q.evaluate("() => window.stekkyLicht.reden"))
                check(mm, 'A matchMedia zegt "minder beweging"')
                check(q.evaluate("() => matchMedia('(prefers-reduced-motion: no-preference)').matches") is False, 'A en niet "geen voorkeur"')
                check(q.evaluate(ANIM) == 'none', 'A het blokje draait niet meer (CSS in de pagina)')
                check(q.evaluate(LAAT) == 'rgb(9, 9, 9)', 'A ook een stijl die later op de pagina komt (%s)' % q.evaluate(LAAT))
            else:
                check(not aan and not klas, 'B gewoon toestel: geen lichte stand')
                check(not mm, 'B matchMedia gewoon')
                check(q.evaluate(ANIM) == 'draai', 'B het blokje draait')
                check(q.evaluate(LAAT) == 'rgb(1, 2, 3)', 'B de late stijl gewoon')
            ctx.close()

        # ── C ── echte Home met weinig geheugen
        ctx = context(b)
        geheugen(ctx, 2)
        nep_supabase(ctx, lambda route, url, body: None)
        inloggen(ctx, sessie('11111111-1111-4111-8111-111111111111'))
        q = nieuwe_pagina(ctx, 'C')
        q.goto(BASIS + 'index.html')
        check(wacht(q, "() => document.readyState === 'complete'", 15000), 'C Home laadt')
        q.wait_for_timeout(1500)
        check(q.evaluate("() => !!(window.stekkyLicht && window.stekkyLicht.aan)"), 'C Home staat licht')
        check(q.evaluate("() => matchMedia('(prefers-reduced-motion: reduce)').matches"), 'C Home: minder beweging')
        ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
