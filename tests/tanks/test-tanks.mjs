// Tanks of Freedom (24 dec 2026): de regels in tanks.js. De kaarten, bewegen (AP van de eenheid én de pot), de mist,
// aanvallen en terugslaan, innemen, eenheden maken, de beurten met de AP van de gebouwen, de niveaus, de punten, en de
// computerspeler (alleen zetten die mogen, en hij maakt het spel af).
import assert from 'node:assert/strict'
import * as S from '../../tanks.js'

// een kleine proefkaart: b = HQ blauw, c = HQ rood, g = zendmast, d = kazerne, e = fabriek, f = vliegveld, h = uitgang, 1 = bos
S.KAARTEN.push({ id: 'proef', naam: ['Proef', 'Test'], w: 6, h: 5, eenheden: [],
  veld: ['b0000g', 'h0010d', '000000', '00000e', 'c0000f'] })
const proef = (opties = {}) => { const s = S.nieuwSpel({ kaart: 'proef', computer: [false, false], mist: false, ...opties }); return s }
const zet = (s, soort, speler, x, y) => { const u = { id: ++s.volgnr, soort, speler, x, y, leven: S.EENHEID[soort].leven, ap: S.EENHEID[soort].ap, aanvallen: 1, gedood: 0 }; s.eenheden.push(u); return u }

// 1. De kaarten van het origineel
assert.equal(S.KAARTEN.length, 12)
for (const k of S.KAARTEN.slice(0, 11)) {
  const s = S.nieuwSpel({ kaart: k.id })
  assert.equal(k.veld.length, k.h, k.id); assert.ok(k.veld.every(r => r.length === k.w), k.id)
  assert.equal(s.gebouwen.filter(b => b.soort === S.HQ).length, 2, k.id + ': twee hoofdkwartieren')
  assert.ok(s.gebouwen.some(b => b.soort === S.HQ && b.speler === 0) && s.gebouwen.some(b => b.soort === S.HQ && b.speler === 1), k.id)
  for (const b of s.gebouwen) if (b.soort !== S.ZENDMAST) assert.ok(b.spawn, k.id + ': gebouw ' + b.x + ',' + b.y + ' heeft een uitgang')
  assert.ok(s.eenheden.some(u => u.speler === 0) && s.eenheden.some(u => u.speler === 1), k.id + ': eenheden voor allebei')
  for (const u of s.eenheden) assert.ok(S.isLand(s, u.x, u.y), k.id)
}

// 2. Begin: blauw is aan zet met 20 AP van zijn hoofdkwartier
{
  const s = proef()
  assert.equal(s.speler, 0); assert.equal(s.beurt, 1); assert.deepEqual(s.ap, [20, 0])
  const hq = S.gebouwOp(s, 0, 0)
  assert.equal(hq.soort, S.HQ); assert.deepEqual(hq.spawn, { x: 0, y: 1 }, 'de uitgang (h) naast het hoofdkwartier')
  assert.deepEqual(S.gebouwOp(s, 5, 1).spawn, { x: 5, y: 2 }, 'zonder uitgang: eronder')
  assert.equal(S.gebouwOp(s, 5, 0).spawn, null, 'een zendmast maakt niets')
}

// 3. Bewegen: 1 AP per vakje (eenheid en pot), niet door bos, gebouwen of eenheden heen
{
  const s = proef()
  const u = zet(s, S.SOLDAAT, 0, 2, 2)
  const r = S.bereik(s, u)
  assert.ok(r.has('2,0') && r.get('2,0').kost === 2)
  assert.ok(!r.has('3,1'), 'niet in het bos'); assert.ok(!r.has('5,3'), 'niet op een gebouw')
  assert.ok(!r.has('2,2'), 'niet waar hij al staat')
  assert.ok(Math.max(...[...r.values()].map(t => t.kost)) <= 4, 'een soldaat loopt hoogstens 4')
  const route = S.beweeg(s, u, 4, 2)
  assert.deepEqual(route, [{ x: 3, y: 2 }, { x: 4, y: 2 }])
  assert.equal(u.ap, 2); assert.equal(s.ap[0], 18)
  assert.equal(S.beweeg(s, u, 0, 2), null, 'te ver met 2 AP over')
  s.ap[0] = 1
  assert.equal(S.bereik(s, u).size > 0 && Math.max(...[...S.bereik(s, u).values()].map(t => t.kost)), 1, 'de pot beperkt ook')
  zet(s, S.TANK, 1, 4, 3)
  assert.ok(!S.bereik(s, u).has('4,3'), 'niet op een andere eenheid')
  const rood = s.eenheden.find(e => e.speler === 1)
  assert.equal(S.beweeg(s, rood, 3, 3), null, 'rood is niet aan zet')
}

