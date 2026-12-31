// test-tanks-lijn.mjs (31 dec 2026, dusty van Tweakers): Tanks of Freedom met een vriend. Speler 1 houdt het echte veld bij;
// speler 2 krijgt alleen wat hij kan zien (tanks-lijn.js, delerkanaal.js, beurtnet.js). Hele potjes, ook met een lijn waarop
// berichten kwijtraken of dubbel komen, en met een speler 1 die het spel halverwege sluit en weer opent.
import assert from 'node:assert/strict'
const doos = new Map()
globalThis.localStorage = { getItem: k => doos.get(k) ?? null, setItem: (k, v) => doos.set(k, String(v)), removeItem: k => doos.delete(k) }
const S = await import('../../tanks.js'), L = await import('../../tanks-lijn.js')
const { maakDelerKanaal, maakBewaarplek } = await import('../../delerkanaal.js'), { maakBeurtNet } = await import('../../beurtnet.js')
const reeks = zaad => () => (zaad = (zaad * 9301 + 49297) % 233280) / 233280, kopie = x => JSON.parse(JSON.stringify(x))
const klok = []; globalThis.setInterval = fn => { klok.push(fn); return klok.length }; globalThis.clearInterval = n => { klok[n - 1] = null }
const adem = async (n = 12) => { for (let i = 0; i < n; i++) await null }, tik = async () => { for (const f of klok) f?.(); await adem() }
const vers = (kaart, blauw = 0) => { const s = S.nieuwSpel({ kaart, computer: [false, false], losseNummers: true }); s.gebeurd = []; s.blauw = blauw; return s }
const k2 = (x, y) => x + ',' + y

