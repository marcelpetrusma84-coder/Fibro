// test-geomon-evolutie (9 dec 2026, Marcel): de schildpad evolueert op level 16 tot Schildvuist en op level 32 tot
// Schildridder (geomon.js v18, geomongevecht.js v12).
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const G = await import(new URL('../../geomon.js', import.meta.url))
const V = await import(new URL('../../geomongevecht.js', import.meta.url))

// ---- de drie vormen ----
assert.deepEqual(G.familie('schildpad'), ['schildpad', 'schildvuist', 'schildridder'])
assert.deepEqual(G.familie('schildridder'), ['schildpad', 'schildvuist', 'schildridder'])
assert.deepEqual(G.familie('haan'), ['haan'])
assert.deepEqual(G.volgendeEvolutie('schildpad'), { naar: 'schildvuist', level: 16 })
assert.deepEqual(G.volgendeEvolutie('schildvuist'), { naar: 'schildridder', level: 32 })
assert.equal(G.volgendeEvolutie('schildridder'), null)
assert.equal(G.volgendeEvolutie('beer'), null)
for (const id of G.familie('schildpad')) {
  const s = G.soort(id)
  assert.ok(s.naam && s.naamEn && s.gebied === 'water', id)
  for (const h of ['voor', 'achter', 'verdedig', 'gewond']) {
    const pad = fileURLToPath(new URL('../../' + G.plaatjeVan(s, h).replace(/^\.\//, '').replace(/\?.*$/, ''), import.meta.url))
    assert.ok(existsSync(pad), 'plaatje ' + id + ' ' + h)
  }
  assert.equal(V.TYPE_VAN[id], 'water')
  assert.equal(V.AANVALLEN_VAN[id].length, 3)
  for (const a of V.AANVALLEN_VAN[id]) assert.ok(V.AANVALLEN[a]?.naam && V.AANVALLEN[a].naamEn, 'aanval ' + a)
  assert.equal(V.vleesVan(id), 'zalm')
}
// elke vorm wat sterker op hetzelfde level, en taaier dan de kikker
const w = id => V.waarden(id, 20)
assert.ok(w('schildvuist').aanval > w('schildpad').aanval && w('schildridder').verdediging > w('schildvuist').verdediging)
assert.ok(w('schildpad').verdediging > w('kikker').verdediging)

// ---- alleen de eerste vorm als eerste geomon, uit een ei of in de lijst ----
assert.ok(G.GEWONE.some(s => s.id === 'schildpad'))
assert.ok(!G.GEWONE.some(s => s.id === 'schildvuist' || s.id === 'schildridder'))

// ---- vormOpLevel ----
assert.equal(G.vormOpLevel('schildpad', 1), 'schildpad')
assert.equal(G.vormOpLevel('schildpad', 15), 'schildpad')
assert.equal(G.vormOpLevel('schildpad', 16), 'schildvuist')
assert.equal(G.vormOpLevel('schildpad', 40), 'schildridder')
assert.equal(G.vormOpLevel('schildvuist', 33), 'schildridder')
assert.equal(G.vormOpLevel('kikker', 50), 'kikker')
assert.equal(G.vormOpLevel('bestaatniet', 50), 'bestaatniet')

// ---- evolueren door ervaring ----
let st = G.kiesEerste(G.legeStand(), 'schildpad', 1000)
const id = st.actief
st = { ...st, geomon: st.geomon.map(g => ({ ...g, level: 15, xp: G.xpNodig(15) - 5 })) }
let r = G.naGevecht(st, id, { leven: 80, xp: 4 }, 2000)
assert.equal(r.omhoog, 0); assert.equal(r.evolutie, null); assert.equal(r.st.geomon[0].soort, 'schildpad')
r = G.naGevecht(r.st, id, { leven: 80, xp: 10 }, 3000)
assert.equal(r.omhoog, 1)
assert.deepEqual(r.evolutie, { van: 'schildpad', naar: 'schildvuist' })
const g = r.st.geomon[0]
assert.equal(g.soort, 'schildvuist'); assert.equal(g.level, 16); assert.equal(g.id, id, 'dezelfde geomon (zijn naam, zijn verzorging)')
// naam en verzorging blijven
st = { ...r.st, geomon: r.st.geomon.map(x => ({ ...x, naam: 'Turbo' })) }
// in één keer heel veel ervaring: meteen door naar de laatste vorm
let veel = 0; for (let l = 16; l < 33; l++) veel += G.xpNodig(l)
r = G.naGevecht(st, id, { leven: 80, xp: veel }, 4000)
assert.deepEqual(r.evolutie, { van: 'schildvuist', naar: 'schildridder' })
assert.equal(r.st.geomon[0].soort, 'schildridder'); assert.equal(r.st.geomon[0].naam, 'Turbo')
r = G.naGevecht(r.st, id, { leven: 80, xp: 99999 }, 5000)
assert.equal(r.evolutie, null, 'de Schildridder evolueert niet meer'); assert.equal(r.st.geomon[0].level, G.MAX_LEVEL)
// een kikker evolueert niet
const kik = G.verdienXp({ id: 'k', soort: 'kikker', level: 15, xp: 0 }, 99999)
assert.equal(kik.evolutie, null); assert.equal(kik.g.soort, 'kikker')
// in de Arena ook (beloon)
st = G.kiesEerste(G.legeStand(), 'schildpad', 1000)
st = { ...st, geomon: st.geomon.map(x => ({ ...x, level: 15, xp: G.xpNodig(15) - 1 })) }
const b = G.beloon(st, st.actief, { xp: 5, munten: 1 }, 2000)
assert.deepEqual(b.evolutie, { van: 'schildpad', naar: 'schildvuist' })
assert.equal(G.beloon(st, 'nietbestaand', { xp: 5 }).evolutie, null)

// ---- een wilde of geruilde schildpad op een hoog level is meteen de sterkere vorm ----
st = G.vang(G.legeStand(), 'schildpad', 1000, () => 0.5, { level: 20 })
assert.equal(st.geomon[0].soort, 'schildvuist')
st = G.vang(G.legeStand(), 'schildpad', 1000, () => 0.5, { level: 3 })
assert.equal(st.geomon[0].soort, 'schildpad')
const terug = G.leesStand(JSON.stringify({ geomon: [{ id: 'a1', soort: 'schildpad', level: 35, bijgewerkt: 1000 }], actief: 'a1' }), 2000)
assert.equal(terug.geomon[0].soort, 'schildridder')

console.log('test-geomon-evolutie: alles goed')
