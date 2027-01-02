// tanks.js - Tanks of Freedom 🪖 (24 dec 2026, Marcel): de regels en de computerspeler, zonder scherm (te testen in
// Node). Het tekenwerk staat in tanks-teken.js, het scherm in tanks-ui.js, de kaarten in tanks-kaarten.js.
//
// Omgezet uit "Tanks of Freedom" van P1X (https://github.com/w84death/Tanks-of-Freedom, GDScript, MIT): de eenheden
// (soldaat, tank, helikopter) met hun waarden, de gebouwen (hoofdkwartier, kazerne, fabriek, vliegveld, zendmast) met
// hun actiepunten (AP) en prijzen, bewegen (1 AP per vakje, uit de eenheid én uit de pot van de speler), aanvallen en
// terugslaan, innemen (alleen een soldaat; hij gaat het gebouw in, bij een zendmast blijft hij staan), de mist, en
// winnen door het hoofdkwartier van de ander in te nemen. Makkelijk = de "easy mode" van het origineel.
// Nieuw voor Stekky: de computerspeler (het origineel had een andere, veel grotere AI), en moeilijk.
//
// The MIT License (MIT)
// This license applies both to the code, and to all graphical assets within this repository.
// Copyright (c) 2015 P1X
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.
import { KAARTEN } from './tanks-kaarten.js?v=1'
export { KAARTEN }

// ——— de grond (de codes uit het origineel, scripts/maps/map_tiles.gd) ———
const AL = '0123456789abcdefghijklmnopqrstuvwxyz'
export const GROND = { vlakte: 0, bos: 1, bergen: 2, rivier: 3, stad: 4, weg: 5, zandweg: 6, zand: 7, brug: 8, hek: 9, beeld: 10,
  hqBlauw: 11, hqRood: 12, kazerne: 13, fabriek: 14, vliegveld: 15, zendmast: 16, spawn: 17, stadKapot: 33, beton: 34 }
// Hier kan een eenheid staan of overheen (bos, bergen, stad, hek en beeld blokkeren; gebouwen zijn bezet)
const BEGAANBAAR = new Set([0, 3, 5, 6, 7, 8, 17, 34])
// Gebouwen in de kaart: code → [soort, speler]
const GEBOUW_CODE = { 11: [0, 0], 12: [0, 1], 13: [1, -1], 14: [2, -1], 15: [3, -1], 16: [4, -1],
  19: [1, 1], 20: [2, 1], 21: [3, 1], 22: [4, 1], 23: [1, 0], 24: [2, 0], 25: [3, 0], 26: [4, 0] }

// ——— eenheden (scripts/objects/units/*.gd) ———
export const SOLDAAT = 0, TANK = 1, HELI = 2
export const EENHEID = [
  { naam: 'Soldaat', leven: 10, aanval: 5, ap: 4, apBeperkt: 3, zicht: 3 },
  { naam: 'Tank', leven: 15, aanval: 10, ap: 6, apBeperkt: 4, zicht: 4 },
  { naam: 'Helikopter', leven: 10, aanval: 8, ap: 8, apBeperkt: 6, zicht: 5 },
]
// ——— gebouwen (scripts/objects/building.gd en buildings/*.xscn) ———
export const HQ = 0, KAZERNE = 1, FABRIEK = 2, VLIEGVELD = 3, ZENDMAST = 4
export const GEBOUW = [
  { naam: 'Hoofdkwartier', bonus: 20, maakt: SOLDAAT, prijs: 40 },
  { naam: 'Kazerne', bonus: 0, maakt: SOLDAAT, prijs: 25 },
  { naam: 'Fabriek', bonus: 0, maakt: TANK, prijs: 50 },
  { naam: 'Vliegveld', bonus: 5, maakt: HELI, prijs: 70 },
  { naam: 'Zendmast', bonus: 15, maakt: null, prijs: 0 },
]
export const NIVEAUS = ['makkelijk', 'normaal', 'moeilijk']
const HANDICAP = 0.8, MOEILIJK_BONUS = 1.3
const RICHTINGEN = [[0, -1], [1, 0], [0, 1], [-1, 0]]

