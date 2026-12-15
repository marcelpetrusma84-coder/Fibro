// test-geomon-radar.mjs (1 dec 2026): de radar van Geomon buiten.
//   - de gebiedskaart (gemaakt door tests/gen/geomon_gebieden.py uit tests/fixtures/geomon-mini.osm) wordt goed gelezen:
//     stad met een rivier, bos, platteland met een meertje; een sloot telt niet; buiten de kaart = onbekend
//   - lopen tellen: elke 100 m een ontmoeting; stilstaan (GPS verspringt), onnauwkeurig en de auto tellen niet
//   - welke geomon je tegenkomt per gebied, vangen, en wisselen tussen je geomon
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const K = await import(new URL('../../geomongebied.js', import.meta.url))
const R = await import(new URL('../../geomonradar.js', import.meta.url))
const G = await import(new URL('../../geomon.js', import.meta.url))

// ---- de kaart ----
const gz = readFileSync(new URL('../fixtures/geomon-mini-gebieden.bin.gz', import.meta.url))
const kaart = K.leesKaart(gunzipSync(gz))
assert.equal(kaart.rijen, 23); assert.equal(kaart.kolommen, 21)
const op = (lat, lon) => K.gebiedOp(kaart, lat, lon)
assert.equal(op(52.0040, 5.0050), 'platteland', 'weiland in het zuiden')
assert.equal(op(52.0025, 5.0230), 'water', 'het meertje')
assert.equal(op(52.0170, 5.0060), 'stad', 'de wijk')
assert.equal(op(52.0140, 5.0060), 'water', 'de rivier door de wijk')
assert.equal(op(52.0180, 5.0270), 'bos', 'het bos')
assert.equal(op(52.0140, 5.0210), 'bos', 'het park in de open plek telt als bos/park')
assert.equal(op(52.0040, 5.0012), 'platteland', 'een sloot telt niet als water')
assert.equal(op(52.0040, 5.00815), 'platteland', 'een sloot als vlak (water=ditch) ook niet')
assert.equal(op(52.00513, 5.0152), 'platteland', 'een vijvertje ook niet')
assert.equal(op(53.0, 6.0), 'onbekend'); assert.equal(op(NaN, 5), 'onbekend'); assert.equal(K.gebiedOp(null, 52, 5), 'onbekend')
assert.throws(() => K.leesKaart(new Uint8Array([1, 2, 3])))
assert.throws(() => K.leesKaart(gunzipSync(gz).slice(0, 40)), /niet compleet/)

// laadKaart: ophalen + uitpakken, en een fout geeft null (geen crash)
const geladen = await K.laadKaart({ opnieuw: true, ophalen: async () => ({ ok: true, arrayBuffer: async () => gz }), uitpakken: async b => gunzipSync(Buffer.from(b)) })
assert.equal(K.gebiedOp(geladen, 52.017, 5.006), 'stad')
const stil = console.warn; console.warn = () => {}
assert.equal(await K.laadKaart({ opnieuw: true, ophalen: async () => ({ ok: false, status: 404 }) }), null)
console.warn = stil

