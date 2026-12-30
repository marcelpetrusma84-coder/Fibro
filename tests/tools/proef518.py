# proef518 (28 dec 2026, Marcel: "elk tijdperk zijn eigen achtergrondmuziek die je aan en uit kan zetten" en "elke stad zijn
# eigen geluiden"): stadsklank.js, tests/gen/isocity/klank.tsx en isocity-ui.js. Op de oude versie mislukt alles.
#  A. steentijd: eigen muziek, en er komt echt geluid uit; in het startscherm nog niet
#  B. je hoort wat er in beeld is (water, een vuur bij de hutten)
#  C. 🎵: muziek en stadsgeluiden los aan en uit; onthouden na opnieuw openen; allebei uit = 🔇
#  D. naar de middeleeuwen: andere muziek; pauze en dicht = stil
#  E. de knop past op 360 breed, liggend en op de computer, en ligt niet over een andere knop; Engels
# python3 -I proef518.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

PLAAT = os.environ.get('PLAAT')
def foto(q, n):
    if PLAAT: q.screenshot(path=PLAAT + '/518-' + n + '.png')
venster = lambda q: [f for f in q.frames if 'vendor/isocity' in f.url][-1]
laag = lambda q: q.evaluate("() => { const l = document.querySelector('.stk .sl-laag'); return l && l.style.display === 'flex' ? l.innerText : '' }")
# luister mee op de uitgang: hoe hard klinkt het nu echt?
METER = """() => { const C = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (n === this.context.destination && !(this instanceof AnalyserNode)) { const c = this.context; if (!c.__m) { c.__m = c.createAnalyser(); c.__m.fftSize = 8192; window.__meter = c.__m; C.call(c.__m, c.destination) } return C.call(this, c.__m, ...r) } return C.call(this, n, ...r) } }"""
HARD = "() => { if (!window.__meter) return 0; const d = new Float32Array(8192); __meter.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / 8192) }"
KLANK = "() => __stekstad.klank()"

