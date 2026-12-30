// hexgl-banen.js (28 dec 2026, Marcel) - de banen van HexGP 🏁: Neonstad (de weg van HexGL, maar breed) en acht banen in
// andere landschappen: woestijn, poolnacht, jungle, vulkaan, strand, de maan, Mars en binnen in een ruimteschip. Zonder scherm (een Node-test loopt alles na);
// hoe ze eruitzien staat in hexgl-biomen.js.
//
//   BANEN                 alle banen, op volgorde: { id, naam, icoon, tekst, half, par, … }
//   baanVan(id)           één baan (onbekend = Neonstad)
//   zetBaan(id)           deze baan rijden: LIJN en LENGTE veranderen mee (wie ze importeert, ziet de nieuwe vanzelf)
//   LIJN, LENGTE          de lijn over de baan van nu: punten op ongeveer 40 van elkaar, [x, y, z, halve breedte]
//   maakLijn(baan)        de lijn van een eigen baan uit zijn punten (een gesloten, gladde lus)
//   maakKaart(baan, lijn) de botsing- en hoogtekaart voor ShipControls (zoals de plaatjes van Neonstad, maar berekend)
//   zijwegVan(id)         de tweede weg van een gesplitste route (een open lijn), of null
//   KLOK, spuit(t, i)     de klok van de trucs op de baan, en of lavafontein i nu spuit
//   tempoFactor(id, kl)   hoe lang een ronde duurt tegenover Neonstad: voor eerlijke punten, medailles en Tegen de klok
//
// Een nieuwe baan: punten (van boven gezien, x en z tussen -2700 en 2700; de start is het eerste punt en je rijdt eerst
// recht naar het tweede, met dezelfde x en een grotere z), half (de halve breedte), hoog (heuvels:
// [hoogte, hoe vaak per ronde, verschuiving]), boost (waar de versnellingsstroken liggen, als deel van de ronde, of [punt, hoe ver opzij]) en par.
// De trucs van een baan (29 dec 2026, allemaal als deel van de ronde; alles mag weg):
//   kantel   hoe schuin de bochten hoogstens liggen (0.17 = de buitenkant 17 omhoog op 100 opzij)
//   zijweg   { van, tot, half, rek, boost }: een tweede, smallere weg die splitst en weer aansluit (de computer rijdt de hoofdweg)
//   sprong   { op, lang, hoog, gat }: een schans; over 'gat' punten is er geen wegdek. Je vliegt er altijd overheen
//   duik     { op, lang, diep }: de weg gaat omlaag en weer omhoog (onder water)
//   wind     { van, tot, kracht, ringen }: zijwind (kracht < 0 = de andere kant op)
//   geisers  [ … ]: lavafonteinen; vlieg je door de ring terwijl hij spuit, dan krijg je een duw
//   poorten  [ … ]: grote ringen die je altijd een duw geven
// En deze (29 dec 2026), met punten van de lijn (40 uit elkaar) in plaats van een deel van de ronde; zie ook hexgl-vormen.js:
//   vormen   [{ soort: 'buis' | 'pijp' | 'kom' | 'looping', van, tot }]: een stuk weg in een andere vorm
//   golven   [[punt, hoogte], …]: hoge heuvels, met vering en zwaartekracht (hexgl-veer.js); in Neonstad boven op de oude weg
//   veer     { omlaag, zwaar }: hoeveel harder je bergaf gaat (zo afgesteld dat een ronde ongeveer even lang duurt als par), en een
//            andere zwaartekracht (op de maan en op Mars zweef je langer)
//   schansen [{ op, lang, hoog, gat }]: kleinere sprongen, zonder kloof
//   hoepels  [{ bij, opzij, zweef }]: een ring om doorheen te mikken voor een duw (opzij -1 tot 1; zweef = boven een sprong)
//   laad     [{ van, tot, opzij }]: een groene strook die je schild oplaadt
// tests/hexgl/test-hexgl-banen.mjs kijkt of de bochten ruim genoeg zijn en de baan nergens te dicht langs zichzelf komt.
import { VEER, maakHoogte } from './hexgl-veer.js?v=1'
import { maakVormen, RING_RAAK, LAAD_BREED, LAAD_TEMPO } from './hexgl-vormen.js?v=1'
import { LIJN as STAD_LIJN, LENGTE as STAD_LENGTE } from './hexgl-baan.js?v=1'

export const KAART = 2048, RATIO = 2048 / 6000   // even groot als de kaarten van HexGL: 2048 pixels over 6000 eenheden
export const START_PUNT = 3    // de startpoort staat bij dit punt van de lijn (net vóór de voorste schepen)
export const WEG_ONDER = 9     // zoveel ligt het wegdek onder de lijn (de lijn is de hoogte waarop je schip zweeft)

