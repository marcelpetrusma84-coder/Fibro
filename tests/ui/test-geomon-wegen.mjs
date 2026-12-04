// test-geomon-wegen.mjs (4 dec 2026, Marcel): wegen en paden voor de radar (geomonwereld.js v2, tests/gen/geomon_gebieden.py).
//   - het proefkaartje (tests/fixtures/geomon-wegen): drukke weg, straat, voetpad en spoor; geen tunnel, oprit of geplande weg
//   - een weg over de rand van een wegtegel staat in beide wegtegels
//   - welke wegtegels bij een rondje horen; alleen die worden opgehaald, één keer
//   - wegen(lat, lon, straal) geeft alleen wat in de buurt ligt; plekkenBij geeft alle automaatplekken in de buurt
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
const W = await import(new URL('../../geomonwereld.js', import.meta.url))

const MAP = new URL('../fixtures/geomon-wegen/', import.meta.url)
const INDEX = JSON.parse(readFileSync(new URL('index.json', MAP), 'utf8'))
assert.equal(INDEX.wegtegel, 50)
assert.equal(INDEX.tegels['17_10'].length, 3, 'de derde code is die van de wegen')

// ---- de bestanden lezen ----
const lees = f => W.leesWegen(gunzipSync(readFileSync(new URL('wegen/' + f, MAP))))
const a = lees('17_10_0_2.bin.gz'), b = lees('17_10_1_3.bin.gz')
const soorten = [...a, ...b].map(l => l.soort)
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
const bestanden = Object.fromEntries([...readdirSync(MAP).filter(f => f.includes('.')).map(f => [f, readFileSync(new URL(f, MAP))]), ...readdirSync(new URL('wegen/', MAP)).map(f => [f, readFileSync(new URL('wegen/' + f, MAP))])])
const log = []
const ophalen = async adres => {
  log.push(adres.split('/').slice(-2).join('/').split('?')[0])
  const b = bestanden[adres.split('/').pop().split('?')[0]]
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
const voor = log.length
await w.bijWegen(52.093, 5.127, 150)
assert.equal(log.length, voor, 'een tweede keer: niets opnieuw ophalen')
// een stukje zonder wegen (404): geen fout, gewoon niets
await w.bijWegen(52.115, 5.095, 150)
assert.deepEqual(w.wegen(52.115, 5.095, 150), [])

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
