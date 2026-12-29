// hexgl-hologram.js (29 dec 2026, Marcel) - grote hologrammen langs en boven de weg in HexGP 🏁: Neonstad, Ruimtedok, Maanbasis en
// Marskloof. De plaatjes maakte Marcel met Gemini (tests/gen/hexgp_holo.py): per baan vier stuks op zwart. Het licht telt op bij wat
// erachter zit, dus zwart is doorzichtig. Ze zweven, draaien langzaam heen en weer, kijken altijd een beetje jouw kant op en
// flikkeren af en toe. Je botst er niet tegenaan: ze staan naast de weg, of er hoog boven.
//
//   (gewoon: true = Marskloof: tegen een lichte lucht wordt licht dat optelt wit; daar heeft het plaatje een doorzichtige achtergrond)
//   HOLO                 per baan: wat erop staat, hoe groot, hoeveel naast de weg, en waar boven de weg (punten van de lijn)
//   holoPlekken({…})     zoekt de plekken naast de weg (met kiesPlekken van hexgl-reclame.js)
//   bouwHolo({…})        zet ze neer; geeft { lijst, beweeg(dt) }
import { WEG_ONDER } from './hexgl-banen.js?v=1'
import { kiesPlekken } from './hexgl-reclame.js?v=1'

export const HOLO = {
  stad: { wat: ['koi', 'robot', 'auto', 'lotus'], maat: 175, aantal: 6, boven: [122, 300, 578], volgorde: [0, 3, 2, 1], neon: 0x59d8ff, metaal: 'stadmetaal', leeg: [[0, 0.07], [0.86, 0.95]] },
  maan: { wat: ['astronaut', 'aarde', 'maanwagen', 'satelliet'], maat: 165, aantal: 5, boven: [308, 545], volgorde: [0, 3, 1, 2], neon: 0x8fdcff, metaal: 'dok', leeg: [[0.66, 0.79]] },
  mars: { wat: ['boom', 'raket', 'mijnrobot', 'mars'], maat: 165, gewoon: true, aantal: 5, boven: [356, 600], volgorde: [1, 3, 2, 0], neon: 0xffa63c, metaal: 'dok', leeg: [[0.14, 0.3]] },
  // binnen: naast de weg boven de tribunes, [punt, kant]
  station: { wat: ['schip', 'planeet', 'beker', 'melkweg'], maat: 125, aantal: 0, boven: [55, 160, 405], zij: [[12, 1], [125, -1], [220, 1], [350, -1], [372, 1], [430, -1], [455, 1], [528, -1]], volgorde: [1, 0, 2, 3], neon: 0x59e0ff, metaal: 'dok', leeg: [] },
}
export const BOVEN = 36, KLEINER = 0.8   // zoveel ruimte is er onder een hologram boven de weg
export function holoUv(nr) { const r = 0.003, u = nr % 2 / 2, v = 1 - Math.floor(nr / 2) / 2; return [[u + r, v - 0.5 + r], [u + 0.5 - r, v - 0.5 + r], [u + 0.5 - r, v - r], [u + r, v - r]] }
// borden = de reclameborden die er al staan: daar blijven we een stuk vandaan
export function holoPlekken({ id, lijn, zij, half, vormen, borden = [], vrij = () => true, grond }) {
  const H = HOLO[id]; if (!H || !H.aantal) return []
  return kiesPlekken({ lijn, zij, half, vormen, aantal: H.aantal, leeg: H.leeg, hoog: 40, grond, vrij: (x, z, r) => vrij(x, z, r) && !borden.some(b => Math.hypot(b.x - x, b.z - z) < 300) })
}

