// hexgl-biomen.js (28 dec 2026, Marcel) - hoe de brede banen van HexGP 🏁 eruitzien: het wegdek, de randen, het landschap,
// de lucht en wat er in de lucht zweeft. De vorm van de banen staat in hexgl-banen.js. Alles wordt hier getekend en
// gebouwd (geen 3D-bestanden; wel "huiden": naadloze plaatjes uit Marcels eigen ontwerpen, zie HUIDEN) en is licht voor de telefoon: MeshBasicMaterial (het soort dat ook
// op de iPhone goed gaat), het zonlicht zit al in de kleuren, en al het landschap is samen maar een paar vormen.
//
//   maakBiomBaan(baan)   een baan voor HexGL: bkcore.hexgl.tracks[baan.id] = maakBiomBaan(baan), en dan new HexGL({ track })
//                        Hij doet het schip, de camera en de race zoals Neonstad (Cityscape.js) en vervangt de rest.
//   Bouw                 vormen bouwen met een kleur per vlak (ook voor hexgl-blikvangers.js: de grote blikvangers en de trucs)
//   BIOMEN               per landschap de kleuren, de lucht, de mist en wat er staat
import { RECLAME, borden, kiesPlekken, bouwBorden } from './hexgl-reclame.js?v=1'
import { HOLO, holoPlekken, bouwHolo } from './hexgl-hologram.js?v=1'
import { bouwVormen } from './hexgl-vormen.js?v=1'
import { START_PUNT, WEG_ONDER, KLOK, gatVan, gatenVan, vormenVan, boostPlekken, baanVan, lijnVan, maakKaart } from './hexgl-banen.js?v=1'
import { bouwBlikvangers } from './hexgl-blikvangers.js?v=1'

export const BIOMEN = {
  woestijn: { lucht: ['#8a5a62', '#d08f70', '#f3cfa0'], mist: 0xe9bd92, mistVan: 1500, zon: [0.55, 0.6, -0.55], zonKleur: '#fff6d8', bergen: ['#d9a873', '#c58a5c'],
    grond: [0xffd9b0, 0xf2bd90, 0xe0a070], huid: { grond: 'zand', extra: ['rots', 'metaal'] }, wolk: { kleur: '#ffe9cf', sterk: 0.55, maat: 1.5 }, weg: ['#5f5a59', '#77706c', '#4ff5e6'], neon: 0x2ff0e0, rand: [0x2fd8cc, 0x4a3f3c], steen: 0x76706c, planeet: { op: [0.42, 0.34, 0.84], straal: 0.42, kleur: '#d9a487', ring: '#f3d9b8' }, deeltje: { kleur: 0xffe2b0, maat: 5, vallen: -0.05, waai: 1.6, aantal: 90 } },
  ijs: { lucht: ['#050b24', '#12305c', '#4f8fb5'], mist: 0x3f7196, mistVan: 1300, zon: [-0.4, 0.75, 0.5], zonKleur: '#e8f6ff', maan: true, sterren: 260, noorderlicht: true, bergen: ['#3b6587', '#2b4c6e'],
    grond: [0xe9f5ff, 0xc3def0, 0x9fc6e2], huid: { grond: 'sneeuw', extra: ['ijs', 'schip'] }, weg: ['#3a424d', '#515b68', '#ffc25a'], neon: 0xffb038, rand: [0xffb038, 0x31465c], steen: 0x4a4f58, deeltje: { kleur: 0xffffff, maat: 7, vallen: 0.9, waai: 0.5, aantal: 170 } },
  jungle: { lucht: ['#5fa08c', '#a9cfa9', '#e6efc4'], mist: 0xa9cba0, mistVan: 1000, zon: [0.35, 0.8, 0.45], zonKleur: '#fffbe0', bergen: ['#7fb08a', '#5c9069'],
    grond: [0x4e9a45, 0x3a7f3a, 0x6aa84a], huid: { grond: 'gras', extra: ['tempel', 'schors', 'poort'] }, wolk: { kleur: '#f4f6dc', sterk: 0.6, maat: 1.2 }, weg: ['#7a705c', '#948871', '#fff3d0'], neon: 0xffd23c, rand: [0xffd23c, 0x3b3426], steen: 0x857c68, deeltje: { kleur: 0xf6ffb0, maat: 6, vallen: -0.08, waai: 0.4, aantal: 80 } },
  vulkaan: { lucht: ['#12060a', '#3c0f12', '#c2401c'], mist: 0x5a1c14, mistVan: 1200, zon: [0.1, 0.8, -0.2], zonKleur: '#ff9a4a', gloed: true, sterren: 60, bergen: ['#451714', '#2a0d0f'],
    grond: [0xffffff, 0xd8c4c4, 0xffd8c8], huid: { grond: 'vuurrots', extra: ['basalt', 'lava', 'fontein', 'vuurring'] }, wolk: { kleur: '#a8281a', sterk: 0.75, maat: 1.7, donker: '#1c0608' }, weg: ['#37383f', '#4b4d56', '#7ff0ff'], neon: 0x5fe8ff, rand: [0x5fe8ff, 0x26232a], steen: 0x3c3d45, deeltje: { kleur: 0xff8a2a, maat: 7, vallen: -0.9, waai: 0.7, aantal: 150 } },
  strand: { lucht: ['#1c82d8', '#6cc8f2', '#d9f5f7'], mist: 0xbfeaf2, mistVan: 1700, zon: [-0.5, 0.65, 0.5], zonKleur: '#ffffff', bergen: ['#9fd3d6', '#82bfc4'],
    grond: [0xf7e2ab, 0xefd08c, 0x7cc06a], huid: { grond: 'strandzand', extra: ['gras', 'zee', 'koraal', 'onderwater'] }, wolk: { kleur: '#ffffff', sterk: 0.95, maat: 1.1 }, weg: ['#6f7678', '#868e90', '#ff6cc4'], neon: 0xff4fb0, rand: [0xff4fb0, 0xf2f6fa], steen: 0xb9bfc2, water: [0x22b8c9, 0x159cbb], deeltje: null },
  maan: { lucht: ['#020307', '#04060d', '#0a0e18'], mist: 0x1b1e25, mistVan: 2600, zon: [0.62, 0.42, -0.45], zonKleur: '#ffffff', sterren: 620, bergen: ['#4a4d53', '#33363c'],
    huid: { grond: 'maangrond', kloof: 'maanrots', extra: ['maanrots', 'aarde', 'dok=maanwand'] }, wolk: { kleur: '#3b3350', sterk: 0.5, maat: 1.3 }, grond: [0xffffff, 0xd8dade, 0xf0f2f6], weg: ['#6d7177', '#8b9097', '#9fe4ff'], neon: 0x4fc8ff, steen: 0xa9aeb4, rand: [0x4fc8ff, 0x5c6168], deeltje: null },
  mars: { lucht: ['#9c6552', '#cf9270', '#efc79e'], mist: 0xd99f78, mistVan: 1700, zon: [-0.5, 0.6, 0.5], zonKleur: '#fff2d8', bergen: ['#b56f4c', '#96553a'], manen: [{ op: [0.5, 0.42, 0.75], straal: 0.075, kleur: '#f3dcc2' }, { op: [0.72, 0.33, 0.5], straal: 0.03, kleur: '#e8cdb2' }],
    huid: { grond: 'marsgrond', extra: ['marsrots', 'dok=marswand'] }, wolk: { kleur: '#f6d3ae', sterk: 0.45, maat: 1.7 }, grond: [0xffffff, 0xffe0c8, 0xffd0b0], weg: ['#5d5652', '#756c66', '#ffb27a'], neon: 0xff8a3c, steen: 0x6a625e, rand: [0xff8a3c, 0x4a4340], deeltje: { kleur: 0xffc9a0, maat: 5, vallen: -0.05, waai: 1.3, aantal: 90 } },
  station: { lucht: ['#02030a', '#050918', '#0b1328'], mist: 0x27323f, mistVan: 900, zon: [0.3, 0.85, 0.35], zonKleur: '#dfeaff', sterren: 620, bergen: ['#0b1328', '#0b1328'], binnen: true, kleurtjes: ['#5fe0ff', '#ffc23c', '#e87cff'],
    huid: { grond: null, extra: ['dok', 'plafond', 'publiek', 'aarde'] }, wolk: { kleur: '#4a3a66', sterk: 0.5, maat: 1.3 }, grond: [0x3a424c], weg: ['#4d5157', '#666b72', '#bff0ff'], neon: 0x5fe0ff, steen: 0x7d8288, rand: [0x5fe0ff, 0x4a5058], deeltje: null },
}

