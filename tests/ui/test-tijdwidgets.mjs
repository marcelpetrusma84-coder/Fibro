// test-tijdwidgets.mjs (8 dec 2026, Marcel): Wereldklok, Datum en Batterij (tijdwidgets.js) weer beschikbaar via widgets.js.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const W = await import('../../tijdwidgets.js')
const L = await import('../../widgets.js')

// 1. in de lijst van widgets.js: in de Store, persoonlijk (vrienden zien ze niet), met NL en EN
for (const [id, teken] of [['klok', 'tekenWereldklok'], ['datum', 'tekenDatum'], ['batterij', 'tekenBatterij']]) {
  const w = L.lijstWidget(id)
  assert.ok(w, id + ' staat in widgets.js')
  assert.equal(w.teken, teken)
  assert.equal(typeof W[teken], 'function', teken + ' bestaat in tijdwidgets.js')
  assert.equal(L.isPersoonlijk(id), true, id + ': alleen op je eigen Home')
  assert.ok(L.storeDefs().some(d => d.id === id), id + ': in de Store')
}
assert.deepEqual(L.controleerLijst(), [])

// 2. steden: de oude sleutel, onzin eruit, standaard als er niets (goeds) is
const opslag = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) } }
assert.deepEqual(W.leesSteden(opslag()), ['Amsterdam', 'New York', 'Tokio'])
assert.deepEqual(W.leesSteden(opslag({ wereldklok_steden: '["Sydney","Atlantis"]' })), ['Sydney'], 'een onbekende stad valt weg')
assert.deepEqual(W.leesSteden(opslag({ wereldklok_steden: '{kapot' })), ['Amsterdam', 'New York', 'Tokio'])
const o = opslag(); assert.deepEqual(W.bewaarSteden(['Londen', '<script>'], o), ['Londen']); assert.equal(o.getItem('wereldklok_steden'), '["Londen"]')
assert.ok(W.STEDEN.every(s => typeof s.tz === 'string' && W.tijdIn(s.tz).match(/^\d\d:\d\d$/)), 'elke stad heeft een geldige tijdzone')

// 3. dag erbij of eraf, en de kleur van de batterij
const nacht = new Date('2026-12-08T23:30:00Z')
assert.equal(W.dagVerschil('Asia/Tokyo', nacht, 'Europe/London'), '+1')
assert.equal(W.dagVerschil('America/Los_Angeles', new Date('2026-12-08T03:00:00Z'), 'Europe/London'), '-1')
assert.equal(W.dagVerschil('Europe/Paris', new Date('2026-12-08T12:00:00Z'), 'Europe/London'), '')
assert.equal(W.batterijKleur(10), '#f87171'); assert.equal(W.batterijKleur(35), '#fbbf24'); assert.equal(W.batterijKleur(90), '#22c55e')

// 4. index.html: de oude code is weg, een oude indeling van Home gebruikt tijdwidgets.js
const home = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
assert.ok(!home.includes('function renderWereldklok'), 'geen tweede wereldklok in index.html')
assert.match(home, /function renderHome\(id, c\) \{\n[^\n]*\n  if \(lijstWidget\(id\)\) \{\n[^\n]*\n    tekenLijstWidget\(id, c,/)
console.log('ok: Wereldklok, Datum en Batterij')
