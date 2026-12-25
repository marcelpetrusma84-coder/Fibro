// zaadje.js (v2, 25 dec 2026; v1 15 dec 2026) - willekeur die je kunt herhalen: met hetzelfde "zaadje" krijg je precies dezelfde reeks.
// Uit Runner & Gunner (daar rennen twee spelers zo op precies dezelfde baan); voor elk spel met een baan of level die
// bij twee spelers hetzelfde moet zijn (BLAUWDRUK-PLATFORM.md, "Wedstrijd").
//
// In gewone woorden:
//   seedUit(tekst)  maakt van een tekst (bijvoorbeeld de naam van het spelkanaal) een getal (FNV-1a). Dezelfde tekst =
//                   hetzelfde getal, op elke telefoon.
//   rng(seed)       geeft een functie die steeds een volgend getal tussen 0 en 1 geeft (mulberry32): dezelfde seed =
//                   dezelfde reeks. Gebruik hem in plaats van Math.random als het bij iedereen hetzelfde moet zijn.
//   kies(r, lijst)  één uit een lijst, met zo'n reeks.
//
// v2 (25 dec 2026, Marcel; uit OpenDuelyst): het zaadje in de stand zelf. Dan zit het toeval in je bewaarde potje en in
// de stand die naar de andere telefoon gaat, en doet een kopie (de computer die een zet uitprobeert) precies hetzelfde.
//   volgendToeval(stand)    een getal van 0 tot 1; het zaadje staat in stand.zaad en schuift op (zelfde rekenwerk als rng)
//   kiesUit(stand, lijst)   een willekeurig ding uit de lijst (null als hij leeg is)
//   schudMet(stand, lijst)  de lijst door elkaar (dezelfde lijst)
//   schud(r, lijst)         de lijst door elkaar met een reeks van rng()
//   nieuwZaad()             een nieuw zaadje (voor een nieuw potje)
export function seedUit(tekst) {
  let h = 0x811c9dc5
  tekst = String(tekst == null ? '' : tekst)
  for (let i = 0; i < tekst.length; i++) { h ^= tekst.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h | 0
}
export function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
export const kies = (r, lijst) => lijst[Math.floor(r() * lijst.length) % lijst.length]

export function volgendToeval(stand) {
  let t = (stand.zaad = ((stand.zaad >>> 0) + 0x6D2B79F5) >>> 0)
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const kiesUit = (stand, lijst) => (lijst.length ? lijst[Math.floor(volgendToeval(stand) * lijst.length)] : null)
export function schud(r, lijst) {
  for (let i = lijst.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[lijst[i], lijst[j]] = [lijst[j], lijst[i]] }
  return lijst
}
export const schudMet = (stand, lijst) => schud(() => volgendToeval(stand), lijst)
export const nieuwZaad = () => Math.floor(Math.random() * 4294967296) >>> 0
