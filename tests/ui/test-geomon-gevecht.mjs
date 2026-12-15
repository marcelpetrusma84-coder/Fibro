// test-geomon-gevecht.mjs (1 dec 2026): de gevechten van Geomon (geomongevecht.js) en levels (geomon.js).
//   - waarden per soort en level; schade; missen; verzwakken (niet verder dan 2 keer); genezen (niet boven het maximum)
//   - de snelste valt eerst aan; vangen wordt makkelijker als de wilde verzwakt is; vluchten
//   - eerlijk: 2000 gevechten op hetzelfde level, iedereen wint soms; een gevecht duurt een paar beurten
//   - ervaring en level omhoog; na een gevecht leven over, bij verliezen minder blij; leven komt vanzelf terug
import assert from 'node:assert/strict'

const V = await import(new URL('../../geomongevecht.js', import.meta.url))
const G = await import(new URL('../../geomon.js', import.meta.url))
const reeks = (...xs) => { let i = 0; return () => xs[i++ % xs.length] }   // vaste "toevalsgetallen"
const zaad = s => () => (s = (s * 16807) % 2147483647) / 2147483647          // herhaalbaar toeval

// waarden
assert.deepEqual(V.waarden('beer', 1), { leven: 54, aanval: 13, verdediging: 12, snelheid: 8 })
assert.deepEqual(V.waarden('haan', 3), { leven: 54, aanval: 16, verdediging: 13, snelheid: 15 })
assert.equal(V.waarden('haan', 999).leven, V.waarden('haan', 50).leven, 'niet boven level 50')
for (const s of G.SOORTEN) { assert.ok(V.BASIS[s.id], s.id + ' heeft waarden'); assert.equal(V.AANVALLEN_VAN[s.id].length, 3) }
for (const ids of Object.values(V.AANVALLEN_VAN)) for (const id of ids) assert.ok(V.AANVALLEN[id], id)

// een nieuw gevecht
let gv = V.nieuwGevecht({ soort: 'kikker', level: 2, leven: 50 }, { soort: 'beer', level: 2 })
assert.equal(gv.mijn.max, 52); assert.equal(gv.mijn.leven, 26, 'je begint met het leven dat je geomon nog had')
assert.equal(gv.wild.leven, gv.wild.max)

// schade: verzorgd vs niet verzorgd, en verzwakt
const a = V.nieuwGevecht({ soort: 'haan', level: 3 }, { soort: 'haan', level: 3 })
const s1 = V.schade(a.mijn, a.wild, 40, () => 1)
assert.equal(s1, Math.round(4 * (16 / 13) * V.SCHADE_FACTOR))
assert.ok(V.schade({ ...a.mijn, zwak: true }, a.wild, 40, () => 1) < s1, 'een verwaarloosde geomon doet minder schade')
assert.ok(V.schade(a.mijn, { ...a.wild, trede: { aanval: 0, verdediging: 2 } }, 40, () => 1) > s1, 'verzwakte verdediging = meer schade')
assert.equal(V.schade(a.mijn, a.wild, 1, () => 0), 1, 'altijd minstens 1')

// de snelste eerst: haan (15) is sneller dan beer (10 op level 3)
gv = V.nieuwGevecht({ soort: 'haan', level: 3 }, { soort: 'beer', level: 3 })
let r = V.speelBeurt(gv, { soort: 'aanval', id: 'pikken' }, () => 0.5)
assert.equal(r.gebeurd[0].wie, 'mijn'); assert.equal(r.gebeurd[1].wie, 'wild')
assert.equal(gv.mijn.leven, gv.mijn.max, 'het oude gevecht blijft zoals het was')
gv = V.nieuwGevecht({ soort: 'beer', level: 3 }, { soort: 'haan', level: 3 })
r = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw' }, () => 0.5)
assert.equal(r.gebeurd[0].wie, 'wild', 'de snellere wilde haan gaat voor')
// een onbekende aanval wordt de gewone
assert.equal(V.speelBeurt(gv, { soort: 'aanval', id: 'vuurbal' }, () => 0.5).gebeurd.find(g => g.wie === 'mijn').aanval, 'klauw')

