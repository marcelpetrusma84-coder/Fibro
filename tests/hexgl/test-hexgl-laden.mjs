// test-hexgl-laden.mjs (29 dec 2026, Marcel: "sneller laden"): HexGP haalt zijn bestanden op met een vingerafdruk
// (hexgl-bestanden.js), zodat de portier ze op je toestel bewaart.
//  1. elk plaatje, elke vorm en elk geluid in vendor/hexgl/ staat in de lijst, en alles in de lijst bestaat
//  2. metAfdruk zet de vingerafdruk erachter, en laat een onbekend adres met rust
//  3. de portier bewaart ze alleen met een echte vingerafdruk
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import vm from 'node:vm'
import { BESTANDEN, metAfdruk } from '../../hexgl-bestanden.js'

const map = new URL('../../', import.meta.url), echt = []
const loop = d => { for (const f of readdirSync(new URL(d, map), { withFileTypes: true })) { if (f.isDirectory()) loop(d + f.name + '/'); else if (/\.(webp|jpg|png|js|json|ogg|mp3)$/.test(f.name)) echt.push(d + f.name) } }
for (const m of ['textures', 'textures.full', 'textures.neon', 'textures.banen', 'geometries', 'schepen', 'audio']) loop('vendor/hexgl/' + m + '/')
const kaal = BESTANDEN.map(b => b.split('?')[0])
assert.deepEqual(echt.filter(f => !kaal.includes(f)), [], 'staat nog niet in hexgl-bestanden.js')
assert.deepEqual(kaal.filter(f => !echt.includes(f)), [], 'staat in hexgl-bestanden.js, maar bestaat niet')
assert.ok(BESTANDEN.every(b => b.endsWith('?v=1')) && new Set(kaal).size === kaal.length, 'elk bestand één keer, met ?v=1 (bouw-site.mjs maakt er een vingerafdruk van)')

const B = 'https://stekky.online/vendor/hexgl/'
assert.equal(metAfdruk(B + 'textures/hud/hex.webp'), B + 'textures/hud/hex.webp?v=1')
assert.equal(metAfdruk(B + 'textures.neon/schip.webp?v=7'), B + 'textures.neon/schip.webp?v=1')
assert.equal(metAfdruk(B + 'bestaat-niet.webp?v=3'), B + 'bestaat-niet.webp?v=3')

const sw = readFileSync(new URL('service-worker.js', map), 'utf8').split('\n').filter(r => /^const (IS_MEDIA|IS_GEOMON|IS_HEXGP|isHexgp|isMedia) =/.test(r)).join('\n')
const isMedia = vm.runInNewContext(sw + '; isMedia', {}), ja = a => isMedia(new URL(a, 'https://stekky.online/'))
for (const f of kaal) assert.ok(ja(f + '?v=3fa9c01e2b'), 'bewaard: ' + f)
for (const a of [kaal[0], kaal[0] + '?v=1', kaal[0] + '?again=123', 'vendor/hexgl/libs/Three.dev.js?v=3fa9c01e2b']) assert.ok(!ja(a), 'niet in de mediakast: ' + a)
console.log('test-hexgl-laden: alles goed (' + kaal.length + ' bestanden)')
