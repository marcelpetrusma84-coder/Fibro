// test-geomon-kist.mjs (4 dec 2026): de kisten (lootboxen) van Geomon (geomonkist.js, geomongevecht.js v6, geomon.js v9).
//   - welke kist in welk gebied; zelden een kist
//   - een kist slaat niet terug, telt af en zakt weg; leven op = open; niet te vangen; verzwakken helpt
//   - de buit: munten, spullen, zeldzaam, ei; past in de tas (vol = blijft liggen)
//   - een ei uitbroeden geeft een geomon; zeldzame spullen zitten in geen enkele automaat
//   - v7: een kist naast een wilde geomon: kiezen wie je aanvalt, verder tegen de kist als de wilde op is
//   - een kist is te doen: op elk level krijg je hem meestal open in 6 beurten (alleen veel missen = weg)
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

// een kist als tegenstander
const kist = K.kistVechter('roestig', 3)
assert.equal(kist.over, K.KIST_BEURTEN); assert.equal(kist.leven, kist.max); assert.deepEqual(kist.aanvallen, [])
let gv = V.kistGevecht({ soort: 'beer', level: 3 }, kist)
let r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw' }, () => 0.5)
assert.equal(r.gebeurd[0].wie, 'mijn'); assert.ok(r.gebeurd[0].schade > 0)
assert.deepEqual(r.gebeurd[1], { wie: 'wild', kist: true, over: K.KIST_BEURTEN - 1 }, 'de kist slaat niet terug maar zakt weg')
assert.equal(r.gv.mijn.leven, r.gv.mijn.max, 'geen schade aan jouw geomon')
assert.equal(gv.wild.over, K.KIST_BEURTEN, 'het oude gevecht blijft zoals het was')
// vangen kan niet: wordt een gewone aanval
r = V.speelBeurt(gv, { soort: 'vang' }, () => 0.5)
assert.ok(!r.gebeurd.some(g => g.vang)); assert.equal(r.gebeurd[0].aanval, 'klauw')
// verdedigen: laadt op, de kist telt toch af
r = V.speelBeurt(gv, { soort: 'verdedig' }, () => 0.5)
assert.equal(r.gv.mijn.lading, 1); assert.equal(r.gv.wild.over, K.KIST_BEURTEN - 1)
// steeds missen: na 6 beurten is hij weg
gv = V.kistGevecht({ soort: 'beer', level: 3 }, kist)
for (let i = 0; i < K.KIST_BEURTEN; i++) gv = V.speelBeurt(gv, { soort: 'aanval', id: 'berenknuffel' }, () => 0.99).gv
assert.equal(gv.klaar, 'weg'); assert.equal(gv.wild.leven, gv.wild.max)
assert.equal(V.ervaring(gv), 0, 'weggezakt: geen ervaring')
// leven op = open (gewonnen), en ervaring
gv = V.kistGevecht({ soort: 'beer', level: 30 }, K.kistVechter('natuur', 1))
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw' }, () => 0.5)
assert.equal(r.gv.klaar, 'gewonnen'); assert.equal(r.gebeurd.length, 1, 'open: de kist telt niet meer af')
assert.equal(V.ervaring(r.gv), 8)
// verzwakken (kraaien) helpt: daarna meer schade
gv = V.kistGevecht({ soort: 'haan', level: 3 }, K.kistVechter('reis', 3))
const voor = V.speelBeurt(gv, { soort: 'aanval', id: 'pikken' }, () => 0.5).gebeurd[0].schade
const zwak = V.speelBeurt(gv, { soort: 'aanval', id: 'kraaien' }, () => 0.5).gv
assert.ok(V.speelBeurt(zwak, { soort: 'aanval', id: 'pikken' }, () => 0.5).gebeurd[0].schade > voor)

// brullen (aanval omlaag) doet niets bij een kist
assert.equal(V.speelBeurt(gv, { soort: 'aanval', id: 'kraaien' }, () => 0.5).gebeurd[0].effect, 'verdediging-omlaag')
assert.equal(V.speelBeurt(V.kistGevecht({ soort: 'beer', level: 3 }, kist), { soort: 'aanval', id: 'brullen' }, () => 0.5).gebeurd[0].effect, 'niets')

// te doen: met een geomon van hetzelfde level krijg je de meeste kisten open (gewone aanval, en de sterke als die vaak raakt)
const r2 = zaad(11)
for (const level of [1, 5, 25]) for (const soort of ['haan', 'kikker', 'beer']) for (const k of Object.keys(K.KISTEN)) {
  let open = 0
  for (let i = 0; i < 300; i++) {
    let g = V.kistGevecht({ soort, level }, K.kistVechter(k, level))
    const [gewoon, sterk] = V.AANVALLEN_VAN[soort]
    while (!g.klaar) g = V.speelBeurt(g, { soort: 'aanval', id: i % 2 ? gewoon : sterk }, r2).gv
    if (g.klaar === 'gewonnen') open++
  }
  assert.ok(open > 240, `level ${level}: ${soort} krijgt de ${k} meestal open (${open}/300)`)
}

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

