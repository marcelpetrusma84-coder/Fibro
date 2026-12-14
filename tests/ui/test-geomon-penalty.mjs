// test-geomon-penalty.mjs (14 dec 2026, Marcel): 🎾 Spelen = penalty's schieten (geomonpenalty.js, geomon.js v21).
//   - vijf schoten; je geomon duikt willekeurig links, midden of rechts; dezelfde kant = tegengehouden, anders goal
//   - na vijf schoten kun je niet meer schieten; de stand klopt
//   - de bal gaat binnen het doel; de plaatjes bestaan
//   - na het spel: woonkamer blijer (niet viezer); achtertuin nog blijer, maar viezer; allebei wat hongeriger
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const P = await import(new URL('../../geomonpenalty.js', import.meta.url))
const G = await import(new URL('../../geomon.js', import.meta.url))

assert.deepEqual(P.RICHTINGEN, ['links', 'midden', 'rechts'])
assert.equal(P.SCHOTEN, 5)
// de keeper kiest met rnd: 0..⅓ links, ⅓..⅔ midden, daarboven rechts
const met = v => () => v
assert.equal(P.schiet(P.nieuwSpel('tuin'), 'links', met(0.1)).schot.duik, 'links')
assert.equal(P.schiet(P.nieuwSpel('tuin'), 'links', met(0.5)).schot.duik, 'midden')
assert.equal(P.schiet(P.nieuwSpel('tuin'), 'links', met(0.99)).schot.duik, 'rechts')
assert.equal(P.schiet(P.nieuwSpel('tuin'), 'links', met(1)).schot.duik, 'rechts', 'nooit buiten de drie')
assert.equal(P.schiet(P.nieuwSpel('tuin'), 'links', met(0.1)).schot.raak, false, 'dezelfde kant: tegengehouden')
assert.equal(P.schiet(P.nieuwSpel('tuin'), 'rechts', met(0.1)).schot.raak, true, 'andere kant: goal')
assert.throws(() => P.schiet(P.nieuwSpel('tuin'), 'boven'))
assert.equal(P.nieuwSpel('zolder').plek, 'woonkamer', 'onbekende plek: de woonkamer')

// een heel spel
let spel = P.nieuwSpel('woonkamer')
const keeper = [0.1, 0.5, 0.9, 0.1, 0.5]
for (const [i, r] of ['links', 'links', 'rechts', 'midden', 'midden'].entries()) spel = P.schiet(spel, r, met(keeper[i])).spel
assert.equal(P.klaar(spel), true)
assert.deepEqual(P.stand(spel), { goals: 2, gestopt: 3, over: 0 })
assert.equal(P.schiet(spel, 'links').schot, null, 'na vijf: niet meer schieten')
// eerlijk: elke kant even vaak (ongeveer)
const tel = { links: 0, midden: 0, rechts: 0 }
for (let i = 0; i < 3000; i++) tel[P.schiet(P.nieuwSpel('tuin'), 'links').schot.duik]++
for (const k of P.RICHTINGEN) assert.ok(tel[k] > 850 && tel[k] < 1150, k + ': ' + tel[k])

// de bal gaat het doel in; de plaatjes bestaan
for (const [plek, p] of Object.entries(P.PLEKKEN)) {
  for (const r of P.RICHTINGEN) {
    const d = P.doelPunt(plek, r)
    assert.ok(d.x > p.doel.links && d.x < p.doel.rechts && d.y > p.doel.boven && d.y < p.doel.onder, plek + ' ' + r)
  }
  assert.ok(p.stip.y > p.doel.onder, 'de stip ligt vóór het doel')
  assert.ok(existsSync(new URL('../../assets/geomon/penalty/' + plek + '.webp', import.meta.url)), plek + '.webp')
  assert.ok(p.plaatje.includes('?v='), 'met ?v= (de telefoon bewaart het)')
}

// wat het doet met je geomon
const NU = Date.parse('2026-12-14T13:00:00Z')
const mon = (id, extra = {}) => ({ id, soort: 'kikker', level: 3, xp: 4, leven: 80, buik: 60, blij: 50, schoon: 70, bijgewerkt: NU, ...extra })
const st = { versie: 1, geomon: [mon('a'), mon('b')], actief: 'a', vrij: true, munten: 3 }
const binnen = G.naPenalty(st, 'woonkamer', NU).geomon, buiten = G.naPenalty(st, 'tuin', NU).geomon
assert.ok(binnen[0].blij > 50 && binnen[0].schoon === 70 && binnen[0].buik < 60, 'woonkamer: blijer, niet viezer, wat hongeriger')
assert.ok(buiten[0].blij > binnen[0].blij, 'achtertuin: blijer dan binnen')
assert.ok(buiten[0].schoon < binnen[0].schoon, 'achtertuin: viezer dan binnen')
assert.ok(buiten[0].buik < 60)
assert.deepEqual(binnen[1], { ...st.geomon[1], moe: 0 }, 'alleen je actieve geomon (de ander krijgt alleen een moe-waarde erbij: 0)')
assert.equal(binnen[0].xp, 4, 'geen ervaring'); assert.equal(binnen[0].leven, 80)
assert.throws(() => G.naPenalty(st, 'zolder', NU))
const vol = G.naPenalty({ ...st, geomon: [mon('a', { blij: 95, schoon: 10 })] }, 'tuin', NU).geomon[0]
assert.equal(vol.blij, 100); assert.equal(vol.schoon, 0)
console.log('test-geomon-penalty: goed')
