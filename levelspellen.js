// levelspellen.js (17 dec 2026, Marcel) - welke spellen levels hebben, voor de 🧱 Leveleditor in Stekky Studio
// (studio-level-ui.js) en het installeerscript (tests/tools/studio-level-installeer.mjs).
//   - Elk Studio-spel met platform: true (studio-spellen.js), zoals Sprongbot: levels in <id>-levels.js.
//   - Runner & Gunner (geen Studio-spel): levels in runner-gunner-levels.js.
// Per spel: { id, naam: [nl, en], icoon, levels (bestand met export const LEVELS), ui en laad() (het spel, met LEVELS en de editor-hulp:
// EDITOR_PALET, editorTegel en eventueel EDITOR_THEMAS, LEVEL_HOOGTE, nieuweLevelKaart, kanGehaald, kanGehaaldLos, NAAR_MOTOR) }.
import { STUDIO_SPELLEN } from './studio-spellen.js?v=1'

// laad(): het spel laden. 17 dec 2026: met een vast pad ('./runner-gunner-ui.js?v=1'), zodat bouw-site.mjs er de
// vingerafdruk achter zet. Met een aan elkaar geplakt pad bleef de telefoon het oude spel uit zijn geheugen gebruiken
// (Marcel zag in Studio bij Uitproberen nog het oude proefspel). Een Studio-spel krijgt s.v: de vingerafdruk van het spel.
// De levels komen uit het spel zelf (export LEVELS in de ui), want dat gaat mee in die vingerafdruk.
export const LEVEL_SPELLEN = [
  ...STUDIO_SPELLEN.filter(s => s.platform).map(s => ({ id: s.id, naam: s.naam, icoon: s.icoon, levels: s.id + '-levels.js', ui: s.id + '-ui.js',
    laad: () => import('./' + s.id + '-ui.js?v=' + s.v) })),
  { id: 'endlessrunner', naam: ['Runner & Gunner', 'Runner & Gunner'], icoon: '🏃', levels: 'runner-gunner-levels.js', ui: 'runner-gunner-ui.js',
    laad: () => import('./runner-gunner-ui.js?v=1') },
]
export const levelSpel = id => LEVEL_SPELLEN.find(s => s.id === id) || null
