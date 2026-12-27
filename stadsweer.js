// stadsweer.js - het weer in Stekstad 🏙️ (27 dec 2026, Marcel: "ik vind dat iedere stad zijn echte weer moet hebben").
//
// In gewone woorden: op gewone snelheid heeft je stad het echte weer van een KNMI-weerstation dat jij kiest. Spoel je door,
// dan maakt het spel zelf weer dat bij de maand past en om de vier speldagen wisselt. Dit bestand is alleen het rekenwerk
// (geen scherm, geen internet): isocity-ui.js haalt het weer op, tests/gen/isocity/weer.ts(x) gebruikt het in het spel.
//
//   soortVan({ weer, wind, t })        weer uit geomonsfeer.js (sfeerWeer), wind in km/u, t in graden -> een van SOORTEN
//   invloed(soort)                     { bouw, geld, brand, blij, park, vlieg, bliksem }: wat het doet met je stad
//   spelWeer(jaar, maand, dag)         { soort, t }: het weer van het spel, steeds hetzelfde voor dezelfde dag
//   schoonWeer(w)                      een weerbericht van een vriend nakijken; onzin wordt null
//   BEELD[soort]                       het plaatje
export const BEELD = { zon: '☀️', bewolkt: '☁️', regen: '🌧️', sneeuw: '❄️', mist: '🌫️', onweer: '⛈️', storm: '💨', hitte: '🔥' }
export const SOORTEN = Object.keys(BEELD)
export const STORM_KMU = 62, HITTE_GRADEN = 27, BLOK_DAGEN = 4

export function soortVan({ weer = 'zon', wind = 0, t = null } = {}) {
  if (weer === 'onweer' || weer === 'sneeuw') return weer
  if (wind >= STORM_KMU) return 'storm'
  if (weer === 'regen' || weer === 'mist') return weer
  if (t != null && t >= HITTE_GRADEN) return 'hitte'
  return weer === 'bewolkt' ? 'bewolkt' : 'zon'
}

// bouw en geld: keer zoveel; brand: keer de kans op brand; blij: punten erbij (van de 100); park: nog extra met veel parken
const GEWOON = { bouw: 1, geld: 1, brand: 1, blij: 0, park: 0, vlieg: true, bliksem: false }
const INVLOED = {
  zon: { blij: 3, park: 5 }, bewolkt: {}, regen: { bouw: 0.9, brand: 0.3 }, sneeuw: { bouw: 0.85, blij: 4, brand: 0.5 },
  mist: { vlieg: false }, onweer: { bouw: 0.9, bliksem: true }, storm: { bouw: 0.7 }, hitte: { geld: 1.1, brand: 2 },
}
export const invloed = soort => ({ ...GEWOON, ...INVLOED[soort] })

const WINTER = [['bewolkt', 3], ['regen', 3], ['sneeuw', 3], ['mist', 2], ['zon', 2], ['storm', 1]]
const TUSSEN = [['zon', 4], ['bewolkt', 3], ['regen', 3], ['mist', 1], ['storm', 1], ['onweer', 1]]
const ZOMER = [['zon', 6], ['bewolkt', 2], ['regen', 2], ['hitte', 2], ['onweer', 2]]
const GRADEN = [3, 4, 8, 12, 16, 20, 22, 22, 18, 13, 8, 4]
const gok = n => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export function spelWeer(jaar, maand, dag) {
  const m = Math.min(12, Math.max(1, maand | 0)), blok = (jaar * 12 + m) * 8 + Math.floor((Math.max(1, dag) - 1) / BLOK_DAGEN)
  const lijst = m === 12 || m <= 2 ? WINTER : m >= 6 && m <= 8 ? ZOMER : TUSSEN
  let r = gok(blok) * lijst.reduce((n, [, k]) => n + k, 0), soort = lijst[0][0]
  for (const [s, k] of lijst) { soort = s; if ((r -= k) < 0) break }
  let t = GRADEN[m - 1] + Math.round((gok(blok + 7919) - 0.5) * 6)
  if (soort === 'sneeuw') t = Math.min(0, t - 4)
  if (soort === 'hitte') t = Math.max(HITTE_GRADEN, t + 7)
  return { soort, t }
}

export function schoonWeer(w) {
  if (!w || !SOORTEN.includes(w.soort)) return null
  const t = Number(w.t)
  return { soort: w.soort, t: w.t == null || !Number.isFinite(t) ? null : Math.round(Math.max(-40, Math.min(50, t))), echt: !!w.echt }
}
