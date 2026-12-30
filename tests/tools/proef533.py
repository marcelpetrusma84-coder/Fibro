# proef533 (30 dec 2026, Marcel): HexGP 🏁 zet het beeld vanzelf lager als de telefoon moeite heeft (hexgl-soepel.js).
#  A. tijdens de race: hapert het, dan wordt het beeld minder scherp; de race gaat gewoon door en het beeld blijft even groot
#  B. is het dan nog te traag, dan staat na de race de kwaliteit lager, met een berichtje, en je kunt weer rijden
#  C. liep de pagina de vorige keer vast, dan begint hij een kwaliteit lager; netjes gestopt telt niet
#  D. verliest het toestel het 3D-beeld, of duurt het laden heel lang, dan laadt de baan opnieuw met een lagere kwaliteit
#  E. zelf een kwaliteit kiezen zet het uit; dan blijft het spel eraf. Ook aan en uit in ⚙️, ook in het Engels
# Op de oude versie mislukt A tot en met E.
# python3 -I proef533.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
INST = "() => JSON.parse(localStorage.getItem('fibro_hexgl_instellingen') || '{}')"
KLAAR = "() => window.__hexgl && window.__hexgl.klaar()"
def begin(ctx, naam, inst='{}', extra=''):
    q = lege_spelpagina(ctx, naam)
    q.evaluate("([i, x]) => { window.__hexglVanzelf = true; localStorage.setItem('fibro_hexgl_instellingen', i); localStorage.removeItem('fibro_hexgl_bezig'); if (x) localStorage.setItem('fibro_hexgl_bezig', String(Date.now() - 5000)) }", [inst, extra])
    start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__hexgl", 10000); return q
