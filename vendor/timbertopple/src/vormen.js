// De blokvormen: elke vorm is een doorsnede (profiel) die dikte krijgt, met ronde randen rondom.
// Elk punt weet ook waar het in het hout zit (hp, hn) en of het op een rand ligt (rand: daar slijt de verf).
import * as THREE from '../lib/three.module.js?v=1'

const hoek = (x, y) => ({ x, y })
function boogpunten(mx, my, r, van, tot, n) {
  const uit = []
  for (let i = 0; i <= n; i++) { const a = van + (tot - van) * i / n; uit.push({ x: mx + r * Math.cos(a), y: my + r * Math.sin(a), a }) }
  return uit
}
// profiel: hoekpunten (tegen de klok in), of vaste punten met een eigen richting (nx, ny)
function rondAf(profiel, r, stap) {
  const n = profiel.length, uit = []
  const eenheid = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l] }
  profiel.forEach((p, i) => {
    if (p.nx !== undefined) { uit.push({ ...p, rand: 0 }); return }
    const v = profiel[(i + n - 1) % n], w = profiel[(i + 1) % n]
    const [ax, ay] = eenheid(p.x - v.x, p.y - v.y), [bx, by] = eenheid(w.x - p.x, w.y - p.y)
    const n1 = [ay, -ax], n2 = [by, -bx], d = 1 + n1[0] * n2[0] + n1[1] * n2[1]
    const cx = p.x - r * (n1[0] + n2[0]) / d, cy = p.y - r * (n1[1] + n2[1]) / d
    for (let k = 0; k <= stap; k++) {
      const t = k / stap, [nx, ny] = eenheid(n1[0] * (1 - t) + n2[0] * t, n1[1] * (1 - t) + n2[1] * t)
      uit.push({ x: cx + r * nx, y: cy + r * ny, nx, ny, rand: Math.sin(Math.PI * t) })
    }
  })
  return uit
}
export function maakDik(profiel, dikte, r, stap = 3, hoekstap = 3) {
  const P = rondAf(profiel, r, hoekstap), N = P.length, pos = [], nor = [], rand = [], idx = []
  const ringen = []
  for (let k = 0; k <= stap; k++) ringen.push([1, Math.PI / 2 * (1 - k / stap)])
  for (let k = 0; k <= stap; k++) ringen.push([-1, Math.PI / 2 * (k / stap)])
  for (const [kant, a] of ringen) for (const p of P) {
    const in_ = r * (1 - Math.cos(a))
    pos.push(p.x - p.nx * in_, p.y - p.ny * in_, kant * (dikte / 2 - r + r * Math.sin(a)))
    nor.push(p.nx * Math.cos(a), p.ny * Math.cos(a), kant * Math.sin(a))
    rand.push(Math.max(Math.sin(2 * a), p.rand * Math.cos(a)))
  }
  for (let k = 0; k < ringen.length - 1; k++) for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = k * N + i, b = k * N + j, c = a + N, d = b + N
    idx.push(a, c, b, b, c, d)
  }
  const wie = [], plat = []
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], q = plat[plat.length - 1]
    if (q && Math.hypot(q.x - x, q.y - y) < 1e-4) continue
    plat.push(new THREE.Vector2(x, y)); wie.push(i)
  }
  if (plat.length > 3 && plat[0].distanceTo(plat[plat.length - 1]) < 1e-4) { plat.pop(); wie.pop() }
  const eind = (ringen.length - 1) * N
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(plat, [])) {
    idx.push(wie[a], wie[b], wie[c], eind + wie[c], eind + wie[b], eind + wie[a])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('hrand', new THREE.Float32BufferAttribute(rand, 1))
  g.setIndex(idx)
  return g
}
// nerf: langs welke as de houtnerf loopt ('x', 'y' of 'z')
export function houtplek(g, nerf = 'x') {
  const p = g.attributes.position, n = g.attributes.normal, hp = [], hn = []
  const w = nerf === 'x' ? (a, i) => [a.getX(i), a.getY(i), a.getZ(i)] : nerf === 'y' ? (a, i) => [a.getY(i), a.getX(i), a.getZ(i)] : (a, i) => [a.getZ(i), a.getY(i), a.getX(i)]
  for (let i = 0; i < p.count; i++) { hp.push(...w(p, i)); hn.push(...w(n, i)) }
  g.setAttribute('hp', new THREE.Float32BufferAttribute(hp, 3)); g.setAttribute('hn', new THREE.Float32BufferAttribute(hn, 3))
  if (!g.attributes.hrand) g.setAttribute('hrand', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1))
  if (g.attributes.uv) g.deleteAttribute('uv')
  return g
}
export const doos = (b, h, d, r = 0.07, stap = 3, nerf = 'x') =>
  houtplek(maakDik([hoek(-b / 2, -h / 2), hoek(b / 2, -h / 2), hoek(b / 2, h / 2), hoek(-b / 2, h / 2)], d, r, stap, stap), nerf)
