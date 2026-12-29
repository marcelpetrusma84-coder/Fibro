// hexgl-reclame.js (29 dec 2026, Marcel) - reclameborden langs de weg in HexGP 🏁, met verzonnen merken die bij de baan passen.
// De plaatjes maakte Marcel (tests/gen/hexgp_reclame.py knipt ze): per baan één plaatje van 2 bij 4 borden.
//
//   RECLAME          per baan: de merken (in de volgorde van het plaatje), welke we overslaan, hoeveel borden en hoe ze eruitzien
//   borden(id)       de nummers (0 tot 7) van de borden die we gebruiken
//   bordUv(nr)       waar bord nr in het plaatje staat: [linksonder, rechtsonder, rechtsboven, linksboven]
//   kiesPlekken(…)   zoekt plekken naast de weg waar je het bord goed ziet aankomen → [{ i, kant, x, y, z, … }]
//   bouwBorden(…)    zet de borden neer (één plaatje, dus één keer tekenen voor alle borden samen)
// In Ruimtedok hangen ze aan de wanden en het plafond: dat doet station() in hexgl-blikvangers.js, met borden() en bordUv().
import { WEG_ONDER } from './hexgl-banen.js?v=1'

export const RECLAME = {
  // sla: deze naam bestaat echt (nagezocht op 29 dec 2026), dus dat bord hangen we niet op
  stad: { merken: ['ZOOMBREW', 'RAMENBOT', 'GLOWPAW', 'HOVRIQ', 'NITE OWLO', 'BLINKWEAR', 'CHIPCHOMP', 'SKYNAP'], sla: [7], aantal: 9, boven: [0.578, 0.765], paal: 0x3a3158, rand: 0xff3fd1, licht: true, metaal: 'stadmetaal', leeg: [[0.71, 0.8]], hoog: 48 },
  station: { merken: ['ORBIGULP', 'THRUSTRIX', 'GRAVIGRUB', 'COMETWASH', 'STARLUGG', 'HULLFIX', 'WARPNAP', 'NEBULOLLY'], sla: [], aantal: 0 },
  strand: { merken: ['COCOZOOM', 'SHELLSCOOP', 'WAVOLA', 'SUNSPLAT', 'FLIPFIN', 'CRABBOLINO', 'PALMPOP', 'TIDEGLIDE'], sla: [4], aantal: 8, paal: 0xf4f6f8, rand: 0xff7ac0, leeg: [], hoog: 48 },
  woestijn: { merken: ['CACTIFIZZ', 'MIRAGOTEL', 'SCORCHOLA', 'GRITGONE', 'DUNEDOGGO', 'TURBINOX', 'SIPSTONE', 'BOLTBARN'], sla: [7], aantal: 7, paal: 0x8a6a50, rand: 0x9a6a48, metaal: 'metaal', leeg: [[0.4, 0.46], [0.54, 0.67]], hoog: 48 },
  mars: { merken: ['DOMEHOMEY', 'SPUDNAUT', 'RUSTBREW', 'AQUAROCKO', 'DRILLDOGGO', 'STORMSHUT', 'REDLEAFY', 'OLYMPEAK'], sla: [], aantal: 7, paal: 0x6a625e, rand: 0xffa03c, licht: true, metaal: 'dok', leeg: [[0.14, 0.3]], hoog: 48 },
  maan: { merken: ['LUNACRUNCHY', 'CRATERPOP', 'HOPPABOOT', 'ROVERIGO', 'OXYBREEZY', 'EARTHVUE', 'DUSTAWAYO', 'CHEEZOMOON'], sla: [], aantal: 6, paal: 0xd8dde2, rand: 0x6fd8ff, licht: true, metaal: 'dok', leeg: [[0.66, 0.78]], hoog: 48 },
}
export const borden = id => (RECLAME[id] ? RECLAME[id].merken.map((m, i) => i).filter(i => !RECLAME[id].sla.includes(i)) : [])
export function bordUv(nr) { const r = 0.004, u = nr % 2 / 2, v = 1 - Math.floor(nr / 2) / 4; return [[u + r, v - 0.25 + r], [u + 0.5 - r, v - 0.25 + r], [u + 0.5 - r, v - r], [u + r, v - r]] }

