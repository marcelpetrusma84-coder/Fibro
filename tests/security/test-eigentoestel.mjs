// test-eigentoestel.mjs (31 dec 2026): de regels van 💻 je eigen pc (eigenregels.js, koppelregels.js, sql/apparaat-koppelen.sql)
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { REPO } from '../tools/appbestanden.mjs'
const E = await import(path.join(REPO, 'eigenregels.js')), R = await import(path.join(REPO, 'koppelregels.js'))
const UID = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'bbbbbbbb-0000-4000-8000-000000000001', ID = 'cccccccc-0000-4000-8000-000000000001'
const maak = o => { const m = new Map(Object.entries(o || {})); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size } } }

// De lijst op je telefoon; het geheim gaat nooit mee naar een ander apparaat
const ls = maak(), band = E.maakBand(); assert.equal(E.heeftToestellen(ls), false)
E.bewaarToestel(ls, UID, ID, { naam: 'pc', band }); E.bewaarToestel(ls, UID, 'x', { naam: 'oud', band }); assert.ok(E.heeftToestellen(ls)); assert.equal(E.leesToestellen(ls, UID)[ID].band, band)
E.ruimToestellenOp(ls, UID, [ID]); assert.deepEqual(Object.keys(E.leesToestellen(ls, UID)), [ID]); E.haalToestelWeg(ls, UID, ID); assert.equal(E.heeftToestellen(ls), false)
assert.deepEqual(E.leesToestellen(maak({ ['fibro_eigen_toestellen_' + UID]: 'kapot' }), UID), {})
for (const k of ['fibro_eigen_toestellen_' + UID, 'fibro_gekoppeld', 'fibro_tweede_toestel_' + UID, 'fibro_geomon_' + UID]) assert.ok(!R.magMeeLs(k, UID), k)
assert.ok(!R.magMeeDb('eigentoestel_' + UID, UID))
const vlag = o => maak({ fibro_gekoppeld: JSON.stringify({ id: ID, uid: UID, ...o }) })
assert.ok(R.isEigen(vlag({ blijvend: true, band }))); assert.ok(R.isGeleend(vlag({ blijvend: true, band }))); for (const o of [{}, { blijvend: true }, { band }]) assert.ok(!R.isEigen(vlag(o)))

// Seintjes: alleen met dezelfde band en voor hetzelfde apparaat
const t = await E.dicht(band, ID, { s: 'hoi', sdp: 'geheim adres' }); assert.ok(!Buffer.from(t, 'base64').includes('geheim'))
assert.equal((await E.open(band, ID, t)).s, 'hoi'); assert.equal(await E.open(E.maakBand(), ID, t), null); assert.equal(await E.open(band, 'x', t), null); assert.equal(await E.open(band, ID, 'rommel'), null); assert.equal(await E.open(band, ID, undefined), null)
// De lijn: allebei dezelfde sleutels, elke keer andere, en een ander geheim kan niets lezen
const een = async (s, r) => { const uit = [], f = [], d = []; await R.maakZender(b => { d.push(b) }, s).item('ls', 'a', 'hallo'); const o = R.maakOntvanger(r, () => {}, (x, n, w) => uit.push(w), e => f.push(e)); d.forEach(o); await new Promise(k => setTimeout(k, 40)); return uit }
const n1 = E.willekeurig(), n2 = E.willekeurig(), s1 = await E.lijnSleutels(band, ID, n1, n2), s2 = await E.lijnSleutels(band, ID, n1, n2)
assert.deepEqual(await een(s1.heen, s2.heen), ['hallo'])
for (const x of [s2.terug, (await E.lijnSleutels(band, ID, n1, E.willekeurig())).heen, (await E.lijnSleutels(E.maakBand(), ID, n1, n2)).heen]) assert.deepEqual(await een(s1.heen, x), [])

// Het kenmerk: hetzelfde blijft hetzelfde (ook na versturen), elke verandering valt op
const groot = v => { const g = new Uint8Array(200000); for (let i = 0; i < g.length; i++) g[i] = i * v; return g }
const foto = (v, type = 'image/webp') => ({ id: 'x', data: new Blob([groot(v)], { type }), naam: 'é' })
const k1 = await E.vinger(foto(3)); assert.equal(k1.length, 16); assert.equal(await E.vinger({ naam: 'é', leeg: undefined, data: foto(3).data, id: 'x' }), k1)
assert.equal(await E.vinger(R.pakUit(await R.pakIn(foto(3)))), k1, 'na het vervoer hetzelfde kenmerk')
for (const x of [foto(5), foto(3, 'image/png'), { ...foto(3), naam: 'e' }, { ...foto(3), data: groot(3).slice(1) }]) assert.notEqual(await E.vinger(x), k1)
assert.notEqual(await E.vinger('a'.repeat(9000)), await E.vinger('a'.repeat(9001))); assert.notEqual(await E.vinger('1'), await E.vinger(1)); assert.equal(await E.vinger(groot(3).buffer), await E.vinger(groot(3)))

