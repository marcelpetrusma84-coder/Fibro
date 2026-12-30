// 30 dec 2026 (Marcel: "laten we alles maken"): de regels achter de verbeterde kleine spellen, zonder scherm.
import assert from 'node:assert/strict'
import * as S from '../../sudoku.js'
import * as T from '../../tegels2048.js'
import * as P from '../../parity.js'
import * as H from '../../hogerlager.js'
import * as TB from '../../torenbouw.js'
import { rng, seedUit } from '../../zaadje.js'
import { dagNr, pakDag, leesDag, maakVriendScore } from '../../vriendscore.js'

const zaad = tekst => rng(seedUit(tekst))
// ── de Puzzel van de dag: dezelfde tekst = dezelfde puzzel, een andere dag = een andere ──
const p1 = S.maakPuzzel('normaal', zaad('stekky-sudoku-364')), p2 = S.maakPuzzel('normaal', zaad('stekky-sudoku-364')), p3 = S.maakPuzzel('normaal', zaad('stekky-sudoku-365'))
assert.deepEqual(p1.puzzel, p2.puzzel); assert.notDeepEqual(p1.puzzel, p3.puzzel)
assert.equal(dagNr(new Date(2026, 0, 1, 0, 5)), 1); assert.equal(dagNr(new Date(2026, 11, 30, 23, 59)), 364); assert.equal(dagNr(new Date(2027, 0, 1)), 366)
assert.deepEqual(leesDag(pakDag(364, 215)), { dag: 364, seconden: 215 })
assert.ok(pakDag(365, 9000) > pakDag(364, 10), 'vandaag staat boven gisteren'); assert.ok(pakDag(364, 100) > pakDag(364, 101), 'sneller staat hoger')
assert.ok(pakDag(3650, 0) <= 1000000000, 'past tien jaar lang in wat de server aanneemt')
// ── vrienden: elk één keer, de beste eerst; in de demo niets ──
const dienst = { loadBoards: async () => ({ friends: [{ id: 'a:1', name: 'Tijn', score: 9 }, { id: 'a:2', name: 'Tijn', score: 7 }, { id: 'x', name: 'Ik', score: 8, isSelf: true }], personal: [{ id: 'y', score: 5 }] }), bewaar: async () => { throw new Error('nee') } }
assert.deepEqual((await maakVriendScore({ spel: 't', demo: false, dienst }).lijst()).map(r => [r.naam, r.score, r.ik]), [['Tijn', 9, false], ['Ik', 8, true]])
await maakVriendScore({ spel: 't', demo: false, dienst }).bewaar(3)   // een fout breekt het spel niet
assert.deepEqual(await maakVriendScore({ spel: 't', demo: true, dienst }).lijst(), [])
// ── Sudoku: met alleen hints kom je er altijd, ook met een fout cijfer op het bord ──
let s = S.nieuwSpel(p1.puzzel, p1.oplossing, 'normaal'), n = 0
for (let i = 0; i < 81; i++) { const f = !s.bord[i] && S.kan(s.bord, i).find(c => c !== s.oplossing[i]); if (f) { s = S.zet(s, i, f); break } }
assert.equal(S.fouten(s).length, 1)
while (!S.klaar(s) && n++ < 90) s = S.hint(s).spel
assert.ok(S.klaar(s) && S.hint(s) === null); assert.equal(S.dagTijd(s, 100), 100 + 30 * s.hints); assert.equal(S.laad(S.bewaar(s, 5)).spel.hints, s.hints)
// ── 2048: een zet terug ──
const oud = T.laad({ bord: [[2, 0, 0, 0], [2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], punten: 4 }), na = T.zet(oud, 'links'), terug = T.zetTerug(na, oud)
assert.equal(oud.terug, 3); assert.equal(terug.punten, 4); assert.equal(terug.terug, 2); assert.deepEqual(T.bewaar(terug).bord, T.bewaar(oud).bord)
assert.equal(T.zetTerug({ ...na, terug: 0 }, oud).punten, na.punten, 'op is op'); assert.equal(T.laad(T.bewaar(terug)).terug, 2, 'opnieuw openen geeft geen nieuwe')
// ── Parity: de hint lost elk level op, nooit langer dan het origineel ──
for (let l = 1; l <= P.AANTAL; l++) {
  const weg = P.oplossing(P.level(l)); let b = P.level(l); for (const r of weg) b = P.stap(b, r)
  assert.ok(P.gehaald(b) && weg.length <= P.speelOplossing(l).stappen, 'level ' + l)
}
assert.deepEqual([0, 1, 2, 3].map(P.sterren), [3, 2, 2, 1])
// ── Torenbouw: de streep van je vriend ──
assert.equal(TB.streepY({ doel: 5, verdiepingen: 3, top: 400, blok: 60, hoog: 600 }), 280); assert.equal(TB.streepY({ doel: 30, verdiepingen: 3, top: 400, blok: 60, hoog: 600 }), null)
assert.equal(TB.volgende([{ score: 9 }, { score: 5 }, { score: 3 }], 3).score, 5); assert.equal(TB.volgende([{ score: 3 }], 3), null)
// ── Hoger of lager: de reeks ──
const r1 = H.raadReeks({ kaart: 'h5', volgende: 's9', klaar: false, reeks: 2 }, 'hoger'); assert.deepEqual([r1.uitslag, r1.reeks], ['winst', 3])
const v = H.verderReeks(r1); assert.equal(v.kaart, 's9'); assert.equal(v.reeks, 3); assert.notEqual(v.volgende, 's9')
const g = H.raadReeks({ kaart: 'h5', volgende: 's5', klaar: false, reeks: 2 }, 'lager'); assert.deepEqual([g.uitslag, g.gelijk, g.reeks], ['winst', true, 2])
const m = H.raadReeks({ kaart: 'h5', volgende: 's9', klaar: false, reeks: 2 }, 'lager'); assert.equal(m.uitslag, 'verlies'); assert.equal(H.verderReeks(m).reeks, 0)
console.log('PASS: Puzzel van de dag, hint, zet terug, Parity-hint, strepen en de reeks')
