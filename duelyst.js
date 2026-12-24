// duelyst.js - de spelregels van OpenDuelyst ⚔️ zonder scherm (24 dec 2026, Marcel). Omgezet uit OpenDuelyst
// (https://github.com/open-duelyst/duelyst, CC0 1.0): gameSession.coffee, gameSetup.coffee, config.js en de modifiers.
//
// Het veld is 9 breed en 5 hoog. Elke speler heeft een generaal (25 leven); is die dood, dan heb je verloren.
// Mana: speler 1 begint met 2, speler 2 met 3; elke eigen beurt +1 (tot 9). Op (4,0), (4,4) en (5,2) staat een
// manabron: wie erop komt, krijgt die beurt 1 mana extra (een keer). Je begint met 5 kaarten en mag er 2 omruilen;
// hand max 6. Aan het eind van je beurt trek je een kaart. Een keer per beurt mag je een kaart vervangen.
// Een minion komt op een leeg vakje naast een eenheid van jou (ook schuin) en moet een beurt wachten. Lopen: 2 stappen
// (recht), door eigen eenheden heen, niet door vijanden. Aanvallen: een vakje ernaast (ook schuin); daarna is hij klaar.
// De ander slaat terug als hij jou kan raken. De bloedspreuk van je generaal wordt klaar in je 3e en 5e beurt en vanaf
// je 7e beurt elke beurt (als hij gebruikt is).
import { KAARTEN, STARTDECKS, GENERAAL } from './duelyst-kaarten.js?v=1'
export { KAARTEN, STARTDECKS, GENERAAL }

export const BREED = 9, HOOG = 5, MAX_MANA = 9, MAX_HAND = 6, BEGIN_HAND = 5, MAX_ARTEFACTEN = 3, ARTEFACT_DUUR = 3
export const BRONNEN = [[4, 0], [4, 4], [5, 2]]
export const NIVEAUS = ['makkelijk', 'normaal', 'moeilijk']
const RONDOM = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
const RECHT = [[1, 0], [-1, 0], [0, 1], [0, -1]]
export const opVeld = (x, y) => x >= 0 && y >= 0 && x < BREED && y < HOOG

// ——— toeval (met zaadje, zodat de tests en het bewaren steeds hetzelfde doen) ———
function toeval(spel) {
  let t = (spel.zaad = (spel.zaad + 0x6D2B79F5) >>> 0)
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const kies = (spel, lijst) => lijst[Math.floor(toeval(spel) * lijst.length)]
function schud(spel, lijst) { for (let i = lijst.length - 1; i > 0; i--) { const j = Math.floor(toeval(spel) * (i + 1));[lijst[i], lijst[j]] = [lijst[j], lijst[i]] } return lijst }

// ——— een nieuw spel ———
// decks: [{ leger, kaarten: [ids] }, …] (zonder generaal). Zonder decks: de startdecks.
export function nieuwSpel({ legers = [1, 2], decks = null, niveau = 'normaal', computer = [false, true], zaad } = {}) {
  const spel = {
    zaad: (zaad ?? Math.floor(Math.random() * 4294967296)) >>> 0, niveau, computer: computer.slice(), beurt: 0, aan: 0,
    volgnr: 0, eenheden: [], bronnen: BRONNEN.map(([x, y]) => ({ x, y })), winnaar: null, fase: 'omruilen',
    gebeurd: [], stats: [{ gedood: 0, schade: 0, kaarten: 0 }, { gedood: 0, schade: 0, kaarten: 0 }], omgeruild: [false, false],
  }
  spel.spelers = [0, 1].map(p => {
    const leger = decks ? decks[p].leger : legers[p]
    const kaarten = decks ? decks[p].kaarten.slice() : STARTDECKS[leger].slice()
    return { leger, generaal: GENERAAL[leger], deck: schud(spel, kaarten), hand: [], mana: p === 0 ? 2 : 3, maxMana: p === 0 ? 2 : 3, vervangen: 0, bloedKlaar: false, artefacten: [], eigenBeurten: 0, trekAanEinde: 0, generaalAtk: 0 }
  })
  for (const p of [0, 1]) {
    const g = maakEenheid(spel, spel.spelers[p].generaal, p, p === 0 ? 0 : BREED - 1, 2)
    g.moe = false
    for (let i = 0; i < BEGIN_HAND; i++) trek(spel, p, true)
  }
  return spel
}

// Begin van het spel: elke speler mag tot 2 kaarten omruilen (indexen in de hand). Daarna begint speler 1.
export function omruilen(spel, p, indexen = []) {
  if (spel.fase !== 'omruilen' || spel.omgeruild[p]) return false
  const s = spel.spelers[p]
  const weg = [...new Set(indexen)].filter(i => i >= 0 && i < s.hand.length).slice(0, 2).sort((a, b) => b - a)
  const terug = weg.map(i => s.hand.splice(i, 1)[0])
  for (let n = 0; n < terug.length; n++) {
    const i = s.deck.findIndex(id => !terug.includes(id))
    s.hand.push(i >= 0 ? s.deck.splice(i, 1)[0] : s.deck.shift())
  }
  s.deck.push(...terug); schud(spel, s.deck)
  spel.omgeruild[p] = true
  if (spel.omgeruild[0] && spel.omgeruild[1]) { spel.fase = 'spel'; beginBeurt(spel) }
  return true
}

function maakEenheid(spel, kaartId, speler, x, y) {
  const k = KAARTEN[kaartId]
  const e = { id: ++spel.volgnr, kaart: kaartId, speler, x, y, atk: k.atk, hp: k.hp, maxHp: k.hp, generaal: !!k.generaal, moe: !k.snel, zetten: 0, aanvallen: 0, verdoofd: 0, rugsteekTrek: false }
  spel.eenheden.push(e)
  return e
}

// ——— opzoeken ———
export const eenheidOp = (spel, x, y) => spel.eenheden.find(e => e.x === x && e.y === y && e.hp > 0) || null
export const eenheidMet = (spel, id) => spel.eenheden.find(e => e.id === id && e.hp > 0) || null
export const generaalVan = (spel, p) => spel.eenheden.find(e => e.generaal && e.speler === p) || null
export const kaartVan = e => KAARTEN[e.kaart]
export const naast = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1
export const leeg = (spel, x, y) => opVeld(x, y) && !eenheidOp(spel, x, y)
const rondom = (x, y) => RONDOM.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => opVeld(a, b))
export const vrijRondom = (spel, x, y) => rondom(x, y).filter(([a, b]) => leeg(spel, a, b))
export const opVijandHelft = e => e.speler === 0 ? e.x >= 5 : e.x <= 3

