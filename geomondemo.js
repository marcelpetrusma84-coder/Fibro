// geomondemo.js (v1, 8 dec 2026, Marcel) - de Geomon-radar als demo op de startpagina (radar-demo.html in een telefoontje).
//
// In gewone woorden: de echte radar van Geomon (geomonradarscherm.js) met de echte kaart (geomonwereld.js), maar je loopt
// niet: hij staat stil op één plek. Dat is jouw plek als je dat op de startpagina toestaat (de pagina geeft hem mee in het
// adres: radar-demo.html#lat=..&lon=..), anders een vaste plek in Utrecht (STANDAARD). Ligt jouw plek buiten de kaart
// (buiten de Benelux), dan ook de vaste plek. Je plek gaat nergens heen: de kaarttegels komen van onze eigen site.
// Om de paar seconden (WISSEL) komen er nieuwe signalen en kiest de demo er een (het paneel onderin met de hint). De pagina
// eromheen hoort welk signaal dat is (postMessage { fibro: 'radar-signaal', soort, gebied, geomon, afstand, windstreek }),
// zodat hij kan laten zien wat je daar zou kunnen vinden. Geen weer (dat komt van een andere site), wel dag en nacht.
import { maakWereld } from './geomonwereld.js?v=6'
import { openRadarScherm } from './geomonradarscherm.js?v=18'
import * as SG from './geomonsignalen.js?v=4'
import { SOORTEN } from './geomon.js?v=22'
import { BRON } from './geomongebied.js?v=3'

export const STANDAARD = { lat: 52.089, lon: 5.1205 }            // het centrum van Utrecht: grachten, huizen en straten
export const WISSEL = 7000
const GEBIED_ICOON = { water: '\u{1F30A}', stad: '\u{1F3D9}️', bos: '\u{1F333}', platteland: '\u{1F33E}', onbekend: '\u{1F9ED}' }
const GEBIED_TEKST = { water: 'Bij het water', stad: 'In de stad', bos: 'In het bos of park', platteland: 'Op het platteland', onbekend: 'Ergens onderweg' }

// De plek uit het adres (#lat=52.1&lon=5.1), alleen als het echte getallen zijn; anders null
export function plekUitAdres(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''))
  const lat = Number(p.get('lat')), lon = Number(p.get('lon'))
  if (!p.has('lat') || !p.has('lon') || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  return { lat, lon }
}
// Welke geomon leeft er in dit gebied? (in de stad of onbekend: wisselt, met n)
export function geomonVoor(gebied, n = 0) {
  return SOORTEN.find(s => s.gebied === gebied) || SOORTEN[Math.abs(n) % SOORTEN.length]
}

export async function startRadarDemo({ T = s => s, adres = location.hash, ouder = window.parent, wissel = WISSEL, rnd = Math.random } = {}) {
  const tt = (s, w) => { try { return T(s, w) } catch (e) { return s } }
  const wereld = maakWereld()
  let pos = plekUitAdres(adres), eigen = !!pos
  if (pos) {
    await wereld.bij(pos.lat, pos.lon).catch(() => {})
    if (!wereld.klaar(pos.lat, pos.lon)) { pos = null; eigen = false }   // buiten de kaart (geen tegel)
  }
  if (!pos) { pos = { ...STANDAARD }; await wereld.bij(pos.lat, pos.lon).catch(() => {}) }
  const gebied = wereld.gebied(pos.lat, pos.lon)
  const radar = openRadarScherm({
    tt, wereld, vastNoord: true, weerOphalen: () => null, muziek: false,     // 9 dec 2026: geen muziek in de demo op de startpagina
    gebiedTekst: g => GEBIED_TEKST[g] || GEBIED_TEKST.onbekend,
    bron: tt('Geomon is gemaakt met behulp van OpenStreetMap') + ' · ' + tt(BRON) + ' (ODbL)',
  })
  radar.el.classList.add('gmr-demo')
  const meld = bericht => { try { if (ouder && ouder !== window) ouder.postMessage({ fibro: 'radar-signaal', ...bericht }, location.origin) } catch (e) {} }

  let staat = SG.nieuweSignalen(), n = 0
  const ronde = () => {
    // steeds nieuwe signalen (je staat stil); niet op een veilige plek (water, drukke weg)? dan nog eens proberen
    for (let poging = 0; poging < 6 && (poging === 0 || staat.lijst.length < 2); poging++) staat = SG.bijwerken(SG.nieuweSignalen(), pos, wereld, rnd).staat
    staat.lijst.forEach((s, i) => { s.id = ++n * 10 + i })
    radar.werkBij({ pos, gebied, gebiedIcoon: GEBIED_ICOON[gebied], signalen: staat.lijst, automaten: [] })
    const s = staat.lijst[Math.floor(rnd() * staat.lijst.length)]
    if (!s) return
    radar.kies(s.id)
    const g = s.soort === 'geomon' ? geomonVoor(s.gebied, n) : null
    meld({ soort: s.soort, gebied: s.gebied, geomon: g ? g.id : '', afstand: Math.round(SG.afstandTot(pos, s)),
      windstreek: SG.windstreek(SG.richtingTot(pos, s)), eigen })
  }
  radar.werkBij({ pos, gebied, gebiedIcoon: GEBIED_ICOON[gebied], signalen: [], automaten: [] })
  await Promise.all([wereld.bijWegen(pos.lat, pos.lon, 160), wereld.bijGebouwen(pos.lat, pos.lon, 160)]).catch(() => {})
  ronde()
  const timer = setInterval(() => { if (!document.hidden) ronde() }, wissel)
  return { pos, eigen, gebied, radar, ronde, stop: () => { clearInterval(timer); radar.sluit() } }
}
