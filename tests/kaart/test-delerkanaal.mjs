// test-delerkanaal.mjs (31 dec 2026, dusty van Tweakers): Pesten, Toepen en Black Jack met een vriend. Speler 1 deelt; speler 2
// krijgt alleen zijn eigen kaarten (delerkanaal.js). Hele spellen, ook met een lijn waarop berichten kwijtraken of dubbel komen.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
globalThis.window ||= globalThis
const { maakDelerKanaal } = await import('../../delerkanaal.js'), { DICHT: D } = await import('../../kaarten-motor.js')
const Pe = await import('../../pesten.js'), To = await import('../../toepen.js'), BJ = await import('../../eenentwintigen.js')
const reeks = zaad => () => (zaad = (zaad * 9301 + 49297) % 233280) / 233280, kopie = x => JSON.parse(JSON.stringify(x))
const KAART = /"((?:[hrks](?:10|[2-9BVHA]))|J[12])"/g, kaarten = o => [...JSON.stringify(o).matchAll(KAART)].map(x => x[1])
const klok = []; globalThis.setInterval = fn => { klok.push(fn); return klok.length }; globalThis.clearInterval = n => { klok[n - 1] = null }
const tik = async () => { for (const f of klok) f?.(); for (let i = 0; i < 6; i++) await null }

