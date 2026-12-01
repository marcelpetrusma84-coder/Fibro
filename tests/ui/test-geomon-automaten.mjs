// test-geomon-automaten.mjs (1 dec 2026): Geomon fase 4 - munten, de tas en de automaten.
//   - winkels lezen (tests/fixtures/geomon-mini-winkels.json, gemaakt door tests/gen/geomon_gebieden.py) en de dichtstbijzijnde
//     binnen 40 m vinden; verder weg = geen automaat
//   - kopen (te duur, tas vol), gebruiken (alleen vrij, nooit boven 100), munten verdienen; oude opslag krijgt startmunten
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const W = await import(new URL('../../geomonwinkels.js', import.meta.url))
const G = await import(new URL('../../geomon.js', import.meta.url))

// ---- winkels ----
const json = JSON.parse(readFileSync(new URL('../fixtures/geomon-mini-winkels.json', import.meta.url), 'utf8'))
const w = W.leesWinkels(json)
assert.deepEqual(w.supermarkt, [[52.015, 5.006]])
assert.equal(w.drogist.length, 1)
const M = 1 / 111194.9
assert.deepEqual(W.dichtbij(w, 52.015 + 20 * M, 5.006), { soort: 'supermarkt', afstand: 20 })
assert.equal(W.dichtbij(w, 52.015 + 55 * M, 5.006), null, '55 m: te ver')
assert.equal(W.dichtbij(w, 52.015 + 55 * M, 5.006, 60)?.soort, 'supermarkt', 'met 60 m (je stond er al): nog wel')
assert.equal(W.dichtbij(w, w.drogist[0][0], w.drogist[0][1])?.soort, 'drogist')
assert.equal(W.dichtbij(null, 52, 5), null); assert.equal(W.dichtbij(w, NaN, 5), null)
assert.deepEqual(W.leesWinkels({ supermarkt: [[1, 2], 'x', [NaN, 1]] }).supermarkt, [[0.00001, 0.00002]])
const echt = W.leesWinkels(JSON.parse(readFileSync(new URL('../../assets/geomon/nl-winkels.json', import.meta.url), 'utf8')))
assert.ok(echt.supermarkt.length > 1000 && echt.drogist.length > 500, 'de echte lijst van Nederland')
const t0 = performance.now(); for (let i = 0; i < 100; i++) W.dichtbij(echt, 52.37 + i * 1e-4, 4.89); 
assert.ok(performance.now() - t0 < 500, 'snel genoeg om bij elke GPS-meting te kijken')
const stil = console.warn; console.warn = () => {}
assert.equal(await W.laadWinkels({ opnieuw: true, ophalen: async () => ({ ok: false, status: 404 }) }), null)
console.warn = stil
assert.equal((await W.laadWinkels({ opnieuw: true, ophalen: async () => ({ ok: true, json: async () => json }) })).supermarkt.length, 1)

// ---- items ----
assert.deepEqual(G.itemsVan('supermarkt'), ['appel', 'koekje', 'visje', 'groentebak'])
assert.deepEqual(G.itemsVan('drogist'), ['pleister', 'opknapper', 'vitamine', 'verzorgborstel'])
for (const [id, it] of Object.entries(G.ITEMS)) {
  assert.ok(it.prijs > 0 && it.naam && it.naamEn && it.icoon, id)
  for (const k of Object.keys(it.doet)) assert.ok(['leven', 'buik', 'blij', 'schoon'].includes(k), id + ': ' + k)
}

// ---- kopen en gebruiken ----
const T0 = Date.UTC(2026, 11, 1, 12)
let st = G.kiesEerste(G.legeStand(), 'kikker', T0)
assert.equal(st.munten, 10); assert.deepEqual(st.tas, { appel: 3 })
let r = G.koop(st, 'opknapper'); assert.equal(r.gelukt, true); st = r.st
assert.equal(st.munten, 2); assert.equal(st.tas.opknapper, 1)
r = G.koop(st, 'koekje'); assert.equal(r.gelukt, false); assert.equal(r.reden, 'te-duur'); assert.equal(r.st, st)
assert.equal(G.koop(st, 'taart').reden, 'onbekend')
assert.equal(G.koop({ ...st, munten: 99, tas: { appel: 99 } }, 'appel').reden, 'vol')
// gebruiken: alleen vrij
assert.equal(G.gebruik(st, 'opknapper', T0).gelukt, false)
st = G.zetVrij(st, true, T0)
st = G.naGevecht(st, st.actief, { leven: 10 }, T0).st
r = G.gebruik(st, 'opknapper', T0); assert.equal(r.gelukt, true); st = r.st
assert.equal(G.actieve(st).leven, 70); assert.equal(st.tas.opknapper, undefined, 'op = weg uit de tas')
assert.equal(G.gebruik(st, 'opknapper', T0).gelukt, false, 'niet meer in je tas')
r = G.gebruik(st, 'appel', T0); st = r.st
assert.equal(G.actieve(st).buik, 100, 'nooit boven 100'); assert.equal(st.tas.appel, 2)
// munten verdienen
assert.equal(G.verdien(st, 5).munten, 7); assert.equal(G.verdien(st, -5).munten, 2); assert.equal(G.verdien({ ...st, munten: 9998 }, 5).munten, 9999)
assert.equal(G.MUNTEN.winnen(1), 3); assert.equal(G.MUNTEN.winnen(9), 6)
// opslag: munten en tas blijven; rommel wordt weggelaten; oude opslag krijgt het begin
const terug = G.leesStand(JSON.stringify({ ...st, tas: { appel: 2, taart: 5, pleister: -1, visje: 3.7 } }), T0)
assert.equal(terug.munten, 2); assert.deepEqual(terug.tas, { appel: 2, visje: 3 })
const oud = G.leesStand({ geomon: [{ id: 'o', soort: 'haan' }] }, T0)
assert.equal(oud.munten, 10); assert.deepEqual(oud.tas, { appel: 3 })
assert.equal(G.leesStand({ munten: -40 }, T0).munten, 0)
console.log('test-geomon-automaten: winkels, kopen, gebruiken en munten kloppen')
