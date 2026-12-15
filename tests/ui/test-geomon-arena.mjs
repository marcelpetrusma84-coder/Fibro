// test-geomon-arena.mjs (1 dec 2026): Geomon Arena (fase 5) - twee spelers tegen elkaar, ruilen, belonen, de computer.
//   - speelRonde: beide aanvallen, de snelste eerst, opgeven, even snel = toeval; eerlijk tussen twee gelijke geomon
//   - ruil: jouw geomon weg, die van je vriend erbij (nieuw id, gecontroleerd), nooit twee keer dezelfde ruil
//   - beloon: ervaring en munten, het leven blijft; de computer kiest een geomon op jouw level en een aanval
import assert from 'node:assert/strict'

const V = await import(new URL('../../geomongevecht.js', import.meta.url))
const G = await import(new URL('../../geomon.js', import.meta.url))
const B = await import(new URL('../../geomonarena.js', import.meta.url))
const reeks = (...xs) => { let i = 0; return () => xs[i++ % xs.length] }
const zaad = s => () => (s = (s * 16807) % 2147483647) / 2147483647

// ---- speelRonde ----
let gv = V.nieuwGevecht({ soort: 'haan', level: 5 }, { soort: 'beer', level: 5 })
let r = V.speelRonde(gv, { soort: 'aanval', id: 'pikken' }, { soort: 'aanval', id: 'klauw' }, () => 0.5)
assert.deepEqual(r.gebeurd.map(g => [g.wie, g.aanval]), [['mijn', 'pikken'], ['wild', 'klauw']], 'de snellere haan eerst')
assert.ok(r.gv.mijn.leven < gv.mijn.max && r.gv.wild.leven < gv.wild.max)
r = V.speelRonde(gv, { soort: 'aanval', id: 'pikken' }, { soort: 'opgeven' })
assert.equal(r.gv.klaar, 'gewonnen'); assert.equal(r.gebeurd[0].opgeven, true)
r = V.speelRonde(gv, { soort: 'opgeven' }, { soort: 'aanval', id: 'klauw' })
assert.equal(r.gv.klaar, 'verloren')
// even snel: het toeval
gv = V.nieuwGevecht({ soort: 'kikker', level: 3 }, { soort: 'kikker', level: 3 })
assert.equal(V.speelRonde(gv, { soort: 'aanval', id: 'tongzweep' }, { soort: 'aanval', id: 'tongzweep' }, reeks(0.1, 0.5)).gebeurd[0].wie, 'mijn')
assert.equal(V.speelRonde(gv, { soort: 'aanval', id: 'tongzweep' }, { soort: 'aanval', id: 'tongzweep' }, reeks(0.9, 0.5)).gebeurd[0].wie, 'wild')
// eerlijk: twee gelijke geomon, allebei als de computer
const rnd = zaad(7); let w1 = 0
for (let i = 0; i < 600; i++) {
  let g = V.nieuwGevecht({ soort: 'kikker', level: 4 }, { soort: 'kikker', level: 4 })
  while (!g.klaar && g.beurt < 80) g = V.speelRonde(g, { id: V.computerKeuze(g, 'mijn', rnd) }, { id: V.computerKeuze(g, 'wild', rnd) }, rnd).gv
  assert.ok(g.klaar)
  if (g.klaar === 'gewonnen') w1++
}
assert.ok(w1 > 240 && w1 < 360, 'gelijke geomon: ongeveer de helft gewonnen (' + w1 + ' van 600)')
assert.equal(V.speelRonde({ ...gv, klaar: 'gewonnen' }, {}, {}).gebeurd.length, 0)

