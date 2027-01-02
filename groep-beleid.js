// Pure UI decisions in pinned Blood 0.0.30; the database independently enforces every permission.
const url = new URL('./blood/groups/policy.wasm?v=1', import.meta.url)
let wasm = null
try {
  const bytes = globalThis.process?.versions?.node
    ? (await import('./blood/groups/node-loader.mjs')).bytes
    : await fetch(url).then(r => { if (!r.ok) throw Error('HTTP ' + r.status); return r.arrayBuffer() })
  const { instance } = await WebAssembly.instantiate(bytes, {})
  wasm = instance.exports
  wasm.__wasm_call_ctors?.()
} catch (error) { console.warn('[groep] Blood-beleid niet geladen; dezelfde beperkende referentieregels blijven actief.', error.message) }

export const rolCode = rol => ({ beheerder: 1, lid: 2, lezer: 3 })[rol] || 0
export function beleid({ rol, gereed = true, actief = false, besloten = false, totaal = 0, akkoord = 0, coherent = true }) {
  const role = rolCode(rol)
  if (![totaal, akkoord].every(n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff)) return 0
  if (wasm) return wasm.group_policy(role, +gereed, +actief, +besloten, totaal, akkoord, +coherent)
  if (!gereed || !role) return 0
  let bits = 1 | (role === 1 ? 2 : 0) | (role !== 3 ? 4 : 0)
  if (actief && !besloten && coherent) { bits |= 8; if (role === 1 && totaal > 0 && akkoord === totaal) bits |= 16 }
  if (role === 1 && !actief && !besloten) bits |= 32
  return bits
}
export const geldigeRang = n => Number.isInteger(n) && n >= 0 && n <= 14 && (!wasm || Boolean(wasm.group_rank_valid(n)))
export function geldigeRolWijziging(actor, target, gewenst, zelf, gereed = true) {
  const a = rolCode(actor), t = rolCode(target), d = rolCode(gewenst)
  return wasm ? Boolean(wasm.group_role_valid(a, t, d, +zelf, +gereed)) : gereed && a === 1 && [2,3].includes(t) && [2,3].includes(d) && !zelf
}
export const bloedStatus = () => ({ versie: wasm ? '0.0.30' : null })
