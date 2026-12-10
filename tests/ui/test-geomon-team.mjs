// test-geomon-team.mjs (10 dec 2026, Marcel): je team van 6 bij Geomon (geomon.js).
//   - hoogstens 6 in je team; de rest in de opslag; een nieuwe komt in je team als er plek is
//   - wie in de opslag slaapt, krijgt geen honger (de meters staan stil); je team wel
//   - wisselen: de ene naar de opslag, de andere in je team (op dezelfde plek); was hij actief, dan de nieuwe
//   - alleen iemand uit je team kan actief worden; het team blijft bewaard (leesStand)
import assert from 'node:assert/strict'
const G = await import(new URL('../../geomon.js', import.meta.url))
const T0 = 1_700_000_000_000, UUR = 3600000
let st = G.legeStand()
for (let i = 0; i < 8; i++) st = G.vang(st, i % 2 ? 'haan' : 'kikker', T0 + i, () => i / 10)
assert.equal(G.teamVan(st).length, 6); assert.equal(G.opslagVan(st).length, 2)
assert.deepEqual(G.teamVan(st), st.geomon.slice(0, 6).map(g => g.id), 'de eerste 6')
const slaper = G.opslagVan(st)[0], lid = G.teamGeomon(st)[2]
const later = G.bijwerken(st, T0 + 10 * UUR)
assert.equal(later.geomon.find(g => g.id === slaper.id).buik, slaper.buik, 'in de opslag: geen honger')
assert.ok(later.geomon.find(g => g.id === lid.id).buik < lid.buik, 'in je team: wel')
assert.equal(G.kiesActief(st, slaper.id, T0).actief, st.actief, 'iemand uit de opslag kan niet actief worden')
let w = G.wisselTeam(st, lid.id, slaper.id, T0 + 1)
assert.equal(G.teamVan(w)[2], slaper.id, 'op dezelfde plek'); assert.ok(!G.inTeam(w, lid.id))
w = G.wisselTeam(st, st.actief, slaper.id, T0 + 1)
assert.equal(w.actief, slaper.id, 'de actieve naar de opslag: de nieuwe wordt actief')
const terug = G.leesStand(JSON.stringify(w), T0 + 2)
assert.deepEqual(G.teamVan(terug), G.teamVan(w), 'het team blijft bewaard')
// een plek vrij (er gaat er een weg): die wordt aangevuld
const zeven = { ...w, geomon: w.geomon.filter(g => g.id !== G.teamVan(w)[5]) }
assert.equal(G.teamVan(zeven).length, 6, 'een lege plek wordt aangevuld')
console.log('geomon team: goed')
