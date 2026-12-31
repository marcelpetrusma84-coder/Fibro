// tweedetoestel.js - op een leeg tweede toestel blijft je echte Home heel (31 dec 2026, Marcel: zijn Home op de pc was leeg).
//
// In gewone woorden: je Home (widgets, foto's, stickers) staat op het toestel waar je hem maakte, niet op de server. Log je
// ergens anders in, dan is Home daar leeg. Dat toestel stuurde die lege Home ook naar je vrienden, en dan verdwenen daar je
// widgets en stickers tot je telefoon weer verbinding had. Nu:
//   - een toestel waar nog nooit een Home stond, stuurt niets van je Home (sync.js, de postbus en de profielversie);
//   - was je sleutel hier niet, dan is dit zeker niet je eerste toestel: dan krijgt het een merkje. Zet je er later een spel
//     uit de Store op, dan gaat er nog steeds niets naar vrienden;
//   - pas als je op Profiel zelf Opslaan kiest en ja zegt op de vraag, is dit je Home (merkje weg);
//   - haalde je je Home hier uit de reservekopie en gebruik je je andere toestel ook nog, dan kijkt dit toestel mee: het
//     merkje is dan 'volgt'. Je ziet je Home, maar er gaat niets naar vrienden (hier staan je foto's niet).
// Alleen localStorage, geen scherm. Test: tests/sync/test-tweedetoestel.mjs en tests/tools/proef536.py
//
//   zetMerkje(ls, uid)          merk dit toestel, als er niets op Home staat (inloggen zonder sleutel, sleutel teruggezet)
//   laatVolgen(ls, uid)         dit toestel laat voortaan de Home uit de reservekopie zien (reservekopie.js)
//   isTweedeToestel(ls, uid)    heeft dit toestel een merkje?      volgtHome(ls, uid)   en kijkt het mee?
//   haalMerkjeWeg(ls, uid)      je koos zelf: dit is nu mijn Home
//   deeltHome(ls, uid)          mag er iets van Home naar vrienden?
const MERKJE = uid => 'fibro_tweede_toestel_' + uid
const LAYOUT = uid => 'fibro_widgets_profiel_' + uid
const lees = (ls, k) => { try { return ls.getItem(k) } catch (e) { return null } }

export const heeftHome = (ls, uid) => lees(ls, LAYOUT(uid)) !== null // ook 'alles uit' telt: dat koos je zelf
// staat er echt iets op Home? (een bewaarde maar lege indeling zonder sleutel is ook een leeg toestel)
function staatErIets(ls, uid) {
  try { const l = JSON.parse(lees(ls, LAYOUT(uid)) || '[]'); return Array.isArray(l) && l.some(w => w && w.aan) } catch (e) { return false }
}
export const volgtHome = (ls, uid) => lees(ls, MERKJE(uid)) === 'volgt'
export const isTweedeToestel = (ls, uid) => lees(ls, MERKJE(uid)) === '1' || volgtHome(ls, uid)
export function zetMerkje(ls, uid) {
  if (volgtHome(ls, uid)) return true // blijft meekijken
  if (!uid || staatErIets(ls, uid)) return false
  try { ls.setItem(MERKJE(uid), '1'); return true } catch (e) { return false }
}
export function laatVolgen(ls, uid) { try { ls.setItem(MERKJE(uid), 'volgt'); return true } catch (e) { return false } }
export function haalMerkjeWeg(ls, uid) { try { ls.removeItem(MERKJE(uid)) } catch (e) {} }
export const deeltHome = (ls, uid) => !!uid && heeftHome(ls, uid) && !isTweedeToestel(ls, uid)
