// Het bootje en het vliegtuigje: hoe ze bewegen.
import * as THREE from '../lib/three.module.js?v=1'
import { R, ZWAAR, STAP } from './natuurkunde.js?v=1'
import { maakBootModel, maakVliegModel, VLIEG_Y } from './figuren.js?v=1'

const V = (x, y, z) => new THREE.Vector3(x, y, z), OP = V(0, 1, 0), naar = (a, b, k) => a + (b - a) * k, klem = (x, a, b) => Math.max(a, Math.min(b, x))
class Voertuig {
  opzet(scene, natuur, wereld, model, massa, traag, zwaarte) {
    Object.assign(this, { natuur, wereld, model, gas: 0, stuur: 0, klim: 0, p: V(0, 0, 0), q: new THREE.Quaternion(), vp: V(0, 0, 0), vq: new THREE.Quaternion(), fout: 0 }); scene.add(model.groep)
    this.body = natuur.w.createRigidBody(R.RigidBodyDesc.dynamic().setAdditionalMassProperties(massa, V(0, zwaarte, 0), V(...traag), { x: 0, y: 0, z: 0, w: 1 }).setCcdEnabled(true))
  }
  deel(vorm, x, y, z) { const c = this.natuur.w.createCollider(vorm.setTranslation(x, y, z).setDensity(0).setFriction(0), this.body); this.natuur.auto.add(c.handle) }
  zet(x, y, z, yaw) { this.p.set(x, y, z); this.q.setFromAxisAngle(OP, yaw); this.vp.copy(this.p); this.vq.copy(this.q); const b = this.body; b.setTranslation(this.p, true); b.setRotation(this.q, true); b.setLinvel(V(0, 0, 0), true); b.setAngvel(V(0, 0, 0), true); this.fout = 0 }
  lees() { this.p.copy(this.body.translation()); this.q.copy(this.body.rotation()) }
  get voor() { return V(0, 0, 1).applyQuaternion(this.q) }
  get snel() { return V(0, 0, 0).copy(this.body.linvel()).dot(this.voor) }
}
export class Boot extends Voertuig {
  constructor(scene, natuur, wereld, materiaal) {
    super(); this.opzet(scene, natuur, wereld, maakBootModel(materiaal), 6, [4, 5, 1.6], -0.2); Object.assign(this, { naam: 'boot', zitten: [[0.34, 0.04, -0.56], [-0.34, 0.04, -0.56]], ver: 7.4, bij: 3.6, sturen: 0, golf: 0 })
    this.deel(R.ColliderDesc.cuboid(0.8, 0.36, 1.15), 0, 0.06, -0.3); this.deel(R.ColliderDesc.cuboid(0.42, 0.36, 0.45), 0, 0.06, 1.15); this.deel(R.ColliderDesc.cuboid(0.5, 0.25, 0.35), 0, 0.6, 0.66); this.begin()
  }
  begin() { this.zet(9.3, -0.15, 0.6, 0) }
  // ligt hij op zijn kop of scheef? Dan meteen weer recht, op dezelfde plek
  recht() { if (OP.clone().applyQuaternion(this.q).y > 0.97) return; const f = this.voor, p = this.p, top = this.wereld.waterHoogte(p.x, p.y, p.z) ?? this.wereld.waterHoogte(p.x, -0.5, p.z); this.zet(p.x, top === null ? p.y + 0.7 : top + 0.06, p.z, Math.atan2(f.x, f.z)) }
  stap(stuurt) {
    this.vp.copy(this.p); this.vq.copy(this.q); const b = this.body; if (stuurt) b.wakeUp(); if (b.isSleeping()) return
    const v = V(0, 0, 0).copy(b.linvel()), w = V(0, 0, 0).copy(b.angvel()), m = b.mass(); let nat = 0
    for (const [x, z] of [[-0.65, 1.1], [0.65, 1.1], [-0.65, -1.2], [0.65, -1.2]]) {   // op vier hoeken duwt het water omhoog
      const r = V(x, -0.3, z).applyQuaternion(this.q), p = r.clone().add(this.p), top = this.wereld.waterHoogte(p.x, p.y + 0.2, p.z); if (top === null) continue
      const d = top - p.y; if (d <= 0) continue; nat++
      const vy = v.y + w.clone().cross(r).y; b.applyImpulseAtPoint({ x: 0, y: m / 4 * (ZWAAR * klem(d / 0.3, 0, 2.4) * STAP - vy * 0.11), z: 0 }, p, true)
    }
    const f = this.voor.setY(0).normalize(), zij = V(f.z, 0, -f.x), s = v.dot(f)
    if (nat) {
      const gas = stuurt ? this.gas : 0, wil = gas * (gas > 0 ? 7.2 : 3.2), k = gas ? 0.022 : 0.012, dv = (wil - s) * k, dz = -v.dot(zij) * 0.09
      b.applyImpulse({ x: m * (f.x * dv + zij.x * dz), y: 0, z: m * (f.z * dv + zij.z * dz) }, true)
      this.sturen = naar(this.sturen, stuurt ? this.stuur : 0, 0.12); const draai = -this.sturen * klem(Math.abs(s) / 2.2, 0.28, 1) * 1.35 * (s < -0.3 ? -1 : 1)
      b.setAngvel({ x: w.x * 0.95, y: naar(w.y, draai, 0.1), z: w.z * 0.95 }, true)
      if (Math.abs(s) > 1.6 && (this.golf += Math.abs(s) * STAP) > 1.1) { this.golf = 0; this.schuim?.(this.p.clone().addScaledVector(f, -1.5).setY(this.p.y + 0.05)) }
    } else b.setLinvel({ x: v.x * 0.96, y: v.y, z: v.z * 0.96 }, true)
    const op = OP.clone().applyQuaternion(this.q).y; this.scheef = stuurt && op < 0.4 ? (this.scheef || 0) + STAP : 0; if (this.scheef > 0.7) { this.scheef = 0; this.recht() }
    const droog = !nat && this.wereld.waterHoogte(this.p.x, this.p.y, this.p.z) === null && this.wereld.waterHoogte(this.p.x, -0.5, this.p.z) === null; this.fout = droog ? this.fout + STAP : 0; if (this.fout > 2.2 || this.p.y < -12) this.terug()
  }
  teken(f, dt, klok) { const g = this.model.groep; g.position.lerpVectors(this.vp, this.p, f); g.quaternion.slerpQuaternions(this.vq, this.q, f); g.position.y += Math.sin(klok * 1.7) * 0.02; this.model.stuur.rotation.set(-0.9, 0, 0); this.model.stuur.rotateY(-this.sturen * 1.4) }
}
export class Vlieg extends Voertuig {
  constructor(scene, natuur, wereld, materiaal) {
    super(); this.opzet(scene, natuur, wereld, maakVliegModel(materiaal), 5, [4, 5, 4], -0.2); Object.assign(this, { naam: 'vlieg', zitten: [[0, 0.54, -0.34]], ver: 9.2, bij: 3.6, vlek: [4.4, 3.8], lucht: false, v: 0, vy: 0, yaw: Math.PI / 2, rol: 0, neus: 0, toeren: 0, vast: 0 })
    this.deel(R.ColliderDesc.cuboid(0.42, 0.4, 1.6), 0, 0, -0.2); for (const h of [-0.2, 1.12]) this.deel(R.ColliderDesc.cuboid(2.05, 0.06, 0.36), 0, h, 0.58)
    for (const s of [-1, 1]) this.deel(R.ColliderDesc.ball(0.28), s * 0.68, 0.28 - VLIEG_Y, 0.55); this.deel(R.ColliderDesc.ball(0.2), 0, 0.2 - VLIEG_Y, -1.6); this.begin()
  }
  begin() { this.zet(-23.5, VLIEG_Y + 0.05, 20.5, Math.PI / 2); this.yaw = Math.PI / 2; this.v = this.vy = this.rol = this.neus = this.vast = 0; this.lucht = this.remt = this.wacht = false; this.auto = this.hang = 0; this.body.setGravityScale(1, true) }
  hoogteBoven() { const h = this.natuur.straal(this.p, { x: 0, y: -1, z: 0 }, 40, true), grond = h ? h.t : 40; let water = 40; for (let y = Math.floor(this.p.y); y > -3; y--) { const t = this.wereld.waterHoogte(this.p.x, y, this.p.z); if (t !== null) { water = this.p.y - t; break } } return [Math.min(grond, water), water < grond] }
  // staan beide wielen straks op de grond, en is er geen muur vlak voor? (niet boven op een boom)
  kanLanden(f, hoog) { const onder = (a, s) => { const h = this.natuur.straal({ x: this.p.x + f.x * a - f.z * s, y: this.p.y, z: this.p.z + f.z * a + f.x * s }, { x: 0, y: -1, z: 0 }, hoog + 2, true); return h ? h.t - hoog : 9 }; return [[0.5, 0.68], [0.5, -0.68]].every(([a, s]) => Math.abs(onder(a, s)) < 0.45) && onder(2.6, 0) > -0.6 && onder(2.6, 0) < 1.3 }
  // ---- zelf landen op een plek { x, z, y (grond), dx, dz (richting) }: ervoor gaan vliegen, en dan in een rechte lijn rustig dalen
  langs(k, p = this.p) { const x = p.x - k.x, z = p.z - k.z; return [x * k.dx + z * k.dz, x * k.dz - z * k.dx] }   // hoe ver vooruit, en hoe ver opzij
  landOp(k) {
    this.plek = k; this.autoT = 0; this.rondjes = 0; this.body.wakeUp(); const [ver, zij] = this.langs(k), f = Math.sin(this.yaw) * k.dx + Math.cos(this.yaw) * k.dz
    this.auto = f > 0.85 && ver < -5 && Math.abs(zij) < 1.6 && this.p.y < k.y + VLIEG_Y + 2.2 - ver * 0.42 ? 2 : 1   // ligt hij al recht voor je, dan meteen door
  }
  // ---- niemand aan het stuur: neerstorten, en even later staat er een nieuw vliegtuig op de baan
  stortNeer() { this.auto = 0; this.stort = STAP; this.kant = Math.random() < 0.5 ? -1 : 1; this.body.wakeUp() }
  valt(f, echt, hoog) {
    const b = this.body; this.stort += STAP; this.vy = Math.max(-15, this.vy - 9 * STAP); this.v = naar(this.v, 9, 0.02); this.yaw += this.kant * 0.5 * STAP; this.neus = naar(this.neus, 0.75, 0.03); this.rol += this.kant * 2.6 * STAP
    b.setLinvel({ x: Math.sin(this.yaw) * this.v, y: this.vy, z: Math.cos(this.yaw) * this.v }, true)
    const raak = this.stort > 0.35 && echt < this.v * 0.4 || hoog < 1.5 || (this.stort > 0.4 && this.sloop?.(f) > 2) || this.stort > 9; if (!raak) return
    this.knal?.(this.p.clone()); this.stort = 0; this.begin(); this.kapot = 3; this.model.groep.visible = false
  }
  stuurZelf() {
    const p = this.p, k = this.plek, [ver, zij] = this.langs(k), lijn = k.y + VLIEG_Y + Math.max(0, -ver) * 0.42; let yaw, y; this.autoT += STAP
    if (this.auto === 1) { const x = k.x - k.dx * k.aanloop, z = k.z - k.dz * k.aanloop; yaw = Math.atan2(x - p.x, z - p.z); y = Math.max(k.y + VLIEG_Y + k.aanloop * 0.42 + 1, k.veilig); if (Math.hypot(x - p.x, z - p.z) < 3.5) this.auto = 2 }
    if (this.auto === 2) { const r = -klem(zij * 0.3, -1.5, 1.5); yaw = Math.atan2(k.dx + k.dz * r, k.dz - k.dx * r); y = Math.abs(zij) > 2 && ver < -9 ? Math.max(lijn, k.veilig) : lijn; if (ver > -5 && (Math.abs(zij) > 0.75 || p.y > lijn + 1.8) || ver > 9) { this.auto = 1; this.rondjes++ } }
    const d = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)), recht = this.auto === 2 && Math.abs(d) < 0.5
    return [klem(d * 2.8, -1.9, 1.9), klem((y - p.y) * 2.4 - (recht && ver < 0 && p.y > lijn - 0.6 ? this.v * 0.42 : 0), -7.5, 5.5)]
  }
  stap(stuurt) {
    this.vp.copy(this.p); this.vq.copy(this.q); const b = this.body; if (stuurt || this.auto || this.stort || this.kapot) b.wakeUp(); if (b.isSleeping()) return
    if (this.auto && stuurt && (Math.abs(this.stuur) > 0.3 || this.klim || Math.abs(this.gas) > 0.5) && this.lucht && this.autoT > 0.6) this.auto = 0   // jij stuurt weer
    const l = V(0, 0, 0).copy(b.linvel()), f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), echt = l.dot(f), [hoog, water] = this.hoogteBoven(); this.hoog = hoog; const ruwGas = stuurt ? this.gas : 0, klim = stuurt ? this.klim : 0; let draai = 0
    if (this.kapot > 0 && (this.kapot -= STAP) <= 0) { this.kapot = 0; this.model.groep.visible = true; this.zeg?.('Er staat een nieuw vliegtuig op de baan bij je huis') }
    if (this.stort) this.valt(f, echt, hoog); else {
    if (ruwGas <= 0) this.wacht = false
    const gas = this.wacht ? 0 : ruwGas   // na een landing eerst de knop loslaten, anders stijg je meteen weer op
    if (gas > 0) this.remt = false
    if (!this.lucht) {   // op de grond: taxiën
      if (this.remt) { this.v = Math.max(0, this.v - 8 * STAP); if (this.v < 0.3) { this.remt = false; if (this.auto) { this.auto = 0; this.geland?.() } } }
      if (this.v > 1.5 && echt < this.v * 0.4) this.v = Math.max(0, echt)
      this.v = gas > 0 ? Math.min(12, this.v + gas * 6.5 * STAP) : gas < 0 ? Math.max(-2, this.v - (this.v > 0 ? 13 : 3) * STAP) : naar(this.v, 0, stuurt ? 0.012 : 0.06)
      draai = -(stuurt ? this.stuur : 0) * klem(Math.abs(this.v) / 2.5, 0, 1) * 1.5 * (this.v < 0 ? -1 : 1); this.yaw += draai * STAP; this.vy = l.y
      if (stuurt && hoog < 1.5 && (this.v > 7.2 && klim > 0 || this.v > 11.4)) { this.lucht = true; this.vy = 2.5; b.setGravityScale(0, true) }
      this.vast = stuurt && Math.abs(gas) > 0.4 && Math.abs(echt) < 0.4 ? this.vast + STAP : 0
      b.setLinvel({ x: Math.sin(this.yaw) * this.v, y: l.y, z: Math.cos(this.yaw) * this.v }, true); this.rol = naar(this.rol, 0, 0.15); this.neus = naar(this.neus, 0, 0.12)
    } else {
      this.hang = echt < this.v * 0.45 ? (this.hang || 0) + STAP : 0; if (this.hang) this.v = Math.max(4.7, this.v * 0.94)   // ergens tegenaan
      const rand = !this.auto && Math.max(Math.abs(this.p.x), Math.abs(this.p.z)) > 9940 && this.p.x * f.x + this.p.z * f.z > 0, daalt = klim < 0 && hoog < 7
      let wil = klim > 0 ? 5 : klim < 0 ? -klem(hoog * 0.75 - 0.2, 1.3, 4.6) : 0
      if (this.auto) { [draai, wil] = this.stuurZelf(); if (this.autoT > 60 || this.rondjes > 3) { this.auto = 0; this.zeg?.('Landen lukte hier niet. Probeer het ergens anders.') } }
      else if (rand) { const h = Math.atan2(-this.p.x, -this.p.z); draai = Math.sin(h - this.yaw) >= 0 ? 2.7 : -2.7; if (!this.gezegd) { this.gezegd = true; this.zeg?.('Hier houdt de wereld op. Het vliegtuig draait om.') } } else draai = -this.stuur * (daalt ? 1.05 : 1.3)
      // Vlieg je rechtdoor, dan gaat het vanzelf over heuvels heen. Bomen en gebouwen raak je wel. Duik je, dan raak je alles.
      const voor = klim >= 0 && this.auto !== 2 && [0, 2, -2].some(s => { const h = this.natuur.straal({ x: this.p.x - f.z * s, y: this.p.y - 0.4, z: this.p.z + f.x * s }, V(f.x, -0.1, f.z).normalize(), 5 + this.v, true); if (!h || h.n.y > 0.5) return false; if (this.auto) return true; if (h.body) return false; const t = this.wereld.soort(Math.floor(h.punt.x - h.n.x * 0.5), Math.floor(h.punt.y), Math.floor(h.punt.z - h.n.z * 0.5)); return t !== 4 && t !== 5 && t < 10 })
      if (water && hoog < 2 && this.auto !== 2) wil = Math.max(wil, 1); if (!this.auto && klim >= 0 && hoog < 1.9) wil = Math.max(wil, 1.5); if (this.auto && hoog < 2.3) wil = Math.max(wil, -1.5); if (voor) wil = 6.5; else if (hoog < 1.6 && !water && !this.kanLanden(f, hoog)) wil = Math.max(wil, 2); if (this.p.y > 22) wil = Math.min(wil, (22 - this.p.y) * 2)
      this.vy = naar(this.vy, wil, this.auto ? 0.16 : daalt ? 0.12 : 0.07); this.v = naar(this.v, rand || this.auto ? 7.6 : daalt ? 7.5 : 11 + gas * 4, daalt ? 0.035 : 0.02); this.yaw += draai * STAP
      const raak = this.sloop ? this.sloop(f) : 0; if (raak) { this.v -= raak * 0.17; if (this.v < 4.6) { this.hang = 2; this.v = 2 } }
      this.rol = naar(this.rol, -draai * 0.42, 0.07); this.neus = naar(this.neus, -klem(this.vy / 9, -0.5, 0.5), 0.1); b.setLinvel({ x: Math.sin(this.yaw) * this.v, y: this.vy, z: Math.cos(this.yaw) * this.v }, true)
      if (hoog < VLIEG_Y + 0.12 && this.vy <= 0 && !water || this.hang > 0.9) {
        const klap = this.hang > 0.9; this.hang = 0; this.lucht = false; this.remt = true; this.wacht = ruwGas > 0; if (klap) { this.auto = 0; if (stuurt) this.zeg?.('Boem! Geef gas om weg te komen, of stap uit.') } this.gezegd = false; b.setGravityScale(1, true); this.plof?.() }
    }
    }
    // netjes naar de gewenste stand draaien
    const doel = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.neus, this.yaw, this.rol, 'YXZ')), d = doel.multiply(this.q.clone().invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); b.setAngvel({ x: d.x * 26, y: d.y * 26, z: d.z * 26 }, true)
    const top = this.wereld.waterHoogte(this.p.x, this.p.y - 0.3, this.p.z); this.fout = top !== null && this.p.y < top + 0.5 ? this.fout + STAP : 0; if (top !== null && this.fout) this.natuur.drijf(b)
    if (this.fout > 2 || this.vast > 2.5 || this.p.y < -12) this.terug()
  }
  teken(f, dt) { const g = this.model.groep; g.quaternion.slerpQuaternions(this.vq, this.q, f); g.position.lerpVectors(this.vp, this.p, f).add(V(0, -VLIEG_Y, 0).applyQuaternion(g.quaternion)); this.toeren = naar(this.toeren, this.gas > 0 || this.lucht ? 26 : Math.abs(this.v) * 2, 0.06); this.model.prop.rotation.z += this.toeren * dt; for (const w of this.model.wielen) w.rotation.x += this.lucht ? 0 : this.v / 0.28 * dt }
}
