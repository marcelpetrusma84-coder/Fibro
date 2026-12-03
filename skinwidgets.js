// skinwidgets.js (v1, 3 dec 2026, Marcel) - welke widgets skins hebben (voor Stekky Studio: 🎨 Skin maken).
// Elke widget met skins heeft een bestand <widget>skins.js in de vorm van skinmaker.js. Een nieuwe widget met skins?
// Zet hem hier erbij; tests/ui/test-skins.mjs kijkt na dat elk *skins.js in deze lijst staat.
import * as radio from './radioskins.js?v=3'
import * as muziek from './muziekskins.js?v=1'

export const SKIN_WIDGETS = [
  { ...radio.WIDGET, bestand: 'radioskins.js', map: 'radioskins', mod: radio },
  { ...muziek.WIDGET, bestand: 'muziekskins.js', map: 'muziekskins', mod: muziek },
]
export const skinWidget = id => SKIN_WIDGETS.find(w => w.id === id) || null
