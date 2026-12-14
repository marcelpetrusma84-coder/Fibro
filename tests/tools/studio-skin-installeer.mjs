// studio-skin-installeer.mjs (3 dec 2026, Marcel): zet een skin uit Stekky Studio (🎨 Skin maken) in de app.
//   node tests/tools/studio-skin-installeer.mjs <widget-naam.stekkyskin.json> [--basis origin/main] [--zonder-versies] [--map <hoofdmap>]
// Wat het doet:
//   1. Kijkt het bestand na (studio-skin.js valideerSkinBestand: de widget bestaat, de naam is nieuw, alle vakken staan
//      erop en liggen binnen het plaatje, ronde vakken zijn vierkant, kleuren, Engelse naam).
//   2. Zet het plaatje als <widget>skins/<naam>.webp (een PNG of JPG wordt webp, met Python en Pillow).
//   3. Zet de skin als een regel in <widget>skins.js (onderaan in SKINS) en de Engelse naam in taal-en.js.
//   4. (Vroeger: de ?v=-nummers ophogen. Sinds 14 dec 2026 doet tests/tools/bouw-site.mjs dat vanzelf.)
// Daarna: node tests/ui/test-skins.mjs. Er wordt niets gepubliceerd: het gaat in een pull request en Marcel of Tijn
// zegt "Merge".
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import os from 'node:os'
import { pathToFileURL } from 'node:url'

const argv = process.argv.slice(2)
const vlag = (naam, metWaarde = false) => { const i = argv.indexOf(naam); if (i < 0) return metWaarde ? null : false; return metWaarde ? argv[i + 1] : true }
const HOOFD = path.resolve(vlag('--map', true) || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'))
const bestand = argv.find(a => !a.startsWith('--') && a !== vlag('--basis', true) && a !== vlag('--map', true))
if (!bestand) { console.error('Gebruik: node tests/tools/studio-skin-installeer.mjs <widget-naam.stekkyskin.json>'); process.exit(2) }

globalThis.window ||= {}
const laad = f => import(pathToFileURL(path.join(HOOFD, f)).href + '?x=' + Date.now())
const { skinWidget } = await laad('skinwidgets.js')
const { valideerSkinBestand } = await laad('studio-skin.js')
const { webpMaat } = await laad('skinmaker.js')

let f
try { f = JSON.parse(readFileSync(bestand, 'utf8')) } catch (e) { console.error('Dit bestand is geen geldige JSON.'); process.exit(1) }
const w = skinWidget(f && f.widget)
const fouten = valideerSkinBestand(f, w, { bestaand: w ? Object.keys(w.mod.SKINS) : [] })
if (fouten.length) { console.error('De skin klopt niet:\n  - ' + fouten.join('\n  - ')); process.exit(1) }

// ── het plaatje ──
const [, soort, b64] = /^data:image\/(png|jpeg|webp);base64,(.*)$/.exec(f.plaatje)
const ruw = Buffer.from(b64, 'base64')
mkdirSync(path.join(HOOFD, w.map), { recursive: true })
const doel = path.join(HOOFD, w.map, f.naam + '.webp')
if (existsSync(doel)) { console.error('Dit plaatje bestaat al: ' + doel); process.exit(1) }
if (soort === 'webp') writeFileSync(doel, ruw)
else {
  const tmp = path.join(os.tmpdir(), 'skin-' + process.pid + '.' + (soort === 'jpeg' ? 'jpg' : 'png'))
  writeFileSync(tmp, ruw)
  try {
    execFileSync('python3', ['-I', '-c', "import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], 'WEBP', quality=86, method=6)", tmp, doel])
  } catch (e) { console.error('Van het plaatje kon ik geen webp maken (is Python met Pillow er?).'); process.exit(1) }
}
const maat = webpMaat(readFileSync(doel))
if (!maat || maat[0] !== f.skin.b || maat[1] !== f.skin.h) { console.error('Het plaatje is ' + maat + ', maar de skin zegt ' + f.skin.b + ' × ' + f.skin.h + '.'); process.exit(1) }

// ── de regel in <widget>skins.js ──
const pad = path.join(HOOFD, w.bestand)
let bron = readFileSync(pad, 'utf8')
const begin = bron.indexOf('export const SKINS = {')
const eind = bron.indexOf('\n}\n', begin)
if (begin < 0 || eind < 0) { console.error('In ' + w.bestand + ' vind ik "export const SKINS = {" ... "}" niet.'); process.exit(1) }
const waarde = v => Array.isArray(v) ? '[' + v.map(waarde).join(', ') + ']' : typeof v === 'string' ? "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'" : String(v)
const sleutels = Object.keys(f.skin)
const regel = '  // ' + f.skin.naam + ': uit Stekky Studio (' + new Date().toISOString().slice(0, 10) + ')\n  ' + f.naam + ': { ' + sleutels.map(k => k + ': ' + waarde(f.skin[k])).join(', ') + ' },'
const voor = bron.slice(0, eind)
bron = voor + (voor.trimEnd().endsWith(',') || voor.trimEnd().endsWith('{') ? '' : ',') + '\n' + regel + bron.slice(eind)
writeFileSync(pad, bron)

// ── de Engelse naam ──
const enPad = path.join(HOOFD, 'taal-en.js')
let en = readFileSync(enPad, 'utf8')
const sleutel = JSON.stringify(f.skin.naam)
if (!en.includes('\n  ' + sleutel + ':')) {
  const sluit = en.lastIndexOf('\n}')
  en = en.slice(0, sluit) + '\n  ' + sleutel + ': ' + JSON.stringify(f.titelEn) + ',' + en.slice(sluit)
  writeFileSync(enPad, en)
}
console.log('Skin "' + f.skin.naam + '" (' + f.naam + ') staat nu bij ' + w.naam + ': ' + path.relative(HOOFD, doel) + ' en een regel in ' + w.bestand + '.')

if (!vlag('--zonder-versies')) {
  const basis = vlag('--basis', true) || 'origin/main'
  console.log(execFileSync('node', [path.join(HOOFD, 'tests/tools/verhoog-versies.mjs'), basis], { encoding: 'utf8', cwd: HOOFD }).trim())
}
