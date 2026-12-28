// hexgl-biomen.js (28 dec 2026, Marcel) - hoe de brede banen van HexGP 🏁 eruitzien: het wegdek, de randen, het landschap,
// de lucht en wat er in de lucht zweeft. De vorm van de banen staat in hexgl-banen.js. Alles wordt hier getekend en
// gebouwd (geen 3D-bestanden of plaatjes om te laden) en is licht voor de telefoon: MeshBasicMaterial (het soort dat ook
// op de iPhone goed gaat), het zonlicht zit al in de kleuren, en al het landschap is samen maar een paar vormen.
//
//   maakBiomBaan(baan)   een baan voor HexGL: bkcore.hexgl.tracks[baan.id] = maakBiomBaan(baan), en dan new HexGL({ track })
//                        Hij doet het schip, de camera en de race zoals Neonstad (Cityscape.js) en vervangt de rest.
//   BIOMEN               per landschap de kleuren, de lucht, de mist en wat er staat
import { START_PUNT, WEG_ONDER, boostPlekken, lijnVan, maakKaart } from './hexgl-banen.js?v=1'

export const BIOMEN = {
  woestijn: { lucht: ['#2f7fc4', '#8cc7e6', '#f6dcae'], mist: 0xf0cf9c, mistVan: 1500, zon: [0.55, 0.6, -0.55], zonKleur: '#fff6d8', bergen: ['#d9a873', '#c58a5c'],
    grond: [0xe2b06a, 0xd29a55, 0xc4834a], weg: ['#5b4a44', '#6a574f', '#ffd9a0'], rand: [0xd8542f, 0xfff1d6], deeltje: { kleur: 0xffe2b0, maat: 5, vallen: -0.05, waai: 1.6, aantal: 90 } },
  ijs: { lucht: ['#050b24', '#12305c', '#4f8fb5'], mist: 0x3f7196, mistVan: 1300, zon: [-0.4, 0.75, 0.5], zonKleur: '#e8f6ff', maan: true, sterren: 260, noorderlicht: true, bergen: ['#3b6587', '#2b4c6e'],
    grond: [0xe9f5ff, 0xc3def0, 0x9fc6e2], weg: ['#33465e', '#3e546e', '#9fe8ff'], rand: [0x38c8ff, 0xffffff], deeltje: { kleur: 0xffffff, maat: 7, vallen: 0.9, waai: 0.5, aantal: 170 } },
  jungle: { lucht: ['#3f9fc9', '#a5dccb', '#dff0c0'], mist: 0xb4d6a8, mistVan: 1000, zon: [0.35, 0.8, 0.45], zonKleur: '#fffbe0', bergen: ['#7fb08a', '#5c9069'],
    grond: [0x4e9a45, 0x3a7f3a, 0x6aa84a], weg: ['#4a4a42', '#57584c', '#e8f5a0'], rand: [0xffc53d, 0x3b2a1a], deeltje: { kleur: 0xf6ffb0, maat: 6, vallen: -0.08, waai: 0.4, aantal: 80 } },
  vulkaan: { lucht: ['#12060a', '#3c0f12', '#c2401c'], mist: 0x5a1c14, mistVan: 1200, zon: [0.1, 0.8, -0.2], zonKleur: '#ff9a4a', gloed: true, sterren: 60, bergen: ['#451714', '#2a0d0f'],
    grond: [0x3a2c2e, 0x2a2024, 0x4c3532], weg: ['#2b2628', '#373034', '#ff9a3c'], rand: [0xff5a1f, 0x201518], deeltje: { kleur: 0xff8a2a, maat: 7, vallen: -0.9, waai: 0.7, aantal: 150 } },
  strand: { lucht: ['#1c82d8', '#6cc8f2', '#d9f5f7'], mist: 0xbfeaf2, mistVan: 1700, zon: [-0.5, 0.65, 0.5], zonKleur: '#ffffff', wolken: true, bergen: ['#9fd3d6', '#82bfc4'],
    grond: [0xf7e2ab, 0xefd08c, 0x7cc06a], weg: ['#c9a878', '#d6b688', '#ffffff'], rand: [0xff5f6d, 0xffffff], water: [0x22b8c9, 0x159cbb], deeltje: null },
}

// ——— hulpjes ———
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255]
const css = h => typeof h === 'string' ? h : '#' + ('00000' + h.toString(16)).slice(-6)
const getal = s => parseInt(s.slice(1), 16)
export function mengKleur(a, b, t) { const p = rgb(a), q = rgb(b); return p.reduce((s, v, i) => s * 256 + Math.round(v + (q[i] - v) * t), 0) }
const licht = (h, f) => rgb(h).reduce((s, v) => s * 256 + Math.max(0, Math.min(255, Math.round(v * f))), 0)
// een vast toeval: het landschap is op elk toestel en elke keer hetzelfde
function toeval(zaad) { let s = zaad >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }
const golf = (x, z) => Math.sin(x * 0.0021 + 1.3) * Math.cos(z * 0.0017 - 0.4) * 0.6 + Math.sin(x * 0.0057 + z * 0.0043) * 0.28 + Math.sin(z * 0.011 - x * 0.007) * 0.12   // -1 tot 1
const glad = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }

