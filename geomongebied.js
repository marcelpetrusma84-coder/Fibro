// geomongebied.js (v1, 1 dec 2026, Marcel) - in wat voor gebied sta je? (water, stad, bos/park of platteland)
//
// In gewone woorden: de app heeft een kaartje van Nederland in vakjes van ongeveer 100 meter
// (assets/geomon/nl-gebieden.bin.gz, gemaakt door tests/gen/geomon_gebieden.py uit OpenStreetMap). De telefoon haalt
// het hele kaartje één keer op en zoekt daarna zelf op in welk vakje je staat. Je locatie gaat dus nergens naartoe.
// Buiten Nederland (of op zee) is het gebied 'onbekend'.
// Gegevens: © OpenStreetMap-bijdragers (ODbL), zie assets/geomon/LEESMIJ.md.
//
// leesKaart(bytes)          het uitgepakte bestand lezen -> kaart
// gebiedOp(kaart, lat, lon) 'water' | 'stad' | 'bos' | 'platteland' | 'onbekend'
// laadKaart()               één heel bestand ophalen en uitpakken (oud: de app gebruikt nu tegels, geomonwereld.js)

export const KAART_ADRES = './assets/geomon/nl-gebieden.bin.gz?v=2'
export const GEBIEDEN = ['onbekend', 'water', 'stad', 'bos', 'platteland']
export const BRON = '© OpenStreetMap-bijdragers'

export function leesKaart(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  if (b.length < 28 || String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'GMG1') throw new Error('Geen gebiedskaart')
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const rijen = dv.getUint16(4, true), kolommen = dv.getUint16(6, true)
  const zuid = dv.getInt32(8, true) / 1e6, west = dv.getInt32(12, true) / 1e6, noord = dv.getInt32(16, true) / 1e6
  const dlat = dv.getInt32(20, true) / 1e9, dlon = dv.getInt32(24, true) / 1e9
  const codes = new Uint8Array(rijen * kolommen)
  let i = 28, p = 0
  while (i < b.length && p < codes.length) {
    const c = b[i++]
    let l = 0, s = 0, x
    do { x = b[i++]; l += (x & 0x7f) * 2 ** s; s += 7 } while (x & 0x80 && i < b.length)
    codes.fill(c < GEBIEDEN.length ? c : 0, p, Math.min(codes.length, p + l))
    p += l
  }
  if (p !== codes.length) throw new Error('Gebiedskaart is niet compleet')
  return { rijen, kolommen, zuid, west, noord, dlat, dlon, codes }
}

export function gebiedOp(kaart, lat, lon) {
  if (!kaart || !Number.isFinite(lat) || !Number.isFinite(lon)) return 'onbekend'
  const r = Math.floor((kaart.noord - lat) / kaart.dlat), k = Math.floor((lon - kaart.west) / kaart.dlon)
  if (r < 0 || k < 0 || r >= kaart.rijen || k >= kaart.kolommen) return 'onbekend'
  return GEBIEDEN[kaart.codes[r * kaart.kolommen + k]] || 'onbekend'
}

async function gunzip(buf) {
  const ds = new DecompressionStream('gzip')
  const stroom = new Blob([buf]).stream().pipeThrough(ds)
  return new Uint8Array(await new Response(stroom).arrayBuffer())
}

let bezig = null
export function laadKaart({ adres = KAART_ADRES, ophalen = (...a) => fetch(...a), uitpakken = gunzip, opnieuw = false } = {}) {
  if (bezig && !opnieuw) return bezig
  bezig = (async () => {
    try {
      const r = await ophalen(adres)
      if (!r.ok) throw new Error('HTTP ' + r.status)
      return leesKaart(await uitpakken(await r.arrayBuffer()))
    } catch (e) {
      console.warn('[geomon] gebiedskaart niet geladen', e)
      bezig = null
      return null
    }
  })()
  return bezig
}
