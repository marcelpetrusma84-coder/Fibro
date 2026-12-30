// storegroepen.js (30 dec 2026, Marcel) - hoe de games in de Stekky Store staan: drie grote bovenaan, daaronder kopjes.
//
//   UITGELICHT              de grote kaarten bovenaan: id en plaatje (assets/store/, gemaakt met tests/gen/store_platen.py)
//   GROEPEN                 de kopjes, op volgorde: { id, titel, sub }
//   groepVan(item)          in welk kopje een spel staat. Een nieuw spel uit Stekky Studio komt er vanzelf bij: een kaartspel bij
//                           Kaarten, een beurtspel bij Strategie, de rest bij Actie. Ergens anders? Zet het in PLEK.
//   spelersVan(item)        { alleen, samen }: speel je het alleen, met een vriend, of allebei?
//   indeling(items, samen)  { uitgelicht: [...], groepen: [{ ...groep, items }] }; samen = alleen wat je met een vriend kunt spelen.
//                           Elk spel staat er precies één keer in, en lege kopjes vallen weg.
import { studioSpel } from './studio-spellen.js?v=92'

export const UITGELICHT = [
  { id: 'hexgl', plaat: 'assets/store/hexgl.webp?v=1' },
  { id: 'isocity', plaat: 'assets/store/isocity.webp?v=1' },
  { id: 'edelmijn', plaat: 'assets/store/edelmijn.webp?v=1' },
]
export const GROEPEN = [
  { id: 'geomon', titel: 'Geomon', sub: 'Vang, verzorg en vecht' },
  { id: 'puzzel', titel: 'Puzzels', sub: 'Rustig nadenken' },
  { id: 'actie', titel: 'Actie', sub: 'Snelle vingers' },
  { id: 'strategie', titel: 'Strategie', sub: 'Slim plannen' },
  { id: 'kaart', titel: 'Kaarten', sub: 'Aan de kaarttafel' },
  { id: 'casino', titel: 'Casino', sub: 'Met speelgeld, nooit met echt geld' },
]
const PLEK = {
  geomon: 'geomon', geomonarena: 'geomon',
  sudoku: 'puzzel', tegels2048: 'puzzel', parity: 'puzzel', edelmijn: 'puzzel',
  sprongbot: 'actie', torenbouw: 'actie', hexgl: 'actie',
  isocity: 'strategie', elematter: 'strategie', tanks: 'strategie', duelyst: 'strategie',
  patience: 'kaart', koningsjacht: 'kaart',
  eenentwintigen: 'casino', pokertexasholdem: 'casino', videopoker: 'casino', fruitautomaat: 'casino', luckyspin: 'casino',
}
const SOORT = { kaart: 'kaart', beurt: 'strategie', bord: 'strategie' }
export const groepVan = item => PLEK[item.id] || SOORT[studioSpel(item.id)?.soort] || (studioSpel(item.id) ? 'actie' : 'kaart')
export function spelersVan(item) {
  if (item.soort === 'widget') return { alleen: true, samen: item.id === 'geomon' }   // Geomon: buiten samen lopen en vechten
  const s = studioSpel(item.id)
  return s ? { alleen: !!s.met.computer, samen: !!s.met.vriend } : { alleen: true, samen: true }   // Pesten, Toepen, Black Jack, Koningsjacht
}
export function indeling(items, samen = false) {
  const over = samen ? items.filter(i => spelersVan(i).samen) : items.slice()
  const uitgelicht = UITGELICHT.map(u => ({ item: over.find(i => i.id === u.id), plaat: u.plaat })).filter(u => u.item)
  const rest = over.filter(i => !uitgelicht.some(u => u.item === i))
  return { uitgelicht, groepen: GROEPEN.map(g => ({ ...g, items: rest.filter(i => groepVan(i) === g.id) })).filter(g => g.items.length) }
}
