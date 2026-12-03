// geomongevecht.js (v6, 4 dec 2026, Marcel) - de regels van een gevecht tussen twee geomon (beurt om beurt).
//
// In gewone woorden:
//   - Genezen kan maar 2 keer per gevecht.
//   - Elke soort heeft eigen sterktes (leven, aanval, verdediging, snelheid) en drie aanvallen: een gewone, een sterke die
//     vaker mist, en een speciale (de ander verzwakken of jezelf genezen). Hoe hoger het level, hoe sterker.
//   - Elke beurt kies jij: aanvallen, vangen of vluchten. Daarna doet de wilde geomon iets. Wie sneller is, valt eerst aan.
//   - Vangen lukt beter als de wilde verzwakt is (van 20% bij vol leven tot 90% bijna op). Mislukt het, dan valt hij aan.
//   - Wilde geomon op 0: verslagen, hij loopt weg en jij krijgt ervaring. Jouw geomon op 0: uitgeput (geen dood).
//   - Een hongerige, vieze of verdrietige geomon doet 15% minder schade (verzorgen loont).
// v6 (4 dec 2026, Marcel): een kist (geomonkist.js, kistVechter) als tegenstander. Hij slaat niet terug: in plaats van
//   een aanval telt hij af (over). Op 0 zakt hij weg (klaar = 'weg'); is zijn leven op, dan is hij open (klaar = 'gewonnen').
//   Een kist vang je niet. Verzwakken (Kraaien) werkt wel: dan gaat hij makkelijker open.
// v5 (2 dec 2026, Marcel): types, zoals de kleuren in Koningsjacht. Elke soort heeft een type (🌾 veld, 💧 water,
//   🌲 bos) en zijn sterke aanval ook. Water wint van veld (het loopt onder), veld van bos; bos (de beer is al sterk) van niemand. Dan doet de sterke aanval
//   20% meer schade ("super effectief"); andersom 15% minder. En net als een wachter in Koningsjacht is een geomon immuun
//   voor zijn eigen type: die aanval doet niets. De gewone aanval heeft geen type. Bij verdedigen staat in g.opgevangen
//   hoeveel het schild tegenhield.
// v4 (2 dec 2026, Marcel): verdedigen. Kies je { soort: 'verdedig' }, dan ga je altijd eerst en komt deze beurt maar
//   de helft van de schade door. En je laadt op (⚡, hoogstens 3 keer): je volgende aanval die raakt doet per lading 25%
//   meer schade, daarna is de lading op. Wisselen maakt de lading leeg. De computer verdedigt (nog) niet.
// v3 (2 dec 2026, Marcel): wisselen. Kies je { soort: 'wissel', vechter }, dan komt die geomon erin (zijn verzwakkingen
//   zijn weg) en valt de wilde hem meteen aan: wisselen kost je beurt. Is jouw geomon uitgeput en heb je er nog een,
//   dan stuurt stuurIn() de volgende erin zonder dat de wilde een extra aanval krijgt.
// v2 (fase 5, Geomon Arena): speelRonde = twee spelers kiezen allebei een aanval (of geven op); dezelfde regels.
// Ervaring en levels staan in geomon.js (verdienXp). Geen DOM: te testen in Node (tests/ui/test-geomon-gevecht.mjs).
// rnd = een functie die een getal van 0 tot 1 geeft (Math.random, of een vaste reeks in de tests).

export const MAX_LEVEL = 50

// Basiswaarden op level 1
export const BASIS = {
  haan: { leven: 42, aanval: 12, verdediging: 9, snelheid: 13 },
  kikker: { leven: 46, aanval: 10, verdediging: 10, snelheid: 12 },
  beer: { leven: 54, aanval: 13, verdediging: 12, snelheid: 8 },
}
const STANDAARD = { leven: 46, aanval: 11, verdediging: 10, snelheid: 10 }

