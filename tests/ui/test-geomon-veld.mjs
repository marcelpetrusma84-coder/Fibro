// test-geomon-veld.mjs (10 dec 2026, Marcel): het gevechtsveld van Geomon (geomonveld.js).
//   - kiesVeld: het plaatje van de omgeving bij het weer; anders het zonnige plaatje met het weer erover; 's nachts het
//     nachtplaatje; zonder plaatjes geen plaatje (de kleur van de omgeving blijft)
//   - onbekende omgeving of weer: 'onbekend' en 'zon'
//   - veldWeer: het weer van jouw plek, zonder plek altijd 'zon'; dag en nacht naar de echte tijd
import assert from 'node:assert/strict'
const V = await import(new URL('../../geomonveld.js', import.meta.url))

const heb = new Set(['stad-zon', 'stad-regen', 'stad-nacht', 'bos-zon'])
let k = V.kiesVeld('stad', 'regen', 0, heb)
assert.equal(k.plaatje, 'stad-regen'); assert.equal(k.echt.weer, true)
k = V.kiesVeld('stad', 'sneeuw', 0, heb)
assert.equal(k.plaatje, 'stad-zon', 'geen sneeuwplaatje: het zonnige'); assert.equal(k.weer, 'sneeuw'); assert.equal(k.echt.weer, false, 'sneeuw tekenen we erover')
k = V.kiesVeld('stad', 'zon', 0.9, heb)
assert.equal(k.plaatje, 'stad-nacht'); assert.equal(k.echt.nacht, true)
k = V.kiesVeld('bos', 'zon', 0.9, heb)
assert.equal(k.plaatje, 'bos-zon', 'geen nachtplaatje: het zonnige'); assert.equal(k.echt.nacht, false, 'het donker tekenen we erover')
k = V.kiesVeld('water', 'regen', 0, heb)
assert.equal(k.plaatje, null, 'nog geen plaatje: de kleur blijft'); assert.equal(k.weer, 'regen')
k = V.kiesVeld('maan', 'hagel', 0, new Set(['onbekend-zon']))
assert.equal(k.plaatje, 'onbekend-zon'); assert.equal(k.weer, 'zon')
assert.ok(V.veldAdres('stad-regen').includes('assets/geomon/veld/stad-regen.webp'))
for (const n of V.VELD_PLAATJES) {
  const [o, w] = n.split('-')
  assert.ok(V.OMGEVINGEN.includes(o) && V.WEERTYPES.includes(w), 'goede naam: ' + n)
}

// het weer
const middag = new Date('2026-06-21T11:40:00Z'), nacht = new Date('2026-12-05T23:00:00Z')
let w = await V.veldWeer({ nu: middag })
assert.deepEqual(w, { weer: 'zon', nacht: 0 }, 'zonder plek: zon, overdag licht')
w = await V.veldWeer({ pos: { lat: 52.09, lon: 5.12 }, nu: nacht, haal: async () => ({ weer: 'regen' }) })
assert.equal(w.weer, 'regen'); assert.equal(w.nacht, 1)
w = await V.veldWeer({ pos: { lat: 52.09, lon: 5.12 }, nu: middag, haal: async () => { throw new Error('geen internet') } })
assert.equal(w.weer, 'zon', 'geen internet: zon')
// v5 (11 dec 2026): Marcels stadspark, alle zeven weertypes
assert.ok(V.OMGEVINGEN.includes('park'))
for (const w of V.WEERTYPES) assert.ok(V.VELD_PLAATJES.has('park-' + w), 'park-' + w)
assert.equal(V.kiesVeld('park', 'sneeuw').plaatje, 'park-sneeuw')
assert.equal(V.kiesVeld('park', 'zon', 0.9).plaatje, 'park-nacht')
{ const { existsSync } = await import('node:fs')
  for (const n of V.VELD_PLAATJES) assert.ok(existsSync(new URL('../../assets/geomon/veld/' + n + '.webp', import.meta.url)), 'plaatje bestaat: ' + n) }
console.log('geomonveld: goed')
