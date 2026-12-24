// 2048 (24 dec 2026): de spelregels in tegels2048.js (overgenomen uit 2048 van Gabriele Cirulli, MIT).
import assert from 'node:assert/strict'
import * as S from '../../tegels2048.js'

// bord als rijen (y) van links naar rechts (x); 0 = leeg
function bordVan(rijen) {
  const b = Array.from({ length: 4 }, (_, x) => rijen.map(r => r[x]))
  return S.laad({ bord: b, punten: 0 })
}
const rijen = (spel) => [0, 1, 2, 3].map(y => [0, 1, 2, 3].map(x => spel.bord[x][y]?.waarde || 0))
const vast = (...getallen) => { let i = 0; return () => getallen[i++ % getallen.length] }   // een dobbelsteen die we kennen

// 1. Een nieuw spel: twee tegels, 2 of 4
{
  const s = S.nieuwSpel()
  assert.equal(S.tegels(s).length, 2)
  assert.ok(S.tegels(s).every(t => t.waarde === 2 || t.waarde === 4))
  assert.equal(s.punten, 0); assert.equal(s.over, false)
}

// 2. Schuiven en samenvoegen, met punten
{
  let s = bordVan([[2, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])
  s = S.zet(s, 'links', vast(0, 0.5))   // nieuwe tegel op het eerste vrije vakje, een 2
  assert.equal(rijen(s)[0][0], 4, '2 en 2 worden 4')
  assert.equal(s.punten, 4)
  assert.equal(s.laatste.erbij, 4)
  assert.equal(S.tegels(s).length, 2, 'samen een tegel, plus een nieuwe')
}

// 3. Eén samenvoeging per tegel per zet (zoals het origineel): 2 2 2 2 → 4 4, en 4 4 8 → 8 8 (niet 16)
{
  let s = S.zet(bordVan([[2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'links', vast(0.99, 0.5))
  assert.deepEqual(rijen(s)[0].slice(0, 2), [4, 4]); assert.equal(s.punten, 8)
  s = S.zet(bordVan([[4, 4, 8, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'links', vast(0.99, 0.5))
  assert.deepEqual(rijen(s)[0].slice(0, 2), [8, 8])
  s = S.zet(bordVan([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'rechts', vast(0, 0.5))
  assert.deepEqual(rijen(s)[0].slice(2), [2, 4], 'naar rechts: de twee rechtse gaan eerst samen')
}

// 4. Alle richtingen
{
  const start = () => bordVan([[0, 0, 0, 0], [0, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])
  const plekVan2 = (s, nieuw) => S.tegels(s).filter(t => t.id !== nieuw).map(t => [t.x, t.y])[0]
  for (const [r, verwacht] of [['links', [0, 1]], ['rechts', [3, 1]], ['boven', [1, 0]], ['onder', [1, 3]]]) {
    const s = S.zet(start(), r, vast(0.5, 0.5))
    assert.deepEqual(plekVan2(s, s.laatste.nieuw), verwacht, r)
  }
}

// 5. Niets kan schuiven: dan geen zet en geen nieuwe tegel
{
  const s = bordVan([[2, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])
  assert.equal(S.zet(s, 'links'), s)
  assert.equal(S.zet(s, 'scheef'), s)
}

// 6. Een nieuwe tegel: 90% een 2, 10% een 4
{
  const s = S.zet(bordVan([[0, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'links', vast(0.5, 0.95))
  assert.equal(S.tegels(s).find(t => t.id === s.laatste.nieuw).waarde, 4)
}

// 7. Winnen bij 2048, daarna doorspelen
{
  let s = S.zet(bordVan([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'links', vast(0.5, 0.5))
  assert.equal(s.gewonnen, true); assert.equal(s.laatste.gewonnenNu, true)
  assert.equal(S.isKlaar(s), true, 'na 2048 eerst kiezen')
  assert.equal(S.zet(s, 'rechts'), s, 'je kunt pas verder als je doorspelen kiest')
  s = S.doorspelen(s)
  assert.equal(S.isKlaar(s), false)
  const na = S.zet(s, 'rechts', vast(0.5, 0.5))
  assert.notEqual(na, s); assert.equal(na.laatste.gewonnenNu, false, 'niet nog een keer gewonnen')
}

// 8. Game over: vol bord en niets is gelijk
{
  const vol = bordVan([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 0]])
  const s = S.zet(vol, 'rechts', vast(0, 0.5))   // de laatste 4 schuift, er komt een 2 → nog steeds zetten? Kijk het na:
  assert.equal(s.over, !S.kanNogSchuiven(s))
  const dicht = { ...vol, bord: vol.bord.map(r => r.map(t => t && { ...t })) }
  dicht.bord[3][3] = { id: 99, x: 3, y: 3, waarde: 8 }
  assert.equal(S.kanNogSchuiven(dicht), false)
  assert.equal(S.kanNogSchuiven(bordVan([[2, 2, 4, 8], [4, 8, 16, 32], [8, 16, 32, 64], [16, 32, 64, 128]])), true, 'twee 2-en naast elkaar')
}

// 9. Bewaren en verder spelen; rare bewaarde borden worden niet geladen
{
  let s = S.nieuwSpel(vast(0.1, 0.2, 0.7, 0.3))
  s = S.zet(s, 'links') === s ? S.zet(s, 'rechts') : S.zet(s, 'links')
  const terug = S.laad(JSON.parse(JSON.stringify(S.bewaar(s))))
  assert.deepEqual(rijen(terug), rijen(s)); assert.equal(terug.punten, s.punten)
  assert.equal(S.laad(null), null)
  assert.equal(S.laad({ bord: [[3, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] }), null, '3 is geen tegel')
  assert.equal(S.laad({ bord: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]] }), null, 'leeg bord')
  assert.equal(S.laad({ bord: [[2], [], [], []] }), null)
}

// 10. Een heel potje met willekeurige zetten loopt goed af (punten = som van de samenvoegingen, geen dubbele id's)
{
  let zaad = 7
  const rng = () => ((zaad = (zaad * 16807) % 2147483647) / 2147483647)
  let s = S.nieuwSpel(rng), som = 0
  const R = Object.keys(S.RICHTINGEN)
  for (let i = 0; i < 5000 && !s.over; i++) {
    const na = S.zet(s, R[Math.floor(rng() * 4)], rng)
    if (na !== s) { som += na.laatste.erbij; s = na }
    const ids = S.tegels(s).map(t => t.id)
    assert.equal(new Set(ids).size, ids.length)
    for (const t of S.tegels(s)) assert.equal(s.bord[t.x][t.y], t)
  }
  assert.equal(s.punten, som)
  assert.equal(s.over, true, 'na veel willekeurige zetten loopt het bord vol')
}

console.log('OK test-tegels2048')
