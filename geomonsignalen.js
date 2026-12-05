// geomonsignalen.js (v2, 5 dec 2026, Marcel) - de signalen op de Geomon-radar: waar ligt iets, en wanneer ben je er.
//
// In gewone woorden: met de radar aan liggen er steeds 2 tot 4 signalen om je heen, op 60 tot 100 meter (een zwak signaal,
// iets zeldzaams, tot 200 meter). Je ziet de richting en hoe ver, en een vage hint ("Iets ritselt in het bos..."), maar
// niet precies wat het is. Loop erheen: binnen RAAK (40 m) ben je er en begint de ontmoeting. Dit vervangt de oude regel
// "elke 100 meter een geomon" (Marcel, 4 dec 2026).
//   - geomon: een wilde geomon uit het gebied waar het signaal ligt (bij het water: een waterdier, op de kant)
//   - kist:   een losse kist (geomonkist.js)
//   - nest:   een nest met een geomon-ei (zeldzaam)
//   - kruiden: geneeskrachtige kruiden (v2, 5 dec 2026), alleen in het bos, een park of op het platteland. Ze gaan in je
//             tas; daarmee vul je de levensbalk van je geomon aan (geomon.js, ITEMS.kruiden).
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
export const RAAK = 40                 // zo dichtbij: je bent er
export const AANTAL = 3                // zoveel signalen probeert de radar er steeds te hebben (2 tot 4)
export const MAX_AANTAL = 4
export const LEVEN = 20 * 60e3         // na 20 minuten verdwijnt een signaal dat je liet liggen
export const KANS = { kist: 0.14, nest: 0.03, kruiden: 0.12, zwak: 0.1 }
export const KRUIDEN_GEBIED = ['bos', 'platteland']      // bos = ook een park
const KRUIDEN_VANAF = 0.6                               // het stukje van de dobbelsteen voor kruiden (0,6 tot 0,72)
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
  return Math.max(0, Math.min(1, 1 - (afstandTot(pos, s) - RAAK) / (ver - RAAK)))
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
    : r >= KRUIDEN_VANAF && r < KRUIDEN_VANAF + KANS.kruiden ? 'kruiden' : 'geomon'
  const zwak = soort === 'geomon' && rnd() < KANS.zwak
  for (let i = 0; i < POGINGEN; i++) {
    const m = zwak ? ZWAK_MIN + rnd() * (ZWAK_MAX - ZWAK_MIN) : MIN + rnd() * (MAX - MIN)
    const p = verplaats(pos, m, rnd() * 360)
    if (!wereld.klaar(p.lat, p.lon) || !wereld.veilig(p.lat, p.lon)) continue
    let gebied = wereld.gebied(p.lat, p.lon)
    if (gebied === 'onbekend' || gebied === 'water') continue          // nooit in het water (of op zee)
    if (soort === 'kruiden' && !KRUIDEN_GEBIED.includes(gebied)) {   // kruiden groeien in het groen
      if (i < POGINGEN / 2) continue
      soort = 'geomon'                                                  // geen groen in de buurt (de stad): dan een geomon
    }
    if (soort === 'geomon' && bijWater(wereld, p)) gebied = 'water'      // op de kant: een waterdier
    return { id, soort, zwak, gebied, lat: p.lat, lon: p.lon, sinds: nu }
  }
  return null
}

// Na een nieuwe plek: oude signalen weg, nieuwe erbij, en ben je ergens? Verandert staat niet (geeft een nieuwe terug).
export function bijwerken(staat, pos, wereld, rnd = Math.random, nu = Date.now()) {
  if (!pos || !Number.isFinite(pos.lat) || !Number.isFinite(pos.lon)) return { staat, raak: null, nieuw: [] }
  let lijst = staat.lijst.filter(s => nu - s.sinds < LEVEN && afstandTot(pos, s) <= (s.zwak ? ZWAK_WEG : WEG))
  // ben je ergens? (het dichtstbijzijnde binnen RAAK)
  let raak = null
  for (const s of lijst) if (afstandTot(pos, s) <= RAAK && (!raak || afstandTot(pos, s) < afstandTot(pos, raak))) raak = s
  if (raak) lijst = lijst.filter(s => s !== raak)
  // aanvullen tot AANTAL (soms een extra, tot MAX_AANTAL)
  let teller = staat.teller
  const nieuw = []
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
  if (s.soort === 'nest') return 'Een warm plekje... een nest?'
  if (s.soort === 'kruiden') return 'Het ruikt hier naar kruiden...'
  if (s.zwak) return 'Een zwak signaal... iets zeldzaams?'
  return { bos: 'Iets ritselt in het bos...', water: 'Iets plonst bij het water...', stad: 'Iets scharrelt tussen de huizen...',
    platteland: 'Iets beweegt in het gras...' }[s.gebied] || 'Er beweegt iets...'
}
