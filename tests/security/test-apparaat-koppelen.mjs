// test-apparaat-koppelen.mjs (30 dec 2026): de regels van 🔗 Apparaat koppelen (koppelregels.js, sql/apparaat-koppelen.sql)
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { REPO } from '../tools/appbestanden.mjs'
const R = await import(path.join(REPO, 'koppelregels.js'))
const UID = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'bbbbbbbb-0000-4000-8000-000000000001'

// De code: QR en getypt passen allebei alleen bij de echte sleutel
const pc = await R.maakPaar(), tel = await R.maakPaar(), dief = await R.maakPaar()
const v = await R.vingerafdruk(pc.publiek)
for (const c of [R.leesCode(R.qrTekst('ABCDEFGH', v.heel)), R.leesCode(R.typCode('ABCDEFGH', v.kort).toLowerCase())]) {
  assert.equal(c.kort, 'ABCDEFGH'); assert.equal(await R.pastBij(c, pc.publiek), true)
  assert.equal(await R.pastBij(c, dief.publiek), false, 'een andere sleutel ertussen valt op')
}
for (const x of ['', 'https://stekky.online', 'ABCD', 'stekky-koppel:1:ABCDEFGH:kort', null]) assert.equal(R.leesCode(x), null)

// Wat er mee gaat
for (const k of ['fibro_privkey_' + UID, 'fibro_thema_' + UID, 'vriend_cache_' + B, 'fibro_lettertype']) assert.ok(R.magMeeLs(k, UID), k)
for (const k of ['sb-x-auth-token', 'fibro_geomon_' + UID, 'fibro_appslot', 'fibro_turn_pasje', 'fibro_gekoppeld', 'fibro_privkey_' + B, 'iets_anders']) assert.ok(!R.magMeeLs(k, UID), k)
assert.ok(R.magMeeDb('foto_' + UID, UID) && R.magMeeDb('vriend_avatar_' + B, UID) && !R.magMeeDb('foto_' + B, UID))

// Het vervoer: heen en weer gelijk; geknoei, een andere volgorde of een andere sleutel = stoppen
const sT = await R.maakSleutels(tel.prive, pc.publiek, 'id'), sP = await R.maakSleutels(pc.prive, tel.publiek, 'id'), sD = await R.maakSleutels(dief.prive, tel.publiek, 'id')
const draden = []
const z = R.maakZender(b => { draden.push(b) }, sT.heen)
const waarde = { id: 'x', data: new Blob([new Uint8Array(40000).fill(7)], { type: 'audio/mpeg' }), bytes: new Uint8Array([1, 2, 3]).buffer, lijst: [1, { a: 'é🥚' }] }
await z.bericht({ s: 'begin' }); await z.item('db', 'x', waarde); await z.item('ls', 'leeg', '')
await assert.rejects(z.item('db', 'y', { m: new Map() }), /kan niet mee/)
const lees = async (sleutel, rij) => { const uit = [], f = []; const o = R.maakOntvanger(sleutel, b => uit.push(b), (s, n, w) => uit.push([s, n, w]), e => f.push(e)); rij.forEach(o); await new Promise(r => setTimeout(r, 80)); return { uit, f } }
const goed = await lees(sP.heen, draden)
assert.equal(goed.f.length, 0); assert.equal(goed.uit.length, 3)
const w = goed.uit[1][2]
assert.deepEqual(new Uint8Array(await w.data.arrayBuffer()), new Uint8Array(40000).fill(7)); assert.equal(w.data.type, 'audio/mpeg')
assert.deepEqual([...new Uint8Array(w.bytes)], [1, 2, 3]); assert.equal(w.lijst[1].a, 'é🥚'); assert.equal(goed.uit[2][2], '')
assert.equal((await lees(sD.heen, draden)).uit.length, 0, 'een ander kan niets lezen')
assert.equal((await lees(sP.terug, draden)).uit.length, 0, 'elke richting een eigen sleutel')
assert.equal((await lees(sP.heen, [draden[0], draden[2], draden[1]])).f.length, 1, 'verwisseld = stoppen')

// De server: het andere apparaat krijgt de cijfers nooit, en alleen de edge function mag ze controleren
const sql = readFileSync(path.join(REPO, 'sql/apparaat-koppelen.sql'), 'utf8')
const stand = sql.slice(sql.indexOf('function public.koppel_stand('), sql.indexOf('-- 2. De telefoon'))
assert.ok(!/v\.code\b(?!_tot)/.test(stand), 'koppel_stand geeft de cijfers niet')
assert.match(sql, /pogingen = pogingen \+ 1\s+where id = p_id and status = 'code' and code_tot > now\(\) and pogingen < 3/)
assert.match(sql, /grant execute on function public\.koppel_code\(uuid, text, text\), public\.koppel_vastleggen\(uuid, uuid\) to service_role;/)
console.log('test-apparaat-koppelen: code, vervoer en serverregels kloppen')