// De huiden (29 dec 2026, Marcel): naadloze plaatjes die hij zelf maakte (vendor/hexgl/textures.banen/, tests/gen/hexgp_texturen.py).
// Per huid hoeveel meter één herhaling is; null = een los plaatje (vuur, de tempelpoort, de zee onder water). Elke baan heeft ook
// een eigen wegdek: weg-<baan>. In BIOMEN betekent 'dok=maanwand': wat hier 'dok' heet, krijgt het plaatje maanwand.
export const HUIDEN = { rots: 280, zand: 420, metaal: 130, ijs: 280, sneeuw: 420, schip: 200, gras: 240, tempel: 170, schors: 130, vuurrots: 430, basalt: 260, lava: 300, koraal: 130, zee: 460, strandzand: 380, fontein: null, vuurring: null, poort: null, onderwater: null, maangrond: 680, maanrots: 240, maanwand: 130, marsgrond: 460, marsrots: 280, marswand: 160, dok: 240, plafond: 240, publiek: 120, gebouw: 260, stadmetaal: 90, stadsdak: 200, aarde: null }
export const huidPad = naam => 'textures.banen/' + naam + '.webp?v=1'
const huidLijst = (id, h) => [h.grond, ...h.extra, 'weg=weg-' + id, RECLAME[id] && 'reclame=reclame-' + id, HOLO[id] && 'holo=holo-' + id].filter(Boolean).map(k => { const [plek, plaatje = plek] = k.split('='); return [plek, plaatje] })
const STAD_HUID = { extra: ['gebouw', 'stadmetaal', 'stadsdak'] }
let maat = {}   // naam -> hoeveel meter één herhaling is, van de baan die nu gebouwd wordt
function laadHuiden(lib, lijst) {
  huid = {}; maat = {}
  for (const [plek, plaatje] of lijst) { const t = lib.get('textures', 'huid.' + plek); if (t && t.image) { if (HUIDEN[plaatje] || plek === 'onderwater') t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; huid[plek] = t; maat[plek] = HUIDEN[plaatje] } }
}
let huid = {}   // naam -> THREE.Texture, van de baan die nu gebouwd wordt
export const huidVan = naam => huid[naam] || null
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
export class Bouw {
  // huid: de naam uit HUIDEN; dan is de kleur per vlak alleen nog een zweem over het plaatje
  constructor(zon, naam = null) { this.g = new THREE.Geometry(); this.huid = naam && huid[naam] ? naam : null; this.sub = {}; const l = Math.hypot(...zon); this.zon = zon.map(v => v / l); this.kleuren = new Map() }
  kleur(h) { h = Math.round(h); if (!this.kleuren.has(h)) this.kleuren.set(h, new THREE.Color(h)); return this.kleuren.get(h) }
  // een deel van dezelfde vorm met een andere huid ('' = zonder)
  met(naam) { if (naam === (this.huid || '') || (naam && !huid[naam])) return this; if (!this.sub[naam]) { this.sub[naam] = new Bouw(this.zon, naam || null) } return this.sub[naam] }
  glas(sterkte = 0.28) { if (!this.sub.glas) { this.sub.glas = new Bouw(this.zon); this.sub.glas.eigen = { transparent: true, opacity: sterkte, depthWrite: false } } return this.sub.glas }   // doorzichtig
  leeg() { return !this.g.faces.length && Object.values(this.sub).every(b => b.leeg()) }
  alle(doe) { for (const v of this.g.vertices) doe(v); for (const b of Object.values(this.sub)) b.alle(doe) }
  punt(x, y, z) { return this.g.vertices.push(new THREE.Vector3(x, y, z)) - 1 }
  // midden: een punt binnen in de vorm, zodat we weten wat de buitenkant is; schijn: geeft zelf licht
  vlak(idx, kleur, midden, schijn) {
    if (schijn && this.huid && this.huid !== 'lava') { const l = this.met(''); return l.vlak(idx.map(i => { const v = this.g.vertices[i]; return l.punt(v.x, v.y, v.z) }), kleur, midden, true) }   // wat licht geeft, heeft geen huid
    const [a, b, c] = idx.map(i => this.g.vertices[i])
    let nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z), nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
    const l = Math.hypot(nx, ny, nz) || 1
    if (midden ? nx * (a.x - midden[0]) + ny * (a.y - midden[1]) + nz * (a.z - midden[2]) < 0 : ny < 0) { nx = -nx; ny = -ny; nz = -nz }
    const zon = Math.max(0, (nx * this.zon[0] + ny * this.zon[1] + nz * this.zon[2]) / l), f = schijn ? 1 : this.huid ? 0.6 + 0.5 * zon + 0.08 * ny / l : 0.52 + 0.55 * zon + 0.08 * ny / l
    if (this.huid) { const zweem = h => { const q = rgb(h), m = Math.max(...q, 1); return q.reduce((t, v) => t * 256 + Math.round(255 * (0.55 + 0.45 * v / m)), 0) }; kleur = Array.isArray(kleur) ? kleur.map(zweem) : zweem(kleur) }
    const k = Array.isArray(kleur) ? kleur.map(h => this.kleur(licht(h, f))) : idx.map(() => this.kleur(licht(kleur, f)))
    const v = idx.length === 4 ? new THREE.Face4(...idx) : new THREE.Face3(...idx)
    v.vertexColors = k; this.g.faces.push(v)
    if (this.huid) {   // het plaatje erop leggen vanaf de kant waar het vlak naar kijkt
      const S = maat[this.huid], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), plat = ay > ax * 1.3 && ay > az * 1.3
      this.g.faceVertexUvs[0].push(idx.map(i => { const p = this.g.vertices[i]; return plat ? new THREE.UV(p.x / S, p.z / S) : new THREE.UV((ax > az ? p.z : p.x) / S, p.y / S) }))
    }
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
  // een buis langs punten: stralen = één getal of een per punt; ref staat overal ongeveer haaks op de richting
  buis(punten, stralen, n, kleur, ref, schijn, ruw = null) {
    const straal = i => Array.isArray(stralen) ? stralen[i] : stralen, m = punten.length; let vorig = null
    const kruis = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], een = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l) }
    for (let i = 0; i < m; i++) {
      const p = punten[i], a = punten[Math.max(0, i - 1)], b = punten[Math.min(m - 1, i + 1)], t = een(b.map((v, k) => v - a[k])), s = een(kruis(ref, t)), o = kruis(t, s), nu = []
      for (let k = 0; k < n; k++) { const h = k / n * Math.PI * 2, r = straal(i) * (ruw ? 0.85 + ruw() * 0.3 : 1); nu.push(this.punt(...p.map((v, q) => v + (s[q] * Math.cos(h) + o[q] * Math.sin(h)) * r))) }
      const kl = typeof kleur === 'function' ? kleur(i) : kleur
      if (vorig) for (let k = 0; k < n; k++) { const j = (k + 1) % n; this.vlak([vorig[k], vorig[j], nu[j], nu[k]], kl, punten[i].map((v, q) => (v + punten[i - 1][q]) / 2), schijn) }
      if (!i || i === m - 1) { const c = this.punt(...p); for (let k = 0; k < n; k++) this.vlak([nu[k], nu[(k + 1) % n], c], kl, i ? punten[i - 1] : punten[1], schijn) }
      vorig = nu
    }
  }
  // een blok: midden onder c, zijrichting s ([x, z]), maten opzij, omhoog, vooruit
  blok(c, s, ms, mh, mv, kleur, schijn, smal = 1) {
    const p = []; for (const [h, f] of [[0, 1], [mh, smal]]) for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) p.push(this.punt(c[0] + (s[0] * i * ms - s[1] * j * mv) * f / 2, c[1] + h, c[2] + (s[1] * i * ms + s[0] * j * mv) * f / 2))
    const m = [c[0], c[1] + mh / 2, c[2]]
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.vlak([p[i], p[j], p[j + 4], p[i + 4]], kleur, m, schijn) }
    this.vlak([p[4], p[5], p[6], p[7]], kleur, m, schijn)
  }
  mesh(opties = {}) {
    this.g.computeFaceNormals(); this.g.computeBoundingSphere()
    for (const k of Object.keys(opties)) if (opties[k] === undefined) delete opties[k]
    const m = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ vertexColors: THREE.VertexColors, ...(this.huid ? { map: huid[this.huid] } : {}), ...opties }))
    m.doubleSided = true
    for (const b of Object.values(this.sub)) if (!b.leeg()) m.add(b.mesh({ ...opties, ...(b.eigen || {}) }))
    return m
  }
}

