// geomongevecht.js (v13, 10 dec 2026, Marcel) - de regels van een gevecht tussen twee geomon (beurt om beurt).
//
// In gewone woorden:
//   - Genezen kan maar 2 keer per gevecht.
//   - Elke soort heeft eigen sterktes (leven, aanval, verdediging, snelheid) en drie aanvallen: een gewone, een sterke die
//     vaker mist, en een speciale (de ander verzwakken of jezelf genezen). Hoe hoger het level, hoe sterker.
//   - Elke beurt kies jij: aanvallen, vangen of vluchten. Daarna doet de wilde geomon iets. Wie sneller is, valt eerst aan.
//   - Vangen lukt beter als de wilde verzwakt is (van 20% bij vol leven tot 90% bijna op). Mislukt het, dan valt hij aan.
//   - Wilde geomon op 0: verslagen, hij loopt weg en jij krijgt ervaring. Jouw geomon op 0: uitgeput (geen dood).
//   - Een hongerige, vieze of verdrietige geomon doet 15% minder schade (verzorgen loont).
// v11 (6 dec 2026, Marcel): Yogi en het type Psyche. Psyche wint van water, bos wint van psyche (veld > bos > psyche >
//   water > veld). Yogi: Laten zweven (de ander optillen en laten vallen), Gedachtestoot (psyche) en Meditatie (genezen).
//   Versla je hem, dan krijg je geneeskrachtige kruiden in plaats van vlees.
// v9 (4 dec 2026, Marcel): een kist open je met eigen acties (KIST_ACTIES): Slaan, Gooien, Schudden, Trekken, elk met zijn
//   eigen schade. Is de balk bijna leeg (OPEN_GRENS, het gele stuk), dan kun je hem openen ({ soort: 'openen' }). Is de balk
//   helemaal leeg, dan is de kist kapot (kapot, klaar = 'kapot' bij een losse kist) en krijg je niks.
//   Keuze: { soort: 'kist', actie: 'slaan' }. Een gewone aanval op een kist telt als Slaan.
// v12 (9 dec 2026, Marcel): de schildpad, Schildvuist en Schildridder (water): BASIS, AANVALLEN_VAN, TYPE_VAN.
// v8 (4 dec 2026, Marcel): vlees per type (vleesVan): versla je een wilde geomon, dan krijg je een stuk vlees: veld (haan)
//   een kippenpoot, water (kikker) een zalmmoot, bos (beer) een biefstuk. De spullen staan in geomon.js (ITEMS).
// v7 (4 dec 2026, Marcel): een kist NAAST een wilde geomon (gv.kist, met nieuwGevecht(mijn, wild, kist)). Je kiest zelf
//   wie je aanvalt: { soort: 'aanval', id, doel: 'kist' } (anders de wilde). De wilde valt jou gewoon aan; de kist telt
//   elke beurt af (gebeurd: { wie: 'kist', over }). Leven op = open (gv.kist.open, gebeurd { wie: 'kist', open: true }),
//   aftellen op = weggezakt (gv.kist.weg). Versla of vang je de wilde terwijl de kist er nog ligt, dan gaat het gevecht
//   door tegen de kist alleen (gv.wildKlaar); daarna wordt gv.klaar alsnog 'gewonnen' of 'gevangen'. Vluchten of
//   uitgeput = de kist is weg. kistErvaring(gv): ervaring voor een geopende kist.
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
// v10 (4 dec 2026, Marcel): de wilde geomon verdedigt soms (computerVerdedigt): als hij al wat leven kwijt is, nooit twee
//   beurten achter elkaar en niet als hij al vol opgeladen is; ben jij opgeladen (⚡), dan blokt hij vaak. Hij gaat dan eerst ({ wie: 'wild', verdedig: true }), jouw
//   aanval doet maar de helft, en zijn volgende aanval is sterker. Op het scherm staat hij dan in de verdedigingshouding.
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
  yogi: { leven: 44, aanval: 12, verdediging: 9, snelheid: 14 },     // v11: snel en slim, niet zo sterk
  // v12 (9 dec 2026): de schildpad en zijn evoluties: taai (veel verdediging), traag; elke vorm wat sterker
  schildpad: { leven: 50, aanval: 10, verdediging: 13, snelheid: 7 },
  schildvuist: { leven: 54, aanval: 13, verdediging: 15, snelheid: 8 },
  schildridder: { leven: 58, aanval: 14, verdediging: 18, snelheid: 7 },
  // 15 dec 2026: de draak (sterk, niet snel), de stekelwasbeer (snel, prikt) en de kusvis (taai, geneest)
  draak: { leven: 48, aanval: 14, verdediging: 10, snelheid: 10 },
  stekelwasbeer: { leven: 44, aanval: 12, verdediging: 11, snelheid: 13 },
  kusvis: { leven: 48, aanval: 10, verdediging: 11, snelheid: 11 },
  ei: { leven: 40, aanval: 8, verdediging: 13, snelheid: 7 },          // 15 dec 2026: het geomon-ei: taai, niet sterk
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
  // v11 (6 dec 2026): Yogi. Laten zweven = de ander optillen met je gedachten en laten vallen (gewone aanval)
  zweven: { naam: 'Laten zweven', naamEn: 'Levitate', kracht: 40, raak: 0.95 },
  gedachtestoot: { naam: 'Gedachtestoot', naamEn: 'Mind blast', kracht: 58, raak: 0.78, type: 'psyche' },
  meditatie: { naam: 'Meditatie', naamEn: 'Meditate', kracht: 0, raak: 1, effect: 'genezen' },
  // v12 (9 dec 2026): de schildpad (kruipt in zijn schild om te genezen), de Schildvuist (bokst) en de Schildridder
  kopstoot: { naam: 'Kopstoot', naamEn: 'Headbutt', kracht: 40, raak: 0.95 },
  spetteren: { naam: 'Spetteren', naamEn: 'Splash', kracht: 52, raak: 0.8, type: 'water' },
  intrekken: { naam: 'Intrekken', naamEn: 'Hide in shell', kracht: 0, raak: 1, effect: 'genezen' },
  vuistslag: { naam: 'Vuistslag', naamEn: 'Punch', kracht: 46, raak: 0.9 },
  golfslag: { naam: 'Golfslag', naamEn: 'Wave crash', kracht: 60, raak: 0.76, type: 'water' },
  bozeblik: { naam: 'Boze blik', naamEn: 'Glare', kracht: 0, raak: 1, effect: 'aanval-omlaag' },
  schildstoot: { naam: 'Schildstoot', naamEn: 'Shield bash', kracht: 50, raak: 0.9 },
  vloedgolf: { naam: 'Vloedgolf', naamEn: 'Tidal wave', kracht: 66, raak: 0.72, type: 'water' },
  strijdkreet: { naam: 'Strijdkreet', naamEn: 'Battle cry', kracht: 0, raak: 1, effect: 'verdediging-omlaag' },
  // 15 dec 2026: de draak, de stekelwasbeer en de kusvis
  staartzwiep: { naam: 'Staartzwiep', naamEn: 'Tail whip', kracht: 42, raak: 0.92 },
  vuurstoot: { naam: 'Vuurstoot', naamEn: 'Fire burst', kracht: 62, raak: 0.75, type: 'veld' },
  vleugelwind: { naam: 'Vleugelwind', naamEn: 'Wing gust', kracht: 0, raak: 1, effect: 'verdediging-omlaag' },
  krabben: { naam: 'Krabben', naamEn: 'Scratch', kracht: 42, raak: 0.93 },
  stekelregen: { naam: 'Stekelregen', naamEn: 'Quill storm', kracht: 58, raak: 0.78, type: 'bos' },
  stekelsop: { naam: 'Stekels op', naamEn: 'Bristle up', kracht: 0, raak: 1, effect: 'aanval-omlaag' },
  zuigen: { naam: 'Zuigzoen', naamEn: 'Suction kiss', kracht: 40, raak: 0.95 },
  bubbelstraal: { naam: 'Bubbelstraal', naamEn: 'Bubble beam', kracht: 55, raak: 0.8, type: 'water' },
  blaadjedans: { naam: 'Blaadjedans', naamEn: 'Leaf dance', kracht: 0, raak: 1, effect: 'genezen' },
  // 15 dec 2026: het geomon-ei
  rollen: { naam: 'Rollen', naamEn: 'Roll', kracht: 38, raak: 0.95 },
  wiebelen: { naam: 'Wiebelen', naamEn: 'Wobble', kracht: 0, raak: 1, effect: 'aanval-omlaag' },
  eierschaal: { naam: 'Harde schaal', naamEn: 'Hard shell', kracht: 0, raak: 1, effect: 'genezen' },
}
// Types: wie wint van wie (de sterke aanval van een soort heeft het type van die soort)
export const TYPES = {
  veld: { naam: 'Veld', naamEn: 'Field', icoon: '\u{1F33E}', sterkTegen: 'bos' },
  water: { naam: 'Water', naamEn: 'Water', icoon: '\u{1F4A7}', sterkTegen: 'veld' },
  bos: { naam: 'Bos', naamEn: 'Forest', icoon: '\u{1F332}', sterkTegen: 'psyche' },
  psyche: { naam: 'Psyche', naamEn: 'Psychic', icoon: '\u{1F52E}', sterkTegen: 'water' },   // v11: Yogi
}
export const TYPE_VAN = { haan: 'veld', kikker: 'water', beer: 'bos', yogi: 'psyche', schildpad: 'water', schildvuist: 'water', schildridder: 'water',
  draak: 'veld', stekelwasbeer: 'bos', kusvis: 'water' }