// ---- lopen tellen ----
const M = 1 / 111194.9                      // 1 meter in graden noord (aarde met straal 6371 km)
let t = 0
const p = (meterNoord, nauwkeurig = 8, sec = 20) => ({ lat: 52 + meterNoord * M, lon: 5, nauwkeurig, tijd: (t += sec * 1000) })
let teller = R.maakTeller(), n = 0
assert.equal(teller.punt(p(0)), 0)
for (let m = 25; m <= 300; m += 25) n += teller.punt(p(m, 8, 25))   // 300 m lopen, 1 m/s
assert.equal(n, 3, '300 m = 3 geomon')
assert.ok(Math.abs(teller.totaal() - 300) < 2)
// stilstaan met een verspringende GPS: telt niet
teller = R.maakTeller(); n = 0; teller.punt(p(0))
for (let i = 0; i < 200; i++) n += teller.punt(p(i % 2 ? 10 : -10, 15))   // 20 m heen en weer, nauwkeurig 15 m
assert.equal(n, 0); assert.ok(teller.totaal() < 1, 'heen en weer springen telt niet')
// onnauwkeurig: telt niet
teller = R.maakTeller(); teller.punt(p(0))
for (let m = 50; m <= 500; m += 50) teller.punt(p(m, 60))
assert.equal(teller.totaal(), 0)
// in de auto (50 km/u): telt niet; fietsen (15 km/u) wel
teller = R.maakTeller(); teller.punt(p(0)); n = 0
for (let m = 140; m <= 1400; m += 140) n += teller.punt(p(m, 8, 10))
assert.equal(n, 0, 'auto telt niet')
teller = R.maakTeller(); teller.punt(p(0)); n = 0
for (let m = 40; m <= 400; m += 40) n += teller.punt(p(m, 8, 10))
assert.equal(n, 4, 'fietsen telt wel')
assert.equal(teller.totTot(), 100)
// langzaam lopen met veel metingen (elke 5 m) telt ook
teller = R.maakTeller(); teller.punt(p(0)); n = 0
for (let m = 5; m <= 200; m += 5) n += teller.punt(p(m, 6, 5))
assert.equal(n, 2, '200 m in kleine stapjes = 2 geomon')
// afstand
assert.ok(Math.abs(R.afstand({ lat: 52, lon: 5 }, { lat: 52.001, lon: 5 }) - 111.2) < 0.5)
// GPS: geen GPS = fout, weigeren = 'geweigerd', uitzetten werkt
let fout = ''
R.startRadar(() => {}, f => { fout = f }, null); assert.equal(fout, 'geen-gps')
let gewist = null
const nepGeo = { watchPosition: (ok, nee) => { ok({ coords: { latitude: 52, longitude: 5, accuracy: 9 }, timestamp: 5 }); nee({ code: 1 }); return 7 }, clearWatch: id => { gewist = id } }
const punten = []; fout = ''
const stop = R.startRadar(x => punten.push(x), f => { fout = f }, nepGeo)
assert.deepEqual(punten, [{ lat: 52, lon: 5, nauwkeurig: 9, tijd: 5 }]); assert.equal(fout, 'geweigerd')
stop(); assert.equal(gewist, 7)

// ---- ontmoetingen en vangen ----
assert.equal(G.kiesOntmoeting('water', () => 0).id, 'kikker')
assert.equal(G.kiesOntmoeting('platteland', () => 0).id, 'haan')
assert.equal(G.kiesOntmoeting('platteland', () => 0.99).id, 'draak')   // 15 dec 2026
assert.equal(G.kiesOntmoeting('stad', () => 0.3).id, 'stekelwasbeer')
assert.equal(G.kiesOntmoeting('bos', () => 0.5).id, 'beer')
const alle = new Set([0, 0.4, 0.8].map(r => G.kiesOntmoeting('onbekend', () => r).id))
assert.equal(alle.size, 3, 'een gebied zonder eigen geomon: dan kan het elke soort zijn (15 dec 2026: de stad heeft nu de stekelwasbeer)')
assert.equal(G.lukt(() => 0.24), true); assert.equal(G.lukt(() => 0.25), false)
const T0 = Date.UTC(2026, 11, 1, 12)
let st = G.kiesEerste(G.legeStand(), 'kikker', T0)
st = G.vang(st, 'beer', T0 + 1000, () => 0.5)
assert.equal(st.geomon.length, 2); assert.equal(st.actief, st.geomon[0].id, 'je actieve geomon blijft dezelfde')
st = G.vang(st, 'beer', T0 + 1000, () => 0.7)
assert.equal(new Set(st.geomon.map(g => g.id)).size, 3, 'twee beren op hetzelfde moment krijgen elk een eigen id')
st = G.kiesActief(st, st.geomon[1].id, T0 + 2000)
assert.equal(G.actieve(st).soort, 'beer')
assert.equal(G.kiesActief(st, 'bestaat-niet', T0), st)
assert.equal(G.vang(G.legeStand(), 'haan', T0).actief !== '', true, 'eerste vangst wordt meteen actief')
console.log('test-geomon-radar: kaart, lopen, ontmoeten en vangen kloppen')