// missen: berenknuffel raakt 70%
gv = V.nieuwGevecht({ soort: 'beer', level: 5 }, { soort: 'kikker', level: 1 })
r = V.speelBeurt(gv, { soort: 'aanval', id: 'berenknuffel' }, reeks(0.95))
const mis = r.gebeurd.find(g => g.wie === 'mijn')
assert.equal(mis.raak, false); assert.equal(r.gv.wild.leven, r.gv.wild.max)

// verzwakken: brullen 2 keer, de derde keer gebeurt er niets
gv = V.nieuwGevecht({ soort: 'beer', level: 30 }, { soort: 'haan', level: 1 })
for (let i = 0; i < 3; i++) {
  r = V.speelBeurt(gv, { soort: 'aanval', id: 'brullen' }, reeks(0.99, 0.5)); gv = r.gv
}
assert.equal(gv.wild.trede.aanval, 2); assert.equal(r.gebeurd.find(g => g.wie === 'mijn').effect, 'niets')

// genezen: nooit boven het maximum
gv = V.nieuwGevecht({ soort: 'kikker', level: 4, leven: 40 }, { soort: 'haan', level: 1 })
r = V.speelBeurt(gv, { soort: 'aanval', id: 'bloemendans' }, reeks(0.99, 0.99))
const genees = r.gebeurd.find(g => g.wie === 'mijn')
assert.ok(genees.genezen > 0)
gv = V.nieuwGevecht({ soort: 'kikker', level: 4 }, { soort: 'haan', level: 1 })
r = V.speelBeurt(gv, { soort: 'aanval', id: 'bloemendans' }, reeks(0.99))
assert.ok(r.gv.mijn.leven <= r.gv.mijn.max)
// maar 2 keer genezen
gv = V.nieuwGevecht({ soort: 'kikker', level: 30, leven: 10 }, { soort: 'haan', level: 1 })
for (let i = 0; i < 3; i++) { r = V.speelBeurt(gv, { soort: 'aanval', id: 'bloemendans' }, reeks(0.99)); gv = r.gv }
assert.equal(gv.mijn.genezen, 2); assert.equal(r.gebeurd.find(g => g.wie === 'mijn').effect, 'op')

// vangen: 20% bij vol leven, tot 90% bijna op; mislukt = de wilde valt aan
gv = V.nieuwGevecht({ soort: 'beer', level: 3 }, { soort: 'haan', level: 3 })
assert.equal(V.vangKans(gv), 0.2)
assert.ok(Math.abs(V.vangKans({ ...gv, wild: { ...gv.wild, leven: 1 } }) - 0.9) < 0.02)
r = V.speelBeurt(gv, { soort: 'vang' }, reeks(0.5, 0.5, 0.5))
assert.equal(r.gebeurd[0].gelukt, false); assert.equal(r.gebeurd[1].wie, 'wild'); assert.equal(r.gv.klaar, null)
r = V.speelBeurt(gv, { soort: 'vang' }, reeks(0.1))
assert.equal(r.gv.klaar, 'gevangen'); assert.equal(r.gebeurd.length, 1)
assert.equal(V.speelBeurt(gv, { soort: 'vlucht' }).gv.klaar, 'gevlucht')
assert.equal(V.speelBeurt(r.gv, { soort: 'vlucht' }).gebeurd.length, 0, 'na afloop gebeurt er niets meer')

