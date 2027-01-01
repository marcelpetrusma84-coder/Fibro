// Waar de dorpjes liggen en hoe ze eruitzien. Alles volgt uit de plek op de kaart, dus een dorp is altijd hetzelfde.
const w = (x, z, n = 1) => { const v = Math.sin(x * 127.1 + z * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v) }
export const VAK = 160, VLAK = 27, RAND = 38, vlakVan = d => d.kasteel ? VLAK + 11 : VLAK   // zo ver is het vlak rond het midden
const VOOR = ['Eiken', 'Beuken', 'Linden', 'Molen', 'Bever', 'Kastanje', 'Zaag', 'Berken', 'Dennen', 'Spaander', 'Hout', 'Essen', 'Hamer', 'Knoest'], NA = ['dam', 'dorp', 'veen', 'hoek', 'berg', 'brug', 'rode', 'loo', 'wijk', 'daal']
const VAST = { '-1,0': [-100, 5, 0, 'Houtdorp'], '0,-1': null, '0,0': [105, 85, 0, 'Ridderburcht', true], '-1,-1': null }   // het eerste dorp ligt aan de weg naar het westen
const bewaard = new Map()
// Het dorp in dit vak (160 bij 160), of null.
export function dorpVak(i, k) {
  const s = i + ',' + k; if (bewaard.has(s)) return bewaard.get(s)
  let d = null
  if (s in VAST) { const v = VAST[s]; if (v) d = { id: s, x: v[0], z: v[1], h: v[2], naam: v[3], kasteel: !!v[4] } }
  else if (w(i, k, 90) < 0.72 && Math.abs(i) < 62 && Math.abs(k) < 62) d = { id: s, x: i * VAK + 45 + Math.floor(w(i, k, 91) * 70), z: k * VAK + 45 + Math.floor(w(i, k, 92) * 70), h: Math.floor(w(i, k, 93) * 3), naam: VOOR[Math.floor(w(i, k, 94) * VOOR.length)] + NA[Math.floor(w(i, k, 95) * NA.length)] }
  else if (w(i, k, 90) > 0.84 && Math.abs(i) < 62 && Math.abs(k) < 62) d = { id: s, x: i * VAK + 50 + Math.floor(w(i, k, 91) * 60), z: k * VAK + 50 + Math.floor(w(i, k, 92) * 60), h: Math.floor(w(i, k, 93) * 3), naam: ['Draken', 'Ridder', 'Valken', 'Leeuwen', 'Zwaard', 'Raven', 'Beren'][Math.floor(w(i, k, 94) * 7)] + ['burcht', 'slot', 'stein', 'toren', 'vesting'][Math.floor(w(i, k, 95) * 5)], kasteel: true }
  if (d && Math.abs(d.x - 7) < 90 && s !== '-1,0') d = null   // niet in de rivier
  if (d && d.kasteel) { d.baas = s !== '0,0' && (s === '-1,-3' || w(i, k, 96) < 0.5) ? 'reus' : 'draak'; d.schat = [d.x, d.h, d.z - 10] } else if (d) d.molen = [d.x + 9, d.h + 8, d.z - 17]
  bewaard.set(s, d); return d
}
export const dorpBij = (x, z) => dorpVak(Math.floor(x / VAK), Math.floor(z / VAK))
export function dorpenRond(x, z, r) { const uit = []; for (let i = Math.floor((x - r) / VAK); i <= Math.floor((x + r) / VAK); i++) for (let k = Math.floor((z - r) / VAK); k <= Math.floor((z + r) / VAK); k++) { const d = dorpVak(i, k); if (d && Math.hypot(d.x - x, d.z - z) < r) uit.push(d) } return uit }

