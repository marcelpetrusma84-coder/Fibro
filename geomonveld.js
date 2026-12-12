// geomonveld.js (v1, 10 dec 2026, Marcel) - het gevechtsveld van Geomon: een echte achtergrond per omgeving en weer.
// v5 (11 dec 2026, Marcel): nieuwe omgeving 'park' (een stadspark met een vijver en een muziektent), alle zeven weertypes.
//   Sta je in een park (een parkvlak uit de kaart, geomonwereld.js inPark), dan vecht je in het park (zie geomonwidget.js).
//
// In gewone woorden: elk gevecht speelt zich af op een plaatje van de plek waar je bent (platteland, water, stad, bos,
// onbekend, kerkhof), bij het weer van dat moment (hetzelfde echte weer als op de radar, geomonsfeer.js) en 's nachts in
// het donker. Marcel maakt de plaatjes met Gemini (realistisch, 16:9, de horizon op 40% van boven) en zet ze in
// assets/geomon/veld/<omgeving>-<weer>.webp, bijvoorbeeld stad-regen.webp of bos-nacht.webp.
// Ontbreekt een plaatje, dan nemen we het zonnige plaatje van die omgeving en tekenen we het weer eroverheen (regen,
// sneeuw, mist, bliksem, grijze lucht, nacht). Is er nog helemaal geen plaatje, dan blijft de kleur van de omgeving.
// Regen, sneeuw en bliksem bewegen altijd (ook over een echt regenplaatje); zonder beweging (prefers-reduced-motion) niet.
// De geomon staan op de grond: de horizon ligt op 40% van boven; de tegenstander staat achteraan (kleiner), jij vooraan
// (groot, van achteren). Dat regelen de klassen in geomonwidget.js; hier staan alleen het veld en het weer.
//
//   VELD_PLAATJES                    welke plaatjes er al zijn (zet een nieuwe naam hierbij)
//   kiesVeld(gebied, weer, nacht)    -> { plaatje, weer, nacht, echt } : welk plaatje en wat we eroverheen tekenen
//   zetVeld(el, { gebied, weer, nacht })  het veld aankleden (data-weer, data-nacht, de achtergrond en de weerlaag)
//   veldWeer({ pos, nu, haal })      -> Promise { weer, nacht } (het weer van nu op jouw plek, 30 min bewaard)
//   kleedAan(el, gebied, { pos })    alles in één: meteen met het laatst bekende weer, daarna met het weer van nu
//   VELD_CSS                         de stijl (één keer in de pagina)

import { haalWeer, zonHoogte, dagdeel } from './geomonsfeer.js?v=4'
import { zetWeer, WEER_CSS } from './geomonweer.js?v=1'

export const OMGEVINGEN = ['platteland', 'water', 'stad', 'bos', 'park', 'onbekend', 'kerkhof']
export const WEERTYPES = ['zon', 'bewolkt', 'mist', 'regen', 'sneeuw', 'onweer', 'nacht']
// Welke plaatjes er al zijn, als 'omgeving-weer'. Nieuw plaatje van Marcel? Zet het in assets/geomon/veld/ en de naam hier.
export const VELD_PLAATJES = new Set([
  // 10 dec 2026: Marcels platteland (Gemini), alle zeven
  'platteland-zon', 'platteland-bewolkt', 'platteland-regen', 'platteland-sneeuw', 'platteland-mist', 'platteland-onweer', 'platteland-nacht',
  // 10 dec 2026: Marcels water (een strandje met een steiger aan een meer), alle zeven
  'water-zon', 'water-bewolkt', 'water-regen', 'water-sneeuw', 'water-mist', 'water-onweer', 'water-nacht',
  // 10 dec 2026: Marcels stad (een plein met grachtenpanden), alle zeven
  'stad-zon', 'stad-bewolkt', 'stad-regen', 'stad-sneeuw', 'stad-mist', 'stad-onweer', 'stad-nacht',
  // 10 dec 2026: Marcels bos (een open plek met een pad); 's avonds verbeterd: bewolkt, regen, mist en nieuw sneeuw,
  // onweer en nacht, en een nieuwe zon.
  'bos-zon', 'bos-bewolkt', 'bos-mist', 'bos-regen', 'bos-sneeuw', 'bos-onweer', 'bos-nacht',
  // 11 dec 2026: Marcels stadspark (een plein met vier cirkels, een vijver met bruggetje en een muziektent), alle zeven.
  // De mist is een ander park.
  'park-zon', 'park-bewolkt', 'park-mist', 'park-regen', 'park-sneeuw', 'park-onweer', 'park-nacht',
])
export const VELD_VERSIE = 2
export const veldAdres = naam => new URL('./assets/geomon/veld/' + naam + '.webp?v=' + VELD_VERSIE, import.meta.url).href

const DONKER = { bewolkt: 0.12, regen: 0.25, onweer: 0.4, sneeuw: 0.05, mist: 0, zon: 0 }

