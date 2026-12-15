// sjabloon-platform.js - SJABLOON: de regels van een platformspel (v1, 15 dec 2026). Hoort bij sjabloon-platform-ui.js.
// Stekky Studio kopieert allebei naar <id>.js en <id>-ui.js voor een platformspel; daarna komt hier het echte spel.
// Uitleg: BLAUWDRUK-PLATFORM.md. Het volledige voorbeeld is Sprongbot (sprongbot.js).
//
// Het voorbeeld "Springer": twee korte levels. Pak de munten (10 punten) en ga door de deur (50 punten). Stekels of een
// put = een leven kwijt (je hebt er 3). Na het laatste level begin je opnieuw, maar alles gaat sneller.
// Alles is gewoon rekenen (geen scherm), zodat het te testen is; het lopen en springen doet platformmotor.js.
//   nieuwSpel()                  de beginstand
//   stap(spel, dt, invoer)       dt seconden verder; invoer { links, rechts, spring }
//   punten(spel)                 de score
//   LEVELS                       de levels als tekst (zie de kop van platformmotor.js: # - ^ o x D S)
import { leesLevel, maakWereld, stap as motorStap } from './platformmotor.js?v=1'

export const LEVENS = 3, MUNT = 10, DEUR = 50, WACHT = 1
export const LEVELS = [
  ['##########################',
   '#........................#',
   '#........................#',
   '#.............oo.........#',
   '#............####........#',
   '#.......o...........o....#',
   '#......---.........---...#',
   '#.S.........x..........D.#',
   '######...#################',
   '######^^^#################'],
  ['##############################',
   '#............................#',
   '#.................o.o........#',
   '#................-----.......#',
   '#..........o.o...............#',
   '#.........#####..........o...#',
   '#.....o..................--..#',
   '#.S..###.......x.x.........D.#',
   '#######.....###########.######',
   '#######^^^^^###########^######'],
]
const GELEZEN = LEVELS.map(l => leesLevel(l))
export const level = i => GELEZEN[i % GELEZEN.length]

export function nieuwSpel() {
  const spel = { levelNr: 0, ronde: 0, levens: LEVENS, punten: 0, poging: 0, fase: 'speel', wacht: 0, gebeurt: [] }
  spel.w = maakWereld(level(0))
  return spel
}
export const punten = spel => spel.punten + (spel.fase === 'speel' ? spel.poging : 0)

export function stap(spel, dt, invoer = {}) {
  spel.gebeurt = []
  if (spel.fase === 'over') return spel
  if (spel.fase !== 'speel') {   // even wachten na de deur of een val, dan verder
    spel.wacht -= Math.max(0, Number(dt) || 0)
    if (spel.wacht > 0) return spel
    if (spel.fase === 'gehaald' && ++spel.levelNr >= LEVELS.length) { spel.levelNr = 0; spel.ronde++ }
    spel.w = maakWereld(level(spel.levelNr), { tempo: 1 + spel.ronde * 0.12 })
    spel.poging = 0; spel.fase = 'speel'; spel.gebeurt.push('begin')
    return spel
  }
  const w = motorStap(spel.w, dt, invoer)
  for (const g of w.gebeurt) { if (g === 'munt') spel.poging += MUNT; spel.gebeurt.push(g) }
  if (w.klaar) { spel.punten += spel.poging + DEUR; spel.poging = 0; spel.fase = 'gehaald'; spel.wacht = WACHT }
  else if (w.dood) {
    spel.poging = 0
    if (--spel.levens <= 0) { spel.fase = 'over'; spel.gebeurt.push('over') } else { spel.fase = 'af'; spel.wacht = WACHT }
  }
  return spel
}

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
