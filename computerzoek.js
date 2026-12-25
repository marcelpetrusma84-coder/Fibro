// computerzoek.js - een computerspeler voor een beurtspel (25 dec 2026, Marcel; uit OpenDuelyst). Hij probeert elke
// zet op een kopie van de stand en kiest de zet waarna het er voor hem het best uitziet. Wat "goed" is, zegt het spel
// zelf met een waarde-functie. Zo krijgt elk beurtspel makkelijk, normaal en moeilijk zonder eigen zoekwerk.
//
//   besteZet(stand, speler, {
//     zetten(stand, speler)       alle zetten die nu kunnen
//     doe(kopie, speler, zet)     doe de zet op de kopie; true = gelukt (een fout telt als niet gelukt)
//     waarde(stand, speler)       hoe goed staat speler ervoor (hoger = beter)
//     kopie(stand)                een losse kopie (standaard: via JSON)
//     gewonnen(stand, speler)     true = deze zet wint meteen: die nemen we
//     bonus(stand, speler, zet, na)  extra waarde voor een zet (of Infinity = winnend), bv. een stap vooruitkijken
//     toeval(stand)               een getal van 0 tot 1 (met zaadje.js: s => volgendToeval(s)); standaard Math.random
//     niveau                      'makkelijk' | 'normaal' | 'moeilijk'
//     ruis                        per niveau hoeveel toeval er bij de waarde komt (makkelijk kiest zo soms iets slechters)
//     marge                       per niveau: hoeveel slechter dan nu mag een zet zijn (anders: null = niets doen)
//     passen                      false = altijd een zet kiezen (ook als niets doen beter is)
//     uitspelen                   moeilijk: speel voor zoveel beste zetten de rest van de beurt uit (0 = niet)
//     nogAanZet(stand, speler)    voor het uitspelen: is speler nog aan de beurt?
//     maxStappen                  voor het uitspelen: hoogstens zoveel zetten
//   })  → de zet, of null (niets meer te doen: beurt klaar)
//
//   heleBeurt(stand, speler, opties, { max, klaar(stand) }) speelt zetten tot er niets meer is; geeft het aantal zetten
export const RUIS = { makkelijk: 14, normaal: 5, moeilijk: 0 }
export const MARGE = { makkelijk: 6, normaal: 0.5, moeilijk: 0.5 }
const jsonKopie = s => JSON.parse(JSON.stringify(s))

export function besteZet(stand, speler, opties) {
  const { zetten, doe, waarde, kopie = jsonKopie, gewonnen = () => false, bonus = null, toeval = () => Math.random(),
    niveau = 'normaal', ruis = RUIS, marge = MARGE, passen = true, uitspelen = 4, nogAanZet = null, maxStappen = 10, _diep = false } = opties
  const lijst = zetten(stand, speler)
  if (!lijst.length) return null
  const nu = waarde(stand, speler)
  let best = null, bestW = -Infinity
  const kandidaten = []
  for (const z of lijst) {
    const k = kopie(stand)
    let gelukt = false
    try { gelukt = doe(k, speler, z) } catch (e) { gelukt = false }
    if (!gelukt) continue
    if (gewonnen(k, speler)) return z
    let w = waarde(k, speler)
    if (bonus) { const b = bonus(stand, speler, z, k); if (b === Infinity) return z; w += b || 0 }
    w += (toeval(stand) - 0.5) * (ruis[niveau] ?? 0)
    kandidaten.push({ z, w, k })
    if (w > bestW) { bestW = w; best = z }
  }
  // Moeilijk: speel voor de beste zetten de rest van de beurt uit en kijk wat er aan het eind overblijft.
  if (niveau === 'moeilijk' && uitspelen > 0 && nogAanZet && !_diep && kandidaten.length > 1) {
    kandidaten.sort((a, b) => b.w - a.w)
    let rbest = null, rw = -Infinity
    for (const { z, k } of kandidaten.slice(0, uitspelen)) {
      let n = 0
      while (n++ < maxStappen && !gewonnen(k, speler) && nogAanZet(k, speler)) {
        const z2 = besteZet(k, speler, { ...opties, _diep: true })
        if (!z2) break
        try { if (!doe(k, speler, z2)) break } catch (e) { break }
      }
      const w = waarde(k, speler)
      if (w > rw) { rw = w; rbest = z }
    }
    return !passen || rw > nu - (marge[niveau] ?? 0.5) ? rbest : null
  }
  if (!best) return null
  if (passen && bestW < nu - (marge[niveau] ?? 0.5)) return null
  return best
}

export function heleBeurt(stand, speler, opties, { max = 40, klaar = () => false } = {}) {
  let n = 0
  while (n < max && !klaar(stand)) {
    const z = besteZet(stand, speler, opties)
    if (!z) break
    let gelukt = false
    try { gelukt = opties.doe(stand, speler, z) } catch (e) { gelukt = false }
    if (!gelukt) break
    n++
  }
  return n
}
