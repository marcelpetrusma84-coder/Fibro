// test-bouw-site.mjs (14 dec 2026, Marcel: "versienummers loslaten"): tests/tools/bouw-site.mjs, met een klein nep-project.
//   - elke verwijzing <pad>?v=<getal> naar een echt bestand krijgt een vingerafdruk (10 tekens), overal dezelfde
//   - verandert een bestand, dan krijgt het een nieuwe afdruk, en elk bestand dat het (via via) gebruikt ook; de rest niet
//   - een kringetje (a gebruikt b, b gebruikt a) werkt ook, en twee keer bouwen geeft hetzelfde
//   - aan elkaar geplakte paden, niet-bestaande bestanden, *.min.js en verwijzingen naar zichzelf blijven zoals ze zijn
//   - Studio: het "v" van een spel wordt de afdruk van <id>-ui.js, <id>.js en spelicoon/<id>.webp
//   - wat met een punt of _ begint gaat niet mee (behalve .well-known); plaatjes worden gewoon gekopieerd
//   - en de echte repo: alles krijgt een afdruk, niets vergeten
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const { bouw } = await import(new URL('../tools/bouw-site.mjs', import.meta.url))

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bouw-'))
const bron = path.join(tmp, 'bron'), uit = path.join(tmp, 'uit')
const zet = (f, s) => { fs.mkdirSync(path.dirname(path.join(bron, f)), { recursive: true }); fs.writeFileSync(path.join(bron, f), s) }
const lees = f => fs.readFileSync(path.join(uit, f), 'utf8')
const v = (s, naam) => (s.match(new RegExp(naam.replace(/[.]/g, '\\.') + '\\?v=([\\w~]+)')) || [])[1]

zet('index.html', '<script type="module" src="app.js?v=3"></script><link rel="stylesheet" href="stijl.css?v=1"><img src="assets/x.webp?v=7">')
zet('app.js', "import { b } from './b.js?v=12'\nimport { k } from './kring1.js?v=1'\nconst l = './lijm/' + naam + '.mp3?v=' + VERSIE\nconst m = 'mist.js?v=4'\nimport('./c.js?v=2')\n")
zet('b.js', "export const b = 1\nconst plaatje = new URL('./assets/x.webp?v=1', import.meta.url)\n")
zet('c.js', 'export const c = 1\n')
zet('los.js', 'export const los = 1\n')
zet('stijl.css', 'body{background:url(assets/x.webp?v=2)}')
zet('kring1.js', "import { k2 } from './kring2.js?v=5'\nexport const k = 1\n")
zet('kring2.js', "import { k } from './kring1.js?v=8'\nexport const k2 = 2\n")
zet('lib.min.js', "var a='b.js?v=12'")
zet('zelf.js', "const ik = 'zelf.js?v=3'\n")
zet('assets/x.webp', 'NEP-PLAATJE')
zet('studio-spellen.js', 'export const STUDIO_SPELLEN = [\n  {"id":"kat","soort":"bord","v":4,"naam":"Kat"},\n  {"id":"hond","soort":"bord","v":9}\n]\n')
zet('kat-ui.js', 'export const ui = 1\n'); zet('kat.js', 'export const bot = 1\n'); zet('spelicoon/kat.webp', 'ICOON')
zet('.geheim', 'nee'); zet('_prive/x.js', 'nee'); zet('.well-known/assetlinks.json', '[]')

