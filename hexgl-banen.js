// hexgl-banen.js (28 dec 2026, Marcel) - de banen van HexGP 🏁: Neonstad (de baan van HexGL zelf) en vijf brede banen in
// andere landschappen: woestijn, poolnacht, jungle, vulkaan en strand. Zonder scherm (een Node-test loopt alles na);
// hoe ze eruitzien staat in hexgl-biomen.js.
//
//   BANEN                 alle banen, op volgorde: { id, naam, icoon, tekst, half, par, … }
//   baanVan(id)           één baan (onbekend = Neonstad)
//   zetBaan(id)           deze baan rijden: LIJN en LENGTE veranderen mee (wie ze importeert, ziet de nieuwe vanzelf)
//   LIJN, LENGTE          de lijn over de baan van nu: punten op ongeveer 40 van elkaar, [x, y, z, halve breedte]
//   maakLijn(baan)        de lijn van een eigen baan uit zijn punten (een gesloten, gladde lus)
//   maakKaart(baan, lijn) de botsing- en hoogtekaart voor ShipControls (zoals de plaatjes van Neonstad, maar berekend)
//   tempoFactor(id, kl)   hoe lang een ronde duurt tegenover Neonstad: voor eerlijke punten, medailles en Tegen de klok
//
// Een nieuwe baan: punten (van boven gezien, x en z tussen -2700 en 2700; de start is het eerste punt en je rijdt eerst
// recht naar het tweede, met dezelfde x en een grotere z), half (de halve breedte; Neonstad is 40), hoog (heuvels:
// [hoogte, hoe vaak per ronde, verschuiving]), boost (waar de versnellingsstroken liggen, als deel van de ronde) en par.
// tests/hexgl/test-hexgl-banen.mjs kijkt of de bochten ruim genoeg zijn en de baan nergens te dicht langs zichzelf komt.
import { LIJN as STAD_LIJN, LENGTE as STAD_LENGTE } from './hexgl-baan.js?v=1'

export const KAART = 2048, RATIO = 2048 / 6000   // even groot als de kaarten van HexGL: 2048 pixels over 6000 eenheden
export const START_PUNT = 3    // de startpoort staat bij dit punt van de lijn (net vóór de voorste schepen)
export const WEG_ONDER = 9     // zoveel ligt het wegdek onder de lijn (de lijn is de hoogte waarop je schip zweeft)

