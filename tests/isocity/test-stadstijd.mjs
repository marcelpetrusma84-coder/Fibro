// test-stadstijd.mjs (27 dec 2026) - de regels van de tijdperken in Stekstad (stadstijd.js).
import assert from 'node:assert/strict'
import * as T from '../../stadstijd.js'

// beginnen, en oude steden (zonder tijd) blijven modern
assert.equal(T.beginTijd('m').nu, 'm'); assert.equal(T.beginTijd('s').nu, 's')
for (const t of [undefined, null, 'x', {}, { nu: '<b>' }, 5]) assert.equal(T.schoonTijd(t).nu, 'n')
assert.deepEqual(T.schoonTijd({ nu: 's', van: 'x', start: 'a', mon: [{ x: 1, y: 2, t: 'm', s: 'museum' }, { x: 'a' }, null, { x: 1, y: 1, t: 'n', s: 'mall' }] }), { nu: 's', van: null, start: 0, mon: [{ x: 1, y: 2, t: 'm', s: 'museum' }] })

// de steentijd (27 dec 2026): het allereerste begin, en van daaruit alle tijden door
{
  let o = T.beginTijd('o'), rij = ''; while (true) { rij += o.nu; if (!T.TIJDEN[o.nu].volgende) break; o = T.gaVerder(o, 0) } assert.equal(rij, 'omsn')
  const grens = [...'oms'].map(k => T.TIJDEN[k].vanaf); assert.deepEqual([...grens].sort((a, b) => a - b), grens)
  for (const g of ['road', 'zone_industrial', 'power_plant', 'water_tower', 'school', 'museum', 'marina_docks_small']) assert.ok(T.magBouwen('o', g), g)
  for (const g of ['airport', 'rail', 'stadium', 'park', 'tennis', 'subway', 'warehouse_x', 'playground_small']) assert.ok(!T.magBouwen('o', g), g)
  for (const g of Object.keys(T.NAMEN.o)) assert.ok(T.tekening('o', g), g)
  assert.equal(T.soortOp('factory_small', 0, 0), 'boerderij'); assert.equal(T.soortOp('factory_small', 2, 0), 'factory_small'); assert.equal(T.soortOp('school', 0, 0), 'school')
  const h = T.zetMonument(T.beginTijd('o'), 3, 3, 'museum', 0); assert.equal(h.mon[0].t, 'o'); assert.equal(T.tijdOp(T.schoonTijd({ ...h, nu: 'n' }), 3, 3, 'museum', 9e9), 'o', 'een hunebed blijft staan tot in de moderne stad')
}

// verder: pas met genoeg inwoners, en altijd uit bij modern
let t = T.beginTijd('m')
assert.equal(T.magVerder(t, T.TIJDEN.m.vanaf - 1), false); assert.equal(T.magVerder(t, T.TIJDEN.m.vanaf), true)
assert.ok(T.TIJDEN.s.vanaf > T.TIJDEN.m.vanaf); assert.equal(T.magVerder(T.beginTijd('n'), 1e9), false)

// de gebouwen wisselen één voor één, en nooit terug
const tik0 = T.tikVan({ year: 2030, month: 4, day: 7, tick: 11 })
assert.equal(T.tikVan({ year: 2030, month: 4, day: 8, tick: 11 }) - tik0, 30)
t = T.gaVerder(t, tik0); assert.equal(t.nu, 's'); assert.equal(t.van, 'm')
let vorige = -1
for (let k = 0; k <= T.OVERGANG; k += 10) {
  let nieuw = 0; for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (T.tijdOp(t, x, y, 'house_small', tik0 + k) === 's') nieuw++
  assert.ok(nieuw >= vorige); vorige = nieuw
  if (k === 0) assert.ok(nieuw < 30); if (k === T.OVERGANG / 2) assert.ok(nieuw > 600 && nieuw < 1000, 'halverwege ongeveer de helft: ' + nieuw)
}
assert.equal(vorige, 1600); assert.equal(T.wisselt(t, tik0 + T.OVERGANG), false)
assert.equal(T.gaVerder(T.beginTijd('n'), 5).nu, 'n')

// monumenten: hoogstens zoveel per tijdperk, blijven in hun eigen tijd, weg als het gebouw weg is
let m = T.beginTijd('m')
for (let i = 0; i < T.MONUMENTEN; i++) m = T.zetMonument(m, i, 0, 'museum', 0)
assert.equal(m.mon.length, T.MONUMENTEN); assert.equal(T.zetMonument(m, 9, 9, 'museum', 0), null)
assert.equal(T.zetMonument(m, 0, 0, 'museum', 0).mon.length, T.MONUMENTEN - 1, 'nog een keer tikken = geen monument meer')
assert.equal(T.zetMonument(T.beginTijd('m'), 1, 1, 'road', 0), null); assert.equal(T.zetMonument(T.beginTijd('n'), 1, 1, 'museum', 0), null)
const later = T.gaVerder(m, 100); assert.equal(T.tijdOp(later, 0, 0, 'museum', 9999), 'm'); assert.equal(T.tijdOp(later, 0, 0, 'mall', 9999), 's'); assert.equal(T.tijdOp(later, 7, 7, 'museum', 9999), 's')
assert.equal(T.zetMonument(later, 20, 20, 'city_hall', 9999).mon.at(-1).t, 's', 'elk tijdperk heeft zijn eigen vijf')
assert.equal(T.ruimOp(m, x => x < 2 ? 'grass' : 'museum').mon.length, T.MONUMENTEN - 2); assert.equal(T.ruimOp(m, () => 'museum'), m)

// wat er al bestaat: genoeg om te bouwen, en alles met een naam heeft een tekening
for (const g of ['road', 'zone_residential', 'power_plant', 'water_tower', 'school', 'fire_station', 'park']) for (const k of ['m', 's', 'n']) assert.ok(T.magBouwen(k, g), k + g)
assert.equal(T.magBouwen('m', 'airport'), false); assert.equal(T.magBouwen('m', 'rail'), false); assert.equal(T.magBouwen('s', 'rail'), true); assert.equal(T.magBouwen('s', 'airport'), false); assert.equal(T.magBouwen('n', 'airport'), true)
for (const k of ['m', 's']) for (const g of Object.keys(T.NAMEN[k])) { assert.ok(T.tekening(k, g), k + ' ' + g); assert.ok(T.magBouwen(k, g), k + ' ' + g) }
console.log('OK test-stadstijd')
