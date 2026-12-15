// test-geomon-kist.mjs (4 dec 2026): de kisten (lootboxen) van Geomon (geomonkist.js, geomongevecht.js v6, geomon.js v9).
//   - welke kist in welk gebied; zelden een kist
//   - een kist slaat niet terug, telt af en zakt weg; eigen acties (slaan, gooien, schudden, trekken); openen in het gele
//     stuk; helemaal leeg = kapot
//   - de buit: munten, spullen, zeldzaam, ei; past in de tas (vol = blijft liggen)
//   - een ei uitbroeden geeft een geomon; zeldzame spullen zitten in geen enkele automaat
//   - v7: een kist naast een wilde geomon: kiezen wie je aanvalt, verder tegen de kist als de wilde op is
//   - een kist is te doen: met een slim plan krijg je hem bijna altijd open; alleen maar gooien = vaak kapot
import assert from 'node:assert/strict'

const K = await import(new URL('../../geomonkist.js', import.meta.url))
const V = await import(new URL('../../geomongevecht.js', import.meta.url))
const G = await import(new URL('../../geomon.js', import.meta.url))
const reeks = (...xs) => { let i = 0; return () => xs[i++ % xs.length] }
const zaad = s => () => (s = (s * 16807) % 2147483647) / 2147483647

// welke kist waar (0.5 = geen zorgkist)
assert.equal(K.kiesKist('bos', reeks(0.5)), 'natuur')
assert.equal(K.kiesKist('stad', reeks(0.5)), 'roestig')
assert.equal(K.kiesKist('platteland', reeks(0.5)), 'reis')
assert.equal(K.kiesKist('water', reeks(0.5)), 'reis')
assert.equal(K.kiesKist('stad', reeks(0.1)), 'zorg', 'overal kan een zorgkist liggen')
assert.ok(K.KISTEN[K.kiesKist('onbekend', reeks(0.5, 0.9))])
for (const id of Object.keys(K.KISTEN)) {
  assert.match(K.plaatje(id), new RegExp('kist-' + id + '\\.webp'))
  assert.match(K.plaatje(id, true), new RegExp('kist-' + id + '-open\\.webp'), 'ook een open plaatje')
  assert.match(K.plaatje(id, false, true), new RegExp('kist-' + id + '-onderweg\\.webp'), 'onderweg: van voren')
  assert.match(K.plaatje(id, true, true), new RegExp('kist-' + id + '-onderweg-open\\.webp'), 'onderweg open: de open kist van voren')
}
// zelden: ongeveer 1 op 25
const r1 = zaad(7); let n = 0
for (let i = 0; i < 10000; i++) if (K.isKist(r1)) n++
assert.ok(n > 280 && n < 520, 'ongeveer 4% kisten: ' + n)

