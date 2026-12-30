// sudoku.js - de puzzelmaker en de regels van Sudoku (24 dec 2026, Marcel). Hoort bij sudoku-ui.js (het scherm) en
// sudoku-worker.js (maakt een puzzel los van het scherm, zodat het bord blijft reageren).
//
// Overgenomen uit "sudoku-js" van Thomas Baruchel (https://github.com/baruchel/sudoku-js, sudoku.js): een volle,
// geldige oplossing maken (findAcceptableGrid), dan steeds vakjes leeg maken zolang er precies één oplossing blijft
// (_findValidityClass), en vakjes ruilen als de puzzel daar moeilijker van wordt (_getRandomGrid2). Hoe vaker, hoe
// moeilijker: Makkelijk 72, Normaal 96, Moeilijk 128, Heel moeilijk 192 rondes (zoals in het origineel). Ook uit het
// origineel: welke cijfers in een vakje kunnen (allowed), en het proberen met blauwe cijfers. Omgezet naar een module
// zonder scherm en zonder jQuery, met een eigen dobbelsteen (rng), zodat het in Node te testen is.
//
// MIT License
// Copyright (c) 2017 Thomas Baruchel
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
// documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
// rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
// persons to whom the Software is furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
// Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
// WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
// COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
// OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Een bord is een rij van 81 getallen (rij voor rij), 0 = leeg.
//   maakPuzzel(niveau, rng)      { puzzel, oplossing } (niveau: 'makkelijk', 'normaal', 'moeilijk', 'heelmoeilijk')
//   kan(bord, i)                 de cijfers die in vakje i kunnen (niet al in die rij, kolom of dat blok)
//   nieuwSpel(puzzel, oplossing, niveau)   een spel; zet(spel, i, cijfer), proberen(spel, aan), houden(spel), weghalen(spel)
//   fouten(spel)                 de vakjes die je fout hebt ingevuld; klaar(spel): alles goed ingevuld?
//   hint(spel, i)                zet het goede cijfer in een vakje; dagTijd(spel, seconden): de tijd voor de Puzzel van de dag
//   punten(spel, seconden)       de punten voor een opgeloste puzzel
export const NIVEAUS = { makkelijk: 72, normaal: 96, moeilijk: 128, heelmoeilijk: 192 }
export const NIVEAU_NAMEN = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk', heelmoeilijk: 'Heel moeilijk' }
export const BASISPUNTEN = { makkelijk: 100, normaal: 200, moeilijk: 400, heelmoeilijk: 800 }

const rij = i => Math.floor(i / 9), kol = i => i % 9
function schud(a, rng) {
  for (let n = a.length; n > 1;) { const j = Math.floor(rng() * n) % n; n--; [a[n], a[j]] = [a[j], a[n]] }
  return a
}

// De cijfers die in vakje i kunnen (allowed in het origineel). Een vol vakje: niets.
export function kan(A, i) {
  if (A[i] > 0) return []
  const vrij = Array(10).fill(true)
  const y = rij(i), x = kol(i), by = y - (y % 3), bx = x - (x % 3)
  for (let k = 0; k < 9; k++) {
    vrij[A[y * 9 + k]] = false
    vrij[A[k * 9 + x]] = false
    vrij[A[(by + Math.floor(k / 3)) * 9 + bx + (k % 3)]] = false
  }
  const uit = []
  for (let c = 1; c <= 9; c++) if (vrij[c]) uit.push(c)
  return uit
}

// Het lege vakje met de minste mogelijkheden (bestHypothesis); i = -1 als het bord vol is.
function besteVakje(A) {
  let beste = 10, bi = -1, mog = []
  for (let i = 0; i < 81; i++) {
    if (A[i]) continue
    const s = kan(A, i)
    if (s.length < beste) { beste = s.length; bi = i; mog = s; if (beste === 0) break }
  }
  return [mog, bi]
}

// Een volle, geldige oplossing (findAcceptableGrid)
function vul(A, rng) {
  const [mog, i] = besteVakje(A)
  if (i < 0) return true
  if (!mog.length) return false
  for (const c of schud(mog.slice(), rng)) { A[i] = c; if (vul(A, rng)) return true }
  A[i] = 0
  return false
}
export function maakOplossing(rng = Math.random) {
  for (;;) { const A = Array(81).fill(0); if (vul(A, rng)) return A }
}

