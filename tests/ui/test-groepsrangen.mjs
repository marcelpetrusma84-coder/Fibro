import assert from 'node:assert/strict'
import { RANGEN, geldigeRang, rangNaam, rangNummer, rangLabel, rangSvg } from '../../groepsrangen.js'

assert.equal(RANGEN.length, 15) // inclusief de uitstand
assert.equal(new Set(RANGEN).size, 15)
assert.equal(rangNaam(1), 'Soldaat')
assert.equal(rangNaam(14), 'Generaal')
assert.equal(rangNaam(0), 'Geen rang')
assert.equal(rangNaam(15), 'Geen rang')
assert.equal(rangLabel(0), '0 · Geen rang')
assert.equal(rangLabel(1), '14 · Soldaat')
assert.equal(rangLabel(14), '1 · Generaal')
assert.equal(rangNummer(8), 7)
assert.equal(geldigeRang(-1), false)
assert.equal(geldigeRang(14), true)
assert.equal(rangSvg(0), '')
for (let i = 1; i <= 14; i++) {
  const svg = rangSvg(i)
  assert.match(svg, /^<svg /)
  assert.ok(svg.includes('aria-hidden="true"'))
  assert.ok(!/(pistool|gun|rifle|weapon)/i.test(svg))
}
assert.notEqual(rangSvg(1), rangSvg(2))
assert.notEqual(rangSvg(10), rangSvg(14))
console.log('groepsrangen: 14 verschillende wapenloze badges en uitstand')
