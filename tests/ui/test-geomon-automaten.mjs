// test-geomon-automaten.mjs (1 dec 2026): Geomon fase 4 - munten, de tas en de automaten.
//   - winkels lezen (tests/fixtures/geomon-mini-winkels.json, gemaakt door tests/gen/geomon_gebieden.py) en de dichtstbijzijnde
//     binnen 40 m vinden; verder weg = geen automaat
//   - kopen (te duur, tas vol), gebruiken (alleen vrij, nooit boven 100), munten verdienen; oude opslag krijgt startmunten
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'

const W = await import(new URL('../../geomonwinkels.js', import.meta.url))
const G = await import(new URL('../../geomon.js', import.meta.url))

// ---- winkels ----
const json = JSON.parse(readFileSync(new URL('../fixtures/geomon-mini-winkels.json', import.meta.url), 'utf8'))
const w = W.leesWinkels(json)
assert.deepEqual(w.supermarkt, [[52.015, 5.006]])
assert.equal(w.drogist.length, 1)
const M = 1 / 111194.9
{ const d = W.dichtbij(w, 52.015 + 20 * M, 5.006); assert.equal(d.soort, 'supermarkt'); assert.equal(d.afstand, 20); assert.equal(d.sleutel, 'supermarkt:52.01500,5.00600') }
assert.equal(W.dichtbij(w, 52.015 + 55 * M, 5.006), null, '55 m: te ver')
assert.equal(W.dichtbij(w, 52.015 + 55 * M, 5.006, 60)?.soort, 'supermarkt', 'met 60 m (je stond er al): nog wel')
assert.equal(W.dichtbij(w, w.drogist[0][0], w.drogist[0][1])?.soort, 'drogist')
assert.equal(W.dichtbij(null, 52, 5), null); assert.equal(W.dichtbij(w, NaN, 5), null)
assert.deepEqual(W.leesWinkels({ supermarkt: [[1, 2], 'x', [NaN, 1]] }).supermarkt, [[0.00001, 0.00002]])
// de echte plekken van de Benelux: alle tegels samen (assets/geomon/kaart, gemaakt door de Action Geomon-gebieden)
const KMAP = new URL('../../assets/geomon/kaart/', import.meta.url)
if (existsSync(new URL('index.json', KMAP))) {
  const alles = {}
  for (const f of readdirSync(KMAP).filter(f => /^\d+_\d+\.json$/.test(f))) {
    const d = JSON.parse(readFileSync(new URL(f, KMAP), 'utf8'))
    for (const [k, v] of Object.entries(d)) if (Array.isArray(v)) (alles[k] ||= []).push(...v)
  }
  const echt = W.leesWinkels({ schaal: 1e5, ...alles })
  assert.ok(echt.supermarkt.length > 1000 && echt.drogist.length > 500, 'de echte lijst van de Benelux')
  assert.ok(echt.tankstation.length > 1000 && echt.restaurant.length > 5000 && echt.winkelcentrum.length > 50, 'ook tankstations, restaurants en winkelcentra')
  const t0 = performance.now(); for (let i = 0; i < 100; i++) W.dichtbij(echt, 52.37 + i * 1e-4, 4.89)
  assert.ok(performance.now() - t0 < 500, 'snel genoeg om bij elke GPS-meting te kijken (zelfs met alles tegelijk)')
}
const stil = console.warn; console.warn = () => {}
assert.equal(await W.laadWinkels({ opnieuw: true, ophalen: async () => ({ ok: false, status: 404 }) }), null)
console.warn = stil
assert.equal((await W.laadWinkels({ opnieuw: true, ophalen: async () => ({ ok: true, json: async () => json }) })).supermarkt.length, 1)