// De aanval van een eenheid nu (met ijver, infiltreer en de artefacten van de generaal).
export function aanval(spel, e) {
  const k = kaartVan(e)
  let a = e.atk
  if (k.ijver && ijverActief(spel, e)) a += k.ijver.atk
  if (k.infiltreer && opVijandHelft(e)) a += k.infiltreer.atk
  if (e.generaal) a += spel.spelers[e.speler].artefacten.reduce((s, t) => s + (KAARTEN[t.id].atk || 0), 0)
  return Math.max(0, a)
}
export function ijverActief(spel, e) { const g = generaalVan(spel, e.speler); return !!g && g !== e && naast(g, e) }
export const heeft = (e, sleutel) => !!kaartVan(e)[sleutel]

// ——— beurten ———
// Wanneer is de bloedspreuk weer klaar? (gameSession._getNumberOfTurnsUntilPlayerActivatesSignatureCard)
export function bloedKomtKlaar(eigenBeurt) { return eigenBeurt === 3 || eigenBeurt === 5 || eigenBeurt >= 7 }

function beginBeurt(spel) {
  const p = spel.aan, s = spel.spelers[p]
  s.eigenBeurten++
  if (spel.beurt > 1 && s.maxMana < MAX_MANA) s.maxMana++
  s.mana = s.maxMana; s.vervangen = 0
  if (!s.bloedKlaar && bloedKomtKlaar(s.eigenBeurten)) s.bloedKlaar = true
  for (const e of spel.eenheden) if (e.speler === p) { e.moe = false; e.zetten = 0; e.aanvallen = 0 }
  for (const e of spel.eenheden.slice()) {
    if (e.speler !== p || e.hp <= 0) continue
    const k = kaartVan(e)
    if (k.groei) { e.atk += k.groei.atk; e.hp += k.groei.hp; e.maxHp += k.groei.hp; meld(spel, { soort: 'groei', eenheid: e.id }) }
  }
  meld(spel, { soort: 'beurt', speler: p })
}

// Klaar met je beurt: een kaart trekken, verdoving voorbij, de ander is aan zet.
export function eindeBeurt(spel) {
  if (spel.winnaar !== null || spel.fase !== 'spel') return false
  const p = spel.aan, s = spel.spelers[p]
  for (let i = 0; i < 1 + s.trekAanEinde; i++) trek(spel, p)
  s.trekAanEinde = 0
  for (const e of spel.eenheden) if (e.speler === p && e.verdoofd > 0) e.verdoofd--
  spel.beurt++
  spel.aan = 1 - p
  beginBeurt(spel)
  return true
}

