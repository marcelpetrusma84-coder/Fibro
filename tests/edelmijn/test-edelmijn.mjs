// Edelmijn (24 dec 2026): de regels in edelmijn.js en de 90 levels in edelmijn-levels.js. Ook: is elk level te halen?
import assert from 'node:assert/strict'
import * as M from '../../edelmijn.js'
import { LEVELS, STUKKEN } from '../../edelmijn-levels.js'

const maakRng = z => () => ((z = (z * 16807) % 2147483647) / 2147483647)
// een bord met vaste kleuren (cijfers), vanaf een leeg level; '-' laat het vakje zoals het is
function bord(rijen, extra = {}) {
  const lv = { rijen: rijen.map(r => r.replace(/[0-9]/g, '.')), zetten: 20, kleuren: 6, doelen: [{ soort: 'kleur', k: 5, n: 999 }], ...extra }
  const s = M.nieuwSpel(lv, maakRng(3))
  rijen.forEach((r, y) => [...r].forEach((t, x) => { if (/[0-9]/.test(t)) M.cel(s, x, y).s = { id: 1000 + y * 20 + x, k: +t, sp: null } }))
  return s
}
const weg = r => r.rondes[0].weg.map(w => w.x + ',' + w.y).sort()
const P = (x, y) => ({ x, y })

