// test-geheime-kaarten.mjs (31 dec 2026, lijst van dusty van Tweakers): in een kaartspel met anderen krijgt een telefoon alleen
// de kaarten die hij mag zien. Deze test luistert alles af wat er over de lijn gaat, terwijl er hele spellen gespeeld worden.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
const doos = new Map()
globalThis.window ||= globalThis
globalThis.localStorage = { getItem: k => doos.get(k) ?? null, setItem: (k, v) => doos.set(k, String(v)), removeItem: k => doos.delete(k) }
const { genereerKeypair } = await import('../../crypto.js'), { maakStempel } = await import('../../groepstempel.js'), { maakGroepSpel } = await import('../../groepspel.js')
const K = await import('../../kaarten-motor.js')
const wacht = ms => new Promise(r => setTimeout(r, ms))
const reeks = zaad => () => (zaad = (zaad * 9301 + 49297) % 233280) / 233280
const KAART = /"([hrks](?:[2-9]|10|[BVHA]))"/g

// ── De bouwsteen ──
const S = { fase: 'spel', handen: { 1: ['hA', 's10'], 2: ['r7'] }, stapel: ['k2', 'k3'], bord: ['h9'] }
const g = K.geheimeHanden({ open: s => s.fase === 'uitslag' }), D = K.DICHT
assert.deepEqual(g.verberg(S), { fase: 'spel', handen: { 1: [D, D], 2: [D] }, stapel: [D, D], bord: ['h9'] }); assert.deepEqual(S.handen[1], ['hA', 's10'], 'de echte stand blijft heel')
assert.deepEqual(g.met(g.verberg(S), 2, g.eigen(S, 2)).handen, { 1: [D, D], 2: ['r7'] })
assert.deepEqual(g.verberg({ ...S, fase: 'uitslag' }).handen, S.handen, 'bij de uitslag open'); assert.deepEqual(g.verberg({ ...S, fase: 'uitslag' }).stapel, [D, D])
assert.equal(g.met(null, 1, ['hA']), null); assert.equal(g.met(S, 1, undefined), S)
assert.ok(K.kaartenKloppen(['hA', D, D], 3)); for (const [k, n] of [[['hA', 'hA', D], 3], [['hA', D], 3], [['x9', D], 2], [['hA', '??'], 2]]) assert.ok(!K.kaartenKloppen(k, n), k.join())

// ── Op slot per persoon (groepstempel.js) ──
const id = n => 'aaaaaaaa-0000-4000-8000-00000000000' + n, A = id(1), B = id(2), C = id(3), kp = {}
for (const x of [A, B, C]) kp[x] = await genereerKeypair()
const st = (ik, groep = 'g1') => maakStempel({ ik, groepId: groep, sleutel: () => ({ mijnPriv: kp[ik].privateKeyB64, pubVan: x => kp[x]?.publicKeyB64 || null }) })
{
  const a = st(A), pak = await a.pakIn({ e: 'g', p: 1 }, [A, B, C], { [B]: ['hA', 's10'], [C]: ['r7'], [id(9)]: ['h2'] })
  assert.deepEqual([...pak.b.matchAll(KAART)], [], 'niets leesbaar over de lijn')   // met aanhalingstekens: 'r7' staat soms toevallig in versleutelde tekst
  const g1 = JSON.parse(pak.b).g; assert.deepEqual(Object.keys(g1).sort(), [B, C]); assert.equal(g1[B].length, g1[C].length, 'aan de lengte zie je niets')
  assert.deepEqual(await st(B).pakUit(pak), { e: 'g', p: 1, geheim: ['hA', 's10'], van: A }); assert.deepEqual((await st(C).pakUit(pak)).geheim, ['r7'])
  // B haalt het stukje van C eruit en doet alsof het van hem is: dat gaat niet open
  const b = JSON.parse(pak.b); b.g = { [B]: b.g[C] }; const nep = await st(A).pakIn({ ...b }, [B]); assert.equal((await st(B).pakUit(nep)).geheim, undefined)
  const los = await a.pakIn({ e: 'g', geheim: ['nep'] }, [B]); assert.equal((await st(B).pakUit(los)).geheim, undefined, 'geheim telt alleen als het op slot zat')
}

