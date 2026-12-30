# proef532 (30 dec 2026, Marcel): HexGP 🏁 vering, zwaartekracht, een losse camera en hoge heuvels (hexgl-veer.js). A tot en met E op Duinenrit.
#  A. over een duintop kom je los, je valt en je veert door; op een langzame telefoon (minder beelden) vlieg je even ver
#  B. in de lucht kun je bijsturen
#  C. de camera loopt achter, deint mee, schudt kort bij een landing en komt nooit onder de weg
#  D. de schaduw is er alleen als je vliegt, en bij een landing trilt het
#  E. bergaf ga je harder dan bergop
#  F. op alle negen banen rijdt de automaat een ronde: overal kom je los, nergens tegen de rand, nooit te hoog, en ongeveer in par
# Op de oude versie mislukt A tot en met F.
# python3 -I proef532.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

KLAAR = """async () => { const h = window.__hexgl.hexGL(), B = await import('./hexgl-banen.js?v=1'), V = await import('./hexgl-veer.js?v=1').catch(() => ({})), H = window.__hexgl.H, c = h.components.shipControls
  h.active = false; bkcore.Audio.play = () => {}
  const zet = i => { const P = H.terugPlek(B.LIJN, i, 0); c.reset(new THREE.Vector3(P.x, P.y, P.z), new THREE.Vector3(0, H.yawNaarDraai(P.yaw), 0)); c.active = true; c.auto = { steer: 0, gas: true, left: false, right: false } }
  const volg = i => { const l = B.LIJN, p = c.dummy.position, q = l[(i + 4) % l.length], d = c.dummy.matrix.elements, w = Math.atan2(q[0] - p.x, q[2] - p.z) - Math.atan2(d[8], d[10]); c.auto.steer = Math.max(-1, Math.min(1, -3 * Math.atan2(Math.sin(w), Math.cos(w)))) }
  // rijd van punt a naar punt b, op volle snelheid, met stappen van dt
  const rijd = (a, b, dt, elk) => { zet(a); let i = a, k = 0, r = { hoog: 0, laag: 0, lucht: 0, klap: 0 }; const l0 = c.landingen || 0
    for (; k < 4000 && i < b; k++) { c.speed = c.maxSpeed; volg(i); c.update(dt); i = H.dichtstbij(B.LIJN, c.dummy.position.x, c.dummy.position.z, i); const weg = c.wegHoogte === undefined ? c.dummy.position.y : c.wegHoogte, op = c.dummy.position.y - weg; r.hoog = Math.max(r.hoog, op); r.laag = Math.min(r.laag, op); if (op > 3) r.lucht += dt; if (elk) elk(i, op) }
    r.landingen = (c.landingen || 0) - l0; r.k = k; return r }
  window.__p = { h, B, H, V, c, zet, volg, rijd } }"""

