// test-geomon-mediakast.mjs (11 dec 2026, Marcel): de portier (service-worker.js) bewaart de plaatjes en geluiden van
// Geomon in de mediakast, zodat ze maar één keer gedownload worden en ook buiten zonder bereik werken. Alleen met een
// ?v= (zo weet hij wanneer er een nieuwe is), niet de grote kaart. En: elk Geomon-plaatje of -geluid in de code heeft
// een ?v=, anders wordt het niet bewaard.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import vm from 'node:vm'

const map = new URL('../../', import.meta.url)
const sw = readFileSync(new URL('service-worker.js', map), 'utf8')
const regels = sw.split('\n').filter(r => /^const (IS_MEDIA|IS_GEOMON|IS_HEXGP|isHexgp|isMedia) =/.test(r)).join('\n')
const isMedia = vm.runInNewContext(regels + '; isMedia', {})
const ja = a => isMedia(new URL(a, 'https://stekky.online/'))

// bewaard
for (const a of ['assets/geomon/beer-voor.webp?v=1', 'assets/geomon/veld/bos-nacht.webp?v=2', 'assets/geomon/geluid/beer.mp3?v=1',
  'assets/geomon/wereld/gras.webp?v=1', 'assets/geomon/arena-neon.webp?v=1', 'assets/geomon/arena-gevecht.mp3?v=1', 'Fibro/assets/geomon/kist-reis-open.webp?v=1'])
  assert.ok(ja(a), 'bewaard: ' + a)
// niet bewaard
for (const a of ['assets/geomon/beer-voor.webp', 'assets/geomon/kaart/10_1.bin.gz', 'assets/geomon/kaart/10_1.json', 'assets/geomon/nl-winkels.json?v=1',
  'assets/geomon/LEESMIJ.md', 'geomonwidget.js?v=3'])
  assert.ok(!ja(a), 'niet bewaard: ' + a)
// de stickers en speelkaarten nog steeds
assert.ok(ja('stickers/f5/12.webp') && ja('kaarten/perkament/hA.webp?v=1'), 'stickers en kaarten blijven in de kast')

// elk Geomon-plaatje of -geluid in de code heeft een ?v= (of wordt gemaakt met VELD_VERSIE / GELUID_VERSIE)
const zonder = []
for (const f of readdirSync(map).filter(f => /^geomon.*\.js$/.test(f) || f === 'titelmuziek.js')) {
  const code = readFileSync(new URL(f, map), 'utf8').split('\n').filter(r => !/^\s*\/\//.test(r))
  for (const r of code) {
    for (const m of r.matchAll(/assets\/geomon\/[a-z0-9/<>${}+'" .-]*?\.(webp|mp3)(\?v=)?/g)) if (!m[2] && !/kaart\//.test(m[0])) zonder.push(f + ': ' + m[0])
  }
}
assert.deepEqual(zonder, [], 'Geomon-bestanden zonder ?v= (die worden niet bewaard)')
console.log('test-geomon-mediakast: alles goed')
