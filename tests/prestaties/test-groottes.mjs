// test-groottes.mjs (11 dec 2026, snelheidstestset): niets in de app wordt ongemerkt te groot.
// Alles wat de app laadt, gaat over het mobiele netwerk van de gebruiker. Een plaatje van 2,5 MB in plaats van 250 KB
// is op 4G zo een paar seconden wachten (en databundel). Deze test legt per soort bestand een bovengrens vast.
// Wordt hij rood? Maak het bestand kleiner (een foto als WebP of JPEG, kleiner formaat, een script opsplitsen of pas
// laden als het nodig is), of verhoog de grens hieronder alleen als het echt niet anders kan (en zet erbij waarom).
//
// Grenzen (11 dec 2026, met een beetje ruimte boven het grootste bestand van vandaag):
//   plaatje 700 KB · geluid 1,1 MB · video 400 KB · eigen script 260 KB · pagina (.html) 320 KB · stijl (.css) 40 KB
//   lettertype 150 KB · kaarttegel van Geomon 250 KB (index 150 KB)
// Bibliotheken van anderen (Phaser, Mediabunny, Stockfish, de knipper in onderwerp/) mogen groter zijn, maar alleen
// als ze pas geladen worden wanneer ze nodig zijn: zie test-laden.mjs.
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import path from 'node:path'
import { REPO, appBestanden, eigenCode, lees, BIBLIOTHEKEN } from '../tools/appbestanden.mjs'

const KB = 1024
export const GRENZEN = [
  ['plaatje', /\.(png|jpe?g|webp|gif|avif)$/i, 700 * KB],
  ['geluid', /\.(mp3|wav|ogg|m4a|opus)$/i, 1100 * KB],
  ['video', /\.(webm|mp4)$/i, 400 * KB],
  ['kaarttegel', /^assets\/geomon\/kaart\/.*\.gz$/, 250 * KB],
  ['kaartindex', /^assets\/geomon\/kaart\/[^/]*\.json$/, 150 * KB],
  ['lettertype', /\.woff2?$/i, 150 * KB],
  ['pagina', /\.html$/, 320 * KB],
  ['stijl', /\.css$/, 40 * KB],
  ['eigen script', /\.m?js$/, 260 * KB],
]
// Originele bronbestanden die de app zelf NIET laadt (bewaard om opnieuw te kunnen maken). De test controleert dat
// geen enkel script of geen enkele pagina ze noemt.
const BRONNEN = new Set([
  'assets/chess/walnut-table-room.png', // de foto waar walnut-table-room-3d.webp van gemaakt is
  'assets/koningsjacht/spaceship-interior-futuristic.png', // vervangen door de panorama-versie
])
const VREEMD = p => BIBLIOTHEKEN.has(p) || p.startsWith('vendor/') || p.startsWith('onderwerp/')

const fout = [], geteld = {}
for (const p of appBestanden()) {
  if (VREEMD(p) || BRONNEN.has(p)) continue
  const grens = GRENZEN.find(([, re]) => re.test(p))
  if (!grens) continue
  const grootte = statSync(path.join(REPO, p)).size
  geteld[grens[0]] = (geteld[grens[0]] || 0) + 1
  if (grootte > grens[2]) fout.push(p + ': ' + Math.round(grootte / KB) + ' KB (' + grens[0] + ', grens ' + Math.round(grens[2] / KB) + ' KB)')
}

// De bronbestanden worden echt nergens geladen
const code = eigenCode().map(p => lees(p)).join('\n')
for (const b of BRONNEN) {
  const naam = path.basename(b)
  assert.ok(!new RegExp('(?<![\\w-])' + naam.replace(/[.]/g, '\\.')).test(code), b + ' staat bij BRONNEN maar wordt toch geladen: dan geldt de grens wel')
}

// Plaatjes die de app vaak laadt, zijn WebP of JPEG (een foto als PNG is vaak 5 tot 10 keer zo groot).
// 11 dec 2026: de tafels, bierpullen en kaarsen van Koningsjacht en de schaakkamer gingen van 30 MB naar 3,5 MB.
for (const p of appBestanden().filter(p => /^assets\/(koningsjacht|chess)\/.*\.png$/.test(p) && !BRONNEN.has(p))) {
  const grootte = statSync(path.join(REPO, p)).size
  if (grootte > 300 * KB) fout.push(p + ': PNG van ' + Math.round(grootte / KB) + ' KB; maak er WebP van (tests/gen/naar_webp.py)')
}

for (const soort of ['plaatje', 'eigen script', 'pagina', 'geluid', 'lettertype'])
  assert.ok((geteld[soort] || 0) >= 5, 'genoeg bestanden van soort ' + soort + ' gevonden (' + (geteld[soort] || 0) + ')')
assert.deepEqual(fout, [], 'Te grote bestanden:\n  ' + fout.join('\n  '))
console.log('test-groottes: ' + Object.entries(geteld).map(([s, n]) => n + ' ' + s).join(', ') + ' - alles binnen de grenzen')
