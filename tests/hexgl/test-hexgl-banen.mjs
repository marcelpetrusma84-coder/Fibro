// test-hexgl-banen.mjs (28 dec 2026) - de banen van HexGP 🏁 (hexgl-banen.js): Neonstad en acht andere brede banen. Zijn ze breed,
// zijn de bochten ruim, komt een baan nergens te dicht langs zichzelf, en klopt de botsing- en hoogtekaart?
//   node tests/hexgl/test-hexgl-banen.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as B from '../../hexgl-banen.js'
import * as H from '../../hexgl.js'
import { LIJN as STAD } from '../../hexgl-baan.js?v=1'   // (hetzelfde adres als hexgl-banen.js, anders is het voor Node een ander bestand)
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const lees = f => readFileSync(path.join(REPO, f), 'utf8')
let n = 0
const ok = (v, wat) => { assert.ok(v, wat); n++ }

ok(B.BANEN.length === 9 && B.BANEN[0].id === 'stad' && new Set(B.BANEN.map(b => b.id)).size === 9, 'negen banen, Neonstad eerst')
ok(B.LIJN === B.lijnVan('stad').lijn && B.baanVan('bestaat-niet').id === 'stad' && B.leesBaan(null) === 'stad', 'begin en onbekend = Neonstad')
// 29 dec 2026 (Marcel): Neonstad is even breed als de andere banen, en de weg loopt nog precies waar hij liep
{
  const l = B.LIJN, S = STAD
  ok(l.length === S.length && l.every((p, i) => p[0] === S[i][0] && p[2] === S[i][2] && p[1] - S[i][1] > -12 && p[1] - S[i][1] < 117), 'Neonstad: dezelfde weg, met bulten erop (30 dec 2026)')
  ok(l.every(p => p[3] === 88) && B.zijwegVan('stad') === null && l.some(p => Math.abs(p[4]) > 0.1), 'Neonstad: breed en met schuine bochten')
  const { botsing } = B.maakKaart(B.BAAN, l), px = v => Math.round(B.KAART / 2 + v * B.RATIO); let vrij = true, bij = 1e9
  l.forEach((p, i) => { const [zx, zz] = H.zijkant(l, i); for (const o of [-82, 0, 82]) if (botsing.getPixel(px(p[0] + zx * o), px(p[2] + zz * o)).r !== 255) vrij = false; for (let j = i + 20; j < l.length - 20 + Math.min(0, i - 20); j++) bij = Math.min(bij, Math.hypot(p[0] - l[j][0], p[2] - l[j][2])) })
  ok(vrij, 'Neonstad: overal ruimte tot vlak bij de rand'); ok(bij > 2 * 88 + 30, 'Neonstad: de weg raakt zichzelf nergens (' + Math.round(bij) + ')')
  ok(B.boostPlekken(B.BAAN, l.length).length === 12, 'Neonstad: twaalf versnellingsstroken, zoals in HexGL')
}
ok(B.tempoFactor('stad', 0) === 1 && B.tempoFactor('stad', 1) === 1, 'Neonstad telt zoals altijd')

