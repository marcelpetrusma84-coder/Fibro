// platformregels.js (v1, 22 dec 2026, Marcel) - de GEDEELDE REGELS van elk platformspel uit Stekky Studio (eerst had elk spel
// een eigen kopie). Hoort bij platformspel.js. Pak munten (10 punten) en ga door de deur (50 punten). Stekels, een put of
// een vijand = een leven kwijt (je hebt er 3). Na het laatste level begin je opnieuw, maar alles gaat sneller.
// 💖 is een extra leven (hoogstens MAX_LEVENS); 🚩 = na een val begin je daar opnieuw, tot het volgende level.
// Alles is gewoon rekenen (geen scherm), zodat het te testen is; het lopen en springen doet platformmotor.js.
//   maakRegels(LEVELS)           de regels voor deze levels: { LEVELS, level, nieuwSpel, stap, punten, bot, LEVENS, ... }
//   nieuwSpel()                  de beginstand
//   stap(spel, dt, invoer)       dt seconden verder; invoer { links, rechts, spring, ... }
//   punten(spel)                 de score
import { leesLevel, maakWereld, stap as motorStap } from './platformmotor.js?v=1'

export const LEVENS = 3, MUNT = 10, DEUR = 50, WACHT = 1, MAX_LEVENS = 5

export function maakRegels(LEVELS) {
  const GELEZEN = LEVELS.map(l => leesLevel(l.kaart))
  const level = i => GELEZEN[i % GELEZEN.length]

  // eigen: een zelfgebouwd level ({ naam, kaart }, 🛠️ of ▶ Uitproberen in Studio): één level; de deur = gewonnen
  // (fase 'over', spel.gewonnen). Telt niet voor het scorebord.
  // wereld (22 dec 2026): de soort spel voor de motor ({ snel, hoog, dubbel, doel, auto }, platformsoorten.js)
  function nieuwSpel({ eigen, wereld = {} } = {}) {
    const spel = { levelNr: 0, ronde: 0, levens: LEVENS, punten: 0, poging: 0, fase: 'speel', wacht: 0, gebeurt: [], wereld }
    if (eigen) { spel.eigen = { naam: String(eigen.naam || '').slice(0, 30), lv: leesLevel(eigen.kaart) }; spel.gewonnen = false }
    spel.w = maakWereld(levelVan(spel), wereld)
    return spel
  }
  const levelVan = spel => spel.eigen ? spel.eigen.lv : level(spel.levelNr)
  const punten = spel => spel.punten + (spel.fase === 'speel' ? spel.poging : 0)

  function stap(spel, dt, invoer = {}) {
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
  function bot() { return { ontvang() {}, stop() {} } }

  return { LEVELS, level, nieuwSpel, stap, punten, bot, LEVENS, MUNT, DEUR, WACHT, MAX_LEVENS }
}
