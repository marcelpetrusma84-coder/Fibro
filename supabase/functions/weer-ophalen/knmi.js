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
//                                            stoot, wolken, mist, soort }] (vandaag, morgen, overmorgen), en (12 dec 2026)
//                                            uren: { start, stap: 60, t: [graden], r: [mm] } (de komende ~36 uur)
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
  const u = v.uren
  const uren = u && typeof u.start === 'string' && Number.isFinite(Date.parse(u.start)) && Array.isArray(u.t) && u.t.length === p.length && Array.isArray(u.r) && u.r.length === p.length
    ? { start: new Date(Date.parse(u.start)).toISOString(), stap: getal(u.stap) || 60, t: u.t, r: u.r } : null
  return { lat0, lon0, stap, nlat, nlon, dagen, p, soorten: soorten.map(netteNaam), run: typeof v.run === 'string' ? v.run.slice(0, 20) : null, uren }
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
    let uren = null
    const ut = v.uren && v.uren.t[i * v.nlon + j], ur = v.uren && v.uren.r[i * v.nlon + j]
    if (Array.isArray(ut) && Array.isArray(ur)) {
      const t = ut.slice(0, 48).map(getal), r = ur.slice(0, 48).map(x => (getal(x) == null ? null : Math.round(x) / 10))
      if (t.filter(x => x != null).length >= 6) uren = { start: v.uren.start, stap: v.uren.stap, t, r }
    }
    if (!dagen.length && !uren) return st
    return { ...st, ...(dagen.length ? { dagen } : {}), ...(uren ? { uren } : {}) }
  })
}

// ---- 12 dec 2026 (Marcel: "ik wil de informatie van 1, 2, 3 toevoegen"): waarschuwingen, zonkracht en regenradar ----
// Alle drie van de Open Data API van het KNMI (CC BY 4.0). De server haalt ze op en geeft elk station mee wat bij zijn
// plek hoort; je locatie gaat dus nog steeds nergens heen.
//
//   leesWaarschuwingen(json, nu)  -> [{ id, soort: 'waarschuwing'|'mogelijk', kleur: 'geel'|'oranje'|'rood', fenomeen,
//                                      kop: { nl, en }, gebied: { nl, en }, uitleg: { nl, en }, advies: { nl, en },
//                                      van, tot, area }]   (dataset KNMI-public-weather-warnings: alleen echte (Actual),
//                                      actieve en nog niet verlopen delen; een waarschuwing per deel met een eigen gebied)
//   binnenGebied(lat, lon, geojson) -> ligt de plek in het (Multi)Polygon?
//   waarschuwingenVoor(stations, lijst) -> elk station krijgt waarschuwingen: [...] (zonder het gebied zelf)
//   leesZonkracht(xml) -> [{ datum, zonnig, bewolkt }]  (dataset uv_index: de zonkracht voor heel Nederland, 9 dagen)
//   radarPunt(lat, lon, geo) -> { rij, kolom } of null  (het rooster van de radar: poolstereografisch, 1 km)
//   radarTijd('12-DEC-2026;01:35:00.000') -> '2026-12-12T01:35:00Z'
//   leesRadar(h5wasm, bytes, stations) -> { start, stap: 5, per: { id: [mm/u x 25] } }  (dataset radar_forecast:
//                                      de regen per 5 minuten, 2 uur vooruit; h5wasm leest het HDF5-bestand)
//   radarVoor(stations, radar) -> elk station krijgt radar: { start, stap, mm }

const KLEUR = { yellow: 'geel', orange: 'oranje', red: 'rood' }
const tekstVan = (o, max = 600) => ({ nl: netteNaam2(o && o.nl, max), en: netteNaam2(o && o.en, max) })
function netteNaam2(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f<>]/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, max) }