// par: een ronde met de automaat (die netjes rijdt en remt), in ms: [Rustig, Snel]. Gemeten zoals tests/tools/proef519.py.
export const BANEN = [
  { id: 'stad', naam: 'Neonstad', icoon: '🌃', tekst: 'De langste baan: hoog tussen de torens, met een magneettunnel.', half: 88, par: [74000, 59000],
    golven: [[0, 0], [16, 0], [24, 105], [32, 0], [64, 0], [72, 75], [80, 0], [106, 0], [114, 75], [122, 0], [157, 0], [165, 75], [173, 0], [181, 90], [189, 0], [215, 0], [223, 75], [231, 0], [257, 0], [265, 90], [273, 0], [299, 0], [307, 75], [315, 0], [368, 0], [376, 105], [384, 0], [415, 0], [423, 75], [431, 0], [457, 0], [465, 105], [473, 0], [499, 0], [507, 90], [515, 0], [518, 0], [526, 75], [534, 0], [560, 0], [568, 75], [576, 0], [602, 0], [610, 105], [618, 0], [644, 0], [652, 105], [660, 0], [668, 90], [676, 0], [752, 0], [760, 105], [768, 0], [801, 0]], veer: { omlaag: 0.56 },
    boost: [[30, 0.15], [104, -0.15], [178, -0.25], [257, -0.25], [326, 0], [370, 0.15], [483, 0], [518, 0.15], [603, 0.15], [697, 0.15], [741, -0.15], [788, 0.15]], kantel: 0.17,
    vormen: [{ soort: 'looping', van: 331, tot: 363 }], hoepels: [{ bij: 140, opzij: -0.45 }, { bij: 208, opzij: 0.45 }, { bij: 416, opzij: -0.45 }, { bij: 625, opzij: 0.45 }], laad: [{ van: 112, tot: 128, opzij: -0.74 }, { van: 556, tot: 574, opzij: 0.74 }] },
  { id: 'woestijn', naam: 'Duinenrit', icoon: '🏜️', tekst: 'Woestijn: onder een rotsboog door en langs turbines met zijwind.', half: 88, par: [55800, 41100],
    punten: [[-2450, -1200], [-2450, 0], [-2400, 1300], [-1700, 2350], [-700, 2250], [-350, 1300], [-700, 350], [-450, -450], [350, -500], [750, 300], [700, 1400], [1200, 2350], [2200, 2250], [2550, 1200], [2300, 200], [1900, -650], [2400, -1500], [2000, -2400], [900, -2350], [0, -1750], [-900, -1900], [-1700, -2500], [-2400, -2150]],
    hoog: [], boost: [0.09, 0.33, 0.56, 0.83],
    kantel: 0.17, wind: { van: 0.565, tot: 0.65, kracht: 0.3, ringen: [0.58, 0.603, 0.626, 0.647] },
    vormen: [{ soort: 'looping', van: 14, tot: 46 }, { soort: 'pijp', van: 432, tot: 472 }], hoepels: [{ bij: 115, opzij: 0.45 }, { bij: 290, opzij: -0.45 }, { bij: 455, opzij: -0.74 }, { bij: 520, opzij: 0.45 }], laad: [{ van: 262, tot: 278, opzij: -0.74 }, { van: 440, tot: 460, opzij: 0.8 }],
    // hoge duinen (hexgl-veer.js): vlak bij de looping, de halve pijp en de start; verder klimmen, vallen en golven
    golven: [[0, 0], [54, 0], [80, 340], [96, 60], [105, 180], [113, 80], [121, 190], [129, 85], [138, 200], [146, 90], [172, 420], [180, 420], [208, 60], [218, 60], [227, 165], [236, 60],
      [292, 60], [306, 235], [314, 130], [323, 215], [335, 60], [345, 60], [354, 150], [363, 60], [374, 60], [400, 400], [414, 215], [428, 0], [478, 0], [487, 110], [496, 0], [505, 115], [514, 0], [522, 0], [538, 230], [546, 150], [560, 0]], veer: { omlaag: 1.95 } },
  { id: 'ijs', naam: 'Poolnacht', icoon: '❄️', tekst: 'Een sprong over een ijskloof, twee routes en een ingevroren ruimteschip.', half: 92, par: [55700, 41000],
    golven: [[0, 0], [12, 0], [38, 360], [47, 235], [55, 350], [77, 30], [88, 190], [136, 190], [145, 300], [153, 210], [161, 305], [170, 200], [186, 380], [199, 205], [211, 370], [236, 5], [254, 250], [269, 60], [311, 60], [323, 235], [331, 130], [342, 290], [368, 290], [377, 165], [393, 390], [417, 40], [425, 145], [438, 70], [455, 70], [464, 180], [473, 55], [498, 400], [521, 70], [538, 70], [547, 200], [562, 0], [574, 0]], veer: { omlaag: 1.53 },
    punten: [[-2500, -800], [-2500, 700], [-2350, 1900], [-1400, 2450], [0, 2350], [1400, 2450], [2400, 2050], [2400, 1050], [1500, 650], [300, 750], [-650, 550], [-750, -350], [200, -650], [1400, -500], [2350, -750], [2450, -1850], [1500, -2400], [200, -2200], [-1100, -2400], [-2200, -2000]],
    hoog: [], boost: [0.05, 0.3, 0.55, 0.72],
    kantel: 0.16, sprong: { op: 0.618, lang: 20, hoog: 115, gat: 11 }, zijweg: { van: 0.777, tot: 0.9233, half: 50, rek: 1.5, boost: [0.35, 0.68] },
    vormen: [{ soort: 'pijp', van: 92, tot: 132 }, { soort: 'kom', van: 272, tot: 308 }], hoepels: [{ bij: 113, opzij: -0.74 }, { bij: 215, opzij: 0.45 }, { bij: 290, opzij: 0.55 }, { bij: 355, opzij: 0.4, zweef: true }], laad: [{ van: 100, tot: 120, opzij: 0.8 }, { van: 540, tot: 556, opzij: -0.74 }] },
  { id: 'jungle', naam: 'Junglepad', icoon: '🌴', tekst: 'Oerwoud met twee routes: buitenom, of smal dwars door de tempel.', half: 82, par: [52600, 38700],
    golven: [[0, 0], [10, 0], [36, 350], [62, 10], [70, 120], [78, 35], [87, 160], [131, 160], [145, 340], [153, 235], [162, 355], [182, 75], [195, 260], [214, 260], [222, 370], [248, 10], [261, 155], [270, 40], [278, 125], [288, 80], [346, 80], [366, 290], [390, 25], [398, 135], [407, 20], [415, 115], [424, 10], [450, 365], [476, 15], [489, 150], [515, 150], [530, 0], [539, 0]], veer: { omlaag: 1.22 },
    punten: [[-2500, -300], [-2500, 700], [-2250, 1700], [-1400, 1850], [-950, 950], [-300, 600], [350, 1200], [300, 2150], [1200, 2550], [2200, 2100], [2300, 1050], [1500, 550], [550, 150], [450, -650], [1300, -900], [2200, -1050], [2450, -1950], [1500, -2500], [550, -2050], [-300, -1350], [-1050, -1850], [-1900, -2150], [-2450, -1350]],
    hoog: [], boost: [0.06, 0.27, 0.648, 0.8],
    kantel: 0.16, zijweg: { van: 0.3785, tot: 0.5529, half: 48, rek: 1.5, boost: [0.3, 0.72] },
    vormen: [{ soort: 'kom', van: 90, tot: 128 }, { soort: 'buis', van: 306, tot: 343 }], schansen: [{ op: 502, lang: 18, hoog: 90, gat: 6 }], hoepels: [{ bij: 110, opzij: 0.55 }, { bij: 325, opzij: 0.8 }, { bij: 412, opzij: -0.45 }, { bij: 502, opzij: -0.4, zweef: true }], laad: [{ van: 62, tot: 76, opzij: 0.74 }, { van: 460, tot: 476, opzij: -0.74 }] },
  { id: 'vulkaan', naam: 'Vuurkrater', icoon: '🌋', tekst: 'Rond een vulkaan, met steile bochten en lavafonteinen die je een duw geven.', half: 86, par: [54400, 40000],
    golven: [[0, 0], [10, 0], [19, 105], [27, 20], [51, 340], [75, 5], [100, 340], [108, 215], [116, 340], [124, 215], [132, 155], [141, 285], [155, 80], [175, 310], [187, 165], [199, 330], [293, 330], [301, 440], [320, 185], [334, 390], [345, 220], [353, 345], [365, 160], [381, 435], [400, 155], [417, 370], [442, 15], [450, 138], [458, 15], [476, 285], [485, 165], [493, 265], [511, 30], [523, 110], [549, 110], [559, 0], [560, 0]], veer: { omlaag: 1.48 },
    punten: [[-2500, -600], [-2500, 700], [-1900, 1900], [-700, 2500], [700, 2450], [1900, 1850], [2500, 700], [2450, -700], [1950, -1650], [1150, -1500], [1000, -500], [1150, 400], [600, 1150], [-400, 1200], [-1150, 550], [-1150, -400], [-500, -1150], [-250, -1950], [-1000, -2550], [-2100, -1950]],
    hoog: [], boost: [0.08, 0.35, 0.6, 0.85],
    kantel: 0.24, geisers: [0.17, 0.215, 0.26, 0.79],
    vormen: [{ soort: 'buis', van: 202, tot: 241 }, { soort: 'kom', van: 248, tot: 290 }], schansen: [{ op: 536, lang: 18, hoog: 95, gat: 7 }], hoepels: [{ bij: 222, opzij: 0.8 }, { bij: 268, opzij: -0.55 }, { bij: 360, opzij: 0.45 }, { bij: 536, opzij: 0.4, zweef: true }], laad: [{ van: 62, tot: 78, opzij: 0.74 }, { van: 398, tot: 414, opzij: -0.74 }] },
  { id: 'strand', naam: 'Koraalbaai', icoon: '🏝️', tekst: 'Over zee en door een glazen tunnel onder water. De breedste baan, fijn om te beginnen.', half: 96, par: [57500, 42300],
    golven: [[0, 0], [36, 0], [50, 170], [58, 80], [67, 190], [82, 5], [99, 170], [108, 65], [131, 290], [156, 45], [165, 160], [174, 60], [183, 155], [191, 55], [215, 295], [241, 10], [260, 205], [275, 10], [283, 16], [416, 16], [424, 120], [432, 30], [451, 285], [471, 25], [481, 110], [527, 110], [535, 20], [557, 300], [580, 0], [592, 0]], veer: { omlaag: 1.25 },
    punten: [[-2350, -900], [-2350, 300], [-1850, 1250], [-1950, 2250], [-850, 2550], [150, 2050], [1150, 2300], [2200, 2250], [2550, 1250], [1950, 450], [900, 400], [0, 700], [-850, 300], [-750, -600], [200, -800], [1200, -600], [2200, -700], [2600, -1600], [1900, -2450], [700, -2250], [-500, -2000], [-1500, -2450], [-2250, -1950]],
    hoog: [], boost: [0.07, 0.31, 0.7, 0.81],
    kantel: 0.12, duik: { op: 0.623, lang: 92, diep: 152 },
    vormen: [{ soort: 'kom', van: 286, tot: 318 }, { soort: 'pijp', van: 484, tot: 524 }], schansen: [{ op: 23, lang: 18, hoog: 90, gat: 6 }], hoepels: [{ bij: 23, opzij: 0.4, zweef: true }, { bij: 140, opzij: -0.45 }, { bij: 302, opzij: 0.55 }, { bij: 505, opzij: 0.74 }], laad: [{ van: 238, tot: 254, opzij: 0.74 }, { van: 492, tot: 512, opzij: -0.8 }] },
  { id: 'maan', naam: 'Maanbasis', icoon: '🌙', tekst: 'Op de maan, met de aarde aan de hemel en een lange sprong over een krater.', half: 90, par: [61100, 45000],
    golven: [[0, 0], [10, 0], [36, 295], [58, 55], [71, 185], [84, 20], [105, 295], [114, 200], [130, 415], [139, 295], [154, 450], [179, 130], [195, 300], [217, 0], [231, 180], [279, 180], [288, 295], [304, 85], [325, 335], [349, 85], [370, 355], [396, 10], [414, 205], [422, 110], [436, 260], [470, 260], [490, 460], [509, 240], [517, 325], [529, 185], [554, 430], [586, 0], [629, 0]], veer: { omlaag: 2.59, zwaar: 0.075 },
    punten: [[-2450, -900], [-2450, 500], [-2250, 1700], [-1350, 2400], [-350, 2000], [200, 1200], [870, 890], [1330, 1450], [1750, 2250], [2450, 2150], [2550, 1200], [2350, 200], [1700, -300], [800, -200], [-250, 150], [-1100, -200], [-1050, -1100], [-100, -1350], [1000, -1050], [2050, -1250], [2500, -2050], [1600, -2550], [400, -2250], [-800, -2450], [-1950, -2150]],
    hoog: [], boost: [0.07, 0.3, 0.5, 0.92],
    kantel: 0.18, sprong: { op: 0.72, lang: 30, hoog: 150, gat: 17 },
    vormen: [{ soort: 'buis', van: 234, tot: 276 }, { soort: 'looping', van: 589, tot: 621 }], hoepels: [{ bij: 120, opzij: 0.45 }, { bij: 256, opzij: -0.8 }, { bij: 400, opzij: 0.45 }, { bij: 453, opzij: -0.4, zweef: true }], laad: [{ van: 64, tot: 80, opzij: -0.74 }, { van: 508, tot: 524, opzij: 0.74 }] },
  { id: 'mars', naam: 'Marskloof', icoon: '🔴', tekst: 'Over de kloven van Mars, met een smalle weg dwars door een stad onder glas.', half: 88, par: [60200, 44300],
    golven: [[0, 0], [38, 0], [60, 320], [81, 20], [90, 150], [108, 150], [116, 40], [135, 315], [157, 20], [166, 150], [185, 150], [194, 280], [210, 45], [224, 250], [248, 250], [257, 380], [281, 90], [331, 90], [347, 310], [364, 60], [373, 190], [417, 190], [429, 30], [437, 140], [445, 25], [465, 310], [473, 220], [481, 325], [493, 175], [502, 285], [522, 65], [545, 380], [559, 190], [576, 400], [608, 0], [620, 0]], veer: { omlaag: 1.59, zwaar: 0.12 },
    punten: [[-2500, -500], [-2500, 900], [-2000, 2100], [-800, 2500], [400, 2100], [1500, 2500], [2450, 1950], [2450, 900], [1600, 400], [500, 750], [-500, 1150], [-1250, 450], [-950, -500], [150, -650], [1300, -500], [2350, -650], [2550, -1650], [1700, -2350], [600, -1950], [-500, -1700], [-1350, -2400], [-2300, -1850]],
    hoog: [], boost: [0.06, 0.4, 0.6, 0.85],
    kantel: 0.2, zijweg: { van: 0.158, tot: 0.2839, half: 50, rek: 1.5, boost: [0.25, 0.76] },
    vormen: [{ soort: 'looping', van: 8, tot: 35 }, { soort: 'kom', van: 284, tot: 328 }, { soort: 'pijp', van: 376, tot: 414 }], schansen: [{ op: 236, lang: 18, hoog: 85, gat: 5 }], hoepels: [{ bij: 236, opzij: 0.4, zweef: true }, { bij: 306, opzij: 0.55 }, { bij: 396, opzij: -0.74 }, { bij: 455, opzij: 0.45 }], laad: [{ van: 384, tot: 404, opzij: 0.8 }, { van: 584, tot: 600, opzij: 0.74 }] },
  { id: 'station', naam: 'Ruimtedok', icoon: '🚀', tekst: 'Binnen in een ruimteschip, met publiek, grote ramen en ringen die je een duw geven.', half: 90, par: [46100, 35000],
    golven: [[0, 0], [12, 0], [26, 110], [34, 60], [47, 160], [60, 50], [77, 190], [102, 5], [110, 60], [118, 0], [133, 100], [142, 25], [150, 80], [158, 30], [174, 140], [192, 20], [214, 170], [223, 105], [241, 110], [281, 110], [295, 50], [339, 50], [359, 175], [367, 120], [375, 180], [394, 20], [403, 95], [412, 25], [428, 160], [447, 15], [467, 175], [490, 10], [509, 165], [536, 0], [549, 0]], veer: { omlaag: 1.35 },
    punten: [[-2450, -1000], [-2450, 300], [-2350, 1600], [-1500, 2450], [-650, 1900], [-700, 800], [-350, -200], [600, -350], [950, 600], [900, 1700], [1700, 2450], [2500, 1800], [2500, 500], [2350, -700], [2450, -1800], [1500, -2450], [500, -1800], [-400, -1500], [-1100, -2250], [-2050, -2200]],
    hoog: [], boost: [0.07, 0.41, 0.62, 0.9],
    kantel: 0.2, poorten: [0.2, 0.33, 0.52, 0.8],
    vormen: [{ soort: 'kom', van: 244, tot: 278 }, { soort: 'buis', van: 298, tot: 336 }], hoepels: [{ bij: 205, opzij: -0.45 }, { bij: 262, opzij: -0.55 }, { bij: 317, opzij: 0.8 }], laad: [{ van: 128, tot: 144, opzij: 0.74 }, { van: 398, tot: 414, opzij: -0.74 }] },
]
const BASIS_PAR = [74000, 59000]   // Neonstad: daar horen de punten en medailles bij
export const baanVan = id => BANEN.find(b => b.id === id) || BANEN[0]
export const leesBaan = id => baanVan(id).id

