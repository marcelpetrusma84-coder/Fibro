// test-geomon-sfeer.mjs (5 dec 2026, Marcel): de sfeer op de Geomon-radar (geomonsfeer.js).
//   - de stand van de zon: 's middags in de zomer hoog, 's nachts onder de horizon; dagdeel dag / schemer / nacht
//   - v4 (12 dec 2026): het weer van het dichtstbijzijnde KNMI-station: zon, bewolkt, mist, regen, sneeuw, onweer
//   - het weer ophalen via weer-ophalen: je plek gaat niet mee, 10 minuten bewaard (gedeeld met de weer-widget),
//     het laatste lijstje als het even niet lukt, en niets ver van een station of zonder inloggen
import assert from 'node:assert/strict'
const S = await import(new URL('../../geomonsfeer.js', import.meta.url))

// ---- de zon (Utrecht) ----
const U = [52.09, 5.12]
const zomerMiddag = S.zonHoogte(new Date('2026-06-21T11:40:00Z'), ...U)
assert.ok(zomerMiddag > 58 && zomerMiddag < 63, 'zomer, midden op de dag: ~61 graden (' + zomerMiddag.toFixed(1) + ')')
const winterMiddag = S.zonHoogte(new Date('2026-12-21T11:40:00Z'), ...U)
assert.ok(winterMiddag > 12 && winterMiddag < 16, 'winter, midden op de dag: ~14 graden (' + winterMiddag.toFixed(1) + ')')
assert.ok(S.zonHoogte(new Date('2026-12-05T23:00:00Z'), ...U) < -30, 'midden in de nacht: diep onder de horizon')
// zonsondergang op 5 december in Utrecht: rond 15:28 UTC (16:28 bij ons)
assert.ok(S.zonHoogte(new Date('2026-12-05T15:10:00Z'), ...U) > 0 && S.zonHoogte(new Date('2026-12-05T15:50:00Z'), ...U) < 0, 'zonsondergang rond 16:30')

assert.equal(S.dagdeel(40).naam, 'dag'); assert.equal(S.dagdeel(40).nacht, 0)
assert.equal(S.dagdeel(0).naam, 'schemer'); assert.ok(S.dagdeel(0).gloed > 0.8, 'oranje rond de horizon')
assert.equal(S.dagdeel(-20).naam, 'nacht'); assert.equal(S.dagdeel(-20).nacht, 1); assert.equal(S.dagdeel(-20).gloed, 0)
assert.ok(S.dagdeel(-3).nacht > 0.3 && S.dagdeel(-3).nacht < 0.7, 'schemer: half donker')

// ---- het weer (v4: van het KNMI-station dat het dichtst bij is) ----
const st = (extra) => ({ id: 'x', naam: 'X', lat: 52.1, lon: 5.18, t: 8, wind: 5, richting: 250, regen: 0, vocht: 80, ww: null, wolken: null, ...extra })
assert.equal(S.weerVanStation(st({ wolken: 1 })), 'zon')
assert.equal(S.weerVanStation(st({ wolken: 7 })), 'bewolkt')
assert.equal(S.weerVanStation(st({ wolken: 9 })), 'mist', 'n = 9: de lucht is niet te zien')
assert.equal(S.weerVanStation(st({ ww: 33 })), 'mist')
assert.equal(S.weerVanStation(st({ ww: 61, regen: 1.2 })), 'regen')
assert.equal(S.weerVanStation(st({ ww: 81 })), 'regen', 'buien')
assert.equal(S.weerVanStation(st({ ww: 52 })), 'regen', 'motregen')
assert.equal(S.weerVanStation(st({ ww: 72 })), 'sneeuw')
assert.equal(S.weerVanStation(st({ ww: 92 })), 'onweer')
assert.equal(S.weerVanStation(st({ regen: 0.4 })), 'regen', 'zonder ww: uit de regen')
assert.equal(S.weerVanStation(st({ regen: 0.4, t: -1 })), 'sneeuw', 'zonder ww, regen bij vorst: sneeuw')
assert.equal(S.weerVanStation(null), 'zon')
assert.deepEqual(S.sfeerWeer(st({ ww: 63, regen: 2, wolken: 8, wind: 6, richting: 200 })), { weer: 'regen', wolken: 100, wind: 21.6, richting: 200 },
  'wolken in achtsten -> procent, wind in m/s -> km/u')