function trek(spel, p, stil = false) {
  const s = spel.spelers[p]
  if (!s.deck.length) return null
  const id = s.deck.shift()
  if (s.hand.length >= MAX_HAND) { if (!stil) meld(spel, { soort: 'verbrand', speler: p, kaart: id }); return null }
  s.hand.push(id)
  if (!stil) meld(spel, { soort: 'trek', speler: p, kaart: id })
  return id
}

// Een keer per beurt: een kaart terug in het deck en een andere trekken.
export function magVervangen(spel, p) { const s = spel.spelers[p]; return spel.fase === 'spel' && spel.aan === p && spel.winnaar === null && s.vervangen < 1 && s.deck.length > 0 }
export function vervang(spel, p, index) {
  if (!magVervangen(spel, p)) return false
  const s = spel.spelers[p]
  if (index < 0 || index >= s.hand.length) return false
  const oud = s.hand.splice(index, 1)[0]
  let i = s.deck.findIndex(id => id !== oud)
  if (i < 0) i = 0
  const nieuw = s.deck.splice(i, 1)[0]
  s.deck.push(oud); schud(spel, s.deck)
  s.hand.splice(index, 0, nieuw)
  s.vervangen++
  meld(spel, { soort: 'vervang', speler: p, kaart: nieuw })
  return true
}

// ——— meldingen voor het scherm ———
function meld(spel, g) { spel.gebeurd.push(g) }
export function gebeurtenissen(spel) { const g = spel.gebeurd; spel.gebeurd = []; return g }

// ——— een eenheid op het veld zetten ———
// Waar mag kaart k van speler p komen?
export function plekkenVoorEenheid(spel, p, k) {
  const uit = []
  for (let x = 0; x < BREED; x++) for (let y = 0; y < HOOG; y++) {
    if (!leeg(spel, x, y)) continue
    if (k.luchtlanding || spel.eenheden.some(e => e.hp > 0 && e.speler === p && naast(e, { x, y }))) uit.push([x, y])
  }
  return uit
}

function zetNeer(spel, kaartId, p, x, y, uitHand) {
  const e = maakEenheid(spel, kaartId, p, x, y)
  meld(spel, { soort: 'neer', eenheid: e.id, kaart: kaartId, speler: p, x, y })
  opBron(spel, e)
  const k = KAARTEN[kaartId]
  if (uitHand && k.openingszet === 'wraithling') {
    const vrij = vrijRondom(spel, x, y)
    if (vrij.length) { const [a, b] = kies(spel, vrij); zetNeer(spel, 'faction4_wraithling', p, a, b, false) }
  }
  return e
}

function opBron(spel, e) {
  const i = spel.bronnen.findIndex(b => b.x === e.x && b.y === e.y)
  if (i < 0) return
  spel.bronnen.splice(i, 1)
  spel.spelers[e.speler].mana++
  meld(spel, { soort: 'bron', speler: e.speler, x: e.x, y: e.y })
}

// ——— spreuken: waar mag je ze op richten? ———
export function doelen(spel, p, k) {
  const vij = 1 - p, g = generaalVan(spel, p), uit = []
  const minions = spel.eenheden.filter(e => e.hp > 0 && !e.generaal)
  switch (k.doel) {
    case null: case undefined: return null
    case 'minion': return minions.map(e => [e.x, e.y])
    case 'alles': return spel.eenheden.filter(e => e.hp > 0).map(e => [e.x, e.y])
    case 'vriendMinion': return minions.filter(e => e.speler === p).map(e => [e.x, e.y])
    case 'vijandMinion': return minions.filter(e => e.speler === vij).map(e => [e.x, e.y])
    case 'vriendMinionNaastGeneraal': return minions.filter(e => e.speler === p && g && naast(e, g)).map(e => [e.x, e.y])
    case 'vijandMinionNaastGeneraal': return minions.filter(e => e.speler === vij && g && naast(e, g)).map(e => [e.x, e.y])
    case 'zwaksteMinion': {
      if (!minions.length) return []
      const laag = Math.min(...minions.map(e => aanval(spel, e)))
      return minions.filter(e => aanval(spel, e) === laag).map(e => [e.x, e.y])
    }
    case 'leegVak': for (let x = 0; x < BREED; x++) for (let y = 0; y < HOOG; y++) if (leeg(spel, x, y)) uit.push([x, y]); return uit
  }
  return []
}
// Tweede doel (Blink: waar de minion heen gaat).
export function tweedeDoelen(spel, p, k, x, y) {
  if (k.tweedeDoel === 'blinkVak') {
    const uit = []
    for (let a = 0; a < BREED; a++) for (let b = 0; b < HOOG; b++) if (Math.abs(a - x) + Math.abs(b - y) <= 2 && (a !== x || b !== y) && leeg(spel, a, b)) uit.push([a, b])
    return uit
  }
  return null
}