// 4. De mist: je ziet rond je eenheden en gebouwen, en loopt niet de mist in
{
  const s = proef({ mist: true })
  const z = S.zicht(s, 0)
  assert.ok(z.has('0,0') && z.has('0,3') && !z.has('0,4'), 'het hoofdkwartier ziet 3 ver')
  const u = zet(s, S.SOLDAAT, 0, 0, 2)
  assert.ok(S.zicht(s, 0).has('3,2'))
  assert.ok(S.inMist(s, 0, 5, 4)); assert.ok(!S.inMist(s, 0, 1, 1))
  s.ap[0] = 99
  for (const t of S.bereik(s, u).values()) assert.ok(S.zicht(s, 0).has(t.x + ',' + t.y), 'niet de mist in')
}

// 5. Aanvallen en terugslaan; een tank raakt geen helikopter
{
  const s = proef()
  const tank = zet(s, S.TANK, 0, 2, 2), sold = zet(s, S.SOLDAAT, 1, 3, 2), heli = zet(s, S.HELI, 1, 2, 3)
  assert.equal(S.magAanvallen(s, tank, heli), false, 'een tank kan geen helikopter raken')
  const u1 = S.valAan(s, tank, sold)
  assert.equal(u1.schade, 10); assert.ok(u1.dood, 'tank (10) tegen soldaat (10): dood')
  assert.equal(S.eenheidOp(s, 3, 2), null); assert.equal(tank.ap, 5); assert.equal(tank.aanvallen, 0); assert.equal(s.ap[0], 19)
  assert.equal(s.stats[0].gedood, 1); assert.equal(s.stats[1].verloren, 1)
  assert.equal(S.magAanvallen(s, tank, heli), false, 'één aanval per beurt (en geen helikopter)')
  const s2 = proef()
  const sol = zet(s2, S.SOLDAAT, 0, 2, 2), t2 = zet(s2, S.TANK, 1, 3, 2)
  const u2 = S.valAan(s2, sol, t2)
  assert.equal(t2.leven, 10); assert.equal(u2.terug, 10); assert.ok(u2.aanvallerDood, 'de tank slaat terug: soldaat dood')
  assert.equal(t2.ap, 0, 'wie terugslaat, is zijn AP kwijt')
  const s3 = proef()
  const h3 = zet(s3, S.HELI, 0, 2, 2), t3 = zet(s3, S.TANK, 1, 3, 2)
  const u3 = S.valAan(s3, h3, t3)
  assert.equal(u3.terug, 0, 'een tank kan een helikopter ook niet terugslaan'); assert.equal(t3.leven, 7)
  const s4 = proef()
  const a4 = zet(s4, S.SOLDAAT, 0, 2, 2), d4 = zet(s4, S.SOLDAAT, 1, 3, 2); d4.ap = 0
  assert.equal(S.valAan(s4, a4, d4).terug, 0, 'zonder AP geen terugslag')
}