// par: een ronde met de automaat (die netjes rijdt en remt), in ms: [Rustig, Snel]. Gemeten zoals tests/tools/proef519.py.
export const BANEN = [
  { id: 'stad', naam: 'Neonstad', icoon: '🌃', tekst: 'De eerste baan: smal en bochtig, tussen de torens.', half: 40, par: [74000, 59000] },
  { id: 'woestijn', naam: 'Duinenrit', icoon: '🏜️', tekst: 'Woestijn: brede bochten tussen rode rotsen en cactussen.', half: 88, par: [55800, 41100],
    punten: [[-2450, -1200], [-2450, 0], [-2400, 1300], [-1700, 2350], [-700, 2250], [-350, 1300], [-700, 350], [-450, -450], [350, -500], [750, 300], [700, 1400], [1200, 2350], [2200, 2250], [2550, 1200], [2300, 200], [1900, -650], [2400, -1500], [2000, -2400], [900, -2350], [0, -1750], [-900, -1900], [-1700, -2500], [-2400, -2150]],
    hoog: [[110, 2, 0.3], [40, 7, 1.1]], boost: [0.09, 0.33, 0.58, 0.83] },
  { id: 'ijs', naam: 'Poolnacht', icoon: '❄️', tekst: 'Sneeuw en ijs onder het noorderlicht, met lange snelle stukken.', half: 92, par: [55700, 41000],
    punten: [[-2500, -800], [-2500, 700], [-2350, 1900], [-1400, 2450], [0, 2350], [1400, 2450], [2400, 2050], [2400, 1050], [1500, 650], [300, 750], [-650, 550], [-750, -350], [200, -650], [1400, -500], [2350, -750], [2450, -1850], [1500, -2400], [200, -2200], [-1100, -2400], [-2200, -2000]],
    hoog: [[90, 3, 2.0], [26, 8, 0.4]], boost: [0.05, 0.3, 0.55, 0.8] },
  { id: 'jungle', naam: 'Junglepad', icoon: '🌴', tekst: 'Diep in het oerwoud: slingerend, met heuvels en een oude tempel.', half: 82, par: [52600, 38700],
    punten: [[-2500, -300], [-2500, 700], [-2250, 1700], [-1400, 1850], [-950, 950], [-300, 600], [350, 1200], [300, 2150], [1200, 2550], [2200, 2100], [2300, 1050], [1500, 550], [550, 150], [450, -650], [1300, -900], [2200, -1050], [2450, -1950], [1500, -2500], [550, -2050], [-300, -1350], [-1050, -1850], [-1900, -2150], [-2450, -1350]],
    hoog: [[120, 3, 1.0], [44, 8, 0.2]], boost: [0.06, 0.27, 0.52, 0.76] },
  { id: 'vulkaan', naam: 'Vuurkrater', icoon: '🌋', tekst: 'Rond een vulkaan: langs lava omhoog en hard weer naar beneden.', half: 86, par: [54400, 40000],
    punten: [[-2500, -600], [-2500, 700], [-1900, 1900], [-700, 2500], [700, 2450], [1900, 1850], [2500, 700], [2450, -700], [1950, -1650], [1150, -1500], [1000, -500], [1150, 400], [600, 1150], [-400, 1200], [-1150, 550], [-1150, -400], [-500, -1150], [-250, -1950], [-1000, -2550], [-2100, -1950]],
    hoog: [[330, 1, 0.2], [60, 5, 0.9]], boost: [0.08, 0.35, 0.6, 0.85] },
  { id: 'strand', naam: 'Koraalbaai', icoon: '🏝️', tekst: 'Over het water langs palmeilanden. De breedste baan, fijn om te beginnen.', half: 96, par: [57500, 42300],
    punten: [[-2350, -900], [-2350, 300], [-1850, 1250], [-1950, 2250], [-850, 2550], [150, 2050], [1150, 2300], [2200, 2250], [2550, 1250], [1950, 450], [900, 400], [0, 700], [-850, 300], [-750, -600], [200, -800], [1200, -600], [2200, -700], [2600, -1600], [1900, -2450], [700, -2250], [-500, -2000], [-1500, -2450], [-2250, -1950]],
    hoog: [[30, 3, 0.5], [16, 8, 1.4]], boost: [0.07, 0.31, 0.56, 0.81] },
]
export const baanVan = id => BANEN.find(b => b.id === id) || BANEN[0]
export const leesBaan = id => baanVan(id).id

export let LIJN = STAD_LIJN, LENGTE = STAD_LENGTE, BAAN = BANEN[0]
const lijnen = new Map([['stad', { lijn: STAD_LIJN, lengte: STAD_LENGTE }]])
export function lijnVan(id) {
  const b = baanVan(id)
  if (!lijnen.has(b.id)) lijnen.set(b.id, maakLijn(b))
  return lijnen.get(b.id)
}
export function zetBaan(id) {
  BAAN = baanVan(id)
  const l = lijnVan(BAAN.id)
  LIJN = l.lijn; LENGTE = l.lengte
  return BAAN
}
export const tempoFactor = (id, klasse) => { const k = klasse === 1 ? 1 : 0; return baanVan(id).par[k] / BANEN[0].par[k] }

// een punt op een gladde kromme door b en c (Catmull-Rom)
const krom = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
const glad = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }

export function maakLijn(baan, afstand = 40) {
  const P = baan.punten, m = P.length
  let p = []
  for (let i = 0; i < m; i++) for (let k = 0; k < 40; k++) {
    const q = [-1, 0, 1, 2].map(j => P[(i + j + m) % m])
    p.push([0, 1].map(as => krom(q[0][as], q[1][as], q[2][as], q[3][as], k / 40)))
  }
  const verdeel = (p, n) => {   // op gelijke afstand (rondom)
    const cum = [0]
    for (let i = 0; i < p.length; i++) { const b = p[(i + 1) % p.length]; cum.push(cum[i] + Math.hypot(b[0] - p[i][0], b[1] - p[i][1])) }
    const totaal = cum[p.length], uit = []
    n = n || Math.floor(totaal / afstand)
    for (let i = 0, k = 0; i < n; i++) {
      const d = i * totaal / n
      while (cum[k + 1] < d) k++
      const a = p[k], b = p[(k + 1) % p.length], t = (d - cum[k]) / (cum[k + 1] - cum[k] || 1)
      uit.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
    return [uit, totaal]
  }
  // rondere bochten: een paar keer een punt tussen zijn buren schuiven
  p = verdeel(p)[0]
  for (let r = 0; r < 110; r++) p = p.map((b, i) => { const a = p[(i - 1 + p.length) % p.length], c = p[(i + 1) % p.length]; return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4] })
  const [q, totaal] = verdeel(p), n = q.length
  // draaien, zodat je bij de start recht naar +z kijkt (zo zet HexGL de schepen neer)
  const hoek = Math.atan2(q[1][0] - q[n - 1][0], q[1][1] - q[n - 1][1]), c = Math.cos(hoek), s = Math.sin(hoek)
  const lijn = q.map(([x, z], i) => {
    const f = i / n, rand = glad((Math.min(i, n - i) - 14) / 40)   // vlak bij de start
    let y = 400
    for (const [h, keer, bij] of baan.hoog) y += rand * h * (1 - Math.cos(2 * Math.PI * keer * f + bij)) / 2
    return [x * c - z * s, y, x * s + z * c, baan.half].map(v => Math.round(v * 10) / 10)
  })
  return { lijn, lengte: Math.round(totaal * 10) / 10 }
}

// de punten van de lijn waar een versnellingsstrook ligt, en aan welke kant (om en om links, rechts en midden)
export function boostPlekken(baan, n) { return (baan.boost || []).map((f, i) => ({ index: Math.round(f * n), baan: [-0.42, 0.42, 0][i % 3] * baan.half, lang: 70, breed: 17 })) }

