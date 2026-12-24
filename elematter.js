// elematter.js - Elematter 🔮 (24 dec 2026, Marcel): torenverdediging met vier elementen. De regels, zonder scherm (te
// testen in Node). Het scherm staat in elematter-ui.js.
//
// Omgezet uit "Elematter" van Jack Rugile (js13k 2014, https://github.com/js13kGames/elematter): het pad, de 20 golven,
// de vier torens met hun waarden, de vijanden, de kogels, de scherven en de "volgende golf"-bonus. Dezelfde getallen;
// wat anders is: geen DOM (alles is gewone data), een eigen dobbelsteen (rng), en golf 15 heeft nu echt zijn baas (in
// het origineel stond daar 'a 1, 1', waardoor de luchtbaas nooit kwam).
//
// The MIT License (MIT)
//
// Copyright (c) 2014 Jack Rugile
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

// Het veld: 20 bij 15 vakjes van 40 (zoals het origineel: 800 bij 600).
export const VAK = 40, KOLOMMEN = 20, RIJEN = 15
export const LEVENS = 13, START_SCHERVEN = 500, MAX_LEVEL = 2

// De vier elementen. "sterk": tegen welk soort vijand de toren 50% meer schade doet. Water maakt vijanden ook trager.
export const ELEMENTEN = ['e', 'w', 'a', 'f']
export const TORENS = {
  e: { sterk: 'a', stats: [{ cst: 200, dmg: 15, rng: 75, rte: 30 }, { cst: 250, dmg: 21, rng: 85, rte: 28 }, { cst: 313, dmg: 30, rng: 95, rte: 26 }] },
  w: { sterk: 'f', stats: [{ cst: 300, dmg: 15, rng: 65, rte: 25 }, { cst: 375, dmg: 21, rng: 69, rte: 22 }, { cst: 469, dmg: 30, rng: 72, rte: 19 }] },
  a: { sterk: 'w', stats: [{ cst: 250, dmg: 10, rng: 85, rte: 30 }, { cst: 313, dmg: 12, rng: 102, rte: 28 }, { cst: 391, dmg: 14, rng: 121, rte: 26 }] },
  f: { sterk: 'e', stats: [{ cst: 250, dmg: 20, rng: 75, rte: 35 }, { cst: 313, dmg: 33, rng: 85, rte: 33 }, { cst: 391, dmg: 55, rng: 95, rte: 32 }] },
}
// Hoe het origineel ze omschrijft (1 = laag, 2 = gemiddeld, 3 = hoog), voor het bouwmenu.
export const METERS = { e: { dmg: 2, rng: 2, rte: 2 }, w: { dmg: 2, rng: 1, rte: 3 }, a: { dmg: 1, rng: 3, rte: 2 }, f: { dmg: 3, rng: 2, rte: 1 } }

// Het pad (punten in vakjes; het eerste ligt net buiten het veld).
export const PAD = [[-1, 2], [8, 2], [8, 3], [10, 3], [10, 2], [12, 2], [12, 1], [14, 1], [14, 2], [18, 2], [18, 5], [14, 5], [14, 6],
  [10, 6], [10, 5], [7, 5], [7, 8], [11, 8], [11, 10], [13, 10], [13, 8], [17, 8], [17, 10], [19, 10], [19, 12], [13, 12], [13, 13], [8, 13],
  [8, 10], [5, 10], [5, 4], [1, 4], [1, 6], [3, 6], [3, 8], [0, 8], [0, 10], [1, 10], [1, 12], [6, 12], [6, 14]]

// De 20 golven: [soort, aantal, baas?]. Na elke 5 golven een baas.
export const GOLVEN = [
  [['e', 11]], [['e', 9], ['w', 2]], [['e', 7], ['w', 2], ['a', 2]], [['e', 5], ['w', 2], ['a', 2], ['f', 2]],
  [['e', 1, 1], ['e', 3], ['w', 3], ['a', 3], ['f', 3]],
  [['w', 13]], [['w', 11], ['a', 2]], [['w', 9], ['a', 2], ['f', 2]], [['w', 7], ['a', 2], ['f', 2], ['e', 2]],
  [['w', 1, 1], ['w', 5], ['a', 5], ['f', 5], ['e', 5]],
  [['a', 15]], [['a', 13], ['f', 2]], [['a', 11], ['f', 2], ['e', 2]], [['a', 9], ['f', 2], ['e', 2], ['w', 2]],
  [['a', 1, 1], ['a', 7], ['f', 7], ['e', 7], ['w', 7]],
  [['f', 17]], [['f', 15], ['e', 2]], [['f', 13], ['e', 2], ['w', 2]], [['f', 11], ['e', 2], ['w', 2], ['a', 2]],
  [['f', 1, 1], ['f', 9], ['e', 9], ['w', 9], ['a', 9]],
]

