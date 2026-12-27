// patience.js - Patience 🃏 (Klondike, 24 dec 2026, Marcel): de regels, zonder scherm (te testen in Node). Het scherm
// staat in patience-ui.js; de kaarten zelf zijn die van Stekky (kaarten-motor.js en kaartspel-hulp.js).
//
// De regels zijn gebaseerd op "js-solitaire" van Radovan Janjic (https://github.com/rjanjic/js-solitaire): het delen
// (7 rijen, de bovenste kaart open), waar een kaart heen mag (op een kaart van de andere kleur die één hoger is, een
// heer op een lege rij, een aas en dan dezelfde kleur op volgorde naar de vier eindstapels) en 3 kaarten tegelijk
// trekken. (Tikken = de kaart gaat vanzelf ergens heen, zoals in het origineel, wilde Marcel niet: je sleept.) Nieuw voor Stekky: 1 of 3 trekken als niveau, het aantal
// keer de stapel rond, ongedaan maken, een hint, automatisch afmaken, de punten en "geen zetten meer". De kaartplaatjes
// van het origineel gebruiken we niet.
//
// MIT License
//
// Copyright (c) 2021 Radovan Janjic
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
import { maakDeck, schud } from './kaarten-motor.js?v=1'

// De niveaus: hoeveel kaarten je per keer trekt, en hoe vaak je de stapel rond mag (Infinity = zo vaak je wilt).
export const NIVEAUS = {
  makkelijk: { trek: 1, rondes: Infinity },
  normaal: { trek: 3, rondes: Infinity },
  moeilijk: { trek: 3, rondes: 3 },
}

// Kaarten zijn id's van kaarten-motor.js: 'h10', 'sA' (h harten, r ruiten, k klaveren, s schoppen).
const VOLGORDE = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'V', 'H']
export const waarde = id => VOLGORDE.indexOf(String(id).slice(1)) + 1   // aas 1 ... heer 13
export const kleur = id => String(id)[0]
export const isRood = id => kleur(id) === 'h' || kleur(id) === 'r'

// Punten (zoals de bekende Patience op de computer): naar een eindstapel +10, van de stapel naar een rij +5, een kaart
// omdraaien +5, van een eindstapel terug -15, de stapel omdraaien -20 (bij 1 trekken -100). Winnen: een tijdbonus.
export const PUNTEN = { eind: 10, stapelNaarRij: 5, omdraaien: 5, eindTerug: -15, rondTrek3: -20, rondTrek1: -100 }

// Een nieuw spel. rng: een functie die een getal van 0 tot 1 geeft (zelfde rng = zelfde spel).
export function nieuwSpel(niveau = 'normaal', rng = Math.random) {
  const n = NIVEAUS[niveau] ? niveau : 'normaal'
  const deck = schud(maakDeck('52'), rng)
  const rijen = [[], [], [], [], [], [], []]
  // zoals het origineel: rij voor rij delen, de laatste kaart van elke rij open
  let i = 0
  for (let r = 0; r < 7; r++) for (let k = r; k < 7; k++) rijen[k].push({ id: deck[i++], open: k === r })
  return {
    niveau: n, trek: NIVEAUS[n].trek, rondes: NIVEAUS[n].rondes, rond: 0,
    stapel: deck.slice(i).reverse(), // de bovenste kaart van de stapel is de laatste
    open: [],                         // de getrokken kaarten (de laatste is de bovenste)
    zichtbaar: 0,                     // hoeveel van "open" er naast elkaar liggen (bij 3 trekken)
    eind: [[], [], [], []],
    rijen, punten: 0, zetten: 0, tijd: 0, gewonnen: false, geschiedenis: [],
  }
}

// ——— hulpjes ———
const bovenste = lijst => lijst.length ? lijst[lijst.length - 1] : null
export const kopie = spel => JSON.parse(JSON.stringify({ ...spel, geschiedenis: [] }, (k, v) => v === Infinity ? 'Infinity' : v), (k, v) => v === 'Infinity' ? Infinity : v)
function bewaar(spel) {
  const { geschiedenis, ...rest } = spel
  spel.geschiedenis.push(JSON.stringify(rest, (k, v) => v === Infinity ? 'Infinity' : v))
  if (spel.geschiedenis.length > 300) spel.geschiedenis.shift()
}

// Past kaart "id" op de rij? (een lege rij: alleen een heer; anders: andere kleur en één lager)
export function pastOpRij(spel, id, rij) {
  const boven = bovenste(spel.rijen[rij])
  if (!boven) return waarde(id) === 13
  return boven.open && isRood(boven.id) !== isRood(id) && waarde(boven.id) === waarde(id) + 1
}
// Past kaart "id" op eindstapel e? (leeg: een aas; anders dezelfde kleur en één hoger)
export function pastOpEind(spel, id, e) {
  const boven = bovenste(spel.eind[e])
  if (!boven) return waarde(id) === 1
  return kleur(boven) === kleur(id) && waarde(id) === waarde(boven) + 1
}