// 6. Innemen: alleen een soldaat; hij gaat naar binnen; bij een zendmast blijft hij staan; het hoofdkwartier = winnen
{
  const s = proef()
  const tank = zet(s, S.TANK, 0, 4, 2)
  assert.equal(S.magInnemen(s, tank, S.gebouwOp(s, 5, 3)), false, 'een tank neemt niets in')
  const sol = zet(s, S.SOLDAAT, 0, 4, 3)
  const r = S.neemIn(s, sol, S.gebouwOp(s, 5, 3))
  assert.ok(r.binnen); assert.equal(S.gebouwOp(s, 5, 3).speler, 0); assert.ok(!s.eenheden.includes(sol), 'de soldaat is naar binnen')
  assert.equal(s.ap[0], 19)
  const mast = zet(s, S.SOLDAAT, 0, 4, 0)
  S.neemIn(s, mast, S.gebouwOp(s, 5, 0))
  assert.ok(s.eenheden.includes(mast)); assert.equal(mast.ap, 0, 'bij de zendmast blijft hij staan, zonder AP')
  const win = zet(s, S.SOLDAAT, 0, 1, 4)
  S.neemIn(s, win, S.gebouwOp(s, 0, 4))
  assert.ok(s.afgelopen); assert.equal(s.winnaar, 0)
  assert.equal(S.beweeg(s, mast, 4, 1), null, 'na afloop kan niets meer')
  assert.ok(S.gebeurtenissen(s).some(g => g.soort === 'einde' && g.winnaar === 0))
}

// 7. Eenheden maken: prijs, uitgang bezet, te weinig AP
{
  const s = proef()
  s.ap[0] = 100
  const hq = S.gebouwOp(s, 0, 0)
  assert.ok(S.maak(s, hq)); assert.equal(s.ap[0], 60, 'een soldaat uit het hoofdkwartier kost 40')
  assert.equal(S.magMaken(s, hq), false, 'de uitgang is bezet')
  const fab = S.gebouwOp(s, 5, 3); fab.speler = 0
  const t = S.maak(s, fab); assert.equal(t.soort, S.TANK); assert.equal(s.ap[0], 10)
  const vlieg = S.gebouwOp(s, 5, 4); vlieg.speler = 0
  assert.equal(S.magMaken(s, vlieg), false, 'een helikopter kost 70')
  assert.equal(S.magMaken(s, S.gebouwOp(s, 0, 4)), false, 'niet uit een gebouw van de ander')
}

// 8. Beurten: de AP van je gebouwen komt erbij (en blijft), je eenheden krijgen weer AP
{
  const s = proef()
  const u = zet(s, S.SOLDAAT, 0, 2, 2); u.ap = 0; u.aanvallen = 0
  S.gebouwOp(s, 5, 0).speler = 0; S.gebouwOp(s, 5, 4).speler = 0
  s.ap[0] = 7
  S.eindeBeurt(s)
  assert.equal(s.speler, 1); assert.equal(s.beurt, 1); assert.equal(s.ap[1], 20)
  S.eindeBeurt(s)
  assert.equal(s.speler, 0); assert.equal(s.beurt, 2)
  assert.equal(s.ap[0], 7 + 20 + 15 + 5, 'HQ 20 + zendmast 15 + vliegveld 5, en wat over was blijft')
  assert.equal(u.ap, 4); assert.equal(u.aanvallen, 1)
}

// 9. Niveaus: makkelijk = de "easy mode" (80% AP, eenheden minder AP); moeilijk = de computer 30% meer AP
{
  const m = S.nieuwSpel({ kaart: 'proef', niveau: 'makkelijk', computer: [false, true] })
  const t = zet(m, S.TANK, 1, 3, 3)
  S.eindeBeurt(m)
  assert.equal(m.ap[1], 16); assert.equal(t.ap, 4)
  const z = S.nieuwSpel({ kaart: 'proef', niveau: 'moeilijk', computer: [false, true] })
  S.eindeBeurt(z)
  assert.equal(z.ap[1], 26)
  const n = S.nieuwSpel({ kaart: 'proef', niveau: 'normaal', computer: [false, true] })
  S.eindeBeurt(n)
  assert.equal(n.ap[1], 20)
}