// Een telefoon zoals het scherm (tanks-ui.js) het doet
function telefoon(ik, kanaal, rng) {
  const m = { spel: null, vraagt: false, kwijt: 0, oud: 0, geweigerd: 0, stil: 0, gezien: [], blikken: [] }, kast = maakBewaarplek('fibro_tanks_vriend')
  const neem = p => { m.gezien.push(p); m.spel = S.uitpakken(kopie(p)); const b = L.blik(p, L.kleurVan(p, ik)); if (b) m.blikken.push(b) }
  m.lijn = maakDelerKanaal(kanaal, { ik, regels: { geheim: L.geheim, doeStap: L.doeStap, geldigeStand: L.geldigeStand, aanZet: L.aanZet, klaar: s => s.afgelopen },
    bewaar: kast.bewaar, haalOp: kast.haalOp, onKwijt: () => { m.kwijt++; m.spel = null; m.net.zet(0, 0) }, onOudeVersie: () => m.oud++ })
  m.net = maakBeurtNet(m.lijn, { huidig: () => m.spel, pakIn: L.pakIn, ontvang: p => neem(p) })
  m.begin = s => { m.spel = S.uitpakken(kopie(L.pakIn(s))); m.net.begin(s) }
  m.wacht = () => !m.spel || L.aanZet(m.spel) !== ik
  m.kies = () => {   // meestal zoals de computer (met wat ik kan zien), soms zomaar iets
    const s = m.spel
    if (rng() < 0.75) { const z = S.computerZet(s); return z ? S.zetBericht(z) : { soort: 'einde' } }
    const u = s.eenheden.filter(u => u.speler === s.speler)[Math.floor(rng() * 5)], v = u && [...S.bereik(s, u).values()]
    return v && v.length ? S.zetBericht({ soort: 'beweeg', eenheid: u, ...v[Math.floor(rng() * v.length)] }) : { soort: 'einde' }
  }
  m.zet = () => {
    if (!m.spel || m.vraagt || L.aanZet(m.spel) !== ik) return
    const stap = m.kies()
    if (ik === 2) { m.vraagt = true; m.lijn.vraag(stap).then(p => { m.vraagt = false; if (!p) { m.geweigerd++; return } m.net.zet(p.spelId, p.nr); neem(p.staat) }); return }
    const n = L.doeStap(m.spel, 1, stap); assert.ok(n, 'speler 1 kan zijn eigen zet doen ' + JSON.stringify(stap))
    if (L.merkt(m.spel, n)) m.net.stuurZet(n); else { m.lijn.stil(n); m.stil++ }
    neem(n)
  }
  return m
}
async function potje(zaad, { kwijt = 0, dubbel = 0, opnieuw = false } = {}) {
  const rng = reeks(zaad), lot = reeks(zaad + 7), lui = [{}, {}], over = []
  const kanaal = i => ({ on(_, f, fn) { (lui[i][f.event] ||= []).push(fn); return this }, send(m) {
    const b = kopie(m); over.push({ van: i + 1, ...b }); if (lot() < kwijt) return
    for (let k = 0; k < (lot() < dubbel ? 2 : 1); k++) for (const fn of lui[1 - i][b.event] || []) fn(kopie(b)) } })
  let a = telefoon(1, kanaal(0), rng), heropend = 0, einde = false, stil = 0, gelijk = 0, verstopt = 0; const b = telefoon(2, kanaal(1), rng)
  const p2 = zaad % 2; a.begin(vers(S.KAARTEN[zaad % S.KAARTEN.length].id, p2)); await adem()   // p2: speler 2 is blauw (0) of rood
  assert.equal(L.kleurVan(a.spel, 2), 1 - p2 === 1 ? 1 : 0)
  for (let t = 0; t < 30000 && !einde; t++) {
    a.zet(); await adem(); b.zet(); await adem()
    if (t % 3 === 0 && a.spel && b.spel && !b.vraagt && a.net.nr === b.net.nr) {
      const mijn = L.kleurVan(a.spel, 2); verstopt += a.spel.eenheden.length - b.spel.eenheden.length
      assert.deepEqual(L.geheim.verberg({ ...a.spel, gebeurd: [] }), L.pakIn({ ...b.spel, gebeurd: [] }), 'speler 2 ziet precies wat hij mag zien')
      if (L.aanZet(b.spel) === 2) for (const u of b.spel.eenheden) if (u.speler === mijn) {
        // met wat hij ziet, kan hij precies evenveel als met het echte veld
        const e = a.spel.eenheden.find(x => x.id === u.id); assert.deepEqual([...S.bereik(b.spel, u).keys()], [...S.bereik(a.spel, e).keys()]); gelijk++
        assert.deepEqual(b.spel.eenheden.filter(d => S.magAanvallen(b.spel, u, d)).map(d => d.id), a.spel.eenheden.filter(d => S.magAanvallen(a.spel, e, d)).map(d => d.id))
      }
    }
    if (opnieuw && t % 90 === 89 && a.spel && !a.spel.afgelopen) { stil += a.stil; lui[0] = {}; a.net.stop(); a.lijn.stop(); a = telefoon(1, kanaal(0), rng); a.net.vraagStand(); heropend++; await adem() }
    if (kwijt || opnieuw ? t % 3 === 0 : t % 40 === 39) { await tik(); if (b.wacht()) b.net.vraagStand(); if (a.wacht()) a.net.vraagStand(); await adem() }
    einde = Boolean(a.spel?.afgelopen && b.spel?.afgelopen)
  }
  assert.ok(einde, zaad + ': het potje komt af'); assert.equal(b.spel.winnaar, a.spel.winnaar); assert.equal(a.oud + b.oud + b.kwijt, 0)
  if (!kwijt) assert.equal(b.geweigerd, 0)   // raakt het antwoord kwijt en is speler 1 al verder, dan komt er null: de nieuwe stand volgt vanzelf
  // Wat ging er over de lijn? Geen eenheid in de mist, geen AP van de ander, geen plek in de mist
  let vorig = null, vorigNr = -1, n = 0
  for (const m of over) {
    const p = m.payload, s = p.staat
    if (m.van === 2) { assert.ok(['actie', 'vraag-stand'].includes(m.event), m.event); assert.equal(s, undefined); continue }
    if (!s) { assert.equal(m.event, 'vraag-stand'); continue }
    const mijn = L.kleurVan(s, 2), hij = 1 - mijn, z = S.zicht(s, mijn), eerder = vorig || z
    assert.equal(s.grond, undefined); assert.equal(s.ap[hij], 0); assert.equal(s.volgnr, 0); assert.equal(s.stats[hij].gemaakt, 0)
    for (const u of s.eenheden) if (u.speler === hij) assert.ok(z.has(k2(u.x, u.y)), 'een eenheid in de mist')
    for (const g of s.gebeurd) if (g.wie === hij && p.nr === vorigNr + 1) {
      assert.equal(g.voor, undefined)
      for (const q of g.soort === 'beweeg' ? [...g.punten.filter(Boolean), g.u] : g.soort === 'aanval' ? [g.u, g.d] : [g.u].filter(Boolean)) assert.ok(eerder.has(k2(q.x, q.y)), 'een plek in de mist: ' + JSON.stringify(g))
      if (g.punten) assert.ok(g.punten[0] && g.punten.at(-1) && !g.punten.some((q, i) => !q && !g.punten[i + 1]), 'hoe lang hij in de mist was, staat er niet bij')
    }
    vorig = z; vorigNr = p.nr; n++
  }
  assert.ok(n > 5 && gelijk > 3 && verstopt > 0)
  a.net.stop(); a.lijn.stop(); b.net.stop(); b.lijn.stop()
  return [over.length, heropend, stil + a.stil]
}
for (const [naam, opties, n] of [['gewoon', {}, 11], ['een slechte lijn', { kwijt: 0.25, dubbel: 0.25 }, 4], ['speler 1 opent het steeds opnieuw', { opnieuw: true }, 4], ['allebei', { opnieuw: true, kwijt: 0.2 }, 3]]) {
  let som = [0, 0, 0]; for (let z = 1; z <= n; z++) { doos.clear(); const r = await potje(z * 13, opties); som = som.map((x, i) => x + r[i]) }
  assert.ok(som[2] > 0, 'soms merkt speler 2 niets van een zet'); if (opties.opnieuw) assert.ok(som[1] > n)
  console.log('  ', naam + ':', n, 'potjes,', som[0], 'berichten,', som[1], 'keer opnieuw geopend,', som[2], 'zetten in de mist waar speler 2 niets van hoorde')
}

