// 22 dec 2026 (Marcel): vijanden vallen als er niets onder ze is, staan stil op één losse tegel (en kijken om zich heen),
// en stappen op en van bewegende platforms (platformmotor.js).
import assert from 'node:assert/strict'
import { leesLevel, maakWereld, stap, zetBlok, haalBlok } from '../../platformmotor.js'
import * as SB from '../../sprongbot.js'
const wereld = (k, o) => maakWereld(leesLevel(k), o)
// de speler telt hier niet mee: ga door, ook als hij af is. elk(v, w) kijkt na elk beeld.
const loop = (w, tijd, elk = () => {}) => { for (let i = 0; i < tijd * 60; i++) { w.dood = false; w.klaar = false; stap(w, 1 / 60, {}); elk(w.vijanden[0], w) } return w.vijanden[0] }

// 1. vallen: op de vloer eronder, en daarna gewoon lopen
let w = wereld(['S......', '...x...', '.......', '.......', '#######']), v = loop(w, 1)
assert.equal(v.y, 4, 'hij is op de vloer gevallen'); const x1 = v.x; loop(w, 0.5); assert.notEqual(v.x, x1, 'en loopt weer')
// in een put: weg, en dat telt voor "versla alle vijanden"
w = wereld(['S....', '..x..', '##..#'], { doel: 'vijanden' }); v = loop(w, 2)
assert.ok(v.dood && v.gevallen && w.open, 'uit het level gevallen = weg')
// het blok onder hem weg: dan valt hij
w = wereld(['S......', '...x...', '.......', '.......', '#######']); assert.ok(zetBlok(w, 3, 2)); v = loop(w, 1); assert.equal(v.y, 2, 'hij staat op het blok')
haalBlok(w, 3, 2); loop(w, 1); assert.equal(v.y, 4, 'blok weg: hij valt')

// 2. op één losse tegel: hij blijft op zijn plek en kijkt af en toe de andere kant op
for (const [naam, k] of [['plank', ['S....', '..x..', '..-..', '.....', '#####']], ['kuil', ['S....', '.#x#.', '#####']]]) {
  w = wereld(k); let om = 0, kijkt = null; const x0 = w.vijanden[0].x, beurten = []; let sinds = 0
  loop(w, 30, q => { assert.equal(q.x, x0, naam + ': hij staat stil'); assert.ok(q.stil); sinds += 1 / 60; if (kijkt !== null && q.vx !== kijkt) { om++; beurten.push(sinds); sinds = 0 } kijkt = q.vx })
  assert.ok(om >= 8 && om <= 40, naam + ': hij kijkt soms om (' + om + ' keer in 30 tellen)')
  assert.ok(new Set(beurten.map(b => b.toFixed(1))).size > 3, naam + ': niet steeds even snel')
}
// op twee tegels loopt hij gewoon
w = wereld(['S.....', '..x...', '..--..', '......', '######']); let min = 9, max = 0; loop(w, 5, q => { min = Math.min(min, q.x); max = Math.max(max, q.x) }); assert.ok(max - min > 0.9)

// 3. bewegende platforms: erop, meerijden, en er aan de overkant weer af. Nooit vallen, nooit een sprong in beeld
const kanten = (k, tijd) => {
  const q = wereld(k); let ver = 0, ox = q.vijanden[0].x, oy = q.vijanden[0].y, op = false; const gezien = new Set()
  loop(q, tijd, (z, ww) => {
    ver = Math.max(ver, Math.hypot(z.x - ox, z.y - oy)); ox = z.x; oy = z.y; if (z.plat) op = true
    if (z.plat && !z.over) assert.ok(Math.abs(z.y - z.plat.y) < 0.03, 'hij staat óp het platform')
    if (z.grond && !z.plat) gezien.add(z.x < ww.platforms[0].x ? 'links' : 'rechts')
  })
  assert.ok(!q.vijanden[0].dood); assert.ok(ver < 0.35, 'geen sprong in beeld (' + ver.toFixed(2) + ')')
  return { op, gezien }
}
let r = kanten(['S.............', '..x...........', '####mm....####', '##############'], 60)
assert.ok(r.op && r.gezien.has('rechts') && r.gezien.has('links'), 'heen en weer met een platform')
r = kanten(['S.............', '..x...........', '..#mm.....####', '##############'], 60)
assert.ok(r.op && r.gezien.has('rechts'), 'ook vanaf één losse tegel')
r = kanten(['S.............', '..x...........', '####m.....####', '##############'], 60); assert.ok(r.op, 'ook op een platform van één tegel')
r = kanten(['..........', 'S.........', '..x.......', '###.......', '...MM.....', '..........', '.....#####', '##########'], 60)
assert.ok(r.op, 'ook op een platform dat op en neer gaat')
// op elke telefoon: ook als de beelden niet even snel komen (een platform draait dan soms een haartje eerder om)
for (const k of [['....................', '......x.............', '.....##mm...###.....', '####################'], ['....................', '......x.............', '......#mm...###.....', '####################'],
  ['.........', '..x......', '###......', '...MM....', '.........', '.....####', '#########']]) for (let zaad = 1; zaad <= 25; zaad++) {
  const q = wereld(['.'.repeat(k[0].length), ...k]); let n = zaad * 7919, op = 0, over = false
  for (let t = 0; t < 40;) { n = (n * 48271) % 2147483647; const dt = 0.004 + (n % 1000) / 1000 * 0.04; t += dt; q.dood = false; q.klaar = false; stap(q, dt, {}); const z = q.vijanden[0]; if (z.plat && !op) op = t; if (op && !z.plat && z.grond && z.x > q.platforms[0].x + 1) over = true }
  assert.ok(op > 0 && op < 20, 'zaad ' + zaad + ': hij stapt op het platform (' + op.toFixed(1) + ')'); assert.ok(over, 'zaad ' + zaad + ': en er aan de overkant af')
}
// een platform dat niet tot zijn rand komt: hij stapt niet in de lucht
w = wereld(['S.............', '..x...........', '####..........', '.....#mm..#...', '##############']); loop(w, 20, q => assert.equal(q.y, 2))

// 4. samen in Sprongbot: een gevallen vijand geeft geen punten en telt bij allebei als weg; de hoogte gaat mee naar de ander
{
  const h = SB.nieuwSamen({ host: true }), g = SB.nieuwSamen({ host: false })
  for (const q of [h, g]) { q.fase = 'speel'; q.w = wereld(['............', '....x...x...', '............', '........-...', '.S..........', '####...#####']); q.samen.ander = null }
  h.w.vijanden[0].x = 5.5
  h.w.vijanden[1].x = 8.5; for (let i = 0; i < 90; i++) SB.samenStap(h, 1 / 60, {})
  assert.ok(h.w.vijanden[0].dood, 'de eerste viel in de put'); assert.equal(h.punten, 0, 'dat geeft geen punten'); assert.ok(!h.uit.some(m => m.t === 'stomp'))
  assert.equal(h.w.vijanden[1].y, 3, 'de tweede staat op de plank')
  SB.samenOntvang(g, SB.samenStand(h)); assert.ok(g.w.vijanden[0].dood); assert.equal(g.w.vijanden[1].y, 3, 'bij de ander op dezelfde hoogte')
}
console.log('Platformvijanden: vallen, stilstaan en op bewegende platforms stappen goed')
