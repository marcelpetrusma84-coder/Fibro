// weerwidget.js (v1, 3 dec 2026, Marcel: "Maak de widget voor in de store voor het KNMI") - de widget ☀️ Weer op Home:
// het weer van nu bij het KNMI-weerstation dat het dichtst bij je is.
//
// In gewone woorden:
//  - De server (edge function weer-ophalen) geeft de laatste metingen van alle KNMI-stations (elke 10 minuten nieuw).
//  - Jouw telefoon kiest zelf het dichtstbijzijnde station: met 📍 (één keer je locatie, alleen op dit toestel; we
//    onthouden alleen het station, niet waar je bent) of door zelf een plaats te kiezen. De server weet niet waar je bent.
//  - De widget laat zien: een plaatje van het weer, de temperatuur, wind in Beaufort met de richting, regen,
//    luchtvochtigheid en twee praktische tips (v2: paraplu, wat je aantrekt, vriezen, glad, storm; zie tips()).
//    Onderaan "Bron: KNMI" (dat vraagt de licentie, CC-BY-4.0).
//  - Persoonlijk: alleen op je eigen Home (je station zegt iets over waar je woont).
//
// Opslag (localStorage, per account): 'fibro_weer_<uid>' = { station: id, naam } en 'fibro_weerdata' = { tijd, stations }
// (de metingen zijn voor iedereen hetzelfde, dus één lijstje per toestel).
//
// Gebruik:
//   FUNCTIE_URL, VERS_MS
//   afstandKm(a, b), dichtstbij(stations, lat, lon)   -> station of null
//   beaufort(ms) -> 0..12, windRichting(graden) -> 'ZW' / 'SW', voeltAls(t, ms) -> °C (gevoelstemperatuur bij wind)
//   weerBeeld(st) -> { emoji, tekst }, tips(st, nu) -> [tekst, ...] (belangrijkste eerst), tip(st) -> de eerste of ''
//   maakWeerOphaler(geefPas, { fetch }) -> async () => { stations, tijd, oud } of { fout }
//   dagBeeld(dag) -> { emoji, tekst }, dagNaam(datum, vandaag, en) -> 'Vandaag' | 'Morgen' | 'Overmorgen' | 'Di 15'
//   komendeDagen(station, nu) -> de dagen van de verwachting vanaf vandaag (hooguit 3)
//   dagTips(dag) -> [tekst, ...] tips voor een dag uit de verwachting (belangrijkste eerst)
//   openVerwachting(station, { T, nu }) -> het scherm met de komende dagen (sluit met ✕, Terug of Escape)
//   tekenWeerWidget(c, { supabase, uid, T, storage, ophalen, plek, nu })
//
// v3 (12 dec 2026, Marcel: "ik wil ook een overzicht van de rest van de week van de weer widget"; gekozen: alleen het
// KNMI): de knop 📅 Komende dagen laat de verwachting zien voor vandaag, morgen en overmorgen (verder kijkt het
// weermodel HARMONIE-AROME van het KNMI niet vooruit): het weer van de dag, de hoogste en laagste temperatuur, regen of
// sneeuw en de hardste wind. Elk station krijgt de verwachting van de server mee (station.dagen, zie knmi.js); zonder
// verwachting is er geen knop.
// v4 (12 dec 2026, Marcel: "op de dag zelf de weersverwachting over de hele breedte met relevante informatie, en eronder
// 2 vakjes naast elkaar voor morgen en overmorgen; visueel aantrekkelijk"; plus een woord en tips per dag, uitleg
// onderaan en tik op een dag voor meer): 📅 opent een eigen scherm over Home (openVerwachting). Bovenaan vandaag over
// de hele breedte (groot plaatje, woord, temperaturen, regen, wind, bewolking en twee tips), eronder morgen en
// overmorgen naast elkaar (met één tip). Elk vak heeft een kleur die bij het weer past. Tik op een dag: alles van die
// dag (ook windstoten, bewolking, mist en alle tips). Onderaan uitleg over de verwachting. Tips: dagTips(dag).