// ---- items ----
assert.deepEqual(G.itemsVan('supermarkt'), ['appel', 'koekje', 'visje', 'groentebak'])
assert.deepEqual(G.itemsVan('drogist'), ['pleister', 'opknapper', 'vitamine', 'verzorgborstel'])
for (const [id, it] of Object.entries(G.ITEMS)) {
  assert.ok((it.prijs > 0 || it.zeldzaam || it.vlees || it.geplukt || it.koffer || it.soort === 'ei') && it.naam && it.naamEn && it.icoon, id)   // 4 dec 2026: uit een kist hoeft geen prijs; 5 dec: geplukte kruiden ook niet
  for (const k of Object.keys(it.doet)) assert.ok(['leven', 'buik', 'blij', 'schoon'].includes(k), id + ': ' + k)
}

// ---- 5 dec 2026: geneeskrachtige kruiden: geplukt, in geen automaat of kist, en ze vullen de levensbalk aan ----
assert.equal(G.ITEMS.kruiden.doet.leven, 40)
for (const a of Object.keys(G.AUTOMATEN)) assert.ok(!G.itemsVan(a).includes('kruiden'), 'niet in de automaat ' + a)
{
  let k = G.kiesEerste(G.legeStand(), 'haan', 1000)
  k = { ...k, vrij: true, geomon: k.geomon.map(g => ({ ...g, leven: 30 })) }
  k = G.stopInTas(k, 'kruiden').st
  assert.equal(k.tas.kruiden, 1)
  const r = G.gebruik(k, 'kruiden', 1000)
  assert.ok(r.gelukt); assert.equal(r.st.geomon[0].leven, 70); assert.ok(!r.st.tas.kruiden)
}

