// test-geomon-dubbel.mjs (10 dec 2026, Marcel): 2 tegen 2 bij Geomon (geomondubbel.js).
//   - afwisselend: alleen met 2 of meer fitte geomon, dan de helft van de keren
//   - je kiest tegen wie: je aanval gaat naar die tegenstander; is hij al klaar, dan naar de ander
//   - de snelste eerst, verdedigen eerst; elke wilde valt een van jouw twee aan
//   - vangen kost de hele beurt; vluchten = klaar
//   - een kist naast een wilde: Slaan doet schade, Openen in het gele stuk, aftellen en wegzakken
//   - alle tegenstanders klaar = gewonnen; jouw twee op = verloren; vervangen haalt je terug in het gevecht
//   - ervaring per verslagen/gevangen tegenstander, verdeeld over je twee
import assert from 'node:assert/strict'
const D = await import(new URL('../../geomondubbel.js', import.meta.url))
const K = await import(new URL('../../geomonkist.js', import.meta.url))
const reeks = (...xs) => { let i = 0; return () => xs[i++ % xs.length] }

assert.equal(D.dubbelNu(1, () => 0), false, 'met één geomon altijd 1 tegen 1')
assert.equal(D.dubbelNu(2, () => 0.2), true)
assert.equal(D.dubbelNu(3, () => 0.8), false, 'afwisselend')

// ---- tegen wie ----
let gv = D.nieuwDubbel([{ soort: 'beer', level: 10 }, { soort: 'haan', level: 10 }], [{ soort: 'kikker', level: 5 }, { soort: 'haan', level: 5 }])
assert.equal(gv.mijn.length, 2); assert.equal(gv.tegen.length, 2)
let r = D.speelDubbel(gv, [{ soort: 'aanval', id: gv.mijn[0].aanvallen[0], doel: 1 }, { soort: 'aanval', id: gv.mijn[1].aanvallen[0], doel: 1 }], () => 0.5)
const mijnAanvallen = r.gebeurd.filter(g => g.wie === 'mijn' && g.aanval)
assert.equal(mijnAanvallen.length, 2, 'allebei jouw geomon doen iets')
assert.ok(mijnAanvallen.every(g => g.doel === 1), 'allebei op de gekozen tegenstander')
assert.ok(r.gv.tegen[1].leven < r.gv.tegen[1].max && r.gv.tegen[0].leven === r.gv.tegen[0].max, 'alleen nummer 2 is geraakt')
const tegenAanvallen = r.gebeurd.filter(g => g.wie === 'tegen' && g.aanval)
assert.equal(tegenAanvallen.length, 2, 'allebei de wilde vallen aan')
assert.ok(tegenAanvallen.every(g => g.doel === 0 || g.doel === 1))
// de snelste eerst: haan (13) en kikker (12) op level 5 tegen beer en haan op 10 -> jouw haan (snelheid 22) gaat eerst
assert.equal(r.gebeurd.find(g => g.aanval).wie, 'mijn')

// verslagen: de volgende aanval gaat naar de ander
gv = D.nieuwDubbel([{ soort: 'beer', level: 30 }, { soort: 'beer', level: 30 }], [{ soort: 'haan', level: 1 }, { soort: 'kikker', level: 1 }])
r = D.speelDubbel(gv, [{ soort: 'aanval', id: 'klauw', doel: 0 }, { soort: 'aanval', id: 'klauw', doel: 0 }], () => 0.5)
assert.ok(r.gebeurd.some(g => g.wie === 'tegen' && g.i === 0 && g.verslagen), 'de haan is verslagen')
const tweede = r.gebeurd.filter(g => g.wie === 'mijn' && g.aanval)
if (tweede.length === 2) assert.equal(tweede[1].doel, 1, 'de tweede aanval gaat naar de kikker')

// verdedigen gaat eerst en laadt op
gv = D.nieuwDubbel([{ soort: 'haan', level: 5 }, { soort: 'kikker', level: 5 }], [{ soort: 'beer', level: 5 }, { soort: 'beer', level: 5 }])
r = D.speelDubbel(gv, [{ soort: 'verdedig' }, { soort: 'verdedig' }], () => 0.9)
assert.equal(r.gebeurd[0].verdedig, true); assert.equal(r.gv.mijn[0].lading, 1); assert.equal(r.gv.mijn[1].lading, 1)
assert.ok(r.gebeurd.filter(g => g.wie === 'tegen' && g.aanval && g.raak && g.schade).every(g => g.geblokt), 'de schade komt maar half door')
assert.ok(!r.gv.mijn[0].verdedigt, 'na de beurt is het schild weer weg')

