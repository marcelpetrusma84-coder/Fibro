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
//   openVerwachting(station, { T, nu, zonkracht }) -> het scherm met de komende dagen (sluit met ✕, Terug of Escape)
//   regenKomend(radar, nu) -> { tekst, waarden, nat, minuten, max } of null  (de regenradar, 2 uur vooruit)
//   zonkrachtVan(dag, zonkracht) -> getal of null, uvWoord(getal) -> 'laag' | 'matig' | 'hoog' | 'zeer hoog' | 'extreem'
//   actueleWaarschuwingen(station, nu), waarschuwingenOp(station, datum)
//   urenKomend(station, nu) -> [{ t, temp, regen }] de komende 24 uur (uit station.uren), of []
//
// v5 (12 dec 2026, Marcel: "ik wil de informatie van 1, 2, 3 toevoegen"): de weerwaarschuwingen van het KNMI (code
// geel, oranje, rood, en "mogelijk gevaarlijk weer"), de zonkracht per dag en de regenradar voor de komende 2 uur.
// Op de widget: een gekleurde balk bij een waarschuwing en "☔ Regen over 20 min". In het scherm 📅: de waarschuwingen
// bovenaan (tik voor uitleg en advies), "Regen komende 2 uur" met een staafjesgrafiek, en per dag de zonkracht (met een
// tip bij matige of hoge zonkracht). Alles komt van de server mee (station.waarschuwingen, station.radar, zonkracht).
// Met alleen een waarschuwing of radar (zonder verwachting) staat de knop 📅 er ook.
// v6 (12 dec 2026, Marcel: "het weer kunnen swipen van vandaag, morgen en overmorgen; alleen de belangrijkste berichten
// op de dag zelf zoals code rood, oranje, geel of zonkracht, als dat er niet is dan pas handige tips; de regen komende
// 2 uur eronder"): het scherm 📅 is een veegbare rij kaarten (één per dag, met stipjes eronder); per kaart eerst de
// waarschuwingen van die dag, dan de zonkracht, anders één tip; daaronder de regen van de komende 2 uur en een korte
// bronregel. De lange uitleg, alle tips en de uitleg en het advies bij een waarschuwing staan bij een tik op de dag.
// v7 (12 dec 2026, Marcel: "als er geen regen is, kan de kaart dan vervangen worden door een andere grafiek die
// interessant is voor de dag, zodat er altijd een relevante grafiek staat"): blijft het de komende 2 uur droog (of is
// er geen radar), dan staat er "Temperatuur komende 24 uur": een lijn met het warmste en koudste moment en, als het
// later gaat regenen, blauwe staafjes per uur (uit het weermodel van het KNMI, station.uren).
// v8 (12 dec 2026, Marcel: "als het heel zonnig is een grafiek met de zonkracht, of dat je door grafieken kunt swipen"):
// de grafieken zijn veegbaar (net als de dagen): regen komende 2 uur, temperatuur komende 24 uur en zonkracht komende
// dagen (staafjes per dag met de kleur van het niveau). De belangrijkste staat vooraan: regen op komst eerst, anders bij
// zonkracht 3 of meer (bij het weer van vandaag) de zonkracht, anders de temperatuur. Volgorde: grafiekVolgorde().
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
  'Weerverwachting': 'Weather forecast', 'Bron: KNMI': 'Source: KNMI', 'Sluiten': 'Close', 'Tik op een dag voor meer.': 'Tap a day for more.',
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
  'Regen komende 2 uur': 'Rain next 2 hours', 'Droog de komende 2 uur': 'Dry for the next 2 hours', 'Het begint zo te regenen': 'Rain is starting soon',
  'Over {n} minuten begint het te regenen': 'Rain starts in {n} minutes', 'Het regent nu, over {n} minuten droog': 'Raining now, dry in {n} minutes',
  'Het blijft de komende 2 uur regenen': 'Rain for the next 2 hours', 'Regen over {n} min': 'Rain in {n} min', 'Droog over {n} min': 'Dry in {n} min', 'Het regent': 'Raining',
  'nu': 'now', 'Lichte regen': 'Light rain', 'Matige regen': 'Moderate rain', 'Zware regen': 'Heavy rain', 'Radar: KNMI': 'Radar: KNMI',
  'Zonkracht {n}': 'UV index {n}', 'laag': 'low', 'matig': 'moderate', 'hoog': 'high', 'zeer hoog': 'very high', 'extreem': 'extreme', 'Zonkracht': 'UV index',
  'Hoge zonkracht: smeer je in en zoek rond het middaguur de schaduw.': 'High UV index: put on sunscreen and find shade around midday.',
  'Zonkracht matig: smeer je in als je lang buiten bent.': 'Moderate UV index: put on sunscreen if you are outside for a long time.',
  'Code geel': 'Code yellow', 'Code oranje': 'Code orange', 'Code rood': 'Code red', 'Mogelijk gevaarlijk weer': 'Possibly dangerous weather',
  'Waarschuwingen: KNMI': 'Warnings: KNMI', 'van {van} tot {tot}': 'from {van} to {tot}', 'tot {tot}': 'until {tot}', 'Advies': 'Advice',
  'Temperatuur komende 24 uur': 'Temperature next 24 hours', 'Warmst om {tijd}: {t}°': 'Warmest at {tijd}: {t}°', 'koudst om {tijd}: {t}°': 'coldest at {tijd}: {t}°',
  'regen rond {tijd}': 'rain around {tijd}', 'droog': 'dry', 'Zonkracht komende dagen': 'UV index coming days',
  'Vandaag zonkracht {n} ({woord})': 'Today UV index {n} ({woord})', 'hoogste: {dag} {n}': 'highest: {dag} {n}', 'Zonkracht: KNMI': 'UV index: KNMI',
  'Kijk voor de laatste stand altijd op knmi.nl.': 'Always check knmi.nl for the latest information.',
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
export function dagTips(d, { uv = null } = {}) {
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
  if (uv != null && uv >= 5) uit.push('Hoge zonkracht: smeer je in en zoek rond het middaguur de schaduw.')
  if (max != null) {
    if (max <= 3) uit.push('Winterjas, muts en handschoenen aan.')
    else if (max <= 10) uit.push('Trek een dikke jas aan.')
    else if (max <= 16) uit.push('Een trui of een dun jasje is genoeg.')
    else if (max <= 21) uit.push('T-shirt aan, neem een vest mee.')
    else if (droog) uit.push('Korte broek en zomerkleren!')
    else uit.push('Zomerkleren, maar neem iets tegen de regen mee.')
    if (max >= 28) uit.push('Het is heet: drink genoeg water en zoek de schaduw.')
    if (uv == null && soort === 'Zonnig' && max >= 18) uit.push('Zonnebrand op!')
    else if (uv != null && uv >= 3 && uv < 5) uit.push('Zonkracht matig: smeer je in als je lang buiten bent.')
    if (droog && max >= 15 && max < 28 && (wind == null || wind <= 5)) uit.push('Mooi weer voor een wandeling (met je geomon)!')
    else if (droog && max > 3 && (wind == null || wind <= 5) && uit.length < 2) uit.push('Een droge dag: fijn om naar buiten te gaan.')
  }
  return uit
}