for (const b of B.BANEN.slice(1)) {
  B.zetBaan(b.id)
  const lijn = B.LIJN, N = lijn.length
  ok(B.BAAN === b && lijn !== B.lijnVan('stad').lijn && N > 400 && B.LENGTE > 18000, b.id + ': zetBaan verandert LIJN en LENGTE')
  ok(b.half >= 80 && lijn.every(p => p.length === 5 && p[3] === b.half), b.id + ': meer dan twee keer zo breed als Neonstad')
  ok(lijn.every((p, i) => { const q = lijn[(i + 1) % N], d = Math.hypot(q[0] - p[0], q[2] - p[2]); return d > 30 && d < 50 && Math.abs(q[1] - p[1]) < 28.5 }), b.id + ': een gesloten lus zonder sprongen, nergens te steil')
  const R = Math.min(...H.bochtStralen(lijn))
  ok(R > 400, b.id + ': ruime bochten (straal ' + Math.round(R) + ', Neonstad ' + Math.round(Math.min(...H.bochtStralen(STAD))) + ')')
  ok(lijn.every(p => Math.abs(p[0]) + b.half + B.RAND + 20 < 3000 && Math.abs(p[2]) + b.half + B.RAND + 20 < 3000), b.id + ': past op de kaart')
  let dicht = Infinity
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (Math.min(j - i, N - j + i) > 35) dicht = Math.min(dicht, Math.hypot(lijn[i][0] - lijn[j][0], lijn[i][2] - lijn[j][2]))
  ok(dicht > 2 * b.half + 300, b.id + ': nergens te dicht langs zichzelf (' + Math.round(dicht) + ')')
  ok(Math.abs(Math.atan2(lijn[1][0] - lijn[0][0], lijn[1][2] - lijn[0][2])) < 0.03, b.id + ': bij de start recht vooruit')

  // de kaart, zoals ShipControls en Gameplay hem lezen
  const { botsing, hoogte } = B.maakKaart(b, lijn, B.zijwegVan(b.id)), px = v => 1024 + v * B.RATIO
  const op = (i, o) => { const p = lijn[(i + N) % N], [zx, zz] = H.zijkant(lijn, (i + N) % N); return [p[0] + zx * o, p[2] + zz * o] }
  const kleur = (i, o) => { const [x, z] = op(i, o); return botsing.getPixel(Math.round(px(x)), Math.round(px(z))) }
  let goed = true, ver = true
  const naast = (i, o) => { const [x, z] = op(i, o); return (B.zijwegVan(b.id) || []).some(p => Math.hypot(p[0] - x, p[2] - z) < p[3] + B.RAND + 20) }   // (bij een splitsing is daar de andere weg)
  for (let i = 0; i < N; i++) for (const k of [-1, 1]) {
    if (kleur(i, 0).r !== 255 || kleur(i, (b.half - 8) * k).r !== 255) goed = false
    if (B.vormenVan(b.id).dicht(i) || B.vormenVan(b.id).dicht(i - 1) || B.vormenVan(b.id).dicht(i + 1)) continue   // (een dichte buis heeft geen rand)
    if (naast(i, (b.half + 8) * k) || naast(i, (b.half + 60) * k)) continue
    if (!(kleur(i, (b.half + 8) * k).r < 255) || !(kleur(i, (b.half + 60) * k).r < kleur(i, (b.half + 20) * k).r)) ver = false
  }
  ok(goed, b.id + ': overal over de hele breedte baan'); ok(ver, b.id + ': daarnaast de rand, die langzaam afloopt')
  ok(lijn.every(p => Math.abs(hoogte.getPixelFBilinear(px(p[0]), px(p[2])) / 10 + 4 - p[1]) < 1), b.id + ': de hoogte klopt met de lijn')
  const cps = []; for (let i = 0; i < N; i++) { const c = kleur(i, 0); if (c.g === 255 && c.b < 250 && cps.at(-1) !== c.b) cps.push(c.b) }
  ok(cps.join() === '0,1,2' && kleur(B.START_PUNT, 0).b === 0 && kleur(0, 0).b === 255, b.id + ': de drie checkpoints op volgorde, de streep net na de start')
  ok(B.boostPlekken(b, N).length >= 3 && B.boostPlekken(b, N).every(p => { const c = kleur(p.index, p.baan); return c.r === 255 && c.g === 0 }), b.id + ': de versnellingsstroken')
  const [bx, bz] = op(50, b.half + 40), plek = { x: bx, y: 0, z: bz }; botsing.duwTerug(plek)
  const af = Math.min(...lijn.map(p => Math.hypot(p[0] - plek.x, p[2] - plek.z)))
  ok(Math.abs(af - b.half - 4) < 8, b.id + ': door de rand geschoten = terug tot op de rand (' + Math.round(af - b.half) + ')')
  const midden = { x: lijn[9][0], y: 0, z: lijn[9][2] }; botsing.duwTerug(midden); ok(midden.x === lijn[9][0] && midden.z === lijn[9][2], b.id + ': op de baan duwt er niets')

  // 29 dec 2026: schuine bochten, en de kaart is aan de buitenkant ook echt hoger
  const hel = lijn.map(p => p[4]), schuinst = hel.reduce((m, v, i) => Math.abs(v) > Math.abs(hel[m]) ? i : m, 0), y = o => { const [x, z] = op(schuinst, o); return hoogte.getPixelFBilinear(px(x), px(z)) / 10 + 4 }
  ok(Math.abs(hel[schuinst]) > 0.08 && Math.abs(hel[schuinst]) <= b.kantel && lijn.slice(0, 8).every(p => p[4] === 0), b.id + ': schuine bochten, recht bij de start')
  ok(Math.abs((y(60) - y(-60)) / 120 - hel[schuinst]) < 0.03, b.id + ': de hoogtekaart helt mee')
  const a0 = lijn[(schuinst - 4 + N) % N], a1 = lijn[schuinst], a2 = lijn[(schuinst + 4) % N], links = (a2[0] - a1[0]) * (a1[2] - a0[2]) - (a2[2] - a1[2]) * (a1[0] - a0[0]) > 0
  ok(links === hel[schuinst] < 0, b.id + ': de buitenkant van de bocht is hoog')
  if (b.zijweg) {
    const zij = B.zijwegVan(b.id), M = zij.length, i0 = Math.round(b.zijweg.van * N), i1 = Math.round(b.zijweg.tot * N); let i = i0, ver = 0
    for (const p of zij) { i = H.dichtstbij(lijn, p[0], p[2], i); ver = Math.max(ver, Math.hypot(p[0] - lijn[i][0], p[2] - lijn[i][2])) }
    ok(i === i1 && ver > b.half + b.zijweg.half + 100, b.id + ': de zijweg is echt een andere weg, en je plaats in de race loopt goed door (' + Math.round(ver) + ')')
    ok(Math.abs(M - (i1 - i0)) <= 6, b.id + ': beide wegen zijn ongeveer even lang (' + M + ' en ' + (i1 - i0) + ')')
    ok(zij.every((p, k) => !k || Math.abs(p[1] - zij[k - 1][1]) < 28.5) && [0, M - 1].every(k => Math.abs(zij[k][1] - lijn[k ? i1 : i0][1]) < 1), b.id + ': de zijweg sluit aan en is nergens te steil')
    ok(zij.every(p => botsing.getPixel(Math.round(px(p[0])), Math.round(px(p[2]))).r === 255 && Math.abs(hoogte.getPixelFBilinear(px(p[0]), px(p[2])) / 10 + 4 - p[1]) < 3), b.id + ': de zijweg staat op de kaart')
    ok(B.boostPlekken(b, N, M).length === 2 && B.boostPlekken(b, N, M).every(q => botsing.getPixel(Math.round(px(zij[q.index][0])), Math.round(px(zij[q.index][2]))).g === 0), b.id + ': versnelling op de zijweg')
  } else ok(B.zijwegVan(b.id) === null, b.id + ': geen zijweg')

  // de power-ups verder uit elkaar, en eerlijke punten
  ok(H.powerupPlekken(N, 80, 60, Math.round(14 * b.half / 40)).every(p => p.baan === 0 || (Math.abs(p.baan) >= 28 && Math.abs(p.baan) < b.half - 20)), b.id + ': de blokken op de baan')
  for (const k of [0, 1]) { const f = B.tempoFactor(b.id, k); ok(f > 0.5 && f < 1 && Math.abs(H.punten(b.par[k] / f, 1) - H.punten(B.BANEN[0].par[k], 1)) <= 1, b.id + ': even goed gereden = even veel punten') }
}
B.zetBaan('stad'); ok(B.LIJN === B.lijnVan('stad').lijn, 'terug naar Neonstad')