// ——— een kaart spelen ———
// Wat kan er met kaart `index` uit de hand van p? { mag, plekken (eenheid), doelen (spreuk), reden }
export function kaartInfo(spel, p, kaartId) {
  const k = KAARTEN[kaartId], s = spel.spelers[p]
  const aanZet = spel.fase === 'spel' && spel.aan === p && spel.winnaar === null
  if (!aanZet) return { mag: false, reden: 'beurt' }
  if (k.mana > s.mana) return { mag: false, reden: 'mana' }
  if (k.soort === 'eenheid') { const pl = plekkenVoorEenheid(spel, p, k); return { mag: pl.length > 0, plekken: pl, reden: pl.length ? null : 'plek' } }
  if (k.soort === 'artefact') return { mag: true, plekken: null }
  const d = doelen(spel, p, k)
  if (d === null) return { mag: true, doelen: null }
  if (k.tweedeDoel) { const goed = d.filter(([x, y]) => tweedeDoelen(spel, p, k, x, y).length); return { mag: goed.length > 0, doelen: goed, reden: goed.length ? null : 'doel' } }
  return { mag: d.length > 0, doelen: d, reden: d.length ? null : 'doel' }
}

// speel(spel, p, index, x, y, x2, y2): kaart `index` uit de hand. index = 'bloed' voor de bloedspreuk.
export function speel(spel, p, index, x, y, x2, y2) {
  if (spel.fase !== 'spel' || spel.aan !== p || spel.winnaar !== null) return false
  const s = spel.spelers[p]
  const bloed = index === 'bloed'
  const kaartId = bloed ? KAARTEN[s.generaal].bloed : s.hand[index]
  if (!kaartId || (bloed && !s.bloedKlaar)) return false
  const k = KAARTEN[kaartId]
  if (k.mana > s.mana) return false
  if (k.soort === 'eenheid') {
    if (!plekkenVoorEenheid(spel, p, k).some(([a, b]) => a === x && b === y)) return false
  } else if (k.soort === 'spreuk') {
    const d = doelen(spel, p, k)
    if (d !== null && !d.some(([a, b]) => a === x && b === y)) return false
    if (k.tweedeDoel && !tweedeDoelen(spel, p, k, x, y).some(([a, b]) => a === x2 && b === y2)) return false
  }
  s.mana -= k.mana
  if (bloed) s.bloedKlaar = false; else s.hand.splice(index, 1)
  spel.stats[p].kaarten++
  meld(spel, { soort: 'speel', speler: p, kaart: kaartId, x, y, bloed })
  if (k.soort === 'eenheid') zetNeer(spel, kaartId, p, x, y, true)
  else if (k.soort === 'artefact') {
    if (s.artefacten.length >= MAX_ARTEFACTEN) s.artefacten.shift()
    s.artefacten.push({ id: kaartId, duur: ARTEFACT_DUUR })
  } else {
    werk(spel, p, k, x, y, x2, y2)
    if (s.artefacten.some(a => KAARTEN[a.id].werking === 'bloedmasker')) {
      for (const a of s.artefacten) if (KAARTEN[a.id].werking === 'bloedmasker') { const vg = generaalVan(spel, 1 - p); if (vg) doeSchade(spel, vg, 1, null) }
    }
  }
  ruimOp(spel)
  return true
}

function buff(spel, e, atk, hp) { e.atk += atk; e.hp += hp; e.maxHp += hp; meld(spel, { soort: 'buff', eenheid: e.id, atk, hp }) }

