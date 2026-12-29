// hexgl-herstart.js (25 dec 2026, Marcel) - omploffen in HexGL 🏁: is het schild op (of val je van de baan), dan ploft
// het schip om (een vuurbal) en staat het na H.HERSTART_MS weer op de baan, een stukje terug, met een vol schild.
// ShipControls vraagt dat via ctrl.opKapot (vendor/hexgl, zie LEESMIJ.txt). Zegt mag() nee (Overleven: jouw schip),
// dan is het schip echt kapot, zoals in het origineel.
//
//   const herstart = maakHerstart(hexGL, { mag: ctrl => true, opBoem: (ctrl, plek) => {} })
//   herstart.koppel(ctrl)   voor elk schip (jij en de computerschepen)
//   herstart.update()       elk beeld; herstart.boem(x, y, z) = alleen de vuurbal (het schip van een vriend)
//   herstart.bezig(ctrl)    staat dit schip nu stil na een ontploffing?
import * as H from './hexgl.js?v=1'
import { LIJN, BAAN, vormenVan } from './hexgl-banen.js?v=1'

// (Three.js r50: een kind is niet vanzelf onzichtbaar als zijn ouder het is; het model uit de garage, de motorvlam)
function zichtbaar(mesh, aan) { mesh.visible = aan; for (const k of mesh.children) if (!k.isBord) zichtbaar(k, aan) }

export function maakHerstart(hexGL, { mag = () => true, opBoem = () => {} } = {}) {
  const scene = hexGL.manager.get('game').scene
  const wacht = new Map()   // ctrl -> { tot, index }
  const ballen = []
  const nu = () => performance.now()

  let vuurTex = null
  function vuur() {   // een ronde vlam (wit in het midden, oranje, dan doorzichtig), één keer getekend
    if (vuurTex) return vuurTex
    const d = document.createElement('canvas'); d.width = d.height = 128
    const g = d.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,255,230,1)'); r.addColorStop(0.25, 'rgba(255,200,80,0.95)'); r.addColorStop(0.6, 'rgba(255,90,20,0.6)'); r.addColorStop(1, 'rgba(255,40,0,0)')
    g.fillStyle = r; g.fillRect(0, 0, 128, 128)
    vuurTex = new THREE.Texture(d); vuurTex.needsUpdate = true
    return vuurTex
  }
  function boem(x, y, z) {   // een vuurbal (sprites kijken altijd naar de camera): groter worden en vervagen
    for (const [groot, duur, dx] of [[0.11, 800, 0], [0.07, 600, 4], [0.07, 650, -4]]) {
      const m = new THREE.Sprite({ map: vuur(), useScreenCoordinates: false, color: 0xffffff, blending: THREE.AdditiveBlending })
      m.position.set(x + dx, y + 4, z); m.scale.set(0.015, 0.015, 1); scene.add(m)
      ballen.push({ m, begin: nu(), duur, groot })
    }
  }
  function start(ctrl) {
    const p = ctrl.dummy.position
    const index = H.dichtstbij(LIJN, p.x, p.z)
    wacht.set(ctrl, { tot: nu() + H.HERSTART_MS, index })
    ctrl.speed = 0; ctrl.boost = 0; ctrl.active = false
    if (ctrl.mesh) zichtbaar(ctrl.mesh, false)
    const [bx, by, bz] = vormenVan(BAAN.id).plek(p.x, p.y, p.z); boem(bx, by, bz)
    opBoem(ctrl, { x: p.x, y: p.y, z: p.z })
  }
  function terug(ctrl, w) {
    const plek = H.terugPlek(LIJN, w.index)
    ctrl.reset(new THREE.Vector3(plek.x, plek.y, plek.z), new THREE.Vector3(0, H.yawNaarDraai(plek.yaw), 0))
    ctrl.active = true
    if (ctrl.mesh) zichtbaar(ctrl.mesh, true)
  }
  function update() {
    const t = nu()
    for (const [ctrl, w] of wacht) if (t >= w.tot) { wacht.delete(ctrl); terug(ctrl, w) }
    for (let i = ballen.length - 1; i >= 0; i--) {
      const b = ballen[i], f = (t - b.begin) / b.duur
      if (f >= 1) { scene.remove(b.m); ballen.splice(i, 1); continue }
      const s = 0.015 + b.groot * Math.sqrt(f); b.m.scale.set(s, s, 1); b.m.opacity = 1 - f * f
    }
  }
  return {
    // (ShipControls vraagt het elk beeld zolang het schild op is: één keer omploffen)
    koppel(ctrl) { ctrl.opKapot = c => { if (wacht.has(c)) return true; if (!mag(c)) return false; start(c); return true } },
    los(ctrl) { ctrl.opKapot = null; wacht.delete(ctrl) },
    update, boem,
    bezig: ctrl => wacht.has(ctrl),
    reset() { wacht.clear(); for (const b of ballen) scene.remove(b.m); ballen.length = 0 },
    stop() { this.reset() },
  }
}