// ——— een nieuw spel ———
// opties: { kaart (index, id of een eigen kaart zoals in tanks-les.js), niveau, computer: [false, true] (welke speler de computer is), mist,
//   losseNummers: true (online: aan het nummer van een eenheid zie je dan niet hoeveel de ander er al maakte) }
export function nieuwSpel(opties = {}) {
  const kaart = typeof opties.kaart === 'string' ? KAARTEN.find(k => k.id === opties.kaart) : typeof opties.kaart === 'object' ? opties.kaart : KAARTEN[opties.kaart || 0]
  if (!kaart) throw new Error('onbekende kaart')
  const { w, h } = kaart
  const grond = kaart.veld.map(r => [...r].map(c => (c === '.' ? -1 : AL.indexOf(c))))
  const spel = {
    kaart: kaart.id, w, h, grond, niveau: NIVEAUS.includes(opties.niveau) ? opties.niveau : 'normaal',
    computer: opties.computer || [false, true], mist: opties.mist !== false,
    eenheden: [], gebouwen: [], volgnr: 0, beurt: 1, speler: 0, ap: [0, 0], afgelopen: false, winnaar: null,
    stats: [{ gedood: 0, verloren: 0, ingenomen: 0, gemaakt: 0 }, { gedood: 0, verloren: 0, ingenomen: 0, gemaakt: 0 }],
    gebeurd: [], ...(opties.losseNummers ? { losseNummers: true } : {}),
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const g = GEBOUW_CODE[grond[y][x]]
    if (g) spel.gebouwen.push({ id: ++spel.volgnr, soort: g[0], speler: g[1], x, y, spawn: null })
  }
  for (const b of spel.gebouwen) b.spawn = zoekSpawn(spel, b)
  for (const [x, y, s] of kaart.eenheden) maakEenheid(spel, s % 3, s < 3 ? 0 : 1, x, y)
  beginBeurt(spel, 0)
  return spel
}

function maakEenheid(spel, soort, speler, x, y) {
  const e = EENHEID[soort]
  const u = { id: spel.losseNummers ? losNummer(spel) : ++spel.volgnr, soort, speler, x, y, leven: e.leven, ap: e.ap, aanvallen: 1, gedood: 0 }
  spel.eenheden.push(u)
  return u
}

function losNummer(spel) { let id; do id = 1000 + Math.floor(Math.random() * 1e9); while (spel.eenheden.some(u => u.id === id)); return id }

// Waar komen nieuwe eenheden van een gebouw? (map_controller.gd find_spawn_for_building): eerst een "spawn"-vakje
// ernaast, dan recht eronder (0, 1) als dat kan, anders het eerste vakje ernaast waar het kan.
function zoekSpawn(spel, b) {
  if (b.soort === ZENDMAST) return null
  const naast = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => ({ x: b.x + dx, y: b.y + dy }))
  const goed = p => BEGAANBAAR.has(grondOp(spel, p.x, p.y))
  return naast.find(p => grondOp(spel, p.x, p.y) === GROND.spawn) || (goed({ x: b.x, y: b.y + 1 }) ? { x: b.x, y: b.y + 1 } : naast.find(goed) || null)
}

// ——— hulpjes ———
export const grondOp = (spel, x, y) => (x < 0 || y < 0 || x >= spel.w || y >= spel.h ? -1 : spel.grond[y][x])
export const eenheidOp = (spel, x, y) => spel.eenheden.find(u => u.x === x && u.y === y) || null
export const gebouwOp = (spel, x, y) => spel.gebouwen.find(b => b.x === x && b.y === y) || null
export const isLand = (spel, x, y) => grondOp(spel, x, y) >= 0
export const vrij = (spel, x, y) => BEGAANBAAR.has(grondOp(spel, x, y)) && !gebouwOp(spel, x, y) && !eenheidOp(spel, x, y)
const naast = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1
const sleutel = (x, y) => x + ',' + y
const meld = (spel, soort, extra) => spel.gebeurd.push({ soort, ...extra })
export function gebeurtenissen(spel) { const g = spel.gebeurd; spel.gebeurd = []; return g }

// Kan aanvaller deze verdediger aanvallen? (een tank kan geen helikopter raken)
export const kanRaken = (a, d) => !(a.soort === TANK && d.soort === HELI)
export const kanAanvallen = (spel, u) => u.ap >= 1 && u.aanvallen > 0 && spel.ap[u.speler] >= 1

