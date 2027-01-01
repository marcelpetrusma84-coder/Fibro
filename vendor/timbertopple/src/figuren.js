// De twee bouwmeesters en de houten auto: hoe ze eruitzien.
import * as THREE from '../lib/three.module.js?v=1'
import { doos, rol, houtplek, maakDik } from './vormen.js?v=1'

export const BEUK = 0xe6bd88, EIK = 0x94643c, DONKER = 0x6d4526, ROOD = 0xc2453c, GEEL = 0xe2b03a, BLAUW = 0x4576a3, HAAR = 0x7a4c2b
const V = (x, y, z) => new THREE.Vector3(x, y, z), k = new THREE.Color()
// Veel houten onderdelen samen tot één ding: [vorm, plek, hout, verf, draai]
export function samen(delen, materiaal) {
  const uit = { position: [], normal: [], hp: [], hn: [], hrand: [], iHout: [], iVerf: [], iPlek: [] }, idx = []; let n = 0
  delen.forEach(([g, p, hout, verf, draai], i) => {
    g = g.clone().applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(draai || [0, 0, 0]))), V(1, 1, 1)))
    const c = g.attributes.position.count
    for (const a of ['position', 'normal', 'hp', 'hn', 'hrand']) for (const w of g.attributes[a].array) uit[a].push(w)
    const h = k.set(hout).toArray(), v = verf === undefined ? [0, 0, 0, 0] : [...k.set(verf).toArray(), 0.96], w = [(i * 0.37 + 0.13) % 1, (i * 0.71 + 0.29) % 1]
    for (let j = 0; j < c; j++) { uit.iHout.push(...h); uit.iVerf.push(...v); uit.iPlek.push(...w) }
    for (const j of g.index.array) idx.push(j + n); n += c
  })
  const g = new THREE.BufferGeometry(); for (const [a, m] of Object.entries({ position: 3, normal: 3, hp: 3, hn: 3, hrand: 1, iHout: 3, iVerf: 4, iPlek: 2 })) g.setAttribute(a, new THREE.Float32BufferAttribute(uit[a], m))
  g.setIndex(idx); const m = new THREE.Mesh(g, materiaal); m.castShadow = m.receiveShadow = true; return m
}
export const profiel = (p, dik, r = 0.03) => houtplek(maakDik(p.map(([x, y]) => ({ x, y })), dik, r, 2, 2), 'x')
export function ring(ru, ri, van, tot, dik, r = 0.02, n = 12) {   // een stuk van een ring: hand, spatbord, bek van de sleutel
  const p = []
  for (let i = 0; i <= n; i++) { const a = van + (tot - van) * i / n; p.push(i === 0 || i === n ? { x: ru * Math.cos(a), y: ru * Math.sin(a) } : { x: ru * Math.cos(a), y: ru * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) }) }
  for (let i = n; i >= 0; i--) { const a = van + (tot - van) * i / n; p.push(i === 0 || i === n ? { x: ri * Math.cos(a), y: ri * Math.sin(a) } : { x: ri * Math.cos(a), y: ri * Math.sin(a), nx: -Math.cos(a), ny: -Math.sin(a) }) }
  return houtplek(maakDik(p, dik, r, 2, 2), 'x')
}
export function bol(r, h) { const p = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + Math.PI * i / 10; p.push(new THREE.Vector2(Math.max(0, Math.cos(a) * r), Math.sin(a) * h)) } return houtplek(new THREE.LatheGeometry(p, 14), 'y') }
function gezicht(vrouw) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d'), donker = '#3c2415'; g.lineCap = 'round'
  for (const s of [-1, 1]) {
    g.fillStyle = 'rgba(219,112,92,.5)'; g.beginPath(); g.ellipse(128 + s * 82, 116, 23, 15, 0, 0, 7); g.fill()
    g.fillStyle = donker; g.beginPath(); g.ellipse(128 + s * 52, 76, 15, 20, 0, 0, 7); g.fill()
    g.fillStyle = '#fff8ea'; g.beginPath(); g.arc(128 + s * 52 + 5, 69, 5, 0, 7); g.fill()
    if (vrouw) { g.strokeStyle = donker; g.lineWidth = 5; for (const [a, b] of [[17, -14], [22, -6]]) { g.beginPath(); g.moveTo(128 + s * 63, 64); g.lineTo(128 + s * (52 + a), 64 + b); g.stroke() } }
  }
  g.strokeStyle = donker; g.lineWidth = 7
  if (vrouw) { g.fillStyle = '#6e2f22'; g.beginPath(); g.moveTo(96, 122); g.quadraticCurveTo(128, 130, 160, 122); g.quadraticCurveTo(154, 162, 128, 162); g.quadraticCurveTo(102, 162, 96, 122); g.fill(); g.stroke(); g.fillStyle = '#d9776a'; g.beginPath(); g.ellipse(128, 152, 16, 7, 0, 0, 7); g.fill() }
  else { g.beginPath(); g.moveTo(92, 122); g.quadraticCurveTo(128, 158, 164, 122); g.stroke() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.375), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }))
}
// Een bouwmeester. Voeten op 0, kijkt naar +z, ongeveer 1,75 hoog.
export function maakPop(materiaal, vrouw) {
  const pop = new THREE.Group(), lijf = new THREE.Group(), helm = vrouw ? GEEL : ROOD, shirt = vrouw ? GEEL : undefined; pop.add(lijf)
  const been = s => { const g = new THREE.Group(); g.position.set(s * 0.145, 0.42, 0); g.add(samen([[doos(0.24, 0.3, 0.27, 0.04, 2, 'y'), [0, -0.13, 0], BEUK, BLAUW], [doos(0.265, 0.07, 0.3, 0.03, 2), [0, -0.255, 0], BEUK, BLAUW], [doos(0.25, 0.13, 0.38, 0.05, 2, 'z'), [0, -0.345, 0.045], EIK], [doos(0.26, 0.035, 0.4, 0.012, 1, 'z'), [0, -0.4, 0.045], DONKER]], materiaal)); pop.add(g); return g }
  const romp = [
    [doos(0.6, 0.34, 0.38, 0.07, 3), [0, 0.52, 0], BEUK, BLAUW], [doos(0.57, 0.27, 0.35, 0.08, 3), [0, 0.76, 0], BEUK, shirt],
    [doos(0.4, 0.28, 0.05, 0.02, 2), [0, 0.7, 0.175], BEUK, BLAUW], [doos(0.2, 0.12, 0.03, 0.012, 2), [0, 0.69, 0.203], BEUK, 0x3c6890],
    [doos(0.63, 0.07, 0.41, 0.02, 2), [0, 0.5, 0], EIK], [doos(0.1, 0.09, 0.03, 0.012, 2), [0, 0.5, 0.21], BEUK], [doos(0.05, 0.065, 0.012, 0.004, 1), [0.085, 0.5, 0.208], ROOD, ROOD], [doos(0.15, 0.14, 0.09, 0.02, 2), [0.2, 0.46, 0.225], EIK], [doos(0.045, 0.17, 0.02, 0.006, 1, 'y'), [0.2, 0.57, 0.22], BEUK, undefined, [0, 0, -0.15]],
    [rol(0.1, 0.1, 0.02, 14), [0, 0.92, 0], BEUK],
  ]
  for (const s of [-1, 1]) romp.push([doos(0.085, 0.25, 0.03, 0.01, 2, 'y'), [s * 0.17, 0.79, 0.182], BEUK, BLAUW], [doos(0.085, 0.03, 0.37, 0.01, 2, 'z'), [s * 0.17, 0.9, 0], BEUK, BLAUW], [doos(0.085, 0.3, 0.03, 0.01, 2, 'y'), [s * 0.17, 0.76, -0.178], BEUK, BLAUW], [rol(0.026, 0.02, 0.006, 10), [s * 0.17, 0.79, 0.203], ROOD, ROOD, [Math.PI / 2, 0, 0]])
  lijf.add(samen(romp, materiaal))
  const hoofd = new THREE.Group(); hoofd.position.set(0, 0.95, 0); lijf.add(hoofd)
  const kop = [
    [doos(0.64, 0.5, 0.54, 0.15, 4, 'y'), [0, 0.25, 0], BEUK],
    [doos(0.8, 0.065, 0.76, 0.03, 2), [0, 0.5, 0.02], BEUK, helm],
    [profiel([[-0.35, -0.13], [0.35, -0.13], [0.2, 0.13], [-0.2, 0.13]], 0.6, 0.04), [0, 0.655, 0], BEUK, helm],
    [profiel([[-0.32, -0.15], [0.32, -0.15], [0.19, 0.15], [-0.19, 0.15]], 0.2, 0.035), [0, 0.675, 0], BEUK, helm, [0, Math.PI / 2, 0]],
    [rol(0.095, 0.1, 0.02, 18), [0, 0.63, 0.3], ROOD, ROOD, [Math.PI / 2, 0, 0]],
  ]
  for (const s of [-1, 1]) kop.push([rol(0.095, 0.07, 0.02, 16), [s * 0.335, 0.24, 0], EIK, undefined, [0, 0, Math.PI / 2]])
  if (vrouw) {
    kop.push([doos(0.7, 0.42, 0.34, 0.12, 3, 'y'), [0, 0.28, -0.14], HAAR], [doos(0.16, 0.2, 0.09, 0.035, 2, 'y'), [-0.25, 0.42, 0.25], HAAR, undefined, [0, 0, 0.5]], [doos(0.42, 0.11, 0.08, 0.035, 2), [0.1, 0.45, 0.255], HAAR, undefined, [0, 0, -0.12]])
    for (const s of [-1, 1]) kop.push([bol(0.045, 0.045), [s * 0.36, 0.08, -0.06], ROOD, ROOD], [bol(0.12, 0.155), [s * 0.44, 0, -0.07], HAAR, undefined, [0, 0, s * 0.5]])
  }
  hoofd.add(samen(kop, materiaal)); const vlak = gezicht(vrouw); vlak.position.set(0, 0.24, 0.273); hoofd.add(vlak)
  const arm = s => {
    const g = new THREE.Group(); g.position.set(s * 0.37, 0.83, 0)
    const d = [[doos(0.17, 0.27, 0.19, 0.05, 2, 'y'), [0, -0.09, 0], vrouw ? EIK : EIK], [doos(0.15, 0.21, 0.165, 0.035, 2, 'y'), [0, -0.3, 0.01], BEUK], [ring(0.085, 0.04, -Math.PI * 0.25, Math.PI * 1.25, 0.1, 0.015), [0, -0.46, 0.02], BEUK, undefined, [0, Math.PI / 2, Math.PI]]]
    if (s < 0) {   // gereedschap in de rechterhand
      if (vrouw) d.push([doos(0.4, 0.075, 0.04, 0.015, 2), [0, -0.47, 0.17], EIK, undefined, [0, Math.PI / 2, 0]], [ring(0.1, 0.048, -Math.PI * 0.72, Math.PI * 0.72, 0.045, 0.012), [0, -0.47, 0.44], EIK, undefined, [0, Math.PI / 2, 0]])
      else d.push([doos(0.52, 0.06, 0.06, 0.02, 2), [0, -0.47, 0.17], EIK, undefined, [0, Math.PI / 2, 0]], [doos(0.3, 0.13, 0.14, 0.03, 2), [0, -0.45, 0.43], BEUK, undefined, [0, 0, Math.PI / 2]])
    }
    g.add(samen(d, materiaal)); lijf.add(g); return g
  }
  const b1 = been(-1), b2 = been(1), a1 = arm(-1), a2 = arm(1)
  return { groep: pop, lijf, hoofd, benen: [b1, b2], armen: [a1, a2] }
}
// De auto. Hoogtes vanaf de grond, kijkt naar +z.
export const WIEL = { r: 0.42, x: 0.86, z: 1.02, dik: 0.28 }
export function maakAutoModel(materiaal) {
  const groep = new THREE.Group(), KRUIS = [0, Math.PI / 2, 0]
  const d = [
    [doos(1.5, 0.16, 3.1, 0.05, 3, 'z'), [0, 0.46, 0], BEUK, ROOD], [doos(1.72, 0.17, 0.2, 0.06, 3), [0, 0.46, 1.62], BEUK, ROOD], [doos(1.72, 0.17, 0.2, 0.06, 3), [0, 0.46, -1.62], BEUK, ROOD],
    [doos(1.12, 0.44, 0.98, 0.15, 4, 'z'), [0, 0.75, 1.03], BEUK], [doos(0.6, 0.34, 0.06, 0.05, 3), [0, 0.74, 1.52], BEUK],
    [doos(1.62, 0.12, 0.3, 0.05, 2), [0, 0.93, 0.5], BEUK],
    [doos(1.4, 0.16, 0.56, 0.06, 3), [0, 0.6, -0.28], EIK], [doos(1.4, 0.5, 0.13, 0.05, 3), [0, 0.82, -0.6], EIK],
    [doos(1.5, 0.05, 0.86, 0.02, 2, 'z'), [0, 0.57, -1.1], BEUK], [doos(1.62, 0.36, 0.11, 0.04, 3), [0, 0.74, -1.52], BEUK, BLAUW],
    [doos(1.42, 0.075, 0.08, 0.03, 2), [0, 1.4, 0.3], BEUK], [rol(0.03, 0.4, 0.01, 10), [0.4, 0.95, 0.3], EIK, undefined, [-0.9, 0, 0]],
  ]
  for (let i = -2; i <= 2; i++) d.push([doos(0.045, 0.25, 0.03, 0.012, 1, 'y'), [i * 0.1, 0.74, 1.555], EIK])
  for (const s of [-1, 1]) {
    d.push([doos(0.11, 0.44, 1.06, 0.045, 3, 'z'), [s * 0.77, 0.73, -0.08], BEUK], [doos(0.115, 0.36, 0.9, 0.045, 3, 'z'), [s * 0.77, 0.74, -1.08], BEUK, BLAUW], [doos(0.03, 0.03, 0.14, 0.01, 1, 'z'), [s * 0.835, 0.84, -0.2], DONKER])
    d.push([doos(0.075, 0.5, 0.08, 0.03, 2, 'y'), [s * 0.68, 1.17, 0.38], BEUK, undefined, [-0.32, 0, 0]])
    d.push([rol(0.12, 0.08, 0.025, 18), [s * 0.45, 0.8, 1.5], BEUK, 0xf0dcae, [Math.PI / 2, 0, 0]])
    for (const z of [-WIEL.z, WIEL.z]) d.push([ring(0.6, 0.49, 0.02, Math.PI - 0.02, 0.36, 0.035, 14), [s * 0.88, 0.42, z], BEUK, BLAUW, KRUIS])
  }
  groep.add(samen(d, materiaal))
  const stuur = new THREE.Group(); stuur.position.set(0.4, 1.08, 0.14); stuur.rotation.x = -0.9
  stuur.add(samen([[ring(0.19, 0.145, 0, Math.PI * 1.999, 0.045, 0.012, 22), [0, 0, 0], DONKER, undefined, [Math.PI / 2, 0, 0]], [doos(0.32, 0.03, 0.05, 0.01, 1), [0, 0, 0], EIK]], materiaal)); groep.add(stuur)
  const wielen = []
  for (const [s, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const g = new THREE.Group(), draai = new THREE.Group(); g.add(draai); draai.add(samen([[rol(WIEL.r, WIEL.dik, 0.05, 28), [0, 0, 0], EIK, undefined, [0, 0, Math.PI / 2]], [rol(0.24, 0.05, 0.02, 20), [s * 0.14, 0, 0], BEUK, undefined, [0, 0, Math.PI / 2]], [rol(0.07, 0.05, 0.02, 12), [s * 0.17, 0, 0], ROOD, ROOD, [0, 0, Math.PI / 2]], [doos(0.02, 0.38, 0.06, 0.008, 1, 'y'), [s * 0.158, 0, 0], EIK]], materiaal))
    g.position.set(s * WIEL.x, WIEL.r, z * WIEL.z); groep.add(g); wielen.push({ g, draai })
  }
  return { groep, stuur, wielen }
}

// Het bootje. Hoogte 0 = de waterlijn, voorkant = +z.
export function maakBootModel(materiaal) {
  const groep = new THREE.Group(), LIG = [-Math.PI / 2, 0, 0]
  const rand = (k, b = 1) => [[-0.74 * b * k, 1.45 * k], [0.74 * b * k, 1.45 * k], [0.86 * b * k, 0.4 * k], [0.8 * b * k, -0.55 * k], [0.5 * b * k, -1.25 * k], [0, -1.75 * k], [-0.5 * b * k, -1.25 * k], [-0.8 * b * k, -0.55 * k], [-0.86 * b * k, 0.4 * k]].reverse()
  const d = [[profiel(rand(0.86), 0.34, 0.07), [0, -0.21, 0], BEUK, undefined, LIG], [profiel(rand(0.96), 0.14, 0.05), [0, 0.0, 0], BEUK, ROOD, LIG]]
  const p = rand(1).map(([x, y]) => [x, -y])
  p.forEach(([x, z], i) => {   // de zijkanten: planken rondom
    const [a, b] = p[(i + 1) % p.length], l = Math.hypot(a - x, b - z), h = -Math.atan2(b - z, a - x)
    d.push([doos(l + 0.09, 0.4, 0.12, 0.045, 2), [(x + a) / 2, 0.24, (z + b) / 2], BEUK, BLAUW, [0, h, 0]], [doos(l + 0.12, 0.08, 0.18, 0.03, 2), [(x + a) / 2, 0.47, (z + b) / 2], EIK, undefined, [0, h, 0]])
  })
  d.push([doos(1.3, 0.14, 0.46, 0.05, 2), [0, 0.34, -0.62], EIK], [doos(1.36, 0.34, 0.1, 0.04, 2), [0, 0.52, -0.92], EIK])
  // klein stuurhuisje voorin, met patrijspoorten en een schoorsteen
  d.push([doos(0.98, 0.62, 0.62, 0.1, 3), [0, 0.42, 0.66], BEUK], [doos(1.14, 0.09, 0.78, 0.04, 3), [0, 0.77, 0.66], BEUK, ROOD], [rol(0.15, 0.5, 0.04, 18), [0.2, 1.02, 0.7], EIK], [rol(0.17, 0.09, 0.03, 18), [0.2, 1.23, 0.7], ROOD, ROOD])
  for (const s of [-1, 1]) d.push([rol(0.13, 0.04, 0.012, 18), [s * 0.495, 0.5, 0.66], EIK, undefined, [0, 0, Math.PI / 2]], [rol(0.085, 0.05, 0.012, 16), [s * 0.5, 0.5, 0.66], DONKER, 0x35607f, [0, 0, Math.PI / 2]], [rol(0.055, 0.2, 0.02, 10), [s * 0.62, 0.56, -1.36], EIK])
  d.push([rol(0.12, 0.04, 0.012, 18), [0, 0.5, 0.98], EIK, undefined, [Math.PI / 2, 0, 0]], [rol(0.03, 0.42, 0.01, 10), [0.34, 0.62, 0.22], EIK, undefined, [-0.9, 0, 0]])
  groep.add(samen(d, materiaal)); const stuur = stuurwiel(materiaal); stuur.position.set(0.34, 0.78, 0.06); groep.add(stuur)
  return { groep, stuur }
}
function stuurwiel(materiaal) { const g = new THREE.Group(); g.rotation.x = -0.9; g.add(samen([[ring(0.19, 0.145, 0, Math.PI * 1.999, 0.045, 0.012, 20), [0, 0, 0], DONKER, undefined, [Math.PI / 2, 0, 0]], [doos(0.32, 0.03, 0.05, 0.01, 1), [0, 0, 0], EIK]], materiaal)); return g }
// De tweedekker. Hoogtes vanaf de grond, voorkant = +z.
export const VLIEG_Y = 0.95
export function maakVliegModel(materiaal) {
  const groep = new THREE.Group(), VOOR = [Math.PI / 2, 0, 0], y = VLIEG_Y
  const romp = houtplek(new THREE.LatheGeometry(new THREE.SplineCurve([[0, -2], [0.13, -1.97], [0.2, -1.5], [0.36, -0.7], [0.48, 0.1], [0.5, 0.8], [0.46, 1.2], [0.3, 1.36], [0, 1.4]].map(([a, b]) => new THREE.Vector2(a, b))).getPoints(26).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), 24), 'y')
  const d = [[romp, [0, y, 0], BEUK, ROOD, VOOR], [ring(0.53, 0.43, 0, Math.PI * 1.999, 0.2, 0.04, 26), [0, y, 1.02], BEUK], [ring(0.34, 0.25, 0, Math.PI * 1.999, 0.1, 0.03, 20), [0, y + 0.36, -0.3], EIK, undefined, VOOR]]
  for (const h of [y - 0.2, y + 1.12]) d.push([doos(4.2, 0.11, 0.8, 0.05, 3), [0, h, 0.58], BEUK])
  for (const s of [-1, 1]) {
    for (const x of [0.95, 1.75]) for (const z of [0.32, 0.84]) d.push([doos(0.075, 1.24, 0.075, 0.025, 2, 'y'), [s * x, y + 0.46, z], BEUK])
    d.push([rol(0.24, 0.03, 0.01, 22), [s * 1.5, y + 1.175, 0.58], ROOD, ROOD], [doos(0.09, 0.56, 0.12, 0.03, 2, 'y'), [s * 0.45, 0.5, 0.55], EIK, undefined, [0, 0, s * 0.5]])
    d.push([doos(0.06, 0.72, 0.08, 0.02, 2, 'y'), [s * 0.3, y + 0.76, 0.62], EIK, undefined, [0, 0, -s * 0.25]])
  }
  d.push([doos(1.7, 0.09, 0.5, 0.04, 3), [0, y + 0.08, -1.72], BEUK], [profiel([[-0.34, -0.32], [0.3, -0.32], [0.16, 0.36], [-0.3, 0.42]], 0.1, 0.035), [0, y + 0.42, -1.74], BEUK, ROOD, [0, -Math.PI / 2, 0]], [doos(1.3, 0.07, 0.07, 0.02, 1), [0, 0.28, 0.55], EIK], [doos(0.08, 0.4, 0.1, 0.03, 2, 'y'), [0, 0.6, -1.72], EIK, undefined, [0.35, 0, 0]])
  groep.add(samen(d, materiaal))
  const prop = new THREE.Group(); prop.position.set(0, y, 1.47); prop.add(samen([[doos(0.17, 1.5, 0.06, 0.028, 3, 'y'), [0, 0, 0], EIK], [bol(0.13, 0.15), [0, 0, 0.05], BEUK, undefined, VOOR]], materiaal)); groep.add(prop)
  const wielen = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.68, 0.28, 0.55); g.add(samen([[rol(0.28, 0.16, 0.04, 22), [0, 0, 0], EIK, undefined, [0, 0, Math.PI / 2]], [rol(0.1, 0.19, 0.02, 14), [0, 0, 0], ROOD, ROOD, [0, 0, Math.PI / 2]]], materiaal)); groep.add(g); return g })
  return { groep, prop, wielen }
}