export function kiesVeld(gebied, weer = 'zon', nacht = 0, plaatjes = VELD_PLAATJES) {
  const g = OMGEVINGEN.includes(gebied) ? gebied : 'onbekend'
  const w = WEERTYPES.includes(weer) && weer !== 'nacht' ? weer : 'zon'
  const isNacht = nacht >= 0.6
  const heb = n => plaatjes.has(g + '-' + n)
  // 's nachts eerst het nachtplaatje; anders het weer; anders het zonnige plaatje met het weer erover
  if (isNacht && heb('nacht')) return { plaatje: g + '-nacht', weer: w, nacht, echt: { nacht: true, weer: w === 'zon' || w === 'bewolkt' } }
  if (heb(w)) return { plaatje: g + '-' + w, weer: w, nacht, echt: { nacht: false, weer: true } }
  if (heb('zon')) return { plaatje: g + '-zon', weer: w, nacht, echt: { nacht: false, weer: w === 'zon' } }
  return { plaatje: null, weer: w, nacht, echt: { nacht: false, weer: false } }
}

export function zetVeld(veld, { gebied, weer = 'zon', nacht = 0, plaatjes = VELD_PLAATJES } = {}) {
  if (!veld) return null
  const k = kiesVeld(gebied, weer, nacht, plaatjes)
  veld.classList.add('gmv-veld')
  veld.dataset.weer = k.weer
  veld.dataset.nacht = nacht >= 0.6 ? 'ja' : nacht > 0.15 ? 'schemer' : 'nee'
  veld.dataset.veld = k.plaatje || ''
  veld.style.setProperty('--gmv-plaatje', k.plaatje ? `url("${veldAdres(k.plaatje)}")` : 'none')
  // wat het plaatje zelf niet laat zien, tekenen we erover
  const donker = (k.echt.weer ? 0 : DONKER[k.weer] || 0) + (k.echt.nacht ? 0 : nacht * 0.7)
  veld.style.setProperty('--gmv-donker', String(Math.min(0.75, Math.round(donker * 100) / 100)))
  veld.style.setProperty('--gmv-mist', k.weer === 'mist' && !k.echt.weer ? '1' : '0')
  veld.style.setProperty('--gmv-sneeuwlaag', k.weer === 'sneeuw' && !k.echt.weer ? '1' : '0')
  let laag = veld.querySelector(':scope > .gmv-weer')
  if (!laag) { laag = document.createElement('div'); laag.className = 'gmv-weer'; laag.setAttribute('aria-hidden', 'true'); veld.prepend(laag) }
  laag.dataset.weer = k.weer
  zetWeer(veld, { gebied: OMGEVINGEN.includes(gebied) ? gebied : 'onbekend', weer: k.weer, nacht })   // het bewegende weer (geomonweer.js)
  return k
}

let laatste = { weer: 'zon' }
export async function veldWeer({ pos = null, nu = new Date(), haal = haalWeer } = {}) {
  const lat = pos?.lat ?? 52.1, lon = pos?.lon ?? 5.3                 // zonder plek: midden van Nederland (alleen voor dag/nacht)
  const nacht = dagdeel(zonHoogte(nu, lat, lon)).nacht
  let weer = 'zon'
  if (pos) { try { weer = (await haal(lat, lon))?.weer || 'zon' } catch (e) {} }
  laatste = { weer }
  return { weer, nacht }
}

// Voor het testen: een vast weer voor alle velden ('mist', 'nacht', 'regen', ...; null = het echte weer)
let proef = null
export const zetProefWeer = w => { proef = WEERTYPES.includes(w) ? w : null }

export function kleedAan(veld, gebied, { pos = null, nu = () => new Date(), haal = haalWeer } = {}) {
  if (proef) {
    const w = proef === 'nacht' ? { weer: 'zon', nacht: 1 } : { weer: proef, nacht: 0 }
    zetVeld(veld, { gebied, ...w }); return Promise.resolve(w)
  }
  const lat = pos?.lat ?? 52.1, lon = pos?.lon ?? 5.3
  zetVeld(veld, { gebied, weer: laatste.weer, nacht: dagdeel(zonHoogte(nu(), lat, lon)).nacht })
  return veldWeer({ pos, nu: nu(), haal }).then(w => { if (veld.isConnected !== false) zetVeld(veld, { gebied, ...w }); return w }).catch(() => null)
}

export const VELD_CSS = `
.gmo-veld.gmv-veld:not([data-veld=""]){background:var(--gmv-plaatje) center 40%/cover no-repeat #203040}
.gmv-weer{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.gmv-veld .gmv-weer{background:linear-gradient(rgba(8,10,28,var(--gmv-donker,0)),rgba(8,10,28,var(--gmv-donker,0))),
  linear-gradient(transparent 55%,rgba(255,255,255,calc(var(--gmv-sneeuwlaag,0)*.55)) 62%,rgba(240,246,255,calc(var(--gmv-sneeuwlaag,0)*.75))),
  linear-gradient(rgba(226,232,240,calc(var(--gmv-mist,0)*.75)),rgba(226,232,240,calc(var(--gmv-mist,0)*.25)) 75%,rgba(226,232,240,calc(var(--gmv-mist,0)*.45)))}
` + WEER_CSS