// een kist als tegenstander (v3: eigen acties, openen in het gele stuk, helemaal leeg = kapot)
const kist = K.kistVechter('roestig', 3)
assert.equal(kist.over, K.KIST_BEURTEN); assert.equal(kist.leven, kist.max); assert.equal(kist.max, 55); assert.deepEqual(kist.aanvallen, [])
assert.equal(K.kistVechter('roestig', 40).max, 55, 'het level maakt de kist niet sterker')
assert.equal(K.openGrens(kist), 11, 'de laatste 20%')
assert.deepEqual(Object.keys(K.KIST_ACTIES), ['slaan', 'gooien', 'schudden', 'trekken'])
for (const [id, a] of Object.entries(K.KIST_ACTIES)) {
  assert.ok(a.naam && a.naamEn && a.icoon, id)
  assert.equal(K.kistSchade(id, () => 0), a.schade[0]); assert.equal(K.kistSchade(id, () => 0.999), a.schade[1])
}
assert.equal(K.kistSchade('trekken', () => 0.3), 7, 'trekken is altijd precies 7')
assert.ok(K.KIST_ACTIES.gooien.schade[1] > K.KIST_ACTIES.slaan.schade[1] && K.KIST_ACTIES.schudden.schade[1] < K.KIST_ACTIES.slaan.schade[0], 'gooien veel, schudden weinig')
let gv = V.kistGevecht({ soort: 'beer', level: 3 }, kist)
let r = V.speelBeurt(gv, { soort: 'kist', actie: 'slaan' }, () => 0.5)
assert.deepEqual(r.gebeurd[0], { wie: 'mijn', kistActie: 'slaan', schade: 11 })
assert.deepEqual(r.gebeurd[1], { wie: 'wild', kist: true, over: K.KIST_BEURTEN - 1 }, 'de kist slaat niet terug maar zakt weg')
assert.equal(r.gv.wild.leven, 44); assert.equal(r.gv.mijn.leven, r.gv.mijn.max, 'geen schade aan jouw geomon')
assert.equal(gv.wild.over, K.KIST_BEURTEN, 'het oude gevecht blijft zoals het was')
// een gewone aanval of vangen telt als Slaan
for (const keuze of [{ soort: 'aanval', id: 'klauw' }, { soort: 'vang' }]) assert.equal(V.speelBeurt(gv, keuze, () => 0.5).gebeurd[0].kistActie, 'slaan')
// openen kan pas in het gele stuk
r = V.speelBeurt(gv, { soort: 'openen' }, () => 0.5)
assert.deepEqual(r.gebeurd[0], { wie: 'mijn', openen: true, gelukt: false }); assert.equal(r.gv.klaar, null)
assert.equal(r.gv.wild.over, K.KIST_BEURTEN - 1, 'een mislukte poging kost een beurt')
// 55 -> gooien 20 -> 35 -> slaan 11 -> 24 -> trekken 7 -> 17 -> trekken 7 -> 10: geel, open!
gv = V.kistGevecht({ soort: 'beer', level: 3 }, kist)
for (const actie of ['gooien', 'slaan', 'trekken', 'trekken']) gv = V.speelBeurt(gv, { soort: 'kist', actie }, () => 0.5).gv
assert.equal(gv.wild.leven, 10); assert.ok(K.kanOpenen(gv.wild)); assert.equal(gv.klaar, null)
r = V.speelBeurt(gv, { soort: 'openen' }, () => 0.5)
assert.equal(r.gv.klaar, 'gewonnen'); assert.equal(r.gv.wild.open, true); assert.equal(r.gebeurd.length, 1, 'open: hij telt niet meer af')
assert.equal(V.ervaring(r.gv), 5 + 3 * 3)
// nog een keer slaan: helemaal leeg = kapot, niks
r = V.speelBeurt(gv, { soort: 'kist', actie: 'slaan' }, () => 0.5)
assert.equal(r.gebeurd[0].schade, 10, 'meer schade dan er over is kan niet'); assert.equal(r.gv.klaar, 'kapot'); assert.equal(r.gv.wild.kapot, true)
assert.equal(V.ervaring(r.gv), 0, 'kapot: geen ervaring')
assert.ok(!K.kanOpenen(r.gv.wild))
// niets doen: na KIST_BEURTEN beurten zakt hij weg
gv = V.kistGevecht({ soort: 'beer', level: 3 }, kist)
for (let i = 0; i < K.KIST_BEURTEN; i++) gv = V.speelBeurt(gv, { soort: 'openen' }, () => 0.5).gv
assert.equal(gv.klaar, 'weg'); assert.equal(V.ervaring(gv), 0, 'weggezakt: geen ervaring')

