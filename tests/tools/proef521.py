# proef521 (29 dec 2026, Marcel): HexGP 🏁 meer knoppen tegelijk, en sturen door je telefoon te kantelen.
#  A. met twee duimen op het scherm (sturen en gas) werken de power-up, 🎥 en ☰ ook, en sturen en gas gaan door
#  B. één tik is één keer; met dezelfde duim van gas naar de power-up: het gas blijft aan
#  C. ⚙️ Sturen: Kantelen: het bolletje beweegt mee; gevoelig; bewaard
#  D. in de race stuurt kantelen het schip echt (rechts en links), links op het scherm is de rem, met gas en power-up erbij
#  E. zonder kantelsensor: uitleg, en gewoon weer met je duim; iPhone: toestemming geweigerd; Engels
# Op de oude versie mislukt A (de power-up en 🎥 doen niets) en alles vanaf C.
# python3 -I proef521.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright
def knop(q, k): hexgp_meer(q, k); q.locator('.hx-laag button[data-keus=%s]' % k).click()
def tekst(q): return q.locator('.hx-laag p').first.text_content()
def stand(q): return q.evaluate("() => { const t = bkcore.touch; return { stuur: t.steer, gas: t.gas, links: t.left, rechts: t.right, keer: window.__keer, camera: window.__hexgl.instellingen().camera } }")
def kantel(q, beta, gamma, keer=25): q.evaluate("([b, g, n]) => { for (let i = 0; i < n; i++) window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: b, gamma: g })) }", [beta, gamma, keer])
def midden(q, s): return q.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }", s)
class Vingers:   # meer vingers tegelijk, zoals op een echte telefoon; één vinger loslaten kan Chrome hier niet nadoen, dus dat bericht maken we zelf
    def __init__(self, q):
        self.q = q; self.c = q.context.new_cdp_session(q); self.n = {}; self.id = {}
        q.evaluate("() => { window.__pid = 0; window.addEventListener('pointerdown', e => { window.__pid = e.pointerId }, true) }")
    def _stuur(self, soort): self.c.send('Input.dispatchTouchEvent', {'type': soort, 'touchPoints': [{'id': i, 'x': x, 'y': y} for i, (x, y) in self.n.items()]})
    def neer(self, i, x, y): self.n[i] = (x, y); self._stuur('touchStart'); self.id[i] = self.q.evaluate("() => window.__pid")
    def schuif(self, i, x, y): self.n[i] = (x, y); self._stuur('touchMove')
    def los(self, i): self.q.evaluate("id => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: id, pointerType: 'touch' }))", self.id[i])
    def weg(self): self.n = {}; self._stuur('touchEnd')
RACE = """() => { const r = window.__hexgl.race(), o = r.gebruik; window.__keer = 0; r.gebruik = (...a) => { window.__keer++; return o(...a) }; const k = document.querySelector('.hx-item'); k.textContent = '🚀'; k.style.display = 'flex' }"""
def rijden(q):
    knop(q, 'computer'); knop(q, 'normaal'); knop(q, 'aantal-1'); hexgp_door(q)
    check(wacht(q, "() => window.__hexgl.toestand() === 'race'", 90000), 'de race begint'); q.evaluate(RACE)
