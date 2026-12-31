// test-spelgevoel.mjs (31 dec 2026) - spelgevoel.js zonder scherm.   node tests/spelbouwstenen/test-spelgevoel.mjs
import assert from 'node:assert/strict'
import { maakSpelgevoel, platformGebeurtenis, MAX_DEELTJES } from '../../spelgevoel.js'

const w = { speler: { x: 5, y: 9 }, vijanden: [{ x: 6, y: 9, dood: true, t: 0 }] }, voor = { x: 5, y: 9, vy: 14 }
const maak = rustig => maakSpelgevoel({ rustig: () => rustig, toeval: () => 0.5 })
{
  const fx = maak(false)
  assert.deepEqual(fx.schok(), { x: 0, y: 0 }); assert.deepEqual(fx.maat(), { x: 1, y: 1 })
  platformGebeurtenis(fx, 'stomp', w, voor)
  assert.ok(fx.stil() && fx.kracht() > 0 && fx.aantal() > 0, 'een vijand: even stil, schudden en deeltjes')
  for (let i = 0; i < 9; i++) fx.stap(0.016)
  assert.ok(!fx.stil(), 'na een tiende seconde gaat het spel verder')
  fx.sta(5000); for (let i = 0; i < 9; i++) fx.stap(0.016)
  assert.ok(!fx.stil(), 'nooit langer dan 120 ms stil')
  for (let i = 0; i < 80; i++) fx.stap(0.016)
  assert.ok(!fx.bezig() && fx.kracht() === 0, 'daarna is alles weg')
}
{ const fx = maak(false); platformGebeurtenis(fx, 'stomp', w, voor, { samen: true }); assert.ok(!fx.stil(), 'samen met een vriend: nooit stil') }
{
  const fx = maak(false); platformGebeurtenis(fx, 'land', w, { ...voor, vy: 2 })
  assert.equal(fx.aantal(), 0, 'een klein stapje geeft geen stof')
  platformGebeurtenis(fx, 'land', w, voor); assert.ok(fx.aantal() > 0 && fx.maat().y < 1 && fx.maat().x > 1, 'een harde landing plet')
}
{ const fx = maak(false); for (let i = 0; i < 50; i++) fx.spat(0, 0, { n: 20 }); assert.equal(fx.aantal(), MAX_DEELTJES, 'nooit te veel deeltjes') }
{
  const fx = maak(true), druk = maak(false)
  for (const g of ['stomp', 'land', 'dood', 'veer']) { platformGebeurtenis(fx, g, w, voor); platformGebeurtenis(druk, g, w, voor) }
  assert.ok(!fx.stil() && fx.kracht() === 0 && fx.maat().x === 1, 'minder beweging: niet schudden, stilstaan of pletten')
  assert.ok(fx.aantal() < druk.aantal() / 2, 'minder beweging: weinig deeltjes')
}
console.log('test-spelgevoel: goed')
