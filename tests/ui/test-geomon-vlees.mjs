// test-geomon-vlees.mjs (4 dec 2026): vlees als je een wilde geomon verslaat (geomon.js v10, geomongevecht.js v8).
import assert from 'node:assert/strict'
const G = await import(new URL('../../geomon.js', import.meta.url))
const V = await import(new URL('../../geomongevecht.js', import.meta.url))

// per type een eigen stuk vlees
assert.equal(V.vleesVan('haan'), 'kippenpoot', 'veld: kippenpoot')
assert.equal(V.vleesVan('kikker'), 'zalm', 'water: zalmmoot')
assert.equal(V.vleesVan('beer'), 'biefstuk', 'bos: biefstuk')
for (const t of Object.keys(V.TYPES)) assert.ok(G.ITEMS[V.VLEES_VAN_TYPE[t]], 'elk type heeft vlees: ' + t)
for (const s of G.SOORTEN) {
  const it = G.ITEMS[V.vleesVan(s.id)]
  if (s.id === 'yogi') assert.ok(it.geplukt && it.doet.leven > 0, 'Yogi (psyche) geeft geneeskrachtige kruiden (6 dec 2026)')
  else assert.ok(it.vlees, 'elke geomon geeft vlees: ' + s.id)
}
// vlees is eten, met Marcels plaatje, en niet te koop
for (const id of ['kippenpoot', 'zalm', 'biefstuk']) {
  const it = G.ITEMS[id]
  assert.ok(it.vlees && G.isEten(id) && it.naamEn && it.doet.buik > 0, id)
  assert.match(it.plaatje, new RegExp('assets/geomon/vlees-' + id + '\\.webp'))
  for (const a of Object.values(G.AUTOMATEN)) assert.ok(!a.items.includes(id), id + ' niet in een automaat')
}
// in je tas
let st = G.legeStand()
let r = G.stopInTas(st, 'zalm')
assert.equal(r.erbij, 1); assert.equal(r.st.tas.zalm, 1); assert.equal(st.tas.zalm, undefined, 'de oude stand blijft')
r = G.stopInTas({ ...st, tas: { zalm: G.MAX_IN_TAS } }, 'zalm')
assert.equal(r.erbij, 0); assert.equal(r.st.tas.zalm, G.MAX_IN_TAS)
assert.equal(G.stopInTas(st, 'nepvlees').erbij, 0)
// bewaren en weer inlezen; geven werkt zoals ander eten
assert.deepEqual(G.leesStand(JSON.stringify({ ...st, tas: { biefstuk: 2 } })).tas, { biefstuk: 2 })
const vrij = G.zetVrij({ ...G.kiesEerste(G.legeStand(), 'beer', 1000), tas: { biefstuk: 1 } }, true, 1000)
const honger = { ...vrij, geomon: vrij.geomon.map(g => ({ ...g, buik: 10 })) }
const na = G.gebruik(honger, 'biefstuk', 1000)
assert.equal(na.gelukt, true); assert.equal(na.st.geomon[0].buik, 55); assert.equal(na.st.tas.biefstuk, undefined)
console.log('test-geomon-vlees: alles goed')