try:
    with sync_playwright() as p:
        b = browser(p)
        def open_(ctx, tijd='o', eng=False):
            q = lege_spelpagina(ctx, 'klank'); q.evaluate("() => { window.__stekstadTest = 1 }"); q.evaluate(METER)
            if eng: q.evaluate("() => { window.T = Object.assign(s => (window.FIBRO_EN || {})[s] || s, { taal: 'en' }) }")
            start_spel(q, 'isocity-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__stekstad && __stekstad.klaar()", 60000)
            if q.locator('[data-keus=begin]').count():
                check(q.evaluate(KLANK)['muziek'] is None, 'A in het startscherm speelt de stad nog niet')
                q.locator('[data-keus=begin]').click(); q.locator('[data-keus=tijd-%s]' % tijd).click(); q.locator('[data-keus=beginnen]').click()
            else: q.locator('[data-keus=verder]').click()
            f = venster(q)
            try: f.locator('.su-dicht').click(timeout=6000)
            except Exception: pass
            return q, f

        # ── A ──
        ctx = context(b, 360, 640, has_touch=True); q, f = open_(ctx)
        check(wacht(q, "() => __stekstad.klank().muziek === 'o'", 15000), 'A de muziek van de steentijd speelt')
        q.wait_for_timeout(2500); hard = q.evaluate(HARD); check(0.002 < hard < 0.3, 'A er komt echt geluid uit (%.4f)' % hard); foto(q, 'knop')

        # ── B ── een meer en hutten in beeld
        f.evaluate("() => window.dispatchEvent(new CustomEvent('stekky-stand', { detail: p => ({ ...p, hour: 12, stats: { ...p.stats, population: 300 }, grid: p.grid.map((r, y) => r.map((v, x) => ({ ...v, building: { ...v.building, type: y % 6 < 3 ? 'water' : (x % 3 ? 'house_small' : 'grass'), constructionProgress: 100, abandoned: false } }))) }) }))")
        check(wacht(q, "() => { const l = __stekstad.klank().lussen; return l.includes('water') && l.includes('vuur') && !l.includes('verkeer') }", 15000), 'B je hoort water en een vuur, geen verkeer (%s)' % q.evaluate(KLANK)['lussen'])
        k = f.locator('.stad-klankknop'); m = k.bounding_box(); check(m['height'] >= 44 and m['width'] >= 44 and m['x'] + m['width'] <= 360, 'E de knop is groot genoeg en past')

        # ── C ──
        k.click(); wacht(q, "() => /Muziek: aan/.test(document.querySelector('.stk .sl-laag').innerText)", 4000); check('Muziek: aan' in laag(q) and 'Stadsgeluiden: aan' in laag(q), 'C het geluidsmenu'); foto(q, 'menu')
        check(q.evaluate(KLANK)['aan'], 'C in het menu blijf je het horen')
        q.locator('[data-keus=klank-muziek]').click(); q.wait_for_timeout(900)
        s = q.evaluate(KLANK); check('Muziek: uit' in laag(q) and s['muziek'] is None and 'water' in s['lussen'], 'C muziek uit, de stad hoor je nog')
        q.locator('[data-keus=klank-geluid]').click(); q.wait_for_timeout(4500)
        s = q.evaluate(KLANK); hard = q.evaluate(HARD); check(not s['lussen'] and hard < 0.0005, 'C alles uit is echt stil (%.5f)' % hard)
        q.locator('[data-keus=terug]').click(); check(f.locator('.stad-klankknop').inner_text() == '🔇', 'C de knop laat zien dat het uit staat')
        f.evaluate("() => window.dispatchEvent(new Event('stekky-bewaar'))"); q.wait_for_timeout(1500); q.evaluate("() => __stekstad.stop()"); q.close()
        q, f = open_(ctx); q.wait_for_timeout(2500); s = q.evaluate(KLANK); check(s['muziek'] is None and not s['geluid'] and not s['lussen'], 'C onthouden: nog steeds uit')
        f.locator('.stad-klankknop').click(); q.locator('[data-keus=klank-muziek]').click(); q.locator('[data-keus=terug]').click()
        s = wacht(q, "() => __stekstad.klank().muziek === 'o'", 12000); check(s and not q.evaluate(KLANK)['lussen'], 'C alleen muziek aan')

        # ── D ──
        f.evaluate("() => __tijd.zet(t => ({ ...t, van: null, nu: 'm' }))")
        check(wacht(q, "() => __stekstad.klank().muziek === 'm'", 15000), 'D in de middeleeuwen speelt andere muziek')
        q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: true } }))"); q.wait_for_timeout(900)
        check(q.evaluate(KLANK)['muziek'] is None, 'D pauze: stil'); q.evaluate("() => window.dispatchEvent(new CustomEvent('fibro-spel-pauze', { detail: { aan: false } }))")
        check(wacht(q, "() => __stekstad.klank().muziek === 'm'", 8000), 'D en weer verder')
        q.evaluate("() => __stekstad.stop()"); check(wacht(q, "() => (%s)() < 0.0005" % HARD, 12000), 'D het spel dicht: stil'); ctx.close()

        # ── E ──
        VRIJ = "() => { const r = document.querySelector('.stad-klankknop').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e.closest('.stad-klankknop') && [...document.querySelectorAll('.stad-weerknop,.stad-tijdknop,.stad-handelknop')].every(k => { const o = k.getBoundingClientRect(); return o.right <= r.left || o.left >= r.right || o.bottom <= r.top || o.top >= r.bottom }) }"
        for naam, br, ho, extra, tijd, muz in (('liggend', 740, 360, {'has_touch': True}, 's', 's'), ('computer', 1280, 800, {}, 'n', 'n')):
            ctx = context(b, br, ho, **extra); q, f = open_(ctx, tijd)
            check(wacht(q, "() => __stekstad.klank().muziek === '%s'" % muz, 15000), 'E %s: de muziek van dit tijdperk' % naam)
            wacht(f, "() => document.querySelector('.stad-klankknop')", 5000)
            # de uitleg van de stad komt op een trage computer later; die moet eerst dicht (30 dec 2026)
            if not wacht(f, VRIJ, 4000) and f.locator('.su-dicht').count(): f.locator('.su-dicht').click()
            check(wacht(f, VRIJ, 10000), 'E %s: de knop is vrij' % naam); foto(q, naam); ctx.close()
        ctx = context(b, 360, 640, has_touch=True); q, f = open_(ctx, 'n', eng=True); q.wait_for_timeout(900); f.locator('.stad-klankknop').click(); q.wait_for_timeout(500); check('Music: on' in laag(q) and 'City sounds: on' in laag(q), 'E Engels (%r)' % laag(q)[:60]); ctx.close()
        b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
