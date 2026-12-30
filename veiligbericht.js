// veiligbericht.js - elk spelbericht van een ander eerst schoonmaken (30 dec 2026, na de controle van dusty van Tweakers).
//
// In gewone woorden: een spelbericht komt van het toestel van een ander. Dat kan een aangepaste app zijn, die er
// stukjes webpagina (HTML) in zet. Zet een spel zo'n stukje op het scherm, dan kan het van alles op jouw toestel. Een stukje
// webpagina begint altijd met het teken <. Daarom maken we daar ‹ van, in elke tekst in het bericht. Zo blijft het
// gewoon tekst, ook als een spel zelf vergeet het netjes te maken (esc).
// Dit gebeurt op de drie plekken waar spelberichten binnenkomen, dus voor alle spellen tegelijk:
//   spelverbinding.js (de chat), groepkaartspel.js (de groep) en spelnet.js (rechtstreeks, p2p).
// Komt er ooit een vierde plek bij, gebruik hem daar ook (tests/spelbouwstenen/test-veiligbericht.mjs let erop).
//
//   veiligBericht(bericht) -> hetzelfde bericht, met alle teksten schoon. Getallen, ja/nee en leeg blijven hetzelfde;
//                             te diep genest (een bom) wordt leeg gemaakt.
const MAX_DIEP = 40
const schoon = t => t.includes('<') ? t.replaceAll('<', '‹') : t

export function veiligBericht(x, diep = 0) {
  if (typeof x === 'string') return schoon(x)
  if (!x || typeof x !== 'object' || ArrayBuffer.isView(x) || x instanceof ArrayBuffer) return x
  if (diep >= MAX_DIEP) return null
  if (Array.isArray(x)) {
    for (let i = 0; i < x.length; i++) { const n = veiligBericht(x[i], diep + 1); if (n !== x[i]) x[i] = n }
    return x
  }
  for (const k of Object.keys(x)) {
    const n = veiligBericht(x[k], diep + 1), sleutel = schoon(k)
    if (sleutel !== k) { delete x[k]; x[sleutel] = n } else if (n !== x[k]) x[k] = n
  }
  return x
}
