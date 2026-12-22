// sjabloon-platform.js - SJABLOON: de regels van een platformspel (v1, 15 dec 2026). Hoort bij sjabloon-platform-ui.js.
// Stekky Studio kopieert allebei naar <id>.js en <id>-ui.js voor een platformspel; daarna komt hier het echte spel.
// Uitleg: BLAUWDRUK-PLATFORM.md. Het volledige voorbeeld is Sprongbot (sprongbot.js).
//
// 18 dec 2026: de nieuwe stenen van de platformmotor: 💖 extra leven (hoogstens MAX_LEVENS) en 🚩 checkpoint (na een
// val begin je daar opnieuw, tot het volgende level).
// Het voorbeeld "Springer": twee korte levels. Pak de munten (10 punten) en ga door de deur (50 punten). Stekels of een
// put = een leven kwijt (je hebt er 3). Na het laatste level begin je opnieuw, maar alles gaat sneller.
// Alles is gewoon rekenen (geen scherm), zodat het te testen is; het lopen en springen doet platformmotor.js.
//   nieuwSpel()                  de beginstand
//   stap(spel, dt, invoer)       dt seconden verder; invoer { links, rechts, spring }
//   punten(spel)                 de score
//   LEVELS                       de levels (uit sjabloon-platform-levels.js; tekst zoals in de kop van platformmotor.js)
import { leesLevel, maakWereld, stap as motorStap } from './platformmotor.js?v=1'
import { LEVELS } from './sjabloon-platform-levels.js?v=1'

export const LEVENS = 3, MUNT = 10, DEUR = 50, WACHT = 1, MAX_LEVENS = 5
// De levels staan in sjabloon-platform-levels.js (in een spel: <id>-levels.js), zodat de 🧱 Leveleditor in Stekky Studio ze
// kan aanvullen. Elk level: { naam: [nl, en], kaart: [rijen] }.
export { LEVELS }
const GELEZEN = LEVELS.map(l => leesLevel(l.kaart))
export const level = i => GELEZEN[i % GELEZEN.length]

// eigen: een zelfgebouwd level ({ naam, kaart }, 🛠️ of ▶ Uitproberen in Studio): één level; de deur = gewonnen
// (fase 'over', spel.gewonnen). Telt niet voor het scorebord.
// wereld (22 dec 2026): de soort spel voor de motor ({ snel, hoog, dubbel, doel, auto }, platformsoorten.js)
export function nieuwSpel({ eigen, wereld = {} } = {}) {
  const spel = { levelNr: 0, ronde: 0, levens: LEVENS, punten: 0, poging: 0, fase: 'speel', wacht: 0, gebeurt: [], wereld }
  if (eigen) { spel.eigen = { naam: String(eigen.naam || '').slice(0, 30), lv: leesLevel(eigen.kaart) }; spel.gewonnen = false }
  spel.w = maakWereld(levelVan(spel), wereld)
  return spel
}
const levelVan = spel => spel.eigen ? spel.eigen.lv : level(spel.levelNr)
export const punten = spel => spel.punten + (spel.fase === 'speel' ? spel.poging : 0)

export function stap(spel, dt, invoer = {}) {
  spel.gebeurt = []
  if (spel.fase === 'over') return spel
  if (spel.fase !== 'speel') {   // even wachten na de deur of een val, dan verder
    spel.wacht -= Math.max(0, Number(dt) || 0)
    if (spel.wacht > 0) return spel
    if (spel.fase === 'gehaald') { spel.checkpoint = null; if (++spel.levelNr >= LEVELS.length) { spel.levelNr = 0; spel.ronde++ } }
    spel.w = maakWereld(levelVan(spel), { ...spel.wereld, tempo: 1 + spel.ronde * 0.12, start: spel.checkpoint || null })
    spel.poging = 0; spel.fase = 'speel'; spel.gebeurt.push('begin')
    return spel
  }
  const w = motorStap(spel.w, dt, invoer)
  for (const g of w.gebeurt) {
    if (g === 'munt') spel.poging += MUNT
    else if (g === 'hart') spel.levens = Math.min(MAX_LEVENS, spel.levens + 1)
    else if (g === 'checkpoint') spel.checkpoint = w.checkpoint ? { x: w.checkpoint.x, y: w.checkpoint.y } : null
    spel.gebeurt.push(g)
  }
  if (w.klaar) {
    spel.punten += spel.poging + DEUR; spel.poging = 0; spel.fase = 'gehaald'; spel.wacht = WACHT
    if (spel.eigen) { spel.fase = 'over'; spel.gewonnen = true; spel.gebeurt.push('over') }
  }
  else if (w.dood) {
    spel.poging = 0
    if (--spel.levens <= 0) { spel.fase = 'over'; spel.gebeurt.push('over') } else { spel.fase = 'af'; spel.wacht = WACHT }
  }
  return spel
}

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