// Welke kaarten je oppakt vanaf een plek: { plek: 'open' } | { plek: 'eind', e } | { plek: 'rij', rij, index }
export function oppakken(spel, van) {
  if (!van) return []
  if (van.plek === 'open') { const k = bovenste(spel.open); return k ? [k] : [] }
  if (van.plek === 'eind') { const k = bovenste(spel.eind[van.e] || []); return k ? [k] : [] }
  if (van.plek === 'rij') {
    const rij = spel.rijen[van.rij]; if (!rij) return []
    const i = van.index == null ? rij.length - 1 : van.index
    if (i < 0 || i >= rij.length || !rij[i].open) return []
    return rij.slice(i).map(k => k.id)
  }
  return []
}

// Mag deze zet? naar = { plek: 'rij', rij } | { plek: 'eind', e }
export function magZet(spel, van, naar) {
  const kaarten = oppakken(spel, van)
  if (!kaarten.length || !naar || spel.gewonnen) return false
  if (naar.plek === 'eind') return kaarten.length === 1 && naar.e >= 0 && naar.e < 4 && !(van.plek === 'eind' && van.e === naar.e) && pastOpEind(spel, kaarten[0], naar.e)
  if (naar.plek === 'rij') return naar.rij >= 0 && naar.rij < 7 && !(van.plek === 'rij' && van.rij === naar.rij) && pastOpRij(spel, kaarten[0], naar.rij)
  return false
}

// Een zet doen. Geeft { ok, omgedraaid } (omgedraaid: de kaart die daardoor open ging).
export function zet(spel, van, naar) {
  if (!magZet(spel, van, naar)) return { ok: false }
  bewaar(spel)
  const kaarten = oppakken(spel, van)
  // weghalen
  if (van.plek === 'open') { spel.open.pop(); spel.zichtbaar = Math.max(spel.open.length ? 1 : 0, spel.zichtbaar - 1) }
  else if (van.plek === 'eind') spel.eind[van.e].pop()
  else spel.rijen[van.rij].splice(spel.rijen[van.rij].length - kaarten.length)
  // neerleggen
  if (naar.plek === 'eind') spel.eind[naar.e].push(kaarten[0])
  else spel.rijen[naar.rij].push(...kaarten.map(id => ({ id, open: true })))
  // punten
  if (naar.plek === 'eind' && van.plek !== 'eind') spel.punten += PUNTEN.eind
  if (van.plek === 'open' && naar.plek === 'rij') spel.punten += PUNTEN.stapelNaarRij
  if (van.plek === 'eind' && naar.plek === 'rij') spel.punten += PUNTEN.eindTerug
  // de kaart eronder omdraaien
  let omgedraaid = null
  if (van.plek === 'rij') {
    const b = bovenste(spel.rijen[van.rij])
    if (b && !b.open) { b.open = true; omgedraaid = b.id; spel.punten += PUNTEN.omdraaien }
  }
  spel.punten = Math.max(0, spel.punten)
  spel.zetten++
  if (spel.eind.every(e => e.length === 13)) spel.gewonnen = true
  return { ok: true, omgedraaid, kaarten }
}

// Op de stapel tikken: 1 of 3 kaarten trekken. Is de stapel leeg, dan gaan de getrokken kaarten terug (als het mag).
export function magTrekken(spel) { return !spel.gewonnen && (spel.stapel.length > 0 || (spel.open.length > 0 && spel.rond + 1 < spel.rondes)) }
export function trek(spel) {
  if (!magTrekken(spel)) return { ok: false }
  bewaar(spel)
  if (!spel.stapel.length) {
    spel.stapel = spel.open.reverse(); spel.open = []; spel.zichtbaar = 0; spel.rond++
    spel.punten = Math.max(0, spel.punten + (spel.trek === 1 ? PUNTEN.rondTrek1 : PUNTEN.rondTrek3))
    spel.zetten++
    return { ok: true, terug: true }
  }
  const n = Math.min(spel.trek, spel.stapel.length)
  for (let i = 0; i < n; i++) spel.open.push(spel.stapel.pop())
  spel.zichtbaar = n
  spel.zetten++
  return { ok: true, getrokken: n }
}

export function kanOngedaan(spel) { return spel.geschiedenis.length > 0 && !spel.gewonnen }
export function ongedaan(spel) {
  if (!kanOngedaan(spel)) return false
  const oud = JSON.parse(spel.geschiedenis.pop(), (k, v) => v === 'Infinity' ? Infinity : v)
  const tijd = spel.tijd
  Object.assign(spel, oud, { geschiedenis: spel.geschiedenis, tijd, zetten: oud.zetten + 1 })
  return true
}

