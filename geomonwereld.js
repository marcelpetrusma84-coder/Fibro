// geomonwereld.js (v6, 11 dec 2026, Marcel) - de kaart van Geomon in tegels: alleen ophalen wat je nodig hebt.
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
//   w.gebedshuisBij(lat, lon)     (v5, 6 dec 2026) een gebedshuis of spirituele plek in de buurt: { sleutel, afstand } of null
//   w.veilig(lat, lon)            (3 dec 2026) mag hier een wilde automaat staan? false op of binnen 30 m van een drukke
//                                 weg, spoor, groot water, industrie, kazerne of vliegveld (de lijst "onveilig" in de
//                                 .json van de tegel), en ook als de tegel er nog niet is. Een oude tegel zonder die lijst: true.
//   w.geladen()                   welke tegels er in het geheugen zitten (voor tests)
//   v2 (4 dec 2026): wegen en paden voor de radar (geomonradarscherm.js). Per tegel zijn er wegtegels van ~5 x 5 km
//   (kaart/wegen/<rij>_<kolom>_<a>_<b>.bin.gz, met de code van de tegel als derde in index.json). Alleen de wegtegels
//   binnen 'straal' worden opgehaald, net zo zuinig als de gewone tegels (kast, één keer).
//   w.bijWegen(lat, lon, straal)  zorg dat de wegen hier geladen worden (Promise)
//   w.wegen(lat, lon, straal)     de lijntjes in de buurt: [{ soort: 1 drukke weg | 2 straat | 3 pad | 4 spoor,
//                                 punten: [lat, lon, lat, lon, ...] }]
//   w.plekkenBij(lat, lon, straal) alle plekken met een automaat in de buurt: [{ soort, afstand, lat, lon, sleutel }]
//   v3 (4 dec 2026): parken (soort 10, een vlak: in w.wegen) en gebouwen als rechthoekjes in gebouwtegels van ~2 x 2 km
//   (kaart/gebouwen/..., met de code als vierde in index.json).
//   w.bijGebouwen(lat, lon, straal)  zorg dat de gebouwen hier geladen worden (Promise)
//   w.gebouwen(lat, lon, straal)     [{ lat, lon, b (breedte m), l (lengte m), hoek (graden, tegen de klok in vanaf oost) }]
//   v6 (11 dec 2026): w.inPark(lat, lon)  sta je binnen een park (een parkvlak uit de wegtegels)? Alleen als de wegtegel
//                                 hier al geladen is (w.bijWegen); anders false. Voor het gevechtsveld 'park' (geomonveld.js).
// Gegevens: © OpenStreetMap-bijdragers (ODbL).
import { leesKaart, gebiedOp } from './geomongebied.js?v=3'
import { leesWinkels, dichtbij, dichtbijKerkhof, dichtbijGebedshuis } from './geomonwinkels.js?v=6'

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

// ---- wegen (v2) ----
export const WEG = { GROOT: 1, STRAAT: 2, PAD: 3, SPOOR: 4, PARK: 10 }
// Welke wegtegels (namen 'rij_kolom_a_b') raken een rondje van 'straal' meter om dit punt?
export function wegtegelsBij(index, lat, lon, straal = 200, maat = index.wegtegel) {
  const n = Math.max(1, Math.round(index.tegel / (maat || index.tegel)))
  const wlat = (maat || index.tegel) * index.dlat, wlon = (maat || index.tegel) * index.dlon
  const dLat = straal / 111320, dLon = straal / (111320 * Math.cos(lat * Math.PI / 180))
  const i0 = Math.floor((lat - dLat - index.zuid) / wlat), i1 = Math.floor((lat + dLat - index.zuid) / wlat)
  const j0 = Math.floor((lon - dLon - index.west) / wlon), j1 = Math.floor((lon + dLon - index.west) / wlon)
  const uit = []
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const ti = Math.floor(i / n), tj = Math.floor(j / n)
    uit.push({ naam: ti + '_' + tj + '_' + (i - ti * n) + '_' + (j - tj * n), tegel: ti + '_' + tj })
  }
  return uit
}
// Een uitgepakte wegtegel lezen (zie wegen_bytes in tests/gen/geomon_gebieden.py)
export function leesWegen(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  if (b.length < 12 || String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'GMW1') throw new Error('Geen wegtegel')
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const z0 = dv.getInt32(4, true), w0 = dv.getInt32(8, true)
  let i = 12
  const vi = () => { let n = 0, s = 1, x; do { x = b[i++]; n += (x & 0x7f) * s; s *= 128 } while (x & 0x80 && i < b.length); return n }
  const zz = n => (n % 2 ? -(n + 1) / 2 : n / 2)
  const lijnen = []
  while (i < b.length) {
    const soort = b[i++], n = vi()
    if (!n || n > 100000) break
    const punten = new Float64Array(n * 2)
    let la = z0, lo = w0, mnA = Infinity, mxA = -Infinity, mnO = Infinity, mxO = -Infinity
    for (let k = 0; k < n; k++) {
      la += zz(vi()); lo += zz(vi())
      const a = la / 1e5, o = lo / 1e5
      punten[2 * k] = a; punten[2 * k + 1] = o
      if (a < mnA) mnA = a; if (a > mxA) mxA = a; if (o < mnO) mnO = o; if (o > mxO) mxO = o
    }
    lijnen.push({ soort, punten, vak: [mnA, mnO, mxA, mxO] })
  }
  return lijnen
}