const sleutel = (k, r) => k + ',' + r

// Welke vakjes het pad zijn.
export const PADVAKKEN = (() => {
  const s = new Set()
  for (let i = 0; i < PAD.length - 1; i++) {
    const [a, b] = [PAD[i], PAD[i + 1]]
    for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++)
      for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) if (x >= 0 && y >= 0 && x < KOLOMMEN && y < RIJEN) s.add(sleutel(x, y))
  }
  return s
})()
export const isPad = (k, r) => PADVAKKEN.has(sleutel(k, r))

// Wat er in een golf zit (per soort), voor "volgende golf".
export function telGolf(n) {
  const t = { e: 0, w: 0, a: 0, f: 0, baas: 0 }
  for (const [s, aantal, baas] of GOLVEN[n] || []) { t[s] += aantal; if (baas) t.baas++ }
  return t
}

function maakVijand(spel, soort, golf, baas) {
  const v = {
    id: ++spel.volgnr, soort, baas: !!baas, golf, grootte: baas ? 20 : 14, wp: 1, hoekOpnieuw: true, hoek: 0, draai: 0,
    x: PAD[0][0] * VAK, y: PAD[0][1] * VAK, cx: 0, cy: 0, afgelegd: 0, traag: 0, geraakt: 0,
    hpTotaal: 70 + golf * 25, snelheid: 1 + golf * 0.05, waarde: 30 + golf,
  }
  if (v.baas) { v.hpTotaal *= 20; v.waarde *= 3; v.snelheid *= 0.5 }
  v.hp = v.hpTotaal; v.straal = v.grootte * 0.75
  v.cx = v.x + VAK / 2; v.cy = v.y + VAK / 2
  return v
}

// Een nieuw spel. rng: een functie die een getal van 0 tot 1 geeft (zelfde rng = zelfde spel).
export function nieuwSpel(rng = Math.random) {
  const golven = GOLVEN.map((g, n) => {
    const vijanden = []
    for (const [soort, aantal, baas] of g) for (let k = 0; k < aantal; k++) vijanden.push({ soort, golf: n, baas: !!baas })
    return { n, tik: 0, tikMax: 50 - n, vijanden }
  })
  return {
    rng, volgnr: 0, tik: 0, begonnen: false, bezig: false, gewonnen: false, verloren: false,
    golf: 0, levens: LEVENS, scherven: START_SCHERVEN, vroegBonus: 0,
    torens: [], vijanden: [], kogels: [], wachtend: golven, actief: [], gebeurd: [],
  }
}

// Wat er de laatste tikken gebeurd is (voor geluid en effecten): het scherm haalt het op en leegt het.
const meld = (spel, soort, extra) => { spel.gebeurd.push({ soort, ...extra }) }

export const torenOp = (spel, k, r) => spel.torens.find(t => t.k === k && t.r === r) || null
export const magBouwen = (spel, k, r) => k >= 0 && r >= 0 && k < KOLOMMEN && r < RIJEN && !isPad(k, r) && !torenOp(spel, k, r)
export const prijs = (soort, level = 0) => TORENS[soort].stats[level].cst
export const terugwaarde = t => Math.ceil(t.besteed * 0.75)

function zetStats(t) {
  const s = TORENS[t.soort].stats[t.level]
  t.dmg = s.dmg; t.rng = s.rng; t.rte = s.rte; t.kogelTik = t.rte
}

// Een toren bouwen op een vrij vakje (geen pad). Geeft de toren, of null als het niet mag of te duur is.
export function bouw(spel, k, r, soort) {
  if (!TORENS[soort] || !magBouwen(spel, k, r) || spel.scherven < prijs(soort) || spel.gewonnen || spel.verloren) return null
  const t = { id: ++spel.volgnr, soort, k, r, level: 0, besteed: prijs(soort), cx: k * VAK + VAK / 2, cy: r * VAK + VAK / 2, doel: null, hoek: 0 }
  zetStats(t)
  spel.scherven -= t.besteed
  spel.torens.push(t)
  meld(spel, 'bouw', { toren: t.id })
  return t
}

export const kanUpgraden = (spel, t) => !!t && t.level < MAX_LEVEL && spel.scherven >= prijs(t.soort, t.level + 1)

export function upgrade(spel, t) {
  if (!kanUpgraden(spel, t) || spel.gewonnen || spel.verloren) return false
  t.level++
  const c = prijs(t.soort, t.level)
  t.besteed += c; spel.scherven -= c
  zetStats(t)
  meld(spel, 'upgrade', { toren: t.id })
  return true
}

