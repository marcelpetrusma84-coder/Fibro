// Spullen die geen gewoon blok zijn: ladder, kist, werkbank. En wat alles kost.
import * as THREE from '../lib/three.module.js?v=1'
import { doos, rol, houtplek, VORMEN } from './vormen.js?v=1'
import { dorpBij } from './dorpen.js?v=1'
import { samen, BEUK, EIK, DONKER, ROOD } from './figuren.js?v=1'

const GOUD = 0xd9a63a, blok = (x, y, z) => [{ soort: 'doos', half: [x / 2, y / 2, z / 2] }], geo = d => samen(d, new THREE.MeshBasicMaterial()).geometry, LIG = [Math.PI / 2, 0, 0]
function ladder() {
  const d = []; for (const s of [-1, 1]) d.push([doos(0.13, 1, 0.1, 0.03, 2, 'y'), [s * 0.34, 0, 0.01], EIK]); for (const y of [-0.37, -0.12, 0.13, 0.38]) d.push([rol(0.045, 0.74, 0.015, 10), [0, y, 0.01], BEUK, undefined, [0, 0, Math.PI / 2]]); return geo(d)
}
export function kistgeo(r = 1) {
  const d = [[doos(0.94, 0.42, 0.66, 0.05, 2), [0, -0.165, 0], EIK], [doos(0.96, 0.3, 0.68, 0.12, 3), [0, 0.19, 0], EIK], [doos(0.98, 0.05, 0.7, 0.015, 1), [0, 0.05, 0], DONKER]]
  for (const s of [-1, 1]) d.push([doos(0.1, 0.44, 0.7, 0.03, 2, 'y'), [s * 0.38, -0.155, 0], BEUK, GOUD], [doos(0.1, 0.33, 0.71, 0.05, 2, 'y'), [s * 0.38, 0.19, 0], BEUK, GOUD]); d.push([doos(0.18, 0.2, 0.06, 0.025, 2), [0, 0.06, 0.345], BEUK, GOUD], [rol(0.035, 0.03, 0.01, 10), [0, 0.06, 0.375], DONKER, undefined, LIG]); const g = geo(d); if (r !== 1) g.scale(r, r, r); return g
}
export function werkbankgeo() {
  const d = [[doos(1, 0.13, 1, 0.035, 2), [0, 0.31, 0], BEUK], [doos(0.9, 0.08, 0.9, 0.02, 1), [0, -0.14, 0], EIK]]; for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) d.push([doos(0.14, 0.62, 0.14, 0.03, 1, 'y'), [a, -0.065, b], EIK])
  d.push([doos(0.4, 0.045, 0.06, 0.015, 1), [-0.1, 0.4, 0.2], EIK, undefined, [0, 0.5, 0]], [doos(0.2, 0.1, 0.1, 0.02, 1), [-0.26, 0.42, 0.29], BEUK, ROOD, [0, 0.5, 0]], [doos(0.5, 0.03, 0.09, 0.008, 1), [0.1, 0.39, -0.25], BEUK, 0xe2b53a, [0, -0.2, 0]]); return geo(d)
}
function hek() {
  const d = []; for (const s of [-1, 1]) d.push([doos(0.2, 1, 0.2, 0.045, 2, 'y'), [s * 0.88, 0, 0], EIK]); for (const y of [-0.12, 0.24]) d.push([doos(1.84, 0.15, 0.1, 0.035, 2), [0, y, 0], 0xb47f4c]); return geo(d)
}
Object.assign(VORMEN, {
  hek: { naam: 'Hek', maat: [2, 1, 0.5], geo: hek, delen: blok(1.94, 1, 0.24), ding: true },
  ladder: { naam: 'Ladder', maat: [1, 1, 0.14], geo: ladder, delen: blok(0.9, 0.96, 0.12), ding: true },
  kist: { naam: 'Kist', maat: [1, 0.75, 0.75], geo: kistgeo, delen: blok(0.98, 0.75, 0.7), ding: true },
  werkbank: { naam: 'Werkbank', maat: [1, 0.75, 1], geo: werkbankgeo, delen: blok(1, 0.75, 1), ding: true },
})
// één laag van een dennenboom: een groene kegel met acht kanten
export const dengeo = () => { const k = (r, h, y, v) => [houtplek(new THREE.CylinderGeometry(r * 0.52, r, h, 8, 1).toNonIndexed(), 'y'), [0, y, 0], 0x6c7c4a, v]; const d = [k(1, 1.05, 0.5, 0x3f7f50), k(1.03, 0.12, 0.02, 0x356f46)]; for (const [g] of d) { g.computeVertexNormals(); g.setIndex([...Array(g.attributes.position.count).keys()]); houtplek(g, 'y') } return geo(d) }
export const PRIJS = { kubus: 1, plank: 1, balk2: 2, balk3: 3, rol: 1, boog: 3, dak: 1 }   // zoveel blokjes kost een vorm
export const NAMEN = { beuken: 'Beukenhout', eiken: 'Eikenhout', rood: 'Rode blokjes', blauw: 'Blauwe blokjes', geel: 'Gele blokjes', groen: 'Groene blokjes', hek: 'Hek', ladder: 'Ladder', kist: 'Kist', werkbank: 'Werkbank', wiel: 'Wiel', propeller: 'Propeller', appel: 'Appel', auto: 'Auto', boot: 'Boot', vlieg: 'Vliegtuig', munt: 'Gouden munt', hamer: 'Grote hamer', goudhamer: 'Gouden hamer' }
// Wat je kunt maken. hout = beuken of eiken, maakt niet uit. bank = alleen vlak bij een werkbank.
export const RECEPTEN = [
  { maakt: 'werkbank', n: 1, kost: { hout: 6 } }, { maakt: 'ladder', n: 2, kost: { hout: 3 } }, { maakt: 'kist', n: 1, kost: { hout: 8 } },
  { maakt: 'wiel', n: 1, kost: { eiken: 8 }, bank: true }, { maakt: 'propeller', n: 1, kost: { eiken: 14 }, bank: true },
  { maakt: 'boot', n: 1, kost: { hout: 20 }, bank: true }, { maakt: 'auto', n: 1, kost: { hout: 30, wiel: 4 }, bank: true }, { maakt: 'vlieg', n: 1, kost: { hout: 50, wiel: 2, propeller: 1 }, bank: true },
  { maakt: 'hek', n: 2, kost: { hout: 3 } },
  { maakt: 'hamer', n: 1, kost: { hout: 12 }, bank: true, tekst: 'slaat 2 keer zo hard' }, { maakt: 'goudhamer', n: 1, kost: { munt: 12, eiken: 6 }, bank: true, tekst: 'slaat 4 keer zo hard' },
]
// Kant-en-klare bouwwerken: [vorm, kleur, x, y, z, draai, kantel], vanaf het midden op de grond.
const rij = (n, f) => Array.from({ length: n }, (_, i) => f(i))
export const KANT = {
  wei: { naam: 'Wei met hek', delen: () => [...[-3, -1, 1, 3].map(x => ['hek', 'eiken', x, 0.5, -3.25, 0, 0]), ...[-3, 3].map(x => ['hek', 'eiken', x, 0.5, 3.25, 0, 0]), ...[-2, 0, 2].flatMap(z => [['hek', 'eiken', -4.25, 0.5, z, 1, 0], ['hek', 'eiken', 4.25, 0.5, z, 1, 0]])] },
  huis: { naam: 'Huisje', delen: () => [...[0, 1, 2].flatMap(y => [['balk3', 'beuken', -1, y + 0.5, -2, 0, 0], ['balk2', 'beuken', 1.5, y + 0.5, -2, 0, 0], ['balk3', 'beuken', -2, y + 0.5, 0, 1, 0], ['balk3', 'beuken', 2, y + 0.5, 0, 1, 0]]), ...[0, 1].flatMap(y => [['balk2', 'eiken', -1.5, y + 0.5, 2, 0, 0], ['balk2', 'eiken', 1.5, y + 0.5, 2, 0, 0]]), ['balk2', 'eiken', -1.5, 2.5, 2, 0, 0], ['balk3', 'eiken', 1, 2.5, 2, 0, 0], ...rij(5, i => ['balk3', 'rood', -1.5, 3.5, i - 2, 0, 0]), ...rij(5, i => ['balk3', 'rood', 1.5, 3.5, i - 2, 0, 0]), ...rij(5, i => ['dak', 'rood', -1, 4.5, i - 2, 0, 0]), ...rij(5, i => ['dak', 'rood', 1, 4.5, i - 2, 0, 0])] },
  toren: { naam: 'Toren', delen: () => [...rij(6, y => y % 2 ? [['balk3', 'beuken', -1, y + 0.5, 0, 1, 0], ['balk3', 'beuken', 1, y + 0.5, 0, 1, 0], ['kubus', 'eiken', 0, y + 0.5, -1, 0, 0]] : [['balk3', 'beuken', 0, y + 0.5, -1, 0, 0], ['balk3', 'beuken', 0, y + 0.5, 1, 0, 0], ['kubus', 'eiken', -1, y + 0.5, 0, 0, 0], ['kubus', 'eiken', 1, y + 0.5, 0, 0, 0]]).flat(), ...[-1, 0, 1].map(z => ['balk3', 'eiken', 0, 6.5, z, 0, 0]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ['kubus', 'rood', a, 7.5, b, 0, 0])] },
  brug: { naam: 'Brug', delen: () => [['boog', 'beuken', 0, 0.75, -0.5, 0, 0], ['boog', 'beuken', 0, 0.75, 0.5, 0, 0], ['boog', 'beuken', 3, 0.75, -0.5, 0, 0], ['boog', 'beuken', 3, 0.75, 0.5, 0, 0], ['boog', 'beuken', -3, 0.75, -0.5, 0, 0], ['boog', 'beuken', -3, 0.75, 0.5, 0, 0], ...rij(9, i => ['plank', 'eiken', i - 4, 1.625, 0, 1, 0])] },
  poort: { naam: 'Poort', delen: () => [...[-2, 2].flatMap(x => [['kubus', 'blauw', x / 2 * 1, 0.5, 0, 0, 0], ['rol', 'beuken', x / 2, 1.5, 0, 0, 0], ['kubus', 'rood', x / 2, 2.5, 0, 0, 0]]), ['boog', 'beuken', 0, 3.75, 0, 0, 0], ['dak', 'rood', 0, 5, 0, 0, 0]] },
  muur: { naam: 'Muur', delen: () => [...[0, 1, 2].flatMap(y => y % 2 ? [['balk2', 'beuken', -2, y + 0.5, 0, 0, 0], ['balk2', 'beuken', 0, y + 0.5, 0, 0, 0], ['balk2', 'beuken', 2, y + 0.5, 0, 0, 0]] : [['balk3', 'beuken', -1.5, y + 0.5, 0, 0, 0], ['balk3', 'beuken', 1.5, y + 0.5, 0, 0, 0]]), ...[-2.5, -0.5, 1.5].map(x => ['kubus', 'eiken', x, 3.5, 0, 0, 0])] },
}
// Wat zit er in een kist die je vindt?
export function vondst(x, y, z) {
  const r = n => { const v = Math.sin(x * 12.9 + y * 7.7 + z * 78.2 + n * 37.7) * 43758.5453; return v - Math.floor(v) }, d = dorpBij(x, z), uit = { munt: 1 + Math.floor(r(1) * 5) }; if (d && d.kasteel && Math.hypot(x - d.x, z - d.z) < 30) return { munt: 6 + Math.floor(r(1) * 7), wiel: 2, propeller: r(4) < 0.5 ? 1 : undefined, geel: 10, appel: 1 }
  if (r(2) < 0.75) uit.wiel = 1 + Math.floor(r(3) * 2); if (r(4) < 0.3) uit.propeller = 1; if (r(5) < 0.5) uit.ladder = 1 + Math.floor(r(6) * 3); if (r(7) < 0.5) uit.appel = 1; uit[['rood', 'blauw', 'geel', 'groen'][Math.floor(r(8) * 4)]] = 3 + Math.floor(r(9) * 8); return uit
}
