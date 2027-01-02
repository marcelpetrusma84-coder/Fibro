import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { rank, search, turn, attack, movement, recruitment } from '../../blood/ai/bridge.js'
import { bloodStatus } from '../../blood-ai.js'
import { besteZet } from '../../computerzoek.js'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const manifest = JSON.parse(readFileSync(new URL('../../blood/ai/build.json', import.meta.url)))
for (const [file, hash] of Object.entries(manifest.hashes)) {
  const raw = readFileSync(new URL('../../' + file, import.meta.url))
  const bytes = file.endsWith('.wasm') ? raw : raw.toString('utf8').replace(/\r\n/g, '\n')
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, 'Rebuild Blood artifact after changing ' + file)
}

assert.equal(bloodStatus().versie, '0.0.30', 'WASM must actually load; no silent JS fallback in tests')
assert.equal(bloodStatus().fout, null)
let seed = 1234567
const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32 }
for (let t = 0; t < 1000; t++) {
  const scores = Array.from({ length: Math.floor(random() * 40) }, () => Math.floor(random() * 30) - 15)
  const maximum = Math.max(...scores), expected = scores.indexOf(maximum)
  assert.equal(rank(scores), expected)
  assert.equal(rank(scores, 0, true), maximum > 0 ? expected : -1)
}
// Exhaustive minimax reference, tested through the actual WASM/JS boundary.
for (let t = 0; t < 400; t++) {
  const tree = Array.from({ length: 31 }, (_, i) => ({ id: i, score: Math.floor(random() * 31) - 15 }))
  const moves = s => s.id < 15 ? [s.id * 2 + 1, s.id * 2 + 2] : []
  const minimax = (s, depth) => {
    const list = moves(s)
    if (!list.length || !depth) return s.score
    return Math.max(...list.map(i => -minimax(tree[i], depth - 1)))
  }
  const values = moves(tree[0]).map(i => -minimax(tree[i], 3))
  const move = search({ stand: tree[0], zetten: moves, doe: (_, i) => tree[i], waarde: s => s.score,
    eind: s => s.score, maxDiepte: 4, tijd: 10000, sleutel: s => s.id })
  assert.equal(values[moves(tree[0]).indexOf(move)], Math.max(...values))
}
assert.equal(search({ stand: 0, zetten: () => [], doe: () => 0, waarde: () => 0, eind: () => 0, maxDiepte: 2, tijd: 10 }), null)
assert.equal(search({ stand: 0, zetten: () => [3, 4], doe: () => 0, waarde: () => 0, eind: () => 0, maxDiepte: 2, tijd: 0 }), 3)
// A tempting move loses after a compulsory capture; quiescence must see it.
const forced = { 0: [1, 2], 1: [3], 2: [], 3: [] }, values = [0, -10, -2, -30]
const quietOptions = { stand: 0, zetten: n => forced[n], doe: (_, n) => n, waarde: n => values[n], eind: n => values[n],
  tactical: n => n === 1, maxDiepte: 1, tijd: 1000, sleutel: n => n }
assert.equal(search(quietOptions), 1)
assert.equal(search({ ...quietOptions, quiet: 10 }), 2)
// Host failures discard the poisoned WASM instance; the next call remains usable.
assert.throws(() => search({ stand: 0, zetten: () => [1], doe() { throw new Error('injected') }, waarde: () => 0, eind: () => 0, maxDiepte: 1, tijd: 1000 }), /injected/)
assert.equal(rank([1, 2]), 1)
const opts = {
  zetten: s => s.done ? [] : s.step ? ['finish'] : ['short', 'long', 'broken'],
  doe(s, p, z) { if (z === 'broken') throw new Error('bad'); if (z === 'short') { s.score += 3; s.done = true } else if (z === 'long') { s.score++; s.step++ } else { s.score += 10; s.done = true } return true },
  waarde: s => s.score, nogAanZet: s => !s.done, ruis: { makkelijk: 0, normaal: 0, moeilijk: 0 },
}
for (const niveau of ['makkelijk', 'normaal', 'moeilijk']) {
  const state = { score: 0, step: 0, done: false }
  assert.equal(turn(state, 0, { ...opts, niveau }), besteZet(state, 0, { ...opts, niveau }))
}
for (let damage = 1; damage <= 20; damage++) for (let hp = 1; hp <= 20; hp++) {
  const expected = damage >= hp ? 520 : damage * 10 - 7 * 5 - 350
  assert.equal(attack(damage, hp, 220, 5, 5, 100), expected)
}
assert.equal(movement(4, 0, 2, true, 0, true), 76)
assert.equal(recruitment(0, 1, 5, 0, true), 200)
// Exercise the four production adapters and compare deterministic turn games to the retained JS implementation.
for (const game of ['tanks', 'duelyst']) {
  const run = mode => {
    const r = spawnSync(process.execPath, ['tests/fixtures/blood-scenario.mjs', game], { encoding: 'utf8', env: { ...process.env, STEKKY_AI: mode }, timeout: 90000 })
    assert.equal(r.status, 0, r.stderr)
    return JSON.parse(r.stdout)
  }
  assert.deepEqual(run('blood'), run('javascript'), game + ': identical seeded decisions and resulting states')
}
console.log('Blood WASM: ranking, 400 minimax trees, timeout, recovery, tactical scores and adapter parity passed')