// Vormen bouwen met een kleur per vlak. Het zonlicht rekenen we één keer uit en zit in de kleur.
class Bouw {
  constructor(zon) { this.g = new THREE.Geometry(); const l = Math.hypot(...zon); this.zon = zon.map(v => v / l); this.kleuren = new Map() }
  kleur(h) { h = Math.round(h); if (!this.kleuren.has(h)) this.kleuren.set(h, new THREE.Color(h)); return this.kleuren.get(h) }
  punt(x, y, z) { return this.g.vertices.push(new THREE.Vector3(x, y, z)) - 1 }
  // midden: een punt binnen in de vorm, zodat we weten wat de buitenkant is; schijn: geeft zelf licht
  vlak(idx, kleur, midden, schijn) {
    const [a, b, c] = idx.map(i => this.g.vertices[i])
    let nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z), nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
    const l = Math.hypot(nx, ny, nz) || 1
    if (midden ? nx * (a.x - midden[0]) + ny * (a.y - midden[1]) + nz * (a.z - midden[2]) < 0 : ny < 0) { nx = -nx; ny = -ny; nz = -nz }
    const zon = Math.max(0, (nx * this.zon[0] + ny * this.zon[1] + nz * this.zon[2]) / l), f = schijn ? 1 : 0.52 + 0.55 * zon + 0.08 * ny / l
    const k = Array.isArray(kleur) ? kleur.map(h => this.kleur(licht(h, f))) : idx.map(() => this.kleur(licht(kleur, f)))
    const v = idx.length === 4 ? new THREE.Face4(...idx) : new THREE.Face3(...idx)
    v.vertexColors = k; this.g.faces.push(v)
  }
  // een ring van n hoeken op hoogte y; r mag [rx, rz] zijn
  ring(x, y, z, r, n, draai = 0, ruw = null) {
    const uit = []
    for (let i = 0; i < n; i++) { const h = draai + i / n * Math.PI * 2, f = ruw ? 1 + (ruw() - 0.5) * 0.35 : 1; uit.push(this.punt(x + Math.cos(h) * r * f, y, z + Math.sin(h) * r * f)) }
    return uit
  }
  // op elkaar gestapelde ringen: lagen = [[hoogte, straal, kleur, schijn?], …] (straal 0 = een punt)
  stapel(x, y, z, lagen, n = 6, draai = 0, ruw = null, dicht = true) {
    let vorig = null
    for (const [h, r, kleur, schijn] of lagen) {
      const nu = r > 0 ? this.ring(x, y + h, z, r, n, draai, ruw) : [this.punt(x, y + h, z)]
      if (vorig) {
        const m = [x, y + (h + vorig.h) / 2, z]
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, a = vorig.r, b = nu
          if (a.length === 1 && b.length === 1) continue
          this.vlak(a.length === 1 ? [a[0], b[j], b[i]] : b.length === 1 ? [a[i], a[j], b[0]] : [a[i], a[j], b[j], b[i]], kleur, m, schijn)
        }
      }
      vorig = { r: nu, h, kleur }
    }
    if (dicht && vorig.r.length > 2) { const t = this.punt(x, y + vorig.h, z); for (let i = 0; i < n; i++) this.vlak([vorig.r[i], vorig.r[(i + 1) % n], t], vorig.kleur) }
  }
  // een balk van punt a naar punt b, met dikte d
  balk(a, b, d, kleur, schijn) {
    const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v) || 1, h = Math.hypot(v[0], v[2])
    const s = h > 1e-3 ? [v[2] / h, 0, -v[0] / h] : [1, 0, 0], o = [(v[1] * s[2] - v[2] * s[1]) / l, (v[2] * s[0] - v[0] * s[2]) / l, (v[0] * s[1] - v[1] * s[0]) / l]
    const hoek = p => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => this.punt(...[0, 1, 2].map(k => p[k] + (s[k] * i + o[k] * j) * d / 2)))
    const p = hoek(a), q = hoek(b), m = [0, 1, 2].map(k => (a[k] + b[k]) / 2)
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.vlak([p[i], p[j], q[j], q[i]], kleur, m, schijn) }
    this.vlak(p, kleur, m, schijn); this.vlak(q, kleur, m, schijn)
  }
  mesh(opties = {}) {
    this.g.computeFaceNormals(); this.g.computeBoundingSphere()
    const m = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ vertexColors: THREE.VertexColors, ...opties }))
    m.doubleSided = true
    return m
  }
}

// ——— de lucht: zes vlakken om je heen, die op elkaar aansluiten ———
function maakLucht(b, maat) {
  const ruis = h => Math.sin(h * 3 + 1) * 0.5 + Math.sin(h * 7 + 2.2) * 0.3 + Math.sin(h * 17 + 0.7) * 0.2   // rondom gelijk (hele getallen)
  const zl = Math.hypot(...b.zon), zon = b.zon.map(v => v / zl), [boven, midden, onder] = b.lucht.map(k => rgb(getal(k)))
  const zk = rgb(getal(b.zonKleur)), berg = b.bergen.map(k => rgb(getal(k))), mist = rgb(b.mist)
  const sterren = [], kies = toeval(77)
  for (let i = 0; i < (b.sterren || 0); i++) { const h = kies() * 6.283, y = 0.15 + kies() * 0.85, r = Math.sqrt(1 - y * y); sterren.push([Math.cos(h) * r, y, Math.sin(h) * r, kies()]) }
  const as = [[(u, v) => [1, -v, -u]], [(u, v) => [-1, -v, u]], [(u, v) => [u, 1, v]], [(u, v) => [u, -1, -v]], [(u, v) => [u, -v, 1]], [(u, v) => [-u, -v, -1]]].map(a => a[0])
  return as.map((richt, k) => {
    const d = document.createElement('canvas'); d.width = d.height = maat
    const g = d.getContext('2d'), beeld = g.createImageData(maat, maat), p = beeld.data
    for (let y = 0; y < maat; y++) for (let x = 0; x < maat; x++) {
      const r = richt((x + 0.5) / maat * 2 - 1, (y + 0.5) / maat * 2 - 1), l = Math.hypot(...r), h = r[1] / l, hoek = Math.atan2(r[2], r[0]), i = (y * maat + x) * 4
      let c
      if (h <= 0) c = mist.slice()
      else {
        const t = Math.pow(h, 0.55), a = t < 0.45 ? onder : midden, e = t < 0.45 ? midden : boven, f = t < 0.45 ? t / 0.45 : (t - 0.45) / 0.55
        c = a.map((v, q) => v + (e[q] - v) * f)
        const nevel = Math.max(0, 1 - h / 0.06); c = c.map((v, q) => v + (mist[q] - v) * nevel)
        if (b.gloed) { const s = Math.max(0, 1 - h / 0.45) * (0.5 + 0.5 * ruis(hoek)); c = [c[0] + 70 * s, c[1] + 22 * s, c[2]] }
        if (b.noorderlicht) for (const [mid, dik, kl] of [[0.2, 0.12, [60, 255, 170]], [0.36, 0.12, [150, 110, 255]]]) {
          const lijn = mid + 0.05 * Math.sin(hoek * 2 + mid * 9) + 0.03 * Math.sin(hoek * 5), s = Math.exp(-(((h - lijn) / (h > lijn ? dik : dik * 0.35)) ** 2)) * (0.35 + 0.3 * Math.sin(hoek * 23 + h * 6) * 0.5 + 0.2)
          c = c.map((v, q) => v + kl[q] * s * 0.75)
        }
        if (b.wolken && h > 0.03) {
          const u = r[0] / r[1], w = r[2] / r[1], n = Math.sin(u * 1.7 + 1) * Math.cos(w * 1.3) + 0.6 * Math.sin(u * 3.7 + w * 2.9) + 0.35 * Math.sin(u * 8.1 - w * 6.3) + 0.2 * Math.sin(w * 17 + u * 13)
          const s = glad((n - 0.55) / 0.9) * Math.min(1, h * 5) * 0.85; c = c.map(v => v + (255 - v) * s)
        }
        const cz = (r[0] * zon[0] + r[1] * zon[1] + r[2] * zon[2]) / l
        if (!b.gloed) { const schijf = glad((cz - (b.maan ? 0.9985 : 0.9972)) / 0.0006), krans = Math.pow(Math.max(0, cz), b.maan ? 260 : 60) * (b.maan ? 0.35 : 0.5); c = c.map((v, q) => v + (zk[q] - v) * Math.min(1, schijf + krans)) }
        // bergen aan de horizon, in twee lagen
        for (const [laag, hg] of [[0, 0.15], [1, 0.085]]) { const top = hg * (0.75 + 0.55 * ruis(hoek) * (laag ? 0 : 1) + (laag ? 0.55 * (Math.sin(hoek * 5 + 2) * 0.6 + Math.sin(hoek * 13) * 0.4) : 0)); if (h < top) { const m = glad(1 - h / 0.09) * 0.7; c = berg[laag].map((v, q) => v + (mist[q] - v) * m) } }
      }
      p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = 255
    }
    for (const [sx, sy, sz, f] of sterren) {   // op welk vlak ligt deze ster
      const n = [1, 1, 1, 1, 1, 1].map((_, q) => [sx, -sx, sy, -sy, sz, -sz][q]), grootst = Math.max(...n); if (n[k] !== grootst) continue
      const [u, v] = [[-sz, -sy], [sz, -sy], [sx, sz], [sx, -sz], [sx, -sy], [-sx, -sy]][k].map(w => (w / grootst + 1) / 2 * maat), i = (Math.min(maat - 1, Math.floor(v)) * maat + Math.min(maat - 1, Math.floor(u))) * 4
      for (let q = 0; q < 3; q++) p[i + q] = Math.min(255, p[i + q] + 90 + f * 165)
    }
    g.putImageData(beeld, 0, 0)
    return d
  })
}