const r1 = bouw({ bron, uit })
assert.deepEqual(r1.vergeten, [])
const idx = lees('index.html'), app = lees('app.js'), b = lees('b.js'), css = lees('stijl.css')
assert.match(v(idx, 'app.js'), /^[0-9a-f]{10}$/, 'app.js kreeg een afdruk')
assert.equal(v(idx, 'assets/x.webp'), v(b, 'assets/x.webp'), 'hetzelfde plaatje overal dezelfde afdruk')
assert.equal(v(idx, 'assets/x.webp'), v(css, 'assets/x.webp'), 'ook vanuit css')
assert.match(v(app, 'c.js'), /^[0-9a-f]{10}$/, 'ook import()')
assert.ok(app.includes("'./lijm/' + naam + '.mp3?v=' + VERSIE"), 'aan elkaar geplakt pad: laten')
assert.ok(app.includes("'mist.js?v=4'"), 'niet-bestaand bestand: laten')
assert.equal(lees('lib.min.js'), "var a='b.js?v=12'", '*.min.js: niet aanraken')
assert.equal(lees('zelf.js'), "const ik = 'zelf.js?v=3'\n", 'naar zichzelf: laten')
assert.equal(lees('assets/x.webp'), 'NEP-PLAATJE', 'plaatjes gekopieerd')
assert.equal(v(lees('kring1.js'), 'kring2.js'), r1.afdruk.get('kring2.js'), 'kringetje: kring1 wijst naar de afdruk van kring2')
assert.equal(v(lees('kring2.js'), 'kring1.js'), r1.afdruk.get('kring1.js'), 'en andersom')
assert.equal(r1.kringen, 1)
const studio = lees('studio-spellen.js')
assert.match(studio, /"id":"kat","soort":"bord","v":"[0-9a-f]{10}"/, 'Studio: het spel kreeg een afdruk')
assert.match(studio, /"id":"hond","soort":"bord","v":9/, 'Studio: een spel zonder bestanden: laten')
assert.ok(!fs.existsSync(path.join(uit, '.geheim')) && !fs.existsSync(path.join(uit, '_prive')), 'punt- en _-bestanden niet online')
assert.ok(fs.existsSync(path.join(uit, '.well-known/assetlinks.json')), 'behalve .well-known')
assert.equal(bouw({ bron, uit, schrijf: false }).afdruk.get('app.js'), r1.afdruk.get('app.js'), 'twee keer bouwen = hetzelfde')

// c.js verandert: c, app (gebruikt c) en index (gebruikt app) krijgen een nieuwe afdruk; b, los en de kring niet
zet('c.js', 'export const c = 2\n')
const r2 = bouw({ bron, uit, schrijf: false })
const anders = [...r1.afdruk.keys()].filter(f => r1.afdruk.get(f) !== r2.afdruk.get(f)).sort()
assert.deepEqual(anders, ['app.js', 'c.js', 'index.html'], 'de ketting omhoog, en niet meer')
// het plaatje verandert: iedereen die het gebruikt
zet('assets/x.webp', 'ANDER PLAATJE')
const r3 = bouw({ bron, uit, schrijf: false })
const anders3 = [...r2.afdruk.keys()].filter(f => r2.afdruk.get(f) !== r3.afdruk.get(f)).sort()
assert.deepEqual(anders3, ['app.js', 'assets/x.webp', 'b.js', 'index.html', 'stijl.css'])
// kring2 verandert: kring1 ook (en app, index)
zet('kring2.js', "import { k } from './kring1.js?v=8'\nexport const k2 = 3\n")
const r4 = bouw({ bron, uit, schrijf: false })
for (const f of ['kring1.js', 'kring2.js', 'app.js', 'index.html']) assert.notEqual(r3.afdruk.get(f), r4.afdruk.get(f), f)
assert.equal(r3.afdruk.get('b.js'), r4.afdruk.get('b.js'))
// een Studio-spel verandert: studio-spellen.js ook
zet('kat-ui.js', 'export const ui = 2\n')
const r5 = bouw({ bron, uit, schrijf: false })
assert.notEqual(r4.afdruk.get('studio-spellen.js'), r5.afdruk.get('studio-spellen.js'))
// het getal in de code maakt niets meer uit
zet('app.js', fs.readFileSync(path.join(bron, 'app.js'), 'utf8').replace('b.js?v=12', 'b.js?v=1'))
const r6 = bouw({ bron, uit, schrijf: false })
assert.equal(v(r6.nieuw.get('app.js'), 'b.js'), v(r5.nieuw.get('app.js'), 'b.js'), 'ander getal in de code: dezelfde afdruk')
fs.rmSync(tmp, { recursive: true, force: true })

// de echte repo
const echt = bouw({ schrijf: false })
assert.deepEqual(echt.vergeten, [], 'elke verwijzing in Stekky kreeg een vingerafdruk')
assert.ok(echt.verwijzingen > 1000, 'en dat zijn er veel: ' + echt.verwijzingen)
console.log('test-bouw-site: goed')
