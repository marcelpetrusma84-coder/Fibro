// node tests/ui/test-lichtestand.mjs (17 dec 2026): lichtestand.js - wanneer de lichte stand vanzelf aangaat, het omzetten
// van "minder beweging" in media-regels, en dat hij op elke pagina vroeg genoeg staat.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const code = fs.readFileSync(path.join(REPO, 'lichtestand.js'), 'utf8')

// draaien in een nagemaakte browser (gewoon toestel, dus niet licht en webdriver: geen meting)
const opslag = new Map()
const win = {
  matchMedia: q => ({ media: q, matches: false }),
  addEventListener () {}, dispatchEvent () {}
}
const ctx = {
  window: win, navigator: { webdriver: true, deviceMemory: 8, hardwareConcurrency: 8 },
  localStorage: { getItem: k => opslag.get(k) ?? null, setItem: (k, v) => opslag.set(k, String(v)) },
  document: { documentElement: { classList: { add () {} } }, styleSheets: [], addEventListener () {} },
  MutationObserver: class { observe () {} }, CustomEvent: class {}, Date
}
vm.runInNewContext(code, ctx)
const L = win.stekkyLicht
assert.ok(L, 'window.stekkyLicht bestaat')
assert.equal(L.aan, false, 'gewoon toestel: niet licht')

const nav = o => o
const op = (m = {}) => ({ getItem: k => m[k] ?? null })
assert.equal(L.beslis(nav({ deviceMemory: 8, hardwareConcurrency: 8 }), op()), '', 'snel toestel: uit')
assert.equal(L.beslis(nav({ deviceMemory: 2 }), op()), 'weinig geheugen')
assert.equal(L.beslis(nav({ deviceMemory: 4, hardwareConcurrency: 2 }), op()), 'weinig kernen')
assert.equal(L.beslis(nav({ deviceMemory: 8, hardwareConcurrency: 2, webdriver: true }), op()), '', 'test-browser met 2 kernen: uit')
assert.equal(L.beslis(nav({ connection: { saveData: true } }), op()), 'databesparing')
assert.equal(L.beslis(nav({}), op({ fibro_licht_traag: String(Date.now() - 3600e3) })), 'traag gemeten', 'onlangs traag gemeten')
assert.equal(L.beslis(nav({}), op({ fibro_licht_traag: String(Date.now() - 20 * 864e5) })), '', 'na 14 dagen opnieuw meten')
assert.equal(L.beslis(nav({ deviceMemory: 1 }), op({ fibro_licht: 'uit' })), '', 'fibro_licht=uit wint')
assert.equal(L.beslis(nav({}), op({ fibro_licht: 'aan' })), 'zelf aan', 'fibro_licht=aan wint')
// Safari en Firefox kennen deviceMemory niet: dan niet zomaar licht
assert.equal(L.beslis(nav({ hardwareConcurrency: 4 }), op()), '', 'onbekend geheugen, 4 kernen: uit')

assert.equal(L.omzetten('(prefers-reduced-motion: reduce)'), '(min-width: 0px)')
assert.equal(L.omzetten('(prefers-reduced-motion:reduce)'), '(min-width: 0px)')
assert.equal(L.omzetten('(prefers-reduced-motion: no-preference)'), '(max-width: 0px)')
assert.equal(L.omzetten('screen and (prefers-reduced-motion: reduce)'), 'screen and (min-width: 0px)')
assert.equal(L.omzetten('(max-width: 600px)'), '(max-width: 600px)', 'andere regels blijven')

// op elke pagina direct na vroegeknop.js (en dus voor alle andere scripts die matchMedia vragen)
let n = 0
for (const map of ['', 'spellen']) {
  for (const naam of fs.readdirSync(path.join(REPO, map)).filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(REPO, map, naam), 'utf8')
    if (!/foutmelder\.js\?v=/.test(html) || /\/\/ Foutmeldingen/.test(naam)) continue
    if (!/<script src="(\.\.\/)?foutmelder\.js/.test(html)) continue
    n++
    assert.match(html, /<script src="(\.\.\/)?vroegeknop\.js\?v=\d+"><\/script>\n<script src="(\.\.\/)?lichtestand\.js\?v=\d+"><\/script>/,
      path.join(map, naam) + ' laadt lichtestand.js direct na vroegeknop.js')
  }
}
assert.ok(n >= 15, 'pagina\'s gevonden: ' + n)

// de radar begint licht als de app licht staat
const radar = fs.readFileSync(path.join(REPO, 'geomonradarscherm.js'), 'utf8')
assert.match(radar, /stekkyLicht\?\.aan/, 'geomonradarscherm.js kijkt naar de lichte stand')
console.log('lichtestand.js: goed (' + n + ' pagina\'s)')