// ---- kopen en gebruiken ----
const T0 = Date.UTC(2026, 11, 1, 12)
let st = G.kiesEerste(G.legeStand(), 'kikker', T0)
assert.equal(st.munten, 10); assert.deepEqual(st.tas, { appel: 3 })
let r = G.koop(st, 'opknapper'); assert.equal(r.gelukt, true); st = r.st
assert.equal(st.munten, 2); assert.equal(st.tas.opknapper, 1)
r = G.koop(st, 'koekje'); assert.equal(r.gelukt, false); assert.equal(r.reden, 'te-duur'); assert.equal(r.st, st)
assert.equal(G.koop(st, 'taart').reden, 'onbekend')
assert.equal(G.koop({ ...st, munten: 99, tas: { appel: 99 } }, 'appel').reden, 'vol')
// gebruiken: alleen vrij
assert.equal(G.gebruik(st, 'opknapper', T0).gelukt, false)
st = G.zetVrij(st, true, T0)
st = G.naGevecht(st, st.actief, { leven: 10 }, T0).st
r = G.gebruik(st, 'opknapper', T0); assert.equal(r.gelukt, true); st = r.st
assert.equal(G.actieve(st).leven, 70); assert.equal(st.tas.opknapper, undefined, 'op = weg uit de tas')
assert.equal(G.gebruik(st, 'opknapper', T0).gelukt, false, 'niet meer in je tas')
r = G.gebruik(st, 'appel', T0); st = r.st
assert.equal(G.actieve(st).buik, 100, 'nooit boven 100'); assert.equal(st.tas.appel, 2)
// munten verdienen
assert.equal(G.verdien(st, 5).munten, 7); assert.equal(G.verdien(st, -5).munten, 2); assert.equal(G.verdien({ ...st, munten: 9998 }, 5).munten, 9999)
assert.equal(G.MUNTEN.winnen(1), 3); assert.equal(G.MUNTEN.winnen(9), 6)
// opslag: munten en tas blijven; rommel wordt weggelaten; oude opslag krijgt het begin
const terug = G.leesStand(JSON.stringify({ ...st, tas: { appel: 2, taart: 5, pleister: -1, visje: 3.7 } }), T0)
assert.equal(terug.munten, 2); assert.deepEqual(terug.tas, { appel: 2, visje: 3 })
const oud = G.leesStand({ geomon: [{ id: 'o', soort: 'haan' }] }, T0)
assert.equal(oud.munten, 10); assert.deepEqual(oud.tas, { appel: 3 })
assert.equal(G.leesStand({ munten: -40 }, T0).munten, 0)
// ---- v8/v3 (2 dec 2026): zes automaten ----
// nieuwe plekken uit OpenStreetMap
assert.deepEqual(w.tankstation, [[52.012, 5.004]]); assert.equal(w.restaurant.length, 2); assert.equal(w.winkelcentrum.length, 1)
assert.equal(W.dichtbij(w, 52.012, 5.004).soort, 'tankstation')
assert.equal(W.dichtbij(w, 52.0125, 5.009).soort, 'restaurant')
assert.equal(W.dichtbij(w, w.winkelcentrum[0][0], w.winkelcentrum[0][1]).soort, 'winkelcentrum')
assert.deepEqual(W.leesWinkels({ supermarkt: [[1, 2]] }).tankstation, [], 'een oude lijst zonder tankstations werkt nog')
// welke automaat waar
assert.equal(G.automaatBij('supermarkt'), 'eten'); assert.equal(G.automaatBij('drogist'), 'zorg')
assert.equal(G.automaatBij('bos'), null); assert.equal(G.automaatBij('roestig'), 'roestig')
const bij = ['tankstation', 'restaurant', 'winkelcentrum'].flatMap(p => Array.from({ length: 40 }, (_, i) => G.automaatBij(p, p + ':' + i)))
assert.ok(bij.every(a => a === 'gewoon' || a === 'snack') && bij.includes('gewoon') && bij.includes('snack'), 'gewoon of snack, allebei komen voor')
assert.equal(G.automaatBij('restaurant', 'x:1'), G.automaatBij('restaurant', 'x:1'), 'op dezelfde plek altijd dezelfde')
// wat erin zit
for (const a of Object.keys(G.AUTOMATEN)) {
  assert.equal(G.AUTOMATEN[a].items.length, 4, a + ': 4 vakjes')
  for (const id of G.AUTOMATEN[a].items) assert.ok(G.ITEMS[id], a + ': ' + id + ' bestaat')
}
assert.ok(G.itemsVan('gewoon').some(G.isEten) && G.itemsVan('gewoon').some(id => !G.isEten(id)), 'gewoon: eten en zorg door elkaar')
assert.ok(G.itemsVan('snack').every(G.isEten) && G.itemsVan('snack').includes('snoepje'), 'snack: snoep')
assert.ok(G.itemsVan('begroeid').includes('bessen') && G.itemsVan('begroeid').every(G.isEten), 'begroeid: natuurvoer')
for (const id of ['snoepje', 'donut', 'limonade', 'bessen', 'noten']) assert.ok(G.isEten(id) && G.ITEMS[id].naamEn, id)
// roestig: 1 munt goedkoper (nooit gratis), en soms zit hij vast
assert.equal(G.prijsIn('visje', 'roestig'), 3); assert.equal(G.prijsIn('snoepje', 'roestig'), 1); assert.equal(G.prijsIn('visje', 'gewoon'), 4)
let k = G.koop({ munten: 10, tas: {} }, 'visje', { automaat: 'roestig', rnd: () => 0.9 })
assert.ok(k.gelukt); assert.equal(k.st.munten, 7); assert.deepEqual(k.st.tas, { visje: 1 })
k = G.koop({ munten: 10, tas: {} }, 'visje', { automaat: 'roestig', rnd: () => 0.1 })
assert.equal(k.gelukt, false); assert.equal(k.reden, 'vast'); assert.equal(k.st.munten, 7); assert.deepEqual(k.st.tas, {})
k = G.koop({ munten: 10, tas: {} }, 'visje', { automaat: 'gewoon', rnd: () => 0 })
assert.ok(k.gelukt, 'alleen de roestige zit wel eens vast'); assert.equal(k.st.munten, 6)
assert.equal(G.koop({ munten: 10, tas: {} }, 'opknapper', { automaat: 'snack' }).reden, 'onbekend', 'wat er niet in zit kun je niet kopen')
assert.equal(G.koop({ munten: 2, tas: {} }, 'visje', { automaat: 'roestig', rnd: () => 0 }).reden, 'te-duur', 'te duur gaat voor vast')
// automaten die zomaar ergens staan: ongeveer 1 per km², op een vaste plek; begroeid in het bos, roestig in de stad
const plekken = new Map()
for (let a = 52; a < 52.045; a += 0.0003) for (let o = 5; o < 5.073; o += 0.0004) {
  const z = W.wildeAutomaat(a, o, () => 'bos'); if (z) plekken.set(z.sleutel, z)
}
assert.ok(plekken.size >= 10 && plekken.size <= 40, 'ongeveer 1 per km² (' + plekken.size + ' op 25 km²)')
const een = [...plekken.values()][0]
assert.equal(een.soort, 'begroeid'); assert.ok(een.afstand <= W.WILD_BINNEN)
assert.equal(W.wildeAutomaat(een.lat, een.lon, () => 'stad').soort, 'roestig')
assert.equal(W.wildeAutomaat(een.lat, een.lon, () => 'water'), null, 'in het water of op het platteland staat er geen')
assert.equal(W.wildeAutomaat(een.lat, een.lon, () => 'platteland'), null)
assert.equal(W.wildeAutomaat(een.lat, een.lon, () => 'bos').sleutel, een.sleutel, 'altijd op dezelfde plek')
assert.equal(W.wildeAutomaat(een.lat + 80 * M, een.lon, () => 'bos'), null, '80 m: te ver')
assert.equal(W.wildeAutomaat(een.lat + 80 * M, een.lon, () => 'bos', 300).sleutel, een.sleutel, 'maar wel "in de buurt"')
// het gebied wordt op de plek van de automaat bekeken, niet waar jij staat
assert.equal(W.wildeAutomaat(een.lat, een.lon, (la, lo) => (la === een.lat && lo === een.lon ? 'bos' : 'stad')).soort, 'begroeid')
assert.equal(W.wildeAutomaat(52, 5, null), null); assert.equal(W.wildeAutomaat(NaN, 5, () => 'bos'), null)

