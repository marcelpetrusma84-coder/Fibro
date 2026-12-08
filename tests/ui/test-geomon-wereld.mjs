// test-geomon-wereld.mjs (2 dec 2026, Marcel): de kaart van Geomon in tegels (geomonwereld.js).
//   - welke tegel bij een punt hoort, en wanneer de buren erbij komen (500 m van de rand; met Databesparing niet)
//   - een tegel wordt één keer opgehaald en daarna uit de kast gehaald (ook na het opnieuw openen van de app)
//   - index.json hoogstens één keer per dag; een nieuwe code = de tegel opnieuw, de oude uit de kast
//   - geen internet: de kast; zee/buitenland (niet in de index): niets ophalen
//   - het testkaartje (tests/fixtures/geomon-mini-kaart): gebied, winkels, kerkhof zoals de oude losse bestanden
//   - de echte tegels van de Benelux (assets/geomon/kaart): een tegel is klein; de wegen (4 dec 2026) ook, en Utrecht heeft straten
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
const W = await import(new URL('../../geomonwereld.js', import.meta.url))

const MAP = new URL('../fixtures/geomon-mini-kaart/', import.meta.url)
const INDEX = JSON.parse(readFileSync(new URL('index.json', MAP), 'utf8'))
const M = 1 / 111194.9

// ---- welke tegel ----
assert.equal(W.tegelVan(INDEX, 52.01, 5.01), '16_10')
assert.equal(W.tegelVan(INDEX, 49.0 + 0.0001, 2.0 + 0.0001), '0_0')
assert.deepEqual(W.tegelsBij(INDEX, 52.01, 5.06), ['16_10'], 'midden in een tegel: alleen die')
// rand van tegel 16_10: noord = 49 + 17 * 0.18 = 52.06, oost = 2 + 11 * 0.292 = 5.212
assert.deepEqual(W.tegelsBij(INDEX, 52.06 - 300 * M, 5.1).sort(), ['16_10', '17_10'], '300 m van de noordkant: de buur erbij')
assert.deepEqual(W.tegelsBij(INDEX, 52.06 - 300 * M, 5.212 - 0.003).sort(), ['16_10', '16_11', '17_10', '17_11'], 'in een hoek: vier')
assert.deepEqual(W.tegelsBij(INDEX, 52.06 - 700 * M, 5.1), ['16_10'], '700 m: nog niet')
assert.deepEqual(W.tegelsBij(INDEX, 52.06 - 300 * M, 5.1, 0), ['16_10'], 'Databesparing: alleen je eigen tegel')

