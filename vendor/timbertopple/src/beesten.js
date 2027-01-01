// De dieren leven: grazen, lopen, schrikken, meelopen. Je kunt ze geen pijn doen.
import * as THREE from '../lib/three.module.js?v=1'
import { Houtgroep } from './materialen.js?v=1'
import { DIEREN, deel } from './dieren.js?v=1'
import { STUK, stukNr, isNat, wegAfstand, LANDING } from './wereld.js?v=1'
import { dorpBij } from './dorpen.js?v=1'
import { R } from './natuurkunde.js?v=1'
import { roep } from './geluid.js?v=1'

const V = (x, y, z) => new THREE.Vector3(x, y, z), OP = V(0, 1, 0), EEN = V(1, 1, 1), PI2 = Math.PI * 2
const w = (x, z, n) => { const v = Math.sin(x * 127.1 + z * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v) }
const naar = (a, b, k) => a + (b - a) * k, verschil = (a, b) => { let d = (b - a) % PI2; if (d > Math.PI) d -= PI2; if (d < -Math.PI) d += PI2; return d }
export const ZADEL = 1.0
// De dieren bij je huis, altijd op dezelfde plek.
const THUIS = [['hond', 2.5, 8.5], ['paard', -12, 10], ['koe', -5, 11], ['koe', -2, 14], ['schaap', -9, 13], ['schaap', -7, 15], ['schaap', -11, 15.5], ['varken', -14, 13], ['kip', -3, 9.5], ['kip', -1.5, 11], ['kip', -5, 8.5], ['eend', 9, 15], ['eend', 12, 20], ['vis', 10, 18], ['vis', 8, 20], ['vis', 12, 16], ['konijn', -15, -11], ['konijn', -17, -9], ['hert', -22, -13], ['konijn', 20, -12], ['hert', 24, -10]]
// Welke dieren horen er in dit stuk van de wereld?
export function kudde(cx, cz) {
  const x0 = cx * STUK, z0 = cz * STUK, uit = THUIS.filter(([, x, z]) => stukNr(x) === cx && stukNr(z) === cz); if (Math.max(Math.abs(x0 + 10), Math.abs(z0 + 10)) < 45) return uit
  const r = n => w(cx, cz, 300 + n), plek = n => [x0 + 2 + r(n) * 16, z0 + 2 + r(n + 1) * 16], mx = x0 + 10, mz = z0 + 10, d = dorpBij(mx, mz), dd = d ? Math.hypot(mx - d.x, mz - d.z) : 99
  const erbij = (s, n, k) => { for (let i = 0; i < n; i++) { const [x, z] = plek(20 + k * 9 + i * 2); uit.push([s, x, z]) } }
  if (isNat(mx, mz) || isNat(x0 + 5, z0 + 5) || isNat(x0 + 15, z0 + 15)) { if (r(1) < 0.8) { erbij('eend', 1 + Math.floor(r(2) * 3), 0); erbij('vis', 2, 1) } return uit }
  if (dd < 34) { const k = r(3); if (k < 0.3) erbij('kip', 3, 0); else if (k < 0.45) erbij('hond', 1, 0); else if (k < 0.6) erbij('varken', 2, 0); else if (k < 0.7) erbij('paard', 1, 0); return uit }
  const k = r(4); if (k < 0.1) erbij('koe', 2 + Math.floor(r(5) * 2), 0); else if (k < 0.2) erbij('schaap', 3 + Math.floor(r(5) * 2), 0); else if (k < 0.26) erbij('paard', 2, 0); else if (k < 0.38) erbij('hert', 1 + Math.floor(r(5) * 2), 0); else if (k < 0.56) erbij('konijn', 2 + Math.floor(r(5) * 2), 0); else if (k < 0.62) erbij('varken', 2, 0)
  return uit
}
export function maakBeesten({ scene, materiaal, wereld, natuur, blokken, staat, lopen, spaanders, geluid, meld, bewaar, tas }) {
  const lijst = [], weg = new Set(), stukken = new Map(), G = {}, m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = V(0, 0, 0), S = V(1, 1, 1)
  let max = 30, schaduw = true, klok = 0, denk = 0, roepT = 4, kleinT = 0
  const vlekken = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), vlekstof(), 64); vlekken.count = 0; vlekken.frustumCulled = false; vlekken.renderOrder = 1; scene.add(vlekken)
  // per soort een paar groepen: lijf, kop, poot, staart, vleugels
  function groepen(s, k = 0) {
    const n = s + k; if (G[n]) return G[n]; const D = DIEREN[s], kl = D.kleuren?.[k], g = G[n] = {}
    for (const [a, f] of [['lijf', D.lijf], ['kop', D.kop?.[1]], ['poot', D.poot?.[0]], ['staart', D.staart?.[1]], ['vleugel', D.vleugel?.[1]]]) if (f) { g[a] = new Houtgroep(scene, deel(f, kl), materiaal, a === 'poot' ? 16 : 4); g[a].schaduw = schaduw }
    return g
  }
  const grond = (x, y, z, ver = 5) => natuur.straal({ x, y, z }, { x: 0, y: -1, z: 0 }, ver, true)
  function nieuw(s, x, z, y, extra) {
    const D = DIEREN[s]; if (!natuur.heeftGrond(x, z)) return null
    if (D.water) { const top = wereld.waterHoogte(x, -0.5, z); if (top === null) return null; y = top - (D.diep || 0) }
    else if (y === undefined) { const t = wereld.top(Math.floor(x), Math.floor(z)); if (t < -8 || wereld.soort(Math.floor(x), t - 1, Math.floor(z)) !== 3 && !extra?.eigen) return null; y = t }
    const d = { s, D, p: V(x, y, z), yaw: w(x, z, 7) * PI2, v: 0, vy: 0, wil: 0, modus: 'staan', t: 1 + w(x, z, 8) * 5, loop: 0, buk: 0, groot: 0, kl: D.kleuren ? Math.floor(w(x, z, 9) * D.kleuren.length) : 0, ...extra }; lijst.push(d); return d
  }
  const eigenen = () => lijst.filter(d => d.eigen)
  function maakEigen(d) { if (d.eigen) return; if (eigenen().length > 40) return; d.eigen = true; if (d.van) { weg.add(d.van); d.van = null } bewaar() }
  // vogels: een groepje dat rondjes vliegt, altijd bij je in de buurt
  const vogels = [0, 1, 2, 3, 4].map(i => ({ s: 'vogel', D: DIEREN.vogel, p: V(0, 12, 0), yaw: 0, v: 5, fase: i * 1.7, r: 9 + i * 2.2, h: 9 + i * 0.8, loop: i, groot: 1, kl: 0, buk: 0 })), nest = V(0, 0, 0)
  const schrik = (p, r, van = p) => { for (const d of lijst) if (d !== lopen().ik().paard && !d.D.lucht && d.p.distanceTo(p) < r) { d.modus = 'vlucht'; d.t = 1.6 + Math.random() * 1.4; d.van_ = van.clone(); d.wil = Math.atan2(d.p.x - van.x, d.p.z - van.z) + (Math.random() - 0.5) * 0.7 } }
  function stukkenBij(p) {
    const cx = stukNr(p.x), cz = stukNr(p.z)
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const k = (cx + a) + ',' + (cz + b); if (stukken.has(k) || !natuur.heeftGrond((cx + a + 0.5) * STUK, (cz + b + 0.5) * STUK)) continue
      stukken.set(k, [cx + a, cz + b]); kudde(cx + a, cz + b).forEach(([s, x, z], i) => { const van = k + ',' + i; if (!weg.has(van) && lijst.length < max) nieuw(s, x, z, undefined, { van }) })
    }
    for (const [k, [a, b]] of stukken) if (Math.max(Math.abs(a - cx), Math.abs(b - cz)) > 3) stukken.delete(k)
    for (let i = lijst.length - 1; i >= 0; i--) { const d = lijst[i]; if (!d.eigen && Math.hypot(d.p.x - p.x, d.p.z - p.z) > 78) { lijst.splice(i, 1); stukken.delete((d.van || '').split(',').slice(0, 2).join()) } }
  }
  const magZijn = (d, x, z) => {   // kan hij hier staan? Geeft de hoogte, of null
    if (!natuur.heeftGrond(x, z)) return null
    if (d.D.water) { const top = wereld.waterHoogte(x, d.p.y + 0.1, z); return top === null || Math.abs(top - (d.D.diep || 0) - d.p.y) > 0.3 ? null : top - (d.D.diep || 0) }
    const h = grond(x, d.p.y + 1.3, z, 3.6); if (!h) return null; const y = h.punt.y, dh = y - d.p.y
    if (dh > (h.body || h.bouwsel ? 0.35 : 1.08) || dh < -1.3 || wereld.waterHoogte(x, y + 0.1, z) !== null) return null
    return y
  }
  // past hij hier tussen de blokken en hekken? Zijn breedte telt mee.
  const NUL = { x: 0, y: 0, z: 0, w: 1 }, klem = (d, dx, dz) => { const r = Math.max(0.2, d.D.maat * 0.5), h = d.D.hoog * 0.3; return !!natuur.w.intersectionWithShape({ x: d.p.x + dx, y: d.p.y + 0.38 + h, z: d.p.z + dz }, NUL, d.D.vorm ||= new R.Cuboid(r, h, r), undefined, undefined, undefined, undefined, c => (c.parent() || natuur.bouwsel.has(c.handle)) && !natuur.negeer.has(c.handle) && !natuur.auto.has(c.handle)) }
  function beweeg(d, dt) {
    const D = d.D, op = d.v > 0.05
    if (op) {
      const sx = Math.sin(d.yaw), sz = Math.cos(d.yaw)
      if ((d.kijkT = (d.kijkT || 0) - dt * Math.max(1, d.v)) <= 0) {   // even vooruit kijken
        d.kijkT = 0.16; const v = D.maat + 0.35, y = magZijn(d, d.p.x + sx * v, d.p.z + sz * v), muur = !D.water && klem(d, sx * 0.34, sz * 0.34) && !klem(d, 0, 0)
        d.vrij = y !== null && !muur; if (d.vrij && y > d.p.y + 0.3 && d.vy <= 0 && !D.water) { d.vy = Math.sqrt(2 * 18 * (y - d.p.y + 0.25)); d.sprong = true }
        if (!d.vrij) { d.wil = d.yaw + (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.4); d.v *= 0.2; d.bots = (d.bots || 0) + 1; if (d.bots > 7) { d.modus = 'staan'; d.t = 2; d.bots = 0 } }
        else d.bots = 0
      }
      if (d.vrij) { d.p.x += sx * d.v * dt; d.p.z += sz * d.v * dt }
    }
    if (D.water) { const top = wereld.waterHoogte(d.p.x, d.p.y + 0.1, d.p.z); if (top !== null) d.p.y = naar(d.p.y, top - (D.diep || 0), Math.min(1, dt * 5)); return }
    if (op || d.vy || (d.rustT = (d.rustT || 0) - dt) <= 0) { d.rustT = 0.3; const h = grond(d.p.x, d.p.y + 0.9, d.p.z, 9); d.bodem = h ? h.punt.y : d.p.y }
    if (d.p.y > d.bodem + 0.03 || d.vy > 0) { d.vy -= 18 * dt; d.p.y += d.vy * dt; if (d.p.y <= d.bodem && d.vy < 0) { d.p.y = d.bodem; d.vy = 0 } } else { d.p.y = naar(d.p.y, d.bodem, Math.min(1, dt * 14)); d.vy = 0 }
  }
  function stapDier(d, dt, ik, lokt, gevaar) {
    const D = d.D, ver = Math.hypot(d.p.x - ik.x, d.p.z - ik.z); d.groot = Math.min(1, d.groot + dt * 1.6); d.t -= dt; d.blij = Math.max(0, (d.blij || 0) - dt); if (!natuur.heeftGrond(d.p.x, d.p.z)) { d.v = 0; return }
    for (const g of gevaar) if (g.f && Math.abs(d.p.y - g.p.y) < 4) {   // een voertuig: opzij, uit de baan
      const x = d.p.x - g.p.x, z = d.p.z - g.p.z, voor = x * g.f.x + z * g.f.z, zij = x * g.f.z - z * g.f.x; if (voor < -2.5 || voor > g.r || Math.abs(zij) > 3.2) continue
      const s = zij < 0 ? -1 : 1, nx = g.f.z * s, nz = -g.f.x * s; if (d.modus !== 'vlucht') { roepOf(d, 0.6); if (!D.water && !d.vy) d.vy = 3 } d.modus = 'vlucht'; d.t = 1; d.wil = Math.atan2(nx, nz); d.opzij = true; d.yaw += verschil(d.yaw, d.wil) * Math.min(1, dt * 14)
      if (voor < 3.2 && Math.abs(zij) < 1.9) { d.p.x += nx * 9 * dt; d.p.z += nz * 9 * dt; d.groot = 1 }   // op het laatste moment: een grote sprong
    } else if (!g.f && d.modus !== 'vlucht' && d.p.distanceTo(g.p) < g.r) { schrik(d.p, 0.1, g.p); roepOf(d, 0.3) }
    let doel = 0
    if (d.modus === 'vlucht') { doel = d.opzij ? Math.max(6, D.ren) : D.ren; if (d.t < 0) { d.opzij = false; d.modus = 'staan'; d.t = 1 + Math.random() * 3 } }
    else if ((lokt && ver < 9 || d.volgt) && !D.water) {   // een appel, of hij loopt met je mee
      d.modus = 'volg'; d.wil = Math.atan2(ik.x - d.p.x, ik.z - d.p.z); const w_ = D.maat + (d.volgt ? 1.5 : 1.1); doel = ver > w_ + 5 ? D.ren : ver > w_ + 1 ? Math.max(D.loop * 2.2, 2.6) : ver > w_ ? D.loop : 0; if (d.volgt && ver > 24) { const h = lopen().S.yaw; d.p.set(ik.x - Math.sin(h) * 4, ik.y + 1, ik.z - Math.cos(h) * 4); d.vy = 0; d.groot = 0 }
      if (typeof d.volgt === 'number' && (d.volgt -= dt) <= 0) { d.volgt = false; d.modus = 'staan'; d.t = 4 }
    } else {
      if (d.modus === 'volg') { d.modus = 'staan'; d.t = 2 }
      if (D.schuw && ver < D.schuw) { schrik(d.p, 0.1, ik) } else if (ver < D.maat + 0.45 && Math.abs(d.p.y - ik.y) < 1.6) { d.wil = Math.atan2(d.p.x - ik.x, d.p.z - ik.z); doel = 2.4; d.t = Math.max(d.t, 0.5) }
      else if (d.modus === 'lopen') { doel = D.loop; if (d.t < 0) { d.modus = 'staan'; d.t = 2 + Math.random() * 7 } }
      else if (d.t < 0) { d.modus = 'lopen'; d.t = 1.5 + Math.random() * 4; d.thuis ||= d.p.clone(); const t = Math.hypot(d.thuis.x - d.p.x, d.thuis.z - d.p.z) > (D.water ? 14 : 8); d.wil = t ? Math.atan2(d.thuis.x - d.p.x, d.thuis.z - d.p.z) : d.yaw + (Math.random() - 0.5) * 3 }
    }
    if (doel || D.water) { const a = verschil(d.yaw, d.wil); d.yaw += Math.max(-1, Math.min(1, a * 2)) * dt * (doel > 2 ? 6 : 2.6); if (Math.abs(a) > 1.3) doel *= 0.35 } else if (d.modus === 'volg') d.yaw += verschil(d.yaw, d.wil) * Math.min(1, dt * 4)
    d.v = naar(d.v, doel, Math.min(1, dt * 5)); if (d.v < 0.03) d.v = 0
    beweeg(d, dt); d.buk = naar(d.buk, D.gras && d.modus === 'staan' && !d.blij && Math.sin(d.t * 1.1 + d.p.x) > -0.3 ? 1 : 0, Math.min(1, dt * 3))
  }
  const roepOf = (d, k) => { if (Math.random() < k && roepT < 2.5) { roepT = 3; const a = d.p.distanceTo(lopen().ik().p); if (a < 16) roep(d.s, 1 - a / 18) } }
  function teken(d) {
    const g = groepen(d.s, d.kl), D = d.D, loopt = Math.min(1, d.v / 1.2), snel = d.v > D.loop * 2.5, hup = D.hup && d.v > 0.2 ? Math.abs(Math.sin(d.loop * 0.55)) * 0.16 : snel && !D.water && !D.lucht ? Math.abs(Math.sin(d.loop * 0.5)) * 0.1 * D.hoog : 0, blij = d.blij ? Math.abs(Math.sin(d.blij * 9)) * 0.22 : 0
    const nik = D.lucht ? 0 : D.water ? Math.sin(klok * 1.7 + d.p.x) * 0.04 : snel ? Math.sin(d.loop * 0.5 + 0.6) * 0.07 : 0
    const k = Math.max(0.01, d.groot * (2 - d.groot)); m.compose(P.set(d.p.x, d.p.y + hup + blij + (D.water ? Math.sin(klok * 2 + d.p.z) * 0.02 : 0), d.p.z), q.setFromEuler(e.set(nik, d.yaw, D.lucht ? d.helt || 0 : D.water && D.diep ? Math.sin(klok * 6 + d.p.x) * 0.06 : 0, 'YXZ')), S.setScalar(k))
    g.lijf.zet(m); const los = (groep, [x, y, z], rx, ry = 0, rz = 0) => groep.zet(m2.compose(P.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), EEN).premultiply(m))
    if (g.kop) los(g.kop, D.kop[0], d.buk * (D.hoog > 1 ? 1.05 : 0.75) + (D.tel && d.v > 0.2 ? Math.sin(d.loop) * 0.15 : 0) + (d.buk > 0.8 ? Math.sin(klok * 7 + d.p.x) * 0.05 : 0), (1 - d.buk) * Math.sin(klok * 0.7 + d.p.x * 3) * (d.v > 0.3 ? 0.08 : 0.3))
    if (g.poot) D.poot[1].forEach((p, i) => { const f = D.hup ? (i > 1 ? 2.4 : 0) : D.tel ? i * Math.PI : snel ? (i > 1 ? 2.2 : 0) + (i % 2) * 0.5 : (i === 0 || i === 3 ? 0 : Math.PI), lucht = d.vy > 1 ? (i > 1 ? 0.6 : -0.6) : 0; los(g.poot, p, lucht || Math.sin(d.loop * (snel || D.hup ? 0.5 : 1) * (D.hup ? 1.1 : 1) + f) * (snel ? 0.85 : 0.5) * loopt) })
    if (g.staart) D.water ? los(g.staart, D.staart[0], 0, Math.sin(klok * (5 + d.v * 4) + d.p.x) * 0.5) : los(g.staart, D.staart[0], snel ? -0.5 : 0, 0, d.s === 'hond' ? Math.sin(klok * (d.volgt || d.blij ? 16 : 6)) * 0.5 : Math.sin(klok * 2 + d.p.x) * 0.2)
    if (g.vleugel) { const [x, y, z] = D.vleugel[0], a = D.lucht ? Math.sin(d.loop) * (d.zweef ? 0.08 : 0.75) + 0.12 : d.modus === 'vlucht' || d.blij ? Math.abs(Math.sin(klok * 22)) * 0.9 : 0.06; los(g.vleugel, [x, y, z], 0, 0, a); los(g.vleugel, [-x, y, z], 0, Math.PI, D.lucht ? a : a) }
  }
  function raak(o, r, ver) {   // welk dier wijs je aan?
    let b = null; for (const d of lijst) { const c = V(d.p.x, d.p.y + d.D.hoog * 0.6, d.p.z).sub(o), t = c.dot(r); if (t > 0 && t < ver + 0.4 && c.addScaledVector(r, -t).length() < Math.max(0.36, d.D.maat * 0.95) && (!b || t < b.t)) b = { d, t } } return b && b.d
  }
  function tik(d) {
    const D = d.D, L = lopen(); L.kijkNaar(d.p)
    if (staat.gereed === 'weg' && staat.modus === 'bouwen') { lijst.splice(lijst.indexOf(d), 1); if (d.van) weg.add(d.van); geluid('til'); spaanders(d.p.clone().setY(d.p.y + 0.5), 12, [0xffffff, 0xe3b77e], 1.2); meld(D.naam + ' weggehaald'); bewaar(); return }
    if (staat.gereed === 'weg') { meld('Dieren doen we geen pijn'); roep(d.s, 0.8); return }
    const appel = staat.gereed === 'plaats' && staat.vorm === 'token' && !staat.hand && staat.tokens > 0
    if (appel && D.water) { meld(`De ${D.naam.toLowerCase()} lust geen appel`); return }
    if (appel) { tas().neem('appel', 1); maakEigen(d); d.volgt = d.s === 'hond' ? true : 90; d.blij = 1.4; spaanders(d.p.clone().setY(d.p.y + D.hoog), 8, [0xe0524a, 0xf3a0a0], 0.8); roep(d.s, 1); meld(`Lekker! ${d.s === 'hond' ? 'De hond blijft nu bij je' : `De ${D.naam.toLowerCase()} loopt een tijdje met je mee`}`); return }
    d.blij = 0.7; roep(d.s, 1); if (d.s === 'paard') { opstap(d); return }
    if (d.s === 'hond') { maakEigen(d); d.volgt = !d.volgt; d.thuis = d.p.clone(); meld(d.volgt ? 'De hond loopt met je mee' : 'De hond blijft hier'); bewaar(); return }
    if (d.volgt) { d.volgt = false; d.thuis = d.p.clone(); meld(`De ${D.naam.toLowerCase()} blijft hier`); bewaar() } else meld(D.water ? D.naam + '!' : `Je aait de ${D.naam.toLowerCase()}. Met een appel loopt hij mee.`)
  }
  const paardBij = p => { let b = null; for (const d of lijst) if (d.s === 'paard') { const a = Math.hypot(d.p.x - p.x, d.p.z - p.z); if (a < 2.9 && Math.abs(d.p.y - p.y + 0.86) < 2 && (!b || a < b[0])) b = [a, d] } return b }
  function opstap(d) { const L = lopen(); if (staat.hand) { meld('Leg eerst je blok neer'); return } if (L.S.rijdt) return; if (Math.hypot(d.p.x - L.ik().p.x, d.p.z - L.ik().p.z) > 4) { meld('Loop er eerst naartoe'); return } maakEigen(d); d.volgt = false; L.opPaard(d); roep('paard', 0.8) }
  return {
    lijst, vogels, beweeg, raak, tik, schrik, paardBij, opstap, kudde,
    zetMax(n, s) { max = n; if (s !== schaduw) { schaduw = s; for (const k in G) for (const a in G[k]) G[k][a].schaduw = s } },
    zet(s, p) {   // in Bouwen: een dier neerzetten
      const D = DIEREN[s]; if (eigenen().length > 40) { meld('Er zijn hier al heel veel dieren'); return geluid('nee') }
      if (!D.water && wereld.waterHoogte(p.x, p.y + 0.1, p.z) !== null) { geluid('nee'); meld('Dit dier kan niet in het water'); return }
      const d = nieuw(s, p.x, p.z, p.y, { eigen: true, kl: D.kleuren ? Math.floor(Math.random() * D.kleuren.length) : 0, yaw: lopen().S.yaw + Math.PI, t: 3 }); if (!d) { geluid('nee'); meld(D.water ? 'Dit dier moet in het water' : 'Hier past het niet'); return }
      geluid('plaats'); roep(s, 1); spaanders(p, 8, [0xffffff, 0xe3b77e], 1); bewaar(); return d
    },
    bewaar: () => ({ weg: [...weg], eigen: eigenen().map(d => [d.s, +d.p.x.toFixed(1), +(d.p.y + 0.05).toFixed(2), +d.p.z.toFixed(1), +d.yaw.toFixed(1), d.volgt === true ? 1 : 0, d.kl]) }),
    laad(o) { lijst.length = 0; weg.clear(); stukken.clear(); this.wacht = []; for (const k of o?.weg || []) weg.add(k); for (const r of o?.eigen || []) if (DIEREN[r[0]]) { const [s, x, y, z, yaw, v, kl] = r, D = DIEREN[s]; lijst.push({ s, D, p: V(x, y, z), yaw, v: 0, vy: 0, wil: yaw, modus: 'staan', t: 2, loop: 0, buk: 0, groot: 0, kl: kl || 0, eigen: true, volgt: !!v }) } },
    stap(dt) {
      klok += dt; roepT -= dt; const L = lopen(), ik = L.rit() ? L.rit().p : L.ik().p, op = L.ik().paard; if ((denk -= dt) < 0) { denk = 0.4; stukkenBij(ik) }
      // wat is er eng? rijdende auto, laag vliegtuig, vallende blokken
      const gevaar = []; for (const v of L.voertuigen) if (!v.weg && Math.abs(v.snel) > 3 && v.naam !== 'boot') gevaar.push({ p: v.p, r: 3.5 + Math.abs(v.snel) * 0.5, f: V(0, 0, Math.sign(v.snel)).applyQuaternion(v.q).setY(0).normalize(), v }); if (staat.los) for (const b of blokken.lijst) if (b.snel > 3 && !b.vast) gevaar.push({ p: b.p, r: 3 })
      const lokt = staat.gereed === 'plaats' && staat.vorm === 'token' && !staat.hand && staat.tokens > 0 && L.S.aan
      for (const g in G) for (const a in G[g]) G[g][a].leeg(); let n = 0
      for (const d of lijst) {
        if (d === op) { const g = L.ik().pop.groep.position, oud = d.p.clone(); d.p.set(g.x, g.y - ZADEL, g.z); d.yaw = L.ik().kijk; d.v = Math.min(9, Math.hypot(L.ik().v.x, L.ik().v.z)); d.groot = 1; d.buk = 0; d.vy = L.ik().grond ? 0 : 2; d.modus = 'staan'; d.thuis = null }
        else if (Math.hypot(d.p.x - ik.x, d.p.z - ik.z) > 75) continue; else stapDier(d, dt, ik, lokt, gevaar)
        d.loop += dt * (d.v * (2.6 / Math.max(0.35, d.D.hoog)) + (d.v ? 2 : 0)); teken(d)
        if (!schaduw && !d.D.water && n < 64) { const b = Math.max(0.1, 1 - (d.p.y - (d.bodem ?? d.p.y)) * 0.2); vlekken.setMatrixAt(n++, m.compose(P.set(d.p.x, (d === op ? d.p.y : d.bodem ?? d.p.y) + 0.03, d.p.z), q.setFromAxisAngle(OP, d.yaw), S.set(d.D.maat * 1.7 * b, 1, d.D.maat * (d.D.poot?.[1].length > 2 ? 2.9 : 2) * b))) }
        if (d.modus === 'staan' && d.v < 0.1) roepOf(d, dt * 0.05)
      }
      nest.lerp(V(ik.x, 0, ik.z), Math.min(1, dt * 0.25)); if (nest.distanceTo(V(ik.x, 0, ik.z)) > 60) nest.set(ik.x, 0, ik.z)
      for (const d of vogels) { const a = klok * (4.6 / d.r) + d.fase, h = d.h + Math.sin(klok * 0.3 + d.fase) * 1.5; d.zweef = Math.sin(klok * 0.8 + d.fase * 2) > 0.35; P.set(nest.x + Math.cos(a) * d.r * 1.5, h, nest.z - 6 + Math.sin(a) * d.r); d.yaw = Math.atan2(-Math.sin(a) * 1.5, Math.cos(a)); d.p.copy(P); d.helt = 0.3; d.loop += dt * 15; d.groot = 1; teken(d) }
      for (const g in G) for (const a in G[g]) { const k = G[g][a]; if (k.mesh.count || k.was) k.klaar(); k.was = k.mesh.count; k.mesh.visible = k.mesh.count > 0 }
      vlekken.count = n; vlekken.visible = n > 0; if (n) vlekken.instanceMatrix.needsUpdate = true
      return n
    },
  }
}
function vlekstof() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 4, 32, 32, 32); v.addColorStop(0, 'rgba(45,24,10,.6)'); v.addColorStop(0.55, 'rgba(45,24,10,.35)'); v.addColorStop(1, 'rgba(45,24,10,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64)
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
}