export function leesWaarschuwingen(json, nu = Date.now()) {
  const uit = []
  const sets = json && Array.isArray(json.warnings) ? json.warnings : []
  for (const s of sets) {
    if (!s || s.operational_status !== 'Actual' || s.status !== 'active') continue
    const soort = s.warning_type === 'potentially-dangerous-weather' ? 'mogelijk' : 'waarschuwing'
    const teksten = s.texts || {}
    for (const p of Array.isArray(s.parts) ? s.parts : []) {
      if (!p || p.status !== 'active' || !KLEUR[p.color]) continue
      const tot = Date.parse(p.expires), van = Date.parse(p.onset)
      if (!Number.isFinite(tot) || tot <= nu) continue
      const area = p.area && (p.area.type === 'Polygon' || p.area.type === 'MultiPolygon') ? p.area : null
      if (!area) continue
      uit.push({
        id: String(p.part_uuid || s.warning_set_uuid || uit.length).slice(0, 60), soort, kleur: KLEUR[p.color],
        fenomeen: netteNaam2(s.phenomenon, 40),
        kop: tekstVan(teksten.headline || {}, 255), uitleg: tekstVan(teksten.description || {}, 1200),
        gebied: tekstVan(p['area description'] || p.area_description || {}, 200),
        advies: { nl: netteNaam2(p.guidance && p.guidance.nl && p.guidance.nl.instruction, 600).replace(/\|/g, ' · '), en: netteNaam2(p.guidance && p.guidance.en && p.guidance.en.instruction, 600).replace(/\|/g, ' · ') },
        van: Number.isFinite(van) ? new Date(van).toISOString() : null, tot: new Date(tot).toISOString(), area,
      })
    }
  }
  const orde = { rood: 0, oranje: 1, geel: 2 }
  return uit.sort((a, b) => (a.soort === b.soort ? 0 : a.soort === 'waarschuwing' ? -1 : 1) || orde[a.kleur] - orde[b.kleur] || String(a.van).localeCompare(String(b.van)))
}

function inRing(lat, lon, ring) {
  let binnen = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if (((yi > lat) !== (yj > lat)) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) binnen = !binnen
  }
  return binnen
}
export function binnenGebied(lat, lon, g) {
  if (!g || !Array.isArray(g.coordinates)) return false
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
  return polys.some(p => Array.isArray(p) && Array.isArray(p[0]) && inRing(lat, lon, p[0]) && !p.slice(1).some(gat => inRing(lat, lon, gat)))
}

export function waarschuwingenVoor(stations, lijst) {
  if (!Array.isArray(lijst) || !lijst.length) return Array.isArray(stations) ? stations : []
  return (Array.isArray(stations) ? stations : []).map(st => {
    if (!st || getal(st.lat) == null || getal(st.lon) == null) return st
    const hier = lijst.filter(w => binnenGebied(st.lat, st.lon, w.area)).slice(0, 6).map(({ area, ...w }) => w)
    return hier.length ? { ...st, waarschuwingen: hier } : st
  })
}

export function leesZonkracht(xml) {
  const s = String(xml || '')
  const dagen = {}
  for (const m of s.matchAll(/<valid_id>\s*(dag\d\d)\s*<\/valid_id>\s*<valid_start>\s*(\d{4}-\d{2}-\d{2})T/g)) dagen[m[1]] = m[2]
  const uit = {}
  for (const m of s.matchAll(/<field_id>\s*(zonkracht_zonnig|zonkracht_bewolkt)\s*<\/field_id>\s*<valid_id>\s*(dag\d\d)\s*<\/valid_id>\s*<field_content>\s*([\d.]+)\s*<\/field_content>/g)) {
    const datum = dagen[m[2]], w = Number(m[3])
    if (!datum || !Number.isFinite(w) || w < 0 || w > 20) continue
    uit[datum] ||= { datum, zonnig: null, bewolkt: null }
    uit[datum][m[1] === 'zonkracht_zonnig' ? 'zonnig' : 'bewolkt'] = Math.round(w * 10) / 10
  }
  return Object.values(uit).sort((a, b) => a.datum.localeCompare(b.datum)).slice(0, 9)
}

