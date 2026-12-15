// geomonsignalen.js (v4, 9 dec 2026, Marcel) - de signalen op de Geomon-radar: waar ligt iets, en wanneer ben je er.
//
// In gewone woorden: met de radar aan liggen er steeds 2 tot 4 signalen om je heen, op 60 tot 100 meter (een zwak signaal,
// iets zeldzaams, tot 200 meter). Je ziet de richting en hoe ver, en een vage hint ("Iets ritselt in het bos..."), maar
// niet precies wat het is. Loop erheen: binnen RAAK (40 m; een geomon pas binnen RAAK_GEOMON, 15 m) ben je er en begint de ontmoeting. Dit vervangt de oude regel
// "elke 100 meter een geomon" (Marcel, 4 dec 2026).
//   - geomon: een wilde geomon uit het gebied waar het signaal ligt (bij het water: een waterdier, op de kant)
//   - kist:   een losse kist (geomonkist.js)
//   - nest:   een nest met een geomon-ei (zeldzaam)
//   - kruiden: geneeskrachtige kruiden (v2, 5 dec 2026), alleen in het bos, een park of op het platteland. Ze gaan in je
//             tas; daarmee vul je de levensbalk van je geomon aan (geomon.js, ITEMS.kruiden).
//   - koffer: een zorgkoffer met geneesmiddelen (v3, 9 dec 2026), alleen in de stad, bij een gebouw (wereld.gebouwen: het
//             signaal ligt dan net naast de muur). Hij gaat vanzelf open; zie geomonkist.js kofferBuit.
// Een signaal komt alleen op een veilige plek (wereld.veilig: niet op of vlak bij een drukke weg, spoor, groot water of
// industrie) en nooit in het water. Loop je weg (verder dan WEG, 150 m) of blijft het te lang liggen, dan verdwijnt het
// en komt er ergens anders een nieuw.
// De automaten zijn geen signalen: die staan op echte plekken (geomonwereld.js plekkenBij) en tekent de radar er los bij.
// Geen DOM, zodat het in Node te testen is (tests/ui/test-geomon-signalen.mjs). rnd = een functie die 0 tot 1 geeft.
//
//   let s = nieuweSignalen()
//   const r = bijwerken(s, { lat, lon }, wereld, rnd, nu)   -> { staat, raak (het signaal waar je nu bent, of null), nieuw }
//   warmte(signaal, pos) 0 (koud) .. 1 (warm); afstandTot, richtingTot (graden, 0 = noord), windstreek ('N', 'NO', ...)

export const MIN = 60, MAX = 100, ZWAK_MIN = 120, ZWAK_MAX = 200
export const WEG = 150                 // verder weg: het signaal verdwijnt
export const ZWAK_WEG = 260
export const RAAK = 40                 // zo dichtbij: je bent er (bij een kist, nest, kruiden, zorgkoffer)
// v4 (9 dec 2026, Marcel): een wilde geomon kom je pas tegen als je echt bij de pootafdruk staat, niet al op 40 m
export const RAAK_GEOMON = 15
export const raakAfstand = s => (s?.soort === 'geomon' || s?.beginEi ? RAAK_GEOMON : RAAK)
// 15 dec 2026 (Marcel): heb je geen geomon (nog niet, of ze zijn overleden), dan ligt er altijd een nest met een
// geomon-ei vlak bij je (EI_MIN..EI_MAX m), op een veilige plek en niet in het water. Het signaal heeft beginEi: true.
export const EI_MIN = 45, EI_MAX = 70
export function beginNest(pos, wereld, rnd = Math.random, nu = Date.now(), id = 1) {
  let reserve = null
  for (let i = 0; i < POGINGEN * 2; i++) {
    const p = verplaats(pos, EI_MIN + rnd() * (EI_MAX - EI_MIN), rnd() * 360)
    const klaar = wereld.klaar(p.lat, p.lon)
    const gebied = klaar ? wereld.gebied(p.lat, p.lon) : 'onbekend'
    if (klaar && (!wereld.veilig(p.lat, p.lon) || gebied === 'water')) continue
    const s = { id, soort: 'nest', beginEi: true, zwak: false, gebied: gebied === 'onbekend' ? 'platteland' : gebied, lat: p.lat, lon: p.lon, sinds: nu }
    if (klaar && gebied !== 'onbekend') return s
    reserve ||= s                                     // nog geen kaart hier: liever een ei dan geen ei
  }
  return reserve
}
export const AANTAL = 3                // zoveel signalen probeert de radar er steeds te hebben (2 tot 4)
export const MAX_AANTAL = 4
export const LEVEN = 20 * 60e3         // na 20 minuten verdwijnt een signaal dat je liet liggen
export const KANS = { kist: 0.14, nest: 0.03, kruiden: 0.12, koffer: 0.12, zwak: 0.1 }
export const KRUIDEN_GEBIED = ['bos', 'platteland']      // bos = ook een park
const KRUIDEN_VANAF = 0.6                               // het stukje van de dobbelsteen voor kruiden (0,6 tot 0,72)
export const KOFFER_GEBIED = ['stad']
const KOFFER_VANAF = 0.72                               // en voor een zorgkoffer (0,72 tot 0,84)
const NAAST_MUUR = 3                                    // meter: zo ver van de muur ligt de koffer
const POGINGEN = 14

