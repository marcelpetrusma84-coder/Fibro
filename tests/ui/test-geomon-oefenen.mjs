// test-geomon-oefenen.mjs (11 dec 2026, Marcel): oefenen met je eigen geomon (geomon.js v20).
//   - alleen in een park of de stad, en met minstens twee geomon uit je team die genoeg in hun buik hebben
//   - na het oefenen: geen ervaring en het leven blijft hetzelfde; blijer, hongeriger en viezer (nooit onder 0 of boven 100)
//   - alleen de twee die oefenden veranderen; buik op 0 = vanaf nu leeg (net als bij gewoon zorgen)
import assert from 'node:assert/strict'
const G = await import(new URL('../../geomon.js', import.meta.url))

const NU = Date.parse('2026-12-11T09:00:00Z')
const mon = (id, extra = {}) => ({ id, soort: 'kikker', level: 5, xp: 12, leven: 60, buik: 50, blij: 50, schoon: 50, bijgewerkt: NU, ...extra })
const st = { versie: 1, geomon: [mon('a'), mon('b'), mon('c', { buik: 10 })], actief: 'a', vrij: false, radar: true, munten: 7 }

// waar en met wie
assert.equal(G.magOefenen(st, 'park'), true)
assert.equal(G.magOefenen(st, 'stad'), true)
for (const g of ['bos', 'water', 'platteland', 'onbekend', 'kerkhof']) assert.equal(G.magOefenen(st, g), false, 'niet in ' + g)
assert.equal(G.kanOefenen(st, st.geomon[2]), false, 'te veel honger')
assert.equal(G.magOefenen({ ...st, geomon: [mon('a'), mon('c', { buik: 3 })] }, 'park'), false, 'maar één die wil')
assert.equal(G.magOefenen({ ...st, geomon: [mon('a')] }, 'park'), false, 'maar één geomon')

// na het oefenen
const na = G.naOefenen(st, ['a', 'b'], NU)
const a = na.geomon.find(g => g.id === 'a'), b = na.geomon.find(g => g.id === 'b'), c = na.geomon.find(g => g.id === 'c')
for (const g of [a, b]) {
  assert.equal(g.blij, 50 + G.OEFEN.blij, 'blijer')
  assert.equal(g.buik, 50 + G.OEFEN.buik, 'hongeriger')
  assert.equal(g.schoon, 50 + G.OEFEN.schoon, 'viezer')
  assert.equal(g.xp, 12, 'geen ervaring'); assert.equal(g.level, 5)
  assert.equal(g.leven, 60, 'geen schade')
}
assert.ok(G.OEFEN.blij > 0 && G.OEFEN.buik < 0 && G.OEFEN.schoon < 0)
assert.equal(c.buik, 10, 'wie niet meedeed, verandert niet'); assert.equal(c.blij, 50)
assert.equal(na.munten, 7, 'geen munten')

// grenzen
const rand = G.naOefenen({ ...st, geomon: [mon('a', { blij: 95, buik: 15, schoon: 5 }), mon('b')] }, ['a', 'b'], NU).geomon[0]
assert.equal(rand.blij, 100); assert.equal(rand.buik, 0); assert.equal(rand.schoon, 0)
assert.equal(rand.leegSinds, NU, 'buik leeg: vanaf nu')
console.log('test-geomon-oefenen: goed')
