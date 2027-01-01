// Het landschap: een raster van blokjes van 1×1×1. Elk blokje kun je weghakken, behalve de onderste laag.
import * as THREE from '../lib/three.module.js?v=1'
import { doos, houtplek } from './vormen.js?v=1'
import { Houtgroep, watermateriaal } from './materialen.js?v=1'
import { dengeo } from './spullen.js?v=1'
import { kistgeo, werkbankgeo } from './spullen.js?v=1'
import { dorpBij, bouwDorp, VLAK, RAND, vlakVan } from './dorpen.js?v=1'

export const LEEG = 0, HOUT = 1, PAD = 2, GRAS = 3, STAM = 4, BLAD = 5, WATER = 6, BODEM = 7, BAAN = 8, STREEP = 9, ROOD = 10, BLAUW = 11, GEEL = 12, GROEN = 13, EIK = 14, RAAM = 15, KIST = 16, WERKBANK = 17, DEN = 18
export const X0 = -10000, Z0 = -10000, Y0 = -8, NX = 20000, NZ = 20000, NY = 28   // vanaf welk vakje en hoeveel
export const WATER_LAAG = 0.22   // zoveel ligt het water onder de rand
// De wereld bestaat uit stukken van 20 bij 20. Alleen de stukken om je heen bestaan echt; de rest wordt gemaakt als je er komt.
export const STUK = 20, LAAG = STUK * STUK
export const stukNr = x => Math.floor(x / STUK), sleutel = (a, b) => (a + 1000) * 4000 + b + 1000
const plekIn = (x, y, z) => (y - Y0) * LAAG + (z - stukNr(z) * STUK) * STUK + x - stukNr(x) * STUK
const in_ = (x, y, z) => y >= Y0 && y < Y0 + NY && x >= X0 && x < X0 + NX && z >= Z0 && z < Z0 + NZ
const w = (x, z, n = 1) => { const v = Math.sin(x * 127.1 + z * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v) }
const zacht = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
const golf = (x, z, n) => { const a = Math.floor(x), b = Math.floor(z), u = zacht(x - a), v = zacht(z - b); return (w(a, b, n) * (1 - u) + w(a + 1, b, n) * u) * (1 - v) + (w(a, b + 1, n) * (1 - u) + w(a + 1, b + 1, n) * u) * v }
const rivier = z => 7 + Math.round(1.3 * Math.sin(z * 0.42) + (Math.abs(z) > 45 ? zacht((Math.abs(z) - 45) / 90) * 34 * Math.sin((Math.abs(z) - 45) / 52) * Math.sign(z) : 0))
const trede = z => z > -7 ? 0 : z < -60 ? Math.max(0, 4 - Math.floor((-60 - z) / 9)) : Math.min(4, Math.floor((-7 - z) / 2) + 1)
// de weg: een rondje, met de bouwplaats eraan
const WEG = [[-30, 5, 30, 6], [29, 5, 30, 30], [-30, 29, 30, 30], [-30, 5, -29, 30], [-76, 5, -30, 6]]
// rivier: 5 breed (bij de waterval 3), met een meer in het zuiden waar je kunt varen
const naarRivier = (x, z) => { const r = rivier(z); return Math.max(r - 1 - x, x - (r + (z > -7 ? 3 : 1)), 0) }
const naarMeer = (x, z) => Math.hypot((x - 10) / 7.5, (z - 18) / 8)
// meren ver van huis: waar deze golf laag is. Onder 0 = water
const verMeer = (x, z) => { const huis = Math.max(Math.abs(x), Math.abs(z)) - 48; if (huis <= 0) return 1; const d = dorpBij(x, z), dd = d ? Math.hypot(x - d.x, z - d.z) : 99; const K = d && d.kasteel ? RAND + 11 : RAND; if (dd < K + 4) return 1; return golf(x / 27, z / 27, 80) - 0.2 + (1 - zacht(huis / 20)) * 0.6 + (1 - zacht((dd - K - 4) / 12)) * 0.4 }
export const isNat = (x, z) => naarRivier(x, z) === 0 || naarMeer(x, z) < 1 || verMeer(x, z) < 0
export const LANDING = [-27, 18, 0, 22]   // de landingsbaan
const naarBaan = (x, z) => Math.max(LANDING[0] - x, x - LANDING[2], LANDING[1] - z, z - LANDING[3], 0)
export const wegAfstand = (x, z) => Math.min(...WEG.map(([a, b, c, d]) => Math.max(a - x, x - c, b - z, z - d, 0)))
export const APPELBOOM = [-2, -5]
const EIGEN = [[-10, 3], [-12, -3], [-7, -8], APPELBOOM, [2, -11], [15, 1], [15, -6], [-13, 8], [20, 9]]
// de boom in dit vak van 8 bij 8, of null. In een bos staan er meer.
function boomVak(i, k) {
  const x = -37 + i * 8 + Math.floor(w(i, k, 50) * 5), z = -37 + k * 8 + Math.floor(w(i, k, 51) * 5), thuis = Math.max(Math.abs(x), Math.abs(z)) < 42, bos = thuis ? 0.72 : 0.25 + 0.75 * golf(x / 45, z / 45, 53)
  if (w(i, k, 52) >= bos || !(x < -18 || x > 17 || z < -16 || z > 12) || wegAfstand(x, z) <= 3 || naarRivier(x, z) <= 3 || naarMeer(x, z) <= 1.45 || naarBaan(x, z) <= 4 || verMeer(x, z) < 0.05) return null
  const d = dorpBij(x, z); return d && Math.hypot(x - d.x, z - d.z) < vlakVan(d) + 4 ? null : [x, z]
}
function bomenIn(x0, z0) {
  const uit = EIGEN.filter(([x, z]) => x >= x0 - 2 && x < x0 + STUK + 2 && z >= z0 - 2 && z < z0 + STUK + 2)
  for (let i = Math.floor((x0 + 29) / 8); i <= Math.ceil((x0 + STUK + 39) / 8); i++) for (let k = Math.floor((z0 + 29) / 8); k <= Math.ceil((z0 + STUK + 39) / 8); k++) { const b = boomVak(i, k); if (b && b[0] >= x0 - 2 && b[0] < x0 + STUK + 2 && b[1] >= z0 - 2 && b[1] < z0 + STUK + 2) uit.push(b) }
  return uit
}
export function hoogte(x, z) {
  const nat = isNat(x, z), kant = naarRivier(x, z), vlak = x >= -8 && x < 6 && z >= -5 && z < 7, t = trede(z)
  const ver = Math.max(-8 - x, x - 9, -6 - z, 0) + (z > 7 ? -2 : 0)
  let h = vlak ? 0 : Math.max(0, Math.min(5, Math.round(ver * 0.52 + (w(Math.floor(x / 2), Math.floor(z / 2)) - 0.5) * 1.5)))
  const buiten = Math.max(-17 - x, x - 16, -15 - z, z - 11, 0)
  if (buiten) { const heuvel = golf(x / 13, z / 13, 60) * 8 - 2.2 + golf(x / 5, z / 5, 61) * 1.6, k = zacht(buiten / 9); const ver = Math.max(Math.abs(x), Math.abs(z)) - 46, berg = ver > 0 ? Math.max(0, golf(x / 38, z / 38, 70) - 0.55) * 24 * zacht(ver / 30) : 0
    let v = h * (1 - k) + heuvel * k; v = Math.min(6, Math.max(0, v)) + berg; const dorp = dorpBij(x, z); if (dorp) { const d = Math.hypot(x - dorp.x, z - dorp.z); const V = vlakVan(dorp); if (d < V + RAND - VLAK) v = dorp.h + (v - dorp.h) * zacht((d - V) / (RAND - VLAK)) }
    h = Math.max(0, Math.min(10, Math.round(v))) }
  if (nat) h = kant === 0 ? t : 0; else if (kant <= 2) h = Math.max(Math.min(h, t + 2), t) + (t && w(x, z, 4) > 0.6 ? 1 : 0)
  if (Math.abs(x) < 24 && EIGEN.some(([a, b]) => Math.abs(a - x) <= 1 && Math.abs(b - z) <= 1)) h = Math.max(1, Math.min(h, 3))
  const d = wegAfstand(x, z); if (nat) return h
  if (d < 9) h = Math.min(h, Math.ceil(Math.max(0, d - 1) * 0.7))
  h = Math.min(h, Math.ceil(Math.max(0, naarBaan(x, z) - 1) * 0.6), Math.ceil(Math.max(0, naarMeer(x, z) - 1.15) * 6), Math.ceil(Math.max(0, verMeer(x, z) - 0.03) * 34))
  return h
}
// Maak één stuk van de wereld.
function maakStuk(cx, cz) {
  const v = new Uint8Array(LAAG * NY), x0 = cx * STUK, z0 = cz * STUK, zet = (x, y, z, s) => { const a = x - x0, b = z - z0; if (a >= 0 && b >= 0 && a < STUK && b < STUK && y >= Y0 && y < Y0 + NY) v[(y - Y0) * LAAG + b * STUK + a] = s }
  for (let z = z0; z < z0 + STUK; z++) for (let x = x0; x < x0 + STUK; x++) {
    const nat = isNat(x, z), kant = naarRivier(x, z), baan = naarBaan(x, z) === 0, vlak = x >= -8 && x < 6 && z >= -5 && z < 7, h = hoogte(x, z), weg = wegAfstand(x, z) === 0
    for (let y = Y0; y < h; y++) {
      let s = y === Y0 ? BODEM : HOUT
      if (y === h - 1) s = nat ? WATER : baan ? (z === 20 && x % 4 !== 0 && x % 4 !== -1 ? STREEP : BAAN) : weg || vlak && x >= -7 && x < 5 && z >= -4 && z < 5 ? PAD : kant === 1 && w(x, z, 2) > 0.45 ? HOUT : h > 1 && w(x, z, 3) > 0.76 ? HOUT : GRAS
      else if (y === -2 && (naarMeer(x, z) < 0.82 || nat && kant > 0 && verMeer(x, z) < -0.03)) s = WATER
      zet(x, y, z, s)
    }
  }
  for (const [x, z] of bomenIn(x0, z0)) {
    const h = hoogte(x, z); zet(x, h - 1, z, GRAS)
    if (Math.max(Math.abs(x), Math.abs(z)) > 47 && golf(x / 30, z / 30, 57) > 0.52) { const n = w(x, z, 9) > 0.5 ? 5 : 4; zet(x, h, z, STAM); for (let y = 1; y <= n; y++) zet(x, h + y, z, DEN); continue }   // een dennenboom
    const extra = w(x, z, 9) > 0.7 && !(x === APPELBOOM[0] && z === APPELBOOM[1]) ? 1 : 0
    for (let y = 0; y < 3 + extra; y++) zet(x, h + y, z, STAM)
    const laag = (y, r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) <= r) zet(x + a, h + y + extra, z + b, BLAD) }
    laag(2, 1); zet(x, h + 2 + extra, z, STAM); laag(3, 2); laag(4, 1); laag(5, 0)
  }
  const dorp = dorpBij(x0 + STUK / 2, z0 + STUK / 2); for (const d of new Set([dorp, dorpBij(x0, z0), dorpBij(x0 + STUK, z0 + STUK)])) if (d && Math.abs(d.x - x0 - 10) < VLAK + 12 && Math.abs(d.z - z0 - 10) < VLAK + 12) bouwDorp(d, zet)
  return v
}
// Oude bouwwerken omzetten. Nu bewaren we steeds [x, y, z, soort].
export function oudVerschil(rij) {   // uit de allereerste wereld (34 bij 27)
  const uit = []; for (let i = 0; i < rij.length; i += 2) { const k = rij[i], y = Math.floor(k / 34 / 27) - 3; if (y > -3) uit.push(k % 34 - 17, y, Math.floor(k / 34) % 27 - 15, rij[i + 1]) }
  return uit
}
export function midVerschil(rij) {   // uit de wereld van 80 bij 80
  const uit = []; for (let i = 0; i < rij.length; i += 2) { const k = rij[i]; uit.push(k % 80 - 40, Math.floor(k / 6400) - 8, Math.floor(k / 80) % 80 - 40, rij[i + 1]) }
  return uit
}
const TINT = { [HOUT]: 0xd6a977, [PAD]: 0xd6a873, [GRAS]: 0x96694a, [STAM]: 0x855b3b, [BLAD]: 0xc9a56c, [BODEM]: 0x6b4427, [BAAN]: 0xa87648, [STREEP]: 0xd9b68a, [EIK]: 0x94643c }
const VERF = { [ROOD]: 0xbf4038, [BLAUW]: 0x3b72a6, [GEEL]: 0xe2b53a, [GROEN]: 0x5f9444, [RAAM]: 0x9ccbe2, [STREEP]: 0xf3ead6 }
const KAARTKLEUR = { [HOUT]: 0xd2ab78, [PAD]: 0xc79a66, [GRAS]: 0x7aa552, [STAM]: 0x855b3b, [BLAD]: 0x4f8040, [WATER]: 0x3f86b5, [BODEM]: 0x6b4427, [BAAN]: 0x8a5f3a, [STREEP]: 0xf3ead6, [ROOD]: 0xbf4038, [BLAUW]: 0x3b72a6, [GEEL]: 0xe2b53a, [GROEN]: 0x5f9444, [EIK]: 0x94643c, [RAAM]: 0x9ccbe2, [KIST]: 0xd9a63a, [WERKBANK]: 0xe3b77e, [DEN]: 0x3d7248 }
export const KLEURVAN = { [ROOD]: 'rood', [BLAUW]: 'blauw', [GEEL]: 'geel', [GROEN]: 'groen', [EIK]: 'eiken', [RAAM]: 'blauw', [KIST]: 'eiken', [WERKBANK]: 'eiken', [DEN]: 'groen', [HOUT]: 'beuken', [PAD]: 'beuken', [GRAS]: 'eiken', [STAM]: 'eiken', [BLAD]: 'groen', [BAAN]: 'eiken', [STREEP]: 'beuken' }