// Wat halen, wat weg: je telefoon is de baas, maar alleen over wat hij veranderde
const S = 'l:fibro_privkey_' + UID, q = 'l:quote_' + UID, f1 = 'd:foto_1_' + UID, f2 = 'd:foto_2_' + UID, chat = 'l:fibro_chatlog_' + UID + '_' + B
const mijn = { [S]: 's', [q]: 'a', [f1]: '1', [f2]: '2', 'l:fibro_sudoku_potje': 'p', [chat]: 'c' }
assert.deepEqual(E.verschil({ lijst: { ...mijn }, mijn, uid: UID }), { geef: [], weg: [] })
const d = E.verschil({ lijst: { [S]: 's', [q]: 'b', [f1]: '1', [chat]: 'd', ['l:radio_' + UID]: 'r', ['l:fibro_geomon_' + UID]: 'g', 'l:sb-token': 'x', ['l:quote_' + B]: 'z', 'l:fibro_lettertype': 'L' }, mijn, uid: UID, blijft: ['fibro_lettertype'], heeft: () => true })
assert.deepEqual(d.geef, [q, 'l:radio_' + UID], 'nieuw en veranderd; geen Geomon, inlogpas, een ander, of wat hier al van een ander stond; je gesprekken haalt de pc zelf op')
assert.deepEqual(d.weg.sort(), [f2, 'l:fibro_sudoku_potje'].sort())
assert.deepEqual(E.verschil({ lijst: { [S]: 's', [chat]: 'd' }, mijn: {}, uid: UID }).geef, [S, chat], 'een gesprek dat hier nog niet is, komt wel mee')
assert.ok(!E.verschil({ lijst: { [S]: 's', [q]: 'a' }, mijn, uid: UID }).weg.some(k => k.startsWith('d:')), "je telefoon heeft opeens geen foto's meer: niets weggooien")
for (const l of [null, {}, { [q]: 'a' }]) assert.throws(() => E.verschil({ lijst: l, mijn, uid: UID }), /lijst/, 'zonder je sleutel klopt de lijst niet')

// Dezelfde wifi: hetzelfde adres van buiten. Anders alleen adressen binnen huis, en nooit via de tussenserver.
const sdp = (ip, extra = '') => 'v=0\r\na=candidate:1 1 udp 2122 abc.local 5000 typ host generation 0\r\na=candidate:2 1 udp 1686 ' + ip + ' 6000 typ srflx raddr 0.0.0.0 rport 0\r\na=candidate:3 1 udp 41 9.9.9.9 7000 typ relay raddr 0.0.0.0 rport 0\r\na=end-of-candidates\r\na=mid:0\r\n' + extra
assert.ok(E.zelfdeNet(sdp('80.1.1.1'), sdp('80.1.1.1'))); assert.ok(!E.zelfdeNet(sdp('80.1.1.1'), sdp('31.2.2.2'))); assert.ok(!E.zelfdeNet('', ''))
assert.equal(E.bruikbaar(sdp('80.1.1.1'), true).length, 2); assert.equal(E.bruikbaar(sdp('80.1.1.1'), false).length, 1); assert.match(E.bruikbaar(sdp('x'), false)[0], /^candidate:.* typ host/)
assert.ok(!/candidate/.test(E.zonderKandidaten(sdp('80.1.1.1')))); assert.match(E.zonderKandidaten(sdp('80.1.1.1')), /a=mid:0/)

// De server: alleen jouw kanaal, 'uitgelogd' is iets anders dan 'weg', en de oude app kan blijven koppelen
const sql = readFileSync(path.join(REPO, 'sql/apparaat-koppelen.sql'), 'utf8')
assert.match(sql, /p_blijvend boolean default false/); assert.match(sql, /drop function if exists public\.koppel_akkoord\(uuid, text\);/)
assert.equal(sql.match(/extension = 'broadcast' and \(select realtime\.topic\(\)\) = 'toestellen-' \|\| \(select auth\.uid\(\)\)::text/g).length, 2)
assert.match(sql, /not g\.blijvend and not exists/); assert.ok(!/turn:/.test(readFileSync(path.join(REPO, 'eigentoestel.js'), 'utf8')))
console.log('test-eigentoestel: geheim, kenmerken, verschil, wifi en serverregels kloppen')
