# proef522 (29 dec 2026, Marcel): HexGP 🏁 loopings, buizen, halve pijpen, kombochten, ringen en laadstroken (hexgl-vormen.js).
#  A. Marskloof: door de looping; bovenin hang je op je kop, de camera ook, en daarna rijd je gewoon verder
#  B. Junglepad: in de buis opzij sturen: helemaal rond over het plafond, zonder te botsen
#  C. Vuurkrater: de kombocht op volle snelheid zonder te sturen of te remmen
#  D. een ring geeft een duw, een laadstrook vult je schild; bij een schans is er een gat in de weg
#  E. het schip van een vriend en een spookschip hangen in de looping ook op hun kop, en je mijn ligt op de weg
#  F. de uitleg, ook in het Engels
# Op de oude versie (zonder vormen) mislukt A tot en met F.
# python3 -I proef522.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

KLAAR = """async () => { const h = window.__hexgl.hexGL(), B = await import('./hexgl-banen.js?v=1'), H = window.__hexgl.H, c = h.components.shipControls
  h.active = false; bkcore.Audio.play = () => {}
  const zet = (i, o = 0) => { const l = B.LIJN, P = H.terugPlek(l, i, 0), [zx, zz] = H.zijkant(l, i); c.reset(new THREE.Vector3(P.x + zx * o, P.y, P.z + zz * o), new THREE.Vector3(0, H.yawNaarDraai(P.yaw), 0)); c.active = true; c.auto = { steer: 0, gas: true, left: false, right: false } }
  const waar = i => H.dichtstbij(B.LIJN, c.dummy.position.x, c.dummy.position.z, i), bots = () => c.collision.left || c.collision.right || c.collision.front
  window.__p = { h, B, H, c, zet, waar, bots } }"""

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
        baan('mars')   # A
        r = q.evaluate("""() => { const { h, B, c, zet, waar, bots } = window.__p, v = B.BAAN.vormen.find(x => x.soort === 'looping'), cc = h.components.cameraChase; zet(v.van - 3); let i = v.van - 3, laag = 1, cam = 1, hoog = 0, b = 0, k = 0, stap = 0, vorig = null
          for (; k < 1500 && i < v.tot + 4; k++) { c.speed = 6; c.update(1); cc.update(1, 1); i = waar(i); if (bots()) b++; laag = Math.min(laag, c.mesh.omhoog.y); cam = Math.min(cam, cc.camera.up.y); hoog = Math.max(hoog, c.mesh.position.y - c.dummy.position.y); if (vorig) stap = Math.max(stap, vorig.distanceTo(c.mesh.position)); vorig = c.mesh.position.clone() }
          return { k, b, laag, cam, hoog, stap, erna: c.mesh.position.distanceTo(c.dummy.position), op: c.mesh.omhoog.y } }""")
        check(r['k'] < 1500 and r['b'] == 0 and r['laag'] < -0.95 and r['cam'] < -0.95 and r['hoog'] > 200 and r['stap'] < 25 and r['erna'] < 0.01 and r['op'] == 1, 'A door de looping, op je kop, en weer gewoon verder (%s)' % r)
        # E: een vriend en een spookschip in de looping
        r = q.evaluate("""async () => { const { h, B, H, zet, c } = window.__p, R = await import('./hexgl-race.js?v=1'), S = await import('./hexgl-spook.js?v=1'), v = B.BAAN.vormen.find(x => x.soort === 'looping'), i = Math.round((v.van + v.tot) / 2); zet(i); c.speed = 0; c.auto.gas = false; c.update(1)
          const race = R.maakRace(h, { computers: 0, vrienden: [{ id: 'v', naam: 'Tijn' }] }), b = race.standBericht(); race.ontvang({ ...b, van: 'v' }); const s = race.schepen.find(x => x.vriend); race.update(1)
          const op = m => { const u = new THREE.Vector3(0, 1, 0); m.quaternion.multiplyVector3(u); return u.y }
          race.geefItem('mijn'); race.gebruik(); const voor = h.manager.get('game').scene.children.filter(o => o.geometry instanceof THREE.SphereGeometry && o.position.distanceTo(c.mesh.position) < 12).length
          const p = c.dummy.position, d = c.dummy.quaternion, rij = [p.x, p.y, p.z, d.x, d.y, d.z, d.w], sp = S.maakSpookSchip(h, H.leesSpook(H.pakSpook({ ms: 40000, rondes: 1, klasse: 0, punten: Array.from({ length: 200 }, () => rij) })), { naam: 'x' }); sp.update()
          const uit = { vriend: s.mesh.position.distanceTo(c.mesh.position), vriendOp: op(s.mesh), spook: sp.mesh.position.distanceTo(c.mesh.position), spookOp: op(sp.mesh), mijn: voor }; sp.stop(); race.stop(); return uit }""")
        check(r['vriend'] < 3 and r['vriendOp'] < -0.9 and r['spook'] < 3 and r['spookOp'] < -0.9 and r['mijn'] >= 1, 'E vriend, spookschip en mijn zitten op de gebogen weg (%s)' % r)
        baan('jungle')   # B
        r = q.evaluate("""() => { const { B, c, zet, waar, bots } = window.__p, v = B.BAAN.vormen.find(x => x.soort === 'buis'), V = B.vormenVan('jungle'); zet(v.van + 10); let i = v.van + 10, b = 0, laag = 1, om = 0, vorig = 0, stap = 0, plek = null, k = 0
          for (; k < 400 && om < 1; k++) { c.auto.steer = k < 25 ? 1 : 0; c.speed = 2.5; c.update(1); i = waar(i); const l = V.lokaal(c.dummy.position.x, c.dummy.position.z); if (!l || i > v.tot - 10) break; if (bots()) b++; laag = Math.min(laag, c.mesh.omhoog.y); if (Math.abs(l.o - vorig) > 100) om++; vorig = l.o; if (plek) stap = Math.max(stap, plek.distanceTo(c.mesh.position)); plek = c.mesh.position.clone() }
          return { om, b, laag, stap, k } }""")
        check(r['om'] == 1 and r['b'] == 0 and r['laag'] < -0.95 and r['stap'] < 12, 'B rond over het plafond van de buis, zonder schok (%s)' % r)
        r = q.evaluate("""() => { const { h, B } = window.__p, l = B.LIJN, m = l[B.BAAN.schansen[0].op], v = l[B.BAAN.schansen[0].op + 8], bij = (o, p) => o.geometry.faces.some(f => { const a = o.geometry.vertices[f.a], c = o.geometry.vertices[f.c]; return Math.abs((a.x + c.x) / 2 - p[0]) < 26 && Math.abs((a.z + c.z) / 2 - p[2]) < 26 })
          const weg = h.manager.get('game').scene.children.filter(o => o.geometry && o.geometry.faces && o.geometry.faces.length > 1500 && o.material.map && Math.abs(o.geometry.vertices[o.geometry.faces[0].a].y - l[0][1]) < 200); return [weg.some(o => bij(o, v)), m[1] - v[1]] }""")
        check(r[0] and r[1] > 15, 'D de schans gaat omhoog (%s)' % r)
        baan('vulkaan')   # C en D
        r = q.evaluate("""() => { const { B, c, zet, waar, bots } = window.__p, v = B.BAAN.vormen.find(x => x.soort === 'kom'); zet(v.van + 1); let i = v.van + 1, b = 0, laag = 1, k = 0; for (; k < 900 && i < v.tot - 1; k++) { c.speed = c.maxSpeed; c.update(1); i = waar(i); if (bots()) b++; laag = Math.min(laag, c.mesh.omhoog.y) } return { k, b, laag } }""")
        check(r['k'] < 900 and r['b'] == 0 and r['laag'] < 0.85, 'C door de kombocht op volle snelheid, zonder sturen (%s)' % r)
        r = q.evaluate("""() => { const { B, H, c, zet } = window.__p, h = B.BAAN.hoepels.find(x => x.zweef), l = B.BAAN.laad[0], uit = []
          for (const o of [h.opzij, 0]) { zet(h.bij - 1, o * B.BAAN.half); let m = 0; for (let t = 0; t < 20; t++) { c.speed = 4; c.update(1); m = Math.max(m, c.boost) } uit.push(m) }
          for (const o of [l.opzij, 0]) { zet(l.van + 1, o * B.BAAN.half); c.shield = 0.4; for (let t = 0; t < 60; t++) { c.speed = 4; c.update(1) } uit.push(c.shield) } return uit }""")
        check(r[0] > 1 and r[1] == 0 and r[2] > 0.55 and r[3] == 0.4, 'D door de ring een duw, op de groene strook laadt je schild (%s)' % r)
        # F
        bron = q.evaluate("async () => (await fetch('./hexgl-ui.js')).text()")
        check(bron.count('Nieuwe stukken baan: loopings') == 2 and 'New track sections: loops' in bron, 'F de uitleg staat erbij, ook in het Engels')
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