Object.assign(globalThis.window ? (window.FIBRO_EN ||= {}) : {}, {
  'Weer': 'Weather', '📍 Weer bij mij': '📍 Weather near me', 'Kies een plaats': 'Choose a place',
  'Je locatie blijft op dit toestel. We onthouden alleen het weerstation.': 'Your location stays on this device. We only remember the weather station.',
  'Weer ophalen…': 'Fetching the weather…', 'Locatie zoeken…': 'Finding your location…',
  'Locatie lukt niet. Kies een plaats.': 'Location did not work. Choose a place.',
  'Het weer is nu niet op te halen. Probeer het later nog eens.': 'The weather cannot be fetched right now. Please try again later.',
  'Het weer staat nog niet aan.': 'The weather is not switched on yet.',
  'Bron: KNMI · {tijd}': 'Source: KNMI · {tijd}', 'Wind {bft} Bft {richting}': 'Wind {bft} Bft {richting}', 'Windstil': 'No wind',
  'Regen {mm} mm/u': 'Rain {mm} mm/h', 'Droog': 'Dry', 'Vocht {rh}%': 'Humidity {rh}%', 'Voelt als {t}°': 'Feels like {t}°',
  'Andere plaats': 'Another place', 'Terug': 'Back', 'Vernieuwen': 'Refresh',
  'Komende dagen': 'Coming days', 'Vandaag': 'Today', 'Morgen': 'Tomorrow', 'Overmorgen': 'Day after tomorrow',
  'Verwachting: KNMI': 'Forecast: KNMI', '{mm} mm': '{mm} mm', '{mm} mm sneeuw': '{mm} mm snow',
  'Weerverwachting': 'Weather forecast', 'Sluiten': 'Close', 'Tik op een dag voor meer.': 'Tap a day for more.',
  'De verwachting komt van het weermodel HARMONIE-AROME van het KNMI en kijkt ongeveer 2,5 dag vooruit. Hij wordt vier keer per dag nieuw berekend, voor de plek van het weerstation.':
    'The forecast comes from the KNMI weather model HARMONIE-AROME and looks about 2.5 days ahead. It is recalculated four times a day, for the location of the weather station.',
  'Hoogste': 'Highest', 'Laagste': 'Lowest', 'Neerslag': 'Precipitation', 'Wind': 'Wind', 'Windstoten': 'Gusts', 'Bewolking': 'Cloud cover',
  'Mist': 'Fog', '{n} uur': '{n} h', 'Geen': 'None', '{bft} Bft': '{bft} Bft', '{n} km/u': '{n} km/h',
  'Storm verwacht: blijf liever binnen en pas op voor vallende takken.': 'Storm expected: better stay inside and watch out for falling branches.',
  'Harde wind verwacht: zet losse spullen in de tuin vast.': 'Strong wind expected: tie down loose things in the garden.',
  'Kans op gladheid: loop en fiets rustig.': 'Risk of slippery roads: walk and cycle slowly.',
  'Nachtvorst: krab je autoruiten en pas op voor gladde plekken.': 'Night frost: scrape your car windows and watch out for slippery spots.',
  'Kans op mist: doe je fietslicht aan en rij rustig.': 'Chance of fog: turn on your bike light and go slowly.',
  'Een droge dag: fijn om naar buiten te gaan.': 'A dry day: nice to go outside.',
  'Zonnig': 'Sunny', 'Helder': 'Clear', 'Half bewolkt': 'Partly cloudy', 'Bewolkt': 'Cloudy', 'Mist': 'Fog', 'Motregen': 'Drizzle',
  'Regen': 'Rain', 'Buien': 'Showers', 'Sneeuw': 'Snow', 'Onweer': 'Thunder', 'Hagel': 'Hail', 'IJzel': 'Freezing rain', 'Storm': 'Storm', 'Hard waaien': 'Very windy',
  'Onweer: blijf uit het open veld en uit het water.': 'Thunder: stay out of open fields and out of the water.',
  'Storm: blijf liever binnen en pas op voor vallende takken.': 'Storm: better stay inside and watch out for falling branches.',
  'Harde wind: zet losse spullen in de tuin vast.': 'Strong wind: tie down loose things in the garden.',
  'Pas op, glad! Loop en fiets rustig.': 'Careful, slippery! Walk and cycle slowly.',
  'Sneeuw! Trek schoenen met een goed profiel aan.': 'Snow! Wear shoes with a good grip.',
  'Het vriest: krab je autoruiten en pas op voor gladde plekken.': 'It is freezing: scrape your car windows and watch out for slippery spots.',
  'Het kan gaan vriezen: pas op voor gladheid en dek gevoelige planten af.': 'It may freeze: watch out for ice and cover delicate plants.',
  'Mist: doe je fietslicht aan en rij rustig.': 'Fog: turn on your bike light and go slowly.',
  'Regenjas mee, een paraplu waait om.': 'Take a raincoat, an umbrella will blow inside out.', 'Paraplu mee!': 'Take an umbrella!',
  'Winterjas, muts en handschoenen aan.': 'Winter coat, hat and gloves on.', 'Trek een dikke jas aan.': 'Wear a warm coat.',
  'Een trui of een dun jasje is genoeg.': 'A sweater or a light jacket is enough.', 'T-shirt aan, neem een vest mee.': 'T-shirt on, take a cardigan along.',
  'Korte broek en zomerkleren!': 'Shorts and summer clothes!', 'Zomerkleren, maar neem iets tegen de regen mee.': 'Summer clothes, but take something for the rain.',
  'Het is heet: drink genoeg water en zoek de schaduw.': 'It is hot: drink enough water and find some shade.', 'Zonnebrand op!': 'Put on sunscreen!',
  'Goed weer om de was buiten te hangen.': 'Good weather to hang the washing outside.',
  'Mooi weer voor een wandeling (met je geomon)!': 'Nice weather for a walk (with your geomon)!',
})
const vul = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m))

export const FUNCTIE_URL = 'https://qmgatbphiplrfxrljtbe.supabase.co/functions/v1/weer-ophalen'
const ANON_KEY = 'sb_publishable_pyFn83YMR7K2O8K1s7g4YQ_mSJZwGSf'
export const VERS_MS = 10 * 60 * 1000

export function afstandKm(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
}
// het dichtstbijzijnde station dat een temperatuur meet (op zee meten sommige alleen wind)
export function dichtstbij(stations, lat, lon) {
  let beste = null, d = Infinity
  for (const s of stations || []) {
    if (!s || typeof s.lat !== 'number' || typeof s.lon !== 'number' || s.t == null) continue
    const a = afstandKm({ lat, lon }, s)
    if (a < d) { d = a; beste = s }
  }
  return beste
}

