// test-geluidmaker.mjs (3 dec 2026): de gedeelde geluidmaker (geluidmaker.js) en de spellen die hem gebruiken.
// Met een nagemaakte geluidskaart: één geluidskaart voor alles, toon/ruis met de juiste tijden, en geen fout
// als er geen geluid is.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Hetzelfde adres (met ?v=) als de spellen, anders krijgt de test een eigen kopie van de module
const V = readFileSync(new URL('../../kaartspel-hulp.js', import.meta.url), 'utf8').match(/geluidmaker\.js\?v=(\d+)/)[1]

const log = []
let gemaakt = 0
const param = naam => ({ value: 0, setValueAtTime: (v, t) => log.push([naam, 'set', v, +t.toFixed(4)]), exponentialRampToValueAtTime: (v, t) => log.push([naam, 'exp', v, +t.toFixed(4)]) })
const knoop = soort => ({ soort, connect: d => log.push([soort, 'naar', d.soort]), start: (t = 0) => log.push([soort, 'start', +t.toFixed(4)]), stop: t => log.push([soort, 'stop', +t.toFixed(4)]) })
class NepKaart {
  constructor() { gemaakt++; this.currentTime = 1; this.sampleRate = 1000; this.state = 'suspended'; this.destination = { soort: 'uit' } }
  resume() { this.state = 'running'; return Promise.resolve() }
  createOscillator() { const n = knoop('osc'); n.frequency = param('hz'); return n }
  createGain() { const n = knoop('vol'); n.gain = param('vol'); return n }
  createBiquadFilter() { const n = knoop('filter'); n.frequency = param('filterhz'); n.Q = {}; return n }
  createBufferSource() { return knoop('bron') }
  createBuffer(k, len, sr) { const d = new Float32Array(len); return { length: len, sampleRate: sr, getChannelData: () => d } }
}

// Zonder geluid: niets, en geen fout
globalThis.window = {}
globalThis.localStorage = { getItem: () => null, setItem() {} }
const g = await import('../../geluidmaker.js?v=' + V)
assert.equal(g.audio(), null, 'geen AudioContext: audio() geeft null')
g.toon(440, 0.1); g.ruis(0.1); assert.equal(g.ontgrendel(), null)
assert.equal(log.length, 0, 'zonder geluid gebeurt er niets')

// Met geluid: één gedeelde geluidskaart, die weer aan gaat
window.AudioContext = NepKaart
const a = g.audio()
assert.ok(a && a === g.audio() && gemaakt === 1, 'één geluidskaart voor alles')
assert.equal(a.state, 'running', 'een stilstaande geluidskaart gaat weer aan')

// toon: begint 0,01 s na nu, komt in 0,015 s op, sterft weg en stopt 0,02 s na de duur
log.length = 0
g.toon(880, 0.2, { luid: 0.06, naar: 1200, wacht: 0.1 })
assert.deepEqual(log.filter(x => x[0] === 'hz'), [['hz', 'set', 880, 1.11], ['hz', 'exp', 1200, 1.31]], 'toon: hoogte en glijden')
assert.deepEqual(log.filter(x => x[0] === 'vol' && x[1] !== 'naar'), [['vol', 'set', 0.0001, 1.11], ['vol', 'exp', 0.06, 1.125], ['vol', 'exp', 0.0001, 1.31]], 'toon: zacht op en weer weg')
assert.deepEqual(log.find(x => x[1] === 'stop'), ['osc', 'stop', 1.33], 'toon: stopt na de uitloop')
assert.ok(log.some(x => x[0] === 'vol' && x[1] === 'naar' && x[2] === 'uit'), 'toon: gaat naar de uitgang')

// toon met een vaste tijd (om) en eigen opkomen/uitloop (zoals dammen)
log.length = 0
g.toon(523, 0.5, { om: 2, aan: 0.01, uitloop: 0.05, type: 'triangle' })
assert.deepEqual(log.filter(x => x[1] === 'start' || x[1] === 'stop'), [['osc', 'start', 2], ['osc', 'stop', 2.55]], 'toon: om en uitloop')

// ruis: filter van/naar (nooit onder 60 Hz), luid weg, afnemend of vlak
log.length = 0
g.ruis(0.05, { van: 3500, naar: 10, luid: 0.09 })
assert.deepEqual(log.filter(x => x[0] === 'filterhz'), [['filterhz', 'set', 3500, 1.01], ['filterhz', 'exp', 60, 1.06]], 'ruis: filter, minstens 60 Hz')
assert.deepEqual(log.filter(x => x[0] === 'bron' && x[1] === 'stop'), [['bron', 'stop', 1.08]], 'ruis: stopt na de uitloop')

// ruisBuffer: 0,3 s, één keer gemaakt
const b = g.ruisBuffer(a)
assert.equal(b.length, 300); assert.equal(g.ruisBuffer(a), b, 'ruisBuffer wordt hergebruikt')

// ontgrendel: één keer een stil geluidje (iPhone)
log.length = 0
g.ontgrendel(); g.ontgrendel()
assert.equal(log.filter(x => x[0] === 'bron' && x[1] === 'start').length, 1, 'ontgrendel speelt één keer een stil geluidje')

// De spellen gebruiken dezelfde geluidskaart
const kaart = await import('../../kaartspel-hulp.js')
const dam = await import('../../dammen-geluid.js')
const flappy = await import('../../flappy-geluid.js')
log.length = 0
kaart.kaartGeluid.win(); dam.geluid.winst(); flappy.maakGeluid().punt()
assert.ok(log.filter(x => x[0] === 'osc' && x[1] === 'start').length >= 11, 'kaartspellen, dammen en Flappy maken geluid')
assert.equal(gemaakt, 1, 'en nog steeds maar één geluidskaart')

// Flappy met geluid uit: niets
localStorage.getItem = () => 'uit'
log.length = 0
flappy.maakGeluid().punt()
assert.equal(log.length, 0, 'Flappy met zijn eigen geluid uit blijft stil')

console.log('geluidmaker: alles goed')