// ——— plaatjes: het wegdek, de pijlen, de startpoort en de bochtborden ———
function doek(b, h) { const d = document.createElement('canvas'); d.width = b; d.height = h; return [d, d.getContext('2d')] }
function textuur(d, herhaal) { const t = new THREE.Texture(d); if (herhaal) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; t.anisotropy = 4; return t }
function wegDoek(b, soort) {
  const [d, g] = doek(512, 512), kies = toeval(5), [donker, lichter, streep] = b.weg
  g.fillStyle = donker; g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1500; i++) { g.fillStyle = kies() < 0.5 ? lichter : 'rgba(0,0,0,.16)'; const m = 1 + kies() * 3; g.fillRect(kies() * 512, kies() * 512, m, m * (1 + kies() * 4)) }
  g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, 512, 3); g.fillRect(0, 256, 512, 2)   // platen
  // een zweem van het landschap aan de zijkanten (zand, sneeuw, mos)
  for (const [x, r] of [[0, 1], [512, -1]]) { const v = g.createLinearGradient(x, 0, x + 74 * r, 0), [q, w, e] = rgb(b.grond[0]); v.addColorStop(0, `rgba(${q},${w},${e},.65)`); v.addColorStop(1, `rgba(${q},${w},${e},0)`); g.fillStyle = v; g.fillRect(r > 0 ? 0 : 438, 0, 74, 512) }
  if (soort === 'strand') { g.fillStyle = 'rgba(80,50,20,.28)'; for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 512, 3) }   // een houten steiger
  if (soort === 'vulkaan') { g.strokeStyle = 'rgba(255,110,30,.75)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = kies() * 512, y = kies() * 440 + 30; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (kies() - 0.5) * 60; y += (kies() - 0.5) * 34; g.lineTo(x, y) } g.stroke() } }
  g.fillStyle = streep; g.shadowColor = streep; g.shadowBlur = 8
  g.fillRect(20, 0, 7, 512); g.fillRect(485, 0, 7, 512)      // de lijnen langs de kant
  g.fillRect(252, 60, 8, 180); g.fillRect(252, 316, 8, 180)   // de streep in het midden
  return d
}
function pijlDoek() {
  const [d, g] = doek(128, 256)
  g.fillStyle = 'rgba(10,60,120,.55)'; g.fillRect(0, 0, 128, 256)
  g.strokeStyle = '#7ff6ff'; g.lineWidth = 16; g.lineJoin = 'round'; g.shadowColor = '#38e8ff'; g.shadowBlur = 16
  for (const y of [72, 144, 216]) { g.beginPath(); g.moveTo(22, y); g.lineTo(64, y - 46); g.lineTo(106, y); g.stroke() }
  g.lineWidth = 6; g.strokeRect(3, 3, 122, 250)
  return d
}
function bordDoek(kleur) {
  const [d, g] = doek(256, 64)
  g.fillStyle = '#140a22'; g.fillRect(0, 0, 256, 64); g.strokeStyle = css(kleur); g.lineWidth = 12
  for (let x = 10; x < 256; x += 64) { g.beginPath(); g.moveTo(x + 6, 8); g.lineTo(x + 34, 32); g.lineTo(x + 6, 56); g.stroke() }
  return d
}
function startDoek(b) {
  const [d, g] = doek(1024, 128)
  g.fillStyle = '#1a0a2e'; g.fillRect(0, 0, 1024, 128)
  for (let x = 0; x < 1024; x += 32) for (let y = 0; y < 4; y++) for (const x0 of [0, 832]) if (x < 192 && (x / 32 + y) % 2) { g.fillStyle = '#fff'; g.fillRect(x0 + x, y * 32, 32, 32) }
  g.fillStyle = '#fff'; g.font = '900 84px Audiowide, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = css(b.rand[0]); g.shadowBlur = 22; g.fillText('HexGP', 512, 68)
  return d
}