// ——— de huiden: de plaatjes uit Marcels ontwerpen (29 dec 2026) ———
{
  const fs = await import('node:fs'), bron = fs.readFileSync(new URL('../../hexgl-biomen.js', import.meta.url), 'utf8'), map = new URL('../../vendor/hexgl/textures.banen/', import.meta.url)
  const namen = [...bron.match(/HUIDEN = \{([^}]*)\}/)[1].matchAll(/(\w+):/g)].map(m => m[1])
  const maat = naam => { const d = fs.readFileSync(new URL(naam + '.webp', map)), i = d.indexOf('VP8 '); return [d.readUInt16LE(i + 14) & 16383, d.readUInt16LE(i + 16) & 16383] }
  // reclameborden (29 dec 2026): nooit op de weg, en geen naam die echt bestaat
  const Rec = await import('../../hexgl-reclame.js')
  ok(Object.keys(Rec.RECLAME).join() === 'stad,station,strand,woestijn,mars,maan' && Object.keys(Rec.RECLAME).every(k => Rec.RECLAME[k].merken.length === 8 && maat('reclame-' + k).join() === '1024,1024'), 'reclame: zes banen met elk een plaatje van acht borden')
  ok(!Object.keys(Rec.RECLAME).some(k => Rec.borden(k).some(i => ['SKYNAP', 'FLIPFIN', 'BOLTBARN'].includes(Rec.RECLAME[k].merken[i]))) && Rec.borden('stad').length === 7 && Rec.borden('jungle').length === 0, 'reclame: de drie namen die echt bestaan hangen er niet')
  for (const id of ['stad', 'strand', 'woestijn', 'mars', 'maan']) {
    const { lijn, zij } = B.lijnVan(id), half = B.baanVan(id).half, R = Rec.RECLAME[id], p = Rec.kiesPlekken({ lijn, zij, half, vormen: B.baanVan(id).vormen, ...R })
    ok(p.length >= R.aantal - 1 && p.every(q => lijn.concat(zij || []).every(w => [-1, 0, 1].every(e => Math.hypot(w[0] - q.x - q.ax * 95 * e, w[2] - q.z - q.az * 95 * e) >= (w[3] || half) + 12))), 'reclame ' + id + ': elk bord staat naast de weg')
    ok(p.every(q => { const w = lijn[q.i], a = lijn[(q.i - 13 + lijn.length) % lijn.length]; return q.nx * (a[0] - q.x) + q.nz * (a[2] - q.z) > 0 && q.nx * (w[0] - q.x) + q.nz * (w[2] - q.z) > 0 }), 'reclame ' + id + ': je ziet de voorkant als je eraan komt')
  }
  // hologrammen (29 dec 2026): naast de weg en niet voor een reclamebord; boven de weg hoog genoeg, en niet bij een sprong of looping
  const Holo = await import('../../hexgl-hologram.js')
  for (const id of ['stad', 'station', 'maan', 'mars']) {
    const { lijn, zij } = B.lijnVan(id), b = B.baanVan(id), h = Holo.HOLO[id], n0 = lijn.length, bo = Rec.kiesPlekken({ lijn, zij, half: b.half, vormen: b.vormen, ...Rec.RECLAME[id] }), p = Holo.holoPlekken({ id, lijn, zij, half: b.half, vormen: b.vormen, borden: bo })
    ok(h.wat.length === 4 && [...h.volgorde].sort().join() === '0,1,2,3' && p.length >= h.aantal - 1, 'hologram ' + id + ': vier soorten, genoeg plekken (' + p.length + ')')
    ok(p.every(q => lijn.concat(zij || []).every(w => Math.hypot(w[0] - q.x, w[2] - q.z) > (w[3] || b.half) + 40) && bo.every(r => Math.hypot(r.x - q.x, r.z - q.z) >= 300)), 'hologram ' + id + ': naast de weg, niet bij een bord')
    ok(Holo.BOVEN > B.WEG_ONDER + 20 && h.boven.concat((h.zij || []).map(z => z[0])).every(i => i > B.START_PUNT + 3 && i < n0 && !B.vormenVan(id).bij(i) && B.gatenVan(b, n0).every(([a, e]) => i < a - 5 || i > e + 5)), 'hologram ' + id + ': boven de weg alleen op een gewoon stuk')
    ok(fs.statSync(new URL('holo-' + id + '.webp', map)).size < 200000, 'hologram ' + id + ': een licht plaatje')
  }
  ok(namen.length === 32 && namen.concat(B.BANEN.map(b => 'weg-' + b.id)).every(k => maat(k).every(v => v > 0 && (v & (v - 1)) === 0)), 'huiden: allemaal een macht van twee (anders herhaalt een iPhone ze niet)')
  ok(B.BANEN.every(b => maat('kaart-' + b.id)[0] === 960), 'elke baan heeft een plaatje in het keuzescherm')
}