// De aanvallen: kracht (schade), raak (kans om te raken), effect
export const AANVALLEN = {
  pikken: { naam: 'Pikken', naamEn: 'Peck', kracht: 40, raak: 0.95 },
  vleugelslag: { naam: 'Vleugelslag', naamEn: 'Wing slap', kracht: 60, raak: 0.75, type: 'veld' },
  kraaien: { naam: 'Kraaien', naamEn: 'Crow', kracht: 0, raak: 1, effect: 'verdediging-omlaag' },
  tongzweep: { naam: 'Tongzweep', naamEn: 'Tongue whip', kracht: 40, raak: 0.95 },
  waterstraal: { naam: 'Waterstraal', naamEn: 'Water jet', kracht: 55, raak: 0.8, type: 'water' },
  bloemendans: { naam: 'Bloemendans', naamEn: 'Flower dance', kracht: 0, raak: 1, effect: 'genezen' },
  klauw: { naam: 'Klauw', naamEn: 'Claw', kracht: 45, raak: 0.9 },
  berenknuffel: { naam: 'Berenknuffel', naamEn: 'Bear hug', kracht: 65, raak: 0.7, type: 'bos' },
  brullen: { naam: 'Brullen', naamEn: 'Roar', kracht: 0, raak: 1, effect: 'aanval-omlaag' },
}
// Types: wie wint van wie (de sterke aanval van een soort heeft het type van die soort)
export const TYPES = {
  veld: { naam: 'Veld', naamEn: 'Field', icoon: '\u{1F33E}', sterkTegen: 'bos' },
  water: { naam: 'Water', naamEn: 'Water', icoon: '\u{1F4A7}', sterkTegen: 'veld' },
  bos: { naam: 'Bos', naamEn: 'Forest', icoon: '\u{1F332}', sterkTegen: null },
}
export const TYPE_VAN = { haan: 'veld', kikker: 'water', beer: 'bos' }
export const SUPER = 1.2, NIET_ZO = 0.85
// Hoe goed werkt een aanval van dit type tegen deze soort? 1 = gewoon, 0 = immuun.
export function typeFactor(aanvalType, soort) {
  const doel = TYPE_VAN[soort]
  if (!aanvalType || !doel || !TYPES[aanvalType]) return 1
  if (aanvalType === doel) return 0
  if (TYPES[aanvalType].sterkTegen === doel) return SUPER
  if (TYPES[doel].sterkTegen === aanvalType) return NIET_ZO
  return 1
}
export const AANVALLEN_VAN = {
  haan: ['pikken', 'vleugelslag', 'kraaien'],
  kikker: ['tongzweep', 'waterstraal', 'bloemendans'],
  beer: ['klauw', 'berenknuffel', 'brullen'],
}
const TREDE = [1, 0.75, 0.56]            // verzwakt: 0, 1 of 2 keer
const GENEES = 0.35                      // bloemendans: 35% van je leven terug
export const MAX_GENEZEN = 2             // en dat maar 2 keer per gevecht (anders duurt kikker tegen kikker eeuwig)
export const SCHADE_FACTOR = 4.2
export const MIN_LEVEN_OM_TE_VECHTEN = 20   // procent
export const VERDEDIG = 0.5              // verdedigen: maar de helft van de schade komt door
export const MAX_LADING = 3              // hoe vaak je kunt opladen
export const LADING_EXTRA = 0.25         // per lading 25% meer schade bij je volgende aanval

const perk = (v, a, b) => Math.max(a, Math.min(b, v))
const lvl = l => perk(Math.round(Number(l) || 1), 1, MAX_LEVEL)

// De waarden van een geomon op zijn level
export function waarden(soort, level) {
  const b = BASIS[soort] || STANDAARD, L = lvl(level) - 1
  return { leven: Math.round(b.leven + 6 * L), aanval: b.aanval + 2 * L, verdediging: b.verdediging + 2 * L, snelheid: b.snelheid + L }
}