LIGGEND = "() => Object.defineProperty(screen.orientation, 'angle', { get: () => 90, configurable: true })"
try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 740, 360, has_touch=True, permissions=['gyroscope', 'accelerometer'])   # Chrome vraagt net als een iPhone om toestemming
        q = lege_spelpagina(ctx, 'a')
        q.evaluate("() => { localStorage.setItem('fibro_hexgl_instellingen', JSON.stringify({ kwaliteit: 0 })); const m = document.createElement('button'); m.id = 'spelMenuKnop'; m.style.cssText = 'position:fixed;right:4px;top:4px;width:44px;height:44px;z-index:99999'; window.__menu = 0; m.onclick = () => window.__menu++; document.body.append(m) }")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000)
        # ── A ──
        rijden(q); v = Vingers(q); item = midden(q, '.hx-item'); cam = midden(q, '.hx-cam'); menu = midden(q, '#spelMenuKnop')
        v.neer(1, 200, 280); v.neer(2, 690, 320); v.schuif(1, 170, 280); s = stand(q)
        check(s['stuur'] < -0.5 and s['gas'], 'A sturen en gas tegelijk (%s)' % s)
        v.neer(3, *item); q.wait_for_timeout(250); s = stand(q)
        check(s['keer'] == 1 and s['stuur'] < -0.5 and s['gas'], 'A en de power-up erbij (%s)' % s)
        v.neer(4, *cam); q.wait_for_timeout(250); s = stand(q)
        check(s['camera'] == 'cockpit' and s['stuur'] < -0.5 and s['gas'], 'A en 🎥 erbij (%s)' % s)
        v.neer(5, *menu); q.wait_for_timeout(250)
        check(q.evaluate("() => window.__menu") == 1, 'A en ☰ ook')
        v.los(1); s = stand(q); check(s['stuur'] == 0 and s['gas'], 'A stuurduim los: het gas blijft aan (%s)' % s); v.weg(); q.wait_for_timeout(300); s = stand(q)
        check(s['keer'] == 1 and s['camera'] == 'cockpit' and not s['gas'] and q.evaluate("() => window.__menu") == 1, 'A alles los: elke knop werkte precies één keer (%s)' % s)
        # ── B ──
        v.neer(1, *item); s = stand(q); v.weg(); q.wait_for_timeout(400); n = stand(q)
        check(s['gas'] and n['keer'] == 2 and not n['gas'], 'B de power-up met je gasduim: gas aan, en maar één keer (%s, %s)' % (s, n))
        q.wait_for_timeout(500); q.locator('.hx-cam').click(); check(stand(q)['camera'] == 'achter', 'B met de muis werkt een knop ook')
        # ── C ──
        q.evaluate("() => window.__hexgl.naarMenu()"); q.evaluate(LIGGEND); knop(q, 'instellingen')
        check('Sturen: Met je duim' in q.locator('[data-keus=sturen]').text_content(), 'C eerst: met je duim')
        knop(q, 'sturen'); q.wait_for_timeout(300); kantel(q, 0, -50); q.wait_for_timeout(100)
        check('Sturen: Kantelen' in q.locator('[data-keus=sturen]').text_content() and 'bolletje' in tekst(q), 'C Kantelen (%s)' % tekst(q))
        kantel(q, 13, -50); m = q.evaluate("() => document.querySelector('.hx-kantelmeter i').style.transform"); g1 = stand(q)['stuur']
        knop(q, 'gevoelig'); kantel(q, 13, -50); g2 = stand(q)['stuur']
        check('translateX(' in m and float(m[11:-3]) > 30 and 0.4 < g1 < 0.6 and g2 > 0.7, 'C het bolletje beweegt mee (%s), en gevoeliger stuurt sterker (%.2f, %.2f)' % (m, g1, g2))
        check(q.evaluate("() => { const i = JSON.parse(localStorage.getItem('fibro_hexgl_instellingen')); return [i.sturen, i.gevoelig] }") == ['kantel', 2], 'C bewaard')
        # ── D ──
        knop(q, 'terug'); kantel(q, 0, -50); rijden(q)
        check(q.locator('.hx-stuur span').text_content() == 'Rem', 'D links op het scherm is de rem')
        wacht(q, "() => window.__hexgl.hexGL().components.shipControls.active", 30000)
        hoek = []
        for beta in (20, -20):
            kantel(q, beta, -50); q.wait_for_timeout(600); hoek.append(q.evaluate("() => window.__hexgl.hexGL().components.shipControls.angular"))
        check(hoek[0] < 0 < hoek[1], 'D rechts en links kantelen stuurt het schip echt (%s)' % hoek)
        v = Vingers(q); v.neer(1, 690, 320); v.neer(2, 100, 280); kantel(q, 20, -50); s = stand(q)
        check(s['stuur'] > 0.9 and s['gas'] and s['rechts'] and not s['links'], 'D kantelen, gas en rem tegelijk, met de rem in de bocht (%s)' % s)
        v.neer(3, *item); check(stand(q)['keer'] == 1, 'D en de power-up'); kantel(q, 0, -50); s = stand(q)
        check(s['stuur'] == 0 and s['links'] and s['rechts'], 'D recht vooruit: rem aan beide kanten'); v.weg(); s = stand(q)
        check(not (s['gas'] or s['links'] or s['rechts']), 'D alles los')
        q.close()
        # ── E ──
        q = lege_spelpagina(ctx, 'e'); q.evaluate("() => localStorage.setItem('fibro_hexgl_instellingen', JSON.stringify({ kwaliteit: 0 }))")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'}); wacht(q, "() => window.__hexgl", 10000); knop(q, 'instellingen'); knop(q, 'sturen')
        check(wacht(q, "() => document.querySelector('.hx-laag p').textContent.includes('geen kantelsensor')", 6000) and 'Met je duim' in q.locator('[data-keus=sturen]').text_content(), 'E zonder sensor: %s' % tekst(q))
        q.evaluate("() => { DeviceOrientationEvent.requestPermission = () => Promise.resolve('denied') }"); knop(q, 'sturen')
        check(wacht(q, "() => document.querySelector('.hx-laag p').textContent.includes('geen toestemming')", 3000) and 'Met je duim' in q.locator('[data-keus=sturen]').text_content(), 'E iPhone, geweigerd: %s' % tekst(q))
        q.evaluate("() => { DeviceOrientationEvent.requestPermission = () => { window.__tik = navigator.userActivation.isActive; return Promise.resolve('granted') } }"); knop(q, 'sturen'); q.wait_for_timeout(200); kantel(q, 0, 0)
        check(q.evaluate("() => window.__tik") and wacht(q, "() => window.__hexgl.instellingen().sturen === 'kantel' && document.querySelector('.hx-buhne').classList.contains('kantel')", 3000), 'E iPhone, toegestaan: de vraag komt in een tik')
        en = q.evaluate("() => ['Sturen: {k}', 'Kantelen', 'Met je duim', 'Gevoelig: {k}', 'Rem'].map(z => window.FIBRO_EN[z])")
        check(en == ['Steering: {k}', 'Tilt', 'With your thumb', 'Sensitivity: {k}', 'Brake'], 'E Engels (%s)' % en)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