function werk(spel, p, k, x, y, x2, y2) {
  const doel = x != null ? eenheidOp(spel, x, y) : null
  const g = generaalVan(spel, p), vg = generaalVan(spel, 1 - p)
  const plaatsRond = (cx, cy, id, n) => {
    for (let i = 0; i < n; i++) { const vrij = vrijRondom(spel, cx, cy); if (!vrij.length) return; const [a, b] = kies(spel, vrij); zetNeer(spel, id, p, a, b, false) }
  }
  switch (k.werking) {
    case 'schade': doeSchade(spel, doel, k.schade, null); break
    case 'roar': buff(spel, doel, 2, 0); break
    case 'buff': buff(spel, doel, k.buff.atk, k.buff.hp); break
    case 'wens': buff(spel, doel, 1, 1); trek(spel, p); break
    case 'killingEdge': buff(spel, doel, 4, 2); if (heeft(doel, 'rugsteek')) spel.spelers[p].trekAanEinde++; break
    case 'frostfire': buff(spel, doel, 3, kaartVan(doel).ras === 'vespyr' ? 3 : 0); break
    case 'oorlogsgolf': for (const e of spel.eenheden) if (e.hp > 0 && e.speler === p && !e.generaal) buff(spel, e, 1, 1); break
    case 'overload': g.atk += 1; meld(spel, { soort: 'buff', eenheid: g.id, atk: 1, hp: 0 }); break
    case 'vernietig': dood(spel, doel); break
    case 'duistereVerandering': { const [a, b] = [doel.x, doel.y]; dood(spel, doel); ruimOp(spel); if (leeg(spel, a, b)) zetNeer(spel, 'faction4_wraithling', p, a, b, false); break }
    case 'bevries': doeSchade(spel, doel, 1, null); if (doel.hp > 0) { doel.verdoofd = doel.speler === spel.aan ? 2 : 1; meld(spel, { soort: 'verdoofd', eenheid: doel.id }) } break
    case 'blink': meld(spel, { soort: 'teleport', eenheid: doel.id, van: [doel.x, doel.y], naar: [x2, y2] }); doel.x = x2; doel.y = y2; opBron(spel, doel); break
    case 'dervish': if (g) plaatsRond(g.x, g.y, 'faction3_irondervish', 1); break
    case 'schaduwkroost': if (g) plaatsRond(g.x, g.y, 'faction4_wraithling', 2); break
    case 'zwerm': {
      zetNeer(spel, 'faction4_wraithling', p, x, y, false)
      let laatst = [x, y]
      for (let i = 0; i < 2; i++) {
        const vrij = vrijRondom(spel, laatst[0], laatst[1]).concat(vrijRondom(spel, x, y))
        if (!vrij.length) break
        laatst = kies(spel, vrij); zetNeer(spel, 'faction4_wraithling', p, laatst[0], laatst[1], false)
      }
      break
    }
    case 'warbird': if (vg) for (const e of spel.eenheden.slice()) if (e.hp > 0 && e.speler !== p && e.x === vg.x) doeSchade(spel, e, 2, null); break
  }
}

// ——— schade en doodgaan ———
function doeSchade(spel, doel, n, bron) {
  if (!doel || doel.hp <= 0 || n <= 0) return 0
  doel.hp -= n
  if (bron) spel.stats[bron.speler].schade += n
  meld(spel, { soort: 'schade', eenheid: doel.id, n, x: doel.x, y: doel.y })
  if (doel.generaal) {
    const s = spel.spelers[doel.speler]
    for (const a of s.artefacten) a.duur--
    const kapot = s.artefacten.filter(a => a.duur <= 0)
    if (kapot.length) { s.artefacten = s.artefacten.filter(a => a.duur > 0); for (const a of kapot) meld(spel, { soort: 'artefactKapot', speler: doel.speler, kaart: a.id }) }
  }
  if (bron && bron.generaal && bron.hp > 0) {
    const s = spel.spelers[bron.speler]
    for (const a of s.artefacten) if (KAARTEN[a.id].werking === 'hoorn') {
      const vrij = vrijRondom(spel, bron.x, bron.y)
      if (vrij.length) { const [x, y] = kies(spel, vrij); zetNeer(spel, 'faction4_wraithling', bron.speler, x, y, false) }
    }
  }
  if (doel.hp <= 0) dood(spel, doel, bron)
  return n
}

function dood(spel, e, bron) {
  if (!e || e.dood) return
  e.dood = true; e.hp = Math.min(e.hp, 0)
  meld(spel, { soort: 'dood', eenheid: e.id, kaart: e.kaart, x: e.x, y: e.y })
  if (bron && bron.speler !== e.speler) spel.stats[bron.speler].gedood++
  if (e.generaal) { if (spel.winnaar === null) spel.winnaar = 1 - e.speler; return }
  const k = kaartVan(e)
  if (k.laatsteWens === 'trek') trek(spel, e.speler)
  for (const o of spel.eenheden) if (o !== e && o.hp > 0 && kaartVan(o).dodenwacht) { const d = kaartVan(o).dodenwacht; buff(spel, o, d.atk, d.hp) }
}

function ruimOp(spel) { spel.eenheden = spel.eenheden.filter(e => e.hp > 0) }