// ——— de mist (fog_controller.gd): wat ziet speler p? Rond zijn eenheden (zicht 3, 4 of 5) en zijn gebouwen (3). ———
export function zicht(spel, p) {
  const z = new Set()
  const rond = (x, y, r) => { for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.abs(dx) + Math.abs(dy) <= r) z.add(sleutel(x + dx, y + dy)) }
  for (const u of spel.eenheden) if (u.speler === p) rond(u.x, u.y, EENHEID[u.soort].zicht)
  for (const b of spel.gebouwen) if (b.speler === p) rond(b.x, b.y, 3)
  return z
}
export const inMist = (spel, p, x, y, z = zicht(spel, p)) => spel.mist && !z.has(sleutel(x, y))

// ——— bewegen (action_map.gd find_movement_tiles): elk vakje kost 1 AP, niet door de mist, niet over iets heen ———
// Geeft Map 'x,y' → { x, y, kost, vorige }.
export function bereik(spel, u, z) {
  const max = Math.min(u.ap, spel.ap[u.speler])
  const uit = new Map()
  if (max <= 0) return uit
  const metMist = spel.mist && !spel.computer[u.speler]
  z = metMist ? (z || zicht(spel, u.speler)) : null
  const rij = [{ x: u.x, y: u.y, kost: 0 }], gezien = new Set([sleutel(u.x, u.y)])
  for (let i = 0; i < rij.length; i++) {
    const c = rij[i]
    if (c.kost > 0) uit.set(sleutel(c.x, c.y), c)
    if (c.kost >= max) continue
    for (const [dx, dy] of RICHTINGEN) {
      const x = c.x + dx, y = c.y + dy, k = sleutel(x, y)
      if (gezien.has(k) || !vrij(spel, x, y) || (z && !z.has(k))) continue
      gezien.add(k)
      rij.push({ x, y, kost: c.kost + 1, vorige: c })
    }
  }
  return uit
}
export function pad(stap) { const p = []; for (let c = stap; c && c.kost > 0; c = c.vorige) p.unshift({ x: c.x, y: c.y }); return p }

const magHandelen = (spel, u) => !spel.afgelopen && u && u.speler === spel.speler

export function beweeg(spel, u, x, y) {
  if (!magHandelen(spel, u)) return null
  const doel = bereik(spel, u).get(sleutel(x, y))
  if (!doel) return null
  const route = pad(doel)
  u.ap -= doel.kost; spel.ap[u.speler] -= doel.kost
  const van = { x: u.x, y: u.y }
  u.x = x; u.y = y
  meld(spel, 'beweeg', { eenheid: u.id, van, route })
  return route
}

// ——— aanvallen (battle_controller.gd): de verdediger verliest de aanval van de aanvaller; leeft hij nog en heeft hij
// nog AP, dan slaat hij terug (en is daarna al zijn AP kwijt). Aanvallen kost 1 AP (eenheid en pot). ———
export function magAanvallen(spel, u, d) {
  return magHandelen(spel, u) && d && d.speler !== u.speler && naast(u, d) && kanAanvallen(spel, u) && kanRaken(u, d)
}
export function valAan(spel, u, d) {
  if (!magAanvallen(spel, u, d)) return null
  u.ap -= 1; u.aanvallen -= 1; spel.ap[u.speler] -= 1
  const schade = EENHEID[u.soort].aanval
  d.leven -= schade
  const uitslag = { aanvaller: u.id, verdediger: d.id, schade, dood: d.leven <= 0, terug: 0, aanvallerDood: false, x: d.x, y: d.y }
  if (uitslag.dood) dood(spel, d, u)
  else if (d.ap >= 1 && kanRaken(d, u)) {
    uitslag.terug = EENHEID[d.soort].aanval
    u.leven -= uitslag.terug; d.ap = 0
    if (u.leven <= 0) { uitslag.aanvallerDood = true; dood(spel, u, d) }
  }
  meld(spel, 'aanval', uitslag)
  return uitslag
}
function dood(spel, slachtoffer, dader) {
  spel.eenheden = spel.eenheden.filter(x => x !== slachtoffer)
  dader.gedood++
  spel.stats[dader.speler].gedood++; spel.stats[slachtoffer.speler].verloren++
  meld(spel, 'dood', { eenheid: slachtoffer.id, soort: slachtoffer.soort, speler: slachtoffer.speler, x: slachtoffer.x, y: slachtoffer.y })
}

