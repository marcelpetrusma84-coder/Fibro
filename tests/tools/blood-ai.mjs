// Reproducible, pinned Blood checks/build, plus an explicitly failing shrink demonstration.
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const bin = process.env.BLOOD_BIN || 'blood'
function run(args, cwd = path.join(root, 'blood'), expected = 0) {
  const r = spawnSync(bin, args, { cwd, encoding: 'utf8', timeout: 240000 })
  const output = (r.stdout || '') + (r.stderr || '')
  process.stdout.write(output)
  if (r.error || r.status !== expected) throw r.error || new Error('blood ' + args.join(' ') + ': exit ' + r.status)
  return output
}
const version = run(['--version'])
if (!/^blood 0\.0\.30\b/.test(version)) throw new Error('This branch pins Blood 0.0.30')
run(['check'])
run(['lint', 'stekky_ai'])
run(['test', 'stekky_ai', '--engine', 'vm', '--seeds', '100'])
run(['test', 'stekky_ai', '--engine', 'vm', '-k', 'passing boundary'])
if (process.argv.includes('--shrink')) {
  const cwd = path.join(root, 'tests/fixtures/blood-shrink')
  const out = run(['test', '--engine', 'vm', '--seed', '0'], cwd, 1)
  const token = /reduced:\s*(.+)/.exec(out)?.[1]?.trim()
  if (!token || !out.includes('assertion_failed: 1 >= 1')) throw new Error('Expected minimized off-by-one counterexample missing')
  run(['test', '--engine', 'vm', '--replay', token], cwd, 1)
  console.log('Expected failure shrunk and replayed; production tests remain passing.')
}
if (process.argv.includes('--build')) {
  run(['build', 'stekky_ai_wasm', '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '--opt', 'z', '--lto', 'full', '-o', 'ai/stekky-ai.wasm'])
  const files = ['blood/workspace.blood', 'blood/ai/package.blood', 'blood/ai/lib.blood', 'blood/wasm/package.blood', 'blood/wasm/lib.blood', 'blood/ai/stekky-ai.wasm']
  const hashes = Object.fromEntries(files.map(f => {
    const raw = readFileSync(path.join(root, f))
    return [f, createHash('sha256').update(f.endsWith('.wasm') ? raw : raw.toString('utf8').replace(/\r\n/g, '\n')).digest('hex')]
  }))
  writeFileSync(path.join(root, 'blood/ai/build.json'), JSON.stringify({ compiler: version.trim(), flags: ['--target wasm32-unknown-unknown', '--emit cdylib', '--opt z', '--lto full'], hashes }, null, 2) + '\n')
}