// 10. Punten: alleen als je wint
{
  const s = proef({ computer: [false, true] })
  assert.equal(S.punten(s, 0), 0)
  s.afgelopen = true; s.winnaar = 0; s.beurt = 10; s.stats[0].gedood = 3; s.stats[0].ingenomen = 2
  assert.equal(S.punten(s, 0), 2000 + 30 * 25 + 60 + 60)
  S.geefOp(proef())
  const o = proef(); S.geefOp(o); assert.equal(o.winnaar, 1, 'opgeven: de ander wint')
}

// 11. De computerspeler: alleen zetten die mogen, en hij maakt het spel af
{
  let klaar = 0
  for (let k = 0; k < 11; k++) {
    const s = S.nieuwSpel({ kaart: k, computer: [true, true] })
    while (!s.afgelopen && s.beurt <= 80) {
      for (let i = 0; i < 250; i++) {
        const z = S.computerZet(s)
        if (!z) break
        assert.ok(S.doeZet(s, z), S.KAARTEN[k].id + ': de computer doet alleen zetten die mogen (' + z.soort + ')')
        if (s.afgelopen) break
      }
      S.eindeBeurt(s)
    }
    for (const u of s.eenheden) { assert.ok(u.leven > 0); assert.ok(S.isLand(s, u.x, u.y)) }
    if (s.afgelopen) klaar++
  }
  assert.ok(klaar >= 9, 'computer tegen computer: bijna altijd een winnaar (' + klaar + ' van 11)')
  // tegen iemand die niets doet, wint de computer altijd
  for (let k = 0; k < 11; k++) {
    const s = S.nieuwSpel({ kaart: k, niveau: 'normaal', computer: [false, true] })
    while (!s.afgelopen && s.beurt <= 60) { S.eindeBeurt(s); S.computerBeurt(s); S.eindeBeurt(s) }
    assert.equal(s.winnaar, 1, S.KAARTEN[k].id + ': de computer wint van iemand die niets doet')
  }
}

// 12. Online met een vriend (27 dec 2026): de stand als bericht (zonder de grond) en een zet die de ander naspeelt
{
  const over = p => S.uitpakken(JSON.parse(JSON.stringify(p)))
  const zonder = s => JSON.parse(JSON.stringify({ ...s, gebeurd: [] }))
  const a = S.nieuwSpel({ kaart: 'crossroad', computer: [false, false] })
  const p = S.inpakken(a)
  assert.equal(p.grond, undefined, 'de grond gaat niet mee')
  let b = over(p)
  assert.deepEqual(zonder(b), zonder(a), 'uitgepakt is het dezelfde stand')
  const soorten = new Set()
  for (let beurt = 0; beurt < 60 && !a.afgelopen; beurt++) {
    for (let i = 0; i < 100 && !a.afgelopen; i++) {
      const z = S.computerZet(a)
      if (!z) break
      // de computer kijkt niet naar de mist, een mens wel
      if (z.soort === 'beweeg' && !S.bereik(a, z.eenheid).has(z.x + ',' + z.y)) break
      const bericht = JSON.parse(JSON.stringify(S.zetBericht(z)))
      assert.ok(S.doeZet(a, z))
      assert.ok(S.doeZet(b, S.zetUitBericht(b, bericht)), 'de ander kan hem naspelen: ' + z.soort)
      soorten.add(z.soort)
      assert.deepEqual(zonder(b), zonder(a), 'daarna is de stand gelijk (' + z.soort + ')')
    }
    S.eindeBeurt(a); S.eindeBeurt(b)
  }
  assert.ok(['beweeg', 'aanval', 'inname', 'maak'].every(s => soorten.has(s)), 'alle zetten geprobeerd: ' + [...soorten])
  assert.equal(S.zetUitBericht(b, { soort: 'beweeg', eenheid: 99999, x: 1, y: 1 }), null, 'een eenheid die niet bestaat')
  assert.equal(S.zetUitBericht(b, { soort: 'iets' }), null)
  assert.equal(S.uitpakken({ kaart: 'bestaatniet' }), null); assert.equal(S.uitpakken(null), null)
  assert.ok(JSON.stringify(S.inpakken(S.nieuwSpel({ kaart: 'territorial' }))).length < 16000, 'het bericht blijft klein')
}

console.log('OK test-tanks')
