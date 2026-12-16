// test-geomon.mjs (1 dec 2026): de regels van Geomon (geomon.js) en de widget in widgets.js.
//   - een ei kiezen geeft een geomon; meters zakken met de tijd, in het verblijf half zo snel; nooit onder 0
//   - verzorgen kan alleen als hij vrij is; meters gaan nooit boven 100
//   - stemming (honger, vies, verdrietig, blij); een kapotte opslag crasht niet; radar wordt onthouden
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const G = await import(new URL('../../geomon.js', import.meta.url))
const W = await import(new URL('../../widgets.js', import.meta.url))
const UUR = 3600000, T0 = Date.UTC(2026, 11, 1, 12)

// een ei kiezen
let st = G.kiesEerste(G.legeStand(), 'kikker', T0)
const g0 = G.actieve(st)
assert.equal(g0.soort, 'kikker'); assert.equal(st.vrij, false); assert.equal(g0.buik, 80)
assert.throws(() => G.kiesEerste(G.legeStand(), 'eenhoorn', T0))

// in het verblijf: half zo snel (v23, 14 dec 2026: ZAKT_PER_UUR buik 2,5 / blij 2 / schoon 1,5; was 6 / 4 / 3)
const Z = G.ZAKT_PER_UUR, F = G.RUST_FACTOR
let b = G.actieve(G.bijwerken(st, T0 + 10 * UUR))
assert.deepEqual([b.buik, b.blij, b.schoon], [80 - 10 * Z.buik * F, 80 - 10 * Z.blij * F, 80 - 10 * Z.schoon * F])
// vrij: twee keer zo snel
const vrij = G.zetVrij(st, true, T0)
b = G.actieve(G.bijwerken(vrij, T0 + 10 * UUR))
assert.deepEqual([b.buik, b.blij, b.schoon], [80 - 10 * Z.buik, 80 - 10 * Z.blij, 80 - 10 * Z.schoon])
// v23: de balans - vol tot honger (25) duurt vrij minstens een dag, in het hok minstens twee
assert.ok(75 / Z.buik >= 24 && 75 / (Z.buik * F) >= 48, 'niet te snel honger')
assert.ok(75 / Z.blij >= 24 && 75 / Z.schoon >= 24, 'niet te snel verdrietig of vies')
// nooit onder 0, ook niet na een maand weg
b = G.verval(G.actieve(vrij), T0 + 30 * 24 * UUR)
assert.deepEqual([b.buik, b.blij, b.schoon], [0, 0, 0])
assert.equal(G.stemming(b), 'honger')
assert.equal(G.actieve(G.bijwerken(vrij, T0 + 30 * 24 * UUR)), null, 'een maand zonder eten: overleden (test-geomon-overlijden.mjs)')
// een klok die achteruit gaat, maakt hem niet voller
b = G.actieve(G.bijwerken(st, T0 - 5 * UUR)); assert.equal(b.buik, 80)

// verzorgen: in het verblijf gebeurt er niets, vrij wel; nooit boven 100
// voeren gaat met eten uit je tas (1 dec 2026, fase 4): je begint met 3 appels
assert.equal(G.gebruik(st, 'appel', T0).gelukt, false, 'in het verblijf niet')
assert.equal(G.actieve(G.verzorg(st, 'borstelen', T0)).schoon, 80, 'in het verblijf gebeurt er niets')
let v = G.gebruik(vrij, 'appel', T0).st
assert.equal(G.actieve(v).buik, 100); assert.equal(v.tas.appel, 2)
assert.throws(() => G.verzorg(vrij, 'voeren', T0), 'voeren is geen gratis verzorging meer')
v = G.verzorg(v, 'spelen', T0)
assert.equal(G.actieve(v).blij, 100); assert.equal(G.actieve(v).buik, 100 + G.ACTIES.spelen.buik); assert.equal(G.actieve(v).schoon, 80 + G.ACTIES.spelen.schoon)
// v23: spelen = maar een klein beetje honger en vies
assert.ok(G.ACTIES.spelen.buik >= -5 && G.ACTIES.spelen.schoon >= -5)
v = G.verzorg(v, 'borstelen', T0)
assert.equal(G.actieve(v).schoon, 100)
assert.equal(G.stemming(G.actieve(v)), 'blij')
assert.throws(() => G.verzorg(v, 'kietelen', T0))

// stemming
assert.equal(G.stemming({ buik: 50, blij: 50, schoon: 10 }), 'vies')
assert.equal(G.stemming({ buik: 50, blij: 10, schoon: 50 }), 'verdrietig')
assert.equal(G.stemming({ buik: 50, blij: 50, schoon: 50 }), 'gewoon')
assert.equal(G.stemming(null), 'leeg')