export function afstandTot(a, b) {
  const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r
  return Math.sqrt(x * x + y * y) * 6371000
}
export function richtingTot(a, b) {                    // graden, 0 = noord, 90 = oost
  const r = Math.PI / 180, x = (b.lon - a.lon) * Math.cos((a.lat + b.lat) / 2 * r), y = b.lat - a.lat
  return (Math.atan2(x, y) / r + 360) % 360
}
export const WINDSTREKEN = ['N', 'NO', 'O', 'ZO', 'Z', 'ZW', 'W', 'NW']
export const windstreek = graden => WINDSTREKEN[Math.round(((graden % 360) + 360) % 360 / 45) % 8]
export function verplaats(p, meter, graden) {
  const r = Math.PI / 180
  return { lat: p.lat + Math.cos(graden * r) * meter / 111320, lon: p.lon + Math.sin(graden * r) * meter / (111320 * Math.cos(p.lat * r)) }
}

// 0 = koud (ver weg), 1 = warm (je bent er bijna)
export function warmte(s, pos) {
  const ver = s.zwak ? ZWAK_MAX : MAX + 20
  const raak = raakAfstand(s)
  return Math.max(0, Math.min(1, 1 - (afstandTot(pos, s) - raak) / (ver - raak)))
}

export const nieuweSignalen = () => ({ lijst: [], teller: 0 })

// Ligt er bij dit punt water? Dan is het een "waterplek": op de kant, met een waterdier.
function bijWater(wereld, p) {
  for (const g of [0, 90, 180, 270]) if (wereld.gebied(...Object.values(verplaats(p, 35, g))) === 'water') return true
  return false
}

// Een nieuw signaal op een veilige plek rond pos, of null als er (nog) geen goede plek is.
export function maakSignaal(pos, wereld, rnd = Math.random, nu = Date.now(), id = 1) {
  const r = rnd()
  let soort = r < KANS.nest ? 'nest' : r < KANS.nest + KANS.kist ? 'kist'
    : r >= KRUIDEN_VANAF && r < KRUIDEN_VANAF + KANS.kruiden ? 'kruiden'
    : r >= KOFFER_VANAF && r < KOFFER_VANAF + KANS.koffer ? 'koffer' : 'geomon'
  // een zorgkoffer alleen als je zelf in de stad bent (anders meteen een geomon, die kan dan ook een zwak signaal zijn)
  if (soort === 'koffer' && !KOFFER_GEBIED.includes(wereld.klaar(pos.lat, pos.lon) ? wereld.gebied(pos.lat, pos.lon) : '')) soort = 'geomon'
  const zwak = soort === 'geomon' && rnd() < KANS.zwak
  for (let i = 0; i < POGINGEN; i++) {
    const m = zwak ? ZWAK_MIN + rnd() * (ZWAK_MAX - ZWAK_MIN) : MIN + rnd() * (MAX - MIN)
    let p = verplaats(pos, m, rnd() * 360)
    if (soort === 'koffer') p = bijGebouw(p, wereld) || p              // een zorgkoffer ligt bij een gebouw
    if (!wereld.klaar(p.lat, p.lon) || !wereld.veilig(p.lat, p.lon)) continue
    let gebied = wereld.gebied(p.lat, p.lon)
    if (gebied === 'onbekend' || gebied === 'water') continue          // nooit in het water (of op zee)
    if (soort === 'kruiden' && !KRUIDEN_GEBIED.includes(gebied)) {   // kruiden groeien in het groen
      if (i < POGINGEN / 2) continue
      soort = 'geomon'                                                  // geen groen in de buurt (de stad): dan een geomon
    }
    if (soort === 'koffer' && !KOFFER_GEBIED.includes(gebied)) {      // zorgkoffers liggen in de stad
      if (i < POGINGEN / 2) continue
      soort = 'geomon'
    }
    if (soort === 'geomon' && bijWater(wereld, p)) gebied = 'water'      // op de kant: een waterdier
    return { id, soort, zwak, gebied, lat: p.lat, lon: p.lon, sinds: nu }
  }
  return null
}

