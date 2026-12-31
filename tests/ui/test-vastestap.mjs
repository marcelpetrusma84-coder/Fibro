// test-vastestap.mjs (31 dec 2026): een spel met maakVasteStap loopt op elk scherm even snel (vastestap.js).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { maakVasteStap } from '../../vastestap.js'
// tien seconden op schermen van 30 tot 240 Hz, met wat gebibber: steeds zo'n 600 stappen
for (const hz of [30, 50, 60, 75, 90, 120, 144, 240]) {
  const k = maakVasteStap(); let t = 1000, n = 0, meest = 0, i = 0
  for (; t < 11000; t += 1000 / hz + (i++ % 2 ? 0.8 : -0.8)) { const s = k.stappen(t); n += s; meest = Math.max(meest, s) }
  assert.ok(Math.abs(n - 600) <= 6, hz + ' Hz: ' + n + ' stappen'); assert.ok(meest <= (hz < 60 ? 3 : 2), hz + ' Hz: hoogstens ' + meest + ' tegelijk')
}
// een scherm van 60 Hz: elk beeldje precies één stap
{ const k = maakVasteStap(); let t = 5; for (let i = 0; i < 300; i++) { assert.equal(k.stappen(t), 1, 'beeldje ' + i); t += 1000 / 60 } }
// lang weg geweest (ander tabblad): niet inhalen; even gehaperd: hoogstens 4
{ const k = maakVasteStap(); k.stappen(0); assert.equal(k.stappen(60000), 1); assert.equal(k.stappen(60400), 4); assert.equal(k.stappen(60400 + 17), 1); k.opnieuw(); assert.equal(k.stappen(60900), 1) }
for (const f of ['pong-ui.js', 'flappy-ui.js', 'invaders-ui.js']) assert.match(readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), /klok\.stappen\(/, f)
console.log('test-vastestap: goed')
