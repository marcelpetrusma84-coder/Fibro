// tegels2048.js - de spelregels van 2048 (24 dec 2026, Marcel). Hoort bij tegels2048-ui.js (het scherm).
//
// Overgenomen uit "2048" van Gabriele Cirulli (https://github.com/gabrielecirulli/2048, js/game_manager.js, grid.js en
// tile.js): hetzelfde schuiven en samenvoegen, één samenvoeging per tegel per zet, 90% een 2 en 10% een 4, winnen bij
// 2048 en daarna doorspelen. Omgezet naar een module zonder scherm, zodat het in Node te testen is, met een eigen
// dobbelsteen (rng) en een id per tegel voor de animaties.
//
// The MIT License (MIT)
// Copyright (c) 2014 Gabriele Cirulli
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
// In gewone woorden:
//   nieuwSpel(rng)            een leeg bord van 4 x 4 met twee tegels
//   zet(spel, richting, rng)  schuif alles naar 'boven', 'rechts', 'onder' of 'links'; geeft een nieuw spel terug
//                             (of hetzelfde spel als er niets kon schuiven), met spel.laatste = wat er gebeurde
//   kanNogSchuiven(spel)      is er nog een zet mogelijk?
//   zetTerug(spel, vorige)    de laatste zet terug (3 keer per potje)
//   tegels(spel)              alle tegels op een rij: { id, x, y, waarde, nieuw, samen }
//   bewaar(spel) / laad(obj)  om een potje later verder te spelen
export const MAAT = 4
export const DOEL = 2048
export const TERUG = 3     // zo vaak mag je per potje een zet terugnemen (30 dec 2026)
export const RICHTINGEN = { boven: { x: 0, y: -1 }, rechts: { x: 1, y: 0 }, onder: { x: 0, y: 1 }, links: { x: -1, y: 0 } }

const leegBord = () => Array.from({ length: MAAT }, () => Array(MAAT).fill(null))
const binnen = (p) => p.x >= 0 && p.x < MAAT && p.y >= 0 && p.y < MAAT

function vrijeVakjes(bord) {
  const uit = []
  for (let x = 0; x < MAAT; x++) for (let y = 0; y < MAAT; y++) if (!bord[x][y]) uit.push({ x, y })
  return uit
}

// Een nieuwe tegel op een willekeurig vrij vakje (zoals addRandomTile in het origineel).
function nieuweTegel(spel, rng) {
  const vrij = vrijeVakjes(spel.bord)
  if (!vrij.length) return null
  const plek = vrij[Math.floor(rng() * vrij.length) % vrij.length]
  const t = { id: ++spel.teller, x: plek.x, y: plek.y, waarde: rng() < 0.9 ? 2 : 4, nieuw: true }
  spel.bord[plek.x][plek.y] = t
  return t
}

export function nieuwSpel(rng = Math.random) {
  const spel = { bord: leegBord(), punten: 0, over: false, gewonnen: false, doorspelen: false, zetten: 0, teller: 0, laatste: null, terug: TERUG }
  nieuweTegel(spel, rng); nieuweTegel(spel, rng)
  return spel
}

function kopie(spel) {
  const bord = spel.bord.map(rij => rij.map(t => (t ? { id: t.id, x: t.x, y: t.y, waarde: t.waarde } : null)))
  return { ...spel, bord, laatste: null }
}

// Is het spel klaar? (verloren, of 2048 gehaald en nog niet gekozen om door te spelen)
export const isKlaar = (spel) => spel.over || (spel.gewonnen && !spel.doorspelen)