try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 640, 360, has_touch=True)
        q = begin(ctx, 'a', '{"kwaliteit":1}')
        check(wacht(q, KLAAR, 90000), 'geladen op middel (%s)' % q.evaluate(INST))
        # ── A ── nagemaakt traag: we geven de meter zelf de tijden
        q.locator('.hx-laag button[data-keus=snel]').click()
        check(wacht(q, "() => window.__hexgl.toestand() === 'race' && !!window.__hexgl.meter()", 20000), 'A de race begint, met de meter')
        maat = "() => { const h = window.__hexgl.hexGL(), r = h.canvas.getBoundingClientRect(); return [h.canvas.width, h.width, Math.round(r.width), h.scherpte, window.__hexgl.toestand(), !h.paused] }"
        voor = q.evaluate(maat)
        traag = "([ms, n]) => { const m = window.__hexgl.meter(); let t = performance.now() + 1e6; m.rust(t); for (let k = 0; k < n; k++) { t += ms; m.beeld(t) } }"
        q.evaluate(traag, [50, 130]); na = q.evaluate(maat)
        check(na[3] == 0.75 and na[0] == round(voor[0] * 0.75) and na[2] == voor[2] == 640 and na[4] == 'race' and na[5], 'A minder scherp, even groot, de race gaat door (%s -> %s)' % (voor, na))
        check('Iets minder scherp' in q.inner_text('.hx-melding') and q.evaluate(INST)['scherp'] == 1, 'A een berichtje, en onthouden')
        # ── B ──
        q.evaluate("() => { const m = window.__hexgl.meter(); let t = performance.now() + 2e6, d = 40; for (let k = 0; k < 900; k++) { t += d; if (k === 80) d = 34; m.beeld(t); if (m.trede() === 2) d = 30 } }")
        check(q.evaluate("() => window.__hexgl.straksLager() && window.__hexgl.hexGL().scherpte === 0.55"), 'B op de laagste trede nog te traag')
        q.evaluate("() => window.__hexgl.naarMenu()")
        check(wacht(q, KLAAR, 90000) and q.evaluate("() => window.__hexgl.hexGL().quality") == 0 and q.evaluate(INST)['kwaliteit'] == 0 and q.evaluate(INST)['scherp'] == 0, 'B na de race: kwaliteit laag (%s)' % q.evaluate(INST))
        check('Je telefoon had het zwaar' in q.inner_text('.hx-laag'), 'B met een berichtje')
        q.locator('.hx-laag button[data-keus=snel]').click()
        check(wacht(q, "() => window.__hexgl.toestand() === 'race' && window.__hexgl.hexGL().scherpte === 1", 20000), 'B en je kunt weer rijden')
        r = q.evaluate(maat); check(r[0] == 320 and r[2] == 640, 'B laag vult ook het hele scherm (%s)' % r)
        check(q.evaluate("() => !!localStorage.getItem('fibro_hexgl_bezig')"), 'C tijdens het rijden waakt de waakhond')
        q.evaluate("() => window.__hexgl.naarMenu()"); check(q.evaluate("() => !localStorage.getItem('fibro_hexgl_bezig')"), 'C in het menu niet'); q.close()
        # ── C ──
        q = begin(ctx, 'c', '{"kwaliteit":2}', 'ja'); check(q.evaluate(INST).get('kwaliteit') == 1 and wacht(q, KLAAR, 90000), 'C vastgelopen: een kwaliteit lager (%s)' % q.evaluate(INST))
        # ── D ──
        q.evaluate("() => { const c = window.__hexgl.hexGL().canvas; window.__oud = c; c.getContext('webgl').getExtension('WEBGL_lose_context').loseContext() }")
        check(wacht(q, "() => window.__hexgl.hexGL().canvas !== window.__oud && window.__hexgl.klaar() && window.__hexgl.hexGL().quality === 0", 90000), 'D het 3D-beeld kwijt: opnieuw geladen op laag'); q.close()
        q = begin(ctx, 'c2', '{"kwaliteit":2}'); check(q.evaluate(INST).get('kwaliteit') == 2, 'C netjes gestopt: niets veranderd')
        # ── heel traag internet: de plaatjes komen niet, tot het spel de kleine vraagt
        q.close(); vast = {'aan': True}; ctx.route('**/vendor/hexgl/**', lambda r: None if vast['aan'] and r.request.resource_type in ('image', 'fetch', 'xhr') else r.continue_())
        q = lege_spelpagina(ctx, 'l'); q.evaluate("() => { window.__hexglVanzelf = true; window.__hexglLaadtijd = 3000; localStorage.setItem('fibro_hexgl_instellingen', '{\"kwaliteit\":1}') }")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__hexgl && window.__hexgl.hexGL()", 20000)
        check(wacht(q, "() => window.__hexgl.hexGL().quality === 0", 20000) and q.evaluate(INST)['kwaliteit'] == 0, 'D heel lang laden: verder met de kleine plaatjes')
        ctx.unroute('**/vendor/hexgl/**'); q.close(); q = begin(ctx, 'c3', '{"kwaliteit":2}')
        # ── E ──
        wacht(q, KLAAR, 90000); q.locator('.hx-laag button[data-keus=instellingen]').click()
        knop = '.hx-laag button[data-keus=automatisch]'; check('aan' in q.inner_text(knop), 'E staat aan')
        q.locator('.hx-laag button[data-keus=kwaliteit]').click(); i = q.evaluate(INST)
        check(i['kwaliteit'] == 3 and i['automatisch'] is False and 'uit' in q.inner_text(knop), 'E zelf gekozen: uit (%s)' % i)
        q.locator(knop).click(); check(q.evaluate(INST)['automatisch'] is True and 'aan' in q.inner_text(knop), 'E weer aan')
        check(q.evaluate("() => { const l = [...document.querySelectorAll('.hx-laag button')]; return l.every(b => b.getBoundingClientRect().right <= innerWidth) }"), 'E de knoppen passen'); q.close()
        bron = open(os.path.join(MAP if 'MAP' in globals() else sys.argv[1], 'hexgl-ui.js'), encoding='utf-8').read()
        check('Your phone was struggling' in bron and 'Lower by itself if it stutters' in bron, 'E ook in het Engels')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
