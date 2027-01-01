// Vijanden: ridders bij een kasteel, houtwormen in het donker, en een draak of reus als eindbaas. Alleen in Omvallen.
// Niemand gaat dood: een vijand valt uit elkaar in blokken, en jij wordt wakker bij je bouwplaats.
import * as THREE from '../lib/three.module.js?v=1'
import { doos } from './vormen.js?v=1'
import { Houtgroep } from './materialen.js?v=1'
import { RIDDER, SKELET, SKELETRIDDER, WORM, geoVan, maakDraak, maakReus } from './griezels.js?v=1'
import { dorpenRond } from './dorpen.js?v=1'
import { roep } from './geluid.js?v=1'

const V = (x, y, z) => new THREE.Vector3(x, y, z), OP = V(0, 1, 0), EEN = V(1, 1, 1), $ = id => document.getElementById(id)
const naar = (a, b, k) => a + (b - a) * k, verschil = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d }, soepel = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
export const HUIS = 34, HARTEN = 5, DAG = 600   // zo ver van je bouwplaats is het veilig; een dag duurt tien minuten
const SOORT = {
  ridder: { naam: 'Ridder', maat: 0.45, hoog: 1.7, loop: 1.2, ren: 3.5, leven: 3, ziet: 11, bereik: 1.6, mens: true, buit: { munt: 2, beuken: 2 }, kleur: [0xaeb2b8, 0xe6bd88, 0xc2453c] },
  skelet: { naam: 'Skelet', maat: 0.4, hoog: 1.65, loop: 1, ren: 2.9, leven: 2, ziet: 13, bereik: 1.4, mens: true, buit: { beuken: 3 }, kleur: [0xe3c08e, 0xe3c08e, 0xcfa873] },
  skeletridder: { naam: 'Skeletridder', maat: 0.45, hoog: 1.8, loop: 1.1, ren: 3.2, leven: 4, ziet: 13, bereik: 1.6, mens: true, buit: { munt: 3, beuken: 2 }, kleur: [0xe3c08e, 0xaeb2b8, 0xc2453c] },
  worm: { naam: 'Houtworm', maat: 0.32, hoog: 0.55, loop: 0.9, ren: 1.9, leven: 2, ziet: 12, bereik: 1.1, buit: { eiken: 2, beuken: 2 }, kleur: [0xe6bd88, 0x94643c] },
  draak: { naam: 'De draak', maat: 1.5, hoog: 3, loop: 1.6, ren: 3.4, leven: 30, ziet: 26, bereik: 7.5, baas: true, buit: { munt: 15, rood: 20, propeller: 1, wiel: 2 }, kleur: [0xb9372f, 0xe9cf9f, 0x94643c] },
  reus: { naam: 'De houten reus', maat: 1.3, hoog: 5, loop: 1.3, ren: 2.7, leven: 28, ziet: 26, bereik: 3.6, baas: true, buit: { munt: 15, beuken: 30, eiken: 15, wiel: 2 }, kleur: [0xe6bd88, 0x94643c, 0xe6bd88] },
}
export function maakVijanden({ scene, materiaal, wereld, natuur, blokken, staat, lopen, beesten, buit, tas, spaanders, geluid, meld, bewaar, schud }) {
  const lijst = [], schoten = [], brokken = [], G = {}, m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = V(0, 0, 0), S = V(1, 1, 1), ik = () => lopen().ik()
  const T = { aan: true, harten: HARTEN, uur: 0.12, dag: 0, weg: {}, verslagen: {}, tel: {} }, API = {}; let schaduw = true, klok = 0, denk = 0, heel = 0, veilig = 0, slaT = 0, baas = null, was = '', rood = 0
  const groepen = s => G[s] ||= Object.fromEntries(Object.entries({ ridder: RIDDER, skelet: SKELET, skeletridder: SKELETRIDDER, worm: WORM }[s]).map(([n, d]) => { const g = new Houtgroep(scene, geoVan(d), materiaal, 8); g.schaduw = schaduw; return [n, g] }))
  const splinter = new Houtgroep(scene, doos(0.07, 0.07, 0.42, 0.02, 1, 'z'), materiaal, 12), brok = new Houtgroep(scene, doos(0.3, 0.3, 0.3, 0.05, 2), materiaal, 60), rots = new Houtgroep(scene, doos(1, 1, 1, 0.1, 2), materiaal, 4)
  // vuur: lichtgevende blokjes
  const vuurMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92 }), vuur = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), vuurMat, 90); vuur.count = 0; vuur.frustumCulled = false; scene.add(vuur); const vonk = [], kl = new THREE.Color()
  const golf = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff0cf, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); golf.visible = false; scene.add(golf); let golfT = 9
  const modellen = {}, nacht = () => T.uur > 0.68 && T.uur < 0.97, actief = () => staat.modus === 'omvallen' && T.aan && !document.body.classList.contains('kiest')
  const aantalMunt = () => tas().aantal('goudhamer') ? 4 : tas().aantal('hamer') ? 2 : 1

  function nieuw(s, x, y, z, extra) {
    const D = SOORT[s], v = { s, D: { ...D }, p: V(x, y, z), yaw: 0, v: 0, vy: 0, wil: Math.random() * 6, modus: 'staan', t: Math.random() * 3, loop: Math.random() * 9, leven: D.leven, groot: D.baas ? 1 : 0, wacht: 1, post: V(x, y, z), slag: 0, pijn: 0, ...extra }
    if (s === 'worm') v.staart = Array.from({ length: 5 }, (_, i) => V(x, y, z - 0.3 - i * 0.26))
    if (D.baas) { const M = modellen[s] ||= (s === 'draak' ? maakDraak : maakReus)(materiaal); M.groep.visible = true; if (!M.groep.parent) scene.add(M.groep); M.groep.traverse(o => { o.castShadow = schaduw }); v.M = M; M.groep.rotation.set(0, 0, 0); M.groep.scale.setScalar(1) }
    lijst.push(v); return v
  }
  function verwijder(v) { const i = lijst.indexOf(v); if (i >= 0) lijst.splice(i, 1); if (v.M) v.M.groep.visible = false; if (v === baas) baas = null }
  function leeg() { for (const v of [...lijst]) verwijder(v); schoten.length = brokken.length = vonk.length = 0; golf.visible = false; golfT = 9 }
  // ---- wie komt er tevoorschijn?
  const post = [[-3, 17], [4, 17], [-7, 4], [7, 4], [0, 6], [-4, -3], [5, -2]]
  function komen() {
    const p = ik().p, thuis = Math.hypot(p.x, p.z) < HUIS + 6
    for (const d of dorpenRond(p.x, p.z, 52)) if (d.kasteel) {
      if (T.verslagen[d.id] > T.dag) continue   // dit kasteel is voorlopig veilig
      const dood = T.weg[d.id] ||= []; post.forEach(([a, b], i) => { const x = d.x + a + 0.5, z = d.z + b + 0.5; if (dood.includes(i) || lijst.some(v => v.kasteel === d && v.nr === i) || !natuur.heeftGrond(x, z) || Math.hypot(x - p.x, z - p.z) < 9) return; nieuw('ridder', x, d.h, z, { kasteel: d, nr: i }) })
      if (dood.length >= post.length && !lijst.some(v => v.D.baas) && natuur.heeftGrond(d.x, d.z + 28)) { baas = nieuw(d.baas, d.x + 0.5, d.h, d.z + 28, { kasteel: d }); baas.groot = 0.05; baas.wacht = 2.5; baas.yaw = Math.PI; roep(d.baas, 1); schud(0.5); meld(d.baas === 'draak' ? 'De draak is wakker geworden! Hij staat buiten de poort.' : 'De houten reus is wakker geworden! Hij staat buiten de poort.') }
    }
    if (nacht() && !thuis && !dorpenRond(p.x, p.z, 30).length && lijst.filter(v => v.nachts).length < 4 && Math.random() < 0.22) {
      const h = Math.random() * Math.PI * 2, r = 15 + Math.random() * 9, x = p.x + Math.cos(h) * r, z = p.z + Math.sin(h) * r; if (natuur.heeftGrond(x, z) && Math.hypot(x, z) > HUIS) { const t = wereld.top(Math.floor(x), Math.floor(z)); if (t > -8 && Math.abs(t - p.y) < 6 && wereld.soort(Math.floor(x), t - 1, Math.floor(z)) !== 5) { const k = Math.random(); nieuw(k < 0.5 ? 'worm' : k < 0.82 ? 'skelet' : 'skeletridder', x, t, z, { nachts: true, nr: 1 }) } }
    }
    for (const v of [...lijst]) { const a = Math.hypot(v.p.x - p.x, v.p.z - p.z); if (a > 70 || v.nachts && (!nacht() && a > 16 || Math.hypot(v.p.x, v.p.z) < HUIS - 4)) verwijder(v) }
  }
  // ---- raken en geraakt worden
  function tref(v, n, van, hard = 1) {
    if (v.leven <= 0 || v.D.baas && v.wacht > 1.9) return; v.leven -= n; v.pijn = 0.3; v.kwaad = 8; const c = V(v.p.x, v.p.y + v.D.hoog * 0.6, v.p.z); spaanders(c, v.D.baas ? 12 : 8, v.D.kleur, 1.3); geluid('hak'); API.naTref?.(c, n)
    if (!v.D.baas) { const r = v.p.clone().sub(van).setY(0).normalize(); v.duw = r.multiplyScalar(4.5 * hard); v.vy = Math.max(v.vy, 2.6); v.slag = 0; v.wacht = Math.max(v.wacht, 0.45) }
    if (v.leven <= 0) valUit(v, van)
  }
  function valUit(v, van) {   // uit elkaar in blokken
    const D = v.D, n = D.baas ? 34 : v.D.mens ? 14 : 9; geluid('knal'); roep(v.s, 0.6); T.tel[v.s] = (T.tel[v.s] || 0) + 1; API.naTel?.(); if (v.D.baas) API.naBaas?.(v.s)
    for (let i = 0; i < n; i++) brokken.push({ p: V(v.p.x + (Math.random() - 0.5) * D.maat * 2, v.p.y + 0.3 + Math.random() * D.hoog, v.p.z + (Math.random() - 0.5) * D.maat * 2), v: V((Math.random() - 0.5) * 6, 2 + Math.random() * 5, (Math.random() - 0.5) * 6).add(v.p.clone().sub(van).setY(0).normalize().multiplyScalar(2)), q: new THREE.Quaternion().random(), d: new THREE.Quaternion().setFromAxisAngle(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), 0.16), k: D.kleur[i % D.kleur.length], s: D.baas ? 1.4 + Math.random() * 1.3 : 0.7 + Math.random() * 0.5, t: 3 + Math.random() * 2 })
    buit.strooi(V(v.p.x, v.p.y + 0.8, v.p.z), D.buit); const k = v.kasteel
    if (k && !D.baas) { const d = T.weg[k.id] ||= []; if (!d.includes(v.nr)) d.push(v.nr); const over = post.length - d.length; if (over) meld(`Ridder verslagen! Nog ${over}.`) } else if (!D.baas) meld(D.naam + ' verslagen!')
    verwijder(v); if (D.baas) { T.verslagen[k.id] = T.dag + 3; T.weg[k.id] = []; for (let i = 0; i < 6; i++) blokken.voegToe('kubus', v.s === 'draak' ? ['rood', 'eiken'][i % 2] : ['beuken', 'eiken'][i % 2], V(v.p.x + Math.cos(i) * 1.6, v.p.y + 1.6 + i * 0.4, v.p.z + Math.sin(i) * 1.6), new THREE.Quaternion()); geluid('klaar'); meld(`${D.naam} is verslagen! Het kasteel en de schat zijn van jou.`, null, true) } bewaar()
  }
  function raakJou(n, van) {
    const a = ik(); if (veilig > 0 || a.zit || a.slaapt || !lopen().S.aan) return false; T.harten = Math.max(0, T.harten - n); veilig = 1.3; heel = 0; rood = 1; geluid('nee'); spaanders(V(a.p.x, a.p.y + 0.3, a.p.z), 7, [0xe6bd88, 0xc2453c], 1); const r = a.p.clone().sub(van).setY(0); if (r.length() < 0.01) r.set(0, 0, 1); r.normalize(); a.v.x = r.x * 7; a.v.z = r.z * 7; a.vy = 4.5; a.grond = false; toon()
    if (T.harten <= 0) { a.slaapt = true; $('slaap').classList.add('aan'); setTimeout(() => wakkerWorden(a), 900) } return true
  }
  function wakkerWorden(a) { a.slaapt = false; lopen().vanPaard?.(true); leeg(); T.harten = HARTEN; veilig = 4; lopen().naar(-1.2, 6.3, 'je bouwplaats'); meld('Je was even van je stokje. Je bent wakker geworden bij je bouwplaats, met al je spullen.'); $('slaap').classList.remove('aan'); toon(); bewaar() }
  const dichtst = (r, hoek) => { const a = ik(); let b = null; for (const v of lijst) { const d = Math.hypot(v.p.x - a.p.x, v.p.z - a.p.z) - v.D.maat; if (d < r && Math.abs(v.p.y - a.p.y + 0.9) < 2.6 && (!b || d < b[0])) b = [d, v] } return b && b[1] }
  function sla(wie) {   // slaan met je hamer of sleutel
    if (slaT > 0 || ik().zit || !actief()) return false; const v = wie || dichtst(2.2), a = ik(); slaT = 0.36; lopen().zwaai(); if (!v) { geluid('gooi'); return false }
    lopen().kijkNaar(v.p); const achter = v.D.mens && v.schild > 0; if (achter) { v.schild = 0; v.wacht = 0.7; geluid('plaats'); spaanders(V(v.p.x, v.p.y + 1, v.p.z), 5, [0x94643c, 0xdfe3e6], 1); v.duw = v.p.clone().sub(a.p).setY(0).normalize().multiplyScalar(2.5); return true } tref(v, aantalMunt(), a.p); return true
  }
  function schiet(soort, p, doel, v, n) { const r = doel.clone().sub(p), t = Math.max(0.25, r.length() / v); schoten.push({ soort, p: p.clone(), v: V(r.x / t, r.y / t + 0.5 * 12 * t, r.z / t), t: 4, n, q: new THREE.Quaternion() }) }
  // ---- wat ze doen
  function denkNa(v, dt) {
    const D = v.D, a = ik(), j = lopen().rit()?.p || a.p, dx = j.x - v.p.x, dz = j.z - v.p.z, d = Math.hypot(dx, dz), hoogte = Math.abs(j.y - 0.86 - v.p.y), straf = v.post && !D.baas && v.s === 'ridder' ? Math.hypot(v.p.x - v.post.x, v.p.z - v.post.z) : 0
    v.wacht -= dt; v.pijn = Math.max(0, v.pijn - dt); v.kwaad = Math.max(0, (v.kwaad || 0) - dt); v.t -= dt; let doel = 0; const zie = d < (v.kwaad ? D.ziet * 1.8 : D.ziet) && hoogte < (D.baas ? 9 : 4) && !a.slaapt && straf < 24 && (Math.hypot(j.x, j.z) > HUIS || D.baas)
    if (v.slag > 0) { const t0 = v.slag; v.slag -= dt; slagStap(v, t0, d, hoogte, j, dt) }
    else if (zie) {
      if ((v.omT = (v.omT || 0) - dt) <= 0) v.wil = Math.atan2(dx, dz); const bij = D.bereik + (D.baas ? D.maat : 0)
      if (D.mens) { doel = d > D.bereik - 0.1 ? D.ren : 0; if (v.s !== 'skelet') v.schild = (v.schild || 0) - dt; if (v.schild < -2.2 - (v.nr % 3)) v.schild = 1.1; if (d < D.bereik && hoogte < 1.6 && v.wacht <= 0) { v.slag = v.duur = 0.75; v.raakte = false; v.schild = 0 } }
      else if (v.s === 'worm') { doel = d > 5 ? D.ren : d > 1.4 ? D.loop : 0; if (v.wacht <= 0 && (d < D.bereik && hoogte < 1.4 || d > 3 && d < 9)) { v.slag = v.duur = 0.7; v.raakte = false; v.spuug = d > 2 } }
      else if (v.s === 'draak') { doel = d > 5.5 ? D.ren : 0; if (v.wacht <= 0 && Math.abs(verschil(v.yaw, v.wil)) < 0.5) { if (d < bij) { v.slag = v.duur = 2.3; v.raakte = false; roep('draak', 0.9) } else if (d < 20) { v.slag = v.duur = 1.5; v.spring = true; v.van = v.p.clone(); v.naar = V(j.x - Math.sin(v.wil) * 3.4, 0, j.z - Math.cos(v.wil) * 3.4); roep('draak', 0.6) } } }
      else { doel = d > 2.8 ? D.ren : 0; if (v.wacht <= 0 && Math.abs(verschil(v.yaw, v.wil)) < 0.6) { if (d < bij) { v.slag = v.duur = 1.7; v.raakte = false; v.gooit = false; roep('reus', 0.7) } else if (d > 8 && d < 22) { v.slag = v.duur = 1.5; v.raakte = false; v.gooit = true } } }
    } else if (v.t < 0) { v.t = 2 + Math.random() * 4; v.modus = v.modus === 'lopen' ? 'staan' : 'lopen'; const t = Math.hypot(v.p.x - v.post.x, v.p.z - v.post.z) > (D.baas ? 8 : 4); v.wil = t ? Math.atan2(v.post.x - v.p.x, v.post.z - v.p.z) : Math.random() * 6.28 } else if (v.modus === 'lopen') doel = D.loop
    const k = verschil(v.yaw, v.wil); if (doel || zie) v.yaw += Math.max(-1, Math.min(1, k * 2)) * dt * (D.baas ? 1.7 : 6); if (Math.abs(k) > 1.2) doel *= 0.3; if (v.slag > 0) doel = D.mens ? 1 : 0
    v.v = naar(v.v, doel, Math.min(1, dt * (D.baas ? 3 : 7))); if (v.v < 0.03) v.v = 0
    if (v.duw) { const x = v.p.x + v.duw.x * dt, z = v.p.z + v.duw.z * dt; if (!wereld.vast(Math.floor(x), Math.floor(v.p.y + 0.5), Math.floor(z))) { v.p.x = x; v.p.z = z } v.duw.multiplyScalar(Math.exp(-dt * 6)); if (v.duw.length() < 0.3) v.duw = null }
    if (!v.spring) { v.vrij = true; beesten().beweeg(v, dt); if (v.vrij === false && zie) v.omT = 0.8 } v.loop += dt * v.v * (D.baas ? 1.5 : 4.2); v.groot = Math.min(1, v.groot + dt * (D.baas ? 0.6 : 2))
  }
  function slagStap(v, t0, d, hoogte, j, dt) {
    const w = 1 - v.slag / v.duur, op = k => !v.raakte && w >= k && (v.raakte = true), kop = (h, z) => V(v.p.x + Math.sin(v.yaw) * z, v.p.y + h, v.p.z + Math.cos(v.yaw) * z)
    if (v.D.mens) { if (op(0.55) && d < 1.95 && hoogte < 1.7 && Math.abs(verschil(v.yaw, v.wil)) < 1) raakJou(1, v.p); if (v.slag <= 0) v.wacht = 1 + Math.random() * 0.8 }
    else if (v.s === 'worm') { if (op(0.5)) { if (v.spuug) { schiet('splinter', kop(0.35, 0.4), V(j.x, j.y - 0.1, j.z), 11, 1); geluid('pluk') } else if (d < 1.5 && hoogte < 1.5) raakJou(1, v.p) } if (v.slag <= 0) v.wacht = 1.8 + Math.random() }
    else if (v.s === 'draak') {
      if (v.spring) {   // een grote sprong met klapperende vleugels
        const x = naar(v.van.x, v.naar.x, soepel(w)), z = naar(v.van.z, v.naar.z, soepel(w)), g = natuur.straal({ x, y: v.p.y + 3, z }, { x: 0, y: -1, z: 0 }, 14, true), y = g ? g.punt.y : v.van.y; v.p.set(x, naar(v.van.y, y, w) + Math.sin(w * Math.PI) * 4.5, z); if (v.slag <= 0) { v.spring = false; v.p.y = y; v.bodem = y; v.wacht = 1.1; plof(v, 3.6, 1) } return
      }
      v.wil = Math.atan2(j.x - v.p.x, j.z - v.p.z); if (w > 0.35 && w < 0.92) {   // vuur spuwen
        const b = kop(3.3, 3.5), r = V(j.x, j.y - 0.4, j.z).sub(b).normalize().lerp(V(Math.sin(v.yaw), -0.42, Math.cos(v.yaw)), 0.5).normalize(); for (let i = 0; i < 2; i++) vonk.push({ p: b.clone(), v: r.clone().multiplyScalar(11).add(V((Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.6)), t: 0.75, t0: 0.75 }); if (Math.random() < dt * 9) geluid('gooi')
        const c = V(j.x - b.x, j.y - b.y, j.z - b.z), l = c.length(); if (l < 8 && c.normalize().dot(r) > 0.9 && w > 0.45) raakJou(1, v.p)
      } if (v.slag <= 0) v.wacht = v.leven < v.D.leven / 2 ? 1.2 : 2.2
    } else {
      if (v.gooit) { if (op(0.6)) { schiet('rots', kop(5.2, 1), V(j.x, j.y - 0.3, j.z), 14, 1); geluid('gooi') } } else if (op(0.58)) plof(v, 5.2, 2, kop(0, 1.7)); if (v.slag <= 0) v.wacht = v.leven < v.D.leven / 2 ? 1 : 1.9
    }
  }
  function plof(v, r, n, p = v.p.clone()) {   // een dreun op de grond: spring eroverheen!
    golf.position.set(p.x, v.p.y + 0.07, p.z); golfT = 0; golf.userData = { r, n, van: p, v: v.p.y }; golf.visible = true; geluid('knal'); schud(0.35); spaanders(V(p.x, v.p.y + 0.2, p.z), 16, [0xdcb079, 0x9c6538], 1.8)
    for (const b of blokken.lijst) { const d = b.p.distanceTo(p); if (d < r + 0.8) { if (b.vast && !b.anker) blokken.zetVast(b, false); if (!b.vast) b.body.setLinvel({ x: (b.p.x - p.x) / d * 5, y: 4 + Math.random() * 3, z: (b.p.z - p.z) / d * 5 }, true) } }
  }
  function effecten(dt) {
    const a = ik()
    if (golfT < 9) { golfT += dt; const { r, n, van, v } = golf.userData, s = r * Math.min(1, golfT / 0.4); golf.scale.setScalar(Math.max(0.1, s)); golf.material.opacity = 0.85 * (1 - golfT / 0.55); const d = Math.hypot(a.p.x - van.x, a.p.z - van.z); if (golfT < 0.42 && Math.abs(d - s) < 0.9 && a.grond && Math.abs(a.p.y - 0.86 - v) < 0.9) raakJou(n, van); if (golfT > 0.55) { golfT = 9; golf.visible = false } }
    splinter.leeg(); rots.leeg(); brok.leeg()
    for (let i = schoten.length - 1; i >= 0; i--) { const s = schoten[i]; s.t -= dt; s.v.y -= 12 * dt; s.p.addScaledVector(s.v, dt); const r = s.soort === 'rots' ? 1.15 : 0.55; let weg = s.t < 0; if (!a.zit && Math.hypot(s.p.x - a.p.x, s.p.z - a.p.z) < r && Math.abs(s.p.y - a.p.y) < 0.85 + r * 0.4) { raakJou(s.n, s.p.clone().sub(s.v)); weg = true } if (wereld.vast(Math.floor(s.p.x), Math.floor(s.p.y), Math.floor(s.p.z)) || natuur.inDoos(s.p, s.q, 0.1, 0.1, 0.1).length) weg = true; if (weg) { spaanders(s.p, s.soort === 'rots' ? 14 : 4, [0xe3b77e, 0x9c6538], s.soort === 'rots' ? 1.6 : 0.8); if (s.soort === 'rots') geluid('knal'); schoten.splice(i, 1); continue } if (s.soort === 'rots') s.q.multiply(q.setFromAxisAngle(OP, dt * 5)); else s.q.setFromUnitVectors(V(0, 0, 1), s.v.clone().normalize()); (s.soort === 'rots' ? rots : splinter).zet(m.compose(s.p, s.q, EEN), 0xe0b47c, undefined, 1, i) }
    for (let i = brokken.length - 1; i >= 0; i--) { const b = brokken[i]; b.t -= dt; if (b.t < 0) { brokken.splice(i, 1); continue } b.v.y -= 17 * dt; b.p.addScaledVector(b.v, dt); const y = b.p.y - 0.15 * b.s; if (wereld.vast(Math.floor(b.p.x), Math.floor(y), Math.floor(b.p.z))) { b.p.y = Math.floor(y) + 1 + 0.15 * b.s; b.v.y = b.v.y < -3 ? -b.v.y * 0.35 : 0; b.v.x *= 0.7; b.v.z *= 0.7 } if (b.v.lengthSq() > 0.3) b.q.multiply(b.d); brok.zet(m.compose(b.p, b.q, S.setScalar(b.s * Math.min(1, b.t * 2))), 0xe6bd88, b.k, 0.95, i) }
    splinter.klaar(); rots.klaar(); brok.klaar()
    let n = 0; for (let i = vonk.length - 1; i >= 0; i--) { const f = vonk[i]; f.t -= dt; if (f.t < 0) { vonk.splice(i, 1); continue } f.p.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - dt * 1.2); if (n < 90) { const k = 1 - f.t / f.t0; vuur.setMatrixAt(n, m.compose(f.p, q.setFromAxisAngle(OP, f.t * 9 + i), S.setScalar(0.3 + k * 1.15))); vuur.setColorAt(n++, kl.setHex(k < 0.3 ? 0xffe27a : k < 0.65 ? 0xff9a2e : 0xe2492a)) } }
    vuur.count = n; vuur.visible = n > 0; if (n) { vuur.instanceMatrix.needsUpdate = true; vuur.instanceColor.needsUpdate = true }
  }
  // ---- tekenen
  function tekenRidder(v) {
    const g = groepen(v.s), l = Math.min(1, v.v / 1.5), z = Math.sin(v.loop) * l, w = v.slag > 0 ? 1 - v.slag / v.duur : -1, sla_ = w < 0 ? 0 : w < 0.45 ? -2.3 * soepel(w / 0.45) : -2.3 + 3 * soepel((w - 0.45) / 0.2), k = v.groot * (v.pijn ? 1 + Math.sin(v.pijn * 30) * 0.05 : 1)
    m.compose(P.set(v.p.x, v.p.y + Math.abs(Math.cos(v.loop)) * 0.04 * l, v.p.z), q.setFromEuler(e.set(v.pijn ? -0.3 : l * 0.08, v.yaw, 0, 'YXZ')), S.setScalar(Math.max(0.01, k))); const los = (o, x, y, zz, rx, ry = 0) => o.zet(m2.compose(P.set(x, y, zz), q.setFromEuler(e.set(rx, ry, 0)), EEN).premultiply(m))
    g.romp.zet(m); los(g.kop, 0, 0.99, 0, 0, Math.sin(klok + v.loop) * 0.1); los(g.been, -0.15, 0.42, 0, z * 0.9); los(g.been, 0.15, 0.42, 0, -z * 0.9); los(g.zwaard, -0.4, 0.95, 0, -0.25 - z * 0.5 + sla_); los(g.schild, 0.4, 0.95, 0, v.schild > 0 ? -1.15 : -0.35 + z * 0.4, v.schild > 0 ? -0.5 : 0)
  }
  function tekenWorm(v) {
    const g = groepen('worm'), k = Math.max(0.01, v.groot * (v.pijn ? 1.12 : 1)), w = v.slag > 0 ? Math.sin((1 - v.slag / v.duur) * Math.PI) : 0; g.kop.zet(m.compose(P.set(v.p.x, v.p.y + w * 0.3 + Math.abs(Math.sin(v.loop * 0.7)) * 0.04, v.p.z), q.setFromEuler(e.set(-w * 0.6, v.yaw, 0, 'YXZ')), S.setScalar(k)))
    let vor = v.p; v.staart.forEach((s, i) => { const r = V(vor.x - s.x, 0, vor.z - s.z), d = r.length() || 1, l = i ? 0.25 : 0.31; if (d > l) { s.x += r.x / d * (d - l); s.z += r.z / d * (d - l) } s.y = naar(s.y, vor.y, 0.25); g[i % 2 ? 'ring2' : 'ring'].zet(m.compose(P.set(s.x, s.y + Math.abs(Math.sin(v.loop * 0.7 - (i + 1) * 0.9)) * 0.1 * Math.min(1, v.v), s.z), q.setFromAxisAngle(OP, Math.atan2(r.x, r.z)), S.setScalar(k * (1 - i * 0.075)))); vor = s })
  }
  function tekenDraak(v) {
    const { groep, lijf, nek, kop, kaak, vleugels, poten, staart } = v.M, l = Math.min(1, v.v / 2), w = v.slag > 0 ? 1 - v.slag / v.duur : 0, adem = Math.sin(klok * 1.6), vuurt = v.slag > 0 && !v.spring; groep.position.copy(v.p); groep.rotation.y = v.yaw; groep.scale.setScalar(soepel(v.groot)); lijf.position.y = adem * 0.04 + Math.abs(Math.sin(v.loop)) * 0.08 * l; lijf.rotation.z = v.pijn ? Math.sin(v.pijn * 50) * 0.05 : 0
    const t = vuurt ? w < 0.35 ? -0.35 * soepel(w / 0.35) : 0.38 : 0; nek.rotation.x = naar(nek.rotation.x, t + adem * 0.04, 0.2); kop.rotation.x = naar(kop.rotation.x, vuurt && w > 0.35 ? 0.12 : 0.05, 0.2); kaak.rotation.x = naar(kaak.rotation.x, vuurt && w > 0.25 && w < 0.95 || v.wacht > 1.6 ? 0.62 : 0.12 + adem * 0.05, 0.25)
    const f = v.spring ? Math.sin(klok * 15) * 0.8 : adem * 0.12 + 0.1; vleugels[0].rotation.z = -f; vleugels[1].rotation.z = f; poten.forEach((p, i) => { p.rotation.x = v.spring ? (i > 1 ? 0.5 : -0.5) : Math.sin(v.loop + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 * l }); staart.forEach((s, i) => { s.rotation.y = Math.sin(klok * 1.5 - i * 0.6) * 0.17; s.rotation.x = -0.1 - i * 0.015 })
  }
  function tekenReus(v) {
    const { groep, lijf, kop, armen, benen } = v.M, l = Math.min(1, v.v / 1.6), z = Math.sin(v.loop) * l, w = v.slag > 0 ? 1 - v.slag / v.duur : 0, s = w === 0 ? 0 : w < 0.48 ? -2.9 * soepel(w / 0.48) : w < 0.6 ? -2.9 + 2.2 * soepel((w - 0.48) / 0.12) : -0.7 * (1 - soepel((w - 0.7) / 0.3)); groep.position.copy(v.p); groep.rotation.y = v.yaw; groep.scale.setScalar(soepel(v.groot))
    lijf.rotation.set(w > 0.48 && !v.gooit ? 0.35 * (1 - soepel((w - 0.7) / 0.3)) : w ? -0.12 : 0, z * 0.1, v.pijn ? Math.sin(v.pijn * 50) * 0.05 : z * 0.04); lijf.position.y = Math.abs(Math.cos(v.loop)) * 0.1 * l; kop.rotation.y = Math.sin(klok * 0.8) * 0.12; benen[0].rotation.x = z * 0.55; benen[1].rotation.x = -z * 0.55; benen[0].onder.rotation.x = Math.max(0, -z) * 0.7; benen[1].onder.rotation.x = Math.max(0, z) * 0.7
    armen[0].rotation.x = -z * 0.5 + s; armen[1].rotation.x = z * 0.5 + (v.gooit ? 0 : s); for (const a of armen) a.onder.rotation.x = -0.25 - (w && w < 0.5 ? 0.5 : 0)
  }
  // ---- wat je ziet: hartjes, zon of maan, en het leven van een eindbaas
  function toon() {
    const aan = staat.modus === 'omvallen' && T.aan, doel = dichtst(2.2), b = baas && baas.groot > 0.3, s = [aan, T.harten, nacht(), !!doel && !ik().zit, b ? Math.ceil(baas.leven / baas.D.leven * 40) : 0].join(); if (s === was) return; was = s
    $('status').hidden = staat.modus !== 'omvallen'; $('harten').hidden = !aan; $('harten').innerHTML = Array.from({ length: HARTEN }, (_, i) => `<i class="${i < T.harten ? 'vol' : ''}"></i>`).join(''); $('harten').setAttribute('aria-label', T.harten + ' van de ' + HARTEN + ' hartjes'); $('tijd').className = nacht() ? 'maan' : 'zon'; $('tijd').setAttribute('aria-label', nacht() ? 'Nacht' : 'Dag')
    $('sla').hidden = !doel || !!ik().zit || !aan; $('baas').hidden = !b; if (b) { $('baasnaam').textContent = baas.D.naam; $('baasbalk').style.width = Math.max(0, baas.leven / baas.D.leven * 100) + '%' }
  }
  return Object.assign(API, {
    T, lijst, schoten, sla, tref, raakJou, nieuw, leeg, nacht, toon, SOORT, actief, komen,
    zetSchaduw(s) { schaduw = s; for (const k in G) for (const n in G[k]) G[k][n].schaduw = s; for (const k in modellen) modellen[k].groep.traverse(o => { o.castShadow = s }) },
    raak(o, r, ver) { let b = null; for (const v of lijst) { const c = V(v.p.x, v.p.y + v.D.hoog * 0.55, v.p.z).sub(o), t = c.dot(r); if (t > 0 && t < ver + v.D.maat + 0.5 && c.addScaledVector(r, -t).length() < Math.max(0.6, v.D.hoog * 0.5) && (!b || t < b.t)) b = { v, t } } return b && b.v },
    tik(v) { const a = ik(), d = Math.hypot(v.p.x - a.p.x, v.p.z - a.p.z) - v.D.maat; if (d < 2.4) sla(v); else meld('Loop dichterbij om te slaan, of gooi een blok') },
    zetAan(a) { T.aan = a; if (!a) leeg(); T.harten = HARTEN; toon() },
    bewaar: () => ({ harten: T.harten, uur: +T.uur.toFixed(3), dag: T.dag, weg: T.weg, verslagen: T.verslagen, tel: T.tel }),
    laad(o) { leeg(); Object.assign(T, { harten: HARTEN, uur: 0.12, dag: 0, weg: {}, verslagen: {}, tel: {} }, o ? { harten: o.harten || HARTEN, uur: o.uur ?? 0.12, dag: o.dag || 0, weg: o.weg || {}, verslagen: o.verslagen || {}, tel: o.tel || {} } : {}); was = ''; veilig = 3; toon() },
    stap(dt) {
      klok += dt; slaT -= dt; veilig -= dt; if (rood > 0) { rood -= dt * 2; $('au').style.opacity = Math.max(0, rood) * 0.7 }
      if (staat.modus === 'omvallen' && !document.body.classList.contains('kiest')) { T.uur += dt / DAG; if (T.uur >= 1) { T.uur -= 1; T.dag++; T.weg = {} } }
      for (const k in G) for (const n in G[k]) G[k][n].leeg()
      if (actief()) {
        if ((denk -= dt) < 0) { denk = 0.5; komen(); if (baas && !lijst.includes(baas)) baas = null }
        if (T.harten < HARTEN && (heel += dt) > 9) { heel = 0; T.harten++ }
        // vallende en gegooide blokken, en de auto, raken vijanden
        const L = lopen(); for (const v of [...lijst]) {
          for (const b of blokken.lijst) if (b.snel > 4.5 && !b.vast) { const h = V(v.p.x, Math.max(v.p.y, Math.min(v.p.y + v.D.hoog, b.p.y)), v.p.z); if (h.distanceTo(b.p) < v.D.maat + 0.85 && !(klok - (b.trefT || -9) < 0.6)) { b.trefT = klok; tref(v, b.worp ? 2 : 1, b.p.clone().sub(V(b.body.linvel().x, 0, b.body.linvel().z)), 1.4); const l = b.body.linvel(); b.body.setLinvel({ x: -l.x * 0.25, y: 2, z: -l.z * 0.25 }, true); if (v.leven <= 0) break } }
          if (v.leven > 0) for (const w of L.voertuigen) if (!w.weg && Math.abs(w.snel) > 5 && w.p.distanceTo(V(v.p.x, v.p.y + 0.6, v.p.z)) < v.D.maat + 2 && !(klok - (v.autoT || -9) < 0.8)) { v.autoT = klok; tref(v, v.D.baas ? 3 : 4, w.p, 2); break }
        }
        for (const v of [...lijst]) { if (v.leven <= 0) continue; if (natuur.heeftGrond(v.p.x, v.p.z)) denkNa(v, dt); if (!lijst.includes(v)) continue; v.D.mens ? tekenRidder(v) : v.s === 'worm' ? tekenWorm(v) : v.s === 'draak' ? tekenDraak(v) : tekenReus(v) }
      }
      if (schoten.length || brokken.length || vonk.length || golfT < 9 || splinter.mesh.count || rots.mesh.count || brok.mesh.count || vuur.count) effecten(dt)
      for (const k in G) for (const n in G[k]) { const g = G[k][n]; if (g.mesh.count || g.was) g.klaar(); g.was = g.mesh.count; g.mesh.visible = g.mesh.count > 0 }
      toon(); return lijst.length
    },
  })
}
