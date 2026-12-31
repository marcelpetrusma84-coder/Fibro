// test-reservekopie.mjs (30 dec 2026): de reservekopie (reservekopie.js, sql/reservekopie.sql): wat gaat mee, versleuteling, de bak
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { REPO } from '../tools/appbestanden.mjs'
import { WIDGETS, telHome } from '../../homekopie.js'
import { zetMerkje, laatVolgen, haalMerkjeWeg } from '../../tweedetoestel.js'
const doos = new Map()
globalThis.localStorage = { getItem: k => doos.get(k) ?? null, setItem: (k, v) => doos.set(k, String(v)), removeItem: k => doos.delete(k), key: i => [...doos.keys()][i] ?? null, get length() { return doos.size } }
const K = await import(path.join(REPO, 'reservekopie.js'))
const UID = 'aaaaaaaa-0000-4000-8000-000000000001'
const groep = k => K.GROEPEN.find(g => g.ls && g.ls(k, UID))?.id
for (const [k, g] of Object.entries({ ['fibro_geomon_' + UID]: 'geomon', fibro_sprongbot_eigen: 'levels', fibro_rg_eigen: 'levels', 'fibro_studio_levels_sprongbot': 'levels', fibro_sudoku_potje: 'voortgang', fibro_hexgl_garage: 'voortgang', fibro_parity_sterren: 'voortgang', fibro_duelyst_decks: 'voortgang' })) assert.equal(groep(k), g, k)
for (const k of ['fibro_privkey_' + UID, 'sb-x-auth-token', 'fibro_appslot', 'fibro_geomon_bbbbbbbb-0000-4000-8000-000000000001', 'fibro_chatlog_x', 'fibro_reservekopie_' + UID]) assert.equal(groep(k), undefined, k + ' gaat niet mee')
// ── Je Home (31 dec 2026, homekopie.js): indeling, widgets met tekst, naam en bio; geen foto's, geen weerstation, niets van een ander ──
const ANDER = 'bbbbbbbb-0000-4000-8000-000000000001'
for (const k of ['fibro_widgets_profiel_' + UID, 'fibro_widgets_home_' + UID, 'fibro_profiel_' + UID, 'quote_' + UID, 'mix_' + UID, 'pfoto_2x2_titel_' + UID, 'fibro_blokstijl', 'fibro_lettertype']) assert.equal(groep(k), 'home', k)
for (const k of ['fibro_weer_' + UID, 'fibro_profielcache_' + UID, 'fibro_tweede_toestel_' + UID, 'quote_' + ANDER, 'fibro_profiel_' + ANDER, 'vriend_' + UID + '_quote', 'vriend_quote_' + UID, 'pfoto_2x2_1_' + UID, 'fibro_opdekast_' + UID, 'quote_']) assert.equal(groep(k), undefined, k + ' gaat niet mee')
const klein = /const KLEIN_WIDGETS = (\[[^\]]*\])/.exec(readFileSync(path.join(REPO, 'sync.js'), 'utf8'))[1]
assert.deepEqual([...WIDGETS].sort(), JSON.parse(klein.replace(/'/g, '"')).sort(), 'elke tekstwidget uit sync.js zit ook in de reservekopie')
const LAY = 'fibro_widgets_profiel_' + UID, HOME = '[{"id":"quote","aan":true},{"id":"mood","aan":false}]'
assert.equal(telHome({ [LAY]: HOME }), 1); assert.equal(telHome({ [LAY]: 'kapot', ['quote_' + UID]: 'x' }), 0)
const nuH = 1e12, dagH = 25 * 3600000
assert.ok(!K.magHome({ aan: true }, nuH), 'wie al een kopie had: eerst het kaartje'); assert.ok(!K.magHome({ homeGezien: nuH - 1000 }, nuH)); assert.ok(K.magHome({ homeGezien: nuH - dagH }, nuH))
assert.ok(K.magHome({ home: true }, nuH)); assert.ok(!K.magHome({ home: false, homeGezien: 1 }, nuH))
globalThis.indexedDB = { databases: async () => [] }
doos.set(LAY, HOME); doos.set('quote_' + UID, 'hoi')
assert.deepEqual((await K.verzamel(UID)).telling, { home: 1 }); assert.deepEqual((await K.verzamel(UID, localStorage, { home: false })).telling, {})
laatVolgen(localStorage, UID); assert.deepEqual((await K.verzamel(UID)).telling, {}, 'een toestel dat meekijkt, bewaart je Home niet'); haalMerkjeWeg(localStorage, UID)
doos.delete(LAY); zetMerkje(localStorage, UID); assert.deepEqual((await K.verzamel(UID)).telling, {}); haalMerkjeWeg(localStorage, UID)
// terugzetten van alleen je Home: de rest van dit toestel blijft zoals het was
doos.set('fibro_sudoku_potje', 'pc'); doos.set('radio_' + UID, 'oud')
await K.zetTerug(UID, { tijd: 1, telling: {}, delen: { home: { [LAY]: HOME, ['quote_' + UID]: 'terug', ['quote_' + ANDER]: 'fout' }, voortgang: { fibro_sudoku_potje: 'telefoon' } } }, { alleen: ['home'] })
assert.equal(doos.get('quote_' + UID), 'terug'); assert.equal(doos.get('fibro_sudoku_potje'), 'pc'); assert.ok(!doos.has('radio_' + UID)); assert.ok(!doos.has('quote_' + ANDER), 'alleen je eigen sleutels')
doos.clear()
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