// De kaart: per pixel hoe hoog de baan is en of je erop mag. Zelfde kleuren als de plaatjes van HexGL: rood 255 = baan,
// minder = de rand; blauw 0, 1, 2 = een checkpoint; groen en blauw 0 = een versnellingsstrook. De rand loopt langzaam af
// (over RAND eenheden): dan weet je schip altijd naar welke kant het terug moet, ook als je er recht in vliegt.
export const RAND = 90
export function maakKaart(baan, lijn) {
  const W = KAART, n = lijn.length, r = baan.half + RAND + 20
  const ver = new Float32Array(W * W).fill(1e9), hoog = new Float32Array(W * W).fill(16777215), soort = new Uint8Array(W * W)
  const px = v => W / 2 + v * RATIO
  for (let i = 0; i < n; i++) {
    const a = lijn[i], b = lijn[(i + 1) % n], dx = b[0] - a[0], dz = b[2] - a[2], L2 = dx * dx + dz * dz
    const x0 = Math.max(0, Math.floor(px(Math.min(a[0], b[0]) - r))), x1 = Math.min(W - 1, Math.ceil(px(Math.max(a[0], b[0]) + r)))
    const z0 = Math.max(0, Math.floor(px(Math.min(a[2], b[2]) - r))), z1 = Math.min(W - 1, Math.ceil(px(Math.max(a[2], b[2]) + r)))
    for (let pz = z0; pz <= z1; pz++) for (let pix = x0; pix <= x1; pix++) {
      const x = (pix - W / 2) / RATIO - a[0], z = (pz - W / 2) / RATIO - a[2]
      const t = Math.max(0, Math.min(1, (x * dx + z * dz) / L2)), ex = x - dx * t, ez = z - dz * t, d = Math.sqrt(ex * ex + ez * ez), k = pz * W + pix
      if (d < ver[k]) { ver[k] = d; if (d < r) hoog[k] = (a[1] + (b[1] - a[1]) * t - 4) * 10 }   // (-4 en ×10: heightBias en heightScale van HexGL)
    }
  }
  // stroken dwars over de baan (checkpoints) en op de baan (versnelling): soort 1, 2, 3 = checkpoint 0, 1, 2; 4 = versnelling
  const vlak = (i, opzij, lang, breed, s) => {
    const p = lijn[i % n], q = lijn[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[2] - p[2]), vx = (q[0] - p[0]) / l, vz = (q[2] - p[2]) / l
    const mx = p[0] + vz * opzij, mz = p[2] - vx * opzij, R = Math.hypot(lang, breed)
    for (let pz = Math.floor(px(mz - R)); pz <= px(mz + R); pz++) for (let pix = Math.floor(px(mx - R)); pix <= px(mx + R); pix++) {
      const x = (pix - W / 2) / RATIO - mx, z = (pz - W / 2) / RATIO - mz, k = pz * W + pix
      if (Math.abs(x * vx + z * vz) <= lang / 2 && Math.abs(x * vz - z * vx) <= breed && ver[k] <= baan.half) soort[k] = s
    }
  }
  for (let c = 0; c < 3; c++) vlak(START_PUNT + Math.round(c * n / 3), 0, 70, baan.half + 4, c + 1)
  for (const b of boostPlekken(baan, n)) vlak(b.index, b.baan, b.lang, b.breed, 4)

  const pixels = { width: W, height: W }, binnen = (x, z) => x >= 0 && z >= 0 && x < W && z < W
  const rood = (x, z) => { x = Math.round(x); z = Math.round(z); if (!binnen(x, z)) return 0; const d = ver[z * W + x] - baan.half; return d <= 0 ? 255 : d >= RAND ? 0 : Math.round(250 * (1 - d / RAND)) }
  const botsing = {
    loaded: true, pixels,
    getPixel(x, z) {
      const r = rood(x, z)
      if (r < 255) return { r, g: r, b: r, a: 255 }
      const s = soort[Math.round(z) * W + Math.round(x)]
      return s === 4 ? { r, g: 0, b: 0, a: 255 } : { r, g: 255, b: s ? s - 1 : 255, a: 255 }
    },
    getPixelBilinear(x, z) { return this.getPixel(x, z) },
    // (ShipControls) een schip dat door de rand schiet, meteen terug tot op de rand: zo val je nooit van de baan
    duwTerug(p) {
      const x = Math.round(px(p.x)), z = Math.round(px(p.z)), hier = binnen(x, z) ? ver[z * W + x] : 0, over = hier - baan.half - 4
      if (!(over > 0) || hier > r) return
      const w = (a, b) => binnen(a, b) ? ver[b * W + a] : hier, gx = w(x + 3, z) - w(x - 3, z), gz = w(x, z + 3) - w(x, z - 3), l = Math.hypot(gx, gz)
      if (l > 0 && l < 1e6) { p.x -= gx / l * over; p.z -= gz / l * over }
    },
  }
  const waarde = (x, z) => binnen(x, z) ? hoog[z * W + x] : 16777215
  const hoogte = {
    loaded: true, pixels,
    getPixel() { return { r: 0, g: 0, b: 0, a: 255 } },   // (HexGL vraagt hem op, maar gebruikt hem niet)
    getPixelFBilinear(fx, fz) {
      const x = Math.floor(fx), z = Math.floor(fz), a = fx - x, b = fz - z
      const h = [waarde(x, z), waarde(x + 1, z), waarde(x, z + 1), waarde(x + 1, z + 1)]
      if (h.some(v => v > 160000)) return Math.min(...h)
      return (h[0] * (1 - a) + h[1] * a) * (1 - b) + (h[2] * (1 - a) + h[3] * a) * b
    },
  }
  return { botsing, hoogte }
}
