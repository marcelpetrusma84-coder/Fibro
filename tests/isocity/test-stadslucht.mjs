// test-stadslucht.mjs (28 dec 2026): de kleuren van de lucht achter Stekstad, zonder scherm.
import assert from 'node:assert/strict'
import { luchtNu, naarToe, luchtTeZien } from '../../stadslucht.js'
import { SOORTEN } from '../../stadsweer.js'
let n = 0
const ok = (w, wat) => { assert.ok(w, wat); n++; console.log('OK   ' + wat) }
const som = k => k.reduce((a, b) => a + b, 0)

const dag = luchtNu(12, 'zon'), avond = luchtNu(18.5, 'zon'), nacht = luchtNu(1, 'zon')
ok(dag.boven[2] > dag.boven[0] + 100 && dag.sterren === 0 && dag.zon === 1, 'overdag blauw, met zon en zonder sterren')
ok(avond.onder[0] > avond.onder[2] + 80, "'s avonds oranje aan de onderkant")
ok(nacht.sterren === 1 && nacht.zon === 0 && som(nacht.boven) < som(dag.boven) * 0.6, "'s nachts donker met sterren")
let goed = true
for (const s of [...SOORTEN, null, 'onzin']) for (let u = -1; u <= 25; u += 0.25) {
  const l = luchtNu(u, s)
  for (const k of ['boven', 'midden', 'onder', 'wolk']) if (l[k].length !== 3 || !l[k].every(v => v >= 0 && v <= 255)) goed = false
  if (!(l.sterren >= 0 && l.sterren <= 1 && l.zon >= 0 && l.zon <= 1 && l.wolken > 0 && l.wolken <= 20 && l.wind > 0)) goed = false
}
ok(goed, 'elk uur en elk weer geeft geldige kleuren')
ok(JSON.stringify(luchtNu(0, 'zon')) === JSON.stringify(luchtNu(24, 'zon')), 'middernacht sluit aan')
ok(SOORTEN.filter(s => s !== 'zon').every(s => JSON.stringify(luchtNu(12, s)) !== JSON.stringify(dag)), 'elk weer heeft een eigen lucht')
ok(som(luchtNu(12, 'onweer').boven) < som(luchtNu(12, 'regen').boven) && som(luchtNu(1, 'regen').boven) < som(luchtNu(12, 'regen').boven), 'onweer is donkerder dan regen, en regen is in de nacht donkerder')
ok(luchtNu(1, 'onweer').sterren < 0.2, 'geen sterren achter dikke wolken')
const half = naarToe(dag, nacht, 0.5); ok(Math.abs(half.sterren - 0.5) < 1e-9 && naarToe(dag, nacht, 9).sterren === 1, 'rustig van de ene lucht naar de andere')

const beeld = { breed: 360, hoog: 400, maat: 50 }
ok(!luchtTeZien({ ...beeld, zoom: 1, offset: { x: 150, y: -760 } }), 'midden in de stad is er geen lucht te zien')
ok(luchtTeZien({ ...beeld, zoom: 1, offset: { x: 150, y: 100 } }), 'bij de rand wel')
ok(luchtTeZien({ ...beeld, breed: 1200, zoom: 0.3, offset: { x: 590, y: -90 } }), 'en op een breed scherm als je ver uitzoomt ook')
console.log('\nALLES GOED (' + n + ')')