export function zet(spel, richting, rng = Math.random) {
  const v = RICHTINGEN[richting]
  if (!v || isKlaar(spel)) return spel
  const s = kopie(spel)
  const xs = [...Array(MAAT).keys()], ys = [...Array(MAAT).keys()]
  if (v.x === 1) xs.reverse()                 // altijd beginnen bij het verste vakje in die richting
  if (v.y === 1) ys.reverse()
  let bewogen = false, erbij = 0, grootste = 0
  const samengevoegd = new Set()
  for (const x of xs) for (const y of ys) {
    const t = s.bord[x][y]
    if (!t) continue
    let vorige = { x, y }, cel = { x: x + v.x, y: y + v.y }
    while (binnen(cel) && !s.bord[cel.x][cel.y]) { vorige = cel; cel = { x: cel.x + v.x, y: cel.y + v.y } }
    const buur = binnen(cel) ? s.bord[cel.x][cel.y] : null
    if (buur && buur.waarde === t.waarde && !samengevoegd.has(buur.id)) {
      // twee dezelfde: één nieuwe tegel met het dubbele (de oude twee schuiven erin en verdwijnen)
      const nieuw = { id: ++s.teller, x: cel.x, y: cel.y, waarde: t.waarde * 2, samen: [t.id, buur.id], van: [{ id: t.id, x, y }, { id: buur.id, x: buur.x, y: buur.y }] }
      s.bord[cel.x][cel.y] = nieuw
      s.bord[x][y] = null
      samengevoegd.add(nieuw.id)
      erbij += nieuw.waarde
      grootste = Math.max(grootste, nieuw.waarde)
      if (nieuw.waarde === DOEL) s.gewonnen = true
      bewogen = true
    } else if (vorige.x !== x || vorige.y !== y) {
      s.bord[x][y] = null
      t.van = { x, y }; t.x = vorige.x; t.y = vorige.y
      s.bord[vorige.x][vorige.y] = t
      bewogen = true
    }
  }
  if (!bewogen) return spel                    // niets veranderd: geen nieuwe tegel, geen zet
  s.punten += erbij
  s.zetten += 1
  const net = nieuweTegel(s, rng)
  if (!kanNogSchuiven(s)) s.over = true
  s.laatste = { richting, erbij, grootste, gewonnenNu: s.gewonnen && !spel.gewonnen, nieuw: net && net.id }
  return s
}

export function kanNogSchuiven(spel) {
  if (vrijeVakjes(spel.bord).length) return true
  for (let x = 0; x < MAAT; x++) for (let y = 0; y < MAAT; y++) {
    const t = spel.bord[x][y]
    if ((x + 1 < MAAT && spel.bord[x + 1][y]?.waarde === t.waarde) || (y + 1 < MAAT && spel.bord[x][y + 1]?.waarde === t.waarde)) return true
  }
  return false
}

// Een zet terug: vorige = het spel van voor die zet. Geeft dat spel, met één keer terug minder (of hetzelfde spel als het niet mag).
export const zetTerug = (spel, vorige) => (vorige && spel.terug > 0 ? { ...kopie(vorige), terug: spel.terug - 1 } : spel)

export const doorspelen = (spel) => ({ ...kopie(spel), doorspelen: true })

export function tegels(spel) {
  const uit = []
  for (let x = 0; x < MAAT; x++) for (let y = 0; y < MAAT; y++) if (spel.bord[x][y]) uit.push(spel.bord[x][y])
  return uit
}
export const hoogsteTegel = (spel) => tegels(spel).reduce((m, t) => Math.max(m, t.waarde), 0)

// Bewaren en verder spelen (zoals de LocalStorageManager van het origineel).
export function bewaar(spel) {
  return { bord: spel.bord.map(r => r.map(t => (t ? t.waarde : 0))), punten: spel.punten, gewonnen: spel.gewonnen, doorspelen: spel.doorspelen, zetten: spel.zetten, terug: spel.terug }
}
export function laad(o) {
  if (!o || !Array.isArray(o.bord) || o.bord.length !== MAAT) return null
  const spel = { bord: leegBord(), punten: Math.max(0, Math.floor(Number(o.punten) || 0)), over: false, gewonnen: !!o.gewonnen, doorspelen: !!o.doorspelen, zetten: Math.max(0, Math.floor(Number(o.zetten) || 0)), teller: 0, laatste: null, terug: Number.isInteger(o.terug) ? Math.max(0, Math.min(TERUG, o.terug)) : TERUG }
  for (let x = 0; x < MAAT; x++) {
    if (!Array.isArray(o.bord[x]) || o.bord[x].length !== MAAT) return null
    for (let y = 0; y < MAAT; y++) {
      const w = Number(o.bord[x][y]) || 0
      if (w && (w < 2 || (w & (w - 1)) !== 0 || w > 131072)) return null   // alleen 2, 4, 8, ...
      if (w) spel.bord[x][y] = { id: ++spel.teller, x, y, waarde: w }
    }
  }
  if (!tegels(spel).length) return null
  spel.over = !kanNogSchuiven(spel)
  return spel.over ? null : spel
}

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
