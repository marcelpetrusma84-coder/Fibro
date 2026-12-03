// geomonwereld.js (v1, 2 dec 2026, Marcel) - de kaart van Geomon in tegels: alleen ophalen wat je nodig hebt.
//
// In gewone woorden: de kaart van de Benelux is in stukken (tegels) van ongeveer 20 bij 20 km geknipt
// (assets/geomon/kaart/, gemaakt door tests/gen/geomon_gebieden.py uit OpenStreetMap). Per tegel is er een kaartje met de
// gebieden (bos, stad, water, platteland: <rij>_<kolom>.bin.gz) en een lijstje met plekken (winkels, tankstations,
// restaurants, kerkhoven: <rij>_<kolom>.json). index.json zegt welke tegels er zijn, met per bestand een korte code.
//   - De telefoon haalt alleen de tegel op waar je bent. Kom je binnen 500 m van de rand, dan ook de tegel ernaast
//     (staat Databesparing aan, dan niet: alleen de tegel waar je echt bent).
//   - Een tegel gaat in de vaste kast van de app (Cache API, KAST) en wordt nooit opnieuw opgehaald, tenzij zijn code in
//     index.json verandert (dan is de kaart vernieuwd). De oude versie gaat dan uit de kast.
//   - index.json zelf wordt hoogstens één keer per dag opnieuw bekeken (een paar kB). Zonder internet: de laatste uit de kast.
//   - Je locatie gaat nergens naartoe: de telefoon vraagt alleen om "tegel 16_10", niet om een plek.
//
//   const w = maakWereld()
//   w.bij(lat, lon)               zorg dat de tegels hier geladen worden (Promise; je hoeft er niet op te wachten)
//   w.klaar(lat, lon)             is de tegel waar dit punt ligt er al?
//   w.gebied(lat, lon)            'water' | 'stad' | 'bos' | 'platteland' | 'onbekend' (onbekend zolang de tegel er niet is)
//   w.winkelBij(lat, lon, binnen) de dichtstbijzijnde plek met een automaat: { soort, afstand, lat, lon, sleutel } of null
//   w.kerkhofBij(lat, lon)        een kerkhof in de buurt: { sleutel, afstand } of null
//   w.veilig(lat, lon)            (3 dec 2026) mag hier een wilde automaat staan? false op of binnen 30 m van een drukke
//                                 weg, spoor, groot water, industrie, kazerne of vliegveld (de lijst "onveilig" in de
//                                 .json van de tegel), en ook als de tegel er nog niet is. Een oude tegel zonder die lijst: true.
//   w.geladen()                   welke tegels er in het geheugen zitten (voor tests)
// Gegevens: © OpenStreetMap-bijdragers (ODbL).
import { leesKaart, gebiedOp } from './geomongebied.js?v=3'
import { leesWinkels, dichtbij, dichtbijKerkhof } from './geomonwinkels.js?v=5'

export const MAP = './assets/geomon/kaart/'
export const KAST = 'fibro-geomon-kaart'
export const RAND = 500               // meter: dichter bij de rand = de tegel ernaast alvast ophalen
export const INDEX_ELKE = 24 * 3600e3 // index.json hoogstens één keer per dag
const INDEX_TIJD = 'fibro_geomon_index_tijd'

// Welke tegel hoort bij dit punt? (dezelfde rekensom als tegel_van in het script)
export function tegelVan(index, lat, lon) {
  const tlat = index.tegel * index.dlat, tlon = index.tegel * index.dlon
  return Math.floor((lat - index.zuid) / tlat) + '_' + Math.floor((lon - index.west) / tlon)
}

// De tegels die je nodig hebt: je eigen, en de buren als je dichter dan 'rand' meter bij hun kant bent.
export function tegelsBij(index, lat, lon, rand = RAND) {
  const tlat = index.tegel * index.dlat, tlon = index.tegel * index.dlon
  const fi = (lat - index.zuid) / tlat, fj = (lon - index.west) / tlon
  const i = Math.floor(fi), j = Math.floor(fj)
  const mLat = rand / 111320 / tlat, mLon = rand / (111320 * Math.cos(lat * Math.PI / 180)) / tlon
  const di = [0], dj = [0]
  if (rand > 0) {
    if (fi - i < mLat) di.push(-1); if (i + 1 - fi < mLat) di.push(1)
    if (fj - j < mLon) dj.push(-1); if (j + 1 - fj < mLon) dj.push(1)
  }
  const uit = []
  for (const a of di) for (const b of dj) uit.push((i + a) + '_' + (j + b))
  return uit
}

// De lijst [begin, lengte, begin, lengte, ...] als masker (1 = onveilig vakje)
export function onveiligMasker(lijst, n) {
  const m = new Uint8Array(n)
  for (let i = 0; i + 1 < lijst.length; i += 2) {
    const b = Math.max(0, Math.floor(lijst[i])), l = Math.floor(lijst[i + 1])
    if (Number.isFinite(b) && Number.isFinite(l) && l > 0) m.fill(1, b, Math.min(n, b + l))
  }
  return m
}

async function gunzip(buf) {
  const stroom = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stroom).arrayBuffer())
}

function standaardKast() {
  try { return typeof caches !== 'undefined' ? caches.open(KAST).catch(() => null) : Promise.resolve(null) } catch (e) { return Promise.resolve(null) }
}
function zuinigStand() {
  try { return !!navigator.connection?.saveData } catch (e) { return false }
}

