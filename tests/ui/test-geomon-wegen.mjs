// test-geomon-wegen.mjs (4 dec 2026, Marcel): wegen en paden voor de radar (geomonwereld.js v2, tests/gen/geomon_gebieden.py).
//   - het proefkaartje (tests/fixtures/geomon-wegen): drukke weg, straat, voetpad en spoor; geen tunnel, oprit of geplande weg
//   - een weg over de rand van een wegtegel staat in beide wegtegels
//   - welke wegtegels bij een rondje horen; alleen die worden opgehaald, één keer
//   - wegen(lat, lon, straal) geeft alleen wat in de buurt ligt; plekkenBij geeft alle automaatplekken in de buurt
//   - v3: het park is een vlak; gebouwen als rechthoekjes (geen schuurtjes), alleen de gebouwtegel in de buurt
//   - v6 (11 dec 2026): inPark: binnen het Proefpark wel, ernaast niet; zonder geladen wegtegel niet
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
const W = await import(new URL('../../geomonwereld.js', import.meta.url))

const MAP = new URL('../fixtures/geomon-wegen/', import.meta.url)
const INDEX = JSON.parse(readFileSync(new URL('index.json', MAP), 'utf8'))
assert.equal(INDEX.wegtegel, 50)
assert.equal(INDEX.tegels['17_10'].length, 4, 'de derde code is die van de wegen, de vierde die van de gebouwen')
assert.equal(INDEX.gebouwtegel, 20)

// ---- de bestanden lezen ----
const lees = f => W.leesWegen(gunzipSync(readFileSync(new URL('wegen/' + f, MAP))))
const a = lees('17_10_0_2.bin.gz'), b = lees('17_10_1_3.bin.gz')
const soorten = [...a, ...b].map(l => l.soort)
// het park (soort 10): een vlak, alleen in de wegtegel die het raakt
const park = a.find(l => l.soort === W.WEG.PARK)
assert.ok(park && park.punten.length / 2 >= 4 && park.punten.length / 2 <= 5, 'het Proefpark is een vlak van 4 hoeken')
assert.ok(Math.abs(park.vak[0] - 52.0935) < 2e-5 && Math.abs(park.vak[3] - 5.1285) < 2e-5, 'op de goede plek')
assert.ok(!b.some(l => l.soort === W.WEG.PARK))
for (const s of [W.WEG.GROOT, W.WEG.STRAAT, W.WEG.PAD, W.WEG.SPOOR]) assert.ok(soorten.includes(s), 'soort ' + s)
assert.equal(a.filter(l => l.soort === W.WEG.STRAAT).length, 1, 'de oprit (service=driveway) telt niet')
assert.equal(a.filter(l => l.soort === W.WEG.GROOT).length, 1, 'de tunnel telt niet (één drukke weg)')
assert.ok(b.some(l => l.soort === W.WEG.GROOT), 'de N123 loopt door in de wegtegel ernaast')
const n123 = a.find(l => l.soort === W.WEG.GROOT)
assert.ok(Math.abs(n123.punten[0] - 52.092) < 2e-5 && Math.abs(n123.punten[1] - 5.100) < 2e-5, 'het eerste punt klopt (~1 m)')
const pad = a.find(l => l.soort === W.WEG.PAD)
assert.ok(pad.punten.length / 2 <= 3, 'het bijna rechte voetpad is vereenvoudigd (' + pad.punten.length / 2 + ' punten)')
assert.throws(() => W.leesWegen(new Uint8Array(20)), /Geen wegtegel/)

// ---- welke wegtegels ----
assert.deepEqual(W.wegtegelsBij(INDEX, 52.093, 5.127, 150).map(t => t.naam), ['17_10_0_2'])
assert.deepEqual(W.wegtegelsBij(INDEX, 52.1049, 5.13, 150).map(t => t.naam), ['17_10_0_2', '17_10_1_2'], 'vlak bij de rand: de buur erbij')
assert.equal(W.wegtegelsBij(INDEX, 52.093, 5.127, 150)[0].tegel, '17_10')

