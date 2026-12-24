// Sudoku (24 dec 2026): de puzzelmaker en de regels in sudoku.js (overgenomen uit sudoku-js van Thomas Baruchel, MIT).
import assert from 'node:assert/strict'
import * as S from '../../sudoku.js'

let zaad = 12345
const rng = () => ((zaad = (zaad * 16807) % 2147483647) / 2147483647)
const geldigVol = (A) => {
  for (let k = 0; k < 9; k++) {
    const r = new Set(), c = new Set(), b = new Set()
    for (let m = 0; m < 9; m++) {
      r.add(A[k * 9 + m]); c.add(A[m * 9 + k])
      b.add(A[(Math.floor(k / 3) * 3 + Math.floor(m / 3)) * 9 + (k % 3) * 3 + (m % 3)])
    }
    if (r.size !== 9 || c.size !== 9 || b.size !== 9 || r.has(0)) return false
  }
  return true
}
// een eigen, simpele oplosser die alle oplossingen telt (tot 2), om de puzzelmaker na te kijken
function tel(A, max = 2) {
  const i = A.indexOf(0)
  if (i < 0) return 1
  let n = 0
  for (const c of S.kan(A, i)) { A[i] = c; n += tel(A, max - n); A[i] = 0; if (n >= max) break }
  return n
}

// 1. Een volle oplossing klopt
for (let k = 0; k < 5; k++) assert.ok(geldigVol(S.maakOplossing(rng)), 'een geldige volle sudoku')

// 2. Welke cijfers kunnen er in een vakje
{
  const A = Array(81).fill(0)
  A[1] = 5; A[9] = 3; A[10] = 7   // rij 0: 5; kolom 0: 3; blok: 7
  assert.deepEqual(S.kan(A, 0), [1, 2, 4, 6, 8, 9])
  assert.deepEqual(S.kan(A, 1), [], 'een vol vakje: niets')
}

// 3. Elke puzzel heeft precies één oplossing, en de oplossing past bij de puzzel; moeilijker = meer lege vakjes
const leeg = {}
for (const niveau of Object.keys(S.NIVEAUS)) {
  leeg[niveau] = 0
  for (let k = 0; k < 3; k++) {
    const { puzzel, oplossing } = S.maakPuzzel(niveau, rng)
    assert.ok(geldigVol(oplossing))
    assert.ok(puzzel.every((c, i) => c === 0 || c === oplossing[i]), 'de puzzel past bij de oplossing')
    assert.equal(tel(puzzel.slice()), 1, niveau + ': precies één oplossing')
    leeg[niveau] += puzzel.filter(c => !c).length / 3
  }
  assert.ok(leeg[niveau] >= 40, niveau + ': genoeg lege vakjes (' + leeg[niveau] + ')')
}
assert.ok(leeg.heelmoeilijk >= leeg.makkelijk - 2, 'heel moeilijk heeft niet minder lege vakjes dan makkelijk')

// 4. Het spel: zetten, alleen in lege vakjes en alleen cijfers die kunnen
const { puzzel, oplossing } = S.maakPuzzel('makkelijk', rng)
let spel = S.nieuwSpel(puzzel, oplossing, 'makkelijk')
const vastI = puzzel.findIndex(c => c > 0), leegI = puzzel.findIndex(c => c === 0)
assert.equal(S.zet(spel, vastI, 1), spel, 'een cijfer van de puzzel kun je niet veranderen')
const kanNiet = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(c => !S.kan(spel.bord, leegI).includes(c))
if (kanNiet) assert.equal(S.zet(spel, leegI, kanNiet), spel, 'een cijfer dat al in de rij, kolom of het blok staat: niet')
spel = S.zet(spel, leegI, oplossing[leegI])
assert.equal(spel.bord[leegI], oplossing[leegI])
assert.equal(S.zet(spel, leegI, 0).bord[leegI], 0, '0 maakt het vakje weer leeg')
assert.equal(S.zet(spel, leegI, 10), spel); assert.equal(S.zet(spel, 81, 1), spel)

