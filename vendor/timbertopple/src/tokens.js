// Het voorbeeld van "afmaken": een houten appel uit de boom wordt een dun, beschilderd blokje.
import * as THREE from '../lib/three.module.js?v=1'
import { houtplek, rol } from './vormen.js?v=1'
import { Houtgroep, KLEUREN } from './materialen.js?v=1'
import { APPELBOOM, BLAD } from './wereld.js?v=1'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
function appelvorm() {
  const p = [[0, -0.27], [0.1, -0.31], [0.22, -0.26], [0.31, -0.12], [0.34, 0.04], [0.3, 0.19], [0.2, 0.27], [0.1, 0.26], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y))
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(20).map(q => new THREE.Vector2(Math.max(0, q.x), q.y)), 20)
  return houtplek(g, 'y')
}
const zacht = t => t * t * (3 - 2 * t)
export function maakTokens({ scene, materiaal, wereld, blokken, camera, dicht, spaanders, geluid, klaar }) {
  const lijf = new Houtgroep(scene, appelvorm(), materiaal, 8), steel = new Houtgroep(scene, rol(0.03, 0.22, 0.008, 8), materiaal, 8)
  const [bx, bz] = APPELBOOM; let top = 0; while (wereld.soort(bx, top, bz) !== 4) top++
  // plek van de appel, en het blad waar hij aan hangt
  const appels = [[bx + 1.5, top + 2.55, bz + 1.35, [1, 3, 1]], [bx + 0.5, top + 1.72, bz + 1.5, [0, 2, 1]], [bx - 0.45, top + 2.62, bz + 2.2, [-1, 3, 1]]]
    .map(([x, y, z, b]) => ({ plek: V(x, y, z), blad: [bx + b[0], top + b[1], bz + b[2]], groei: 1 }))
  let vlucht = null; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1)
  const los = new Houtgroep(scene, blokken.groep.token.geo, materiaal, 1), plaatje = new THREE.Mesh(blokken.plaatjeGeo, blokken.plaatjeMat); plaatje.visible = false; plaatje.matrixAutoUpdate = false; scene.add(plaatje)
  const hangt = a => wereld.soort(...a.blad) === BLAD
  const appel = (p, draai, sx, sy, sz, i) => {
    m.compose(p, draai, s.set(sx, sy, sz)); lijf.zet(m, KLEUREN.rood.hout, KLEUREN.rood.verf, 0.97, i)
    m.compose(V(0, 0.3 * sy, 0).applyQuaternion(draai).add(p), draai, s.set(sx, sy, sz)); steel.zet(m, KLEUREN.eiken.hout, undefined, 1, i)
  }
  return {
    appels, bezig: () => !!vlucht,
    raak(o, r, max) {   // welke appel wijs je aan?
      let beste = null
      for (const a of appels) { if (a.groei < 1 || !hangt(a)) continue; const d = a.plek.clone().sub(o), t = d.dot(r); if (t > 0 && t < max + 0.6 && d.addScaledVector(r, -t).length() < 0.48 && (!beste || t < beste.t)) beste = { a, t } }
      return beste && beste.a
    },
    maakAf(a) { if (vlucht) return false; a.groei = -5; vlucht = { t: 0, van: a.plek.clone() }; geluid('pluk'); return true },
    stap(dt) {
      lijf.leeg(); steel.leeg(); los.leeg(); plaatje.visible = false
      appels.forEach((a, i) => { if (a.groei < 1) a.groei = Math.min(1, a.groei + dt); if (a.groei > 0 && hangt(a)) { const g = zacht(a.groei); appel(a.plek, q.identity(), g, g, g, i) } })
      if (vlucht) {
        const f = vlucht; f.t += dt
        const voor = V(0, 0, dicht() ? -3.2 : -5).applyMatrix4(camera.matrixWorld), k = zacht(Math.min(1, f.t / 0.6)), p = f.van.clone().lerp(voor, k); p.y += Math.sin(k * Math.PI) * 0.8
        const draai = camera.quaternion.clone()
        if (f.t < 0.95) {   // draaien en platdrukken
          const plat = zacht(Math.max(0, Math.min(1, (f.t - 0.6) / 0.35))); draai.multiply(q.setFromAxisAngle(V(0, 1, 0), zacht(Math.min(1, f.t / 0.85)) * Math.PI * 4))
          appel(p, draai, 1 + plat * 0.3, 1 + plat * 0.25, 1 - plat * 0.82, 9)
        } else {
          if (!f.pof) { f.pof = true; spaanders(p, 14, [KLEUREN.beuken.hout, 0xc93a32], 1.6); geluid('klaar') }
          const w = f.t - 0.95, veer = 1 + Math.sin(Math.min(1, w / 0.35) * Math.PI) * 0.28, weg = zacht(Math.max(0, Math.min(1, (w - 0.75) / 0.45)))
          p.add(V(0, -1.9 * weg, 0).applyQuaternion(camera.quaternion)); draai.multiply(q.setFromAxisAngle(V(0, 1, 0), Math.sin(w * 5) * 0.35 * (1 - weg)))
          m.compose(p, draai, s.setScalar(veer * (1 - weg * 0.8))); los.zet(m, KLEUREN.beuken.hout, undefined, 1, 3); plaatje.matrix.copy(m); plaatje.visible = true
          if (weg >= 1) { vlucht = null; plaatje.visible = false; los.leeg(); klaar() }
        }
      }
      lijf.klaar(); steel.klaar(); los.klaar()
    },
  }
}
