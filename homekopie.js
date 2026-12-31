// homekopie.js (31 dec 2026, Marcel: 'mijn home op mijn pc is leeg'): wat van je Home gaat mee in de reservekopie?
//
// In gewone woorden: alles wat klein is. Je indeling, je widgets met hun tekst (quote, poll, afteltimer, radio, ...), de
// titels bij je foto's, je blokstijl en lettertype, en je naam en bio. Kleuren, mood en je profielfoto staan al op de server.
// Niet: foto's, eigen stickers, muziek en video (te groot), en niet de plaats van je weerwidget (die zegt waar je bent).
//
// Maak je een nieuwe tekstwidget die iets bewaart als <naam>_<jouw id>? Zet de naam dan hieronder bij WIDGETS (en in
// KLEIN_WIDGETS van sync.js). tests/security/test-reservekopie.mjs kijkt of die twee lijsten gelijk zijn.
//   isHomeSleutel(k, uid)   hoort deze sleutel uit localStorage bij je Home?
//   telHome(d)              hoeveel widgets staan er aan? (0 = een lege Home, die gaat niet mee)
export const WIDGETS = ['quote', 'aftel', 'optel', 'poll', 'quiz', 'peertube', 'muziekwidget', 'radio', 'rss', 'mastodon', 'mix']
const INDELING = ['fibro_widgets_profiel_', 'fibro_widgets_home_']
const LOS = ['fibro_blokstijl', 'fibro_lettertype']

export function isHomeSleutel(k, uid) {
  if (!k || !uid) return false
  if (LOS.includes(k)) return true
  if (!k.endsWith('_' + uid)) return false
  const naam = k.slice(0, -uid.length)
  return INDELING.includes(naam) || naam === 'fibro_profiel_' || WIDGETS.includes(naam.slice(0, -1)) || /^pfoto_[a-z0-9_]+_titel_$/.test(naam)
}

export function telHome(d) {
  let n = 0
  for (const [k, w] of Object.entries(d)) {
    if (!INDELING.some(i => k.startsWith(i))) continue
    try { const l = JSON.parse(w); if (Array.isArray(l)) n += l.filter(x => x && x.aan).length } catch (e) {}
  }
  return n
}
