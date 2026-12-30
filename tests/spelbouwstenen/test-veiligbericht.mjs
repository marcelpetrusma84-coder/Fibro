// test-veiligbericht.mjs (30 dec 2026) - geen HTML van een medespeler in het spel (veiligbericht.js), en het filter zit
// op elke plek waar spelberichten binnenkomen.   node tests/spelbouwstenen/test-veiligbericht.mjs
import assert from 'node:assert/strict'
import { veiligBericht } from '../../veiligbericht.js'
import { maakSpelNet } from '../../spelnet.js'
import { kaartSvg } from '../../kaartspel-hulp.js'

const HTML = '<img src=x onerror=1>', SCHOON = '‹img src=x onerror=1>'

// ── het filter zelf ──
assert.deepEqual(veiligBericht({ a: HTML, b: [1, 2.5, true, null, HTML], c: { d: { e: HTML } }, f: 'gewoon & "zo"' }),
  { a: SCHOON, b: [1, 2.5, true, null, SCHOON], c: { d: { e: SCHOON } }, f: 'gewoon & "zo"' })
assert.deepEqual(veiligBericht({ [HTML]: 1 }), { [SCHOON]: 1 }, 'ook de naam van een veld')
for (const x of [undefined, null, 0, false, 7]) assert.equal(veiligBericht(x), x)
const bytes = new Uint8Array([60, 1]); assert.equal(veiligBericht({ bytes }).bytes, bytes, 'bytes blijven zoals ze zijn')
const zelfde = { a: [1, { b: 'c' }] }; assert.equal(veiligBericht(zelfde), zelfde, 'geen kopie als dat niet hoeft')
let bom = HTML; for (let i = 0; i < 5000; i++) bom = [bom]
assert.ok(!JSON.stringify(veiligBericht(bom)).includes('<'), 'een heel diep bericht loopt niet vast')

// ── de ingang voor rechtstreekse berichten (spelnet.js; via het reservepad) ──
{
  const lui = {}, kreeg = []
  const kanaal = { on(_, f, fn) { lui[f.event] = fn; return kanaal }, send() { return Promise.resolve('ok') } }
  const net = maakSpelNet({ spelKanaal: kanaal, host: false, naam: 'tk', isActief: () => true, opBericht: m => kreeg.push(m) })
  for (const fn of Object.values(lui)) fn({ payload: { z: [{ e: 'zet', p: { x: HTML } }], s: { y: HTML } } })
  assert.ok(kreeg.length >= 2, 'de berichten komen aan')
  assert.ok(!JSON.stringify(kreeg).includes('<'), 'en zijn schoon')
  net.sluit()
}

// ── een kaart met rommel in de naam ──
globalThis.window ??= {}
const kaart = kaartSvg('h' + HTML, 'stekky')
assert.ok(!/<img|onerror=/.test(kaart), 'geen HTML in een kaart')
assert.ok(kaartSvg('h10', 'stekky').includes('>10<'), 'een gewone kaart heeft gewoon zijn cijfer')

// (de ingangen van de chat en de groep: tests/tools/proef534.py, B)
console.log('ok: veiligbericht')