// een ei uitbroeden
st = G.kiesEerste({ ...G.legeStand(), tas: { ei: 2 } }, 'haan', 1000)
let u = G.broedUit(st, 2000, reeks(0.99, 0.5))
assert.equal(u.gelukt, true); assert.equal(u.soort, 'beer'); assert.equal(u.st.tas.ei, 1); assert.equal(u.st.geomon.length, 2)
assert.equal(u.st.geomon[1].level, 1); assert.equal(u.st.actief, st.actief, 'je actieve geomon blijft dezelfde')
u = G.broedUit(u.st, 3000, reeks(0.1, 0.5))
assert.equal(u.st.tas.ei, undefined); assert.equal(u.soort, 'haan')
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
// de kist aanvallen: de wilde slaat jou, de kist telt af
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw', doel: 'kist' }, () => 0.5)
const opKist = r.gebeurd.find(g => g.wie === 'mijn')
assert.equal(opKist.doel, 'kist'); assert.ok(opKist.schade > 0)
assert.equal(r.gv.kist.leven, gv.kist.max - opKist.schade); assert.equal(r.gv.wild.leven, r.gv.wild.max, 'de wilde is niet geraakt')
assert.ok(r.gebeurd.some(g => g.wie === 'wild' && g.aanval), 'de wilde valt jou aan'); assert.ok(r.gv.mijn.leven < r.gv.mijn.max)
assert.deepEqual(r.gebeurd.at(-1), { wie: 'kist', over: K.KIST_BEURTEN - 1 })
assert.equal(gv.kist.leven, gv.kist.max, 'het oude gevecht blijft zoals het was')
// de wilde aanvallen (zonder doel): de kist telt toch af
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw' }, () => 0.5)
assert.ok(r.gv.wild.leven < r.gv.wild.max); assert.equal(r.gv.kist.leven, r.gv.kist.max); assert.equal(r.gv.kist.over, K.KIST_BEURTEN - 1)
// de kist open: buit-moment, daarna gewoon verder tegen de wilde (niet meer aftellen)
gv = V.nieuwGevecht({ soort: 'beer', level: 30 }, { soort: 'haan', level: 30 }, K.kistVechter('natuur', 1))
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw', doel: 'kist' }, () => 0.5)
assert.equal(r.gv.kist.open, true); assert.ok(r.gebeurd.some(g => g.wie === 'kist' && g.open)); assert.equal(r.gv.klaar, null)
assert.equal(V.kistErvaring(r.gv), 8); assert.equal(V.kistActief(r.gv), false)
const verder = V.speelBeurt(r.gv, { soort: 'aanval', id: 'klauw', doel: 'kist' }, () => 0.5)
assert.ok(verder.gv.wild.leven < verder.gv.wild.max, 'kist open: je slaat weer de wilde')
assert.ok(!verder.gebeurd.some(g => g.wie === 'kist'))
// de wilde verslagen terwijl de kist er nog ligt: door tegen de kist alleen, daarna pas klaar
gv = V.nieuwGevecht({ soort: 'beer', level: 30 }, { soort: 'haan', level: 1 }, K.kistVechter('roestig', 30))
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw' }, () => 0.5)
assert.equal(r.gv.wild.leven, 0); assert.equal(r.gv.klaar, null); assert.equal(r.gv.wildKlaar, 'gewonnen'); assert.equal(V.wildActief(r.gv), false)
gv = r.gv
let rondes = 0
while (!gv.klaar && rondes++ < 10) {
  r = V.speelBeurt(gv, { soort: 'vang' }, () => 0.5)          // vangen kan niet meer: wordt een klap op de kist
  assert.ok(!r.gebeurd.some(g => g.wie === 'wild'), 'de verslagen wilde doet niets meer')
  assert.ok(!r.gebeurd.some(g => g.vang))
  gv = r.gv
}
assert.equal(gv.klaar, 'gewonnen'); assert.equal(gv.kist.open, true)
// gevangen terwijl de kist er ligt; daarna zakt de kist weg (steeds mis): klaar = gevangen
gv = V.nieuwGevecht({ soort: 'haan', level: 5 }, { soort: 'beer', level: 5 }, K.kistVechter('reis', 5))
r = V.speelBeurt(gv, { soort: 'vang' }, () => 0.01)
assert.equal(r.gv.wildKlaar, 'gevangen'); assert.equal(r.gv.klaar, null)
gv = r.gv
while (!gv.klaar) gv = V.speelBeurt(gv, { soort: 'aanval', id: 'vleugelslag', doel: 'kist' }, () => 0.99).gv
assert.equal(gv.klaar, 'gevangen'); assert.equal(gv.kist.weg, true); assert.equal(V.kistErvaring(gv), 0)
// vluchten: de kist is weg (geen aftellen meer)
r = V.speelBeurt(naast(), { soort: 'vlucht' }, () => 0.5)
assert.equal(r.gv.klaar, 'gevlucht'); assert.ok(!r.gebeurd.some(g => g.wie === 'kist'))
// de kist zakt weg terwijl de wilde er nog is: het gevecht gaat door
gv = naast()
for (let i = 0; i < K.KIST_BEURTEN; i++) gv = V.speelBeurt(gv, { soort: 'verdedig' }, () => 0.99).gv
assert.equal(gv.kist.weg, true); assert.equal(gv.klaar, null)
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw', doel: 'kist' }, () => 0.5)
assert.equal(r.gebeurd.find(g => g.wie === 'mijn').doel, undefined, 'kist weg: je slaat de wilde')
// kans op een kist naast een wilde
const r4 = zaad(9); n = 0
for (let i = 0; i < 10000; i++) if (K.kistNaast(r4)) n++
assert.ok(n > 850 && n < 1150, 'ongeveer 1 op 10: ' + n)

console.log('test-geomon-kist: alles goed')
