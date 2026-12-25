// test-hexgl.mjs (25 dec 2026) - HexGL 🏁: de punten, de tijd, de instellingen, en of alle bestanden van de race er zijn
// (vendor/hexgl/: de scripts, de plaatjes en modellen van de baan, de geluiden in Ogg en MP3, de licenties).
//   node tests/hexgl/test-hexgl.mjs
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as H from '../../hexgl.js'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const lees = f => readFileSync(path.join(REPO, f), 'utf8')
let n = 0
const ok = (v, wat) => { assert.ok(v, wat); n++ }

// ——— punten: hoe sneller, hoe meer ———
ok(H.punten(50000, 1) === 10000, '1 ronde in 50 s = 10.000')
ok(H.punten(150000, 3) === 10000, '3 rondes in 150 s ook 10.000')
ok(H.punten(40000, 1) > H.punten(50000, 1), 'sneller = meer')
ok(H.punten(120000, 3) === 12500, 'Grand Prix in 2 minuten = 12.500')
for (const fout of [0, -5, NaN, undefined, 31 * 60 * 1000]) ok(H.punten(fout, 1) === 0, 'geen goede tijd = 0 punten (' + fout + ')')
ok(H.punten(50000, 0) === 0, 'zonder rondes geen punten')
ok(Number.isInteger(H.punten(53217, 1)), 'hele punten')
// ——— tijd ———
ok(H.tijdTekst(50000) === '0:50,00' && H.tijdTekst(83456) === '1:23,45' && H.tijdTekst(-1) === '0:00,00' && H.tijdTekst(605000) === '10:05,00', 'tijdTekst')
// ——— instellingen ———
ok(JSON.stringify(H.beginInstellingen({ aanraak: true })) === '{"kwaliteit":1,"klasse":0,"meters":true}', 'telefoon begint op middel')
ok(H.beginInstellingen({ aanraak: false }).kwaliteit === 3, 'computer begint op ultra')
const st = H.beginInstellingen()
ok(JSON.stringify(H.leesInstellingen({ kwaliteit: 2, klasse: 1, meters: false })) === '{"kwaliteit":2,"klasse":1,"meters":false}', 'bewaarde instellingen')
ok(JSON.stringify(H.leesInstellingen({ kwaliteit: 9, klasse: 'x', meters: 'ja' })) === JSON.stringify(st), 'foute instellingen = de standaard')
ok(JSON.stringify(H.leesInstellingen(null)) === JSON.stringify(st) && H.leesInstellingen('kapot').kwaliteit === st.kwaliteit, 'niets bewaard')
ok(H.RACES.sprint === 1 && H.RACES.grandprix === 3 && H.KWALITEIT.length === 4 && H.KLASSEN.length === 2, 'races, kwaliteit, klassen')
ok(typeof H.bot().ontvang === 'function', 'arcade: een lege computerspeler')

