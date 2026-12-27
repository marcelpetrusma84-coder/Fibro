// test-stadsweer.mjs (27 dec 2026) - de regels van het weer in Stekstad (stadsweer.js).
import assert from 'node:assert/strict'
import { SOORTEN, BEELD, soortVan, invloed, spelWeer, schoonWeer, BLOK_DAGEN } from '../../stadsweer.js'
import { sfeerWeer } from '../../geomonsfeer.js'

// van de KNMI-meting naar het weer in de stad
const uit = st => soortVan({ ...sfeerWeer(st), t: st.t })
assert.equal(uit({ wolken: 1, t: 12, wind: 3 }), 'zon')
assert.equal(uit({ wolken: 8, t: 12, wind: 3 }), 'bewolkt')
assert.equal(uit({ wolken: 8, t: 9, regen: 1.2, wind: 4 }), 'regen')
assert.equal(uit({ wolken: 8, t: -2, regen: 0.4, wind: 4 }), 'sneeuw')
assert.equal(uit({ wolken: 8, t: 20, ww: 95, wind: 25 }), 'onweer', 'onweer gaat voor storm')
assert.equal(uit({ wolken: 5, t: 9, wind: 19 }), 'storm')
assert.equal(uit({ wolken: 0, t: 31, wind: 2 }), 'hitte')
assert.equal(uit({ wolken: 9, t: 4, wind: 1 }), 'mist')
assert.equal(soortVan(), 'zon')

// klein houden: je verliest nooit door het weer
for (const s of SOORTEN) {
  const i = invloed(s)
  assert.ok(BEELD[s]); assert.ok(i.bouw >= 0.7 && i.bouw <= 1, s); assert.ok(i.geld >= 1 && i.geld <= 1.15, s); assert.ok(i.brand > 0 && i.brand <= 2, s); assert.ok(i.blij >= 0 && i.blij + i.park <= 10, s)
}
assert.deepEqual(invloed('onzin'), invloed('bewolkt'))
assert.equal(invloed('mist').vlieg, false); assert.equal(SOORTEN.filter(s => invloed(s).bliksem).join(), 'onweer')

// het weer van het spel: dezelfde dag = hetzelfde weer, wisselt om de vier dagen, past bij de maand
const tel = {}
for (let j = 2024; j < 2064; j++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) {
  const w = spelWeer(j, m, d)
  assert.deepEqual(w, spelWeer(j, m, d - (d - 1) % BLOK_DAGEN))
  ;(tel[m] ||= {})[w.soort] = (tel[m][w.soort] || 0) + 1
  if (w.soort === 'sneeuw') assert.ok(w.t <= 0); if (w.soort === 'hitte') assert.ok(w.t >= 27)
}
for (const m of [1, 2, 12]) { assert.ok(tel[m].sneeuw > 50); assert.ok(!tel[m].hitte) }
for (const m of [6, 7, 8]) { assert.ok(tel[m].hitte > 30 && tel[m].zon > tel[m].regen); assert.ok(!tel[m].sneeuw) }

// het weer van een vriend nakijken
assert.deepEqual(schoonWeer({ soort: 'regen', t: 6.4, echt: 1, naam: 'De Bilt' }), { soort: 'regen', t: 6, echt: true })
assert.deepEqual(schoonWeer({ soort: 'zon', t: 'x' }), { soort: 'zon', t: null, echt: false })
for (const w of [null, {}, 'regen', { soort: '<b>' }, { soort: 'toString' }]) assert.equal(schoonWeer(w), null)
console.log('OK test-stadsweer')