// vangen = de hele beurt
gv = D.nieuwDubbel([{ soort: 'haan', level: 5 }, { soort: 'kikker', level: 5 }], [{ soort: 'beer', level: 5 }, { soort: 'haan', level: 5 }])
r = D.speelDubbel(gv, [{ soort: 'vang', doel: 1 }], () => 0.01)
assert.ok(r.gebeurd.some(g => g.vang && g.gelukt && g.doel === 1)); assert.equal(r.gv.tegen[1].klaar, 'gevangen')
assert.equal(r.gebeurd.filter(g => g.wie === 'mijn' && g.aanval).length, 0, 'vangen: geen aanvallen van jou')
assert.equal(r.gv.klaar, null, 'de beer is er nog')
r = D.speelDubbel(gv, [{ soort: 'vlucht' }])
assert.equal(r.gv.klaar, 'gevlucht')

// ---- een wilde met een kist ernaast ----
gv = D.nieuwDubbel([{ soort: 'haan', level: 5 }, { soort: 'kikker', level: 5 }], [{ soort: 'beer', level: 5 }, K.kistVechter('roestig', 5)])
assert.ok(gv.tegen[1].kist)
r = D.speelDubbel(gv, [{ soort: 'kist', actie: 'slaan', doel: 1 }, { soort: 'aanval', id: gv.mijn[1].aanvallen[0], doel: 1 }], () => 0.5)
const kistKlappen = r.gebeurd.filter(g => g.kistActie)
assert.equal(kistKlappen.length, 2, 'een gewone aanval op een kist telt als Slaan')
assert.ok(r.gv.tegen[1].leven < r.gv.tegen[1].max)
assert.ok(r.gebeurd.some(g => g.wie === 'tegen' && g.i === 1 && g.kist && g.over === gv.tegen[1].over - 1), 'de kist zakt een stukje weg')
assert.ok(!r.gebeurd.some(g => g.wie === 'tegen' && g.i === 1 && g.aanval), 'een kist slaat niet terug')
// openen in het gele stuk
let gk = structuredClone(gv); gk.tegen[1].leven = Math.ceil(gk.tegen[1].max * 0.1)
r = D.speelDubbel(gk, [{ soort: 'openen', doel: 1 }, { soort: 'verdedig' }], () => 0.5)
assert.ok(r.gebeurd.some(g => g.openen && g.gelukt)); assert.equal(r.gv.tegen[1].open, true)
// wegzakken
gk = structuredClone(gv); gk.tegen[1].over = 1
r = D.speelDubbel(gk, [{ soort: 'verdedig' }, { soort: 'verdedig' }], () => 0.9)
assert.equal(r.gv.tegen[1].weg, true)

// ---- gewonnen, verloren, vervangen ----
gv = D.nieuwDubbel([{ soort: 'beer', level: 40 }, { soort: 'beer', level: 40 }], [{ soort: 'haan', level: 1 }, { soort: 'haan', level: 1 }])
for (let n = 0; n < 10 && !gv.klaar; n++) gv = D.speelDubbel(gv, [{ soort: 'aanval', id: 'klauw', doel: 0 }, { soort: 'aanval', id: 'klauw', doel: 1 }], () => 0.5).gv
assert.equal(gv.klaar, 'gewonnen')
assert.equal(D.ervaringDubbel(gv), Math.ceil(2 * (15 + 10) / 2), 'ervaring van twee verslagen, verdeeld over je twee')

gv = D.nieuwDubbel([{ soort: 'haan', level: 1, leven: 5 }, { soort: 'haan', level: 1, leven: 5 }], [{ soort: 'beer', level: 30 }, { soort: 'beer', level: 30 }])
for (let n = 0; n < 10 && !gv.klaar; n++) gv = D.speelDubbel(gv, [{ soort: 'verdedig' }, { soort: 'verdedig' }], reeks(0.9, 0.3, 0.7)).gv
assert.equal(gv.klaar, 'verloren')
assert.equal(D.ervaringDubbel(gv), 5)
const terug = D.vervang(gv, 0, D.nieuwDubbel([{ soort: 'kikker', level: 3 }], []).mijn[0])
assert.equal(terug.klaar, null, 'een nieuwe geomon erin: het gevecht gaat door')
assert.equal(D.mijnActief(terug).length, 1)
assert.equal(D.vervang(terug, 0, terug.mijn[0]), terug, 'wie nog vecht vervang je niet')
console.log('geomondubbel: goed')

