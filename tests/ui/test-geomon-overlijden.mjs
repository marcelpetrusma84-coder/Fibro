// test-geomon-overlijden.mjs (1 dec 2026, Marcel): je actieve geomon kan overlijden, en bij een kerkhof zie je zijn geest.
//   - de buik wordt leeg op het juiste moment (ook als de app dicht was); daarna nog een week (hij loopt nooit weg)
//   - eten geven redt hem; de andere geomon in je verzameling overlijden niet
//   - na het overlijden een leeg hok (ook na opnieuw openen), tot je een nieuwe vangt of een andere kiest
//   - de geest; kerkhoven in de winkellijst (geomonwinkels.js)
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const G = await import(new URL('../../geomon.js', import.meta.url))
const W = await import(new URL('../../geomonwinkels.js', import.meta.url))
const UUR = 3600000, T0 = Date.UTC(2026, 11, 1, 12)

// vrij: buik 80, ZAKT_PER_UUR.buik per uur -> leeg na L uur; dood een week (168 uur) later
// (v23, 14 dec 2026: 2,5 per uur -> leeg na 32 uur; was 6 per uur -> 13u20)
const Z = G.ZAKT_PER_UUR.buik, L = 80 / Z, NA = L + 10
let st = G.zetVrij(G.kiesEerste(G.legeStand(), 'kikker', T0), true, T0)
const id = st.actief
let b = G.bijwerken(st, T0 + NA * UUR)
const g = G.actieve(b)
assert.equal(g.buik, 0)
assert.equal(g.leegSinds, T0 + L * UUR, 'precies wanneer de buik leeg werd')
assert.ok(Math.abs(G.urenTotOverlijden(g, T0 + NA * UUR) - (168 - (NA - L))) < 1e-9)
assert.equal(G.urenTotOverlijden({ buik: 50 }, T0), null)
// net op tijd: eten geven redt hem
const DOOD = L + 168
b = G.bijwerken(st, T0 + (DOOD - 0.5) * UUR)
assert.ok(G.actieve(b), 'een half uur voor het einde leeft hij nog')
let r = G.gebruik(b, 'appel', T0 + (DOOD - 0.5) * UUR)
assert.equal(r.gelukt, true); assert.equal(G.actieve(r.st).leegSinds, undefined, 'eten = niet meer leeg')
assert.ok(G.actieve(G.bijwerken(r.st, T0 + (DOOD + 5) * UUR)), 'gered')
// te laat
b = G.bijwerken(st, T0 + (DOOD + 0.5) * UUR)
assert.equal(G.actieve(b), null); assert.equal(b.actief, ''); assert.equal(b.vrij, false)
assert.equal(b.overleden.length, 1); assert.equal(b.overleden[0].soort, 'kikker'); assert.equal(b.laatsteOverleden, id)
assert.equal(b.overleden[0].overleden, T0 + DOOD * UUR, 'het tijdstip van overlijden')
// in het verblijf gaat het half zo snel: leeg na 2L, dood een week later
const hok = G.kiesEerste(G.legeStand(), 'beer', T0), HOK_DOOD = 80 / (Z * G.RUST_FACTOR) + 168
assert.ok(G.actieve(G.bijwerken(hok, T0 + (HOK_DOOD - 0.5) * UUR)))
assert.equal(G.actieve(G.bijwerken(hok, T0 + (HOK_DOOD + 0.5) * UUR)), null)
assert.ok(G.actieve(G.bijwerken(hok, T0 + 5 * 24 * UUR)), '5 dagen niet gekeken: hij leeft nog')
// spelen kan de buik op 0 zetten: dan begint de dag ook
let s2 = G.zetVrij(G.kiesEerste(G.legeStand(), 'haan', T0), true, T0)
s2 = { ...s2, geomon: [{ ...s2.geomon[0], buik: 2 }] }
s2 = G.verzorg(s2, 'spelen', T0)
assert.equal(G.actieve(s2).buik, 0); assert.equal(G.actieve(s2).leegSinds, T0)

// de andere geomon in je verzameling overlijden niet
let v = G.kiesEerste(G.legeStand(), 'kikker', T0)
v = G.vang(v, 'beer', T0, () => 0.3)
const later = G.bijwerken(v, T0 + 30 * 24 * UUR)
assert.equal(later.geomon.length, 1, 'alleen je actieve kikker is overleden')
assert.equal(later.geomon[0].soort, 'beer'); assert.equal(later.actief, '', 'een leeg hok, ook al heb je nog een beer')
// het lege hok blijft leeg na opnieuw openen; kies zelf een andere, of vang een nieuwe
const terug = G.leesStand(JSON.stringify(later), T0 + 30 * 24 * UUR)
assert.equal(terug.actief, ''); assert.equal(terug.overleden.length, 1); assert.equal(terug.laatsteOverleden, later.laatsteOverleden)
assert.equal(G.kiesActief(terug, terug.geomon[0].id).actief, terug.geomon[0].id)
const nieuw = G.vang(terug, 'haan', T0 + 31 * 24 * UUR, () => 0.5)
assert.equal(G.actieve(nieuw).soort, 'haan', 'een nieuwe gevangen: die woont meteen in het hok')
assert.equal(nieuw.laatsteOverleden, undefined, 'de melding is weg')
// oude opslag zonder overleden: zoals altijd de eerste
assert.equal(G.leesStand({ geomon: [{ id: 'a', soort: 'haan' }], actief: '' }).actief, 'a')
// rommel in overleden wordt weggelaten
assert.deepEqual(G.leesStand({ geomon: [], overleden: [{ id: 'x', soort: 'eenhoorn' }, 5, { id: 'y', soort: 'beer', level: 4 }] }).overleden.map(o => o.id), ['y'])

// de geest
assert.equal(G.geestVan(G.legeStand()), null)
assert.equal(G.geestVan(later, () => 0).soort, 'kikker')

// kerkhoven
const w = W.leesWinkels(JSON.parse(readFileSync(new URL('../fixtures/geomon-mini-winkels.json', import.meta.url), 'utf8')))
assert.equal(w.kerkhof.length, 1)
const [klat, klon] = w.kerkhof[0], M = 1 / 111194.9
const straal = w.kerkhof[0][2]
assert.ok(straal > 30 && straal < 60, 'het testkerkhof is ~90 x 70 m: straal ' + straal)
assert.equal(W.dichtbijKerkhof(w, klat + (straal + 100) * M, klon)?.index, 0, '100 m van de rand: dichtbij')
assert.equal(W.dichtbijKerkhof(w, klat + (straal + 200) * M, klon), null, '200 m van de rand: te ver')
// een groot kerkhof (straal 400 m): bij de ingang, 450 m van het midden, ben je er
const groot = W.leesWinkels({ schaal: 1e5, kerkhof: [[5236000, 494700, 400]] })
assert.equal(W.dichtbijKerkhof(groot, 52.36 + 450 * M, 4.947)?.index, 0)
assert.equal(W.dichtbijKerkhof(groot, 52.36 + 600 * M, 4.947), null)
assert.equal(W.dichtbij(w, klat, klon), null, 'een kerkhof is geen automaat')
assert.equal(W.dichtbijKerkhof(W.leesWinkels({ supermarkt: [] }), klat, klon), null, 'oude lijst zonder kerkhoven')
console.log('test-geomon-overlijden: overlijden, leeg hok, geest en kerkhoven kloppen')