const SPELLEN = {
  pesten: { P: Pe, klaar: s => Boolean(s.winnaar), open: s => s.aflegstapel, zonder: Pe.zonderStapel, nieuw: r => Pe.nieuwSpel({ rng: r }) },
  toepen: { P: To, klaar: s => Boolean(s.winnaar), open: s => [...s.weg, ...s.slag.map(x => x.kaart), ...(s.laatste.slag || [])], zonder: To.zonderStapel, nieuw: r => To.nieuwSpel({ rng: r }) },
  blackjack: { P: BJ, klaar: s => s.klaar, open: s => s.klaar ? [...s.handen[1], ...s.handen[2]] : [], zonder: () => false, nieuw: r => BJ.nieuwSpel({ rng: r }) },
}
// Een speler zoals de schermen het doen: eigen zet meteen (met de stap erbij), of vragen als er iets van de stapel komt
function speler(ik, lijn, spel, rng) {
  const m = { staat: null, nr: 0, spelId: -1, gezien: [], nieuwe: 0, oud: 0, dwing: 0, vraagt: false }
  const regels = { geheim: spel.P.geheim, doeStap: (s, z, st) => spel.P.doeStap(s, z, st, rng), geldigeStand: spel.P.geldigeStand, aanZet: s => (spel.klaar(s) ? 0 : s.aanZet), klaar: spel.klaar }
  m.lijn = maakDelerKanaal(lijn, { ik, regels, onNieuw: () => m.deel(), onOudeVersie: () => m.oud++ })
  const neem = (p, nieuw) => {
    if (!p || !spel.P.geldigeStand(p.staat, ik === 2 ? 2 : 0)) return
    if (!p.dwing && !(nieuw ? p.spelId > m.spelId : p.spelId > m.spelId || (p.spelId === m.spelId && p.nr > m.nr))) return
    if (p.dwing) m.dwing++
    m.staat = p.staat; m.nr = p.nr; m.spelId = p.spelId; m.gezien.push(p.staat)
  }
  m.lijn.on('broadcast', { event: 'zet' }, x => neem(x.payload)); m.lijn.on('broadcast', { event: 'stand' }, x => neem(x.payload)); m.lijn.on('broadcast', { event: 'opnieuw' }, x => neem(x.payload, true))
  m.lijn.on('broadcast', { event: 'vraag-stand' }, x => { const p = x.payload; if (m.staat && (m.spelId > p.spelId || (m.spelId === p.spelId && m.nr > p.nr))) m.lijn.send({ event: 'stand', payload: { staat: m.staat, nr: m.nr, spelId: m.spelId } }) })
  m.deel = () => { m.nieuwe++; m.staat = spel.nieuw(rng); m.nr = 0; m.spelId++; m.lijn.send({ event: 'opnieuw', payload: { staat: m.staat, nr: 0, spelId: m.spelId } }) }
  m.vraagStand = () => m.lijn.send({ event: 'vraag-stand', payload: { spelId: m.spelId, nr: m.nr } })
  m.zet = () => {
    if (!m.staat || m.vraagt || spel.klaar(m.staat) || m.staat.aanZet !== ik) return
    const stap = spel.P.computerStap(m.staat, ik, 'normaal', rng); if (!stap) return
    if (ik === 2 && !spel.zonder(m.staat, stap)) { assert.ok(spel.P.doeStap(m.staat, 2, stap, rng)); m.vraagt = true; m.lijn.vraag(stap).then(p => { m.vraagt = false; if (p) { m.staat = p.staat; m.nr = p.nr; m.gezien.push(p.staat) } }); return }
    m.staat = spel.P.doeStap(m.staat, ik, stap, rng); m.nr++; m.gezien.push(m.staat)
    m.lijn.send({ event: 'zet', payload: { staat: m.staat, nr: m.nr, spelId: m.spelId, stap } })
  }
  return m
}
async function potje(naam, zaad, { kwijt = 0, dubbel = 0 } = {}) {
  const spel = SPELLEN[naam], rng = reeks(zaad), lot = reeks(zaad + 7), lui = [{}, {}], lijn = []
  const kanaal = i => ({ on(_, f, fn) { lui[i][f.event] = fn; return this }, send(m) { const b = kopie(m); lijn.push({ van: i + 1, ...b }); if (lot() < kwijt) return; for (let k = 0; k < (lot() < dubbel ? 2 : 1); k++) queueMicrotask(() => lui[1 - i][b.event]?.({ payload: kopie(b.payload) })) } })
  const a = speler(1, kanaal(0), spel, rng), b = speler(2, kanaal(1), spel, rng); assert.equal(a.lijn.gast, false); assert.equal(b.lijn.gast, true)
  a.deel(); let rondes = 0, geteld = -1
  for (let t = 0; t < 6000 && rondes < 3; t++) {
    a.zet(); await null; b.zet(); await null; await null
    if (kwijt ? t % 3 === 0 : t % 40 === 39) { await tik(); if (!b.staat || spel.klaar(b.staat) || b.staat.aanZet !== 2) b.vraagStand() }
    await null
    if (spel.klaar(a.staat) && b.staat && spel.klaar(b.staat) && b.spelId === a.spelId && b.nr === a.nr && geteld !== a.spelId) {
      rondes++; geteld = a.spelId; assert.deepEqual(spel.P.geheim.verberg(b.staat), spel.P.geheim.verberg(a.staat), naam + ': hetzelfde einde'); assert.deepEqual(b.staat.handen[2], a.staat.handen[2])
      if (rondes < 3) { if (rondes === 1) b.lijn.vraagNieuw(); else a.deel() }
    }
  }
  assert.equal(rondes, 3, naam + ' ' + zaad + ': drie potjes uitgespeeld'); assert.equal(a.nieuwe, 3, 'speler 2 vroeg om het tweede potje, en kreeg er precies één'); assert.equal(a.oud + b.oud, 0)
  if (!kwijt) assert.equal(b.dwing, 0, naam + ': speler 2 rekent zijn eigen zetten goed uit')
  // Wat ging er over de lijn? Van de deler: geen kaart van hemzelf en niets uit de stapel. Van de gast: alleen stappen
  let vorige = [], dicht = 0
  for (const m of lijn) {
    if (m.van === 2) { assert.ok(['actie', 'vraag-stand', 'nieuw'].includes(m.event), m.event); assert.equal(m.payload.staat, undefined); continue }
    const s = m.payload.staat, mag = new Set([...spel.open(s), ...vorige]); if (!s) continue; vorige = spel.open(s)
    const hand1 = s.handen[1]; if (naam !== 'blackjack' || !s.klaar) { assert.ok([...hand1, ...s.handen[2], ...s.stapel].every(k => k === D)); dicht++ } else assert.ok(s.stapel.every(k => k === D))
    assert.deepEqual(kaarten(s).filter(k => !mag.has(k)), [], naam + ': leesbaar over de lijn (' + JSON.stringify(s.laatste) + ')')
    const e = m.payload.eigen; if (e.laatste) assert.equal(e.laatste.wie, 2)
  }
  for (const s of b.gezien) if (!(naam === 'blackjack' && s.klaar)) { assert.ok(s.handen[1].every(k => k === D) && s.stapel.every(k => k === D)); assert.ok(!s.handen[2].includes(D)) }
  assert.ok(dicht > 0); a.lijn.stop(); b.lijn.stop(); return lijn.length
}
for (const naam of Object.keys(SPELLEN)) {
  let n = 0; for (let z = 1; z <= 25; z++) n += await potje(naam, z * 11); for (let z = 1; z <= 25; z++) n += await potje(naam, z * 13, { kwijt: 0.25, dubbel: 0.25 })
  console.log('  ', naam, '50 keer drie potjes,', n, 'berichten, geen kaart te veel')
}

// ── Wat alleen van jou is ──
{ let s = Pe.nieuwSpel({ rng: reeks(4) }); s = Pe.pak(s, 1); const v = Pe.geheim.verberg(s); assert.deepEqual(v.laatste, { soort: 'pak', wie: 1, kaarten: [D], n: 1 }); assert.equal(Pe.geheim.eigen(s, 2).laatste, null); assert.deepEqual(Pe.geheim.eigen(s, 1).laatste.kaarten, s.laatste.kaarten)
  let t = BJ.nieuwSpel({ rng: reeks(9) }); while (!t.klaar && t.aanZet !== 1) t = BJ.stop(t, 2); if (!t.klaar) { t = BJ.pak(t, 1); if (!t.klaar) assert.deepEqual(Object.keys(BJ.geheim.verberg(t).laatste).sort(), ['kaarten', 'soort', 'wie'], 'ook het totaal niet') } }

