// De nieuwe stenen van de platformmotor (18 dec 2026, Marcel): bewegende platforms (m, M), wegvallend platform (w),
// ladder (H), trampoline (T), superster (p), extra leven (h) en checkpoint (C). Sprongbot gebruikt ze niet.
import assert from 'node:assert/strict'
import { leesLevel, maakWereld, stap, uitTeSpelen, NATUUR, EXTRA } from '../../platformmotor.js'
import * as S from '../../sjabloon-platform.js'

const rij = (s, b = 24) => s.padEnd(b, '.')
const level = rijen => leesLevel(rijen.map(r => rij(r)))
function speel(w, sec, inv = {}) { const ev = []; for (let t = 0; t < sec; t += 1 / 60) { stap(w, 1 / 60, typeof inv === 'function' ? inv(t) : inv); ev.push(...w.gebeurt); if (w.dood || w.klaar) break } return ev }
const vloer = '#'.repeat(24)

// ── bewegend platform heen en weer (m): je staat erop en gaat mee; het keert om bij een muur ──
{
  const lv = level(['#......................#', '#......................#', '#......................#', '#.S.......mmm..........#', '#.........#############', vloer])
  assert.equal(lv.platforms.length, 1); assert.deepEqual(lv.platforms[0], { x: 10, y: 3, b: 3, as: 'x' })
  const w = maakWereld(lv)
  w.speler.x = 11.5; w.speler.y = 2.5; w.speler.opGrond = false
  speel(w, 0.4)
  assert.ok(w.speler.opGrond && w.speler.plat === w.platforms[0], 'je landt op het bewegende platform')
  const x0 = w.speler.x, p0 = w.platforms[0].x
  speel(w, 1)
  assert.ok(w.platforms[0].x > p0 + 1.5, 'het platform beweegt naar rechts'); assert.ok(w.speler.x > x0 + 1.5, 'en jij gaat mee')
  speel(w, 6)
  assert.ok(w.platforms.every(p => p.x + p.b <= 23 + 1e-6), 'het keert om bij de muur')
  console.log('Platformstenen: bewegend platform heen en weer goed')
}
// ── op en neer (M) ──
{
  const lv = level(['#......................#', '#......................#', '#......................#', '#......................#', '#......................#', '#.S......MM...........D#', vloer])
  const w = maakWereld(lv)
  w.speler.x = 10; w.speler.y = 4.9; w.speler.opGrond = false
  speel(w, 0.3)
  assert.equal(w.speler.plat, w.platforms[0])
  const y0 = w.speler.y
  speel(w, 1)
  assert.ok(w.speler.y < y0 - 1, 'het platform gaat omhoog en jij gaat mee (' + y0 + ' -> ' + w.speler.y + ')')
  speel(w, 4)
  assert.ok(w.platforms[0].y >= 0.5, 'het keert om bij het plafond')
  console.log('Platformstenen: bewegend platform op en neer goed')
}
// ── wegvallend platform (w): even erop = weg; later terug ──
{
  const lv = level(['#......................#', '#......................#', '#......................#', '#.S.......www..........#', '#......................#', '#......................#'])
  const w = maakWereld(lv)
  w.speler.x = 11.5; w.speler.y = 2.9; w.speler.opGrond = false
  let ev = speel(w, 0.3)
  assert.ok(w.speler.opGrond, 'je staat erop'); assert.ok(!ev.includes('valt'))
  ev = speel(w, 0.5)
  assert.ok(ev.includes('valt'), 'na een halve seconde valt het weg'); assert.ok(w.weg.size > 0)
  ev = speel(w, 2)
  assert.ok(w.dood, 'en jij valt naar beneden')
  const w2 = maakWereld(level(['#......................#', '#......................#', '#......................#', '#.S.......www..........#', vloer])); w2.weg.add('10,3'); w2.wankel.set('10,3', { tx: 10, ty: 3, t: 0, weg: true })
  speel(w2, EXTRA.wankelTerug + 0.2)
  assert.ok(!w2.weg.has('10,3'), 'na 3 seconden is het terug')
  console.log('Platformstenen: wegvallend platform goed')
}
// ── ladder (H): klimmen, bovenop staan, eraf springen; en de zoeker kan klimmen ──
{
  const muur = ['#......................#', '#..............D.......#', '#.........H#############', '#.........H............#', '#.........H............#', '#.........H............#', '#.........H............#', '#.S.......H............#', vloer]
  const lv = level(muur)
  const w = maakWereld(lv)
  w.speler.x = 10.5
  const ev = speel(w, 3, { omhoog: true, spring: true })   // pijltje omhoog (geeft ook "springen") bij een ladder = klimmen
  assert.ok(ev.includes('klim'), 'omhoog bij een ladder = klimmen')
  assert.ok(w.speler.y <= 2.01 && w.speler.opGrond, 'bovenop de ladder staan (y=' + w.speler.y + ')')
  speel(w, 0.5, { omlaag: true })
  assert.ok(w.speler.klimt && w.speler.y > 2.3, 'omlaag = weer naar beneden klimmen')
  speel(w, 0.1, {}); const y1 = w.speler.y
  speel(w, 0.5, {}); assert.ok(Math.abs(w.speler.y - y1) < 0.01, 'loslaten = blijven hangen')
  speel(w, 0.1, { spring: true })
  assert.ok(!w.speler.klimt, 'springen = eraf')
  assert.equal(uitTeSpelen(lv, { max: 4e5 }), true, 'de deur boven is te halen via de ladder')
  assert.equal(uitTeSpelen(level(muur.map(r => r.replace(/H/g, '.'))), { max: 4e5 }), false, 'zonder ladder niet')
  console.log('Platformstenen: ladder goed')
}
// ── trampoline (T): heel hoog opveren; de zoeker gebruikt hem ook ──
{
  const hoog = ['#......................#', '#..............D.......#', '#.........#############', '#......................#', '#......................#', '#......................#', '#......................#', '#.S.....T..............#', vloer]
  const lv = level(hoog)
  const w = maakWereld(lv)
  w.speler.x = 8.5; w.speler.y = 5; w.speler.opGrond = false
  const ev = speel(w, 0.35)
  assert.ok(ev.includes('veer'), 'erop vallen = opveren')
  let minY = 99; speel(w, 1.2, () => { minY = Math.min(minY, w.speler.y); return {} })
  assert.ok(7 - minY > 4, 'veel hoger dan een gewone sprong (' + (7 - minY).toFixed(1) + ' tegels)')
  assert.equal(uitTeSpelen(lv, { max: 4e5 }), true, 'de hoge deur is te halen met de trampoline')
  assert.equal(uitTeSpelen(level(hoog.map(r => r.replace('T', '.'))), { max: 4e5 }), false, 'zonder trampoline niet')
  console.log('Platformstenen: trampoline goed')
}
// ── superster (p) en extra leven (h) ──
{
  const lv = level(['#......................#', '#......................#', '#.S..p....h...........D#', vloer])
  const w = maakWereld(lv)
  const ev = speel(w, 2.5, { rechts: true })
  assert.ok(ev.includes('ster') && ev.includes('hart'), 'ster en hart gepakt: ' + [...new Set(ev)].join(','))
  assert.ok(w.speler.ster > 0, 'de ster werkt nog even'); assert.ok(Math.abs(w.speler.vx) > NATUUR.loop + 0.5, 'met de ster loop je sneller')
  const spel = S.nieuwSpel({ eigen: { naam: 'Proef', kaart: lv.rijen.map(r => r.join('')).map((r, i) => i === 2 ? '#.S..p....h...........D#' : r) } })
  spel.levens = 2
  for (let i = 0; i < 200 && !spel.gebeurt.includes('hart'); i++) S.stap(spel, 1 / 60, { rechts: true })
  assert.equal(spel.levens, 3, 'het sjabloon geeft er een leven bij')
  spel.levens = S.MAX_LEVENS; spel.w.items.forEach(i => { i.weg = false }); spel.w.speler.x = 9; spel.w.speler.vx = 0
  for (let i = 0; i < 120; i++) S.stap(spel, 1 / 60, { rechts: true })
  assert.equal(spel.levens, S.MAX_LEVENS, 'hoogstens ' + S.MAX_LEVENS + ' levens')
  console.log('Platformstenen: superster en extra leven goed')
}
// ── checkpoint (C): na een val begin je daar ──
{
  const kaart = ['#......................#', '#......................#', '#.S......C.....^......D#', vloer].map(r => rij(r))
  const lv = leesLevel(kaart)
  assert.deepEqual(lv.checkpoints, [{ x: 9.5, y: 3 }])
  const w = maakWereld(lv)
  const ev = speel(w, 1.6, { rechts: true })
  assert.ok(ev.includes('checkpoint') && w.checkpoint === lv.checkpoints[0], 'langs de vlag = checkpoint')
  const w2 = maakWereld(lv, { start: { x: 9.5, y: 3 } })
  assert.equal(w2.speler.x, 9.5); assert.equal(w2.checkpoint, w2.lv.checkpoints[0], 'na een val begin je bij de vlag (en die telt al)')
  assert.ok(!speel(w2, 0.2).includes('checkpoint'))
  const spel = S.nieuwSpel({ eigen: { naam: 'CP', kaart } })
  for (let i = 0; i < 600 && spel.fase === 'speel'; i++) S.stap(spel, 1 / 60, { rechts: true })   // langs de vlag, dan de stekels in
  assert.equal(spel.fase, 'af'); assert.deepEqual(spel.checkpoint, { x: 9.5, y: 3 })
  for (let i = 0; i < 90; i++) S.stap(spel, 1 / 60, {})
  assert.equal(spel.fase, 'speel'); assert.equal(spel.w.speler.x, 9.5, 'het sjabloon zet je terug bij de vlag')
  console.log('Platformstenen: checkpoint goed')
}
// ── zonder nieuwe stenen: alles zoals het was (Sprongbot) ──
{
  const lv = level(['#......................#', '#......................#', '#.S..o.......x........D#', vloer])
  const w = maakWereld(lv)
  assert.deepEqual([w.platforms.length, w.items.length, w.lv.checkpoints.length, w.wankel.size], [0, 0, 0, 0])
  console.log('Platformstenen: een gewoon level heeft niets nieuws goed')
}

