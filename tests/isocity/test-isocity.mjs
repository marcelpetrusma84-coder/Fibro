// test-isocity.mjs (26 dec 2026): Citera 🏙️ zonder scherm. De mijlpalen, en of vendor/isocity/ compleet en veilig is.
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const HOOFD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const lees = f => readFileSync(path.join(HOOFD, f), 'utf8')
let n = 0
const ok = (w, wat) => { assert.ok(w, wat); n++; console.log('OK   ' + wat) }

const { MIJLPALEN, mijlpaal } = await import('../../isocity.js')
ok(mijlpaal(0, 99) === 0 && mijlpaal(99, 100) === 100 && mijlpaal(100, 101) === 0, 'een mijlpaal vier je één keer')
ok(mijlpaal(90, 600) === 500, 'in één keer langs meer mijlpalen: alleen de hoogste')
ok(MIJLPALEN.every((m, i) => !i || m > MIJLPALEN[i - 1]), 'de mijlpalen lopen op')

const js = lees('vendor/isocity/isocity.js')
const nodig = [...new Set([...js.matchAll(/assets\/([\w-]+)\.png/g)].map(m => m[1]))].filter(x => !/harry|china/.test(x))
ok(nodig.length >= 14 && nodig.every(x => existsSync(path.join(HOOFD, 'vendor/isocity/assets', x + '.webp'))), 'elk plaatje dat het spel noemt, is er (' + nodig.length + ')')
ok(!/supabase/i.test(js) && !/vercel/i.test(js), 'geen databank of bezoekteller van de maker')
ok(!/\blocalStorage\s*[.[]/.test(js.replace(/\"[^\"\\n]*\"|'[^'\\n]*'/g, '\"\"')), 'het spel raakt de localStorage van Stekky niet aan')
ok(!/["'`]\/assets\//.test(js), 'paden zijn relatief (werkt ook in een submap)')
const maat = d => readdirSync(d, { withFileTypes: true }).reduce((s, f) => s + (f.isDirectory() ? maat(path.join(d, f.name)) : statSync(path.join(d, f.name)).size), 0)
// 27 dec 2026: de bladen van de tijdperken (gebouwen, karren en stoomtreinen) laadt het spel alleen als je stad in die tijd is; die tellen apart
const tijdMaat = ['tijd_o', 'tijd_m', 'tijd_s', 'stijl_oer', 'stijl_karren', 'stijl_handel'].map(x => statSync(path.join(HOOFD, 'vendor/isocity/assets', x + '.webp')).size)
ok(maat(path.join(HOOFD, 'vendor/isocity')) - tijdMaat.reduce((a, b) => a + b) < 9e6, 'zonder de tijdperken kleiner dan 9 MB')
ok(tijdMaat.every(m => m < 0.8e6), 'elk blad van een tijdperk kleiner dan 0,8 MB')
ok(/MIT License/.test(lees('vendor/isocity/LICENSE.txt')) && /IsoCity/.test(lees('BIBLIOTHEKEN.txt')), 'de licentie van de maker staat erbij')
ok(['react', 'lucide-react', 'lz-string'].every(p => lees('vendor/isocity/LICENSE-pakketten.txt').includes('=== ' + p + ' ')), 'en die van de pakketten in het script')

const nl = JSON.parse(lees('tests/gen/isocity/nl.json'))
const gaten = s => [...s.matchAll(/\{\w+\}|#/g)].map(m => m[0]).sort().join()
ok(Object.entries(nl).every(([k, v]) => v && gaten(k) === gaten(v)), 'elke vertaling heeft dezelfde invulplekken (' + Object.keys(nl).length + ' teksten)')

const { STUDIO_SPELLEN } = await import('../../studio-spellen.js')
const s = STUDIO_SPELLEN.find(x => x.id === 'isocity')
ok(s && s.bron.spel === 'IsoCity' && s.bron.licentie === 'MIT' && s.met.vriend, 'in de Store, met de maker en de licentie, en met een vriend te spelen')
ok(s.naam.join() === 'Citera,Citera' && /^Van steentijd tot nu/.test(s.uitleg[0]) && /^From Stone Age to today/.test(s.uitleg[1]), 'het spel heet Citera, in het Nederlands en het Engels')
ok(!/Stekstad/.test(js + lees('isocity-ui.js').replace(/^\/\/.*$/gm, '') + lees('vendor/isocity/index.html')), 'de oude naam staat nergens meer in het spel')
console.log('\nALLES GOED (' + n + ')')
