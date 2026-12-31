// test-geomon-samen.mjs (10 dec 2026, Marcel): samen lopen bij Geomon (geomonsamen.js).
//   - vlak bij elkaar (± 10 m): allebei zien ze dat de ander bij ze is; ver weg (300 m): niet
//   - er gaat geen plek over de lijn: alleen een vraag en een antwoord op slot, elke keer anders (v2, 31 dec 2026)
//   - wat je krijgt is niet terug te rekenen, en een vriend kan niet doen alsof hij bij je is (ook niet door terug te kaatsen)
//   - hoogstens 50 antwoorden per 10 minuten; na 75 seconden zonder antwoord is je vriend weer "weg"
import assert from 'node:assert/strict'
const S = await import(new URL('../../geomonsamen.js', import.meta.url))

// een nep-verbinding tussen twee telefoons (zoals paren.js)
function net() {
  const lui = { A: new Map(), B: new Map() }, verstuurd = []
  const maak = (ik, ander) => ({
    onlineVrienden: () => [ander],
    stuurNaar: (naar, soort, data) => { verstuurd.push({ van: ik, soort, data }); setTimeout(() => (lui[naar].get(soort) || []).forEach(f => f(data, ik)), 0); return 'ok' },
    opBericht: (soort, fn) => { const l = lui[ik].get(soort) || []; l.push(fn); lui[ik].set(soort, l); return () => {} },
  })
  return { a: maak('A', 'B'), b: maak('B', 'A'), verstuurd }
}
const wacht = ms => new Promise(r => setTimeout(r, ms))
let klok = 1_800_000_000_000
const nu = () => klok
const P = { lat: 52.09, lon: 5.12 }
const vlakbij = { lat: 52.09007, lon: 5.12005 }          // ± 9 m
const ver = { lat: 52.0927, lon: 5.12 }                  // ± 300 m

let n = net()
const A = S.maakSamen({ ikId: 'A', verbinding: n.a, nu }), B = S.maakSamen({ ikId: 'B', verbinding: n.b, nu })
B.positie(vlakbij); A.positie(P)
await wacht(80)
assert.equal(A.metgezel(), 'B', 'A ziet B'); assert.equal(B.metgezel(), 'A', 'B ziet A')
assert.ok(A.ikBaas('B') && !B.ikBaas('A'), 'het kleinste id is de baas')
assert.ok(n.verstuurd.some(m => m.soort === 'geomon-vraag') && n.verstuurd.some(m => m.soort === 'geomon-antwoord'))
for (const m of n.verstuurd) {
  assert.deepEqual(Object.keys(m.data).sort(), m.soort === 'geomon-vraag' ? ['n', 'x'] : ['l', 'n', 'z'])
  assert.ok(!JSON.stringify(m.data).includes('52.09'), 'geen plek over de lijn')
}
klok += S.BIJ_GELDIG + 1000
assert.equal(A.metgezel(), null, 'te lang niets: weer weg')

n = net()
const C = S.maakSamen({ ikId: 'A', verbinding: n.a, nu }), E = S.maakSamen({ ikId: 'B', verbinding: n.b, nu })
E.positie(ver); C.positie(P)
await wacht(80)
assert.equal(C.metgezel(), null, '300 m: niet samen'); assert.equal(E.metgezel(), null)

// ── Op slot ──
const vraag = (p, a = 'A', b = 'B') => S.maakVraag(p, a, b), antw = (p, x, ik = 'B', v = 'A') => S.maakAntwoord(p, x, ik, v)
const q1 = await vraag(P), q2 = await vraag(P); assert.notEqual(q1.x, q2.x, 'dezelfde plek, elke keer een andere vraag')
const a1 = await antw(vlakbij, q1.x), a2 = await antw(vlakbij, q1.x); assert.ok(await S.isPassend(q1.slot, a1))
assert.equal(new Set([...a1.l, a1.z, ...a2.l, a2.z]).size, 20, 'stilstaan zie je niet aan de antwoorden')
assert.equal(await S.isPassend(q2.slot, a1), false, 'een antwoord past alleen bij de vraag waar het bij hoort')
assert.equal(await S.isPassend(q1.slot, await antw(ver, q1.x)), false)
// terugrekenen: wie zelf alle vakjes probeert (zonder de sloten), vindt in vraag en antwoord niets terug
const m0 = S.vakVan(P.lat, P.lon), alles = new Set([q1.x, a1.z, ...a1.l])
for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (const [w, x] of [['A', 'B'], ['B', 'A']]) assert.ok(!alles.has(S.naarB64((await S.vakPunt(m0.x + dx, m0.y + dy, w, x)).slice(1, 33))))
// B doet alsof hij bij A is. Hij kaatst terug wat A zelf op zijn vraag antwoordde, of stuurt overal hetzelfde.
const vanA = await vraag(P), kaats = await antw(P, vanA.x, 'A', 'B')
assert.equal(await S.isPassend(vanA.slot, kaats), false, 'terugkaatsen werkt niet')
for (const nep of [{ z: vanA.x, l: Array(9).fill(vanA.x) }, { z: q2.x, l: Array(9).fill(q2.x) }, { z: S.naarB64(new Uint8Array(32)), l: Array(9).fill(S.naarB64(new Uint8Array(32))) }, { z: 'x', l: [] }, null, { z: a1.z, l: a1.l.slice(1) }, { z: a1.z, l: 'lijst' }]) assert.equal(await S.isPassend(vanA.slot, nep), false)
for (const x of [undefined, 'rommel', S.naarB64(new Uint8Array(32).fill(255)), 5]) assert.equal(await antw(P, x), null, 'geen geldige vraag: geen antwoord')
// het punt klopt met wat de browser zelf een geldig punt vindt, en is per vriend en per kant anders
const punten = await Promise.all([[1, 2, 'A', 'B'], [1, 2, 'B', 'A'], [1, 2, 'A', 'C'], [1, 3, 'A', 'B']].map(x => S.vakPunt(...x)))
for (const x of punten) await crypto.subtle.importKey('raw', x, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
assert.equal(new Set(punten.map(x => S.naarB64(x))).size, 4)
// hoogstens 50 antwoorden in 10 minuten, en niet sneller dan een per 6 seconden
n = net(); const Z = S.maakSamen({ ikId: 'A', verbinding: n.a, nu }); Z.positie(P); await wacht(20)
const tel = () => n.verstuurd.filter(m => m.soort === 'geomon-antwoord').length
for (let i = 0; i < 70; i++) { n.b.stuurNaar('A', 'geomon-vraag', { n: 'x' + i, x: q1.x }); if (i % 2) klok += S.ANTWOORD_MIN + 1; await wacht(6) }
await wacht(200); assert.ok(tel() > 25 && tel() <= 36, 'te snel = geen antwoord (' + tel() + ')')
for (let i = 0; i < 40; i++) { n.b.stuurNaar('A', 'geomon-vraag', { n: 'y' + i, x: q1.x }); klok += S.ANTWOORD_MIN + 1; await wacht(6) }
await wacht(200); assert.equal(tel(), S.ANTWOORD_MAX, 'na 50 is het op')
assert.equal(Z.metgezel(), null, 'vragen alleen maakt je nog niet "bij elkaar"')
console.log('geomonsamen: goed')
