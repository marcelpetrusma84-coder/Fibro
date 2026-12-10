// geomonkist.js (v4, 9 dec 2026, Marcel) - de lootboxen (kisten) van Geomon: welke kist, hoe sterk, en wat erin zit.
//
// In gewone woorden:
//   - Buiten kom je soms (ongeveer 1 op de 25 ontmoetingen, KIST_KANS) geen wilde geomon tegen maar een kist.
//   - Er zijn vier kisten (Marcels plaatjes: dicht assets/geomon/kist-<id>.webp, open kist-<id>-open.webp,
//     en v2: de losse kist onderweg van voren, kist-<id>-onderweg.webp): de natuurkist (in het bos), de roestige kist
//     (in de stad), de reiskist (op het platteland en bij het water) en de zorgkist (overal, af en toe).
//   - Soms (1 op de 10, KIST_NAAST_KANS) ligt er een kist naast een wilde geomon, in hetzelfde gevecht. Je tikt op de kist
//     of op de geomon om te kiezen wie je aanvalt (geomongevecht.js v7, gv.kist).
//   - Een kist heeft een eigen levensbalk. v3 (4 dec 2026, Marcel): je geomon gebruikt eigen acties: Slaan, Gooien, Schudden
//     en Trekken (KIST_ACTIES in geomongevecht.js), elk met zijn eigen schade. Is de balk bijna leeg (het gele stuk, de
//     laatste 20%), dan kun je hem openen. Helemaal leeg = kapot: dan krijg je niks. Hij slaat niet terug, maar na
//     KIST_BEURTEN beurten zakt hij weg in de grond: dan ben je hem ook kwijt.
//   - Is hij open, dan krijg je de buit: munten (speelgeld, nooit te koop), eten of zorgspullen, soms iets zeldzaams dat
//     in geen enkele automaat zit, en heel soms een geomon-ei. Het ei broed je uit in je tas (geomon.js, broedUit).
// Geen DOM, zodat het in Node te testen is (tests/ui/test-geomon-kist.mjs). rnd = een functie die 0 tot 1 geeft.

import { ITEMS, MAX_IN_TAS, verdien } from './geomon.js?v=21'

export const KIST_KANS = 1 / 25          // Marcel: "zelden"
export const KIST_NAAST_KANS = 1 / 10    // zoveel wilde geomon hebben een kist naast zich in het gevecht (4 dec 2026)
export const KIST_BEURTEN = 8            // zoveel beurten heb je om hem open te krijgen
export { KIST_ACTIES, OPEN_GRENS, openGrens, kanOpenen, kistSchade } from './geomongevecht.js?v=13'
export const ZORG_KANS = 0.2             // overal kan ook een zorgkist liggen

// leven/verdediging: hoe stevig (1 = gewoon); munten [van, tot]; items: waar hij uit kiest, en hoeveel;
// zeldzaam/ei: de kans daarop.
export const KISTEN = {
  natuur: { naam: 'Natuurkist', naamEn: 'Nature chest', icoon: '\u{1F33F}', leven: 1, verdediging: 0.9,
    munten: [4, 8], items: ['appel', 'bessen', 'noten', 'groentebak'], aantal: 2, zeldzaam: 0.1, ei: 0.05 },
  roestig: { naam: 'Roestige kist', naamEn: 'Rusty chest', icoon: '\u{1F529}', leven: 1.1, verdediging: 1.2,
    munten: [8, 15], items: ['snoepje', 'koekje', 'donut', 'limonade'], aantal: 1, zeldzaam: 0.1, ei: 0.05 },
  zorg: { naam: 'Zorgkist', naamEn: 'Care chest', icoon: '\u{1FA79}', leven: 0.9, verdediging: 1,
    munten: [3, 6], items: ['pleister', 'opknapper', 'vitamine', 'verzorgborstel'], aantal: 2, zeldzaam: 0.1, ei: 0.03 },
  reis: { naam: 'Reiskist', naamEn: 'Travel chest', icoon: '\u{1F9F3}', leven: 1, verdediging: 1,
    munten: [5, 10], items: ['visje', 'koekje', 'appel', 'pleister', 'vitamine'], aantal: 2, zeldzaam: 0.2, ei: 0.08 },
}
export const ZELDZAAM = Object.keys(ITEMS).filter(id => ITEMS[id].zeldzaam)
// Het plaatje: dicht, of open (open = true) als je hem hebt opengebroken. Een losse kist onderweg (onderweg = true) heeft
// Marcels plaatje van voren (kist-<id>-onderweg.webp, v2; open: kist-<id>-onderweg-open.webp); naast een wilde geomon
// staat de kist schuin (kist-<id>.webp, open: kist-<id>-open.webp).
export const plaatje = (id, open = false, onderweg = false) =>
  './assets/geomon/kist-' + (KISTEN[id] ? id : 'reis') + (onderweg ? '-onderweg' : '') + (open ? '-open' : '') + '.webp?v=1'