// ── Hele spellen spelen, en alles afluisteren ──
// De kanalen gaan door de echte stempel (groepkaartspel.js doet het net zo). lek(stand, tekst): welke dichte kaart staat er leesbaar in?
const P31 = await import('../../eenendertigen.js'), PK = await import('../../pokertexasholdem.js'), SJ = await import('../../sjabloon-kaartspel.js')
const SPELLEN = {
  eenendertigen: { P: P31, open: (s, z) => s.fase !== 'spel', nieuw: (n, rng) => P31.nieuwSpel({ spelers: n, rng }), tafel: s => s.tafel },
  poker: { P: PK, open: (s, z) => Boolean(s.uitslag?.getoond && s.uitslag.handen[z]), nieuw: (n, rng) => PK.nieuwSpel({ spelers: n, rng, fiches: 200 }), tafel: s => s.bord },
  sjabloon: { P: SJ, open: () => false, nieuw: (n, rng) => SJ.nieuwSpel({ spelers: n, rng }), tafel: s => s.tafel.map(t => t.kaart) },
}
async function speel(naam, mensen, computers, { groep = true, max = 700 } = {}) {
  const { P, open, nieuw, tafel } = SPELLEN[naam], rng = reeks(mensen * 100 + computers * 7 + naam.length), ids = [A, B, C].slice(0, mensen)
  const spelers = [...ids.map((x, i) => ({ zetel: i + 1, naam: 'n' + i, id: groep ? x : undefined })), ...Array.from({ length: computers }, (_, i) => ({ zetel: mensen + i + 1, naam: 'c', computer: true }))]
  const stempels = ids.map(x => st(x)), lui = ids.map(() => ({})), lijn = []; let host = null, rij = Promise.resolve()
  const kanaal = i => ({ ...(groep ? { prive: true } : {}), on(_, f, fn) { lui[i][f.event] = fn; return this },
    send(m) {
      const stand = host?.staat(), b = JSON.parse(JSON.stringify(m)); if (!groep) assert.equal(b.prive, undefined)
      rij = rij.then(async () => {
        const pak = groep ? await stempels[i].pakIn({ ev: b.event, p: b.payload }, ids, b.prive && Object.fromEntries(Object.entries(b.prive).map(([z, x]) => [ids[z - 1], x]))) : b
        lijn.push({ tekst: groep ? pak.b : JSON.stringify(pak), stand, ev: b.event, p: b.payload })
        for (let k = 0; k < ids.length; k++) if (k !== i) { const o = groep ? await stempels[k].pakUit(pak) : { ev: b.event, p: b.payload }; if (o) lui[k][o.ev]?.({ payload: o.p, ...(groep ? { van: o.van, prive: o.geheim } : {}) }) }
      })
      return Promise.resolve('ok')
    } })
  const regels = { aanZet: s => (s && s.fase === 'spel' ? s.aanZet : 0), doeStap: P.doeStap, computerStap: (s, z, n) => P.computerStap(s, z, n, rng), geldigeStand: P.geldigeStand, geheim: P.geheim, volgendeRonde: s => P.volgendeRonde(s, rng) }
  const spel = ids.map((_, i) => maakGroepSpel({ kanaal: kanaal(i), zetel: i + 1, spelers, regels, beurtMs: 1e6, rondePauze: 2, denkMs: () => 1, onStand: (_, s) => { if (i) gezien[i].push(s) } })), gezien = ids.map(() => [])
  host = spel[0]; host.start(nieuw(spelers.length, rng))
  for (let t = 0; t < max && !host.staat().klaar; t++) { for (const x of spel) { const s = x.staat(); if (s && regels.aanZet(s) === x.zetel) x.doe(P.computerStap(s, x.zetel, 'normaal', rng)) } await wacht(2); await rij }
  await wacht(20); await rij
  const hs = host.staat(); for (const x of spel) x.stop(); await rij
  // 1. wat er over de lijn ging: geen kaart die dicht hoort te zijn
  let standen = 0, vorige = []   // openbaar: wat nu of net op tafel lag, en handen die open liggen
  for (const m of lijn) if (m.ev === 'stand' || m.ev === 'opnieuw') {
    standen++; const s = m.p.staat, mag = new Set([...tafel(s), ...vorige]); vorige = tafel(s)
    for (const z of P.zetels(s)) if (open(s, z)) s.handen[z].forEach(k => mag.add(k)); else assert.ok(s.handen[z].every(k => k === D), naam + ': hand van ' + z + ' dicht')
    assert.ok(s.stapel.every(k => k === D) && (s.verbrand || []).every(k => k === D), naam + ': stapel dicht')
    const eigen = groep ? [] : (m.p.eigen || []), leesbaar = [...m.tekst.replace(/\\"/g, '"').matchAll(KAART)].map(x => x[1]).filter(k => !mag.has(k) && !eigen.includes(k)); assert.deepEqual(leesbaar, [], naam + ': leesbaar over de lijn')
  }
  // 2. wat de gasten zien: hun eigen kaarten, en van een ander alleen wat open ligt; en ze zien hetzelfde einde
  let echt = 0
  for (let i = 1; i < ids.length; i++) {
    for (const s of gezien[i]) for (const z of P.zetels(s)) { if (z === i + 1) { assert.ok(!s.handen[z].includes(D)); echt += s.handen[z].length } else if (!open(s, z)) assert.ok(s.handen[z].every(k => k === D), naam + ': gast ziet niets van ' + z) }
    assert.deepEqual(P.geheim.verberg(gezien[i].at(-1)), P.geheim.verberg(hs), naam + ': iedereen op het einde gelijk'); assert.deepEqual(gezien[i].at(-1).handen[i + 1], hs.handen[i + 1])
  }
  assert.ok(standen > 5 && echt > 5, naam + ': er is echt gespeeld (' + standen + ')'); return { standen, klaar: hs.klaar }
}
for (const naam of Object.keys(SPELLEN)) for (const [m, c, o] of [[3, 1], [3, 0], [2, 2], [2, 0, { groep: false }]]) {
  const u = await speel(naam, m, c, o); assert.ok(u.klaar || u.standen > 60, naam + ' ' + m + '+' + c + ': ' + JSON.stringify(u)); console.log('  ', naam, m + ' mensen + ' + c + (o ? " (met z'n tweeën in de chat)" : ' (groep)'), u.standen, 'standen')
}

// ── Pas bij de uitslag open: en bij Poker alleen wie meedoet ──
{ let s = PK.nieuwSpel({ spelers: 3, rng: reeks(5) }); s = PK.fold(s, s.aanZet); const weg = PK.zetels(s).find(z => s.gepast[z])
  while (s.fase === 'spel') s = PK.doeStap(s, s.aanZet, PK.magChecken(s, s.aanZet) ? { soort: 'check' } : { soort: 'call' })
  const v = PK.geheim.verberg(s); assert.ok(s.uitslag.getoond); assert.deepEqual(v.handen[weg], [D, D], 'wie paste laat niets zien'); for (const z of PK.zetels(s)) if (z !== weg) assert.deepEqual(v.handen[z], s.handen[z])
  let t = PK.nieuwSpel({ spelers: 2, rng: reeks(8) }); t = PK.fold(t, t.aanZet); assert.equal(t.fase, 'uitslag'); assert.deepEqual(Object.values(PK.geheim.verberg(t).handen).flat(), [D, D, D, D], 'gewonnen omdat de ander paste: niemand laat iets zien') }
// ── In je eigen hand kan geen dichte kaart zitten (dan kwam jouw deel niet aan) ──
for (const [naam, { P, nieuw }] of Object.entries(SPELLEN)) { let s = nieuw(3, reeks(3)); const v = P.geheim.verberg(s); assert.ok(P.geldigeStand(s) && P.geldigeStand(s, 2), naam + ': een stand van een oude versie kan nog'); assert.ok(P.geldigeStand(v)); assert.ok(!P.geldigeStand(v, 2), naam); assert.ok(P.geldigeStand(P.geheim.met(v, 2, s.handen[2]), 2)); assert.ok(!P.geldigeStand(P.geheim.met(v, 2, s.handen[2].map(() => 'hA')), 2), naam + ': twee keer dezelfde kaart') }

// ── Een oude versie van Stekky: de gastheer hoort het één keer; een kanaal dat niets geheims kan sturen, stuurt niets ──
{ const h = {}, uit = [], oud = [], kan = { on(_, f, fn) { h[f.event] = fn; return kan }, send(m) { uit.push(m) } }, fout = console.error; let gemeld = 0; console.error = () => gemeld++
  const regels = { aanZet: s => s.aanZet, doeStap: P31.doeStap, computerStap: P31.computerStap, geldigeStand: P31.geldigeStand, geheim: P31.geheim }
  const drie = maakGroepSpel({ kanaal: kan, zetel: 1, spelers: [1, 2, 3].map(z => ({ zetel: z, naam: 'n' + z, id: id(z) })), regels, beurtMs: 1e6, onOudeVersie: z => oud.push(z) })
  drie.start(P31.nieuwSpel({ spelers: 3, rng: reeks(3), begint: 2 })); console.error = fout; assert.equal(gemeld, 1); assert.equal(uit[0].payload.eigen, undefined); assert.ok(!('prive' in uit[0]))
  h['vraag-stand']({ payload: { spelId: -1, nr: 0, v: 3 }, van: B }); assert.deepEqual(oud, []); for (let i = 0; i < 3; i++) h['vraag-stand']({ payload: { spelId: -1, nr: 0 }, van: C }); assert.deepEqual(oud, [3]); drie.stop() }

// ── Elk spel dat groepspel.js gebruikt, zegt wat geheim is ──
const map = new URL('../../', import.meta.url), met = readdirSync(map).filter(f => /-ui\.js$/.test(f) && /maakGroepSpel\(/.test(readFileSync(new URL(f, map), 'utf8')))
assert.ok(met.length >= 3); for (const f of met) assert.match(readFileSync(new URL(f, map), 'utf8'), /geheim: P\.geheim/, f + ': geef regels.geheim mee (geheimeHanden in kaarten-motor.js), anders gaan alle kaarten naar iedereen')
console.log('test-geheime-kaarten: goed')
process.exit(0)
