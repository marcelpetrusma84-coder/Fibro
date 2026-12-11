// fruitautomaatwidget.js (v1, 2 dec 2026, Marcel) - de widget 🍒 Lucky Spin op Home: de Fruitautomaat in Marcels
// kleine kast (skin 'mini'), meteen speelbaar zonder het spel te openen.
//
// In gewone woorden: zet je Lucky Spin uit de Store op Home, dan staat daar een kleine fruitautomaat. Tik op Draai (of
// trek aan de hendel) en de rollen draaien. Ben je 18+, dan speel je met je casino-tokens (de server draait, net als in
// het spel); onder de 18 gewoon voor de lol, zonder iets over tokens. Het spel zelf staat in fruitautomaat-ui.js.
import { maakFruitautomaat } from './fruitautomaat-ui.js?v=15'
import { maakCasino } from './casino.js?v=8'
import { benIkVolwassen } from './leeftijd.js?v=1'

export function tekenFruitautomaatWidget(c, { supabase = null } = {}) {
  let casino = null
  try { casino = supabase && benIkVolwassen() !== false ? maakCasino({ supabase, spel: 'fruitautomaat' }) : null } catch (e) { casino = null }
  c.style.display = 'flex'; c.style.alignItems = 'center'; c.style.justifyContent = 'center'
  return maakFruitautomaat(c, { casino, skin: 'mini' })
}