// ——— de baan zelf ———
const zijkanten = lijn => lijn.map((p, i) => { const n = lijn.length, a = lijn[(i - 1 + n) % n], b = lijn[(i + 1) % n], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l] })
function bouwWeg(scene, b, baan, lijn) {
  const n = lijn.length, z = zijkanten(lijn), half = baan.half, geo = new THREE.Geometry(), V = 200
  // het wegdek: vier stroken breed, met het plaatje dat zich om de ~200 eenheden herhaalt
  const keer = Math.round(n * 40 / V), delen = 4
  for (let i = 0; i <= n; i++) { const p = lijn[i % n], [zx, zz] = z[i % n]; for (let k = 0; k <= delen; k++) { const o = half * (1 - 2 * k / delen); geo.vertices.push(new THREE.Vector3(p[0] + zx * o, p[1] - WEG_ONDER, p[2] + zz * o)) } }
  for (let i = 0; i < n; i++) for (let k = 0; k < delen; k++) {
    const a = i * (delen + 1) + k, u = k / delen, w = (k + 1) / delen, v0 = i / n * keer, v1 = (i + 1) / n * keer
    geo.faces.push(new THREE.Face4(a, a + 1, a + delen + 2, a + delen + 1))
    geo.faceVertexUvs[0].push([[u, v0], [w, v0], [w, v1], [u, v1]].map(q => new THREE.UV(...q)))
  }
  geo.computeFaceNormals(); geo.computeBoundingSphere()
  const weg = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textuur(wegDoek(b, baan.id), true) })); weg.doubleSided = true; scene.add(weg)

  // de randen: een lage muur in twee kleuren, en de zijkant van de weg naar beneden
  const r = new Bouw(b.zon), hoog = 7, dik = 5, voet = 70
  for (const kant of [1, -1]) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, kleur = b.rand[Math.floor(i / 2) % 2]
    const stuk = q => { const p = lijn[q], [zx, zz] = z[q], y = p[1] - WEG_ONDER, pt = (o, h) => r.punt(p[0] + zx * o * kant, y + h, p[2] + zz * o * kant); return [pt(half, -1), pt(half + 1, hoog), pt(half + dik, hoog), pt(half + dik + 2, -voet)] }
    const s = stuk(i), t = stuk(j)
    r.vlak([s[0], t[0], t[1], s[1]], kleur, null, true); r.vlak([s[1], t[1], t[2], s[2]], kleur, null, true)
    r.vlak([s[2], t[2], t[3], s[3]], baan.id === 'strand' ? 0x8a6238 : licht(b.grond[1], 0.6), null, true)
  }
  scene.add(r.mesh())

  // de versnellingsstroken
  const pijl = new THREE.MeshBasicMaterial({ map: textuur(pijlDoek()), transparent: true, depthWrite: false })
  for (const p of boostPlekken(baan, n)) {
    const g = new THREE.Geometry(), q = lijn[p.index], [zx, zz] = z[p.index], vx = -zz, vz = zx, volg = lijn[(p.index + 1) % n], op = (volg[1] - q[1]) / 40
    for (const [l, o] of [[-1, 1], [-1, -1], [1, -1], [1, 1]]) g.vertices.push(new THREE.Vector3(q[0] + vx * l * p.lang / 2 + zx * (p.baan + o * p.breed), q[1] - WEG_ONDER + 1.2 + op * l * p.lang / 2, q[2] + vz * l * p.lang / 2 + zz * (p.baan + o * p.breed)))
    g.faces.push(new THREE.Face4(0, 1, 2, 3)); g.faceVertexUvs[0].push([[0, 0], [1, 0], [1, 1], [0, 1]].map(v => new THREE.UV(...v))); g.computeFaceNormals()
    const m = new THREE.Mesh(g, pijl); m.doubleSided = true; scene.add(m)
  }

  // de startpoort: twee palen, een bord erboven en een geblokte streep op de weg
  const st = lijn[START_PUNT], [zx, zz] = z[START_PUNT], y = st[1] - WEG_ONDER, w = half + 14, op = (o, h, v = 0) => [st[0] + zx * o - zz * v, y + h, st[2] + zz * o + zx * v]
  const poort = new Bouw(b.zon)
  for (const k of [1, -1]) { poort.balk(op(w * k, -60), op(w * k, 64), 11, b.rand[0]); poort.balk(op(w * k, 64), op(w * k, 76), 16, 0xffffff, true) }
  for (let k = 0; k < 16; k++) for (let v = 0; v < 2; v++) {
    const o = -half + k * half / 8, a = [[o, v * 12], [o + half / 8, v * 12], [o + half / 8, v * 12 + 12], [o, v * 12 + 12]].map(([o2, v2]) => poort.punt(...op(o2, 0.8, v2)))
    poort.vlak(a, (k + v) % 2 ? 0xffffff : 0x15101c, null, true)
  }
  scene.add(poort.mesh())
  const plaat = (a, c, h0, h1, map) => {   // een staand bord van a naar c
    const g = new THREE.Geometry()
    for (const [q, h] of [[a, h0], [c, h0], [c, h1], [a, h1]]) g.vertices.push(new THREE.Vector3(q[0], q[1] + h, q[2]))
    g.faces.push(new THREE.Face4(0, 1, 2, 3)); g.faceVertexUvs[0].push([[0, 0], [1, 0], [1, 1], [0, 1]].map(v => new THREE.UV(...v))); g.computeFaceNormals()
    const m = new THREE.Mesh(g, map); m.doubleSided = true; scene.add(m); return m
  }
  plaat(op(w, 0), op(-w, 0), 40, 62, new THREE.MeshBasicMaterial({ map: textuur(startDoek(b)) }))   // links naar rechts, zoals je aan komt rijden

  // pijlborden aan de buitenkant van de scherpere bochten: zo zie je op tijd welke kant het op gaat
  const links = new THREE.MeshBasicMaterial({ map: textuur(bordDoek(b.rand[0])) })
  for (let i = 12; i < n - 6; i += 5) {
    const a = lijn[(i - 5 + n) % n], c = lijn[(i + 5) % n], p = lijn[i], bocht = Math.sin(Math.atan2(c[0] - p[0], c[2] - p[2]) - Math.atan2(p[0] - a[0], p[2] - a[2]))
    if (Math.abs(bocht) < 0.27) continue
    const buiten = bocht > 0 ? -1 : 1, [nx, nz] = z[i], o = (half + 13) * buiten, m = [p[0] + nx * o, p[1] - WEG_ONDER, p[2] + nz * o]
    // de pijlen wijzen de bocht in: het bord loopt mee met de baan
    plaat([m[0] + nz * 30, m[1], m[2] - nx * 30], [m[0] - nz * 30, m[1], m[2] + nx * 30], 9, 24, links)
  }
}