const M = new THREE.Matrix4(), P = new THREE.Vector3(), S3 = new THREE.Vector3(), EEN = new THREE.Vector3(1, 1, 1), OP = new THREE.Vector3(0, 1, 0), QQ = new THREE.Quaternion(), AS = [new THREE.Quaternion(), new THREE.Quaternion().setFromAxisAngle(OP, Math.PI / 2)], BLADGROEN = [0x5a8f43, 0x679b4c, 0x50823d], GRASGROEN = [0x78a550, 0x82ad58, 0x6f9b4a]
// een doos zonder onderkant: die zie je van ver nooit
function zonder(g) { const n = g.attributes.normal, i = [...g.index.array], uit = []; for (let k = 0; k < i.length; k += 3) if (n.getY(i[k]) > -0.5) uit.push(i[k], i[k + 1], i[k + 2]); const c = g.clone(); c.setIndex(uit); return c }
const PB = STUK + 2, PL = PB * PB   // een stuk met een randje van de buren eromheen
const AS6 = [1, -1, PB, -PB, PL, -PL], AS8 = [1 + PL, -1 + PL, PL + PB, PL - PB, 1 + PB, 1 - PB, -1 + PB, -1 - PB]
export class Wereld {
  constructor(scene, materiaal) {
    this.scene = scene; this.materiaal = materiaal; this.data = new Map(); this.vrij = []; this.wijzig = new Map(); this.tegels = new Map(); this.wacht = []; this.zichtbaar = []
    this.vormen = [doos(1, 1, 1, 0.055, 1), doos(1.03, 0.2, 1.03, 0.05, 1), houtplek(new THREE.BoxGeometry(0.07, 0.24, 0.05), 'y'), doos(0.985, 1, 0.985, 0.04, 1)]; this.nat = watermateriaal(); this.kern = houtplek(new THREE.BoxGeometry(1, 1, 1)); this.verBlok = zonder(this.kern); this.plat = zonder(houtplek(new THREE.BoxGeometry(1.03, 0.2, 1.03))); this.pad = new Uint8Array(PL * (NY + 2))
  }
  // de blokjes van een stuk (gemaakt zodra iemand erom vraagt)
  stuk(cx, cz) {
    const k = sleutel(cx, cz); let s = this.data.get(k); if (s) return s
    s = { k, cx, cz, v: maakStuk(cx, cz), groep: null, tops: new Int16Array(LAAG), laag: 0 }; const a = this.wijzig.get(k); if (a) for (const [i, t] of a) s.v[i] = t
    this.data.set(k, s); this.meet(s)
    if (this.data.size > 700) for (const [n, o] of this.data) { if (!o.groep && Math.hypot(o.cx - cx, o.cz - cz) > 7) this.data.delete(n); if (this.data.size < 500) break }
    return s
  }
  // hoogste vaste blokje per kolom (-50 = water), de diepste plek, en de kleuren voor de kaart
  meet(s) {
    let laag = 99; const t = this.tegels.get(s.k) || new Uint32Array(LAAG)
    for (let i = 0; i < LAAG; i++) {
      let y = NY - 1; while (y > 0 && !s.v[y * LAAG + i]) y--; const w = s.v[y * LAAG + i]; s.tops[i] = w === WATER ? -50 : y + Y0 + 1
      let d = y; while (d > 0 && s.v[d * LAAG + i] === WATER) d--; laag = Math.min(laag, d)
      const c = KAARTKLEUR[w] || 0, h = 0.86 + Math.min(12, y + Y0 + 1) * 0.022; t[i] = 0xff000000 | Math.min(255, (c & 255) * h) << 16 | Math.min(255, (c >> 8 & 255) * h) << 8 | Math.min(255, (c >> 16) * h)
    }
    const a = this.wijzig.get(s.k); if (a) for (const [i, w] of a) if (!w || w === WATER) laag = Math.min(laag, Math.floor(i / LAAG))
    s.laag = laag; this.tegels.set(s.k, t)
  }
  soort(x, y, z) { return in_(x, y, z) ? this.stuk(stukNr(x), stukNr(z)).v[plekIn(x, y, z)] : LEEG }
  vast(x, y, z) { const s = this.soort(x, y, z); return s !== LEEG && s !== WATER }
  top(x, z) { return x < X0 || z < Z0 || x >= X0 + NX || z >= Z0 + NZ ? Infinity : this.stuk(stukNr(x), stukNr(z)).tops[(z - stukNr(z) * STUK) * STUK + x - stukNr(x) * STUK] }
  zetVak(x, y, z, t) { const s = this.stuk(stukNr(x), stukNr(z)), i = plekIn(x, y, z); s.v[i] = t; let a = this.wijzig.get(s.k); if (!a) this.wijzig.set(s.k, a = new Map()); a.set(i, t) }
  // ---- steeds de stukken om je heen tekenen, een klein beetje per beeld
  rond(p, straal, hoeveel = 1) {
    const cx = stukNr(p.x), cz = stukNr(p.z); let klaar = 0
    if (cx !== this.cx || cz !== this.cz || straal !== this.straal) {
      Object.assign(this, { cx, cz, straal }); const r = Math.ceil(straal / STUK) + 1, wil = []; const nodig = new Set()
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const d = Math.hypot((cx + a + 0.5) * STUK - p.x, (cz + b + 0.5) * STUK - p.z); if (d > straal || Math.abs(cx + a + 0.5) > 500 || Math.abs(cz + b + 0.5) > 500) continue; nodig.add(sleutel(cx + a, cz + b)); wil.push([d, cx + a, cz + b]) }
      this.zichtbaar = this.zichtbaar.filter(s => { if (nodig.has(s.k) || Math.hypot((s.cx + 0.5) * STUK - p.x, (s.cz + 0.5) * STUK - p.z) < straal + 26) return true; for (const n in s.groep) { s.groep[n].leeg(); s.groep[n].toon(false) } this.vrij.push(s.groep); s.groep = null; return false })
      this.wacht = wil.sort((a, b) => a[0] - b[0]).filter(([, a, b]) => !this.data.get(sleutel(a, b))?.groep)
    }
    while (this.wacht.length && hoeveel-- > 0) {
      const [, a, b] = this.wacht[0]; let nieuw = false
      if (hoeveel < 3) for (let i = -1; i <= 1 && !nieuw; i++) for (let j = -1; j <= 1; j++) if (!this.data.has(sleutel(a + i, b + j))) { this.stuk(a + i, b + j); nieuw = true; break }   // eerst de blokjes maken, later tekenen
      if (nieuw) continue
      this.wacht.shift(); const s = this.stuk(a, b); if (s.groep) continue
      s.groep = this.vrij.pop() || this.maakGroep(); this.zichtbaar.push(s); this.tekenStuk(s); klaar++
    }
    return klaar
  }
  maakGroep() {
    const { scene, materiaal, vormen, kern } = this, s = { blok: new Houtgroep(scene, vormen[0], materiaal, 620), zode: new Houtgroep(scene, vormen[1], materiaal, 410), spriet: new Houtgroep(scene, vormen[2], materiaal, 500), water: new Houtgroep(scene, vormen[3], this.nat, 64), kern: new Houtgroep(scene, kern, materiaal, 420), kist: new Houtgroep(scene, this.kistgeo ||= kistgeo().translate(0, -0.125, 0), materiaal, 4), bank: new Houtgroep(scene, this.bankgeo ||= werkbankgeo().translate(0, -0.125, 0), materiaal, 4), den: new Houtgroep(scene, this.dengeo ||= dengeo(), materiaal, 8) }
    for (const n in s) s[n].buitenBeeld = true
    s.blok.verGeo = this.verBlok; s.zode.verGeo = this.plat; s.zode.schaduw = s.spriet.schaduw = s.water.schaduw = s.kern.schaduw = false; return s
  }
  // Verre stukken eenvoudiger tekenen: blokken zonder ronde randjes en geen grassprietjes.
  dunUit(p, sprieten, ver) {
    for (const s of this.zichtbaar) {
      const g = s.groep, x = s.cx * STUK, z = s.cz * STUK, d = Math.hypot(Math.max(x - p.x, p.x - x - STUK, 0), Math.max(z - p.z, p.z - z - STUK, 0), Math.max(0, p.y - 6)), w = d > ver + (g.blok.isVer ? -2 : 0)
      if (w !== !!g.blok.isVer) { g.blok.toon(w); g.zode.toon(w); g.kern.mesh.visible = !w && g.kern.mesh.count > 0 }
      g.spriet.mesh.visible = g.spriet.mesh.count > 0 && d < sprieten
    }
  }
  // hoogte van het water op deze plek, of null
  waterHoogte(px, py, pz) {
    const x = Math.floor(px), z = Math.floor(pz); let y = Math.floor(py)
    if (this.soort(x, y, z) !== WATER) { y--; if (this.soort(x, y, z) !== WATER) return null }
    while (this.soort(x, y + 1, z) === WATER) y++
    return y + 1 - WATER_LAAG
  }
  // de stukken rond de vakjes die veranderd zijn opnieuw tekenen
  teken(vakjes) {
    const welke = new Map(), zelf = new Set()
    for (const [x, , z] of vakjes) { zelf.add(this.stuk(stukNr(x), stukNr(z))); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const s = this.data.get(sleutel(stukNr(x + a), stukNr(z + b))); if (s) welke.set(s.k, s) } }
    for (const s of zelf) this.meet(s); for (const s of welke.values()) if (s.groep) this.tekenStuk(s); this.veranderd = true
  }
  tekenStuk(st) {
    const S = st.groep, { pad } = this, x0 = st.cx * STUK, z0 = st.cz * STUK; let laag = st.laag, hoog = 0
    for (const n in S) S[n].leeg()
    const buur = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const s = this.stuk(st.cx + a, st.cz + b); buur.push(s.v); laag = Math.min(laag, s.laag) }
    const van = Math.max(0, laag - 1)
    for (let y = Math.max(0, van - 1); y < NY; y++) for (let z = -1; z <= STUK; z++) for (let x = -1; x <= STUK; x++) {
      const a = x < 0 ? 0 : x >= STUK ? 2 : 1, b = z < 0 ? 0 : z >= STUK ? 2 : 1, t = buur[b * 3 + a][y * LAAG + (z + STUK) % STUK * STUK + (x + STUK) % STUK]; pad[(y + 1) * PL + (z + 1) * PB + x + 1] = t; if (t && y > hoog) hoog = y
    }
    for (let y = van; y <= hoog; y++) for (let b = 0; b < STUK; b++) for (let a = 0; a < STUK; a++) {
      const i = (y + 1) * PL + (b + 1) * PB + a + 1, s = pad[i]; if (!s) continue
      const x = x0 + a, z = z0 + b, yy = y + Y0
      if (s === WATER) { const h = pad[i + PL] === WATER ? 1 : 1 - WATER_LAAG; S.water.zet(M.compose(P.set(x + 0.5, yy + h / 2, z + 0.5), AS[0], S3.set(1, h, 1)), 0xffffff); continue }
      if (s === KIST || s === WERKBANK) { S[s === KIST ? 'kist' : 'bank'].zet(M.compose(P.set(x + 0.5, yy + 0.5, z + 0.5), AS[0], EEN)); continue }
      if (s === DEN) { let n = 0; while (pad[i + PL * (n + 1)] === DEN) n++; const k = 0.5 + Math.min(4, n) * 0.33; S.den.zet(M.compose(P.set(x + 0.5, yy, z + 0.5), AS[0], S3.set(k, n ? 1 : 1.25, k))); continue }
      let open = false; for (let j = y ? 0 : 4, n = y ? 6 : 5; j < n; j++) { const t = pad[i + AS6[j]]; if (!t || t === WATER || t > RAAM) { open = true; break } }
      if (!open) {   // zit diep, maar je kunt er door een kiertje bij: een simpel blokje erachter, anders zie je de lucht
        if (y > 0) for (const j of AS8) { const t = pad[i + j]; if (!t || t === WATER) { S.kern.zet(M.compose(P.set(x + 0.5, yy + 0.5, z + 0.5), AS[0], EEN), 0x7a5436, undefined, 1, 1); break } }
        continue
      }
      const boven = pad[i + PL], vrij = !boven || boven === WATER, zaad = ((x * 73 + yy * 31 + z * 17) % 9973 + 9973) % 9973
      const donker = s === PAD && (x + z) % 2 !== 0 || s === HOUT && w(x, z, yy + 9) > (yy < -3 ? 0.35 : 0.7), kleur = donker ? 0xb98a5c : TINT[s] || 0xd9b27c
      M.compose(P.set(x + 0.5, yy + 0.5 - (s === GRAS && vrij ? 0.03 : 0), z + 0.5), AS[s === STAM ? 0 : zaad % 2], EEN)
      if (s === BLAD) S.blok.zet(M, kleur, BLADGROEN[zaad % 3], 0.94, zaad); else S.blok.zet(M, kleur, VERF[s], s === RAAM ? 2 : 0.95, zaad)   // 2 = een raam: brandt in het donker
      if (s === GRAS && vrij) {
        S.zode.zet(M.compose(P.set(x + 0.5, yy + 0.905, z + 0.5), AS[zaad % 2], EEN), 0xc9a56c, GRASGROEN[zaad % 3], 0.96, zaad)
        if (w(x, z, 6) > 0.6) for (let n = 0; n < 3; n++) { M.compose(P.set(x + 0.2 + 0.6 * w(x, z, 20 + n), yy + 1.09, z + 0.2 + 0.6 * w(x, z, 30 + n)), QQ.setFromAxisAngle(OP, w(x, z, n) * 6), S3.set(1, 0.7 + 0.8 * w(x, z, 40 + n), 1)); S.spriet.zet(M, 0x7a9a40, 0x5f8f3e, 1, zaad + n) }
      }
    }
    const h = (hoog - van + 1) / 2, bol = [x0 + STUK / 2, van + Y0 + h, z0 + STUK / 2, Math.hypot(STUK / 2, STUK / 2, h) + 1.6]
    for (const n in S) S[n].klaar(bol); if (S.blok.isVer) S.kern.mesh.visible = false
  }
  // Hak een blokje weg. Geeft terug wat er losraakt: [{ x, y, z, kleur }], of null als het niet kan.
  hak(x, y, z, later) {   // later: nog niet tekenen, de veranderde vakjes komen in die lijst
    const s = this.soort(x, y, z)
    if (s === LEEG || s === WATER || s === BODEM) return null
    const anders = [], zet = (a, b, c, t) => { this.zetVak(a, b, c, t); anders.push([a, b, c]) }
    zet(x, y, z, LEEG)
    const weg = [[x, y, z]], los = [], buren = (a, b, c) => [[a, b + 1, c], [a + 1, b, c], [a - 1, b, c], [a, b, c + 1], [a, b, c - 1], [a, b - 1, c]]
    // Zit wat eraan vast zat nog aan de grond?
    for (const b of buren(x, y, z)) {
      if (!this.vast(...b)) continue
      const gezien = new Set([b.join()]), rij = [b]; let grond = false
      while (rij.length) { const c = rij.pop(); if (c[1] === Y0) { grond = true; break } for (const d of buren(...c)) if (this.vast(...d) && !gezien.has(d.join())) { gezien.add(d.join()); rij.push(d) } }
      if (!grond) for (const k of gezien) { const c = k.split(',').map(Number); los.push({ x: c[0], y: c[1], z: c[2], kleur: KLEURVAN[this.soort(...c)] }); zet(...c, LEEG); weg.push(c) }
    }
    // Water loopt naar lege vakjes ernaast en eronder.
    const rij = weg.map(c => [...c]); let n = 0
    while (rij.length && n < 400) {
      const [a, b, c] = rij.pop(); if (!in_(a, b, c) || this.soort(a, b, c) !== LEEG) continue
      if (![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].some(([d, e, f]) => this.soort(a + d, b + e, c + f) === WATER)) continue
      zet(a, b, c, WATER); n++; rij.push([a + 1, b, c], [a - 1, b, c], [a, b - 1, c], [a, b, c + 1], [a, b, c - 1])
    }
    this.naHak?.(weg, s); if (later) later.push(...anders); else this.teken(anders)
    return { soort: s, weg, los }
  }
  verschil() {
    const uit = []; for (const [k, a] of this.wijzig) { const cx = Math.floor(k / 4000) - 1000, cz = k % 4000 - 1000; for (const [i, t] of a) uit.push(cx * STUK + i % STUK, Math.floor(i / LAAG) + Y0, cz * STUK + Math.floor(i / STUK) % STUK, t) }
    return uit
  }
  herstel(verschil) {   // geeft terug welke vakjes anders werden
    const oud = this.wijzig, uit = []; this.wijzig = new Map()
    for (let i = 0; i < verschil.length; i += 4) { const [x, y, z, t] = verschil.slice(i, i + 4); if (!in_(x, y, z)) continue; const k = sleutel(stukNr(x), stukNr(z)); let a = this.wijzig.get(k); if (!a) this.wijzig.set(k, a = new Map()); a.set(plekIn(x, y, z), t) }
    for (const k of new Set([...oud.keys(), ...this.wijzig.keys()])) {
      const s = this.data.get(k); if (!s) { this.tegels.delete(k); continue }
      const v = maakStuk(s.cx, s.cz), a = this.wijzig.get(k); if (a) for (const [i, t] of a) v[i] = t
      for (let i = 0; i < v.length; i++) if (v[i] !== s.v[i]) uit.push([s.cx * STUK + i % STUK, Math.floor(i / LAAG) + Y0, s.cz * STUK + Math.floor(i / STUK) % STUK])
      s.v = v
    }
    if (uit.length) this.teken(uit)
    return uit
  }
}
