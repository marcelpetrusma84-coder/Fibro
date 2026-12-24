// Patience (Klondike, 24 dec 2026): de regels in patience.js. Delen, waar een kaart heen mag, trekken (1 of 3), de
// stapel rond (bij moeilijk maar 3 keer), ongedaan maken, tikken = de beste plek, de hint, afmaken, geen zetten meer
// en de punten.
import assert from 'node:assert/strict'
import * as P from '../../patience.js'

const maakRng = z => () => ((z = (z * 16807) % 2147483647) / 2147483647)
const open = id => ({ id, open: true }), dicht = id => ({ id, open: false })
// een leeg spel om zelf neer te leggen
function leeg(niveau = 'normaal') { const s = P.nieuwSpel(niveau, maakRng(1)); s.stapel = []; s.open = []; s.zichtbaar = 0; s.rijen = [[], [], [], [], [], [], []]; s.eind = [[], [], [], []]; return s }

// 1. Delen: 7 rijen (1 t/m 7 kaarten, de laatste open), 24 op de stapel, alle 52 kaarten één keer
{
  const s = P.nieuwSpel('normaal', maakRng(5))
  assert.deepEqual(s.rijen.map(r => r.length), [1, 2, 3, 4, 5, 6, 7])
  for (const r of s.rijen) { assert.ok(r[r.length - 1].open); assert.ok(r.slice(0, -1).every(k => !k.open)) }
  assert.equal(s.stapel.length, 24); assert.equal(s.open.length, 0)
  const alle = [...s.stapel, ...s.rijen.flat().map(k => k.id)]
  assert.equal(new Set(alle).size, 52)
  assert.equal(s.trek, 3); assert.equal(P.nieuwSpel('makkelijk').trek, 1)
  assert.equal(P.nieuwSpel('moeilijk').rondes, 3); assert.equal(P.nieuwSpel('normaal').rondes, Infinity)
  const a = P.nieuwSpel('normaal', maakRng(9)), b = P.nieuwSpel('normaal', maakRng(9))
  assert.deepEqual(a.stapel, b.stapel, 'zelfde rng: zelfde spel')
}

// 2. Waar mag een kaart heen
{
  const s = leeg()
  assert.equal(P.waarde('hA'), 1); assert.equal(P.waarde('sH'), 13); assert.equal(P.waarde('r10'), 10); assert.equal(P.waarde('kB'), 11)
  s.rijen[0] = [open('s10')]
  assert.ok(P.pastOpRij(s, 'h9', 0), 'rode 9 op zwarte 10'); assert.ok(P.pastOpRij(s, 'r9', 0))
  assert.ok(!P.pastOpRij(s, 'k9', 0), 'zwart op zwart niet'); assert.ok(!P.pastOpRij(s, 'h8', 0), 'twee lager niet')
  assert.ok(P.pastOpRij(s, 'sH', 1) && P.pastOpRij(s, 'hH', 1), 'een heer op een lege rij'); assert.ok(!P.pastOpRij(s, 'sV', 1))
  s.rijen[2] = [dicht('h10')]; assert.ok(!P.pastOpRij(s, 'k9', 2), 'niet op een dichte kaart')
  assert.ok(P.pastOpEind(s, 'rA', 0)); assert.ok(!P.pastOpEind(s, 'r2', 0))
  s.eind[0] = ['rA']; assert.ok(P.pastOpEind(s, 'r2', 0)); assert.ok(!P.pastOpEind(s, 'h2', 0), 'dezelfde kleur'); assert.ok(!P.pastOpEind(s, 'r3', 0))
}

