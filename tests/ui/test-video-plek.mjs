// test-video-plek.mjs (10 dec 2026, Marcel: "worden er gegevens gedeeld met de locatie waar je bent?")
// Android zet de GPS-plek in een MP4 (het vakje "©xyz"). Een video voor je profiel gaat naar je vrienden, dus die plek mag
// na het omzetten (videohulp.js, maakH264) niet meer in het bestand staan. tests/fixtures/video/met-gps.mp4 is een
// nagemaakte video met zo'n plek (het centrum van Utrecht) en een titel.
// Node kan geen beeld omzetten; de echte Mediabunny kopieert hier beeld en geluid. Wat er met de verborgen gegevens gebeurt,
// is hetzelfde.    node tests/ui/test-video-plek.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as echt from '../../mediabunny.js'

const hier = p => new URL(p, import.meta.url)
const bron = readFileSync(hier('../fixtures/video/met-gps.mp4'))
const PLEK = Buffer.from('+52.0893'), TITEL = Buffer.from('geheime titel'), VAK = Buffer.from([0xa9, 0x78, 0x79, 0x7a])
assert.ok(bron.includes(PLEK) && bron.includes(VAK) && bron.includes(TITEL), 'in de bron staan een plek en een titel')

class Invoer extends echt.Input {
  async getPrimaryVideoTrack() { const t = await super.getPrimaryVideoTrack(); if (t) t.canDecode = async () => true; return t }
}
const kopie = f => t => (f(t).discard ? { discard: true } : {})
globalThis.__mb = {
  ...echt, Input: Invoer, canEncodeVideo: async () => true,
  Conversion: { init: o => echt.Conversion.init({ ...o, video: kopie(o.video), audio: kopie(o.audio) }) },
}
const code = readFileSync(hier('../../videohulp.js'), 'utf8')
const nep = code.replace(/import\('\.\/mediabunny\.js\?v=\d+'\)/, 'Promise.resolve(globalThis.__mb)')
assert.notEqual(nep, code, 'videohulp.js laadt mediabunny.js')
const { maakH264 } = await import('data:text/javascript;base64,' + Buffer.from(nep).toString('base64'))

const log = console.log; console.log = () => {}
const uit = Buffer.from(await (await maakH264(new Blob([bron], { type: 'video/mp4' }))).arrayBuffer())
console.log = log
assert.ok(uit.length > 500 && uit.includes(Buffer.from('moov')), 'er komt een video uit')
assert.ok(!uit.includes(PLEK), 'de GPS-plek staat niet meer in de video')
assert.ok(!uit.includes(VAK), 'ook het vakje voor de plek is weg')
assert.ok(!uit.includes(TITEL), 'ook de titel gaat niet mee')
console.log('OK   een video voor je profiel neemt de GPS-plek niet mee')
