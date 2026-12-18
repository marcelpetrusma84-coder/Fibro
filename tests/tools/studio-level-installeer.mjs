// studio-level-installeer.mjs (16 dec 2026, Marcel): zet de levels uit de 🧱 Leveleditor van Stekky Studio in een
// platformspel (<id>-levels.js, bijvoorbeeld sprongbot-levels.js).
//   node tests/tools/studio-level-installeer.mjs <spel.stekkylevels.json> [--map <hoofdmap>]
// Wat het doet:
//   1. Kijkt het bestand na (levelbewerk.js valideerLevelbestand: namen in het Nederlands en Engels, een begin en een
//      deur, alle rijen even lang, bekende tegels) en of het spel levels heeft (levelspellen.js: platform: true in
//      studio-spellen.js, of Runner & Gunner met runner-gunner-levels.js; 17 dec 2026).
//   2. Kijkt met de echte natuurkunde of het einde in elk level te halen is (platformmotor.js uitTeSpelen, of kanGehaald van
//      het spel zelf). Lukt dat niet,
//      dan stopt het (met --toch gaat het toch door: dan moet je het zelf uitproberen).
//   3. Schrijft <id>-levels.js opnieuw (de kop met uitleg blijft staan). De levels in het bestand vervangen alle oude.
// Er wordt niets gepubliceerd: het gaat in een pull request en Marcel of Tijn zegt "Merge".
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const argv = process.argv.slice(2)
const vlag = (naam, metWaarde = false) => { const i = argv.indexOf(naam); if (i < 0) return metWaarde ? null : false; return metWaarde ? argv[i + 1] : true }
const HOOFD = path.resolve(vlag('--map', true) || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'))
const bestand = argv.find(a => !a.startsWith('--') && a !== vlag('--map', true))
const stop = t => { console.error(t); process.exit(1) }
if (!bestand) { console.error('Gebruik: node tests/tools/studio-level-installeer.mjs <spel.stekkylevels.json>'); process.exit(2) }

globalThis.window ||= {}
const laad = f => import(pathToFileURL(path.join(HOOFD, f)).href + '?x=' + Date.now())
const { valideerLevelbestand, tekensVan, TEKENS } = await laad('levelbewerk.js')
const { leesLevel, uitTeSpelen } = await laad('platformmotor.js')
const { levelSpel } = await laad('levelspellen.js')

let invoer
try { invoer = JSON.parse(readFileSync(bestand, 'utf8')) } catch (e) { stop('Dit bestand is geen geldige JSON.') }
const id = invoer && invoer.spel
const spel = levelSpel(String(id || ''))
if (!spel) stop('"' + id + '" is geen spel met levels (zie levelspellen.js: platform: true in studio-spellen.js, of Runner & Gunner).')
// wat het spel zelf meegeeft: zijn tegels, thema's en de controle "is het einde te halen?" (Runner & Gunner)
let mod = {}
try { mod = await laad(spel.ui) } catch (e) {}
const tekens = Array.isArray(mod.EDITOR_PALET) ? tekensVan(mod.EDITOR_PALET) : TEKENS
const themas = Array.isArray(mod.EDITOR_THEMAS) ? mod.EDITOR_THEMAS.map(t => t.id) : null
const kanGehaald = typeof mod.kanGehaald === 'function' ? k => mod.kanGehaald(k, 5e6) : k => uitTeSpelen(leesLevel(k))
const fouten = valideerLevelbestand(invoer, { tekens, themas })
if (fouten.length) stop('Het levelbestand klopt niet:\n  - ' + fouten.join('\n  - '))
const pad = path.join(HOOFD, spel.levels)
if (!existsSync(pad)) stop('Het spel heeft geen ' + spel.levels + '.')

const vast = invoer.levels.map((l, i) => kanGehaald(l.kaart) ? null : 'Level ' + (i + 1) + ' (' + l.naam[0] + ')').filter(Boolean)
if (vast.length && !vlag('--toch')) stop('In deze levels is het einde niet te halen: ' + vast.join(', ') + '. Pas ze aan in Studio, of gebruik --toch.')

const bron = readFileSync(pad, 'utf8')
const i = bron.indexOf('export const LEVELS')
if (i < 0) stop(spel.levels + ' is veranderd: "export const LEVELS" staat er niet meer in.')
const tekst = 'export const LEVELS = [\n' + invoer.levels.map(l =>
  '  { naam: ' + JSON.stringify([l.naam[0].trim(), l.naam[1].trim()]) + (l.thema ? ', thema: ' + JSON.stringify(l.thema) : '') + (l.camera ? ', camera: true' : '') + ', kaart: [\n' + l.kaart.map(r => '    ' + JSON.stringify(r) + ',\n').join('') + '  ] },\n').join('') + ']\n'
writeFileSync(pad, bron.slice(0, i) + tekst)
console.log(spel.levels + ' heeft nu ' + invoer.levels.length + ' level(s): ' + invoer.levels.map(l => l.naam[0]).join(', ') + '.' + (vast.length ? ' Let op, niet te halen: ' + vast.join(', ') + '.' : ''))
