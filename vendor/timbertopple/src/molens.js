// De draaiende wieken van de molens in de dorpen.
import * as THREE from '../lib/three.module.js?v=1'
import { doos, rol } from './vormen.js?v=1'
import { samen, BEUK, EIK, ROOD } from './figuren.js?v=1'
import { dorpenRond } from './dorpen.js?v=1'

export function maakMolens(scene, wereld, materiaal) {
  const d = [[rol(0.34, 0.5, 0.08, 18), [0, 0, 0], ROOD, ROOD, [Math.PI / 2, 0, 0]], [rol(0.14, 1.2, 0.03, 12), [0, 0, -0.5], EIK, undefined, [Math.PI / 2, 0, 0]]]
  for (let i = 0; i < 4; i++) {
    const h = i * Math.PI / 2, c = Math.cos(h), s = Math.sin(h), op = (a, b) => [a * c - b * s, a * s + b * c, 0]
    d.push([doos(0.17, 4.6, 0.14, 0.04, 2, 'y'), op(0, 2.4), EIK, undefined, [0, 0, h]]); for (let k = 0; k < 7; k++) d.push([doos(0.95, 0.1, 0.07, 0.02, 1), op(0.52, 1.3 + k * 0.54), BEUK, undefined, [0, 0, h]]); d.push([doos(0.09, 3.5, 0.08, 0.02, 1, 'y'), op(0.97, 2.9), BEUK, undefined, [0, 0, h]])
  }
  const model = samen(d, materiaal), staan = new Map(); let klok = 0
  return {
    staan,
    stap(dt, p, ver) {
      klok -= dt
      if (klok < 0) {
        klok = 0.5; const nu = dorpenRond(p.x, p.z, ver + 20).filter(d => d.molen), ids = new Set(nu.map(d => d.id))
        for (const [k, m] of staan) if (!ids.has(k)) { scene.remove(m); staan.delete(k) }
        for (const d of nu) { let m = staan.get(d.id); if (!m) { m = model.clone(); m.position.set(d.molen[0] + 0.5, d.molen[1] + 0.5, d.molen[2] + 3.5); m.rotation.z = d.x; scene.add(m); staan.set(d.id, m) } m.visible = wereld.vast(d.molen[0], d.molen[1], d.molen[2] + 2) }
      }
      for (const m of staan.values()) m.rotation.z -= dt * 0.55
    },
  }
}
