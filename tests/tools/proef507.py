# proef507 (26 dec 2026, Marcel): HexGL 🏁 in de cockpit (FPV): je kijkt vanuit je eigen schip.
#  A. standaard achter het schip; de knop 🎥 staat alleen in de race
#  B. in de race: de camera hangt achter je schip
#  C. toets C: de camera zit vóór de neus van je schip en kijkt vooruit (je eigen schip valt achter de camera);
#     even in beeld "Cockpit (FPV)"; bewaard; de knop 🎥 is paars
#  D. rijden en sturen: de camera blijft vóór de neus en helt mee met het schip
#  E. op de knop 🎥 tikken: weer achter het schip (en tikken op 🎥 geeft geen gas)
#  F. Instellingen: Camera: Achter het schip -> Cockpit (FPV); na opnieuw openen staat hij er nog en geldt hij in de race
#  G. Engels
#  H. de binnenkant van je schip (26 dec 2026, plaatjes van Marcel): alleen in de cockpit, het raam is doorzichtig, de
#     meters staan op het scherm in het dashboard, hij beweegt mee in de bocht en schudt bij een botsing; rechtop het
#     staande plaatje
# Op de oude versie (zonder cockpit) mislukt alles vanaf A.
# python3 -I proef507.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

def knop(q, k):
    hexgp_meer(q, k); q.locator('.hx-laag button[data-keus=%s]' % k).click()
IK = "window.__hexgl.hexGL().components.shipControls"
# waar staat de camera, gezien vanuit het schip: vooruit (langs de neus), omhoog, en waar kijkt hij heen
PLEK = """() => { const h = window.__hexgl.hexGL(), m = h.components.shipControls.mesh, cam = h.components.cameraChase.camera
  const dir = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0); m.matrix.rotateAxis(dir); m.matrix.rotateAxis(up)
  const d = cam.position.clone().subSelf(m.position)
  const kijk = new THREE.Vector3(0, 0, -1); cam.matrixWorld.rotateAxis(kijk)
  return { voor: d.dot(dir), op: d.dot(up), kijkt: kijk.dot(dir), camUp: [cam.up.x, cam.up.y, cam.up.z], schipUp: [up.x, up.y, up.z] } }"""
COCKPIT = "() => { const c = document.querySelector('.hx-cockpit'); return !!c && getComputedStyle(c).display !== 'none' && c.naturalWidth > 0 ? c.src.split('/').pop().split('.')[0] : '' }"
# de meters binnen het scherm van het dashboard (de plek van dat scherm in het plaatje, als deel van breedte en hoogte)
OP_SCHERM = """([x0, y0, x1, y1]) => { const r = e => document.querySelector(e).getBoundingClientRect(), c = r('.hx-cockpit'), m = r('.hx-neon .onder')
  return m.left >= c.left + x0 * c.width - 4 && m.right <= c.left + x1 * c.width + 4 && m.top >= c.top + y0 * c.height - 4 && m.bottom <= c.top + y1 * c.height + 4 && m.bottom <= innerHeight }"""
# hoe doorzichtig het plaatje is: midden in het raam en op het dashboard
ALFA = """() => { const i = document.querySelector('.hx-cockpit'), d = document.createElement('canvas'); d.width = i.naturalWidth; d.height = i.naturalHeight
  const g = d.getContext('2d'); g.drawImage(i, 0, 0); return [g.getImageData(d.width / 2, d.height * 0.4, 1, 1).data[3], g.getImageData(d.width / 2, d.height * 0.8, 1, 1).data[3]] }"""
MODUS = "() => window.__hexgl.cameraModus()"

