// The only host boundary. One instance per module/worker; no game state is stored in WASM.
const wasmUrl = new URL('./stekky-ai.wasm?v=1', import.meta.url)
const bytes = globalThis.process?.versions?.node
  ? (await import('./node-loader.mjs')).bytes
  : await fetch(wasmUrl).then(r => { if (!r.ok) throw new Error('Blood WASM: HTTP ' + r.status); return r.arrayBuffer() })
const module = await WebAssembly.compile(bytes)
let active = null
let instance
const host = {
  ai_count: n => active.list(n).length,
  ai_child: (n, i) => active.child(n, i),
  ai_release: n => active.release(n),
  ai_value: n => active.value(n),
  ai_terminal: (n, ply) => active.terminal(n, ply),
  ai_tactical: n => Number(active.tactical(n)),
  ai_expired: () => Number(active.expired()),
  ai_noise: () => active.random(),
  ai_key: n => active.key(n),
  ai_raw_value: n => active.rawValue(n),
  ai_more: n => Number(active.more(n)),
  ai_play: (n, i) => Number(active.play(n, i)),
  ai_threshold: n => active.threshold(n),
}
function instantiate() {
  instance = new WebAssembly.Instance(module, { env: host })
  instance.exports.__wasm_call_ctors?.()
}
instantiate()

export function rank(scores, threshold = -Infinity, strict = false) {
  if (!scores.length) return -1
  if (scores.some(Number.isNaN)) throw new TypeError('Blood AI: NaN score')
  const e = instance.exports, size = scores.length * 8
  const ptr = e.blood_alloc(size, 16) >>> 0
  if (!ptr) throw new Error('Blood AI: allocation failed')
  try {
    new Float64Array(e.memory.buffer, ptr, scores.length).set(scores)
    return e.ai_rank(ptr, scores.length, threshold, Number(strict))
  } catch (error) { instantiate(); throw error }
  finally { if (instance.exports === e) e.blood_free(ptr, size) }
}

export function search({ stand, zetten, doe, waarde, eind, tactical = () => false, maxDiepte, tijd, ruis = 0, quiet = 0, rnd = Math.random, sleutel = JSON.stringify }) {
  if (active) throw new Error('Blood AI search cannot be re-entered')
  const stop = Date.now() + tijd
  const keys = new Map()
  const nodes = [{ state: stand, moves: null }], free = []
  const node = n => { if (!nodes[n]) throw new Error('Blood AI: invalid handle'); return nodes[n] }
  const list = n => node(n).moves ??= zetten(node(n).state)
  active = {
    list,
    child(n, i) {
      const state = doe(node(n).state, list(n)[i])
      const id = free.pop() ?? nodes.length
      nodes[id] = { state, moves: null }
      return id
    },
    release(n) { nodes[n] = null; free.push(n) },
    value: n => waarde(node(n).state),
    terminal: (n, ply) => eind(node(n).state, ply),
    tactical: n => tactical(node(n).state),
    expired: () => Date.now() >= stop,
    random: rnd,
    key(n) { const key = sleutel(node(n).state); if (!keys.has(key)) keys.set(key, keys.size); return keys.get(key) },
  }
  try {
    const index = instance.exports.ai_search(maxDiepte, quiet, ruis)
    return index < 0 ? null : list(0)[index]
  } catch (error) { instantiate(); throw error }
  finally { active = null }
}

export const BLOOD_VERSION = '0.0.30'
export const attack = (...args) => instance.exports.ai_attack(...args)
export const movement = (here, distance, cost, soldier, bonus, threat) => instance.exports.ai_movement(here, distance, cost, Number(soldier), bonus, Number(threat))
export const recruitment = (kind, soldiers, targets, enemyTanks, threat) => instance.exports.ai_recruitment(kind, soldiers, targets, enemyTanks, Number(threat))

export function turn(stand, speler, opties) {
  if (active) throw new Error('Blood AI search cannot be re-entered')
  const { zetten, doe, waarde, kopie = s => JSON.parse(JSON.stringify(s)), gewonnen = () => false, bonus,
    toeval = () => Math.random(), niveau = 'normaal', ruis = { makkelijk: 14, normaal: 5, moeilijk: 0 },
    marge = { makkelijk: 6, normaal: 0.5, moeilijk: 0.5 }, passen = true, uitspelen = 4, nogAanZet, maxStappen = 10 } = opties
  const nodes = [{ state: stand, moves: null }], free = []
  const node = n => nodes[n]
  const list = n => node(n).moves ??= zetten(node(n).state, speler)
  active = {
    list,
    child(n, i) {
      const state = kopie(node(n).state), move = list(n)[i]
      try { if (!doe(state, speler, move)) return 0xffffffff } catch { return 0xffffffff }
      let weight
      if (gewonnen(state, speler)) weight = 1e30
      else {
        weight = waarde(state, speler)
        const extra = bonus?.(node(n).state, speler, move, state) || 0
        weight = extra === Infinity ? 1e30 : weight + extra + (toeval(node(n).state) - 0.5) * (ruis[niveau] ?? 0)
      }
      const id = free.pop() ?? nodes.length
      nodes[id] = { state, weight, moves: null }
      return id
    },
    release(n) { nodes[n] = null; free.push(n) },
    value: n => node(n).weight,
    rawValue: n => waarde(node(n).state, speler),
    more: n => !gewonnen(node(n).state, speler) && nogAanZet(node(n).state, speler),
    play(n, i) {
      try { const ok = doe(node(n).state, speler, list(n)[i]); node(n).moves = null; return ok } catch { return false }
    },
    threshold: n => passen ? waarde(node(n).state, speler) - (marge[niveau] ?? 0.5) : -Infinity,
  }
  try {
    const index = instance.exports.ai_turn(niveau === 'moeilijk' && nogAanZet ? uitspelen : 0, maxStappen)
    return index < 0 ? null : list(0)[index]
  } catch (error) { instantiate(); throw error }
  finally { active = null }
}

