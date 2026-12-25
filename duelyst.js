// duelyst.js - de spelregels van OpenDuelyst ⚔️ zonder scherm (24 dec 2026, Marcel; stap 2: 25 dec 2026). Omgezet uit
// OpenDuelyst (https://github.com/open-duelyst/duelyst, CC0 1.0): gameSession.coffee, gameSetup.coffee, config.js en de
// modifiers. De werking van elke kaart staat in duelyst-kaarten.js en gebruikt de hulpjes (A) van dit bestand.
//
// Het veld is 9 breed en 5 hoog. Elke speler heeft een generaal (25 leven); is die dood, dan heb je verloren.
// Mana: speler 1 begint met 2, speler 2 met 3; elke eigen beurt +1 (tot 9). Op (4,0), (4,4) en (5,2) staat een
// manabron: wie erop komt, krijgt die beurt 1 mana extra (een keer). Je begint met 5 kaarten en mag er 2 omruilen;
// hand max 6. Aan het eind van je beurt trek je een kaart. Een keer per beurt mag je een kaart vervangen.
// Een minion komt op een leeg vakje naast een eenheid van jou (ook schuin) en moet een beurt wachten. Lopen: 2 stappen
// (recht), door eigen eenheden heen, niet door vijanden. Aanvallen: een vakje ernaast (ook schuin); daarna is hij klaar.
// De ander slaat terug als hij jou kan raken. De bloedspreuk van je generaal wordt klaar in je 3e en 5e beurt en vanaf
// je 7e beurt elke beurt (als hij gebruikt is).
//
// Een eenheid: { id, kaart, speler, x, y, schade, mods: [...], gedispeld, generaal, moe, zetten, aanvallen, verdoofd }.
// Leven = maxLeven - schade. Een mod: { atk, hp, zetAtk, zetHp, snelheid, sleutels: {…}, werking: 'naam', tot, van }.
// `werking` wijst naar WERKINGEN in duelyst-kaarten.js (zo blijft een spel gewone JSON om te bewaren).
// tot: 'einde' (einde van deze beurt), 'mijnBeurt' (tot het begin van de volgende beurt van speler `van`).
import { KAARTEN, STARTDECKS, GENERAAL, GENERAALS, LEGERS, DECK_GROOTTE, MAX_ZELFDE, WERKINGEN } from './duelyst-kaarten.js?v=1'
export { KAARTEN, STARTDECKS, GENERAAL, GENERAALS, LEGERS, DECK_GROOTTE, MAX_ZELFDE }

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
const kies = (spel, lijst) => (lijst.length ? lijst[Math.floor(toeval(spel) * lijst.length)] : null)
function schud(spel, lijst) { for (let i = lijst.length - 1; i > 0; i--) { const j = Math.floor(toeval(spel) * (i + 1));[lijst[i], lijst[j]] = [lijst[j], lijst[i]] } return lijst }

// ——— een nieuw spel ———
// decks: [{ leger, generaal, kaarten: [ids] }, …] (zonder generaal). Zonder decks: de startdecks.
export function nieuwSpel({ legers = [1, 2], decks = null, niveau = 'normaal', computer = [false, true], zaad } = {}) {
  const spel = {
    zaad: (zaad ?? Math.floor(Math.random() * 4294967296)) >>> 0, niveau, computer: computer.slice(), beurt: 0, aan: 0,
    volgnr: 0, eenheden: [], bronnen: BRONNEN.map(([x, y]) => ({ x, y })), kruip: [], winnaar: null, fase: 'omruilen',
    gebeurd: [], stats: [{ gedood: 0, schade: 0, kaarten: 0 }, { gedood: 0, schade: 0, kaarten: 0 }], omgeruild: [false, false],
    doden: [], tijdelijk: [],
  }
  spel.spelers = [0, 1].map(p => {
    const d = decks ? decks[p] : null
    const leger = d ? d.leger : legers[p]
    const kaarten = d ? d.kaarten.slice() : STARTDECKS[leger].slice()
    return {
      leger, generaal: (d && d.generaal) || GENERAAL[leger], deck: schud(spel, kaarten), hand: [], vast: [], mana: p === 0 ? 2 : 3, maxMana: p === 0 ? 2 : 3,
      vervangen: 0, bloedKlaar: false, artefacten: [], eigenBeurten: 0, trekAanEinde: 0, mods: [], spreuken: [], mech: 0, gespeeldDezeBeurt: 0,
    }
  })
  for (const p of [0, 1]) {
    maakEenheid(spel, spel.spelers[p].generaal, p, p === 0 ? 0 : BREED - 1, 2).moe = false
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
  const e = { id: ++spel.volgnr, kaart: kaartId, speler, x, y, schade: 0, mods: [], gedispeld: false, generaal: !!k.generaal, moe: true, zetten: 0, aanvallen: 0, verdoofd: 0 }
  spel.eenheden.push(e)
  return e
}

// ——— opzoeken ———
export const eenheidOp = (spel, x, y) => spel.eenheden.find(e => e.x === x && e.y === y && !e.dood) || null
export const eenheidMet = (spel, id) => spel.eenheden.find(e => e.id === id && !e.dood) || null
export const generaalVan = (spel, p) => spel.eenheden.find(e => e.generaal && e.speler === p && !e.dood) || null
export const kaartVan = e => KAARTEN[e.kaart]
export const naast = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1
export const leeg = (spel, x, y) => opVeld(x, y) && !eenheidOp(spel, x, y)
const rondom = (x, y) => RONDOM.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => opVeld(a, b))
export const vrijRondom = (spel, x, y) => rondom(x, y).filter(([a, b]) => leeg(spel, a, b))
const alleVakken = () => { const v = []; for (let x = 0; x < BREED; x++) for (let y = 0; y < HOOG; y++) v.push([x, y]); return v }
export const vrijeVakken = spel => alleVakken().filter(([x, y]) => leeg(spel, x, y))
export const opVijandHelft = e => e.speler === 0 ? e.x >= 5 : e.x <= 3
export const opEigenHelft = (p, x) => p === 0 ? x <= 3 : x >= 5
export const voorVan = e => [e.x + (e.speler === 0 ? 1 : -1), e.y]
const levend = spel => spel.eenheden.filter(e => !e.dood)
const auraEenheden = spel => spel.eenheden.filter(o => !o.dood && !o.gedispeld && KAARTEN[o.kaart].aura)