// 3. Zetten: een rij open kaarten tegelijk, de kaart eronder draait om, punten
{
  const s = leeg()
  s.rijen[0] = [dicht('k3'), open('s10'), open('h9'), open('k8')]
  s.rijen[1] = [dicht('r5'), open('rB')]
  assert.deepEqual(P.oppakken(s, { plek: 'rij', rij: 0, index: 1 }), ['s10', 'h9', 'k8'])
  assert.deepEqual(P.oppakken(s, { plek: 'rij', rij: 0, index: 0 }), [], 'een dichte kaart pak je niet')
  const r = P.zet(s, { plek: 'rij', rij: 0, index: 1 }, { plek: 'rij', rij: 1 })
  assert.ok(r.ok); assert.equal(r.omgedraaid, 'k3')
  assert.deepEqual(s.rijen[1].map(k => k.id), ['r5', 'rB', 's10', 'h9', 'k8'])
  assert.deepEqual(s.rijen[0], [open('k3')])
  assert.equal(s.punten, 5, 'omdraaien +5'); assert.equal(s.zetten, 1)
  assert.equal(P.zet(s, { plek: 'rij', rij: 1, index: 3 }, { plek: 'rij', rij: 0 }).ok, false, 'rode 9 niet op zwarte 3')
  s.eind[1] = ['kA', 'k2']
  assert.ok(P.zet(s, { plek: 'rij', rij: 0 }, { plek: 'eind', e: 1 }).ok)
  assert.equal(s.punten, 15, 'naar een eindstapel +10'); assert.equal(s.rijen[0].length, 0)
  assert.equal(P.zet(s, { plek: 'rij', rij: 1, index: 2 }, { plek: 'eind', e: 0 }).ok, false, 'meer kaarten tegelijk niet naar een eindstapel')
  // terug van een eindstapel: -15
  s.rijen[3] = [open('r4')]
  assert.ok(P.zet(s, { plek: 'eind', e: 1 }, { plek: 'rij', rij: 3 }).ok)
  assert.equal(s.punten, 0)
}

// 4. Trekken: 3 per keer, de stapel rond (-20), moeilijk maar 3 keer
{
  const s = leeg('moeilijk')
  s.stapel = ['h2', 'h3', 'h4', 'h5', 'h6']   // de laatste is de bovenste
  assert.ok(P.trek(s).ok); assert.deepEqual(s.open, ['h6', 'h5', 'h4']); assert.equal(s.zichtbaar, 3)
  assert.deepEqual(P.oppakken(s, { plek: 'open' }), ['h4'], 'alleen de bovenste getrokken kaart')
  assert.ok(P.trek(s).ok); assert.deepEqual(s.open, ['h6', 'h5', 'h4', 'h3', 'h2']); assert.equal(s.zichtbaar, 2)
  s.punten = 50
  assert.ok(P.trek(s).terug); assert.equal(s.open.length, 0); assert.deepEqual(s.stapel, ['h2', 'h3', 'h4', 'h5', 'h6']); assert.equal(s.punten, 30); assert.equal(s.rond, 1)
  P.trek(s); P.trek(s); assert.ok(P.trek(s).terug); assert.equal(s.rond, 2)
  P.trek(s); P.trek(s)
  assert.equal(P.magTrekken(s), false, 'moeilijk: na 3 keer de stapel is het op'); assert.equal(P.trek(s).ok, false)
  const m = leeg('makkelijk'); m.stapel = ['s2', 's3']; P.trek(m); assert.deepEqual(m.open, ['s3']); P.trek(m); m.punten = 150; P.trek(m); assert.equal(m.punten, 50, '1 trekken: rond = -100')
  assert.ok(P.magTrekken(m), 'makkelijk: zo vaak rond als je wilt')
}

// 5. Ongedaan maken
{
  const s = P.nieuwSpel('normaal', maakRng(3)), voor = JSON.stringify([s.stapel, s.open, s.rijen])
  assert.equal(P.kanOngedaan(s), false)
  P.trek(s); P.trek(s)
  assert.ok(P.ongedaan(s)); assert.ok(P.ongedaan(s))
  assert.equal(JSON.stringify([s.stapel, s.open, s.rijen]), voor)
  assert.equal(P.ongedaan(s), false)
  assert.equal(s.rondes, Infinity, 'het niveau blijft goed na ongedaan')
}

