// De bouwstenen voor platformspellen (15 dec 2026, BLAUWDRUK-PLATFORM.md): zaadje.js, schermstand.js,
// platformvinger.js (beide soorten), platformsamen.js, platformatlas.js en uitTeSpelen in platformmotor.js.
import assert from 'node:assert/strict'
import { seedUit, rng, kies } from '../../zaadje.js'
import { STANDEN, draaiVoor, inVeld } from '../../schermstand.js'
import { maakVingers, SCHUIF, VEEG_OMLAAG } from '../../platformvinger.js'
import { maakGeest, spelerStand, leesSpelerStand } from '../../platformsamen.js'
import { maakAtlas, maakAchtergrond } from '../../platformatlas.js'
import * as M from '../../platformmotor.js'
import * as L8 from '../../levelbewerk.js'

// 1. zaadje: hetzelfde zaadje = dezelfde reeks; precies dezelfde getallen als Runner & Gunner altijd gaf
{
  assert.equal(seedUit('spel-abc'), seedUit('spel-abc')); assert.notEqual(seedUit('spel-abc'), seedUit('spel-abd'))
  assert.equal(seedUit(''), 0x811c9dc5 | 0)
  // de oude rekensom van Runner & Gunner (v148), letterlijk
  function oudRng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  for (const z of [0, 1, 77, -5, seedUit('kanaal-xyz'), 0x5bd1e995]) {
    const a = rng(z), b = oudRng(z)
    for (let i = 0; i < 50; i++) { const x = a(); assert.equal(x, b()); assert.ok(x >= 0 && x < 1) }
  }
  const r = rng(3); const k = new Set(); for (let i = 0; i < 200; i++) k.add(kies(r, ['a', 'b', 'c'])); assert.equal(k.size, 3)
}
// 2. schermstand
{
  assert.deepEqual(STANDEN, ['vanzelf', 'liggend', 'rechtop'])
  assert.equal(draaiVoor('vanzelf', 390, 844), 0); assert.equal(draaiVoor('liggend', 390, 844), 90); assert.equal(draaiVoor('liggend', 844, 390), 0)
  assert.equal(draaiVoor('rechtop', 844, 390), -90); assert.equal(draaiVoor('rechtop', 390, 844), 0)
  const r = { left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 }
  assert.deepEqual(inVeld({ clientX: 10, clientY: 20 }, r, 0), { x: 10, y: 20, b: 390 })
  assert.deepEqual(inVeld({ clientX: 10, clientY: 20 }, r, 90), { x: 20, y: 380, b: 844 })
  assert.deepEqual(inVeld({ clientX: 10, clientY: 20 }, r, -90), { x: 824, y: 10, b: 844 })
}
// 3. platformvinger, soort 'helften' (Runner & Gunner): links vasthouden = springen, rechts = actie, links omlaag = glijden
{
  let klok = 0
  const v = maakVingers({ soort: 'helften', nu: () => klok, breed: () => 400 })
  v.neer(1, 100, 300)
  assert.deepEqual(v.invoer(), { links: false, rechts: false, spring: true, actie: false, glij: false })
  assert.equal(v.invoer().spring, true, 'zolang je vasthoudt')
  v.op(1); assert.equal(v.invoer().spring, false)
  v.neer(2, 300, 300); assert.equal(v.invoer().actie, true); assert.equal(v.invoer().actie, false, 'actie één keer'); v.op(2)
  v.neer(3, 100, 300); v.invoer(); klok = 100; v.beweeg(3, 100, 300 + VEEG_OMLAAG + 5)
  const g = v.invoer(); assert.equal(g.glij, true); assert.equal(v.invoer().glij, false); v.op(3)
  // te langzaam omlaag is geen glijden
  klok = 1000; v.neer(4, 100, 300); klok = 1600; v.beweeg(4, 100, 400); assert.equal(v.invoer().glij, false)
  // soort 'schuif' blijft zoals Sprongbot het kent
  const s = maakVingers({ nu: () => klok }); s.neer(1, 100, 300); s.beweeg(1, 100 + SCHUIF + 3, 300)
  assert.equal(s.invoer().rechts, true)
}
// 4. platformsamen: de geest schuift vloeiend en springt bij een groot verschil; berichten nakijken
{
  const g = maakGeest()
  assert.equal(g.plek(), null)
  g.zet({ x: 5, y: 10, vx: 0, kijk: 1 }); assert.deepEqual([g.plek().x, g.plek().y], [5, 10])
  g.zet({ x: 6, y: 10, vx: 0 }); g.stap(1 / 60); const x1 = g.plek().x
  assert.ok(x1 > 5 && x1 < 6, 'schuift vloeiend: ' + x1)
  for (let i = 0; i < 60; i++) g.stap(1 / 60); assert.ok(Math.abs(g.plek().x - 6) < 0.01, 'komt aan')
  g.zet({ x: 20, y: 3, vx: 0 }); assert.equal(g.plek().x, 20, 'groot verschil: meteen')
  assert.ok(g.plek().t > 0.9, 'houdt de tijd bij (voor de loopbeweging)')
  g.wis(); assert.equal(g.plek(), null)
  const st = spelerStand({ x: 3.14159, y: 7, vx: -2.222, vy: 0, kijk: -1, opGrond: true }, { lv: 2 })
  assert.deepEqual(st, { x: 3.14, y: 7, vx: -2.22, vy: 0, k: -1, g: 1, lv: 2 })
  assert.deepEqual(leesSpelerStand(st, { b: 40, h: 14 }), { x: 3.14, y: 7, vx: -2.22, vy: 0, kijk: -1, opGrond: true })
  for (const raar of [null, 5, { x: 'a', y: 1 }, { x: 1e9, y: 1 }, { x: 1, y: NaN }]) assert.equal(leesSpelerStand(raar, { b: 40, h: 14 }), null)
}
// 5. platformatlas (met een nagemaakt plaatje en doek)
{
  const getekend = []
  globalThis.Image = class { constructor() { this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0 } }
  const ctx = { drawImage: (...a) => getekend.push(a), save() {}, restore() {}, translate() {}, scale() {}, fillRect() {}, set fillStyle(v) {} }
  const a = maakAtlas({ bron: 'x.webp', plekken: { muur: [1, 0, 1, 1], deur: [3, 0, 1, 2] }, vak: 64 })
  assert.equal(a.klaar(), false); assert.equal(a.teken(ctx, 'muur', 0, 0, 32, 32), false, 'nog niet geladen: zelf tekenen')
  a.img.complete = true; a.img.naturalWidth = 256
  assert.equal(a.teken(ctx, 'muur', 5, 6, 32, 32), true); assert.deepEqual(getekend.pop(), [a.img, 64, 0, 64, 64, 5, 6, 32, 32])
  assert.equal(a.teken(ctx, 'deur', 0, 0, 32, 64), true); assert.deepEqual(getekend.pop().slice(1, 5), [192, 0, 64, 128])
  assert.equal(a.teken(ctx, 'bestaatniet', 0, 0, 1, 1), false); assert.equal(a.heeft('deur'), true)
  const ag = maakAchtergrond('a.webp'); ag.img.complete = true; ag.img.naturalWidth = 200; ag.img.naturalHeight = 100
  getekend.length = 0; assert.equal(ag.teken(ctx, 500, 100, 50), true)
  assert.deepEqual(getekend.map(d => d[1]), [-50, 150, 350], 'herhaald in de breedte, opgeschoven')
}
// 6. uitTeSpelen: een level met een te brede put niet, met een plank ertussen wel
{
  // een put tot onder uit het level (vallen = af)
  const vloer = n => '#####' + '.'.repeat(n) + '#'.repeat(19 - n)
  const put = n => M.leesLevel(['#'.repeat(24), ...Array(4).fill('#' + '.'.repeat(22) + '#'), '#S' + '.'.repeat(19) + 'D#', vloer(n), vloer(n)])
  assert.equal(M.uitTeSpelen(put(3)), true, 'een put van 3 spring je over')
  assert.equal(M.uitTeSpelen(put(14)), false, 'een put van 14 niet (ook niet met dubbel springen)')
  assert.equal(M.uitTeSpelen(put(8), { dubbel: false }), false, 'zonder dubbel springen een put van 8 niet')
  assert.equal(M.uitTeSpelen({ ...put(3), deur: null }), false, 'zonder deur niet')
  // 18 dec 2026: uitTeSpelenLos (in stukjes, voor trage telefoons) geeft hetzelfde antwoord, en stopt als het niet meer hoeft
  assert.equal(await M.uitTeSpelenLos(put(3)), true, 'in stukjes: een put van 3 wel')
  assert.equal(await M.uitTeSpelenLos(put(14)), false, 'in stukjes: een put van 14 niet')
  assert.equal(await M.uitTeSpelenLos({ ...put(3), deur: null }), false, 'in stukjes: zonder deur niet')
  assert.equal(await M.uitTeSpelenLos(put(3), { stop: () => true }), false, 'gestopt: geen antwoord meer nodig')
  // een groot level: het scherm krijgt tussendoor weer ruimte (er komt een setTimeout tussen)
  const groot = M.leesLevel(Array.from({ length: 40 }, (_, y) => y === 39 ? '#'.repeat(200) : (y === 38 ? '#S' + '.'.repeat(193) + '#.D.' : '#' + '.'.repeat(195) + '#...')))
  let tussendoor = 0; const klok = setInterval(() => tussendoor++, 0)
  assert.equal(await M.uitTeSpelenLos(groot, { max: 4e5 }), false, 'groot level achter een muur: niet te halen')
  clearInterval(klok)
  assert.ok(tussendoor > 0, 'tussendoor kreeg het scherm weer ruimte')
}
console.log('Platform-bouwstenen: alles goed')