export function maakWereld({
  ophalen = (...a) => fetch(...a), kast = standaardKast(), uitpakken = gunzip, nu = () => Date.now(),
  opslag = (() => { try { return localStorage } catch (e) { return null } })(), zuinig = zuinigStand, map = MAP,
} = {}) {
  const kastP = Promise.resolve(kast)
  const tegels = new Map()       // naam -> { kaart, winkels }
  const bezig = new Map()        // naam -> Promise
  let index = null, indexP = null

  // Een bestand uit de kast, of van internet (en dan in de kast; oudere versies van hetzelfde bestand eruit).
  async function haal(pad, code, soort) {
    const adres = map + pad + '?v=' + code
    const k = await kastP
    let r = k ? await k.match(adres).catch(() => null) : null
    if (!r) {
      r = await ophalen(adres)
      if (!r.ok) throw new Error('HTTP ' + r.status)
      if (k) {
        try {
          await k.put(adres, r.clone())
          for (const oud of await k.keys()) {             // dezelfde tegel met een oude code: weg
            const u = new URL(oud.url ?? oud, 'http://x/')
            if (u.pathname.endsWith('/' + pad) && u.searchParams.get('v') !== code) await k.delete(oud)
          }
        } catch (e) {}
      }
    }
    return soort === 'json' ? r.json() : r.arrayBuffer()
  }

  async function haalIndex() {
    const k = await kastP
    const adres = map + 'index.json'
    let laatst = 0
    try { laatst = Number(opslag?.getItem(INDEX_TIJD)) || 0 } catch (e) {}
    const bewaard = k ? await k.match(adres).catch(() => null) : null
    if (bewaard && nu() - laatst < INDEX_ELKE) return bewaard.json()
    try {
      const r = await ophalen(adres, { cache: 'no-cache' })
      if (!r.ok) throw new Error('HTTP ' + r.status)
      if (k) await k.put(adres, r.clone()).catch(() => {})
      try { opslag?.setItem(INDEX_TIJD, String(nu())) } catch (e) {}
      return r.json()
    } catch (e) {
      if (bewaard) return bewaard.json()               // geen internet: de vorige
      throw e
    }
  }
  function zorgIndex() {
    if (index) return Promise.resolve(index)
    if (!indexP) indexP = haalIndex().then(i => { index = i; return i }).catch(e => { indexP = null; console.warn('[geomon] kaart-index niet geladen', e); return null })
    return indexP
  }

  function laadTegel(naam) {
    if (tegels.has(naam) || bezig.has(naam)) return bezig.get(naam) || Promise.resolve(tegels.get(naam))
    const codes = index?.tegels?.[naam]
    if (!codes) return Promise.resolve(null)           // daar is geen kaart (zee, buitenland)
    const p = (async () => {
      const [kc, pc] = codes
      const [bin, js] = await Promise.all([
        kc ? haal(naam + '.bin.gz', kc, 'bin') : null,
        pc ? haal(naam + '.json', pc, 'json') : null,
      ])
      const t = { kaart: bin ? leesKaart(await uitpakken(bin)) : null, winkels: js ? leesWinkels(js) : null }
      t.onveilig = t.kaart && Array.isArray(js?.onveilig) ? onveiligMasker(js.onveilig, t.kaart.rijen * t.kaart.kolommen) : null
      tegels.set(naam, t)
      return t
    })().catch(e => { console.warn('[geomon] tegel', naam, 'niet geladen', e); return null }).finally(() => bezig.delete(naam))
    bezig.set(naam, p)
    return p
  }

  const eigen = (lat, lon) => (index ? tegels.get(tegelVan(index, lat, lon)) : null)
  const geladenTegels = () => [...tegels.values()]

  return {
    async bij(lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return
      const i = await zorgIndex(); if (!i) return
      await Promise.all(tegelsBij(i, lat, lon, zuinig() ? 0 : RAND).map(laadTegel))
    },
    klaar: (lat, lon) => !!eigen(lat, lon),
    gebied(lat, lon) {
      if (!index || !Number.isFinite(lat) || !Number.isFinite(lon)) return 'onbekend'
      const t = tegels.get(tegelVan(index, lat, lon))
      return t?.kaart ? gebiedOp(t.kaart, lat, lon) : 'onbekend'
    },
    veilig(lat, lon) {
      if (!index || !Number.isFinite(lat) || !Number.isFinite(lon)) return false
      const t = tegels.get(tegelVan(index, lat, lon))
      if (!t?.kaart) return false                         // nog niet geladen (of zee): niet zeker, dus niet
      if (!t.onveilig) return true                        // een oude tegel zonder lijst
      const k = t.kaart, r = Math.floor((k.noord - lat) / k.dlat), c = Math.floor((lon - k.west) / k.dlon)
      if (r < 0 || c < 0 || r >= k.rijen || c >= k.kolommen) return false
      return !t.onveilig[r * k.kolommen + c]
    },
    winkelBij(lat, lon, binnen) {
      let beste = null
      for (const t of geladenTegels()) {
        const w = t.winkels && dichtbij(t.winkels, lat, lon, binnen)
        if (w && (!beste || w.afstand < beste.afstand)) beste = w
      }
      return beste
    },
    kerkhofBij(lat, lon, binnen) {
      let beste = null
      for (const [naam, t] of tegels) {
        const k = t.winkels && dichtbijKerkhof(t.winkels, lat, lon, binnen)
        if (k && (!beste || k.afstand < beste.afstand)) beste = { sleutel: naam + ':' + k.index, afstand: k.afstand }
      }
      return beste
    },
    geladen: () => [...tegels.keys()].sort(),
  }
}