// Een hint: een zet die echt helpt (geen heen-en-weer). Geeft { van, naar } of { trek: true } of null.
export function hint(spel, behalve = null) {   // behalve: deze kaart niet naar een eindstapel (voor geenZetten)
  if (spel.gewonnen) return null
  // 1. naar een eindstapel
  const bronnen = [{ plek: 'open' }, ...spel.rijen.map((r, i) => ({ plek: 'rij', rij: i, index: r.length - 1 }))]
  for (const van of bronnen) for (let e = 0; e < 4; e++) if (magZet(spel, van, { plek: 'eind', e }) && !(behalve && oppakken(spel, van)[0] === behalve)) return { van, naar: { plek: 'eind', e } }
  // 2. een rij verplaatsen zodat er een kaart omgaat, of een heer naar een lege rij die eronder een dichte kaart heeft
  for (let r = 0; r < 7; r++) {
    const rij = spel.rijen[r], i = rij.findIndex(k => k.open)
    if (i < 0) continue
    const van = { plek: 'rij', rij: r, index: i }
    if (i === 0 && waarde(rij[0].id) === 13) continue // een heer die al bovenaan ligt
    for (let d = 0; d < 7; d++) if (magZet(spel, van, { plek: 'rij', rij: d })) {
      if (!spel.rijen[d].length && i === 0) continue
      return { van, naar: { plek: 'rij', rij: d } }
    }
  }
  // 3. een getrokken kaart naar een rij
  for (let d = 0; d < 7; d++) if (magZet(spel, { plek: 'open' }, { plek: 'rij', rij: d })) return { van: { plek: 'open' }, naar: { plek: 'rij', rij: d } }
  // 4. trekken
  if (magTrekken(spel)) return { trek: true }
  return null
}

// Kan het spel het zelf afmaken? (alle kaarten open, de stapel leeg)
export function kanAfmaken(spel) {
  return !spel.gewonnen && !spel.stapel.length && !spel.open.length && spel.rijen.every(r => r.every(k => k.open))
}
// Eén stapje van het afmaken: de laagste kaart die naar een eindstapel kan. Geeft { van, naar } of null.
export function afmaakStap(spel) {
  let best = null
  for (let r = 0; r < 7; r++) {
    const b = bovenste(spel.rijen[r]); if (!b) continue
    for (let e = 0; e < 4; e++) if (pastOpEind(spel, b.id, e) && (!best || waarde(b.id) < best.w)) best = { w: waarde(b.id), van: { plek: 'rij', rij: r, index: spel.rijen[r].length - 1 }, naar: { plek: 'eind', e } }
  }
  return best && { van: best.van, naar: best.naar }
}

// Zijn er nog zetten? (ook na de hele stapel door te trekken). Kijkt of er ergens een zet mogelijk is.
// Ook een deel van een rij verplaatsen, of een kaart van een eindstapel terugleggen, kan iets losmaken: levert dat daarna
// een echte zet op, dan zit je nog niet vast (27 dec 2026: de melding kwam te vroeg).
export function geenZetten(spel) {
  if (spel.gewonnen) return false
  if (!vast(spel)) return false
  const naar = [...Array(7).keys()].map(rij => ({ plek: 'rij', rij }))
  const van = [0, 1, 2, 3].map(e => ({ plek: 'eind', e }))
  spel.rijen.forEach((r, rij) => { const eerste = r.findIndex(k => k.open); r.forEach((k, index) => { if (k.open && index > eerste) van.push({ plek: 'rij', rij, index }) }) })
  for (const v of van) for (const n of naar) {
    if (!magZet(spel, v, n)) continue
    const proef = kopie(spel); zet(proef, v, n)
    if (v.plek === 'rij') { if (!vast(proef)) return false; continue }
    // van een eindstapel: diezelfde kaart meteen weer terugleggen telt niet
    const id = bovenste(proef.rijen[n.rij]).id
    if (!vast(proef, id)) return false
  }
  return true
}
function vast(spel, behalve = null) {
  const proef = kopie(spel)
  const kaartenInStapel = proef.stapel.length + proef.open.length
  // alle kaarten van de stapel nagaan die je kan bereiken
  for (let i = 0; i <= (kaartenInStapel + 2) * 3; i++) {
    const h = hint(proef, behalve)
    if (!h) return true
    if (!h.trek) return false
    trek(proef)
  }
  return true
}

// Tijdbonus bij winnen (zoals de bekende versie): 700000 / seconden, als het langer dan 30 seconden duurde.
export function tijdBonus(seconden) { return seconden > 30 ? Math.round(700000 / seconden) : 0 }
export function eindPunten(spel) { return spel.punten + (spel.gewonnen ? tijdBonus(spel.tijd) : 0) }

// Hoeveel kaarten er op de eindstapels liggen (voor de voortgang).
export const opEind = spel => spel.eind.reduce((n, e) => n + e.length, 0)