// v6: ligt dit punt binnen een vlak? (punten: [lat, lon, lat, lon, ...])
export function binnenVlak(punten, lat, lon) {
  let binnen = false
  const n = punten.length / 2
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ai = punten[2 * i], oi = punten[2 * i + 1], aj = punten[2 * j], oj = punten[2 * j + 1]
    if ((ai > lat) !== (aj > lat) && lon < (oj - oi) * (lat - ai) / (aj - ai) + oi) binnen = !binnen
  }
  return binnen
}

// ---- gebouwen (v3) ----
export const gebouwtegelsBij = (index, lat, lon, straal = 200) => (index.gebouwtegel ? wegtegelsBij(index, lat, lon, straal, index.gebouwtegel) : [])
// Een uitgepakte gebouwtegel lezen (zie gebouwen_bytes in tests/gen/geomon_gebieden.py)
export function leesGebouwen(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  if (b.length < 12 || String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'GMB1') throw new Error('Geen gebouwtegel')
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  let la = dv.getInt32(4, true), lo = dv.getInt32(8, true), i = 12
  const vi = () => { let n = 0, s = 1, x; do { x = b[i++]; n += (x & 0x7f) * s; s *= 128 } while (x & 0x80 && i < b.length); return n }
  const zz = n => (n % 2 ? -(n + 1) / 2 : n / 2)
  const uit = []
  while (i < b.length) {
    la += zz(vi()); lo += zz(vi())
    const br = vi() / 2, l = vi() / 2, hoek = b[i++]
    if (hoek === undefined) break
    uit.push({ lat: la / 1e5, lon: lo / 1e5, b: br, l, hoek })
  }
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

function afstandM(a1, o1, a2, o2) {
  const r = Math.PI / 180, x = (o2 - o1) * r * Math.cos((a1 + a2) / 2 * r), y = (a2 - a1) * r
  return Math.sqrt(x * x + y * y) * 6371000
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
  const wegtegels = new Map()    // v2: naam -> lijntjes (of [] als er daar geen zijn)
  const wbezig = new Map()
  const gebouwtegels = new Map(), gbezig = new Map()   // v3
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

  function laadWegtegel({ naam, tegel }) {
    if (wegtegels.has(naam)) return Promise.resolve(wegtegels.get(naam))
    if (wbezig.has(naam)) return wbezig.get(naam)
    const code = index?.tegels?.[tegel]?.[2]
    if (!code) { wegtegels.set(naam, []); return Promise.resolve([]) }      // (nog) geen wegen in deze tegel
    const p = haal('wegen/' + naam + '.bin.gz', code, 'bin')
      .then(async bin => leesWegen(await uitpakken(bin)))
      .catch(() => [])                                  // geen bestand = geen wegen in dit stukje
      .then(l => { wegtegels.set(naam, l); return l })
      .finally(() => wbezig.delete(naam))
    wbezig.set(naam, p)
    return p
  }

  function laadGebouwtegel({ naam, tegel }) {
    if (gebouwtegels.has(naam)) return Promise.resolve(gebouwtegels.get(naam))
    if (gbezig.has(naam)) return gbezig.get(naam)
    const code = index?.tegels?.[tegel]?.[3]
    if (!code) { gebouwtegels.set(naam, []); return Promise.resolve([]) }
    const p = haal('gebouwen/' + naam + '.bin.gz', code, 'bin')
      .then(async bin => leesGebouwen(await uitpakken(bin)))
      .catch(() => [])                                  // geen bestand = geen gebouwen in dit stukje
      .then(l => { gebouwtegels.set(naam, l); return l })
      .finally(() => gbezig.delete(naam))
    gbezig.set(naam, p)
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
    // v5 (6 dec 2026): een gebedshuis of spirituele plek in de buurt (daar kom je Yogi vaker tegen): { sleutel, afstand } of null.
    // Een oude kaart zonder gebedshuizen: altijd null.
    gebedshuisBij(lat, lon, binnen) {
      let beste = null
      for (const [naam, t] of tegels) {
        const k = t.winkels && dichtbijGebedshuis(t.winkels, lat, lon, binnen)
        if (k && (!beste || k.afstand < beste.afstand)) beste = { sleutel: naam + ':' + k.index, afstand: k.afstand }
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
    async bijWegen(lat, lon, straal = 200) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return
      const i = await zorgIndex(); if (!i) return
      await Promise.all(wegtegelsBij(i, lat, lon, straal).map(laadWegtegel))
    },
    wegen(lat, lon, straal = 200) {
      if (!index || !Number.isFinite(lat) || !Number.isFinite(lon)) return []
      const dLat = straal / 111320, dLon = straal / (111320 * Math.cos(lat * Math.PI / 180))
      const uit = [], gezien = new Set()
      for (const { naam } of wegtegelsBij(index, lat, lon, straal)) {
        for (const l of wegtegels.get(naam) || []) {
          const [a0, o0, a1, o1] = l.vak
          if (a1 < lat - dLat || a0 > lat + dLat || o1 < lon - dLon || o0 > lon + dLon || gezien.has(l)) continue
          gezien.add(l); uit.push(l)
        }
      }
      return uit
    },
    inPark(lat, lon) {
      if (!index || !Number.isFinite(lat) || !Number.isFinite(lon)) return false
      for (const { naam } of wegtegelsBij(index, lat, lon, 1)) {
        for (const l of wegtegels.get(naam) || []) {
          if (l.soort !== WEG.PARK) continue
          const [a0, o0, a1, o1] = l.vak
          if (lat >= a0 && lat <= a1 && lon >= o0 && lon <= o1 && binnenVlak(l.punten, lat, lon)) return true
        }
      }
      return false
    },
    async bijGebouwen(lat, lon, straal = 200) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return
      const i = await zorgIndex(); if (!i) return
      await Promise.all(gebouwtegelsBij(i, lat, lon, straal).map(laadGebouwtegel))
    },
    gebouwen(lat, lon, straal = 200) {
      if (!index || !Number.isFinite(lat) || !Number.isFinite(lon)) return []
      const dLat = (straal + 50) / 111320, dLon = (straal + 50) / (111320 * Math.cos(lat * Math.PI / 180))
      const uit = []
      for (const { naam } of gebouwtegelsBij(index, lat, lon, straal)) {
        for (const g of gebouwtegels.get(naam) || []) if (Math.abs(g.lat - lat) <= dLat && Math.abs(g.lon - lon) <= dLon) uit.push(g)
      }
      return uit
    },
    // Zijn de gebouwen hier al geladen? (zolang niet: geen echte gebouwen, dus de radar tekent zelf huisjes)
    gebouwenKlaar(lat, lon, straal = 200) {
      if (!index?.gebouwtegel) return false
      return gebouwtegelsBij(index, lat, lon, straal).every(t => gebouwtegels.has(t.naam))
    },
    plekkenBij(lat, lon, straal = 150) {
      const uit = []
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return uit
      const dLat = straal / 111000, dLon = straal / (111000 * Math.cos(lat * Math.PI / 180))
      for (const t of geladenTegels()) {
        for (const [soort, lijst] of Object.entries(t.winkels || {})) {
          if (soort === 'kerkhof' || soort === 'gebedshuis') continue      // daar staat geen automaat
          for (const [a, b] of lijst) {
            if (Math.abs(a - lat) > dLat || Math.abs(b - lon) > dLon) continue
            const m = afstandM(lat, lon, a, b)
            if (m <= straal) uit.push({ soort, afstand: Math.round(m), lat: a, lon: b, sleutel: soort + ':' + a.toFixed(5) + ',' + b.toFixed(5) })
          }
        }
      }
      return uit.sort((x, y) => x.afstand - y.afstand)
    },
  }
}