// eerlijk: 2000 gevechten op hetzelfde level, de speler kiest zoals de computer
const rnd = zaad(42)
const uitslag = { gewonnen: 0, verloren: 0 }, beurten = []
for (let i = 0; i < 2000; i++) {
  const soorten = ['haan', 'kikker', 'beer']
  const level = 1 + Math.floor(rnd() * 10)
  let g = V.nieuwGevecht({ soort: soorten[i % 3], level }, { soort: soorten[Math.floor(i / 3) % 3], level })
  while (!g.klaar && g.beurt < 60) g = V.speelBeurt(g, { soort: 'aanval', id: V.computerKeuze(g, 'mijn', rnd) }, rnd).gv
  assert.ok(g.klaar, 'elk gevecht is binnen 60 beurten klaar')
  uitslag[g.klaar]++; beurten.push(g.beurt)
}
const gem = beurten.reduce((x, y) => x + y, 0) / beurten.length
assert.ok(uitslag.gewonnen > 600 && uitslag.verloren > 600, 'ongeveer eerlijk: ' + JSON.stringify(uitslag))
assert.ok(gem >= 3 && gem <= 7, 'een gevecht duurt een paar beurten (gemiddeld ' + gem.toFixed(1) + ')')
// elke soort wint soms van elke andere
for (const x of ['haan', 'kikker', 'beer']) for (const y of ['haan', 'kikker', 'beer']) {
  let w = 0
  for (let i = 0; i < 200; i++) {
    let g = V.nieuwGevecht({ soort: x, level: 5 }, { soort: y, level: 5 })
    while (!g.klaar) g = V.speelBeurt(g, { soort: 'aanval', id: V.computerKeuze(g, 'mijn', rnd) }, rnd).gv
    if (g.klaar === 'gewonnen') w++
  }
  assert.ok(w > 40 && w < 160, x + ' tegen ' + y + ': ' + w + ' van de 200 gewonnen')
}
// wild level rond het jouwe
assert.equal(V.wildLevel(5, () => 0), 4); assert.equal(V.wildLevel(5, () => 0.99), 6); assert.equal(V.wildLevel(1, () => 0), 1)

// ervaring
assert.equal(V.ervaring({ klaar: 'gewonnen', wild: { level: 3 } }), 45)
assert.equal(V.ervaring({ klaar: 'gevangen', wild: { level: 3 } }), 25)
assert.equal(V.ervaring({ klaar: 'gevlucht', wild: { level: 3 } }), 0)

// levels: 60 xp nodig voor level 2, 80 voor level 3
let x = G.verdienXp({ level: 1, xp: 0 }, 59); assert.deepEqual([x.g.level, x.g.xp, x.omhoog], [1, 59, 0])
x = G.verdienXp({ level: 1, xp: 0 }, 150); assert.deepEqual([x.g.level, x.g.xp, x.omhoog], [3, 10, 2])
x = G.verdienXp({ level: 50, xp: 0 }, 99999); assert.equal(x.g.level, 50)

