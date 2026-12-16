// test-geomon-radar-licht.mjs (16 dec 2026, Marcel: "geomon kan zwaar zijn voor sommige telefoons, zoals de radar")
//   - de radar tekent de wereld pas opnieuw als je echt verder bent (OPNIEUW_M), of als er meer van de kaart is
//   - de lichte stand: onthouden op dit toestel, of meteen bij weinig geheugen
//   - de bewegende laag wordt zuiniger als een beeld lang duurt, en weer gewoon als het snel gaat
import assert from 'node:assert/strict'
const R = await import(new URL('../../geomonradarscherm.js', import.meta.url))
const S = await import(new URL('../../geomonsfeer.js', import.meta.url))

// ---- de wereld opnieuw tekenen ----
const M = 1 / 111320                                   // één meter noord, in graden
const hier = { lat: 52.09, lon: 5.12 }
const vorige = { pos: hier, sleutel: '720|ok|12|30' }
assert.equal(R.moetOpnieuw(null, { pos: hier, sleutel: 'x' }), true, 'nog niets getekend: tekenen')
assert.equal(R.moetOpnieuw(vorige, { pos: hier, sleutel: '720|ok|12|30' }), false, 'stilstaan: niet opnieuw')
assert.equal(R.moetOpnieuw(vorige, { pos: { lat: hier.lat + 2 * M, lon: hier.lon }, sleutel: '720|ok|12|30' }), false, '2 m (de GPS trilt): niet opnieuw')
assert.equal(R.moetOpnieuw(vorige, { pos: { lat: hier.lat + (R.OPNIEUW_M + 1) * M, lon: hier.lon }, sleutel: '720|ok|12|30' }), true, 'echt verder: opnieuw')
assert.equal(R.moetOpnieuw(vorige, { pos: hier, sleutel: '720|ok|12|31' }), true, 'een gebouw meer van de kaart: opnieuw')
assert.equal(R.moetOpnieuw(vorige, { pos: hier, sleutel: '360|ok|12|30' }), true, 'een andere maat: opnieuw')
assert.ok(R.OPNIEUW_M >= 3 && R.OPNIEUW_M <= 6, 'niet te ver: je blijft ongeveer in het midden')

// ---- de lichte stand ----
const opslag = w => ({ getItem: k => (k === R.LICHT_SLEUTEL ? w : null) })
assert.equal(R.begintLicht(opslag(null), {}), false, 'gewoon toestel: niet licht')
assert.equal(R.begintLicht(opslag('1'), {}), true, 'eerder te traag geweest: licht')
assert.equal(R.begintLicht(opslag(null), { deviceMemory: 2 }), true, 'weinig geheugen: licht')
assert.equal(R.begintLicht(opslag(null), { deviceMemory: 8 }), false, 'veel geheugen: gewoon')
assert.equal(R.begintLicht(null, undefined), false, 'zonder opslag en navigator: gewoon')

// ---- de bewegende laag: zuiniger als het traag gaat ----
assert.equal(S.ZUINIG_MS[0], S.BEELD_MS, 'gewoon: 30 beelden per seconde')
assert.ok(S.ZUINIG_MS[1] > S.ZUINIG_MS[0] && S.ZUINIG_MS[2] > S.ZUINIG_MS[1], 'zuiniger = minder vaak')
assert.equal(S.zuinigStap(0, 12), 1, 'traag: een stapje zuiniger')
assert.equal(S.zuinigStap(1, 12), 2)
assert.equal(S.zuinigStap(2, 30), 2, 'zuiniger dan 12 per seconde niet')
assert.equal(S.zuinigStap(2, 1), 1, 'weer snel: een stapje terug')
assert.equal(S.zuinigStap(0, 1), 0)
assert.equal(S.zuinigStap(1, 5), 1, 'ertussenin: blijven')

console.log('test-geomon-radar-licht: de radar tekent alleen opnieuw als het moet, en is zuinig op een zwakke telefoon')
