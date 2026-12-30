// stadsuitleg.js (30 dec 2026, Marcel) - de uitleg in stappen van Citera: wat moet je doen, en is het gelukt? Zonder scherm;
// het kaartje staat in tests/gen/isocity/uitleg.tsx, de knop 🎓 in het ☰-menu maakt isocity-ui.js.
//
// De stand: { stap, basis, open, klaar }. basis = hoeveel er al stond toen de stap begon, zodat je de uitleg ook in een grote
// stad opnieuw kunt doen: je moet het echt zelf even doen. Wegklikken = open uit; de stap blijft bewaard.
export const STAPPEN = [
  { id: 'kijk', gereed: 'select', nodig: 1 },
  { id: 'weg', gereed: 'road', nodig: 5 },
  { id: 'wonen', gereed: 'zone_residential', nodig: 4 },
  { id: 'stroom', gereed: 'power_plant', nodig: 1 },
  { id: 'water', gereed: 'water_tower', nodig: 1 },
  { id: 'werk', gereed: 'zone_commercial', ook: 'zone_industrial', nodig: 4 },
  { id: 'groei', nodig: 10 },
  { id: 'klaar', nodig: 0 },
]
const ZONE = { zone_residential: 'residential', zone_commercial: 'commercial', zone_industrial: 'industrial' }

/** Hoeveel is er al van deze stap? gekeken = hoe vaak de speler de kaart verschoof of zoomde. */
export function tel(stap, stad, gekeken = 0) {
  const s = STAPPEN[stap]; if (!s) return 0
  if (s.id === 'kijk') return gekeken
  if (s.id === 'groei') return stad.stats.population
  if (s.id === 'klaar') return 0
  const soorten = [s.gereed, s.ook].filter(Boolean), aantal = soorten.map(() => 0)
  for (const rij of stad.grid) for (const v of rij) soorten.forEach((g, i) => { if (ZONE[g] ? v.zone === ZONE[g] : v.building.type === g || (g === 'road' && v.building.type === 'bridge')) aantal[i]++ })
  return s.ook ? aantal : aantal[0]
}
const lijst = n => Array.isArray(n) ? n : [n]
export const begin = (stad, stap = 0) => ({ stap, basis: STAPPEN[stap].id === 'groei' ? 0 : tel(stap, stad), open: true, klaar: false })
export function schoon(u) {
  if (!u || typeof u !== 'object' || !Number.isInteger(u.stap) || !STAPPEN[u.stap]) return null
  return { stap: u.stap, basis: lijst(u.basis).every(Number.isFinite) ? u.basis : 0, open: !!u.open, klaar: !!u.klaar }
}
/** Hoe ver ben je met deze stap: { nu, nodig }. Bij twee soorten telt de helft per soort. */
export function voortgang(u, stad, gekeken = 0) {
  const s = STAPPEN[u.stap], n = lijst(tel(u.stap, stad, gekeken)), b = lijst(u.basis), per = s.nodig / n.length
  return { nu: n.reduce((t, x, i) => t + Math.max(0, Math.min(per, x - (b[i] || 0))), 0), nodig: s.nodig }
}
export const isGelukt = (u, stad, gekeken) => { const v = voortgang(u, stad, gekeken); return v.nodig > 0 && v.nu >= v.nodig }
/** Welk gereedschap moet je nu hebben? Bij winkels en fabrieken eerst het ene, dan het andere. */
export function gereedschap(u, stad) {
  const s = STAPPEN[u.stap]; if (!s.ook) return s.gereed || null
  const n = tel(u.stap, stad), b = lijst(u.basis)
  return n[0] - (b[0] || 0) >= s.nodig / 2 ? s.ook : s.gereed
}
/** Is er iets gesloopt, dan zakt de basis mee (anders moet je te veel doen). */
export function zakMee(u, stad, gekeken = 0) {
  const n = lijst(tel(u.stap, stad, gekeken)), b = lijst(u.basis), m = b.map((x, i) => Math.min(x, n[i] ?? x))
  return m.some((x, i) => x < b[i]) ? { ...u, basis: Array.isArray(u.basis) ? m : m[0] } : u
}
export const volgende = (u, stad) => u.stap >= STAPPEN.length - 1 ? { ...u, open: false, klaar: true } : begin(stad, u.stap + 1)
/** 'nieuw' (nog nooit gedaan), 'bezig' of 'klaar' */
export const staat = u => !u ? 'nieuw' : u.klaar ? 'klaar' : 'bezig'
/** Losse tips van het spel: niet tijdens de uitleg, en niet als je hem halverwege wegklikte (dan wil je rust). */
export const tipsMogen = u => !u || u.klaar