// 6. Tikken: de beste plek (eerst een eindstapel, dan een rij, een heer pas naar een lege rij)
{
  const s = leeg()
  s.rijen[0] = [open('hA')]; s.rijen[1] = [open('s3')]; s.rijen[2] = [open('r2')]; s.rijen[3] = [dicht('k5'), open('kH')]
  assert.deepEqual(P.besteDoel(s, { plek: 'rij', rij: 0, index: 0 }), { plek: 'eind', e: 0 })
  assert.deepEqual(P.besteDoel(s, { plek: 'rij', rij: 2, index: 0 }), { plek: 'rij', rij: 1 })
  assert.deepEqual(P.besteDoel(s, { plek: 'rij', rij: 3, index: 1 }), { plek: 'rij', rij: 4 }, 'een heer naar de eerste lege rij')
  s.rijen[3] = [open('kH')]
  assert.equal(P.besteDoel(s, { plek: 'rij', rij: 3, index: 0 }), null, 'een heer die al bovenaan ligt: niet heen en weer')
}

// 7. Hint, afmaken en winnen
{
  const s = leeg()
  s.rijen[0] = [open('hA')]
  assert.deepEqual(P.hint(s), { van: { plek: 'rij', rij: 0, index: 0 }, naar: { plek: 'eind', e: 0 } })
  // bijna klaar: alles open, de stapel leeg
  const k = leeg()
  const kl = ['h', 'r', 'k', 's'], w = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'V', 'H']
  kl.forEach((c, e) => { k.eind[e] = w.slice(0, 11).map(x => c + x) })
  k.rijen[0] = [open('hH'), open('kV')]; k.rijen[1] = [open('sH'), open('hV')]; k.rijen[2] = [open('rH'), open('sV')]; k.rijen[3] = [open('kH'), open('rV')]
  assert.ok(P.kanAfmaken(k))
  let n = 0
  while (!k.gewonnen && n++ < 20) { const st = P.afmaakStap(k); assert.ok(st); assert.ok(P.zet(k, st.van, st.naar).ok) }
  assert.ok(k.gewonnen); assert.equal(P.opEind(k), 52)
  assert.equal(P.kanAfmaken(k), false); assert.equal(P.hint(k), null)
  k.tijd = 100; assert.equal(P.tijdBonus(100), 7000); assert.equal(P.eindPunten(k), k.punten + 7000); assert.equal(P.tijdBonus(20), 0)
}

// 8. Geen zetten meer
{
  const s = leeg('moeilijk')
  s.rijen[0] = [open('h5')]; s.rijen[1] = [open('r9')]
  s.stapel = ['k4', 'k2']; s.rond = 2
  assert.equal(P.geenZetten(s), false, 'in de stapel zit nog een kaart die past (de zwarte 4 op de rode 5)')
  P.trek(s); assert.ok(P.zet(s, { plek: 'open' }, { plek: 'rij', rij: 0 }).ok)
  assert.equal(P.geenZetten(s), true, 'niets past meer en de stapel is op')
  s.rijen[2] = [open('s6')]
  assert.equal(P.geenZetten(s), false, 'de rode 5 past op de zwarte 6')
}

// 9. Een hele reeks spellen: de hint speelt het spel uit zonder ongeldige zetten, en wint er een deel van
{
  let gewonnen = 0
  for (let z = 1; z <= 40; z++) {
    const s = P.nieuwSpel('makkelijk', maakRng(z * 7919)); let n = 0
    while (!s.gewonnen && n++ < 3000) {
      if (P.kanAfmaken(s)) { const st = P.afmaakStap(s); assert.ok(P.zet(s, st.van, st.naar).ok); continue }
      const h = P.hint(s); if (!h) break
      assert.ok(h.trek ? P.trek(s).ok : P.zet(s, h.van, h.naar).ok, 'de hint geeft alleen zetten die mogen')
    }
    const alle = [...s.stapel, ...s.open, ...s.eind.flat(), ...s.rijen.flat().map(k => k.id)]
    assert.equal(new Set(alle).size, 52, 'nooit een kaart kwijt of dubbel')
    if (s.gewonnen) gewonnen++
  }
  assert.ok(gewonnen >= 4, 'de hint wint een deel van de spellen (' + gewonnen + ' van 40)')
}

console.log('OK test-patience')
