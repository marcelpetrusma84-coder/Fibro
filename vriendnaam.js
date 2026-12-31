// vriendnaam.js (31 dec 2026) - de naam die een vriend zelf koos. Hij komt van zijn telefoon binnen (sync.js, postbus.js) en
// staat onder vriend_naam_<vriend>_<ik>. Drie scoreborden zochten hem in de omgekeerde volgorde en toonden dus altijd de
// gebruikersnaam (lijst van dusty van Tweakers); daarom staat het opzoeken nu op één plek.
//   gekozenNaam(vriendId, ikId, opslag) -> 'Sanne' of ''
export function gekozenNaam(vriendId, ikId, opslag = globalThis.localStorage) {
  try { return String(opslag?.getItem('vriend_naam_' + vriendId + '_' + ikId) || '').trim() } catch (e) { return '' }
}
