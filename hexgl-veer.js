// hexgl-veer.js (30 dec 2026, Marcel) - vering, zwaartekracht en hoge heuvels in HexGP 🏁, voor banen met `golven` (alle negen).
// Het schip plakt daar niet meer aan de weg: over een heuveltop kom je los, je valt, en je veert door bij de landing.
//
//   golven: [[punt, hoogte], …]   in BANEN (hexgl-banen.js): de hoogte van de weg op dat punt van de lijn; ertussen loopt hij
//                                 vloeiend (vlak bij elk genoemd punt, het steilst halverwege). De laatste sluit aan op de eerste
//   maakHoogte(golven, n)         → f(s): de hoogte op punt s (ook tussen twee punten in)
//   VEER                          zwaartekracht en vering; staat als `veer` op de hoogtekaart, ShipControls.veren rekent ermee
//   maakVeerEffect({…})           de schaduw op de weg terwijl je vliegt, en een ring van stof en een trilling bij de landing
// De camera die iets achterloopt en meedeint zit in vendor/hexgl/bkcore/hexgl/CameraChase.js.
export const VEER = {
  zwaar: 0.16,       // zwaartekracht: zoveel sneller val je per beeld (1/60 tel), bij topsnelheid 7 (Rustig); een sneller schip krijgt er meer van
  trek: 60,          // hoe hoger je vliegt, hoe harder de weg trekt: op deze hoogte het dubbele. Zo vlieg je na een versnelling niet te ver
  veer: 0.075,       // hoe stug de vering is
  demp: 0.26,        // hoe snel het veren ophoudt
  diep: 5.5,         // zo ver zakt het schip hoogstens door (het wegdek ligt 9 lager)
  omlaag: 2.3,       // bergaf hoogstens zoveel sneller
  omhoog: 0.9,       // bergop hoogstens zoveel trager
  klap: 1.6,         // vanaf deze snelheid telt een landing
}
export function maakHoogte(golven, n) {
  const g = [...golven, [golven[0][0] + n, golven[0][1]]]
  return s => {
    s = (s % n + n) % n; if (s < g[0][0]) s += n
    let k = 0; while (k < g.length - 2 && s >= g[k + 1][0]) k++
    const [a, h] = g[k], [b, j] = g[k + 1]; return h + (j - h) * (1 - Math.cos(Math.PI * (s - a) / (b - a))) / 2
  }
}

export function maakVeerEffect({ hexGL, stof = 0xf0c890, onder = 9, opLanding }) {
  const c = hexGL.components.shipControls; if (!c.heightMap || !c.heightMap.veer) return null
  const scene = hexGL.manager.get('game').scene, vlak = (teken, opties) => {
    const d = document.createElement('canvas'); d.width = d.height = 64; const g = d.getContext('2d'); teken(g); const t = new THREE.Texture(d); t.needsUpdate = true
    const geo = new THREE.Geometry(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) geo.vertices.push(new THREE.Vector3(x, 0, z))
    geo.faces.push(new THREE.Face4(0, 1, 2, 3)); geo.faceVertexUvs[0].push([[0, 0], [1, 0], [1, 1], [0, 1]].map(v => new THREE.UV(...v))); geo.computeFaceNormals(); geo.computeBoundingSphere()
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, ...opties })); m.doubleSided = true; m.rotation.order = 'YXZ'; m.visible = false; scene.add(m); return m
  }
  const rond = (g, a, b, stops) => { const v = g.createRadialGradient(32, 32, a, 32, 32, b); for (const [p, k] of stops) v.addColorStop(p, k); g.fillStyle = v; g.fillRect(0, 0, 64, 64) }
  const schaduw = vlak(g => rond(g, 0, 31, [[0, 'rgba(0,0,0,1)'], [0.55, 'rgba(0,0,0,.75)'], [1, 'rgba(0,0,0,0)']]), {})
  const ring = vlak(g => rond(g, 8, 31, [[0, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]), { color: stof })
  let gezien = c.landingen || 0, tijd = 1
  const leg = (m, h) => { const p = c.dummy.position, d = c.dummy.matrix.elements; m.position.set(p.x, h - onder + 1.7, p.z); m.rotation.set(-(c.wegHelling || 0), Math.atan2(d[8], d[10]), 0) }
  return {
    update(dt = 1) {
      const los = c.lucht > 0 && !c.destroyed, h = c.wegHoogte, op = los ? c.dummy.position.y - h : 0
      schaduw.visible = los && op > 2
      if (schaduw.visible) { leg(schaduw, h); const k = 1 / (1 + op / 90); schaduw.scale.set(6 * (0.6 + 0.4 * k), 1, 7.5 * (0.6 + 0.4 * k)); schaduw.material.opacity = Math.min(1, (op - 2) / 6) * (0.25 + 0.4 * k) }
      if (c.landingen !== gezien) { gezien = c.landingen; tijd = 0; leg(ring, h); ring.kracht = Math.min(1, c.klap / 6); if (opLanding) opLanding(c.klap) }
      tijd = Math.min(1, tijd + dt / 26); ring.visible = tijd < 1
      if (ring.visible) { const s = 6 + 26 * Math.sqrt(tijd) * (0.5 + ring.kracht); ring.scale.set(s, 1, s); ring.material.opacity = 0.7 * (1 - tijd) * (0.4 + 0.6 * ring.kracht) }
    },
    stop() { scene.remove(schaduw); scene.remove(ring) },
  }
}