// na een gevecht
const T0 = Date.UTC(2026, 11, 1, 12)
let st = G.kiesEerste(G.legeStand(), 'beer', T0)
const id = st.actief
let n = G.naGevecht(st, id, { leven: 37, xp: 70 }, T0)
assert.deepEqual([G.actieve(n.st).leven, G.actieve(n.st).level, G.actieve(n.st).xp, n.omhoog], [37, 2, 10, 1])
n = G.naGevecht(n.st, id, { leven: 0, xp: 5, verloren: true }, T0)
assert.equal(G.actieve(n.st).leven, 0); assert.equal(G.actieve(n.st).blij, 80 - G.BLIJ_NA_VERLIES, 'verloren: wat minder blij (v23: BLIJ_NA_VERLIES)')
// leven komt terug: 2 uur in het verblijf = 30
assert.equal(G.actieve(G.bijwerken(n.st, T0 + 2 * 3600000)).leven, 30)
assert.equal(G.actieve(G.bijwerken(G.zetVrij(n.st, true, T0), T0 + 2 * 3600000)).leven, 16, 'vrij: 8 per uur')
assert.equal(G.actieve(G.bijwerken(n.st, T0 + 20 * 3600000)).leven, 100)
// vangen met level en leven
st = G.vang(st, 'haan', T0, () => 0.3, { level: 4, leven: 22 })
const haan = st.geomon.find(g => g.soort === 'haan')
assert.deepEqual([haan.level, haan.leven, haan.xp], [4, 22, 0])
// oude opslag zonder level: level 1, vol leven
const oud = G.leesStand({ geomon: [{ id: 'o', soort: 'kikker', buik: 50, blij: 50, schoon: 50 }] }, T0)
assert.deepEqual([oud.geomon[0].level, oud.geomon[0].xp, oud.geomon[0].leven], [1, 0, 100])
// wisselen (2 dec 2026): de nieuwe komt erin zonder verzwakkingen, en de wilde valt hem meteen aan (dat kost je beurt)
{
  let w = V.nieuwGevecht({ soort: 'haan', level: 3 }, { soort: 'beer', level: 3 })
  const kik = { ...V.vechter('kikker', 5, 60), trede: { aanval: 2, verdediging: 1 } }
  const r1 = V.speelBeurt(w, { soort: 'wissel', vechter: kik }, () => 0.5)
  assert.equal(r1.gv.mijn.soort, 'kikker'); assert.equal(r1.gv.mijn.level, 5)
  assert.deepEqual(r1.gv.mijn.trede, { aanval: 0, verdediging: 0 }, 'verzwakkingen weg na wisselen')
  assert.deepEqual(r1.gebeurd.map(g => g.wissel ? 'wissel' : g.wie), ['wissel', 'wild'], 'eerst wisselen, dan de wilde')
  assert.ok(r1.gv.mijn.leven < kik.leven, 'de nieuwe wordt geraakt'); assert.equal(r1.gv.wild.leven, r1.gv.wild.max)
  assert.equal(w.mijn.soort, 'haan', 'het oude gevecht blijft hetzelfde')
  // een uitgeputte kan niet wisselen: dan gewoon aanvallen
  assert.equal(V.speelBeurt(w, { soort: 'wissel', vechter: { ...kik, leven: 0 } }, () => 0.5).gv.mijn.soort, 'haan')
  // uitgeput: stuurIn zet het gevecht voort zonder extra aanval van de wilde
  w = { ...w, mijn: { ...w.mijn, leven: 0 }, klaar: 'verloren' }
  const v = V.stuurIn(w, kik)
  assert.equal(v.klaar, null); assert.equal(v.mijn.soort, 'kikker'); assert.equal(v.mijn.leven, kik.leven)
  assert.equal(V.stuurIn(v, kik), v, 'alleen als je verloren hebt')
  assert.equal(V.stuurIn(w, { ...kik, leven: 0 }), w)
}
// verdedigen (v4): altijd eerst, de helft van de schade, opladen tot 3; de lading maakt je volgende aanval sterker
{
  const basis = V.nieuwGevecht({ soort: 'beer', level: 5 }, { soort: 'haan', level: 5 })   // de wilde haan is sneller
  const gewoon = V.speelBeurt(basis, { soort: 'aanval', id: 'brullen' }, () => 0.5)          // brullen: geen schade van mij
  const raak = gewoon.gebeurd.find(g => g.wie === 'wild').schade
  const r = V.speelBeurt(basis, { soort: 'verdedig' }, () => 0.5)
  assert.deepEqual(r.gebeurd.map(g => g.verdedig ? 'verdedig' : g.wie), ['verdedig', 'wild'], 'verdedigen gaat altijd eerst')
  const klap = r.gebeurd[1]
  assert.ok(klap.geblokt && klap.schade < raak && klap.schade >= Math.floor(raak * V.VERDEDIG) - 1, 'de helft komt door (' + klap.schade + ' van ' + raak + ')')
  assert.equal(r.gv.mijn.lading, 1); assert.equal(r.gv.mijn.verdedigt, false, 'het schild zakt na de beurt')
  assert.equal(r.gv.wild.leven, r.gv.wild.max)
  assert.equal(basis.mijn.lading, 0, 'het oude gevecht blijft hetzelfde')
  // opladen tot 3, niet verder
  let gv = basis
  for (let i = 0; i < 5; i++) gv = V.speelBeurt(gv, { soort: 'verdedig' }, () => 0.5).gv
  assert.equal(gv.mijn.lading, V.MAX_LADING)
  // de volgende aanval die raakt: 75% sterker, daarna is de lading op
  const vol = V.speelBeurt(gv, { soort: 'aanval', id: 'klauw' }, () => 0.5)
  const zonder = V.speelBeurt({ ...gv, mijn: { ...gv.mijn, lading: 0 } }, { soort: 'aanval', id: 'klauw' }, () => 0.5)
  const mijnKlap = x => x.gebeurd.find(g => g.wie === 'mijn')
  assert.equal(mijnKlap(vol).opgeladen, 3)
  assert.ok(mijnKlap(vol).schade >= Math.round(mijnKlap(zonder).schade * 1.6), 'opgeladen doet veel meer schade (' + mijnKlap(vol).schade + ' tegen ' + mijnKlap(zonder).schade + ')')
  assert.equal(vol.gv.mijn.lading, 0, 'lading op na de aanval')
  // missen of verzwakken gebruikt de lading niet
  const mis = V.speelBeurt(gv, { soort: 'aanval', id: 'berenknuffel' }, () => 0.99)
  assert.equal(mijnKlap(mis).raak, false); assert.equal(mis.gv.mijn.lading, 3, 'mis: lading blijft')
  assert.equal(V.speelBeurt(gv, { soort: 'aanval', id: 'brullen' }, () => 0.5).gv.mijn.lading, 3, 'brullen: lading blijft')
  // wisselen: lading weg
  const kik = V.vechter('kikker', 5)
  assert.equal(V.speelBeurt(gv, { soort: 'wissel', vechter: { ...kik, lading: 2 } }, () => 0.5).gv.mijn.lading, 0)
  // vechters van nu hebben een lege lading
  assert.equal(V.vechter('haan', 3).lading, 0)
}
// types (v5): water wint van veld, veld van bos; immuun voor je eigen type; de computer kiest geen aanval die niets doet
{
  assert.equal(V.typeFactor('water', 'haan'), V.SUPER); assert.equal(V.typeFactor('veld', 'kikker'), V.NIET_ZO)
  assert.equal(V.typeFactor('veld', 'beer'), V.SUPER); assert.equal(V.typeFactor('bos', 'haan'), V.NIET_ZO); assert.equal(V.typeFactor('water', 'beer'), 1)
  assert.equal(V.typeFactor('water', 'kikker'), 0, 'immuun voor je eigen type'); assert.equal(V.typeFactor(undefined, 'kikker'), 1)
  for (const [s, l] of Object.entries(V.AANVALLEN_VAN)) if (s !== 'ei') assert.ok(V.TYPES[V.AANVALLEN[l[1]].type], l[1] + ' heeft een type')   // 15 dec 2026: het ei heeft geen type
  // immuun: geen schade, en de lading blijft
  let gv = V.nieuwGevecht({ soort: 'kikker', level: 5 }, { soort: 'kikker', level: 5 })
  gv = { ...gv, mijn: { ...gv.mijn, lading: 2 } }
  const r = V.speelBeurt(gv, { soort: 'aanval', id: 'waterstraal' }, () => 0.5)
  const mijn = r.gebeurd.find(g => g.wie === 'mijn')
  assert.equal(mijn.effectief, 'immuun'); assert.equal(mijn.schade, 0); assert.equal(r.gv.wild.leven, r.gv.wild.max); assert.equal(r.gv.mijn.lading, 2)
  // super effectief: meer schade dan dezelfde aanval zonder type-voordeel
  const tegenHaan = V.speelBeurt(V.nieuwGevecht({ soort: 'kikker', level: 5 }, { soort: 'haan', level: 5 }), { soort: 'aanval', id: 'waterstraal' }, () => 0.5)
  assert.equal(tegenHaan.gebeurd.find(g => g.wie === 'mijn').effectief, 'super')
  const a = V.vechter('kikker', 5), h = V.vechter('haan', 5)
  assert.ok(V.schade(a, h, 55, () => 1, 'water') > V.schade(a, h, 55, () => 1), 'super effectief doet meer')
  // de wilde kikker gebruikt geen waterstraal tegen jouw kikker
  for (let i = 0; i < 50; i++) assert.notEqual(V.computerKeuze(gv, 'wild', zaad(i + 1)), 'waterstraal')
  // verdedigen: g.opgevangen + g.schade = de klap zonder schild
  const b = V.nieuwGevecht({ soort: 'beer', level: 5 }, { soort: 'haan', level: 5 })
  const k = V.speelBeurt(b, { soort: 'verdedig' }, () => 0.5).gebeurd[1]
  const vol = V.speelBeurt(b, { soort: 'aanval', id: 'brullen' }, () => 0.5).gebeurd.find(g => g.wie === 'wild').schade
  assert.equal(k.opgevangen + k.schade, vol, 'opgevangen ' + k.opgevangen + ' + ' + k.schade + ' = ' + vol)
}
// v10 (4 dec 2026): de wilde verdedigt soms
{
  const vol = V.nieuwGevecht({ soort: 'haan', level: 5 }, { soort: 'haan', level: 5 })
  assert.equal(V.computerVerdedigt(vol, 'wild', () => 0), false, 'vol leven en jij niet opgeladen: niet verdedigen')
  const op = { ...vol, mijn: { ...vol.mijn, lading: 1 } }
  assert.equal(V.computerVerdedigt(op, 'wild', () => 0.3), true, 'jij bent opgeladen: hij blokt vaak')
  assert.equal(V.computerVerdedigt(op, 'wild', () => 0.6), false)
  const moe = { ...vol, wild: { ...vol.wild, leven: Math.floor(vol.wild.max * 0.5) } }
  assert.equal(V.computerVerdedigt(moe, 'wild', () => 0.05), true, 'al wat leven kwijt: soms')
  assert.equal(V.computerVerdedigt({ ...moe, wild: { ...moe.wild, vorigeVerdedig: true } }, 'wild', () => 0), false, 'nooit twee keer achter elkaar')
  // in een beurt: hij gaat eerst, jouw aanval doet de helft, hij valt niet aan en laadt op
  const r = V.speelBeurt(op, { soort: 'aanval', id: 'pikken' }, () => 0.3)
  assert.deepEqual(r.gebeurd[0], { wie: 'wild', verdedig: true, lading: 1 })
  const raak = r.gebeurd.find(g => g.wie === 'mijn')
  assert.ok(raak.geblokt && raak.opgevangen > 0, 'jouw aanval wordt half opgevangen')
  assert.ok(!r.gebeurd.some(g => g.wie === 'wild' && g.aanval), 'de wilde valt deze beurt niet aan')
  assert.equal(r.gv.wild.verdedigt, false, 'na de beurt staat hij weer gewoon')
  assert.equal(r.gv.wild.lading, 1)
  const r2 = V.speelBeurt(r.gv, { soort: 'aanval', id: 'pikken' }, () => 0)
  assert.ok(!r2.gebeurd.some(g => g.wie === 'wild' && g.verdedig), 'niet twee beurten achter elkaar')
  const vlucht = V.speelBeurt(op, { soort: 'vlucht' }, () => 0)
  assert.ok(!vlucht.gebeurd.some(g => g.verdedig), 'vluchten: hij verdedigt niet')
}
console.log('test-geomon-gevecht: ' + JSON.stringify(uitslag) + ', gemiddeld ' + gem.toFixed(1) + ' beurten')
