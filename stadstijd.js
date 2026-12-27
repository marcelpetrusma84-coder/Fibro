// stadstijd.js - de tijdperken van Stekstad 🏙️ (27 dec 2026, Marcel: "in een tijdperk kiezen waar je mee begint, en dan
// dat het uiteindelijk een moderne stad wordt"). Alleen het rekenwerk; het beeld zit in tests/gen/isocity/tijd.ts(x).
//
// In gewone woorden: een nieuwe stad begint in de steentijd, de middeleeuwen, de tijd van stoom of modern. Heeft je stad genoeg
// inwoners, dan mag je naar het volgende tijdperk (jij kiest wanneer). De gebouwen wisselen dan één voor één. Een paar
// gebouwen mag je bewaren als monument: die blijven zoals ze zijn en maken je inwoners blijer.
//
//   TIJDEN['o' | 'm' | 's' | 'n']            { teken, naam, volgende, vanaf (inwoners voor de volgende) }
//   beginTijd(t)                       een schone tijd-stand: { nu, van, start, mon }
//   schoonTijd(t)                      een stand nakijken (oude stad, stad van een vriend); onzin = modern
//   magVerder(tijd, inwoners)          mag je naar het volgende tijdperk?
//   gaVerder(tijd, tik)                de stand na de overgang; tik = de spelklok (tikVan)
//   tijdOp(tijd, x, y, soort, tik)     in welk tijdperk het gebouw op dit vakje getekend wordt
//   zetMonument(tijd, x, y, soort, tik)  aan of uit; geeft de nieuwe stand, of null als het niet mag
//   magBouwen(t, gereedschap)          bestaat dit gebouw al in dit tijdperk?
export const TIJDEN = {
  o: { teken: '🦴', naam: 'Steentijd', volgende: 'm', vanaf: 400 },
  m: { teken: '🏰', naam: 'Middeleeuwen', volgende: 's', vanaf: 1500 },
  s: { teken: '🏭', naam: 'De tijd van stoom', volgende: 'n', vanaf: 10000 },
  n: { teken: '🏙️', naam: 'Modern', volgende: null, vanaf: 0 },
}
export const OVERGANG = 160      // zoveel tikken van de spelklok duurt het wisselen van alle gebouwen
export const MONUMENTEN = 5      // zoveel monumenten per tijdperk
const isTijd = t => t === 'o' || t === 'm' || t === 's' || t === 'n', isOud = t => isTijd(t) && t !== 'n'

export const tikVan = s => ((s.year - 2024) * 360 + (s.month - 1) * 30 + (s.day - 1)) * 30 + (s.tick || 0)
export const beginTijd = t => ({ nu: isTijd(t) ? t : 'n', van: null, start: 0, mon: [] })

export function schoonTijd(t) {
  if (!t || typeof t !== 'object' || !isTijd(t.nu)) return beginTijd('n')
  const mon = (Array.isArray(t.mon) ? t.mon : []).filter(m => m && Number.isInteger(m.x) && Number.isInteger(m.y) && isOud(m.t) && typeof m.s === 'string' && m.s.length < 40)
  return { nu: t.nu, van: isOud(t.van) ? t.van : null, start: Number.isFinite(t.start) ? t.start : 0, mon: mon.slice(0, MONUMENTEN * 3) }
}

export const magVerder = (tijd, inwoners) => !!TIJDEN[tijd.nu].volgende && inwoners >= TIJDEN[tijd.nu].vanaf
export const gaVerder = (tijd, tik) => TIJDEN[tijd.nu].volgende ? { ...tijd, van: tijd.nu, nu: TIJDEN[tijd.nu].volgende, start: tik } : tijd
export const wisselt = (tijd, tik) => !!tijd.van && tik - tijd.start < OVERGANG

const beurt = (x, y) => { let h = Math.imul(x * 73856093 ^ y * 19349663, 0x9e3779b1); return ((h ^ (h >>> 15)) >>> 0) % OVERGANG }
export const monumentOp = (tijd, x, y) => tijd.mon.find(m => m.x === x && m.y === y) || null
export function tijdOp(tijd, x, y, soort, tik) {
  if (tijd.mon.length) { const m = monumentOp(tijd, x, y); if (m && m.s === soort) return m.t }
  return wisselt(tijd, tik) && beurt(x, y) >= tik - tijd.start ? tijd.van : tijd.nu
}

