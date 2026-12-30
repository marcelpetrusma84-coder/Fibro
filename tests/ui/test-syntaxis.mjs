// 30 dec 2026: elk script in de hoofdmap is geldige JavaScript. Aanleiding: een opmerking achter een regel in sudoku-worker.js
// slikte de rest van die regel in. Het spel werkte nog (het maakte de puzzel dan zelf), dus geen enkele test zag het.
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
const HOOFD = path.resolve(import.meta.dirname, '..', '..')
const lijst = readdirSync(HOOFD).filter(f => f.endsWith('.js'))
assert.ok(lijst.length > 200, 'de scripts staan er')
// in één keer: vm.SourceTextModule leest een module zonder hem uit te voeren; klassieke scripts gaan door new Function
const code = `const vm = require('node:vm'), fs = require('node:fs'), mis = []
for (const f of JSON.parse(process.argv[1])) { const b = fs.readFileSync(f, 'utf8'); let e1 = null
  try { new vm.SourceTextModule(b, { identifier: f }) } catch (e) { e1 = e }
  if (e1) { try { new vm.Script(b, { filename: f }); e1 = null } catch (e) { } }
  if (e1) mis.push(f + ': ' + e1.message) }
console.log(JSON.stringify(mis))`
const r = spawnSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', '-e', code, JSON.stringify(lijst)], { cwd: HOOFD, encoding: 'utf8' })
assert.equal(r.status, 0, r.stderr)
assert.deepEqual(JSON.parse(r.stdout), [], 'deze scripts zijn stuk')
console.log('PASS: alle ' + lijst.length + ' scripts in de hoofdmap zijn leesbaar')