const lijnen = new Map()
export function lijnVan(id) {
  const b = baanVan(id)
  if (!lijnen.has(b.id)) lijnen.set(b.id, b.id === 'stad' ? maakStadLijn(b) : maakLijn(b))
  return lijnen.get(b.id)
}
export function zetBaan(id) {
  BAAN = baanVan(id)
  const l = lijnVan(BAAN.id)
  LIJN = l.lijn; LENGTE = l.lengte
  return BAAN
}
export const zijwegVan = id => lijnVan(id).zij
export const tempoFactor = (id, klasse) => { const k = klasse === 1 ? 1 : 0; return id === BANEN[0].id ? 1 : baanVan(id).par[k] / BASIS_PAR[k] }

// een punt op een gladde kromme door b en c (Catmull-Rom)
const krom = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
const glad = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }

// de bochten schuin: hoe scherper, hoe schuiner (de buitenkant omhoog); vlak bij de start, een splitsing, een sprong en een duik
function schuin(baan, q, totaal) {
  const n = q.length, om = (i, j) => { const d = Math.abs(i - j) % n; return Math.min(d, n - d) }, zw = baan.zijweg, sp = baan.sprong, du = baan.duik
  let kant = q.map((p, i) => {
    const a = q[(i - 5 + n) % n], b = q[(i + 5) % n], d = Math.atan2(b[0] - p[0], b[1] - p[1]) - Math.atan2(p[0] - a[0], p[1] - a[1]), k = Math.atan2(Math.sin(d), Math.cos(d)) / (5 * totaal / n)
    let v = Math.max(-1, Math.min(1, -k / 0.0021)) * (baan.kantel || 0)
    v *= glad((Math.min(i, n - i) - 10) / 14)
    if (zw) for (const f of [zw.van, zw.tot]) v *= glad((om(i, Math.round(f * n)) - 22) / 14)
    if (sp) v *= glad((om(i, Math.round(sp.op * n)) - sp.lang / 2) / 12)
    if (du) v *= glad((om(i, Math.round(du.op * n)) - du.lang / 2) / 12)
    for (const s of baan.schansen || []) v *= glad((om(i, s.op) - s.lang / 2) / 10)
    for (const s of baan.vormen || []) v *= i >= s.van && i <= s.tot ? 0 : glad(Math.min(om(i, s.van), om(i, s.tot)) / 8)
    return v
  })
  for (let r = 0; r < 14; r++) kant = kant.map((v, i) => (kant[(i - 1 + n) % n] + 2 * v + kant[(i + 1) % n]) / 4)
  for (const s of baan.vormen || []) for (let i = s.van; i <= s.tot; i++) kant[i] = 0
  return kant
}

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
  const om = (i, j) => { const d = Math.abs(i - j) % n; return Math.min(d, n - d) }, zw = baan.zijweg, sp = baan.sprong, du = baan.duik
  const kant = schuin(baan, q, totaal)
  const golf = baan.golven && maakHoogte(baan.golven, n)
  const lijn = q.map(([x, z], i) => {
    const f = i / n, rand = glad((Math.min(i, n - i) - 14) / 40)   // vlak bij de start
    let y = 400
    for (const [h, keer, bij] of baan.hoog) y += rand * h * (1 - Math.cos(2 * Math.PI * keer * f + bij)) / 2
    if (sp) { const u = om(i, Math.round(sp.op * n)) / (sp.lang / 2); if (u < 1) y += sp.hoog * (1 + Math.cos(Math.PI * u)) / 2 }
    for (const s of baan.schansen || []) { const u = om(i, s.op) / (s.lang / 2); if (u < 1) y += s.hoog * (1 + Math.cos(Math.PI * u)) / 2 }
    if (golf) y += golf(i)
    if (du) y -= du.diep * glad((du.lang / 2 - om(i, Math.round(du.op * n))) / 29)
    return [...[x * c - z * s, y, x * s + z * c, baan.half].map(v => Math.round(v * 10) / 10), Math.round((kant[i] || 0) * 1000) / 1000]
  })
  if (golf) lijn.golft = true   // (hexgl-biomen.js: de grond moet dan precies meelopen)
  return { lijn, lengte: Math.round(totaal * 10) / 10, zij: zw ? maakZijweg(zw, lijn) : null }
}