try:
    with sync_playwright() as p:
        b = browser(p); ctx = context(b, 640, 360, has_touch=True)
        q = lege_spelpagina(ctx, 'a')
        q.evaluate("() => localStorage.setItem('fibro_hexgl_instellingen', JSON.stringify({ kwaliteit: 0, klasse: 0 }))")
        start_spel(q, 'hexgl-ui.js', {'solo': 'record:0'})
        wacht(q, "() => window.__hexgl", 10000)
        def baan(id):
            q.evaluate("b => window.__hexgl.wisselBaan(b)", id)
            check(wacht(q, "() => window.__hexgl.klaar()", 90000), id + ' geladen'); q.evaluate(KLAAR)
        baan('woestijn')
        r = q.evaluate("() => [1, 2, 0.5].map(dt => window.__p.rijd(98, 150, dt))")
        a, traag, snel = r
        check(8 < a['hoog'] < 90 and a['lucht'] > 40 and a['landingen'] >= 2 and -6 < a['laag'] < -2, 'A loskomen, vallen en doorveren (%s)' % a)
        check(all(abs(x['hoog'] - a['hoog']) < 0.35 * a['hoog'] + 3 and x['landingen'] >= 2 for x in (traag, snel)), 'A even ver op een langzame en een snelle telefoon (%s, %s)' % (traag, snel))
        r = q.evaluate("""() => [0, 1].map(stuur => { const { c, H, B, zet, volg } = window.__p; zet(318); let i = 318, los = 0, begin = null; const kijk = () => { const d = c.dummy.matrix.elements; return Math.atan2(d[8], d[10]) }
          for (let k = 0; k < 600; k++) { c.speed = c.maxSpeed; volg(i); if (c.lucht > 0 && c.dummy.position.y - c.wegHoogte > 6) { if (begin === null) begin = kijk(); c.auto.steer = stuur; los++ } else if (los) break; c.update(1); i = H.dichtstbij(B.LIJN, c.dummy.position.x, c.dummy.position.z, i); if (los > 15) break } return begin === null ? 0 : Math.abs(kijk() - begin) })""")
        check(r[1] > 0.1 and r[0] < r[1] / 2, 'B bijsturen in de lucht (%s)' % r)
        r = q.evaluate("""() => { const { h, c, rijd } = window.__p, cc = h.components.cameraChase, kam = cc.camera; cc.mode = cc.modes.CHASE; cc.rustig = false; let dein = [0, 0], onder = 1e9, na = 0, schud = 0
          rijd(98, 150, 1, () => { cc.update(1, 1); dein = [Math.min(dein[0], cc.dein), Math.max(dein[1], cc.dein)]; schud = Math.max(schud, cc.schud || 0); const d = c.mesh.matrix.elements, a = new THREE.Vector3(d[8], d[9], d[10]).normalize(); if (cc.traag) na = Math.max(na, a.distanceTo(cc.traag)); onder = Math.min(onder, kam.position.y - (c.wegHoogte - 9)) })
          return { dein, onder, na, schud } }""")
        check(r['dein'][0] < -0.8 and r['dein'][1] > 1 and r['na'] > 0.05 and r['schud'] > 0.2 and r['onder'] > 2, 'C een losse camera, altijd boven de weg (%s)' % r)
        r = q.evaluate("""() => { const { h, c, V, rijd } = window.__p, s = h.manager.get('game').scene, voor = s.children.length, tik = [], fx = V.maakVeerEffect({ hexGL: h, opLanding: k => tik.push(k) }), schaduw = s.children[voor]; let vlieg = 0, grond = 0
          rijd(98, 150, 1, (i, op) => { fx.update(1); if (schaduw.visible && op > 4) vlieg++; if (schaduw.visible && op < 1) grond++ }); fx.stop(); return { vlieg, grond, tik: tik.length, weg: s.children.length === voor } }""")
        check(r['vlieg'] > 20 and r['grond'] == 0 and r['tik'] >= 2 and r['weg'], 'D de schaduw en de landing (%s)' % r)
        r = q.evaluate("() => { const { c, rijd } = window.__p, w = { op: 0, af: 0 }; rijd(54, 98, 1, i => { if (i === 70) w.op = c.getRealSpeed(100); if (i === 90) w.af = c.getRealSpeed(100) }); return w }")
        check(r['af'] > r['op'] + 100, 'E bergaf harder dan bergop (%s)' % r)
        for id in ['stad', 'woestijn', 'ijs', 'jungle', 'vulkaan', 'strand', 'maan', 'mars', 'station']:   # F
            baan(id)
            r = q.evaluate("""async () => { const { h, c } = window.__p, R = await import('./hexgl-race.js?v=1'), B = await import('./hexgl-banen.js?v=1'), oud = h.gameplay, race = R.maakRace(h, { computers: 0, powerups: false, toeval: () => 0.5 })
              race.automaat(true); c.reset(h.track.spawn, h.track.spawnRotation); race.reset(); h.gameplay = { step: 4, timer: { time: { elapsed: 0 } }, update() {} }; const ik = race.schepen[0]; let k = 0, hoog = 0, vlucht = 0, bots = 0
              for (; k < 6000 && ik.ronde < 1; k++) { h.gameplay.timer.time.elapsed = k * 16.667; c.active = true; c.update(1); race.update(1); const op = c.dummy.position.y - c.wegHoogte; hoog = Math.max(hoog, op); if (op > 4) vlucht++; if (c.collision.left || c.collision.right || c.collision.front) bots++ }
              race.stop(); h.gameplay = oud; c.auto = null; return { ms: Math.round(k * 16.667), par: B.BAAN.par[0], hoog: Math.round(hoog), vlucht, bots } }""")
            check(abs(r['ms'] - r['par']) < 900 and 5 < r['hoog'] < 125 and r['vlucht'] > 20 and r['bots'] == 0, 'F %s: een ronde over de heuvels (%s)' % (id, r))
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
