// Stickerlab 'Tik op het onderwerp' (v232, onderwerp.js): de rekenstukjes, de bestanden met hun sha512 uit
// BIBLIOTHEKEN.txt, de huisregel (alleen Profiel mag WebAssembly) en de vertalingen.
// Het echte knippen (MediaPipe + MagicTouch) is in een echte browser getest met foto's van een kat en een kopje.
import { readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { leesApp } from '../tools/chatcode.mjs'

const pad = p => new URL('../../' + p, import.meta.url)
const lees = p => leesApp(p)
const { kanHet, naarStreken, zekerheidNaarAlfa } = await import(pad('onderwerp.js'))

// 1. Rekenstukjes
assert.equal(kanHet(), true, 'Node kan WebAssembly met SIMD')
assert.deepEqual(naarStreken([{ x: 50, y: 25 }], 100, 100),
  [{ brushMode: 1, point: [{ x: 0.5, y: 0.25 }, { x: 0.5, y: 0.25 }], isCompleted: true }])
assert.equal(naarStreken([{ x: 10, y: 10, erbij: false }], 100, 100)[0].brushMode, 2, 'eraf = negatief')
assert.deepEqual(naarStreken([{ x: -5, y: 500 }], 100, 100)[0].point[0], { x: 0, y: 1 }, 'binnen de afbeelding')
assert.deepEqual(naarStreken(null, 100, 100), [])
assert.equal(zekerheidNaarAlfa(0), 0); assert.equal(zekerheidNaarAlfa(0.2), 0)
assert.equal(zekerheidNaarAlfa(1), 255); assert.equal(zekerheidNaarAlfa(0.9), 255)
assert.ok(zekerheidNaarAlfa(0.5) > 0 && zekerheidNaarAlfa(0.5) < 255, 'zachte rand')

// 2. De bestanden staan er, ongewijzigd (sha512 zoals in BIBLIOTHEKEN.txt)
const bib = lees('BIBLIOTHEKEN.txt')
for (const [bestand, naam] of [['onderwerp/vision_bundle.mjs', 'vision_bundle.mjs'], ['onderwerp/wasm/vision_wasm_internal.js', 'vision_wasm_internal.js'], ['onderwerp/wasm/vision_wasm_internal.wasm', 'vision_wasm_internal.wasm']]) {
  const h = createHash('sha512').update(readFileSync(pad(bestand))).digest('hex')
  assert.ok(bib.includes('sha512 ' + naam + ': ' + h), 'sha512 klopt: ' + bestand)
}
{
  const h = createHash('sha512').update(readFileSync(pad('onderwerp/interactive_segmentation.task'))).digest('hex')
  assert.ok(bib.includes('sha512: ' + h), 'sha512 klopt: het model')
  assert.ok(statSync(pad('onderwerp/interactive_segmentation.task')).size > 20e6, 'het echte model, geen leeg bestand')
}
assert.match(lees('onderwerp/LICENSE.txt'), /Apache License\s+Version 2\.0/)
const ow = lees('onderwerp.js')
assert.match(ow, /const BIBLIOTHEEK = '\.\/onderwerp\/vision_bundle\.mjs'/)
assert.match(ow, /const MODEL = 'onderwerp\/interactive_segmentation\.task'/)
assert.match(ow, /delegate: 'CPU'/)
assert.doesNotMatch(ow, /https?:\/\//, 'niets van andere websites')

// 3. De huisregel: alleen Profiel (waar het Stickerlab is) mag WebAssembly starten
assert.match(lees('profiel.html'), /script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval';/)
for (const p of ['index.html', 'chat.html', 'login.html', 'over.html']) assert.doesNotMatch(lees(p), /wasm-unsafe-eval/, p)

// 4. Het Stickerlab: de keuze, het laden pas bij gebruik, en de vertalingen
const sm = lees('stickermaker.js')
assert.match(sm, /import \{ kanHet as kanOnderwerp, laadKnipper, opVoortgang \} from '\.\/onderwerp\.js\?v=2'/) // v265: v2
assert.match(sm, /\['onderwerp', T\('✨ Tik op het onderwerp'\)\]/)
assert.match(sm, /if \(!kanOnderwerp\(\)\) modusKnop\.onderwerp\.hidden = true/, 'oude toestellen zien de knop niet')
assert.doesNotMatch(sm, /^import .*vision_bundle/m, 'de bibliotheek wordt niet meteen geladen')
assert.ok(Number((lees('profiel.html').match(/stickermaker\.js\?v=(\d+)'/) || [])[1]) >= 236, 'profiel.html laadt stickermaker.js v236 of nieuwer')
{
  const blok = sm.match(/Object\.assign\(window\.FIBRO_EN \|\|= \{\}, (\{[\s\S]*?\})\)\n/)[1]
  const en = new Function('return ' + blok)()
  const nieuw = ['✨ Tik op het onderwerp', '👆 Aanwijzen', 'Tik of druk op wat je als sticker wilt. Daarna kun je nog bijwerken.',
    'Tik op nog een stuk om het erbij te nemen.', '⏳ Slimme knipper laden: {nu} van {totaal} MB ({pct}%) · {s} s. Dit gebeurt maar één keer.',
    '⏳ Even denken… {s} s', 'Dit toestel of deze browser kan dit niet. Kies een andere manier.',
    'Het slimme knippen lukte niet. Probeer het nog eens, of kies een andere manier.', 'Tik eerst op het onderwerp.']
  for (const z of nieuw) {
    assert.ok(en[z], 'Engels ontbreekt: ' + z)
    assert.ok(sm.includes("T('" + z + "')") || sm.includes("T('" + z + "', {"), 'gebruikt: ' + z) // v265: ook met invulplekken
  }
}
console.log('test-onderwerp: alles goed')

// v265: voortgang van het laden (onderwerp.js v2, stickermaker.js)
{
  const { haalMetVoortgang, opVoortgang } = await import(pad('onderwerp.js'))
  const stukken = [new Uint8Array([1, 2, 3]), new Uint8Array([4, 5])]
  const nep = async () => ({ ok: true, body: { getReader: () => ({ read: async () => stukken.length ? { done: false, value: stukken.shift() } : { done: true } }) } })
  const geteld = []
  const uit = await haalMetVoortgang('x', n => geteld.push(n), nep)
  assert.deepEqual([...uit], [1, 2, 3, 4, 5], 'alle stukjes, in volgorde')
  assert.deepEqual(geteld, [3, 2], 'per stukje geteld')
  const zonderStroom = await haalMetVoortgang('x', n => geteld.push(n), async () => ({ ok: true, arrayBuffer: async () => new Uint8Array([9, 9]).buffer }))
  assert.deepEqual([...zonderStroom], [9, 9])
  await assert.rejects(haalMetVoortgang('x', () => {}, async () => ({ ok: false, status: 404 })), /laden-404/)
  let gezien = null
  const stop = opVoortgang(s => { gezien = s })
  assert.ok(gezien && gezien.totaal > 40 * 1048576 && gezien.klaar === false, 'meteen de stand, totaal ± 45 MB')
  stop()
  const sm2 = lees('stickermaker.js')
  assert.match(sm2, /opVoortgang\(s => \{ laadStand = s \}\)/)
  assert.match(sm2, /clearInterval\(klok\); stopVoortgang\(\)/, 'klok en luisteren stoppen altijd')
  assert.match(sm2, /'⏳ Even denken… \{s\} s': '⏳ Thinking… \{s\} s'/)
  console.log('PASS: voortgang van het laden en de seconden tijdens het denken')
}