// Neonstad (29 dec 2026, Marcel: even breed als de andere banen): de weg loopt precies waar hij in HexGL liep (hexgl-baan.js),
// maar breder, met schuine bochten en iets gladdere hellingen. De smalle weg van HexGL laden we niet meer.
function maakStadLijn(baan) {
  const n = STAD_LIJN.length, kant = schuin(baan, STAD_LIJN.map(p => [p[0], p[2]]), STAD_LENGTE)
  let y = STAD_LIJN.map(p => p[1])
  for (let r = 0; r < 6; r++) y = y.map((v, i) => (y[(i - 1 + n) % n] + 2 * v + y[(i + 1) % n]) / 4)
  if (baan.golven) { const golf = maakHoogte(baan.golven, n); y = y.map((v, i) => v + golf(i)) }   // bulten boven op de weg van HexGL
  return { lijn: STAD_LIJN.map((p, i) => [p[0], Math.round(y[i] * 10) / 10, p[2], baan.half, Math.round(kant[i] * 1000) / 1000]), lengte: STAD_LENGTE, zij: null }
}

// De tweede weg: een vloeiende boog van het ene punt van de lijn naar het andere, die met de hoofdweg mee begint en eindigt.
function maakZijweg(zw, lijn) {
  const n = lijn.length, i0 = Math.round(zw.van * n), i1 = Math.round(zw.tot * n), p = lijn[i0], q = lijn[i1], r = i => { const a = lijn[i - 1], b = lijn[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[0] - a[0]) / l, (b[2] - a[2]) / l] }
  const D = Math.hypot(q[0] - p[0], q[2] - p[2]) * (zw.rek || 1), u = r(i0), v = r(i1), ruw = []
  for (let k = 0; k <= 400; k++) { const t = k / 400, a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = 3 * t * t - 2 * t ** 3, d = t ** 3 - t * t; ruw.push([a * p[0] + b * u[0] * D + c * q[0] + d * v[0] * D, a * p[2] + b * u[1] * D + c * q[2] + d * v[1] * D]) }
  const cum = [0]; for (let k = 1; k <= 400; k++) cum.push(cum[k - 1] + Math.hypot(ruw[k][0] - ruw[k - 1][0], ruw[k][1] - ruw[k - 1][1]))
  const m = Math.round(cum[400] / 40), uit = []
  for (let i = 0, k = 0; i <= m; i++) {
    const d = i / m * cum[400]; while (k < 399 && cum[k + 1] < d) k++
    const t = (d - cum[k]) / (cum[k + 1] - cum[k]), x = ruw[k][0] + (ruw[k + 1][0] - ruw[k][0]) * t, z = ruw[k][1] + (ruw[k + 1][1] - ruw[k][1]) * t
    // de hoogte: waar hij nog tegen de hoofdweg aan ligt even hoog, daarna vloeiend naar het andere eind
    let dd = 1e18, yy = 0
    for (let j = i0 - 4; j < i1 + 4; j++) { const a = lijn[j], b = lijn[j + 1], dx = b[0] - a[0], dz = b[2] - a[2], f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))), e = (a[0] + dx * f - x) ** 2 + (a[2] + dz * f - z) ** 2; if (e < dd) { dd = e; yy = a[1] + (b[1] - a[1]) * f } }
    const w = glad((Math.sqrt(dd) - p[3] - zw.half - 20) / 260)
    uit.push([x, yy + (p[1] + (q[1] - p[1]) * glad(i / m) - yy) * w, z, zw.half, 0].map(v => Math.round(v * 10) / 10))
  }
  return uit
}