// ——— waarden van een eenheid (met mods, ijver, infiltreer, aura's en artefacten) ———
// Een sleutel is aan als de kaart hem heeft (en niet gedispeld is), een mod hem geeft, een aura of een artefact.
export function sleutel(spel, e, naam) {
  if (!e) return undefined
  const k = kaartVan(e)
  let v
  if (!e.gedispeld && k[naam] !== undefined) v = k[naam]
  for (const m of e.mods) if (m.sleutels && m.sleutels[naam] !== undefined) v = m.sleutels[naam]
  if (!e.gedispeld && k.ijver && k.ijver.sleutels && k.ijver.sleutels[naam] !== undefined && ijverActief(spel, e)) v = k.ijver.sleutels[naam]
  if (!e.gedispeld && k.infiltreer && k.infiltreer.sleutels && k.infiltreer.sleutels[naam] !== undefined && opVijandHelft(e)) v = k.infiltreer.sleutels[naam]
  if (e.generaal) for (const a of spel.spelers[e.speler].artefacten) { const s = KAARTEN[a.id].artefact?.sleutels; if (s && s[naam] !== undefined) v = s[naam] }
  for (const o of auraEenheden(spel)) { const r = KAARTEN[o.kaart].aura(A(spel), o, e); if (r && r.sleutels && r.sleutels[naam] !== undefined) v = r.sleutels[naam] }
  return v
}
export const heeft = (spel, e, naam) => !!sleutel(spel, e, naam)
function basis(e) {
  const k = kaartVan(e)
  let atk = k.atk || 0, hp = k.hp || 0
  for (const m of e.mods) {
    if (m.zetAtk != null) atk = m.zetAtk
    if (m.zetHp != null) hp = m.zetHp
    atk += m.atk || 0; hp += m.hp || 0
  }
  return [atk, hp]
}
function extra(spel, e) {
  const k = kaartVan(e)
  let atk = 0, hp = 0
  if (!e.gedispeld) {
    if (k.ijver && (k.ijver.atk || k.ijver.hp) && ijverActief(spel, e)) { atk += k.ijver.atk || 0; hp += k.ijver.hp || 0 }
    if (k.infiltreer && k.infiltreer.atk && opVijandHelft(e)) atk += k.infiltreer.atk
    if (k.bonus) { const b = k.bonus(A(spel), e); if (b) { atk += b.atk || 0; hp += b.hp || 0 } }
  }
  if (e.generaal) for (const a of spel.spelers[e.speler].artefacten) atk += KAARTEN[a.id].artefact?.atk || 0
  for (const o of auraEenheden(spel)) { const r = KAARTEN[o.kaart].aura(A(spel), o, e); if (r) { atk += r.atk || 0; hp += r.hp || 0 } }
  for (const q of [0, 1]) for (const t of spel.spelers[q].artefacten) {
    const au = KAARTEN[t.id].artefact?.aura
    if (au) { const g = generaalVan(spel, q); const r = g && au(A(spel), g, e); if (r) { atk += r.atk || 0; hp += r.hp || 0 } }
  }
  return [atk, hp]
}
export function aanval(spel, e) { if (!e) return 0; const [a] = basis(e), [b] = extra(spel, e); return Math.max(0, a + b) }
export function maxLeven(spel, e) { const [, h] = basis(e), [, b] = extra(spel, e); return h + b }
export function leven(spel, e) { return maxLeven(spel, e) - e.schade }
export function ijverActief(spel, e) { const g = generaalVan(spel, e.speler); return !!g && g !== e && naast(g, e) }
export function snelheid(spel, e) {
  if (heeft(spel, e, 'muur') || heeft(spel, e, 'kanNietLopen')) return 0
  let s = 2
  for (const m of e.mods) s += m.snelheid || 0
  if (e.generaal) for (const m of spel.spelers[e.speler].mods) s += m.generaalSnelheid || 0
  for (const o of auraEenheden(spel)) { const r = KAARTEN[o.kaart].aura(A(spel), o, e); if (r && r.snelheid) s += r.snelheid }
  return s
}

// ——— de hulpjes voor de kaarten (A) ———
const cache = new WeakMap()
export function A(spel) {
  if (cache.has(spel)) return cache.get(spel)
  const a = {
    spel, toeval: () => toeval(spel), kies: l => kies(spel, l), schud: l => schud(spel, l),
    eenheden: f => levend(spel).filter(f || (() => true)), minions: f => levend(spel).filter(e => !e.generaal && (!f || f(e))),
    generaal: p => generaalVan(spel, p), op: (x, y) => eenheidOp(spel, x, y), naast, rondom, vrijRondom: (x, y) => vrijRondom(spel, x, y),
    vrijeVakken: () => vrijeVakken(spel), leeg: (x, y) => leeg(spel, x, y), opVeld, voor: voorVan, opVijandHelft, opEigenHelft,
    aanval: e => aanval(spel, e), leven: e => leven(spel, e), maxLeven: e => maxLeven(spel, e), heeft: (e, n) => heeft(spel, e, n), sleutel: (e, n) => sleutel(spel, e, n),
    kaart: e => kaartVan(e), K: KAARTEN, aan: () => spel.aan, speler: p => spel.spelers[p], ras: e => kaartVan(e).ras,
    schade: (d, n, bron, info) => doeSchade(spel, d, n, bron, info), genees: (d, n) => genees(spel, d, n),
    buff: (e, atk, hp, o = {}) => buff(spel, e, atk, hp, o), mod: (e, m) => geefMod(spel, e, m),
    dood: (e, bron) => dood(spel, e, bron), dispel: e => dispel(spel, e), verdoof: e => verdoof(spel, e), weg: e => { weg(spel, e); meld(spel, { soort: 'dood', eenheid: e.id, kaart: e.kaart, x: e.x, y: e.y }) },
    trek: (p, n = 1) => { for (let i = 0; i < n; i++) trek(spel, p) }, trekUit: (p, f) => trekUit(spel, p, f), inHand: (p, id, vast) => inHand(spel, p, id, vast),
    zetNeer: (id, p, x, y, o) => zetNeer(spel, id, p, x, y, o || {}), neerRond: (id, p, x, y, n = 1, o) => neerRond(spel, id, p, x, y, n, o),
    teleport: (e, x, y) => teleport(spel, e, x, y), wissel: (a, b) => wisselPlek(spel, a, b), verander: (e, id) => verander(spel, e, id),
    tijdelijk: (e, id, totBeurtVan) => tijdelijkVeranderen(spel, e, id, totBeurtVan),
    overnemen: (e, p) => overnemen(spel, e, p), terugNaarHand: e => terugNaarHand(spel, e), artefactWeg: (p, n) => artefactWeg(spel, p, n),
    herstelArtefacten: p => { for (const t of spel.spelers[p].artefacten) t.duur = ARTEFACT_DUUR }, rusten: e => { e.moe = false; e.zetten = 0; e.aanvallen = 0; meld(spel, { soort: 'rust', eenheid: e.id }) },
    spelerMod: (p, m) => spel.spelers[p].mods.push({ ...m, van: m.van ?? spel.aan }), heeftSpelerMod: (p, s) => spel.spelers[p].mods.some(m => m.soort === s),
    kruip: (x, y, p) => kruip(spel, x, y, p), kruipVan: p => spel.kruip.filter(k => k.speler === p), mana: (p, n) => { spel.spelers[p].mana += n },
    maxMana: (p, n) => { const s = spel.spelers[p]; s.maxMana = Math.min(MAX_MANA, s.maxMana + n) },
    meld: g => meld(spel, g), uitDeck: (p, f) => spel.spelers[p].deck.filter(id => !f || f(KAARTEN[id])), ei: (id, p, x, y) => ei(spel, id, p, x, y),
    legerKaarten: (l, f) => Object.values(KAARTEN).filter(k => k.leger === l && !k.token && !k.generaal && !k.bloedspreuk && (!f || f(k))).map(k => k.id),
    vernietigd: (p, vanaf) => spel.doden.filter(d => d.speler === p && d.beurt >= vanaf && !KAARTEN[d.kaart].token).map(d => d.kaart),
    beurt: () => spel.beurt, mech: e => mechaz0r(spel, e), bezigSpreuk: () => spel.bezigSpreuk,
    trekAanEinde: (p, n = 1) => { spel.spelers[p].trekAanEinde += n },
  }
  cache.set(spel, a)
  return a
}

// ——— triggers ———
// Alle handlers voor een gebeurtenis: de kaart (niet gedispeld), de mods en de artefacten van de generaal.
function handlers(spel, e, naam) {
  const h = []
  const k = kaartVan(e)
  if (!e.gedispeld && k.bij && k.bij[naam]) h.push(k.bij[naam])
  for (const m of e.mods) { const w = m.werking && WERKINGEN[m.werking]; if (w && w[naam]) h.push(w[naam]) }
  if (e.generaal) for (const t of spel.spelers[e.speler].artefacten) { const b = KAARTEN[t.id].artefact?.bij; if (b && b[naam]) h.push(b[naam]) }
  return h
}
function roep(spel, e, naam, ...args) { for (const f of handlers(spel, e, naam)) { if (spel.winnaar !== null) return; f(A(spel), e, ...args) } }
function roepAlle(spel, naam, filter, ...args) {
  for (const e of levend(spel)) { if (e.dood || (filter && !filter(e))) continue; roep(spel, e, naam, ...args); if (spel.winnaar !== null) return }
}

// ——— beurten ———
// Wanneer is de bloedspreuk weer klaar? (gameSession._getNumberOfTurnsUntilPlayerActivatesSignatureCard)
export function bloedKomtKlaar(eigenBeurt) { return eigenBeurt === 3 || eigenBeurt === 5 || eigenBeurt >= 7 }