export function vechter(soort, level, levenProcent = 100, zwak = false) {
  const w = waarden(soort, level)
  return { soort, level: lvl(level), max: w.leven, leven: Math.max(0, Math.round(w.leven * perk(levenProcent, 0, 100) / 100)),
    aanval: w.aanval, verdediging: w.verdediging, snelheid: w.snelheid, zwak: Boolean(zwak),
    trede: { aanval: 0, verdediging: 0 }, genezen: 0, lading: 0, verdedigt: false, aanvallen: (AANVALLEN_VAN[soort] || AANVALLEN_VAN.kikker).slice() }
}

// Hoe sterk is de wilde geomon? Ongeveer jouw level (1 lager tot 1 hoger).
export const wildLevel = (mijnLevel, rnd = Math.random) => lvl(lvl(mijnLevel) + Math.floor(rnd() * 3) - 1)

// mijn = { soort, level, leven (procent), zwak (stemming slecht) }; wild = { soort, level }
export function nieuwGevecht(mijn, wild) {
  return { mijn: vechter(mijn.soort, mijn.level, mijn.leven ?? 100, mijn.zwak), wild: vechter(wild.soort, wild.level, 100),
    beurt: 0, klaar: null }
}

export const vangKans = gv => perk(0.2 + 0.7 * (1 - gv.wild.leven / gv.wild.max), 0.2, 0.9)

export function schade(aanvaller, verdediger, kracht, rnd = Math.random, type = null) {
  const a = aanvaller.aanval * TREDE[aanvaller.trede.aanval], d = verdediger.verdediging * TREDE[verdediger.trede.verdediging]
  const zorg = aanvaller.zwak ? 0.85 : 1
  const lading = 1 + LADING_EXTRA * (aanvaller.lading || 0), schild = verdediger.verdedigt ? VERDEDIG : 1
  const tf = typeFactor(type, verdediger.soort)
  if (tf === 0) return 0
  return Math.max(1, Math.round(kracht / 10 * (a / d) * SCHADE_FACTOR * (0.85 + 0.15 * rnd()) * zorg * lading * schild * tf))
}

// Eén aanval uitvoeren. Geeft wat er gebeurde (voor het scherm) en verandert de vechters.
function doeAanval(wie, gv, id, rnd) {
  const ik = gv[wie], ander = gv[wie === 'mijn' ? 'wild' : 'mijn']
  const a = AANVALLEN[id]
  const g = { wie, aanval: id, raak: true }
  if (a.raak < 1 && rnd() >= a.raak) { g.raak = false; return g }
  if (a.effect === 'genezen') {
    if (ik.genezen >= MAX_GENEZEN) { g.effect = 'op'; return g }
    ik.genezen++
    const voor = ik.leven; ik.leven = Math.min(ik.max, ik.leven + Math.round(ik.max * GENEES)); g.genezen = ik.leven - voor; return g
  }
  if (a.effect === 'aanval-omlaag' || a.effect === 'verdediging-omlaag') {
    const k = a.effect === 'aanval-omlaag' ? 'aanval' : 'verdediging'
    if (ander.trede[k] >= TREDE.length - 1 || (ander.kist && k === 'aanval')) { g.effect = 'niets'; return g }   // een kist heeft geen aanval
    ander.trede[k]++; g.effect = k + '-omlaag'; return g
  }
  const tf = typeFactor(a.type, ander.soort)
  if (tf === 0) { g.effectief = 'immuun'; g.schade = 0; return g }     // immuun: niets, en de lading blijft
  if (tf > 1) g.effectief = 'super'; else if (tf < 1) g.effectief = 'zwak'
  const r = rnd(), vast = () => r
  g.schade = Math.min(ander.leven, schade(ik, ander, a.kracht, vast, a.type))
  if (ander.verdedigt) {                             // de ander verdedigde: maar de helft kwam door
    g.geblokt = true
    g.opgevangen = Math.max(0, schade(ik, { ...ander, verdedigt: false }, a.kracht, vast, a.type) - g.schade)
  }
  ander.leven -= g.schade
  if (ik.lading) { g.opgeladen = ik.lading; ik.lading = 0 }   // de lading is gebruikt
  return g
}