// ——— innemen (action_controller.gd capture_building): alleen een soldaat, naast het gebouw, 1 AP. Hij gaat naar
// binnen (weg van het veld); bij een zendmast blijft hij staan en is zijn AP op. Het hoofdkwartier van de ander = gewonnen. ———
export function magInnemen(spel, u, b) {
  return magHandelen(spel, u) && b && u.soort === SOLDAAT && b.speler !== u.speler && naast(u, b) && u.ap >= 1 && spel.ap[u.speler] >= 1
}
export function neemIn(spel, u, b) {
  if (!magInnemen(spel, u, b)) return null
  spel.ap[u.speler] -= 1
  const vorige = b.speler
  b.speler = u.speler
  spel.stats[u.speler].ingenomen++
  const binnen = b.soort !== ZENDMAST
  if (binnen) spel.eenheden = spel.eenheden.filter(x => x !== u)
  else u.ap = 0
  meld(spel, 'inname', { gebouw: b.id, soort: b.soort, speler: u.speler, vorige, eenheid: u.id, binnen, x: b.x, y: b.y })
  if (b.soort === HQ) eindig(spel, u.speler)
  return { binnen }
}

// ——— een eenheid maken (spawn_unit_from_active_building) ———
export function magMaken(spel, b) {
  if (spel.afgelopen || !b || b.speler !== spel.speler || GEBOUW[b.soort].maakt === null || !b.spawn) return false
  return vrij(spel, b.spawn.x, b.spawn.y) && spel.ap[b.speler] >= GEBOUW[b.soort].prijs
}
export function maak(spel, b) {
  if (!magMaken(spel, b)) return null
  spel.ap[b.speler] -= GEBOUW[b.soort].prijs
  const u = maakEenheid(spel, GEBOUW[b.soort].maakt, b.speler, b.spawn.x, b.spawn.y)
  spel.stats[b.speler].gemaakt++
  meld(spel, 'gemaakt', { eenheid: u.id, gebouw: b.id, x: u.x, y: u.y })
  return u
}

// ——— beurten ———
function beginBeurt(spel, p) {
  spel.speler = p
  const beperkt = handicap(spel, p)
  for (const u of spel.eenheden) if (u.speler === p) { u.ap = beperkt ? EENHEID[u.soort].apBeperkt : EENHEID[u.soort].ap; u.aanvallen = 1 }
  let bonus = spel.gebouwen.filter(b => b.speler === p).reduce((s, b) => s + GEBOUW[b.soort].bonus, 0)
  if (beperkt) bonus = Math.floor(bonus * HANDICAP)
  if (spel.computer[p] && !spel.computer[1 - p] && spel.niveau === 'moeilijk') bonus = Math.floor(bonus * MOEILIJK_BONUS)
  spel.ap[p] += bonus
  meld(spel, 'beurt', { speler: p, beurt: spel.beurt, bonus })
}
// Makkelijk (de "easy mode" van het origineel): de computer krijgt 80% van zijn AP en zijn eenheden minder AP.
const handicap = (spel, p) => spel.niveau === 'makkelijk' && spel.computer[p] && !spel.computer[1 - p]

export function eindeBeurt(spel) {
  if (spel.afgelopen) return
  if (spel.speler === 1) spel.beurt++
  beginBeurt(spel, 1 - spel.speler)
}
function eindig(spel, winnaar) {
  spel.afgelopen = true; spel.winnaar = winnaar
  meld(spel, 'einde', { winnaar })
}
// Opgeven (de knop in het menu): de ander wint.
export function geefOp(spel, p = spel.speler) { if (!spel.afgelopen) eindig(spel, 1 - p) }

// ——— punten (voor het scorebord): alleen als je wint van de computer ———
export function punten(spel, p = 0) {
  if (spel.winnaar !== p) return 0
  const basis = { makkelijk: 1000, normaal: 2000, moeilijk: 3000 }[spel.niveau] || 2000
  const s = spel.stats[p]
  return basis + Math.max(0, 40 - spel.beurt) * 25 + s.gedood * 20 + s.ingenomen * 30
}

