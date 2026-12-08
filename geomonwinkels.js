// geomonwinkels.js (v6, 6 dec 2026, Marcel) - staat er een supermarkt of drogist vlakbij? (voor de automaten van Geomon)
//
// In gewone woorden: de app heeft een lijst met alle supermarkten en drogisterijen van Nederland
// (assets/geomon/nl-winkels.json, gemaakt door tests/gen/geomon_gebieden.py uit OpenStreetMap). De telefoon haalt die
// één keer op en kijkt zelf of je ergens vlakbij staat. Je locatie gaat nergens naartoe.
//   laadWinkels()                 één hele lijst ophalen (oud: de app haalt nu per tegel op, geomonwereld.js)
//   leesWinkels(json)             { supermarkt: [[lat, lon], ...], drogist: [...] } in graden
//   dichtbij(winkels, lat, lon)   de dichtstbijzijnde winkel binnen 40 meter: { soort, afstand } of null
//   dichtbijKerkhof(winkels, lat, lon)  een kerkhof binnen 150 meter van zijn rand: { index, afstand } of null (v2: daar zweven de
//                                 geesten van overleden geomon)
//   v3 (2 dec 2026, Marcel): ook tankstations, restaurants (en snackbars) en winkelcentra: daar staat de gewone of de
//                                 snackautomaat. dichtbij() geeft nu ook { lat, lon, sleutel } van de plek.
//   wildeAutomaat(lat, lon, gebiedVan, binnen)  een automaat die "zomaar" ergens staat: ongeveer één per vierkante
//                                 kilometer, altijd op dezelfde plek (berekend, niet opgeslagen). Valt die plek in bos of
//                                 natuur, dan is het een begroeide automaat; in de stad een roestige; anders staat er niets.
//                                 Geeft { soort, afstand, lat, lon, sleutel } van de dichtstbijzijnde binnen 'binnen' meter.
//   v4 (3 dec 2026, Marcel): veilig. wildeAutomaat(lat, lon, gebiedVan, binnen, veiligOp): staat de plek op of binnen
//                                 30 m van een drukke weg, spoor, groot water, industrie, kazerne of vliegveld
//                                 (veiligOp(lat, lon) geeft false, zie geomonwereld.js), dan probeert hij een andere plek in
//                                 hetzelfde vakje (hoogstens WILD_POGINGEN). Lukt dat niet, dan staat er in dat vakje niets.
//   v6 (6 dec 2026, Marcel): ook gebedshuizen en spirituele plekken (leesWinkels: 'gebedshuis'); daar kom je Yogi vaker
//                                 tegen. dichtbijGebedshuis(winkels, lat, lon) binnen GEBEDSHUIS_BINNEN meter.
// Gegevens: © OpenStreetMap-bijdragers (ODbL).
import { afstand } from './geomonradar.js?v=1'

export const WINKELS_ADRES = './assets/geomon/nl-winkels.json?v=3'
export const BINNEN = 40        // meter: dan staat de automaat voor je klaar
export const SOORTEN = ['supermarkt', 'drogist', 'tankstation', 'restaurant', 'winkelcentrum']
export const KERKHOF_BINNEN = 150   // meter (het midden van een kerkhof; een kerkhof is groot)
export const GEBEDSHUIS_BINNEN = 120 // meter: in de buurt van een kerk, moskee, tempel of kapel (v6)
export function dichtbijGebedshuis(winkels, lat, lon, binnen = GEBEDSHUIS_BINNEN) {
  if (!winkels || !Number.isFinite(lat) || !Number.isFinite(lon)) return null
  const dLat = binnen / 111000, dLon = binnen / (111000 * Math.cos(lat * Math.PI / 180))
  let beste = null
  ;(winkels.gebedshuis || []).forEach(([a, b], index) => {
    if (Math.abs(a - lat) > dLat || Math.abs(b - lon) > dLon) return
    const m = afstand({ lat, lon }, { lat: a, lon: b })
    if (m <= binnen && (!beste || m < beste.afstand)) beste = { index, afstand: Math.round(m) }
  })
  return beste
}

export function leesWinkels(json) {
  const d = typeof json === 'string' ? JSON.parse(json) : json
  const schaal = Number(d?.schaal) || 1e5
  const uit = {}
  for (const s of [...SOORTEN, 'kerkhof', 'gebedshuis']) {
    uit[s] = (Array.isArray(d?.[s]) ? d[s] : [])
      .filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
      .map(p => s === 'kerkhof' ? [p[0] / schaal, p[1] / schaal, Math.max(0, Math.min(2000, Number(p[2]) || 0))] : [p[0] / schaal, p[1] / schaal])
  }
  return uit
}

