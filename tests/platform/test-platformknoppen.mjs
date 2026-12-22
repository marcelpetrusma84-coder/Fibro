// 22 dec 2026 (Marcel): knoppen op het scherm voor platformspellen (platformknoppen.js) en de acties in platformmotor.js.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { leesLevel, maakWereld, stap, uitTeSpelen } from '../../platformmotor.js'
import * as K from '../../platformknoppen.js'
import { PLEKKEN } from '../../platformknoppen-plekken.js'

const loop = (w, tijd, inv = {}) => { const g = []; for (let t = 0; t < tijd - 1e-9; t += 1 / 60) { stap(w, 1 / 60, typeof inv === 'function' ? inv(t) : inv); g.push(...w.gebeurt) } return g }
const VLAK = ['..............................', '..............................', '.S............................', '##############################']
const wereld = k => { const w = maakWereld(leesLevel(k)); loop(w, 0.1); return w }

// rennen: verder in dezelfde tijd
const a = wereld(VLAK), b = wereld(VLAK)
loop(a, 1, { rechts: true }); loop(b, 1, { rechts: true, ren: true })
assert.ok(b.speler.x > a.speler.x + 1.5, 'rennen is sneller')
// dash: een stoot vooruit, één per druk (vasthouden telt niet door), en in de lucht val je even niet
const d = wereld(VLAK), x0 = d.speler.x
assert.equal(loop(d, 1.6, { dash: true }).filter(g => g === 'dash').length, 1, 'vasthouden = één dash')
assert.ok(d.speler.x - x0 > 2 && d.speler.x - x0 < 6, 'een dash van een paar tegels: ' + (d.speler.x - x0))
// slaan: alleen vlak voor je; schieten: ook verderop, maar niet door een muur
const vijand = maakWereld(leesLevel(['..........', '.S.x......', '##########'])); vijand.vijanden[0].vx = 0
assert.ok(loop(vijand, 0.2, { slaan: true }).includes('raak') && vijand.vijanden[0].dood, 'slaan verslaat een vijand vlak voor je')
const ver = maakWereld(leesLevel(['..........', '.S......x.', '##########'])); ver.vijanden[0].vx = 0
assert.ok(!loop(ver, 0.2, { slaan: true }).includes('raak'), 'te ver om te slaan')
assert.ok(loop(ver, 0.7, { schiet: true }).includes('raak') && ver.kogels.length === 0, 'schieten haalt hem wel, de kogel is weg')
const muur = maakWereld(leesLevel(['..........', '.S..#...x.', '##########'])); muur.vijanden[0].vx = 0
assert.ok(!loop(muur, 1, { schiet: true }).includes('raak'), 'niet door een muur')
// zakken: door een plank, niet door een muur
const plank = wereld(['......', '.S....', '------', '......', '######'])
loop(plank, 0.6, { zak: true }); assert.equal(Math.round(plank.speler.y), 4, 'door de plank op de vloer')
const vloer = wereld(VLAK); assert.ok(!loop(vloer, 0.3, { zak: true }).includes('zak'), 'niet door de vloer')
// zonder deze invoer is alles zoals het was
assert.ok(!loop(wereld(VLAK), 1, { rechts: true, spring: true }).some(g => ['dash', 'slag', 'schot', 'zak'].includes(g)))
// een sprong die alleen met een dash of rennen lukt: de editor weet het als het spel die knop heeft
const kloof = n => leesLevel(['.'.repeat(n + 10), '.'.repeat(n + 10), '.'.repeat(n + 10), '.'.repeat(n + 10), '.S' + '.'.repeat(n + 5) + 'D..', '####' + '.'.repeat(n) + '######'])
let n = 6; while (uitTeSpelen(kloof(n), { max: 3e5 })) n++
assert.ok(uitTeSpelen(kloof(n), { max: 1e6, ren: true }), 'met rennen is een kloof van ' + n + ' wel te halen')

// de besturing nakijken
const s = { actie: 'spring', beeld: 'a' }, goed = { lopen: 'kruis', knoppen: [s, { actie: 'slaan', beeld: 'zwaard' }] }
assert.deepEqual(K.valideerBesturing(goed), []); assert.deepEqual(K.valideerBesturing(K.STANDAARD), [])
for (const fout of [null, {}, { lopen: 'x', knoppen: [] }, { lopen: 'kruis', knoppen: [] }, { lopen: 'kruis', knoppen: [s, { actie: 'slaan', beeld: 'a' }] }, { lopen: 'kruis', knoppen: [s, s] },
  { lopen: 'schuif', knoppen: [s] }, { lopen: 'kruis', knoppen: [{ actie: 'spring', beeld: 'zwaard' }] }]) assert.ok(K.valideerBesturing(fout).length, JSON.stringify(fout))
for (const k of K.KNOPPEN) for (const x of k.beelden) assert.ok(PLEKKEN[x], x + ' staat in de atlas')
assert.ok(existsSync(new URL('../../assets/platform-knoppen/atlas.webp', import.meta.url)))
console.log('Platformknoppen: acties, kloof van ' + n + ' en besturing goed')