// ── Precies: door de mist lopen, aanvallen, innemen en maken ──
const vak = (s, goed) => { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (S.vrij(s, x, y) && goed(x, y)) return { x, y }; return null }
const zet = (s, soort, speler, x, y, id) => { const u = { id, soort, speler, x, y, leven: S.EENHEID[soort].leven, ap: S.EENHEID[soort].ap, aanvallen: 1, gedood: 0 }; s.eenheden.push(u); return u }
{ // speler 1 is blauw. Rood heeft alleen zijn gebouwen; een blauwe helikopter vliegt van de mist in het zicht, en weer weg
  const s = vers('hearth_of_wild'); s.eenheden = []; s.ap = [100, 100]; const z = S.zicht(s, 1), in_ = (x, y) => z.has(k2(x, y))
  let binnen = 0, langs = 0, weg = 0, niets = 0
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (S.vrij(s, x, y)) {
    const k = vers('hearth_of_wild'); k.eenheden = []; k.ap = [100, 100]; zet(k, S.HELI, 0, x, y, 5000)
    for (const v of S.bereik(k, k.eenheden[0]).values()) {
      const n = L.doeStap(k, 1, { soort: 'beweeg', eenheid: 5000, x: v.x, y: v.y }); if (!n) continue
      const [b, r] = n.gebeurd[0].voor, route = [{ x, y }, ...S.pad(v)]; assert.equal(b.punten.length, route.length, 'blauw ziet zijn hele weg'); assert.ok(b.punten.every(Boolean))
      const zag = route.some(q => in_(q.x, q.y)); assert.equal(Boolean(r), zag); assert.equal(L.merkt(k, n), zag)
      if (!r) { niets++; continue }
      assert.deepEqual(r.punten.filter(Boolean), route.filter(q => in_(q.x, q.y))); assert.equal(r.u.ap, 0)
      if (in_(v.x, v.y)) binnen++; else if (in_(x, y)) weg++; else langs++
      assert.equal(L.geheim.verberg(n).eenheden.length, in_(v.x, v.y) ? 1 : 0)
    }
  }
  assert.ok(binnen && weg && niets, JSON.stringify([binnen, langs, weg, niets])) }
{ const s = vers('hearth_of_wild'); s.eenheden = []; s.ap = [100, 100]; const hq = s.gebouwen.filter(b => b.soort === S.HQ), rood = hq.find(b => b.speler === 1), blauw = hq.find(b => b.speler === 0)
  const n = L.doeStap(s, 1, { soort: 'maak', gebouw: blauw.id }); assert.ok(n); assert.equal(n.gebeurd[0].voor[1], null); assert.ok(n.gebeurd[0].voor[0]); assert.ok(!L.merkt(s, n), 'wat blauw maakt, merkt rood niet'); assert.ok(n.eenheden[0].id >= 1000)
  // een rode soldaat bij zijn hoofdkwartier, en een blauwe tank ernaast: dat ziet rood wel, ook als zijn soldaat sterft
  const p = rood.spawn, q = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).find(v => S.vrij(s, v.x, v.y)); zet(s, S.SOLDAAT, 1, p.x, p.y, 7001); zet(s, S.TANK, 0, q.x, q.y, 7000)
  const m = L.doeStap(s, 1, { soort: 'aanval', eenheid: 7000, doel: 7001 }), g = L.geheim.verberg(m).gebeurd[0]; assert.equal(g.soort, 'aanval'); assert.ok(g.uit.dood); assert.equal(g.u.id, 7000); assert.equal(m.eenheden.length, 1)
  // een gebouw innemen ver weg: rood ziet van wie het is, maar niet de soldaat
  const mast = s.gebouwen.find(b => b.speler === -1 && !S.zicht(s, 1).has(k2(b.x, b.y))), bij = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: mast.x + dx, y: mast.y + dy })).find(v => S.vrij(s, v.x, v.y)); zet(s, S.SOLDAAT, 0, bij.x, bij.y, 7002)
  const i = L.doeStap(s, 1, { soort: 'inname', eenheid: 7002, gebouw: mast.id }); assert.equal(i.gebeurd[0].voor[1], null); assert.ok(L.merkt(s, i)); assert.equal(L.geheim.verberg(i).gebouwen.find(b => b.id === mast.id).speler, 0)
  // ── Wat mag een speler doen? (een aangepaste app van je vriend) ──
  const voor = kopie(s); assert.equal(L.aanZet(s), 1); assert.equal(L.doeStap(s, 2, { soort: 'einde' }), null, 'niet aan de beurt')
  const e = L.doeStap(s, 1, { soort: 'einde' }); assert.equal(L.aanZet(e), 2); assert.deepEqual(s, voor, 'de oude stand blijft zoals hij was')
  for (const stap of [null, 5, 'einde', {}, { soort: 'winnen' }, { soort: 'toString' }, { soort: 'beweeg', eenheid: 7000, x: q.x, y: q.y + 1 }, { soort: 'beweeg', eenheid: 7001, x: '' + p.x, y: p.y }, { soort: 'beweeg', eenheid: 7001, x: 0, y: 0 }, { soort: 'beweeg', eenheid: 1, x: 1, y: 1 }, { soort: 'beweeg', eenheid: 7001 },
    { soort: 'aanval', eenheid: 7001, doel: 7002 }, { soort: 'aanval', eenheid: 7000, doel: 7001 }, { soort: 'inname', eenheid: 7001, gebouw: blauw.id }, { soort: 'maak', gebouw: blauw.id }, { soort: 'maak', gebouw: 99999 }, { soort: 'maak' }]) assert.equal(L.doeStap(e, 2, stap), null, JSON.stringify(stap))
  S.geefOp(e, 0); assert.equal(L.aanZet(e), 0); assert.equal(L.doeStap(e, 2, { soort: 'einde' }), null)
  // speler 2 mag blauw zijn: dan ziet hij blauw
  const w = vers('split', 1); assert.equal(L.kleurVan(w, 2), 0); assert.equal(L.aanZet(w), 2); assert.ok(L.doeStap(w, 2, { soort: 'einde' })) }