// ---- ophalen: alleen wat nodig is, één keer ----
const bestanden = Object.fromEntries([...readdirSync(MAP).filter(f => f.includes('.')).map(f => [f, readFileSync(new URL(f, MAP))]), ...readdirSync(new URL('wegen/', MAP)).map(f => [f, readFileSync(new URL('wegen/' + f, MAP))]), ...readdirSync(new URL('gebouwen/', MAP)).map(f => ['g' + f, readFileSync(new URL('gebouwen/' + f, MAP))])])
const log = []
const ophalen = async adres => {
  log.push(adres.split('/').slice(-2).join('/').split('?')[0])
  const delen = adres.split('?')[0].split('/'), naam = delen.pop()
  const b = bestanden[(delen.pop() === 'gebouwen' ? 'g' : '') + naam]
  return b ? new Response(b, { status: 200 }) : new Response('', { status: 404 })
}
const uitpakken = async buf => new Uint8Array(gunzipSync(Buffer.from(buf)))
const w = W.maakWereld({ ophalen, kast: null, uitpakken, opslag: null, zuinig: () => false })
assert.deepEqual(w.wegen(52.093, 5.127, 150), [], 'nog niets geladen')
await w.bijWegen(52.093, 5.127, 150)
assert.ok(log.includes('wegen/17_10_0_2.bin.gz')); assert.ok(!log.includes('wegen/17_10_1_3.bin.gz'), 'ver weg: niet ophalen')
const hier = w.wegen(52.093, 5.127, 150)
assert.ok(hier.some(l => l.soort === W.WEG.STRAAT), 'de straat ligt hier')
assert.ok(!hier.some(l => l.soort === W.WEG.PAD), 'het voetpad bij het bos (1,5 km) niet')
assert.ok(hier.some(l => l.soort === W.WEG.PARK), 'het park ligt hier ook')
// ---- v6: sta je in een park? (het gevechtsveld 'park') ----
assert.equal(W.binnenVlak(park.punten, 52.094, 5.127), true)
assert.equal(W.binnenVlak(park.punten, 52.093, 5.127), false)
assert.equal(w.inPark(52.094, 5.127), true, 'midden in het Proefpark')
assert.equal(w.inPark(52.093, 5.127), false, 'op de straat ernaast')
assert.equal(w.inPark(52.094, 5.124), false, 'net naast het park')
assert.equal(W.maakWereld({ ophalen, kast: null, uitpakken, opslag: null }).inPark(52.094, 5.127), false, 'nog niets geladen: geen park')
const voor = log.length
await w.bijWegen(52.093, 5.127, 150)
assert.equal(log.length, voor, 'een tweede keer: niets opnieuw ophalen')
// een stukje zonder wegen (404): geen fout, gewoon niets
await w.bijWegen(52.115, 5.095, 150)
assert.deepEqual(w.wegen(52.115, 5.095, 150), [])

// ---- gebouwen (v3) ----
const gb = W.leesGebouwen(gunzipSync(readFileSync(new URL('gebouwen/17_10_2_6.bin.gz', MAP))))
const gb2 = W.leesGebouwen(gunzipSync(readFileSync(new URL('gebouwen/17_10_1_7.bin.gz', MAP))))
assert.equal(gb.length + gb2.length, 4, 'vier gebouwen: het schuurtje (3 x 3 m) telt niet')
const alle = [...gb, ...gb2]
const flat = alle.find(g => Math.max(g.b, g.l) > 30)
assert.ok(flat && Math.abs(Math.max(flat.b, flat.l) - 40) <= 1 && Math.abs(Math.min(flat.b, flat.l) - 15) <= 1, 'de flat: 40 x 15 m')
assert.ok(Math.abs(flat.lat - 52.0922) < 2e-5 && Math.abs(flat.lon - 5.1272) < 3e-5, 'midden van de flat klopt')
const scheef = alle.find(g => g.hoek % 90 !== 0)
assert.ok(scheef && (Math.abs(scheef.hoek - 30) <= 1 || Math.abs(scheef.hoek - 120) <= 1), 'het scheve huis staat scheef (' + scheef?.hoek + ')')
assert.throws(() => W.leesGebouwen(new Uint8Array(20)), /Geen gebouwtegel/)
assert.deepEqual(W.gebouwtegelsBij(INDEX, 52.0925, 5.1268, 100).map(t => t.naam), ['17_10_1_7'])
assert.equal(w.gebouwenKlaar(52.0925, 5.1268, 100), false)
await w.bijGebouwen(52.0925, 5.1268, 100)
assert.equal(w.gebouwenKlaar(52.0925, 5.1268, 100), true)
assert.equal(w.gebouwen(52.0925, 5.1268, 100).length, 3, 'drie huizen in de buurt')
assert.ok(log.includes('gebouwen/17_10_1_7.bin.gz') && !log.includes('gebouwen/17_10_2_6.bin.gz'), 'alleen de gebouwtegel hier')

// ---- automaatplekken in de buurt ----
const w2 = W.maakWereld({ ophalen: async adres => {
  const naam = adres.split('/').pop().split('?')[0]
  if (naam === 'index.json') return new Response(JSON.stringify({ ...INDEX, tegels: { '17_10': ['', 'x'] } }))
  if (naam === '17_10.json') return new Response(JSON.stringify({ schaal: 1e5, supermarkt: [[5209300, 512700], [5209350, 512700]], drogist: [[5219300, 512700]], kerkhof: [[5209300, 512710, 20]] }))
  return new Response('', { status: 404 })
}, kast: null, uitpakken, opslag: null, zuinig: () => false })
await w2.bij(52.093, 5.127)
const p = w2.plekkenBij(52.093, 5.127, 150)
assert.deepEqual(p.map(x => [x.soort, x.afstand]), [['supermarkt', 0], ['supermarkt', 56]], 'binnen 150 m, dichtstbij eerst; geen kerkhof')

console.log('test-geomon-wegen: alles goed')