// ——— de trucs op de baan ———
export const KLOK = { t: 0 }   // in beelden van 1/60 tel; hexgl-biomen.js laat hem lopen (stil bij pauze)
export const SPUIT_DUUR = 4.2  // zo vaak spuit een lavafontein (tellen), en hij spuit de laatste 1,5 tel
export const spuitFase = (t, i) => (t / 60 + i * 0.9) % SPUIT_DUUR
export const spuit = (t, i) => spuitFase(t, i) > SPUIT_DUUR - 1.5
// waar een lijn een gat heeft (de sprong): de punten [eerste, laatste] zonder wegdek
export const gatVan = (baan, n) => { const s = baan.sprong; if (!s) return null; const m = Math.round(s.op * n), h = Math.floor(s.gat / 2); return [m - h, m + h] }
// alle gaten: van de sprong en van de schansen
export const gatenVan = (baan, n) => [gatVan(baan, n), ...(baan.schansen || []).map(s => [s.op - (s.gat >> 1), s.op + (s.gat >> 1)])].filter(Boolean)
// de vormen van een baan (één keer uitgerekend)
const gevormd = new Map()
export function vormenVan(id) { const b = baanVan(id); if (!gevormd.has(b.id)) gevormd.set(b.id, maakVormen(b, lijnVan(b.id).lijn)); return gevormd.get(b.id) }
const dwarsVan = (lijn, i) => { const n = lijn.length, a = lijn[(i - 1 + n) % n], b = lijn[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l] }