// Wat doet de wilde geomon? Bijna op en kan genezen: meestal genezen. Anders vaak gewoon aanvallen.
export function computerKeuze(gv, wie = 'wild', rnd = Math.random) {
  const ik = gv[wie], ander = gv[wie === 'mijn' ? 'wild' : 'mijn']
  const [gewoon, sterkId, speciaal] = ik.aanvallen
  const sterk = typeFactor(AANVALLEN[sterkId]?.type, ander.soort) === 0 ? gewoon : sterkId   // geen aanval waar de ander immuun voor is
  const s = AANVALLEN[speciaal]
  const r = rnd()
  if (s.effect === 'genezen') {
    if (ik.leven < ik.max * 0.35 && ik.genezen < MAX_GENEZEN && r < 0.7) return speciaal
    if (ik.leven >= ik.max * 0.9 && r < 0.2) return gewoon
  } else {
    const k = s.effect === 'aanval-omlaag' ? 'aanval' : 'verdediging'
    if (ander.trede[k] < TREDE.length - 1 && r < 0.2) return speciaal
  }
  return rnd() < 0.4 ? sterk : gewoon
}

// Een vechter die (weer) het veld op komt: verzwakkingen zijn weg, het leven en het aantal keer genezen blijven.
const fris = v => ({ ...v, trede: { aanval: 0, verdediging: 0 }, lading: 0, verdedigt: false })

const kopie = gv => ({ ...gv, mijn: { ...gv.mijn, trede: { ...gv.mijn.trede } }, wild: { ...gv.wild, trede: { ...gv.wild.trede } } })

// Een gevecht tegen een kist: kist = kistVechter(...) uit geomonkist.js
export const kistGevecht = (mijn, kist) => ({ mijn: vechter(mijn.soort, mijn.level, mijn.leven ?? 100, mijn.zwak), wild: { ...kist, trede: { ...kist.trede } }, beurt: 0, klaar: null })

// Eén beurt. keuze = { soort: 'aanval', id } | { soort: 'verdedig' } | { soort: 'vang' } | { soort: 'vlucht' } | { soort: 'wissel', vechter }.
// Geeft { gv, gebeurd: [...] } terug; gv.klaar wordt 'gewonnen', 'verloren', 'gevangen' of 'gevlucht'.
export function speelBeurt(oud, keuze, rnd = Math.random) {
  if (oud.klaar) return { gv: oud, gebeurd: [] }
  const gv = kopie(oud); gv.beurt++
  const gebeurd = []
  const wildBeurt = () => {
    if (gv.wild.kist) {                          // een kist slaat niet terug, maar zakt langzaam weg
      gv.wild.over = Math.max(0, (gv.wild.over ?? 1) - 1)
      gebeurd.push({ wie: 'wild', kist: true, over: gv.wild.over })
      if (gv.wild.over <= 0) gv.klaar = 'weg'
      return
    }
    const g = doeAanval('wild', gv, computerKeuze(gv, 'wild', rnd), rnd); gebeurd.push(g)
    if (gv.mijn.leven <= 0) { gv.mijn.leven = 0; gv.klaar = 'verloren' }
  }
  const mijnBeurt = id => {
    const g = doeAanval('mijn', gv, id, rnd); gebeurd.push(g)
    if (gv.wild.leven <= 0) { gv.wild.leven = 0; gv.klaar = 'gewonnen' }
  }
  if (keuze?.soort === 'vlucht') { gv.klaar = 'gevlucht'; gebeurd.push({ wie: 'mijn', vlucht: true }); return { gv, gebeurd } }
  if (keuze?.soort === 'wissel' && keuze.vechter?.leven > 0) {
    gv.mijn = fris(keuze.vechter)
    gebeurd.push({ wie: 'mijn', wissel: true, soort: gv.mijn.soort })
    wildBeurt()
    return { gv, gebeurd }
  }
  if (keuze?.soort === 'verdedig') {             // altijd eerst; daarna valt de wilde aan op je schild
    gv.mijn.lading = Math.min(MAX_LADING, (gv.mijn.lading || 0) + 1)
    gv.mijn.verdedigt = true
    gebeurd.push({ wie: 'mijn', verdedig: true, lading: gv.mijn.lading })
    wildBeurt()
    gv.mijn.verdedigt = false
    return { gv, gebeurd }
  }
  if (keuze?.soort === 'vang' && gv.wild.kist) keuze = { soort: 'aanval' }   // een kist vang je niet
  if (keuze?.soort === 'vang') {
    const kans = vangKans(gv), gelukt = rnd() < kans
    gebeurd.push({ wie: 'mijn', vang: true, gelukt, kans })
    if (gelukt) { gv.klaar = 'gevangen'; return { gv, gebeurd } }
    wildBeurt()
    return { gv, gebeurd }
  }
  const id = gv.mijn.aanvallen.includes(keuze?.id) ? keuze.id : gv.mijn.aanvallen[0]
  if (gv.mijn.snelheid >= gv.wild.snelheid) { mijnBeurt(id); if (!gv.klaar) wildBeurt() }
  else { wildBeurt(); if (!gv.klaar) mijnBeurt(id) }
  return { gv, gebeurd }
}

