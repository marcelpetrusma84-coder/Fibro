// sjabloon-platform.js - SJABLOON: de regels van een platformspel (v2, 22 dec 2026). Hoort bij sjabloon-platform-ui.js.
// Stekky Studio kopieert dit naar <id>.js. De regels zelf zijn gedeeld met alle platformspellen (platformregels.js); hier
// horen ze alleen bij de levels van dit spel (sjabloon-platform-levels.js, in een spel: <id>-levels.js).
import { maakRegels } from './platformregels.js?v=1'
import { LEVELS } from './sjabloon-platform-levels.js?v=1'

export { LEVELS }
export const { level, nieuwSpel, stap, punten, bot, LEVENS, MUNT, DEUR, WACHT, MAX_LEVENS } = maakRegels(LEVELS)