// ——— de computerspeler ———
// Kiest steeds de beste zet die er nu is, tot er geen goede meer is. Geeft een zet { soort, ... } of null (= einde beurt).
// Zetten: { soort: 'inname', eenheid, gebouw } | { soort: 'aanval', eenheid, doel } | { soort: 'beweeg', eenheid, x, y }
//         | { soort: 'maak', gebouw }
const WAARDE = [100, 220, 260]
const INNAME_WAARDE = [100000, 220, 260, 300, 420]

// Afstanden over het land (niet door eenheden en gebouwen heen) vanaf een doel, als het ware "hoe ver lopen".
function afstanden(spel, doelen, eigen) {
  const d = new Map(), rij = []
  for (const t of doelen) for (const [dx, dy] of RICHTINGEN) {
    const x = t.x + dx, y = t.y + dy, k = sleutel(x, y)
    if (!BEGAANBAAR.has(grondOp(spel, x, y)) || gebouwOp(spel, x, y) || d.has(k)) continue
    d.set(k, 0); rij.push({ x, y })
  }
  for (let i = 0; i < rij.length; i++) {
    const c = rij[i], dc = d.get(sleutel(c.x, c.y))
    for (const [dx, dy] of RICHTINGEN) {
      const x = c.x + dx, y = c.y + dy, k = sleutel(x, y)
      if (d.has(k) || !BEGAANBAAR.has(grondOp(spel, x, y)) || gebouwOp(spel, x, y)) continue
      const bezet = eenheidOp(spel, x, y)
      d.set(k, dc + 1 + (bezet && bezet.speler === eigen ? 2 : 0))
      rij.push({ x, y })
    }
  }
  return d
}

import { bloodBeschikbaar, rangschikBlood, aanvalBlood, bewegingBlood, wervingBlood } from './blood-ai.js?v=1'