export function rol(straal, h, r = 0.07, n = 28) {
  const prof = boogpunten(0, 0, straal, 0, Math.PI * 2 * (1 - 1 / n), n - 1).map(p => ({ x: p.x, y: p.y, nx: Math.cos(p.a), ny: Math.sin(p.a) }))
  const g = maakDik(prof, h, r, 3); g.rotateX(-Math.PI / 2)
  return houtplek(g, 'y')
}
const BOOG = { b: 3, h: 1.5, r: 1, n: 16 }
function boog() {
  const { b, h, r, n } = BOOG, o = -h / 2
  const gat = boogpunten(0, o, r, 0, Math.PI, n)
  const prof = [hoek(-b / 2, o), hoek(-r, o)]
  for (let i = n - 1; i > 0; i--) prof.push({ x: gat[i].x, y: gat[i].y, nx: -Math.cos(gat[i].a), ny: -Math.sin(gat[i].a) })
  prof.push(hoek(r, o), hoek(b / 2, o), hoek(b / 2, h / 2), hoek(-b / 2, h / 2))
  return houtplek(maakDik(prof, 1, 0.06, 3), 'x')
}
const driehoek = () => houtplek(maakDik([hoek(-1, -0.5), hoek(1, -0.5), hoek(0, 0.5)], 1, 0.07, 3), 'x')

// ---- De blokkendoos. maat = breed, hoog, diep. delen = waaruit de botsvorm bestaat.
const bol = lijst => ({ soort: 'hol', punten: lijst.flatMap(([x, y]) => [[x, y, -0.5], [x, y, 0.5]]).flat() })
function boogdelen() {
  const { b, h, r } = BOOG, o = -h / 2, t = h / 2, uit = [], n = 8
  uit.push(bol([[-b / 2, o], [-r, o], [-r, t], [-b / 2, t]]), bol([[r, o], [b / 2, o], [b / 2, t], [r, t]]))
  for (let i = 0; i < n; i++) {
    const a = Math.PI * i / n, c = Math.PI * (i + 1) / n
    const p = [r * Math.cos(a), o + r * Math.sin(a)], q = [r * Math.cos(c), o + r * Math.sin(c)]
    uit.push(bol([p, q, [q[0], t], [p[0], t]]))
  }
  return uit
}
const blok = (x, y, z) => [{ soort: 'doos', half: [x / 2, y / 2, z / 2] }]
export const TOKEN_DIK = 0.16, TOKEN_BOTS = 0.2   // je ziet 0,16; de botsvorm is 0,20 dik
export const VORMEN = {
  kubus: { naam: 'Kubus', maat: [1, 1, 1], geo: () => doos(1, 1, 1), delen: blok(1, 1, 1) },
  plank: { naam: 'Plankje', maat: [2, 0.25, 1], geo: () => doos(2, 0.25, 1, 0.05), delen: blok(2, 0.25, 1) },
  balk2: { naam: 'Balk', maat: [2, 1, 1], geo: () => doos(2, 1, 1), delen: blok(2, 1, 1) },
  balk3: { naam: 'Lange balk', maat: [3, 1, 1], geo: () => doos(3, 1, 1), delen: blok(3, 1, 1) },
  rol: { naam: 'Cilinder', maat: [1, 1, 1], geo: () => rol(0.5, 1), delen: [{ soort: 'rol', half: 0.5, straal: 0.5 }] },
  boog: { naam: 'Boog', maat: [3, 1.5, 1], geo: boog, delen: boogdelen() },
  dak: { naam: 'Driehoek', maat: [2, 1, 1], geo: driehoek, delen: [bol([[-1, -0.5], [1, -0.5], [0, 0.5]])] },
  token: { naam: 'Appel', maat: [0.84, 0.84, TOKEN_BOTS], geo: () => doos(0.84, 0.84, TOKEN_DIK, 0.05), delen: [{ soort: 'doos', half: [0.42, 0.42, TOKEN_BOTS / 2] }] },
}
export const SPEELSET = ['kubus', 'plank', 'balk2', 'balk3', 'rol', 'boog', 'dak']