// ── Een stand die niet klopt, neemt speler 2 niet over ──
{ const s = vers('split'), goed = () => L.geheim.verberg(L.doeStap(s, 1, S.zetBericht(S.computerZet(s)))); assert.ok(L.geldigeStand(goed())); assert.ok(L.geldigeStand(L.geheim.verberg(s)))
  for (const kapot of [x => { x.eenheden[0].leven = '<img>' }, x => { x.eenheden[0].soort = '__proto__' }, x => { x.eenheden[0].x = 1.5 }, x => { x.gebouwen[0].soort = 9 }, x => { x.gebouwen[0].speler = '<b>' }, x => { x.ap = ['<i>', 0] }, x => { x.kaart = 'x' }, x => { x.w = 999 }, x => { x.beurt = '<b>' }, x => { x.stats[1].gedood = '<b>' },
    x => { x.gebeurd = [{ soort: 'beweeg', wie: 0, u: x.eenheden[0], punten: [null] }] }, x => { x.gebeurd = [{ soort: 'constructor', wie: 0 }] }, x => { x.gebeurd = [{ soort: 'aanval', wie: 0, u: x.eenheden[0], d: null, uit: {} }] }, x => { delete x.stats }, x => { x.opgegeven = '<b>' }, x => { x.winnaar = 5 }]) { const x = goed(); kapot(x); assert.ok(!L.geldigeStand(x), String(kapot)) }
  for (const x of [null, 5, [], {}, { kaart: 'split' }]) assert.ok(!L.geldigeStand(x)) }
