# proef520 (29 dec 2026, Marcel): HexGP 🏁 de blikvangers en trucs op de banen, naar zijn eigen ontwerpen.
#  A. de zijweg (Junglepad en Poolnacht): er helemaal overheen rijden zonder te botsen, en je plaats in de race klopt daarna
#  B. Poolnacht: over de kloof springen; je haalt hem altijd, ook langzaam, en er is echt geen wegdek
#  C. Duinenrit: de wind duwt je opzij. Vuurkrater: door een ring als de lava spuit = een duw
#  D. Koraalbaai: onder water kleurt de mist blauw, en daarna weer gewoon
#  E. Neonstad: je schip draait in de magneettunnel om zijn as, zonder dat het anders rijdt, en niet in de cockpit
# Op de oude versie (zonder trucs) mislukt alles.
# python3 -I proef520.py <map>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from proefhulp import *
from playwright.sync_api import sync_playwright

KLAAR = """async () => { const h = window.__hexgl.hexGL(), B = await import('./hexgl-banen.js?v=1'), H = window.__hexgl.H, c = h.components.shipControls
  h.active = false; bkcore.Audio.play = () => {}
  const zet = (l, i, o = 0) => { const P = H.terugPlek(l, i, 0), [zx, zz] = H.zijkant(l, i); c.reset(new THREE.Vector3(P.x + zx * o, P.y, P.z + zz * o), new THREE.Vector3(0, H.yawNaarDraai(P.yaw), 0)); c.active = true; c.auto = { steer: 0, gas: true, left: false, right: false } }
  const yaw = () => { const v = new THREE.Vector3(0, 0, 1); c.dummy.quaternion.multiplyVector3(v); return Math.atan2(v.x, v.z) }
  window.__p = { h, B, H, c, zet, yaw } }"""
