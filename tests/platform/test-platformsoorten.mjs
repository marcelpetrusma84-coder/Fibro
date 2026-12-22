// 22 dec 2026 (Marcel): verschillende soorten platformspellen (platformsoorten.js) en wat ze van de motor vragen.
import assert from 'node:assert/strict'
import { leesLevel, maakWereld, stap, uitTeSpelen } from '../../platformmotor.js'
import * as G from '../../platformsoorten.js'
import * as K from '../../platformknoppen.js'
import { controleer, ALLE_TEKENS } from '../../levelbewerk.js'
const loop = (w, tijd, inv = {}) => { const g = []; for (let t = 0; t < tijd - 1e-9; t += 1 / 60) { stap(w, 1 / 60, inv); g.push(...w.gebeurt) } return g }

assert.equal(new Set(G.SOORTEN.map(s => s.id)).size, G.SOORTEN.length)
for (const s of G.SOORTEN) {
  const st = G.stijlVan(s.id), b = G.besturingVan(s.id)
  assert.deepEqual(K.valideerBesturing(b), [], s.id); assert.deepEqual(G.valideerStijl(st, b), [], s.id)
  assert.deepEqual(controleer(s.level, { tekens: ALLE_TEKENS }), [], s.id + ': het voorbeeldlevel klopt')
  assert.ok(uitTeSpelen(leesLevel(s.level), { max: 2e6, ...G.wereldOpties(st, b).zoek }), s.id + ': het voorbeeldlevel is te halen')
}
// het dash-parcours heeft de dash echt nodig
const d = G.soortVan('dash')
assert.ok(!uitTeSpelen(leesLevel(d.level), { max: 4e5, ...G.wereldOpties(G.stijlVan('dash'), { lopen: 'wijd', knoppen: [] }).zoek }), 'zonder dash haal je het niet')
assert.ok(G.valideerStijl({ ...G.GEWOON, snel: 9 }).length && G.valideerStijl(null).length && G.valideerStijl(G.GEWOON, { lopen: 'geen' }).length)

// het doel: de deur is op slot tot alles weg is
const gang = maakWereld(leesLevel(['..........', '.S.o...D..', '##########']), { doel: 'munten' })
assert.equal(gang.open, false); assert.ok(loop(gang, 2, { rechts: true }).includes('open') && gang.klaar, 'munt gepakt: open en door de deur')
const dicht = maakWereld(leesLevel(['..........', 'o..S...D..', '##########']), { doel: 'munten' })
loop(dicht, 2, { rechts: true }); assert.ok(!dicht.klaar && !dicht.open, 'munt vergeten: de deur blijft dicht')
// vanzelf lopen: omkeren bij een muur
const auto = maakWereld(leesLevel(['........', '.S...#..', '########']), { auto: true })
loop(auto, 0.4); assert.ok(auto.speler.vx > 0); loop(auto, 0.6); assert.ok(auto.speler.vx < 0, 'omgekeerd bij de muur')
// glijden: door een vijand heen, en die is weg
const gl = maakWereld(leesLevel(['............', '.S.x........', '############'])); gl.vijanden[0].vx = 0; loop(gl, 0.05)
assert.ok(loop(gl, 0.5, { glij: true }).includes('raak') && !gl.dood)
// pakken en gooien: de eerste vijand tegen de tweede
const p = maakWereld(leesLevel(['............', '............', '.Sx....x....', '############'])); p.vijanden.forEach(v => { v.vx = 0 }); p.vijanden[0].x = 2.35
assert.ok(loop(p, 0.05, { pak: true }).includes('pak') && p.speler.draagt); loop(p, 0.1)
assert.ok(loop(p, 0.05, { pak: true }).includes('gooi')); loop(p, 2)
assert.ok(p.vijanden[0].dood && !p.dood, 'de gegooide vijand is weg'); assert.ok(p.vijanden[1].dood, 'en raakt de andere')
// sneller en hoger
const v = o => { const w = maakWereld(leesLevel(['.'.repeat(30), '.S' + '.'.repeat(28), '#'.repeat(30)]), o); loop(w, 1, { rechts: true }); return w.speler.x }
assert.ok(v({ snel: 1.25 }) > v({}) && v({}) > v({ snel: 0.8 }))
console.log('Platformsoorten: ' + G.SOORTEN.length + ' soorten, alle voorbeeldlevels te halen')