// ── Speler 1 opent het spel opnieuw, maar weet het potje niet meer (en zijn klok loopt achter); en een oude versie ──
{ const lui = [{}, {}], uit = [], kanaal = i => ({ on(_, f, fn) { (lui[i][f.event] ||= []).push(fn) }, send(m) { uit.push([i + 1, kopie(m)]); for (const fn of lui[1 - i][m.event] || []) fn(kopie(m)) } }), rng = reeks(3)
  doos.clear(); let a = telefoon(1, kanaal(0), rng); const b = telefoon(2, kanaal(1), rng); a.begin(vers('split')); await adem(); assert.ok(b.spel)
  const opnieuw = async () => { lui[0] = {}; a.lijn.stop(); a = telefoon(1, kanaal(0), rng); a.net.vraagStand(); await adem() }
  const n = L.doeStap(a.spel, 1, S.zetBericht({ soort: 'beweeg', eenheid: a.spel.eenheden[0], ...[...S.bereik(a.spel, a.spel.eenheden[0]).values()][0] })), nr = a.net.nr; assert.ok(!L.merkt(a.spel, n)); a.lijn.stil(n)
  await opnieuw(); assert.deepEqual(a.spel.eenheden, n.eenheden, 'ook een zet in de mist is bewaard'); assert.equal(a.net.nr, nr); assert.equal(b.kwijt, 0)
  doos.clear(); await opnieuw(); assert.equal(a.spel, null); assert.equal(b.kwijt, 1, 'speler 2 hoort dat het weg is')
  const klokNu = Date.now; Date.now = () => klokNu() - 60000; a.begin(vers('crossroad', 1)); Date.now = klokNu; await adem(); assert.equal(b.spel.kaart, 'crossroad')
  b.zet(); await adem(); assert.equal(b.net.nr, a.net.nr); assert.equal(uit.filter(([w, m]) => w === 2 && m.payload.staat).length, 0)
  for (const f of lui[0]['vraag-stand']) f({ payload: { spelId: 0, nr: 0 } }); assert.equal(a.oud, 1); for (const f of lui[1].zet) f({ payload: { spel: S.inpakken(vers('split')), gebeurd: [], nr: 50, spelId: 9e14 } }); assert.equal(b.oud, 1) }
console.log('test-tanks-lijn: goed')