// ---- ruilen ----
const T0 = Date.UTC(2026, 11, 1, 12)
let a = G.kiesEerste(G.legeStand(), 'kikker', T0)
a = G.vang(a, 'beer', T0, () => 0.3, { level: 6, leven: 50 })
const beer = a.geomon[1]
const vanVriend = G.deelbaar({ id: 'x1', soort: 'haan', naam: 'Kukel', level: 9, xp: 12, leven: 80, buik: 70, blij: 60, schoon: 50 })
let res = G.ruil(a, beer.id, vanVriend, 'ruil-1', T0)
assert.equal(res.gelukt, true)
assert.ok(!res.st.geomon.some(g => g.id === beer.id), 'de beer is weg')
const haan = res.st.geomon.find(g => g.soort === 'haan')
assert.deepEqual([haan.naam, haan.level, haan.xp, haan.leven], ['Kukel', 9, 12, 80])
assert.notEqual(haan.id, 'x1', 'een nieuw id')
assert.equal(res.st.actief, a.actief, 'je actieve kikker blijft actief')
assert.equal(G.ruil(res.st, haan.id, vanVriend, 'ruil-1', T0).reden, 'al', 'dezelfde ruil nooit twee keer')
assert.equal(G.ruil(res.st, 'bestaat-niet', vanVriend, 'ruil-2', T0).reden, 'weg')
// je actieve geomon ruilen: de nieuwe wordt actief, en gaat naar het verblijf
let b = G.zetVrij(G.kiesEerste(G.legeStand(), 'beer', T0), true, T0)
res = G.ruil(b, b.actief, vanVriend, 'ruil-3', T0)
assert.equal(G.actieve(res.st).soort, 'haan'); assert.equal(res.st.vrij, false)
// rommel van een vriend wordt rechtgezet
res = G.ruil(b, b.actief, { soort: 'haan', level: 999, leven: 500 }, 'ruil-4', T0)
assert.equal(G.actieve(res.st).level, 50); assert.equal(G.actieve(res.st).leven, 100)
assert.equal(G.ruil(b, b.actief, { soort: 'eenhoorn' }, 'ruil-5', T0).gelukt, false)
// de ruilen worden onthouden
assert.deepEqual(G.leesStand(JSON.stringify(res.st), T0).ruilen, ['ruil-4'])

// ---- belonen ----
let c = G.kiesEerste(G.legeStand(), 'kikker', T0)
c = G.naGevecht(c, c.actief, { leven: 40 }, T0).st
const n = G.beloon(c, c.actief, { xp: 70, munten: 3 }, T0)
assert.deepEqual([G.actieve(n.st).level, G.actieve(n.st).xp, G.actieve(n.st).leven, n.st.munten, n.omhoog], [2, 10, 40, 13, 1])
assert.equal(G.beloon(c, 'nee', { xp: 5 }, T0).st, c)

// ---- de computer ----
assert.equal(B.kiesComputerMon(5, 'makkelijk', () => 0).level, 3)
assert.equal(B.kiesComputerMon(5, 'moeilijk', () => 0).level, 7)
assert.equal(B.kiesComputerMon(1, 'makkelijk', () => 0).level, 1)
assert.ok(G.soort(B.kiesComputerMon(5, 'normaal', () => 0.99).soort))
const gestuurd = []
const bot = B.bot({ stuur: (e, p) => gestuurd.push([e, p]), niveau: 'normaal', isDicht: () => false })
bot.ontvang('stand', { spelId: 1, staat: { fase: 'kiezen', modus: 'vecht', mon: { 1: { level: 4 }, 2: null } } })
await new Promise(r => setTimeout(r, 900))
assert.equal(gestuurd[0][0], 'actie'); assert.equal(gestuurd[0][1].soort, 'kies'); assert.equal(gestuurd[0][1].mon.level, 4)
const gv2 = V.nieuwGevecht({ soort: 'kikker', level: 4 }, { soort: 'beer', level: 4 })
bot.ontvang('stand', { spelId: 1, staat: { fase: 'vechten', gv: JSON.parse(JSON.stringify(gv2)), ronde: 2, gekozen: { 1: true, 2: false }, mon: {} } })
await new Promise(r => setTimeout(r, 900))
assert.equal(gestuurd[1][1].soort, 'aanval'); assert.ok(V.AANVALLEN_VAN.beer.includes(gestuurd[1][1].id)); assert.equal(gestuurd[1][1].ronde, 2)
bot.ontvang('stand', { spelId: 1, staat: { fase: 'vechten', gv: gv2, ronde: 2, gekozen: { 1: true, 2: true }, mon: {} } })
await new Promise(r => setTimeout(r, 900))
assert.equal(gestuurd.length, 2, 'al gekozen: niets meer sturen')
bot.stop()
console.log('test-geomon-arena: twee spelers, ruilen, belonen en de computer kloppen (' + w1 + '/600)')
