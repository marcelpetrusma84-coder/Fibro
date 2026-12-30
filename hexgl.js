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
//   CAMERAS              achter (achter het schip) en cockpit (FPV: je kijkt vanuit de neus van je schip)
//   SCRIPTS              de bestanden van HexGL, in de volgorde waarin ze geladen moeten worden
import { seedUit, rng } from './zaadje.js?v=1'
export const RACES = { sprint: 1, grandprix: 3 }
export const KLASSEN = ['rustig', 'snel']
export const KWALITEIT = ['laag', 'middel', 'hoog', 'ultra']
export const CAMERAS = ['achter', 'cockpit']   // achter het schip (zoals HexGL) of in de cockpit (FPV, 26 dec 2026)
export const KANTEL_VOL = [34, 24, 16]   // sturen door te kantelen: bij hoeveel graden je helemaal stuurt (gevoelig: laag, normaal, hoog)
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

export function beginInstellingen({ aanraak = false, zwak = false } = {}) {   // zwak: Stekky merkte al dat dit een trage telefoon is (lichtestand.js)
  return { kwaliteit: aanraak ? (zwak ? 0 : 1) : 3, klasse: 0, meters: true, look: 'neon', camera: 'achter', sturen: 'duim', gevoelig: 1, automatisch: true, scherp: 0 }   // automatisch: het beeld vanzelf lager als het hapert (hexgl-soepel.js, 30 dec 2026); scherp: de trede van nu
  // look: 'neon' (Neon nacht, 25 dec 2026) of 'klassiek'; camera: 'achter' of 'cockpit' (FPV, 26 dec 2026)
}