const GRENZEN = [0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7]
export const beaufort = ms => (ms == null ? null : GRENZEN.filter(g => ms >= g).length)
const RICHTING_NL = ['N', 'NO', 'O', 'ZO', 'Z', 'ZW', 'W', 'NW'], RICHTING_EN = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
export const windRichting = (gr, en = false) => (gr == null ? '' : (en ? RICHTING_EN : RICHTING_NL)[Math.round(((gr % 360) + 360) % 360 / 45) % 8])
// gevoelstemperatuur (wind chill, alleen bij kou en wind; de formule van het KNMI/JAG-TI)
export function voeltAls(t, ms) {
  if (t == null) return null
  const kmh = (ms || 0) * 3.6
  if (t > 10 || kmh < 5) return Math.round(t)
  return Math.round(13.12 + 0.6215 * t - 11.37 * kmh ** 0.16 + 0.3965 * t * kmh ** 0.16)
}
const isDag = (nu = new Date()) => { const u = nu.getHours(); return u >= 7 && u < 18 }

// Het plaatje en het woord. Eerst de soort weer van het station (ww, WMO 4680), anders uit regen, wind en bewolking.
export function weerBeeld(st, nu = new Date()) {
  const ww = st && st.ww, regen = st && st.regen, t = st && st.t, bft = beaufort(st && st.wind), wolken = st && st.wolken
  if (ww != null) {
    if (ww >= 90) return { emoji: '⛈️', tekst: 'Onweer' }
    if (ww === 89 || ww === 87) return { emoji: '🌨️', tekst: 'Hagel' }
    if (ww >= 85 || (ww >= 70 && ww <= 79)) return { emoji: '❄️', tekst: 'Sneeuw' }
    if (ww >= 80) return { emoji: '🌦️', tekst: 'Buien' }
    if (ww === 56 || ww === 57 || ww === 64 || ww === 65 || ww === 66 || ww === 67) return { emoji: '🧊', tekst: 'IJzel' }
    if (ww >= 60) return { emoji: '🌧️', tekst: 'Regen' }
    if (ww >= 50) return { emoji: '🌦️', tekst: 'Motregen' }
    if (ww >= 40 && ww <= 49 && !(regen > 0)) return { emoji: '🌫️', tekst: 'Mist' }
    if (ww >= 30 && ww <= 35) return { emoji: '🌫️', tekst: 'Mist' }
  }
  if (regen != null && regen > 0) return t != null && t <= 0 ? { emoji: '❄️', tekst: 'Sneeuw' } : { emoji: '🌧️', tekst: 'Regen' }
  if (bft != null && bft >= 9) return { emoji: '🌪️', tekst: 'Storm' }
  if (bft != null && bft >= 7) return { emoji: '💨', tekst: 'Hard waaien' }
  const dag = isDag(nu)
  if (wolken != null && wolken >= 7) return { emoji: '☁️', tekst: 'Bewolkt' }
  if (wolken != null && wolken >= 3) return { emoji: dag ? '⛅' : '☁️', tekst: 'Half bewolkt' }
  if (wolken != null) return dag ? { emoji: '☀️', tekst: 'Zonnig' } : { emoji: '🌙', tekst: 'Helder' }
  return { emoji: dag ? '⛅' : '🌙', tekst: 'Droog' }
}

// v2 (3 dec 2026, Marcel: "praktische tips: paraplu mee, of je een korte broek aan kan, en als het gaat vriezen"):
// alle tips die nu passen, de belangrijkste eerst: eerst veiligheid (onweer, storm, glad, vriezen, mist), dan regen,
// dan wat je aantrekt (op de gevoelstemperatuur), dan de leuke tips. De widget laat de eerste twee zien.
// "Het kan gaan vriezen" is een inschatting uit de metingen van nu (net boven nul, 's avonds/'s nachts of vochtig):
// het KNMI geeft in deze API geen verwachting.
export function tips(st, nu = new Date()) {
  if (!st) return []
  const uit = []
  const b = weerBeeld(st, nu).tekst, bft = beaufort(st.wind), t = st.t, voelt = voeltAls(st.t, st.wind)
  const nat = ['Regen', 'Buien', 'Motregen', 'Hagel'].includes(b)
  const droog = !nat && !['Sneeuw', 'IJzel', 'Onweer'].includes(b) && !(st.regen > 0)
  const u = nu.getHours(), avond = u >= 17 || u < 8, dag = isDag(nu)
  // 1. veiligheid
  if (b === 'Onweer') uit.push('Onweer: blijf uit het open veld en uit het water.')
  if (bft != null && bft >= 9) uit.push('Storm: blijf liever binnen en pas op voor vallende takken.')
  else if (bft != null && bft >= 7) uit.push('Harde wind: zet losse spullen in de tuin vast.')
  if (b === 'IJzel' || (t != null && t <= 0 && (nat || b === 'Sneeuw'))) uit.push('Pas op, glad! Loop en fiets rustig.')
  else if (b === 'Sneeuw') uit.push('Sneeuw! Trek schoenen met een goed profiel aan.')
  if (t != null && t <= 0) uit.push('Het vriest: krab je autoruiten en pas op voor gladde plekken.')
  else if (t != null && t <= 3 && (avond || (st.vocht != null && st.vocht >= 90))) uit.push('Het kan gaan vriezen: pas op voor gladheid en dek gevoelige planten af.')
  if (b === 'Mist') uit.push('Mist: doe je fietslicht aan en rij rustig.')
  // 2. regen
  if (nat) uit.push(bft != null && bft >= 6 ? 'Regenjas mee, een paraplu waait om.' : 'Paraplu mee!')
  // 3. wat trek je aan (op de gevoelstemperatuur)
  if (voelt != null) {
    if (voelt <= 3) uit.push('Winterjas, muts en handschoenen aan.')
    else if (voelt <= 10) uit.push('Trek een dikke jas aan.')
    else if (voelt <= 16) uit.push('Een trui of een dun jasje is genoeg.')
    else if (voelt <= 21) uit.push('T-shirt aan, neem een vest mee.')
    else if (droog) uit.push('Korte broek en zomerkleren!')
    else uit.push('Zomerkleren, maar neem iets tegen de regen mee.')
  }
  // 4. warm, zon en leuk
  if (t != null && t >= 28) uit.push('Het is heet: drink genoeg water en zoek de schaduw.')
  if (dag && b === 'Zonnig' && t != null && t >= 18) uit.push('Zonnebrand op!')
  if (dag && droog && t != null && t >= 12 && bft != null && bft >= 2 && bft <= 5 && st.vocht != null && st.vocht < 75) uit.push('Goed weer om de was buiten te hangen.')
  if (droog && t != null && t >= 15 && t < 28 && (bft == null || bft <= 5)) uit.push('Mooi weer voor een wandeling (met je geomon)!')
  return uit
}
export const tip = (st, nu) => tips(st, nu)[0] || ''

