// studio-platform-installeer.mjs (18 dec 2026, Marcel): zet een KAAL platformspel uit Stekky Studio in de app
// (<id>.stekkyplatform.json, platformpakket.js, studio-platform-ui.js).
//   node tests/tools/studio-platform-installeer.mjs <id.stekkyplatform.json> [--map <hoofdmap>]
// Wat het doet:
//   1. Kijkt het pakket na (platformpakket.js valideerPakket, en het spel met spelmaker.js valideerSpel).
//   2. Is het spel er nog niet: zet het neer met tests/tools/studio-spel-installeer.mjs (Store, Home, het sjabloon
//      sjabloon-platform(-ui).js, studio-spellen.js). Is het er al (een nieuwe versie uit Studio): alleen stap 3 tot 5.
//   3. De plaatjes, het decor, de achtergronden en de muziek in assets/<id>/ (wat niet meer gebruikt wordt gaat weg).
//   4. BEELD in <id>-ui.js: welke vakjes een plaatje hebben, welk decor er is en (als die er is) de bewegende speler
//      (assets/<id>/beweging-lopen-1.webp ... beweging-klimmen-4.webp).
//      STIJL: de soort spel (platformsoorten.js), als die niet gewoon is.
//      BESTURING: de knoppen op het scherm (platformknoppen.js), als het pakket die heeft.
//   5. De levels in <id>-levels.js, met achtergrond, muziek en decor per level.
//   6. De bronnen van de muziek in spellen/<id>-muziek.md (CC BY: de maker moet genoemd worden).
// Er wordt niets gepubliceerd: het gaat in een pull request; Marcel of Tijn zegt "Merge".
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync, mkdtempSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import os from 'node:os'
import { pathToFileURL } from 'node:url'

const argv = process.argv.slice(2)
const vlag = naam => { const i = argv.indexOf(naam); return i < 0 ? null : argv[i + 1] }
const HOOFD = path.resolve(vlag('--map') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'))
const bestand = argv.find(a => !a.startsWith('--') && a !== vlag('--map'))
if (!bestand) { console.error('Gebruik: node tests/tools/studio-platform-installeer.mjs <id.stekkyplatform.json> [--map <hoofdmap>]'); process.exit(2) }
const stop = t => { console.error(t); process.exit(1) }

globalThis.window ||= {}
const nu = Date.now()
const P = await import(pathToFileURL(path.join(HOOFD, 'platformpakket.js')).href + '?x=' + nu)
const { valideerSpel } = await import(pathToFileURL(path.join(HOOFD, 'spelmaker.js')).href + '?x=' + nu)
const { STUDIO_SPELLEN } = await import(pathToFileURL(path.join(HOOFD, 'studio-spellen.js')).href + '?x=' + nu)
const { LICENTIES } = await import(pathToFileURL(path.join(HOOFD, 'studio-pakket.js')).href + '?x=' + nu)

let pakket
try { pakket = JSON.parse(readFileSync(bestand, 'utf8')) } catch (e) { stop('Dit bestand is geen geldige JSON.') }
const id = pakket && pakket.spel && pakket.spel.id
const bestaat = STUDIO_SPELLEN.some(s => s.id === id)
const fouten = P.valideerPakket(pakket, { spelOk: s => valideerSpel(s, { bestaand: STUDIO_SPELLEN.filter(x => x.id !== s.id).map(x => x.id) }) })
if (bestaat && !STUDIO_SPELLEN.find(s => s.id === id).platform) fouten.push('Er is al een spel met deze naam dat geen platformspel is (' + id + ').')
if (fouten.length) stop('Het pakket klopt niet:\n  - ' + fouten.join('\n  - '))

// 2. het spel zelf (alleen de eerste keer)
if (!bestaat) {
  if (!pakket.spel.plaatje) stop('Het spelicoon ontbreekt (maak het pakket opnieuw in de Studio).')
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'kaal-'))
  const spelPad = path.join(tmp, id + '.stekkyspel.json')
  writeFileSync(spelPad, JSON.stringify(pakket.spel))
  try { execFileSync(process.execPath, [path.join(HOOFD, 'tests/tools/studio-spel-installeer.mjs'), spelPad, '--map', HOOFD], { stdio: 'inherit' }) }
  catch (e) { stop('Het spel kon niet neergezet worden (zie hierboven).') }
  finally { rmSync(tmp, { recursive: true, force: true }) }
}
const uiPad = path.join(HOOFD, id + '-ui.js')
let ui = readFileSync(uiPad, 'utf8')
if (!/^const BEELD = .*$/m.test(ui)) stop(id + '-ui.js heeft geen BEELD (is het niet uit het kale platformsjabloon gemaakt?).')

