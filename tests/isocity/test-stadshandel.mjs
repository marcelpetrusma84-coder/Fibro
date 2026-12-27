// test-stadshandel.mjs (27 dec 2026) - spullen, voertuigen en ritten in Stekstad (stadshandel.js).
import assert from 'node:assert/strict'
import * as H from '../../stadshandel.js'
const rond = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100) / 100]))

// een nieuwe of kapotte stand
assert.deepEqual(H.schoonHandel(null, 7), { spec: null, v: { e: 0, b: 0, s: 0, t: 0 }, wagens: {}, rit: [], dag: 7, nr: 0 })
const raar = H.schoonHandel({ spec: 'x', v: { e: 'a', b: -5, s: Infinity, t: 3 }, wagens: { huifkar: 99, raket: 4 }, rit: [null, { w: 'raket' }, { w: 'huifkar', start: 1, klaar: 2 }] })
assert.deepEqual([raar.spec, raar.v, raar.wagens, raar.rit], [null, { e: 0, b: 0, s: 0, t: 3 }, { huifkar: H.MAX_VOERTUIGEN }, []])

// wat je stad maakt
const vak = (type, meer = {}) => ({ building: { type, constructionProgress: 100, ...meer } })
const grid = [[vak('factory_small'), vak('factory_small'), vak('factory_small'), vak('factory_small'), vak('grass')], [vak('warehouse'), vak('school', { constructionProgress: 50 }), vak('mall', { abandoned: true }), vak('mall'), vak('empty')]]
const tel = H.telGebouwen(grid)
assert.deepEqual(tel, { boerderij: 2, factory_small: 2, warehouse: 1, mall: 1 })   // (0,0) en (1,0) zijn boerderijen, net als in het spel
assert.deepEqual(rond(H.perDag(tel, null)), { e: .6, b: .5, s: 1.1, t: 0 })
assert.deepEqual(rond(H.perDag(tel, 'e')), { e: 1.3, b: .5, s: 1.1, t: 0 })
assert.equal(H.plafond(tel), 150); assert.equal(H.plafond({}), 100); assert.equal(H.plafond({ warehouse: 500 }), 1000)
let h = H.maak(H.schoonHandel(null, 0), tel, 10); assert.deepEqual(rond(h.v), { e: 6, b: 5, s: 11, t: 0 }); assert.equal(h.dag, 10)
assert.equal(H.maak(h, tel, 10), h); assert.equal(H.maak(h, tel, 9999).v.s, 11 + 1.1 * 30, 'lang weg: hoogstens 30 dagen'); assert.equal(H.maak(h, tel, 3).v.s, h.v.s)
assert.equal(H.maak({ ...h, v: { ...h.v, s: 149.9 } }, tel, 20).v.s, 150); assert.equal(H.maak({ ...h, v: { ...h.v, s: 180 } }, tel, 20).v.s, 180, 'te veel van een ruil raak je niet kwijt')

// voertuigen
for (const t of ['o', 'm', 's', 'n']) { const l = H.teKoop(t); assert.ok(l.some(w => H.VOERTUIG[w].over === 'weg') && l.some(w => H.VOERTUIG[w].over === 'water'), t) }
assert.ok(!H.teKoop('m').includes('stoomtrein') && !H.teKoop('s').includes('vliegtuig'))
assert.equal(H.koop(h, 'huifkar', 'm', 100), null); assert.equal(H.koop(h, 'vliegtuig', 'm', 1e6), null)
h = H.koop(H.koop(h, 'huifkar', 'm', 9e3), 'huifkar', 'm', 9e3); assert.equal(H.vrij(h, 'huifkar'), 2)
let vol = h; for (let i = 0; i < 20; i++) vol = H.koop(vol, 'huifkar', 'm', 9e9) || vol; assert.equal(H.aantal(vol), H.MAX_VOERTUIGEN)

// buren: samen altijd alle vier de spullen, en vast voor dezelfde stad
const steden = ['north', 'south', 'east', 'west'].map((d, i) => ({ id: 'city-' + d, name: 'Stad' + i, direction: d }))
for (const l of [steden, [], undefined, steden.slice(0, 2)]) { const b = H.buren(l); assert.equal(new Set(b.map(x => x.heeft)).size, 4); assert.ok(b.every(x => x.wil.length === 3 && !x.wil.includes(x.heeft))); assert.deepEqual(H.buren(l), b) }
const stad = H.buren(steden)[0], g = stad.wil[0]
for (let d = 1; d < 29; d++) { const p = stad.wil.map(x => H.prijs(stad, x, '2026-12-' + d)); assert.ok(p.every(x => x >= 100 && x <= 240)); assert.equal(H.prijs(stad, stad.heeft, '2026-12-' + d), 0) }