// te doen: met een slim plan (veel schade als het kan, daarna voorzichtig) krijg je hem bijna altijd open
const plan = (g, rnd) => {
  const k = g.wild.kist ? g.wild : g.kist, grens = K.openGrens(k)
  if (K.kanOpenen(k)) return { soort: 'openen' }
  const over = k.leven - grens               // zoveel moet er nog af om in het gele stuk te komen
  const veilig = id => K.KIST_ACTIES[id].schade[1] < k.leven && K.KIST_ACTIES[id].schade[0] >= Math.min(over, 1)
  for (const id of ['gooien', 'slaan', 'trekken', 'schudden']) if (veilig(id) && K.KIST_ACTIES[id].schade[1] <= k.leven - 1 && (id !== 'gooien' || over > 26)) return { soort: 'kist', actie: id }
  return { soort: 'kist', actie: 'schudden' }
}
const r2 = zaad(11)
for (const k of Object.keys(K.KISTEN)) {
  let open = 0, kapot = 0
  for (let i = 0; i < 400; i++) {
    let g = V.kistGevecht({ soort: 'kikker', level: 5 }, K.kistVechter(k, 5))
    while (!g.klaar) g = V.speelBeurt(g, plan(g, r2), r2).gv
    if (g.klaar === 'gewonnen') open++
    if (g.klaar === 'kapot') kapot++
  }
  assert.ok(open > 360, `de ${k} gaat met een goed plan meestal open (${open}/400)`)
  assert.equal(kapot, 0, 'voorzichtig = nooit kapot')
}
// alleen maar gooien: vaak kapot of te ver
const r5 = zaad(5); let kapot = 0
for (let i = 0; i < 400; i++) {
  let g = V.kistGevecht({ soort: 'beer', level: 5 }, K.kistVechter('reis', 5))
  while (!g.klaar) g = V.speelBeurt(g, K.kanOpenen(g.wild) ? { soort: 'openen' } : { soort: 'kist', actie: 'gooien' }, r5).gv
  if (g.klaar === 'kapot') kapot++
}
assert.ok(kapot > 100, 'wild gooien maakt de kist vaak kapot: ' + kapot)

// de buit
let b = K.buit('zorg', 1, reeks(0, 0, 0, 0.99, 0.99))
assert.equal(b.munten, 3); assert.deepEqual(b.items, { pleister: 2 }); assert.equal(b.ei, false)
b = K.buit('reis', 10, reeks(0.99, 0.5, 0.5, 0.01, 0, 0.01))
assert.equal(b.munten, 10 + 2, 'hoger level = wat meer munten')
assert.equal(b.ei, true); assert.ok(b.items.ei === 1)
assert.ok(Object.keys(b.items).some(id => G.ITEMS[id].zeldzaam), 'iets zeldzaams')
for (const k of Object.values(K.KISTEN)) for (const id of k.items) assert.ok(G.ITEMS[id], id)
// zeldzame spullen en het ei: in geen enkele automaat
assert.ok(K.ZELDZAAM.length >= 3)
for (const a of Object.values(G.AUTOMATEN)) for (const id of [...K.ZELDZAAM, 'ei']) assert.ok(!a.items.includes(id), id + ' niet in een automaat')
// over veel kisten: ei en zeldzaam zijn zeldzaam
const r3 = zaad(3); let eieren = 0, zeld = 0
for (let i = 0; i < 4000; i++) { const x = K.buit('reis', 5, r3); if (x.ei) eieren++; if (Object.keys(x.items).some(id => G.ITEMS[id].zeldzaam)) zeld++ }
assert.ok(eieren > 200 && eieren < 450, 'eieren: ' + eieren); assert.ok(zeld > 650 && zeld < 950, 'zeldzaam: ' + zeld)

// in je tas
let st = G.legeStand()
let p = K.pakBuit(st, { munten: 7, items: { appel: 2, ei: 1, nepding: 4 } })
assert.equal(p.st.munten, G.BEGIN_MUNTEN + 7); assert.equal(p.st.tas.appel, 5); assert.equal(p.st.tas.ei, 1); assert.equal(p.st.tas.nepding, undefined)
assert.deepEqual(p.gekregen, { appel: 2, ei: 1 })
p = K.pakBuit({ ...st, tas: { appel: G.MAX_IN_TAS - 1 } }, { munten: 0, items: { appel: 3 } })
assert.equal(p.st.tas.appel, G.MAX_IN_TAS); assert.equal(p.vol, 2)
// bewaren en weer inlezen: ei en zeldzame spullen blijven
const terug = G.leesStand(JSON.stringify({ ...st, tas: { ei: 1, honingpot: 2 } }))
assert.deepEqual(terug.tas, { ei: 1, honingpot: 2 })