ZIJWEG = """() => { const { B, H, c, zet, yaw } = window.__p, l = B.LIJN, z = B.zijwegVan(B.BAAN.id), n = l.length, i0 = Math.round(B.BAAN.zijweg.van * n), i1 = Math.round(B.BAAN.zijweg.tot * n)
  zet(z, 1); let k = 1, bots = 0, i = i0, boost = 0, t = 0
  for (; t < 3000 && k < z.length - 4; t++) { while (k < z.length - 1 && Math.hypot(z[k][0] - c.dummy.position.x, z[k][2] - c.dummy.position.z) > Math.hypot(z[k + 1][0] - c.dummy.position.x, z[k + 1][2] - c.dummy.position.z)) k++
    const d = z[Math.min(z.length - 1, k + 3)]; c.auto.steer = Math.max(-1, Math.min(1, -H.stuurFout(yaw(), c.dummy.position.x, c.dummy.position.z, d[0], d[2]) * 3.5)); c.auto.gas = c.speed < 4; c.update(1)
    if (c.collision.left || c.collision.right || c.collision.front) bots++; if (c.boost > 1) boost++; i = H.dichtstbij(l, c.dummy.position.x, c.dummy.position.z, i) }
  return { t, bots, boost, over: i1 - i, val: c.falling } }"""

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
        # 29 dec 2026: het keuzescherm heeft per baan een plaatje, en op elke baan zijn de huiden echt geladen
        hexgp_meer(q); q.locator('[data-keus=sprint]').click(); q.locator('[data-keus=hangar-kies]').click()
        kaart = q.evaluate("() => [...document.querySelectorAll('.hx-laag [data-keus^=baan-]')].map(k => (getComputedStyle(k).backgroundImage.match(/kaart-(\\w+)/) || [])[1])")
        check(kaart == ['stad', 'woestijn', 'ijs', 'jungle', 'vulkaan', 'strand', 'maan', 'mars', 'station'], 'plaatjes bij Kies een baan (%s)' % kaart)
        # 29 dec 2026: Marcels texturen: elke baan heeft zijn eigen wegdek, en wat in BIOMEN staat is er ook echt
        for id, plek, plaatje in [('stad', 'gebouw', 'gebouw'), ('maan', 'dok', 'maanwand'), ('vulkaan', 'lava', 'lava')]:
            baan(id); r = q.evaluate("async p => { const { huidVan } = await import('./hexgl-biomen.js?v=1'); return ['weg', p].map(k => { const t = huidVan(k); return t && t.image.width === 512 ? t.image.src.match(/([\\w-]+)\\.webp/)[1] : null }) }", plek)
            check(r == ['weg-' + id, plaatje], 'eigen texturen op %s (%s)' % (id, r))
        # 29 dec 2026: reclameborden op zes banen; niet op de wilde banen, en nooit een naam die echt bestaat
        r = {}
        for id in ['stad', 'station', 'strand', 'woestijn', 'mars', 'maan', 'jungle']:
            baan(id); r[id] = q.evaluate("() => { const t = window.__hexgl.hexGL().track; return t.reclame ? [t.reclame.length, [...new Set(t.reclame.map(b => b.merk))].length, t.reclame.some(b => ['SKYNAP', 'FLIPFIN', 'BOLTBARN'].includes(b.merk))] : null }")
        check(r['jungle'] is None and all(r[k] and r[k][0] >= 5 and r[k][1] >= 5 and not r[k][2] for k in r if k != 'jungle') and r['station'][0] > 20, 'reclameborden (%s)' % r)
        # 29 dec 2026: hologrammen op vier banen: het plaatje is geladen, ze draaien naar je toe en bewegen
        r = {}
        for id in ['stad', 'station', 'maan', 'mars', 'jungle']:
            baan(id); r[id] = q.evaluate("""() => { const { h } = window.__p, l = h.track.holo; if (!l) return null; const c = h.components.cameraChase.camera, a = l[0]; c.position.set(a.x + 300, a.y, a.z); h.track.beweeg(1); const y0 = a.m.position.y, d = Math.abs(a.m.rotation.y - Math.PI / 2); h.track.beweeg(60); return [l.length, new Set(l.map(x => x.wat)).size, l.every(x => x.m.material.map.image.width === 1024), d < 0.5, a.m.position.y !== y0, l.filter(x => x.boven).length >= 2] }""")
        check(r['jungle'] is None and all(r[k] and r[k][0] >= 6 and r[k][1:] == [4, True, True, True, True] for k in r if k != 'jungle'), 'hologrammen (%s)' % r)
        for id in ['jungle', 'ijs', 'mars']:   # A
            baan(id); r = q.evaluate(ZIJWEG)
            check(r['t'] < 3000 and r['bots'] == 0 and not r['val'] and 0 <= r['over'] < 12 and r['boost'] > 20, 'A %s: over de zijweg, met versnelling, en je plaats klopt (%s)' % (id, r))
        for id in ['ijs', 'maan']:   # B
            baan(id)
            r = q.evaluate("""() => { const { h, B, H, c, zet, yaw } = window.__p, l = B.LIJN, [a, e] = B.gatVan(B.BAAN, l.length), uit = []
              for (const v of [1.5, 5]) { zet(l, a - 10); let t = 0, hoog = 0, i = a - 10; for (; t < 2500 && i < e + 6; t++) { i = H.dichtstbij(l, c.dummy.position.x, c.dummy.position.z, i); const d = l[i + 3]; c.auto.steer = Math.max(-1, Math.min(1, -H.stuurFout(yaw(), c.dummy.position.x, c.dummy.position.z, d[0], d[2]) * 3.5)); c.speed = v; c.update(1); hoog = Math.max(hoog, c.dummy.position.y) } uit.push([t < 2500, c.falling, hoog > l[a - 10][1] + 25]) }
              const m = l[(a + e) / 2], weg = h.manager.get('game').scene.children.filter(o => o.geometry && o.geometry.faceVertexUvs && o.geometry.faceVertexUvs[0].length && o.geometry.faces.length > 1500 && o.material.map)
              const dek = weg.some(o => o.geometry.faces.some(f => { const w = [f.a, f.b, f.c, f.d].map(i => o.geometry.vertices[i]); return Math.abs((w[0].x + w[2].x) / 2 - m[0]) < 30 && Math.abs((w[0].z + w[2].z) / 2 - m[2]) < 30 })); return { uit, weg: weg.length, dek } }""")
            check(r['uit'] == [[True, False, True]] * 2 and r['weg'] >= 1 and not r['dek'], 'B %s: de sprong over de kloof (%s)' % (id, r))
        baan('woestijn')   # C
        r = q.evaluate("""() => { const { B, c, zet } = window.__p, l = B.LIJN, i = Math.round(0.585 * l.length), [zx, zz] = window.__p.H.zijkant(l, i); const ver = kracht => { zet(l, i); const oud = c.collisionMap.kracht; if (!kracht) c.collisionMap.kracht = null; for (let t = 0; t < 60; t++) { c.speed = 5; c.update(1) } c.collisionMap.kracht = oud; return c.dummy.position.x * zx + c.dummy.position.z * zz }; return ver(true) - ver(false) }""")
        check(r > 5, 'C de wind duwt je opzij (%.1f)' % r)
        baan('vulkaan')
        r = q.evaluate("""() => { const { B, c, zet } = window.__p, l = B.LIJN, i = Math.round(B.BAAN.geisers[1] * l.length); return [0, 1].map(aan => { zet(l, i - 1); B.KLOK.t = 0; while (B.spuit(B.KLOK.t, 1) !== !!aan) B.KLOK.t++; if (aan) B.KLOK.t += 3; let m = 0; for (let t = 0; t < 30; t++) { c.speed = 4; c.update(1); m = Math.max(m, c.boost) } return m }) }""")
        check(r[0] == 0 and r[1] > 1, 'C een duw van de lavafontein, alleen als hij spuit (%s)' % r)
        baan('station')
        r = q.evaluate("""() => { const { B, c, zet } = window.__p, l = B.LIJN, i = Math.round(B.BAAN.poorten[1] * l.length); return [0, 8].map(op => { zet(l, i + op - 1); B.KLOK.t = 0; let m = 0; for (let t = 0; t < 20; t++) { c.speed = 4; c.update(1); m = Math.max(m, c.boost) } return m }) }""")
        check(r[0] > 1 and r[1] == 0, 'C een ring in het Ruimtedok geeft altijd een duw, ernaast niet (%s)' % r)
        baan('strand')   # D
        r = q.evaluate("""() => { const { h, B, c, zet } = window.__p, l = B.LIJN, f = h.manager.get('game').scene.fog; return [0.623, 0.2].map(d => { zet(l, Math.round(d * l.length)); for (let t = 0; t < 20; t++) c.update(1); h.components.cameraChase.update(1, 0); h.track.beweeg(1); return [f.color.getHex(), f.far] }) }""")
        check(r[0] == [0x2a93bb, 1500] and r[1] == [0xbfeaf2, 4300], 'D onder water blauwe mist, daarna gewoon (%s)' % r)
        baan('stad')   # E
        r = q.evaluate("""async () => { const { h, B, c, zet } = window.__p, T = (await import('./hexgl-blikvangers.js?v=1')).TUNNEL, l = B.LIJN, cc = h.components.cameraChase, x = window.__hexgl.stadExtra(), hoek = () => { cc.update(1, 0); h.track.naCamera(1); return x.rol() }
          zet(l, T[0] - 6); for (let t = 0; t < 5; t++) c.update(1); const buiten = hoek()
          zet(l, (T[0] + T[1]) / 2 - 8); for (let t = 0; t < 5; t++) c.update(1); const p0 = c.dummy.position.clone(), camY = cc.camera.up.y, binnen = hoek(), stil = p0.distanceTo(c.dummy.position)
          cc.mode = cc.modes.COCKPIT; const cockpit = hoek(); cc.mode = cc.modes.CHASE; return { buiten, binnen, stil, camY, cockpit } }""")
        check(r['buiten'] == 0 and r['binnen'] > 1 and r['stil'] == 0 and r['camY'] == 1 and r['cockpit'] == 0, 'E draaien in de magneettunnel (%s)' % r)
        ctx.close(); b.close()
except Exception as e:
    check(False, 'fout: %s' % e)
klaar()