// ---- de verwachting (v3) ----
const DAG_EMOJI = { Zonnig: '☀️', 'Half bewolkt': '⛅', Bewolkt: '☁️', Mist: '🌫️', Motregen: '🌦️', Buien: '🌦️', Regen: '🌧️',
  Sneeuw: '❄️', 'Hard waaien': '💨', Storm: '🌪️' }
export function dagBeeld(d) {
  const tekst = d && DAG_EMOJI[d.soort] ? d.soort : 'Droog'
  return { emoji: DAG_EMOJI[tekst] || '⛅', tekst }
}
const DAGEN_NL = ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'], DAGEN_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const datumVan = nu => { const d = new Date(nu); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
export function dagNaam(datum, vandaag, en = false) {
  const a = Date.UTC(...datum.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0)))
  const b = Date.UTC(...vandaag.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0)))
  const verschil = Math.round((a - b) / 86400000)
  if (verschil === 0) return 'Vandaag'
  if (verschil === 1) return 'Morgen'
  if (verschil === 2) return 'Overmorgen'
  const d = new Date(a)
  return (en ? DAGEN_EN : DAGEN_NL)[d.getUTCDay()] + ' ' + d.getUTCDate()
}
const getal = v => (typeof v === 'number' && Number.isFinite(v) ? v : null)
export function komendeDagen(st, nu = Date.now()) {
  const vandaag = datumVan(nu)
  return (st && Array.isArray(st.dagen) ? st.dagen : [])
    .filter(d => d && typeof d.datum === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.datum) && d.datum >= vandaag && getal(d.min) != null && getal(d.max) != null)
    .slice(0, 3)
}

// tips voor een dag uit de verwachting: eerst veiligheid, dan neerslag, dan wat je aantrekt, dan de leuke
export function dagTips(d) {
  if (!d) return []
  const uit = [], soort = dagBeeld(d).tekst
  const regen = getal(d.regen) || 0, sneeuw = getal(d.sneeuw) || 0, min = getal(d.min), max = getal(d.max)
  const wind = beaufort(d.wind), stoot = beaufort(d.stoot)
  const nat = regen >= 0.3, droog = regen < 0.3 && sneeuw < 0.5
  if (soort === 'Storm' || (stoot != null && stoot >= 10)) uit.push('Storm verwacht: blijf liever binnen en pas op voor vallende takken.')
  else if (wind != null && wind >= 6 || stoot != null && stoot >= 8) uit.push('Harde wind verwacht: zet losse spullen in de tuin vast.')
  if (sneeuw >= 0.5 && min != null && min <= 0) uit.push('Kans op gladheid: loop en fiets rustig.')
  else if (sneeuw >= 0.5) uit.push('Sneeuw! Trek schoenen met een goed profiel aan.')
  else if (min != null && min <= 0) uit.push('Nachtvorst: krab je autoruiten en pas op voor gladde plekken.')
  if ((getal(d.mist) || 0) >= 3) uit.push('Kans op mist: doe je fietslicht aan en rij rustig.')
  if (nat) uit.push(stoot != null && stoot >= 6 ? 'Regenjas mee, een paraplu waait om.' : 'Paraplu mee!')
  if (max != null) {
    if (max <= 3) uit.push('Winterjas, muts en handschoenen aan.')
    else if (max <= 10) uit.push('Trek een dikke jas aan.')
    else if (max <= 16) uit.push('Een trui of een dun jasje is genoeg.')
    else if (max <= 21) uit.push('T-shirt aan, neem een vest mee.')
    else if (droog) uit.push('Korte broek en zomerkleren!')
    else uit.push('Zomerkleren, maar neem iets tegen de regen mee.')
    if (max >= 28) uit.push('Het is heet: drink genoeg water en zoek de schaduw.')
    if (soort === 'Zonnig' && max >= 18) uit.push('Zonnebrand op!')
    if (droog && max >= 15 && max < 28 && (wind == null || wind <= 5)) uit.push('Mooi weer voor een wandeling (met je geomon)!')
    else if (droog && max > 3 && (wind == null || wind <= 5) && uit.length < 2) uit.push('Een droge dag: fijn om naar buiten te gaan.')
  }
  return uit
}