// ---- de Arena: twee spelers ----
{
  let a = D.nieuwDubbel([{ soort: 'beer', level: 10 }, { soort: 'haan', level: 10 }], [{ soort: 'kikker', level: 10 }, { soort: 'haan', level: 10 }])
  let r = D.speelRondeDubbel(a, [{ soort: 'aanval', id: 'klauw', doel: 1 }, { soort: 'verdedig' }], [{ soort: 'aanval', id: a.tegen[0].aanvallen[0], doel: 0 }, { soort: 'aanval', id: a.tegen[1].aanvallen[0], doel: 1 }], () => 0.5)
  assert.ok(r.gebeurd[0].verdedig && r.gebeurd[0].wie === 'mijn' && r.gebeurd[0].i === 1, 'verdedigen eerst')
  assert.ok(r.gebeurd.some(g => g.wie === 'mijn' && g.aanval === 'klauw' && g.doel === 1), 'speler 1 valt nummer 2 aan')
  assert.ok(r.gebeurd.some(g => g.wie === 'tegen' && g.i === 0 && g.doel === 0), 'speler 2 valt nummer 1 aan')
  assert.equal(r.gv.klaar, null)
  r = D.speelRondeDubbel(a, [{ soort: 'opgeven' }], [])
  assert.equal(r.gv.klaar, 'verloren', 'speler 1 geeft op: speler 2 wint')
  a = D.nieuwDubbel([{ soort: 'beer', level: 40 }, { soort: 'beer', level: 40 }], [{ soort: 'haan', level: 1 }, { soort: 'haan', level: 1 }])
  for (let n = 0; n < 10 && !a.klaar; n++) a = D.speelRondeDubbel(a, [{ soort: 'aanval', id: 'klauw', doel: 0 }, { soort: 'aanval', id: 'klauw', doel: 1 }], D.computerKeuzesDubbel(a, 'tegen', () => 0.5), () => 0.5).gv
  assert.equal(a.klaar, 'gewonnen')
  const ck = D.computerKeuzesDubbel(D.nieuwDubbel([{ soort: 'beer', level: 5 }, { soort: 'haan', level: 5 }], [{ soort: 'kikker', level: 5 }, { soort: 'haan', level: 5 }]), 'tegen', () => 0.3)
  assert.equal(ck.length, 2); assert.ok(ck.every(k => k.soort === 'aanval' && (k.doel === 0 || k.doel === 1)))
  console.log('geomondubbel arena: goed')
}

// ---- wisselen (vegen) kost de beurt van die geomon ----
{
  const gv = D.nieuwDubbel([{ soort: 'haan', level: 5 }, { soort: 'kikker', level: 5 }], [{ soort: 'beer', level: 5 }, { soort: 'haan', level: 5 }])
  const nieuw = D.nieuwDubbel([{ soort: 'beer', level: 7 }], []).mijn[0]
  const r = D.speelDubbel(gv, [{ soort: 'wissel', vechter: nieuw }, { soort: 'aanval', id: gv.mijn[1].aanvallen[0], doel: 0 }], () => 0.5)
  assert.equal(r.gebeurd[0].wissel, true); assert.equal(r.gv.mijn[0].soort, 'beer')
  assert.equal(r.gebeurd.filter(g => g.wie === 'mijn' && g.aanval).length, 1, 'de nieuwe valt deze beurt niet aan')
  console.log('geomondubbel wissel: goed')
}

// ---- samen met een vriend: ieder zijn eigen geomon ----
{
  const gv = D.nieuwDubbel([{ soort: 'haan', level: 5 }, { soort: 'kikker', level: 5 }], [{ soort: 'beer', level: 5 }, { soort: 'haan', level: 5 }])
  let r = D.speelDubbel(gv, [{ soort: 'aanval', id: gv.mijn[0].aanvallen[0], doel: 0 }, { soort: 'vang', doel: 1 }], () => 0.01, { samen: true })
  assert.ok(r.gebeurd.some(g => g.vang && g.i === 1 && g.gelukt)); assert.equal(r.gv.tegen[1].vanger, 1, 'je vriend ving hem')
  assert.ok(r.gebeurd.some(g => g.wie === 'mijn' && g.i === 0 && g.aanval), 'en jij viel gewoon aan')
  r = D.speelDubbel(gv, [{ soort: 'aanval', id: gv.mijn[0].aanvallen[0], doel: 0 }, { soort: 'vlucht' }], () => 0.5, { samen: true })
  assert.equal(r.gv.klaar, 'gevlucht', 'een van jullie vlucht: allebei weg')
  console.log('geomondubbel samen: goed')
}