// poolstereografisch (noordpool, ware schaal op 60 graden, ellipsoïde van het KNMI), in km
const RA = 6378137, RB = 6356752, E = Math.sqrt(1 - (RB * RB) / (RA * RA))
const tFn = p => Math.tan(Math.PI / 4 - p / 2) / ((1 - E * Math.sin(p)) / (1 + E * Math.sin(p))) ** (E / 2)
const PC = 60 * Math.PI / 180, MC = Math.cos(PC) / Math.sqrt(1 - E * E * Math.sin(PC) ** 2), TC = tFn(PC)
export const RADAR_GEO = { kolomOffset: 0, rijOffset: 3650, px: 1, py: -1, kolommen: 700, rijen: 765 }
export function radarPunt(lat, lon, geo = RADAR_GEO) {
  if (getal(lat) == null || getal(lon) == null) return null
  const r = (RA * MC * tFn(lat * Math.PI / 180) / TC) / 1000, l = lon * Math.PI / 180
  const x = r * Math.sin(l), y = -r * Math.cos(l)
  const kolom = Math.floor(x / geo.px - geo.kolomOffset), rij = Math.floor(y / geo.py - geo.rijOffset)
  return kolom >= 0 && rij >= 0 && kolom < geo.kolommen && rij < geo.rijen ? { rij, kolom } : null
}
const MAANDEN = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' }
export function radarTijd(s) {
  const m = /^(\d{2})-([A-Z]{3})-(\d{4});(\d{2}):(\d{2})/.exec(String(s || '').trim())
  return m && MAANDEN[m[2]] ? `${m[3]}-${MAANDEN[m[2]]}-${m[1]}T${m[4]}:${m[5]}:00Z` : null
}
const eerste = v => (v && typeof v === 'object' && 'length' in v ? v[0] : v)
export async function leesRadar(h5wasm, bytes, stations) {
  const { FS } = await h5wasm.ready
  const naam = 'radar-' + Math.random().toString(36).slice(2) + '.h5'
  FS.writeFile(naam, bytes)
  const f = new h5wasm.File(naam, 'r')
  try {
    const ga = f.get('geographic').attrs
    const geo = { kolomOffset: Number(eerste(ga.geo_column_offset.value)), rijOffset: Number(eerste(ga.geo_row_offset.value)),
      px: Number(eerste(ga.geo_pixel_size_x.value)), py: Number(eerste(ga.geo_pixel_size_y.value)),
      kolommen: Number(eerste(ga.geo_number_columns.value)), rijen: Number(eerste(ga.geo_number_rows.value)) }
    if (!Object.values(geo).every(Number.isFinite) || !geo.px || !geo.py) throw new Error('rooster')
    const punten = (stations || []).map(st => [st && st.id, radarPunt(st && st.lat, st && st.lon, geo)]).filter(([id, p]) => id && p)
    const per = Object.fromEntries(punten.map(([id]) => [id, []]))
    let start = null
    for (let i = 1; i <= 25; i++) {
      const g = f.get('image' + i)
      if (!g) break
      if (i === 1) start = radarTijd(eerste(g.attrs.image_datetime_valid && g.attrs.image_datetime_valid.value))
      const cal = f.get('image' + i + '/calibration')
      const formule = String(eerste(cal && cal.attrs.calibration_formulas && cal.attrs.calibration_formulas.value) || '')
      const fm = /GEO=([\d.eE+-]+)\*PV\+([\d.eE+-]+)/.exec(formule)
      const a = fm ? Number(fm[1]) : 0.01, b = fm ? Number(fm[2]) : 0
      const leeg = new Set([Number(eerste(cal && cal.attrs.calibration_missing_data && cal.attrs.calibration_missing_data.value)), Number(eerste(cal && cal.attrs.calibration_out_of_image && cal.attrs.calibration_out_of_image.value))])
      const data = f.get('image' + i + '/image_data').value
      for (const [id, p] of punten) {
        const pv = data[p.rij * geo.kolommen + p.kolom]
        per[id].push(pv == null || leeg.has(pv) ? null : Math.round(Math.max(0, a * pv + b) * 12 * 10) / 10)   // mm per 5 min -> mm/u
      }
    }
    return { start, stap: 5, per }
  } finally { try { f.close() } catch (_e) { /* */ } try { FS.unlink(naam) } catch (_e) { /* */ } }
}
export function radarVoor(stations, radar) {
  if (!radar || !radar.per || !radar.start) return Array.isArray(stations) ? stations : []
  return (Array.isArray(stations) ? stations : []).map(st => {
    const mm = st && radar.per[st.id]
    return Array.isArray(mm) && mm.some(v => v != null) ? { ...st, radar: { start: radar.start, stap: radar.stap, mm } } : st
  })
}
