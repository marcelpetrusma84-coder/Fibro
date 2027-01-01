// Spullen die op de grond liggen. Loop erlangs en je raapt ze op.
import * as THREE from '../lib/three.module.js?v=1'
import { doos, rol } from './vormen.js?v=1'
import { Houtgroep, KLEUREN } from './materialen.js?v=1'
import { NAMEN } from './spullen.js?v=1'

const KLEUR = { hek: 'eiken', ladder: 'eiken', kist: 'eiken', werkbank: 'beuken', wiel: 'eiken', propeller: 'beuken', appel: 'rood', auto: 'blauw', boot: 'blauw', vlieg: 'rood' }
export function maakBuit({ scene, materiaal, wereld, pak, geluid, meld }) {
  const blok = new Houtgroep(scene, doos(0.36, 0.36, 0.36, 0.05, 2), materiaal, 24), schijf = new Houtgroep(scene, rol(0.2, 0.09, 0.03, 20), materiaal, 24), lijst = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), een = new THREE.Vector3(1, 1, 1)
  return {
    lijst,
    leg(p, wat, n) { if (n > 0) lijst.push({ p: new THREE.Vector3(p.x, p.y + 0.3, p.z), v: new THREE.Vector3((Math.random() - 0.5) * 4, 3 + Math.random() * 2.5, (Math.random() - 0.5) * 4), wat, n, t: 0 }) },
    strooi(p, o) { for (const [k, n] of Object.entries(o)) this.leg(p, k, n) }, leeg() { lijst.length = 0 },
    stap(dt, wie) {
      if (!lijst.length && !blok.mesh.count && !schijf.mesh.count) return; blok.leeg(); schijf.leeg(); const op = {}
      for (let i = lijst.length - 1; i >= 0; i--) {
        const d = lijst[i]; d.t += dt; d.v.y = Math.max(-14, d.v.y - 16 * dt); const r = wie ? wie.clone().setY(wie.y - 0.3).sub(d.p) : null, ver = r ? r.length() : 99
        if (d.t > 0.6 && ver < 2.6) { d.p.addScaledVector(r.normalize(), dt * 9); if (ver < 0.7) { op[d.wat] = (op[d.wat] || 0) + d.n; lijst.splice(i, 1); continue } }
        else { const nx = d.p.x + d.v.x * dt, nz = d.p.z + d.v.z * dt; if (!wereld.vast(Math.floor(nx), Math.floor(d.p.y), Math.floor(nz))) { d.p.x = nx; d.p.z = nz } else d.v.x = d.v.z = 0; d.p.y += d.v.y * dt; if (wereld.vast(Math.floor(d.p.x), Math.floor(d.p.y - 0.2), Math.floor(d.p.z)) && d.v.y < 0) { d.p.y = Math.floor(d.p.y - 0.2) + 1.2; d.v.set(d.v.x * 0.5, d.v.y < -4 ? 2 : 0, d.v.z * 0.5) } if (d.p.y < -20 || d.t > 400) { lijst.splice(i, 1); continue } }
        m.compose(new THREE.Vector3(d.p.x, d.p.y + 0.08 + Math.sin(d.t * 3) * 0.05, d.p.z), q.setFromEuler(e.set(d.wat === 'munt' ? Math.PI / 2 : 0, d.t * 1.6, 0, 'YXZ')), een); if (d.wat === 'munt' || d.wat === 'wiel') schijf.zet(m, d.wat === 'munt' ? 0xe0ad3c : 0x94643c, d.wat === 'munt' ? 0xe0ad3c : undefined, 1, i); else { const k = KLEUREN[KLEUREN[d.wat] ? d.wat : KLEUR[d.wat]]; blok.zet(m, k.hout, k.verf, 0.96, i) }
      }
      blok.klaar(); schijf.klaar(); const r = Object.entries(op); if (r.length) { for (const [k, n] of r) pak(k, n); geluid('klaar'); meld('Opgeraapt: ' + r.map(([k, n]) => `${n} × ${NAMEN[k].toLowerCase()}`).join(', ')) }
    },
  }
}
