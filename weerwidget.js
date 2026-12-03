// weerwidget.js (v1, 3 dec 2026, Marcel: "Maak de widget voor in de store voor het KNMI") - de widget ☀️ Weer op Home:
// het weer van nu bij het KNMI-weerstation dat het dichtst bij je is.
//
// In gewone woorden:
//  - De server (edge function weer-ophalen) geeft de laatste metingen van alle KNMI-stations (elke 10 minuten nieuw).
//  - Jouw telefoon kiest zelf het dichtstbijzijnde station: met 📍 (één keer je locatie, alleen op dit toestel; we
//    onthouden alleen het station, niet waar je bent) of door zelf een plaats te kiezen. De server weet niet waar je bent.
//  - De widget laat zien: een plaatje van het weer, de temperatuur, wind in Beaufort met de richting, regen,
//    luchtvochtigheid en een tip ("Paraplu mee!"). Onderaan "Bron: KNMI" (dat vraagt de licentie, CC-BY-4.0).
//  - Persoonlijk: alleen op je eigen Home (je station zegt iets over waar je woont).
//
// Opslag (localStorage, per account): 'fibro_weer_<uid>' = { station: id, naam } en 'fibro_weerdata' = { tijd, stations }
// (de metingen zijn voor iedereen hetzelfde, dus één lijstje per toestel).
//
// Gebruik:
//   FUNCTIE_URL, VERS_MS
//   afstandKm(a, b), dichtstbij(stations, lat, lon)   -> station of null
//   beaufort(ms) -> 0..12, windRichting(graden) -> 'ZW' / 'SW', voeltAls(t, ms) -> °C (gevoelstemperatuur bij wind)
//   weerBeeld(st) -> { emoji, tekst }, tip(st) -> tekst of ''
//   maakWeerOphaler(geefPas, { fetch }) -> async () => { stations, tijd, oud } of { fout }
//   tekenWeerWidget(c, { supabase, uid, T, storage, ophalen, plek, nu })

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
  'Zonnig': 'Sunny', 'Helder': 'Clear', 'Half bewolkt': 'Partly cloudy', 'Bewolkt': 'Cloudy', 'Mist': 'Fog', 'Motregen': 'Drizzle',
  'Regen': 'Rain', 'Buien': 'Showers', 'Sneeuw': 'Snow', 'Onweer': 'Thunder', 'Hagel': 'Hail', 'IJzel': 'Freezing rain', 'Storm': 'Storm', 'Hard waaien': 'Very windy',
  'Paraplu mee!': 'Take an umbrella!', 'Pas op, glad!': 'Careful, slippery!', 'Muts en handschoenen aan.': 'Hat and gloves on.',
  'Jas aan, het waait.': 'Wear a coat, it is windy.', 'Blijf liever binnen.': 'Better stay inside.', 'Zonnebrand op!': 'Put on sunscreen!',
  'Drink genoeg water.': 'Drink enough water.', 'Lekker weer om naar buiten te gaan.': 'Nice weather to go outside.',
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

export function tip(st) {
  if (!st) return ''
  const b = weerBeeld(st).tekst, bft = beaufort(st.wind)
  if (b === 'Onweer' || b === 'Storm') return 'Blijf liever binnen.'
  if (b === 'IJzel' || (st.t != null && st.t <= 0 && (b === 'Regen' || b === 'Motregen' || b === 'Sneeuw'))) return 'Pas op, glad!'
  if (b === 'Regen' || b === 'Buien' || b === 'Motregen' || b === 'Hagel') return 'Paraplu mee!'
  if (st.t != null && st.t >= 28) return 'Drink genoeg water.'
  if (st.t != null && st.t <= 3) return 'Muts en handschoenen aan.'
  if (bft != null && bft >= 6) return 'Jas aan, het waait.'
  if (b === 'Zonnig' && st.t != null && st.t >= 20) return 'Zonnebrand op!'
  if (st.t != null && st.t >= 15 && st.t < 28 && (b === 'Zonnig' || b === 'Half bewolkt' || b === 'Droog' || b === 'Helder')) return 'Lekker weer om naar buiten te gaan.'
  return ''
}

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
.weer-tip{font-weight:800;font-size:14px;color:#fde68a}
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

function leesJson(storage, k) { try { return JSON.parse(storage?.getItem(k) || 'null') } catch (e) { return null } }
function schrijf(storage, k, v) { try { storage?.setItem(k, JSON.stringify(v)) } catch (e) {} }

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
    const tp = tip(st)
    const voet = div('weer-voet')
    const meet = st.tijd ? new Date(st.tijd) : new Date(data.tijd)
    const tijd = String(meet.getHours()).padStart(2, '0') + ':' + String(meet.getMinutes()).padStart(2, '0')
    voet.append(div('', tt('Bron: KNMI · {tijd}', { tijd })), knop('📍 ' + tt('Andere plaats'), () => { scherm = 'lijst'; teken() }, 'weer-knopje'))
    doos.append(boven, regels)
    if (tp) doos.append(div('weer-tip', tt(tp)))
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