assert.equal(S.sfeerWeer(st({ wolken: 4 })).wolken, 50)
assert.equal(S.sfeerWeer(st({})).wolken, 20, 'zonder bewolking: een paar wolkjes')

// ---- ophalen ----
const opslag = (() => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m } })()
const STATIONS = [
  { id: '06260', naam: 'De Bilt', lat: 52.1, lon: 5.18, t: -2, wind: 3, richting: 90, regen: 0.6, vocht: 95, ww: 71, wolken: 8 },
  { id: '06380', naam: 'Maastricht', lat: 50.91, lon: 5.77, t: 6, wind: 2, richting: 180, regen: 0, vocht: 70, ww: null, wolken: 2 },
  { id: '06320', naam: 'Zee', lat: 52.5, lon: 3.3, t: null, wind: 15, richting: 270 },
]
let vragen = []
const nep = async (url, opt) => { vragen.push([url, opt]); return { ok: true, json: async () => ({ ok: true, tijd: 1000, stations: STATIONS }) } }
const pas = async () => 'pasje'
let w = await S.haalWeer(52.0934, 5.1179, { fetch: nep, opslag, nu: 1000, pas })
assert.deepEqual(w, { weer: 'sneeuw', wolken: 100, wind: 10.8, richting: 90 }, 'Utrecht: het station De Bilt')
assert.equal(vragen.length, 1)
assert.match(vragen[0][0], /\/functions\/v1\/weer-ophalen$/, 'via de server van Stekky (weer-ophalen)')
assert.doesNotMatch(vragen[0][0] + vragen[0][1].body, /52\.0|5\.1/, 'je plek gaat nooit mee')
assert.equal(vragen[0][1].body, '{}')
assert.ok(JSON.parse(opslag.getItem('fibro_weerdata')).stations.length === 3, 'hetzelfde lijstje als de weer-widget')
w = await S.haalWeer(50.85, 5.69, { fetch: nep, opslag, nu: 1000 + 5 * 60e3, pas })
assert.equal(vragen.length, 1, 'binnen 10 minuten: uit het geheugen'); assert.equal(w.weer, 'zon', 'Maastricht')
await S.haalWeer(52.09, 5.12, { fetch: nep, opslag, nu: 1000 + 11 * 60e3, pas })
assert.equal(vragen.length, 2, 'na 10 minuten: opnieuw')
assert.equal(await S.haalWeer(48.85, 2.35, { fetch: nep, opslag, nu: 1000 + 12 * 60e3, pas }), null, 'Parijs: te ver van een KNMI-station')
// lukt het niet, dan het laatste lijstje (tot 2 uur oud)
const kapot = async () => ({ ok: false, json: async () => ({ ok: false, reden: 'niet bereikbaar' }) })
assert.equal((await S.haalWeer(52.09, 5.12, { fetch: kapot, opslag, nu: 1000 + 60 * 60e3, pas }))?.weer, 'sneeuw', 'mislukt: het laatste lijstje')
assert.equal(await S.haalWeer(52.09, 5.12, { fetch: kapot, opslag, nu: 1000 + 3 * 60 * 60e3, pas }), null, 'te oud: geen weer')
assert.equal(await S.haalWeer(52, 5, { fetch: async () => { throw new Error('offline') }, opslag: null, pas }), null, 'offline: geen weer')
assert.equal(await S.haalWeer(52, 5, { fetch: nep, opslag: null, pas: async () => null }), null, 'niet ingelogd: geen weer')
assert.equal(await S.haalWeer(NaN, 5, { fetch: nep, opslag: null, pas }), null)
// de radar en een gevecht tegelijk: één vraag
vragen = []
const traag = async (u, o) => { vragen.push([u, o]); await new Promise(z => setTimeout(z, 20)); return { ok: true, json: async () => ({ ok: true, tijd: 9, stations: STATIONS }) } }
await Promise.all([S.haalWeer(52.1, 5.1, { fetch: traag, opslag: null, nu: 9, pas }), S.haalWeer(52.1, 5.1, { fetch: traag, opslag: null, nu: 9, pas })])
assert.equal(vragen.length, 1, 'twee tegelijk: één vraag aan de server')

console.log('test-geomon-sfeer: zon, dagdeel en weer kloppen')