// een ei uit je tas (15 dec 2026, Marcel): het komt niet meteen uit, het gaat met je mee (een ei-geomon, 1 km lopen)
st = G.kiesEerste({ ...G.legeStand(), tas: { ei: 2 } }, 'haan', 1000)
let u = G.broedUit(st, 2000, reeks(0.99, 0.5))
assert.equal(u.gelukt, true); assert.equal(u.soort, 'ei'); assert.equal(u.st.tas.ei, 1); assert.equal(u.st.geomon.length, 2)
assert.equal(u.st.geomon[1].soort, 'ei'); assert.equal(u.st.geomon[1].teLopen, G.EI_METERS.nest, 'een ei uit een nest: 1 km lopen')
assert.equal(u.st.geomon[1].level, 1); assert.equal(u.st.actief, st.actief, 'je actieve geomon blijft dezelfde')
u = G.broedUit(u.st, 3000, reeks(0.1, 0.5))
assert.equal(u.st.tas.ei, undefined); assert.equal(u.soort, 'ei')
assert.equal(G.broedUit(u.st, 4000).gelukt, false, 'geen ei meer')
// een ei kun je niet "geven" aan je geomon
assert.equal(G.gebruik({ ...G.zetVrij(st, true, 1000) }, 'ei', 1000).gelukt, false)
// zonder geomon (leeg hok): het uitgebroede ei wordt je actieve geomon
u = G.broedUit({ ...G.legeStand(), tas: { ei: 1 } }, 1000, reeks(0.5, 0.5))
assert.equal(u.st.actief, u.st.geomon[0].id)
// zeldzame spullen werken zoals gewone
const vrij = G.zetVrij({ ...G.kiesEerste(G.legeStand(), 'kikker', 1000), tas: { wonderdrank: 1 } }, true, 1000)
const metLaag = { ...vrij, geomon: vrij.geomon.map(g => ({ ...g, leven: 10 })) }
assert.equal(G.gebruik(metLaag, 'wonderdrank', 1000).st.geomon[0].leven, 100)