// de kleur van een vak bij het weer (verloop van boven naar beneden)
const PALET = { Zonnig: ['#3b82f6', '#8b3fd1'], 'Half bewolkt': ['#4f7fd6', '#7c4dc4'], Bewolkt: ['#5b6b8c', '#4a3470'],
  Mist: ['#7d8597', '#4b4060'], Motregen: ['#4d6585', '#3b2a5c'], Buien: ['#3f5d8a', '#3b2a5c'], Regen: ['#34507a', '#2a1d4a'],
  Sneeuw: ['#8fb3d9', '#6a5aa8'], 'Hard waaien': ['#4b6f8f', '#3b2a5c'], Storm: ['#2c3e50', '#1a0a2e'], Droog: ['#4a8fe0', '#8b3fd1'] }

const goedStation = s => s && typeof s.id === 'string' && typeof s.lat === 'number' && typeof s.lon === 'number'
export function maakWeerOphaler(geefPas, { fetch: f = globalThis.fetch, ms = 15000 } = {}) {
  return async () => {
    let pas = null
    try { pas = await geefPas() } catch (e) {}
    if (!pas) return { fout: 'niet ingelogd' }
    const c = typeof AbortController === 'function' ? new AbortController() : null
    const klok = c ? setTimeout(() => c.abort(), ms) : null
    try {
      const r = await f(FUNCTIE_URL, {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: c ? c.signal : undefined,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + pas, apikey: ANON_KEY }, body: '{}',
      })
      let d = null
      try { d = await r.json() } catch (e) {}
      if (r.ok && d && d.ok && Array.isArray(d.stations)) return { stations: d.stations.filter(goedStation).slice(0, 120), tijd: Number(d.tijd) || Date.now(), oud: !!d.oud }
      return { fout: d && d.reden === 'geen sleutel' ? 'geen sleutel' : 'niet bereikbaar' }
    } catch (e) { return { fout: 'niet bereikbaar' } } finally { if (klok) clearTimeout(klok) }
  }
}

function zetStijl() {
  if (document.getElementById('weer-css')) return
  const s = document.createElement('style'); s.id = 'weer-css'
  s.textContent = `.weer{position:relative;display:flex;flex-direction:column;width:100%;height:100%;box-sizing:border-box;padding:10px 12px;gap:4px;color:#fff;border-radius:inherit;overflow:hidden}
.weer.dag{background:linear-gradient(160deg,#4a8fe0,#8b3fd1)}.weer.nacht{background:linear-gradient(160deg,#2a1450,#1a0a2e)}.weer.nat{background:linear-gradient(160deg,#55607a,#3b2a5c)}
.weer-boven{display:flex;align-items:center;gap:10px;min-height:0}
.weer-emoji{font-size:46px;line-height:1;filter:drop-shadow(0 2px 4px #0005)}
.weer-temp{font-size:40px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}
.weer-wat{display:flex;flex-direction:column;min-width:0}.weer-plaats{font-weight:800;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.weer-soort{font-size:13px;opacity:.9}
.weer-regels{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13px;opacity:.95}
.weer-tip{font-weight:800;font-size:13px;line-height:1.25;color:#fde68a}
.weer-voet{margin-top:auto;display:flex;align-items:center;justify-content:space-between;font-size:11px;opacity:.8;gap:6px}
.weer-knopje{border:0;background:#ffffff26;color:#fff;border-radius:10px;padding:5px 9px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
.weer-midden{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:100%;text-align:center}
.weer-knop{padding:9px 14px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;cursor:pointer;min-height:40px}
.weer-knop.licht{background:#ffffff26}
.weer-klein{font-size:12px;opacity:.85;max-width:300px}
.weer-lijst{display:flex;flex-direction:column;gap:4px;overflow:auto;width:100%;max-height:100%}
.weer-lijst button{text-align:left;border:0;border-radius:10px;background:#ffffff1f;color:#fff;font:inherit;padding:8px 10px;cursor:pointer;display:flex;justify-content:space-between}
.weer-lijst button span{opacity:.8}`
  document.head.append(s)
}

const komma = x => String(Math.round(x * 10) / 10).replace('.', (globalThis.T && globalThis.T('Weer') === 'Weather') ? '.' : ',')
function leesJson(storage, k) { try { return JSON.parse(storage?.getItem(k) || 'null') } catch (e) { return null } }
function schrijf(storage, k, v) { try { storage?.setItem(k, JSON.stringify(v)) } catch (e) {} }

