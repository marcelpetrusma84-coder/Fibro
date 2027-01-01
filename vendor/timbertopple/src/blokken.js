// Alle losse blokken: de lijst, hun plek in de natuurkunde en hoe ze getekend worden.
import * as THREE from '../lib/three.module.js?v=1'
import { VORMEN, TOKEN_DIK } from './vormen.js?v=1'
import { KLEUREN, Houtgroep, appelplaat } from './materialen.js?v=1'
import { R } from './natuurkunde.js?v=1'

const V = (x, y, z) => new THREE.Vector3(x, y, z), een = V(1, 1, 1)
export class Blokken {
  constructor(scene, natuur, materiaal) {
    this.natuur = natuur; this.lijst = []; this.los = false; this.bij = new Map(); this.teller = 1
    this.groep = {}; for (const k in VORMEN) this.groep[k] = new Houtgroep(scene, VORMEN[k].geo(), materiaal, 48)
    const vlak = new THREE.PlaneGeometry(0.7, 0.7), beide = new THREE.BufferGeometry(), d = TOKEN_DIK / 2 + 0.004
    const a = vlak.clone().translate(0, 0, d), b = vlak.clone().rotateY(Math.PI).translate(0, 0, -d)
    for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]]) beide.setAttribute(n, new THREE.Float32BufferAttribute([...a.attributes[n].array, ...b.attributes[n].array], k))
    beide.setIndex([...a.index.array, ...[...b.index.array].map(i => i + 4)]); this.plaatjeGeo = beide
    this.plaatjeMat = new THREE.MeshStandardMaterial({ map: appelplaat(), transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })
    this.plaatjes = new THREE.InstancedMesh(beide, this.plaatjeMat, 400); this.plaatjes.frustumCulled = false; this.plaatjes.receiveShadow = true; scene.add(this.plaatjes)
  }
  voegToe(vorm, kleur, p, q, tokens = [], zaad, extra = {}) {   // extra.anker = het vakje waar het aan vastzit, extra.inhoud = wat in de kist zit
    const dun = vorm === 'token' || vorm === 'plank', body = this.natuur.maakBody(p, q, this.los && !extra.anker, dun)
    const b = { vorm, kleur, body, tokens: [], zaad: zaad ?? this.teller++, p: V(p.x, p.y, p.z), q: new THREE.Quaternion(q.x, q.y, q.z, q.w), snel: 0 }
    b.vp = b.p.clone(); b.vq = b.q.clone(); b.anker = extra.anker || null; if (vorm === 'kist') b.inhoud = { ...(extra.inhoud || {}) }; if (b.anker && this.los) b.vast = true
    this.natuur.voegDelenToe(body, vorm); this.lijst.push(b); this.bij.set(body.handle, b)
    for (const t of tokens) this.klikToken(b, t.p, t.q, t.vorm)
    return b
  }
  klikToken(b, p, q, vorm = 'token') { b.tokens.push({ p, q, vorm, cols: this.natuur.voegDelenToe(b.body, vorm, p, q, 0.5) }) }
  // het vakje waar een ladder aan vastzat is weg: dan valt hij
  losAnker(vakjes) { const w = new Set(vakjes.map(c => c.join())); for (const b of this.lijst) if (b.anker && w.has(b.anker.join())) { b.anker = null; if (this.los) this.zetVast(b, false) } }
  haalWeg(b) { this.bij.delete(b.body.handle); this.natuur.w.removeRigidBody(b.body); this.lijst.splice(this.lijst.indexOf(b), 1) }
  van(body) { return body ? this.bij.get(body.handle) : undefined }
  zetLos(aan) { this.los = aan; for (const b of this.lijst) { b.vast = aan && (!!b.anker || !this.natuur.heeftGrond(b.p.x, b.p.z)); b.body.setBodyType(aan && !b.vast ? R.RigidBodyType.Dynamic : R.RigidBodyType.Fixed, aan); if (!aan) this.lees(b) } }
  maakWakker() { if (this.los) for (const b of this.lijst) { if (!this.natuur.heeftGrond(b.p.x, b.p.z)) continue; if (b.vast) this.zetVast(b, false); b.body.wakeUp() } }
  // Bewegen er te veel blokken, dan zetten we blokken die al stilliggen even vast, de verste eerst. Dat scheelt heel veel rekenwerk.
  // Komt er iets bewegends in de buurt, dan zijn ze meteen weer los. gasten = de lopende bouwmeester en de auto: { p, straal }.
  rust(plek, hoogstens, ver, gasten = []) {
    const los = [], druk = []
    for (const b of this.lijst) {
      if (!b.vast && !this.natuur.heeftGrond(b.p.x, b.p.z)) { this.zetVast(b, true); b.ver = 0; continue }   // ver weg, waar de wereld nu niet geladen is
      if (b.vast || b.body.isSleeping()) { b.kalm = 0; continue }
      const a = b.body.angvel(), h = Math.hypot(a.x, a.y, a.z); b.kalm = b.snel < 0.35 && h < 0.6 ? (b.kalm || 0) + 1 : 0; los.push(b); b.ver = b.p.distanceTo(plek)
      if (b.snel > 0.5 || h > 0.9) druk.push({ p: b.p, straal: 2.3 + b.snel * 0.16 })
    }
    for (const b of this.lijst) if (b.vast && (druk.some(d => d.p.distanceTo(b.p) < d.straal) || gasten.some(d => d.p.distanceTo(b.p) < d.straal))) this.zetVast(b, false)
    // steeds een paar vaste blokken nakijken: ligt er nog iets onder?
    for (let i = 0; i < Math.min(12, this.lijst.length); i++) { const b = this.lijst[this.beurt = ((this.beurt || 0) + 1) % this.lijst.length]; if (b.vast && !b.anker && this.natuur.heeftGrond(b.p.x, b.p.z) && !this.ligt(b)) this.zetVast(b, false) }
    let teveel = los.length - hoogstens; this.natuur.w.numSolverIterations = teveel > 0 ? 5 : 8
    los.sort((a, b) => b.ver - a.ver)
    for (const b of los) if (b.kalm > 4 && (teveel > 0 || b.ver > ver) && !druk.some(d => d.p.distanceTo(b.p) < d.straal) && !gasten.some(d => d.p.distanceTo(b.p) < d.straal) && this.ligt(b)) { this.zetVast(b, true); teveel-- }
  }
  ligt(b) { return this.natuur.waterVak(b.p) || this.natuur.zakt(b.vorm, b.p, b.q, b.body, 1) < 0.07 }
  zetVast(b, aan) { if (b.anker) return; b.vast = aan; b.kalm = 0; b.body.setBodyType(aan ? R.RigidBodyType.Fixed : R.RigidBodyType.Dynamic, !aan) }
  lees(b) { b.vp.copy(b.p); b.vq.copy(b.q); b.p.copy(b.body.translation()); b.q.copy(b.body.rotation()) }
  naStap() {   // elke stap: nieuwe plek onthouden, wat uit de wereld valt opruimen
    let wakker = 0
    for (const b of [...this.lijst]) {
      const v = b.body.linvel(); b.snel = Math.hypot(v.x, v.y, v.z); this.lees(b)
      if (!b.vast && !b.body.isSleeping()) wakker++
      if (b.p.y < -25) { this.haalWeg(b); this.opnieuw = true }
    }
    return wakker
  }
  // een net geplaatst blok veert even op
  veer(b) { b.pop = 1; (this.verend ||= new Set()).add(b) }
  stapVeer(dt) { if (!this.verend?.size) return false; for (const b of this.verend) if ((b.pop -= dt * 4.5) <= 0) { b.pop = 0; this.verend.delete(b) } return true }
  teken(f = 1) {
    const m = new THREE.Matrix4(), t = new THREE.Matrix4(), p = V(), q = new THREE.Quaternion(), g = V(); let n = 0
    for (const k in this.groep) this.groep[k].leeg()
    const plaatje = () => { if (n < 400) this.plaatjes.setMatrixAt(n++, m) }
    for (const b of this.lijst) {
      if (b.verborgen) continue
      const k = KLEUREN[b.kleur]; t.compose(p.lerpVectors(b.vp, b.p, f), q.slerpQuaternions(b.vq, b.q, f), b.pop ? g.setScalar(1 - 0.2 * Math.cos((1 - b.pop) * 6) * b.pop) : een); m.copy(t)
      this.groep[b.vorm].zet(m, k.hout, k.verf, 0.96, b.zaad); if (b.vorm === 'token') plaatje()
      for (const s of b.tokens) { m.compose(s.p, s.q, een).premultiply(t); this.groep[s.vorm].zet(m, KLEUREN.beuken.hout, undefined, 1, b.zaad + 7); if (s.vorm === 'token') plaatje() }
    }
    for (const k in this.groep) this.groep[k].klaar()
    this.plaatjes.count = n; this.plaatjes.instanceMatrix.needsUpdate = true
  }
  bewaar() {
    const a = (v, n) => n.map(k => +v[k].toFixed(4)), X = ['x', 'y', 'z'], Q = ['x', 'y', 'z', 'w']
    return this.lijst.map(b => ({ v: b.vorm, k: b.kleur, p: a(b.p, X), q: a(b.q, Q), z: b.zaad, t: b.tokens.map(t => [a(t.p, X), a(t.q, Q), ...(t.vorm === 'token' ? [] : [t.vorm])]), ...(b.anker ? { a: b.anker } : {}), ...(b.inhoud ? { i: b.inhoud } : {}) }))
  }
  herstel(rij) {
    for (const b of [...this.lijst]) this.haalWeg(b)
    for (const r of rij) if (VORMEN[r.v] && KLEUREN[r.k]) { this.voegToe(r.v, r.k, V(...r.p), new THREE.Quaternion(...r.q), (r.t || []).map(([p, q, vorm]) => ({ p: V(...p), q: new THREE.Quaternion(...q), vorm: VORMEN[vorm] ? vorm : 'token' })), r.z, { anker: r.a, inhoud: r.i }); this.teller = Math.max(this.teller, r.z + 1) }
  }
}
// Het bouwwerk waarmee je begint.
export function voorbeeld() {
  const uit = []; let z = 1
  const h = Math.SQRT1_2, zet = (v, k, x, y, d, q = [0, 0, 0, 1]) => uit.push({ v, k, p: [x, y, d], q, z: z++, t: [] })
  for (const [x, a, b, c] of [[-5.5, 'geel', 'beuken', 'blauw'], [-3.5, 'rood', 'beuken', 'rood']]) { zet('kubus', a, x, 0.5, -1.5); zet('rol', b, x, 1.5, -1.5); zet('kubus', c, x, 2.5, -1.5) }
  zet('boog', 'beuken', -4.5, 3.75, -1.5); zet('dak', 'beuken', -4.5, 5, -1.5)
  for (const [x, a, b] of [[0.5, 'beuken', 'groen'], [2.5, 'geel', 'rood']]) { zet('kubus', a, x, 0.5, -1.5); zet('kubus', b, x, 1.5, -1.5) }
  zet('boog', 'beuken', 1.5, 2.75, -1.5); zet('kubus', 'geel', 0.5, 4, -1.5); zet('kubus', 'blauw', 2.5, 4, -1.5)
  zet('balk3', 'eiken', 1.5, 5, -1.5); zet('rol', 'beuken', 0.5, 6, -1.5); zet('rol', 'beuken', 2.5, 6, -1.5)
  zet('boog', 'groen', 1.5, 7.25, -1.5); zet('dak', 'rood', 1.5, 8.5, -1.5)
  ;['rood', 'beuken', 'blauw', 'beuken', 'geel', 'beuken', 'groen', 'beuken'].forEach((k, i) => zet('plank', k, -5.5 + i, 1, 2.5, [0, 0, h, h]))
  zet('kubus', 'blauw', 3.5, 0.5, 2.5)
  return uit
}