// Het dichtstbijzijnde gebouw (binnen 40 m) en een plek net naast zijn muur, aan de kant van p. Geen gebouwen geladen: null.
// Een gebouw is een rechthoekje { lat, lon, b (breedte m), l (lengte m), hoek } (geomonwereld.js).
export function bijGebouw(p, wereld, binnen = 40) {
  if (typeof wereld.gebouwen !== 'function') return null
  let beste = null
  for (const g of wereld.gebouwen(p.lat, p.lon, binnen) || []) {
    if (!(g.b > 2 && g.l > 2)) continue
    const m = afstandTot(p, g)
    if (m <= binnen && (!beste || m < beste.m)) beste = { g, m }
  }
  if (!beste) return null
  // hoe ver is de muur vanuit het midden in die richting? (b langs de hoek, l dwars erop; x = oost, y = noord)
  const g = beste.g, kant = beste.m > 0.5 ? richtingTot(g, p) : 0, r = Math.PI / 180
  const dx = Math.sin(kant * r), dy = Math.cos(kant * r), h = (g.hoek || 0) * r
  const langs = Math.abs(dx * Math.cos(h) + dy * Math.sin(h)), dwars = Math.abs(-dx * Math.sin(h) + dy * Math.cos(h))
  const muur = Math.min(langs > 1e-6 ? g.b / 2 / langs : Infinity, dwars > 1e-6 ? g.l / 2 / dwars : Infinity)
  return { ...verplaats(g, muur + NAAST_MUUR, kant), gebouw: true }
}

// Na een nieuwe plek: oude signalen weg, nieuwe erbij, en ben je ergens? Verandert staat niet (geeft een nieuwe terug).
export function bijwerken(staat, pos, wereld, rnd = Math.random, nu = Date.now(), { eiNodig = false } = {}) {
  if (!pos || !Number.isFinite(pos.lat) || !Number.isFinite(pos.lon)) return { staat, raak: null, nieuw: [] }
  let lijst = staat.lijst.filter(s => (s.beginEi ? eiNodig : nu - s.sinds < LEVEN) && afstandTot(pos, s) <= (s.zwak ? ZWAK_WEG : WEG))
  // ben je ergens? (het dichtstbijzijnde binnen RAAK; bij een geomon RAAK_GEOMON)
  let raak = null
  for (const s of lijst) if (afstandTot(pos, s) <= raakAfstand(s) && (!raak || afstandTot(pos, s) < afstandTot(pos, raak))) raak = s
  if (raak) lijst = lijst.filter(s => s !== raak)
  // aanvullen tot AANTAL (soms een extra, tot MAX_AANTAL)
  let teller = staat.teller
  const nieuw = []
  if (eiNodig && !raak?.beginEi && !lijst.some(s => s.beginEi)) {      // 15 dec 2026: het nest met je (nieuwe) ei
    const s = beginNest(pos, wereld, rnd, nu, teller + 1)
    if (s) { teller++; lijst.push(s); nieuw.push(s) }
  }
  const doel = Math.min(MAX_AANTAL, AANTAL + (rnd() < 0.25 ? 1 : 0))
  for (let i = lijst.length; i < doel; i++) {
    const s = maakSignaal(pos, wereld, rnd, nu, teller + 1)
    if (!s) break
    teller++; lijst.push(s); nieuw.push(s)
  }
  return { staat: { lijst, teller }, raak, nieuw }
}

// De vage hint bij een signaal (Nederlandse zin = sleutel voor taal.js)
export function hint(s) {
  if (s.soort === 'kist') return 'Er glinstert iets...'
  if (s.beginEi) return 'Hier vlakbij ligt een nest met een geomon-ei!'
  if (s.soort === 'nest') return 'Een warm plekje... een nest?'
  if (s.soort === 'kruiden') return 'Het ruikt hier naar kruiden...'
  if (s.soort === 'koffer') return 'Er ligt iets roods bij een gebouw...'
  if (s.zwak) return 'Een zwak signaal... iets zeldzaams?'
  return { bos: 'Iets ritselt in het bos...', water: 'Iets plonst bij het water...', stad: 'Iets scharrelt tussen de huizen...',
    platteland: 'Iets beweegt in het gras...' }[s.gebied] || 'Er beweegt iets...'
}