// ---- een nagemaakte kast (Cache API) en internet ----
function nepKast() {
  const m = new Map()
  return {
    m,
    async match(u) { const r = m.get(u); return r ? new Response(r.body, { status: 200 }) : undefined },
    async put(u, r) { m.set(u, { body: await r.arrayBuffer() }) },
    async keys() { return [...m.keys()].map(url => ({ url: 'http://x/Fibro/' + url.replace(/^\.\//, '') })) },
    async delete(k) { for (const u of m.keys()) if ('http://x/Fibro/' + u.replace(/^\.\//, '') === k.url) m.delete(u); return true },
  }
}
function nepNet(bestanden, { kapot = false } = {}) {
  const log = []
  const ophalen = async adres => {
    log.push(adres.replace(W.MAP, '').replace(/^\.\/assets\/geomon\/kaart\//, ''))
    if (kapot) throw new TypeError('geen internet')
    const naam = adres.split('/').pop().split('?')[0]
    const b = bestanden[naam]
    return b ? new Response(b, { status: 200 }) : new Response('', { status: 404 })
  }
  return { ophalen, log }
}
const echteBestanden = Object.fromEntries(readdirSync(MAP).map(f => [f, readFileSync(new URL(f, MAP))]))
const opslag = () => { const d = {}; return { getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = String(v) } } }
const uitpakken = async b => gunzipSync(Buffer.from(b))
let klok = 1_000_000_000_000
const nu = () => klok

// ---- ophalen: één keer, daarna uit de kast ----
const kast = nepKast(), net = nepNet(echteBestanden), ops = opslag()
const w1 = W.maakWereld({ ophalen: net.ophalen, kast, uitpakken, nu, opslag: ops, zuinig: () => false })
assert.equal(w1.gebied(52.01, 5.01), 'onbekend', 'zolang de tegel er niet is')
assert.equal(w1.klaar(52.01, 5.01), false)
await w1.bij(52.01, 5.01)
// 3 dec 2026: veilige plekken voor wilde automaten (de lijst "onveilig" in de tegel; zie tests/fixtures/geomon-mini.osm)
assert.equal(w1.veilig(52.014, 5.008), false, 'op de drukke weg (primary) door de woonwijk: onveilig')
assert.equal(w1.veilig(52.014, 5.0088), false, 'vlak naast de drukke weg (straal 30 m): onveilig')
assert.equal(w1.veilig(52.012, 5.003), true, 'verder weg in de woonwijk: veilig')
assert.equal(w1.veilig(52.010, 5.002), true, 'een gewone woonstraat telt niet')
assert.equal(w1.veilig(52.0185, 5.02), false, 'spoor door het bos: onveilig')
assert.equal(w1.veilig(52.0095, 5.015), true, 'spoor in een tunnel telt niet')
assert.equal(w1.veilig(52.0097, 5.0275), false, 'kazerne: onveilig')
assert.equal(w1.veilig(52.014, 5.0063), false, 'bij de rivier: onveilig')
assert.equal(w1.veilig(52.0135, 5.027), true, 'midden in het bos: veilig')
assert.equal(w1.veilig(40, 5), false, 'waar geen tegel is: niet veilig')
{
  const oud = JSON.parse(echteBestanden['16_10.json']); delete oud.onveilig
  const wo = W.maakWereld({ ophalen: nepNet({ ...echteBestanden, '16_10.json': Buffer.from(JSON.stringify(oud)) }).ophalen, kast: null, uitpakken, nu, opslag: opslag(), zuinig: () => false })
  await wo.bij(52.01, 5.01)
  assert.equal(wo.veilig(52.014, 5.008), true, 'een oude tegel zonder lijst: zoals vroeger')
}
assert.deepEqual([...W.onveiligMasker([1, 2, 5, 1, 9, 50], 10)], [0, 1, 1, 0, 0, 1, 0, 0, 0, 1], 'het masker uit de lijst')
assert.deepEqual(net.log, ['index.json', '16_10.bin.gz?v=' + INDEX.tegels['16_10'][0], '16_10.json?v=' + INDEX.tegels['16_10'][1]])
assert.equal(w1.klaar(52.01, 5.01), true); assert.deepEqual(w1.geladen(), ['16_10'])
// het testkaartje: dezelfde gebieden en plekken als vroeger
assert.equal(w1.winkelBij(52.015 + 20 * M, 5.006).soort, 'supermarkt')
assert.equal(w1.winkelBij(52.012, 5.004).soort, 'tankstation')
assert.equal(w1.winkelBij(52.015 + 55 * M, 5.006), null, '55 m: te ver')
assert.ok(['bos', 'stad', 'platteland', 'water'].includes(w1.gebied(52.01, 5.01)))
const gebieden = new Set(); for (let a = 52.0; a < 52.02; a += 0.0009) for (let o = 5.0; o < 5.03; o += 0.00146) gebieden.add(w1.gebied(a, o))
for (const g of ['water', 'stad', 'bos', 'platteland']) assert.ok(gebieden.has(g), 'testkaartje heeft ' + g)
const kh = (() => { const p = JSON.parse(echteBestanden['16_10.json']).kerkhof[0]; return w1.kerkhofBij(p[0] / 1e5, p[1] / 1e5) })()
assert.equal(kh.sleutel, '16_10:0', 'kerkhof met een sleutel per tegel')
await w1.bij(52.0105, 5.0105); await w1.bij(52.011, 5.011)
assert.equal(net.log.length, 3, 'verder lopen in dezelfde tegel: niets nieuws')
// de app opnieuw openen (nieuwe wereld, zelfde kast): niets van internet
const net2 = nepNet(echteBestanden)
const w2 = W.maakWereld({ ophalen: net2.ophalen, kast, uitpakken, nu, opslag: ops, zuinig: () => false })
await w2.bij(52.01, 5.01)
assert.deepEqual(net2.log, [], 'alles uit de kast')
assert.equal(w2.winkelBij(52.012, 5.004).soort, 'tankstation')

// ---- buren: alleen als ze bestaan; met Databesparing niet ----
const indexMetBuur = { ...INDEX, tegels: { ...INDEX.tegels, '17_10': INDEX.tegels['16_10'] } }
const bestandenMetBuur = { ...echteBestanden, 'index.json': JSON.stringify(indexMetBuur), '17_10.bin.gz': echteBestanden['16_10.bin.gz'], '17_10.json': echteBestanden['16_10.json'] }
const net3 = nepNet(bestandenMetBuur)
const w3 = W.maakWereld({ ophalen: net3.ophalen, kast: nepKast(), uitpakken, nu, opslag: opslag(), zuinig: () => false })
await w3.bij(52.06 - 300 * M, 5.1)
assert.deepEqual(w3.geladen(), ['16_10', '17_10'], 'bij de rand: de buur erbij (de andere bestaat niet: zee)')
assert.ok(!net3.log.some(l => l.startsWith('16_11') || l.startsWith('17_11')), 'wat niet in de index staat wordt niet gevraagd')
const net4 = nepNet(bestandenMetBuur)
const w4 = W.maakWereld({ ophalen: net4.ophalen, kast: nepKast(), uitpakken, nu, opslag: opslag(), zuinig: () => true })
await w4.bij(52.06 - 300 * M, 5.1)
assert.deepEqual(w4.geladen(), ['16_10'], 'Databesparing: geen buren')

// ---- de index: hoogstens één keer per dag; een nieuwe code = opnieuw, oude weg ----
klok += 3600e3
const net5 = nepNet(echteBestanden)
await W.maakWereld({ ophalen: net5.ophalen, kast, uitpakken, nu, opslag: ops, zuinig: () => false }).bij(52.01, 5.01)
assert.deepEqual(net5.log, [], 'een uur later: index uit de kast')
klok += 25 * 3600e3
const nieuw = { ...INDEX, tegels: { '16_10': ['nieuw123', INDEX.tegels['16_10'][1]] } }
const net6 = nepNet({ ...echteBestanden, 'index.json': JSON.stringify(nieuw) })
await W.maakWereld({ ophalen: net6.ophalen, kast, uitpakken, nu, opslag: ops, zuinig: () => false }).bij(52.01, 5.01)
assert.deepEqual(net6.log, ['index.json', '16_10.bin.gz?v=nieuw123'], 'een dag later: index opnieuw; alleen de veranderde tegel')
const inKast = [...kast.m.keys()].filter(u => u.includes('16_10.bin.gz'))
assert.deepEqual(inKast.map(u => u.split('?v=')[1]), ['nieuw123'], 'de oude versie is uit de kast')

// ---- geen internet ----
klok += 25 * 3600e3
const net7 = nepNet(echteBestanden, { kapot: true })
const w7 = W.maakWereld({ ophalen: net7.ophalen, kast, uitpakken, nu, opslag: ops, zuinig: () => false })
await w7.bij(52.01, 5.01)
assert.equal(w7.klaar(52.01, 5.01), true, 'zonder internet: de tegel uit de kast')
const stil = console.warn; console.warn = () => {}
const w8 = W.maakWereld({ ophalen: nepNet({}, { kapot: true }).ophalen, kast: nepKast(), uitpakken, nu, opslag: opslag(), zuinig: () => false })
await w8.bij(52.01, 5.01)
assert.equal(w8.gebied(52.01, 5.01), 'onbekend', 'nooit geladen en geen internet: onbekend, geen crash')
assert.equal(w8.winkelBij(52.01, 5.01), null)
console.warn = stil
// zonder kast (oude browser): gewoon ophalen
const w9 = W.maakWereld({ ophalen: nepNet(echteBestanden).ophalen, kast: null, uitpakken, nu, opslag: null, zuinig: () => false })
await w9.bij(52.01, 5.01); assert.equal(w9.klaar(52.01, 5.01), true)

// ---- de echte tegels van de Benelux ----
const ECHT = new URL('../../assets/geomon/kaart/', import.meta.url)
if (existsSync(new URL('index.json', ECHT))) {
  const idx = JSON.parse(readFileSync(new URL('index.json', ECHT), 'utf8'))
  const namen = Object.keys(idx.tegels)
  assert.ok(namen.length > 100, 'tegels voor de hele Benelux (' + namen.length + ')')
  for (const [plek, lat, lon] of [['Amsterdam', 52.37, 4.89], ['Antwerpen', 51.22, 4.40], ['Brussel', 50.85, 4.35], ['Luik', 50.63, 5.57], ['Luxemburg', 49.61, 6.13], ['Groningen', 53.22, 6.57]])
    assert.ok(idx.tegels[W.tegelVan(idx, lat, lon)]?.[0], plek + ' staat op de kaart')
  let groot = 0
  for (const n of namen) for (const e of ['.bin.gz', '.json']) if (existsSync(new URL(n + e, ECHT))) groot = Math.max(groot, statSync(new URL(n + e, ECHT)).size)
  assert.ok(groot < 200_000, 'de grootste tegel is klein genoeg (' + Math.round(groot / 1024) + ' kB)')
  const bestanden = Object.fromEntries(readdirSync(ECHT).filter(f => f.includes('.')).map(f => [f, readFileSync(new URL(f, ECHT))]))
  const WEGEN = new URL('wegen/', ECHT)
  if (existsSync(WEGEN)) for (const f of readdirSync(WEGEN)) bestanden[f] = readFileSync(new URL(f, WEGEN))   // 4 dec 2026: de wegtegels
  const w = W.maakWereld({ ophalen: nepNet(bestanden).ophalen, kast: nepKast(), uitpakken, nu, opslag: opslag(), zuinig: () => false })
  await w.bij(52.37, 4.89); assert.equal(w.gebied(52.373, 4.893), 'stad', 'Amsterdam is stad')
  await w.bij(51.22, 4.40); assert.equal(w.gebied(51.219, 4.402), 'stad', 'Antwerpen is stad')
  // 4 dec 2026: wegen. De grootste wegtegel is klein genoeg, en in het centrum van Utrecht liggen straten en paden.
  if (existsSync(WEGEN)) {
    let wgroot = 0
    for (const f of readdirSync(WEGEN)) wgroot = Math.max(wgroot, statSync(new URL(f, WEGEN)).size)
    assert.ok(wgroot < 400_000, 'de grootste wegtegel is klein genoeg (' + Math.round(wgroot / 1024) + ' kB)')
    await w.bijWegen(52.0907, 5.1214, 150)
    const l = w.wegen(52.0907, 5.1214, 150)
    assert.ok(l.length > 20 && l.some(x => x.soort === W.WEG.STRAAT) && l.some(x => x.soort === W.WEG.PAD), 'Utrecht: straten en paden (' + l.length + ')')
  }
}

console.log('test-geomon-wereld: tegels, kast, buren, index en zonder internet kloppen')