export const BREED = 190, HOOG = 95, DRAAI = 0.3   // een bord is 190 bij 95 en staat iets naar de weg toe gedraaid
const KIJK = 13   // zoveel punten van de lijn (van 40) rijd je op het bord af
// vrij(x, z, straal) = staat daar niets anders; grond(x, z) = hoe hoog het landschap daar is
export function kiesPlekken({ lijn, zij = null, half, aantal, leeg = [], hoog = 26, vormen = [], vrij = () => true, grond = () => -1e4 }) {
  const n = lijn.length, uit = [], overal = zij ? lijn.concat(zij) : lijn, op = i => lijn[(i % n + n) % n]
  for (let v = 0; v < aantal; v++) {
    let beste = null
    for (let i = Math.floor(v * n / aantal) + 4; i < Math.floor((v + 1) * n / aantal) - 4; i++) {
      const f = i / n; if (i < 14 || i > n - 8 || leeg.some(([a, b]) => f > a && f < b) || vormen.some(q => i > q.van - 3 && i < q.tot + 3)) continue   // (niet langs een looping, buis of kombocht)
      const p = op(i), a = op(i - 1), b = op(i + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, vx = (b[0] - a[0]) / l, vz = (b[2] - a[2]) / l   // vooruit
      const k0 = op(i - KIJK), k1 = op(i - KIJK + 2), kl = Math.hypot(k1[0] - k0[0], k1[2] - k0[2]) || 1
      for (const kant of [1, -1]) {   // 1 = links van de weg
        const o = half + 30 + BREED / 2, x = p[0] + vz * o * kant, z = p[2] - vx * o * kant, y = p[1] - WEG_ONDER + hoog
        const c = Math.cos(DRAAI), s = Math.sin(DRAAI) * kant, ax = -vz * c + vx * s, az = vx * c + vz * s   // van links naar rechts over het bord
        const h = [-1, 0, 1].map(e => [x + ax * BREED / 2 * e, z + az * BREED / 2 * e])
        // hoe recht staat het voor je als je eraan komt? Kan deze plek niet meer winnen, dan slaan we het dure rekenwerk hieronder over
        const dx = x - k0[0], dz = z - k0[2], d = Math.hypot(dx, dz) || 1, hoek = Math.acos(Math.max(-1, Math.min(1, (dx * (k1[0] - k0[0]) + dz * (k1[2] - k0[2])) / kl / d))), klim = Math.abs(p[1] - k0[1]) * 0.0008
        if (beste && hoek + klim >= beste.score) continue
        if (overal.some(q => { const r = (q[3] || half) + 12; return h.some(([hx, hz]) => (q[0] - hx) * (q[0] - hx) + (q[2] - hz) * (q[2] - hz) < r * r) })) continue   // nooit op of boven een stuk weg
        if (!vrij(x, z, BREED / 2 + 14)) continue
        const g = Math.max(...h.map(([hx, hz]) => grond(hx, hz))); if (g > y - 4) continue   // niet in een berg
        // een klein beetje straf als het landschap ervoor hoger is
        let dichtbij = 0; for (let t = 0.3; t < 0.95; t += 0.16) if (grond(k0[0] + dx * t, k0[2] + dz * t) > k0[1] + (y - k0[1]) * t + 14) dichtbij++
        const score = hoek + dichtbij * 0.4 + klim
        if (!beste || score < beste.score) beste = { score, i, kant, x, y, z, ax, az, nx: -vx * c - vz * s, nz: -vz * c + vx * s, grond: g }
      }
    }
    if (beste) uit.push(beste)
  }
  return uit
}

// d: { scene, id, lijn, half, Bouw, zon, map (het plaatje), plekken, voet (hoe diep de palen gaan, bijvoorbeeld de zee) }
export function bouwBorden({ scene, id, lijn, half, Bouw, zon, map, plekken, voet = null, mist = true }) {
  const R = RECLAME[id]; if (!R || !map) return null
  const nrs = borden(id), g = new Bouw(zon), M = R.metaal ? g.met(R.metaal) : g, geo = new THREE.Geometry(), lijst = []
  const bord = (x, y, z, ax, az, nx, nz, B, H, nr) => {   // het plaatje, een plaat erachter en een lijst eromheen
    const q = (u, h, v = 0) => [x + ax * u * B / 2 + nx * v, y + h * H, z + az * u * B / 2 + nz * v], n = geo.vertices.length
    for (const c of [q(-1, 0, 7), q(1, 0, 7), q(1, 1, 7), q(-1, 1, 7)]) geo.vertices.push(new THREE.Vector3(...c))
    geo.faces.push(new THREE.Face4(n, n + 1, n + 2, n + 3)); geo.faceVertexUvs[0].push(bordUv(nr).map(v => new THREE.UV(...v)))
    M.vlak([q(1, -0.02, -4), q(-1, -0.02, -4), q(-1, 1.02, -4), q(1, 1.02, -4)].map(p => M.punt(...p)), R.paal, [x + nx * 40, y + H / 2, z + nz * 40])
    const e = [q(-1, 0), q(1, 0), q(1, 1), q(-1, 1)]; for (let i = 0; i < 4; i++) { M.balk(e[i], e[(i + 1) % 4], 7, R.paal); if (R.licht) g.balk(e[i].map((w, k) => w + [nx, 0, nz][k] * 8), e[(i + 1) % 4].map((w, k) => w + [nx, 0, nz][k] * 8), 2.4, R.rand, true) }
    if (!R.licht) for (const i of [0, 2]) g.balk(e[i].map((w, k) => w + [nx, 0, nz][k] * 8), e[i + 1].map((w, k) => w + [nx, 0, nz][k] * 8), 3, R.rand)
    lijst.push({ nr, merk: R.merken[nr], x, y, z })
    return q
  }
  plekken.forEach((p, v) => {
    const q = bord(p.x, p.y, p.z, p.ax, p.az, p.nx, p.nz, BREED, HOOG, nrs[(v * 3 + (v >> 3)) % nrs.length]), diep = voet !== null ? voet : p.grond
    if (p.y - diep < 420) for (const u of [-0.62, 0.62]) { const a = q(u, 0.9, -8); M.balk([a[0], diep - 20, a[2]], a, 9, R.paal) }
    else {   // te hoog voor palen (Neonstad): twee armen naar de weg
      const w = lijn[p.i], y = w[1] - WEG_ONDER - 6; for (const u of [-0.5, 0.5]) { const a = q(u, 0.7, -8), l = Math.hypot(w[0] - p.x, w[2] - p.z), t = (l - half - 6) / l, b = [p.x + (w[0] - p.x) * t, y, p.z + (w[2] - p.z) * t]; M.balk([a[0], y - 10, a[2]], a, 9, R.paal); M.balk([a[0], y - 6, a[2]], b, 9, R.paal) }
    }
  })
  for (const f of R.boven || []) {   // boven de weg, aan een poort
    const n = lijn.length, i = Math.round(f * n), p = lijn[i], a = lijn[i - 1], b = lijn[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), vx = (b[0] - a[0]) / l, vz = (b[2] - a[2]) / l, W = half + 24, y = p[1] - WEG_ONDER, om = (o, h) => [p[0] + vz * o, y + h, p[2] - vx * o]
    for (const k of [1, -1]) { M.balk(om(W * k, -30), om(W * k, 222), 16, R.paal); g.balk(om((W - 9) * k, 10), om((W - 9) * k, 206), 3, R.rand, true) }
    M.balk(om(-W, 216), om(W, 216), 14, R.paal); M.balk(om(-W, 104), om(W, 104), 10, R.paal)
    bord(p[0], y + 109, p[2], -vz, vx, -vx, -vz, 204, 102, nrs[(lijst.length * 3 + 1) % nrs.length])
  }
  geo.computeFaceNormals(); geo.computeBoundingSphere()
  const vlak = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, fog: mist })); vlak.doubleSided = false; scene.add(vlak)
  const m = g.mesh({ fog: mist }); if (!mist) m.children.forEach(k => { k.material.fog = false }); scene.add(m)
  return lijst
}
