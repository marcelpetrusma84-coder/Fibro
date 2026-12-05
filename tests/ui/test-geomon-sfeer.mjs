// test-geomon-sfeer.mjs (5 dec 2026, Marcel): de sfeer op de Geomon-radar (geomonsfeer.js).
//   - de stand van de zon: 's middags in de zomer hoog, 's nachts onder de horizon; dagdeel dag / schemer / nacht
//   - het weer uit de WMO-code: zon, bewolkt, mist, regen, sneeuw, onweer
//   - het weer ophalen: afgeronde plek (0,1 graad), een half uur bewaard op dit toestel, en bij een fout niets
import assert from 'node:assert/strict'
const S = await import(new URL('../../geomonsfeer.js', import.meta.url))

// ---- de zon (Utrecht) ----
const U = [52.09, 5.12]
const zomerMiddag = S.zonHoogte(new Date('2026-06-21T11:40:00Z'), ...U)
assert.ok(zomerMiddag > 58 && zomerMiddag < 63, 'zomer, midden op de dag: ~61 graden (' + zomerMiddag.toFixed(1) + ')')
const winterMiddag = S.zonHoogte(new Date('2026-12-21T11:40:00Z'), ...U)
assert.ok(winterMiddag > 12 && winterMiddag < 16, 'winter, midden op de dag: ~14 graden (' + winterMiddag.toFixed(1) + ')')
assert.ok(S.zonHoogte(new Date('2026-12-05T23:00:00Z'), ...U) < -30, 'midden in de nacht: diep onder de horizon')
// zonsondergang op 5 december in Utrecht: rond 15:28 UTC (16:28 bij ons)
assert.ok(S.zonHoogte(new Date('2026-12-05T15:10:00Z'), ...U) > 0 && S.zonHoogte(new Date('2026-12-05T15:50:00Z'), ...U) < 0, 'zonsondergang rond 16:30')

assert.equal(S.dagdeel(40).naam, 'dag'); assert.equal(S.dagdeel(40).nacht, 0)
assert.equal(S.dagdeel(0).naam, 'schemer'); assert.ok(S.dagdeel(0).gloed > 0.8, 'oranje rond de horizon')
assert.equal(S.dagdeel(-20).naam, 'nacht'); assert.equal(S.dagdeel(-20).nacht, 1); assert.equal(S.dagdeel(-20).gloed, 0)
assert.ok(S.dagdeel(-3).nacht > 0.3 && S.dagdeel(-3).nacht < 0.7, 'schemer: half donker')

// ---- het weer ----
assert.equal(S.weerVan(0), 'zon'); assert.equal(S.weerVan(1), 'zon'); assert.equal(S.weerVan(3), 'bewolkt')
assert.equal(S.weerVan(45), 'mist'); assert.equal(S.weerVan(61), 'regen'); assert.equal(S.weerVan(81), 'regen')
assert.equal(S.weerVan(73), 'sneeuw'); assert.equal(S.weerVan(86), 'sneeuw'); assert.equal(S.weerVan(95), 'onweer')
assert.equal(S.weerVan(undefined), 'zon')

// ---- ophalen ----
const opslag = (() => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) } })()
let gevraagd = []
const nep = async url => { gevraagd.push(url); return { ok: true, json: async () => ({ current: { weather_code: 63, cloud_cover: 95, wind_speed_10m: 22, wind_direction_10m: 250 } }) } }
let w = await S.haalWeer(52.0934, 5.1179, { fetch: nep, opslag, nu: 1000 })
assert.deepEqual(w, { weer: 'regen', wolken: 95, wind: 22, richting: 250 })
assert.equal(gevraagd.length, 1)
assert.match(gevraagd[0], /^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=52\.1&longitude=5\.1&current=/, 'de plek afgerond op 0,1 graad: ' + gevraagd[0])
assert.doesNotMatch(gevraagd[0], /52\.09|5\.11/, 'nooit de precieze plek')
w = await S.haalWeer(52.0951, 5.1101, { fetch: nep, opslag, nu: 1000 + 20 * 60e3 })
assert.equal(gevraagd.length, 1, 'binnen een half uur en ongeveer dezelfde plek: uit het geheugen'); assert.equal(w.weer, 'regen')
await S.haalWeer(52.09, 5.12, { fetch: nep, opslag, nu: 1000 + 31 * 60e3 })
assert.equal(gevraagd.length, 2, 'na een half uur: opnieuw')
await S.haalWeer(52.5, 6.1, { fetch: nep, opslag, nu: 1000 + 32 * 60e3 })
assert.equal(gevraagd.length, 3, 'een andere plek: opnieuw')
assert.equal(await S.haalWeer(52, 5, { fetch: async () => ({ ok: false }), opslag: null }), null, 'mislukt: geen weer')
assert.equal(await S.haalWeer(52, 5, { fetch: async () => { throw new Error('offline') }, opslag: null }), null, 'offline: geen weer')
assert.equal(await S.haalWeer(NaN, 5, { fetch: nep, opslag: null }), null)

console.log('test-geomon-sfeer: zon, dagdeel en weer kloppen')
