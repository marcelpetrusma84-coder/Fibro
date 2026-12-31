# proef551 (31 dec 2026, Marcel): spelgevoel.js in de spellen (BLAUWDRUK-EFFECTEN.md).
#  A. Sprongbot: een sprong geeft stof; een vijand raken = even stil, een schok en deeltjes, en daarna speelt het door
#  B. Sprongbot: game over gloeit na en stopt dan vanzelf; opnieuw spelen begint schoon
#  C. het platform-sjabloon (de basis van elk platformspel uit Studio) doet hetzelfde
#  D. "minder beweging": niet schudden of stilstaan, wel een paar deeltjes
#  E. Torenbouw: een misser schudt het veld    F. het arcade-sjabloon: geraakt = vonken    G. geen paginafouten
# Op de oude versie mislukt alles (spelgevoel.js bestond niet).
# python3 -I proef551.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

FOTO = os.environ.get('PROEF_FOTO')
# zet een vijand vlak onder een vallende speler, en onthoud wat er te zien was
STOMP = """([doos, stand, gevoel]) => { const d = document.querySelector(doos), s = d[stand](), fx = d[gevoel], w = s.w, p = w.speler
    window.__g = { stil: false, schok: 0, deel: 0 }
    const kijk = () => { __g.stil ||= fx.stil(); __g.schok = Math.max(__g.schok, fx.kracht()); __g.deel = Math.max(__g.deel, fx.aantal()); if (performance.now() < eind) requestAnimationFrame(kijk) }
    const eind = performance.now() + 2500; requestAnimationFrame(kijk)
    const v = w.vijanden[0] || { t: 0, vx: 0 }; if (!w.vijanden.length) w.vijanden.push(v)
    Object.assign(v, { x: p.x, y: p.y, vx: 0, vy: 0, dood: false, stil: true }); p.y -= 2.2; p.vy = 4; p.opGrond = false }"""

def stomp(q, doos, stand, gevoel, naam, rustig=False):
    q.evaluate(STOMP, [doos, stand, gevoel])
    raak = wacht(q, "() => document.querySelector('%s').%s().w.vijanden[0].dood" % (doos, stand), 4000)
    if FOTO and not rustig: q.wait_for_timeout(120); q.screenshot(path='%s/%s.png' % (FOTO, naam[0]))
    q.wait_for_timeout(500)
    g = q.evaluate("() => window.__g")
    if rustig: check(raak and not g['stil'] and g['schok'] == 0 and 0 < g['deel'] < 12, naam + ': rustig (%s)' % g)
    else: check(raak and g['stil'] and g['schok'] > 0.05 and g['deel'] >= 10, naam + ': even stil, een schok en deeltjes (%s)' % g)
    t = "document.querySelector('%s').%s().w.tijd" % (doos, stand)
    t0 = q.evaluate('() => ' + t)
    check(wacht(q, '() => %s > %s + 0.2' % (t, t0), 4000), naam + ': het spel gaat daarna gewoon verder')

try:
    with sync_playwright() as p:
        b = browser(p)
        for rustig in (False, True):
            ctx = context(b, 390, 844, has_touch=True, **({'reduced_motion': 'reduce'} if rustig else {}))
            q = lege_spelpagina(ctx, 'sprongbot')
            start_spel(q, 'sprongbot-ui.js?v=1', {'solo': 'record:7'})
            wacht(q, "() => !document.querySelector('.spb-bord').hidden", 8000); q.click('.spb-start')
            wacht(q, "() => document.querySelector('.spb').spbStand().w.speler.opGrond", 5000)
            if not rustig:
                q.keyboard.press('Space')
                check(wacht(q, "() => document.querySelector('.spb').spbGevoel.aantal() > 0", 2000), 'A Sprongbot: een sprong geeft stof')
                wacht(q, "() => document.querySelector('.spb').spbStand().w.speler.opGrond", 4000)
            stomp(q, '.spb', 'spbStand', 'spbGevoel', 'D Sprongbot' if rustig else 'A Sprongbot', rustig)
            if not rustig:
                q.evaluate("() => { const s = document.querySelector('.spb').spbStand(); s.levens = 1; s.w.speler.y = 99 }")
                check(wacht(q, "() => !document.querySelector('.spb-bord').hidden", 4000), 'B game over: het bord komt meteen')
                check(wacht(q, "() => !document.querySelector('.spb').spbGevoel.bezig()", 4000), 'B de nagloei stopt vanzelf')
                q.click('.spb-start')
                check(wacht(q, "() => document.querySelector('.spb').spbStand().levens === 3 && document.querySelector('.spb').spbGevoel.kracht() === 0", 3000), 'B opnieuw spelen begint schoon')
            ctx.close()

        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'platform')
        start_spel(q, 'sjabloon-platform-ui.js', {'solo': 'record:7'})
        wacht(q, "() => document.querySelector('.sjp-start')", 8000); q.click('.sjp-start')
        wacht(q, "() => document.querySelector('.sjp').sjpStand().w.speler.opGrond", 5000)
        stomp(q, '.sjp', 'sjpStand', 'sjpGevoel', 'C Platformspel')
        ctx.close()

        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'toren')
        q.evaluate("() => { window.__a = 0; const e = Element.prototype.animate; Element.prototype.animate = function (...x) { if (this.className === 'tbw-vak') window.__a++; return e.apply(this, x) } }")
        start_spel(q, 'torenbouw-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__torenbouw && window.__torenbouw.geladen()", 15000)
        q.evaluate("() => window.__torenbouw.spel().getVariable('GAME_USER_OPTION').setGameFailed(1)")
        check(q.evaluate("() => window.__a") == 1, 'E Torenbouw: een misser schudt het veld')
        ctx.close()

        ctx = context(b, 390, 844, has_touch=True)
        q = lege_spelpagina(ctx, 'arcade')
        q.evaluate("() => { window.__a = 0; const e = Element.prototype.animate; Element.prototype.animate = function (...x) { if (this.tagName === 'CANVAS') window.__a++; return e.apply(this, x) } }")
        start_spel(q, 'sjabloon-arcade-ui.js', {'solo': 'record:0'})
        q.click('.sjr-start')
        check(wacht(q, "() => (window.__scores || []).length === 1 && window.__a === 1", 60000), 'F arcade-sjabloon: geraakt = een schok, en het eindscherm')
        if FOTO: q.wait_for_timeout(150); q.screenshot(path=FOTO + '/F.png')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'onverwachte fout: %r' % e)
klaar()