// ---- v4: het scherm met de komende dagen ----
function zetPaneelStijl() {
  if (document.getElementById('weer-paneel-css')) return
  const s = document.createElement('style'); s.id = 'weer-paneel-css'
  s.textContent = `.wv{position:fixed;inset:0;z-index:2147482000;background:rgba(10,4,20,.72);backdrop-filter:blur(6px);display:flex;justify-content:center;align-items:flex-end;animation:wv-in .18s ease-out}
@keyframes wv-in{from{opacity:0}to{opacity:1}}
.wv-blad{width:100%;max-width:520px;max-height:100%;overflow:auto;box-sizing:border-box;background:#1a0a2e;color:#fff;border-radius:22px 22px 0 0;padding:14px 14px max(16px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;box-shadow:0 -10px 40px #0008}
@media (min-height:700px) and (min-width:560px){.wv{align-items:center}.wv-blad{border-radius:22px}}
.wv-kop{display:flex;align-items:center;gap:8px}.wv-kop h2{flex:1;margin:0;font-size:18px;line-height:1.2}.wv-kop small{display:block;font-size:13px;font-weight:600;color:#c084fc}
.wv-x{width:40px;height:40px;border:0;border-radius:50%;background:#ffffff1f;color:#fff;font-size:18px;cursor:pointer}
.wv-dag{position:relative;border:0;border-radius:18px;color:#fff;text-align:left;font:inherit;cursor:pointer;padding:14px;display:flex;flex-direction:column;gap:6px;overflow:hidden;box-shadow:0 4px 16px #0006;min-width:0}
.wv-dag::after{content:'';position:absolute;inset:0;background:radial-gradient(circle at 85% 0%,#ffffff2e,transparent 55%);pointer-events:none}
.wv-dag:active{transform:scale(.98)}
.wv-naam{font-weight:900;font-size:15px;letter-spacing:.2px}.wv-soort{font-size:14px;opacity:.95}
.wv-groot{display:flex;align-items:center;gap:12px}.wv-groot .wv-emoji{font-size:64px;line-height:1;filter:drop-shadow(0 3px 6px #0006)}
.wv-temp{font-size:42px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}.wv-temp span{font-size:22px;opacity:.75;font-weight:800;margin-left:6px}
.wv-feiten{display:flex;flex-wrap:wrap;gap:6px}.wv-feit{background:#00000033;border-radius:999px;padding:4px 9px;font-size:13px;font-weight:700;white-space:nowrap}
.wv-tip{background:#fde68a;color:#3b2a00;border-radius:12px;padding:7px 10px;font-weight:800;font-size:13px;line-height:1.3}
.wv-twee{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.wv-twee .wv-dag{padding:12px}.wv-twee .wv-emoji{font-size:40px;line-height:1.1}.wv-twee .wv-temp{font-size:26px}.wv-twee .wv-temp span{font-size:16px}
.wv-twee .wv-tip{font-size:12px;padding:6px 8px}
.wv-detail{display:grid;grid-template-columns:1fr 1fr;gap:8px}.wv-vak{background:#00000033;border-radius:12px;padding:8px 10px}.wv-vak small{display:block;font-size:12px;opacity:.8}.wv-vak b{font-size:17px}
.wv-uitleg{font-size:12px;opacity:.75;line-height:1.4;margin:2px 2px 0}
.wv-terug{align-self:stretch;min-height:44px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:15px;cursor:pointer}`
  document.head.append(s)
}