try:
    with sync_playwright() as p:
        b = browser(p)
        ctx = context(b, 640, 360, has_touch=True)
        q = lege_spelpagina(ctx, 'a')
        q.evaluate("() => localStorage.removeItem('fibro_hexgl_instellingen')")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000), 'de baan is geladen')
        # ── A ──
        check(q.evaluate("() => window.__hexgl.instellingen().camera") == 'achter', 'A standaard: achter het schip')
        check(q.locator('.hx-cam').count() == 1 and not q.locator('.hx-cam').is_visible(), 'A de knop 🎥 staat niet op het startscherm')
        # ── B ──
        knop(q, 'sprint'); hexgp_door(q)
        check(wacht(q, "() => window.__hexgl.toestand() === 'race'", 5000) and q.locator('.hx-cam').is_visible(), 'B in de race: de knop 🎥')
        check(wacht(q, "() => %s.active" % IK, 20000), 'Go!')
        q.wait_for_timeout(300)
        pl = q.evaluate(PLEK)
        check(q.evaluate(MODUS) == 0 and pl['voor'] < -5 and pl['kijkt'] > 0.8, 'B de camera hangt achter je schip en kijkt vooruit (%s)' % pl)
        check(q.evaluate(COCKPIT) == '', 'H achter het schip: geen cockpit in beeld')
        # ── C ──
        q.keyboard.press('KeyC'); q.wait_for_timeout(300)
        pl = q.evaluate(PLEK)
        check(q.evaluate(MODUS) == 2, 'C toets C: de cockpit')
        check(pl['voor'] > 4.2 and pl['kijkt'] > 0.95 and 0 < pl['op'] < 3, 'C de camera zit vóór de neus en kijkt vooruit, je eigen schip valt erachter (%s)' % pl)
        check('Cockpit (FPV)' in q.locator('.hx-melding').text_content() and q.evaluate("() => document.querySelector('.hx-melding').classList.contains('aan')"), 'C even in beeld: Cockpit (FPV)')
        check(q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_instellingen')).camera") == 'cockpit', 'C bewaard')
        check(q.evaluate("() => document.querySelector('.hx-cam').classList.contains('aan')"), 'C de knop 🎥 is paars')
        check(wacht(q, "() => (%s)() === 'liggend'" % COCKPIT, 8000), 'H de binnenkant van je schip (liggend)')
        check(q.evaluate(ALFA) == [0, 255], 'H het raam is doorzichtig, het dashboard niet (%s)' % q.evaluate(ALFA))
        # ── D ──
        q.keyboard.down('ArrowUp'); q.wait_for_timeout(1500)
        check(q.evaluate("() => %s.speed" % IK) > 1, 'D je rijdt (%s)' % q.evaluate("() => %s.speed" % IK))
        q.keyboard.down('ArrowLeft'); q.wait_for_timeout(400)
        pl = q.evaluate(PLEK)
        schuif = q.evaluate("() => document.querySelector('.hx-cockpit').style.transform")
        q.keyboard.up('ArrowLeft')
        check('translate' in schuif and 'rotate(0.000deg)' not in schuif, 'H in de bocht beweegt de cockpit mee (%s)' % schuif)
        check(q.evaluate(OP_SCHERM, [.35, .77, .65, .94]), 'H de meters staan op het scherm in het dashboard')
        q.evaluate("() => { const c = %s, oud = c.collisionCheck; c.collisionCheck = function (dt) { oud.call(this, dt); this.collision.left = true; c.collisionCheck = oud } }" % IK)
        check(wacht(q, "() => window.__hexgl.cockpitSchok() > 0", 3000), 'H bij een botsing schudt de cockpit')
        check(wacht(q, "() => { if (window.__hexgl.cockpitSchok() === 0) return true; %s.speed = 0; return false }" % IK, 8000), 'H en daarna is het weer rustig')
        check(pl['voor'] > 4.2 and pl['kijkt'] > 0.95, 'D ook rijdend en sturend blijft de camera vóór de neus (%s)' % pl)
        check(all(abs(a - b) < 1e-3 for a, b in zip(pl['camUp'], pl['schipUp'])), 'D de camera helt mee met het schip (%s / %s)' % (pl['camUp'], pl['schipUp']))
        q.keyboard.up('ArrowUp')
        # ── E ──
        q.locator('.hx-cam').tap(); q.wait_for_timeout(300)
        pl = q.evaluate(PLEK)
        check(q.evaluate(MODUS) == 0 and pl['voor'] < -5 and pl['camUp'] == [0, 1, 0], 'E tik op 🎥: weer achter het schip, en recht (%s)' % pl)
        check(q.evaluate(COCKPIT) == '', 'H de cockpit is weer weg')
        check(not q.evaluate("() => document.querySelector('.hx-gas').classList.contains('on')"), 'E tikken op 🎥 geeft geen gas')
        check(q.evaluate("() => window.__hexgl.instellingen().camera") == 'achter', 'E bewaard: achter')
        q.evaluate("() => window.__hexgl.naarMenu()")
        # ── F ──
        knop(q, 'instellingen')
        check('Achter het schip' in q.locator('.hx-laag button[data-keus=camera]').text_content(), 'F Instellingen: Camera: Achter het schip')
        knop(q, 'camera')
        check('Cockpit (FPV)' in q.locator('.hx-laag button[data-keus=camera]').text_content() and q.evaluate("() => JSON.parse(localStorage.getItem('fibro_hexgl_instellingen')).camera") == 'cockpit', 'F Cockpit (FPV) gekozen en bewaard')
        q.close()
        q = lege_spelpagina(ctx, 'b')
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        check(wacht(q, "() => window.__hexgl && window.__hexgl.klaar()", 90000), 'F opnieuw geopend en geladen')
        check(q.evaluate("() => window.__hexgl.instellingen().camera") == 'cockpit', 'F de cockpit is onthouden')
        knop(q, 'sprint'); hexgp_door(q)
        wacht(q, "() => window.__hexgl.toestand() === 'race'", 5000); q.wait_for_timeout(300)
        pl = q.evaluate(PLEK)
        check(q.evaluate(MODUS) == 2 and pl['voor'] > 4.2, 'F de race begint in de cockpit (%s)' % pl)
        q.set_viewport_size({'width': 390, 'height': 844})
        check(wacht(q, "() => (%s)() === 'staand'" % COCKPIT, 8000), 'H telefoon rechtop: het staande plaatje')
        q.wait_for_timeout(500)
        check(q.evaluate(OP_SCHERM, [.28, .72, .72, .84]), 'H ook dan staan de meters op het scherm')
        q.evaluate("() => window.__hexgl.naarMenu()")
        check(q.evaluate(COCKPIT) == '', 'H in het menu geen cockpit')
        # ── G ──
        en = q.evaluate("() => [window.FIBRO_EN['Camera: {k}'], window.FIBRO_EN['Achter het schip'], window.FIBRO_EN['Cockpit (FPV)'], window.FIBRO_EN['Camera wisselen']]")
        check(en == ['Camera: {k}', 'Behind the ship', 'Cockpit (FPV)', 'Switch camera'], 'G Engels (%s)' % en)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