const GEEN_MONUMENT = /^(grass|empty|water|road|bridge|rail|tree)$/
export function zetMonument(tijd, x, y, soort, tik) {
  const m = monumentOp(tijd, x, y)
  if (m) return { ...tijd, mon: tijd.mon.filter(n => n !== m) }
  const t = tijdOp(tijd, x, y, soort, tik)
  if (t === 'n' || GEEN_MONUMENT.test(soort) || !heeftTekening(t, soort) || tijd.mon.filter(n => n.t === t).length >= MONUMENTEN) return null
  return { ...tijd, mon: [...tijd.mon, { x, y, t, s: soort }] }
}
// gesloopt of een ander gebouw geworden: dan is het monument weg
export function ruimOp(tijd, soortOp) {
  const mon = tijd.mon.filter(m => soortOp(m.x, m.y) === m.s)
  return mon.length === tijd.mon.length ? tijd : { ...tijd, mon }
}

// ——— wat er al bestaat ———
const NIET_M = ['rail', 'rail_station', 'subway', 'subway_station', 'airport', 'space_program', 'playground_small', 'playground_large', 'mini_golf_course', 'greenhouse_garden',
  'go_kart_track', 'roller_coaster_small', 'basketball_courts', 'skate_park', 'bleachers_field', 'soccer_field_small', 'swimming_pool', 'baseball_field_small', 'football_field', 'baseball_stadium',
  'community_center', 'office_building_small']
const NIET_S = ['subway', 'subway_station', 'airport', 'mini_golf_course', 'go_kart_track', 'roller_coaster_small', 'basketball_courts', 'skate_park', 'playground_large', 'office_building_small']
const NIET = { m: new Set(NIET_M), s: new Set(NIET_S), n: new Set() }
// in de steentijd is er zo weinig, dat we opschrijven wat er WEL is
const WEL_O = new Set(['select', 'bulldoze', 'road', 'tree', 'zone_residential', 'zone_commercial', 'zone_industrial', 'zone_dezone', 'zone_land', 'zone_water', 'expand_city', 'shrink_city',
  'power_plant', 'water_tower', 'fire_station', 'police_station', 'school', 'hospital', 'university', 'museum', 'city_hall', 'amusement_park', 'marina_docks_small', 'pond_park'])
export const magBouwen = (t, gereedschap) => t === 'o' ? WEL_O.has(gereedschap) : !NIET[t] || !NIET[t].has(gereedschap)

// welke tekening op het blad (de namen van IsoCity); '=' is dezelfde als het gebouw heet. Staat het er niet bij, dan blijft
// het de gewone tekening (bomen, tuinen, een steiger: van alle tijden).
const GELIJK = ['house_small', 'house_medium', 'mansion', 'shop_small', 'shop_medium', 'factory_small', 'factory_medium', 'warehouse', 'police_station', 'fire_station', 'hospital', 'school', 'park', 'park_large',
  'tennis', 'water_tower', 'stadium', 'museum', 'amusement_park']
const HAVEN = { marina_docks_small: 'airport' }   // de haven staat op het blad van de middeleeuwen, ook voor de tijd van stoom
const BLAD = {
  // het blad van Marcel (steentijd.py); 'boerderij' is de helft van de kleine fabrieken, net als in het gewone spel
  o: { ...HAVEN, ...Object.fromEntries(GELIJK.filter(g => !['park', 'park_large', 'tennis', 'stadium'].includes(g)).map(g => [g, g])), apartment_low: 'residential', apartment_high: 'residential', office_low: 'shop_medium',
    office_high: 'commercial', mall: 'commercial', factory_large: 'factory_medium', power_plant: 'power_plant', university: 'university', city_hall: 'city_hall', boerderij: 'factory_large' },
  m: { ...HAVEN, ...Object.fromEntries(GELIJK.map(g => [g, g])), apartment_low: 'subway_station', apartment_high: 'residential', office_low: 'shop_medium', office_high: 'commercial', mall: 'university',
    factory_large: 'factory_medium', power_plant: 'industrial', university: 'hospital', city_hall: 'residential' },
  s: { ...HAVEN, ...Object.fromEntries(GELIJK.map(g => [g, g])), apartment_low: 'residential', apartment_high: 'residential', office_low: 'commercial', office_high: 'commercial', mall: 'commercial',
    factory_large: 'factory_large', power_plant: 'power_plant', university: 'university', city_hall: 'city_hall', space_program: 'space_program', rail_station: 'airport' },
}
export const bladVan = (t, soort) => t === 's' && HAVEN[soort] ? 'm' : t
/** Een boerderij is een kleine fabriek op een vaste helft van de vakjes (isFarmBuilding in simulation.ts). */
export const soortOp = (soort, x, y) => soort === 'factory_small' && (x * 31 + y * 17) % 100 < 50 ? 'boerderij' : soort
export const tekening = (t, soort) => (BLAD[t] && BLAD[t][soort]) || null
const heeftTekening = (t, soort) => !!tekening(t, soort)