// opslag: heen en terug, en kapotte opslag crasht niet
const opslag = new Map()
const storage = { getItem: k => opslag.get(k) ?? null, setItem: (k, w) => opslag.set(k, w) }
const metRadar = G.zetRadar(v, true)
assert.equal(G.bewaar(storage, 'u1', metRadar), true)
const terug = G.laad(storage, 'u1', T0)
assert.equal(terug.radar, true); assert.equal(terug.vrij, true); assert.equal(G.actieve(terug).buik, 100 + G.ACTIES.spelen.buik)
assert.deepEqual(G.laad(storage, 'iemand-anders', T0).geomon, [], 'per account')
for (const rommel of ['{kapot', 'null', '[]', '{"geomon":[{"soort":"eenhoorn","id":"x"},{"soort":"beer"}],"vrij":true,"radar":"ja"}']) {
  const s2 = G.leesStand(rommel, T0)
  assert.deepEqual(s2.geomon, []); assert.equal(s2.vrij, false); assert.equal(s2.radar, false)
}
const kapotteMeters = G.leesStand({ geomon: [{ id: 'a', soort: 'haan', buik: 500, blij: -4, schoon: 'veel', bijgewerkt: T0 + 99 * UUR }], actief: 'zz' }, T0)
assert.deepEqual([kapotteMeters.geomon[0].buik, kapotteMeters.geomon[0].blij, kapotteMeters.geomon[0].schoon], [100, 0, 100])
assert.equal(kapotteMeters.actief, 'a'); assert.equal(kapotteMeters.geomon[0].bijgewerkt, T0, 'tijd in de toekomst wordt nu')
const vol = { getItem: () => { throw new Error('privé') }, setItem: () => { throw new Error('vol') } }
assert.deepEqual(G.laad(vol, 'u1', T0).geomon, []); assert.equal(G.bewaar(vol, 'u1', st), false)

// elke soort heeft een plaatje dat bestaat
for (const s of G.SOORTEN) readFileSync(new URL('../../' + s.plaatje.slice(2).split('?')[0], import.meta.url))

// de widget staat in de lijst, persoonlijk
const w = W.lijstWidget('geomon')
assert.ok(w); assert.equal(w.persoonlijk, true); assert.equal(w.teken, 'tekenGeomonWidget')
assert.match(readFileSync(new URL('../../geomonwidget.js', import.meta.url), 'utf8'), /export function tekenGeomonWidget\(c, \{/)
console.log('test-geomon: regels en widget kloppen')

// de teller (v7): gevangen en verslagen, alleen omhoog, en blijft bewaard
{
  let st = G.legeStand()
  assert.deepEqual(st.teller, { gevangen: 0, verslagen: 0 })
  st = G.tel(G.tel(G.tel(st, 'gevangen'), 'verslagen'), 'verslagen')
  assert.deepEqual(st.teller, { gevangen: 1, verslagen: 2 })
  assert.equal(G.tel(st, 'iets'), st, 'onbekend: niets')
  assert.deepEqual(G.leesStand(JSON.stringify(st)).teller, { gevangen: 1, verslagen: 2 })
  assert.deepEqual(G.leesStand(JSON.stringify({ ...st, teller: { gevangen: -4, verslagen: 'x' } })).teller, { gevangen: 0, verslagen: 0 })
  assert.deepEqual(G.leesStand(JSON.stringify({ geomon: [] })).teller, { gevangen: 0, verslagen: 0 }, 'oude standen zonder teller')
  console.log('test-geomon: teller goed')
}
// v11 (4 dec 2026): houdingen (Marcels kip: voor, achter, verdedig, gewond)
{
  const G = await import(new URL('../../geomon.js', import.meta.url))
  assert.match(G.plaatjeVan('haan', 'achter'), /haan-achter\.webp/)
  assert.match(G.plaatjeVan(G.soort('haan'), 'gewond'), /haan-gewond\.webp/)
  assert.equal(G.plaatjeVan({ plaatje: 'x.webp' }, 'achter'), 'x.webp', 'geen eigen plaatje: het gewone')
  assert.equal(G.soort('haan').zweeft, true)
  // v13 (5 dec 2026): Marcels beer in vier houdingen; hij zweeft niet
  for (const id of ['beer', 'kikker']) for (const h of ['voor', 'achter', 'verdedig', 'gewond']) assert.match(G.plaatjeVan(id, h), new RegExp(id + '-' + h + '\\.webp'))
  assert.ok(!G.soort('kikker').zweeft, 'een kikker zweeft niet')
  assert.ok(!G.soort('beer').zweeft, 'een beer zweeft niet')
  console.log('test-geomon: houdingen goed')
}

// 16 dec 2026 (Marcel): soorten verblijf. Elke geomon kan in elk verblijf; niets gekozen = het eerste; wordt onthouden.
{
  const { existsSync } = await import('node:fs')
  assert.ok(G.VERBLIJVEN.length >= 2, 'minstens twee verblijven')
  for (const v of G.VERBLIJVEN) for (const laag of ['achter', 'voor']) {
    const pad = G.verblijfPlaatje(v, laag).replace(/^\.\//, '').replace(/\?.*$/, '')
    assert.ok(existsSync(new URL('../../' + pad, import.meta.url)), 'plaatje bestaat: ' + pad)
  }
  let st = G.kiesEerste(G.legeStand(), 'kikker', T0)
  const id = st.actief
  assert.equal(G.verblijfVan(G.actieve(st)).id, G.VERBLIJVEN[0].id, 'eerst het eerste verblijf')
  st = G.zetVerblijf(st, id, 'doos')
  assert.equal(G.verblijfVan(G.actieve(st)).id, 'doos')
  assert.equal(G.zetVerblijf(st, id, 'bestaat-niet'), st, 'een onbekend verblijf verandert niets')
  const terug = G.leesStand(JSON.stringify(st), T0)
  assert.equal(G.actieve(terug).verblijf, 'doos', 'het verblijf wordt onthouden')
  const kapot = G.leesStand(JSON.stringify({ ...st, geomon: st.geomon.map(g => ({ ...g, verblijf: '<script>' })) }), T0)
  assert.equal(G.actieve(kapot).verblijf, undefined, 'een raar verblijf wordt weggelaten')
  assert.equal(G.verblijfVan(G.actieve(G.verzorg(G.zetVrij(st, true, T0), 'liefde', T0))).id, 'doos', 'verzorgen laat het verblijf staan')
  console.log('test-geomon: verblijven goed')
}