function beginBeurt(spel) {
  const p = spel.aan, s = spel.spelers[p]
  s.eigenBeurten++; s.gespeeldDezeBeurt = 0; s.spreukDezeBeurt = 0; s.golemDezeBeurt = 0
  if (spel.beurt > 1 && s.maxMana < MAX_MANA) s.maxMana++
  s.mana = s.maxMana; s.vervangen = 0
  if (!s.bloedKlaar && bloedKomtKlaar(s.eigenBeurten)) s.bloedKlaar = true
  // mods die duren "tot mijn volgende beurt" zijn voorbij
  for (const e of spel.eenheden) e.mods = e.mods.filter(m => !(m.tot === 'mijnBeurt' && m.van === p))
  for (const q of [0, 1]) spel.spelers[q].mods = spel.spelers[q].mods.filter(m => !(m.tot === 'mijnBeurt' && m.van === p))
  herstelTijdelijk(spel, p)
  for (const e of spel.eenheden) if (e.speler === p) { e.moe = false; e.zetten = 0; e.aanvallen = 0 }
  for (const e of spel.eenheden) e.krachtveldOp = false
  for (const q of [0, 1]) spel.spelers[q].regaliaOp = false
  meld(spel, { soort: 'beurt', speler: p })
  // eieren komen uit
  for (const e of levend(spel)) if (e.speler === p && e.ei && !e.dood) { const id = e.ei, x = e.x, y = e.y; weg(spel, e); meld(spel, { soort: 'dood', eenheid: e.id, kaart: e.kaart, x, y, stil: true }); zetNeer(spel, id, p, x, y, {}) }
  for (const e of levend(spel)) {
    if (e.dood || e.speler !== p) continue
    const g = sleutel(spel, e, 'groei')
    if (g) buff(spel, e, g.atk, g.hp, { soort: 'groei' })
  }
  roepAlle(spel, 'beginBeurt', e => e.speler === p)
  ruimOp(spel)
}

// Klaar met je beurt: eindeBeurt-werkingen, schaduwkruip, kaarten trekken, de ander is aan zet.
export function eindeBeurt(spel) {
  if (spel.winnaar !== null || spel.fase !== 'spel') return false
  const p = spel.aan, s = spel.spelers[p]
  roepAlle(spel, 'eindeBeurt', e => e.speler === p)
  if (spel.winnaar !== null) return true
  // Consuming Rebirth: de minion komt terug op zijn plek, met +1/+1
  for (const m of s.mods.filter(m => m.soort === 'herrijs')) {
    const plek = leeg(spel, m.x, m.y) ? [m.x, m.y] : kies(spel, vrijRondom(spel, m.x, m.y))
    if (plek) { const n = zetNeer(spel, m.kaart, p, plek[0], plek[1], {}); if (n) buff(spel, n, 1, 1) }
  }
  s.mods = s.mods.filter(m => m.soort !== 'herrijs')
  if (spel.winnaar !== null) return true
  // schaduwkruip van p doet schade aan vijanden die erop staan
  for (const k of spel.kruip.filter(k => k.speler === p)) {
    const e = eenheidOp(spel, k.x, k.y)
    if (e && e.speler !== p) {
      const dubbel = levend(spel).filter(o => o.speler === p && !o.gedispeld && kaartVan(o).kruipDubbel).length
      doeSchade(spel, e, Math.pow(2, dubbel), null, { kruip: true })
      if (spel.winnaar !== null) return true
    }
  }
  // vluchtige eenheden verdwijnen
  for (const e of levend(spel)) if (e.speler === p && heeft(spel, e, 'vluchtig')) { weg(spel, e); meld(spel, { soort: 'dood', eenheid: e.id, kaart: e.kaart, x: e.x, y: e.y }) }
  const extraTrek = levend(spel).filter(e => !e.gedispeld && kaartVan(e).trekExtra).length
  for (let i = 0; i < 1 + s.trekAanEinde + extraTrek; i++) trek(spel, p)
  s.trekAanEinde = 0
  for (const e of spel.eenheden) { if (e.speler === p && e.verdoofd > 0) e.verdoofd--; e.mods = e.mods.filter(m => m.tot !== 'einde') }
  for (const q of [0, 1]) spel.spelers[q].mods = spel.spelers[q].mods.filter(m => m.tot !== 'einde')
  for (const e of levend(spel)) if (leven(spel, e) <= 0) dood(spel, e)
  if (spel.winnaar !== null) return true
  ruimOp(spel)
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
  if (!stil) { meld(spel, { soort: 'trek', speler: p, kaart: id }); roepAlle(spel, 'vijandTrekt', e => e.speler !== p) }
  return id
}
function trekUit(spel, p, f) {
  const s = spel.spelers[p]
  const opties = s.deck.map((id, i) => [id, i]).filter(([id]) => f(KAARTEN[id]))
  if (!opties.length || s.hand.length >= MAX_HAND) return null
  const [id, i] = kies(spel, opties)
  s.deck.splice(i, 1)
  s.hand.push(id); meld(spel, { soort: 'trek', speler: p, kaart: id })
  return id
}
function inHand(spel, p, id, vast = false) {
  const s = spel.spelers[p]
  if (s.hand.length >= MAX_HAND) { meld(spel, { soort: 'verbrand', speler: p, kaart: id }); return false }
  s.hand.push(id); if (vast) s.vast.push(id)
  meld(spel, { soort: 'trek', speler: p, kaart: id })
  return true
}

