// test-geomon-samen.mjs (10 dec 2026, Marcel): samen lopen bij Geomon (geomonsamen.js).
//   - vlak bij elkaar (± 10 m): allebei zien ze dat de ander bij ze is; ver weg (300 m): niet
//   - er gaat geen plek over de lijn: alleen een code van 32 tekens
//   - de code is per vriendenpaar en per tijdvak anders
//   - na 75 seconden zonder code is je vriend weer "weg"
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
for (const m of n.verstuurd) {
  assert.deepEqual(Object.keys(m.data), ['c']); assert.match(m.data.c, /^[0-9a-f]{32}$/)
  assert.ok(!JSON.stringify(m.data).includes('52.09'), 'geen plek over de lijn')
}
klok += S.BIJ_GELDIG + 1000
assert.equal(A.metgezel(), null, 'te lang niets: weer weg')

n = net()
const C = S.maakSamen({ ikId: 'A', verbinding: n.a, nu }), E = S.maakSamen({ ikId: 'B', verbinding: n.b, nu })
E.positie(ver); C.positie(P)
await wacht(80)
assert.equal(C.metgezel(), null, '300 m: niet samen'); assert.equal(E.metgezel(), null)

const v = S.vakVan(P.lat, P.lon), t = S.tijdvakVan(klok)
assert.notEqual(await S.vakCode(v.x, v.y, t, 'A|B'), await S.vakCode(v.x, v.y, t, 'A|C'), 'per paar anders')
assert.notEqual(await S.vakCode(v.x, v.y, t, 'A|B'), await S.vakCode(v.x, v.y, t + 1, 'A|B'), 'per tijdvak anders')
console.log('geomonsamen: goed')