export const SUPER = 1.2, NIET_ZO = 0.85
// De acties tegen een kist (v9): [van, tot] schade. Trekken is altijd precies hetzelfde.
export const KIST_ACTIES = {
  slaan: { icoon: '\u{1F44A}', naam: 'Slaan', naamEn: 'Hit', schade: [9, 13] },
  gooien: { icoon: '\u{1F93E}', naam: 'Gooien', naamEn: 'Throw', schade: [14, 26] },
  schudden: { icoon: '\u{1F4AB}', naam: 'Schudden', naamEn: 'Shake', schade: [2, 5] },
  trekken: { icoon: '\u{1FAA2}', naam: 'Trekken', naamEn: 'Pull', schade: [7, 7] },
}
export const OPEN_GRENS = 0.2                    // de laatste 20% van de balk: dan kan hij open
export const openGrens = k => Math.ceil((k?.max || 0) * OPEN_GRENS)
export const kanOpenen = k => Boolean(k && !k.open && !k.kapot && !k.weg && k.leven > 0 && k.leven <= openGrens(k))
export function kistSchade(actie, rnd = Math.random) {
  const [van, tot] = (KIST_ACTIES[actie] || KIST_ACTIES.slaan).schade
  return van + Math.min(tot - van, Math.floor(rnd() * (tot - van + 1)))
}