// andere namen in een tijdperk: [Nederlands, Engels]
export const NAMEN = {
  o: { power_plant: ['Kampvuur', 'Campfire'], water_tower: ['Bron', 'Spring'], fire_station: ['Uitkijktoren', 'Watchtower'], police_station: ['Jagers', 'Hunters'], hospital: ['Kruidenhut', 'Herb hut'], school: ['Verteller', 'Storyteller'],
    university: ['Grot met tekeningen', 'Painted cave'], museum: ['Hunebed', 'Dolmen'], city_hall: ['Steencirkel', 'Stone circle'], amusement_park: ['Feestplaats', 'Feast place'], marina_docks_small: ['Steiger', 'Jetty'],
    house_small: ['Tent', 'Tent'], house_medium: ['Ronde hut', 'Round hut'], mansion: ['Hut van het opperhoofd', 'Chief\'s house'], apartment_low: ['Dorpje', 'Small village'], apartment_high: ['Dorp', 'Village'],
    shop_small: ['Ruilkraam', 'Trading stall'], shop_medium: ['Ruilmarkt', 'Market'], office_low: ['Ruilmarkt', 'Market'], office_high: ['Grote ruilmarkt', 'Large market'], mall: ['Grote ruilmarkt', 'Large market'],
    factory_small: ['Steenbewerker', 'Flint workshop'], factory_medium: ['Pottenbakker', 'Pottery'], factory_large: ['Pottenbakkers', 'Potteries'], warehouse: ['Voorraadhut', 'Storage hut'] },
  m: { marina_docks_small: ['Haven', 'Harbour'], power_plant: ['Molen', 'Mill'], tennis: ['Toernooiveld', 'Jousting field'], police_station: ['Wachters', 'Guards'], fire_station: ['Uitkijktoren', 'Watchtower'], hospital: ['Klooster', 'Abbey'],
    school: ['Kloosterschool', 'Monastery school'], university: ['Grote abdij', 'Great abbey'], museum: ['Kathedraal', 'Cathedral'], stadium: ['Arena', 'Arena'], city_hall: ['Kasteel', 'Castle'], amusement_park: ['Kermis', 'Fair'],
    park: ['Kasteeltuin', 'Castle garden'], park_large: ['Vijvertuin', 'Pond garden'], apartment_low: ['Burcht', 'Keep'], apartment_high: ['Groot kasteel', 'Large castle'], office_low: ['Gildehuis', 'Guild house'],
    office_high: ['Stenen toren', 'Stone tower'], mall: ['Marktplein', 'Market square'], factory_small: ['Smederij', 'Smithy'], factory_medium: ['Werkplaats', 'Workshop'], factory_large: ['Grote werkplaats', 'Large workshop'], warehouse: ['Schuur', 'Barn'] },
  s: { marina_docks_small: ['Haven', 'Harbour'], power_plant: ['Stoomcentrale', 'Steam plant'], tennis: ['Cricketveld', 'Cricket field'], space_program: ['Olieveld', 'Oil field'], rail_station: ['Stoomstation', 'Steam station'], amusement_park: ['Kermis', 'Fair'],
    park_large: ['Park met muziektent', 'Bandstand park'], apartment_low: ['Huurhuizen', 'Tenements'], apartment_high: ['Huurhuizen', 'Tenements'], office_low: ['Winkelstraat', 'Shopping street'], office_high: ['Kantoren', 'Offices'], mall: ['Warenhuis', 'Department store'] },
}
