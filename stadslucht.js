// stadslucht.js - de lucht achter Stekstad 🏙️ (28 dec 2026, Marcel: "een lucht/skybox"): alleen het rekenwerk.
//
// In gewone woorden: welke kleuren heeft de lucht op dit uur en met dit weer? Overdag blauw, 's ochtends en 's avonds oranje,
// 's nachts donkerblauw met sterren; bij regen grijs, bij onweer donker, bij sneeuw en mist bleek. Tekenen gebeurt in
// tests/gen/isocity/lucht.tsx.
//
//   luchtNu(uur, soort)      { boven, midden, onder, wolk: [r,g,b], sterren: 0..1, zon: 0..1, wolken: aantal, wind: keer zo snel,
//                              dag, avond, nacht: hoeveel van elke plaat van Marcel (samen 1), regen: hoeveel van de regenplaat
//                              eroverheen (0..1), tint: [r,g,b] en tintA: 0..1, de kleur die daar nog overheen gaat }
//                            soort = een van SOORTEN uit stadsweer.js, of null (weer staat uit: een mooie lucht)
//   naarToe(nu, doel, deel)  een stukje van de ene lucht naar de andere, zodat hij rustig verkleurt
//   luchtTeZien({...})       is er naast de stad nog lucht op het scherm? Zo niet, dan hoeft er niets getekend te worden

// Over het hele beeld ligt 's nachts nog de donkere laag van het spel, dus deze nachtkleuren zijn iets lichter dan je ze ziet.
const NACHT = { boven: [40, 44, 112], midden: [62, 66, 142], onder: [104, 104, 178], wolk: [172, 174, 224], sterren: 1, zon: 0, dag: 0, avond: 0, nacht: 1 }
const OCHTEND = { boven: [98, 122, 204], midden: [238, 172, 172], onder: [255, 216, 166], wolk: [255, 222, 210], sterren: 0.15, zon: 0.7, dag: 0.45, avond: 0.5, nacht: 0.05 }
const DAG = { boven: [66, 146, 226], midden: [124, 190, 243], onder: [204, 233, 252], wolk: [255, 255, 255], sterren: 0, zon: 1, dag: 1, avond: 0, nacht: 0 }
const AVOND = { boven: [104, 88, 184], midden: [246, 132, 104], onder: [255, 204, 116], wolk: [255, 206, 180], sterren: 0.1, zon: 0.8, dag: 0, avond: 1, nacht: 0 }
const UREN = [[0, NACHT], [4.5, NACHT], [6, OCHTEND], [8, DAG], [16.5, DAG], [18.5, AVOND], [20.5, NACHT], [24, NACHT]]

// [grijze kleur overdag, hoeveel ervan, aantal wolken, wind]
const WEER = {
  zon: [null, 0, 9, 1], bewolkt: [[158, 174, 194], 0.55, 17, 1.3], regen: [[104, 118, 138], 0.8, 18, 1.8],
  onweer: [[62, 66, 90], 0.88, 20, 2.6], storm: [[96, 106, 128], 0.75, 20, 6], mist: [[206, 213, 221], 0.85, 12, 0.5],
  sneeuw: [[196, 208, 226], 0.75, 15, 0.8], hitte: [[255, 208, 140], 0.35, 4, 0.5],
}
// over de platen: [hoeveel van de regenplaat, kleur eroverheen, hoeveel daarvan]
const GRIJS = [128, 140, 160], PLAAT = {
  bewolkt: [0.6, GRIJS, 0], regen: [1, GRIJS, 0], onweer: [1, [34, 34, 62], 0.55], storm: [1, [70, 70, 96], 0.3],
  mist: [1, [222, 228, 233], 0.65], sneeuw: [1, [218, 229, 244], 0.55], hitte: [0, [255, 190, 90], 0.25],
}
const KLEUREN = ['boven', 'midden', 'onder', 'wolk', 'tint'], GETALLEN = ['sterren', 'zon', 'wolken', 'wind', 'dag', 'avond', 'nacht', 'regen', 'tintA']
const meng = (a, b, d) => a + (b - a) * d, mengKleur = (a, b, d) => a.map((v, i) => meng(v, b[i], d))

export function naarToe(nu, doel, deel) {
  const uit = {}, d = Math.max(0, Math.min(1, deel))
  for (const k of KLEUREN) uit[k] = mengKleur(nu[k], doel[k], d)
  for (const k of GETALLEN) uit[k] = meng(nu[k], doel[k], d)
  return uit
}

export function luchtNu(uur, soort) {
  const u = ((Number(uur) || 0) % 24 + 24) % 24, [grijs, veel, wolken, wind] = WEER[soort] || WEER.zon
  const i = UREN.findIndex(([t]) => t > u), [t0, a] = UREN[i - 1], [t1, b] = UREN[i]
  const [regen, tint, tintA] = PLAAT[soort] || [0, GRIJS, 0], vast = { wolken, wind, regen, tint, tintA }
  const l = naarToe({ ...a, ...vast }, { ...b, ...vast }, (u - t0) / (t1 - t0))
  if (regen) {                                                      // een grijze lucht in de nacht: eerst donkerblauw, dan de kleur van het weer
    const n = 0.72 * l.nacht * regen, uit = n + tintA * (1 - n) || 1
    l.tint = mengKleur([44, 48, 104], tint.map(v => v * (1 - 0.5 * l.nacht)), tintA * (1 - n) / uit); l.tintA = n + tintA * (1 - n)
  }
  if (!veel) return l
  const licht = 0.5 + 0.5 * l.zon                                   // 's nachts is een grijze lucht ook donker
  const g = [grijs[0] * licht, grijs[1] * licht, grijs[2] * Math.min(1, licht * 1.15)]
  l.boven = mengKleur(l.boven, g.map(v => v * 0.86), veel); l.midden = mengKleur(l.midden, g, veel)
  l.onder = mengKleur(l.onder, g.map(v => Math.min(255, v * 1.12)), veel)
  l.wolk = mengKleur(l.wolk, g.map(v => Math.min(255, v * 1.25)), veel)
  l.sterren *= 1 - veel; if (soort !== 'hitte') l.zon *= regen === 1 ? 0 : 1 - veel   // achter een dicht wolkendek zie je geen zon
  return l
}

/** De stad is een ruit op het scherm. Liggen alle vier de hoeken van het scherm erin, dan zie je geen lucht. */
export function luchtTeZien({ offset, zoom, breed, hoog, maat, tegelB = 64, tegelH = 38.4 }) {
  const r = maat * tegelB / 2, d = maat * tegelH / 2
  return [[0, 0], [breed, 0], [0, hoog], [breed, hoog]].some(([x, y]) =>
    Math.abs((x - offset.x) / zoom - tegelB / 2) / r + Math.abs((y - offset.y) / zoom - d) / d > 1)
}