// de kleur van een vak bij het weer (verloop van boven naar beneden)
const PALET = { Zonnig: ['#3b82f6', '#8b3fd1'], 'Half bewolkt': ['#4f7fd6', '#7c4dc4'], Bewolkt: ['#5b6b8c', '#4a3470'],
  Mist: ['#7d8597', '#4b4060'], Motregen: ['#4d6585', '#3b2a5c'], Buien: ['#3f5d8a', '#3b2a5c'], Regen: ['#34507a', '#2a1d4a'],
  Sneeuw: ['#8fb3d9', '#6a5aa8'], 'Hard waaien': ['#4b6f8f', '#3b2a5c'], Storm: ['#2c3e50', '#1a0a2e'], Droog: ['#4a8fe0', '#8b3fd1'] }

// ---- v5: regenradar, zonkracht, waarschuwingen ----
export function regenKomend(radar, nu = Date.now()) {
  if (!radar || !Array.isArray(radar.mm) || !radar.start) return null
  const start = Date.parse(radar.start), stap = (getal(radar.stap) || 5) * 60000
  if (!Number.isFinite(start)) return null
  const waarden = radar.mm.map((v, i) => ({ t: start + i * stap, mm: getal(v) })).filter(x => x.t >= nu - stap / 2 && x.mm != null)
  if (waarden.length < 6) return null                                  // te oud
  const nat = v => v.mm >= 0.1, min = x => Math.max(0, Math.round((x.t - nu) / 60000 / 5) * 5)
  const max = Math.max(...waarden.map(x => x.mm))
  if (nat(waarden[0])) {
    const droog = waarden.find(x => !nat(x))
    return droog ? { tekst: 'Het regent nu, over {n} minuten droog', kort: 'Droog over {n} min', minuten: min(droog), nat: true, max, waarden }
      : { tekst: 'Het blijft de komende 2 uur regenen', kort: 'Het regent', minuten: null, nat: true, max, waarden }
  }
  const eerst = waarden.find(nat)
  if (!eerst) return { tekst: 'Droog de komende 2 uur', kort: null, minuten: null, nat: false, max, waarden }
  const n = min(eerst)
  return n <= 5 ? { tekst: 'Het begint zo te regenen', kort: 'Regen over {n} min', minuten: 5, nat: false, max, waarden }
    : { tekst: 'Over {n} minuten begint het te regenen', kort: 'Regen over {n} min', minuten: n, nat: false, max, waarden }
}
export function zonkrachtVan(d, zonkracht) {
  const z = d && Array.isArray(zonkracht) ? zonkracht.find(x => x && x.datum === d.datum) : null
  if (!z) return null
  const v = (getal(d.wolken) != null && d.wolken >= 60) ? getal(z.bewolkt) : getal(z.zonnig)
  return v == null ? getal(z.zonnig) ?? getal(z.bewolkt) : v
}
export const uvWoord = v => (v == null ? '' : v < 3 ? 'laag' : v < 5 ? 'matig' : v < 7 ? 'hoog' : v < 9 ? 'zeer hoog' : 'extreem')
const KLEUR_CODE = { geel: ['#facc15', '#3b2a00'], oranje: ['#fb923c', '#2a1300'], rood: ['#ef4444', '#ffffff'] }
const goedeWaarschuwing = w => w && KLEUR_CODE[w.kleur] && typeof w.tot === 'string'
export function actueleWaarschuwingen(st, nu = Date.now()) {
  return (st && Array.isArray(st.waarschuwingen) ? st.waarschuwingen : []).filter(w => goedeWaarschuwing(w) && Date.parse(w.tot) > nu)
}
export function waarschuwingenOp(st, datum) {
  const [j, m, d] = String(datum).split('-').map(Number)
  const van = new Date(j, m - 1, d).getTime(), tot = new Date(j, m - 1, d + 1).getTime()
  return actueleWaarschuwingen(st, van).filter(w => Date.parse(w.tot) > van && (!w.van || Date.parse(w.van) < tot))
}
// welke grafieken, de belangrijkste eerst: 'regen' (regen op komst), 'zon' (zonkracht 3 of meer vandaag), 'temp'
export function grafiekVolgorde({ regenNat = false, regen = false, temp = false, zon = false, uvVandaag = null } = {}) {
  const lijst = []
  if (regenNat) lijst.push('regen')
  if (zon && uvVandaag != null && uvVandaag >= 3) lijst.push('zon')
  if (temp) lijst.push('temp')
  if (zon && !lijst.includes('zon')) lijst.push('zon')
  if (regen && !lijst.includes('regen')) lijst.push('regen')
  return lijst
}
export function urenKomend(st, nu = Date.now()) {
  const u = st && st.uren
  if (!u || !Array.isArray(u.t) || !u.start) return []
  const start = Date.parse(u.start), stap = (getal(u.stap) || 60) * 60000
  if (!Number.isFinite(start)) return []
  const uit = u.t.map((temp, i) => ({ t: start + i * stap, temp: getal(temp), regen: getal(Array.isArray(u.r) ? u.r[i] : null) || 0 }))
    .filter(x => x.temp != null && x.t >= nu - stap / 2).slice(0, 25)
  return uit.length >= 12 ? uit : []
}
const codeNaam = w => (w.soort === 'mogelijk' ? 'Mogelijk gevaarlijk weer' : 'Code ' + w.kleur)
const klok = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }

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
      if (r.ok && d && d.ok && Array.isArray(d.stations)) return { stations: d.stations.filter(goedStation).slice(0, 120), tijd: Number(d.tijd) || Date.now(), oud: !!d.oud, zonkracht: Array.isArray(d.zonkracht) ? d.zonkracht.slice(0, 9) : null }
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
.weer-waarsch{border:0;border-radius:10px;padding:4px 8px;font:inherit;font-size:12.5px;font-weight:900;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0}
.weer-radar{font-weight:800;color:#bae6fd}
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
.wv-blad>*{flex-shrink:0}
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
.wv-waarsch{border:0;border-radius:14px;padding:10px 12px;text-align:left;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:3px;box-shadow:0 4px 14px #0005}
.wv-waarsch b{font-size:14px;line-height:1.3}.wv-waarsch small{font-size:12px;opacity:.85;font-weight:700}.wv-waarsch .wv-meer p{margin:6px 0 0;font-size:13px;line-height:1.35}
.wv-klein{font-size:11px;opacity:.75}
.wv-regen{background:linear-gradient(160deg,#1e3a5f,#2a1d4a);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:6px}
.wv-regen-zin{font-weight:800;font-size:15px}
.wv-staafjes{display:flex;align-items:flex-end;gap:2px;height:56px;padding-top:4px}
.wv-staafjes i{flex:1;background:linear-gradient(0deg,#38bdf8,#818cf8);border-radius:3px 3px 1px 1px;min-height:3px}.wv-staafjes i.droog{background:#ffffff26}
.wv-as{position:relative;height:14px;font-size:11px;opacity:.8}.wv-as span{position:absolute;transform:translateX(-50%);white-space:nowrap}.wv-as span:first-child{transform:none}
.wv-baan{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;scrollbar-width:none;margin:0 -2px;padding:2px}
.wv-baan::-webkit-scrollbar{display:none}
.wv-baan .wv-kaart{flex:0 0 100%;scroll-snap-align:center;scroll-snap-stop:always}
.wv-stippen{display:flex;justify-content:center;gap:8px;margin-top:-2px}
.wv-stip{width:9px;height:9px;padding:0;border:0;border-radius:50%;background:#ffffff40;cursor:pointer}.wv-stip.aan{background:#c084fc;width:22px;border-radius:5px}
.wv-code{border-radius:12px;padding:7px 10px;display:flex;flex-direction:column;gap:1px}.wv-code b{font-size:13px;line-height:1.3}.wv-code small{font-size:12px;font-weight:700;opacity:.85}
.wv-grafieken{display:flex;flex-direction:column;gap:8px}
.wv-gbaan .wv-gkaart{flex:0 0 100%;scroll-snap-align:center;scroll-snap-stop:always;box-sizing:border-box}
.wv-zon{background:linear-gradient(160deg,#7c4a12,#3b2a5c)}
.wv-uv{display:flex;align-items:flex-end;gap:6px;height:92px}
.wv-uv-dag{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:3px;min-width:0}
.wv-uv-dag i{width:70%;border-radius:5px 5px 2px 2px;min-height:6px;max-height:62px}.wv-uv-dag b{font-size:12px}.wv-uv-dag span{font-size:11px;opacity:.8;white-space:nowrap}
.wv-temp24{background:linear-gradient(160deg,#4a2a6e,#2a1d4a)}
.wv-lijn{width:100%;height:92px;display:block}
.wv-terug{align-self:stretch;min-height:44px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:15px;cursor:pointer}`
  document.head.append(s)
}

export const heeftVerwachting = (st, nu = Date.now()) => !!(komendeDagen(st, nu).length || actueleWaarschuwingen(st, nu).length || regenKomend(st && st.radar, nu) || urenKomend(st, nu).length)
export function openVerwachting(st, { T = globalThis.T || vul, nu = () => Date.now(), zonkracht = null } = {}) {
  const dagen = komendeDagen(st, nu())
  if (!heeftVerwachting(st, nu()) || typeof document === 'undefined') return null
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
  // v6: de belangrijkste berichten op een dag: eerst code rood/oranje/geel (en mogelijk gevaarlijk weer), dan de
  // zonkracht (matig of hoger); is er niets van, dan pas één handige tip
  function berichten(d, uv) {
    const uit = waarschuwingenOp(st, d.datum).slice(0, 2).map(w => ({ w }))
    if (uv != null && uv >= 3) uit.push({ tip: uv >= 5 ? 'Hoge zonkracht: smeer je in en zoek rond het middaguur de schaduw.' : 'Zonkracht matig: smeer je in als je lang buiten bent.' })
    if (!uit.length) { const t = dagTips(d, { uv })[0]; if (t) uit.push({ tip: t }) }
    return uit
  }
  function waarschuwingRegel(w) {
    const [bg, fg] = KLEUR_CODE[w.kleur], taal = en ? 'en' : 'nl'
    const kopTekst = (w.kop && (w.kop[taal] || w.kop.nl)) || ''
    const r = el('div', 'wv-code'); r.dataset.kleur = w.kleur
    if (w.soort === 'mogelijk') { r.style.border = '2px dashed ' + bg; r.style.color = '#fff' } else { r.style.background = bg; r.style.color = fg }
    r.append(el('b', '', '⚠️ ' + tt(codeNaam(w)) + (kopTekst ? ': ' + kopTekst.replace(/^Code \w+:\s*/i, '') : '')))
    const wanneer = w.van && Date.parse(w.van) > nu() ? tt('van {van} tot {tot}', { van: dagEnKlok(Date.parse(w.van)), tot: dagEnKlok(Date.parse(w.tot)) }) : tt('tot {tot}', { tot: dagEnKlok(Date.parse(w.tot)) })
    r.append(el('small', '', wanneer))
    return r
  }
  function dagKaart(d) {
    const b = dagBeeld(d), vak = el('button', 'wv-dag wv-kaart'); vak.type = 'button'; vak.dataset.datum = d.datum; kleur(vak, d)
    vak.onclick = () => toonDag(d)
    const uv = zonkrachtVan(d, zonkracht)
    const rij = el('div', 'wv-groot'), wat = el('div', '')
    wat.append(el('div', 'wv-naam', naamVan(d)), temp(d), el('div', 'wv-soort', tt(b.tekst)))
    rij.append(el('div', 'wv-emoji', b.emoji), wat)
    const feiten = el('div', 'wv-feiten')
    feiten.append(el('span', 'wv-feit', neerslag(d)))
    if (beaufort(d.wind) != null) feiten.append(el('span', 'wv-feit', '💨 ' + tt('{bft} Bft', { bft: beaufort(d.wind) })))
    if (uv != null) feiten.append(el('span', 'wv-feit', '😎 ' + tt('Zonkracht {n}', { n: Math.round(uv) }) + ' · ' + tt(uvWoord(uv))))
    vak.append(rij, feiten)
    for (const x of berichten(d, uv)) vak.append(x.w ? waarschuwingRegel(x.w) : el('div', 'wv-tip', tt(x.tip)))
    return vak
  }
  // de waarschuwingen: een gekleurd blok per waarschuwing; tik voor de uitleg en het advies
  function waarschuwingBlok(w, open = false) {
    const [bg, fg] = KLEUR_CODE[w.kleur]
    const b = el('button', 'wv-waarsch'); b.type = 'button'; b.dataset.kleur = w.kleur
    b.style.background = w.soort === 'mogelijk' ? 'transparent' : bg; b.style.color = w.soort === 'mogelijk' ? '#fff' : fg
    if (w.soort === 'mogelijk') b.style.border = '2px dashed ' + bg
    const taal = en ? 'en' : 'nl'
    const kopTekst = (w.kop && (w.kop[taal] || w.kop.nl)) || tt(codeNaam(w))
    b.append(el('b', '', '⚠️ ' + tt(codeNaam(w)) + (kopTekst && kopTekst !== tt(codeNaam(w)) ? ': ' + kopTekst.replace(/^Code \w+:\s*/i, '') : '')))
    const wanneer = w.van && Date.parse(w.van) > nu() ? tt('van {van} tot {tot}', { van: dagEnKlok(Date.parse(w.van)), tot: dagEnKlok(Date.parse(w.tot)) }) : tt('tot {tot}', { tot: dagEnKlok(Date.parse(w.tot)) })
    const gebied = w.gebied && (w.gebied[taal] || w.gebied.nl)
    b.append(el('small', '', [gebied, wanneer].filter(Boolean).join(' · ')))
    const meer = el('div', 'wv-meer'); meer.hidden = !open
    const uitlegW = w.uitleg && (w.uitleg[taal] || w.uitleg.nl), advies = w.advies && (w.advies[taal] || w.advies.nl)
    if (uitlegW) meer.append(el('p', '', uitlegW))
    if (advies) meer.append(el('p', '', tt('Advies') + ': ' + advies))
    meer.append(el('p', 'wv-klein', tt('Kijk voor de laatste stand altijd op knmi.nl.') + ' ' + tt('Waarschuwingen: KNMI')))
    b.append(meer)
    b.onclick = () => { meer.hidden = !meer.hidden }
    return b
  }
  function dagEnKlok(ms) {
    const d = new Date(ms), datum = datumVan(ms)
    return (datum === vandaag ? '' : naamVan({ datum }).toLowerCase() + ' ') + klok(ms)
  }
  // de regenradar: een zin en 25 staafjes (nu tot over 2 uur)
  function regenBlok() {
    const r = regenKomend(st.radar, nu())
    if (!r) return null
    const blok = el('div', 'wv-regen'); blok.dataset.nat = r.nat ? '1' : '0'
    const sterk = r.max >= 4 ? 'Zware regen' : r.max >= 1 ? 'Matige regen' : 'Lichte regen'
    const kopR = el('div', 'wv-regen-kop'); kopR.append(el('b', '', '☔ ' + tt('Regen komende 2 uur')))
    blok.append(kopR, el('div', 'wv-regen-zin', tt(r.tekst, { n: r.minuten }) + (r.max >= 0.1 ? ' · ' + tt(sterk) : '')))
    const grafiek = el('div', 'wv-staafjes'); grafiek.setAttribute('aria-hidden', 'true')
    const top = Math.max(2, r.max)
    for (const x of r.waarden) {
      const s = el('i', ''); s.style.height = Math.max(3, Math.round(Math.min(1, Math.sqrt(x.mm / top)) * 100)) + '%'
      if (x.mm < 0.1) s.className = 'droog'
      s.title = klok(x.t) + ' · ' + nr(x.mm) + ' mm/u'; grafiek.append(s)
    }
    const as = el('div', 'wv-as')
    for (const [i, x] of r.waarden.entries()) if (i % 6 === 0) { const t = el('span', '', i === 0 ? tt('nu') : klok(x.t)); t.style.left = (i / Math.max(1, r.waarden.length - 1) * 100) + '%'; as.append(t) }
    blok.append(grafiek, as, el('div', 'wv-klein', tt('Radar: KNMI')))
    return blok
  }
  // als het droog blijft: de temperatuur van de komende 24 uur (en regen per uur, als die later komt)
  function tempBlok() {
    const u = urenKomend(st, nu())
    if (!u.length) return null
    const blok = el('div', 'wv-regen wv-temp24')
    const warm = u.reduce((a, b) => (b.temp > a.temp ? b : a)), koud = u.reduce((a, b) => (b.temp < a.temp ? b : a))
    const nat = u.find(x => x.regen >= 0.1)
    const kopT = el('div', 'wv-regen-kop'); kopT.append(el('b', '', '🌡️ ' + tt('Temperatuur komende 24 uur')))
    blok.append(kopT, el('div', 'wv-regen-zin', tt('Warmst om {tijd}: {t}°', { tijd: klok(warm.t), t: Math.round(warm.temp) }) + ' · ' + tt('koudst om {tijd}: {t}°', { tijd: klok(koud.t), t: Math.round(koud.temp) }) + (nat ? ' · ' + tt('regen rond {tijd}', { tijd: klok(nat.t) }) : '')))
    // een kleine lijngrafiek (SVG): temperatuur als lijn met een vlak eronder, regen als staafjes onderin
    const B = 300, H = 92, boven = 14, onder = 74, min = Math.min(...u.map(x => x.temp)) - 1, max = Math.max(...u.map(x => x.temp)) + 1
    const x = i => 6 + i * (B - 12) / (u.length - 1), y = t => onder - (t - min) / Math.max(1, max - min) * (onder - boven)
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg')
    svg.setAttribute('viewBox', `0 0 ${B} ${H}`); svg.setAttribute('class', 'wv-lijn'); svg.setAttribute('aria-hidden', 'true')
    const maak = (tag, at) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); svg.append(e); return e }
    const grad = maak('linearGradient', { id: 'wv-tg', x1: 0, y1: 0, x2: 0, y2: 1 })
    for (const [o, c] of [[0, '#fbbf24cc'], [1, '#fbbf2400']]) { const st1 = document.createElementNS(ns, 'stop'); st1.setAttribute('offset', o); st1.setAttribute('stop-color', c); grad.append(st1) }
    const maxR = Math.max(2, ...u.map(p => p.regen))
    u.forEach((p, i) => { if (p.regen >= 0.1) maak('rect', { x: x(i) - 4, y: H - 4 - Math.sqrt(p.regen / maxR) * 22, width: 8, height: Math.sqrt(p.regen / maxR) * 22, rx: 2, fill: '#38bdf8', class: 'wv-r' }) })
    const lijn = u.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.temp).toFixed(1)}`).join('')
    maak('path', { d: `${lijn}L${x(u.length - 1)},${onder}L${x(0)},${onder}Z`, fill: 'url(#wv-tg)', stroke: 'none' })
    maak('path', { d: lijn, fill: 'none', stroke: '#fde68a', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', class: 'wv-t' })
    for (const p of [warm, koud]) {
      const i = u.indexOf(p)
      maak('circle', { cx: x(i), cy: y(p.temp), r: 3.5, fill: p === warm ? '#fb923c' : '#93c5fd' })
      const t = maak('text', { x: Math.min(B - 14, Math.max(14, x(i))), y: p === warm ? y(p.temp) - 6 : Math.min(onder + 11, y(p.temp) + 14), 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 800, fill: '#fff' })
      t.textContent = Math.round(p.temp) + '°'
    }
    blok.append(svg)
    const as = el('div', 'wv-as')
    u.forEach((p, i) => { if (i % 6 === 0) { const t = el('span', '', i === 0 ? tt('nu') : klok(p.t)); t.style.left = (x(i) / B * 100) + '%'; as.append(t) } })
    blok.append(as, el('div', 'wv-klein', tt('Verwachting: KNMI')))
    return blok
  }
  // de zonkracht van de komende dagen (KNMI: per dag, rond het middaguur), een staafje per dag in de kleur van het niveau
  const UV_KLEUR = { laag: '#4ade80', matig: '#facc15', hoog: '#fb923c', 'zeer hoog': '#ef4444', extreem: '#a855f7' }
  function zonDagen() {
    return (Array.isArray(zonkracht) ? zonkracht : []).filter(z => z && typeof z.datum === 'string' && z.datum >= vandaag)
      .map(z => { const d = dagen.find(x => x.datum === z.datum); return { datum: z.datum, uv: d ? zonkrachtVan(d, zonkracht) : (getal(z.zonnig) ?? getal(z.bewolkt)) } })
      .filter(z => z.uv != null).slice(0, 7)
  }
  function zonBlok() {
    const zd = zonDagen()
    if (zd.length < 2) return null
    const blok = el('div', 'wv-regen wv-zon')
    const kopZ = el('div', 'wv-regen-kop'); kopZ.append(el('b', '', '😎 ' + tt('Zonkracht komende dagen')))
    const top = zd.reduce((a, b) => (b.uv > a.uv ? b : a))
    const eerst = zd[0].datum === vandaag ? zd[0] : null
    const kort = d => { const n = dagNaam(d.datum, vandaag, en); return /\d/.test(n) ? n : tt(n) }
    blok.append(kopZ, el('div', 'wv-regen-zin', (eerst ? tt('Vandaag zonkracht {n} ({woord})', { n: Math.round(eerst.uv), woord: tt(uvWoord(eerst.uv)) }) + ' · ' : '') + tt('hoogste: {dag} {n}', { dag: kort(top).toLowerCase(), n: Math.round(top.uv) })))
    const rij = el('div', 'wv-uv'), maxUv = Math.max(4, ...zd.map(z => z.uv))
    for (const z of zd) {
      const kol = el('div', 'wv-uv-dag'); kol.dataset.datum = z.datum
      const balk = el('i', ''); balk.style.height = Math.max(6, Math.round(z.uv / maxUv * 100)) + '%'; balk.style.background = UV_KLEUR[uvWoord(z.uv)]
      const wd = new Date(z.datum + 'T12:00:00').getDay()
      kol.append(el('b', '', String(Math.round(z.uv))), balk, el('span', '', z.datum === vandaag ? (en ? 'Today' : 'Vand.') : (en ? DAGEN_EN : DAGEN_NL)[wd]))
      rij.append(kol)
    }
    blok.append(rij, el('div', 'wv-klein', tt('Zonkracht: KNMI')))
    return blok
  }
  // de grafieken onder de dagen, veegbaar; de belangrijkste vooraan (grafiekVolgorde)
  function grafiekBlok() {
    const r = regenKomend(st.radar, nu())
    const vandaagDag = dagen.find(d => d.datum === vandaag)
    const uvVandaag = vandaagDag ? zonkrachtVan(vandaagDag, zonkracht) : null
    const bouw = { regen: regenBlok, temp: tempBlok, zon: zonBlok }
    const blokken = grafiekVolgorde({ regenNat: !!(r && r.max >= 0.1), regen: !!r, temp: urenKomend(st, nu()).length > 0, zon: zonDagen().length >= 2, uvVandaag })
      .map(k => { const b = bouw[k](); if (b) b.dataset.grafiek = k; return b }).filter(Boolean)
    if (!blokken.length) return null
    if (blokken.length === 1) return blokken[0]
    const wrap = el('div', 'wv-grafieken'), baan = el('div', 'wv-baan wv-gbaan'), stippen = el('div', 'wv-stippen')
    blokken.forEach((b, i) => {
      b.classList.add('wv-gkaart'); baan.append(b)
      const s1 = el('button', 'wv-stip' + (i === 0 ? ' aan' : '')); s1.type = 'button'; s1.title = s1.ariaLabel = b.querySelector('b')?.textContent || ''
      s1.onclick = () => baan.scrollTo({ left: i * baan.clientWidth, behavior: 'smooth' }); stippen.append(s1)
    })
    baan.addEventListener('scroll', () => {
      const i = Math.round(baan.scrollLeft / Math.max(1, baan.clientWidth))
      ;[...stippen.children].forEach((x, k) => x.classList.toggle('aan', k === i)); wrap.dataset.grafiek = blokken[i]?.dataset.grafiek || ''
    }, { passive: true })
    wrap.dataset.grafiek = blokken[0].dataset.grafiek
    wrap.append(baan, stippen)
    return wrap
  }
  function uitleg() { return el('p', 'wv-uitleg', tt('De verwachting komt van het weermodel HARMONIE-AROME van het KNMI en kijkt ongeveer 2,5 dag vooruit. Hij wordt vier keer per dag nieuw berekend, voor de plek van het weerstation.') + ' ' + tt('Verwachting: KNMI')) }
  function overzicht() {
    blad.replaceChildren(kop(tt('Weerverwachting'), st.naam))
    if (dagen.length) {
      // de dagen naast elkaar: vegen (of op een stipje tikken) naar morgen en overmorgen
      const baan = el('div', 'wv-baan'), stippen = el('div', 'wv-stippen')
      dagen.forEach((d, i) => {
        baan.append(dagKaart(d))
        const st1 = el('button', 'wv-stip' + (i === 0 ? ' aan' : '')); st1.type = 'button'; st1.title = st1.ariaLabel = naamVan(d)
        st1.onclick = () => baan.scrollTo({ left: i * baan.clientWidth, behavior: 'smooth' })
        stippen.append(st1)
      })
      baan.addEventListener('scroll', () => {
        const i = Math.round(baan.scrollLeft / Math.max(1, baan.clientWidth))
        ;[...stippen.children].forEach((x, k) => x.classList.toggle('aan', k === i))
        blad.dataset.dag = String(i)
      }, { passive: true })
      blad.append(baan)
      if (dagen.length > 1) blad.append(stippen)
      blad.dataset.dag = '0'
    } else {
      // geen verwachting: dan wel de waarschuwingen van vandaag
      for (const w of actueleWaarschuwingen(st, nu())) blad.append(waarschuwingRegel(w))
    }
    const gb = grafiekBlok(); if (gb) blad.append(gb)
    blad.append(el('p', 'wv-uitleg', tt('Tik op een dag voor meer.') + ' ' + tt('Bron: KNMI')))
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
    const uv = zonkrachtVan(d, zonkracht)
    if (uv != null) regel('Zonkracht', nr(uv) + ' · ' + tt(uvWoord(uv)))
    vak.append(rij, det)
    for (const x of dagTips(d, { uv })) vak.append(el('div', 'wv-tip', tt(x)))
    const ws = waarschuwingenOp(st, d.datum)
    const terug = el('button', 'wv-terug', tt('Terug')); terug.type = 'button'; terug.onclick = overzicht
    blad.replaceChildren(kop(naamVan(d), st.naam), ...ws.map(w => waarschuwingBlok(w, true)), vak, uitleg(), terug)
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
    if (r && r.stations && r.stations.length) { data = { tijd: r.tijd, stations: r.stations, zonkracht: r.zonkracht || null }; fout = ''; schrijf(storage, DATA, data) }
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
    boven.append(div('weer-emoji', beeld.emoji), div('weer-temp', st.t == null ? '–' : Math.round(st.t) + '°'), wat)
    const regels = div('weer-regels')
    const bft = beaufort(st.wind)
    if (bft != null) regels.append(div('', bft === 0 ? tt('Windstil') : tt('Wind {bft} Bft {richting}', { bft, richting: windRichting(st.richting, en) })))
    if (st.regen != null) regels.append(div('', st.regen > 0 ? tt('Regen {mm} mm/u', { mm: String(st.regen).replace('.', en ? '.' : ',') }) : tt('Droog')))
    const voelt = voeltAls(st.t, st.wind)
    if (voelt != null && voelt !== Math.round(st.t)) regels.append(div('', tt('Voelt als {t}°', { t: voelt })))
    else if (st.vocht != null) regels.append(div('', tt('Vocht {rh}%', { rh: Math.round(st.vocht) })))
    // v5: de regen van de komende 2 uur (alleen als het regent of gaat regenen) en een waarschuwing als gekleurde balk
    const regenR = regenKomend(st.radar, nu())
    if (regenR && regenR.kort) { const r = div('weer-radar', '☔ ' + tt(regenR.kort, { n: regenR.minuten })); regels.append(r) }
    const waarsch = actueleWaarschuwingen(st, nu()).filter(w => w.soort === 'waarschuwing')[0]
    const tp = tips(st, new Date(nu())).slice(0, waarsch ? 1 : 2)
    const voet = div('weer-voet')
    const meet = st.tijd ? new Date(st.tijd) : new Date(data.tijd)
    const tijd = String(meet.getHours()).padStart(2, '0') + ':' + String(meet.getMinutes()).padStart(2, '0')
    const knoppen = div(''); knoppen.style.cssText = 'display:flex;gap:4px'
    if (heeftVerwachting(st, nu())) { const kd = knop('📅', () => openVerwachting(st, { T, nu, zonkracht: data && data.zonkracht }), 'weer-knopje'); kd.dataset.knop = 'dagen'; kd.title = kd.ariaLabel = tt('Komende dagen'); knoppen.append(kd) }
    knoppen.append(knop('📍 ' + tt('Andere plaats'), () => { scherm = 'lijst'; teken() }, 'weer-knopje'))
    voet.append(div('', tt('Bron: KNMI · {tijd}', { tijd })), knoppen)
    doos.append(boven, regels)
    if (waarsch) {
      const [bg, fg] = KLEUR_CODE[waarsch.kleur], taal = en ? 'en' : 'nl'
      const kopW = (waarsch.kop && (waarsch.kop[taal] || waarsch.kop.nl)) || ''
      const balk = knop('⚠️ ' + tt(codeNaam(waarsch)) + (kopW ? ': ' + kopW.replace(/^Code \w+:\s*/i, '') : ''), () => openVerwachting(st, { T, nu, zonkracht: data && data.zonkracht }), 'weer-waarsch')
      balk.style.background = bg; balk.style.color = fg; balk.dataset.kleur = waarsch.kleur; doos.append(balk)
    }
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