// Welk stuk vlees je krijgt als je een wilde geomon van dit type verslaat (v8)
export const VLEES_VAN_TYPE = { veld: 'kippenpoot', water: 'zalm', bos: 'biefstuk', psyche: 'kruiden' }   // Yogi: geneeskrachtige kruiden
export const vleesVan = soort => VLEES_VAN_TYPE[TYPE_VAN[soort]] || 'biefstuk'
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
  yogi: ['zweven', 'gedachtestoot', 'meditatie'],
  schildpad: ['kopstoot', 'spetteren', 'intrekken'],
  schildvuist: ['vuistslag', 'golfslag', 'bozeblik'],
  schildridder: ['schildstoot', 'vloedgolf', 'strijdkreet'],
  draak: ['staartzwiep', 'vuurstoot', 'vleugelwind'],
  stekelwasbeer: ['krabben', 'stekelregen', 'stekelsop'],
  kusvis: ['zuigen', 'bubbelstraal', 'blaadjedans'],
  ei: ['rollen', 'wiebelen', 'eierschaal'],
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

// mijn = { soort, level, leven (procent), zwak (stemming slecht) }; wild = { soort, level }; kist (v7) = kistVechter(...) of niets
export function nieuwGevecht(mijn, wild, kist = null) {
  const gv = { mijn: vechter(mijn.soort, mijn.level, mijn.leven ?? 100, mijn.zwak), wild: vechter(wild.soort, wild.level, 100),
    beurt: 0, klaar: null }
  if (kist) gv.kist = { ...kist, trede: { ...kist.trede } }
  return gv
}
// Ligt er (nog) een kist die je kunt openbreken? Is de wilde er nog?
export const kistActief = gv => Boolean(gv?.kist && !gv.kist.open && !gv.kist.weg && !gv.kist.kapot)
export const wildActief = gv => !gv?.wildKlaar
export const kistErvaring = gv => (gv?.kist?.open ? 5 + 3 * gv.kist.level : 0)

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
// v13 (10 dec 2026): ook voor 2 tegen 2 (geomondubbel.js): doeAanval(wie, { mijn, wild }, id, rnd).
export function doeAanval(wie, gv, id, rnd, doel = null) {
  const ik = gv[wie], ander = doel === 'kist' ? gv.kist : gv[wie === 'mijn' ? 'wild' : 'mijn']
  const a = AANVALLEN[id]
  const g = { wie, aanval: id, raak: true }
  if (doel === 'kist') g.doel = 'kist'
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

// v10: verdedigt de wilde (de computer) deze beurt? Alleen als hij al wat leven kwijt is, nooit twee keer achter elkaar.
// Is de ander opgeladen (⚡), dan blokt hij vaak; anders soms, als hij al wat leven kwijt is.
export const VERDEDIG_KANS = 0.08, BLOK_KANS = 0.5
export function computerVerdedigt(gv, wie = 'wild', rnd = Math.random) {
  const ik = gv[wie], ander = gv[wie === 'mijn' ? 'wild' : 'mijn']
  if (!ik || ik.kist || ik.vorigeVerdedig || (ik.lading || 0) >= MAX_LADING) return false
  if (ander?.lading > 0) return rnd() < BLOK_KANS
  if (ik.leven > ik.max * 0.75) return false
  return rnd() < VERDEDIG_KANS
}

// Een vechter die (weer) het veld op komt: verzwakkingen zijn weg, het leven en het aantal keer genezen blijven.
const fris = v => ({ ...v, trede: { aanval: 0, verdediging: 0 }, lading: 0, verdedigt: false })

const kopie = gv => ({ ...gv, mijn: { ...gv.mijn, trede: { ...gv.mijn.trede } }, wild: { ...gv.wild, trede: { ...gv.wild.trede } },
  ...(gv.kist ? { kist: { ...gv.kist, trede: { ...gv.kist.trede } } } : {}) })

// Een gevecht tegen een kist: kist = kistVechter(...) uit geomonkist.js
export const kistGevecht = (mijn, kist) => ({ mijn: vechter(mijn.soort, mijn.level, mijn.leven ?? 100, mijn.zwak), wild: { ...kist, trede: { ...kist.trede } }, beurt: 0, klaar: null })

// Eén beurt. keuze = { soort: 'aanval', id } | { soort: 'verdedig' } | { soort: 'vang' } | { soort: 'vlucht' } | { soort: 'wissel', vechter }.
// Geeft { gv, gebeurd: [...] } terug; gv.klaar wordt 'gewonnen', 'verloren', 'gevangen' of 'gevlucht'.
export function speelBeurt(oud, keuze, rnd = Math.random) {
  if (oud.klaar) return { gv: oud, gebeurd: [] }
  const gv = kopie(oud); gv.beurt++
  const gebeurd = []
  // v7: een kist naast de wilde. Is de wilde al verslagen of gevangen, dan sla je alleen nog de kist.
  const metKist = kistActief(oud)
  if (metKist && (!keuze || (keuze.soort === 'aanval' && keuze.doel === 'kist') ||
    (!wildActief(oud) && ['aanval', 'vang', 'verdedig'].includes(keuze.soort)))) keuze = { soort: 'kist', actie: 'slaan' }
  if (!metKist && ['kist', 'openen'].includes(keuze?.soort) && !gv.wild.kist) keuze = { soort: 'aanval' }   // geen kist meer
  beurtKern(gv, keuze, rnd, gebeurd)
  if (metKist) {
    if (gv.kist.leven <= 0 && !gv.kist.kapot) { gv.kist.leven = 0; gv.kist.kapot = true; gebeurd.push({ wie: 'kist', kapot: true }) }
    if (['gewonnen', 'gevangen'].includes(gv.klaar) && kistActief(gv)) { gv.wildKlaar = gv.klaar; gv.klaar = null }
    if (!gv.klaar && kistActief(gv)) {             // de kist zakt een stukje weg
      gv.kist.over = Math.max(0, (gv.kist.over ?? 1) - 1)
      gebeurd.push({ wie: 'kist', over: gv.kist.over })
      if (gv.kist.over <= 0) { gv.kist.weg = true; gebeurd.push({ wie: 'kist', weg: true }) }
    }
    if (!gv.klaar && gv.wildKlaar && !kistActief(gv)) gv.klaar = gv.wildKlaar
  }
  return { gv, gebeurd }
}

function beurtKern(gv, keuze, rnd, gebeurd) {
  const wildWeg = !wildActief(gv)                 // v7: de wilde is al verslagen of gevangen (alleen de kist ligt er nog)
  // v10: de wilde verdedigt soms; dat gaat altijd eerst, en dan valt hij deze beurt niet aan
  const wildSchild = !wildWeg && !gv.wild.kist && !['vlucht', 'kist', 'openen'].includes(keuze?.soort) && computerVerdedigt(gv, 'wild', rnd)
  gv.wild.vorigeVerdedig = wildSchild
  if (wildSchild) {
    gv.wild.lading = Math.min(MAX_LADING, (gv.wild.lading || 0) + 1)
    gv.wild.verdedigt = true
    gebeurd.push({ wie: 'wild', verdedig: true, lading: gv.wild.lading })
  }
  try { beurtRest(gv, keuze, rnd, gebeurd, wildWeg, wildSchild) } finally { gv.wild.verdedigt = false }
}

function beurtRest(gv, keuze, rnd, gebeurd, wildWeg, wildSchild) {
  const wildBeurt = () => {
    if (wildWeg || wildSchild) return
    if (gv.wild.kist) {                          // een kist slaat niet terug, maar zakt langzaam weg
      gv.wild.over = Math.max(0, (gv.wild.over ?? 1) - 1)
      gebeurd.push({ wie: 'wild', kist: true, over: gv.wild.over })
      if (gv.wild.over <= 0) gv.klaar = 'weg'
      return
    }
    const g = doeAanval('wild', gv, computerKeuze(gv, 'wild', rnd), rnd); gebeurd.push(g)
    if (gv.mijn.leven <= 0) { gv.mijn.leven = 0; gv.klaar = 'verloren' }
  }
  const doel = null
  // v9: een actie tegen de kist (Slaan, Gooien, Schudden, Trekken) of hem openen
  const kistDoe = () => {
    const los = Boolean(gv.wild.kist), k = los ? gv.wild : gv.kist
    if (keuze.soort === 'openen') {
      const gelukt = kanOpenen(k)
      gebeurd.push({ wie: 'mijn', openen: true, gelukt })
      if (gelukt) { k.open = true; if (los) gv.klaar = 'gewonnen'; else gebeurd.push({ wie: 'kist', open: true }) }
      return
    }
    const actie = KIST_ACTIES[keuze.actie] ? keuze.actie : 'slaan'
    const schade = Math.min(k.leven, kistSchade(actie, rnd))
    k.leven -= schade
    gebeurd.push({ wie: 'mijn', kistActie: actie, schade, ...(los ? {} : { doel: 'kist' }) })
    if (los && k.leven <= 0) { k.leven = 0; k.kapot = true; gv.klaar = 'kapot' }
  }
  if (gv.wild.kist && !['kist', 'openen', 'vlucht', 'wissel', 'verdedig'].includes(keuze?.soort)) keuze = { soort: 'kist', actie: 'slaan' }
  if (['kist', 'openen'].includes(keuze?.soort)) {
    if (gv.wild.kist || wildWeg || gv.mijn.snelheid >= gv.wild.snelheid) { kistDoe(); if (!gv.klaar) wildBeurt() }
    else { wildBeurt(); if (!gv.klaar) kistDoe() }
    return
  }
  const mijnBeurt = id => {
    const g = doeAanval('mijn', gv, id, rnd, doel); gebeurd.push(g)
    if (!doel && gv.wild.leven <= 0) { gv.wild.leven = 0; gv.klaar = 'gewonnen' }
  }
  if (keuze?.soort === 'vlucht') { gv.klaar = 'gevlucht'; gebeurd.push({ wie: 'mijn', vlucht: true }); return }
  if (keuze?.soort === 'wissel' && keuze.vechter?.leven > 0) {
    gv.mijn = fris(keuze.vechter)
    gebeurd.push({ wie: 'mijn', wissel: true, soort: gv.mijn.soort })
    wildBeurt()
    return
  }
  if (keuze?.soort === 'verdedig') {             // altijd eerst; daarna valt de wilde aan op je schild
    gv.mijn.lading = Math.min(MAX_LADING, (gv.mijn.lading || 0) + 1)
    gv.mijn.verdedigt = true
    gebeurd.push({ wie: 'mijn', verdedig: true, lading: gv.mijn.lading })
    wildBeurt()
    gv.mijn.verdedigt = false
    return
  }
  if (keuze?.soort === 'vang' && gv.wild.kist) keuze = { soort: 'aanval' }   // een kist vang je niet
  if (keuze?.soort === 'vang') {
    const kans = vangKans(gv), gelukt = rnd() < kans
    gebeurd.push({ wie: 'mijn', vang: true, gelukt, kans })
    if (gelukt) { gv.klaar = 'gevangen'; return }
    wildBeurt()
    return
  }
  const id = gv.mijn.aanvallen.includes(keuze?.id) ? keuze.id : gv.mijn.aanvallen[0]
  if (gv.mijn.snelheid >= gv.wild.snelheid) { mijnBeurt(id); if (!gv.klaar) wildBeurt() }
  else { wildBeurt(); if (!gv.klaar) mijnBeurt(id) }
}

// Jouw geomon is uitgeput: stuur een andere erin. Het gevecht gaat dan gewoon verder (de wilde krijgt geen extra beurt).
export function stuurIn(oud, nieuw) {
  if (oud.klaar !== 'verloren' || !(nieuw?.leven > 0)) return oud   // (een kist ernaast blijft liggen)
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