export function computerZet(spel) {
  const p = spel.speler
  if (spel.afgelopen || spel.ap[p] < 1) return null
  const mijn = spel.eenheden.filter(u => u.speler === p), hun = spel.eenheden.filter(u => u.speler !== p)
  const zetten = []
  // 1. innemen en aanvallen (vanaf waar ze nu staan)
  for (const u of mijn) {
    for (const b of spel.gebouwen) if (magInnemen(spel, u, b)) zetten.push({ soort: 'inname', eenheid: u, gebouw: b, score: INNAME_WAARDE[b.soort] + (b.speler >= 0 ? 80 : 0) })
    for (const d of hun) if (magAanvallen(spel, u, d)) zetten.push({ soort: 'aanval', eenheid: u, doel: d, score: aanvalScore(spel, u, d) })
  }
  // 2. bewegen naar een doel
  const gebouwDoelen = spel.gebouwen.filter(b => b.speler !== p)
  const hqVijand = spel.gebouwen.find(b => b.soort === HQ && b.speler !== p)
  const mijnHq = spel.gebouwen.find(b => b.soort === HQ && b.speler === p)
  const naarGebouw = gebouwDoelen.length ? afstanden(spel, gebouwDoelen, p) : null
  const naarHq = hqVijand ? afstanden(spel, [hqVijand], p) : null
  const naarVijand = hun.length ? afstanden(spel, hun, p) : null
  // Bedreigt de ander mijn hoofdkwartier? Dan gaan tanks en helikopters terug.
  const dreiging = mijnHq && hun.some(u => u.soort === SOLDAAT && Math.abs(u.x - mijnHq.x) + Math.abs(u.y - mijnHq.y) <= 4)
  const naarMijnHq = dreiging ? afstanden(spel, hun.filter(u => Math.abs(u.x - mijnHq.x) + Math.abs(u.y - mijnHq.y) <= 4), p) : null
  // Hoeveel gebouwen heb ik al? Met genoeg gebouwen (of na een tijdje) gaat het om het hoofdkwartier van de ander.
  const mijnGebouwen = spel.gebouwen.filter(g => g.speler === p).length
  const aanvallen = spel.beurt > 12 || mijnGebouwen * 2 >= spel.gebouwen.length
  for (const u of mijn) {
    if (u.ap < 1) continue
    const k = sleutel(u.x, u.y)
    let kaart
    if (u.soort === SOLDAAT) {
      const dHq = naarHq ? (naarHq.get(k) ?? 999) : 999, dG = naarGebouw ? (naarGebouw.get(k) ?? 999) : 999
      kaart = naarHq && (aanvallen || dHq <= dG + 6) ? naarHq : (naarGebouw || naarHq)
    } else {
      const dV = naarVijand ? (naarVijand.get(k) ?? 999) : 999
      kaart = naarMijnHq || (naarVijand && dV <= 8 ? naarVijand : null) || naarHq || naarVijand || naarGebouw
    }
    if (!kaart) continue
    // tanks en helikopters blijven bij het hoofdkwartier van de ander op 2 afstand: zo houden ze de weg vrij voor soldaten
    const opAfstand = u.soort !== SOLDAAT && kaart === naarHq
    const afstand = d => (opAfstand ? (d < 3 ? (3 - d) * 3 : (d - 3) * 1.5) : d)
    const hier = afstand(kaart.get(sleutel(u.x, u.y)) ?? 999)
    if (hier === 0 && u.soort === SOLDAAT) continue   // staat al naast een gebouw: innemen (hierboven) of wachten
    let best = null
    for (const t of bereik(spel, u).values()) {
      const dt = afstand(kaart.get(sleutel(t.x, t.y)) ?? 999)
      let s = (hier - dt) * 12 - t.kost
      if (u.soort !== SOLDAAT) {
        // eindigen naast een vijand die ik nog kan raken, met AP over
        const over = u.ap - t.kost
        const doelwit = hun.find(d => Math.abs(d.x - t.x) + Math.abs(d.y - t.y) === 1 && kanRaken(u, d))
        if (doelwit && over >= 1) s += 40 + aanvalScore(spel, { ...u, x: t.x, y: t.y, ap: over }, doelwit) / 4
      } else if (dt === 0) s += 30
      // niet naast een sterke vijand gaan staan als soldaat
      if (u.soort === SOLDAAT && hun.some(d => d.soort !== SOLDAAT && Math.abs(d.x - t.x) + Math.abs(d.y - t.y) === 1) && dt > 0) s -= 25
      if (bloodBeschikbaar('tanks')) {
        const over = u.ap - t.kost
        const doelwit = u.soort !== SOLDAAT && hun.find(d => Math.abs(d.x - t.x) + Math.abs(d.y - t.y) === 1 && kanRaken(u, d))
        const bonus = doelwit && over >= 1 ? 40 + aanvalScore(spel, { ...u, x: t.x, y: t.y, ap: over }, doelwit) / 4 : 0
        s = bewegingBlood(hier, dt, t.kost, u.soort === SOLDAAT, bonus, hun.some(d => d.soort !== SOLDAAT && Math.abs(d.x - t.x) + Math.abs(d.y - t.y) === 1))
      }
      if (!best || s > best.s) best = { t, s }
    }
    if (best && best.s > 0) zetten.push({ soort: 'beweeg', eenheid: u, x: best.t.x, y: best.t.y, score: Math.min(best.s, 150) })
    // Een soldaat die vastzit achter een eigen eenheid: die eenheid gaat opzij
    if (u.soort === SOLDAAT && (!best || best.s <= 0) && hier > 0) {
      for (const [dx, dy] of RICHTINGEN) {
        const x = u.x + dx, y = u.y + dy, blok = eenheidOp(spel, x, y)
        if (!blok || blok.speler !== p || blok.ap < 1 || (kaart.get(sleutel(x, y)) ?? 999) >= hier) continue
        let opzij = null
        for (const t of bereik(spel, blok).values()) {
          const dt = kaart.get(sleutel(t.x, t.y)) ?? 999
          if (Math.abs(t.x - u.x) + Math.abs(t.y - u.y) <= 1) continue
          const s2 = (dt >= (kaart.get(sleutel(x, y)) ?? 999) ? 20 : 0) - t.kost
          if (!opzij || s2 > opzij.s) opzij = { t, s: s2 }
        }
        if (opzij) zetten.push({ soort: 'beweeg', eenheid: blok, x: opzij.t.x, y: opzij.t.y, score: 70 })
      }
    }
  }
  // 3. eenheden maken
  const soldaten = mijn.filter(u => u.soort === SOLDAAT).length, tanksHun = hun.filter(u => u.soort === TANK).length
  // niet te veel tanks en helikopters: die zetten de weg dicht voor de soldaten, en alleen een soldaat kan winnen (27 dec 2026)
  const zwaar = mijn.length - soldaten
  const teWinnen = spel.gebouwen.filter(b => b.speler !== p).length
  for (const b of spel.gebouwen) {
    if (!magMaken(spel, b) || mijn.length >= 20) continue
    const s = GEBOUW[b.soort].maakt
    if (s !== SOLDAAT && zwaar >= 8) continue
    let score = s === SOLDAAT ? (soldaten < 2 ? 160 : soldaten < Math.min(5, teWinnen + 1) ? 110 : 40)
      : s === TANK ? 120 : (tanksHun > 0 ? 130 : 90)
    if (dreiging) score += 40
    if (bloodBeschikbaar('tanks')) score = wervingBlood(s, soldaten, teWinnen, tanksHun, Boolean(dreiging))
    zetten.push({ soort: 'maak', gebouw: b, score })
  }
  if (!zetten.length) return null
  if (bloodBeschikbaar('tanks')) {
    const index = rangschikBlood(zetten.map(z => z.score), 0, true)
    return index < 0 ? null : zetten[index]
  }
  zetten.sort((a, b) => b.score - a.score)
  return zetten[0].score > 0 ? zetten[0] : null
}
function aanvalScore(spel, u, d) {
  const schade = EENHEID[u.soort].aanval
  if (bloodBeschikbaar('tanks')) return aanvalBlood(schade, d.leven, WAARDE[d.soort], d.ap >= 1 && kanRaken(d, u) ? EENHEID[d.soort].aanval : 0, u.leven, WAARDE[u.soort])
  if (schade >= d.leven) return 300 + WAARDE[d.soort]
  let s = schade * 10
  if (d.ap >= 1 && kanRaken(d, u)) {
    const terug = EENHEID[d.soort].aanval
    s -= terug * 7
    if (terug >= u.leven) s -= 250 + WAARDE[u.soort]
  }
  return s
}