// 7. het sjabloon (sjabloon-platform.js): levels uit te spelen, munten, deur, levens, game over
{
  const P = await import('../../sjabloon-platform.js')
  P.LEVELS.forEach((l, i) => { assert.ok(l.naam[0] && l.naam[1], 'een naam in het Nederlands en Engels'); assert.equal(new Set(l.kaart.map(r => r.length)).size, 1, 'level ' + (i + 1) + ': alle rijen even lang'); assert.ok(M.uitTeSpelen(P.level(i)), 'level ' + (i + 1) + ' is uit te spelen') })
  let spel = P.nieuwSpel(); assert.equal(spel.levens, P.LEVENS); assert.equal(P.punten(spel), 0)
  const m = spel.w.munten[0]; Object.assign(spel.w.speler, { x: m.x, y: m.y + 0.4 }); P.stap(spel, 1 / 60)
  assert.equal(P.punten(spel), P.MUNT, 'een munt telt meteen')
  Object.assign(spel.w.speler, { x: spel.w.lv.deur.x, y: spel.w.lv.deur.y }); P.stap(spel, 1 / 60)
  assert.equal(spel.fase, 'gehaald'); assert.equal(spel.punten, P.MUNT + P.DEUR)
  P.stap(spel, P.WACHT + 0.1); assert.equal(spel.levelNr, 1); assert.equal(spel.fase, 'speel')
  for (let i = 0; i < P.LEVENS; i++) { spel.w.speler.y = spel.w.lv.h + 3; P.stap(spel, 1 / 60); P.stap(spel, P.WACHT + 0.1) }
  assert.equal(spel.fase, 'over'); assert.equal(spel.levens, 0); assert.equal(P.punten(spel), P.MUNT + P.DEUR, 'punten blijven bij game over')
  spel = P.nieuwSpel(); spel.levelNr = P.LEVELS.length - 1; spel.fase = 'gehaald'; spel.wacht = 0; P.stap(spel, 0.01)
  assert.deepEqual([spel.levelNr, spel.ronde, spel.w.tempo > 1], [0, 1, true], 'na het laatste level opnieuw, sneller')
}
console.log('Sjabloon platform: alles goed')

// 8. het sjabloon met een eigen level (🛠️ en ▶ Uitproberen in Studio, 17 dec 2026): één level, de deur = gewonnen
{
  const P = await import('../../sjabloon-platform.js')
  const kaart = L8.leegLevel(20, 10)
  const spel = P.nieuwSpel({ eigen: { naam: 'Mijn baan', kaart } })
  assert.equal(spel.w.lv.b, 20); assert.equal(spel.eigen.naam, 'Mijn baan')
  Object.assign(spel.w.speler, { x: spel.w.lv.deur.x, y: spel.w.lv.deur.y }); P.stap(spel, 1 / 60)
  assert.equal(spel.fase, 'over'); assert.equal(spel.gewonnen, true)
  const af = P.nieuwSpel({ eigen: { naam: 'x', kaart } })
  for (let i = 0; i < P.LEVENS; i++) { af.w.speler.y = 99; P.stap(af, 1 / 60); P.stap(af, P.WACHT + 0.1) }
  assert.equal(af.fase, 'over'); assert.equal(af.gewonnen, false); assert.equal(af.w.lv.b, 20, 'opnieuw in je eigen level')
  console.log('Sjabloon platform met een eigen level: alles goed')
}