// ——— lopen ———
// Kan deze eenheid nog iets doen? Dubbel (Celerity) = twee keer.
const acties = e => (heeft(e, 'dubbel') ? 2 : 1)
export function geprovoceerd(spel, e) { return spel.eenheden.filter(o => o.hp > 0 && o.speler !== e.speler && heeft(o, 'provoceer') && naast(o, e)) }
export function magLopen(spel, e) {
  if (!e || e.hp <= 0 || spel.fase !== 'spel' || spel.winnaar !== null || e.speler !== spel.aan || e.moe || e.verdoofd > 0) return false
  if (e.aanvallen >= acties(e) || e.zetten > e.aanvallen) return false
  return geprovoceerd(spel, e).length === 0
}
export function loopVakken(spel, e) {
  if (!magLopen(spel, e)) return []
  if (heeft(e, 'vliegen')) { const uit = []; for (let x = 0; x < BREED; x++) for (let y = 0; y < HOOG; y++) if (leeg(spel, x, y)) uit.push([x, y]); return uit }
  const gezien = new Set([e.x + ',' + e.y]), uit = []
  let rand = [[e.x, e.y]]
  for (let stap = 0; stap < 2; stap++) {
    const volgende = []
    for (const [x, y] of rand) for (const [dx, dy] of RECHT) {
      const a = x + dx, b = y + dy, s = a + ',' + b
      if (!opVeld(a, b) || gezien.has(s)) continue
      const o = eenheidOp(spel, a, b)
      if (o && o.speler !== e.speler) continue
      gezien.add(s); volgende.push([a, b])
      if (!o) uit.push([a, b])
    }
    rand = volgende
  }
  return uit
}
export function beweeg(spel, id, x, y) {
  const e = eenheidMet(spel, id)
  if (!loopVakken(spel, e).some(([a, b]) => a === x && b === y)) return false
  meld(spel, { soort: 'loop', eenheid: e.id, van: [e.x, e.y], naar: [x, y], vliegen: heeft(e, 'vliegen') })
  e.x = x; e.y = y; e.zetten++
  opBron(spel, e)
  return true
}

// ——— aanvallen ———
// Kan a doel d raken? Naast elkaar; afstand = overal; knal = ook in dezelfde rij of kolom.
export function kanRaken(spel, a, d) {
  if (naast(a, d)) return true
  if (heeft(a, 'afstand')) return true
  if (heeft(a, 'knal') && (a.x === d.x || a.y === d.y)) return true
  return false
}
export function magAanvallen(spel, e) {
  return !!e && e.hp > 0 && spel.fase === 'spel' && spel.winnaar === null && e.speler === spel.aan && !e.moe && e.verdoofd <= 0 && e.aanvallen < acties(e)
}
export function aanvalDoelen(spel, e) {
  if (!magAanvallen(spel, e)) return []
  let vij = spel.eenheden.filter(o => o.hp > 0 && o.speler !== e.speler && kanRaken(spel, e, o))
  const prov = geprovoceerd(spel, e)
  if (prov.length) vij = vij.filter(o => prov.includes(o))
  return vij.map(o => [o.x, o.y])
}
export const isRugsteek = (a, d) => !!kaartVan(a).rugsteek && a.y === d.y && (d.speler === 0 ? a.x === d.x - 1 : a.x === d.x + 1)
export function valAan(spel, id, x, y) {
  const a = eenheidMet(spel, id), d = eenheidOp(spel, x, y)
  if (!a || !d || !aanvalDoelen(spel, a).some(([p, q]) => p === x && q === y)) return false
  const rug = isRugsteek(a, d)
  let n = aanval(spel, a) + (rug ? kaartVan(a).rugsteek : 0)
  meld(spel, { soort: 'aanval', eenheid: a.id, doel: d.id, van: [a.x, a.y], naar: [d.x, d.y], rugsteek: rug })
  a.aanvallen++
  if (a.zetten < a.aanvallen) a.zetten = a.aanvallen
  // Knal: alle vijanden in die richting.
  const geraakt = [d]
  if (heeft(a, 'knal') && (a.x === d.x || a.y === d.y)) {
    const dx = Math.sign(d.x - a.x), dy = Math.sign(d.y - a.y)
    for (let cx = a.x + dx, cy = a.y + dy; opVeld(cx, cy); cx += dx, cy += dy) {
      const o = eenheidOp(spel, cx, cy)
      if (o && o.speler !== a.speler && o !== d) geraakt.push(o)
    }
  }
  for (const o of geraakt) doeSchade(spel, o, o.generaal && heeft(a, 'dubbelTegenGeneraal') ? n * 2 : n, a)
  // Terugslaan: als het doel nog leeft, niet verdoofd is en de aanvaller kan raken (niet bij rugsteek).
  if (!rug && d.hp > 0 && a.hp > 0 && d.verdoofd <= 0 && kanRaken(spel, d, a)) {
    const t = aanval(spel, d)
    meld(spel, { soort: 'terug', eenheid: d.id, doel: a.id })
    doeSchade(spel, a, a.generaal && heeft(d, 'dubbelTegenGeneraal') ? t * 2 : t, d)
  }
  ruimOp(spel)
  return true
}