// 3. de bestanden in assets/<id>/
const map = path.join(HOOFD, 'assets', id)
mkdirSync(map, { recursive: true })
const geschreven = new Set()
const schrijf = (naam, data) => {
  const m = /^data:([a-z]+)\/([a-z0-9.+-]+);base64,(.*)$/.exec(data)
  const ext = m[2] === 'mpeg' || m[2] === 'mp3' ? 'mp3' : m[2] === 'png' ? 'png' : 'webp'
  const f = naam + '.' + ext
  writeFileSync(path.join(map, f), Buffer.from(m[3], 'base64')); geschreven.add(f)
  return 'assets/' + id + '/' + f
}
const plaatjes = {}
for (const v of P.VAKJE_IDS) if (pakket.plaatjes[v]) plaatjes[v] = schrijf(v, pakket.plaatjes[v])
const beweging = pakket.beweging ? Object.fromEntries(P.BEWEGING_IDS.map(r => [r, pakket.beweging[r].map((d, i) => schrijf('beweging-' + r + '-' + (i + 1), d))])) : null
const decor = pakket.decor.map(d => Object.assign({ id: d.id, naam: d.naam, voor: d.voor, maat: d.maat }, d.plaatje ? { bron: schrijf('decor-' + d.id, d.plaatje) } : {}))
const achter = Object.fromEntries(pakket.achtergronden.map(a => [a.id, schrijf('achtergrond-' + a.id, a.plaatje)]))
const muziek = Object.fromEntries(pakket.muziek.map(m => [m.id, schrijf('muziek-' + m.id, m.mp3)]))
for (const f of readdirSync(map)) if (!geschreven.has(f) && (new RegExp('^(' + P.VAKJE_IDS.join('|') + '|beweging-(' + P.BEWEGING_IDS.join('|') + ')-[1-4]|decor-d\\d+|achtergrond-a\\d+|muziek-m\\d+)\\.(webp|png|mp3)$')).test(f)) unlinkSync(path.join(map, f))

// 4. BEELD in <id>-ui.js
ui = ui.replace(/^const BEELD = .*$/m, 'const BEELD = ' + JSON.stringify(Object.assign({ plaatjes, decor }, beweging ? { beweging } : {})))
const metBesturing = /^const BESTURING = .*$/m.test(ui)
if (pakket.besturing && !metBesturing) stop(id + '-ui.js is van vóór de knoppen (22 dec 2026) en heeft geen BESTURING. Maak het bestand opnieuw uit sjabloon-platform-ui.js.')
if (pakket.stijl && !/^const STIJL = .*$/m.test(ui)) stop(id + '-ui.js heeft geen STIJL (de soort spel). Maak het bestand opnieuw uit sjabloon-platform-ui.js.')
ui = ui.replace(/^const STIJL = .*$/m, 'const STIJL = ' + JSON.stringify(pakket.stijl || null))
if (metBesturing) ui = ui.replace(/^const BESTURING = .*$/m, 'const BESTURING = ' + JSON.stringify(pakket.besturing || null))
writeFileSync(uiPad, ui)

// 5. de levels
const levels = pakket.levels.map(l => Object.assign({ naam: l.naam, kaart: l.kaart },
  l.achtergrond ? { achtergrond: achter[l.achtergrond] } : {}, l.muziek ? { muziek: muziek[l.muziek] } : {}, l.decor && l.decor.length ? { decor: l.decor } : {}))
writeFileSync(path.join(HOOFD, id + '-levels.js'),
  '// ' + id + '-levels.js - de levels van ' + pakket.spel.naam[0] + ' (uit Stekky Studio: kaal platformspel, tests/tools/studio-platform-installeer.mjs).\n'
  + '// Elk level: { naam: [nl, en], kaart: [rijen], achtergrond?, muziek?, decor?: [{ d, x, y }] }. Zie platformpakket.js.\n'
  + 'export const LEVELS = [\n' + levels.map(l => '  ' + JSON.stringify(l) + ',').join('\n') + '\n]\n')

// 6. de bronnen van de muziek
const regels = pakket.muziek.map(m => '- ' + m.naam + ': ' + m.bron + ' (' + LICENTIES[m.licentie].naam + ')' + (LICENTIES[m.licentie].vermelding ? ' — vermelden in de Store' : ''))
mkdirSync(path.join(HOOFD, 'spellen'), { recursive: true })
const bronPad = path.join(HOOFD, 'spellen', id + '-muziek.md')
if (regels.length) writeFileSync(bronPad, '# Muziek van ' + pakket.spel.naam[0] + '\n\n' + regels.join('\n') + '\n')
else if (existsSync(bronPad)) unlinkSync(bronPad)

const leeg = P.VAKJE_IDS.filter(v => !plaatjes[v])
console.log('Klaar: ' + pakket.spel.naam[0] + ' (' + id + ')' + (bestaat ? ' bijgewerkt' : ' nieuw') + ', ' + levels.length + ' level(s), '
  + Object.keys(plaatjes).length + ' plaatje(s), ' + (beweging ? 'een bewegende speler, ' : '') + decor.length + ' soort(en) decor, ' + Object.keys(achter).length + ' achtergrond(en), ' + Object.keys(muziek).length + ' muziekje(s).'
  + (leeg.length ? ' Nog plekhouders: ' + leeg.join(', ') + '.' : ''))
