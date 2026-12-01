// geomonwinkels.js (v2, 1 dec 2026, Marcel) - staat er een supermarkt of drogist vlakbij? (voor de automaten van Geomon)
//
// In gewone woorden: de app heeft een lijst met alle supermarkten en drogisterijen van Nederland
// (assets/geomon/nl-winkels.json, gemaakt door tests/gen/geomon_gebieden.py uit OpenStreetMap). De telefoon haalt die
// één keer op en kijkt zelf of je ergens vlakbij staat. Je locatie gaat nergens naartoe.
//   laadWinkels()                 de lijst ophalen (daarna uit het geheugen); lukt het niet, dan null
//   leesWinkels(json)             { supermarkt: [[lat, lon], ...], drogist: [...] } in graden
//   dichtbij(winkels, lat, lon)   de dichtstbijzijnde winkel binnen 40 meter: { soort, afstand } of null
//   dichtbijKerkhof(winkels, lat, lon)  een kerkhof binnen 150 meter van zijn rand: { index, afstand } of null (v2: daar zweven de
//                                 geesten van overleden geomon)
// Gegevens: © OpenStreetMap-bijdragers (ODbL).
import { afstand } from './geomonradar.js?v=1'

export const WINKELS_ADRES = './assets/geomon/nl-winkels.json?v=2'
export const BINNEN = 40        // meter: dan staat de automaat voor je klaar
export const SOORTEN = ['supermarkt', 'drogist']
export const KERKHOF_BINNEN = 150   // meter (het midden van een kerkhof; een kerkhof is groot)

export function leesWinkels(json) {
  const d = typeof json === 'string' ? JSON.parse(json) : json
  const schaal = Number(d?.schaal) || 1e5
  const uit = {}
  for (const s of [...SOORTEN, 'kerkhof']) {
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
      if (m <= binnen && (!beste || m < beste.afstand)) beste = { soort: s, afstand: Math.round(m) }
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