// ——— de trucs (29 dec 2026) ———
{
  const kaart = id => { const b = B.baanVan(id), l = B.lijnVan(id).lijn; return [b, l, B.maakKaart(b, l, B.zijwegVan(id)).botsing] }
  const schip = (p, o = 0, z = [0, 0]) => ({ dummy: { position: { x: p[0] + z[0] * o, y: p[1], z: p[2] + z[1] * o } }, speed: 7, maxSpeed: 7, boost: 0, boosterSpeed: 1.4 })
  const [w, wl, wk] = kaart('woestijn'), m = Math.round((w.wind.van + w.wind.tot) / 2 * wl.length), s = schip(wl[m]), v = { ...s.dummy.position }; wk.kracht(s, 1)
  const [zx, zz] = H.zijkant(wl, m), duw = (s.dummy.position.x - v.x) * zx + (s.dummy.position.z - v.z) * zz
  ok(Math.abs(duw - w.wind.kracht) < 0.02, 'Duinenrit: zijwind bij de ringen (' + duw.toFixed(2) + ')')
  const s2 = schip(wl[100]); wk.kracht(s2, 1); ok(s2.dummy.position.x === wl[100][0], 'Duinenrit: verderop waait het niet')
  const [g, gl, gk] = kaart('vulkaan'), i = Math.round(g.geisers[0] * gl.length); let t = 0; while (!B.spuit(t, 0)) t++
  B.KLOK.t = 0; const s3 = schip(gl[i]); gk.kracht(s3, 1); ok(s3.boost === 0, 'Vuurkrater: geen duw als de lava niet spuit')
  B.KLOK.t = t + 5; gk.kracht(s3, 1); ok(s3.boost === 1.4, 'Vuurkrater: een duw als hij spuit'); B.KLOK.t = 0
  const [y, yl] = kaart('ijs'), [a, e] = B.gatVan(y, yl.length); ok(e - a === 10 && B.gatVan(w, 500) === null && yl[(a + e) / 2][1] > yl[a - 12][1] + 40, 'Poolnacht: een schans met een gat erin')
  // de ruimte (29 dec 2026)
  const [o, ol] = kaart('maan'), [oa, oe] = B.gatVan(o, ol.length); ok(oe - oa === 16 && ol[(oa + oe) / 2][1] > ol[oa - 16][1] + 60, 'Maanbasis: een lange sprong over de krater')
  const [r, rl, rk] = kaart('station'), ri = Math.round(r.poorten[1] * rl.length), s5 = schip(rl[ri]); B.KLOK.t = 0; rk.kracht(s5, 1); ok(s5.boost === 1.4, 'Ruimtedok: een ring geeft altijd een duw')
  const s6 = schip(rl[ri + 8]); rk.kracht(s6, 1); ok(s6.boost === 0, 'Ruimtedok: buiten de ring niet')
  ok(rl.every((p, i) => rl.every((q, j) => { const v = Math.abs(i - j); return Math.min(v, rl.length - v) < 25 || Math.hypot(p[0] - q[0], p[2] - q[2]) > 700 })), 'Ruimtedok: de romp (330 aan elke kant) past nergens door zichzelf heen')
  const [d, dl] = kaart('strand'); ok(dl[Math.round(d.duik.op * dl.length)][1] < 270 && Math.min(...dl.slice(0, 250).map(p => p[1])) > 390, 'Koraalbaai: de weg gaat onder water')
}

