// test-geomon-yogi.mjs (6 dec 2026, Marcel): Yogi, de psychische geomon (geomon.js v16, geomongevecht.js v11,
// geomonwinkels.js v6).
//   - zeldzaam en overal: 4% van de ontmoetingen, bij een gebedshuis of spirituele plek 40%
//   - nooit je eerste geomon, nooit uit een ei, nooit de computer in de arena
//   - zweeft alleen voor en achter; heeft een spiek-plaatje (één oog open)
//   - type Psyche: wint van water, verliest van bos; aanvallen Laten zweven, Gedachtestoot, Meditatie; geeft kruiden
//   - gebedshuizen uit de kaart: leesWinkels en dichtbijGebedshuis; geen automaat bij een gebedshuis
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const G = await import(new URL('../../geomon.js', import.meta.url))
const V = await import(new URL('../../geomongevecht.js', import.meta.url))
const W = await import(new URL('../../geomonwinkels.js', import.meta.url))
const A = await import(new URL('../../geomonarena.js', import.meta.url))

const y = G.soort('yogi')
assert.ok(y && y.zeldzaam && y.gebied === 'overal' && y.naamEn === 'Yogi')
assert.ok(!G.GEWONE.some(s => s.id === 'yogi') && G.GEWONE.length === 7)   // 9 dec 2026: + de schildpad (niet zijn evoluties); 15 dec 2026: + draak, stekelwasbeer, kusvis

// ---- ontmoetingen ----
const reeks = n => Array.from({ length: n }, (_, i) => (i + 0.5) / n)
const tel = (gebied, opts) => reeks(10000).filter(r => G.kiesOntmoeting(gebied, () => r, opts).id === 'yogi').length / 10000
for (const g of ['stad', 'bos', 'water', 'platteland', 'onbekend']) {
  assert.ok(Math.abs(tel(g) - G.YOGI_KANS) < 0.002, 'overal zeldzaam (' + g + '): ' + tel(g))
  assert.ok(Math.abs(tel(g, { spiritueel: true }) - G.YOGI_KANS_SPIRITUEEL) < 0.002, 'bij een gebedshuis vaak (' + g + ')')
}
assert.equal(G.kiesOntmoeting('bos', () => 0.5).id, 'beer'); assert.equal(G.kiesOntmoeting('bos', () => 0.63).id, 'yogi')
assert.equal(G.kiesOntmoeting('water', () => 0.2, { spiritueel: true }).id, 'kikker', 'ook bij een kerk meestal de gewone')
// nooit uit een ei of als computer
let st = G.kiesEerste(G.legeStand(), 'haan', 1000)
for (const r of reeks(200)) {
  const u = G.broedUit({ ...st, tas: { ei: 1 } }, 2000, () => r)
  assert.ok(u.gelukt && u.soort !== 'yogi', 'een ei: nooit Yogi')
  assert.notEqual(A.kiesComputerMon(5, 'normaal', () => r).soort, 'yogi')
}

// ---- plaatjes en zweven ----
for (const h of ['voor', 'achter', 'verdedig', 'gewond', 'spiek']) {
  const p = G.plaatjeVan('yogi', h); assert.match(p, new RegExp('yogi-' + h + '\\.webp'))
  readFileSync(new URL('../../' + p.slice(2).split('?')[0], import.meta.url))
}
assert.ok(y.mediteert)
assert.ok(G.zweeftIn('yogi', 'voor') && G.zweeftIn('yogi', 'achter'))
assert.ok(!G.zweeftIn('yogi', 'verdedig') && !G.zweeftIn('yogi', 'gewond'), 'verdedigen en gewond: op de grond')
assert.ok(G.zweeftIn('haan', 'gewond') && !G.zweeftIn('beer', 'voor'), 'de kip zoals altijd, de beer nooit')

// ---- gevecht ----
assert.equal(V.TYPE_VAN.yogi, 'psyche')
assert.deepEqual(V.AANVALLEN_VAN.yogi, ['zweven', 'gedachtestoot', 'meditatie'])
assert.equal(V.AANVALLEN.gedachtestoot.type, 'psyche'); assert.equal(V.AANVALLEN.meditatie.effect, 'genezen')
assert.ok(V.AANVALLEN.zweven.kracht > 0 && !V.AANVALLEN.zweven.type, 'Laten zweven: een gewone aanval')
assert.equal(V.typeFactor('psyche', 'kikker'), V.SUPER, 'psyche wint van water')
assert.equal(V.typeFactor('bos', 'yogi'), V.SUPER, 'bos wint van psyche')
assert.equal(V.typeFactor('psyche', 'beer'), V.NIET_ZO)
assert.equal(V.typeFactor('psyche', 'yogi'), 0, 'immuun voor zijn eigen type')
assert.equal(V.typeFactor('veld', 'beer'), V.SUPER, 'de oude regels blijven: veld wint van bos')
assert.equal(V.vleesVan('yogi'), 'kruiden')
{ // Yogi tegen Yogi kan nog steeds: Laten zweven werkt (geen eindeloos gevecht)
  const a = V.vechter('yogi', 5, 100), b = V.vechter('yogi', 5, 100)
  assert.ok(V.schade(a, b, V.AANVALLEN.zweven.kracht, () => 0.5) > 0)
}

// ---- gebedshuizen uit de kaart ----
const w = W.leesWinkels({ schaal: 1e5, gebedshuis: [[5209070, 512140]], supermarkt: [[5209000, 512100]] })
assert.equal(w.gebedshuis.length, 1)
const M = 1 / 111320
assert.equal(W.dichtbijGebedshuis(w, 52.0907 + 100 * M, 5.1214)?.index, 0, '100 m: in de buurt')
assert.equal(W.dichtbijGebedshuis(w, 52.0907 + 140 * M, 5.1214), null, '140 m: te ver')
assert.equal(W.dichtbijGebedshuis(W.leesWinkels({ schaal: 1e5 }), 52.09, 5.12), null, 'een oude kaart zonder gebedshuizen')
assert.ok(!W.SOORTEN.includes('gebedshuis'), 'bij een gebedshuis staat geen automaat')
console.log('test-geomon-yogi: alles goed')
