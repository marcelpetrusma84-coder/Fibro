// Vaste houten bouwwerken: de bruggen waar je onderdoor vaart en de steiger.
import * as THREE from '../lib/three.module.js?v=1'
import { doos, rol } from './vormen.js?v=1'
import { samen, BEUK, EIK, DONKER, ROOD } from './figuren.js?v=1'
import { R } from './natuurkunde.js?v=1'

export const BRUGGEN = [{ van: 0.4, op: 6.5, af: 12.5, tot: 18.6, z: 6 }, { van: -0.8, op: 5.3, af: 11.4, tot: 17.5, z: 30 }], DEK = 1.98
export const STEIGER = { x: [5.2, 8.2], z: [-0.4, 1.2] }
export function maakBouwsels(scene, natuur, materiaal) {
  const vast = (x, y, z, a, b, c, schuin = 0) => { const k = natuur.w.createCollider(R.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), schuin)).setFriction(0.8)); natuur.bouwsel.add(k.handle) }
  const plank = doos(0.47, 0.13, 2.7, 0.03, 1, 'z'), paal = doos(0.22, 1, 0.22, 0.04, 1, 'y')
  for (const { van, op, af, tot, z } of BRUGGEN) {
    const d = [], hoogte = x => x < op ? DEK * (x - van) / (op - van) : x > af ? DEK * (tot - x) / (tot - af) : DEK, h1 = Math.atan2(DEK, op - van), h2 = -Math.atan2(DEK, tot - af)
    for (const [a, b, h] of [[van, op, h1], [op, af, 0], [af, tot, h2]]) {
      const l = (b - a) / Math.cos(h), n = Math.round(l / 0.5), m = (a + b) / 2, y = (hoogte(a + 0.001) + hoogte(b - 0.001)) / 2, dx = Math.sin(h), dy = Math.cos(h)
      for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n; d.push([plank, [x + dx * 0.065, hoogte(x) - dy * 0.065, z], i % 3 === 1 ? 0xc79a66 : BEUK, undefined, [0, 0, h]]) }
      vast(m + dx * 0.1, y - dy * 0.1, z, l / 2, 0.1, 1.35, h)
      for (const s of [-1, 1]) {   // balk eronder, leuning erboven
        const lang = doos(l, 0.14, 0.13, 0.03, 1); d.push([lang, [m + dx * 0.19, y - dy * 0.19, z + s * 1.05], EIK, undefined, [0, 0, h]])
        d.push([lang, [m - dx * 0.62, y + dy * 0.62, z + s * 1.31], EIK, undefined, [0, 0, h]]); vast(m - dx * 0.32, y + dy * 0.32, z + s * 1.31, l / 2, 0.34, 0.06, h)
        const stijl = doos(0.12, 0.66, 0.12, 0.025, 1, 'y'), k = Math.max(2, Math.round(l / 1.5)); for (let i = 0; i <= k; i++) { const x = a + (b - a) * (0.03 + 0.94 * i / k); d.push([stijl, [x, hoogte(x) + 0.3, z + s * 1.31], BEUK]) }
      }
    }
    for (const x of [op, af]) for (const s of [-1, 1]) { const p = doos(0.26, DEK + 2.1, 0.26, 0.05, 2, 'y'); d.push([p, [x, (DEK + 0.75 - 1.35) / 2, z + s * 1.31], EIK]); d.push([rol(0.16, 0.12, 0.04, 14), [x, DEK + 0.8, z + s * 1.31], ROOD, 0xc2453c]); vast(x, 0.3, z + s * 1.31, 0.13, 1.6, 0.13) }
    for (const x of [(van + op) / 2, (af + tot) / 2]) for (const s of [-1, 1]) d.push([paal, [x, hoogte(x) - 0.65, z + s * 1.05], EIK])
    scene.add(samen(d, materiaal))
  }
  const { x, z } = STEIGER, d = [], n = Math.round((x[1] - x[0]) / 0.38), lp = doos(0.35, 0.12, z[1] - z[0], 0.03, 1, 'z')
  for (let i = 0; i < n; i++) d.push([lp, [x[0] + (i + 0.5) * (x[1] - x[0]) / n, 0.1, (z[0] + z[1]) / 2], i % 4 === 2 ? 0xc79a66 : BEUK])
  for (const a of [x[0] + 1.4, x[1] - 0.1]) for (const b of z) { d.push([doos(0.24, 1.9, 0.24, 0.05, 2, 'y'), [a, -0.3, b], EIK]); vast(a, -0.3, b, 0.12, 0.95, 0.12) }
  vast((x[0] + x[1]) / 2, 0.06, (z[0] + z[1]) / 2, (x[1] - x[0]) / 2, 0.1, (z[1] - z[0]) / 2); scene.add(samen(d, materiaal))
}