export function dichtbij(winkels, lat, lon, binnen = BINNEN) {
  if (!winkels || !Number.isFinite(lat) || !Number.isFinite(lon)) return null
  const dLat = binnen / 111000, dLon = binnen / (111000 * Math.cos(lat * Math.PI / 180))
  let beste = null
  for (const s of SOORTEN) {
    for (const [a, b] of winkels[s] || []) {
      if (Math.abs(a - lat) > dLat || Math.abs(b - lon) > dLon) continue   // snel overslaan wat ver weg is
      const m = afstand({ lat, lon }, { lat: a, lon: b })
      if (m <= binnen && (!beste || m < beste.afstand)) beste = { soort: s, afstand: Math.round(m), lat: a, lon: b, sleutel: s + ':' + a.toFixed(5) + ',' + b.toFixed(5) }
    }
  }
  return beste
}

export function dichtbijKerkhof(winkels, lat, lon, binnen = KERKHOF_BINNEN) {
  if (!winkels || !Number.isFinite(lat) || !Number.isFinite(lon)) return null
  const ver = binnen + 2000, dLat = ver / 111000, dLon = ver / (111000 * Math.cos(lat * Math.PI / 180))
  let beste = null
  ;(winkels.kerkhof || []).forEach(([a, b, straal = 0], index) => {
    if (Math.abs(a - lat) > dLat || Math.abs(b - lon) > dLon) return
    const m = afstand({ lat, lon }, { lat: a, lon: b })        // tot het midden; een groot kerkhof telt vanaf zijn rand
    if (m <= binnen + straal && (!beste || m < beste.afstand)) beste = { index, afstand: Math.round(m) }
  })
  return beste
}

// ---- automaten die zomaar ergens staan (v3) ----
export const WILD_CEL = 1000          // meter: één plek per vakje van 1 bij 1 km
export const WILD_BINNEN = 50         // meter: dan zie je hem staan (hij staat ergens langs je route)
const CEL_LAT = WILD_CEL / 111320, CEL_LON = WILD_CEL / (111320 * Math.cos(52.2 * Math.PI / 180))   // vast raster voor heel NL
const WILD_SOORT = { bos: 'begroeid', stad: 'roestig' }

// Een vast "toeval" per vakje (zelfde vakje = altijd hetzelfde getal tussen 0 en 1)
function hus(i, j, zout) {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + zout, 0xc2b2ae35)
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15
  return (h >>> 0) / 4294967296
}
// poging 0 is de gewone plek (zoals altijd); 1, 2, ... zijn andere plekken in hetzelfde vakje (als de gewone niet veilig is)
export function wildePlek(i, j, poging = 0) {
  const z = poging * 10
  return { lat: (i + hus(i, j, 1 + z)) * CEL_LAT, lon: (j + hus(i, j, 2 + z)) * CEL_LON, sleutel: 'wild:' + i + ',' + j + (poging ? ':' + poging : '') }
}
export const WILD_POGINGEN = 8
// De automaat van één vakje: { soort, lat, lon, sleutel } of null
export function wildeVanVakje(i, j, gebiedVan, veiligOp) {
  for (let poging = 0; poging < WILD_POGINGEN; poging++) {
    const p = wildePlek(i, j, poging)
    const soort = WILD_SOORT[gebiedVan(p.lat, p.lon)]
    if (!soort) { if (poging === 0) return null; continue }   // geen bos of stad: daar staat (zoals altijd) niets
    if (typeof veiligOp === 'function' && !veiligOp(p.lat, p.lon)) continue   // te dicht bij gevaar: een andere plek
    return { soort, ...p }
  }
  return null
}
export function wildeAutomaat(lat, lon, gebiedVan, binnen = WILD_BINNEN, veiligOp = null) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || typeof gebiedVan !== 'function') return null
  const i0 = Math.floor(lat / CEL_LAT), j0 = Math.floor(lon / CEL_LON)
  let beste = null
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
    const w = wildeVanVakje(i, j, gebiedVan, veiligOp)
    if (!w) continue
    const m = afstand({ lat, lon }, w)
    if (m <= binnen && (!beste || m < beste.afstand)) beste = { ...w, afstand: Math.round(m) }
  }
  return beste
}

let bezig = null
export function laadWinkels({ adres = WINKELS_ADRES, ophalen = (...a) => fetch(...a), opnieuw = false } = {}) {
  if (bezig && !opnieuw) return bezig
  bezig = (async () => {
    try {
      const r = await ophalen(adres)
      if (!r.ok) throw new Error('HTTP ' + r.status)
      return leesWinkels(await r.json())
    } catch (e) {
      console.warn('[geomon] winkels niet geladen', e)
      bezig = null
      return null
    }
  })()
  return bezig
}
