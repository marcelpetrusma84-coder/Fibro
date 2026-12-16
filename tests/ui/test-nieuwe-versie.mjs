// test-nieuwe-versie.mjs (16 dec 2026, Marcel: "in de app op mijn iPhone-beginscherm zie ik de veranderingen niet"):
//   - bouw-site.mjs zet in elke html-pagina een stempel <meta name="stekky-versie" content="<afdruk>"> direct na <head>
//   - de stempel verandert als de pagina of een script dat ze (via via) laadt verandert, en anders niet
//   - nieuweversie.js leest precies die stempel, en staat op de pagina's die je als app opent (niet op bellen.html)
//   - de portier (service-worker.js) onderschept alleen navigaties naar html, zodat de stille controle echt internet vraagt
// In de browser: tests/tools/proef451.py.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const { bouw, metStempel, STEMPEL } = await import(new URL('../tools/bouw-site.mjs', import.meta.url))
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

// metStempel: na de eerste <head>, niet na <header>, en zonder <head> niets
assert.equal(metStempel('<html><head><title>x</title></head><body><head></head>', 'abc'),
  '<html><head>\n<meta name="stekky-versie" content="abc"><title>x</title></head><body><head></head>')
assert.equal(metStempel('<head lang="nl"><x>', 'a1'), '<head lang="nl">\n<meta name="stekky-versie" content="a1"><x>')
assert.equal(metStempel('<header>geen kop</header>', 'a1'), '<header>geen kop</header>')
assert.equal(STEMPEL, 'stekky-versie')

// Een klein nep-project bouwen
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nieuwe-versie-'))
const bron = path.join(tmp, 'bron')
const zet = (f, s) => { fs.mkdirSync(path.dirname(path.join(bron, f)), { recursive: true }); fs.writeFileSync(path.join(bron, f), s) }
const stempel = html => (/<meta name="stekky-versie" content="([0-9a-f]+)">/.exec(html) || [])[1]
zet('index.html', '<!DOCTYPE html>\n<head>\n<script src="app.js?v=3"></script>\n</head><body>Home</body>')
zet('chat.html', '<head><script src="los.js?v=1"></script></head>')
zet('app.js', "import { b } from './b.js?v=1'\n")
zet('b.js', 'export const b = 1\n')
zet('los.js', 'export const l = 1\n')
const r1 = bouw({ bron, uit: path.join(tmp, 'uit'), schrijf: false })
const s1 = stempel(r1.nieuw.get('index.html'))
assert.match(s1, /^[0-9a-f]{10}$/, 'index.html kreeg een stempel')
assert.equal(s1, r1.afdruk.get('index.html'), 'de stempel is de vingerafdruk van de pagina')
assert.equal(r1.nieuw.get('index.html').indexOf('<meta name="stekky-versie"'), r1.nieuw.get('index.html').indexOf('<head>') + 7, 'direct na <head>')
assert.equal(r1.nieuw.get('app.js').includes('stekky-versie'), false, 'scripts krijgen geen stempel')
assert.deepEqual(r1.vergeten, [])
// b.js verandert (app.js laadt hem, index.html laadt app.js): nieuwe stempel op index.html, chat.html blijft gelijk
zet('b.js', 'export const b = 2\n')
const r2 = bouw({ bron, uit: path.join(tmp, 'uit'), schrijf: false })
assert.notEqual(stempel(r2.nieuw.get('index.html')), s1, 'een script via via veranderd: nieuwe stempel')
assert.equal(stempel(r2.nieuw.get('chat.html')), stempel(r1.nieuw.get('chat.html')), 'niets veranderd: dezelfde stempel')
// echt bouwen schrijft de stempel ook in _site
bouw({ bron, uit: path.join(tmp, 'uit') })
assert.equal(stempel(fs.readFileSync(path.join(tmp, 'uit', 'index.html'), 'utf8')), stempel(r2.nieuw.get('index.html')))
fs.rmSync(tmp, { recursive: true, force: true })

// nieuweversie.js leest precies wat bouw-site schrijft
const nv = fs.readFileSync(path.join(REPO, 'nieuweversie.js'), 'utf8')
const leesRegel = /const m = (\/.*\/)\.exec\(html\)/.exec(nv)
assert.ok(leesRegel, 'nieuweversie.js heeft een regel die de stempel leest')
const leesStempel = new Function('html', 'const m = ' + leesRegel[1] + '.exec(html); return m ? m[1] : null')
assert.equal(leesStempel(metStempel('<head><x>', '0a1b2c3d4e')), '0a1b2c3d4e')
assert.ok(nv.includes("meta[name=\"stekky-versie\"]"), 'en zoekt de eigen stempel op dezelfde naam')
assert.ok(/cache: 'no-cache'/.test(nv), 'vraagt de pagina altijd bij de server na')
assert.ok(/sessionStorage/.test(nv) && /AUTO_MS/.test(nv), 'herlaadt hoogstens één keer per stempel en alleen net na het openen')

// Op welke pagina's
const MET = ['index', 'chat', 'vrienden', 'profiel', 'vriend-profiel', 'spel', 'store', 'studio', 'groep', 'over',
  'spelregels', 'login', 'invite', 'moderatie']
for (const p of MET) {
  const html = fs.readFileSync(path.join(REPO, p + '.html'), 'utf8')
  assert.match(html, /<script src="nieuweversie\.js\?v=\d+" defer><\/script>/, p + '.html laadt nieuweversie.js (met defer)')
}
// bellen.html niet: een binnenkomend gesprek mag nooit vanzelf herladen
assert.ok(!fs.readFileSync(path.join(REPO, 'bellen.html'), 'utf8').includes('nieuweversie.js'), 'bellen.html niet')

// De portier laat een gewone fetch naar een html-pagina door (alleen navigaties gaan via de kast)
const sw = fs.readFileSync(path.join(REPO, 'service-worker.js'), 'utf8')
assert.match(sw, /if \(req\.mode === 'navigate' && \/\(\\\/\|\\\.html\)\$\/\.test\(url\.pathname\)\)/, 'portier: html alleen bij navigatie')
assert.match(sw, /const CACHE_VERSION = 'fibro-v\d+'/, 'de kast heet fibro-v<n> (nieuweversie.js zoekt hem zo)')
// Engels
assert.ok(nv.includes("'There is a new version of Stekky.'") && /window\.T\.taal === 'en'/.test(nv), 'Engels (in nieuweversie.js zelf)')
assert.ok(fs.readFileSync(path.join(REPO, 'taal-en.js'), 'utf8').includes('"Vernieuwen": "Refresh"'), 'Vernieuwen staat al in taal-en.js')
console.log('test-nieuwe-versie: alles goed')