export function openVerwachting(st, { T = globalThis.T || vul, nu = () => Date.now() } = {}) {
  const dagen = komendeDagen(st, nu())
  if (!dagen.length || typeof document === 'undefined') return null
  zetPaneelStijl()
  const tt = (s, w) => { try { return T(s, w) } catch (e) { return vul(s, w) } }
  const en = tt('Weer') === 'Weather'
  const nr = x => String(Math.round(x * 10) / 10).replace('.', en ? '.' : ',')
  const el = (tag, klas, tekst) => { const e = document.createElement(tag); if (klas) e.className = klas; if (tekst != null) e.textContent = tekst; return e }
  const vandaag = datumVan(nu())
  const naamVan = d => { const n = dagNaam(d.datum, vandaag, en); return /\d/.test(n) ? n : tt(n) }
  const laag = el('div', 'wv'); laag.setAttribute('role', 'dialog'); laag.setAttribute('aria-modal', 'true')
  const blad = el('div', 'wv-blad'); laag.append(blad)
  const sluit = () => { laag.remove(); document.removeEventListener('keydown', toets) }
  const toets = e => { if (e.key === 'Escape') sluit() }
  document.addEventListener('keydown', toets)
  laag.addEventListener('click', e => { if (e.target === laag) sluit() })
  const neerslag = d => (getal(d.sneeuw) || 0) >= 0.5 ? '❄️ ' + tt('{mm} mm sneeuw', { mm: nr(d.sneeuw) })
    : (getal(d.regen) || 0) >= 0.1 ? '💧 ' + tt('{mm} mm', { mm: nr(d.regen) }) : '🌂 ' + tt('Droog')
  const kleur = (vak, d) => { const [a, b] = PALET[dagBeeld(d).tekst] || PALET.Droog; vak.style.background = `linear-gradient(160deg,${a},${b})` }
  const temp = (d, klas = 'wv-temp') => { const t = el('div', klas, Math.round(d.max) + '°'); t.append(el('span', '', Math.round(d.min) + '°')); return t }

  function kop(titel, onder) {
    const k = el('div', 'wv-kop'), h = el('h2', '', titel)
    if (onder) h.append(el('small', '', onder))
    const x = el('button', 'wv-x', '✕'); x.type = 'button'; x.title = x.ariaLabel = tt('Sluiten'); x.onclick = sluit
    k.append(h, x); return k
  }
  function dagVak(d, groot) {
    const b = dagBeeld(d), vak = el('button', 'wv-dag'); vak.type = 'button'; vak.dataset.datum = d.datum; kleur(vak, d)
    vak.onclick = () => toonDag(d)
    const tips = dagTips(d).slice(0, groot ? 2 : 1)
    if (groot) {
      const rij = el('div', 'wv-groot'), wat = el('div', '')
      wat.append(el('div', 'wv-naam', naamVan(d)), temp(d), el('div', 'wv-soort', tt(b.tekst)))
      rij.append(el('div', 'wv-emoji', b.emoji), wat)
      const feiten = el('div', 'wv-feiten')
      feiten.append(el('span', 'wv-feit', neerslag(d)))
      if (beaufort(d.wind) != null) feiten.append(el('span', 'wv-feit', '💨 ' + tt('{bft} Bft', { bft: beaufort(d.wind) })))
      if (getal(d.wolken) != null) feiten.append(el('span', 'wv-feit', '☁️ ' + Math.round(d.wolken) + '%'))
      vak.append(rij, feiten)
    } else {
      vak.append(el('div', 'wv-naam', naamVan(d)), el('div', 'wv-emoji', b.emoji), temp(d), el('div', 'wv-soort', tt(b.tekst)))
      const feiten = el('div', 'wv-feiten'); feiten.append(el('span', 'wv-feit', neerslag(d))); vak.append(feiten)
    }
    for (const x of tips) vak.append(el('div', 'wv-tip', tt(x)))
    return vak
  }
  function uitleg() { return el('p', 'wv-uitleg', tt('De verwachting komt van het weermodel HARMONIE-AROME van het KNMI en kijkt ongeveer 2,5 dag vooruit. Hij wordt vier keer per dag nieuw berekend, voor de plek van het weerstation.') + ' ' + tt('Verwachting: KNMI')) }
  function overzicht() {
    blad.replaceChildren(kop(tt('Weerverwachting'), st.naam), dagVak(dagen[0], true))
    if (dagen.length > 1) { const twee = el('div', 'wv-twee'); for (const d of dagen.slice(1, 3)) twee.append(dagVak(d, false)); blad.append(twee) }
    blad.append(el('p', 'wv-uitleg', tt('Tik op een dag voor meer.')), uitleg())
    blad.dataset.scherm = 'overzicht'
  }
  function toonDag(d) {
    const b = dagBeeld(d), vak = el('div', 'wv-dag'); vak.style.cursor = 'default'; kleur(vak, d)
    const rij = el('div', 'wv-groot'), wat = el('div', '')
    wat.append(el('div', 'wv-naam', naamVan(d)), temp(d), el('div', 'wv-soort', tt(b.tekst)))
    rij.append(el('div', 'wv-emoji', b.emoji), wat)
    const det = el('div', 'wv-detail')
    const regel = (naam, waarde) => { const v = el('div', 'wv-vak'); v.append(el('small', '', tt(naam)), el('b', '', waarde)); det.append(v) }
    regel('Hoogste', Math.round(d.max) + '°'); regel('Laagste', Math.round(d.min) + '°')
    regel('Neerslag', (getal(d.sneeuw) || 0) >= 0.5 ? tt('{mm} mm sneeuw', { mm: nr(d.sneeuw) }) : (getal(d.regen) || 0) >= 0.1 ? tt('{mm} mm', { mm: nr(d.regen) }) : tt('Droog'))
    if (getal(d.wind) != null) regel('Wind', tt('{bft} Bft', { bft: beaufort(d.wind) }) + ' · ' + tt('{n} km/u', { n: Math.round(d.wind * 3.6) }))
    if (getal(d.stoot) != null) regel('Windstoten', tt('{bft} Bft', { bft: beaufort(d.stoot) }) + ' · ' + tt('{n} km/u', { n: Math.round(d.stoot * 3.6) }))
    if (getal(d.wolken) != null) regel('Bewolking', Math.round(d.wolken) + '%')
    regel('Mist', getal(d.mist) ? tt('{n} uur', { n: Math.round(d.mist) }) : tt('Geen'))
    vak.append(rij, det)
    for (const x of dagTips(d)) vak.append(el('div', 'wv-tip', tt(x)))
    const terug = el('button', 'wv-terug', tt('Terug')); terug.type = 'button'; terug.onclick = overzicht
    blad.replaceChildren(kop(naamVan(d), st.naam), vak, uitleg(), terug)
    blad.dataset.scherm = 'dag'
  }
  overzicht()
  document.body.append(laag)
  return { sluit, laag }
}

