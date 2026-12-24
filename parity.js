// parity.js - de spelregels van Parity (24 dec 2026, Marcel). Hoort bij parity-ui.js (het scherm) en parity-levels.js.
//
// Overgenomen uit "Parity" van Abe Fehr (https://github.com/abejfehr/parity, scripts/modules/Board.js, MIT-licentie;
// de volledige licentietekst staat in de kop van parity-levels.js): een bord van 3 x 3 getallen, één vakje is gekozen;
// verplaats je de keuze, dan krijgt het vakje waar je naartoe gaat er 1 bij (een zwart vakje: 1 eraf). Alle negen
// gelijk = level gehaald. Omgezet naar een module zonder scherm, zodat het in Node te testen is.
//
//   level(n)                 het spel aan het begin van level n (1 tot en met 100)
//   stap(spel, richting)     'links', 'rechts', 'boven' of 'onder'; geeft een nieuw spel terug (of hetzelfde als je
//                            tegen de rand loopt), met spel.laatste = { x, y, waarde }
//   naar(spel, x, y)         hetzelfde, maar dan door op een vakje ernaast te tikken (anders: hetzelfde spel)
//   gehaald(spel)            zijn alle negen gelijk?
//   speelOplossing(n)        speelt de oplossing van het origineel na (voor de test); null als er geen is
import { LEVELS } from './parity-levels.js?v=1'

export const AANTAL = LEVELS.length
export const MAAT = 3
export const ZWART_VANAF = LEVELS.findIndex(l => l[1]) + 1     // het eerste level met zwarte vakjes (51)
export const RICHTINGEN = { links: { x: -1, y: 0 }, rechts: { x: 1, y: 0 }, boven: { x: 0, y: -1 }, onder: { x: 0, y: 1 } }
const LETTER = { l: 'links', r: 'rechts', u: 'boven', d: 'onder' }

export function level(n) {
  const l = LEVELS[n - 1]
  if (!l) return null
  const [getallen, kleuren, x, y] = l
  return { nummer: n, getallen: getallen.slice(), zwart: [...Array(9)].map((_, i) => kleuren[i] === 'b'), x, y, stappen: 0, laatste: null }
}

export const waarde = (spel, x, y) => spel.getallen[y * MAAT + x]
export const isZwart = (spel, x, y) => spel.zwart[y * MAAT + x]
export const gehaald = (spel) => spel.getallen.every(g => g === spel.getallen[0])

export function stap(spel, richting) {
  const v = RICHTINGEN[richting]
  if (!v || gehaald(spel)) return spel
  const x = spel.x + v.x, y = spel.y + v.y
  if (x < 0 || x >= MAAT || y < 0 || y >= MAAT) return spel
  const i = y * MAAT + x
  const getallen = spel.getallen.slice()
  getallen[i] += spel.zwart[i] ? -1 : 1
  return { ...spel, getallen, x, y, stappen: spel.stappen + 1, laatste: { x, y, waarde: getallen[i] } }
}

// Tikken op een vakje direct naast de keuze (niet schuin) = daarheen stappen.
export function naar(spel, x, y) {
  const dx = x - spel.x, dy = y - spel.y
  if (Math.abs(dx) + Math.abs(dy) !== 1) return spel
  return stap(spel, dx === 1 ? 'rechts' : dx === -1 ? 'links' : dy === 1 ? 'onder' : 'boven')
}

export function speelOplossing(n) {
  const l = LEVELS[n - 1]
  if (!l || !l[4]) return null
  let s = level(n)
  for (const c of l[4]) s = stap(s, LETTER[c])
  return s
}

// Hoe ver ben je (bewaard op het toestel): het hoogste level dat je gehaald hebt.
export function leesVoortgang(tekst) {
  try { const o = JSON.parse(tekst || 'null'); const n = Math.floor(Number(o && o.gehaald)); return n >= 0 && n <= AANTAL ? n : 0 } catch (e) { return 0 }
}
// Het level om mee verder te gaan: het eerste dat je nog niet hebt (na level 100 blijf je op 100).
export const volgendLevel = (gehaaldTot) => Math.min(AANTAL, gehaaldTot + 1)

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