// Hoeveel oplossingen? (_findValidityClass) -1: geen, -2: meer dan één, anders een getal dat groter is naarmate je
// onderweg meer moest gokken (hoe moeilijk de puzzel is).
export function klasse(A) {
  const [mog, i] = besteVakje(A)
  if (i < 0) return 1
  if (!mog.length) return -1
  let sol = -1
  for (const c of mog) {
    A[i] = c
    const r = klasse(A)
    A[i] = 0
    if (r >= 0) { if (sol >= 0) return -2; sol = mog.length * r }
    else if (r === -2) return -2
  }
  return sol
}

// De puzzel maken (_getRandomGrid2)
export function maakPuzzel(niveau = 'normaal', rng = Math.random) {
  const rondes = NIVEAUS[niveau] || NIVEAUS.normaal
  const oplossing = maakOplossing(rng)
  const T = oplossing.slice()
  let sc = -2
  const leeg = [], vol = [...Array(81).keys()]
  for (let r = 0; r < rondes; r++) {
    // een vakje leeg maken, als er dan nog steeds één oplossing is
    let j = Math.floor(rng() * vol.length) % vol.length
    let a = vol[j]
    T[a] = 0
    let v = klasse(T)
    if (v < 0) T[a] = oplossing[a]
    else { sc = v; leeg.push(a); vol[j] = vol[vol.length - 1]; vol.pop() }
    if (!leeg.length || !vol.length) continue
    // een vol vakje en een leeg vakje ruilen, als de puzzel daar niet makkelijker van wordt
    j = Math.floor(rng() * vol.length) % vol.length
    a = vol[j]
    const s = Math.floor(rng() * leeg.length) % leeg.length, b = leeg[s]
    T[a] = 0; T[b] = oplossing[b]
    v = klasse(T)
    if (v < sc) { T[a] = oplossing[a]; T[b] = 0 }
    else { sc = v; leeg[s] = a; vol[j] = b }
  }
  return { puzzel: T, oplossing, moeite: sc }
}

// ---- het spel ----
// vast[i]: een cijfer van de puzzel (kun je niet veranderen); proef[i]: een blauw cijfer (Proberen)
export function nieuwSpel(puzzel, oplossing, niveau = 'normaal') {
  return { niveau, puzzel: puzzel.slice(), oplossing: oplossing.slice(), bord: puzzel.slice(), proef: Array(81).fill(false), proberen: false, foutenGetoond: 0, hints: 0, opgelost: false }
}
export const isVast = (spel, i) => spel.puzzel[i] > 0

// Een cijfer zetten (0 = leeg maken). Alleen in een leeg vakje van de puzzel, en alleen een cijfer dat daar kan (zoals
// in het origineel: wat al in de rij, kolom of het blok staat, kun je niet kiezen). Geeft een nieuw spel, of hetzelfde.
export function zet(spel, i, c) {
  if (spel.opgelost || i < 0 || i > 80 || isVast(spel, i) || !Number.isInteger(c) || c < 0 || c > 9) return spel
  if (c === spel.bord[i]) return spel
  const zonder = spel.bord.slice(); zonder[i] = 0
  if (c > 0 && !kan(zonder, i).includes(c)) return spel
  const bord = zonder; bord[i] = c
  const proef = spel.proef.slice(); proef[i] = c > 0 && spel.proberen
  return { ...spel, bord, proef }
}
export const proberen = (spel, aan) => ({ ...spel, proberen: !!aan })
export const houden = (spel) => ({ ...spel, proef: Array(81).fill(false), proberen: false })
export function weghalen(spel) {
  const bord = spel.bord.map((c, i) => (spel.proef[i] ? 0 : c))
  return { ...spel, bord, proef: Array(81).fill(false), proberen: false }
}
export const opnieuw = (spel) => ({ ...nieuwSpel(spel.puzzel, spel.oplossing, spel.niveau), foutenGetoond: spel.foutenGetoond, hints: spel.hints })
export const fouten = (spel) => spel.bord.map((c, i) => (c && c !== spel.oplossing[i] ? i : -1)).filter(i => i >= 0)
export const leegOver = (spel) => spel.bord.filter(c => !c).length
export const klaar = (spel) => spel.bord.every((c, i) => c === spel.oplossing[i])
export const toonFouten = (spel) => ({ ...spel, foutenGetoond: spel.foutenGetoond + 1 })
// Een hint (30 dec 2026): zet het goede cijfer in vakje i. Is dat vol of vast (of i < 0), dan in het makkelijkste vakje: eerst een
// dat je fout hebt, anders het lege vakje waar de minste cijfers kunnen. Een fout cijfer dat in de weg staat, gaat weg.
// Geeft { spel, i, cijfer }, of null als er niets te helpen valt.
export function hint(spel, i = -1) {
  if (spel.opgelost || klaar(spel)) return null
  const goed = j => spel.bord[j] === spel.oplossing[j]
  if (i < 0 || goed(i)) {
    const mis = fouten(spel)
    if (mis.length) i = mis[0]
    else { let beste = 10; i = -1; for (let j = 0; j < 81; j++) if (!spel.bord[j]) { const n = kan(spel.bord, j).length; if (n < beste) { beste = n; i = j } } }
  }
  const c = spel.oplossing[i], bord = spel.bord.slice(), proef = spel.proef.slice()
  for (let j = 0; j < 81; j++) if (j !== i && bord[j] === c && !goed(j) && (rij(j) === rij(i) || kol(j) === kol(i) || (Math.floor(rij(j) / 3) === Math.floor(rij(i) / 3) && Math.floor(kol(j) / 3) === Math.floor(kol(i) / 3)))) { bord[j] = 0; proef[j] = false }
  bord[i] = c; proef[i] = false
  return { spel: { ...spel, bord, proef, hints: spel.hints + 1 }, i, cijfer: c }
}
export const losOp = (spel) => ({ ...spel, bord: spel.oplossing.slice(), proef: Array(81).fill(false), proberen: false, opgelost: true })