// Vervangen: een kaart terug in het deck en een andere trekken (Aethermaster: een keer extra).
export function vervangLimiet(spel, p) { return 1 + levend(spel).filter(e => e.speler === p && !e.gedispeld && kaartVan(e).extraVervangen).length }
export function magVervangen(spel, p, index) {
  const s = spel.spelers[p]
  if (!(spel.fase === 'spel' && spel.aan === p && spel.winnaar === null && s.vervangen < vervangLimiet(spel, p) && s.deck.length > 0)) return false
  if (index != null && s.vast.includes(s.hand[index])) return false
  return true
}
export function vervang(spel, p, index) {
  if (!magVervangen(spel, p, index)) return false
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

// ——— kosten ———
export function kost(spel, p, kaartId, bloed = false) {
  const k = KAARTEN[kaartId], s = spel.spelers[p]
  let c = k.mana
  if (bloed) return c
  for (const e of levend(spel)) {
    if (e.gedispeld) continue
    const ek = kaartVan(e)
    if (ek.kostAura) c += ek.kostAura(A(spel), e, p, k) || 0
  }
  for (const m of s.mods) {
    if (m.soort === 'volgendeSpreuk' && k.soort === 'spreuk') c -= m.n
    if (m.soort === 'volgendeKaartMinion' && k.soort === 'eenheid') c -= m.n
    if (m.soort === 'volgendeMinion' && k.soort === 'eenheid') c -= m.n
    if (m.soort === 'spreukDuurder' && k.soort === 'spreuk') c += m.n
  }
  return Math.max(0, c)
}
function betaalMods(spel, p, k) {
  const s = spel.spelers[p]
  const blijft = []
  for (const m of s.mods) {
    if (m.soort === 'volgendeSpreuk' && k.soort === 'spreuk') continue
    if (m.soort === 'volgendeMinion' && k.soort === 'eenheid') continue
    if (m.soort === 'volgendeKaartMinion') { if (k.soort === 'eenheid') s.flashSchade = (s.flashSchade || 0) + m.schade; continue }
    blijft.push(m)
  }
  s.mods = blijft
}

// ——— een eenheid op het veld zetten ———
// Waar mag kaart k van speler p komen?
export function plekkenVoorEenheid(spel, p, k) {
  const overal = k.luchtlanding || spel.spelers[p].mods.some(m => m.soort === 'overalNeerzetten')
  return vrijeVakken(spel).filter(([x, y]) => overal || levend(spel).some(e => e.speler === p && naast(e, { x, y })))
}

function zetNeer(spel, kaartId, p, x, y, o = {}) {
  if (!leeg(spel, x, y) || spel.winnaar !== null) return null
  const k = KAARTEN[kaartId]
  const e = maakEenheid(spel, kaartId, p, x, y)
  if (k.snel) e.moe = false
  if (o.mods) for (const m of o.mods) e.mods.push({ ...m })
  if (o.ei) e.ei = o.ei
  meld(spel, { soort: 'neer', eenheid: e.id, kaart: kaartId, speler: p, x, y, stil: !!o.stil })
  const s = spel.spelers[p]
  for (const m of s.mods) if (m.soort === 'neerDezeBeurt') buff(spel, e, m.atk || 0, m.hp || 0, m.sleutels ? { sleutels: m.sleutels } : {})
  if (o.uitHand && s.flashSchade) { const n = s.flashSchade; s.flashSchade = 0; doeSchade(spel, e, n, null) }
  if (e.dood) return e
  roepAlle(spel, 'neer', o2 => o2 !== e, e, !!o.uitHand)
  if (e.dood || spel.winnaar !== null) return e
  opBron(spel, e)
  if (o.uitHand) roep(spel, e, 'openingszet', o.doel || null, o.doel2 || null)
  return e
}
function neerRond(spel, id, p, x, y, n = 1, o) {
  const uit = []
  for (let i = 0; i < n; i++) { const v = vrijRondom(spel, x, y); if (!v.length) break; const [a, b] = kies(spel, v); const e = zetNeer(spel, id, p, a, b, o); if (e) uit.push(e) }
  return uit
}
function ei(spel, id, p, x, y) { return zetNeer(spel, 'faction5_egg', p, x, y, { ei: id }) }
function mechaz0r(spel, e) {
  const s = spel.spelers[e.speler]
  s.mech += 1
  meld(spel, { soort: 'mech', speler: e.speler, n: s.mech })
  if (s.mech >= 5) { s.mech = 0; neerRond(spel, 'neutral_mechaz0r', e.speler, e.x, e.y, 1) }
}

function opBron(spel, e) {
  const i = spel.bronnen.findIndex(b => b.x === e.x && b.y === e.y)
  if (i < 0) return
  spel.bronnen.splice(i, 1)
  spel.spelers[e.speler].mana++
  meld(spel, { soort: 'bron', speler: e.speler, x: e.x, y: e.y })
}
function kruip(spel, x, y, p) {
  if (!opVeld(x, y)) return
  spel.kruip = spel.kruip.filter(k => !(k.x === x && k.y === y))
  spel.kruip.push({ x, y, speler: p })
  meld(spel, { soort: 'kruip', x, y, speler: p })
}

// ——— doelen kiezen ———
// Een doel-filter van een kaart: een naam of een functie (A, p) → [[x, y], …].
const minionsVan = (spel, f) => levend(spel).filter(e => !e.generaal && f(e)).map(e => [e.x, e.y])
export function doelenVoor(spel, p, doel) {
  const vij = 1 - p, g = generaalVan(spel, p)
  const ok = e => e.speler === p || !heeft(spel, e, 'spreukImmuun')
  if (doel == null) return null
  if (typeof doel === 'function') return doel(A(spel), p)
  const eenh = f => levend(spel).filter(e => ok(e) && f(e)).map(e => [e.x, e.y])
  switch (doel) {
    case 'minion': return minionsVan(spel, e => ok(e))
    case 'alles': return eenh(() => true)
    case 'vijand': return eenh(e => e.speler === vij)
    case 'vriendMinion': return minionsVan(spel, e => e.speler === p)
    case 'vriendAlles': return eenh(e => e.speler === p)
    case 'vijandMinion': return minionsVan(spel, e => e.speler === vij && ok(e))
    case 'vriendMinionNaastGeneraal': return minionsVan(spel, e => e.speler === p && g && naast(e, g))
    case 'vijandMinionNaastGeneraal': return minionsVan(spel, e => e.speler === vij && ok(e) && g && naast(e, g))
    case 'leegVak': return vrijeVakken(spel)
    case 'vak': return alleVakken()
    case 'vak2x2': return alleVakken().filter(([x, y]) => x < BREED - 1 && y < HOOG - 1)
  }
  return []
}

// ——— een kaart spelen ———
// Wat kan er met kaart kaartId (uit de hand of 'bloed') van p? { mag, plekken (eenheid), doelen (spreuk), reden }
export function kaartInfo(spel, p, kaartId, bloed = false) {
  const k = KAARTEN[kaartId], s = spel.spelers[p]
  if (!(spel.fase === 'spel' && spel.aan === p && spel.winnaar === null)) return { mag: false, reden: 'beurt' }
  if (kost(spel, p, kaartId, bloed) > s.mana) return { mag: false, reden: 'mana' }
  if (k.soort === 'eenheid') { const pl = plekkenVoorEenheid(spel, p, k); return { mag: pl.length > 0, plekken: pl, reden: pl.length ? null : 'plek' } }
  if (k.soort === 'artefact') return { mag: true, plekken: null }
  if (k.magSpelen && !k.magSpelen(A(spel), p)) return { mag: false, reden: 'doel' }
  const d = doelenVoor(spel, p, k.doel)
  if (d === null) return { mag: true, doelen: null }
  if (k.tweedeDoel) { const goed = d.filter(([x, y]) => (k.tweedeDoel(A(spel), p, x, y) || []).length); return { mag: goed.length > 0, doelen: goed, reden: goed.length ? null : 'doel' } }
  return { mag: d.length > 0, doelen: d, reden: d.length ? null : 'doel' }
}
// Na het neerzetten van een eenheid met een openingszet die een doel nodig heeft: waar mag dat doel zijn?
// Er wordt gekeken alsof de eenheid er al staat (op een kopie).
function proefMet(spel, p, kaartId, x, y) { const proef = kopie(spel); maakEenheid(proef, kaartId, p, x, y); return proef }
export function vervolgDoelen(spel, p, kaartId, x, y) {
  const k = KAARTEN[kaartId]
  if (!k.gambitDoel) return null
  return k.gambitDoel(A(proefMet(spel, p, kaartId, x, y)), p, x, y) || []
}
export function vervolgTweede(spel, p, kaartId, x, y, dx, dy) {
  const k = KAARTEN[kaartId]
  if (!k.gambitTweede) return null
  return k.gambitTweede(A(proefMet(spel, p, kaartId, x, y)), p, x, y, dx, dy) || []
}
export function tweedeDoelen(spel, p, k, x, y) { return k.tweedeDoel ? (k.tweedeDoel(A(spel), p, x, y) || []) : null }

// speel(spel, p, index, x, y, x2, y2, x3, y3): kaart `index` uit de hand ('bloed' = de bloedspreuk).
// Eenheid: (x,y) = waar hij komt, (x2,y2) = het doel van de openingszet, (x3,y3) = het tweede doel ervan.
// Spreuk: (x,y) = het doel, (x2,y2) = het tweede doel.
export function speel(spel, p, index, x, y, x2, y2, x3, y3) {
  if (spel.fase !== 'spel' || spel.aan !== p || spel.winnaar !== null) return false
  const s = spel.spelers[p]
  const bloed = index === 'bloed'
  const kaartId = bloed ? KAARTEN[s.generaal].bloed : s.hand[index]
  if (!kaartId || (bloed && !s.bloedKlaar)) return false
  const k = KAARTEN[kaartId]
  const prijs = kost(spel, p, kaartId, bloed)
  if (prijs > s.mana) return false
  let doel = null, doel2 = null
  if (k.soort === 'eenheid') {
    if (!plekkenVoorEenheid(spel, p, k).some(([a, b]) => a === x && b === y)) return false
    if (k.gambitDoel) {
      const d = vervolgDoelen(spel, p, kaartId, x, y)
      if (d.length) {
        if (!d.some(([a, b]) => a === x2 && b === y2)) return false
        doel = [x2, y2]
        if (k.gambitTweede) {
          const d2 = vervolgTweede(spel, p, kaartId, x, y, x2, y2)
          if (d2.length) { if (!d2.some(([a, b]) => a === x3 && b === y3)) return false; doel2 = [x3, y3] }
        }
      }
    }
  } else if (k.soort === 'spreuk') {
    if (k.magSpelen && !k.magSpelen(A(spel), p)) return false
    const d = doelenVoor(spel, p, k.doel)
    if (d !== null && !d.some(([a, b]) => a === x && b === y)) return false
    if (k.tweedeDoel && !tweedeDoelen(spel, p, k, x, y).some(([a, b]) => a === x2 && b === y2)) return false
  }
  s.mana -= prijs
  betaalMods(spel, p, k)
  if (bloed) s.bloedKlaar = false
  else { s.hand.splice(index, 1); const v = s.vast.indexOf(kaartId); if (v >= 0) s.vast.splice(v, 1) }
  spel.stats[p].kaarten++
  s.gespeeldDezeBeurt++
  meld(spel, { soort: 'speel', speler: p, kaart: kaartId, x, y, bloed })
  if (k.soort === 'eenheid') {
    if (k.ras === 'golem') s.golemDezeBeurt++
    zetNeer(spel, kaartId, p, x, y, { uitHand: true, doel, doel2 })
  } else if (k.soort === 'artefact') {
    if (s.artefacten.length >= MAX_ARTEFACTEN) s.artefacten.shift()
    s.artefacten.push({ id: kaartId, duur: ARTEFACT_DUUR })
  } else {
    if (!bloed) s.spreukDezeBeurt++
    s.spreuken.push(kaartId)
    s.laatsteSpreuk = kaartId
    spel.bezigSpreuk = { speler: p, bloed }
    k.werk(A(spel), p, x, y, x2, y2)
    spel.bezigSpreuk = null
    if (spel.winnaar === null) roepAlle(spel, 'spreuk', e => e.speler === p, kaartId)
  }
  ruimOp(spel)
  return true
}

function buff(spel, e, atk, hp, o = {}) {
  if (!e || e.dood) return
  const m = { atk, hp, ...o }
  if (m.tot) m.van = m.van ?? spel.aan
  const soort = m.soort; delete m.soort
  e.mods.push(m)
  meld(spel, { soort: soort === 'groei' ? 'groei' : 'buff', eenheid: e.id, atk, hp })
  if (leven(spel, e) <= 0) dood(spel, e)
}
function geefMod(spel, e, m) {
  if (!e || e.dood) return
  const n = { ...m }
  if (n.tot) n.van = n.van ?? spel.aan
  e.mods.push(n)
  if (n.atk || n.hp || n.zetAtk != null || n.zetHp != null) meld(spel, { soort: 'buff', eenheid: e.id, atk: n.atk || 0, hp: n.hp || 0 })
  else meld(spel, { soort: 'mod', eenheid: e.id })
  if (leven(spel, e) <= 0) dood(spel, e)
}
function dispel(spel, e) {
  if (!e || e.dood) return
  e.mods = []; e.gedispeld = true; e.ei = null
  meld(spel, { soort: 'dispel', eenheid: e.id, x: e.x, y: e.y })
  if (leven(spel, e) <= 0) dood(spel, e)
}
function verdoof(spel, e) {
  if (!e || e.dood) return
  e.verdoofd = e.speler === spel.aan ? 2 : 1
  meld(spel, { soort: 'verdoofd', eenheid: e.id })
}
function genees(spel, d, n) {
  if (!d || d.dood || d.schade <= 0) return 0
  const echt = Math.min(d.schade, n)
  d.schade -= echt
  meld(spel, { soort: 'genees', eenheid: d.id, n: echt, x: d.x, y: d.y })
  roepAlle(spel, 'genezen', null, d, echt)
  return echt
}
function teleport(spel, e, x, y) {
  if (!e || e.dood || !leeg(spel, x, y)) return false
  meld(spel, { soort: 'teleport', eenheid: e.id, van: [e.x, e.y], naar: [x, y] })
  e.x = x; e.y = y
  opBron(spel, e)
  return true
}
function wisselPlek(spel, a, b) {
  if (!a || !b || a.dood || b.dood) return
  const [x, y] = [a.x, a.y]
  meld(spel, { soort: 'teleport', eenheid: a.id, van: [a.x, a.y], naar: [b.x, b.y] })
  meld(spel, { soort: 'teleport', eenheid: b.id, van: [b.x, b.y], naar: [x, y] })
  a.x = b.x; a.y = b.y; b.x = x; b.y = y
  opBron(spel, a); opBron(spel, b)
}
function verander(spel, e, id) {
  if (!e || e.dood) return null
  const x = e.x, y = e.y, p = e.speler, moe = e.moe
  weg(spel, e)
  meld(spel, { soort: 'dood', eenheid: e.id, kaart: e.kaart, x, y, stil: true })
  const n = maakEenheid(spel, id, p, x, y)
  n.moe = moe
  meld(spel, { soort: 'neer', eenheid: n.id, kaart: id, speler: p, x, y })
  return n
}
function overnemen(spel, e, p) {
  if (!e || e.dood || e.generaal) return
  e.speler = p; e.moe = true
  meld(spel, { soort: 'overnemen', eenheid: e.id, speler: p })
}
function terugNaarHand(spel, e) {
  if (!e || e.dood || e.generaal) return
  const p = e.speler, id = e.kaart
  weg(spel, e)
  meld(spel, { soort: 'terugHand', eenheid: e.id, kaart: id, x: e.x, y: e.y })
  if (!KAARTEN[id].token) inHand(spel, p, id)
}
function artefactWeg(spel, p, n = 1) {
  const s = spel.spelers[p]
  for (let i = 0; i < n && s.artefacten.length; i++) {
    const t = kies(spel, s.artefacten)
    s.artefacten = s.artefacten.filter(a => a !== t)
    meld(spel, { soort: 'artefactKapot', speler: p, kaart: t.id })
  }
}
// Tijdelijk veranderen (Metamorphosis): tot het begin van de volgende beurt van speler `totBeurtVan`.
function tijdelijkVeranderen(spel, e, id, totBeurtVan) {
  if (!e || e.dood) return
  spel.tijdelijk.push({ id: e.id, kaart: e.kaart, mods: e.mods, gedispeld: e.gedispeld, schade: e.schade, tot: totBeurtVan, beurt: spel.beurt })
  e.kaart = id; e.mods = []; e.gedispeld = false; e.schade = 0
  meld(spel, { soort: 'verander', eenheid: e.id, kaart: id })
}
function herstelTijdelijk(spel, p) {
  const blijf = []
  for (const t of spel.tijdelijk) {
    if (t.tot !== p || t.beurt === spel.beurt) { blijf.push(t); continue }
    const e = eenheidMet(spel, t.id)
    if (e) { e.kaart = t.kaart; e.mods = t.mods; e.gedispeld = t.gedispeld; e.schade = Math.max(0, Math.min(t.schade, maxLeven(spel, e) - 1)); meld(spel, { soort: 'verander', eenheid: e.id, kaart: t.kaart }) }
  }
  spel.tijdelijk = blijf
}

// ——— schade en doodgaan ———
function doeSchade(spel, doel, n, bron, info = {}) {
  if (!doel || doel.dood || n <= 0 || spel.winnaar !== null) return 0
  const sp = spel.bezigSpreuk && !bron ? spel.spelers[spel.bezigSpreuk.speler] : null
  if (sp) n += sp.mods.filter(m => m.soort === 'spreukSchade').reduce((t, m) => t + m.n, 0)
  if (bron) {
    if (!doel.generaal && heeft(spel, bron, 'dubbelTegenMinions')) n *= 2
    if (doel.generaal && heeft(spel, bron, 'dubbelTegenGeneraal')) n *= 2
    if (bron.generaal && !doel.generaal && spel.spelers[bron.speler].mods.some(m => m.soort === 'generaalDubbelMinions')) n *= 2
    if (bron.generaal && heeft(spel, doel, 'geenSchadeVanGeneraals')) return 0
  }
  if (heeft(spel, doel, 'geenSchadeDezeBeurt')) return 0
  if (heeft(spel, doel, 'krachtveld') && !doel.krachtveldOp) { doel.krachtveldOp = true; meld(spel, { soort: 'krachtveld', eenheid: doel.id, x: doel.x, y: doel.y }); return 0 }
  if (doel.generaal) {
    const s = spel.spelers[doel.speler]
    const vang = s.artefacten.reduce((t, a) => t + (KAARTEN[a.id].artefact?.vangOp || 0), 0)
    if (vang && !s.regaliaOp) { s.regaliaOp = true; n = Math.max(0, n - vang); if (n <= 0) return 0 }
  }
  doel.schade += n
  const bp = bron ? bron.speler : (spel.bezigSpreuk ? spel.bezigSpreuk.speler : null)
  if (bp != null && bp !== doel.speler) spel.stats[bp].schade += n
  meld(spel, { soort: 'schade', eenheid: doel.id, n, x: doel.x, y: doel.y })
  if (doel.generaal) {
    const s = spel.spelers[doel.speler]
    for (const a of s.artefacten) a.duur--
    const kapot = s.artefacten.filter(a => a.duur <= 0)
    if (kapot.length) { s.artefacten = s.artefacten.filter(a => a.duur > 0); for (const a of kapot) meld(spel, { soort: 'artefactKapot', speler: doel.speler, kaart: a.id }) }
  }
  const sterft = leven(spel, doel) <= 0
  if (sterft) dood(spel, doel, bron)
  if (spel.winnaar !== null) return n
  // werkingen na de schade
  if (!sterft) roep(spel, doel, 'schadeGenomen', n, bron)
  roepAlle(spel, 'eigenGeraakt', o => o.speler === doel.speler, doel, n)
  if (doel.generaal) roepAlle(spel, 'generaalGeraakt', o => o.speler === doel.speler && !o.generaal, n, bron)
  if (sp && spel.winnaar === null) roepAlle(spel, 'spreukSchade', o => o.speler === spel.bezigSpreuk.speler, doel, n)
  if (bron && !bron.dood && spel.winnaar === null) {
    roep(spel, bron, 'schadeGedaan', n, doel)
    if (!doel.dood && !doel.generaal && heeft(spel, bron, 'vernietigBijSchade')) dood(spel, doel, bron)
  }
  if (sterft && bron && !bron.dood && spel.winnaar === null) roep(spel, bron, 'doodt', doel)
  return n
}

function weg(spel, e) { e.dood = true }
function dood(spel, e, bron) {
  if (!e || e.dood) return
  weg(spel, e)
  meld(spel, { soort: 'dood', eenheid: e.id, kaart: e.kaart, x: e.x, y: e.y })
  if (bron && bron.speler !== e.speler) spel.stats[bron.speler].gedood++
  if (e.generaal) {
    // Grandmaster Z'ir: een minion met reserveGeneraal wordt de generaal
    const reserve = levend(spel).filter(o => o.speler === e.speler && !o.gedispeld && kaartVan(o).reserveGeneraal)
    if (reserve.length) { const r = kies(spel, reserve); r.generaal = true; meld(spel, { soort: 'nieuweGeneraal', eenheid: r.id, speler: r.speler }); return }
    if (spel.winnaar === null) spel.winnaar = 1 - e.speler
    return
  }
  spel.doden.push({ kaart: e.kaart, speler: e.speler, beurt: spel.beurt, x: e.x, y: e.y })
  roep(spel, e, 'laatsteWens')
  if (spel.winnaar !== null) return
  if (heeft(spel, e, 'wedergeboorte') && leeg(spel, e.x, e.y)) ei(spel, e.kaart, e.speler, e.x, e.y)
  if (spel.winnaar !== null) return
  roepAlle(spel, 'dodenwacht', o => o !== e, e)
  for (const m of spel.spelers[e.speler].mods) if (m.soort === 'trekBijDood' && spel.aan === e.speler) trek(spel, e.speler)
}

function ruimOp(spel) { spel.eenheden = spel.eenheden.filter(e => !e.dood) }

// ——— lopen ———
// Kan deze eenheid nog iets doen? Dubbel (Celerity) = twee keer.
const acties = (spel, e) => (heeft(spel, e, 'dubbel') ? 2 : 1)
export function geprovoceerd(spel, e) { return levend(spel).filter(o => o.speler !== e.speler && naast(o, e) && heeft(spel, o, 'provoceer')) }
export function magLopen(spel, e) {
  if (!e || e.dood || spel.fase !== 'spel' || spel.winnaar !== null || e.speler !== spel.aan || e.moe || e.verdoofd > 0 || e.ei) return false
  if (e.aanvallen >= acties(spel, e) || e.zetten > e.aanvallen) return false
  if (snelheid(spel, e) <= 0) return false
  return geprovoceerd(spel, e).length === 0
}
export function loopVakken(spel, e) {
  if (!magLopen(spel, e)) return []
  if (heeft(spel, e, 'vliegen')) return vrijeVakken(spel)
  const stappen = snelheid(spel, e)
  const gezien = new Set([e.x + ',' + e.y]), uit = []
  let rand = [[e.x, e.y]]
  for (let stap = 0; stap < stappen; stap++) {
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
  meld(spel, { soort: 'loop', eenheid: e.id, van: [e.x, e.y], naar: [x, y], vliegen: heeft(spel, e, 'vliegen') })
  e.x = x; e.y = y; e.zetten++
  opBron(spel, e)
  return true
}

// ——— aanvallen ———
// Kan a doel d raken? Naast elkaar; afstand = overal; knal = ook in dezelfde rij of kolom.
export function kanRaken(spel, a, d) {
  if (heeft(spel, d, 'nietAanvalbaar')) return false
  if (d.generaal && heeft(spel, a, 'nietTegenGeneraals')) return false
  if (naast(a, d)) return true
  if (heeft(spel, a, 'afstand')) return true
  if (heeft(spel, a, 'knal') && (a.x === d.x || a.y === d.y)) return true
  return false
}
export function magAanvallen(spel, e) {
  return !!e && !e.dood && spel.fase === 'spel' && spel.winnaar === null && e.speler === spel.aan && !e.moe && e.verdoofd <= 0 && !e.ei && e.aanvallen < acties(spel, e) && aanval(spel, e) > 0
}
export function aanvalDoelen(spel, e) {
  if (!magAanvallen(spel, e)) return []
  let vij = levend(spel).filter(o => o.speler !== e.speler && kanRaken(spel, e, o))
  const prov = geprovoceerd(spel, e)
  if (prov.length) vij = vij.filter(o => prov.includes(o))
  else if (heeft(spel, e, 'afstand')) {
    // Wind Stopper: afstandsaanvallers moeten hem eerst aanvallen
    const stop = levend(spel).filter(o => o.speler !== e.speler && heeft(spel, o, 'afstandStopper'))
    if (stop.length) vij = vij.filter(o => stop.includes(o) || naast(e, o))
  }
  return vij.map(o => [o.x, o.y])
}
export const isRugsteek = (spel, a, d) => !!sleutel(spel, a, 'rugsteek') && a.y === d.y && (d.speler === 0 ? a.x === d.x - 1 : a.x === d.x + 1)
export function valAan(spel, id, x, y) {
  const a = eenheidMet(spel, id), d = eenheidOp(spel, x, y)
  if (!a || !d || !aanvalDoelen(spel, a).some(([p, q]) => p === x && q === y)) return false
  const rug = isRugsteek(spel, a, d)
  const n = aanval(spel, a) + (rug ? sleutel(spel, a, 'rugsteek') : 0)
  meld(spel, { soort: 'aanval', eenheid: a.id, doel: d.id, van: [a.x, a.y], naar: [d.x, d.y], rugsteek: rug })
  a.aanvallen++
  if (a.zetten < a.aanvallen) a.zetten = a.aanvallen
  // Knal: alle vijanden in die richting. Razernij: alle vijanden rond de aanvaller.
  const geraakt = [d]
  if (heeft(spel, a, 'knal') && (a.x === d.x || a.y === d.y)) {
    const dx = Math.sign(d.x - a.x), dy = Math.sign(d.y - a.y)
    for (let cx = a.x + dx, cy = a.y + dy; opVeld(cx, cy); cx += dx, cy += dy) {
      const o = eenheidOp(spel, cx, cy)
      if (o && o.speler !== a.speler && o !== d && !heeft(spel, o, 'nietAanvalbaar')) geraakt.push(o)
    }
  }
  if (heeft(spel, a, 'razernij') && naast(a, d)) for (const o of levend(spel)) if (o.speler !== a.speler && o !== d && naast(a, o) && !geraakt.includes(o) && !heeft(spel, o, 'nietAanvalbaar')) geraakt.push(o)
  // Bonechill Barrier: wie hem aanvalt van ernaast, is verdoofd
  if (heeft(spel, d, 'verdooftAanvaller') && naast(a, d)) verdoof(spel, a)
  for (const o of geraakt) { if (!o.dood && !a.dood && spel.winnaar === null) doeSchade(spel, o, n, a, { soort: 'aanval' }) }
  // Terugslaan: als het doel nog leeft, niet verdoofd is en de aanvaller kan raken (niet bij rugsteek).
  if (!rug && !d.dood && !a.dood && spel.winnaar === null && d.verdoofd <= 0 && !d.ei && !heeft(spel, d, 'geenTerugslag') && aanval(spel, d) > 0 && kanRakenTerug(spel, d, a)) {
    meld(spel, { soort: 'terug', eenheid: d.id, doel: a.id })
    doeSchade(spel, a, aanval(spel, d), d, { soort: 'terug' })
  }
  if (!a.dood && spel.winnaar === null) roep(spel, a, 'naAanval', d)
  ruimOp(spel)
  return true
}
function kanRakenTerug(spel, d, a) {
  if (d.generaal === false && heeft(spel, d, 'nietTegenGeneraals') && a.generaal) return false
  if (naast(d, a)) return true
  if (heeft(spel, d, 'afstand')) return true
  if (heeft(spel, d, 'knal') && (a.x === d.x || a.y === d.y)) return true
  return false
}

// ——— opgeven en punten ———
export function geefOp(spel, p) { if (spel.winnaar === null) { spel.winnaar = 1 - p; spel.opgegeven = p; meld(spel, { soort: 'opgegeven', speler: p }) } }
export function punten(spel, p) {
  if (spel.winnaar !== p) return 0
  const basisPunten = { makkelijk: 1000, normaal: 2000, moeilijk: 3000 }[spel.niveau] || 1000
  const g = generaalVan(spel, p)
  return basisPunten + Math.max(0, 30 - spel.spelers[p].eigenBeurten) * 30 + (g ? Math.max(0, leven(spel, g)) : 0) * 20 + spel.stats[p].gedood * 15
}

// ——— decks ———
// Is dit deck goed? 39 kaarten (met de generaal 40), van het leger of neutraal, max 3 dezelfde.
export function deckFouten(deck) {
  const f = []
  if (!deck || !GENERAALS[deck.leger] || !GENERAALS[deck.leger].includes(deck.generaal)) f.push('generaal')
  if (!deck || !Array.isArray(deck.kaarten) || deck.kaarten.length !== DECK_GROOTTE - 1) f.push('aantal')
  const tel = {}
  for (const id of (deck && Array.isArray(deck.kaarten) ? deck.kaarten : [])) {
    const k = KAARTEN[id]
    if (!magInDeck(id, deck.leger)) { f.push('kaart'); break }
    tel[id] = (tel[id] || 0) + 1
    if (tel[id] > MAX_ZELFDE) { f.push('dubbel'); break }
    void k
  }
  return f
}
export const magInDeck = (id, leger) => { const k = KAARTEN[id]; return !!k && !k.token && !k.generaal && !k.bloedspreuk && (k.leger === 0 || k.leger === leger) }
// Vul een deck aan tot 39 kaarten (voor "Vul aan" en de computer): goedkope en dure kaarten in een mooie verdeling.
export function vulAan(deck, zaad = 1) {
  const s = { zaad }
  const d = { ...deck, kaarten: deck.kaarten.slice(0, DECK_GROOTTE - 1) }
  const tel = {}; for (const id of d.kaarten) tel[id] = (tel[id] || 0) + 1
  const kan = Object.values(KAARTEN).filter(k => magInDeck(k.id, d.leger))
  const curve = [0, 3, 6, 8, 8, 6, 4, 3, 1, 1]
  let pogingen = 0
  while (d.kaarten.length < DECK_GROOTTE - 1 && pogingen++ < 5000) {
    const perMana = Array(10).fill(0); for (const id of d.kaarten) perMana[Math.min(9, KAARTEN[id].mana)]++
    let m = 0, tekort = -99
    for (let i = 0; i < 10; i++) if (curve[i] - perMana[i] > tekort) { tekort = curve[i] - perMana[i]; m = i }
    let lijst = kan.filter(k => Math.min(9, k.mana) === m && (tel[k.id] || 0) < MAX_ZELFDE)
    if (!lijst.length) lijst = kan.filter(k => (tel[k.id] || 0) < MAX_ZELFDE)
    const eigen = lijst.filter(x => x.leger !== 0)
    const k = toeval(s) < 0.6 && eigen.length ? kies(s, eigen) : kies(s, lijst)
    if (!k) break
    const n = Math.min(MAX_ZELFDE - (tel[k.id] || 0), k.zeldzaam === 'Legendary' ? 1 : 2, DECK_GROOTTE - 1 - d.kaarten.length)
    for (let i = 0; i < n; i++) d.kaarten.push(k.id)
    tel[k.id] = (tel[k.id] || 0) + n
  }
  return d
}
// Het deck van de computer: het startdeck aangevuld tot 39 kaarten.
export function computerDeck(leger, zaad = 1) { return vulAan({ leger, generaal: GENERAAL[leger], kaarten: STARTDECKS[leger].slice() }, zaad) }

// ——— kopie (voor de computer) en bewaren ———
export function kopie(spel) {
  return {
    ...spel, gebeurd: [], computer: spel.computer.slice(), omgeruild: spel.omgeruild.slice(), stats: spel.stats.map(s => ({ ...s })),
    bronnen: spel.bronnen.map(b => ({ ...b })), kruip: spel.kruip.map(k => ({ ...k })), doden: spel.doden.slice(), tijdelijk: spel.tijdelijk.slice(),
    eenheden: spel.eenheden.map(e => ({ ...e, mods: e.mods.slice() })),
    spelers: spel.spelers.map(s => ({ ...s, deck: s.deck.slice(), hand: s.hand.slice(), vast: s.vast.slice(), spreuken: s.spreuken.slice(), mods: s.mods.slice(), artefacten: s.artefacten.map(a => ({ ...a })) })),
  }
}

// ——— de computer ———
// Alle zetten die nu kunnen (voor speler p). breed = false: bij veel plekken alleen de beste paar.
export function alleZetten(spel, p, breed = true) {
  const z = []
  if (spel.fase !== 'spel' || spel.aan !== p || spel.winnaar !== null) return z
  const s = spel.spelers[p]
  const metKaart = (index, kaartId, bloed) => {
    const k = KAARTEN[kaartId]
    if (kost(spel, p, kaartId, bloed) > s.mana) return
    if (k.soort === 'eenheid') {
      let plekken = plekkenVoorEenheid(spel, p, k)
      if (!breed && plekken.length > 8) plekken = plekkenSlim(spel, p, plekken)
      for (const [x, y] of plekken) {
        if (k.gambitDoel) {
          const d = vervolgDoelen(spel, p, kaartId, x, y)
          if (!d.length) { z.push({ soort: 'speel', index, x, y }); continue }
          for (const [x2, y2] of (breed ? d : kiesEnkele(spel, d, 5))) {
            const d2 = k.gambitTweede ? vervolgTweede(spel, p, kaartId, x, y, x2, y2) : []
            if (d2.length) for (const [x3, y3] of (breed ? d2 : kiesEnkele(spel, d2, 3))) z.push({ soort: 'speel', index, x, y, x2, y2, x3, y3 })
            else z.push({ soort: 'speel', index, x, y, x2, y2 })
          }
        } else z.push({ soort: 'speel', index, x, y })
      }
    } else if (k.soort === 'artefact') z.push({ soort: 'speel', index })
    else {
      if (k.magSpelen && !k.magSpelen(A(spel), p)) return
      let d = doelenVoor(spel, p, k.doel)
      if (d === null) { z.push({ soort: 'speel', index }); return }
      if (!breed && d.length > 12 && (k.doel === 'leegVak' || k.doel === 'vak')) d = plekkenSlim(spel, p, d)
      for (const [x, y] of d) {
        if (k.tweedeDoel) { let d2 = tweedeDoelen(spel, p, k, x, y); if (!breed && d2.length > 5) d2 = kiesEnkele(spel, d2, 5); for (const [x2, y2] of d2) z.push({ soort: 'speel', index, x, y, x2, y2 }) }
        else z.push({ soort: 'speel', index, x, y })
      }
    }
  }
  const gezien = new Set()
  s.hand.forEach((id, i) => { if (!gezien.has(id)) { gezien.add(id); metKaart(i, id, false) } })
  if (s.bloedKlaar) metKaart('bloed', KAARTEN[s.generaal].bloed, true)
  for (const e of levend(spel)) if (e.speler === p) {
    for (const [x, y] of aanvalDoelen(spel, e)) z.push({ soort: 'aanval', id: e.id, x, y })
    let lv = loopVakken(spel, e)
    if (!breed && lv.length > 10) lv = plekkenSlim(spel, p, lv)
    for (const [x, y] of lv) z.push({ soort: 'loop', id: e.id, x, y })
  }
  return z
}
// Bij veel mogelijke plekken: de plekken die het dichtst bij een vijand liggen, de manabronnen en een paar andere.
function plekkenSlim(spel, p, plekken) {
  const vij = levend(spel).filter(e => e.speler !== p)
  const d = ([x, y]) => Math.min(99, ...vij.map(v => Math.max(Math.abs(v.x - x), Math.abs(v.y - y))))
  const gesorteerd = plekken.slice().sort((a, b) => d(a) - d(b))
  const bron = plekken.filter(([x, y]) => spel.bronnen.some(b => b.x === x && b.y === y))
  return [...new Map([...gesorteerd.slice(0, 6), ...bron, ...kiesEnkele(spel, gesorteerd.slice(6), 2)].map(v => [v.join(','), v])).values()]
}
function kiesEnkele(spel, l, n) { if (l.length <= n) return l; const c = l.slice(); schud(spel, c); return c.slice(0, n) }
export function doeZet(spel, p, z) {
  if (z.soort === 'speel') return speel(spel, p, z.index, z.x, z.y, z.x2, z.y2, z.x3, z.y3)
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
  if (!mijnG || !zijnG) return 0
  const mijnHp = leven(spel, mijnG)
  w += mijnHp * 6 - leven(spel, zijnG) * 7
  w += aanval(spel, mijnG) * 1.2
  let gevaar = 0, kans = 0
  for (const e of levend(spel)) {
    if (e.generaal) continue
    const k = kaartVan(e)
    const atk = aanval(spel, e), hp = leven(spel, e)
    let v = atk * 2 + hp * 1.5 + 2 + (k.waarde || 0)
    if (heeft(spel, e, 'provoceer')) v += 2
    const ver = heeft(spel, e, 'vliegen') || heeft(spel, e, 'afstand') || heeft(spel, e, 'knal')
    if (ver) v += 2
    if (heeft(spel, e, 'groei')) v += 3
    if (e.ei) v += 2 + (KAARTEN[e.ei].mana || 0)
    if (e.verdoofd > 0 && e.speler !== spel.aan) v -= atk
    const vijG = e.speler === p ? zijnG : mijnG
    const d = Math.max(Math.abs(e.x - vijG.x), Math.abs(e.y - vijG.y))
    v += Math.max(0, 6 - d) * 0.4
    w += e.speler === p ? v : -v
    if (!e.ei && (d <= 3 || ver)) { if (e.speler === p) kans += atk; else gevaar += atk }
  }
  // Wat kan de ander mij volgende beurt doen? (bedreiging van mijn generaal)
  const gzijn = Math.max(Math.abs(zijnG.x - mijnG.x), Math.abs(zijnG.y - mijnG.y))
  if (gzijn <= 3) gevaar += aanval(spel, zijnG)
  w -= gevaar * (spel.niveau === 'moeilijk' ? 1.5 : 0.8)
  if (gevaar >= mijnHp) w -= 400
  w += kans * 0.6
  for (const k of spel.kruip) w += k.speler === p ? 1 : -1
  const s = spel.spelers[p]
  w += s.hand.length * 1.2 + s.artefacten.reduce((t, a) => t + a.duur, 0) * 1.5 + s.maxMana * 2
  return w
}

// Kies de beste zet voor p (of null = klaar). Makkelijk kiest soms iets slechters en ziet minder.
export function computerZet(spel, p, diep = false) {
  const zetten = alleZetten(spel, p, false)
  if (!zetten.length) return null
  const nu = waarde(spel, p)
  let best = null, bestW = -Infinity
  const ruis = spel.niveau === 'makkelijk' ? 14 : spel.niveau === 'normaal' ? 5 : 0
  const lijst = []
  for (const z of zetten) {
    const k = kopie(spel)
    let gelukt = false
    try { gelukt = doeZet(k, p, z) } catch (err) { gelukt = false }
    if (!gelukt) continue
    if (k.winnaar === p) return z
    let w = waarde(k, p)
    // Lopen en dan aanvallen: kijk een stap verder (niet op makkelijk).
    if (z.soort === 'loop' && spel.niveau !== 'makkelijk') {
      const e = eenheidMet(k, z.id)
      for (const [x, y] of aanvalDoelen(k, e)) {
        const k2 = kopie(k)
        try { if (!valAan(k2, z.id, x, y)) continue } catch (err) { continue }
        if (k2.winnaar === p) return z
        w = Math.max(w, waarde(k2, p) - 0.5)
      }
    }
    // Een kaart spelen is meestal goed: mana die je overhoudt is weg.
    if (z.soort === 'speel') { const id = z.index === 'bloed' ? KAARTEN[spel.spelers[p].generaal].bloed : spel.spelers[p].hand[z.index]; w += 1.5 + (KAARTEN[id].mana || 0) * 0.6 }
    w += (toeval(spel) - 0.5) * ruis
    lijst.push({ z, w, k })
    if (w > bestW) { bestW = w; best = z }
  }
  // Moeilijk: speel voor de 4 beste zetten de rest van de beurt uit en kijk wat er aan het eind van overblijft.
  if (spel.niveau === 'moeilijk' && !diep && lijst.length > 1) {
    lijst.sort((a, b) => b.w - a.w)
    let rbest = null, rw = -Infinity
    for (const { z, k } of lijst.slice(0, 4)) {
      let n = 0
      while (n++ < 10 && k.winnaar === null && k.aan === p) { const z2 = computerZet(k, p, true); if (!z2) break; try { if (!doeZet(k, p, z2)) break } catch (err) { break } }
      const w = waarde(k, p)
      if (w > rw) { rw = w; rbest = z }
    }
    return rw > nu - 0.5 ? rbest : null
  }
  if (!best || bestW < nu - (spel.niveau === 'makkelijk' ? 6 : 0.5)) return null
  return best
}

// Een hele beurt voor de computer (zonder animaties; voor de test). Geeft het aantal zetten.
export function computerBeurt(spel, p = spel.aan, max = 40) {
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
  const weg2 = h.map((id, i) => [KAARTEN[id].mana, i]).filter(([m]) => m >= 5).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => i)
  return omruilen(spel, p, weg2)
}
