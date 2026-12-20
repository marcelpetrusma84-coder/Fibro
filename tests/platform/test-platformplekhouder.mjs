// De blauwdruk-plekhouders van het kale platformspel (18 dec 2026, Marcel): platformplekhouder.js en de atlas.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const PH = await import('../../platformplekhouder.js')
const { PLEKKEN, SOORTEN, ROBOT } = await import('../../platformplekhouder-plekken.js')
const { VAKJE_IDS } = await import('../../platformpakket.js')
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

// elk vakje van de Studio heeft een plekhouder, en de speler heeft 4 x 4 frames
for (const id of VAKJE_IDS) assert.ok(PLEKKEN[id] && SOORTEN[id] !== 'frame', 'een plekhouder voor ' + id)
assert.deepEqual([...PH.NAMEN].sort(), [...VAKJE_IDS].sort(), 'precies de vakjes van de Studio')
for (const rij of ['lopen', 'rennen', 'springen', 'klimmen']) for (let k = 0; k < 4; k++) assert.equal(SOORTEN[rij + k], 'frame', rij + k)
assert.ok(ROBOT.hoog > 50, 'de robot in een frame')
// de atlas: bestaat, en alle plekken liggen erin
const atlas = readFileSync(path.join(REPO, 'assets/platform-plekhouder/atlas.webp'))
assert.equal(atlas.subarray(8, 12).toString(), 'WEBP')
const vp8x = atlas.indexOf('VP8X'), breed = 1 + atlas.readUIntLE(vp8x + 12, 3), hoog = 1 + atlas.readUIntLE(vp8x + 15, 3)
for (const [n, [x, y, b, h]] of Object.entries(PLEKKEN)) assert.ok(x >= 0 && y >= 0 && x + b <= breed && y + h <= hoog && b > 20 && h > 20, n + ' ligt in de atlas')
assert.ok(atlas.length < 300 * 1024, 'de atlas is niet te groot')
assert.ok(existsSync(path.join(REPO, 'tests/gen/platform-plekhouder-bronnen/tegels.png')) && existsSync(path.join(REPO, 'tests/gen/platform-plekhouder-bronnen/speler.png')), 'de tekeningen van Marcel')

// welk frame: stil = het gewone plaatje, lopen, rennen (superster), springen en klimmen
assert.equal(PH.frameVan({ vx: 0, vy: 0, opGrond: true, x: 3, y: 5 }), null, 'stil staan')
assert.equal(PH.frameVan({ vx: 6, vy: 0, opGrond: true, x: 3, y: 5 }).rij, 'lopen')
assert.equal(PH.frameVan({ vx: -6, vy: 0, opGrond: true, x: 3, y: 5, ster: 2 }).rij, 'rennen')
const lopen = new Set(); for (let x = 0; x < 2; x += 0.05) lopen.add(PH.frameVan({ vx: 6, opGrond: true, x, y: 5 }).nr)
assert.deepEqual([...lopen].sort(), [0, 1, 2, 3], 'lopen gaat door alle 4 frames')
assert.deepEqual(PH.frameVan({ vx: 0, vy: -12, opGrond: false, x: 1, y: 1 }), { rij: 'springen', nr: 1 }, 'afzet')
assert.deepEqual(PH.frameVan({ vx: 0, vy: 0, opGrond: false, x: 1, y: 1 }), { rij: 'springen', nr: 2 }, 'zweven')
assert.deepEqual(PH.frameVan({ vx: 0, vy: 12, opGrond: false, x: 1, y: 1 }), { rij: 'springen', nr: 3 }, 'vallen')
assert.equal(PH.frameVan({ klimt: true, vx: 0, vy: -3, x: 1, y: 4.4 }).rij, 'klimmen')
// zonder plaatje (Node: geen Image) tekent hij niets en zegt dat ook
assert.equal(PH.klaar(), false)
assert.equal(PH.teken({}, 'muur', 0, 0, 10, 10), false)
console.log('platformplekhouder: goed')