export function tekenWeerWidget(c, {
  supabase = null, uid = '', T = globalThis.T || vul, storage = globalThis.localStorage, ophalen = null,
  plek = (globalThis.navigator && navigator.geolocation) || null, nu = () => Date.now(),
} = {}) {
  zetStijl()
  const tt = (s, w) => { try { return T(s, w) } catch (e) { return vul(s, w) } }
  const en = tt('Weer') === 'Weather'
  const SLEUTEL = 'fibro_weer_' + (uid || 'lokaal'), DATA = 'fibro_weerdata'
  const haal = ophalen || maakWeerOphaler(async () => {
    const { data } = await supabase.auth.getSession(); return data && data.session ? data.session.access_token : null
  })
  let keuze = leesJson(storage, SLEUTEL)
  let data = leesJson(storage, DATA)
  if (!data || !Array.isArray(data.stations)) data = null
  let fout = '', bezig = false, scherm = 'weer'
  const doos = document.createElement('div'); doos.className = 'weer dag'
  doos.addEventListener('click', e => { if (e.target.closest('button')) e.stopPropagation() })
  c.replaceChildren(doos)
  const knop = (tekst, fn, klas = 'weer-knop') => {
    const b = document.createElement('button'); b.type = 'button'; b.className = klas; b.textContent = tekst
    b.onclick = e => { e.stopPropagation(); fn() }
    return b
  }
  const div = (klas, tekst) => { const d = document.createElement('div'); d.className = klas; if (tekst != null) d.textContent = tekst; return d }
  const station = () => (data && keuze ? data.stations.find(s => s.id === keuze.station) : null)

  async function vernieuw(moet = false) {
    if (bezig) return
    if (!moet && data && nu() - data.tijd < VERS_MS) return teken()
    bezig = true; teken()
    const r = await haal()
    bezig = false
    if (r && r.stations && r.stations.length) { data = { tijd: r.tijd, stations: r.stations }; fout = ''; schrijf(storage, DATA, data) }
    else fout = r && r.fout === 'geen sleutel' ? 'Het weer staat nog niet aan.' : 'Het weer is nu niet op te halen. Probeer het later nog eens.'
    teken()
  }
  function kies(st) {
    keuze = { station: st.id, naam: st.naam }; schrijf(storage, SLEUTEL, keuze); scherm = 'weer'; teken()
  }
  function bijMij() {
    if (!plek) { fout = 'Locatie lukt niet. Kies een plaats.'; return teken() }
    scherm = 'zoek'; teken()
    plek.getCurrentPosition(async p => {
      if (!data) await vernieuw(true)
      const st = data && dichtstbij(data.stations, p.coords.latitude, p.coords.longitude)
      if (st) { fout = ''; kies(st) } else { scherm = 'weer'; teken() }
    }, () => { scherm = 'weer'; fout = 'Locatie lukt niet. Kies een plaats.'; teken() }, { maximumAge: 30 * 60000, timeout: 15000, enableHighAccuracy: false })
  }

  function teken() {
    doos.replaceChildren()
    const st = station()
    const nat = st && ['Regen', 'Buien', 'Motregen', 'Onweer', 'Bewolkt', 'Mist', 'Hagel', 'IJzel'].includes(weerBeeld(st).tekst)
    doos.className = 'weer ' + (nat ? 'nat' : isDag(new Date(nu())) ? 'dag' : 'nacht')
    if (scherm === 'zoek') { doos.append(div('weer-midden', tt('Locatie zoeken…'))); return }
    if (scherm === 'lijst') {
      const lijst = div('weer-lijst')
      const stations = (data ? data.stations : []).filter(s => s.t != null).sort((a, b) => a.naam.localeCompare(b.naam))
      for (const s of stations) {
        const b = knop('', () => kies(s), '')
        const n = document.createElement('b'); n.textContent = s.naam
        const t = document.createElement('span'); t.textContent = Math.round(s.t) + '°'
        b.append(n, t); lijst.append(b)
      }
      lijst.append(knop(tt('Terug'), () => { scherm = 'weer'; teken() }, 'weer-knop licht'))
      doos.append(lijst); return
    }
    if (!st) {
      const m = div('weer-midden')
      m.append(div('weer-emoji', '⛅'))
      if (bezig) m.append(div('weer-klein', tt('Weer ophalen…')))
      else if (fout && !data) m.append(div('weer-klein', tt(fout)))
      else {
        m.append(knop(tt('📍 Weer bij mij'), bijMij))
        if (data) m.append(knop(tt('Kies een plaats'), () => { scherm = 'lijst'; teken() }, 'weer-knop licht'))
        m.append(div('weer-klein', fout ? tt(fout) : tt('Je locatie blijft op dit toestel. We onthouden alleen het weerstation.')))
      }
      doos.append(m); return
    }
    const beeld = weerBeeld(st, new Date(nu()))
    const boven = div('weer-boven')
    const wat = div('weer-wat')
    wat.append(div('weer-plaats', st.naam), div('weer-soort', tt(beeld.tekst)))
    boven.append(div('weer-emoji', beeld.emoji), div('weer-temp', Math.round(st.t) + '°'), wat)
    const regels = div('weer-regels')
    const bft = beaufort(st.wind)
    if (bft != null) regels.append(div('', bft === 0 ? tt('Windstil') : tt('Wind {bft} Bft {richting}', { bft, richting: windRichting(st.richting, en) })))
    if (st.regen != null) regels.append(div('', st.regen > 0 ? tt('Regen {mm} mm/u', { mm: String(st.regen).replace('.', en ? '.' : ',') }) : tt('Droog')))
    const voelt = voeltAls(st.t, st.wind)
    if (voelt != null && voelt !== Math.round(st.t)) regels.append(div('', tt('Voelt als {t}°', { t: voelt })))
    else if (st.vocht != null) regels.append(div('', tt('Vocht {rh}%', { rh: Math.round(st.vocht) })))
    const tp = tips(st, new Date(nu())).slice(0, 2)
    const voet = div('weer-voet')
    const meet = st.tijd ? new Date(st.tijd) : new Date(data.tijd)
    const tijd = String(meet.getHours()).padStart(2, '0') + ':' + String(meet.getMinutes()).padStart(2, '0')
    const knoppen = div(''); knoppen.style.cssText = 'display:flex;gap:4px'
    if (komendeDagen(st, nu()).length) { const kd = knop('📅', () => openVerwachting(st, { T, nu }), 'weer-knopje'); kd.dataset.knop = 'dagen'; kd.title = kd.ariaLabel = tt('Komende dagen'); knoppen.append(kd) }
    knoppen.append(knop('📍 ' + tt('Andere plaats'), () => { scherm = 'lijst'; teken() }, 'weer-knopje'))
    voet.append(div('', tt('Bron: KNMI · {tijd}', { tijd })), knoppen)
    doos.append(boven, regels)
    for (const x of tp) doos.append(div('weer-tip', tt(x)))
    doos.append(voet)
  }

  teken()
  vernieuw()
  // blijft Home open staan, dan elke 10 minuten nieuw (en stoppen zodra de widget weg is)
  const klok = setInterval(() => {
    if (!doos.isConnected) return clearInterval(klok)
    if (!globalThis.document || document.visibilityState !== 'hidden') vernieuw()
  }, VERS_MS)
  return {
    vernieuw: () => vernieuw(true),
    station: () => station(),
    get scherm() { return scherm },
  }
}