// De parachute: een bolle kap in banen, met touwtjes naar de handen.
export function maakScherm(materiaal, vrouw) {
  const g = new THREE.Group(), d = [], n = 10
  for (let i = 0; i < n; i++) {
    const k = houtplek(new THREE.SphereGeometry(1.45, 4, 7, i / n * Math.PI * 2, Math.PI * 2 / n, 0, Math.PI * 0.46).scale(1, 0.72, 1), 'y'), b = k.clone(); b.index = new THREE.BufferAttribute(Uint16Array.from(b.index.array).reverse(), 1); for (const a of ['normal']) b.attributes[a].array.forEach((w, j, r) => { r[j] = -w })
    const kleur = i % 2 ? 0xf3ead6 : vrouw ? GEEL : ROOD; d.push([k, [0, 2.15, 0], BEUK, kleur], [b, [0, 2.14, 0], BEUK, kleur])
    if (i % 2 === 0) { const h = i / n * Math.PI * 2, a = V(-Math.cos(h) * 1.42, 2.3, Math.sin(h) * 1.42), e = V(-Math.cos(h) * 0.3, 1.45, 0), m = a.clone().add(e).multiplyScalar(0.5), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), a.clone().sub(e).normalize()), r = new THREE.Euler().setFromQuaternion(q); d.push([doos(0.02, a.distanceTo(e), 0.02, 0.004, 1, 'y'), m.toArray(), 0xf3ead6, undefined, [r.x, r.y, r.z]]) }
  }
  g.add(samen(d, materiaal)); g.visible = false; return g
}
