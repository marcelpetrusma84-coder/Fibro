// test-duelyst-lijn.mjs (31 dec 2026, dusty van Tweakers): OpenDuelyst met een vriend. Speler 1 houdt de echte stand bij;
// speler 2 krijgt alleen zijn eigen kaarten (duelyst-lijn.js, delerkanaal.js, beurtnet.js). Hele potjes, ook met een lijn
// waarop berichten kwijtraken of dubbel komen, en met een speler 1 die het spel halverwege sluit en weer opent.
import assert from 'node:assert/strict'
const doos = new Map()
globalThis.localStorage = { getItem: k => doos.get(k) ?? null, setItem: (k, v) => doos.set(k, String(v)), removeItem: k => doos.delete(k) }
const S = await import('../../duelyst.js'), { KAARTEN } = await import('../../duelyst-kaarten.js')
const L = await import('../../duelyst-lijn.js'), { maakDelerKanaal, maakBewaarplek } = await import('../../delerkanaal.js'), { maakBeurtNet } = await import('../../beurtnet.js')
const reeks = zaad => () => (zaad = (zaad * 9301 + 49297) % 233280) / 233280, kopie = x => JSON.parse(JSON.stringify(x))
const klok = []; globalThis.setInterval = fn => { klok.push(fn); return klok.length }; globalThis.clearInterval = n => { klok[n - 1] = null }
const adem = async (n = 12) => { for (let i = 0; i < n; i++) await null }, tik = async () => { for (const f of klok) f?.(); await adem() }
const IDS = new RegExp('"(' + Object.keys(KAARTEN).join('|') + ')"', 'g'), kaarten = o => [...JSON.stringify(o ?? null).matchAll(IDS)].map(m => m[1])
const leeg = p => ({ ...p, hand: [], deck: [], vast: [] })

