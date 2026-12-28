// test-hexgl-banen.mjs (28 dec 2026) - de banen van HexGP 🏁 (hexgl-banen.js): Neonstad en vijf brede banen. Zijn ze breed,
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

ok(B.BANEN.length === 6 && B.BANEN[0].id === 'stad' && new Set(B.BANEN.map(b => b.id)).size === 6, 'zes banen, Neonstad eerst')
ok(B.LIJN === STAD && B.baanVan('bestaat-niet').id === 'stad' && B.leesBaan(null) === 'stad', 'begin en onbekend = Neonstad')
ok(B.tempoFactor('stad', 0) === 1 && B.tempoFactor('stad', 1) === 1, 'Neonstad telt zoals altijd')

for (const b of B.BANEN.slice(1)) {
  B.zetBaan(b.id)
  const lijn = B.LIJN, N = lijn.length
  ok(B.BAAN === b && lijn !== STAD && N > 400 && B.LENGTE > 18000, b.id + ': zetBaan verandert LIJN en LENGTE')
  ok(b.half >= 80 && lijn.every(p => p.length === 4 && p[3] === b.half), b.id + ': meer dan twee keer zo breed als Neonstad')
  ok(lijn.every((p, i) => { const q = lijn[(i + 1) % N], d = Math.hypot(q[0] - p[0], q[2] - p[2]); return d > 30 && d < 50 && Math.abs(q[1] - p[1]) < 10 }), b.id + ': een gesloten lus zonder sprongen, nergens te steil')
  const R = Math.min(...H.bochtStralen(lijn))
  ok(R > 400, b.id + ': ruime bochten (straal ' + Math.round(R) + ', Neonstad ' + Math.round(Math.min(...H.bochtStralen(STAD))) + ')')
  ok(lijn.every(p => Math.abs(p[0]) + b.half + B.RAND + 20 < 3000 && Math.abs(p[2]) + b.half + B.RAND + 20 < 3000), b.id + ': past op de kaart')
  let dicht = Infinity
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (Math.min(j - i, N - j + i) > 35) dicht = Math.min(dicht, Math.hypot(lijn[i][0] - lijn[j][0], lijn[i][2] - lijn[j][2]))
  ok(dicht > 2 * b.half + 300, b.id + ': nergens te dicht langs zichzelf (' + Math.round(dicht) + ')')
  ok(Math.abs(Math.atan2(lijn[1][0] - lijn[0][0], lijn[1][2] - lijn[0][2])) < 0.03, b.id + ': bij de start recht vooruit')

  // de kaart, zoals ShipControls en Gameplay hem lezen
  const { botsing, hoogte } = B.maakKaart(b, lijn), px = v => 1024 + v * B.RATIO
  const op = (i, o) => { const p = lijn[(i + N) % N], [zx, zz] = H.zijkant(lijn, (i + N) % N); return [p[0] + zx * o, p[2] + zz * o] }
  const kleur = (i, o) => { const [x, z] = op(i, o); return botsing.getPixel(Math.round(px(x)), Math.round(px(z))) }
  let goed = true, ver = true
  for (let i = 0; i < N; i++) for (const k of [-1, 1]) {
    if (kleur(i, 0).r !== 255 || kleur(i, (b.half - 8) * k).r !== 255) goed = false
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

  // de power-ups verder uit elkaar, en eerlijke punten
  ok(H.powerupPlekken(N, 80, 60, Math.round(14 * b.half / 40)).every(p => p.baan === 0 || (Math.abs(p.baan) >= 28 && Math.abs(p.baan) < b.half - 20)), b.id + ': de blokken op de baan')
  for (const k of [0, 1]) { const f = B.tempoFactor(b.id, k); ok(f > 0.5 && f < 1 && Math.abs(H.punten(b.par[k] / f, 1) - H.punten(B.BANEN[0].par[k], 1)) <= 1, b.id + ': even goed gereden = even veel punten') }
}
B.zetBaan('stad'); ok(B.LIJN === STAD, 'terug naar Neonstad')

const biomen = lees('hexgl-biomen.js'), ui = lees('hexgl-ui.js')
for (const b of B.BANEN) {
  if (b.id !== 'stad') ok(new RegExp('\\n  ' + b.id + ': \\{ lucht:').test(biomen), b.id + ' heeft een landschap')
  ok(ui.includes("'" + b.naam + "': '") && ui.includes("'" + b.tekst + "': '"), b.id + ': naam en uitleg ook in het Engels')
}
ok(!/MeshLambertMaterial\(|MeshPhongMaterial\(/.test(biomen), 'alleen MeshBasicMaterial (Lambert tekende de iPhone niet)')
ok(['hexgl-race.js', 'hexgl-herstart.js', 'hexgl-ui.js'].every(f => !lees(f).includes("'./hexgl-baan.js")), 'iedereen vraagt de lijn aan hexgl-banen.js')
console.log('HexGP banen: ' + n + ' controles goed')
