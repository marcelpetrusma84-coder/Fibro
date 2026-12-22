// sjabloon-platform-ui.js - SJABLOON voor een platformspel (v2, 22 dec 2026). Stekky Studio kopieert dit naar <id>-ui.js.
// Hier staat alleen wat van dit ene spel is: naam, plaatjes, knoppen en soort. Al het andere (lopen, tekenen, knoppen,
// geluid, scorebord, de bouwer) zit in de gedeelde basis platformspel.js: een verbetering daar zit meteen in elk spel.
// De regels: sjabloon-platform.js. De levels: sjabloon-platform-levels.js. Uitleg: BLAUWDRUK-PLATFORM.md.
import * as regels from './sjabloon-platform.js?v=1'
import { maakPlatformspel } from './platformspel.js?v=1'

// STUDIO: de installeerscripts vullen deze regels in (laat elke const op één regel staan)
const SPEL_ID = 'sjabloonplatform'
const NAAM = 'Springer'
const ICOON = '🕹️'
// de plaatjes van de vakjes, de bewegende speler en het decor (platformbeeld.js; paden vanaf dit bestand)
const BEELD = null
// de knoppen op het scherm (platformknoppen.js): { lopen: 'kruis', knoppen: [{ actie: 'spring', beeld: 'a' }, ...] }
const BESTURING = null
// de soort spel (platformsoorten.js): { soort, snel, hoog, dubbel, doel, auto }
const STIJL = null

Object.assign(window.FIBRO_EN ||= {}, { Springer: 'Jumper' })
const spel = maakPlatformspel({ id: SPEL_ID, naam: NAAM, icoon: ICOON, basis: import.meta.url, regels, beeld: BEELD, besturing: BESTURING, stijl: STIJL })
export const { start, speelLevelProef, kanGehaald, kanGehaaldLos, LEVELS, EDITOR_PALET } = spel