// ——— online met een vriend (27 dec 2026): de stand en de zetten als bericht ———
// De grond staat al in de kaart, dus die hoeft niet mee over de lijn.
export function inpakken(spel) { const { grond, ...rest } = spel; return { ...rest, gebeurd: [] } }
export function uitpakken(p) {
  const kaart = KAARTEN.find(k => k.id === (p && p.kaart))
  if (!kaart || !Array.isArray(p.eenheden) || !Array.isArray(p.gebouwen)) return null
  return { ...p, grond: kaart.veld.map(r => [...r].map(c => (c === '.' ? -1 : AL.indexOf(c)))), gebeurd: [] }
}
// Een zet met nummers in plaats van de eenheden en gebouwen zelf, en weer terug (null = die zet bestaat hier niet).
export const zetBericht = z => ({ soort: z.soort, eenheid: z.eenheid && z.eenheid.id, doel: z.doel && z.doel.id, gebouw: z.gebouw && z.gebouw.id, x: z.x, y: z.y })
export function zetUitBericht(spel, b) {
  const eenheid = id => spel.eenheden.find(u => u.id === id), gebouw = id => spel.gebouwen.find(g => g.id === id)
  const z = { soort: b.soort, eenheid: eenheid(b.eenheid), doel: eenheid(b.doel), gebouw: gebouw(b.gebouw), x: b.x, y: b.y }
  const mag = { beweeg: z.eenheid, aanval: z.eenheid && z.doel, inname: z.eenheid && z.gebouw, maak: z.gebouw }[b.soort]
  return mag ? z : null
}

// Voer een zet van de computer uit (geeft wat er gebeurde, of null).
export function doeZet(spel, z) {
  if (!z) return null
  if (z.soort === 'inname') return neemIn(spel, z.eenheid, z.gebouw)
  if (z.soort === 'aanval') return valAan(spel, z.eenheid, z.doel)
  if (z.soort === 'beweeg') return beweeg(spel, z.eenheid, z.x, z.y)
  if (z.soort === 'maak') return maak(spel, z.gebouw)
  return null
}
// Een hele beurt van de computer in één keer (voor de test). Geeft het aantal zetten.
export function computerBeurt(spel, max = 200) {
  let n = 0
  for (; n < max; n++) { const z = computerZet(spel); if (!z || !doeZet(spel, z)) break }
  return n
}
