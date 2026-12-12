// knmi.js (3 dec 2026, Marcel: "Maak de widget voor in de store voor het KNMI") - het weer van de KNMI-weerstations
// lezen voor de weer-widget (weerwidget.js). Gewoon JavaScript zonder Deno, zodat de Node-tests het ook kunnen draaien.
//
// In gewone woorden: het KNMI zet elke 10 minuten de metingen van ongeveer 50 weerstations online (de EDR API,
// collectie 10-minute-in-situ-meteorological-observations, licentie CC-BY-4.0: "Bron: KNMI" vermelden). Deze functies
// maken daar één klein lijstje van: per station de naam, de plek en de laatste meting. De telefoon kiest zelf het
// station dat het dichtst bij is; de server krijgt je locatie dus nooit te zien.
//
// De codes van het KNMI: ta = temperatuur (°C), ff = wind (m/s), dd = windrichting (graden), rg = regen (mm per uur),
// rh = luchtvochtigheid (%), ww = soort weer (WMO-code van een automatisch station), n = bewolking (achtsten).
// ww en n vraagt de server als extra; kent de collectie ze niet, dan vraagt hij alleen de vijf vaste (PARAMS_VAST).
//
// Gebruik:
//   PARAMS, PARAMS_VAST, COLLECTIE, NL_GEBIED
//   leesLocaties(geojson)                 -> Map id -> { id, naam, lat, lon }
//   leesMetingen(coveragejson, locaties)  -> [{ id, naam, lat, lon, tijd, t, wind, richting, regen, vocht, ww, wolken }]
//   tijdvak(nu)                           -> 'van/tot' (de laatste 40 minuten, voor datetime=)
//   VERWACHTING_URL, leesVerwachting(json) -> de verwachting (of null als hij niet klopt)
//   voegVerwachtingToe(stations, verwachting) -> elk station krijgt dagen: [{ datum, min, max, regen, sneeuw, wind,
//                                            stoot, wolken, mist, soort }] (vandaag, morgen, overmorgen)
//
// 12 dec 2026 (Marcel: "ik wil ook een overzicht van de rest van de week"): de verwachting komt uit het weermodel
// HARMONIE-AROME van het KNMI (60 uur vooruit). De Action Weer-verwachting (tests/gen/weer_verwachting.py) rekent dat
// vier keer per dag om naar een klein lijstje met om de 0,1 graad een punt, op de branch weer-data. Hier krijgt elk
// station de verwachting van het punt dat het dichtst bij is.

export const COLLECTIE = '10-minute-in-situ-meteorological-observations'
export const PARAMS = ['ta', 'ff', 'dd', 'rg', 'rh', 'ww', 'n']
export const PARAMS_VAST = ['ta', 'ff', 'dd', 'rg', 'rh']
// Nederland (met de Waddeneilanden en Zeeland), als WKT voor de area-vraag
export const NL_GEBIED = 'POLYGON((3.2 50.7,7.3 50.7,7.3 53.7,3.2 53.7,3.2 50.7))'
const NAAR = { ta: 't', ff: 'wind', dd: 'richting', rg: 'regen', rh: 'vocht', ww: 'ww', n: 'wolken' }