// Een telefoon zoals het scherm (duelyst-ui.js) het doet
function telefoon(ik, kanaal, rng) {
  const m = { spel: null, vraagt: false, kwijt: 0, oud: 0, geweigerd: 0, gezien: [] }, kast = maakBewaarplek('fibro_duelyst_vriend')
  const regels = { geheim: L.geheim, doeStap: L.doeStap, geldigeStand: L.geldigeStand, aanZet: L.aanZet, klaar: s => s.winnaar !== null }
  m.lijn = maakDelerKanaal(kanaal, { ik, regels, bewaar: kast.bewaar, haalOp: kast.haalOp, onKwijt: () => { m.kwijt++; m.spel = null; m.net.zet(0, 0) }, onOudeVersie: () => m.oud++ })
  m.net = maakBeurtNet(m.lijn, { huidig: () => m.spel, ontvang: sp => { m.gezien.push(sp); m.spel = { ...sp, gebeurd: [] } } })
  m.begin = decks => { m.spel = S.nieuwSpel({ decks, computer: [false, false], zaad: Math.floor(rng() * 1e9) }); m.net.begin(m.spel) }
  m.wacht = () => m.spel ? L.aanZet(m.spel) !== ik : true
  // kies een stap: vooral zetten die kunnen, soms vervangen, soms einde beurt
  m.kies = () => {
    const s = m.spel, p = ik - 1
    if (s.fase === 'omruilen') return { soort: 'omruilen', weg: rng() < 0.5 ? [0, 3] : [] }
    if (s.spelers[p].hand.length && rng() < 0.15 && S.magVervangen(s, p, 0)) return { soort: 'vervang', index: 0 }
    const l = S.alleZetten(s, p), slim = l.filter(z => z.soort !== 'loop'), uit = slim.length && rng() < 0.75 ? slim : l
    return uit.length && rng() < 0.88 ? uit[Math.floor(rng() * uit.length)] : { soort: 'einde' }
  }
  m.zet = () => {
    if (!m.spel || m.vraagt || L.aanZet(m.spel) !== ik) return
    const stap = m.kies()
    if (ik === 2) { m.vraagt = true; m.lijn.vraag(stap).then(p => { m.vraagt = false; if (!p) { m.geweigerd++; return } m.net.zet(p.spelId, p.nr); m.gezien.push(p.staat); m.spel = { ...kopie(p.staat), gebeurd: [] } }); return }
    const n = L.doeStap(m.spel, 1, stap); assert.ok(n, 'speler 1 kan zijn eigen zet doen ' + JSON.stringify([stap, m.spel.spelers[0].hand[stap.index]])); const gebeurd = S.gebeurtenissen(n); m.spel = n; m.net.stuurZet({ ...n, gebeurd })
  }
  return m
}
async function potje(zaad, { kwijt = 0, dubbel = 0, opnieuw = false } = {}) {
  const rng = reeks(zaad), lot = reeks(zaad + 7), lui = [{}, {}], over = []
  const kanaal = i => ({ on(_, f, fn) { (lui[i][f.event] ||= []).push(fn); return this }, send(m) {
    const b = kopie(m); over.push({ van: i + 1, ...b }); if (lot() < kwijt) return
    for (let k = 0; k < (lot() < dubbel ? 2 : 1); k++) for (const fn of lui[1 - i][b.event] || []) fn(kopie(b)) } })
  let a = telefoon(1, kanaal(0), rng); const b = telefoon(2, kanaal(1), rng)
  const l1 = 1 + zaad % 6, l2 = 1 + (zaad + 1 + zaad % 5) % 6 === l1 ? 1 + l1 % 6 : 1 + (zaad + 1 + zaad % 5) % 6
  a.begin([S.computerDeck(l1, zaad), S.computerDeck(l2, zaad + 1)]); await adem()
  const bekend = new Set(); let dicht = 0, heropend = 0, gelijk = 0, einde = false
  const volg = () => { for (const id of kaarten({ ...a.spel, spelers: a.spel.spelers.map(leeg) })) bekend.add(id) }
  volg()
  for (let t = 0; t < 9000 && !einde; t++) {
    a.zet(); await adem(); if (a.spel) volg(); b.zet(); await adem(); if (a.spel) volg()
    if (b.spel && a.spel && b.net.nr === a.net.nr && L.aanZet(a.spel) === 2 && !b.vraagt && a.spel.fase === 'spel') {
      // speler 2 ziet precies dezelfde mogelijkheden als met de echte stand (behalve Mindsteal: dat weet alleen speler 1)
      const zonder = l => l.filter(z => z.index === undefined || a.spel.spelers[1].hand[z.index] !== 'spell_mindsteal'), nu = kopie(b.spel)
      assert.deepEqual(zonder(S.alleZetten(b.spel, 1)), zonder(S.alleZetten(a.spel, 1)), 'dezelfde zetten'); assert.deepEqual(b.spel, nu); gelijk++
    }
    if (opnieuw && t % 60 === 59 && a.spel && a.spel.winnaar === null) { lui[0] = {}; a.net.stop(); a.lijn.stop(); a = telefoon(1, kanaal(0), rng); a.net.vraagStand(); heropend++; await adem() }
    if (kwijt || opnieuw ? t % 3 === 0 : t % 40 === 39) { await tik(); if (b.wacht()) b.net.vraagStand(); if (a.wacht()) a.net.vraagStand(); await adem() }
    einde = Boolean(a.spel && a.spel.winnaar !== null && b.spel && b.spel.winnaar !== null)
  }
  assert.ok(einde, zaad + ': het potje komt af'); assert.equal(b.spel.winnaar, a.spel.winnaar); assert.deepEqual(b.spel.eenheden, a.spel.eenheden); assert.deepEqual(b.spel.spelers[1].hand, a.spel.spelers[1].hand)
  assert.equal(a.oud + b.oud + b.kwijt, 0)
  // Wat ging er over de lijn?
  for (const m of over) {
    const p = m.payload
    if (m.van === 2) { assert.ok(['actie', 'vraag-stand'].includes(m.event), m.event); assert.equal(p.staat, undefined); continue }
    if (!p.staat) { assert.ok(['vraag-stand'].includes(m.event), m.event); continue }
    const [ik, hij] = p.staat.spelers
    for (const s of [ik, hij]) { assert.ok([...s.hand, ...s.deck].every(k => k === '?')); assert.deepEqual(s.vast, []) }
    assert.equal(p.staat.zaad, 0); assert.deepEqual(p.eigen.deck, p.eigen.deck.slice().sort(), 'het eigen deck niet op volgorde')
    for (const g of [...p.staat.gebeurd, ...(p.gebeurd || [])]) if (['trek', 'verbrand', 'vervang'].includes(g.soort)) assert.equal(g.kaart, undefined)
    const { eigen, ...rest } = p; assert.deepEqual(kaarten(rest).filter(k => !bekend.has(k) && !gespeeld(rest).has(k)), [], 'een kaart die nog niemand zag'); dicht++
  }
  for (const s of b.gezien) { assert.ok(s.spelers[0].hand.every(k => k === '?') && s.spelers[0].deck.every(k => k === '?')); assert.ok(!s.spelers[1].hand.includes('?')) }
  assert.ok(dicht > 5 && gelijk > 3); a.net.stop(); a.lijn.stop(); b.net.stop(); b.lijn.stop()
  return [over.length, heropend, b.geweigerd]
}
const gespeeld = p => new Set((p.staat.gebeurd || []).filter(g => ['speel', 'artefact', 'artefactKapot', 'neer', 'dood', 'verander', 'terugHand'].includes(g.soort)).map(g => g.kaart))
for (const [naam, opties, n] of [['gewoon', {}, 12], ['een slechte lijn', { kwijt: 0.25, dubbel: 0.25 }, 8], ['speler 1 opent het steeds opnieuw', { opnieuw: true }, 6], ['allebei', { opnieuw: true, kwijt: 0.2 }, 4]]) {
  let som = [0, 0, 0]; for (let z = 1; z <= n; z++) { doos.clear(); const r = await potje(z * 17, opties); som = som.map((x, i) => x + r[i]) }
  if (opties.opnieuw) assert.ok(som[1] > n); console.log('  ', naam + ':', n, 'potjes,', som[0], 'berichten,', som[1], 'keer opnieuw geopend, geen kaart te veel')
}