// Verkopen: je krijgt 75% terug van wat je erin stopte.
export function verkoop(spel, t) {
  const i = spel.torens.indexOf(t)
  if (i < 0 || spel.gewonnen || spel.verloren) return 0
  const terug = terugwaarde(t)
  spel.torens.splice(i, 1); spel.scherven += terug
  meld(spel, 'verkoop', { toren: t.id, terug })
  return terug
}

function volgendeGolf(spel) {
  if (!spel.wachtend.length) return false
  const g = spel.wachtend.shift()
  spel.actief.push(g)
  spel.golf++
  spel.vroegBonus = spel.wachtend.length ? 50 + 10 * spel.golf : 0
  meld(spel, 'golf', { golf: spel.golf })
  return true
}

// De eerste keer ▶: golf 1 komt. Daarna wisselt het tussen spelen en pauze.
export function startStop(spel) {
  if (spel.gewonnen || spel.verloren) return false
  if (!spel.begonnen) { spel.begonnen = true; volgendeGolf(spel) }
  spel.bezig = !spel.bezig
  return spel.bezig
}

// "Volgende golf nu": de bonus (die langzaam minder wordt) erbij, en de volgende golf komt meteen.
export function stuurVroeg(spel) {
  if (!spel.bezig || !spel.wachtend.length) return 0
  const bonus = Math.ceil(spel.vroegBonus)
  spel.scherven += bonus
  volgendeGolf(spel)
  if (bonus) meld(spel, 'bonus', { bonus })
  return bonus
}

function zoekDoel(spel, t) {
  const inBereik = spel.vijanden.filter(v => Math.hypot(t.cx - v.cx, t.cy - v.cy) < t.rng + v.straal)
  if (!inBereik.length) return null
  // water maakt traag: dan een willekeurige vijand; de rest schiet op wie het verst is
  if (t.soort === 'w') return inBereik[Math.floor(spel.rng() * inBereik.length)]
  return inBereik.reduce((a, b) => (b.afgelegd >= a.afgelegd ? b : a))
}

function stapToren(spel, t) {
  if (t.kogelTik >= t.rte) {
    const doel = zoekDoel(spel, t)
    t.doel = doel ? doel.id : null
    if (doel) {
      t.kogelTik = 0
      spel.kogels.push({ id: ++spel.volgnr, soort: t.soort, sterk: TORENS[t.soort].sterk, dmg: t.dmg, doel: doel.id, x: t.cx - 3, y: t.cy - 3,
        snelheid: 0, hoek: 0, traag: t.soort === 'w' ? 20 + t.level * 20 : 0 })
      meld(spel, 'schiet', { element: t.soort })
    }
  }
  const doel = t.doel != null ? spel.vijanden.find(v => v.id === t.doel) : null
  if (doel) t.hoek = Math.atan2(doel.cy - t.cy, doel.cx - t.cx)
  else t.doel = null
  if (t.kogelTik < t.rte) t.kogelTik++
}

function raak(spel, v, dmg, traag) {
  if (traag) v.traag += traag
  v.hp -= dmg; v.geraakt = 5
  if (v.hp <= 0) {
    spel.scherven += v.waarde
    weg(spel, v)
    meld(spel, 'dood', { element: v.soort, baas: v.baas, x: v.cx, y: v.cy, waarde: v.waarde })
  }
}
function weg(spel, v) { const i = spel.vijanden.indexOf(v); if (i >= 0) spel.vijanden.splice(i, 1) }

function stapVijand(spel, v) {
  let snelheid = v.snelheid
  if (v.traag) { snelheid *= 0.5; v.traag-- }
  const wp = PAD[v.wp]
  const dx = wp[0] * VAK - v.x, dy = wp[1] * VAK - v.y, afstand = Math.hypot(dx, dy)
  if (v.hoekOpnieuw) { v.hoek = Math.atan2(dy, dx); v.hoekOpnieuw = false }
  const vx = Math.cos(v.hoek) * snelheid, vy = Math.sin(v.hoek) * snelheid
  // langzaam meedraaien (zoals het origineel)
  let rx = Math.cos(v.draai), ry = Math.sin(v.draai)
  rx += (dx / (afstand || 1) - rx) * 0.125; ry += (dy / (afstand || 1) - ry) * 0.125
  v.draai = Math.atan2(ry, rx)
  if (afstand > snelheid) { v.x += vx; v.y += vy; v.afgelegd += Math.abs(vx) + Math.abs(vy) }
  else {
    v.x = wp[0] * VAK; v.y = wp[1] * VAK
    if (v.wp + 1 >= PAD.length) {
      weg(spel, v)
      spel.levens--
      meld(spel, 'leven', { levens: spel.levens })
      if (spel.levens <= 0 && !spel.verloren) { spel.verloren = true; spel.bezig = false; meld(spel, 'verloren') }
    } else { v.wp++; v.hoekOpnieuw = true }
  }
  if (v.geraakt > 0) v.geraakt--
  v.cx = v.x + VAK / 2; v.cy = v.y + VAK / 2
}