const getal = v => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const netteNaam = s => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40)
// "DE BILT AWS" -> "De Bilt" (het KNMI schrijft namen vaak in hoofdletters en met AWS/LS erachter)
export function mooieNaam(s) {
  let n = netteNaam(s).replace(/\b(AWS|LS|WP|Aws)\b/g, '').replace(/\s+/g, ' ').trim()
  if (n && n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|[\s\-'(/])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase())
  return n
}

export function leesLocaties(geojson) {
  const uit = new Map()
  const lijst = geojson && Array.isArray(geojson.features) ? geojson.features : []
  for (const f of lijst) {
    const c = f && f.geometry && Array.isArray(f.geometry.coordinates) ? f.geometry.coordinates : null
    const id = f && f.id != null ? String(f.id).slice(0, 40) : ''
    if (!id || !c || getal(c[0]) == null || getal(c[1]) == null) continue
    const p = f.properties || {}
    uit.set(id, { id, naam: mooieNaam(p.name || p.naam || p.title || id), lat: c[1], lon: c[0] })
  }
  return uit
}

// de laatste waarde die niet leeg is (en bij welk moment die hoort)
function laatste(waarden, tijden) {
  if (!Array.isArray(waarden)) return [null, null]
  for (let i = waarden.length - 1; i >= 0; i--) if (getal(waarden[i]) != null) return [waarden[i], Array.isArray(tijden) ? tijden[i] : null]
  return [null, null]
}

function dichtsteLocatie(locaties, lat, lon) {
  let beste = null, afstand = Infinity
  for (const l of locaties.values()) {
    const d = (l.lat - lat) ** 2 + ((l.lon - lon) * Math.cos(lat * Math.PI / 180)) ** 2
    if (d < afstand) { afstand = d; beste = l }
  }
  return afstand < 0.0001 ? beste : null   // binnen ongeveer een kilometer
}

export function leesMetingen(cov, locaties = new Map()) {
  const lijst = !cov ? [] : cov.type === 'CoverageCollection' && Array.isArray(cov.coverages) ? cov.coverages : [cov]
  const uit = []
  const gezien = new Set()
  for (const c of lijst) {
    const assen = c && c.domain && c.domain.axes
    if (!assen || !c.ranges) continue
    const lon = getal(assen.x && assen.x.values && assen.x.values[0])
    const lat = getal(assen.y && assen.y.values && assen.y.values[0])
    if (lat == null || lon == null) continue
    const tijden = assen.t && assen.t.values
    const sleutel = c['eumetnet:locationId'] || c.id || (c.properties && (c.properties.locationId || c.properties.id))
    const loc = (sleutel != null && locaties.get(String(sleutel))) || dichtsteLocatie(locaties, lat, lon)
    const id = loc ? loc.id : String(sleutel || (lat.toFixed(3) + ',' + lon.toFixed(3))).slice(0, 40)
    if (gezien.has(id)) continue
    const st = { id, naam: loc ? loc.naam : mooieNaam((c.properties && (c.properties.name || c.properties.title)) || id), lat, lon, tijd: null }
    for (const [code, naam] of Object.entries(NAAR)) {
      const r = c.ranges[code]
      const [w, t] = laatste(r && r.values, tijden)
      st[naam] = w == null ? null : Math.round(w * 10) / 10
      if (t && (!st.tijd || t > st.tijd)) st.tijd = t
    }
    if (st.t == null && st.wind == null && st.regen == null) continue   // een station zonder metingen
    gezien.add(id)
    uit.push(st)
  }
  return uit
}

const iso = ms => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
export const tijdvak = (nu = Date.now()) => iso(nu - 40 * 60000) + '/' + iso(nu)

// ---- de verwachting (12 dec 2026) ----
export const VERWACHTING_URL = 'https://raw.githubusercontent.com/marcelpetrusma84-coder/Fibro/weer-data/verwachting.json'
const VELDEN = ['min', 'max', 'regen', 'sneeuw', 'wind', 'stoot', 'wolken', 'mist', 'soort']
const DATUM = /^\d{4}-\d{2}-\d{2}$/

export function leesVerwachting(v) {
  if (!v || typeof v !== 'object') return null
  const { lat0, lon0, stap, nlat, nlon, dagen, p, soorten } = v
  if (![lat0, lon0, stap, nlat, nlon].every(x => typeof x === 'number' && Number.isFinite(x)) || stap <= 0) return null
  if (!Array.isArray(dagen) || !dagen.every(d => typeof d === 'string' && DATUM.test(d)) || dagen.length > 7) return null
  if (!Array.isArray(p) || p.length !== nlat * nlon) return null
  if (!Array.isArray(soorten) || !soorten.every(s => typeof s === 'string')) return null
  return { lat0, lon0, stap, nlat, nlon, dagen, p, soorten: soorten.map(netteNaam), run: typeof v.run === 'string' ? v.run.slice(0, 20) : null }
}

export function voegVerwachtingToe(stations, v) {
  const lijst = Array.isArray(stations) ? stations : []
  if (!v) return lijst
  return lijst.map((st) => {
    if (!st || getal(st.lat) == null || getal(st.lon) == null) return st
    const i = Math.round((st.lat - v.lat0) / v.stap), j = Math.round((st.lon - v.lon0) / v.stap)
    if (i < 0 || j < 0 || i >= v.nlat || j >= v.nlon) return st
    const rij = v.p[i * v.nlon + j]
    if (!Array.isArray(rij)) return st
    const dagen = []
    v.dagen.forEach((datum, k) => {
      const r = rij[k]
      if (!Array.isArray(r)) return
      const d = { datum }
      VELDEN.forEach((veld, n) => { d[veld] = getal(r[n]) })
      d.soort = d.soort != null && v.soorten[d.soort] ? v.soorten[d.soort] : null
      if (d.min == null || d.max == null) return
      dagen.push(d)
    })
    return dagen.length ? { ...st, dagen } : st
  })
}
