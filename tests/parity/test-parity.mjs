// Parity (24 dec 2026): de spelregels (parity.js) en de 100 levels (parity-levels.js), overgenomen uit Parity van Abe Fehr.
// Ook: is elk level echt uit te spelen?
import assert from 'node:assert/strict'
import * as P from '../../parity.js'
import { LEVELS } from '../../parity-levels.js'

// 1. De levels kloppen
assert.equal(P.AANTAL, 100)
assert.equal(P.ZWART_VANAF, 51)
for (const [i, [g, k, x, y, o]] of LEVELS.entries()) {
  assert.equal(g.length, 9, 'level ' + (i + 1))
  assert.ok(g.every(Number.isInteger))
  assert.ok(k === '' || /^[wb]{9}$/.test(k))
  assert.ok(x >= 0 && x < 3 && y >= 0 && y < 3)
  assert.ok(/^[lrud]*$/.test(o))
  assert.equal(P.gehaald(P.level(i + 1)), false, 'level ' + (i + 1) + ' is niet al gehaald')
}
assert.equal(P.level(0), null); assert.equal(P.level(101), null)

// 2. Stappen: het vakje waar je heen gaat krijgt er 1 bij; tegen de rand gebeurt niets
{
  let s = P.level(1)                       // [1,0,0 / 1,1,0 / 1,1,0], begin linksboven
  assert.equal(P.stap(s, 'links'), s, 'tegen de rand: niets')
  assert.equal(P.stap(s, 'boven'), s)
  s = P.stap(s, 'rechts')
  assert.equal(s.x, 1); assert.equal(P.waarde(s, 1, 0), 1); assert.equal(s.stappen, 1)
  assert.deepEqual(s.laatste, { x: 1, y: 0, waarde: 1 })
  assert.equal(P.waarde(s, 0, 0), 1, 'het vakje dat je verlaat blijft gelijk')
  assert.equal(P.stap(s, 'scheef'), s)
}

// 3. Tikken op een vakje ernaast; schuin of verder weg niet
{
  const s = P.level(1)
  assert.equal(P.naar(s, 1, 1), s, 'schuin: niets')
  assert.equal(P.naar(s, 2, 0), s, 'twee verder: niets')
  assert.equal(P.naar(s, 0, 0), s, 'hetzelfde vakje: niets')
  assert.deepEqual(P.naar(s, 0, 1), P.stap(s, 'onder'))
}

// 4. Zwarte vakjes: er gaat 1 af
{
  const s = P.level(51)                    // [0,3,0 / 3,-2,3 / 0,2,0], begin rechtsonder, zwart op de plekken 1, 3, 5, 7
  assert.equal(P.isZwart(s, 1, 2), true)
  const na = P.stap(s, 'links')
  assert.equal(P.waarde(na, 1, 2), 1, '2 wordt 1 op een zwart vakje')
  assert.equal(P.isZwart(s, 0, 0), false)
}

// 5. Gehaald: daarna kun je niet meer stappen
{
  const s = { ...P.level(1), getallen: Array(9).fill(2) }
  assert.equal(P.gehaald(s), true)
  assert.equal(P.stap(s, 'rechts'), s)
}

// 6. Elk level is uit te spelen: de oplossing in parity-levels.js werkt (80 uit het origineel, 20 zelf berekend met een
//    zoektocht die de kortste weg vindt: elke stap verandert één getal met 1, dus het aantal stappen is minstens wat er
//    nog bij moet op de witte vakjes en eraf op de zwarte)
for (let n = 1; n <= 100; n++) {
  const s = P.speelOplossing(n)
  assert.ok(s, 'level ' + n + ' heeft een oplossing')
  assert.equal(P.gehaald(s), true, 'de oplossing van level ' + n + ' werkt')
}

// 8. Voortgang bewaren
assert.equal(P.leesVoortgang(JSON.stringify({ gehaald: 12 })), 12)
assert.equal(P.leesVoortgang('kapot'), 0)
assert.equal(P.leesVoortgang(JSON.stringify({ gehaald: 999 })), 0)
assert.equal(P.leesVoortgang(null), 0)
assert.equal(P.volgendLevel(0), 1); assert.equal(P.volgendLevel(12), 13); assert.equal(P.volgendLevel(100), 100)

console.log('OK test-parity')