const kies = (lijst, rnd) => lijst[Math.min(lijst.length - 1, Math.floor(rnd() * lijst.length))]

// Wordt deze ontmoeting een kist? En ligt er een kist naast deze wilde geomon?
export const isKist = (rnd = Math.random) => rnd() < KIST_KANS
export const kistNaast = (rnd = Math.random) => rnd() < KIST_NAAST_KANS

// Welke kist ligt er in dit gebied?
export function kiesKist(gebied, rnd = Math.random) {
  if (rnd() < ZORG_KANS) return 'zorg'
  if (gebied === 'bos') return 'natuur'
  if (gebied === 'stad') return 'roestig'
  if (gebied === 'platteland' || gebied === 'water') return 'reis'
  return kies(['natuur', 'roestig', 'reis'], rnd)
}

// De kist als "vechter" voor geomongevecht.js: hij heeft geen aanvallen (slaat niet terug) en telt af (over).
// Op elk level even sterk (de roestige iets steviger, de zorgkist iets zwakker): het level telt alleen voor de buit.
export function kistVechter(id, level = 1) {
  const k = KISTEN[id] || KISTEN.reis, L = Math.max(1, Math.min(50, Math.round(Number(level) || 1))) - 1
  const max = Math.round(50 * k.leven)
  return { soort: 'kist', kist: KISTEN[id] ? id : 'reis', level: L + 1, max, leven: max, aanval: 0,
    verdediging: Math.round((10 + 2 * L) * k.verdediging), snelheid: 0, zwak: false, trede: { aanval: 0, verdediging: 0 },
    genezen: 0, lading: 0, verdedigt: false, aanvallen: [], over: KIST_BEURTEN }
}

// Wat zit erin? { munten, items: { id: aantal }, ei: true/false }
export function buit(id, level = 1, rnd = Math.random) {
  const k = KISTEN[id] || KISTEN.reis
  const [van, tot] = k.munten
  const munten = van + Math.floor(rnd() * (tot - van + 1)) + Math.floor((Number(level) || 1) / 5)
  const items = {}
  const erbij = it => { items[it] = (items[it] || 0) + 1 }
  for (let i = 0; i < k.aantal; i++) erbij(kies(k.items, rnd))
  if (ZELDZAAM.length && rnd() < k.zeldzaam) erbij(kies(ZELDZAAM, rnd))
  if (rnd() < k.ei) erbij('ei')
  return { munten, items, ei: Boolean(items.ei) }
}

// ---- de zorgkoffer (v4, 9 dec 2026, Marcel) ----
// In de stad ligt soms een zorgkoffer bij een gebouw (een signaal op de radar, geomonsignalen.js). Loop erheen: hij gaat
// vanzelf open (geen gevecht, net als de kruiden in het groen). Erin: geneesmiddelen (KOFFER.items, KOFFER.aantal stuks)
// en soms een geneespil (alleen uit een koffer) of heel soms een wonderdrank. Geen munten.
export const KOFFER = {
  naam: 'Zorgkoffer', naamEn: 'Care kit', plaatje: './assets/geomon/koffer.webp?v=1',
  items: ['pleister', 'pleister', 'opknapper', 'vitamine'], aantal: 2, pil: 0.35, wonder: 0.05,
}
export function kofferBuit(rnd = Math.random) {
  const items = {}
  const erbij = it => { items[it] = (items[it] || 0) + 1 }
  for (let i = 0; i < KOFFER.aantal; i++) erbij(kies(KOFFER.items, rnd))
  if (rnd() < KOFFER.pil) erbij('geneespil')
  if (rnd() < KOFFER.wonder) erbij('wonderdrank')
  return { munten: 0, items, ei: false }
}

// De buit in je stand: munten erbij, spullen in je tas (vol = blijft liggen). Geeft { st, gekregen, vol }.
export function pakBuit(st, b) {
  let n = verdien(st, b?.munten || 0)
  const tas = { ...(n.tas || {}) }, gekregen = {}
  let vol = 0
  for (const [id, aantal] of Object.entries(b?.items || {})) {
    if (!ITEMS[id]) continue
    const past = Math.max(0, Math.min(aantal, MAX_IN_TAS - (tas[id] || 0)))
    if (past) { tas[id] = (tas[id] || 0) + past; gekregen[id] = past }
    vol += aantal - past
  }
  n = { ...n, tas }
  return { st: n, gekregen, vol }
}