// ——— het landschap ———
const WIJD = 4600   // zo ver loopt de grond (van het midden)
export function bijBaan(lijn, x, z) {   // hoe ver is de baan, en hoe hoog is hij daar
  let d = 1e18, y = 0
  for (let i = 0; i < lijn.length; i += 2) { const p = lijn[i], e = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (e < d) { d = e; y = p[1] } }
  return [Math.sqrt(d), y]
}
// x, z, straal, hoogte: de grote in het midden, en twee aan het eind van de lange stukken
const VULKANEN = [[0, 0, 780, 1500], [-1900, 3950, 700, 1150], [3300, -3500, 720, 1200]]
function wild(id, x, z) {   // hoe hoog het landschap is, ver van de baan
  const g = golf(x, z), ver = Math.hypot(x, z)
  if (id === 'woestijn') return 385 + 75 * g + 26 * Math.sin((x + z * 0.6) * 0.012 + 2 * g) + 120 * glad((ver - 3000) / 1500)
  if (id === 'ijs') return 385 + 70 * g + 260 * glad((ver - 2900) / 1500) * (0.7 + 0.5 * golf(z * 2, x * 2))
  if (id === 'jungle') return 395 + 95 * g + 190 * glad((ver - 2900) / 1500)
  if (id === 'vulkaan') return 380 + 80 * g + 200 * glad((ver - 3000) / 1400)
  return 395 + 60 * golf(x * 2.1, z * 2.1) - 45 - 60 * glad((ver - 2800) / 800)   // strand: eilanden boven het water (ZEE)
}
export const ZEE = 366
export function grondHoogte(baan, lijn, x, z, cel = 90) {
  const [d, y] = bijBaan(lijn, x, z), dicht = baan.half + cel * 1.5
  const laag = baan.id === 'strand' ? Math.min(y - 60, ZEE - 14) : y - WEG_ONDER - 24   // bij de baan altijd onder het wegdek
  const f = glad((d - dicht) / (baan.id === 'strand' ? 160 : 420))
  return laag + (Math.max(wild(baan.id, x, z), baan.id === 'vulkaan' || baan.id === 'strand' ? -1e9 : y - 130) - laag) * f
}
function bouwGrond(scene, b, baan, lijn, fijn) {
  const n = fijn ? 102 : 80, cel = 2 * WIJD / n, g = new Bouw(b.zon), hoogte = [], kies = toeval(31)
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = -WIJD + i * cel, z = -WIJD + j * cel, h = grondHoogte(baan, lijn, x, z, cel); hoogte.push(h); g.punt(x, h, z) }
  const kleurVan = (x, z, h) => {
    const t = 0.5 + 0.5 * golf(x * 3.1, z * 2.7), k = mengKleur(b.grond[0], b.grond[1], t)
    if (baan.id === 'strand') return h < ZEE + 18 ? b.grond[0] : mengKleur(b.grond[0], b.grond[2], glad((h - ZEE - 18) / 14))
    if (baan.id === 'vulkaan') { const barst = Math.abs(Math.sin(x * 0.006 + 3 * golf(x, z)) * Math.cos(z * 0.0055 - 2 * golf(z, x))); return barst < 0.035 ? 0xff5a14 : k }
    return mengKleur(k, b.grond[2], glad((h - 420) / 180) * 0.8)
  }
  const kl = hoogte.map((h, q) => kleurVan(-WIJD + (q % (n + 1)) * cel, -WIJD + Math.floor(q / (n + 1)) * cel, h))
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, idx = [a, a + 1, a + n + 2, a + n + 1]
    if (baan.id === 'strand' && idx.every(q => hoogte[q] < ZEE - 8)) continue   // onder water zie je het niet
    const f = 0.97 + kies() * 0.06
    g.vlak(idx, idx.map(q => licht(kl[q], f)))
  }
  scene.add(g.mesh())
}