// Jouw geomon is uitgeput: stuur een andere erin. Het gevecht gaat dan gewoon verder (de wilde krijgt geen extra beurt).
export function stuurIn(oud, nieuw) {
  if (oud.klaar !== 'verloren' || !(nieuw?.leven > 0)) return oud
  return { ...kopie(oud), mijn: fris(nieuw), klaar: null }
}

// Twee spelers (Geomon Arena): allebei kiezen ze een aanval, of { soort: 'opgeven' }. 'mijn' = speler 1, 'wild' = speler 2.
// Even snel: het toeval bepaalt wie eerst gaat. gv.klaar = 'gewonnen' (speler 1 wint) of 'verloren' (speler 2 wint).
export function speelRonde(oud, keuze1, keuze2, rnd = Math.random) {
  if (oud.klaar) return { gv: oud, gebeurd: [] }
  const gv = kopie(oud); gv.beurt++
  const gebeurd = []
  if (keuze1?.soort === 'opgeven' || keuze2?.soort === 'opgeven') {
    const wie = keuze1?.soort === 'opgeven' ? 'mijn' : 'wild'
    gv.klaar = wie === 'mijn' ? 'verloren' : 'gewonnen'
    gebeurd.push({ wie, opgeven: true })
    return { gv, gebeurd }
  }
  const id1 = gv.mijn.aanvallen.includes(keuze1?.id) ? keuze1.id : gv.mijn.aanvallen[0]
  const id2 = gv.wild.aanvallen.includes(keuze2?.id) ? keuze2.id : gv.wild.aanvallen[0]
  const een = () => { gebeurd.push(doeAanval('mijn', gv, id1, rnd)); if (gv.wild.leven <= 0) { gv.wild.leven = 0; gv.klaar = 'gewonnen' } }
  const twee = () => { gebeurd.push(doeAanval('wild', gv, id2, rnd)); if (gv.mijn.leven <= 0) { gv.mijn.leven = 0; gv.klaar = 'verloren' } }
  const eerst = gv.mijn.snelheid > gv.wild.snelheid || (gv.mijn.snelheid === gv.wild.snelheid && rnd() < 0.5)
  if (eerst) { een(); if (!gv.klaar) twee() } else { twee(); if (!gv.klaar) een() }
  return { gv, gebeurd }
}

// Hoeveel ervaring levert dit op?
export function ervaring(gv) {
  if (gv.wild?.kist) return gv.klaar === 'gewonnen' ? 5 + 3 * gv.wild.level : 0
  if (gv.klaar === 'gewonnen') return 15 + 10 * gv.wild.level
  if (gv.klaar === 'gevangen') return 10 + 5 * gv.wild.level
  if (gv.klaar === 'verloren') return 5
  return 0
}
export const levenProcent = v => Math.round(100 * v.leven / v.max)