// ---- v7: een kist NAAST een wilde geomon ----
const naast = (rnd = () => 0.5) => V.nieuwGevecht({ soort: 'beer', level: 10 }, { soort: 'haan', level: 10 }, K.kistVechter('reis', 10))
gv = naast()
assert.ok(V.kistActief(gv) && V.wildActief(gv))
assert.equal(V.nieuwGevecht({ soort: 'beer', level: 1 }, { soort: 'haan', level: 1 }).kist, undefined, 'zonder kist: zoals altijd')
// een actie op de kist: de wilde slaat jou, de kist telt af
r = V.speelBeurt(gv, { soort: 'kist', actie: 'slaan' }, () => 0.5)
const opKist = r.gebeurd.find(g => g.wie === 'mijn')
assert.deepEqual(opKist, { wie: 'mijn', kistActie: 'slaan', schade: 11, doel: 'kist' })
assert.equal(r.gv.kist.leven, gv.kist.max - 11); assert.equal(r.gv.wild.leven, r.gv.wild.max, 'de wilde is niet geraakt')
assert.ok(r.gebeurd.some(g => g.wie === 'wild' && g.aanval), 'de wilde valt jou aan'); assert.ok(r.gv.mijn.leven < r.gv.mijn.max)
assert.deepEqual(r.gebeurd.at(-1), { wie: 'kist', over: K.KIST_BEURTEN - 1 })
assert.equal(gv.kist.leven, gv.kist.max, 'het oude gevecht blijft zoals het was')
// (oud) een aanval met doel kist telt als Slaan
assert.equal(V.speelBeurt(gv, { soort: 'aanval', id: 'klauw', doel: 'kist' }, () => 0.5).gebeurd.find(g => g.wie === 'mijn').kistActie, 'slaan')
// de wilde aanvallen (zonder doel): de kist telt toch af
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw' }, () => 0.5)
assert.ok(r.gv.wild.leven < r.gv.wild.max); assert.equal(r.gv.kist.leven, r.gv.kist.max); assert.equal(r.gv.kist.over, K.KIST_BEURTEN - 1)
// de kist in het gele stuk krijgen en openen: buit-moment, daarna gewoon verder tegen de wilde (niet meer aftellen)
gv = V.nieuwGevecht({ soort: 'beer', level: 30 }, { soort: 'haan', level: 30 }, K.kistVechter('natuur', 1))
for (const actie of ['gooien', 'slaan', 'slaan']) gv = V.speelBeurt(gv, { soort: 'kist', actie }, () => 0.5).gv
assert.equal(gv.kist.leven, 50 - 20 - 11 - 11); assert.ok(K.kanOpenen(gv.kist))
r = V.speelBeurt(gv, { soort: 'openen' }, () => 0.5)
assert.equal(r.gv.kist.open, true); assert.ok(r.gebeurd.some(g => g.wie === 'kist' && g.open)); assert.equal(r.gv.klaar, null)
assert.ok(r.gebeurd.some(g => g.wie === 'wild' && g.aanval), 'openen kost een beurt: de wilde slaat')
assert.equal(V.kistErvaring(r.gv), 8); assert.equal(V.kistActief(r.gv), false)
const verder = V.speelBeurt(r.gv, { soort: 'kist', actie: 'slaan' }, () => 0.5)
assert.ok(verder.gv.wild.leven < verder.gv.wild.max, 'kist open: je slaat weer de wilde')
assert.ok(!verder.gebeurd.some(g => g.wie === 'kist'))
// helemaal leeg = kapot: niks, geen ervaring, en de wilde gaat door
r = V.speelBeurt(gv, { soort: 'kist', actie: 'gooien' }, () => 0.5)
assert.equal(r.gv.kist.kapot, true); assert.ok(r.gebeurd.some(g => g.wie === 'kist' && g.kapot)); assert.equal(r.gv.klaar, null)
assert.equal(V.kistErvaring(r.gv), 0); assert.equal(V.kistActief(r.gv), false)
assert.ok(!r.gebeurd.some(g => g.wie === 'kist' && 'over' in g), 'kapot: niet meer aftellen')
// de wilde verslagen terwijl de kist er nog ligt: door tegen de kist alleen, daarna pas klaar
gv = V.nieuwGevecht({ soort: 'beer', level: 30 }, { soort: 'haan', level: 1 }, K.kistVechter('roestig', 30))
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw' }, () => 0.5)
assert.equal(r.gv.wild.leven, 0); assert.equal(r.gv.klaar, null); assert.equal(r.gv.wildKlaar, 'gewonnen'); assert.equal(V.wildActief(r.gv), false)
gv = r.gv
r = V.speelBeurt(gv, { soort: 'vang' }, () => 0.5)          // vangen kan niet meer: telt als Slaan op de kist
assert.ok(!r.gebeurd.some(g => g.wie === 'wild'), 'de verslagen wilde doet niets meer')
assert.equal(r.gebeurd[0].kistActie, 'slaan')
gv = r.gv
for (const actie of ['gooien', 'trekken', 'trekken']) gv = V.speelBeurt(gv, { soort: 'kist', actie }, () => 0.5).gv
assert.equal(gv.kist.leven, 55 - 11 - 20 - 7 - 7); assert.equal(gv.klaar, null)
gv = V.speelBeurt(gv, { soort: 'openen' }, () => 0.5).gv
assert.equal(gv.klaar, 'gewonnen'); assert.equal(gv.kist.open, true)
// gevangen terwijl de kist er ligt; daarna zakt de kist weg (je doet niets nuttigs): klaar = gevangen
gv = V.nieuwGevecht({ soort: 'haan', level: 5 }, { soort: 'beer', level: 5 }, K.kistVechter('reis', 5))
r = V.speelBeurt(gv, { soort: 'vang' }, () => 0.01)
assert.equal(r.gv.wildKlaar, 'gevangen'); assert.equal(r.gv.klaar, null)
gv = r.gv
while (!gv.klaar) gv = V.speelBeurt(gv, { soort: 'openen' }, () => 0.5).gv
assert.equal(gv.klaar, 'gevangen'); assert.equal(gv.kist.weg, true); assert.equal(V.kistErvaring(gv), 0)
// en kapot terwijl de wilde al gevangen is: ook klaar
gv = r.gv
while (!gv.klaar) gv = V.speelBeurt(gv, { soort: 'kist', actie: 'gooien' }, () => 0.99).gv
assert.equal(gv.klaar, 'gevangen'); assert.equal(gv.kist.kapot, true)
// vluchten: de kist is weg (geen aftellen meer)
r = V.speelBeurt(naast(), { soort: 'vlucht' }, () => 0.5)
assert.equal(r.gv.klaar, 'gevlucht'); assert.ok(!r.gebeurd.some(g => g.wie === 'kist'))
// de kist zakt weg terwijl de wilde er nog is: het gevecht gaat door
gv = naast()
for (let i = 0; i < K.KIST_BEURTEN; i++) gv = V.speelBeurt(gv, { soort: 'verdedig' }, () => 0.99).gv
assert.equal(gv.kist.weg, true); assert.equal(gv.klaar, null)
r = V.speelBeurt(gv, { soort: 'kist', actie: 'slaan' }, () => 0.5)
assert.ok(r.gebeurd.find(g => g.wie === 'mijn').aanval, 'kist weg: je slaat de wilde')
// kans op een kist naast een wilde
const r4 = zaad(9); n = 0
for (let i = 0; i < 10000; i++) if (K.kistNaast(r4)) n++
assert.ok(n > 850 && n < 1150, 'ongeveer 1 op 10: ' + n)

