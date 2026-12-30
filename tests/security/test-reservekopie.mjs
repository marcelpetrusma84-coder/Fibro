// test-reservekopie.mjs (30 dec 2026): de reservekopie (reservekopie.js, sql/reservekopie.sql): wat gaat mee, versleuteling, de bak
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { REPO } from '../tools/appbestanden.mjs'
const doos = new Map()
globalThis.localStorage = { getItem: k => doos.get(k) ?? null, setItem: (k, v) => doos.set(k, String(v)), removeItem: k => doos.delete(k), key: i => [...doos.keys()][i] ?? null, get length() { return doos.size } }
const K = await import(path.join(REPO, 'reservekopie.js'))
const UID = 'aaaaaaaa-0000-4000-8000-000000000001'
const groep = k => K.GROEPEN.find(g => g.ls && g.ls(k, UID))?.id
for (const [k, g] of Object.entries({ ['fibro_geomon_' + UID]: 'geomon', fibro_sprongbot_eigen: 'levels', fibro_rg_eigen: 'levels', 'fibro_studio_levels_sprongbot': 'levels', fibro_sudoku_potje: 'voortgang', fibro_hexgl_garage: 'voortgang', fibro_parity_sterren: 'voortgang', fibro_duelyst_decks: 'voortgang' })) assert.equal(groep(k), g, k)
for (const k of ['fibro_privkey_' + UID, 'sb-x-auth-token', 'fibro_appslot', 'fibro_geomon_bbbbbbbb-0000-4000-8000-000000000001', 'fibro_chatlog_x', 'fibro_reservekopie_' + UID]) assert.equal(groep(k), undefined, k + ' gaat niet mee')
await assert.rejects(K.pakIn(UID, {}), /geen-sleutel/)
doos.set('fibro_privkey_' + UID, 'SLEUTEL')
const x = { v: 1, tijd: 1, telling: { geomon: 1 }, delen: { geomon: { a: 'Pietje 🥚' } } }, b = await K.pakIn(UID, x)
assert.deepEqual(await K.pakUit(UID, b), x); assert.ok(!Buffer.from(b).includes('Pietje'))
const kapot = b.slice(); kapot[20] ^= 1; await assert.rejects(K.pakUit(UID, kapot), /andere-sleutel/)
doos.set('fibro_privkey_' + UID, 'ANDERS'); await assert.rejects(K.pakUit(UID, b), /andere-sleutel/)
assert.deepEqual(K.verdwenen({ geomon: 3, voortgang: 2, citera: 1 }, { citera: 1 }), ['geomon'])
const sql = readFileSync(path.join(REPO, 'sql/reservekopie.sql'), 'utf8')
assert.equal((sql.match(/create policy/g) || []).length, 4); assert.ok(!/to (anon|public)\b/.test(sql)); assert.match(sql, /'reservekopie', false, 524288/)
assert.equal(K.MAX_BYTES, 524288)
const uur = 3600000, nu = 1e12
assert.ok(!K.magVanzelf({}, nu), 'zonder uitleg gaat er niets weg'); assert.ok(!K.magVanzelf({ gezien: nu - uur }, nu)); assert.ok(K.magVanzelf({ gezien: nu - 25 * uur }, nu))
assert.ok(!K.magVanzelf({ aan: false, gezien: 1 }, nu)); assert.ok(K.magVanzelf({ aan: true }, nu))
assert.match(sql, /grant execute on function public\.reservekopie_oud\(\) to service_role;/)
const acc = readFileSync(path.join(REPO, 'account.js'), 'utf8')
assert.ok(acc.indexOf("from('reservekopie').remove") > 0 && acc.indexOf("from('reservekopie').remove") < acc.indexOf("rpc('verwijder_mijn_account'"), 'account verwijderen: eerst de kopieën')
console.log('test-reservekopie: inhoud, versleuteling en opslagregels kloppen')