// Punten: de basis van het niveau, tot twee keer zoveel als je snel bent (binnen 5 minuten het dubbele, na een half
// uur alleen de basis), elke keer Fouten tonen kost een kwart en elke hint een tiende. Opgelost met Oplossen: 0.
export function punten(spel, seconden) {
  if (spel.opgelost || !klaar(spel)) return 0
  const basis = BASISPUNTEN[spel.niveau] || BASISPUNTEN.normaal
  const t = Math.max(0, Number(seconden) || 0)
  const snel = t <= 300 ? 1 : t >= 1800 ? 0 : 1 - (t - 300) / 1500
  const straf = Math.max(0.25, 1 - 0.25 * spel.foutenGetoond - 0.1 * (spel.hints || 0))
  return Math.round(basis * (1 + snel) * straf)
}

// De tijd die telt bij de Puzzel van de dag: elke hint en elke keer Fouten tonen kost een halve minuut.
export const STRAF_SEC = 30
export const dagTijd = (spel, seconden) => Math.floor(seconden) + STRAF_SEC * ((spel.hints || 0) + spel.foutenGetoond)

// Bewaren en verder spelen
export function bewaar(spel, seconden) {
  return { n: spel.niveau, p: spel.puzzel.join(''), o: spel.oplossing.join(''), b: spel.bord.join(''), e: spel.proef.map(x => (x ? 1 : 0)).join(''), pr: spel.proberen ? 1 : 0, f: spel.foutenGetoond, h: spel.hints || 0, t: Math.floor(seconden) || 0 }
}
export function laad(o) {
  if (!o || !NIVEAUS[o.n]) return null
  const cijfers = (s) => (typeof s === 'string' && /^[0-9]{81}$/.test(s) ? [...s].map(Number) : null)
  const p = cijfers(o.p), opl = cijfers(o.o), b = cijfers(o.b)
  if (!p || !opl || !b || opl.includes(0)) return null
  for (let i = 0; i < 81; i++) {
    if (p[i] && (p[i] !== opl[i] || b[i] !== p[i])) return null
    const zonder = opl.slice(); zonder[i] = 0
    if (kan(zonder, i)[0] !== opl[i]) return null   // de oplossing zelf moet kloppen
  }
  const spel = nieuwSpel(p, opl, o.n)
  spel.bord = b
  spel.proef = typeof o.e === 'string' && /^[01]{81}$/.test(o.e) ? [...o.e].map((x, i) => x === '1' && b[i] > 0 && !p[i]) : Array(81).fill(false)
  spel.proberen = o.pr === 1
  spel.foutenGetoond = Math.max(0, Math.floor(Number(o.f) || 0))
  spel.hints = Math.max(0, Math.floor(Number(o.h) || 0))
  return { spel, seconden: Math.max(0, Math.floor(Number(o.t) || 0)) }
}

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