// ── Wat mag een speler doen? (een aangepaste app van je vriend) ──
const vers = (zaad = 5) => S.nieuwSpel({ decks: [S.computerDeck(1, 1), S.computerDeck(6, 2)], computer: [false, false], zaad })
{ const s = vers(), voor = kopie(s); assert.equal(L.aanZet(s), 1); assert.equal(L.doeStap(s, 2, { soort: 'omruilen', weg: [] }), null, 'eerst speler 1')
  for (const weg of [undefined, [0, 1, 2], ['0'], [0.5], 3]) assert.equal(L.doeStap(s, 1, { soort: 'omruilen', weg }), null)
  assert.equal(L.doeStap(s, 1, { soort: 'einde' }), null, 'nog aan het omruilen')
  const n = L.doeStap(L.doeStap(s, 1, { soort: 'omruilen', weg: [0, 1] }), 2, { soort: 'omruilen', weg: [] }); assert.deepEqual(s, voor, 'de oude stand blijft zoals hij was')
  assert.equal(n.fase, 'spel'); assert.equal(L.aanZet(n), 1); assert.equal(L.doeStap(n, 2, { soort: 'einde' }), null, 'niet aan de beurt')
  const m = L.doeStap(n, 1, { soort: 'einde' }); assert.equal(L.aanZet(m), 2); m.spelers[1].mana = 9; const van1 = S.generaalVan(m, 0)
  for (const stap of [null, 5, 'einde', {}, { soort: 'winnen' }, { soort: 'omruilen', weg: [] }, { soort: 'loop', id: van1.id, x: 1, y: 2 }, { soort: 'loop', id: 999, x: 1, y: 2 }, { soort: 'aanval', id: van1.id, x: 8, y: 2 },
    { soort: 'speel' }, { soort: 'speel', index: 99 }, { soort: 'speel', index: -1 }, { soort: 'speel', index: 'hand' }, { soort: 'speel', index: 0, x: '7', y: 2 }, { soort: 'vervang', index: 'bloed' }, { soort: 'vervang', index: 50 }, { soort: 'vervang' }]) assert.equal(L.doeStap(m, 2, stap), null, JSON.stringify(stap))
  assert.ok(L.doeStap(m, 2, { soort: 'vervang', index: 0 })); S.geefOp(m, 0); assert.equal(L.aanZet(m), 0); assert.equal(L.doeStap(m, 2, { soort: 'einde' }), null) }