// ── Een aangepaste app van je vriend ──
{ const h = [{}, {}], uit = []; const kan = { on(_, f, fn) { h[0][f.event] = fn }, send: m => uit.push(kopie(m)) }, a = speler(1, kan, SPELLEN.pesten, reeks(3)); a.deel(); const voor = kopie(a.staat), wie = a.staat.aanZet
  h[0].zet({ payload: { staat: { ...voor, winnaar: 2 }, nr: 99, spelId: a.spelId } }); h[0].opnieuw({ payload: { staat: voor, nr: 0, spelId: 1e9 } }); assert.deepEqual(a.staat, voor, 'de deler neemt geen stand van een ander aan')
  assert.equal(wie, 1); h[0].actie({ payload: { stap: { soort: 'pak' }, nr: 0, spelId: a.spelId } }); assert.deepEqual(a.staat, voor, 'niet aan de beurt'); assert.equal(uit.at(-1).payload.weiger, true); assert.ok(uit.at(-1).payload.staat.stapel.every(k => k === D))
  a.zet(); for (const stap of [null, 5, { soort: 'speel', kaarten: ['hA', 'hA'] }, { soort: 'speel', kaarten: a.staat.handen[1] }, { soort: 'winnen' }, { soort: 'speel' }]) { const n = kopie(a.staat); h[0].actie({ payload: { stap, nr: a.nr, spelId: a.spelId } }); if (stap?.kaarten === undefined || n.aanZet !== 2) assert.deepEqual(a.staat, n) }
  for (const p of [undefined, null, {}, { spelId: a.spelId }]) h[0].actie({ payload: p }); h[0].nieuw({ payload: { spelId: a.spelId } }); assert.equal(a.nieuwe, 1, 'midden in een potje geen nieuw potje')
  assert.equal(a.oud, 0); h[0]['vraag-stand']({ payload: { spelId: -1, nr: 0 } }); h[0]['vraag-stand']({ payload: { spelId: -1, nr: 0 } }); assert.equal(a.oud, 1, 'een oude versie: één keer zeggen') }
{ // de deler vindt de zet niet goed: speler 2 krijgt terug hoe het staat
  const h = {}, uit = [], kan = { on(_, f, fn) { h[f.event] = fn }, send: m => uit.push(kopie(m)) }, b = speler(2, kan, SPELLEN.pesten, reeks(5)); let echt = Pe.nieuwSpel({ begint: 2, rng: reeks(5) })
  const van = (e, nr, extra) => h[e]({ payload: { staat: Pe.geheim.verberg(echt), eigen: Pe.geheim.eigen(echt, 2), nr, spelId: 7, ...extra } })
  h.opnieuw({ payload: { staat: echt, nr: 0, spelId: 6 } }); assert.equal(b.staat, null); assert.equal(b.oud, 1, 'een deler met een oude versie'); van('opnieuw', 0); assert.deepEqual(b.staat.handen[2], echt.handen[2])
  while (Pe.speelbaar(echt, 2).length === 0) { echt = Pe.nieuwSpel({ begint: 2 }); van('opnieuw', 0, { spelId: b.spelId + 1 }) }
  const id = b.spelId, k = Pe.speelbaar(b.staat, 2)[0], na = Pe.speel(b.staat, 2, [k], 'h'); b.staat = na; b.nr = 1; b.lijn.send({ event: 'zet', payload: { staat: na, nr: 1, spelId: id, stap: { soort: 'speel', kaarten: [k] } } })
  assert.deepEqual(uit.at(-1), { type: 'broadcast', event: 'actie', payload: { stap: { soort: 'speel', kaarten: [k] }, nr: 0, spelId: id } }); van('stand', 0, { spelId: id, weiger: true }); assert.equal(b.dwing, 1); assert.deepEqual(b.staat.handen[2], echt.handen[2]); assert.equal(b.nr, 0); b.lijn.stop() }

// ── De schermen gebruiken het, en tegen de computer niet ──
for (const f of ['pesten-ui.js', 'toepen-ui.js', 'eenentwintigen-ui.js']) { const s = readFileSync(new URL('../../' + f, import.meta.url), 'utf8')
  assert.match(s, /const lijn = solo \? spelKanaal : maakDelerKanaal\(spelKanaal/, f); assert.ok(!/spelKanaal\.(send|on)\(/.test(s), f + ': alles via lijn, anders lekt de stand'); assert.match(s, /vraagDeler\(/) }
console.log('test-delerkanaal: goed')
process.exit(0)