// een rit
const om = { tel: { marina_docks_small: 1 }, wegTot: k => k === stad.kant, weer: 'zon' }, T0 = Date.UTC(2026, 11, 27, 12)
h = { ...h, v: { e: 25.6, b: 25.6, s: 25.6, t: 25.6 } }
assert.equal(H.magRijden(h, 'huifkar', H.buren(steden)[1], om), 'weg'); assert.equal(H.magRijden(h, 'stoomtrein', stad, om), 'station'); assert.equal(H.magRijden(h, 'koopvaarder', stad, { ...om, tel: {} }), 'haven')
assert.equal(H.magRijden(h, 'vliegtuig', stad, om), 'vliegveld'); assert.equal(H.magRijden({ ...h, wagens: { vliegtuig: 1 } }, 'vliegtuig', stad, { ...om, tel: { airport: 1 }, weer: 'mist' }), 'mist')
let r = H.stuurWeg(h, 'huifkar', stad, g, 'geld', om, T0)
assert.equal(Math.round(r.v[g] * 10) / 10, 15.6); assert.deepEqual(r.rit[0].krijg, { geld: 10 * H.prijs(stad, g, H.datumVan(T0)) }); assert.equal(r.rit[0].klaar - T0, 8 * 60e3)
r = H.stuurWeg(r, 'huifkar', stad, g, 'ruil', om, T0 + 1); assert.deepEqual(r.rit[1].krijg, { g: stad.heeft, n: 10 })
assert.equal(H.magRijden(r, 'huifkar', stad, om), 'bezig'); assert.equal(H.stuurWeg(r, 'huifkar', stad, g, 'geld', om, T0), null)
assert.equal(H.stuurWeg(h, 'huifkar', stad, stad.heeft, 'geld', om, T0), null, 'wat ze zelf hebben, kopen ze niet'); assert.equal(H.stuurWeg({ ...h, v: { ...h.v, [g]: .9 } }, 'huifkar', stad, g, 'geld', om, T0), null)
assert.equal(H.duur('koopvaarder', 'storm'), 1.5 * H.duur('koopvaarder', 'zon')); assert.equal(H.duur('huifkar', 'storm'), H.duur('huifkar', 'zon')); assert.ok(H.duur('huifkar', 'sneeuw') > H.duur('huifkar', 'zon'))
assert.equal(H.kom(r, T0 + 1000).terug.length, 0)
const k = H.kom(r, T0 + 9 * 60e3); assert.equal(k.terug.length, 2); assert.equal(k.geld, r.rit[0].krijg.geld); assert.equal(k.h.v[stad.heeft], r.v[stad.heeft] + 10); assert.equal(k.h.rit.length, 0); assert.equal(H.vrij(k.h, 'huifkar'), 2)
assert.equal(H.kom(k.h, T0 + 99 * 60e3).geld, 0, 'niet twee keer betaald'); assert.equal(H.kom(r, T0 - 9e6).terug.length, 2, 'klok teruggezet: niet eeuwig wachten')
assert.deepEqual(H.schoonHandel(JSON.parse(JSON.stringify(r))), r, 'bewaren en weer openen')

// een nieuw tijdperk: oude voertuigen worden de opvolger, ook onderweg
let o = { ...r, wagens: { huifkar: 2, koopvaarder: 1 } }
o = H.overgang(o, 's'); assert.deepEqual(o.wagens, { huifkar: 2, driemaster: 1 }); o = H.overgang({ ...o, wagens: { ...o.wagens, raderboot: 1, stoomtrein: 1 } }, 'n')
assert.deepEqual(o.wagens, { vrachtwagen: 2, containerschip: 2, trein: 1 }); assert.ok(o.rit.every(x => x.w === 'vrachtwagen')); assert.equal(H.overgang(o, 'n'), o)

o = H.overgang({ ...r, wagens: { drager: 1, ossenslee: 1, vlot: 1, kano: 1 }, rit: [] }, 'm'); assert.deepEqual(o.wagens, { huifkar: 2, koopvaarder: 2 }); assert.deepEqual(H.overgang(o, 'n').wagens, { vrachtwagen: 2, containerschip: 2 })

// bijzondere gebouwen
assert.ok(H.heeftGenoeg(H.schoonHandel(null), 'school')); assert.ok(!H.heeftGenoeg(H.schoonHandel(null), 'stadium'))
const rijk = { ...h, v: { e: 99, b: 99, s: 99, t: 99 } }; assert.deepEqual(H.betaal(rijk, 'stadium').v, { e: 99, b: 49, s: 99, t: 79 }); assert.equal(H.betaal(rijk, 'school'), rijk)
assert.ok(Object.values(H.KOST).every(x => Object.values(x).every(n => n <= H.plafond({}))), 'altijd te halen zonder pakhuis')
console.log('OK test-stadshandel')