// 3 dec 2026: veilig. Een onveilige plek (drukke weg, spoor, water, industrie) wordt overgeslagen: een andere plek in het
// vakje, of geen automaat. Zonder veiligOp alles zoals vroeger.
const nooit = () => false, altijd = () => true
assert.equal(W.wildeAutomaat(een.lat, een.lon, () => 'bos', W.WILD_BINNEN, altijd).sleutel, een.sleutel, 'veilig: dezelfde plek als vroeger')
assert.equal(W.wildeAutomaat(een.lat, een.lon, () => 'bos', W.WILD_BINNEN, nooit), null, 'overal onveilig: geen automaat')
const behalveEen = (la, lo) => !(la === een.lat && lo === een.lon)
const ander = W.wildeAutomaat(een.lat, een.lon, () => 'bos', 2000, behalveEen)
assert.ok(ander && ander.sleutel !== een.sleutel && ander.sleutel.startsWith(een.sleutel + ':'), 'de gewone plek onveilig: een andere plek in hetzelfde vakje (' + ander?.sleutel + ')')
assert.equal(W.wildeAutomaat(ander.lat, ander.lon, () => 'bos', W.WILD_BINNEN, behalveEen).sleutel, ander.sleutel, 'en die andere plek ligt ook altijd vast')
// de andere plek ligt in hetzelfde vakje van 1 km
const [vi, vj] = een.sleutel.slice(5).split(',').map(Number)
const p1 = W.wildePlek(vi, vj, 1)
assert.ok(Math.floor(p1.lat / (W.WILD_CEL / 111320)) === vi, 'poging 1 ligt in hetzelfde vakje')
// in het water is de gewone plek: dan (net als vroeger) geen automaat, ook al zou een andere plek wel kunnen
assert.equal(W.wildeVanVakje(vi, vj, (la, lo) => (la === een.lat && lo === een.lon ? 'water' : 'bos'), altijd), null, 'gewone plek in het water: niets (niet meer automaten dan vroeger)')

console.log('test-geomon-automaten: winkels, kopen, gebruiken en munten kloppen')