// ——— opgeven en punten ———
export function geefOp(spel, p) { if (spel.winnaar === null) { spel.winnaar = 1 - p; spel.opgegeven = p; meld(spel, { soort: 'opgegeven', speler: p }) } }
export function punten(spel, p) {
  if (spel.winnaar !== p) return 0
  const basis = { makkelijk: 1000, normaal: 2000, moeilijk: 3000 }[spel.niveau] || 1000
  const g = generaalVan(spel, p)
  return basis + Math.max(0, 30 - spel.spelers[p].eigenBeurten) * 30 + (g ? g.hp : 0) * 20 + spel.stats[p].gedood * 15
}

// ——— kopie (voor de computer) ———
export function kopie(spel) {
  return { ...spel, gebeurd: [], computer: spel.computer.slice(), omgeruild: spel.omgeruild.slice(), stats: spel.stats.map(s => ({ ...s })), bronnen: spel.bronnen.map(b => ({ ...b })), eenheden: spel.eenheden.map(e => ({ ...e })), spelers: spel.spelers.map(s => ({ ...s, deck: s.deck.slice(), hand: s.hand.slice(), artefacten: s.artefacten.map(a => ({ ...a })) })) }
}

// ——— de computer ———
// Alle zetten die nu kunnen (voor speler p).
export function alleZetten(spel, p) {
  const z = []
  if (spel.fase !== 'spel' || spel.aan !== p || spel.winnaar !== null) return z
  const s = spel.spelers[p]
  const metKaart = (index, kaartId) => {
    const k = KAARTEN[kaartId]
    if (k.mana > s.mana) return
    if (k.soort === 'eenheid') for (const [x, y] of plekkenVoorEenheid(spel, p, k)) z.push({ soort: 'speel', index, x, y })
    else if (k.soort === 'artefact') z.push({ soort: 'speel', index })
    else {
      const d = doelen(spel, p, k)
      if (d === null) z.push({ soort: 'speel', index })
      else for (const [x, y] of d) {
        if (k.tweedeDoel) for (const [x2, y2] of tweedeDoelen(spel, p, k, x, y)) z.push({ soort: 'speel', index, x, y, x2, y2 })
        else z.push({ soort: 'speel', index, x, y })
      }
    }
  }
  const gezien = new Set()
  s.hand.forEach((id, i) => { if (!gezien.has(id)) { gezien.add(id); metKaart(i, id) } })
  if (s.bloedKlaar) metKaart('bloed', KAARTEN[s.generaal].bloed)
  for (const e of spel.eenheden) if (e.speler === p && e.hp > 0) {
    for (const [x, y] of aanvalDoelen(spel, e)) z.push({ soort: 'aanval', id: e.id, x, y })
    for (const [x, y] of loopVakken(spel, e)) z.push({ soort: 'loop', id: e.id, x, y })
  }
  return z
}
export function doeZet(spel, p, z) {
  if (z.soort === 'speel') return speel(spel, p, z.index, z.x, z.y, z.x2, z.y2)
  if (z.soort === 'aanval') return valAan(spel, z.id, z.x, z.y)
  if (z.soort === 'loop') return beweeg(spel, z.id, z.x, z.y)
  if (z.soort === 'vervang') return vervang(spel, p, z.index)
  return false
}

