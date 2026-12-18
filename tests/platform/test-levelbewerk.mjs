// De leveleditor zonder scherm (levelbewerk.js, 16 dec 2026, Marcel): zetten, begin en deur uniek, lijn, maat,
// controle, ongedaan maken, levelcode en het levelbestand van Stekky Studio.
import assert from 'node:assert/strict'
import * as L from '../../levelbewerk.js'
import { leesLevel, uitTeSpelen } from '../../platformmotor.js'
import { LEVELS } from '../../sprongbot-levels.js'

// leeg level: klopt en is uit te spelen
const leeg = L.leegLevel(30, 12)
assert.equal(leeg.length, 12); assert.ok(leeg.every(r => r.length === 30))
assert.deepEqual(L.controleer(leeg), [])
assert.ok(uitTeSpelen(leesLevel(leeg)), 'een nieuw level is meteen uit te spelen')
assert.equal(L.leegLevel(3, 2).length, L.MIN_H, 'niet kleiner dan het minimum')

// zetten: begin en deur maar één keer
const r = L.naarRaster(leeg)
assert.equal(L.zet(r, 5, 5, '#'), true); assert.equal(r[5][5], '#'); assert.equal(L.zet(r, 5, 5, '#'), false, 'al zo')
assert.equal(L.zet(r, 99, 5, '#'), false); assert.equal(L.zet(r, 5, 5, 'Q'), false, 'onbekend teken')
const s0 = L.zoek(r, 'S')
L.zet(r, 10, 3, 'S'); assert.deepEqual(L.zoek(r, 'S'), { x: 10, y: 3 }); assert.equal(r[s0.y][s0.x], '.', 'het oude begin is weg')
L.zet(r, 12, 3, 'D'); assert.equal(L.naarRijen(r).join('').split('D').length - 1, 1)
L.zet(r, 12, 3, '.'); assert.deepEqual(L.controleer(L.naarRijen(r)), ['Zet een deur neer.'])

// lijn: geen gaten
const l = L.lijn(0, 0, 7, 3)
assert.deepEqual(l[0], [0, 0]); assert.deepEqual(l.at(-1), [7, 3])
for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i][0] - l[i - 1][0]) <= 1 && Math.abs(l[i][1] - l[i - 1][1]) <= 1)
assert.deepEqual(L.lijn(2, 2, 2, 2), [[2, 2]])

// maat: breder rechts, hoger bovenop (vloer blijft onder)
const groot = L.veranderMaat(L.naarRaster(leeg), 40, 15)
assert.equal(groot.length, 15); assert.ok(groot.every(x => x.length === 40))
assert.equal(groot[14].join(''), '#'.repeat(30) + '.'.repeat(10)); assert.equal(groot[0].join(''), '.'.repeat(40))
const klein = L.veranderMaat(L.naarRaster(leeg), 5, 3)
assert.deepEqual([klein.length, klein[0].length], [L.MIN_H, L.MIN_B])
assert.equal(klein.at(-1).join(''), '#'.repeat(L.MIN_B), 'kleiner: de bovenkant gaat eraf')

// controle
assert.ok(L.controleer(['#S', '#']).includes('Niet alle rijen zijn even lang.'))
assert.ok(L.controleer(leeg.map(x => x.replace('S', 'Q'))).some(x => x.startsWith('Onbekende tegel: Q')))
assert.ok(L.controleer(leeg.map((x, i) => i === 3 ? x.slice(0, 4) + 'SS' + x.slice(6) : x)).includes('Er is meer dan één begin.'))
assert.deepEqual(L.controleer(null), ['Dit is geen level.'])

// geschiedenis
const g = L.maakGeschiedenis(3)
assert.equal(g.ongedaan(['a']), null)
g.bewaar(['1']); g.bewaar(['2'])
assert.deepEqual(g.ongedaan(['3']), ['2']); assert.deepEqual(g.ongedaan(['2']), ['1']); assert.equal(g.kanOngedaan(), false)
assert.deepEqual(g.opnieuw(['1']), ['2']); assert.equal(g.kanOpnieuw(), true)
g.bewaar(['x']); assert.equal(g.kanOpnieuw(), false, 'iets nieuws doen wist opnieuw')
for (let i = 0; i < 10; i++) g.bewaar([String(i)])
let n = 0; let nu = ['z']; while ((nu = g.ongedaan(nu))) n++; assert.equal(n, 3, 'hoogstens max stappen')

// levelcode: heen en terug, ook voor alle Sprongbot-levels, en kort
for (const lv of [leeg, ...LEVELS.map(x => x.kaart)]) {
  const code = L.naarCode(lv)
  assert.match(code, /^SL1\.[A-Za-z0-9_-]+$/)
  assert.deepEqual(L.uitCode(code), lv)
}
assert.ok(L.naarCode(LEVELS[0].kaart).length < LEVELS[0].kaart.join('').length / 2, 'de code is korter dan het level')
for (const fout of ['', 'SL1.', 'SL2.abc', 'SL1.!!!', 'SL1.' + Buffer.from('#<script>').toString('base64'), 'SL1.' + Buffer.from('12#/3#').toString('base64'), null])
  assert.equal(L.uitCode(fout), null, 'foute code: ' + fout)

// levelbestand van Studio
const bestand = { formaat: L.FORMAAT, versie: 1, spel: 'sprongbot', levels: [{ naam: ['Mijn level', 'My level'], kaart: leeg }] }
assert.deepEqual(L.valideerLevelbestand(bestand), [])
assert.ok(L.valideerLevelbestand({ ...bestand, spel: 'X!' }).some(x => x.includes('welk spel')))
assert.ok(L.valideerLevelbestand({ ...bestand, levels: [] }).includes('Er staan geen levels in.'))
// 18 dec 2026: 📹 camera per level: true of niets
assert.deepEqual(L.valideerLevelbestand({ ...bestand, levels: bestand.levels.map(l => ({ ...l, camera: true })) }), [])
assert.ok(L.valideerLevelbestand({ ...bestand, levels: bestand.levels.map(l => ({ ...l, camera: 'ja' })) }).some(x => x.includes('camera')))
assert.ok(L.valideerLevelbestand({ ...bestand, levels: [{ naam: ['<b>', 'x'], kaart: leeg }] }).some(x => x.includes('rare tekens')))
assert.ok(L.valideerLevelbestand({ ...bestand, levels: [{ naam: ['a', 'b'], kaart: leeg.map(x => x.replace('D', '.')) }] }).includes('Level 1: zet een deur neer.'))
assert.ok(L.valideerLevelbestand({ ...bestand, levels: Array(31).fill(bestand.levels[0]) }).some(x => x.includes('Hoogstens')))
assert.deepEqual(L.valideerLevelbestand('x'), ['Dit is geen levelbestand.'])
// de Sprongbot-levels zelf kloppen ook
assert.deepEqual(L.valideerLevelbestand({ ...bestand, levels: LEVELS }), [])
console.log('Levelbewerk: alles goed')
