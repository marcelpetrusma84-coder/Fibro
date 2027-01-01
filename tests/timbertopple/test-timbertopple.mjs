// test-timbertopple.mjs (1 jan 2027) - TimberTopple 🪵 zonder scherm: de punten, de wereld (steeds dezelfde, met dorpen en
// kastelen), de Engelse teksten, en alles wat het spel laadt is van Stekky zelf.   node tests/timbertopple/test-timbertopple.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PUNTEN, punten } from '../../timbertopple.js'
const map = new URL('../../vendor/timbertopple/', import.meta.url), lees = f => fs.readFileSync(new URL(f, map), 'utf8'), bronnen = fs.readdirSync(new URL('src/', map)).filter(f => f.endsWith('.js'))

assert.equal(punten({}), 0); assert.equal(punten(null), 0); assert.equal(punten({ plek: 2, ridder: 7, draak: 1 }), 100 + 105 + 200)
assert.equal(punten({ plek: -5, ridder: 'x', draak: Infinity, niets: 9 }), 0, 'rare getallen tellen niet')
console.log('OK   de punten')

// elke vijand geeft punten
const soorten = [.../const SOORT = \{([\s\S]*?)\n\}/.exec(lees('src/vijanden.js'))[1].matchAll(/^ {2}(\w+): \{/gm)].map(m => m[1])
assert.ok(soorten.length >= 6); for (const s of soorten) assert.ok(PUNTEN[s] > 0, s + ' geeft punten')
console.log('OK   elke vijand geeft punten')

const D = await import(new URL('src/dorpen.js?v=1', map)), W = await import(new URL('src/wereld.js?v=1', map))
const burcht = D.dorpVak(0, 0); assert.ok(burcht.kasteel && burcht.naam === 'Ridderburcht'); assert.equal(D.dorpVak(-1, 0).naam, 'Houtdorp')
let dorpen = 0, kastelen = 0; for (let i = -12; i < 12; i++) for (let k = -12; k < 12; k++) { const d = D.dorpVak(i, k); if (d) d.kasteel ? kastelen++ : dorpen++ }
assert.ok(dorpen > 200 && kastelen > 30, `genoeg te ontdekken (${dorpen} dorpen, ${kastelen} kastelen)`)
for (const [x, z] of [[0, 0], [105, 85], [-4000, 3000]]) assert.equal(W.hoogte(x, z), W.hoogte(x, z))
assert.ok([-3, 0, 3].every(x => W.hoogte(105 + x, 85) === burcht.h), 'een kasteel staat op vlakke grond')
console.log('OK   de wereld')

const { vertaal, mist } = await import(new URL('src/taal.js?v=1', map))
for (const f of bronnen.filter(f => f !== 'taal.js')) for (const m of lees('src/' + f).matchAll(/meld\('([^']*[^' ])'/g)) vertaal(m[1])
for (const m of lees('index.html').replace(/<(style|script)[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '').matchAll(/>([^<>]*[a-z]{2}[^<>]*)<|aria-label="([^"]+)"/g)) vertaal(m[1] || m[2])
assert.deepEqual([...mist], [], 'deze teksten hebben nog geen Engels (vendor/timbertopple/src/taal.js)')
assert.equal(vertaal('Opgeraapt: 2 × gouden munt, 1 × wiel'), 'Picked up: 2 × gold coin, 1 × wheel'); assert.equal(vertaal('Ridder verslagen! Nog 3.'), 'Knight defeated! 3 to go.')
console.log('OK   Engels')

for (const f of bronnen) for (const m of lees('src/' + f).matchAll(/from '(\.[^']+)'/g)) assert.match(m[1], /\?v=\d+$/, f + ': ' + m[1] + ' heeft ?v= nodig')
assert.ok(!/https?:\/\//.test(lees('index.html').replace(/http:\/\/www\.w3\.org\S*/g, '')), 'niets van buiten Stekky')
assert.match(lees('index.html'), /Content-Security-Policy/)
console.log('OK   alleen bestanden van Stekky\nALLES GOED')