// ——— de lucht: zes vlakken om je heen, die op elkaar aansluiten ———
const RT = 64, ruisTafel = (() => { const k = toeval(123), t = new Float32Array(RT * RT); for (let i = 0; i < t.length; i++) t[i] = k(); return t })()
function vlakRuis(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, e = y - j, u = f * f * (3 - 2 * f), v = e * e * (3 - 2 * e), g = (a, b) => ruisTafel[(b & RT - 1) * RT + (a & RT - 1)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v }
const nevelRuis = (x, y) => vlakRuis(x, y) * 0.5 + vlakRuis(x * 2.1 + 7, y * 2.1) * 0.27 + vlakRuis(x * 4.3, y * 4.3 + 3) * 0.15 + vlakRuis(x * 9.1, y * 9.1) * 0.08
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
        if (b.wolk) {   // geschilderde wolken, in een paar tinten
          const o = b.wolk, q = o.maat / (h + 0.16), n = nevelRuis(r[0] / l * q + 9, r[2] / l * q * 1.6 + 5), s = Math.min(1, h * 9) * o.sterk
          const dek = glad((n - 0.5) / 0.16), top = glad((n - 0.6) / 0.12), wk = rgb(getal(o.kleur))
          if (o.donker) { const dk = rgb(getal(o.donker)), z = glad((0.5 - n) / 0.2) * s; c = c.map((v, k) => v + (dk[k] - v) * z) }
          c = c.map((v, k) => v + (wk[k] * (0.82 + 0.18 * top) - v) * dek * (0.6 + 0.4 * top) * s)
        }
        for (const o of b.manen || []) {
          const ml = Math.hypot(...o.op), v = Math.hypot(r[0] / l - o.op[0] / ml, r[1] / l - o.op[1] / ml, r[2] / l - o.op[2] / ml) / o.straal
          if (v < 1) { const mk = rgb(getal(o.kleur)), w = Math.min(1, (1 - v) * 14) * 0.8, li = 0.86 + 0.14 * nevelRuis(r[0] / l / o.straal * 1.5, r[1] / l / o.straal * 1.5) * 2; c = c.map((q, k) => q + (Math.min(255, mk[k] * li) - q) * w) }
        }
        if (b.planeet) {   // een grote planeet met een ring, half in de nevel
          const o = b.planeet, q = o.op, ql = Math.hypot(...q), n = q.map(v => v / ql), sl = Math.hypot(n[0], n[2]), zij = [n[2] / sl, 0, -n[0] / sl], om = [-n[1] * n[0] / sl, sl, -n[1] * n[2] / sl]
          const diep = (r[0] * n[0] + r[1] * n[1] + r[2] * n[2]) / l
          if (diep > 0.4) {
            const u = (r[0] * zij[0] + r[2] * zij[2]) / l / diep / o.straal, w = (r[0] * om[0] + r[1] * om[1] + r[2] * om[2]) / l / diep / o.straal, af = u * u + w * w, kl = rgb(getal(o.kleur)), rk = rgb(getal(o.ring))
            const ru = u * 0.94 + w * 0.34, rw = (w * 0.94 - u * 0.34) * 5, rr = Math.sqrt(ru * ru + rw * rw), inRing = rr > 1.3 && rr < 2.1 && !(rr > 1.66 && rr < 1.73)
            if (af < 1) { const licht = 0.55 + 0.45 * Math.max(0, 0.7 * u + 0.5 * w + 0.3 * Math.sqrt(1 - af)), band = 1 + 0.1 * Math.sin(rw * 2.2 + u), f = 0.72 * Math.min(1, (1 - af) * 30); c = c.map((v, k) => v + (Math.min(255, kl[k] * (licht + 0.25) * band) - v) * f) }
            if (inRing && (af > 1 || rw < 0)) c = c.map((v, k) => v + (rk[k] - v) * 0.6)
          }
        }
        const cz = (r[0] * zon[0] + r[1] * zon[1] + r[2] * zon[2]) / l
        if (!b.gloed) { const schijf = glad((cz - (b.maan ? 0.9985 : 0.9972)) / 0.0006), krans = Math.pow(Math.max(0, cz), b.maan ? 260 : 60) * (b.maan ? 0.35 : 0.5); c = c.map((v, q) => v + (zk[q] - v) * Math.min(1, schijf + krans)) }
        // bergen aan de horizon, in twee lagen
        if (!b.binnen) for (const [laag, hg] of [[0, 0.15], [1, 0.085]]) { const top = hg * (0.75 + 0.55 * ruis(hoek) * (laag ? 0 : 1) + (laag ? 0.55 * (Math.sin(hoek * 5 + 2) * 0.6 + Math.sin(hoek * 13) * 0.4) : 0)); if (h < top) { const m = glad(1 - h / 0.09) * 0.7; c = berg[laag].map((v, q) => v + (mist[q] - v) * m) } }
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
function wegDoek(b, soort, M = 1024) {   // naar Marcels ontwerpen: grote zeshoekige platen, en streepjes licht langs de kant
  const [d, g] = doek(M, M), kies = toeval(5), [donker, lichter, streep] = b.weg, neon = css(b.neon), e = M / 1024
  g.scale(e, e); g.fillStyle = donker; g.fillRect(0, 0, 1024, 1024)
  if (huid.weg) for (let i = 0; i < 9; i++) g.drawImage(huid.weg.image, i % 3 * 1024 / 3, Math.floor(i / 3) * 1024 / 3, 1024 / 3 + 1, 1024 / 3 + 1)   // Marcels eigen wegdek; de lijnen komen erop
  const RH = 1024 / 11, R = RH / Math.sqrt(3), zes = (x, y, r) => { g.beginPath(); for (let i = 0; i <= 6; i++) { const h = i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(h) * r, y + Math.sin(h) * r) } }
  if (!huid.weg) for (let k = 0; k * R * 1.5 < 1024 + R; k++) {
    const x = 512 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * R * 1.5, kol = Math.ceil(k / 2) % 2
    for (let j = -1; j <= 11; j++) {
      const y = j * RH + (kol ? RH / 2 : 0), t = toeval((k + 1) * 131 + ((j + 11) % 11) * 17)()   // boven en onder gelijk
      zes(x, y, R - 1); g.globalAlpha = 0.15 + t * 0.4; g.fillStyle = t < 0.25 ? '#000' : lichter; g.fill()
      g.globalAlpha = 0.38; g.strokeStyle = '#000'; g.lineWidth = 3.4; g.stroke(); zes(x, y + 2.5, R - 5); g.globalAlpha = 0.14; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke()
    }
  }
  g.globalAlpha = 1
  if (!huid.weg) for (let i = 0; i < 260; i++) { const x = kies() * 1024, l = 30 + kies() * 170, y = kies() * (1024 - l); g.fillStyle = kies() < 0.55 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.05)'; g.fillRect(x, y, 1 + kies() * 5, l) }   // slijtage in de rijrichting
  for (const x of [330, 694]) { const v = g.createLinearGradient(x - 60, 0, x + 60, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.5, 'rgba(0,0,0,.2)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(x - 60, 0, 120, 1024) }
  if (!huid.weg) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 506, 1024, 9); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 515, 1024, 3) }   // een naad tussen twee platen
  const [q, w, z] = rgb(typeof b.grond[0] === 'number' ? b.grond[0] : getal(b.grond[0]))
  if (soort !== 'vulkaan' && soort !== 'strand' && soort !== 'station') for (const [x, r] of [[0, 1], [1024, -1]]) { const v = g.createLinearGradient(x, 0, x + 110 * r, 0); v.addColorStop(0, `rgba(${q},${w},${z},.4)`); v.addColorStop(1, `rgba(${q},${w},${z},0)`); g.fillStyle = v; g.fillRect(r > 0 ? 0 : 914, 0, 110, 1024) }
  // de lijnen: een vaste lijn langs de kant, daarnaast streepjes licht, en witte strepen in het midden
  g.fillStyle = streep; g.shadowColor = neon; g.shadowBlur = 26 * e
  for (const x of [34, 976]) g.fillRect(x, 0, 14, 1024)
  let kl = 0; for (const x of [150, 856]) for (const y of [40, 296, 552, 808]) { if (b.kleurtjes) { g.fillStyle = g.shadowColor = b.kleurtjes[kl++ % b.kleurtjes.length]; g.fillRect(x + (x < 500 ? 70 : -70), y + 128, 16, 130) } g.fillRect(x, y, 18, 150); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 5, y + 6, 8, 138); g.fillStyle = streep }
  g.shadowBlur = 0; g.fillStyle = 'rgba(240,244,248,.8)'; for (const y of [120, 632]) g.fillRect(505, y, 14, 250)
  return d
}
// de rand langs de weg: betonblokken met een lamp erin (boven: de binnenkant, daaronder de bovenkant en de buitenkant)
function randDoek(b) {
  const [d, g] = doek(256, 128), k = css(b.neon), s = css(b.steen || 0x6d6a68)
  g.fillStyle = s; g.fillRect(0, 0, 256, 128)
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 60, 256, 36); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 96, 256, 32); g.fillRect(0, 50, 256, 10)
  const kies = toeval(3); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.1)'; g.fillRect(kies() * 256, kies() * 128, 3 + kies() * 22, 1 + kies() * 3) }
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 5, 128); g.fillRect(126, 0, 4, 128)
  g.fillStyle = '#1a1c22'; g.fillRect(34, 12, 188, 32); g.shadowColor = k; g.shadowBlur = 14; g.fillStyle = k; g.fillRect(44, 19, 168, 17); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(52, 24, 152, 6)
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
// het energiehek op de rand: doorzichtig, met zeshoekjes en een lichte bovenrand
function hekDoek(b) {
  const [d, g] = doek(256, 64), k = css(b.neon), R = 13
  g.globalAlpha = 0.24; g.fillStyle = k; g.fillRect(0, 0, 256, 64)
  g.globalAlpha = 0.4; g.strokeStyle = k; g.lineWidth = 1.6
  for (let i = 0; i * 19.7 < 270; i++) for (let y = i % 2 ? 0 : 11.3; y < 76; y += 22.6) { g.beginPath(); for (let q = 0; q <= 6; q++) { const h = q * Math.PI / 3; g[q ? 'lineTo' : 'moveTo'](i * 19.7 + Math.cos(h) * R, y + Math.sin(h) * R) } g.stroke() }
  g.globalAlpha = 0.8; for (const [y, h] of [[22, 2], [42, 2]]) { g.fillStyle = k; g.fillRect(0, y, 256, h) }
  g.globalAlpha = 1; g.strokeStyle = k; g.lineWidth = 5; g.strokeRect(9, 3, 238, 58); g.globalAlpha = 0.7; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(9, 3, 238, 58)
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
// Een weg: het dek, de lage randen met een lichtlijn en een energiehek erop. open = een zijweg (geen rondje).
// weg(x, z) = ligt dit punt op de andere weg (dan is daar geen rand), gat = de punten zonder wegdek (de sprong)
function bouwStrook(scene, b, baan, lijn, { open = false, op = null, gat = null, dek }) {
  const n = lijn.length, m = open ? n - 1 : n, half = lijn[0][3], z = zijkanten(lijn), geo = new THREE.Geometry(), V = 200
  if (open) for (const [i, a, c] of [[0, 0, 1], [n - 1, n - 2, n - 1]]) { const dx = lijn[c][0] - lijn[a][0], dz = lijn[c][2] - lijn[a][2], l = Math.hypot(dx, dz); z[i] = [dz / l, -dx / l] }
  const inGat = i => !!gat && gat.some(g => i >= g[0] && i < g[1]), keer = open ? m * 40 / V : Math.round(n * 40 / V), delen = 4, laag = open ? 1.2 : 0
  const pt = (i, o, h) => { const p = lijn[i % n], [zx, zz] = z[i % n]; return [p[0] + zx * o, p[1] - WEG_ONDER + h + (p[4] || 0) * o, p[2] + zz * o] }
  for (let i = 0; i <= m; i++) for (let k = 0; k <= delen; k++) geo.vertices.push(new THREE.Vector3(...pt(i, half * (1 - 2 * k / delen), -laag)))
  for (let i = 0; i < m; i++) for (let k = 0; k < delen; k++) {
    if (inGat(i)) continue
    const a = i * (delen + 1) + k, u = k / delen, w = (k + 1) / delen, v0 = i / m * keer, v1 = (i + 1) / m * keer
    geo.faces.push(new THREE.Face4(a, a + 1, a + delen + 2, a + delen + 1))
    geo.faceVertexUvs[0].push([[u, v0], [w, v0], [w, v1], [u, v1]].map(q => new THREE.UV(...q)))
  }
  geo.computeFaceNormals(); geo.computeBoundingSphere()
  const weg = new THREE.Mesh(geo, dek); weg.doubleSided = true; scene.add(weg)

  const r = new Bouw(b.zon), hoog = 9, dik = 8, voet = 34, hek = new THREE.Geometry(), blok = new THREE.Geometry(), onder = b.steen ? licht(b.steen, 0.7) : 0x55525a, paal = 0x2b2d35
  const vier = (geo, punten, uv) => { const h0 = geo.vertices.length; for (const p of punten) geo.vertices.push(new THREE.Vector3(...p)); geo.faces.push(new THREE.Face4(h0, h0 + 1, h0 + 2, h0 + 3)); geo.faceVertexUvs[0].push(uv.map(v => new THREE.UV(...v))) }
  for (const kant of [1, -1]) for (let i = 0; i < m; i++) {
    const j = i + 1, buur = pt(i, (half + 3) * kant, 0), buur2 = pt(j, (half + 3) * kant, 0)
    if (inGat(i) || (op && (op(buur[0], buur[2]) || op(buur2[0], buur2[2])))) continue
    const P = (q, o, h) => pt(q, o * kant, h), u0 = i % 2 / 2, u1 = u0 + 0.5
    for (const [[o0, h0], [o1, h1], v0, v1] of [[[half, -1], [half + 1.5, hoog], 0.62, 1], [[half + 1.5, hoog], [half + dik, hoog], 0.27, 0.5], [[half + dik, hoog], [half + dik + 2, -voet * 0.4], 0.24, 0.02]]) vier(blok, [P(i, o0, h0), P(j, o0, h0), P(j, o1, h1), P(i, o1, h1)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])
    const s = [i, j].map(q => [[half + dik + 2, -voet * 0.4], [half - 26, -voet]].map(([o, h]) => r.punt(...P(q, o, h)))); r.vlak([s[0][0], s[1][0], s[1][1], s[0][1]], licht(onder, 0.7), null, true)
    vier(hek, [P(i, half + 5, hoog), P(j, half + 5, hoog), P(j, half + 7.5, hoog + 16), P(i, half + 7.5, hoog + 16)], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]])
    if (i % 2 === 0) { r.balk(P(i, half + 5.5, hoog - 2), P(i, half + 8.5, hoog + 18), 4, paal, true); r.balk(P(i, half + 3.6, hoog + 5), P(i, half + 5.8, hoog + 14), 1.3, b.neon, true) }
    // pijlers onder de weg, tot in de grond
    if (kant === 1 && !b.zwevend && i % 12 === 6 && !(baan.duik && lijn[i][1] < ZEE + 40)) { const p = pt(i, 0, -voet); r.stapel(p[0], p[1] - 170, p[2], [[0, 24, onder], [140, 16, onder], [172, 46, onder]], 6, 0, null, false) }
  }
  blok.computeFaceNormals(); blok.computeBoundingSphere()
  const bl = new THREE.Mesh(blok, new THREE.MeshBasicMaterial({ map: textuur(randDoek(b), true) })); bl.doubleSided = true; scene.add(bl)
  scene.add(r.mesh())
  hek.computeFaceNormals(); hek.computeBoundingSphere()
  const h = new THREE.Mesh(hek, new THREE.MeshBasicMaterial({ map: textuur(hekDoek(b), true), transparent: true, opacity: 0.7, depthWrite: false })); h.doubleSided = true; scene.add(h)
  return { pt, z }
}
function bouwWeg(scene, b, baan, lijn, zij) {
  const n = lijn.length, half = baan.half, dek = new THREE.MeshBasicMaterial({ map: textuur(b.dek || wegDoek(b, baan.id, b.grof ? 512 : 1024), true) }), alle = [[lijn, 0]]
  const ligtOp = (weg, open) => (x, z) => { for (let i = 0; i < weg.length - (open ? 1 : 0); i++) { const a = weg[i], c = weg[(i + 1) % weg.length], dx = c[0] - a[0], dz = c[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z) < a[3] + 1) return true } return false }
  // de vormen (hexgl-vormen.js: buis, halve pijp, kombocht, looping) krijgen hun eigen wegdek, met hetzelfde plaatje
  const vormen = vormenVan(baan.id), stukken = vormen.lijst.map(v => [v.van, v.tot])
  const { z } = bouwStrook(scene, b, baan, lijn, { dek, gat: gatenVan(baan, n).concat(stukken), op: zij && ligtOp(zij, true) })
  const extra = bouwVormen({ scene, baan, vormen, neon: b.neon, tweede: b.rand[0] === b.neon ? mengKleur(b.neon, 0xffffff, 0.55) : b.rand[0], rand: new THREE.MeshBasicMaterial({ map: textuur(randDoek(b), true) }), steen: b.steen ? licht(b.steen, 0.55) : 0x33343c, dek, keer: Math.round(n * 40 / 200), onder: WEG_ONDER })
  if (zij) { bouwStrook(scene, b, baan, zij, { dek, open: true, op: ligtOp(lijn, false) }); alle.push([zij, zij.length]) }

  // de versnellingsstroken
  const pijl = new THREE.MeshBasicMaterial({ map: textuur(pijlDoek()), transparent: true, depthWrite: false })
  for (const [weg, tel] of alle) { const wz = zijkanten(weg); for (const p of boostPlekken(baan, n, tel)) {
    const g = new THREE.Geometry(), q = weg[p.index], [zx, zz] = wz[p.index], vx = -zz, vz = zx, volg = weg[(p.index + 1) % weg.length], op = (volg[1] - q[1]) / 40, sch = q[4] || 0
    // in vier stukjes, zodat de strook op een heuvel met de weg meebuigt
    const S = baan.golven ? 4 : 1, hoogte = d => { if (!baan.golven) return q[1] + op * d; const f = p.index + d / 40, k = Math.floor(f), m = weg.length, a = weg[(k + m) % m][1], c = weg[(k + 1 + m) % m][1]; return a + (c - a) * (f - k) }
    for (let r = 0; r <= S; r++) { const l = (r / S * 2 - 1) * p.lang / 2; for (const o of [1, -1]) g.vertices.push(new THREE.Vector3(q[0] + vx * l + zx * (p.baan + o * p.breed), hoogte(l) - WEG_ONDER + 1.2 + sch * (p.baan + o * p.breed), q[2] + vz * l + zz * (p.baan + o * p.breed))) }
    const strook = (g, keer) => { for (let r = 0; r < S; r++) { g.faces.push(new THREE.Face4(r * 2, r * 2 + 1, r * 2 + 3, r * 2 + 2)); g.faceVertexUvs[0].push([[0, r / S], [1, r / S], [1, (r + 1) / S], [0, (r + 1) / S]].map(([u, v]) => new THREE.UV(u, v * keer))) } g.computeFaceNormals() }
    strook(g, 1)
    const m = new THREE.Mesh(g, pijl); m.doubleSided = true; scene.add(m)
    if (b.plaatje) {   // Neonstad: het eigen plaatje van de versnelling eronder, twee keer achter elkaar
      const h = new THREE.Geometry(); for (const v of g.vertices) h.vertices.push(new THREE.Vector3(v.x, v.y - 0.5, v.z))
      strook(h, 2)
      const o = new THREE.Mesh(h, b.plaatje); o.doubleSided = true; scene.add(o)
    }
  } }

  // de startpoort: twee palen, een bord erboven en een geblokte streep op de weg
  const st = lijn[START_PUNT], [zx, zz] = z[START_PUNT], y = st[1] - WEG_ONDER, w = half + 14, op = (o, h, v = 0) => [st[0] + zx * o - zz * v, y + h, st[2] + zz * o + zx * v]
  const poort = new Bouw(b.zon)
  if (!b.eigenPoort) for (const k of [1, -1]) { poort.balk(op(w * k, -60), op(w * k, 64), 11, b.rand[0]); poort.balk(op(w * k, 64), op(w * k, 76), 16, 0xffffff, true) }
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
  if (!b.eigenPoort) plaat(op(w, 0), op(-w, 0), 40, 62, new THREE.MeshBasicMaterial({ map: textuur(startDoek(b)) }))   // links naar rechts, zoals je aan komt rijden

  // pijlborden aan de buitenkant van de scherpere bochten: zo zie je op tijd welke kant het op gaat
  const links = new THREE.MeshBasicMaterial({ map: textuur(bordDoek(b.rand[0])) })
  for (let i = 12; i < n - 6; i += 5) {
    const a = lijn[(i - 5 + n) % n], c = lijn[(i + 5) % n], p = lijn[i], bocht = Math.sin(Math.atan2(c[0] - p[0], c[2] - p[2]) - Math.atan2(p[0] - a[0], p[2] - a[2]))
    if (Math.abs(bocht) < 0.27) continue
    if (vormen.bij(i - 2) || vormen.bij(i + 2) || gatVan(baan, n) && Math.abs(i - gatVan(baan, n)[0]) < 14 || baan.duik && p[1] < ZEE + 20) continue
    const buiten = bocht > 0 ? -1 : 1, [nx, nz] = z[i], o = (half + 13) * buiten, m = [p[0] + nx * o, p[1] - WEG_ONDER + (p[4] || 0) * o + 19, p[2] + nz * o]
    // de pijlen wijzen de bocht in: het bord loopt mee met de baan
    plaat([m[0] + nz * 30, m[1], m[2] - nx * 30], [m[0] - nz * 30, m[1], m[2] + nx * 30], 9, 24, links)
  }
  return extra
}

