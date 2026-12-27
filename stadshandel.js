// stadshandel.js - spullen maken, voertuigen kopen en handelen in Stekstad 🏙️ (27 dec 2026, Marcel: "ik wil ook dat je dan
// vrachtwagens, vliegtuigen of schepen moet kopen om te kunnen handelen"). Alleen het rekenwerk, zonder scherm; het scherm
// is tests/gen/isocity/handel.tsx.
//
// In gewone woorden: je stad maakt elke speldag eten, bouwstenen, spullen en techniek, afhankelijk van je gebouwen. In het
// pakhuis past maar een aantal. Met een gekocht voertuig stuur je spullen naar een buurstad, en krijg je geld of andere
// spullen terug. Dat duurt echte minuten (doorspoelen helpt niet), en zolang is het voertuig weg.
//
//   GOED[g]                             { teken, naam } van e, b, s, t
//   schoonHandel(h, dag)                een stand nakijken of een nieuwe maken: { spec, v, wagens, rit, dag }
//   telGebouwen(grid)                   { type: aantal } (af en niet leeg; boerderijen apart als 'boerderij')
//   perDag(tel, spec), plafond(tel)     wat je per speldag maakt, en hoeveel er van elk in het pakhuis past
//   maak(h, tel, dag)                   de voorraad bijwerken tot deze speldag
//   VOERTUIG[v], teKoop(tijd), koop(h, v), overgang(h, tijd)
//   buren(steden)                       de vier buursteden met wat ze verkopen (heeft) en willen
//   prijs(stad, g, datum)               wat een stad vandaag per stuk betaalt
//   kanWeg(...), stuurWeg(...), kom(h, nu)
//   KOST[gebouw], heeftGenoeg(h, gebouw), betaal(h, gebouw)   gebouwen die ook spullen kosten
export const GOED = { e: { teken: '🌾', naam: 'Eten' }, b: { teken: '🧱', naam: 'Bouwstenen' }, s: { teken: '📦', naam: 'Spullen' }, t: { teken: '💡', naam: 'Techniek' } }
export const GOEDEREN = Object.keys(GOED)

// blad en rij: de tekening van Marcel (stijl_oer, stijl_karren of stijl_handel); min = echte minuten heen en terug
export const VOERTUIG = {
  drager: { naam: 'Drager', tijd: 'o', prijs: 400, mee: 5, min: 5, over: 'weg', blad: 'oer', rij: 0, wordt: 'huifkar' },
  ossenslee: { naam: 'Ossenslee', tijd: 'o', prijs: 900, mee: 8, min: 8, over: 'weg', blad: 'oer', rij: 2, wordt: 'huifkar' },
  vlot: { naam: 'Vlot', tijd: 'o', prijs: 1500, mee: 15, min: 20, over: 'water', blad: 'oer', rij: 4, wordt: 'koopvaarder' },
  kano: { naam: 'Kano', tijd: 'o', prijs: 2200, mee: 12, min: 10, over: 'water', blad: 'oer', rij: 5, wordt: 'koopvaarder' },
  huifkar: { naam: 'Huifkar', tijd: 'ms', prijs: 1500, mee: 10, min: 8, over: 'weg', blad: 'karren', rij: 1, wordt: 'vrachtwagen' },
  koopvaarder: { naam: 'Zeilschip', tijd: 'm', prijs: 6000, mee: 30, min: 30, over: 'water', blad: 'handel', rij: 0, wordt: 'driemaster' },
  stoomtrein: { naam: 'Stoomtrein', tijd: 's', prijs: 8000, mee: 25, min: 15, over: 'spoor', blad: 'handel', rij: 4, wordt: 'trein' },
  driemaster: { naam: 'Driemaster', tijd: 's', prijs: 10000, mee: 45, min: 40, over: 'water', blad: 'handel', rij: 1, wordt: 'containerschip' },
  raderboot: { naam: 'Stoomboot', tijd: 's', prijs: 12000, mee: 40, min: 25, over: 'water', blad: 'handel', rij: 2, wordt: 'containerschip' },
  vrachtwagen: { naam: 'Vrachtwagen', tijd: 'n', prijs: 2500, mee: 15, min: 6, over: 'weg', blad: 'handel', rij: 7 },
  trein: { naam: 'Goederentrein', tijd: 'n', prijs: 9000, mee: 35, min: 12, over: 'spoor', blad: 'handel', rij: 6 },
  containerschip: { naam: 'Containerschip', tijd: 'n', prijs: 18000, mee: 100, min: 45, over: 'water', blad: 'handel', rij: 3 },
  vliegtuig: { naam: 'Vrachtvliegtuig', tijd: 'n', prijs: 25000, mee: 25, min: 3, over: 'lucht', blad: null, rij: 0 },
}
export const MAX_VOERTUIGEN = 12

