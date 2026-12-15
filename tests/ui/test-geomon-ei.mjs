// test-geomon-ei.mjs (15 dec 2026, Marcel): het begin van Geomon met een geomon-ei.
// Geen geomon: een nest vlak bij je (geomonsignalen.js beginNest), het ei vang je (geomon.js vang 'ei'), het hoeft niet
// verzorgd te worden, en het komt uit als je ermee loopt (loopMetEieren; het eerste na 300 m, daarna 1 km; winnen = 50 m).
import assert from 'node:assert/strict'
import * as G from '../../geomon.js'
import * as SG from '../../geomonsignalen.js'
import * as V from '../../geomongevecht.js'

const T0 = Date.UTC(2026, 11, 15, 12), UUR = 3600000

// 1. het eerste ei: 300 m; geen soort in de Geopedia
let st = G.vang(G.legeStand(), 'ei', T0)
let ei = G.actieve(st)
assert.equal(ei.soort, 'ei'); assert.equal(ei.teLopen, G.EI_METERS.eerste); assert.equal(ei.eiTotaal, 300)
assert.equal(G.pediaVan(st).gevangen.size, 0, 'het ei telt niet als soort')
assert.ok(!G.SOORTEN.some(s => s.id === 'ei') && !G.GEWONE.some(s => s.id === 'ei'), 'niet in het wild')
assert.equal(G.soort('ei'), G.EI)

// 2. geen verzorging: na 3 dagen nog vol, niet moe, niet dood
const later = G.bijwerken(st, T0 + 72 * UUR)
const e2 = G.actieve(later)
assert.ok(e2 && e2.buik === 100 && e2.blij === 100 && e2.schoon === 100 && e2.moe === 0, 'een ei hoeft niet verzorgd te worden')
assert.equal(G.stemming(e2), 'gewoon')
assert.equal(G.bijwerken(st, T0 + 400 * UUR).geomon.length, 1, 'een ei kan niet overlijden')

// 3. lopen: eraf, en op 0 komt hij uit (een verrassing uit GEWONE)
let r = G.loopMetEieren(st, 200, () => 0)
assert.equal(G.actieve(r.st).teLopen, 100); assert.deepEqual(r.uitgekomen, [])
r = G.eiWint(r.st, ei.id, () => 0)
assert.equal(G.actieve(r.st).teLopen, 50, 'winnen met het ei: 50 m')
r = G.loopMetEieren(r.st, 100, () => 0.99)
const uit = G.actieve(r.st)
assert.equal(uit.soort, G.GEWONE.at(-1).id); assert.equal(uit.teLopen, undefined); assert.equal(uit.eiTotaal, undefined)
assert.deepEqual(r.uitgekomen, [{ id: ei.id, van: 'ei', naar: G.GEWONE.at(-1).id }])
assert.ok(G.pediaVan(r.st).gevangen.has(uit.soort), 'wat eruit kwam staat in de Geopedia')
assert.equal(uit.level, 1); assert.equal(uit.id, ei.id, 'dezelfde geomon (zelfde naam en level)')

// 4. een tweede ei (je hebt al een geomon): 1 km; alleen eieren in je team lopen mee
let st2 = G.vang(r.st, 'ei', T0 + 1000)
const ei2 = st2.geomon.at(-1)
assert.equal(ei2.teLopen, G.EI_METERS.nest)
assert.equal(G.loopMetEieren(st2, 100).st.geomon.at(-1).teLopen, 900)
assert.equal(G.loopMetEieren(st2, 0).st, st2, 'niet gelopen: niets')

// 5. opslaan en weer lezen: de meters blijven
const terug = G.leesStand(JSON.stringify(G.loopMetEieren(st, 120).st), T0)
assert.equal(terug.geomon[0].soort, 'ei'); assert.equal(terug.geomon[0].teLopen, 180); assert.equal(terug.geomon[0].eiTotaal, 300)
assert.equal(G.leesStand(JSON.stringify({ geomon: [{ id: 'x', soort: 'ei', teLopen: 99999 }] }), T0).geomon[0].teLopen, 1000, 'rommel wordt rechtgezet')

// 6. een ei kan vechten (eigen aanvallen, geen type)
assert.deepEqual(V.AANVALLEN_VAN.ei, ['rollen', 'wiebelen', 'eierschaal'])
assert.equal(V.TYPE_VAN.ei, undefined)
const gv = V.nieuwGevecht({ soort: 'ei', level: 1 }, { soort: 'haan', level: 1 })
assert.ok(gv.mijn.leven > 0)

// 7. het nest: alleen als je geen geomon hebt, vlak bij (45-70 m), niet in het water, en je moet er echt bij zijn (15 m)
const pos = { lat: 52.1, lon: 5.1 }
const wereld = (gebied = 'stad', veilig = true, klaar = true) => ({ klaar: () => klaar, gebied: () => gebied, veilig: () => veilig })
let rnd = (() => { let i = 0; return () => ((i++ * 0.37) % 1) })()
let b = SG.bijwerken({ lijst: [], teller: 0 }, pos, wereld(), rnd, T0, { eiNodig: true })
const nest = b.staat.lijst.find(s => s.beginEi)
assert.ok(nest && nest.soort === 'nest', 'een nest met je ei')
const m = SG.afstandTot(pos, nest)
assert.ok(m >= SG.EI_MIN - 1 && m <= SG.EI_MAX + 1, 'vlak bij: ' + m)
assert.equal(SG.raakAfstand(nest), SG.RAAK_GEOMON)
assert.equal(SG.hint(nest), 'Hier vlakbij ligt een nest met een geomon-ei!')
assert.equal(b.staat.lijst.filter(s => s.beginEi).length, 1)
b = SG.bijwerken(b.staat, pos, wereld(), rnd, T0 + 60000, { eiNodig: true })
assert.equal(b.staat.lijst.filter(s => s.beginEi).length, 1, 'niet steeds een nieuw nest')
assert.ok(!SG.bijwerken(b.staat, pos, wereld(), rnd, T0 + 60000).staat.lijst.some(s => s.beginEi), 'heb je een geomon: het nest is weg')
assert.ok(!SG.bijwerken({ lijst: [], teller: 0 }, pos, wereld(), rnd, T0).staat.lijst.some(s => s.beginEi), 'met een geomon: geen nest')
assert.equal(SG.beginNest(pos, wereld('water'), rnd, T0), null, 'niet in het water')
assert.ok(SG.beginNest(pos, wereld('onbekend', true, false), rnd, T0), 'nog geen kaart: toch een ei')
// erbij lopen: raak
const bij = SG.bijwerken(b.staat, { lat: nest.lat, lon: nest.lon }, wereld(), rnd, T0 + 120000, { eiNodig: true })
assert.ok(bij.raak?.beginEi, 'bij het nest: je vindt het ei')

console.log('test-geomon-ei: alles goed')