// Hoe goed staat speler p ervoor?
export function waarde(spel, p) {
  if (spel.winnaar === p) return 1e6
  if (spel.winnaar === 1 - p) return -1e6
  let w = 0
  const mijnG = generaalVan(spel, p), zijnG = generaalVan(spel, 1 - p)
  w += mijnG.hp * 6 - zijnG.hp * 7
  for (const e of spel.eenheden) {
    if (e.hp <= 0 || e.generaal) continue
    const k = kaartVan(e)
    let v = aanval(spel, e) * 2 + e.hp * 1.5 + 2
    if (k.provoceer) v += 2
    if (k.vliegen || k.afstand || k.knal) v += 2
    if (k.groei) v += 3
    if (k.dodenwacht) v += 1
    const vijG = e.speler === p ? zijnG : mijnG
    v += Math.max(0, 6 - (Math.abs(e.x - vijG.x) + Math.abs(e.y - vijG.y))) * 0.4
    w += e.speler === p ? v : -v
  }
  // Wat kan de ander mij volgende beurt doen? (bedreiging van mijn generaal)
  let gevaar = 0
  for (const e of spel.eenheden) if (e.speler !== p && e.hp > 0) {
    const d = Math.max(Math.abs(e.x - mijnG.x), Math.abs(e.y - mijnG.y))
    if (d <= 3 || heeft(e, 'afstand') || heeft(e, 'vliegen')) gevaar += aanval(spel, e)
  }
  w -= gevaar * (spel.niveau === 'moeilijk' ? 1.5 : 0.8)
  if (gevaar >= mijnG.hp) w -= 400
  let kans = 0
  for (const e of spel.eenheden) if (e.speler === p && e.hp > 0) {
    const d = Math.max(Math.abs(e.x - zijnG.x), Math.abs(e.y - zijnG.y))
    if (d <= 3 || heeft(e, 'afstand') || heeft(e, 'vliegen')) kans += aanval(spel, e)
  }
  w += kans * 0.6
  const s = spel.spelers[p]
  w += s.hand.length * 1.2 + s.artefacten.reduce((t, a) => t + a.duur, 0) * 1.5
  for (const b of spel.bronnen) { if (Math.max(Math.abs(b.x - mijnG.x), Math.abs(b.y - mijnG.y)) <= 1) w += 0.5 }
  return w
}

// Kies de beste zet voor p (of null = klaar). Makkelijk kiest soms iets slechters en ziet minder.
export function computerZet(spel, p, diep = false) {
  const zetten = alleZetten(spel, p)
  if (!zetten.length) return null
  const nu = waarde(spel, p)
  let best = null, bestW = -Infinity
  const ruis = spel.niveau === 'makkelijk' ? 14 : spel.niveau === 'normaal' ? 5 : 0
  const lijst = []
  for (const z of zetten) {
    const k = kopie(spel)
    if (!doeZet(k, p, z)) continue
    let w = waarde(k, p)
    if (k.winnaar === p) return z
    // Lopen en dan aanvallen: kijk een stap verder (niet op makkelijk).
    if (z.soort === 'loop' && spel.niveau !== 'makkelijk') {
      const e = eenheidMet(k, z.id)
      for (const [x, y] of aanvalDoelen(k, e)) {
        const k2 = kopie(k)
        if (!valAan(k2, z.id, x, y)) continue
        if (k2.winnaar === p) return z
        w = Math.max(w, waarde(k2, p) - 0.5)
      }
    }
    // Een kaart spelen is meestal goed: mana die je overhoudt is weg.
    if (z.soort === 'speel') w += 1.5 + (KAARTEN[z.index === 'bloed' ? KAARTEN[spel.spelers[p].generaal].bloed : spel.spelers[p].hand[z.index]].mana || 0) * 0.6
    w += (toeval(spel) - 0.5) * ruis
    lijst.push({ z, w, k })
    if (w > bestW) { bestW = w; best = z }
  }
  // Moeilijk: speel voor de 6 beste zetten de rest van de beurt uit en kijk wat er aan het eind van overblijft.
  if (spel.niveau === 'moeilijk' && !diep && lijst.length > 1) {
    lijst.sort((a, b) => b.w - a.w)
    let rbest = null, rw = -Infinity
    for (const { z, k } of lijst.slice(0, 6)) {
      let n = 0
      while (n++ < 25 && k.winnaar === null && k.aan === p) { const z2 = computerZet(k, p, true); if (!z2 || !doeZet(k, p, z2)) break }
      const w = waarde(k, p)
      if (w > rw) { rw = w; rbest = z }
    }
    return rw > nu - 0.5 ? rbest : null
  }
  if (!best || bestW < nu - (spel.niveau === 'makkelijk' ? 6 : 0.5)) return null
  return best
}

// Een hele beurt voor de computer (zonder animaties; voor de test). Geeft het aantal zetten.
export function computerBeurt(spel, p = spel.aan, max = 60) {
  let n = 0
  while (n < max && spel.winnaar === null && spel.aan === p) {
    const z = computerZet(spel, p)
    if (!z) break
    if (!doeZet(spel, p, z)) break
    n++
  }
  if (spel.winnaar === null && spel.aan === p) eindeBeurt(spel)
  return n
}

// De computer ruilt dure kaarten om aan het begin.
export function computerOmruilen(spel, p) {
  const h = spel.spelers[p].hand
  const weg = h.map((id, i) => [KAARTEN[id].mana, i]).filter(([m]) => m >= 5).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => i)
  return omruilen(spel, p, weg)
}
