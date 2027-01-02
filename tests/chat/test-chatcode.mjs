// test-chatcode.mjs (2 jan 2027): de tests lezen de chat als geheel (chat.html plus de delen chatdeel-*.js), via
// tests/tools/chatcode.mjs. Anders zegt een test "staat er niet meer in" terwijl het gewoon verhuisd is, of nog erger:
// "staat er gelukkig niet in" terwijl het in een deel staat.
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync, readdirSync, readFileSync, statSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { leesApp, chatDelen } from '../tools/chatcode.mjs'

// 1. alle delen erbij, op volgorde, en alleen bij chat.html
const map = mkdtempSync(path.join(os.tmpdir(), 'chatcode-'))
try {
  for (const [f, t] of [['chat.html', 'PAGINA'], ['chatdeel-foto.js', 'FOTO'], ['chatdeel-camera.js', 'CAMERA'], ['chatfotos.js', 'ANDERS'], ['solo.js', 'SOLO']]) writeFileSync(path.join(map, f), t)
  assert.deepEqual(chatDelen(map), ['chatdeel-camera.js', 'chatdeel-foto.js'])
  assert.equal(leesApp('chat.html', { map }), 'PAGINA\nCAMERA\nFOTO')
  assert.equal(leesApp('chat.html', { map, delen: false }), 'PAGINA')
  assert.equal(leesApp('solo.js', { map }), 'SOLO')
} finally { rmSync(map, { recursive: true }) }

// 2. geen test leest chat.html nog rechtstreeks
const TESTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), mis = []
const zoek = m => {
  for (const f of readdirSync(m)) {
    const p = path.join(m, f)
    if (statSync(p).isDirectory()) { if (!/^(tools|gen|fixtures)$/.test(f)) zoek(p) }
    else if (f.endsWith('.mjs') && /readFile(Sync)?\([^\n]*chat\.html/.test(readFileSync(p, 'utf8'))) mis.push(path.relative(TESTS, p))
  }
}
zoek(TESTS)
assert.deepEqual(mis, [], "Lees de chat met leesApp('chat.html') uit tests/tools/chatcode.mjs: " + mis.join(', '))
console.log('test-chatcode: ' + chatDelen().length + ' delen, geen test leest chat.html rechtstreeks')
