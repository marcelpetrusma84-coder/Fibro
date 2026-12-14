// test-geomon-moe.mjs (14 dec 2026, Marcel): 😴 Moe (geomon.js v22) en de tekeningetjes bij zijn hoofd (geomonsymbool.js).
//   - een nieuwe geomon is uitgerust (moe 0); oude standen zonder moe: 0
//   - vrij wordt hij langzaam moe, in het hok slaapt hij bij; in de opslag verandert niets; nooit onder 0 of boven 100
//   - spelen, penalty (tuin meer dan binnen), oefenen en vechten maken moe
//   - vanaf 75: stemming 'moe' (na honger en vies); doodmoe is nooit 'blij'
//   - het tekeningetje: alleen blij ✨ en moe 💤 (ook als hij in zijn hok slaapt); honger, vies, verdrietig en gewoon: niets
import assert from 'node:assert/strict'
const G = await import(new URL('../../geomon.js', import.meta.url))
const Y = await import(new URL('../../geomonsymbool.js', import.meta.url))

const NU = Date.parse('2026-12-14T18:00:00Z'), UUR = 3600000
assert.equal(G.nieuweGeomon('kikker', NU).moe, 0)
const oud = G.leesStand(JSON.stringify({ versie: 1, geomon: [{ id: 'a', soort: 'kikker', buik: 50, blij: 50, schoon: 50, leven: 100, bijgewerkt: NU }], actief: 'a' }), NU)
assert.equal(oud.geomon[0].moe, 0, 'oude stand: uitgerust')

const mon = (id, x = {}) => ({ id, soort: 'kikker', level: 3, xp: 0, leven: 100, buik: 90, blij: 90, schoon: 90, moe: 40, bijgewerkt: NU, ...x })
// vrij: moe erbij; in het hok: bijslapen
assert.equal(G.verval(mon('a'), NU + 2 * UUR, false).moe, 40 + 2 * G.MOE_PER_UUR.vrij)
assert.equal(G.verval(mon('a'), NU + 2 * UUR, true).moe, 40 + 2 * G.MOE_PER_UUR.verblijf)
assert.equal(G.verval(mon('a'), NU + 10 * UUR, true).moe, 0, 'niet onder 0')
assert.equal(G.verval(mon('a', { moe: 98 }), NU + 10 * UUR, false).moe, 100, 'niet boven 100')
assert.ok(G.MOE_PER_UUR.vrij > 0 && G.MOE_PER_UUR.verblijf < 0)
// de opslag (meer dan 6): die slapen en veranderen niet
const team7 = { versie: 1, geomon: Array.from({ length: 7 }, (_, i) => mon('g' + i)), actief: 'g0', vrij: true }
const later = G.bijwerken(team7, NU + 3 * UUR)
assert.equal(later.geomon[0].moe, 40 + 3 * G.MOE_PER_UUR.vrij, 'actief en vrij: moe')
const opslag = G.opslagVan(later)
assert.ok(opslag.length >= 1 && opslag.every(g => g.moe === 40), 'opslag: verandert niet')

// activiteiten
const st = { versie: 1, geomon: [mon('a'), mon('b')], actief: 'a', vrij: true }
assert.ok(G.verzorg(st, 'spelen', NU).geomon[0].moe > 40)
const binnen = G.naPenalty(st, 'woonkamer', NU).geomon[0].moe, buiten = G.naPenalty(st, 'tuin', NU).geomon[0].moe
assert.ok(binnen > 40 && buiten > binnen, 'penalty: moe, in de tuin meer')
assert.ok(G.naOefenen(st, ['a', 'b'], NU).geomon.every(g => g.moe > 40), 'oefenen: allebei moe')
assert.equal(G.naGevecht(st, 'a', { leven: 50, xp: 0 }, NU).st.geomon[0].moe, 40 + G.MOE_NA_GEVECHT, 'vechten: moe')
assert.equal(G.verzorg(st, 'liefde', NU).geomon[0].moe, 40, 'aaien: niet moe')

// stemming
assert.equal(G.stemming(mon('a', { moe: 80 })), 'moe')
assert.equal(G.stemming(mon('a', { moe: 74 })), 'gewoon', 'nog net niet moe, maar ook niet stralend blij')
assert.equal(G.stemming(mon('a', { moe: 49 })), 'blij', 'uitgerust genoeg (en verder alles goed): blij')
assert.equal(G.stemming(mon('a', { moe: 90, buik: 10 })), 'honger', 'honger gaat voor')
assert.equal(G.stemming(mon('a', { moe: 90, schoon: 10 })), 'vies', 'vies gaat voor')
assert.equal(G.stemming(mon('a', { moe: 90, blij: 10 })), 'moe', 'moe gaat voor verdrietig')

// tekeningetjes
assert.equal(Y.symboolVoor(mon('a', { moe: 0 })), 'blij')
assert.equal(Y.symboolVoor(mon('a', { moe: 80 })), 'moe')
assert.equal(Y.symboolVoor(mon('a', { buik: 10 })), null, 'honger: geen tekeningetje')
assert.equal(Y.symboolVoor(mon('a', { schoon: 10 })), null, 'vies: geen tekeningetje')
assert.equal(Y.symboolVoor(mon('a', { blij: 10, moe: 0 })), null, 'verdrietig: geen tekeningetje')
assert.equal(Y.symboolVoor(mon('a', { moe: 80 }), { inHok: true }), 'moe')
assert.equal(Y.symboolVoor(mon('a', { blij: 50, moe: 0 })), null, 'gewoon: niets')
assert.equal(Y.symboolVoor(mon('a', { moe: 30 }), { inHok: true }), 'slaapt', 'in zijn hok: hij slaapt')
assert.equal(Y.symboolVoor(mon('a', { moe: 0 }), { inHok: true }), 'blij', 'uitgeslapen in het hok: blij')
assert.equal(Y.symboolVoor(mon('a', { buik: 10, moe: 30 }), { inHok: true }), null, 'met honger: geen Z\'s')
assert.equal(Y.symboolVoor(null), null)
for (const n of ['blij', 'moe', 'slaapt']) assert.ok(Y.SYMBOLEN[n].startsWith('<svg'), n)
assert.deepEqual(Object.keys(Y.SYMBOLEN).sort(), ['blij', 'moe', 'slaapt'], 'alleen blij en moe')
assert.ok(!Y.SYMBOLEN.moe.includes('<circle'), 'moe: alleen Z\'s (geen belletje)')
assert.ok(Y.SYMBOOL_CSS.includes('prefers-reduced-motion'))
console.log('test-geomon-moe: goed')