// ── de vinger: vasthouden en omhoog of omlaag schuiven = klimmen ──
{
  const { maakVingers, LADDER } = await import('../../platformvinger.js')
  let klok = 0; const v = maakVingers({ nu: () => klok })
  v.neer(1, 100, 300); klok = 400; v.beweeg(1, 102, 300 - LADDER - 4)
  assert.equal(v.invoer().omhoog, true, 'omhoog schuiven = omhoog'); assert.equal(v.invoer().omhoog, true, 'zolang je vasthoudt')
  v.beweeg(1, 102, 300 + LADDER + 4); const i = v.invoer(); assert.ok(i.omlaag && !i.omhoog, 'omlaag schuiven = omlaag')
  v.op(1); assert.ok(!v.invoer().omlaag, 'loslaten = stoppen')
  v.neer(2, 100, 300, { bouwen: true }); v.beweeg(2, 100, 200, { bouwen: true }); assert.ok(!v.invoer().omhoog, 'niet in de bouwstand'); v.op(2, { bouwen: true })
  console.log('Platformstenen: ladder met je vinger goed')
}
// ── de levels: de nieuwe tekens mogen in een platformpakket, en in de bouwer van het sjabloon ──
{
  globalThis.window ||= {}
  const L = await import('../../levelbewerk.js')
  const kaart = L.leegLevel(20, 10).map((r, y) => y === 5 ? r.slice(0, 4) + 'mmMwHTphC' + r.slice(13) : r)
  assert.deepEqual(L.controleer(kaart, { tekens: L.ALLE_TEKENS }), [])
  assert.ok(L.controleer(kaart).some(f => /Onbekende tegel/.test(f)), 'Sprongbot (de gewone tekens) kent ze niet')
  const E = await import('../../leveleditor.js')
  assert.deepEqual(E.PALET_EXTRA.map(x => x.teken).sort(), [...L.TEKENS_EXTRA].sort(), 'elke nieuwe steen staat op de paarse balk')
  assert.deepEqual(E.PALET_EXTRA.map(x => E.groepenVan(x)[0]), ['platforms', 'platforms', 'platforms', 'objecten', 'objecten', 'objecten', 'objecten', 'doel'], 'platforms een eigen plek, de ladder bij de objecten')
  console.log('Platformstenen: tekens, paarse balk en groepen goed')
}