// alles wat er staat: elk ding krijgt (bouw, x, y, z, schaal, toeval)
const DINGEN = {
  cactus(g, x, y, z, s, k) {
    const c = 0x4d8a4a, h = 60 * s; g.stapel(x, y - 6, z, [[0, 6 * s, c], [h, 6 * s, c], [h + 6 * s, 3 * s, c]], 6)
    for (const kant of k() < 0.3 ? [1] : [1, -1]) { const u = h * (0.35 + k() * 0.25), e = 15 * s * kant; g.balk([x, y + u, z], [x + e, y + u, z], 7 * s, c); g.balk([x + e, y + u - 3 * s, z], [x + e, y + u + 20 * s, z], 7 * s, c) }
  },
  tafelberg(g, x, y, z, s, k) {
    const r = 95 * s, d = k() * 3; let h = -20; const lagen = [[h, r * 1.35, 0xb5623a]]
    for (const [dh, f, c] of [[60, 1.08, 0xb5623a], [30, 1, 0xd98550], [50, 0.95, 0xa8542f], [26, 0.9, 0xe09a62], [44, 0.86, 0xb5623a]]) { h += dh * s; lagen.push([h, r * f, c]) }
    g.stapel(x, y, z, lagen, 9, d, k)
  },
  piramide(g, x, y, z, s) { const l = []; for (let i = 0; i < 7; i++) l.push([i * 38 * s - 12, (230 - i * 32) * s, i % 2 ? 0xd9b06c : 0xe8c583], [i * 38 * s + 26 * s, (230 - i * 32) * s, i % 2 ? 0xd9b06c : 0xe8c583]); l.push([300 * s, 0, 0xf6dc9c]); g.stapel(x, y, z, l, 4, Math.PI / 4) },
  rots(g, x, y, z, s, k, kleur) { g.stapel(x, y, z, [[-14, 34 * s, kleur], [20 * s, 30 * s, kleur], [38 * s, 15 * s, licht(kleur, 1.12)]], 6, k() * 3, k) },
  den(g, x, y, z, s) { g.stapel(x, y - 6, z, [[0, 5 * s, 0x4a3324], [22 * s, 5 * s, 0x4a3324]], 5, 0, null, false); for (const [h, r] of [[16, 30], [40, 23], [62, 15]]) { g.stapel(x, y + h * s, z, [[0, r * s, 0x2f6a5b], [14 * s, r * 0.62 * s, 0x2f6a5b], [34 * s, 0, 0xeaf6ff]], 7, h, null, false) } },
  kristal(g, x, y, z, s, k) { const kl = [0x7fd8ff, 0xa9ecff, 0x9fb8ff][Math.floor(k() * 3)]; for (let i = 0; i < 3; i++) { const h = (50 + k() * 90) * s, r = (9 + k() * 9) * s, dx = (k() - 0.5) * 40 * s, dz = (k() - 0.5) * 40 * s; g.stapel(x + dx, y - 10, z + dz, [[0, r * 0.8, kl], [h * 0.75, r, kl], [h, 0, 0xeefcff]], 6, k() * 3) } },
  ijsberg(g, x, y, z, s, k) { g.stapel(x, y, z, [[-20, 150 * s, 0xa8d4ee], [90 * s, 115 * s, 0xc6e6f7], [170 * s, 55 * s, 0xe8f7ff], [250 * s, 0, 0xffffff]], 7, k() * 3, k) },
  iglo(g, x, y, z, s) { g.stapel(x, y - 4, z, [[0, 40 * s, 0xe4f3fc], [18 * s, 37 * s, 0xf4fbff], [32 * s, 26 * s, 0xe4f3fc], [42 * s, 0, 0xffffff]], 10); g.balk([x, y + 9 * s, z], [x + 52 * s, y + 9 * s, z], 22 * s, 0xd2e8f5); g.balk([x + 51 * s, y + 7 * s, z], [x + 53 * s, y + 7 * s, z], 14 * s, 0xffc56b, true) },
  boom(g, x, y, z, s, k) { const st = 0x6b4a2c, h = (70 + k() * 60) * s, bl = [0x2f8a3c, 0x3fa04a, 0x257536][Math.floor(k() * 3)]; g.stapel(x, y - 10, z, [[0, 11 * s, st], [14 * s, 7 * s, st], [h, 5 * s, st]], 6, 0, null, false); for (const [u, r] of [[0, 46], [26, 36]]) g.stapel(x + (k() - 0.5) * 16 * s, y + h + (u - 26) * s, z + (k() - 0.5) * 16 * s, [[0, r * 0.6 * s, bl], [14 * s, r * s, bl], [34 * s, r * 0.72 * s, licht(bl, 1.15)], [46 * s, 0, licht(bl, 1.25)]], 7, k() * 3, k) },
  struik(g, x, y, z, s, k) { const bl = [0x46a24b, 0x5cb04a, 0x2f8a4c][Math.floor(k() * 3)]; g.stapel(x, y - 8, z, [[0, 20 * s, bl], [16 * s, 26 * s, bl], [32 * s, 12 * s, licht(bl, 1.2)]], 6, k() * 3, k); if (k() < 0.5) g.stapel(x + 14 * s, y + 18 * s, z, [[0, 3 * s, 0xff5fa0], [6 * s, 6 * s, 0xff5fa0], [9 * s, 0, 0xffe066]], 5) },
  tempel(g, x, y, z, s) { const a = 0x9aa07c, c = 0x7f8a66, l = []; for (let i = 0; i < 6; i++) l.push([i * 44 * s - 30, (220 - i * 32) * s, i % 2 ? c : a], [i * 44 * s + 14 * s, (220 - i * 32) * s, i % 2 ? c : a]); g.stapel(x, y, z, l, 4, Math.PI / 4); const h = y + 234 * s; for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.balk([x + 26 * i * s, h, z + 26 * j * s], [x + 26 * i * s, h + 40 * s, z + 26 * j * s], 12 * s, a); g.stapel(x, h + 40 * s, z, [[0, 52 * s, c], [12 * s, 52 * s, a], [34 * s, 0, 0x5c9a4a]], 4, Math.PI / 4) },
  basalt(g, x, y, z, s, k) { for (let i = 0; i < 5; i++) { const h = (50 + k() * 110) * s, c = [0x3a3036, 0x2c252b, 0x4a3b3e][i % 3]; g.stapel(x + (k() - 0.5) * 60 * s, y - 14, z + (k() - 0.5) * 60 * s, [[0, 15 * s, c], [h, 15 * s, c]], 6) } },
  lavapoel(g, x, y, z, s, k) { g.stapel(x, y, z, [[-20, 70 * s, 0x2a1c1e], [12, 54 * s, 0x3c2826]], 9, 0, k, false); const r = g.ring(x, y + 8, z, 52 * s, 9), m = g.punt(x, y + 8, z); for (let i = 0; i < 9; i++) g.vlak([r[i], r[(i + 1) % 9], m], [0xff5a14, 0xff5a14, 0xffc23c], null, true) },
  geblakerd(g, x, y, z, s, k) { const c = 0x1c1417, h = 80 * s; g.stapel(x, y - 6, z, [[0, 7 * s, c], [h, 2.5 * s, c]], 5); for (let i = 0; i < 4; i++) { const u = h * (0.4 + 0.15 * i), q = k() * 6.28, l = (30 - i * 5) * s; g.balk([x, y + u, z], [x + Math.cos(q) * l, y + u + l * 0.7, z + Math.sin(q) * l], 3 * s, c) } },
  palm(g, x, y, z, s, k) {
    const st = 0x9a7347, h = (75 + k() * 40) * s, q = k() * 6.28, bx = Math.cos(q) * 20 * s, bz = Math.sin(q) * 20 * s; let v = [x, y - 8, z]
    for (let i = 1; i <= 4; i++) { const f = i / 4, w = [x + bx * f * f, y + h * f, z + bz * f * f]; g.balk(v, w, (8 - i) * s, i % 2 ? st : licht(st, 1.15)); v = w }
    for (let i = 0; i < 8; i++) { const r = i / 8 * 6.283 + q, l = 46 * s, c = Math.cos(r), e = Math.sin(r), bl = i % 2 ? 0x3aa853 : 0x2f9148, p = (a, u, o) => g.punt(v[0] + c * a - e * o, v[1] + u, v[2] + e * a + c * o), a0 = p(0, 2 * s, 0), b1 = p(l * 0.5, 12 * s, 8 * s), b2 = p(l * 0.5, 12 * s, -8 * s), t = p(l, -14 * s, 0); g.vlak([a0, b1, b2], bl); g.vlak([b1, t, b2], licht(bl, 0.9)) }
    for (let i = 0; i < 3; i++) g.stapel(v[0] + Math.cos(i * 2.1) * 6 * s, v[1] - 9 * s, v[2] + Math.sin(i * 2.1) * 6 * s, [[0, 2 * s, 0x6b4526], [4 * s, 4.5 * s, 0x6b4526], [8 * s, 0, 0x6b4526]], 5)
  },
  parasol(g, x, y, z, s, k) { const kl = [0xff5f6d, 0xffc53d, 0x3aa0ff, 0xc084fc][Math.floor(k() * 4)]; g.balk([x, y - 4, z], [x, y + 40 * s, z], 2.4 * s, 0xf4f4f4); const r = g.ring(x, y + 32 * s, z, 28 * s, 8), t = g.punt(x, y + 46 * s, z); for (let i = 0; i < 8; i++) g.vlak([r[i], r[(i + 1) % 8], t], i % 2 ? 0xffffff : kl); g.balk([x + 12 * s, y + 3, z - 14 * s], [x + 12 * s, y + 3, z + 18 * s], 6 * s, kl) },
  vuurtoren(g, x, y, z, s) { const l = []; for (let i = 0; i < 6; i++) l.push([i * 42 * s - 10, (34 - i * 3) * s, 0], [i * 42 * s + 31 * s, (31.5 - i * 3) * s, i % 2 ? 0xffffff : 0xe0393e]); g.stapel(x, y, z, l.map((q, i) => [q[0], q[1], q[2] || (Math.floor(i / 2) % 2 ? 0xffffff : 0xe0393e)]), 10); g.stapel(x, y + 241 * s, z, [[0, 24 * s, 0x333344], [6 * s, 24 * s, 0x333344], [7 * s, 13 * s, 0xffe98a, true], [28 * s, 13 * s, 0xffe98a, true], [30 * s, 20 * s, 0xe0393e], [48 * s, 0, 0xe0393e]], 10) },
}
// wat er waar staat: [ding, hoeveel, hoe ver van de rand van de baan (van, tot), schaal (van, tot), extra]
const PLANTEN = {
  woestijn: [['cactus', 110, 40, 420, 0.7, 1.5], ['rots', 80, 30, 500, 0.5, 1.6, 0xb5623a], ['tafelberg', 26, 260, 1100, 0.8, 1.9]],
  ijs: [['den', 150, 40, 560, 0.8, 1.7], ['kristal', 60, 30, 380, 0.7, 1.5], ['ijsberg', 18, 330, 1200, 0.8, 1.6], ['iglo', 9, 40, 200, 0.9, 1.3], ['rots', 40, 30, 420, 0.5, 1.4, 0xbcdcf0]],
  jungle: [['boom', 230, 45, 560, 0.9, 1.9], ['struik', 160, 28, 260, 0.7, 1.5], ['rots', 30, 30, 300, 0.6, 1.5, 0x7a8068]],
  vulkaan: [['basalt', 60, 45, 520, 0.7, 1.7], ['lavapoel', 34, 70, 480, 0.7, 1.8], ['geblakerd', 60, 35, 380, 0.7, 1.4], ['rots', 60, 30, 500, 0.6, 1.7, 0x3a2c2e]],
  strand: [['palm', 170, 40, 900, 0.8, 1.6], ['parasol', 45, 40, 600, 0.8, 1.2], ['rots', 40, 40, 700, 0.5, 1.5, 0xff9a86]],
}
// bijzondere plekken: [ding, x, z, schaal]
const PLEK = {
  woestijn: [['piramide', -1300, 700, 1.25], ['piramide', -1500, -300, 0.8], ['piramide', 1500, 900, 1]],
  ijs: [['ijsberg', -1500, 100, 2.2], ['ijsberg', 1500, 1550, 1.7]],
  jungle: [['tempel', -900, -300, 1.5], ['tempel', 1350, 1350, 1.1], ['tempel', 1450, -1750, 0.9]],
  vulkaan: [],
  strand: [['vuurtoren', -1550, -600, 1.2], ['vuurtoren', 1500, 1350, 1]],
}
function bouwDingen(scene, b, baan, lijn, fijn) {
  const kies = toeval(baan.naam.length * 97 + 13), z = zijkanten(lijn), n = lijn.length, half = baan.half, staat = []
  let g = new Bouw(b.zon)
  const af = () => { if (g.g.faces.length) { scene.add(g.mesh()); g = new Bouw(b.zon) } }
  for (const [ding, x, zz, s] of PLEK[baan.id]) {
    let y = grondHoogte(baan, lijn, x, zz)
    if (baan.id === 'strand') { g.stapel(x, ZEE, zz, [[-30, 190, 0xf7e2ab], [16, 130, 0xf7e2ab], [30, 70, 0x7cc06a]], 11, 0, kies); y = ZEE + 28 }
    DINGEN[ding](g, x, y, zz, s, kies); staat.push([x, zz, 230 * s])
  }
  af()
  for (const [ding, aantal, van, tot, s0, s1, extra] of PLANTEN[baan.id]) {
    const m = Math.round(aantal * (fijn ? 1 : 0.6))
    for (let i = 0, pogingen = 0; i < m && pogingen < m * 9; pogingen++) {
      const q = Math.floor(kies() * n), kant = kies() < 0.5 ? 1 : -1, s = s0 + kies() * (s1 - s0), ruim = { tafelberg: 130, ijsberg: 150, lavapoel: 72, boom: 30 }[ding] || 20
      const o = (half + van + ruim * s + Math.pow(kies(), 1.4) * (tot - van)) * kant, x = lijn[q][0] + z[q][0] * o, zz = lijn[q][2] + z[q][1] * o
      if (bijBaan(lijn, x, zz)[0] < half + van + ruim * s * 0.95) continue   // niet op een ander stuk van de baan
      if (staat.some(p => Math.hypot(p[0] - x, p[1] - zz) < p[2] + 20)) continue
      if (baan.id === 'vulkaan' && VULKANEN.some(v => Math.hypot(x - v[0], zz - v[1]) < v[2])) continue
      const y = grondHoogte(baan, lijn, x, zz)
      if (baan.id === 'strand' && ding !== 'rots' && y < ZEE + 6) continue
      DINGEN[ding](g, x, y, zz, s, kies, extra); i++
      if (ruim > 100) staat.push([x, zz, ruim * s])
    }
    af()
  }
  if (baan.id === 'vulkaan') for (const [x, zz, r, h] of VULKANEN) {   // met lava die eruit loopt
    const v = new Bouw(b.zon), hoeken = 22, ringen = 9, pt = []
    const y0 = 330, straal = f => r * (1 - 0.8 * Math.pow(f, 0.62)), ruw = toeval(9), bobbel = Array.from({ length: hoeken }, () => 0.93 + ruw() * 0.14)
    for (let k = 0; k <= ringen; k++) for (let i = 0; i < hoeken; i++) { const f = k / ringen, a = i / hoeken * 6.2832; pt.push(v.punt(x + Math.cos(a) * straal(f) * bobbel[i], y0 + h * f * (k === ringen ? 0.96 + ruw() * 0.05 : 1), zz + Math.sin(a) * straal(f) * bobbel[i])) }
    for (let k = 0; k < ringen; k++) for (let i = 0; i < hoeken; i++) {
      const j = (i + 1) % hoeken, lava = [2, 7, 8, 13, 18].includes(i) && k >= (i % 3) + 1, a = [pt[k * hoeken + i], pt[k * hoeken + j], pt[(k + 1) * hoeken + j], pt[(k + 1) * hoeken + i]]
      v.vlak(a, lava ? (k > 5 ? 0xffb02e : 0xff5a14) : mengKleur(0x33211f, 0x5a3c3a, ruw()), [x, y0 + h * k / ringen, zz], lava)
    }
    const m = v.punt(x, y0 + h * 0.88, zz); for (let i = 0; i < hoeken; i++) v.vlak([pt[ringen * hoeken + i], pt[ringen * hoeken + (i + 1) % hoeken], m], [0xff6a1a, 0xff6a1a, 0xffe07a], null, true)
    scene.add(v.mesh())
    const rook = new Bouw(b.zon), kr = toeval(3)   // de rookpluim
    for (let i = 0; i < 9; i++) { const f = i / 9, s = 70 + f * 190; rook.stapel(x + f * f * 420 + (kr() - 0.5) * 60, y0 + h + 40 + f * 640, zz + (kr() - 0.5) * 80, [[-s * 0.5, s * 0.5, 0x5a4a4c], [0, s, 0x6a5759], [s * 0.5, s * 0.6, 0x7a6466], [s * 0.75, 0, 0x7a6466]], 8, kr() * 3, kr) }
    scene.add(rook.mesh({ transparent: true, opacity: 0.55, depthWrite: false }))
  }
}
function bouwWater(scene, b) {
  const [d, g] = doek(256, 256), kies = toeval(21)
  g.fillStyle = css(b.water[0]); g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 46; i++) {   // golfjes, die aan alle kanten doorlopen
    const x = kies() * 256, y = kies() * 256, l = 20 + kies() * 50; g.strokeStyle = i % 3 ? css(b.water[1]) : 'rgba(255,255,255,.5)'; g.lineWidth = 2 + kies() * 3
    for (const dx of [0, -256]) for (const dy of [0, -256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 9, x + dx + l, y + dy); g.stroke() }
  }
  const map = textuur(d, true), geo = new THREE.Geometry(), R = 12000, keer = 70
  for (const [x, z] of [[-R, -R], [R, -R], [R, R], [-R, R]]) geo.vertices.push(new THREE.Vector3(x, ZEE, z))
  geo.faces.push(new THREE.Face4(0, 1, 2, 3)); geo.faceVertexUvs[0].push([[0, 0], [keer, 0], [keer, keer], [0, keer]].map(v => new THREE.UV(...v))); geo.computeFaceNormals()
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map })); m.doubleSided = true; m.frustumCulled = false; scene.add(m)
  let t = 0
  return dt => { t += dt; map.offset.x = t * 0.0007 % 1; map.offset.y = Math.sin(t * 0.008) * 0.05 }
}
// sneeuw, zand, vonken of vuurvliegjes: een wolkje puntjes dat met de camera meegaat
function bouwDeeltjes(scene, b, camera) {
  const o = b.deeltje, geo = new THREE.Geometry(), kies = toeval(41), R = 170
  for (let i = 0; i < o.aantal; i++) geo.vertices.push(new THREE.Vector3((kies() * 2 - 1) * R, (kies() * 2 - 1) * R * 0.6, (kies() * 2 - 1) * R))
  const [d, g] = doek(32, 32), v = g.createRadialGradient(16, 16, 0, 16, 16, 16); v.addColorStop(0, '#fff'); v.addColorStop(0.4, 'rgba(255,255,255,.8)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 32, 32)
  const ps = new THREE.ParticleSystem(geo, new THREE.ParticleBasicMaterial({ map: textuur(d), color: o.kleur, size: o.maat, transparent: true, opacity: 0.8, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))
  ps.dynamic = true; ps.frustumCulled = false; scene.add(ps)
  const om = (w, m, r) => { const q = (w - m + r) % (2 * r); return m - r + (q < 0 ? q + 2 * r : q) }   // eruit aan de ene kant = erin aan de andere
  let t = 0
  return dt => {
    t += dt; const c = camera.position
    for (let i = 0; i < geo.vertices.length; i++) { const p = geo.vertices[i]; p.x = om(p.x + (o.waai + Math.sin(t * 0.02 + i) * 0.4) * dt, c.x, R); p.y = om(p.y - o.vallen * dt * (0.7 + i % 5 * 0.12), c.y, R * 0.6); p.z = om(p.z + Math.cos(t * 0.017 + i * 2) * 0.4 * dt, c.z, R)
      if ((p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2 < 1600) p.y += 45   // niet vlak voor je neus: dan is het een grote vlek
    }
    geo.verticesNeedUpdate = true
  }
}

// ——— de baan voor HexGL ———
export function maakBiomBaan(baan) {
  const b = BIOMEN[baan.id], { lijn } = lijnVan(baan.id), kaart = maakKaart(baan, lijn), bewegen = []
  const track = Object.create(bkcore.hexgl.tracks.Cityscape)
  return Object.assign(track, {
    name: baan.id, materials: {}, eigenBaan: baan, biom: b, spawn: { x: lijn[0][0], y: lijn[0][1], z: lijn[0][2] }, spawnRotation: { x: 0, y: 0, z: 0 },
    // van de bestanden van HexGL alleen het schip, de vlam en de meters laden: de stad is hier niet
    kiesBestanden(d) {
      const uit = {}
      for (const [soort, lijst] of Object.entries(d)) uit[soort] = Object.fromEntries(Object.entries(lijst).filter(([k]) => !/^(track\.|bonus\.|skybox\.)/.test(k)))
      return uit
    },
    kaartVan: soort => soort === 'height' ? kaart.hoogte : kaart.botsing,
    bouwBaan(ctx, scene, quality, camera) {
      const fijn = quality > 0
      scene.fog = new THREE.Fog(b.mist, b.mistVan * 0.35, 4300)
      bewegen.length = 0
      bouwGrond(scene, b, baan, lijn, fijn)
      if (b.water) bewegen.push(bouwWater(scene, b))
      bouwDingen(scene, b, baan, lijn, fijn)
      bouwWeg(scene, b, baan, lijn)
      if (b.deeltje && fijn) bewegen.push(bouwDeeltjes(scene, b, camera))
    },
    maakLucht(quality) {
      const t = new THREE.Texture(maakLucht(b, quality > 0 ? 512 : 256), new THREE.CubeRefractionMapping()); t.flipY = false; t.needsUpdate = true
      return t
    },
    beweeg(dt) { for (const f of bewegen) f(dt) },
  })
}
