// geomonradar.js (v1, 1 dec 2026, Marcel) - de radar van Geomon: hoeveel heb je gelopen, en elke 100 meter een geomon.
//
// In gewone woorden: met de radar aan kijkt de telefoon waar je bent (alleen terwijl de app open is; niets op de
// achtergrond). De app telt hoeveel meter je loopt. Na elke 100 meter kom je een geomon tegen uit het gebied waar je dan
// bent (geomongebied.js). Je locatie blijft op de telefoon; hij gaat niet naar de server.
// Filters, zodat je niet "loopt" terwijl je stilzit of in de auto zit:
//   - een meting die minder nauwkeurig is dan 35 meter telt niet;
//   - kleine sprongetjes (GPS die verspringt terwijl je stilstaat) tellen niet: pas als je 20 meter (of 1,5 x de
//     onnauwkeurigheid) van het vorige punt bent, telt het stuk;
//   - sneller dan 25 km/u (auto, trein) telt niet. Fietsen telt wel.
//
// maakTeller(opties)   .punt({ lat, lon, nauwkeurig, tijd }) -> hoeveel nieuwe ontmoetingen (meestal 0 of 1)
//                      .totTot() -> meters tot de volgende geomon; .totaal() -> getelde meters
// afstand(a, b)        meters tussen twee punten
// startRadar(opPunt, opFout)  de GPS aan (watchPosition); geeft een functie terug die hem weer uitzet

export const STAP = 100

export function afstand(a, b) {
  const R = 6371000, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function maakTeller({ stap = STAP, maxNauwkeurig = 35, maxSnelheid = 7, minStap = 20 } = {}) {
  let anker = null, meter = 0, totaal = 0
  return {
    punt(p) {
      if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return 0
      const nauw = Number.isFinite(p.nauwkeurig) ? p.nauwkeurig : 0
      if (nauw > maxNauwkeurig) return 0
      const tijd = Number.isFinite(p.tijd) ? p.tijd : Date.now()
      if (!anker) { anker = { lat: p.lat, lon: p.lon, tijd }; return 0 }
      const d = afstand(anker, p)
      if (d < Math.max(minStap, nauw * 1.5)) return 0     // binnen de onnauwkeurigheid: (nog) niet verplaatst
      const sec = (tijd - anker.tijd) / 1000
      anker = { lat: p.lat, lon: p.lon, tijd }
      if (sec <= 0 || d / sec > maxSnelheid) return 0     // te snel (of de klok klopt niet): niet tellen
      meter += d; totaal += d
      let n = 0
      while (meter >= stap) { meter -= stap; n++ }
      return n
    },
    totTot: () => Math.max(0, Math.ceil(stap - meter)),
    totaal: () => totaal,
    // testmodus: doen alsof je een stuk loopt
    loop(m) { meter += m; totaal += m; let n = 0; while (meter >= stap) { meter -= stap; n++ } return n },
  }
}

export function startRadar(opPunt, opFout, geo = globalThis.navigator?.geolocation) {
  if (!geo?.watchPosition) { opFout?.('geen-gps'); return () => {} }
  let id = null
  try {
    id = geo.watchPosition(
      pos => opPunt({ lat: pos.coords.latitude, lon: pos.coords.longitude, nauwkeurig: pos.coords.accuracy, tijd: pos.timestamp || Date.now() }),
      err => opFout?.(err && err.code === 1 ? 'geweigerd' : 'onbekend'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 })
  } catch (e) { opFout?.('onbekend') }
  return () => { try { if (id !== null) geo.clearWatch(id) } catch (e) {} id = null }
}
