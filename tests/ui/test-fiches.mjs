// test-fiches.mjs (1 dec 2026): de casinofiches (fiches.js) - elke inzet heeft een plaatje, en elk casinospel gebruikt
// fiches.js in plaats van eigen gekleurde rondjes.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const F = await import(path.join(REPO, 'fiches.js'))
const C = await import(path.join(REPO, 'casino.js'))
assert.deepEqual(F.FICHE_WAARDEN, C.INZETTEN, 'voor elke inzet een fiche')
for (const n of F.FICHE_WAARDEN) {
  assert.ok(existsSync(path.join(REPO, 'fiches', n + '.webp')), 'fiches/' + n + '.webp ontbreekt')
  assert.match(F.ficheSrc(n), new RegExp('/fiches/' + n + '\\.webp\\?v=\\d+$'))
}
const css = F.ficheCss('.x-fiche', 50)
assert.match(css, /\.x-fiche\{width:50px;height:50px;/)
for (const n of F.FICHE_WAARDEN) assert.ok(css.includes(".x-fiche[data-inzet='" + n + "']{") && css.includes('fiches/' + n + '.webp'), 'css voor ' + n)
assert.match(css, /\.x-fiche\.gekozen\{outline:3px solid #f5c542/)
assert.doesNotMatch(F.ficheCss('.y'), /width:/, 'zonder maat: zo breed als het vakje')
for (const f of ['casino.js', 'videopoker-ui.js', 'hogerlager-ui.js', 'fruitautomaat-ui.js']) {
  const t = readFileSync(path.join(REPO, f), 'utf8')
  assert.match(t, /from '\.\/fiches\.js\?v=\d+'/, f + ' gebruikt fiches.js')
  assert.doesNotMatch(t, /fiche\[data-inzet='25'\]\{background:#/, f + ': geen eigen gekleurde fiches meer')
}
console.log('PASS: de casinofiches (fiches.js) staan in elk casinospel')
