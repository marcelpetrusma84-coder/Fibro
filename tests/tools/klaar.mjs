// klaar.mjs (11 dec 2026, Marcel: "een structurele oplossing" omdat Tijns PR's telkens rood werden):
// draai dit vlak voordat je een pull request maakt (of na elke nieuwe commit erin). Het doet in één keer:
//  1. de nieuwste main ophalen en kijken of je branch erop bijgewerkt is (anders: eerst main erin mergen)
//  2. de ?v=-nummers repareren (verhoog-versies.mjs): elk veranderd script een hoger nummer, en overal hetzelfde nummer
//  3. de versiecontrole en alle Node-tests (net als "Tests (Node)" op GitHub)
//  4. een lijstje van de browsertests die over de bestanden gaan die jij veranderde: draai die zelf als het kan
//     (python3 -I tests/tools/browsertests.py --alleen proefNNN). Ging een test bewust om iets dat jij veranderde
//     (een andere volgorde, naam, kleur), pas dan die test aan in dezelfde pull request en zeg waarom in de PR.
//
//   node tests/tools/klaar.mjs            (basis: origin/main)
//   node tests/tools/klaar.mjs --geen-fetch
//   node tests/tools/klaar.mjs --browser     draait die browsertests ook echt (11 dec 2026; eenmalig nodig:
//                                            bash tests/tools/installeer-testomgeving.sh)
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim()
const basis = 'origin/main'
const stap = t => console.log('\n== ' + t)
let problemen = 0

stap('1. Bijgewerkt met main?')
if (!process.argv.includes('--geen-fetch')) {
  try { git('fetch', '-q', 'origin', 'main') } catch (e) { console.log('  (main ophalen lukte niet; ik gebruik wat er al is)') }
}
let achter = 0
try { achter = Number(git('rev-list', '--count', 'HEAD..' + basis)) } catch (e) {}
if (achter > 0) {
  problemen++
  console.log('  LET OP: main heeft ' + achter + ' nieuwe commit(s) die jouw branch nog niet heeft.')
  console.log('  Doe eerst: git merge origin/main   (en draai daarna dit hulpje opnieuw)')
} else console.log('  ok')

stap('2. Versienummers (?v=) repareren')
const voor = git('status', '--porcelain')
const v = spawnSync(process.execPath, [path.join(REPO, 'tests/tools/verhoog-versies.mjs'), basis], { cwd: REPO, encoding: 'utf8' })
console.log((v.stdout + v.stderr).trim().replace(/^/gm, '  '))
if (git('status', '--porcelain') !== voor) console.log('  Er is iets aangepast: neem dit mee in je commit (git add -A; git commit).')

stap('3. Versiecontrole en alle Node-tests')
const c = spawnSync(process.execPath, [path.join(REPO, 'tests/tools/controleer-versies.mjs'), basis, 'HEAD'], { cwd: REPO, encoding: 'utf8' })
console.log((c.stdout + c.stderr).trim().replace(/^/gm, '  '))
if (c.status !== 0) { problemen++; console.log('  (Nog niet gecommit? Commit eerst de reparatie van stap 2 en draai dit opnieuw.)') }
const t = spawnSync(process.execPath, [path.join(REPO, 'tests/alle-tests.mjs')], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const regels = (t.stdout + t.stderr).trim().split('\n')
for (const r of regels) if (!r.startsWith('OK ')) console.log('  ' + r)
if (t.status !== 0) problemen++

stap('4. Browsertests die over jouw veranderingen gaan')
let veranderd = []
try { veranderd = git('diff', '--name-only', basis + '...HEAD').split('\n').concat(git('diff', '--name-only').split('\n')).filter(Boolean) } catch (e) {}
// alleen bestanden met een echte verandering (niet alleen een hoger ?v=-nummer)
const echt = f => {
  let d = ''
  try { d = git('diff', '-U0', basis, '--', f) } catch (e) { return true }
  const weg = x => x.slice(1).replace(/\?v=\d+/g, '?v=')
  const min = d.split('\n').filter(r => r.startsWith('-') && !r.startsWith('---')).map(weg).sort().join('\n')
  const plus = d.split('\n').filter(r => r.startsWith('+') && !r.startsWith('+++')).map(weg).sort().join('\n')
  return min !== plus
}
const namen = [...new Set(veranderd.filter(f => /\.(js|html|css)$/.test(f) && !f.startsWith('tests/') && echt(f)).map(f => path.posix.basename(f)))]
const lijst = readFileSync(path.join(REPO, 'tests/tools/browsertests.txt'), 'utf8')
const raak = [], raakIds = []
for (const f of readdirSync(path.join(REPO, 'tests/tools')).filter(f => /^proef\d+\.py$/.test(f))) {
  const proef = f.replace('.py', '')
  if (!new RegExp('^' + proef + '\\s*\\|', 'm').test(lijst)) continue
  const s = readFileSync(path.join(REPO, 'tests/tools', f), 'utf8')
  const welke = namen.filter(n => { const stam = n.replace(/(-ui)?\.(js|html|css)$/, ''); return s.includes(n) || (stam.length >= 8 && s.includes(stam)) })
  if (welke.length) { raak.push(proef + '  (' + welke.slice(0, 3).join(', ') + ')'); raakIds.push(proef) }
}
if (!namen.length) console.log('  geen veranderde scripts of pagina\'s')
else if (!raak.length) console.log('  geen browsertest noemt jouw bestanden')
else {
  console.log('  Deze browsertests gaan (waarschijnlijk) over wat jij veranderde. Draai ze als het kan:')
  for (const r of raak.slice(0, 40)) console.log('    python3 -I tests/tools/browsertests.py --alleen ' + r)
  if (raak.length > 40) console.log('    ... en nog ' + (raak.length - 40))
  console.log('  Wordt er een rood omdat je het BEWUST anders wilde (volgorde, naam, kleur)? Pas dan die test aan,')
  console.log('  in dezelfde pull request, en schrijf in de PR waarom.')
  if (process.argv.includes('--browser')) {
    const py = spawnSync('python3', ['-c', 'import playwright'], { encoding: 'utf8' })
    if (py.status !== 0) {
      problemen++
      console.log('\n  --browser: Playwright staat er nog niet. Eenmalig: bash tests/tools/installeer-testomgeving.sh')
    } else {
      console.log('\n  --browser: ik draai ze nu (' + raakIds.length + ' stuks)...')
      const rood = []
      for (const id of raakIds) {
        const r = spawnSync('python3', ['-I', path.join(REPO, 'tests/tools/browsertests.py'), '--alleen', id], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
        const uit = (r.stdout + r.stderr)
        if (r.status === 0) console.log('    GOED  ' + id + (/wankel \(pas/.test(uit) && / 1 wankel/.test(uit) ? '  (wankel: pas de tweede keer goed)' : ''))
        else {
          rood.push(id); console.log('    MIS   ' + id)
          for (const regel of uit.split('\n').filter(x => /^FOUT|Error|Timeout/.test(x)).slice(0, 6)) console.log('          ' + regel.slice(0, 200))
        }
      }
      if (rood.length) { problemen++; console.log('  ' + rood.length + ' browsertest(s) rood: zie hierboven (alles zien: python3 -I tests/tools/browsertests.py --alleen ' + rood[0] + ')') }
    }
  }
}

console.log('\n' + (problemen ? 'NOG NIET KLAAR: ' + problemen + ' ding(en) hierboven oplossen.' : 'KLAAR: je kunt je pull request maken (of bijwerken).'))
process.exit(problemen ? 1 : 0)
