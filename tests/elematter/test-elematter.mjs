// Elematter (24 dec 2026): de regels in elematter.js (torens, vijanden, kogels, golven, scherven, punten). Ook: is het
// spel te winnen? Een eenvoudige computerspeler haalt alle 20 golven.
import assert from 'node:assert/strict'
import * as E from '../../elematter.js'

const maakRng = z => () => ((z = (z * 16807) % 2147483647) / 2147483647)
const nieuw = () => E.nieuwSpel(maakRng(7))
// tik tot iets waar is (of het maximum)
function tot(s, klaar, max = 20000) { for (let i = 0; i < max && !klaar(); i++) E.stap(s); return klaar() }

// 1. Het veld, het pad en de golven
assert.equal(E.KOLOMMEN * E.VAK, 800); assert.equal(E.RIJEN * E.VAK, 600)
assert.equal(E.GOLVEN.length, 20)
assert.ok(E.isPad(0, 2) && E.isPad(8, 2) && E.isPad(6, 14), 'begin en eind van het pad')
assert.ok(!E.isPad(0, 0) && !E.isPad(19, 0), 'een hoek is geen pad')
assert.ok(E.PADVAKKEN.size > 100 && E.PADVAKKEN.size < 160)
for (let g = 0; g < 20; g++) assert.equal(E.telGolf(g).baas, g % 5 === 4 ? 1 : 0, 'golf ' + (g + 1) + ': een baas na elke 5')
assert.equal(E.telGolf(14).a, 8, 'golf 15 heeft zijn luchtbaas echt (in het origineel ontbrak hij)')
assert.deepEqual(E.telGolf(0), { e: 11, w: 0, a: 0, f: 0, baas: 0 })

// 2. Bouwen: niet op het pad, niet dubbel, niet te duur
{
  const s = nieuw()
  assert.equal(s.scherven, 500); assert.equal(s.levens, 13)
  assert.equal(E.bouw(s, 0, 2, 'e'), null, 'niet op het pad')
  assert.equal(E.bouw(s, 0, 0, 'x'), null, 'geen element')
  const t = E.bouw(s, 0, 0, 'e')
  assert.ok(t); assert.equal(s.scherven, 300); assert.equal(t.cx, 20); assert.equal(t.rng, 75)
  assert.equal(E.bouw(s, 0, 0, 'f'), null, 'er staat al een toren')
  assert.ok(E.bouw(s, 1, 0, 'w')); assert.equal(s.scherven, 0)
  assert.equal(E.bouw(s, 2, 0, 'a'), null, 'te duur')
  assert.equal(E.torenOp(s, 1, 0).soort, 'w')
}

// 3. Upgraden (2 keer) en verkopen (75% terug, naar boven afgerond)
{
  const s = nieuw(); s.scherven = 2000
  const t = E.bouw(s, 0, 0, 'f')
  assert.ok(E.upgrade(s, t)); assert.equal(t.level, 1); assert.equal(t.dmg, 33); assert.equal(t.besteed, 250 + 313)
  assert.ok(E.upgrade(s, t)); assert.equal(t.level, 2); assert.equal(t.dmg, 55)
  assert.equal(E.upgrade(s, t), false, 'level 3 is het hoogste'); assert.equal(E.kanUpgraden(s, t), false)
  const voor = s.scherven, terug = E.verkoop(s, t)
  assert.equal(terug, Math.ceil((250 + 313 + 391) * 0.75)); assert.equal(s.scherven, voor + terug)
  assert.equal(s.torens.length, 0); assert.ok(E.magBouwen(s, 0, 0))
  s.scherven = 100; const t2 = E.bouw(s, 0, 1, 'e'); assert.equal(t2, null)
}

