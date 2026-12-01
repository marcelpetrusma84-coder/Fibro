// test-salonspelers.mjs (1 dec 2026): de Salonspelers - twaalf, elk met een portret, en kiesSalonSpelers geeft
// verschillende; Poker gebruikt ze tegen de computer.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const S = await import(path.join(REPO, 'salonspelers.js'))
assert.equal(S.SALON_SPELERS.length, 12)
assert.equal(new Set(S.SALON_SPELERS.map(s => s.id)).size, 12, 'elk een eigen id')
for (const s of S.SALON_SPELERS) {
  assert.ok(existsSync(path.join(REPO, 'assets/poker/spelers', s.id + '.webp')), 'portret van ' + s.id)
  assert.equal(s.volledig, s.bijnaam + ' ' + s.naam)
  assert.match(S.salonPlaatje(s.id), new RegExp('/assets/poker/spelers/' + s.id + '\\.webp\\?v=\\d+$'))
}
assert.equal(S.SALON_SPELERS[0].volledig, 'Top Hat Thomas')
for (let n = 0; n <= 12; n++) { const k = S.kiesSalonSpelers(n); assert.equal(k.length, n); assert.equal(new Set(k.map(s => s.id)).size, n, 'verschillend') }
assert.equal(S.kiesSalonSpelers(20).length, 12)
let x = 0.3; const vast = () => (x = (x * 9301 + 49297) % 233280 / 233280)
x = 0.3; const a = S.kiesSalonSpelers(5, vast).map(s => s.id); x = 0.3; const b = S.kiesSalonSpelers(5, vast).map(s => s.id)
assert.deepEqual(a, b, 'met hetzelfde toeval dezelfde keuze')
const ui = readFileSync(path.join(REPO, 'pokertexasholdem-ui.js'), 'utf8')
assert.match(ui, /from '\.\/salonspelers\.js\?v=\d+'/)
assert.match(ui, /kiesSalonSpelers\(n\)\.map\(\(f, i\) => \(\{ zetel: i \+ 2, naam: f\.volledig, plaatje: salonPlaatje\(f\.id\), computer: true \}\)\)/)
const hulp = readFileSync(path.join(REPO, 'kaartspel-hulp.js'), 'utf8')
assert.match(hulp, /zt\.classList\.toggle\('kt-foto', Boolean\(foto\)\)/, 'de kaarttafel toont een portret in het rondje')
console.log('PASS: de Salonspelers (12, met portret) zijn de tegenspelers bij Poker')