export function leesInstellingen(o, standaard = beginInstellingen()) {
  const s = { ...standaard }
  if (o && typeof o === 'object') {
    if (Number.isInteger(o.kwaliteit) && o.kwaliteit >= 0 && o.kwaliteit < KWALITEIT.length) s.kwaliteit = o.kwaliteit
    if (o.klasse === 0 || o.klasse === 1) s.klasse = o.klasse
    if (typeof o.automatisch === 'boolean') s.automatisch = o.automatisch
    if (o.scherp === 1 || o.scherp === 2) s.scherp = o.scherp
    if (typeof o.meters === 'boolean') s.meters = o.meters
    if (o.look === 'neon' || o.look === 'klassiek') s.look = o.look
    if (CAMERAS.includes(o.camera)) s.camera = o.camera
    if (o.sturen === 'duim' || o.sturen === 'kantel') s.sturen = o.sturen
    if (Number.isInteger(o.gevoelig) && o.gevoelig >= 0 && o.gevoelig < KANTEL_VOL.length) s.gevoelig = o.gevoelig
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
export const STARTROOSTER = [[-7, 24], [7, 24], [14, 0], [-14, 0], [0, -26]]   // (25 dec: dichterbij, zodat je ze goed ziet)
export const COMPUTER_NAMEN = ['Vonk', 'Meteoor', 'Bliksem', 'Nova', 'Orkaan']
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
export function powerupPlekken(n, om = 100, begin = 60, opzij = 14) {
  const p = []
  for (let i = begin; i < n - 20; i += om) for (const baan of [-opzij, 0, opzij]) p.push({ index: i, baan })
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

// ——— Spookschip (25 dec 2026, Marcel): je beste rit, of die van een vriend, rijdt als doorzichtig schip mee ———
// Een rit is elke SPOOK_STAP ms de plek en de stand van je schip: [x, y, z, qx, qy, qz, qw]. Ingepakt als tekst
// (pakSpook): "s1;rondes;klasse;ms;" + alle getallen (plek op 0,1 en stand op 0,001 afgerond, als verschil met het
// vorige getal, in het 36-tallig stelsel) met komma's. Zo is een sprint ongeveer 10 kB: klein genoeg om te bewaren en
// in stukjes naar een vriend te sturen (deelTekst / plakDelen, spelnet stuurt hooguit 16000 tekens per bericht).
export const SPOOK_STAP = 100
export const SPOOK_MAX = 30 * 60 * 1000 / SPOOK_STAP   // hoogstens 30 minuten
export function pakSpook({ rondes, klasse, ms, punten }) {
  if (!Array.isArray(punten) || !punten.length || !(ms > 0)) return null
  const vorig = [0, 0, 0, 0, 0, 0, 0], uit = []
  for (const p of punten.slice(0, SPOOK_MAX)) for (let k = 0; k < 7; k++) {
    const v = Math.round((Number(p[k]) || 0) * (k < 3 ? 10 : 1000))
    uit.push((v - vorig[k]).toString(36)); vorig[k] = v
  }
  return 's1;' + (rondes === 3 ? 3 : 1) + ';' + (klasse === 1 ? 1 : 0) + ';' + Math.round(ms) + ';' + uit.join(',')
}
export function leesSpook(tekst) {
  if (typeof tekst !== 'string' || tekst.length > 400000) return null
  const d = tekst.split(';')
  if (d.length !== 5 || d[0] !== 's1' || !['1', '3'].includes(d[1]) || !['0', '1'].includes(d[2])) return null
  const ms = Number(d[3]); if (!Number.isInteger(ms) || ms <= 0 || ms > 30 * 60 * 1000) return null
  const getallen = d[4].split(',')
  if (getallen.length % 7 || !getallen.length || getallen.length / 7 > SPOOK_MAX) return null
  const vorig = [0, 0, 0, 0, 0, 0, 0], punten = []
  for (let i = 0; i < getallen.length; i += 7) {
    const p = []
    for (let k = 0; k < 7; k++) {
      if (!/^-?[0-9a-z]{1,8}$/.test(getallen[i + k])) return null
      vorig[k] += parseInt(getallen[i + k], 36); p.push(vorig[k] / (k < 3 ? 10 : 1000))
    }
    punten.push(p)
  }
  return { rondes: Number(d[1]), klasse: Number(d[2]), ms, punten }
}
// waar het spook is op tijd t (ms sinds Go!): tussen twee opgenomen punten in (null = voor de start of na de finish)
export function spookOp(spook, t) {
  if (!spook || !spook.punten.length || !(t >= 0) || t > spook.ms) return null
  const f = t / SPOOK_STAP, i = Math.min(spook.punten.length - 1, Math.floor(f)), j = Math.min(spook.punten.length - 1, i + 1), a = f - Math.floor(f)
  const p = spook.punten[i], q = spook.punten[j]
  const pos = [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * a)
  // de stand: de korte kant op mengen en weer lengte 1 maken
  const teken = p[3] * q[3] + p[4] * q[4] + p[5] * q[5] + p[6] * q[6] < 0 ? -1 : 1
  const r = [3, 4, 5, 6].map(k => p[k] + (teken * q[k] - p[k]) * a), l = Math.hypot(...r) || 1
  return pos.concat(r.map(v => v / l))
}
export function deelTekst(tekst, max = 12000) {
  const delen = []
  for (let i = 0; i < tekst.length; i += max) delen.push(tekst.slice(i, i + max))
  return delen
}
export function plakDelen(delen, aantal) {
  if (!Array.isArray(delen) || delen.length < aantal) return null
  for (let i = 0; i < aantal; i++) if (typeof delen[i] !== 'string') return null
  return delen.slice(0, aantal).join('')
}
// de bewaarde spookschepen: { eigen: { 1: tekst, 3: tekst }, vrienden: { naam: { 1, 3, wanneer } } } (hoogstens 10 vrienden)
export function leesSpoken(x) {
  const uit = { eigen: {}, vrienden: {} }
  if (!x || typeof x !== 'object') return uit
  for (const r of ['1', '3']) if (x.eigen && leesSpook(x.eigen[r])) uit.eigen[r] = x.eigen[r]
  const lijst = Object.entries(x.vrienden && typeof x.vrienden === 'object' ? x.vrienden : {})
    .filter(([naam, v]) => typeof naam === 'string' && naam.length <= 60 && v && typeof v === 'object')
    .sort((a, b) => (Number(b[1].wanneer) || 0) - (Number(a[1].wanneer) || 0)).slice(0, 10)
  for (const [naam, v] of lijst) {
    const w = { wanneer: Number(v.wanneer) || 0 }
    for (const r of ['1', '3']) if (leesSpook(v[r])) w[r] = v[r]
    if (w['1'] || w['3']) uit.vrienden[naam] = w
  }
  return uit
}
// is deze nieuwe rit beter dan de bewaarde (sneller, of er was er nog geen)?
export function beterSpook(oudTekst, nieuw) {
  const oud = leesSpook(oudTekst)
  return Boolean(nieuw && nieuw.ms > 0 && (!oud || nieuw.ms < oud.ms))
}
// het verschil met het spook in woorden: "1,23 s"
export function verschilTekst(ms) { return (Math.abs(ms) / 1000).toFixed(2).replace('.', ',') + ' s' }

// ——— Medailles en de dagelijkse uitdaging (25 dec 2026, Marcel) ———
// Medailles voor de tijdrit: per ronde een grens voor brons, zilver en goud (in ms), per klasse (0 Rustig, 1 Snel).
// Gemeten met de computer die netjes rijdt (die remt voor elke bocht): Rustig 1:14 per ronde, Snel 0:59. Een Grand
// Prix (3 rondes) is 2,9 keer zo lang (je begint maar één keer stil).
export const MEDAILLES = ['brons', 'zilver', 'goud']
export const MEDAILLE_NAAM = { brons: 'Brons', zilver: 'Zilver', goud: 'Goud' }
export const MEDAILLE_ICOON = { brons: '🥉', zilver: '🥈', goud: '🥇' }
export const MEDAILLE_GRENS = { 0: { brons: 85000, zilver: 75000, goud: 68000 }, 1: { brons: 70000, zilver: 60000, goud: 54000 } }
export function medailleGrens(medaille, rondes, klasse) {
  const g = MEDAILLE_GRENS[klasse === 1 ? 1 : 0][medaille]; if (!g) return 0
  return rondes === 3 ? Math.round(g * 2.9) : g
}
export function medaille(ms, rondes, klasse) {
  if (!(ms > 0)) return null
  for (const m of ['goud', 'zilver', 'brons']) if (ms < medailleGrens(m, rondes, klasse)) return m
  return null
}
export const beterMedaille = (nieuw, oud) => MEDAILLES.indexOf(nieuw) > MEDAILLES.indexOf(oud)
export const medailleSleutel = (rondes, klasse) => (rondes === 3 ? 3 : 1) + '-' + (klasse === 1 ? 1 : 0)
export function leesMedailles(x) {
  const uit = {}
  if (x && typeof x === 'object') for (const r of [1, 3]) for (const k of [0, 1]) { const s = medailleSleutel(r, k); if (MEDAILLES.includes(x[s])) uit[s] = x[s] }
  return uit
}
// tegen de computer: winnen op makkelijk = brons, normaal = zilver, moeilijk = goud
export function computerMedaille(winst) {
  return winst && winst.moeilijk > 0 ? 'goud' : winst && winst.normaal > 0 ? 'zilver' : winst && winst.makkelijk > 0 ? 'brons' : null
}

// De uitdaging van vandaag: voor iedereen dezelfde (het zaadje is de datum, zaadje.js). Soorten:
//   tijd      een sprint in een klasse, sneller dan een tijd (de zilvergrens, soms de goudgrens)
//   schild    een Grand Prix uitrijden met nog minstens zoveel schild
//   winnen    winnen tegen de computer (niveau, aantal schepen)
//   powerups  in een race tegen de computer minstens n power-ups gebruiken en bij de eerste drie eindigen
export function datumTekst(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
export function gisteren(datum) {
  const [j, m, d] = String(datum).split('-').map(Number), x = new Date(j, m - 1, d - 1)
  return datumTekst(x)
}
export function dagUitdaging(datum) {
  const r = rng(seedUit('hexgl-dag-' + datum)), soort = ['tijd', 'schild', 'winnen', 'powerups'][Math.floor(r() * 4)]
  if (soort === 'tijd') { const klasse = r() < 0.5 ? 0 : 1, m = r() < 0.3 ? 'goud' : 'zilver'; return { datum, soort, rondes: 1, klasse, ms: medailleGrens(m, 1, klasse) } }
  if (soort === 'schild') return { datum, soort, rondes: 3, schild: [0.4, 0.5, 0.6][Math.floor(r() * 3)] }
  if (soort === 'winnen') return { datum, soort, niveau: r() < 0.6 ? 'normaal' : 'moeilijk', aantal: r() < 0.5 ? 3 : 5 }
  return { datum, soort, n: 3 + Math.floor(r() * 3), plaats: 3 }
}
// de uitdaging in woorden: [Nederlandse zin (de sleutel voor taal.js), invulwaarden]
export function uitdagingTekst(u) {
  if (u.soort === 'tijd') return ['Rij een sprint in de klasse {k} sneller dan {t}.', { k: u.klasse === 1 ? 'Snel' : 'Rustig', t: tijdTekst(u.ms) }]
  if (u.soort === 'schild') return ['Rij een Grand Prix uit met nog minstens {p}% schild.', { p: Math.round(u.schild * 100) }]
  if (u.soort === 'winnen') return ['Win tegen {a} computerschepen op {n}.', { a: u.aantal, n: u.niveau }]
  return ['Gebruik {n} power-ups in één race tegen de computer en eindig bij de eerste drie.', { n: u.n }]
}
// gehaald? uitslag = { modus: 'tijdrit'|'computer', rondes, klasse, ms, gefinisht, schild, plaats, niveau, aantal, powerups }
export function haaltUitdaging(u, x) {
  if (!u || !x || !x.gefinisht) return false
  if (u.soort === 'tijd') return x.modus === 'tijdrit' && x.rondes === 1 && x.klasse === u.klasse && x.ms < u.ms
  if (u.soort === 'schild') return (x.modus === 'tijdrit' || x.modus === 'computer') && x.rondes === 3 && x.schild >= u.schild
  if (u.soort === 'winnen') return x.modus === 'computer' && x.plaats === 1 && x.aantal >= u.aantal && NIVEAUS.indexOf(x.niveau) >= NIVEAUS.indexOf(u.niveau)
  if (u.soort === 'powerups') return x.modus === 'computer' && x.powerups >= u.n && x.plaats >= 1 && x.plaats <= u.plaats
  return false
}
// hoe vaak op rij: { laatst: datum van de laatst gehaalde, reeks, totaal }
export function leesDag(x) {
  const ok = x && typeof x === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(x.laatst)
  return ok ? { laatst: x.laatst, reeks: Math.max(1, Math.floor(Number(x.reeks)) || 1), totaal: Math.max(1, Math.floor(Number(x.totaal)) || 1) } : { laatst: null, reeks: 0, totaal: 0 }
}
export function dagGehaald(dag, datum) {
  if (dag.laatst === datum) return dag
  return { laatst: datum, reeks: dag.laatst === gisteren(datum) ? dag.reeks + 1 : 1, totaal: dag.totaal + 1 }
}
// de reeks die nu nog telt (gisteren of vandaag gehaald; anders 0)
export const huidigeReeks = (dag, datum) => dag.laatst === datum || dag.laatst === gisteren(datum) ? dag.reeks : 0

// ——— De garage (25 dec 2026, Marcel): meer schepen, kleuren (lak) en stickers ———
// 29 dec 2026 (Marcel): het eerste schip heet Komeet (eerst Feisar, een naam uit WipEout). Het id blijft 'feisar', anders zijn bewaarde garages weg.
// Er is één 3D-schip (de Feisar uit HexGL); de andere schepen zijn dat schip met andere eigenschappen: een factor op
// de topsnelheid (top), het optrekken (optrek), de bochten (bocht), hoeveel schild de rand kost (schild: lager =
// steviger) en de boost. Alle schepen zijn meteen vrij (29 dec 2026, Marcel). Lakken en stickers: vrijspelen met medaillepunten (brons 1, zilver 2, goud 3; vier tijdritten en de computer,
// samen hoogstens 15) of met gehaalde dagelijkse uitdagingen.
// Sinds 25 dec 2026 heeft elk schip (behalve de Feisar) een eigen 3D-model (model: hexgl-schepen.js).
export const SCHEPEN = [
  { id: 'feisar', naam: 'Komeet', tekst: 'Het eerste schip: overal even goed in.', top: 1, optrek: 1, bocht: 1, schild: 1, boost: 1, vrij: { soort: 'start' } },
  { id: 'bolwerk', naam: 'Bolwerk', model: 'imperial', tekst: 'Zwaar en stevig: de rand kost veel minder schild.', top: 0.97, optrek: 0.9, bocht: 0.95, schild: 0.55, boost: 1, vrij: { soort: 'start' } },
  { id: 'mug', naam: 'Mug', model: 'bob', tekst: 'Klein en vlug: snel weg en scherp in de bocht, maar breekbaar.', top: 0.97, optrek: 1.2, bocht: 1.2, schild: 1.3, boost: 1, vrij: { soort: 'start' } },
  { id: 'zwaluw', naam: 'Zwaluw', model: 'striker', tekst: 'Wendbaar: scherpe bochten zonder remmen.', top: 0.98, optrek: 1.05, bocht: 1.18, schild: 1.1, boost: 1, vrij: { soort: 'start' } },
  { id: 'schotel', naam: 'Schotel', model: 'pancake', tekst: 'Een vliegende schotel: rond en stevig, rustig in de bocht.', top: 0.98, optrek: 0.95, bocht: 1, schild: 0.65, boost: 1.05, vrij: { soort: 'start' } },
  { id: 'rebel', naam: 'Rebel', model: 'insurgent', tekst: 'Snel weg en stevig, een goede allesrijder.', top: 1, optrek: 1.15, bocht: 1.05, schild: 0.85, boost: 1, vrij: { soort: 'start' } },
  { id: 'pijl', naam: 'Pijl', model: 'dispatcher', tekst: 'Een heel hoge topsnelheid, maar zwaar in de bocht.', top: 1.07, optrek: 0.95, bocht: 0.9, schild: 1.1, boost: 1, vrij: { soort: 'start' } },
  { id: 'havik', naam: 'Havik', model: 'challenger', tekst: 'Snel en stabiel, met een sterke boost.', top: 1.04, optrek: 1.05, bocht: 0.97, schild: 1, boost: 1.15, vrij: { soort: 'start' } },
  { id: 'donder', naam: 'Donder', model: 'spitfire', tekst: 'Snel weg en een sterke boost, maar breekbaar.', top: 1.03, optrek: 1.3, bocht: 1, schild: 1.35, boost: 1.3, vrij: { soort: 'start' } },
  { id: 'schaduw', naam: 'Schaduw', model: 'omen', tekst: 'Heel snel en wendbaar, maar je moet de rand ontwijken.', top: 1.06, optrek: 1, bocht: 1.05, schild: 1.2, boost: 1.05, vrij: { soort: 'start' } },
  { id: 'zenit', naam: 'Zenit', model: 'zenith', tekst: 'Van alles een beetje beter.', top: 1.05, optrek: 1.1, bocht: 1.08, schild: 0.85, boost: 1.1, vrij: { soort: 'start' } },
  { id: 'schaar', naam: 'Schaar', model: 'executioner', tekst: 'Het snelste schip, maar lastig in de bocht.', top: 1.09, optrek: 1.1, bocht: 0.95, schild: 1.15, boost: 1.1, vrij: { soort: 'start' } },
]
// een lak: drie kleuren voor de lichte delen (hoofd), de donkere delen (tweede) en de oranje strepen (accent)
export const LAKKEN = [
  { id: 'origineel', naam: 'Origineel', vrij: { soort: 'start' } },
  { id: 'rood', naam: 'Rood', hoofd: '#e0393e', tweede: '#3a1a1e', accent: '#ffd23f', vrij: { soort: 'start' } },
  { id: 'groen', naam: 'Groen', hoofd: '#3fc46a', tweede: '#173326', accent: '#f4f4f4', vrij: { soort: 'start' } },
  { id: 'geel', naam: 'Geel', hoofd: '#ffc93c', tweede: '#33302a', accent: '#e0393e', vrij: { soort: 'start' } },
  { id: 'stekky', naam: 'Stekky', hoofd: '#a45ae6', tweede: '#1a0a2e', accent: '#c084fc', vrij: { soort: 'punten', n: 2 } },
  { id: 'nacht', naam: 'Nacht', hoofd: '#2b2b33', tweede: '#0d0d12', accent: '#ffcc33', vrij: { soort: 'punten', n: 5 } },
  { id: 'ijs', naam: 'IJs', hoofd: '#e8f4ff', tweede: '#5c86b8', accent: '#38c8ff', vrij: { soort: 'punten', n: 8 } },
  { id: 'goud', naam: 'Goud', hoofd: '#e8b93c', tweede: '#5a3f12', accent: '#fff3c4', vrij: { soort: 'punten', n: 12 } },
]
// een sticker op de neus en de zijkanten (op de plek van het HTML5-logo; 'geen' = dat logo blijft)
export const STICKERS = [
  { id: 'geen', teken: '', naam: 'Geen', vrij: { soort: 'start' } },
  { id: 'ster', teken: '⭐', naam: 'Ster', vrij: { soort: 'start' } },
  { id: 'vuur', teken: '🔥', naam: 'Vuur', vrij: { soort: 'start' } },
  { id: 'raket', teken: '🚀', naam: 'Raket', vrij: { soort: 'dagen', n: 1 } },
  { id: 'kroon', teken: '👑', naam: 'Kroon', vrij: { soort: 'dagen', n: 3 } },
  { id: 'draak', teken: '🐉', naam: 'Draak', vrij: { soort: 'dagen', n: 5 } },
  { id: 'diamant', teken: '💎', naam: 'Diamant', vrij: { soort: 'dagen', n: 10 } },
  { id: 'eenhoorn', teken: '🦄', naam: 'Eenhoorn', vrij: { soort: 'dagen', n: 15 } },
]
const MEDAILLE_PUNT = { brons: 1, zilver: 2, goud: 3 }
export function medaillePunten(medailles, winst) {
  let n = 0
  for (const m of Object.values(leesMedailles(medailles))) n += MEDAILLE_PUNT[m] || 0
  const c = computerMedaille(winst); if (c) n += MEDAILLE_PUNT[c]
  return n
}
// stand = { medailles, winst, dag }: wat heb je gehaald
export function isVrij(ding, stand) {
  const v = ding && ding.vrij; if (!v) return false
  if (v.soort === 'start') return true
  if (v.soort === 'computer') return !!computerMedaille(stand.winst)
  if (v.soort === 'punten') return medaillePunten(stand.medailles, stand.winst) >= v.n
  if (v.soort === 'dagen') return (leesDag(stand.dag).totaal || 0) >= v.n
  return false
}
export function vrijTekst(ding) {
  const v = ding.vrij
  if (v.soort === 'computer') return ['Win een race tegen de computer.', {}]
  if (v.soort === 'punten') return [v.n === 1 ? 'Haal {n} medaillepunt.' : 'Haal {n} medaillepunten.', { n: v.n }]
  if (v.soort === 'dagen') return [v.n === 1 ? 'Haal {n} dagelijkse uitdaging.' : 'Haal {n} dagelijkse uitdagingen.', { n: v.n }]
  return ['', {}]
}
// wat je gekozen hebt, en alleen als het vrij is (anders het eerste)
export function leesGarage(x, stand) {
  const kies = (lijst, id) => { const d = lijst.find(d => d.id === id); return d && isVrij(d, stand) ? d.id : lijst[0].id }
  const o = x && typeof x === 'object' ? x : {}
  return { schip: kies(SCHEPEN, o.schip), lak: kies(LAKKEN, o.lak), sticker: kies(STICKERS, o.sticker) }
}
export const schipVan = id => SCHEPEN.find(s => s.id === id) || SCHEPEN[0]
export const lakVan = id => LAKKEN.find(s => s.id === id) || LAKKEN[0]
export const stickerVan = id => STICKERS.find(s => s.id === id) || STICKERS[0]
// de eigenschappen van HexGL (na de klasse) maal die van het schip
export const SCHIP_SLEUTELS = ['airResist', 'airDrift', 'thrust', 'airBrake', 'maxSpeed', 'boosterSpeed', 'boosterDecay', 'angularSpeed', 'airAngularSpeed', 'rollAngle', 'shieldDamage', 'collisionSpeedDecrease', 'collisionSpeedDecreaseCoef', 'rollLerp', 'driftLerp', 'angularLerp']
export function schipWaarden(basis, schip) {
  const s = schip || SCHEPEN[0], uit = { ...basis }
  uit.maxSpeed = basis.maxSpeed * s.top
  uit.boosterSpeed = basis.boosterSpeed * s.top * s.boost
  uit.thrust = basis.thrust * s.optrek
  uit.angularSpeed = basis.angularSpeed * s.bocht
  uit.airAngularSpeed = basis.airAngularSpeed * s.bocht
  uit.shieldDamage = basis.shieldDamage * s.schild
  return uit
}
// de balkjes in de garage: 1 tot 5 (de Feisar is overal 3)
export function schipBalkjes(schip) {
  const b = x => Math.max(1, Math.min(5, Math.round(3 + x)))
  return { snelheid: b((schip.top - 1) * 30), optrekken: b((schip.optrek - 1) * 7), bochten: b((schip.bocht - 1) * 11), stevig: b((1 - schip.schild) * 4.5) }
}
// de lak: welke kleur (hoofd, tweede, accent) een pixel van het origineel krijgt, of null (blijft zoals hij is)
export function lakDeel(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), v = max / 255, s = max ? (max - min) / max : 0
  if (s < 0.25) return null   // wit, grijs, zwart
  let h = 0
  if (max === r) h = 60 * (((g - b) / (max - min)) % 6); else if (max === g) h = 60 * ((b - r) / (max - min) + 2); else h = 60 * ((r - g) / (max - min) + 4)
  if (h < 0) h += 360
  if (h >= 5 && h <= 45 && s > 0.5) return 'accent'
  if (h >= 170 && h <= 235) return v >= 0.5 ? 'hoofd' : 'tweede'
  return null
}
// hoe licht dat deel in het origineel gemiddeld is: zo blijft de schaduw van het origineel over
export const LAK_HELDER = { hoofd: 0.76, tweede: 0.31, accent: 0.84 }
// hetzelfde voor het schip van Neon nacht (25 dec 2026, Marcels plaatje: paars, donkerblauw en cyaan)
export function lakDeelNeon(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), v = max / 255, s = max ? (max - min) / max : 0
  if (s < 0.25) return null
  let h = 0
  if (max === r) h = 60 * (((g - b) / (max - min)) % 6); else if (max === g) h = 60 * ((b - r) / (max - min) + 2); else h = 60 * ((r - g) / (max - min) + 4)
  if (h < 0) h += 360
  if (h >= 250 && h <= 300) return 'hoofd'
  if (h >= 170 && h < 250) return v > 0.6 && h <= 205 ? 'accent' : 'tweede'
  return null
}
export const LAK_HELDER_NEON = { hoofd: 0.66, tweede: 0.33, accent: 0.88 }
// de plekken van het HTML5-logo op de textuur (in delen van de breedte): [midden x, midden y, maat, gedraaid]
export const STICKER_PLEKKEN = [[155 / 512, 193 / 512, 40 / 512, true], [485.5 / 512, 249 / 512, 30 / 512, false], [485.5 / 512, 342 / 512, 30 / 512, false]]

// ——— Omploffen en spelsoorten (25 dec 2026, Marcel) ———
// Is je schild op (of val je van de baan), dan ploft je schip om en sta je na HERSTART_MS weer op de baan: een stukje
// terug op de lijn, recht vooruit, met een vol schild. Alleen bij Overleven is omploffen het einde.
export const HERSTART_MS = 1800
// waar je terugkomt: twee punten terug op de lijn, met de kant waar de baan heen gaat (yaw, zoals atan2(x, z))
export function terugPlek(lijn, index, terug = 2) {
  const n = lijn.length, i = ((Math.round(index) - terug) % n + n) % n, p = lijn[i], q = lijn[(i + 1) % n]
  return { x: p[0], y: p[1], z: p[2], yaw: Math.atan2(q[0] - p[0], q[2] - p[2]), index: i }
}
// HexGL zet de draaiing van een schip als (0, y, 0, 1) en maakt dat lengte 1: y = tan(yaw / 2) geeft precies die yaw
export const yawNaarDraai = yaw => Math.max(-1e6, Math.min(1e6, Math.tan(yaw / 2)))

export const SPELSOORTEN = ['uitschakel', 'overleven', 'klok', 'kampioen']
// Tegen de klok: je begint met een paar seconden; elk checkpoint (elke KLOK_STAP punten van de lijn, 10 per ronde)
// geeft er seconden bij, elke ronde iets minder. Gemeten: een ronde is 1:14 (Rustig) of 0:59 (Snel), zie MEDAILLE_GRENS.
export const KLOK_STAP = 80
const rondeTijd = klasse => klasse === 1 ? 59000 : 74000
export const klokStart = klasse => Math.round(rondeTijd(klasse) * KLOK_STAP / 802 * 3)
export function klokBonus(k, klasse) {   // k = het hoeveelste checkpoint (0 = het eerste)
  const ronde = Math.floor(k / 10), f = Math.max(0.7, 1 - 0.04 * ronde)
  return Math.round(rondeTijd(klasse) * KLOK_STAP / 802 * f / 100) * 100
}
// Kampioenschap: KAMPIOEN_RACES sprints tegen 5 computerschepen; punten per plaats
export const KAMPIOEN_RACES = 4
export const KAMPIOEN_PUNTEN = [10, 8, 6, 4, 2, 1]
export function kampioenTel(punten, uitslag) {   // uitslag = namen in volgorde (1e plaats eerst)
  const uit = { ...punten }
  uitslag.forEach((naam, i) => { uit[naam] = (uit[naam] || 0) + (KAMPIOEN_PUNTEN[i] || 0) })
  return uit
}
export function kampioenStand(punten, laatste = []) {   // gelijk = wie in de laatste race beter was
  return Object.entries(punten).sort((a, b) => b[1] - a[1] || laatste.indexOf(a[0]) - laatste.indexOf(b[0])).map(([naam, p]) => ({ naam, punten: p }))
}
// Uitschakelrace: elke keer dat de eerste een ronde af heeft, valt de laatste af (wie het minst ver is)
export function uitschakelLaatste(schepen) {   // schepen: [{ id, ver }] van wie nog meedoet
  let slechtste = null
  for (const s of schepen) if (!slechtste || s.ver < slechtste.ver) slechtste = s
  return slechtste ? slechtste.id : null
}
// je records per spelsoort: { uitschakel: { makkelijk, normaal, moeilijk }, kampioen: {…}, overleven: rondes, klok: checkpoints }
export function leesModi(x) {
  const o = x && typeof x === 'object' ? x : {}, getal = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0
  const perNiveau = v => { const w = {}; for (const n of NIVEAUS) w[n] = Number.isInteger(v && v[n]) && v[n] > 0 ? v[n] : 0; return w }
  return { uitschakel: perNiveau(o.uitschakel), kampioen: perNiveau(o.kampioen), overleven: Math.round(getal(o.overleven) * 100) / 100, klok: Math.floor(getal(o.klok)) }
}