export function bouwHolo({ scene, id, lijn, half, Bouw, zon, map, camera, plekken = [], mist = true, voet = null }) {
  const H = HOLO[id]; if (!H || !map) return null
  const n = lijn.length, g = new Bouw(zon), M = g.met(H.metaal), lijst = [], bundel = new THREE.Geometry(), wit = new THREE.Color(H.neon), zwart = new THREE.Color(0)
  const dwars = i => { const a = lijn[(i - 1 + n) % n], b = lijn[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l] }
  // een lichtbundel: smal en helder bij de lamp, breed en uitgedoofd bij het hologram
  const straal = (a, b, r0, r1) => {
    const p = [], w = [[-1, -1], [1, -1], [1, 1], [-1, 1]], v0 = bundel.vertices.length; for (const [q, r] of [[a, r0], [b, r1]]) for (const [x, z] of w) bundel.vertices.push(new THREE.Vector3(q[0] + x * r, q[1], q[2] + z * r))
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, f = new THREE.Face4(v0 + i, v0 + j, v0 + 4 + j, v0 + 4 + i); f.vertexColors = [wit, wit, zwart, zwart]; bundel.faces.push(f) }
  }
  const lamp = (x, y, z, r) => { M.stapel(x, y, z, [[0, r, 0x3a3f4c], [6, r * 0.9, 0x4c5262], [12, r * 0.55, 0x3a3f4c]], 10); g.stapel(x, y + 12, z, [[0, r * 0.5, H.neon, true], [3, r * 0.4, 0xffffff, true]], 10) }
  const zet = (x, y, z, maat, i, boven) => {
    const nr = H.volgorde[lijst.length % 4], geo = new THREE.Geometry(); for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) geo.vertices.push(new THREE.Vector3(a * maat, b * maat, 0))
    geo.faces.push(new THREE.Face4(0, 1, 2, 3)); geo.faceVertexUvs[0].push(holoUv(nr).map(v => new THREE.UV(...v))); geo.computeFaceNormals(); geo.computeBoundingSphere()
    const mat = new THREE.MeshBasicMaterial({ map, transparent: true, blending: H.gewoon ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, fog: false }), m = new THREE.Mesh(geo, mat); m.doubleSided = true; m.position.set(x, y, z); scene.add(m)
    lijst.push({ wat: H.wat[nr], x, y, z, maat, i, boven, m, fase: lijst.length * 1.7 })
  }
  for (const p of plekken) {   // naast de weg: een lamp op een paal, of (Neonstad) op een arm aan de weg
    const w = lijn[p.i], y = w[1] - WEG_ONDER - 34, diep = voet !== null ? voet : p.grond
    if (y - diep < 420) M.balk([p.x, diep - 20, p.z], [p.x, y, p.z], 16, 0x4a4f5c)
    else { const l = Math.hypot(w[0] - p.x, w[2] - p.z), t = (l - half - 6) / l; M.balk([p.x, y - 4, p.z], [p.x + (w[0] - p.x) * t, y - 12, p.z + (w[2] - p.z) * t], 11, 0x4a4f5c) }
    lamp(p.x, y, p.z, 26); straal([p.x, y + 14, p.z], [p.x, y + 30 + H.maat * 0.55, p.z], 9, H.maat * 0.34); zet(p.x, y + 40 + H.maat / 2, p.z, H.maat, p.i, false)
  }
  for (const [i, kant] of H.zij || []) {   // Ruimtedok: een lamp aan een arm boven de tribunes
    const [zx, zz] = dwars(i), p = lijn[i], y = p[1] - WEG_ONDER, op = (o, h) => [p[0] + zx * o * kant, y + h, p[2] + zz * o * kant], l = op(half + 52, 12)
    M.balk(op(half + 12, -30), op(half + 12, 8), 9, 0x4a4f5c); M.balk(op(half + 12, 8), l, 9, 0x4a4f5c); lamp(...l, 17); straal([l[0], l[1] + 14, l[2]], op(half + 52, 34 + H.maat * 0.55), 7, H.maat * 0.32); zet(...op(half + 52, 34 + H.maat / 2), H.maat, i, false)
  }
  for (const i of H.boven) {   // boven de weg, iets kleiner: twee lampen aan de kant
    const maat = H.maat * KLEINER
    const [zx, zz] = dwars(i), p = lijn[i], y = p[1] - WEG_ONDER, h = BOVEN + maat / 2, op = (o, h) => [p[0] + zx * o, y + h, p[2] + zz * o]
    for (const k of [1, -1]) { const l = op((half + 26) * k, 22); M.balk(op((half + 26) * k, -40), l, 15, 0x4a4f5c); lamp(...l, 15); straal([l[0], l[1] + 14, l[2]], op(maat * 0.2 * k, h), 6, maat * 0.24) }
    zet(...op(0, h), maat, i, true)
  }
  bundel.computeFaceNormals(); bundel.computeBoundingSphere()
  const licht = new THREE.Mesh(bundel, new THREE.MeshBasicMaterial({ vertexColors: THREE.VertexColors, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); licht.doubleSided = true; scene.add(licht)
  const vast = g.mesh({ fog: mist }); if (!mist) vast.children.forEach(k => { k.material.fog = false }); scene.add(vast)
  let t = 0
  function beweeg(dt) {
    t += dt / 60; const c = camera.position
    for (const q of lijst) {
      const f = q.fase, m = q.m, ver = Math.hypot(c.x - q.x, c.z - q.z)
      m.position.y = q.y + Math.sin(t * 1.1 + f) * 5
      if (ver > 40) m.rotation.y = Math.atan2(c.x - q.x, c.z - q.z) + Math.sin(t * 0.7 + f) * 0.42   // altijd jouw kant op, en heen en weer
      const hik = Math.sin(t * 2.3 + f * 5) * Math.sin(t * 0.61 + f) > 0.86   // heel even een storing (niet fel: hij wordt zwakker)
      m.material.opacity = (hik ? 0.5 : 0.92 + 0.08 * Math.sin(t * 9 + f)) * Math.min(1, Math.max(0, (ver - 30) / 120)); m.scale.x = hik ? 1.05 : 1
    }
  }
  beweeg(0)
  return { lijst, beweeg }
}