const heel = (n, max) => Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0
const maatNul = () => ({ e: 0, b: 0, s: 0, t: 0 })
export function schoonHandel(h, dag = 0) {
  if (!h || typeof h !== 'object') return { spec: null, v: maatNul(), wagens: {}, rit: [], dag, nr: 0 }
  const v = maatNul(), wagens = {}
  for (const g of GOEDEREN) v[g] = heel(h.v && h.v[g], 1e5)
  for (const w of Object.keys(VOERTUIG)) { const n = Math.floor(heel(h.wagens && h.wagens[w], MAX_VOERTUIGEN)); if (n) wagens[w] = n }
  const rit = (Array.isArray(h.rit) ? h.rit : []).filter(r => r && VOERTUIG[r.w] && Number.isFinite(r.start) && Number.isFinite(r.klaar) && r.geef && GOED[r.geef.g] && r.krijg).slice(0, MAX_VOERTUIGEN)
  return { spec: GOED[h.spec] ? h.spec : null, v, wagens, rit, dag: Number.isFinite(h.dag) ? h.dag : dag, nr: heel(h.nr, 1e9) }
}

// ——— wat je stad maakt, per speldag ———
const MAAKT = {
  boerderij: { e: .3 }, animal_pens_farm: { e: .6 }, greenhouse_garden: { e: .6 }, community_garden: { e: .2 },
  factory_small: { b: .2 }, factory_medium: { b: .5 }, factory_large: { b: 1 }, warehouse: { b: .1, s: .1 },
  shop_small: { s: .15 }, shop_medium: { s: .25 }, mall: { s: 1 },
  office_low: { t: .3 }, office_high: { t: .7 }, office_building_small: { t: .2 }, school: { t: .2 }, university: { t: .8 }, space_program: { t: 1 }, museum: { t: .3 },
}
export const SPEC_KEER = 2
export function telGebouwen(grid) {
  const tel = {}
  for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid[y].length; x++) {
    const b = grid[y][x].building
    if (b.abandoned || (b.constructionProgress ?? 100) < 100 || b.type === 'grass' || b.type === 'empty') continue
    const type = b.type === 'factory_small' && (x * 31 + y * 17) % 100 < 50 ? 'boerderij' : b.type   // net als isFarmBuilding in simulation.ts
    tel[type] = (tel[type] || 0) + 1
  }
  return tel
}
export function perDag(tel, spec) {
  const uit = maatNul()
  for (const [type, m] of Object.entries(MAAKT)) if (tel[type]) for (const g of Object.keys(m)) uit[g] += m[g] * tel[type]
  if (spec) uit[spec] = uit[spec] * SPEC_KEER + .1
  return uit
}
export const plafond = tel => 100 + 50 * Math.min(18, tel.warehouse || 0)
export function maak(h, tel, dag) {
  const dagen = Math.min(30, dag - h.dag)
  if (dagen === 0) return h
  if (dagen < 0) return { ...h, dag }
  const p = perDag(tel, h.spec), max = plafond(tel), v = { ...h.v }
  for (const g of GOEDEREN) if (v[g] < max) v[g] = Math.min(max, v[g] + p[g] * dagen)   // meer dan erin past (van een ruil) blijft liggen
  return { ...h, v, dag }
}

// ——— voertuigen ———
export const teKoop = tijd => Object.keys(VOERTUIG).filter(w => VOERTUIG[w].tijd.includes(tijd))
export const aantal = h => Object.values(h.wagens).reduce((a, b) => a + b, 0)
export const vrij = (h, w) => (h.wagens[w] || 0) - h.rit.filter(r => r.w === w).length
export function koop(h, w, tijd, geld) {
  if (!teKoop(tijd).includes(w) || geld < VOERTUIG[w].prijs || aantal(h) >= MAX_VOERTUIGEN) return null
  return { ...h, wagens: { ...h.wagens, [w]: (h.wagens[w] || 0) + 1 } }
}
// een nieuw tijdperk: je oude voertuigen worden vanzelf de opvolger, ook die onderweg zijn
export function overgang(h, tijd) {
  const nieuw = w => { let n = w; while (!VOERTUIG[n].tijd.includes(tijd) && VOERTUIG[n].wordt) n = VOERTUIG[n].wordt; return n }
  if (Object.keys(h.wagens).every(w => nieuw(w) === w) && h.rit.every(r => nieuw(r.w) === r.w)) return h
  const wagens = {}; for (const [w, n] of Object.entries(h.wagens)) wagens[nieuw(w)] = (wagens[nieuw(w)] || 0) + n
  return { ...h, wagens, rit: h.rit.map(r => ({ ...r, w: nieuw(r.w) })) }
}