// ——— hoge duinen met vering (30 dec 2026, hexgl-veer.js) ———
{
  const V = await import('../../hexgl-veer.js'), b = B.baanVan('woestijn'), { lijn } = B.lijnVan('woestijn'), n = lijn.length, f = V.maakHoogte(b.golven, n)
  const steil = lijn.map((p, i) => Math.atan(Math.abs(lijn[(i + 1) % n][1] - p[1]) / 40) * 57.3)
  ok(Math.max(...steil) > 30 && Math.max(...steil) < 36, 'duinen: tot ruim 30 graden steil (' + Math.round(Math.max(...steil)) + ')')
  ok(Math.max(...lijn.map(p => p[1])) - Math.min(...lijn.map(p => p[1])) > 400, 'duinen: echte hoogteverschillen')
  ok(b.golven.every(([s, h], i) => f(s) === h && s < n && (!i || s > b.golven[i - 1][0])) && Math.abs(f(n - 0.001) - f(0)) < 0.01, 'duinen: elke hoogte klopt, en de ronde sluit')
  ok(b.vormen.every(v => [...Array(v.tot - v.van + 5)].every((_, i) => f(v.van - 2 + i) === f(v.van))) && [...Array(9)].every((_, i) => f(i) === 0), 'duinen: vlak bij de start, de looping en de halve pijp')
  const k = B.maakKaart(b, lijn), m = i => { const p = lijn[i], q = lijn[i + 1]; return k.hoogte.getPixelFBilinear(1024 + (p[0] + q[0]) / 2 * B.RATIO, 1024 + (p[2] + q[2]) / 2 * B.RATIO) / 10 + 4 }
  ok([90, 105, 150, 330, 410].every(i => Math.abs(m(i) - 400 - f(i + 0.5)) < 0.1) && k.hoogte.veer.zwaar === V.VEER.zwaar, 'duinen: de hoogtekaart loopt vloeiend mee')
// alle banen (30 dec 2026): hoog, maar nergens te steil, en vlak bij de start, een looping, een buis en een sprong
  for (const b of B.BANEN) {
    const { lijn, zij } = B.lijnVan(b.id), n = lijn.length, f = V.maakHoogte(b.golven, n), hel = l => Math.max(...l.slice(1).map((p, i) => Math.abs(p[1] - l[i][1]) / Math.hypot(p[0] - l[i][0], p[2] - l[i][2]))), g = Math.atan(hel(lijn)) * 57.3
    ok(g > (b.id === 'station' ? 15 : 24) && g < 36 && (!zij || hel(zij) < 0.72), b.id + ': hoge heuvels, nergens te steil (' + Math.round(g) + ' graden)')
    const vlak = (a, e) => { for (let i = a; i <= e; i++) if (f(i) !== f(a)) return false; return true }
    ok(vlak(0, 8) && b.vormen.every(v => vlak(v.van - 2, v.tot + 1)) && (b.schansen || []).every(q => vlak(q.op - q.lang / 2, q.op + q.lang / 2)) && [b.sprong, b.duik].every(q => !q || vlak(Math.round(q.op * n) - q.lang / 2, Math.round(q.op * n) + q.lang / 2)), b.id + ': vlak waar het moet')
    ok(!b.zijweg || [b.zijweg.van, b.zijweg.tot].every(q => vlak(Math.round(q * n) - 5, Math.round(q * n) + 5)), b.id + ': vlak bij een splitsing')
    ok(b.veer.omlaag > 0, b.id + ': bergaf harder')
  }
}

