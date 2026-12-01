// salonspelers.js (1 dec 2026, Marcel): de tegenspelers van de Salon - twaalf figuren uit de Gilded Age, elk met een
// rond portret (assets/poker/spelers/<id>.webp, 128 x 128, rond en doorzichtig). Poker gebruikt ze als computerspelers;
// andere casinospellen kunnen ze ook gebruiken.
//
//   import { SALON_SPELERS, kiesSalonSpelers, salonPlaatje } from './salonspelers.js?v=1'
//   kiesSalonSpelers(3)          drie verschillende, willekeurig: [{ id, naam, bijnaam, volledig }, ...]
//   kiesSalonSpelers(3, rnd)     met je eigen toevalsgetal (0..1), bv. voor een test
//   salonPlaatje('thomas')       het adres van het portret
export const SALON_SPELERS = [
  { id: 'thomas', naam: 'Thomas', bijnaam: 'Top Hat' },
  { id: 'dorothy', naam: 'Dorothy', bijnaam: 'Diamond' },
  { id: 'greg', naam: 'Greg', bijnaam: 'Green Jacket' },
  { id: 'bartholomew', naam: 'Bartholomew', bijnaam: 'Bowler' },
  { id: 'michael', naam: 'Michael', bijnaam: 'Mustache' },
  { id: 'fiona', naam: 'Fiona', bijnaam: 'Flapper' },
  { id: 'ted', naam: 'Ted', bijnaam: 'Tweed' },
  { id: 'flora', naam: 'Flora', bijnaam: 'Feather' },
  { id: 'charlie', naam: 'Charlie', bijnaam: 'Choker' },
  { id: 'grace', naam: 'Grace', bijnaam: 'Gibson' },
  { id: 'cornelius', naam: 'Cornelius', bijnaam: 'Cavalier' },
  { id: 'clara', naam: 'Clara', bijnaam: 'Cameo' }
].map(s => ({ ...s, volledig: s.bijnaam + ' ' + s.naam }))

export const salonPlaatje = id => new URL('./assets/poker/spelers/' + id + '.webp?v=1', import.meta.url).href

export function kiesSalonSpelers(n, rnd = Math.random) {
  const pot = SALON_SPELERS.slice()
  for (let i = pot.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pot[i], pot[j]] = [pot[j], pot[i]] }
  return pot.slice(0, Math.max(0, Math.min(n, pot.length)))
}