// de punten van de lijn waar een versnellingsstrook ligt, en aan welke kant (om en om links, rechts en midden)
// (zij: het aantal punten van de zijweg, dan die van de zijweg)
export function boostPlekken(baan, n, zij = 0) { if (zij) return ((baan.zijweg || {}).boost || []).map(f => ({ index: Math.round(f * zij), baan: 0, lang: 70, breed: 17 })); return (baan.boost || []).map((f, i) => ({ index: Array.isArray(f) ? f[0] : Math.round(f * n), baan: (Array.isArray(f) ? f[1] : [-0.42, 0.42, 0][i % 3]) * baan.half, lang: 70, breed: 17 })) }

// De kaart: per pixel hoe hoog de baan is en of je erop mag. Zelfde kleuren als de plaatjes van HexGL: rood 255 = baan,
// minder = de rand; blauw 0, 1, 2 = een checkpoint; groen en blauw 0 = een versnellingsstrook. De rand loopt langzaam af
// (over RAND eenheden): dan weet je schip altijd naar welke kant het terug moet, ook als je er recht in vliegt.
export const RAND = 90
export function maakKaart(baan, lijn, zij = null) {
  const W = KAART, n = lijn.length
  const ver = new Float32Array(W * W).fill(1e9), hoog = new Float32Array(W * W).fill(16777215), soort = new Uint8Array(W * W)
  const px = v => W / 2 + v * RATIO, vormen = baan.vormen && lijn === lijnVan(baan.id).lijn ? vormenVan(baan.id) : maakVormen(baan, lijn)
  // de hoogte vloeiend tussen de punten, op beide wegen: anders hobbelt de vering op elk punt
  const tussen = (weg, i, t) => {
    const m = weg.length, y = k => weg === lijn ? weg[(k + m) % m][1] : weg[Math.max(0, Math.min(m - 1, k))][1], a = y(i - 1), b = y(i), c = y(i + 1), d = y(i + 2)
    return b + t * ((c - a) / 2 + t * (a - 2.5 * b + 2 * c - d / 2 + t * (1.5 * (b - c) + (d - a) / 2)))
  }
  // ver: hoe ver buiten de rand (onder 0 = op de baan). Bij een splitsing telt de weg waar je het meest op zit.
  for (const [weg, stukken, half] of [[lijn, n, baan.half], ...(zij ? [[zij, zij.length - 1, zij[0][3]]] : [])]) for (let i = 0; i < stukken; i++) {
    const r = half + RAND + 20, a = weg[i], b = weg[(i + 1) % weg.length], ka = a[4] || 0, kb = b[4] || 0, ll = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = b[0] - a[0], dz = b[2] - a[2], L2 = dx * dx + dz * dz
    const dicht = k => weg === lijn && vormen.dicht(k) && vormen.dicht(k + 0.99), buis = dicht(i), voor = dicht(i - 1), na = dicht(i + 1)   // in een dichte buis is er geen rand
    const x0 = Math.max(0, Math.floor(px(Math.min(a[0], b[0]) - r))), x1 = Math.min(W - 1, Math.ceil(px(Math.max(a[0], b[0]) + r)))
    const z0 = Math.max(0, Math.floor(px(Math.min(a[2], b[2]) - r))), z1 = Math.min(W - 1, Math.ceil(px(Math.max(a[2], b[2]) + r)))
    for (let pz = z0; pz <= z1; pz++) for (let pix = x0, z = (pz - W / 2) / RATIO - a[2], zz = z * dz, rij = pz * W; pix <= x1; pix++) {
      const x = (pix - W / 2) / RATIO - a[0], k = rij + pix, lim = ver[k] + half + 30
      let t = (x * dx + zz) / L2; if (t < 0) t = 0; else if (t > 1) t = 1
      const ex = x - dx * t, ez = z - dz * t, d2 = ex * ex + ez * ez; if (lim <= 0 || d2 >= lim * lim) continue   // een ander stuk weg is hier dichterbij (sneller: geen wortel nodig)
      const d = Math.sqrt(d2), extra = buis && (t > 0 || voor) && (t < 1 || na) ? 30 : 0
      if (d - half - extra < ver[k]) { ver[k] = d - half - extra; if (d < r) hoog[k] = ((baan.golven ? tussen(weg, i, t) : a[1] + (b[1] - a[1]) * t) + (ex * dz - ez * dx) / ll * (ka + (kb - ka) * t) - 4) * 10 }   // (-4 en ×10: heightBias en heightScale van HexGL)
    }
  }
  // stroken dwars over de baan (checkpoints) en op de baan (versnelling): soort 1, 2, 3 = checkpoint 0, 1, 2; 4 = versnelling
  const vlak = (i, opzij, lang, breed, s, lijst = lijn) => {
    const p = lijst[i % lijst.length], q = lijst[(i + 1) % lijst.length], l = Math.hypot(q[0] - p[0], q[2] - p[2]), vx = (q[0] - p[0]) / l, vz = (q[2] - p[2]) / l
    const mx = p[0] + vz * opzij, mz = p[2] - vx * opzij, R = Math.hypot(lang, breed)
    for (let pz = Math.floor(px(mz - R)); pz <= px(mz + R); pz++) for (let pix = Math.floor(px(mx - R)); pix <= px(mx + R); pix++) {
      const x = (pix - W / 2) / RATIO - mx, z = (pz - W / 2) / RATIO - mz, k = pz * W + pix
      if (Math.abs(x * vx + z * vz) <= lang / 2 && Math.abs(x * vz - z * vx) <= breed && ver[k] <= 0) soort[k] = s
    }
  }
  for (let c = 0; c < 3; c++) vlak(START_PUNT + Math.round(c * n / 3), 0, 70, baan.half + 4, c + 1)
  for (const b of boostPlekken(baan, n)) vlak(b.index, b.baan, b.lang, b.breed, 4)
  if (zij) for (const b of boostPlekken(baan, n, zij.length)) vlak(b.index, b.baan, b.lang, b.breed, 4, zij)

  const pixels = { width: W, height: W }, binnen = (x, z) => x >= 0 && z >= 0 && x < W && z < W
  const rood = (x, z) => { x = Math.round(x); z = Math.round(z); if (!binnen(x, z)) return 0; const d = ver[z * W + x]; return d <= 0 ? 255 : d >= RAND ? 0 : Math.round(250 * (1 - d / RAND)) }
  const botsing = {
    loaded: true, pixels, vormen,
    getPixel(x, z) {
      const r = rood(x, z)
      if (r < 255) return { r, g: r, b: r, a: 255 }
      const s = soort[Math.round(z) * W + Math.round(x)]
      return s === 4 ? { r, g: 0, b: 0, a: 255 } : { r, g: 255, b: s ? s - 1 : 255, a: 255 }
    },
    getPixelBilinear(x, z) { return this.getPixel(x, z) },
    // (ShipControls) een schip dat door de rand schiet, meteen terug tot op de rand: zo val je nooit van de baan
    duwTerug(p) {
      const x = Math.round(px(p.x)), z = Math.round(px(p.z)), hier = binnen(x, z) ? ver[z * W + x] : 0, over = hier - 4
      if (!(over > 0) || hier > RAND + 20) return
      const w = (a, b) => binnen(a, b) ? ver[b * W + a] : hier, gx = w(x + 3, z) - w(x - 3, z), gz = w(x, z + 3) - w(x, z - 3), l = Math.hypot(gx, gz)
      if (l > 0 && l < 1e6) { p.x -= gx / l * over; p.z -= gz / l * over }
    },
  }
  // (ShipControls) de zijwind, en de duw van een lavafontein die spuit
  const wind = baan.wind && { van: Math.round(baan.wind.van * n), tot: Math.round(baan.wind.tot * n), k: baan.wind.kracht }
  const ringen = (baan.geisers || baan.poorten || []).map(f => Math.round(f * n) % n).map(i => [lijn[i], dwarsVan(lijn, i)]), altijd = !!baan.poorten
  const hoepels = (baan.hoepels || []).map(h => [lijn[h.bij], dwarsVan(lijn, h.bij), h.opzij * baan.half]), laad = (baan.laad || []).map(l => ({ ...l, mx: lijn[(l.van + l.tot) >> 1][0], mz: lijn[(l.van + l.tot) >> 1][2], ver: ((l.tot - l.van) * 20 + baan.half + 40) ** 2 }))
  if (wind || ringen.length || hoepels.length || laad.length || vormen.lijst.length) botsing.kracht = (c, dt) => {
    const p = c.dummy.position
    vormen.help(c)
    for (const [q, [zx, zz], o] of hoepels) {
      const x = p.x - q[0], z = p.z - q[2]
      if (Math.abs(-x * zz + z * zx) < 14 && Math.abs(x * zx + z * zz - o) < RING_RAAK) { if (c.boost < c.boosterSpeed * 0.8 && !c.stil && typeof bkcore !== 'undefined') bkcore.Audio.play('boost'); c.boost = Math.max(c.boost, c.boosterSpeed) }
    }
    c.laadt = false
    for (const l of laad) if ((p.x - l.mx) ** 2 + (p.z - l.mz) ** 2 < l.ver) {
      let d = 1e18, i = l.van
      for (let k = l.van - 1; k <= l.tot + 1; k++) { const e = (lijn[k][0] - p.x) ** 2 + (lijn[k][2] - p.z) ** 2; if (e < d) { d = e; i = k } }
      const [zx, zz] = dwarsVan(lijn, i), o = (p.x - lijn[i][0]) * zx + (p.z - lijn[i][2]) * zz
      if (i >= l.van && i <= l.tot && Math.abs(o - l.opzij * baan.half) < LAAD_BREED + 3) { c.laadt = true; c.shield = Math.min(c.maxShield, c.shield + LAAD_TEMPO * dt) }
    }
    if (wind) {
      let d = (baan.half + 40) ** 2, i = -1
      for (let k = wind.van; k <= wind.tot; k++) { const e = (lijn[k][0] - p.x) ** 2 + (lijn[k][2] - p.z) ** 2; if (e < d) { d = e; i = k } }
      if (i >= 0) { const [zx, zz] = dwarsVan(lijn, i), f = wind.k * Math.sin(Math.PI * (i - wind.van) / (wind.tot - wind.van)) * Math.min(1, c.speed / c.maxSpeed) * dt; p.x += zx * f; p.z += zz * f }
    }
    ringen.forEach(([q, [zx, zz]], i) => {
      const x = p.x - q[0], z = p.z - q[2]
      if (Math.abs(-x * zz + z * zx) < 14 && Math.abs(x * zx + z * zz) < baan.half + 10 && (altijd || spuit(KLOK.t, i))) c.boost = Math.max(c.boost, c.boosterSpeed)
    })
  }
  const waarde = (x, z) => binnen(x, z) ? hoog[z * W + x] : 16777215
  const hoogte = {
    loaded: true, pixels, veer: baan.golven ? { ...VEER, ...baan.veer } : null,
    zacht: a => baan.golven ? a : Math.abs(a) < 0.3 ? 4 * a / (1 + 10 * Math.abs(a)) : a,   // hoe ver het schip meehelt met een helling: niet te ver op een steil stuk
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

export let LIJN, LENGTE, BAAN
zetBaan('stad')