function stapKogel(spel, b) {
  const doel = spel.vijanden.find(v => v.id === b.doel)
  if (!doel) return false
  const cx = b.x + 3, cy = b.y + 3, dx = doel.cx - cx, dy = doel.cy - cy, afstand = Math.hypot(dx, dy)
  b.hoek = Math.atan2(dy, dx)
  const vx = Math.cos(b.hoek) * b.snelheid, vy = Math.sin(b.hoek) * b.snelheid
  b.snelheid += 0.1
  if (afstand > b.snelheid) { b.x += vx; b.y += vy; return true }
  raak(spel, doel, doel.soort === b.sterk ? b.dmg * 1.5 : b.dmg, b.traag)
  meld(spel, 'raak', { element: b.soort, x: doel.cx, y: doel.cy })
  return false
}

// Eén tik van het spel (het origineel: 60 per seconde; ×2 en ×3 doen er 2 of 3 per beeld).
export function stap(spel) {
  if (!spel.bezig || spel.gewonnen || spel.verloren) return
  spel.tik++
  for (const t of spel.torens) stapToren(spel, t)
  for (const v of [...spel.vijanden]) { stapVijand(spel, v); if (spel.verloren) return }
  spel.kogels = spel.kogels.filter(b => stapKogel(spel, b))
  // golven
  if (spel.wachtend.length) spel.vroegBonus = Math.max(0, spel.vroegBonus - (50 + 10 * spel.golf) * 0.0003)
  for (const g of spel.actief) {
    if (g.tik >= g.tikMax && g.vijanden.length) {
      g.tik = 0
      const d = g.vijanden.shift()
      spel.vijanden.push(maakVijand(spel, d.soort, d.golf, d.baas))
    } else g.tik++
  }
  if (!spel.actief.length && spel.wachtend.length && !spel.vijanden.length) volgendeGolf(spel)
  spel.actief = spel.actief.filter(g => g.vijanden.length)
  if (!spel.actief.length && !spel.wachtend.length && !spel.vijanden.length) { spel.gewonnen = true; spel.bezig = false; meld(spel, 'gewonnen') }
}

// Punten: per golf die je helemaal doorstaan hebt 100, en als je wint (zoals het origineel) levens × 100 + je scherven.
export function golvenKlaar(spel) {
  if (spel.gewonnen) return GOLVEN.length
  // een golf is klaar als hij niet meer actief is en er geen vijand van over is
  let n = spel.golf
  const open = new Set([...spel.actief.map(g => g.n), ...spel.vijanden.map(v => v.golf)])
  for (let g = 0; g < spel.golf; g++) if (open.has(g)) { n = g; break }
  return n
}
export function punten(spel) {
  return golvenKlaar(spel) * 100 + (spel.gewonnen ? spel.levens * 100 + Math.floor(spel.scherven) : 0)
}

// Haal op wat er gebeurd is en maak de lijst leeg.
export function gebeurtenissen(spel) { const g = spel.gebeurd; spel.gebeurd = []; return g }

// ——— Een eenvoudige computerspeler, voor de test (laat zien dat het spel te winnen is) ———
// Bouwt op het vakje met het meeste pad in de buurt, wisselt de elementen af en upgradet als er geld over is.
export function padDekking(k, r, bereik) {
  let n = 0
  for (const s of PADVAKKEN) {
    const [x, y] = s.split(',').map(Number)
    if (Math.hypot(x - k, y - r) * VAK <= bereik) n++
  }
  return n
}
export function botZet(spel, volgorde = ['f', 'e', 'a', 'w']) {
  const soort = volgorde[spel.torens.length % volgorde.length]
  if (spel.scherven >= prijs(soort)) {
    let best = null, bestN = -1
    for (let k = 0; k < KOLOMMEN; k++) for (let r = 0; r < RIJEN; r++) {
      if (!magBouwen(spel, k, r)) continue
      const n = padDekking(k, r, TORENS[soort].stats[0].rng)
      if (n > bestN) { best = [k, r]; bestN = n }
    }
    if (best && spel.torens.length < 14) return bouw(spel, best[0], best[1], soort) ? 'bouw' : null
  }
  const t = spel.torens.filter(t => kanUpgraden(spel, t)).sort((a, b) => a.level - b.level)[0]
  if (t && spel.torens.length >= 8) return upgrade(spel, t) ? 'upgrade' : null
  return null
}
