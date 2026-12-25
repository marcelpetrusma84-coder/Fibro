// hexgl.js - de rekenregels van HexGL 🏁 in Stekky (25 dec 2026, Marcel), zonder scherm (zodat een Node-test ze kan
// nalopen). Het spel zelf (de 3D-race) is HexGL van Thibaut Despoulain (MIT), in de opgeknapte versie van Marat
// Arguinbaev (github.com/marginsystems/HexGL, MIT); dat staat bijna ongewijzigd in vendor/hexgl/ (zie BIBLIOTHEKEN.txt).
// Het scherm eromheen (start, regels, menu, eind, scorebord) is hexgl-ui.js.
//
//   punten(ms, rondes)   een gefinishte race in punten: hoe sneller, hoe meer. 1 ronde in 50 seconden = 10.000 punten,
//                        3 rondes in 150 seconden ook (zo passen de sprint en de Grand Prix op één scorebord).
//   tijdTekst(ms)        0:52,31
//   RACES                sprint (1 ronde) en grandprix (3 rondes)
//   KLASSEN              rustig (Casual: trager, het schild gaat minder snel stuk) en snel (Pro)
//   KWALITEIT            laag, middel, hoog, ultra (de 3D-beelden); beginInstellingen() kiest middel op een telefoon
//   leesInstellingen(o)  een bewaarde instelling nakijken (onbekend = de standaard)
//   SCRIPTS              de bestanden van HexGL, in de volgorde waarin ze geladen moeten worden
export const RACES = { sprint: 1, grandprix: 3 }
export const KLASSEN = ['rustig', 'snel']
export const KWALITEIT = ['laag', 'middel', 'hoog', 'ultra']
export const MAX_TIJD = 30 * 60 * 1000   // langer dan een half uur over een race telt niet

export function punten(ms, rondes = 1) {
  ms = Number(ms); rondes = Number(rondes)
  if (!(ms > 0) || ms > MAX_TIJD || !(rondes >= 1)) return 0
  return Math.round(5e8 * rondes / ms)
}

export function tijdTekst(ms) {
  const t = Math.max(0, Math.round(Number(ms) || 0))
  const m = Math.floor(t / 60000), s = Math.floor((t % 60000) / 1000), c = Math.floor((t % 1000) / 10)
  return m + ':' + String(s).padStart(2, '0') + ',' + String(c).padStart(2, '0')
}

export function beginInstellingen({ aanraak = false } = {}) {
  return { kwaliteit: aanraak ? 1 : 3, klasse: 0, meters: true }
}

export function leesInstellingen(o, standaard = beginInstellingen()) {
  const s = { ...standaard }
  if (o && typeof o === 'object') {
    if (Number.isInteger(o.kwaliteit) && o.kwaliteit >= 0 && o.kwaliteit < KWALITEIT.length) s.kwaliteit = o.kwaliteit
    if (o.klasse === 0 || o.klasse === 1) s.klasse = o.klasse
    if (typeof o.meters === 'boolean') s.meters = o.meters
  }
  return s
}

// Vanaf deze map (hexgl.js staat in de hoofdmap). De ?v=1 wordt bij het online zetten een vingerafdruk (bouw-site.mjs).
export const SCRIPTS = [
  './vendor/hexgl/libs/Three.dev.js?v=1',
  './vendor/hexgl/libs/ShaderExtras.js?v=1',
  './vendor/hexgl/libs/postprocessing/EffectComposer.js?v=1',
  './vendor/hexgl/libs/postprocessing/RenderPass.js?v=1',
  './vendor/hexgl/libs/postprocessing/BloomPass.js?v=1',
  './vendor/hexgl/libs/postprocessing/ShaderPass.js?v=1',
  './vendor/hexgl/libs/postprocessing/MaskPass.js?v=1',
  './vendor/hexgl/bkcore.coffee/controllers/OrientationController.js?v=1',
  './vendor/hexgl/bkcore.coffee/controllers/GamepadController.js?v=1',
  './vendor/hexgl/bkcore.coffee/Timer.js?v=1',
  './vendor/hexgl/bkcore.coffee/ImageData.js?v=1',
  './vendor/hexgl/bkcore.coffee/Utils.js?v=1',
  './vendor/hexgl/bkcore/threejs/RenderManager.js?v=1',
  './vendor/hexgl/bkcore/threejs/Shaders.js?v=1',
  './vendor/hexgl/bkcore/threejs/Particles.js?v=1',
  './vendor/hexgl/bkcore/threejs/Loader.js?v=1',
  './vendor/hexgl/bkcore/Audio.js?v=1',
  './vendor/hexgl/bkcore/Touch.js?v=1',
  './vendor/hexgl/bkcore/hexgl/HUD.js?v=1',
  './vendor/hexgl/bkcore/hexgl/RaceData.js?v=1',
  './vendor/hexgl/bkcore/hexgl/ShipControls.js?v=1',
  './vendor/hexgl/bkcore/hexgl/ShipEffects.js?v=1',
  './vendor/hexgl/bkcore/hexgl/CameraChase.js?v=1',
  './vendor/hexgl/bkcore/hexgl/Gameplay.js?v=1',
  './vendor/hexgl/bkcore/hexgl/tracks/Cityscape.js?v=1',
  './vendor/hexgl/bkcore/hexgl/HexGL.js?v=1',
]

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }

// ——— Racen tegen de computer en power-ups (25 dec 2026, Marcel) ———
// De computerschepen rijden met dezelfde natuurkunde als jij (ShipControls), en sturen over de lijn van de baan
// (hexgl-baan.js, gemaakt door tests/gen/hexgl_baan.py). Het scherm en de 3D-kant: hexgl-race.js.
export const NIVEAUS = ['makkelijk', 'normaal', 'moeilijk']
// topsnelheid van een computerschip tegenover die van jou, en hoe goed hij stuurt (hoe ver hij vooruit kijkt, hoe
// strak hij in de bocht remt) en hoe slim hij zijn power-ups gebruikt
export const NIVEAU = {
  makkelijk: { tempo: 0.84, bocht: 0.75, slordig: 0.35, slim: 0.25, elastiek: 1 },
  normaal: { tempo: 0.93, bocht: 0.85, slordig: 0.15, slim: 0.6, elastiek: 0.7 },
  moeilijk: { tempo: 1.0, bocht: 0.95, slordig: 0.04, slim: 0.95, elastiek: 0.35 },
}
// Elastiek (25 dec 2026, Marcel zag geen tegenstanders): een computerschip dat ver vóór je rijdt, gaat wat zachter;
// een dat ver achter je zit, iets harder. Zo blijf je bij elkaar en zie je ze. gat = hoeveel punten van de lijn het
// computerschip vóór je is (negatief: achter je). Geeft een factor voor zijn topsnelheid.
export function elastiek(gat, sterkte = 1) {
  if (!Number.isFinite(gat) || !(sterkte > 0)) return 1
  const deel = x => Math.max(0, Math.min(1, (x - 25) / 150))
  return gat > 0 ? 1 - 0.22 * sterkte * deel(gat) : 1 + 0.08 * sterkte * deel(-gat)
}
// Het startrooster tegen de computer: [opzij, vooruit] vanaf jouw plek. Jij staat in het midden van het veld, zodat je
// de tegenstanders bij de start ziet (eerst schuin vóór je, dan naast je, de vijfde achter je).
export const STARTROOSTER = [[-14, 30], [14, 30], [14, 0], [-14, 0], [0, -30]]
export const COMPUTER_NAMEN = ['Vonk', 'Komeet', 'Bliksem', 'Nova', 'Orkaan']
export const COMPUTER_KLEUREN = [0xff5a6e, 0x3aa0ff, 0x59d17a, 0xffc53d, 0xc084fc]
export const POWERUPS = {
  schild: { icoon: '🛡️', duur: 5000 },
  raket: { icoon: '🚀', bereik: 2600 },
  boost: { icoon: '⚡' },
  mijn: { icoon: '💣', duur: 25000 },
  reparatie: { icoon: '🔧' },
  storing: { icoon: '🌀', duur: 2500, bereik: 900 },
}
const KANS_VOOR = { schild: 3, raket: 1, boost: 2, mijn: 3, reparatie: 2, storing: 1 }   // wie voorop rijdt
const KANS_ACHTER = { schild: 1, raket: 4, boost: 4, mijn: 1, reparatie: 2, storing: 2 } // wie achteraan rijdt
// Een power-up uit een blok: wie achteraan rijdt, krijgt vaker een raket of boost (zo blijft het spannend).
export function kiesPowerup(toeval, plaats = 1, aantal = 1) {
  const t = aantal > 1 ? Math.min(1, Math.max(0, (plaats - 1) / (aantal - 1))) : 0.5
  const namen = Object.keys(POWERUPS), kans = namen.map(n => KANS_VOOR[n] * (1 - t) + KANS_ACHTER[n] * t)
  let r = toeval() * kans.reduce((a, b) => a + b, 0)
  for (let i = 0; i < namen.length; i++) { r -= kans[i]; if (r < 0) return namen[i] }
  return namen[namen.length - 1]
}
// De blokken op de baan: om de zoveel punten van de lijn een rij van drie (links, midden, rechts).
export function powerupPlekken(n, om = 100, begin = 60) {
  const p = []
  for (let i = begin; i < n - 20; i += om) for (const baan of [-14, 0, 14]) p.push({ index: i, baan })
  return p
}
// Het punt van de lijn het dichtst bij (x, z). Met een vorig punt zoekt hij alleen in de buurt (snel, en een
// schip springt niet naar een ander stuk van de baan dat toevallig dichtbij ligt).
export function dichtstbij(lijn, x, z, vorige = -1, terug = 8, vooruit = 40) {
  const n = lijn.length
  let beste = 0, bd = Infinity
  const kijk = i => { const p = lijn[(i % n + n) % n], d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < bd) { bd = d; beste = (i % n + n) % n } }
  if (vorige < 0) for (let i = 0; i < n; i++) kijk(i)
  else for (let i = vorige - terug; i <= vorige + vooruit; i++) kijk(i)
  return beste
}
// Een rondje verder (of terug) als je over het begin van de lijn gaat.
export function rondeStap(vorige, nu, n) {
  if (vorige > n * 0.75 && nu < n * 0.25) return 1
  if (vorige < n * 0.25 && nu > n * 0.75) return -1
  return 0
}
export const afstand = (ronde, index, n) => ronde * n + index
// Wie ligt waar: wie binnen is, op tijd; daarna wie het verst is. schepen: [{ id, afstand, binnen (ms of null), kapot }]
export function rangorde(schepen) {
  return schepen.slice().sort((a, b) => {
    if (a.kapot !== b.kapot) return a.kapot ? 1 : -1
    if (a.binnen != null || b.binnen != null) return a.binnen == null ? 1 : b.binnen == null ? -1 : a.binnen - b.binnen
    return b.afstand - a.afstand
  }).map(s => s.id)
}
// Hoeveel moet je sturen: het verschil tussen de kant die je op kijkt (yaw) en de kant van het doel (-π tot π).
export function stuurFout(yaw, x, z, doelX, doelZ) {
  let f = Math.atan2(doelX - x, doelZ - z) - yaw
  while (f > Math.PI) f -= 2 * Math.PI
  while (f < -Math.PI) f += 2 * Math.PI
  return f
}
// De zijkant van de lijn op punt i (een eenheidsvector naar links, in x en z).
export function zijkant(lijn, i) {
  const n = lijn.length, a = lijn[(i - 1 + n) % n], b = lijn[(i + 1) % n]
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1
  return [dz / L, -dx / L]
}
// Overwinningen tegen de computer, per niveau (bewaard op je toestel)
export function leesWinst(o) {
  const w = { makkelijk: 0, normaal: 0, moeilijk: 0 }
  if (o && typeof o === 'object') for (const n of NIVEAUS) if (Number.isInteger(o[n]) && o[n] >= 0) w[n] = o[n]
  return w
}
// Hoe scherp is de bocht bij elk punt van de lijn: de straal (in wereldeenheden; rechtdoor = heel groot).
export function bochtStralen(lijn, om = 3) {
  const n = lijn.length, R = []
  for (let i = 0; i < n; i++) {
    const a = lijn[(i - om + n) % n], b = lijn[i], c = lijn[(i + om) % n]
    let d = Math.atan2(c[0] - b[0], c[2] - b[2]) - Math.atan2(b[0] - a[0], b[2] - a[2])
    while (d > Math.PI) d -= 2 * Math.PI
    while (d < -Math.PI) d += 2 * Math.PI
    const lengte = Math.hypot(b[0] - a[0], b[2] - a[2]) + Math.hypot(c[0] - b[0], c[2] - b[2])
    R.push(Math.abs(d) < 1e-6 ? 1e9 : (lengte / 2) / Math.abs(d))
  }
  return R
}