// 1. Een nieuw level: geen rij van 3, wel een zet, en de obstakels staan goed
for (const lv of LEVELS) {
  for (const r of lv.rijen) assert.equal(r.length, lv.rijen[0].length, 'level ' + lv.nummer + ': alle rijen even lang')
  if (lv.onder) assert.equal(lv.onder.length, lv.rijen.length)
  for (let z = 1; z <= 5; z++) {
    const s = M.nieuwSpel(lv, maakRng(z * 31 + lv.nummer))
    assert.equal(M.heeftMatch(s), false, 'level ' + lv.nummer + ': geen match bij het begin')
    assert.ok(M.kanZetten(s), 'level ' + lv.nummer + ': er is een zet')
    assert.ok(s.cellen.every(c => c.gat || c.blok || c.s), 'elk vakje heeft een steen (of is een blok of gat)')
  }
}
assert.equal(LEVELS.length, 90); assert.equal(STUKKEN.length, 9)
assert.ok(STUKKEN.every((s, i) => s.van === i * 10 + 1 && s.tot === i * 10 + 10), 'de stukken sluiten op elkaar aan')
assert.equal(new Set(LEVELS.map(l => JSON.stringify([l.rijen, l.onder, l.doelen]))).size, 90, 'geen twee levels hetzelfde')
for (const l of LEVELS) {
  const heeft = s => l.doelen.some(d => d.soort === s), tekens = l.rijen.join('')
  assert.deepEqual([heeft('blok'), heeft('korst'), heeft('aarde')], [/[RG]/.test(tekens), /[kKs]/.test(tekens), !!l.onder], 'level ' + l.nummer + ': de doelen horen bij wat er op het bord ligt')
  assert.ok(l.doelen.every(d => d.soort !== 'kleur' || d.k < l.kleuren), 'level ' + l.nummer + ': die kleur komt voor')
  if (l.onder) l.onder.forEach((r, y) => [...r].forEach((t, x) => assert.ok(t === '.' || l.rijen[y][x] !== '#', 'level ' + l.nummer + ': geen aarde in een gat')))
  // een karretje blijft staan op een gat midden in een kolom
  if (heeft('kar')) for (let x = 0; x < l.rijen[0].length; x++) assert.ok(!/^[^#].*#[^#]/.test(l.rijen.map(r => r[x]).join('')), 'level ' + l.nummer + ': een karretje kan in kolom ' + x + ' naar beneden')
  assert.ok(l.sterren[1] < l.sterren[2])
}
assert.ok(LEVELS.every((l, i) => l.nummer === i + 1 && l.sterren.length === 3))

// 2. Wat niet mag: niet naast elkaar, geen match, een vast vakje
{
  const s = bord(['01201201', '12012012', '20120120', '01201201', '12012012', '20120120', '01201201', '12012012'])
  assert.equal(M.zet(s, P(0, 0), P(2, 0)).ok, false, 'niet naast elkaar')
  assert.equal(M.zet(s, P(0, 0), P(1, 1)).ok, false, 'schuin')
  assert.equal(M.zet(s, P(0, 0), P(1, 0)).ok, false, 'geen match: de stenen gaan terug')
  assert.equal(M.zet(s, P(7, 7), P(8, 7)).ok, false, 'buiten het bord')
}

const basis = ['12341234', '23412341', '34123412', '41234123', '12341234', '23412341', '34123412', '41234123']
const met = (aanpassing) => basis.map((r, y) => [...r].map((t, x) => aanpassing(x, y) ?? t).join(''))
// 3. Drie op een rij: weg, punten, een zet minder, en de stenen vallen (bord: zie drieZet hieronder)
{
  const s = bord(met((x, y) => (y === 4 && [0, 1].includes(x)) || (y === 5 && x === 2) ? '0' : null))
  const r = M.zet(s, P(2, 5), P(2, 4), maakRng(5))
  assert.equal(r.ok, true)
  assert.deepEqual(weg(r), ['0,4', '1,4', '2,4'], 'de drie stenen zijn weg')
  assert.equal(r.spel.zetten, 19)
  assert.ok(r.spel.punten >= 30)
  assert.ok(r.rondes[0].val.some(v => v.naar.x === 0 && v.naar.y === 4), 'de steen erboven valt omlaag')
  assert.equal(M.heeftMatch(r.spel), false, 'na de zet ligt er geen match meer')
  assert.ok(r.spel.cellen.every(c => c.gat || c.blok || c.s), 'alles is aangevuld')
  assert.ok(M.eenZet(s), 'eenZet vindt een zet')
}

// 4. Vier op een rij geeft een boor, een L geeft TNT, vijf op een rij geeft nucleair
{
  // rij 4: 0 0 x 0 op x=0,1,3 en een 0 onder x=2 (rij 5): wissel (2,5) omhoog
  const s = bord(met((x, y) => (y === 4 && [0, 1, 3].includes(x)) || (y === 5 && x === 2) ? '0' : null))
  const r = M.zet(s, P(2, 5), P(2, 4), maakRng(7))
  assert.equal(r.ok, true)
  assert.deepEqual(r.rondes[0].nieuweSpeciaal.map(n => [n.sp, n.x, n.y]), [['boorH', 2, 4]], '4 op een rij: een boor op het vakje dat je schoof')
}
{
  // L: rij 4 x=2,3,4 nul, kolom 4 y=5,6 nul; wissel brengt (4,4) erin
  const s = bord(met((x, y) => (y === 4 && [2, 3].includes(x)) || (x === 4 && [5, 6].includes(y)) || (x === 5 && y === 4) ? '0' : null))
  const r = M.zet(s, P(5, 4), P(4, 4), maakRng(7))
  assert.equal(r.ok, true)
  assert.deepEqual(r.rondes[0].nieuweSpeciaal.map(n => n.sp), ['tnt'], 'L-vorm: TNT')
}
{
  const s = bord(met((x, y) => (y === 4 && [0, 1, 3, 4].includes(x)) || (y === 5 && x === 2) ? '0' : null))
  const r = M.zet(s, P(2, 5), P(2, 4), maakRng(7))
  assert.deepEqual(r.rondes[0].nieuweSpeciaal.map(n => n.sp), ['nuke'], '5 op een rij: nucleair')
}

// 5. Wat de speciale stenen doen
const metSpeciaal = (s, x, y, sp, k = 0) => { M.cel(s, x, y).s = { id: 5000 + x + y * 10, k, sp }; return s }
{
  // een boor die in een match zit, boort de hele rij weg
  const s = metSpeciaal(bord(met((x, y) => (y === 4 && [0, 1].includes(x)) || (y === 5 && x === 2) ? '0' : null)), 1, 4, 'boorH', 0)
  const r = M.zet(s, P(2, 5), P(2, 4), maakRng(7))
  assert.ok(r.rondes[0].effecten.some(e => e.soort === 'boorH' && e.y === 4))
  for (let x = 0; x < 8; x++) assert.ok(r.rondes[0].weg.some(w => w.x === x && w.y === 4), 'rij 4 is weg (' + x + ')')
}
{
  // nucleair gewisseld met een steen: alle stenen van die kleur weg
  const s = metSpeciaal(bord(basis), 3, 3, 'nuke', 0)
  const kleur = M.cel(s, 4, 3).s.k
  const aantal = s.cellen.filter(c => c.s && c.s.k === kleur && !c.s.sp).length
  const r = M.zet(s, P(3, 3), P(4, 3), maakRng(7))
  assert.equal(r.ok, true, 'nucleair mag altijd, ook zonder match')
  assert.equal(r.rondes[0].weg.filter(w => w.k === kleur).length, aantal, 'alle ' + aantal + ' stenen van die kleur')
}
{
  // twee boren: een kruis; TNT en TNT: 5 bij 5; nucleair en nucleair: het hele bord
  const s1 = metSpeciaal(metSpeciaal(bord(basis), 3, 3, 'boorH'), 4, 3, 'boorV')
  const r1 = M.zet(s1, P(3, 3), P(4, 3), maakRng(7))
  assert.equal(r1.rondes[0].effecten[0].soort, 'kruis'); assert.ok(r1.rondes[0].weg.length >= 15)
  const s2 = metSpeciaal(metSpeciaal(bord(basis), 3, 3, 'tnt'), 4, 3, 'tnt')
  assert.equal(M.zet(s2, P(3, 3), P(4, 3), maakRng(7)).rondes[0].weg.length, 25)
  const s3 = metSpeciaal(metSpeciaal(bord(basis), 3, 3, 'nuke'), 4, 3, 'nuke')
  assert.equal(M.zet(s3, P(3, 3), P(4, 3), maakRng(7)).rondes[0].weg.length, 64, 'het hele bord')
  // TNT die door een ontploffing geraakt wordt, gaat ook af (kettingreactie)
  const s4 = metSpeciaal(metSpeciaal(metSpeciaal(bord(basis), 3, 3, 'boorH'), 4, 3, 'boorV'), 0, 3, 'tnt')
  const r4 = M.zet(s4, P(3, 3), P(4, 3), maakRng(7))
  assert.ok(r4.rondes[0].effecten.some(e => e.soort === 'tnt'), 'kettingreactie: de TNT gaat af')
}

// 5b. Een vierkant van 2 bij 2 geeft een vleermuis (26 dec 2026)
const VIERKANT = met((x, y) => (y === 3 && [2, 3].includes(x)) || (y === 4 && x === 2) || (y === 5 && x === 3) ? '0' : null)
{
  const s = bord(VIERKANT)
  assert.equal(M.heeftMatch(s), false)
  const r = M.zet(s, P(3, 5), P(3, 4), maakRng(7))
  assert.equal(r.ok, true, 'een vierkant is een match')
  assert.deepEqual(r.rondes[0].nieuweSpeciaal.map(n => [n.sp, n.x, n.y]), [['vleermuis', 3, 4]], 'de vleermuis komt op het vakje dat je schoof')
  assert.deepEqual(weg(r), ['2,3', '2,4', '3,3', '3,4'])
}
{
  // vier op een rij gaat voor een vierkant
  const s = bord(met((x, y) => (y === 4 && [0, 1, 3].includes(x)) || (y === 5 && x === 2) || (y === 3 && [0, 1].includes(x)) ? '0' : null).map((r, y) => (y === 3 ? '1' + r.slice(1, 2) + '0' + r.slice(3) : r)))
  assert.equal(M.zet(s, P(2, 5), P(2, 4), maakRng(7)).rondes[0].nieuweSpeciaal[0].sp, 'boorH', 'boor gaat voor vleermuis')
}
const vleerDoel = (rijen, extra) => {   // een vleermuis in een rij van 3 (rij 4)
  const s = bord(rijen, extra); M.cel(s, 1, 4).s = { id: 88, k: 0, sp: 'vleermuis' }
  return M.zet(s, P(2, 5), P(2, 4), maakRng(7))
}
const RIJ3 = met((x, y) => (y === 4 && [0, 1].includes(x)) || (y === 5 && x === 2) ? '0' : null)
{
  // hij vliegt naar wat je nodig hebt: rots, steen in rots, aarde, onder het karretje, of de kleur van je doel
  const zetIn = (x, y, t) => RIJ3.map((r, yy) => (yy === y ? r.slice(0, x) + t + r.slice(x + 1) : r))
  let r = vleerDoel(zetIn(7, 0, 'R'), { doelen: [{ soort: 'blok' }] })
  assert.deepEqual(r.rondes[0].vluchten.map(v => [v.x, v.y, v.naar, v.lading, v.golf]), [[1, 4, P(7, 0), null, 0]])
  assert.equal(M.cel(r.spel, 7, 0).blok, null, 'het rotsblok ver weg is kapot'); assert.equal(M.gewonnen(r.spel), true)
  assert.equal(r.rondes[0].blok[0].golf, 1, 'pas kapot als hij aankomt')
  r = vleerDoel(zetIn(6, 7, 'k'), { doelen: [{ soort: 'korst' }] }); assert.equal(M.cel(r.spel, 6, 7).korst, 0)
  r = vleerDoel(RIJ3, { doelen: [{ soort: 'aarde' }], onder: ['.......a', ...Array(7).fill('........')] }); assert.equal(M.doelenStand(r.spel)[0].over, 0)
  r = vleerDoel(zetIn(6, 1, 'c'), { doelen: [{ soort: 'kar', n: 1 }] })
  assert.ok(r.rondes[0].vluchten[0].naar.x === 6 && r.rondes[0].vluchten[0].naar.y > 1, 'onder het karretje')
  r = vleerDoel(RIJ3, { doelen: [{ soort: 'kleur', k: 3, n: 99 }] })
  const v = r.rondes[0].vluchten[0]; assert.equal(r.rondes[0].weg.find(w => w.x === v.naar.x && w.y === v.naar.y).k, 3)
}
{
  // de dubbele klappen: elk paar heeft een eigen naam en doet iets anders
  const paar = (a, b, extra = {}) => { const s = metSpeciaal(metSpeciaal(bord(basis, extra), 3, 3, a), 4, 3, b, 1); return M.zet(s, P(3, 3), P(4, 3), maakRng(7)).rondes[0] }
  const namen = [['boorH', 'boorV'], ['boorV', 'tnt'], ['tnt', 'tnt'], ['vleermuis', 'boorH'], ['tnt', 'vleermuis'], ['vleermuis', 'vleermuis'], ['nuke', 'boorV'], ['tnt', 'nuke'], ['nuke', 'vleermuis'], ['nuke', 'nuke']].map(([a, b]) => paar(a, b).combo)
  assert.deepEqual(namen, ['kruisboring', 'megaboor', 'superdynamiet', 'vliegendeboor', 'luchtbom', 'zwerm', 'borenregen', 'tntregen', 'vleermuisplaag', 'kernklap'])
  assert.deepEqual([...new Set(Object.values(M.COMBO))].sort(), [...namen, 'nucleair'].sort())
  const z = paar('vleermuis', 'vleermuis')
  assert.equal(z.vluchten.length, 3); assert.equal(new Set(z.vluchten.map(v => v.naar.x + ',' + v.naar.y)).size, 3, 'drie verschillende doelen')
  const b = paar('vleermuis', 'boorH'), y = b.vluchten[0].naar.y
  assert.equal(b.vluchten[0].lading, 'boorH')
  for (let x = 0; x < 8; x++) assert.ok(b.weg.some(w => w.x === x && w.y === y), 'de boor maakt de hele rij van het doel leeg')
  const l = paar('tnt', 'vleermuis'); assert.ok(l.effecten.some(e => e.soort === 'tnt' && e.x === l.vluchten[0].naar.x && e.golf === 1))
  const p = paar('nuke', 'vleermuis'); assert.ok(p.verandert.length > 5 && p.vluchten.length === p.verandert.length, 'elke veranderde steen vliegt')
}

// 5c. Goudkoorts: de balk loopt vol, daarna tellen 3 zetten dubbel; en het vuurwerk na een gehaald level (26 dec 2026)
{
  const s = bord(RIJ3)
  const gewoon = M.zet(s, P(2, 5), P(2, 4), maakRng(5))
  const weggehaald = gewoon.rondes.reduce((t, o) => t + o.weg.length, 0)
  assert.equal(gewoon.spel.koorts, weggehaald, 'elke steen vult de balk')
  assert.equal(gewoon.rondes.reduce((t, o) => t + o.punten, 0), gewoon.spel.punten, 'de punten per ronde kloppen samen')
  const dubbel = M.zet({ ...s, koortsZetten: 3 }, P(2, 5), P(2, 4), maakRng(5))
  assert.equal(dubbel.spel.punten, gewoon.spel.punten * 2, 'in de goudkoorts: dubbele punten')
  assert.equal(dubbel.spel.koortsZetten, 2); assert.equal(dubbel.spel.koorts, 0, 'de balk vult niet tijdens de goudkoorts')
  const vol = M.zet({ ...s, koorts: M.KOORTS.vol - 1 }, P(2, 5), P(2, 4), maakRng(5))
  assert.deepEqual([vol.spel.koortsStart, vol.spel.koortsZetten, vol.spel.koorts, vol.spel.punten], [true, 3, 0, gewoon.spel.punten], 'vol: begint pas bij de volgende zet')
  const klaar = M.zet(bord(RIJ3, { doelen: [{ soort: 'kleur', k: 0, n: 3 }] }), P(2, 5), P(2, 4), maakRng(5)).spel
  assert.equal(klaar.klaar, true); const voor = JSON.stringify(klaar), f = M.finale(klaar, maakRng(4))
  assert.equal(f.start.length, 10); assert.ok(f.rondes.length >= 1 && f.rondes.length <= 3)
  assert.equal(JSON.stringify(klaar), voor, 'het vuurwerk verandert niets aan je uitslag')
}

// 6. Obstakels
const drieZet = (rij) => {   // rij 4: 0 0 _ ; (2,5) = 0 → wissel omhoog geeft 0 0 0 op x=0..2
  return met((x, y) => (y === 4 && [0, 1].includes(x)) || (y === 5 && x === 2) ? '0' : null).map((r, y) => (rij[y] ? rij[y] : r))
}
{
  // rotsblok naast de match: kapot; graniet: twee keer
  const rijen = drieZet({}); rijen[3] = 'R' + rijen[3].slice(1); rijen[3] = rijen[3].slice(0, 1) + 'G' + rijen[3].slice(2)
  const s = bord(rijen, { doelen: [{ soort: 'blok' }] })
  assert.equal(M.cel(s, 0, 3).blok.soort, 'rots'); assert.equal(M.cel(s, 1, 3).blok.hp, 2)
  const r = M.zet(s, P(2, 5), P(2, 4), maakRng(7))
  assert.equal(M.cel(r.spel, 0, 3).blok, null, 'het rotsblok is kapot')
  assert.equal(M.cel(r.spel, 1, 3).blok.hp, 1, 'graniet: nog één klap')
  assert.equal(M.doelenStand(r.spel)[0].over, 1)
}
{
  // steen in rots: zit vast (niet te wisselen) en komt los als hij zelf in een match zit
  const rijen = drieZet({}); rijen[4] = rijen[4].slice(0, 1) + 'k' + rijen[4].slice(2)
  const s = bord(rijen, { doelen: [{ soort: 'korst' }] }); M.cel(s, 1, 4).s = { id: 77, k: 0, sp: null }
  assert.equal(M.zet(s, P(1, 4), P(1, 3)).ok, false, 'een steen in rots kun je niet wisselen')
  const r = M.zet(s, P(2, 5), P(2, 4), maakRng(7))
  assert.equal(r.ok, true)
  assert.equal(M.cel(r.spel, 1, 4).korst, 0, 'de rots is eraf')
  assert.ok(r.rondes[0].korst.length === 1 && !r.rondes[0].weg.some(w => w.x === 1 && w.y === 4), 'de steen zelf blijft')
  assert.equal(M.gewonnen(r.spel), true)
  assert.equal(r.spel.klaar, true); assert.equal(r.spel.bonus, 19 * 150, 'de zetten die over zijn: bonuspunten')
}
{
  // houten stut: gaat weg door een match ernaast; de steen blijft
  const rijen = drieZet({}); rijen[3] = rijen[3].slice(0, 1) + 's' + rijen[3].slice(2)
  const s = bord(rijen, { doelen: [{ soort: 'korst' }] })
  assert.equal(M.zet(s, P(1, 3), P(1, 2)).ok, false, 'een steen met een stut kun je niet wisselen')
  const r = M.zet(s, P(2, 5), P(2, 4), maakRng(7))
  assert.equal(M.cel(r.spel, 1, 3).stut, false, 'de stut is weg')
}
{
  // aarde onder een vakje: weggegraven door een match erop
  const s = bord(drieZet({}), { doelen: [{ soort: 'aarde' }], onder: ['........', '........', '........', '........', 'aA......', '........', '........', '........'] })
  const r = M.zet(s, P(2, 5), P(2, 4), maakRng(7))
  assert.equal(M.cel(r.spel, 0, 4).aarde, 0); assert.equal(M.cel(r.spel, 1, 4).aarde, 1, 'dubbele aarde: nog één laag')
  assert.equal(M.doelenStand(r.spel)[0].over, 1)
}
{
  // een mijnkarretje dat onderaan komt, is binnen
  const rijen = met((x, y) => (y === 7 && [0, 1].includes(x)) || (y === 6 && x === 2) ? '0' : null)
  rijen[6] = 'c' + rijen[6].slice(1)
  const s = bord(rijen, { doelen: [{ soort: 'kar', n: 1 }] })
  assert.ok(M.cel(s, 0, 6).s.kar)
  const r = M.zet(s, P(2, 6), P(2, 7), maakRng(7))
  assert.equal(r.ok, true)
  assert.ok(r.rondes.some(o => o.karren.length === 1), 'het karretje is binnen')
  assert.equal(M.gewonnen(r.spel), true)
}

// 7. De zetten zijn op: verloren
{
  const s = bord(basis.map(r => r), { zetten: 1, doelen: [{ soort: 'kleur', k: 5, n: 999 }] })
  M.cel(s, 3, 3).s = { id: 9, k: 0, sp: 'nuke' }
  const r = M.zet(s, P(3, 3), P(4, 3), maakRng(7))
  assert.equal(r.spel.zetten, 0); assert.equal(M.verloren(r.spel), true); assert.equal(r.spel.klaar, true)
  assert.equal(M.zet(r.spel, P(0, 0), P(1, 0)).ok, false, 'daarna mag er niets meer')
}

// 8. Schudden als er geen zet meer is
{
  const s = bord(['01230123', '23012301', '01230123', '23012301', '01230123', '23012301', '01230123', '23012301'].map(r => r.replace(/[0-3]/g, d => String((+d) % 4))), { kleuren: 4 })
  if (!M.kanZetten(s)) { assert.ok(M.schud(s, maakRng(9))); assert.ok(M.kanZetten(s) && !M.heeftMatch(s)) }
  const t = M.nieuwSpel(LEVELS[0], maakRng(1)); M.schud(t, maakRng(2)); assert.ok(M.kanZetten(t) && !M.heeftMatch(t))
}

// 9. Sterren
{
  const s = M.nieuwSpel(LEVELS[0], maakRng(1))
  assert.equal(M.sterren(s), 0, 'niet gehaald: geen sterren')
  const [, twee, drie] = LEVELS[0].sterren
  const klaar = { ...s, stand: { 'kleur:0': 99 }, punten: drie }
  assert.equal(M.sterren(klaar), 3); assert.equal(M.sterren({ ...klaar, punten: twee }), 2); assert.equal(M.sterren({ ...klaar, punten: 1 }), 1)
}

// 10. Elk level is te halen: een simpele computerspeler (kiest steeds de zet die het meest helpt) speelt elk level met
//     vaste dobbelstenen en haalt het minstens één keer (de moeilijkste levels haalt hij lang niet altijd)
function waarde(oud, na) {
  const a = M.doelenStand(oud), b = M.doelenStand(na)
  let v = 0
  for (let i = 0; i < a.length; i++) v += (a[i].over - b[i].over) / Math.max(1, a[i].tot) * 1000
  const karY = sp => sp.cellen.reduce((t, c, i) => t + (c.s && c.s.kar ? Math.floor(i / sp.b) : 0), 0) + (sp.stand.kar || 0) * sp.h
  return v + (na.punten - oud.punten) / 50 + (karY(na) - karY(oud)) * 250
}
function speel(level, zaad) {
  const rng = maakRng(zaad)
  let s = M.nieuwSpel(level, rng)
  for (let stap = 1; !s.klaar && stap < 200; stap++) {
    let beste = null
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.b; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const r = M.zet(s, P(x, y), P(x + dx, y + dy), maakRng(zaad * 7 + stap))
      if (r.ok) { const v = waarde(s, r.spel); if (!beste || v > beste[0]) beste = [v, P(x, y), P(x + dx, y + dy)] }
    }
    if (!beste) return false
    s = M.zet(s, beste[1], beste[2], rng).spel
  }
  return M.gewonnen(s)
}
for (const lv of LEVELS) {
  let gehaald = false
  for (let z = 1; z <= 12 && !gehaald; z++) gehaald = speel(lv, z * 7919 + lv.nummer * 31)
  assert.ok(gehaald, 'level ' + lv.nummer + ' is te halen')
}

console.log('OK test-edelmijn')