// 4. Starten, golf 1, en een vijand die het eind haalt kost een leven
{
  const s = nieuw()
  E.stap(s); assert.equal(s.tik, 0, 'voor ▶ gebeurt er niets')
  assert.equal(E.startStop(s), true); assert.equal(s.golf, 1); assert.ok(s.begonnen)
  assert.ok(tot(s, () => s.vijanden.length > 0), 'de eerste vijand komt')
  const v = s.vijanden[0]
  assert.equal(v.soort, 'e'); assert.equal(v.hp, 70); assert.equal(v.waarde, 30)
  assert.ok(tot(s, () => s.levens < 13, 40000), 'zonder torens haalt een vijand het eind')
  assert.equal(E.startStop(s), false, 'pauze'); const tik = s.tik; E.stap(s); assert.equal(s.tik, tik, 'in de pauze staat alles stil')
  E.startStop(s)
  assert.ok(tot(s, () => s.verloren, 400000), 'zonder torens ben je alles kwijt')
  assert.equal(s.levens, 0); assert.equal(s.bezig, false)
  assert.equal(E.bouw(s, 0, 0, 'e'), null, 'na afloop kan je niets meer')
  assert.ok(E.gebeurtenissen(s).some(g => g.soort === 'verloren'))
}

// 5. Schieten: sterk element 50% meer, water maakt trager, een verslagen vijand geeft scherven
{
  const s = nieuw(); s.scherven = 5000
  E.bouw(s, 2, 1, 'f')   // naast het begin van het pad
  E.startStop(s)
  assert.ok(tot(s, () => s.kogels.length > 0), 'de toren schiet')
  const k = s.kogels[0]
  assert.equal(k.sterk, 'e'); assert.equal(k.dmg, 20)
  const doel = s.vijanden.find(v => v.id === k.doel)
  assert.ok(tot(s, () => doel.hp < 70))
  assert.equal(doel.hp, 70 - 30, 'vuur tegen aarde: 20 × 1,5')
  const scherven = s.scherven
  assert.ok(tot(s, () => !s.vijanden.includes(doel)))
  assert.ok(s.scherven >= scherven + 30, 'een verslagen vijand geeft scherven')
  const g = E.gebeurtenissen(s)
  assert.ok(g.some(x => x.soort === 'dood' && x.element === 'e' && x.waarde === 30))
  assert.ok(g.some(x => x.soort === 'schiet' && x.element === 'f'))
}
{
  const s = nieuw(); s.scherven = 5000
  E.bouw(s, 2, 1, 'w'); E.startStop(s)
  assert.ok(tot(s, () => s.vijanden.some(v => v.traag > 0)), 'water maakt een vijand trager')
  const v = s.vijanden.find(v => v.traag > 0), x = v.x + v.y; E.stap(s)
  assert.ok(Math.abs(v.x + v.y - x) <= v.snelheid * 0.5 + 1e-9, 'trage vijand: halve snelheid')
}

// 6. "Volgende golf nu": bonus, en de golf komt meteen; de bonus wordt langzaam minder
{
  const s = nieuw(); E.startStop(s)
  assert.equal(Math.ceil(s.vroegBonus), 60)
  for (let i = 0; i < 300; i++) E.stap(s)
  assert.ok(s.vroegBonus < 60 && s.vroegBonus > 50)
  const voor = s.scherven, bonus = E.stuurVroeg(s)
  assert.ok(bonus > 50); assert.equal(s.scherven, voor + bonus); assert.equal(s.golf, 2); assert.equal(s.actief.length, 2)
  E.startStop(s); assert.equal(E.stuurVroeg(s), 0, 'in de pauze niet')
}

// 7. Punten: 100 per gehaalde golf; winnen geeft levens × 100 + scherven erbij
{
  const s = nieuw()
  assert.equal(E.punten(s), 0)
  s.golf = 6; s.actief = [{ n: 5, vijanden: [{}] }]; s.vijanden = []
  assert.equal(E.golvenKlaar(s), 5); assert.equal(E.punten(s), 500)
  s.gewonnen = true; s.levens = 10; s.scherven = 432.6
  assert.equal(E.punten(s), 2000 + 1000 + 432)
}

// 8. Te winnen: de computerspeler haalt alle 20 golven
{
  const s = E.nieuwSpel(maakRng(11)); E.startStop(s)
  for (let t = 0; t < 400000 && !s.gewonnen && !s.verloren; t++) { if (t % 30 === 0) E.botZet(s); E.stap(s) }
  assert.ok(s.gewonnen, 'de computerspeler wint (golf ' + s.golf + ', levens ' + s.levens + ')')
  assert.equal(E.golvenKlaar(s), 20); assert.ok(s.levens > 0)
  assert.ok(E.punten(s) > 2000)
}

console.log('OK test-elematter')