// ——— de buursteden ———
const gok = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296 }
const KANT = ['north', 'east', 'south', 'west']
export function buren(steden) {
  const l = KANT.map(k => (steden || []).find(s => s.direction === k) || { id: 'city-' + k, name: { north: 'Noorderveen', east: 'Oosterwold', south: 'Zuiderhaven', west: 'Westerbeek' }[k], direction: k })
  const begin = Math.floor(gok(l.map(s => s.name).join()) * 4)   // samen hebben ze altijd alle vier de spullen
  return l.map((s, i) => { const heeft = GOEDEREN[(i + begin) % 4]; return { id: s.id, naam: s.name, kant: s.direction, heeft, wil: GOEDEREN.filter(g => g !== heeft) } })
}
export const datumVan = nu => new Date(nu).toLocaleDateString('sv-SE')
/** Wat een stad vandaag voor één stuk betaalt: $100 tot $180, en één soort extra (dan is er veel vraag naar). */
export function prijs(stad, g, datum) {
  if (!stad.wil.includes(g)) return 0
  const extra = stad.wil[Math.floor(gok(stad.id + datum) * stad.wil.length)] === g
  return Math.round((100 + gok(stad.naam + g + datum) * 80) / 5) * 5 + (extra ? 60 : 0)
}

// ——— een rit ———
export const WEER_KEER = { storm: { water: 1.5 }, sneeuw: { weg: 1.3, spoor: 1.2 }, mist: { water: 1.2 } }
export const kanVliegen = weer => weer !== 'mist'
export const duur = (w, weer) => VOERTUIG[w].min * 60e3 * ((WEER_KEER[weer] || {})[VOERTUIG[w].over] || 1)
/** Mag dit voertuig nu naar deze stad? null = ja, anders waarom niet: 'bezig', 'weg', 'station', 'haven', 'vliegveld', 'mist'. */
export function magRijden(h, w, stad, { tel, wegTot, weer }) {
  const over = VOERTUIG[w].over
  if (over === 'weg' && !wegTot(stad.kant)) return 'weg'
  if (over === 'spoor' && !tel.rail_station) return 'station'
  if (over === 'water' && !tel.marina_docks_small) return 'haven'
  if (over === 'lucht' && !tel.airport) return 'vliegveld'
  if (over === 'lucht' && !kanVliegen(weer)) return 'mist'
  return vrij(h, w) > 0 ? null : 'bezig'
}
/** soort: 'geld' (verkopen) of 'ruil' (één voor één tegen wat de stad heeft). Geeft de nieuwe stand, of null. */
export function stuurWeg(h, w, stad, g, soort, om, nu) {
  if (magRijden(h, w, stad, om) || !stad.wil.includes(g)) return null
  const n = Math.min(VOERTUIG[w].mee, Math.floor(h.v[g]))
  if (n < 1) return null
  const krijg = soort === 'ruil' ? { g: stad.heeft, n } : { geld: n * prijs(stad, g, datumVan(nu)) }
  return { ...h, nr: h.nr + 1, v: { ...h.v, [g]: h.v[g] - n }, rit: [...h.rit, { id: h.nr + 1, w, stad: stad.naam, geef: { g, n }, krijg, start: nu, klaar: nu + duur(w, om.weer) }] }
}
/** Wie is er terug? { h, terug: [ritten], geld } */
export function kom(h, nu) {
  const terug = h.rit.filter(r => r.klaar <= nu || r.start > nu + 60e3)   // klok teruggezet: niet eeuwig wachten
  if (!terug.length) return { h, terug, geld: 0 }
  const v = { ...h.v }; let geld = 0
  for (const r of terug) if (r.krijg.geld) geld += heel(r.krijg.geld, 1e5); else if (GOED[r.krijg.g]) v[r.krijg.g] += heel(r.krijg.n, 200)
  return { h: { ...h, v, rit: h.rit.filter(r => !terug.includes(r)) }, terug, geld }
}

// ——— bijzondere gebouwen kosten ook spullen ———
export const KOST = { museum: { b: 30, s: 20 }, stadium: { b: 50, t: 20 }, city_hall: { b: 40, e: 20 }, amusement_park: { b: 40, s: 40 }, airport: { b: 60, t: 40 }, space_program: { b: 60, t: 90 } }
export const heeftGenoeg = (h, gebouw) => !KOST[gebouw] || Object.entries(KOST[gebouw]).every(([g, n]) => h.v[g] >= n)
export function betaal(h, gebouw) {
  if (!KOST[gebouw]) return h
  const v = { ...h.v }; for (const [g, n] of Object.entries(KOST[gebouw])) v[g] -= n
  return { ...h, v }
}