// ——— het landschap ———
const WIJD = 4600   // zo ver loopt de grond (van het midden)
export function bijBaan(lijn, x, z) {   // hoe ver is de baan, en hoe hoog is hij daar
  let d = 1e18, w = lijn[0]
  for (let i = 0; i < lijn.length; i += 2) { const p = lijn[i], e = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (e < d) { d = e; w = p } }
  if (lijn.golft) {   // hoge duinen: precies tussen de punten in, anders steekt de grond op een helling door de weg
    const n = lijn.length, i = lijn.indexOf(w); let m = 1e18, y = w[1]
    for (let k = i - 3; k < i + 3; k++) { const a = lijn[(k + n) % n], b = lijn[(k + 1 + n) % n], dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))), e = (a[0] + dx * t - x) ** 2 + (a[2] + dz * t - z) ** 2; if (dx * dx + dz * dz < 6400 && e < m) { m = e; y = a[1] + (b[1] - a[1]) * t } }
    return [Math.sqrt(m), y - Math.abs(w[4] || 0) * w[3]]
  }
  return [Math.sqrt(d), w[1] - Math.abs(w[4] || 0) * w[3]]   // (bij een schuine bocht: de laagste kant)
}
// x, z, straal, hoogte: de grote in het midden, en twee aan het eind van de lange stukken
const VULKANEN = [[0, 0, 780, 1500], [-1900, 3950, 700, 1150], [3300, -3500, 720, 1200]]
// de kraters van de maan: [x, z, straal]
const KRATERS = (() => { const k = toeval(64), l = []; for (let i = 0; i < 46; i++) l.push([(k() - 0.5) * 8800, (k() - 0.5) * 8800, 170 + k() * k() * 620]); return l })()
function wild(id, x, z) {   // hoe hoog het landschap is, ver van de baan
  const g = golf(x, z), ver = Math.hypot(x, z)
  if (id === 'woestijn') return 385 + 75 * g + 26 * Math.sin((x + z * 0.6) * 0.012 + 2 * g) + 120 * glad((ver - 3000) / 1500)
  if (id === 'ijs') return 385 + 70 * g + 260 * glad((ver - 2900) / 1500) * (0.7 + 0.5 * golf(z * 2, x * 2))
  if (id === 'jungle') return 395 + 95 * g + 190 * glad((ver - 2900) / 1500)
  if (id === 'vulkaan') return 380 + 80 * g + 200 * glad((ver - 3000) / 1400)
  if (id === 'maan') {
    let h = 400 + 42 * g + 330 * glad((ver - 3000) / 1500) * (0.55 + 0.6 * Math.abs(golf(z * 1.7, x * 1.7)))
    for (const [kx, kz, r] of KRATERS) { const d = Math.hypot(x - kx, z - kz) / r; if (d < 1.5) h += d < 1 ? -r * 0.24 * (1 - d * d) + r * 0.09 * d * d * d : r * 0.09 * (1 - glad((d - 1) / 0.5)) }
    return h
  }
  if (id === 'mars') { const k = glad((Math.abs(Math.sin(x * 0.00125 + 1.2 * g) * Math.cos(z * 0.0014 - g)) - 0.42) / 0.07); return 420 + 34 * g - 260 * k + 300 * glad((ver - 3000) / 1400) }   // vlaktes met diepe kloven
  return 395 + 60 * golf(x * 2.1, z * 2.1) - 45 - 60 * glad((ver - 2800) / 800)   // strand: eilanden boven het water (ZEE)
}
export const ZEE = 366
export function grondHoogte(baan, lijn, x, z, cel = 90) {
  const [d, y] = bijBaan(lijn, x, z), dicht = baan.half + cel * 1.5
  const golft = lijn.golft ? 14 : 0
  let laag = baan.id === 'strand' ? Math.min(y - 60, ZEE - 14) : y - WEG_ONDER - 24 - golft   // bij de baan altijd onder het wegdek
  const diep = baan.id === 'strand' && y < ZEE + 30, f = glad((d - dicht) / (diep ? 520 : baan.id === 'strand' ? 160 : 420))
  for (const s of baan.schansen || []) {   // onder een schans ligt de grond gewoon laag
    const p = baan.punt[s.op], q = baan.punt[s.op + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]), vx = (q[0] - p[0]) / l, vz = (q[2] - p[2]) / l, langs = Math.abs((x - p[0]) * vx + (z - p[2]) * vz), dwars = Math.abs((x - p[0]) * vz - (z - p[2]) * vx)
    laag -= (s.hoog + 22) * (1 - glad((langs - s.gat * 20 - 40) / (s.lang * 20 - s.gat * 20))) * (1 - glad((dwars - 300) / 200))
  }
  if (baan.sprong) {   // een kloof dwars onder de sprong door
    const n = baan.punt.length, i = Math.round(baan.sprong.op * n), p = baan.punt[i], q = baan.punt[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]), vx = (q[0] - p[0]) / l, vz = (q[2] - p[2]) / l
    const langs = Math.abs((x - p[0]) * vx + (z - p[2]) * vz), dwars = Math.abs((x - p[0]) * vz - (z - p[2]) * vx), k = (1 - glad((langs - (baan.sprong.gat * 20 - 130)) / 130)) * (1 - glad((dwars - 420) / 260))
    if (k > 0) return (laag + (Math.max(wild(baan.id, x, z), y - 130) - laag) * f) * (1 - k) + 130 * k
  }
  return laag + (Math.max(wild(baan.id, x, z), baan.id === 'vulkaan' || baan.id === 'strand' ? -1e9 : y - (baan.id === 'mars' ? 290 : 130)) - laag) * f
}
// ligt dit punt bij het stuk van de weg dat onder water gaat (strand)
function bijDuik(baan, x, z, ver) { if (!baan.duik) return false; for (const p of baan.punt) if (p[1] < ZEE + 14 && Math.abs(p[0] - x) < ver && Math.abs(p[2] - z) < ver) return true; return false }
function bijKloof(baan, x, z) { const p = baan.punt[Math.round(baan.sprong.op * baan.punt.length)]; return Math.hypot(p[0] - x, p[2] - z) < 760 }
function bouwGrond(scene, b, baan, lijn, fijn) {
  const groen = baan.id === 'strand' && huid.gras && huid.strandzand, n = fijn ? 102 : 80, cel = 2 * WIJD / n, basis = new Bouw(b.zon, b.huid.grond), kloof = baan.sprong ? basis.met(b.huid.kloof || 'ijs') : basis, steil = baan.id === 'mars' ? basis.met('marsrots') : null, g = basis, hoogte = [], kies = toeval(31)
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = -WIJD + i * cel, z = -WIJD + j * cel, h = grondHoogte(baan, lijn, x, z, cel); hoogte.push(h); g.punt(x, h, z) }
  const kleurVan = (x, z, h) => {
    const t = 0.5 + 0.5 * golf(x * 3.1, z * 2.7), k = mengKleur(b.grond[0], b.grond[1], t)
    if (baan.id === 'strand') return h < ZEE - 40 ? mengKleur(0x1f6f8f, 0x8fc6b4, glad((h - 180) / 150)) : h < ZEE + 18 ? b.grond[0] : mengKleur(b.grond[0], b.grond[2], glad((h - ZEE - 18) / 14))
    if (baan.id === 'vulkaan' && !huid.vuurrots) { const barst = Math.abs(Math.sin(x * 0.006 + 3 * golf(x, z)) * Math.cos(z * 0.0055 - 2 * golf(z, x))); return barst < 0.035 ? 0xff5a14 : k }
    return mengKleur(k, b.grond[2], glad((h - 420) / 180) * 0.8)
  }
  const kl = hoogte.map((h, q) => kleurVan(-WIJD + (q % (n + 1)) * cel, -WIJD + Math.floor(q / (n + 1)) * cel, h))
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, idx = [a, a + 1, a + n + 2, a + n + 1]
    if (baan.id === 'strand' && idx.every(q => hoogte[q] < ZEE - 8) && !bijDuik(baan, -WIJD + i * cel, -WIJD + j * cel, 700)) continue   // onder water zie je het niet
    const f = 0.97 + kies() * 0.06
    if (kloof !== basis && Math.min(...idx.map(q => hoogte[q])) < 340 && bijKloof(baan, -WIJD + i * cel, -WIJD + j * cel)) kloof.vlak(idx.map(q => { const v = g.g.vertices[q]; return kloof.punt(v.x, v.y, v.z) }), 0xffffff)
    else if (steil && Math.max(...idx.map(q => hoogte[q])) - Math.min(...idx.map(q => hoogte[q])) > cel * 0.55) steil.vlak(idx.map(q => { const v = g.g.vertices[q]; return steil.punt(v.x, v.y, v.z) }), 0xffffff)   // de wanden van de kloven
    else if (groen && idx.reduce((s, q) => s + hoogte[q], 0) / 4 > ZEE + 27) { const t = basis.met('gras'); t.vlak(idx.map(q => { const v = g.g.vertices[q]; return t.punt(v.x, v.y, v.z) }), 0xffffff) }
    else g.vlak(idx, idx.map(q => licht(groen && hoogte[q] > ZEE ? 0xffffff : kl[q], f)))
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
    const r = 95 * s, d = k() * 3; let h = -20; g = g.met('rots'); const lagen = [[h, r * 1.35, 0xb5623a]]
    for (const [dh, f, c] of [[60, 1.08, 0xb5623a], [30, 1, 0xd98550], [50, 0.95, 0xa8542f], [26, 0.9, 0xe09a62], [44, 0.86, 0xb5623a]]) { h += dh * s; lagen.push([h, r * f, c]) }
    g.stapel(x, y, z, lagen, 9, d, k)
  },
  piramide(g, x, y, z, s) { g = g.met('rots'); const l = []; for (let i = 0; i < 7; i++) l.push([i * 38 * s - 12, (230 - i * 32) * s, i % 2 ? 0xd9b06c : 0xe8c583], [i * 38 * s + 26 * s, (230 - i * 32) * s, i % 2 ? 0xd9b06c : 0xe8c583]); l.push([300 * s, 0, 0xf6dc9c]); g.stapel(x, y, z, l, 4, Math.PI / 4) },
  rots(g, x, y, z, s, k, kleur) { g = g.met({ 11887162: 'rots', 12377328: 'ijs', 3812398: 'basalt', 8028264: 'tempel' }[kleur] || ''); g.stapel(x, y, z, [[-14, 34 * s, kleur], [20 * s, 30 * s, kleur], [38 * s, 15 * s, licht(kleur, 1.12)]], 6, k() * 3, k) },
  den(g, x, y, z, s) { g.stapel(x, y - 6, z, [[0, 5 * s, 0x4a3324], [22 * s, 5 * s, 0x4a3324]], 5, 0, null, false); for (const [h, r] of [[16, 30], [40, 23], [62, 15]]) { g.stapel(x, y + h * s, z, [[0, r * s, 0x2f6a5b], [14 * s, r * 0.62 * s, 0x2f6a5b], [34 * s, 0, 0xeaf6ff]], 7, h, null, false) } },
  kristal(g, x, y, z, s, k) { const kl = [0x7fd8ff, 0xa9ecff, 0x9fb8ff][Math.floor(k() * 3)]; for (let i = 0; i < 3; i++) { const h = (50 + k() * 90) * s, r = (9 + k() * 9) * s, dx = (k() - 0.5) * 40 * s, dz = (k() - 0.5) * 40 * s; g.stapel(x + dx, y - 10, z + dz, [[0, r * 0.8, kl], [h * 0.75, r, kl], [h, 0, 0xeefcff]], 6, k() * 3) } },
  ijsberg(g, x, y, z, s, k) { const d = k() * 3; g.met('ijs').stapel(x, y, z, [[-20, 150 * s, 0xffffff], [70 * s, 128 * s, 0xffffff], [150 * s, 100 * s, 0xffffff], [215 * s, 62 * s, 0xffffff]], 9, d, k); g.met('sneeuw').stapel(x, y + 205 * s, z, [[0, 72 * s, 0xffffff], [18 * s, 60 * s, 0xffffff], [52 * s, 22 * s, 0xffffff], [62 * s, 0, 0xffffff]], 9, d, k) },
  iglo(g, x, y, z, s) { g.stapel(x, y - 4, z, [[0, 40 * s, 0xe4f3fc], [18 * s, 37 * s, 0xf4fbff], [32 * s, 26 * s, 0xe4f3fc], [42 * s, 0, 0xffffff]], 10); g.balk([x, y + 9 * s, z], [x + 52 * s, y + 9 * s, z], 22 * s, 0xd2e8f5); g.balk([x + 51 * s, y + 7 * s, z], [x + 53 * s, y + 7 * s, z], 14 * s, 0xffc56b, true) },
  boom(g, x, y, z, s, k) {   // een oude woudreus: wortels, een dikke stam en een breed bladerdak
    const st = g.met('schors'), bl = g.met('gras'), h = (110 + k() * 80) * s, d = k() * 3
    st.stapel(x, y - 12, z, [[0, 30 * s, 0xffffff], [16 * s, 17 * s, 0xffffff], [h * 0.5, 11 * s, 0xffffff], [h + 6, 9 * s, 0xffffff]], 7, d, k, false)
    for (let i = 0; i < 4; i++) { const q = d + i * 1.57 + k(), a = [x + Math.cos(q) * 10 * s, y + 24 * s, z + Math.sin(q) * 10 * s], e = [x + Math.cos(q) * 40 * s, y - 14, z + Math.sin(q) * 40 * s]; st.balk(a, e, 9 * s, 0xffffff) }
    for (let i = 0; i < 3; i++) { const q = d + i * 2.1, r = i ? 34 * s : 0, m = (i ? 40 : 58) * s; bl.stapel(x + Math.cos(q) * r, y + h - (i ? 14 : 0) * s, z + Math.sin(q) * r, [[0, m * 0.45, 0x8a9a80], [10 * s, m, 0xd8e8c8], [26 * s, m * 0.82, 0xffffff], [42 * s, m * 0.35, 0xffffff], [46 * s, 0, 0xffffff]], 8, d + i, k) }
  },
  struik(g, x, y, z, s, k) { const w = g; g = g.met('gras'); const bl = [0x46a24b, 0x5cb04a, 0x2f8a4c][Math.floor(k() * 3)]; g.stapel(x, y - 8, z, [[0, 20 * s, bl], [16 * s, 26 * s, bl], [32 * s, 12 * s, licht(bl, 1.2)]], 6, k() * 3, k); if (k() < 0.5) w.met('').stapel(x + 14 * s, y + 18 * s, z, [[0, 3 * s, 0xff5fa0], [6 * s, 6 * s, 0xff5fa0], [9 * s, 0, 0xffe066]], 5) },
  tempel(g, x, y, z, s) { g = g.met('tempel'); const a = 0x9aa07c, c = 0x7f8a66, l = []; for (let i = 0; i < 6; i++) l.push([i * 44 * s - 30, (220 - i * 32) * s, i % 2 ? c : a], [i * 44 * s + 14 * s, (220 - i * 32) * s, i % 2 ? c : a]); g.stapel(x, y, z, l, 4, Math.PI / 4); const h = y + 234 * s; for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.balk([x + 26 * i * s, h, z + 26 * j * s], [x + 26 * i * s, h + 40 * s, z + 26 * j * s], 12 * s, a); g.stapel(x, h + 40 * s, z, [[0, 52 * s, c], [12 * s, 52 * s, a], [34 * s, 0, 0x5c9a4a]], 4, Math.PI / 4) },
  basalt(g, x, y, z, s, k) { g = g.met('basalt'); for (let i = 0; i < 5; i++) { const h = (50 + k() * 110) * s, c = [0x3a3036, 0x2c252b, 0x4a3b3e][i % 3]; g.stapel(x + (k() - 0.5) * 60 * s, y - 14, z + (k() - 0.5) * 60 * s, [[0, 19 * s, c], [h * 0.7, 14 * s, c], [h, 5 * s, c]], 6, k() * 3, k) } },
  lavapoel(g, x, y, z, s, k) { g.met('basalt').stapel(x, y, z, [[-20, 70 * s, 0x2a1c1e], [12, 54 * s, 0x3c2826]], 9, 0, k, false); g = g.met('lava'); const r = g.ring(x, y + 8, z, 52 * s, 9), m = g.punt(x, y + 8, z); for (let i = 0; i < 9; i++) g.vlak([r[i], r[(i + 1) % 9], m], g.huid === 'lava' ? 0xffffff : [0xff5a14, 0xff5a14, 0xffc23c], null, true) },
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
Object.assign(DINGEN, {
  // een basis: een koepel van glas met een toren ernaast
  basis(g, x, y, z, s, k, kl) { const m = kl === 0xffb038 ? 0x7f93a8 : 0x8c7a6c, M = g.met('metaal').met('schip'); M.stapel(x, y - 14, z, [[0, 74 * s, m], [22 * s, 66 * s, m]], 10); g.stapel(x, y - 14, z, [[22 * s, 58 * s, 0x9fd8e8], [23 * s, 56 * s, 0x9fd8e8], [44 * s, 46 * s, 0x9fd8e8], [60 * s, 26 * s, 0xc8eef6], [66 * s, 0, 0xc8eef6]], 10); g.stapel(x + 84 * s, y - 14, z, [[0, 12 * s, m], [95 * s, 8 * s, m], [100 * s, 26 * s, m], [108 * s, 27 * s, kl, true], [116 * s, 27 * s, kl, true], [122 * s, 14 * s, m], [126 * s, 2 * s, m], [165 * s, 0, m]], 8); for (let i = 0; i < 5; i++) { const h = i * 1.256 + 0.4; g.stapel(x + Math.cos(h) * 69 * s, y - 2, z + Math.sin(h) * 69 * s, [[0, 5 * s, kl, true], [9 * s, 5 * s, kl, true], [10 * s, 0, kl, true]], 5) } },
  // zonnepanelen op een poot
  spiegel(g, x, y, z, s) { g.met('metaal').stapel(x, y - 10, z, [[0, 13 * s, 0x6b5c54], [70 * s, 5 * s, 0x7d6c62]], 6); for (const [a, h] of [[-1, 0], [1, 0]]) { const p = [[8, 66], [56, 66], [56, 106], [8, 106]].map(([o, u]) => g.punt(x + o * a * s, y + u * s, z + (u - 86) * 0.8 * s)); g.vlak(p, [0x23406e, 0x3a6cae, 0x5b96d8, 0x3a6cae], null, true); g.balk([x, y + 62 * s, z], [x + 32 * a * s, y + 84 * s, z + 3 * s], 4 * s, 0x6b5c54) } },
  // een oude steen met een lijn licht erin
  steen(g, x, y, z, s, k, kl) { const c = 0x6f7560, q = k() * 3; g.met('schors').stapel(x, y - 12, z, [[0, 22 * s, 0xffffff], [70 * s, 17 * s, 0xffffff], [96 * s, 15 * s, 0xffffff], [112 * s, 0, 0xffffff]], 5, q); for (const [u, o] of [[26, 24], [48, 21.5], [70, 19]]) g.stapel(x, y - 12 + u * s, z, [[0, o * s, kl, true], [5 * s, o * s, kl, true]], 5, q, null, false) },
  // een tribune met publiek, die naar de baan kijkt (r = de richting van de baan af)
  tribune(g, x, y, z, s, k, kl, r) {
    const l = [-r[1], r[0]], p = (o, h, v) => [x + r[0] * v * s + l[0] * o * s, y + h * s, z + r[1] * v * s + l[1] * o * s], w = 0xeef3f7
    g.blok(p(0, -30, 20), l, 150 * s, 42 * s, 90 * s, 0xcfd8e0)
    for (let i = 0; i < 5; i++) { g.blok(p(0, 12 + i * 9, 0 + i * 13), l, 140 * s, 9 * s, 13 * s, w); for (let q = 0; q < 17; q++) if (k() < 0.85) g.blok(p(-64 + q * 8, 21 + i * 9, i * 13), l, 5 * s, 7 * s, 4 * s, [0xff4fb0, 0xffd23c, 0x38c8ff, 0xf2f2f2, 0x8b3fd1][Math.floor(k() * 5)], true) }
    for (const o of [-68, 68]) g.balk(p(o, 0, 68), p(o, 96, 60), 5 * s, w)
    g.vlak([p(-76, 98, 74), p(76, 98, 74), p(76, 84, -14), p(-76, 84, -14)].map(v => g.punt(...v)), 0xffffff); g.balk(p(-76, 84, -14), p(76, 84, -14), 4 * s, kl, true)
  },
  // een zeilschip met zonnezeilen
  jacht(g, x, y, z, s, k) { const h = k() * 6.28, v = [Math.cos(h), Math.sin(h)], p = (a, u) => [x + v[0] * a * s, y + u * s, z + v[1] * a * s]; g.buis([p(-52, 3), p(-46, 4), p(20, 4), p(56, 8)], [6 * s, 12 * s, 13 * s, 1], 6, 0xffffff, [0, 1, 0]); g.blok(p(-14, 12), v, 44 * s, 9 * s, 12 * s, 0x3a6cae); for (const [a, t] of [[-26, 74], [8, 104]]) { g.balk(p(a, 8), p(a, t), 2 * s, 0xf2f6fa); g.vlak([p(a + 2, 20), p(a + 34, 20), p(a + 2, t)].map(q => g.punt(...q)), [0x3a80c8, 0x6cc0f0, 0x9fe0ff], null, true) } },
})
// ——— de ruimte (29 dec 2026): maan en Mars ———
const wiel = (g, x, y, z, v, r) => g.buis([[x - v[1] * 4 * r / 9, y, z + v[0] * 4 * r / 9], [x + v[1] * 4 * r / 9, y, z - v[0] * 4 * r / 9]], r, 8, 0x26282c, [0, 1, 0])
Object.assign(DINGEN, {
  steenbrok(g, x, y, z, s, k, naam) { g.met(naam).stapel(x, y, z, [[-14, 34 * s, 0xffffff], [16 * s, 31 * s, 0xffffff], [34 * s, 17 * s, 0xffffff], [40 * s, 0, 0xffffff]], 7, k() * 3, k) },
  marsrots(g, x, y, z, s, k) { const d = k() * 3; g.met('marsrots').stapel(x, y, z, [[-24, 100 * s, 0xffffff], [50 * s, 88 * s, 0xffffff], [90 * s, 84 * s, 0xffe8d8], [130 * s, 66 * s, 0xffffff], [138 * s, 0, 0xffffff]], 9, d, k) },
  // een maanbasis: een grote koepel met kleinere erbij, gangen ertussen en lampen
  maanbasis(g, x, y, z, s, k, kl) {
    const D = g.met('dok'), w = 0xffffff, licht2 = 0xb9bec4, d = k() * 6.28
    g.stapel(x, y - 12, z, [[0, 78 * s, 0x7f858c], [22 * s, 74 * s, 0x9aa0a6]], 14)
    for (let i = 0; i < 6; i++) { const a = i / 6 * 1.45, b2 = (i + 1) / 6 * 1.45; g.stapel(x, y + 8 * s, z, [[Math.sin(a) * 66 * s, Math.cos(a) * 68 * s, i % 2 ? licht2 : 0xd3d7db], [Math.sin(b2) * 66 * s, Math.cos(b2) * 68 * s, i % 2 ? licht2 : 0xd3d7db]], 14, i % 2 * 0.22, null, i === 5) }
    for (let i = 0; i < 3; i++) { const h = d + i * 2.1, a = 122 * s, px = x + Math.cos(h) * a, pz = z + Math.sin(h) * a; g.balk([x + Math.cos(h) * 60 * s, y + 10 * s, z + Math.sin(h) * 60 * s], [px, y + 10 * s, pz], 22 * s, 0x8d9299); D.stapel(px, y - 12, pz, [[0, 40 * s, w], [30 * s, 38 * s, w], [44 * s, 24 * s, w], [50 * s, 0, w]], 10, h); g.stapel(px, y - 12, pz, [[26 * s, 39.6 * s, kl, true], [31 * s, 39 * s, kl, true]], 10, h, null, false) }
    for (let i = 0; i < 7; i++) { const h = d + i * 0.9; g.balk([x + Math.cos(h) * 76 * s, y + 4 * s, z + Math.sin(h) * 76 * s], [x + Math.cos(h + 0.16) * 76 * s, y + 4 * s, z + Math.sin(h + 0.16) * 76 * s], 6 * s, kl, true) }
  },
  // een grote schotel op een toren
  schotel(g, x, y, z, s, k) {
    const m = 0x9da2a8, h = k() * 6.28, v = [Math.cos(h) * 0.7, 0.71, Math.sin(h) * 0.7], p = t => [x + v[0] * t * s, y + 96 * s + v[1] * t * s, z + v[2] * t * s]
    g.met('dok').stapel(x, y - 12, z, [[0, 22 * s, 0xffffff], [40 * s, 14 * s, 0xffffff], [104 * s, 9 * s, 0xffffff]], 8); for (const u of [30, 62]) g.stapel(x, y + u * s, z, [[0, 17 * s, m], [5 * s, 17 * s, m]], 8)
    g.buis([p(6), p(12), p(22), p(34)], [8 * s, 26 * s, 42 * s, 52 * s], 14, i => i % 2 ? 0xd8dbdf : 0xbfc4c9, [-v[2], 0, v[0]]); g.balk(p(20), p(58), 2.6 * s, 0x55595f); const t = p(58); g.stapel(t[0], t[1], t[2], [[0, 3.5 * s, 0xff3a3a, true], [6 * s, 3.5 * s, 0xff3a3a, true]], 5)
  },
  // een maanwagen
  rover(g, x, y, z, s, k) {
    const h = k() * 6.28, v = [Math.cos(h), Math.sin(h)], q = [v[1], -v[0]], p = (a, o, u) => [x + v[0] * a * s + q[0] * o * s, y + u * s, z + v[1] * a * s + q[1] * o * s]
    g.blok(p(0, 0, 9), q, 24 * s, 12 * s, 58 * s, 0xd9dcdf); g.blok(p(-8, 0, 21), q, 21 * s, 13 * s, 36 * s, 0xeef0f2, false, 0.86); g.blok(p(19, 0, 20), q, 20 * s, 9 * s, 14 * s, 0x2b3a4a, false, 0.8); g.balk(p(-20, 6, 34), p(-20, 6, 54), 1.6 * s, 0x8d9299)
    for (const a of [-22, 0, 22]) for (const o of [-14, 14]) { const w = p(a, o, 7); wiel(g, w[0], w[1], w[2], v, 8 * s) } for (const o of [-7, 7]) { const l = p(30, o, 16); g.stapel(l[0], l[1], l[2], [[0, 2.5 * s, 0xfff2c0, true], [5 * s, 2.5 * s, 0xfff2c0, true]], 5) }
  },
  // een fabriek met ketels, pijpen en een gele kraan
  fabriek(g, x, y, z, s, k, kl) {
    const D = g.met('dok'); g.blok([x, y - 16, z], [1, 0], 190 * s, 22 * s, 120 * s, 0x8a8f95); D.blok([x, y, z], [1, 0], 60 * s, 96 * s, 60 * s, 0xffffff); D.blok([x + 4 * s, y + 96 * s, z], [1, 0], 40 * s, 40 * s, 40 * s, 0xffffff)
    for (const [a, b2, r, h] of [[-58, 20, 18, 70], [-58, -24, 18, 62], [56, 26, 22, 48], [58, -26, 16, 88]]) { g.stapel(x + a * s, y, z + b2 * s, [[0, r * s, 0xa4a9ae], [h * s, r * s, 0xc9cdd1], [(h + 10) * s, r * 0.5 * s, 0xa4a9ae]], 10); g.stapel(x + a * s, y + h * 0.55 * s, z + b2 * s, [[0, (r + 1.5) * s, 0x5a5f65], [5 * s, (r + 1.5) * s, 0x5a5f65]], 10, 0, null, false) }
    g.balk([x - 58 * s, y + 30 * s, z + 20 * s], [x, y + 40 * s, z], 8 * s, 0xc08a2a); g.balk([x + 56 * s, y + 24 * s, z + 26 * s], [x, y + 34 * s, z], 8 * s, 0xc08a2a)
    for (const o of [-7, 7]) g.balk([x - 88 * s, y, z + o * s], [x - 88 * s, y + 150 * s, z + o * s], 4 * s, 0xd8a030); for (let i = 0; i < 6; i++) g.balk([x - 88 * s, y + i * 25 * s, z - 7 * s], [x - 88 * s, y + (i + 1) * 25 * s, z + 7 * s], 3 * s, 0xd8a030)
    for (const u of [20, 60, 108]) g.blok([x, y + u * s, z], [1, 0], 61 * s, 9 * s, 61 * s, kl, true); g.stapel(x + 4 * s, y + 136 * s, z, [[0, 3 * s, 0x8d9299], [40 * s, 2 * s, 0x8d9299], [44 * s, 4 * s, 0xff3a3a, true], [50 * s, 0, 0xff3a3a, true]], 5)
  },
  // Mars: een stad onder glas
  glasstad(g, x, y, z, s, k, kl) {
    const R = 100 * s, G = g.glas(0.3), N = 16, L = 6, pt = (i, q, r = R) => { const a = i / L * 1.5, h = (q + (i % 2) / 2) / N * 6.2832; return [x + Math.cos(h) * Math.cos(a) * r, y + 14 * s + Math.sin(a) * r * 0.86, z + Math.sin(h) * Math.cos(a) * r] }
    g.met('dok').stapel(x, y - 26, z, [[0, 122 * s, 0xffffff], [26 + 6 * s, 114 * s, 0xffffff], [26 + 14 * s, 104 * s, 0xffffff]], 16); g.stapel(x, y + 8 * s, z, [[0, 112 * s, kl, true], [4 * s, 110 * s, kl, true]], 16, 0, null, false)
    for (let i = 0; i < L; i++) for (let q = 0; q < N; q++) { const a = [pt(i, q), pt(i, q + 1), pt(i + 1, q + 1), pt(i + 1, q)]; G.vlak(a.map(p => G.punt(...p)), (i + q) % 3 ? 0xcfe8ea : 0xf4ffff, null, true); if (i < 4) { g.balk(a[0], a[3], 2.2 * s, 0xe6eef0, true); g.balk(a[i % 2 ? 0 : 1], a[i % 2 ? 2 : 3], 2.2 * s, 0xe6eef0, true) } }
    for (let i = 0; i < 13; i++) { const h = i * 2.4, r = Math.sqrt(i / 13) * 70 * s, b2 = (11 + k() * 9) * s, u = (74 - r / s * 0.72) * (0.55 + k() * 0.5) * s; g.blok([x + Math.cos(h) * r, y + 12 * s, z + Math.sin(h) * r], [1, 0], b2, u, b2, i % 3 ? 0x8d9aa0 : 0xb9c2c4, false, 0.82); g.blok([x + Math.cos(h) * r, y + 12 * s + u * 0.4, z + Math.sin(h) * r], [1, 0], b2 * 0.98, 3 * s, b2 * 0.98, 0xffd9a0, true) }
  },
  wachttoren(g, x, y, z, s, k, kl) { const c = 0x9a7a68, D = g.met('dok'); for (let i = 0; i < 4; i++) { const h = i * 1.571 + 0.4; g.balk([x + Math.cos(h) * 44 * s, y - 14, z + Math.sin(h) * 44 * s], [x + Math.cos(h) * 12 * s, y + 60 * s, z + Math.sin(h) * 12 * s], 9 * s, c) } D.stapel(x, y - 14, z, [[0, 22 * s, 0xffe0cc], [120 * s, 14 * s, 0xffe0cc], [150 * s, 16 * s, 0xffe0cc]], 8); g.stapel(x, y + 134 * s, z, [[0, 18 * s, c], [10 * s, 34 * s, c], [16 * s, 35 * s, kl, true], [21 * s, 35 * s, kl, true], [30 * s, 30 * s, c], [38 * s, 12 * s, c]], 10); g.balk([x, y + 170 * s, z], [x, y + 206 * s, z], 2.4 * s, 0x5a4a42) },
  // een veld zonnepanelen
  panelen(g, x, y, z, s) { for (let i = -1; i <= 1; i++) for (let j = 0; j < 3; j++) { const a = x + i * 62 * s, b2 = z + (j - 1) * 46 * s, p = [[-27, 8, 13], [27, 8, 13], [27, 34, -13], [-27, 34, -13]].map(([o, u, v]) => g.punt(a + o * s, y + u * s, b2 + v * s)); g.vlak(p, [0x22335e, 0x2f4a86, 0x5478c0, 0x2f4a86], null, true); for (const o of [-9, 9]) g.balk([a + o * s, y + 8.6 * s, b2 + 13 * s], [a + o * s, y + 34.6 * s, b2 - 13 * s], 1.2 * s, 0xc8d4e8, true); g.balk([a, y - 8, b2], [a, y + 20 * s, b2], 4 * s, 0x6a5a52) } },
  tanks(g, x, y, z, s, k) { for (let i = 0; i < 4; i++) { const a = x + (i % 2) * 30 * s, b2 = z + (i >> 1) * 30 * s; g.stapel(a, y - 8, b2, [[0, 13 * s, 0xcbb8a8], [34 * s, 13 * s, 0xe2d4c6], [42 * s, 7 * s, 0xcbb8a8], [44 * s, 0, 0xcbb8a8]], 9); g.stapel(a, y + 14 * s, b2, [[0, 13.4 * s, 0xb5623a], [4 * s, 13.4 * s, 0xb5623a]], 9, 0, null, false) } },
})
// wat er waar staat: [ding, hoeveel, hoe ver van de rand van de baan (van, tot), schaal (van, tot), extra]
const PLANTEN = {
  woestijn: [['basis', 4, 60, 330, 1, 1.5, 0x2ff0e0], ['spiegel', 9, 60, 420, 1.1, 2], ['cactus', 110, 40, 420, 0.7, 1.5], ['rots', 80, 30, 500, 0.5, 1.6, 0xb5623a], ['tafelberg', 26, 260, 1100, 0.8, 1.9]],
  ijs: [['den', 150, 40, 560, 0.8, 1.7], ['kristal', 60, 30, 380, 0.7, 1.5], ['ijsberg', 18, 330, 1200, 0.8, 1.6], ['basis', 6, 60, 330, 0.9, 1.4, 0xffb038], ['iglo', 5, 40, 200, 0.9, 1.3], ['rots', 40, 30, 420, 0.5, 1.4, 0xbcdcf0]],
  jungle: [['steen', 34, 26, 130, 0.8, 1.6, 0x8dff5a], ['boom', 135, 45, 560, 0.9, 1.9], ['struik', 160, 28, 260, 0.7, 1.5], ['rots', 30, 30, 300, 0.6, 1.5, 0x7a8068]],
  vulkaan: [['basalt', 60, 45, 520, 0.7, 1.7], ['lavapoel', 34, 70, 480, 0.7, 1.8], ['geblakerd', 60, 35, 380, 0.7, 1.4], ['rots', 60, 30, 500, 0.6, 1.7, 0x3a2c2e]],
  strand: [['tribune', 7, 34, 70, 1, 1.2, 0xff4fb0], ['jacht', 12, 90, 900, 1, 1.8], ['palm', 170, 40, 900, 0.8, 1.6], ['parasol', 45, 40, 600, 0.8, 1.2], ['rots', 40, 40, 700, 0.5, 1.5, 0xff9a86]],
  maan: [['maanbasis', 7, 60, 420, 0.8, 1.5, 0x4fc8ff], ['fabriek', 4, 70, 420, 0.9, 1.4, 0x4fc8ff], ['schotel', 9, 50, 420, 0.9, 1.6], ['rover', 16, 30, 200, 0.8, 1.2], ['steenbrok', 150, 26, 700, 0.3, 1.5, 'maanrots']],
  mars: [['glasstad', 6, 90, 700, 0.9, 1.9, 0xffb27a], ['wachttoren', 8, 60, 480, 0.8, 1.4, 0xff8a3c], ['panelen', 16, 50, 420, 0.9, 1.5], ['tanks', 14, 40, 300, 0.8, 1.3], ['marsrots', 34, 60, 900, 0.5, 1.6], ['steenbrok', 90, 26, 600, 0.3, 1.2, 'marsrots']],
  station: [],
}
// bijzondere plekken: [ding, x, z, schaal]
const PLEK = {
  woestijn: [['piramide', -1300, 700, 1.25], ['piramide', -1500, -300, 0.8], ['piramide', 1500, 900, 1]],
  ijs: [['ijsberg', -1650, 100, 1.9]],
  jungle: [['tempel', -900, -300, 1.5], ['tempel', 1450, -1750, 0.9]],
  vulkaan: [],
  strand: [['vuurtoren', -1550, -600, 1.2], ['vuurtoren', 1500, 1350, 1]],
  maan: [['maanbasis', -1900, -900, 2.1], ['fabriek', 1650, 300, 1.9]],
  mars: [['glasstad', 700, 100, 2.3], ['glasstad', -1900, 600, 1.7]],
  station: [],
}
// hier staat straks een blikvanger (hexgl-blikvangers.js): [x, z, straal]
const BLIJF_VRIJ = { ijs: [[700, 1500, 600]], strand: [[950, -1480, 230]], mars: [[850, 2680, 400]] }
function bouwDingen(scene, b, baan, lijn, zij, fijn, borden = []) {
  const kies = toeval(baan.naam.length * 97 + 13), z = zijkanten(lijn), n = lijn.length, half = baan.half, staat = (BLIJF_VRIJ[baan.id] || []).concat(borden.map(p => [p.x, p.z, 95]), borden.map(p => [p.x + p.nx * 130, p.z + p.nz * 130, 60])), overal = zij ? lijn.concat(zij) : lijn; overal.golft = !!baan.golven
  let g = new Bouw(b.zon)
  const af = () => { if (!g.leeg()) { scene.add(g.mesh()); g = new Bouw(b.zon) } }
  for (const [ding, x, zz, s] of PLEK[baan.id]) {
    let y = grondHoogte(baan, overal, x, zz)
    if (baan.id === 'strand') { g.stapel(x, ZEE, zz, [[-30, 190, 0xf7e2ab], [16, 130, 0xf7e2ab], [30, 70, 0x7cc06a]], 11, 0, kies); y = ZEE + 28 }
    DINGEN[ding](g, x, y, zz, s, kies, b.neon); staat.push([x, zz, (ding === 'glasstad' || ding === 'maanbasis' || ding === 'fabriek' ? 130 : 230) * s])
  }
  af()
  for (const [ding, aantal, van, tot, s0, s1, extra] of PLANTEN[baan.id]) {
    const m = Math.round(aantal * (fijn ? 1 : 0.6))
    for (let i = 0, pogingen = 0; i < m && pogingen < m * 9; pogingen++) {
      const q = Math.floor(kies() * n), kant = kies() < 0.5 ? 1 : -1, s = s0 + kies() * (s1 - s0), ruim = { tafelberg: 130, ijsberg: 150, lavapoel: 72, boom: 30, basis: 95, spiegel: 45, tribune: 95, jacht: 70, maanbasis: 160, fabriek: 110, schotel: 50, glasstad: 125, wachttoren: 48, panelen: 95, tanks: 45, marsrots: 105 }[ding] || 20
      const o = (half + van + ruim * s + Math.pow(kies(), 1.4) * (tot - van)) * kant, x = lijn[q][0] + z[q][0] * o, zz = lijn[q][2] + z[q][1] * o
      if (bijBaan(overal, x, zz)[0] < half + van + ruim * s * 0.95) continue   // niet op een ander stuk van de baan
      if (staat.some(p => Math.hypot(p[0] - x, p[1] - zz) < p[2] + 20)) continue
      if (baan.id === 'vulkaan' && VULKANEN.some(v => Math.hypot(x - v[0], zz - v[1]) < v[2])) continue
      const y = grondHoogte(baan, overal, x, zz)
      if (baan.sprong && y < 330) continue   // niet in de kloof
      if (baan.id === 'strand' && (ding === 'jacht' ? y > ZEE - 12 || bijDuik(baan, x, zz, 420) : ding === 'tribune' ? bijDuik(baan, x, zz, 420) : ding !== 'rots' && y < ZEE + 6)) continue
      DINGEN[ding](g, x, ding === 'jacht' || ding === 'tribune' ? ZEE : y, zz, s, kies, extra, [z[q][0] * kant, z[q][1] * kant]); i++
      if (ruim > 100) staat.push([x, zz, ruim * s])
    }
    af()
  }
  if (baan.id === 'vulkaan') for (const [x, zz, r, h] of VULKANEN) {   // met lava die eruit loopt
    const v = new Bouw(b.zon, 'vuurrots'), hoeken = 26, ringen = 11, pt = []
    const y0 = 330, straal = f => r * (1 - 0.8 * Math.pow(f, 0.62)), ruw = toeval(9), bobbel = Array.from({ length: hoeken }, () => 0.93 + ruw() * 0.14)
    for (let k = 0; k <= ringen; k++) for (let i = 0; i < hoeken; i++) { const f = k / ringen, a = i / hoeken * 6.2832; pt.push(v.punt(x + Math.cos(a) * straal(f) * bobbel[i], y0 + h * f * (k === ringen ? 0.96 + ruw() * 0.05 : 1), zz + Math.sin(a) * straal(f) * bobbel[i])) }
    for (let k = 0; k < ringen; k++) for (let i = 0; i < hoeken; i++) {
      const j = (i + 1) % hoeken, lava = [2, 7, 13, 18, 23].includes(i) && k >= (i % 3) + 1, a = [pt[k * hoeken + i], pt[k * hoeken + j], pt[(k + 1) * hoeken + j], pt[(k + 1) * hoeken + i]]
      if (lava && huid.lava) { const L = v.met('lava'); L.vlak(a.map(q => { const p = v.g.vertices[q]; return L.punt(p.x, p.y, p.z) }), 0xffffff, [x, y0 + h * k / ringen, zz], true); continue }
      v.vlak(a, lava ? (k > 5 ? 0xffb02e : 0xff5a14) : mengKleur(0xc0a8a8, 0xffffff, ruw()), [x, y0 + h * k / ringen, zz], lava)
    }
    const m = v.punt(x, y0 + h * 0.88, zz); for (let i = 0; i < hoeken; i++) v.vlak([pt[ringen * hoeken + i], pt[ringen * hoeken + (i + 1) % hoeken], m], [0xff6a1a, 0xff6a1a, 0xffe07a], null, true)
    scene.add(v.mesh())
    const rook = new Bouw(b.zon), kr = toeval(3)   // de rookpluim
    for (let i = 0; i < 9; i++) { const f = i / 9, s = 70 + f * 190; rook.stapel(x + f * f * 420 + (kr() - 0.5) * 60, y0 + h + 40 + f * 640, zz + (kr() - 0.5) * 80, [[-s * 0.5, s * 0.5, 0x5a4a4c], [0, s, 0x6a5759], [s * 0.5, s * 0.6, 0x7a6466], [s * 0.75, 0, 0x7a6466]], 8, kr() * 3, kr) }
    scene.add(rook.mesh({ transparent: true, opacity: 0.55, depthWrite: false }))
  }
}
export const BUIS_HOOG = 62   // zo ver steekt de tunnel boven de lijn uit
function bouwWater(scene, b, baan) {
  const [d, g] = doek(256, 256), kies = toeval(21)
  g.fillStyle = css(b.water[0]); g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 46; i++) {   // golfjes, die aan alle kanten doorlopen
    const x = kies() * 256, y = kies() * 256, l = 20 + kies() * 50; g.strokeStyle = i % 3 ? css(b.water[1]) : 'rgba(255,255,255,.5)'; g.lineWidth = 2 + kies() * 3
    for (const dx of [0, -256]) for (const dy of [0, -256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 9, x + dx + l, y + dy); g.stroke() }
  }
  const map = huid.zee || textuur(d, true), S = huid.zee ? maat.zee : 343, geo = new THREE.Geometry(), R = 12000, vlak = (x0, z0, x1, z1) => {
    const i = geo.vertices.length, p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (const [x, z] of p) geo.vertices.push(new THREE.Vector3(x, ZEE, z))
    geo.faces.push(new THREE.Face4(i, i + 1, i + 2, i + 3)); geo.faceVertexUvs[0].push(p.map(([x, z]) => new THREE.UV(x / S, z / S)))
  }
  // waar de weg het water in gaat, zit een gat in de zee (de kade eromheen dekt het randje af)
  const open = baan.punt.filter(p => p[1] - WEG_ONDER < ZEE + 5 && p[1] + BUIS_HOOG > ZEE - 6), cel = 40
  if (!open.length) vlak(-R, -R, R, R)
  else {
    const x0 = Math.floor(Math.min(...open.map(p => p[0])) / cel - 4) * cel, x1 = Math.ceil(Math.max(...open.map(p => p[0])) / cel + 4) * cel, z0 = Math.floor(Math.min(...open.map(p => p[2])) / cel - 4) * cel, z1 = Math.ceil(Math.max(...open.map(p => p[2])) / cel + 4) * cel
    vlak(-R, -R, R, z0); vlak(-R, z1, R, R); vlak(-R, z0, x0, z1); vlak(x1, z0, R, z1)
    for (let z = z0; z < z1; z += cel) for (let x = x0; x < x1; x += cel) if (!open.some(p => Math.hypot(p[0] - x - cel / 2, p[2] - z - cel / 2) < baan.half + 34)) vlak(x, z, x + cel, z + cel)
  }
  geo.computeFaceNormals()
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
// ——— Neonstad (29 dec 2026): de stad van HexGL, met een brede weg ———
const STAD_KLEUR = {
  neon: { weg: ['#2a2838', '#3c3a4e', '#ffc766'], neon: 0xe85cff, steen: 0x3a3548, rand: [0xff3fd1, 0x2a2440], grond: ['#12092a'], zon: [0.3, 0.8, 0.4], zwevend: true },
  klassiek: { weg: ['#46505c', '#57626f', '#7fd4ff'], neon: 0x4fc3ff, steen: 0xaab4be, rand: [0x2f9bff, 0xe8eef4], grond: ['#39424d'], zon: [0.3, 0.8, 0.4], zwevend: true },
}
// Een gebouw dat in de weg staat, schuift naar de dichtstbijzijnde vrije plek (en wordt zo nodig iets smaller).
// blokken = [x0, x1, z0, z1] per gebouw; geeft per gebouw [schuif x, schuif z, schaal]
export function verplaatsGebouwen(blokken, lijn, vrij, bezet = []) {
  const ver = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3]))
  const maak = ([x0, x1, z0, z1], dx, dz, s) => { const mx = (x0 + x1) / 2 + dx, mz = (z0 + z1) / 2 + dz, b = (x1 - x0) / 2 * s, d = (z1 - z0) / 2 * s; return [mx - b, mx + b, mz - d, mz + d] }
  const staat = [], past = b => lijn.every(p => ver(b, p[0], p[2]) >= vrij) && bezet.every(([x, z, r]) => ver(b, x, z) >= r) && staat.every(q => !q || b[0] > q[1] + 20 || b[1] < q[0] - 20 || b[2] > q[3] + 20 || b[3] < q[2] - 20)
  const uit = blokken.map((b, i) => { const goed = lijn.every(p => ver(b, p[0], p[2]) >= vrij); staat[i] = goed ? b : null; return goed ? [0, 0, 1] : null })
  blokken.forEach((b, i) => {
    if (uit[i]) return
    for (const s of [1, 0.85, 0.7, 0.55]) for (let r = 0; r <= 640; r += 20) for (let k = 0; k < 24; k++) {
      const h = k / 24 * Math.PI * 2, dx = Math.cos(h) * r, dz = Math.sin(h) * r, nu = maak(b, dx, dz, s)
      if (past(nu)) { staat[i] = nu; uit[i] = [dx, dz, s]; return }
    }
    uit[i] = [0, 0, 0]   // nergens plek: weg ermee
  })
  return uit
}
function gebouwenAanDeKant(geos, lijn, vrij, bezet) {
  const huizen = []
  for (const g of geos) {
    const ouder = g.vertices.map((_, i) => i), w = i => { while (ouder[i] !== i) i = ouder[i]; return i }, m = {}
    for (const f of g.faces) for (const x of [f.b, f.c, f.d]) if (x != null) ouder[w(x)] = w(f.a)
    g.vertices.forEach((v, i) => { (m[w(i)] = m[w(i)] || []).push(v) })
    huizen.push(...Object.values(m))
  }
  const blok = h => [Math.min(...h.map(v => v.x)), Math.max(...h.map(v => v.x)), Math.min(...h.map(v => v.z)), Math.max(...h.map(v => v.z))], blokken = huizen.map(blok)
  verplaatsGebouwen(blokken, lijn, vrij, bezet).forEach(([dx, dz, s], i) => { const [x0, x1, z0, z1] = blokken[i], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; for (const v of huizen[i]) { v.x = mx + (v.x - mx) * s + dx; v.z = mz + (v.z - mz) * s + dz; if (!s) v.y = -9000 } })
  for (const g of geos) { g.computeBoundingSphere(); g.verticesNeedUpdate = true }
  return huizen.map(blok)
}
// het wegdek van Neonstad: het stuk met de rijbaan uit het plaatje van de weg (Marcels eigen, of bij Klassiek dat van HexGL)
function stadDek(img) {
  const [d, g] = doek(1024, 1024), b = img.naturalWidth || img.width, h = img.naturalHeight || img.height
  g.drawImage(img, 0, h * 0.3035, b * 0.7, h * 0.695, 0, 0, 1024, 1024)
  return d
}
// de botsingskaart pas uitrekenen als iemand hem vraagt (hexgl-ui.js doet dat terwijl de plaatjes binnenkomen)
const eenKeer = maak => { let k = null; return () => k || (k = maak()) }
export function maakStad(bezet) {
  const baan = baanVan('stad'), { lijn } = lijnVan('stad'), kaart = eenKeer(() => maakKaart(baan, lijn))
  return Object.assign(bkcore.hexgl.tracks.Cityscape, {
    kiesBestanden(d) {   // de smalle weg en de strepen van HexGL zijn niet meer nodig (de plaatjes wel)
      const uit = {}
      for (const [soort, lijst] of Object.entries(d)) uit[soort] = Object.fromEntries(Object.entries(lijst).filter(([k]) => soort === 'analysers' ? false : soort === 'geometries' ? !/^(bonus\.base|track\.cityscape|track\.cityscape\.bonus\.speed)$/.test(k) : !/^(bonus\.base|track\.cityscape)\.(normal|specular)$/.test(k)))
      for (const [plek, plaatje] of huidLijst('stad', STAD_HUID)) uit.textures['huid.' + plek] = huidPad(plaatje)
      return uit
    },
    kaartVan: soort => soort === 'height' ? kaart().hoogte : kaart().botsing,
    wegBreed(ctx, scene) {
      laadHuiden(this.lib, ctx.neon ? huidLijst('stad', STAD_HUID) : [])   // Klassiek blijft de stad van HexGL
      this.gebouwen = gebouwenAanDeKant(['scrapers1', 'scrapers2'].map(k => this.lib.get('geometries', 'track.cityscape.' + k)), lijn, baan.half + 34, bezet)
      const plaatje = k => (this.lib.get('textures', k) || {}).image, weg = plaatje('track.cityscape.diffuse'), strook = plaatje('bonus.base.diffuse')
      const b = { ...(ctx.neon ? STAD_KLEUR.neon : STAD_KLEUR.klassiek), eigenPoort: true }
      if (weg && !ctx.neon) b.dek = stadDek(weg)   // Neon nacht: het zeshoekige wegdek van Marcels nieuwe ontwerp
      if (strook) { const [d, g] = doek(512, 512); g.drawImage(strook, 0, 0, 512, 512); b.plaatje = new THREE.MeshBasicMaterial({ map: textuur(d, true) }) }
      const extra = bouwWeg(scene, b, baan, lijn, null); this.beweeg = dt => { for (const f of extra.bewegen) f(dt) }
      // de startpoort van HexGL, uitgerekt tot over de brede weg (bij de start kijk je recht naar +z)
      const S = baan.half / 40 * 1.06, x = lijn[START_PUNT][0], y = lijn[START_PUNT][1]
      for (const [k, m] of [['start', this.materials.start], ['start.banner', this.materials.startBanner]]) { const p = ctx.createMesh(scene, this.lib.get('geometries', 'track.cityscape.' + k), x * (1 - S), -5 + (y - WEG_ONDER) * (1 - 1.5), lijn[START_PUNT][2] + 634, m); p.scale.set(S, 1.5, 1); p.doubleSided = true }
    },
  })
}