const HOUT = 1, PAD = 2, GRAS = 3, STAM = 4, BLAD = 5, WATER = 6, ROOD = 10, BLAUW = 11, GEEL = 12, GROEN = 13, EIK = 14, RAAM = 15, KIST = 16, WERKBANK = 17, LEEG = 0
// Alle blokjes van een dorp: zet(x, y, z, soort)
export function bouwDorp(d, zet) {
  if (d.kasteel) return bouwKasteel(d, zet)
  const { x: cx, z: cz, h: H } = d, r = n => w(cx, cz, n), vlak = (a, b, c, e, y, s) => { for (let x = a; x <= b; x++) for (let z = c; z <= e; z++) zet(x, y, z, s) }
  vlak(cx - 24, cx + 24, cz - 1, cz + 1, H - 1, PAD); vlak(cx - 1, cx + 1, cz - 23, cz + 23, H - 1, PAD); vlak(cx - 5, cx + 5, cz - 5, cz + 5, H - 1, PAD)
  // de waterput
  vlak(cx - 1, cx + 1, cz - 1, cz + 1, H, EIK); zet(cx, H, cz, WATER); for (const a of [-1, 1]) for (const b of [-1, 1]) { zet(cx + a, H + 1, cz + b, STAM); zet(cx + a, H + 2, cz + b, STAM) } vlak(cx - 1, cx + 1, cz - 1, cz + 1, H + 3, ROOD); zet(cx, H + 4, cz, ROOD)
  for (const a of [-5, 5]) for (const b of [-5, 5]) { zet(cx + a, H, cz + b, EIK); zet(cx + a, H + 1, cz + b, EIK); zet(cx + a, H + 2, cz + b, GEEL) }   // lantaarns
  const boom = (x, z) => { for (let y = 0; y < 3; y++) zet(x, H + y, z, STAM); for (const [y, n] of [[2, 1], [3, 2], [4, 1], [5, 0]]) for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.abs(a) + Math.abs(b) <= n && !(y === 2 && !a && !b)) zet(x + a, H + y, z + b, BLAD) }
  // een huis van 7 bij 6; kant = -1: voordeur aan de zuidkant, 1: aan de noordkant
  function huis(mx, mz, kant, n) {
    const x0 = mx - 3, z0 = mz - 3, x1 = x0 + 6, z1 = z0 + 5, schuur = r(n) < 0.2, hoog = !schuur && r(n) > 0.72 ? 5 : 3, muur = schuur ? ROOD : [HOUT, HOUT, GEEL, BLAUW][Math.floor(r(n + 1) * 4)], dak = schuur ? EIK : [ROOD, ROOD, BLAUW, GROEN][Math.floor(r(n + 2) * 4)] === muur ? ROOD : [ROOD, ROOD, BLAUW, GROEN][Math.floor(r(n + 2) * 4)]
    const voor = kant < 0 ? z1 : z0, achter = kant < 0 ? z0 : z1
    vlak(x0, x1, z0, z1, H - 1, EIK); for (let z = voor; kant < 0 ? z < cz - 1 : z > cz + 1; z -= kant) zet(mx, H - 1, z, PAD)
    for (let y = 0; y < hoog; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const randx = x === x0 || x === x1, randz = z === z0 || z === z1; zet(x, H + y, z, randx && randz ? EIK : randx || randz ? muur : LEEG) }
    if (schuur) { for (let x = mx - 1; x <= mx + 1; x++) for (let y = 0; y < 2; y++) zet(x, H + y, voor, LEEG); for (const [a, b, c] of [[x0 + 1, 0, 1], [x0 + 1, 0, 2], [x0 + 1, 1, 1], [x1 - 1, 0, 1]]) zet(a, H + b, achter - kant * c, GEEL); zet(x1 - 1, H, achter - kant * 2, WERKBANK); zet(mx, H, achter - kant, KIST) }
    else {
      zet(mx, H, voor, LEEG); zet(mx, H + 1, voor, LEEG)
      for (let v = 1; v < hoog; v += 2) { if (v > 1) zet(mx, H + v, voor, RAAM); for (const a of [x0 + 1, x1 - 1]) zet(a, H + v, voor, RAAM); for (const a of [mx - 1, mx + 1]) zet(a, H + v, achter, RAAM); for (const a of [x0, x1]) for (const b of [z0 + 2, z0 + 3]) zet(a, H + v, b, RAAM) }
      zet(x0 + 1, H, achter - kant, BLAUW); zet(x0 + 2, H, achter - kant, HOUT); zet(x1 - 1, H, achter - kant, EIK); zet(x0 + 1, H, achter - kant * 3, r(n + 5) < 0.6 ? KIST : EIK); if (r(n + 6) < 0.3) zet(x1 - 1, H, achter - kant * 3, WERKBANK)   // bed, kastje en soms een kist of werkbank
      if (hoog === 5) for (let x = x0 + 1; x < x1; x++) for (let z = z0 + 1; z < z1; z++) if (x > x0 + 1) zet(x, H + 2, z, EIK)
    }
    for (let i = 0; i < 4; i++) { for (let x = x0 - 1; x <= x1 + 1; x++) { zet(x, H + hoog + i, z0 - 1 + i, dak); zet(x, H + hoog + i, z1 + 1 - i, dak) } for (let z = z0 + i; z <= z1 - i; z++) for (const x of [x0, x1]) zet(x, H + hoog + i, z, i === 1 && !schuur && (z === z0 + 2 || z === z0 + 3) ? RAAM : muur) }
    if (!schuur) for (let y = hoog; y < hoog + 5; y++) zet(x1 - 1, H + y, achter - kant, y === hoog + 4 ? ROOD : EIK)
  }
  const plekken = [[-20, -1], [-11, -1], [11, -1], [20, -1], [-20, 1], [-11, 1], [11, 1], [20, 1]]
  plekken.forEach(([a, kant], i) => { if (r(20 + i) < 0.14 && i) { boom(cx + a - 1, cz + kant * 8); boom(cx + a + 3, cz + kant * 6) } else huis(cx + a, cz + kant * 8 + (kant > 0 ? 0 : 0), kant, 30 + i * 3) })
  // de molen
  const [mx, , zf] = d.molen, mz = zf
  for (let y = 0; y < 10; y++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const hoek = Math.abs(a) === 2 && Math.abs(b) === 2, kant = Math.abs(a) === 2 || Math.abs(b) === 2; if (hoek && y > 3) continue; zet(mx + a, H + y, mz + b, hoek ? EIK : kant ? (y % 4 === 2 && (!a || !b) ? RAAM : HOUT) : LEEG) }
  zet(mx, H, mz + 2, LEEG); zet(mx, H + 1, mz + 2, LEEG); zet(mx, H + 2, mz + 2, HOUT); zet(mx, H + 8, mz + 2, EIK)
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (Math.abs(a) + Math.abs(b) < 4) zet(mx + a, H + 10, mz + b, ROOD); if (Math.abs(a) < 2 && Math.abs(b) < 2) zet(mx + a, H + 11, mz + b, ROOD) } zet(mx, H + 12, mz, ROOD)
  for (let z = mz + 3; z < cz - 4; z++) zet(mx, H - 1, z, PAD); vlak(cx + 2, mx, cz - 5, cz - 4, H - 1, PAD)
  // een akker met een hek
  const ax = cx - 14, az = cz + 15; vlak(ax, ax + 10, az, az + 6, H - 1, EIK); for (let z = az + 1; z < az + 6; z += 2) for (let x = ax + 1; x < ax + 10; x++) zet(x, H, z, w(x, z, 7) > 0.25 ? GEEL : GROEN)
  for (let x = ax; x <= ax + 10; x += 2) { zet(x, H, az, STAM); zet(x, H, az + 6, STAM) } for (let z = az; z <= az + 6; z += 2) { zet(ax, H, z, STAM); zet(ax + 10, H, z, STAM) }
  for (const [a, b] of [[-7, -17], [-15, -16], [20, -18], [7, 17], [14, 18]]) boom(cx + a, cz + b)
}
// Een kasteel: een muur met vier torens, een poort met een brug aan de zuidkant, en een grote toren met schatkisten.
function bouwKasteel(d, zet) {
  const { x: cx, z: cz, h: H } = d, steen = (x, y, z) => (Math.floor((x + y * 2 + z) / 2) + y) % 3 === 0 ? EIK : HOUT, vlak = (a, b, c, e, y, s) => { for (let x = a; x <= b; x++) for (let z = c; z <= e; z++) zet(x, y, z, s) }
  vlak(cx - 13, cx + 13, cz - 13, cz + 13, H - 1, PAD); vlak(cx - 1, cx + 1, cz + 14, cz + 25, H - 1, PAD); vlak(cx - 7, cx + 7, cz + 20, cz + 26, H - 1, PAD)
  // de gracht, met een houten brug
  for (let x = cx - 19; x <= cx + 19; x++) for (let z = cz - 19; z <= cz + 19; z++) { const m = Math.max(Math.abs(x - cx), Math.abs(z - cz)); if (m >= 18 && !(Math.abs(x - cx) <= 2 && z > cz)) zet(x, H - 1, z, WATER); if (m >= 18 && Math.abs(x - cx) <= 2 && z > cz) zet(x, H - 1, z, EIK) }
  // muren met kantelen, en een looppad erachter
  for (let i = -14; i <= 14; i++) for (const [x, z] of [[cx + i, cz - 14], [cx + i, cz + 14], [cx - 14, cz + i], [cx + 14, cz + i]]) { for (let y = 0; y < 5; y++) zet(x, H + y, z, steen(x, y, z)); if (i % 2 === 0) zet(x, H + 5, z, EIK) }
  for (let i = -13; i <= 13; i++) { zet(cx + i, H + 3, cz - 13, EIK); zet(cx - 13, H + 3, cz + i, EIK); zet(cx + 13, H + 3, cz + i, EIK) }
  for (let i = 0; i < 4; i++) for (let z = 0; z < 2; z++) for (let y = 0; y <= i; y++) zet(cx - 8 - i, H + y, cz - 12 + z, HOUT)   // trap naar de muur
  const toren = (mx, mz, r, hoog, kl) => {
    for (let y = 0; y < hoog; y++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const rand = Math.abs(a) === r || Math.abs(b) === r, raam = y % 4 === 3 && (!a || !b) && y > 2; zet(mx + a, H + y, mz + b, rand ? raam ? RAAM : steen(mx + a, y, mz + b) : y === hoog - 1 ? EIK : LEEG) }
    for (let a = -r - 1; a <= r + 1; a++) for (let b = -r - 1; b <= r + 1; b++) { const rand = Math.abs(a) === r + 1 || Math.abs(b) === r + 1; if (rand) { zet(mx + a, H + hoog, mz + b, EIK); if ((a + b) % 2 === 0) zet(mx + a, H + hoog + 1, mz + b, EIK) } }
    if (kl) { for (let y = 0; y < 4; y++) zet(mx, H + hoog + y, mz, STAM); for (let x = 1; x < 4; x++) for (let y = 2; y < 4; y++) if (x < 3 || y === 3) zet(mx + x, H + hoog + y, mz, kl) }
  }
  for (const [a, b] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { toren(cx + a, cz + b, 2, 9, ROOD); const ix = cx + a - Math.sign(a) * 2; zet(ix, H, cz + b, LEEG); zet(ix, H + 1, cz + b, LEEG) }
  // de poort: twee torens en een boog ertussen
  toren(cx - 4, cz + 14, 1, 7); toren(cx + 4, cz + 14, 1, 7); for (let x = cx - 2; x <= cx + 2; x++) for (let y = 0; y < 7; y++) zet(x, H + y, cz + 14, y < 4 && Math.abs(x - cx) < 2 || y < 3 && Math.abs(x - cx) < 2 ? LEEG : y === 4 ? EIK : y === 6 && (x - cx) % 2 ? LEEG : steen(x, y, cz + 14)); for (let x = cx - 1; x <= cx + 1; x++) zet(x, H + 3, cz + 14, x === cx ? LEEG : EIK)
  // de grote toren achterin, met de schat
  for (let y = 0; y < 8; y++) for (let a = -5; a <= 5; a++) for (let b = -3; b <= 3; b++) { const rand = Math.abs(a) === 5 || Math.abs(b) === 3; zet(cx + a, H + y, cz - 9 + b, rand ? y % 4 === 2 && a % 2 === 0 && Math.abs(a) < 5 && b === 3 && a ? RAAM : steen(cx + a, y, cz + b) : y === 7 ? EIK : LEEG) }
  for (let a = -6; a <= 6; a++) for (let b = -4; b <= 4; b++) if (Math.abs(a) === 6 || Math.abs(b) === 4) { zet(cx + a, H + 7, cz - 9 + b, EIK); if ((a + b) % 2 === 0) zet(cx + a, H + 8, cz - 9 + b, EIK) }
  for (let y = 0; y < 3; y++) for (let a = -1; a <= 1; a++) zet(cx + a, H + y, cz - 6, LEEG); vlak(cx - 1, cx + 1, cz - 11, cz - 6, H - 1, ROOD)
  for (const a of [-3, 0, 3]) zet(cx + a, H, cz - 11, KIST); zet(cx + 4, H, cz - 7, WERKBANK); for (const a of [-2, 2]) { zet(cx + a, H, cz - 5, EIK); zet(cx + a, H + 1, cz - 5, GEEL) }
}
