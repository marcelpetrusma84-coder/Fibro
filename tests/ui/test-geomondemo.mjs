// test-geomondemo.mjs (8 dec 2026, Marcel): de Geomon-radar als demo op de startpagina (geomondemo.js, radar-demo.html).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const D = await import('../../geomondemo.js')
const lees = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8')

// 1. de plek uit het adres: alleen echte getallen
assert.deepEqual(D.plekUitAdres('#lat=52.09&lon=5.12'), { lat: 52.09, lon: 5.12 })
assert.equal(D.plekUitAdres(''), null)
assert.equal(D.plekUitAdres('#lat=52.09'), null, 'zonder lon: de vaste plek')
assert.equal(D.plekUitAdres('#lat=abc&lon=5'), null)
assert.equal(D.plekUitAdres('#lat=95&lon=5'), null, 'geen plek op aarde')
assert.ok(Math.abs(D.STANDAARD.lat - 52.09) < 0.01 && Math.abs(D.STANDAARD.lon - 5.12) < 0.01, 'zonder plek: het centrum van Utrecht')

// 2. welke geomon leeft waar (water = kikker, bos = beer, platteland = haan, stad = stekelwasbeer; elders wisselt het)
assert.equal(D.geomonVoor('water').id, 'kikker'); assert.equal(D.geomonVoor('bos').id, 'beer'); assert.equal(D.geomonVoor('platteland').id, 'haan')
assert.equal(D.geomonVoor('stad').id, 'stekelwasbeer', '15 dec 2026: in de stad woont nu de stekelwasbeer')
assert.equal(new Set([0, 1, 2].map(n => D.geomonVoor('onbekend', n).id)).size, 3, 'waar niemand woont: steeds een andere')

// 3. de radar staat in de demo vast met noord boven, zonder het in je eigen instellingen te bewaren; geen weer
const radar = lees('geomonradarscherm.js'), demo = lees('geomondemo.js')
assert.match(radar, /if \(typeof vastNoord === 'boolean'\) noordBoven = vastNoord/)
assert.match(radar, /if \(typeof vastNoord !== 'boolean'\) try \{ if \(noordBoven\) localStorage\.setItem\('fibro_geomon_radar_noord'/)
assert.match(demo, /vastNoord: true, weerOphalen: \(\) => null/)
assert.match(demo, /if \(!wereld\.klaar\(pos\.lat, pos\.lon\)\) \{ pos = null; eigen = false \}/, 'buiten de kaart: de vaste plek')
// 4. de pagina in het telefoontje, en de startpagina geeft alleen getallen door (afgerond) en luistert alleen naar die pagina
const pagina = lees('radar-demo.html'), start = lees('startpagina.js')
assert.match(pagina, /import \{ startRadarDemo \} from '\.\/geomondemo\.js\?v=\d+'/)
assert.match(start, /radar\.dataset\.src \+ '#lat=' \+ r\(p\.coords\.latitude\) \+ '&lon=' \+ r\(p\.coords\.longitude\)/)
assert.match(start, /if \(e\.origin !== location\.origin \|\| e\.source !== radar\.contentWindow\) return/)
console.log('ok: de Geomon-radar op de startpagina')