// ——— de vormen (29 dec 2026): looping, buis, halve pijp, kombocht; ringen en laadstroken ———
{
  const alle = {}, ver = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  for (const b of B.BANEN) {
    const { lijn, zij } = B.lijnVan(b.id), n = lijn.length, V = B.vormenVan(b.id), om = (i, j) => { const d = Math.abs(i - j) % n; return Math.min(d, n - d) }
    for (const v of V.lijst) {
      alle[v.soort] = (alle[v.soort] || 0) + 1; const naam = b.id + ' ' + v.soort + ': '
      const vrij = i => i < v.van - 1 || i > v.tot + 1
      ok(v.van > B.START_PUNT + 3 && v.tot < n - 5 && B.boostPlekken(b, n).every(p => vrij(p.index)) && B.gatenVan(b, n).every(([p, q]) => q < v.van || p > v.tot), naam + 'niet op de start, een versnelling of een schans')
      ok(!b.zijweg || v.tot < b.zijweg.van * n || v.van > b.zijweg.tot * n, naam + 'niet op een splitsing'); ok(!b.duik || Math.abs(b.duik.op * n - v.van) > b.duik.lang / 2 && v.tot < b.duik.op * n - b.duik.lang / 2 || v.van > b.duik.op * n, naam + 'niet onder water')
      let glad = true, grootst = 0, plat = true
      for (const o of [-0.9, 0, 0.9]) {
        for (const s of [v.van, v.tot]) { const p = lijn[s], [zx, zz] = H.zijkant(lijn, s); if (ver(V.wereld(s, o * b.half, 0), [p[0] + zx * o * b.half, p[1], p[2] + zz * o * b.half]) > 0.5) plat = false }
        for (let s = v.van; s < v.tot; s += 0.05) { const d = ver(V.wereld(s, o * b.half, 0), V.wereld(s + 0.05, o * b.half, 0)); grootst = Math.max(grootst, d); if (d > 7 || !(d >= 0)) glad = false }
      }
      ok(plat, naam + 'sluit aan op de gewone weg'); ok(glad, naam + 'nergens een sprongetje (' + grootst.toFixed(1) + ')')
      const m = (v.van + v.tot) / 2, st = o => { const i = Math.floor(m), p = lijn[i], [zx, zz] = H.zijkant(lijn, i); return V.stand({ x: p[0] + zx * o, y: p[1], z: p[2] + zz * o }) }
      if (v.soort === 'looping') {
        ok(st(0).omhoog[1] < -0.95 && st(0).plek[1] > lijn[Math.floor(m)][1] + 230, naam + 'bovenin hang je op je kop')
        let d = 1e9; const rij = []; for (let s = v.van; s <= v.tot; s += 0.5) rij.push([s, [-1, -0.5, 0, 0.5, 1].map(o => V.wereld(s, o * b.half, 0))])
        for (const [s, p] of rij) for (const [t, q] of rij) if (t - s > 8) for (const x of p) for (const y of q) d = Math.min(d, ver(x, y))
        ok(d > 22, naam + 'de weg raakt zichzelf niet (' + Math.round(d) + ')')
      }
      if (v.soort === 'buis') { ok(st(b.half * 0.99).omhoog[1] < -0.95 && ver(V.wereld(m, b.half, 0), V.wereld(m, -b.half, 0)) < 0.5, naam + 'boven je hoofd is hij dicht') }
      if (v.soort === 'pijp') ok([-1, 1].every(k => Math.abs(st(b.half * 0.97 * k).omhoog[1]) < 0.15), naam + 'de zijkanten staan recht overeind')
      if (v.soort === 'kom') { const h = Math.acos(st(b.half * 0.98 * v.buiten).omhoog[1]) * 57.3, bin = Math.acos(st(-b.half * 0.98 * v.buiten).omhoog[1]) * 57.3; ok(h > 70 && h < 85 && bin < 12, naam + 'steil aan de buitenkant (' + Math.round(h) + ' graden)') }
    }
    ok(b.hoepels.length >= 3 && b.laad.length === 2, b.id + ': ringen en laadstroken')
    const { botsing } = B.maakKaart(b, lijn, zij), schip = (i, o) => { const p = lijn[i], [zx, zz] = H.zijkant(lijn, i); return { dummy: { position: { x: p[0] + zx * o * b.half, y: p[1], z: p[2] + zz * o * b.half } }, rotation: { y: 0 }, speed: 7, maxSpeed: 7, boost: 0, boosterSpeed: 1.4, shield: 0.5, maxShield: 1, stil: true } }
    ok(b.hoepels.every(h => { const a = schip(h.bij, h.opzij), c = schip(h.bij, 0); botsing.kracht(a, 1); botsing.kracht(c, 1); return a.boost === 1.4 && c.boost === 0 }), b.id + ': door een ring = een duw, in het midden van de weg niet')
    ok(b.laad.every(l => { const a = schip((l.van + l.tot) >> 1, l.opzij), c = schip((l.van + l.tot) >> 1, 0); botsing.kracht(a, 1); botsing.kracht(c, 1); return a.shield > 0.5 && a.laadt && c.shield === 0.5 }), b.id + ': de laadstrook laadt je schild op')
  }
  for (const b of B.BANEN) for (const s of b.schansen || []) { const l = B.lijnVan(b.id).lijn, h = s.lang / 2; ok(l[s.op][1] > l[s.op - h][1] + 15 && l[s.op][1] > l[s.op + h][1] + 15, b.id + ': een schans gaat echt omhoog en weer omlaag') }
  ok(alle.looping === 4 && alle.buis === 4 && alle.pijp === 4 && alle.kom === 6, 'loopings, buizen, halve pijpen en kombochten (' + JSON.stringify(alle) + ')')
}

const biomen = lees('hexgl-biomen.js'), ui = lees('hexgl-ui.js')
for (const b of B.BANEN) {
  if (b.id !== 'stad') ok(new RegExp('\\n  ' + b.id + ': \\{ lucht:').test(biomen), b.id + ' heeft een landschap')
  ok(ui.includes("'" + b.naam + "': '") && ui.includes("'" + b.tekst + "': '"), b.id + ': naam en uitleg ook in het Engels')
}
ok(!/MeshLambertMaterial\(|MeshPhongMaterial\(/.test(biomen), 'alleen MeshBasicMaterial (Lambert tekende de iPhone niet)')
ok(['hexgl-race.js', 'hexgl-herstart.js', 'hexgl-ui.js'].every(f => !lees(f).includes("'./hexgl-baan.js")), 'iedereen vraagt de lijn aan hexgl-banen.js')
console.log('HexGP banen: ' + n + ' controles goed')
