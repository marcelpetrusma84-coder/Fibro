// Lopen, springen, zwemmen en rijden, met de camera die meegaat.
import * as THREE from '../lib/three.module.js?v=1'
import { bots } from './geluid.js?v=1'
import { R, ZWAAR, STAP } from './natuurkunde.js?v=1'
import { maakPop, maakScherm, maakAutoModel, WIEL } from './figuren.js?v=1'
import { Boot, Vlieg } from './varen.js?v=1'
import { maakLandzoeker } from './landplek.js?v=1'
import { ZADEL } from './beesten.js?v=1'
import { X0, Z0, NX, NZ, KLEURVAN } from './wereld.js?v=1'

const V = (x, y, z) => new THREE.Vector3(x, y, z), OP = V(0, 1, 0), HALF = 0.55, DIK = 0.29, VOET = HALF + DIK + 0.02
const naar = (a, b, k) => a + (b - a) * k, hoek = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k }

class Mens {
  constructor(scene, natuur, wereld, materiaal, vrouw, plek) {
    Object.assign(this, { natuur, wereld, vrouw, naam: vrouw ? 'Bouwvrouw' : 'Bouwman', p: V(...plek), v: V(0, 0, 0), vy: 0, kijk: 0, loop: 0, gang: 0, zwaai: 0, draagt: false, zit: null, grond: true, vast: 0 })
    this.vp = this.p.clone(); this.pop = maakPop(materiaal, vrouw); this.pop.scherm = maakScherm(materiaal, vrouw); this.pop.groep.add(this.pop.scherm); scene.add(this.pop.groep)
    this.body = natuur.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...plek)); this.col = natuur.w.createCollider(R.ColliderDesc.capsule(HALF, DIK).setFriction(0.2), this.body)
    natuur.negeer.add(this.col.handle); natuur.mensen.add(this.col.handle)
    const c = this.ctrl = natuur.w.createCharacterController(0.02); c.enableSnapToGround(0.12); c.enableAutostep(0.3, 0.15, true); c.setMaxSlopeClimbAngle(0.95); c.setApplyImpulsesToDynamicBodies(true); c.setCharacterMass(2.5)
  }
  zet(x, y, z) { this.p.set(x, y, z); this.vp.copy(this.p); this.vy = 0; this.v.set(0, 0, 0); this.body.setTranslation(this.p, true); this.body.setNextKinematicTranslation(this.p) }
  stap(wens, spring) {
    this.vp.copy(this.p); if (this.zit || !this.natuur.heeftGrond(this.p.x, this.p.z)) return
    const voet = this.p.y - VOET, top = this.wereld.waterHoogte(this.p.x, voet + 0.1, this.p.z), nat = top === null ? 0 : Math.max(0, top - voet), snel = nat > 0.4 ? 0.6 : 1
    if (this.plons && nat > 0.5) { this.plons = false; this.inWater?.(this.p.x, top, this.p.z) } else if (this.plons && this.grond && this.vy <= 0) this.plons = false
    const k = this.scherm ? 0.05 : this.paard ? 0.07 : this.grond || nat ? 0.28 : 0.1; this.v.x = naar(this.v.x, wens.x * snel, k); this.v.z = naar(this.v.z, wens.z * snel, k)
    if (nat > 1.05) this.vy = naar(this.vy, spring ? 5 : Math.min(2.4, (nat - 1.05) * 6), 0.2)
    else { this.vy = Math.max(-32, this.vy - 25 * STAP); if (spring && (this.grond || nat > 0.5)) { this.vy = this.paard ? 10.2 : 8.1; this.grond = false } }
    // een ladder: loop ertegenaan en je klimt. Loop je weg, dan ga je naar beneden.
    const lad = nat > 1.05 || this.valt || this.paard ? null : this.natuur.bijLadder(this.p); this.klimt = false
    if (lad) { const dx = lad.p.x - this.p.x, dz = lad.p.z - this.p.z, l = Math.hypot(dx, dz) || 1, duw = (wens.x * dx + wens.z * dz) / l; if (duw > 0.6 || !this.grond) { this.klimt = !this.grond || duw > 0.6; this.vy = spring ? 4.6 : duw > 0.6 ? 3.5 : duw < -0.6 ? -3.2 : 0.42; this.v.x *= 0.8; this.v.z *= 0.8 } }
    if (this.zweeft) { this.vy = naar(this.vy, spring ? 7 : this.zak ? -7 : 0.417, 0.2); if (this.grond && this.zak) this.zweeft = false }
    if (this.valt) {   // uit het vliegtuig gesprongen: de parachute gaat vanzelf open
      if (!this.scherm && this.vy < -5) { const h = this.natuur.straal(this.p, { x: 0, y: -1, z: 0 }, 40, true); if (!h || h.t > 3.5) { this.scherm = true; this.open?.() } }
      if (this.scherm) this.vy = naar(this.vy, -2.4, 0.3)
      if ((this.grond && this.vy <= 0 && this.valt++ > 20) || nat > 0.3) this.valt = this.scherm = false; else this.valt++
    }
    if (this.grond && !spring && Math.hypot(this.v.x, this.v.z) < 0.02 && this.stilstand && !this.natuur.anders) { this.vy = 0; if (++this.stilstand % 6) return }
    const wil = { x: this.v.x * STAP, y: this.vy * STAP, z: this.v.z * STAP }, eigen = this.natuur.mensen
    this.ctrl.computeColliderMovement(this.col, wil, undefined, undefined, c => !eigen.has(c.handle) && !this.natuur.ladder.has(c.handle)); const m = this.ctrl.computedMovement()
    const was = this.grond; this.grond = this.ctrl.computedGrounded()
    if (this.grond && this.vy < 0) { if (!was && this.vy < -6) this.plof?.(-this.vy); this.vy = -0.5 } else if (this.vy > 0 && m.y < wil.y * 0.4) this.vy = 0
    // Loop je tegen een blok van één hoog, dan spring je vanzelf.
    const wilt = Math.hypot(wil.x, wil.z), ging = Math.hypot(m.x, m.z)
    this.vast = !this.klimt && !this.zweeft && wilt > 0.025 && ging < wilt * 0.45 && (this.grond || nat > 0.5) ? this.vast + 1 : 0
    if (this.vast > 4) {
      const d = V(wil.x, 0, wil.z).normalize().multiplyScalar(0.5), vorm = new R.Capsule(HALF, DIK * 0.9)
      const ruimte = op => !this.natuur.w.intersectionWithShape({ x: this.p.x + d.x, y: this.p.y + op, z: this.p.z + d.z }, { x: 0, y: 0, z: 0, w: 1 }, vorm, undefined, undefined, undefined, undefined, c => !eigen.has(c.handle) && !this.natuur.ladder.has(c.handle))
      if (ruimte(1.12)) { this.vy = 7.7; this.grond = false } else if (nat > 0.3 && ruimte(2.12)) { this.vy = 10.8; this.grond = false }   // uit het water ook op een hoge oever
      this.vast = 0
    }
    this.p.x = Math.max(X0 + 0.5, Math.min(X0 + NX - 0.5, this.p.x + m.x)); this.p.y += m.y; this.p.z = Math.max(Z0 + 0.5, Math.min(Z0 + NZ - 0.5, this.p.z + m.z))
    this.stilstand = this.grond && Math.abs(m.y) < 0.004 && ging < 0.001 ? (this.stilstand || 0) + 1 : 0
    this.body.setNextKinematicTranslation(this.p)
  }
  teken(dt, f, klok) {   // de houding
    const { groep, lijf, benen, armen, hoofd } = this.pop, zit = this.zit
    if (!zit) {
      const s = Math.hypot(this.v.x, this.v.z); if (s > 0.4) this.kijk = hoek(this.kijk, Math.atan2(this.v.x, this.v.z), 1 - Math.exp(-dt * (this.paard ? 6 : 13)))
      this.gang = naar(this.gang, Math.min(1, s / 4), 1 - Math.exp(-dt * 12)); this.loop += dt * (4 + s * 1.7)
      groep.position.lerpVectors(this.vp, this.p, f); groep.position.y -= VOET - (this.paard ? ZADEL : 0); groep.quaternion.setFromAxisAngle(OP, this.kijk)
    }
    const g = zit ? 0 : this.gang, z = Math.sin(this.loop) * g, lucht = !zit && !this.grond && !this.klimt ? 1 : 0; this.zwaai = Math.max(0, this.zwaai - dt * 3.6)
    benen[0].rotation.x = zit ? -1.45 : z * 0.95 + lucht * 0.5; benen[1].rotation.x = zit ? -1.45 : -z * 0.95 - lucht * 0.35
    lijf.position.y = Math.abs(Math.cos(this.loop)) * 0.035 * g; lijf.rotation.x = g * 0.06
    const sla = Math.sin(this.zwaai * Math.PI) * 1.9, groet = this.groet > 0
    this.pop.scherm.visible = !!this.scherm; if (this.scherm) this.pop.scherm.rotation.set(Math.sin(klok * 1.9) * 0.07, 0, Math.sin(klok * 1.4) * 0.09)
    const doel = zit ? (zit.stuurt ? [-1.25, -1.25] : [-0.55, -0.55]) : this.draagt || this.scherm ? [-2.95, -2.95] : [-z * 0.8 - 0.12 - lucht * 0.9 - sla, z * 0.8 - 0.05 - lucht * 0.9]
    armen[0].rotation.x = doel[0]; armen[1].rotation.x = groet && !zit && !this.draagt ? -2.7 : doel[1]
    if (this.klimt) { const k = Math.sin(this.p.y * 5); armen[0].rotation.x = -2.5 + k * 0.5; armen[1].rotation.x = -2.5 - k * 0.5; benen[0].rotation.x = -0.5 - k * 0.5; benen[1].rotation.x = -0.5 + k * 0.5 }
    else if (this.zweeft) { lijf.rotation.x = 0.12 + g * 0.35; benen[0].rotation.x = 0.35 + g * 0.5; benen[1].rotation.x = 0.2 + g * 0.5; if (!this.draagt) { armen[0].rotation.x = 0.35 - sla; armen[1].rotation.x = 0.35 } }
    if (this.paard) { const s = Math.min(1, Math.hypot(this.v.x, this.v.z) / 6), h = Math.abs(Math.sin(klok * 9)) * 0.07 * s; groep.position.y += h; lijf.position.y = 0; lijf.rotation.x = 0.1 * s; benen[0].rotation.set(-0.95, 0, -0.5); benen[1].rotation.set(-0.95, 0, 0.5); if (!this.draagt) { armen[0].rotation.x = -0.95 - sla * 0.6; armen[1].rotation.x = -0.95 } } else benen[0].rotation.z = benen[1].rotation.z = 0
    armen[0].rotation.z = -0.09; armen[1].rotation.z = groet && !zit ? 0.25 + Math.sin(klok * 11) * 0.3 : 0.09; hoofd.rotation.z = g ? 0 : Math.sin(klok * 1.3 + (this.vrouw ? 2 : 0)) * 0.025
  }
}
class Auto {
  constructor(scene, natuur, wereld, materiaal, plek) {
    this.natuur = natuur; this.wereld = wereld; this.model = maakAutoModel(materiaal); scene.add(this.model.groep); this.p = V(...plek); this.q = new THREE.Quaternion().setFromAxisAngle(OP, Math.PI / 2); this.vp = this.p.clone(); this.vq = this.q.clone(); this.gas = this.stuur = this.sturen = 0; this.rem = true; this.om = 0; this.nat = 0
    const b = this.body = natuur.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...plek).setRotation(this.q).setAdditionalMassProperties(12, V(0, -0.34, 0), V(11, 12, 5), { x: 0, y: 0, z: 0, w: 1 }).setLinearDamping(0.12).setAngularDamping(0.9).setCcdEnabled(true))
    this.cols = [[0.83, 0.2, 1.66, 0.05, 0], [0.56, 0.12, 0.5, 0.3, 1.0], [0.72, 0.16, 0.08, 0.42, -0.6]].map(([x, y, z, h, v]) => natuur.w.createCollider(R.ColliderDesc.cuboid(x, y, z).setTranslation(0, h, v).setDensity(0).setFriction(0.25), b))
    for (const c of this.cols) natuur.auto.add(c.handle)
    const v = this.rij = natuur.w.createVehicleController(b); v.indexUpAxis = 1; v.setIndexForwardAxis = 2
    for (const [i, [s, z]] of [[-1, 1], [1, 1], [-1, -1], [1, -1]].entries()) {
      v.addWheel(V(s * WIEL.x, 0.02, z * WIEL.z), V(0, -1, 0), V(-1, 0, 0), 0.24, WIEL.r); v.setWheelSuspensionStiffness(i, 42); v.setWheelSuspensionCompression(i, 3.6); v.setWheelSuspensionRelaxation(i, 4.4); v.setWheelMaxSuspensionTravel(i, 0.22); v.setWheelMaxSuspensionForce(i, 900); v.setWheelFrictionSlip(i, 2.6); v.setWheelSideFrictionStiffness(i, 0.9)
    }
  }
  zet(x, y, z, yaw) { this.p.set(x, y, z); this.q.setFromAxisAngle(OP, yaw); this.vp.copy(this.p); this.vq.copy(this.q); this.body.setTranslation(this.p, true); this.body.setRotation(this.q, true); this.body.setLinvel(V(0, 0, 0), true); this.body.setAngvel(V(0, 0, 0), true) }
  get snel() { return this.rij.currentVehicleSpeed() }
  stap(stuurt, rechtop) {
    this.vp.copy(this.p); this.vq.copy(this.q); const v = this.rij, s = this.snel; if (stuurt && this.gas) this.body.wakeUp()
    this.sturen = naar(this.sturen, this.stuur * (0.62 - Math.min(0.5, Math.abs(s) * 0.034)), 0.14)
    const remt = !stuurt || this.gas === 0 || this.gas * s < -0.5, kracht = stuurt && !(remt && Math.abs(s) > 0.6) ? this.gas * (this.gas > 0 ? 66 : 34) * Math.max(0, 1 - Math.abs(s) / (this.gas > 0 ? 23 : 7)) : 0
    for (let i = 0; i < 4; i++) { v.setWheelEngineForce(i, kracht); v.setWheelBrake(i, remt ? (stuurt ? (this.gas === 0 ? 0.22 : 1.5) : 1.8) : 0); if (i < 2) v.setWheelSteering(i, -this.sturen) }
    if (stuurt || !this.body.isSleeping()) { const e = this.natuur; v.updateVehicle(STAP, undefined, undefined, c => !e.mensen.has(c.handle) && !e.auto.has(c.handle)) }
    this.nat = this.natuur.drijf(this.body) ? this.nat + STAP : 0
    const op = OP.clone().applyQuaternion(this.q).y; this.om = op < 0.35 ? this.om + STAP : 0
    if (this.om > 1.6 || this.nat > 2.5 || this.p.y < -12) rechtop()
  }
  lees() { this.p.copy(this.body.translation()); this.q.copy(this.body.rotation()) }
  teken(f) {
    const g = this.model.groep, OMLAAG = 0.62; g.position.lerpVectors(this.vp, this.p, f); g.quaternion.slerpQuaternions(this.vq, this.q, f); g.position.add(V(0, -OMLAAG, 0).applyQuaternion(g.quaternion))
    this.model.wielen.forEach((w, i) => { w.g.position.y = OMLAAG + 0.02 - (this.rij.wheelSuspensionLength(i) ?? 0.2); w.draai.rotation.x = this.rij.wheelRotation(i) || 0; if (i < 2) w.g.rotation.y = -this.sturen }); this.model.stuur.rotation.set(-0.9, 0, 0); this.model.stuur.rotateY(-this.sturen * 2)
  }
}
// Een zachte ronde schaduw onder je voeten (telefoon): kost bijna niets en kan niet flikkeren.
function maakVlek(scene) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 4, 32, 32, 32); v.addColorStop(0, 'rgba(45,24,10,.62)'); v.addColorStop(0.55, 'rgba(45,24,10,.38)'); v.addColorStop(1, 'rgba(45,24,10,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 1; scene.add(m); return m
}
const rustig = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
export function maakLopen({ licht, scene, doek, camera, kijk, natuur, wereld, materiaal, staat, blokken, omval, opnieuw, meld, geluid, motor, spaanders, ververs, bouwen, tas, dieren }) {
  const vrij = (x, z, half = V(0.32, 0.8, 0.32)) => { let y = -1; const s = new R.Cuboid(half.x, half.y, half.z), goed = h => !natuur.w.intersectionWithShape({ x, y: h, z }, { x: 0, y: 0, z: 0, w: 1 }, s); for (let h = -0.5; h < 24; h += 0.25) if (goed(h + half.y + 0.05)) { y = h; break } return y }
  const plek = (x, z) => [x, vrij(x, z) + VOET + 0.05, z]
  const mensen = [new Mens(scene, natuur, wereld, materiaal, false, plek(-1.2, 6.3)), new Mens(scene, natuur, wereld, materiaal, true, plek(0.6, 5.2))]
  const auto = new Auto(scene, natuur, wereld, materiaal, [-10, 1.2, 6]), boot = new Boot(scene, natuur, wereld, materiaal), vlieg = new Vlieg(scene, natuur, wereld, materiaal)
  Object.assign(auto, { naam: 'auto', zitten: [[0.4, 0.27, -0.22], [-0.4, 0.27, -0.22]], ver: 7.2, vlek: [2.7, 4.3], bij: 3.4 })
  const voertuigen = [auto, boot, vlieg], zoeker = maakLandzoeker(wereld, blokken, voertuigen); let rit = null, breder = 0, landT = 0, gevonden = null
  // laat op de grond zien waar hij gaat landen
  const baanvlak = new THREE.Group(); baanvlak.visible = false; scene.add(baanvlak)
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-1.2, 0], [0, 1.1], [1.2, 0], [1.2, 0.7], [0, 1.8], [-1.2, 0.7]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0xfff6df, transparent: true, opacity: 0.75, depthWrite: false })); m.position.z = i * 2.4; baanvlak.add(m) }
  let laatsteWeg = [-10, 6, Math.PI / 2]
  mensen[0].kijk = mensen[1].kijk = Math.PI; mensen[1].kijk = 0.4; for (const m of mensen) m.plof = h => { geluid(h > 14 ? 'gooi' : 'til'); spaanders(m.p.clone().setY(m.p.y - VOET), 5, [0xdcb079], 0.5) }
  const S = { aan: true, wie: 0, yaw: Math.PI, pitch: -0.16, ogen: false, rijdt: false, stok: [0, 0], toets: new Set(), spring: false, sprong: -99, slot: false, geenSlot: false, ver: 5.6 }
  const ik = () => mensen[S.wie], ander = () => mensen[1 - S.wie]
  const vlekken = [0, 1, 2, 3].map(() => maakVlek(scene))
  // licht = ronde schaduwen onder je voeten, anders echte
  function zetLicht(aan) { licht = aan; for (const v of vlekken) v.visible = false; for (const g of [mensen[0].pop.groep, mensen[1].pop.groep, ...voertuigen.map(v => v.model.groep)]) g.traverse(o => { if (!o.material?.transparent) o.castShadow = !aan }) }
  zetLicht(licht)
  function vlek(i, p, b, l, draai, aan) {
    const v = vlekken[i]; v.visible = aan; if (!aan) return
    const h = natuur.straal({ x: p.x, y: p.y + 0.6, z: p.z }, { x: 0, y: -1, z: 0 }, 26, true); if (!h) { v.visible = false; return }
    const hoog = Math.max(0, h.t - 0.6), k = 1 + hoog * 0.12; v.position.set(p.x, h.punt.y + 0.025, p.z); v.scale.set(b * k, 1, l * k); v.quaternion.setFromAxisAngle(OP, draai); v.material.opacity = Math.max(0.15, 1 - hoog * 0.22)
  }
  // ---- botsen: blokken gaan kapot of vliegen weg. Dan staat Omvallen aan, zodat je alles met "Zet terug" kunt herstellen.
  const vuil = [], KLEUR = { 1: 0xdcb079, 2: 0xdcb079, 3: 0x6ba53f, 4: 0x8d5a33, 5: 0x5c9c3c, 8: 0xa87648, 9: 0xf3ead6, 10: 0xbf4038, 11: 0x3b72a6, 12: 0xe2b53a, 13: 0x5f9444, 14: 0x94643c, 15: 0x9ccbe2, 18: 0x3f7f50 }; let puin = 0, puinT = 0, tikT = 0
  function wek(p, r) { for (const b of blokken.lijst) if (b.p.distanceTo(p) < r) { if (b.vast) blokken.zetVast(b, false); b.body.wakeUp() } }
  const gooiWeg = (b, f, v) => { b.body.setLinvel({ x: f.x * v + (Math.random() - 0.5) * 5, y: 3 + Math.random() * 5, z: f.z * v + (Math.random() - 0.5) * 5 }, true); b.body.setAngvel({ x: Math.random() * 12 - 6, y: Math.random() * 8 - 4, z: Math.random() * 12 - 6 }, true) }
  function sloop(f) {   // wat het vliegtuig raakt. Geeft terug hoeveel blokken dat waren.
    const q = vlieg.q, vooruit = vlieg.v * STAP * 3, m = V(0, 0.38, 0.5 + vooruit / 2).applyQuaternion(q).add(vlieg.p), raak = natuur.inDoos(m, q, 2.15, 0.78, 1.15 + vooruit / 2).map(b => blokken.van(b)).filter(Boolean), cel = new Map()
    for (let x = -2; x <= 2; x += 0.5) for (const y of [-0.35, 0.2, 0.7, 1.15]) for (const z of [0, 0.7, 1.4, 1.7 + vooruit]) {
      if (z > 1 && Math.abs(x) > 0.6 && z > 1.2 + vooruit) continue
      const p = V(x, y, z).applyQuaternion(q).add(vlieg.p).floor(), s = wereld.soort(p.x, p.y, p.z); if (KLEUR[s]) cel.set(p.toArray().join(), [p, s])
    }
    if (!raak.length && !cel.size) { if (performance.now() - puinT > 900) puin = 0; return 0 }
    puinT = performance.now(); omval(); if (puinT - tikT > 70) { tikT = puinT; geluid('hak') }
    for (const b of raak) { if (puin++ % 2) { spaanders(b.p, 7, [0xe3b77e, 0x9c6538], 1.5); blokken.haalWeg(b) } else { if (b.vast) blokken.zetVast(b, false); gooiWeg(b, f, vlieg.v * 1.05) } }
    let i = 0
    for (const [p, s] of cel.values()) {
      if (i++ > 9) break
      const c = p.clone().addScalar(0.5), r = wereld.hak(p.x, p.y, p.z, vuil); if (!r) continue; for (const w of r.weg) natuur.vakje(...w)
      for (const l of r.los) blokken.voegToe('kubus', l.kleur, V(l.x + 0.5, l.y + 0.5, l.z + 0.5), new THREE.Quaternion())
      if (puin++ % 3 === 0 && puin < 45 && blokken.lijst.length < 450) gooiWeg(blokken.voegToe('kubus', KLEURVAN[s], c.add(V(0, 0.2, 0)), new THREE.Quaternion()), f, vlieg.v * 0.8); else if (i < 7) spaanders(c, 4, [KLEUR[s], 0x9c6538], 1.5)
    }
    wek(vlieg.p, 6); return raak.length * 0.6 + Math.min(i, 10)
  }
  function knal(p) {   // het vliegtuig slaat in: een gat in de grond, en alles eromheen vliegt weg
    omval(); geluid('knal'); const top = wereld.waterHoogte(p.x, p.y - 0.5, p.z), K = 2.5, grond = V(p.x, p.y - 0.7, p.z)
    if (top !== null) spaanders(V(p.x, top, p.z), 26, [0xffffff, 0x8cc7e6], 2.2)
    for (const b of [...blokken.lijst]) { const r = b.p.clone().sub(grond), d = r.length(); if (d > 4.5) continue; if (b.vast) blokken.zetVast(b, false); if (d < 2 && puin++ % 2) { spaanders(b.p, 5, [0xe3b77e, 0x9c6538], 1.7); blokken.haalWeg(b) } else gooiWeg(b, r.setY(0).normalize(), 11 - d * 1.8) }
    let n = 0
    for (let x = -3; x <= 3; x++) for (let y = 3; y >= -3; y--) for (let z = -3; z <= 3; z++) {
      const c = V(Math.floor(grond.x) + x, Math.floor(grond.y) + y, Math.floor(grond.z) + z), m = c.clone().addScalar(0.5), d = m.distanceTo(grond), s = wereld.soort(c.x, c.y, c.z); if (d > K || !KLEUR[s]) continue
      const r = wereld.hak(c.x, c.y, c.z, vuil); if (!r) continue; for (const w of r.weg) natuur.vakje(...w); for (const l of r.los) blokken.voegToe('kubus', l.kleur, V(l.x + 0.5, l.y + 0.5, l.z + 0.5), new THREE.Quaternion())
      if (n++ % 3 === 0 && n < 36 && blokken.lijst.length < 450) gooiWeg(blokken.voegToe('kubus', KLEURVAN[s], m.clone().add(V(0, 1.2, 0)), new THREE.Quaternion()), m.sub(grond).setY(0).normalize(), 5)
    }
    // stukken van het vliegtuig zelf
    ;[['plank', 'beuken'], ['plank', 'beuken'], ['plank', 'rood'], ['rol', 'rood'], ['kubus', 'rood'], ['plank', 'eiken']].forEach(([v, k], i) => { const h = i * 1.05; gooiWeg(blokken.voegToe(v, k, V(p.x + Math.cos(h) * 1.4, p.y + 1.6 + i * 0.35, p.z + Math.sin(h) * 1.4), new THREE.Quaternion().setFromAxisAngle(OP, h)), V(Math.cos(h), 0, Math.sin(h)), 5) })
    spaanders(p, 34, [0xc2453c, 0xe3b77e, 0x9c6538], 2.4); wek(p, 7)
  }
  function ram() {   // de auto rijdt ergens tegenaan
    const s = auto.snel; if (Math.abs(s) < 4) return
    const ver = Math.abs(s) * STAP * 4, m = V(0, 0.16, Math.sign(s) * (1.75 + ver / 2)).applyQuaternion(auto.q).add(auto.p), b = natuur.inDoos(m, auto.q, 0.86, 0.3, 0.15 + ver / 2).map(k => blokken.van(k)).filter(Boolean); if (!b.length) return
    omval(); wek(auto.p, 5.5); const f = V(0, 0, Math.sign(s)).applyQuaternion(auto.q), nu = performance.now(), v = Math.abs(s)
    for (const k of b) {   // een flinke zet, zodat de auto erdoorheen ploegt
      const l = k.body.linvel(), mee = l.x * f.x + l.z * f.z; if (mee > v * 0.7) continue
      const zij = (k.p.x - auto.p.x) * f.z - (k.p.z - auto.p.z) * f.x, d = v * 0.95 - mee; k.body.setLinvel({ x: l.x + f.x * d + f.z * zij * 2.2, y: Math.max(l.y, 1 + v * 0.16), z: l.z + f.z * d - f.x * zij * 2.2 }, true)
      if (!(nu - k.geramd < 400)) { k.geramd = nu; spaanders(k.p, 2, [0xe3b77e, 0x9c6538], 1); bots(v * 0.5, 2) }
    }
  }
  let tel = 0, kijkNa = 0, prik = null, breed = 0, weg = false
  const wens = () => {
    if (ik().slaapt) return [0, 0]
    let x = S.stok[0], z = S.stok[1]; const t = S.toets
    if (t.has('d') || t.has('arrowright')) x++; if (t.has('a') || t.has('arrowleft')) x--; if (t.has('w') || t.has('z') && false || t.has('arrowup')) z++; if (t.has('s') || t.has('arrowdown')) z--
    const l = Math.hypot(x, z); return l > 1 ? [x / l, z / l] : [x, z]
  }
  function rechtop() { const [x, z, y] = laatsteWeg; auto.zet(x, vrij(x, z, V(1.1, 0.7, 1.1)) + 0.75, z, y); auto.om = auto.nat = 0; if (rit === auto) meld('De auto staat weer op de weg') }
  boot.terug = () => { boot.begin(); if (rit === boot) meld('Het bootje ligt weer bij de steiger') }
  vlieg.terug = () => { vlieg.begin(); if (rit === vlieg) meld('Het vliegtuig staat weer op de baan') }
  vlieg.sloop = f => sloop(f); vlieg.knal = p => knal(p); vlieg.geland = () => { if (rit === vlieg) meld('Geland!') }; for (const m of mensen) m.inWater = (x, y, z) => { geluid('plons'); spaanders(V(x, y, z), 12, [0xffffff, 0x9fd0ea], 1.2) }; for (const m of mensen) m.open = () => geluid('plaats')
  boot.schuim = p => spaanders(p, 2, [0xffffff, 0xd8eef7], 0.45); vlieg.plof = () => geluid('plaats'); vlieg.zeg = meld
  // een droge plek vlak bij het voertuig
  function landplek(v, i) {
    const zij = V(1, 0, 0).applyQuaternion(v.q); zij.y = 0; zij.normalize(); const begin = Math.atan2(zij.z, zij.x) + (i ? Math.PI : 0)
    for (let s = v === auto ? 1.75 : v === vlieg ? 1.3 : 1.6; s < (v === boot ? 3.2 : 4); s += 0.4) for (let k = 0; k < 16; k++) {
      const h = begin + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, x = v.p.x + Math.cos(h) * s, z = v.p.z + Math.sin(h) * s
      if (x < X0 + 1 || z < Z0 + 1 || x > X0 + NX - 1 || z > Z0 + NZ - 1) continue
      const y = vrij(x, z); if (wereld.waterHoogte(x, y + 0.1, z) === null && Math.abs(y - v.p.y) < 3 && mensen.every(m => m.zit || Math.hypot(m.p.x - x, m.p.z - z) > 0.7)) return [x, y + VOET + 0.05, z]
    }
    return null
  }
  function uitstappen() {
    if (!rit) return true
    if (rit.lucht) return springen()
    const eerste = landplek(rit, 0)
    if (!eerste && rit === boot) {   // geen kant in de buurt: in het water springen
      const zij = V(1, 0, 0).applyQuaternion(boot.q).setY(0).normalize(), wie = mensen.filter(m => m.zit); wie.forEach(m => {
        const s = m === ik() ? 1 : -1; let p = null; for (const a of [s, -s]) { const k = boot.p.clone().addScaledVector(zij, a * 1.5); if (!p && wereld.waterHoogte(k.x, -0.5, k.z) !== null) p = k } p ||= boot.p
        m.zit = null; m.zet(p.x, boot.p.y + 1.35, p.z); m.v.copy(zij).multiplyScalar(s * 3.5); m.vy = 5; m.grond = false; m.plons = true; m.col.setEnabled(true); m.kijk = Math.atan2(zij.x * s, zij.z * s)
      })
      boot.gas = boot.stuur = boot.klim = 0; rit = null; S.rijdt = S.vliegt = false; motor(0); geluid('til'); ververs(); return true
    }
    if (!eerste) { meld('Hier kun je niet uitstappen'); return false }
    const uit = [S.wie, 1 - S.wie].map(i => mensen[i]).filter(m => m.zit)
    uit.forEach((m, i) => { m.zet(...(i ? landplek(rit, 1) || eerste : eerste)); m.zit = null; m.col.setEnabled(true); m.kijk = S.yaw })
    rit.gas = rit.stuur = rit.klim = 0; rit = null; S.rijdt = S.vliegt = false; motor(0); geluid('til'); ververs(); return true
  }
  function springen() {   // in de lucht eruit; het lege vliegtuig stort neer
    const m = mensen.find(a => a.zit), f = vlieg.voor.setY(0).normalize(), p = vlieg.p.clone().addScaledVector(f, -2.9)
    m.zit = null; m.zet(p.x, p.y + 0.3, p.z); m.v.copy(f).multiplyScalar(5); m.vy = 5; m.valt = 1; m.scherm = false; m.grond = false; m.col.setEnabled(true); m.kijk = S.yaw
    vlieg.gas = vlieg.stuur = vlieg.klim = 0; vlieg.stortNeer(); rit = null; S.rijdt = S.vliegt = false; motor(0); geluid('til'); meld('Spring!'); ververs(); return true
  }
  const naaste = () => voertuigen.filter(v => !v.afwezig).map(v => [ik().p.distanceTo(v.p), v]).sort((a, b) => a[0] - b[0])[0]
  const dichtbij = () => { if (rit) return false; if (ik().paard) return 'af'; const [d, v] = naaste() || [99, {}], bij = d < v.bij && !v.lucht && !v.kapot, p = dieren().paardBij(ik().p); return p && (!bij || p[0] < d) ? 'paard' : bij }
  // ---- paardrijden: je loopt gewoon, maar dan op een paard
  function opPaard(d) { const m = ik(); m.zweeft = false; m.paard = d; m.zet(d.p.x, d.p.y + VOET + 0.08, d.p.z); m.kijk = d.yaw; geluid('plaats'); meld('Je zit op het paard. Het springt ook over hekken.'); ververs() }
  function vanPaard(stil) {
    const m = ik(), d = m.paard; if (!d) return; m.paard = null; d.v = 0; d.vy = 0; d.wil = d.yaw; d.t = 4; if (!stil) { const zx = Math.cos(m.kijk), zz = -Math.sin(m.kijk), p = [[zx, zz], [-zx, -zz], [-zz, zx], [0, 0]].map(([a, b]) => [m.p.x + a * 1.1, vrij(m.p.x + a * 1.1, m.p.z + b * 1.1), m.p.z + b * 1.1]).find(p => Math.abs(p[1] + VOET - m.p.y) < 1.4); if (p) m.zet(p[0], p[1] + VOET + 0.05, p[2]); geluid('til') } ververs(!stil)
  }
  function instappen() {
    const h = dichtbij(); if (h === 'af') { vanPaard(); return } if (h === 'paard') { dieren().opstap(dieren().paardBij(ik().p)[1]); return }
    if (staat.hand) { meld('Leg eerst je blok neer'); return }
    if (!dichtbij()) { meld('Loop er eerst naartoe'); return }
    rit = naaste()[1]; if (rit === boot) boot.recht(); else if (rit === auto && OP.clone().applyQuaternion(auto.q).y < 0.6) { const v = V(0, 0, 1).applyQuaternion(auto.q); auto.zet(auto.p.x, auto.p.y + 0.6, auto.p.z, Math.atan2(v.x, v.z)); auto.om = 0 }
    const m = ik(), a = ander(); m.zit = { stuurt: true, plek: rit.zitten[0] }; m.col.setEnabled(false); if (rit.zitten[1] && a.p.distanceTo(rit.p) < 9) { a.zit = { plek: rit.zitten[1] }; a.col.setEnabled(false) }
    S.rijdt = true; S.vliegt = rit === vlieg; S.toets.clear(); const v = V(0, 0, 1).applyQuaternion(rit.q); S.yaw = Math.atan2(v.x, v.z); S.pitch = -0.2; rit.body.wakeUp(); bouwen().wis(); geluid('plaats'); ververs()
    if (rit === boot) meld('Vaar met de knop links of W A S D'); if (rit === vlieg) meld(matchMedia('(pointer: coarse)').matches ? 'Duw de knop omhoog voor gas. Houd dan de pijl omhoog ingedrukt.' : 'Houd W ingedrukt voor gas en dan spatie om op te stijgen')
  }
  function kies(aan) {
    if (aan === S.aan) return; if (rit && rit.lucht) { meld('Land eerst, of spring eruit'); return } if (rit && !uitstappen()) return; S.aan = aan; S.toets.clear(); S.stok = [0, 0]; if (document.pointerLockElement) document.exitPointerLock(); kijk.enabled = !aan
    if (!aan) { const p = ik().p; kijk.midden = { x: p.x, z: p.z }; kijk.target.set(p.x, p.y + 1, p.z); const v = Math.min(2, 1 / Math.min(1, camera.aspect * 1.15)); camera.position.set(p.x - Math.sin(S.yaw) * 16 * v + 2, p.y + 13 * v, p.z - Math.cos(S.yaw) * 16 * v); kijk.update(); mensen.forEach(m => { m.pop.groep.visible = true }) } else bouwen().wis(); ververs()
  }
  function wissel() { if (S.rijdt) return; vanPaard(); ik().zweeft = false; S.wie = 1 - S.wie; staat.hand && (ander().draagt = false); S.toets.clear(); mensen[S.wie].groet = 1.4; ander().v.set(0, 0, 0); S.yaw = ik().kijk; geluid('til'); meld('Je bent nu de ' + ik().naam.toLowerCase()); ververs() }
  // ---- voertuigen neerzetten en meenemen
  const NAAM = { auto, boot, vlieg }
  function laatWeg(v) { v.afwezig = true; v.weg = true; v.body.setEnabled(false); v.model.groep.visible = false }
  function zetNeer(v, x, y, z, yaw) { if (v === vlieg) { v.begin(); v.yaw = yaw } v.afwezig = false; v.weg = false; v.model.groep.visible = true; v.body.setEnabled(true); v.zet(x, y, z, yaw); v.om = v.nat = 0; if (v === auto) laatsteWeg = [x, z, yaw] }
  function zetVoertuig(naam, p) {
    const v = NAAM[naam], yaw = S.aan ? S.yaw : 0; if (v === rit) return
    if (v === boot) { const top = wereld.waterHoogte(p.x, -0.5, p.z) ?? wereld.waterHoogte(p.x, p.y + 0.5, p.z) ?? wereld.waterHoogte(p.x, p.y + 1.5, p.z); if (top === null) { geluid('nee'); meld('De boot moet in het water'); return } zetNeer(v, p.x, top + 0.06, p.z, yaw) }
    else { const half = v === auto ? V(1, 0.55, 1.5) : V(2, 1, 1.9), h = v === auto ? 0.7 : 1, k = new R.Cuboid(half.x, half.y - 0.1, half.z), q = new THREE.Quaternion().setFromAxisAngle(OP, yaw); if (natuur.w.intersectionWithShape({ x: p.x, y: p.y + half.y + 0.15, z: p.z }, q, k, undefined, undefined, undefined, v.body, c => !natuur.mensen.has(c.handle))) { geluid('nee'); meld('Hier is te weinig ruimte'); return } zetNeer(v, p.x, p.y + h, p.z, yaw) }
    if (staat.modus === 'omvallen') tas().neem(naam, 1); geluid('plaats'); spaanders(p, 12, [0xe3b77e, 0xffffff], 1.3); ververs(true)
  }
  function neemVoertuig(body) { const v = voertuigen.find(v => v.body.handle === body?.handle); if (!v || v === rit) return false; laatWeg(v); tas().geef(v.naam, staat.modus === 'omvallen' ? 1 : 0); geluid('til'); meld(staat.modus === 'omvallen' ? 'Hij zit nu in je tas' : 'Weggehaald. Je zet hem terug vanuit je tas.'); ververs(true); return true }
  // alles klaarzetten voor een wereld: waar jij staat en waar de voertuigen staan
  function begin(o) {
    if (rit) { rit.lucht = false; for (const m of mensen) if (m.zit) { m.zit = null; m.col.setEnabled(true) } rit.gas = rit.stuur = rit.klim = 0; rit = null; S.rijdt = S.vliegt = false; motor(0) }
    vanPaard(true); for (const m of mensen) m.zweeft = m.valt = m.scherm = false
    boot.begin(); vlieg.begin(); auto.zet(-10, 1.2, 6, Math.PI / 2); for (const v of voertuigen) { v.afwezig = false; v.model.groep.visible = true; const k = o && o.v ? o.v[v.naam] : staat.modus === 'omvallen' ? null : undefined; if (k === null) laatWeg(v); else if (k) zetNeer(v, ...k) }
    const p = o?.p || [-1.2, 0, 6.3]; natuur.zorgGrond([{ x: p[0], z: p[2] }], 2); wereld.rond({ x: p[0], z: p[2] }, 46, 99); natuur.w.step(); ik().zet(p[0], o?.p ? p[1] + 0.05 : plek(p[0], p[2])[1], p[2]); natuur.w.step(); ander().zet(...plek(p[0] + 1.6, p[2] - 0.8)); S.yaw = o?.yaw ?? Math.PI; S.pitch = -0.16
  }
  const stand_ = () => ({ p: ik().p.toArray().map(n => +n.toFixed(2)), yaw: +S.yaw.toFixed(2), v: Object.fromEntries(voertuigen.map(v => { const f = V(0, 0, 1).applyQuaternion(v.q); return [v.naam, v.afwezig ? null : v.lucht || v.kapot ? undefined : [+v.p.x.toFixed(2), +(v.p.y + 0.05).toFixed(2), +v.p.z.toFixed(2), +Math.atan2(f.x, f.z).toFixed(3)]] })) })
  // in één keer naar een andere plek
  function reis(x, z, naam) {
    if (rit) { meld(rit.lucht ? 'Land eerst' : 'Stap eerst uit'); return false }
    natuur.zorgGrond([{ x, z }], 2); wereld.rond({ x, z }, 50, 99); natuur.w.step(); const a = ander(), mee = a.p.distanceTo(ik().p) < 14; ik().zet(...plek(x, z)); if (mee) { natuur.w.step(); a.zet(...plek(x + 1.4, z)) } natuur.w.step()
    if (!S.aan) { const p = ik().p; kijk.midden = { x, z }; kijk.target.set(p.x, p.y + 1, p.z); camera.position.set(p.x + 2, p.y + 13, p.z + 16); kijk.update() }
    geluid('klaar'); meld('Je bent nu bij ' + naam); return true
  }
  // rondkijken
  doek.addEventListener('pointerdown', e => { if (S.aan && !S.slot && !prik) prik = { id: e.pointerId, x: e.clientX, y: e.clientY } })
  const draai = (dx, dy, k) => { S.yaw -= dx * k; S.pitch = Math.max(-1.45, Math.min(1.2, S.pitch - dy * k)); kijkNa = 1.2 }
  addEventListener('pointermove', e => { if (S.slot) { if (S.aan) draai(e.movementX, e.movementY, 0.0024) } else if (prik && e.pointerId === prik.id) { draai(e.clientX - prik.x, e.clientY - prik.y, e.pointerType === 'mouse' ? 0.0042 : 0.0062); prik.x = e.clientX; prik.y = e.clientY } })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (prik && e.pointerId === prik.id) prik = null })
  document.addEventListener('pointerlockchange', () => { S.slot = document.pointerLockElement === doek; document.body.classList.toggle('slot', S.slot); if (!S.slot) { S.toets.clear(); bouwen().wis() } })
  document.addEventListener('pointerlockerror', () => { S.geenSlot = true })
  const speeltoets = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])
  addEventListener('keydown', e => { if (!S.aan || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return; const t = e.key.toLowerCase(); if (speeltoets.has(t)) { S.toets.add(t); e.preventDefault() } if (e.key === ' ') { e.preventDefault(); if (!e.repeat) document.activeElement?.blur?.(); S.toets.add(' ') } if (e.key === 'Shift') S.toets.add('shift') })
  addEventListener('keyup', e => S.toets.delete(e.key === 'Shift' ? 'shift' : e.key.toLowerCase())); addEventListener('blur', () => S.toets.clear())
  // de joystick
  const stok = document.getElementById('stok'), knop = stok.firstElementChild; let sid = null
  const zetStok = e => { const r = stok.getBoundingClientRect(), h = r.width / 2; let x = (e.clientX - r.left - h) / (h * 0.72), y = (e.clientY - r.top - h) / (h * 0.72); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } S.stok = Math.hypot(x, y) < 0.14 ? [0, 0] : [x, -y]; knop.style.transform = `translate(${x * h * 0.62}px,${y * h * 0.62}px)` }
  stok.addEventListener('pointerdown', e => { sid = e.pointerId; stok.setPointerCapture(sid); zetStok(e); e.preventDefault() }); stok.addEventListener('pointermove', e => { if (e.pointerId === sid) zetStok(e) })
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stok.addEventListener(n, () => { sid = null; S.stok = [0, 0]; knop.style.transform = '' })
  const sk = document.getElementById('spring'); sk.addEventListener('pointerdown', e => { S.spring = true; sk.setPointerCapture(e.pointerId); e.preventDefault() }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) sk.addEventListener(n, () => { S.spring = false })
  const ok = document.getElementById('omlaag'); ok.addEventListener('pointerdown', e => { S.neer = true; ok.setPointerCapture(e.pointerId); e.preventDefault() }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ok.addEventListener(n, () => { S.neer = false })
  doek.addEventListener('wheel', e => { if (S.aan && !S.slot) S.ver = Math.max(3, Math.min(11, S.ver + Math.sign(e.deltaY) * 0.6)) }, { passive: true })

  const hulp = V(0, 0, 0)
  return {
    S, zetLicht, mensen, auto, boot, vlieg, voertuigen, rit: () => rit, ik, kies, wissel, instappen, uitstappen, rechtop, dichtbij, naar: reis, zetVoertuig, neemVoertuig, opPaard, vanPaard, begin, stand: stand_, laatWeg, land() {
      if (rit !== vlieg || !vlieg.lucht) return; if (vlieg.auto) { vlieg.auto = 0; return }
      if (vlieg.hoog > 12) { meld('Vlieg eerst wat lager'); return }
      const k = zoeker.zoek(vlieg.p, vlieg.yaw) || S.plek && gevonden; if (!k) { geluid('nee'); meld('Landen is hier niet mogelijk. Vlieg een stukje verder.'); return }
      vlieg.landOp(k); meld('Ik heb een plek gevonden. Het vliegtuig landt zelf.')
    }, zoeker,
    oog: () => { const p = ik().pop.groep.position; return V(p.x, p.y + 1.35, p.z) },
    zwaai() { ik().zwaai = 1 },
    kijkNaar(p) { if (S.aan && !S.rijdt) { ik().kijk = Math.atan2(p.x - ik().p.x, p.z - ik().p.z) } },
    // waar het opgetilde blok hangt: boven je hoofd
    draagplek(h) { const g = ik().pop.groep; return V(0, S.ogen ? 1.1 : 1.95 + h.y, S.ogen ? 3 : 0).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(OP, S.ogen ? S.yaw : ik().kijk)).add(g.position) },
    stap() {
      // vaste grond rond jou, en rond een vliegtuig in de lucht
      const plekken = [S.aan ? rit ? rit.p : ik().p : kijk.target]; if (!S.aan) plekken.push(ik().p); if (vlieg.lucht && rit !== vlieg) plekken.push(vlieg.p); natuur.zorgGrond(plekken, S.aan ? 2 : 3)
      for (const v of voertuigen) { const g = !v.afwezig && natuur.heeftGrond(v.p.x, v.p.z); if (v.body.isEnabled() !== g) v.body.setEnabled(g); v.weg = !g }
      if (vlieg.kapot && staat.modus === 'omvallen') { vlieg.kapot = 0; laatWeg(vlieg); meld('Je vliegtuig is kapot. Je kunt een nieuwe maken.') }
      if (vlieg.weg && vlieg.kapot) { vlieg.kapot = 0; vlieg.model.groep.visible = true; meld('Er staat een nieuw vliegtuig op de baan bij je huis') }
      const [x, z] = S.aan ? wens() : [0, 0], m = ik(); mensen.forEach(a => { if (a !== m || S.rijdt) a.stap(hulp.set(0, 0, 0), false) })
      if (rit) { rit.gas = Math.abs(z) > 0.15 ? z : 0; rit.stuur = x; rit.klim = (S.spring || S.toets.has(' ') ? 1 : 0) - (S.neer || S.toets.has('shift') ? 1 : 0) }
      else {
        // twee keer snel springen = vliegen (alleen in Bouwen)
        const duw = S.aan && (S.spring || S.toets.has(' ')); tel++; if (duw && !S.duw) { if (tel - S.sprong < 22 && staat.modus === 'bouwen' && !m.paard) { m.zweeft = !m.zweeft; if (m.zweeft) m.vy = 2; S.sprong = -99; geluid('til'); meld(m.zweeft ? 'Je vliegt! Houd de pijlen ingedrukt voor hoger en lager.' : 'Je loopt weer') } else S.sprong = tel } S.duw = duw
        m.zak = S.neer || S.toets.has('shift'); if (S.zweeft !== !!m.zweeft) { S.zweeft = !!m.zweeft; ververs() }
        const s = m.paard ? 9 : m.zweeft ? 11 : S.toets.has('shift') ? 7 : 4.8, c = Math.cos(S.yaw), t = Math.sin(S.yaw); m.stap(hulp.set((t * z - c * x) * s, 0, (c * z + t * x) * s), S.aan && (S.spring || S.toets.has(' '))) }
      if (rit === auto) ram()
      if (!auto.weg) auto.stap(rit === auto, rechtop); if (!boot.weg) boot.stap(rit === boot); if (!vlieg.weg) vlieg.stap(rit === vlieg)
      const hoog = rit === vlieg && vlieg.lucht, zelf = hoog && vlieg.auto > 0; let laag = hoog && (zelf || vlieg.hoog < (S.laag ? 11.5 : 10)), plek = S.plek, duik = S.duik
      if ((landT -= STAP) < 0) { landT = 0.5; if (laag && !zelf) { gevonden = zoeker.zoek(vlieg.p, vlieg.yaw); plek = !!gevonden } duik = rit === boot && !landplek(boot, 0) }
      if (hoog !== S.lucht || zelf !== S.zelf || laag !== S.laag || plek !== S.plek || duik !== S.duik) { Object.assign(S, { lucht: hoog, zelf, laag, plek, duik }); ververs() }
      baanvlak.visible = zelf; if (zelf) { const k = vlieg.plek; baanvlak.position.set(k.x, k.y + 0.05, k.z); baanvlak.rotation.y = Math.atan2(k.dx, k.dz) }
    },
    naStap() { for (const v of voertuigen) if (!v.weg) v.lees(); const v = V(0, 0, 1).applyQuaternion(auto.q); if (OP.clone().applyQuaternion(auto.q).y > 0.95 && !auto.nat && auto.p.y > -0.2 && auto.p.y < 1) laatsteWeg = [auto.p.x, auto.p.z, Math.atan2(v.x, v.z)].map((n, i) => i < 2 && Math.hypot(auto.p.x - laatsteWeg[0], auto.p.z - laatsteWeg[1]) < 2.5 ? laatsteWeg[i] : n) },
    // beweegt er iets waarvoor de schaduw opnieuw moet?
    beweegt: () => S.aan || voertuigen.some(v => !v.body.isSleeping()),
    teken(dt, f, klok) {
      if (vuil.length) { wereld.teken(vuil); vuil.length = 0; opnieuw() }
      auto.teken(f); boot.teken(f, dt, klok); vlieg.teken(f, dt); const a = ander(); if (a.groet > 0) a.groet -= dt; if (ik().groet > 0) ik().groet -= dt
      if (S.aan && !a.zit && a.p.distanceTo(ik().p) < 4.5) { a.kijk = hoek(a.kijk, Math.atan2(ik().p.x - a.p.x, ik().p.z - a.p.z), 1 - Math.exp(-dt * 5)); if (!a.gegroet) { a.groet = 1.8; a.gegroet = true } } else if (a.p.distanceTo(ik().p) > 9) a.gegroet = false
      ik().draagt = !!staat.hand && S.aan
      for (const m of mensen) { if (m.zit) { const g = m.pop.groep, w = rit.model.groep; g.quaternion.copy(w.quaternion); g.position.set(...m.zit.plek).applyQuaternion(w.quaternion).add(w.position) } m.teken(dt, f, klok) }
      if (licht) { mensen.forEach((m, i) => vlek(i, m.pop.groep.position, 1.15, 1.05, m.kijk, !m.zit && !(S.aan && S.ogen && m === ik()))); [auto, vlieg].forEach((w, i) => { const v = V(0, 0, 1).applyQuaternion(w.model.groep.quaternion); vlek(2 + i, w.model.groep.position, ...w.vlek, Math.atan2(v.x, v.z), !w.kapot) }) }
      const staand = camera.aspect < 0.8, tempo = rustig || !S.aan ? 0 : rit ? Math.min(1, Math.abs(rit.snel) / 22) * 9 : ik().paard ? Math.min(1, Math.hypot(ik().v.x, ik().v.z) / 9) * 5 : 0; breder = naar(breder, tempo, Math.min(1, dt * 2.5)); const fov = !S.aan ? 38 : (staand ? 66 : 54) + Math.round(breder * 4) / 4
      if (camera.fov !== fov) { camera.fov = fov; if (S.aan && staand) { const r = [doek.clientWidth, doek.clientHeight]; camera.setViewOffset(...r, 0, r[1] * 0.09, ...r) } else camera.clearViewOffset(); camera.updateProjectionMatrix() }
      if (!S.aan) return
      if (S.rijdt) {
        motor(Math.abs(rit.snel) * (rit === vlieg ? 1.5 : rit === boot ? 0.7 : 1) + (rit === vlieg ? 3 : 0.01)); kijkNa -= dt; const v = V(0, 0, 1).applyQuaternion(rit.model.groep.quaternion), ry = Math.atan2(v.x, v.z); if (kijkNa < 0 && !prik) { S.yaw = hoek(S.yaw, ry, 1 - Math.exp(-dt * 3.2)); S.pitch = naar(S.pitch, -0.24, 1 - Math.exp(-dt * 2)) }
      }
      const r = V(Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), Math.cos(S.yaw) * Math.cos(S.pitch)), rechts = V(-Math.cos(S.yaw), 0, Math.sin(S.yaw)), basis = rit ? rit.model.groep.position : ik().pop.groep.position
      const eigen = S.ogen && !S.rijdt; ik().pop.groep.visible = !eigen; ander().pop.groep.visible = true
      if (eigen) camera.position.set(basis.x, basis.y + 1.42, basis.z)
      else {
        const o = V(basis.x, basis.y + (S.rijdt ? 1.5 : 1.55), basis.z), ver = rit ? rit.ver * (staand ? 1.12 : 1)   : (S.ver + (ik().paard ? 1.7 : 0)) * (staand ? 1.05 : 1), t = r.clone().multiplyScalar(-ver); if (!S.rijdt) t.addScaledVector(rechts, staand ? 0 : 0.55); t.y += 0.35
        const l = t.length(); t.normalize(); const h = natuur.straal(o, t, l + 0.3, true), wil = h ? Math.max(1.25, h.t - 0.3) : l; breed = !breed ? wil : naar(breed, wil, 1 - Math.exp(-dt * (wil < breed ? 22 : 4))); camera.position.copy(o).addScaledVector(t, breed)
        // tegen een muur: even door je eigen ogen kijken, en pas terug als er echt weer ruimte is (anders knippert het)
        weg = breed < (weg ? 2.5 : 1.7); if (!S.rijdt && weg) ik().pop.groep.visible = false
      }
      camera.lookAt(camera.position.x + r.x, camera.position.y + r.y, camera.position.z + r.z); camera.updateMatrixWorld()
    },
  }
}