// ---- 9 dec 2026: de zorgkoffer (in de stad, bij een gebouw): geneesmiddelen, geen munten, soms een geneespil ----
{
  const GM = await import(new URL('../../geomon.js', import.meta.url))
  const r5 = zaad(11); let pil = 0, wonder = 0
  for (let i = 0; i < 2000; i++) {
    const b = K.kofferBuit(r5)
    assert.equal(b.munten, 0); assert.equal(b.ei, false)
    const n = Object.values(b.items).reduce((a, x) => a + x, 0)
    assert.ok(n >= K.KOFFER.aantal && n <= K.KOFFER.aantal + 2, 'aantal: ' + n)
    for (const id of Object.keys(b.items)) assert.equal(GM.ITEMS[id]?.soort, 'zorg', 'alleen geneesmiddelen: ' + id)
    if (b.items.geneespil) pil++
    if (b.items.wonderdrank) wonder++
  }
  assert.ok(pil > 550 && pil < 850, 'geneespil ongeveer 35%: ' + pil)
  assert.ok(wonder > 50 && wonder < 160, 'wonderdrank zelden: ' + wonder)
  assert.equal(GM.ITEMS.geneespil.doet.leven, 50)
  for (const a of Object.keys(GM.AUTOMATEN)) assert.ok(!GM.itemsVan(a).includes('geneespil'), 'geneespil niet in de automaat ' + a)
  const st = K.pakBuit(GM.legeStand(), { munten: 0, items: { pleister: 1, geneespil: 1 } }).st
  assert.equal(st.tas.geneespil, 1); assert.equal(st.tas.pleister, 1)
}

console.log('test-geomon-kist: alles goed')