// 5. Een fout cijfer (dat wel kan, maar niet de oplossing is) wordt gevonden met Fouten tonen
{
  let s = S.nieuwSpel(puzzel, oplossing, 'makkelijk')
  let foutI = -1, foutC = 0
  for (let i = 0; i < 81 && foutI < 0; i++) {
    if (puzzel[i]) continue
    const c = S.kan(s.bord, i).find(c => c !== oplossing[i])
    if (c) { foutI = i; foutC = c }
  }
  assert.ok(foutI >= 0)
  s = S.zet(s, foutI, foutC)
  assert.deepEqual(S.fouten(s), [foutI])
  s = S.toonFouten(s)
  assert.equal(s.foutenGetoond, 1)
}

// 6. Proberen: blauwe cijfers; Houden maakt ze gewoon, Weghalen haalt ze weg
{
  let s = S.nieuwSpel(puzzel, oplossing, 'makkelijk')
  const leeg2 = puzzel.map((c, i) => (c ? -1 : i)).filter(i => i >= 0)
  s = S.zet(s, leeg2[0], oplossing[leeg2[0]])
  s = S.proberen(s, true)
  s = S.zet(s, leeg2[1], oplossing[leeg2[1]])
  assert.equal(s.proef[leeg2[1]], true); assert.equal(s.proef[leeg2[0]], false)
  const weg = S.weghalen(s)
  assert.equal(weg.bord[leeg2[1]], 0, 'het blauwe cijfer is weg'); assert.equal(weg.bord[leeg2[0]], oplossing[leeg2[0]], 'het gewone blijft')
  assert.equal(weg.proberen, false)
  const hou = S.houden(s)
  assert.equal(hou.bord[leeg2[1]], oplossing[leeg2[1]]); assert.equal(hou.proef[leeg2[1]], false)
}

// 7. Klaar en de punten
{
  let s = S.nieuwSpel(puzzel, oplossing, 'makkelijk')
  for (let i = 0; i < 81; i++) if (!puzzel[i]) s = S.zet(s, i, oplossing[i])
  assert.equal(S.klaar(s), true); assert.equal(S.leegOver(s), 0)
  assert.equal(S.punten(s, 60), 200, 'makkelijk binnen 5 minuten: 2 x 100')
  assert.equal(S.punten(s, 1800), 100, 'na een half uur: alleen de basis')
  assert.equal(S.punten(s, 1050), 150, 'halverwege')
  assert.equal(S.punten({ ...s, niveau: 'heelmoeilijk' }, 60), 1600)
  assert.equal(S.punten(S.toonFouten(s), 60), 150, 'Fouten tonen kost een kwart')
  assert.equal(S.punten(S.losOp(S.nieuwSpel(puzzel, oplossing, 'makkelijk')), 60), 0, 'Oplossen: geen punten')
  assert.equal(S.zet(S.losOp(s), 0, 1).opgelost, true)
  assert.equal(S.punten(S.nieuwSpel(puzzel, oplossing, 'makkelijk'), 60), 0, 'niet klaar: 0')
}

// 8. Opnieuw beginnen, bewaren en laden
{
  let s = S.nieuwSpel(puzzel, oplossing, 'moeilijk')
  s = S.zet(s, leegI, oplossing[leegI]); s = S.proberen(s, true)
  const terug = S.laad(JSON.parse(JSON.stringify(S.bewaar(s, 125))))
  assert.deepEqual(terug.spel.bord, s.bord); assert.equal(terug.spel.niveau, 'moeilijk'); assert.equal(terug.seconden, 125); assert.equal(terug.spel.proberen, true)
  assert.deepEqual(S.opnieuw(s).bord, puzzel)
  assert.equal(S.laad(null), null)
  assert.equal(S.laad({ ...S.bewaar(s, 1), o: '1'.repeat(81) }), null, 'een kapotte oplossing')
  assert.equal(S.laad({ ...S.bewaar(s, 1), n: 'raar' }), null)
}

console.log('OK test-sudoku')