// ——— de bestanden ———
for (const s of H.SCRIPTS) {
  const f = s.replace(/^\.\//, '').split('?')[0]
  ok(existsSync(path.join(REPO, f)), 'script bestaat: ' + f)
  ok(/\?v=\d+$/.test(s), 'met ?v= (vingerafdruk bij het online zetten): ' + s)
}
ok(H.SCRIPTS.at(-1).includes('HexGL.js') && H.SCRIPTS[0].includes('Three'), 'eerst Three.js, als laatste HexGL.js')
const baan = lees('vendor/hexgl/bkcore/hexgl/tracks/Cityscape.js')
const paden = [...baan.matchAll(/"((?:textures(?:\.full)?|geometries)\/[^"]+)"/g)].map(m => m[1])
ok(paden.length > 40, 'de baan noemt zijn plaatjes en modellen (' + paden.length + ')')
for (const p of paden) for (const z of p.includes('%1') ? ['px', 'nx', 'py', 'ny', 'pz', 'nz'] : [null]) {
  const f = 'vendor/hexgl/' + (z ? p.replace('%1', z) : p)
  ok(existsSync(path.join(REPO, f)), 'bestaat: ' + f)
}
ok(paden.filter(p => p.endsWith('.webp')).length >= 40, 'de plaatjes zijn WebP (lichter)')
ok(paden.filter(p => /\/(collision|height)\.webp$/.test(p)).length === 4, 'botsing- en hoogtekaart: verliesvrije WebP (tests/gen/hexgl_plaatjes.py; de pixels moeten kloppen)')
let grootLaag = 0
for (const p of paden.filter(p => p.startsWith('textures/'))) for (const z of p.includes('%1') ? ['px', 'nx', 'py', 'ny', 'pz', 'nz'] : [null]) grootLaag += statSync(path.join(REPO, 'vendor/hexgl', z ? p.replace('%1', z) : p)).size
ok(grootLaag < 1.1e6, 'de plaatjes voor de telefoon samen onder 1,1 MB (' + Math.round(grootLaag / 1e3) + ' KB)')
for (const g of ['crash', 'boost', 'wind', 'bg', 'destroyed']) {
  ok(baan.includes("'audio/" + g + ".ogg'"), 'geluid in de baan: ' + g)
  for (const ext of ['ogg', 'mp3']) ok(existsSync(path.join(REPO, 'vendor/hexgl/audio/' + g + '.' + ext)), 'geluid ' + g + '.' + ext)
}
// de aanpassingen voor Stekky (vendor/hexgl/LEESMIJ.txt)
ok(/url = \(bkcore\.BASIS \|\| ''\) \+ url/.test(lees('vendor/hexgl/bkcore/threejs/Loader.js')), 'Loader: vanaf vendor/hexgl/')
ok(/src = \(bkcore\.BASIS \|\| ''\) \+ src/.test(lees('vendor/hexgl/bkcore/Audio.js')) && lees('vendor/hexgl/bkcore/Audio.js').includes(".mp3'"), 'Audio: vanaf vendor/hexgl/, MP3 als Ogg niet kan')
ok(lees('vendor/hexgl/bkcore/Touch.js').includes('state.koppel = function(stage, steerPad, knob, goPad)'), 'Touch: koppel en loskoppelen')
ok((lees('vendor/hexgl/bkcore/hexgl/Gameplay.js').match(/bkcore\.tekst\(/g) || []).length >= 6, 'Gameplay: de woorden in beeld vertaalbaar')
// licenties
for (const f of ['vendor/hexgl/LICENSE.txt', 'vendor/hexgl/audio/LICENSE.txt', 'vendor/hexgl/LEESMIJ.txt']) ok(existsSync(path.join(REPO, f)), 'licentie/uitleg: ' + f)
ok(lees('vendor/hexgl/LICENSE.txt').includes('MIT License') && lees('BIBLIOTHEKEN.txt').includes('vendor/hexgl/'), 'MIT en BIBLIOTHEKEN.txt')
for (const naam of ['Thibaut Despoulain', 'Marat Arguinbaev', 'Charnel', 'Nobiax', 'mu6k', 'qubodup', 'kangaroovindaloo', 'beman87', 'IFartInUrGeneralDirection', 'Licson'])
  ok(lees('BIBLIOTHEKEN.txt').includes(naam) && lees('hexgl-ui.js').includes(naam), 'genoemd: ' + naam)
// in de Store
globalThis.window = { FIBRO_EN: {} }
const { STUDIO_SPELLEN } = await import('../../studio-spellen.js')
const s = STUDIO_SPELLEN.find(x => x.id === 'hexgl')
ok(s && s.soort === 'arcade' && s.arcade === true && !s.scoresoort, 'studio-spellen: arcade met punten')
ok(s.bron && s.bron.licentie === 'MIT' && s.bron.url === 'https://github.com/marginsystems/HexGL', 'de bron staat in de Store')
ok(existsSync(path.join(REPO, 'spelicoon/hexgl.webp')), 'spelicoon')
console.log('OK test-hexgl (' + n + ' controles)')