export function maakBiomBaan(baan) {
  const b = BIOMEN[baan.id], { lijn, zij } = lijnVan(baan.id), kaart = eenKeer(() => maakKaart(baan, lijn, zij)), bewegen = [], overal = zij ? lijn.concat(zij) : lijn; overal.golft = !!baan.golven
  baan = { ...baan, punt: lijn }
  const track = Object.create(bkcore.hexgl.tracks.Cityscape)
  return Object.assign(track, {
    name: baan.id, materials: {}, eigenBaan: baan, biom: b, spawn: { x: lijn[0][0], y: lijn[0][1], z: lijn[0][2] }, spawnRotation: { x: 0, y: 0, z: 0 },
    // van de bestanden van HexGL alleen het schip, de vlam en de meters laden: de stad is hier niet
    kiesBestanden(d) {
      const uit = {}
      for (const [soort, lijst] of Object.entries(d)) uit[soort] = Object.fromEntries(Object.entries(lijst).filter(([k]) => !/^(track\.|bonus\.|skybox\.)/.test(k)))
      for (const [plek, plaatje] of huidLijst(baan.id, b.huid)) uit.textures['huid.' + plek] = huidPad(plaatje)
      return uit
    },
    kaartVan: soort => soort === 'height' ? kaart().hoogte : kaart().botsing,
    bouwBaan(ctx, scene, quality, camera) {
      const fijn = quality > 0
      b.grof = !fijn; laadHuiden(this.lib, huidLijst(baan.id, b.huid))
      scene.fog = new THREE.Fog(b.mist, b.mistVan * 0.35, 4300)
      bewegen.length = 0
      if (!b.binnen) bouwGrond(scene, b, baan, overal, fijn)
      if (b.water) bewegen.push(bouwWater(scene, b, baan))
      this.reclame = null
      let plekken = []
      if (huid.reclame && RECLAME[baan.id].aantal) {   // reclameborden (29 dec 2026): eerst hun plek, dan komt er niets voor te staan
        const grond = (x, z) => grondHoogte(baan, overal, x, z), dicht = (BLIJF_VRIJ[baan.id] || []).concat(PLEK[baan.id].map(([ding, x, z, s]) => [x, z, 230 * s]))
        plekken = kiesPlekken({ lijn, zij, half: baan.half, vormen: baan.vormen, ...RECLAME[baan.id], grond, vrij: (x, z, r) => !dicht.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + r) && !bijDuik(baan, x, z, 420) })
        this.reclame = bouwBorden({ scene, id: baan.id, lijn, half: baan.half, Bouw, zon: b.zon, map: huid.reclame, plekken, voet: baan.id === 'strand' ? ZEE - 60 : null })
      }
      this.holo = null
      if (huid.holo) {   // hologrammen (29 dec 2026), een stuk van de reclameborden vandaan
        const grond = (x, z) => grondHoogte(baan, overal, x, z), dicht = (BLIJF_VRIJ[baan.id] || []).concat(PLEK[baan.id].map(([ding, x, z, s]) => [x, z, 230 * s]))
        const holo = holoPlekken({ id: baan.id, lijn, zij, half: baan.half, vormen: baan.vormen, borden: plekken, grond, vrij: (x, z, r) => !dicht.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + r) })
        const h = bouwHolo({ scene, camera, id: baan.id, lijn, half: baan.half, Bouw, zon: b.zon, map: huid.holo, plekken: holo }); this.holo = h.lijst; bewegen.push(h.beweeg); plekken = plekken.concat(holo)
      }
      bouwDingen(scene, b, baan, lijn, zij, fijn, plekken)
      const extra = bouwWeg(scene, b, baan, lijn, zij); bewegen.push(...extra.bewegen)
      KLOK.t = 0; bewegen.push(dt => { KLOK.t += dt })
      bewegen.push(...bouwBlikvangers({ scene, camera, b, baan, lijn, zij, Bouw, zijkanten, grond: (x, z) => grondHoogte(baan, overal, x, z), DINGEN, toeval, textuur, doek, huidVan, reclameKlaar: lijst => { this.reclame = lijst }, vrij: (x, z, r) => bijBaan(overal, x, z)[0] > baan.half + r }))
      if (b.deeltje && fijn) bewegen.push(bouwDeeltjes(scene, b, camera))
    },
    maakLucht(quality) {
      const t = new THREE.Texture(maakLucht(b, quality > 0 ? 512 : 256), new THREE.CubeRefractionMapping()); t.flipY = false; t.needsUpdate = true
      return t
    },
    beweeg(dt) { for (const f of bewegen) f(dt) },
  })
}