// ── Een stand die niet klopt, neemt speler 2 niet over ──
{ const s = vers(), voor2 = () => L.geheim.met(L.geheim.verberg(s), 2, L.geheim.eigen(s, 2)); assert.ok(L.geldigeStand(voor2(), 2)); assert.ok(!L.geldigeStand(s, 2), 'met open kaarten van speler 1: nee'); assert.ok(!L.geldigeStand(L.geheim.verberg(s), 2), 'zonder eigen kaarten: nee')
  for (const kapot of [x => { x.spelers[1].hand[0] = '<img>' }, x => { x.spelers[1].hand[0] = 'toString' }, x => { x.spelers[0].mana = '<b>' }, x => { x.eenheden[0].kaart = 'x' }, x => { x.eenheden[0].x = 40 }, x => { x.spelers.pop() }, x => { x.winnaar = 3 }, x => { x.gebeurd = [{ soort: 'neer', kaart: '<i>' }] }, x => { x.spelers[0].artefacten = [{ id: 'spell_x', duur: 1 }] }, x => { delete x.kruip }, x => { x.fase = 'x' }]) { const x = voor2(); kapot(x); assert.ok(!L.geldigeStand(x, 2), String(kapot)) }
  for (const x of [null, 5, [], {}, { fase: 'spel' }]) assert.ok(!L.geldigeStand(x, 2)); assert.equal(L.geheim.met(null, 2, {}), null) }
// ── Mindsteal: alleen speler 1 weet of er nog een minion in zijn deck zit ──
{ let s = L.doeStap(L.doeStap(vers(), 1, { soort: 'omruilen', weg: [] }), 2, { soort: 'omruilen', weg: [] }); s = L.doeStap(s, 1, { soort: 'einde' }); s.spelers[1].hand[0] = 'spell_mindsteal'; s.spelers[1].mana = 9
  const ziet = () => S.alleZetten(L.geheim.met(L.geheim.verberg(s), 2, L.geheim.eigen(s, 2)), 1).filter(z => z.index === 0); assert.ok(ziet().length); assert.ok(L.doeStap(s, 2, ziet()[0]))
  s.spelers[0].deck = s.spelers[0].deck.filter(id => KAARTEN[id].soort !== 'eenheid'); assert.ok(ziet().length); assert.equal(L.doeStap(s, 2, ziet()[0]), null) }
// ── Speler 1 opent het spel opnieuw, maar weet het potje niet meer; en een oude versie ──
{ const lui = [{}, {}], uit = [], kanaal = i => ({ on(_, f, fn) { (lui[i][f.event] ||= []).push(fn) }, send(m) { uit.push([i + 1, kopie(m)]); for (const fn of lui[1 - i][m.event] || []) fn(kopie(m)) } }), rng = reeks(3)
  doos.clear(); let a = telefoon(1, kanaal(0), rng); const b = telefoon(2, kanaal(1), rng); a.begin([S.computerDeck(1, 1), S.computerDeck(6, 2)]); await adem(); assert.ok(b.spel)
  const opnieuw = async () => { lui[0] = {}; a.lijn.stop(); a = telefoon(1, kanaal(0), rng); a.net.vraagStand(); await adem() }
  await opnieuw(); assert.ok(a.spel, 'bewaard'); assert.equal(b.kwijt, 0); doos.clear(); await opnieuw(); assert.equal(a.spel, null); assert.equal(b.kwijt, 1, 'speler 2 hoort dat het weg is')
  const klokNu = Date.now; Date.now = () => klokNu() - 60000   // zijn klok loopt achter: het nieuwe potje mag niet te oud lijken
  a.begin([S.computerDeck(1, 1), S.computerDeck(6, 2)]); Date.now = klokNu; await adem(); assert.equal(b.spel.fase, 'omruilen'); a.zet(); await adem()
  // het scherm van speler 1 loopt achter: een oude stand maakt de zetten van speler 2 niet ongedaan
  const oud = kopie(a.spel), nr = a.net.nr; b.zet(); await adem(); a.lijn.send({ event: 'stand', payload: { staat: oud, nr, spelId: a.net.spelId } }); assert.equal(uit.at(-1)[1].payload.nr, nr + 1); assert.equal(uit.at(-1)[1].payload.staat.fase, 'spel')
  for (const f of lui[0]['vraag-stand']) f({ payload: { spelId: 0, nr: 0 } }); assert.equal(a.oud, 1); for (const f of lui[1].zet) f({ payload: { spel: oud, gebeurd: [], nr: 50, spelId: 9e14 } }); assert.equal(b.oud, 1)
  // hooguit 3 potjes bewaard
  const kast = maakBewaarplek('fibro_duelyst_vriend'); for (const id of [1, 2, 3, 4]) kast.bewaar({ staat: oud, nr: 1, spelId: id }); assert.equal(kast.haalOp(1), null); assert.equal(kast.haalOp(4).nr, 1); kast.bewaar({ staat: oud, nr: 2, spelId: 2 }); assert.equal(kast.haalOp(2).nr, 2); assert.ok(kast.haalOp(3)) }
console.log('test-duelyst-lijn: goed')
