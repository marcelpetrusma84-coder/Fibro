// Zwaartekracht, wrijving, botsen en drijven (Rapier).
import R from '../lib/rapier.js?v=1'
import { VORMEN } from './vormen.js?v=1'
import { Y0, STUK, LAAG, stukNr, sleutel } from './wereld.js?v=1'

export const ZWAAR = 20, STAP = 1 / 60
export { R }
export async function maakNatuur(wereld) {
  await R.init()
  const w = new R.World({ x: 0, y: -ZWAAR, z: 0 }); w.timestep = STAP; w.numSolverIterations = 8
const landen = new Map(), rij = []   // de botsvormen van de stukken wereld om je heen
  const BUUR = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  function maakGrond(a, b) {
    const k = sleutel(a, b); if (landen.has(k)) return
    const { v } = wereld.stuk(a, b), uit = []; for (let i = 0; i < v.length; i++) if (v[i] && v[i] !== 6) uit.push(i % STUK, Math.floor(i / LAAG) + Y0, Math.floor(i / STUK) % STUK)
    const c = w.createCollider(R.ColliderDesc.voxels(new Int32Array(uit), { x: 1, y: 1, z: 1 }).setTranslation(a * STUK, 0, b * STUK).setFriction(0.8)); landen.set(k, { c, a, b })
    for (const [d, e] of BUUR) { const o = landen.get(sleutel(a + d, b + e)); if (o) c.combineVoxelStates(o.c, d * STUK, 0, e * STUK) }
  }
  const heeftGrond = (x, z) => landen.has(sleutel(stukNr(x), stukNr(z)))
  let laatst = ''
  // zorg dat er vaste grond is rond deze plekken; ring = hoeveel stukken eromheen
  function zorgGrond(plekken, ring = 2) {
    const nu = plekken.map(p => stukNr(p.x) + ',' + stukNr(p.z)).join() + ring; let vers = false
    for (const p of plekken) { const a = stukNr(p.x), b = stukNr(p.z); for (let d = -1; d <= 1; d++) for (let e = -1; e <= 1; e++) if (!landen.has(sleutel(a + d, b + e))) { maakGrond(a + d, b + e); vers = true } }
    if (nu !== laatst) {
      laatst = nu; rij.length = 0
      for (const p of plekken) { const a = stukNr(p.x), b = stukNr(p.z); for (let d = -ring; d <= ring; d++) for (let e = -ring; e <= ring; e++) if (!landen.has(sleutel(a + d, b + e))) rij.push([a + d, b + e]) }
      for (const [k, o] of landen) if (plekken.every(p => Math.max(Math.abs(o.a - stukNr(p.x)), Math.abs(o.b - stukNr(p.z))) > ring + 1)) { w.removeCollider(o.c, false); landen.delete(k) }
    } else if (rij.length) maakGrond(...rij.shift())
    return vers
  }
  const gebeurt = new R.EventQueue(true)
  // negeer: hier kijkt het bouwen doorheen (mensen, de rand van de wereld)
  const negeer = new Set(), mensen = new Set(), auto = new Set(), bouwsel = new Set(), ladder = new Set(), bouwt = c => !negeer.has(c.handle) && !auto.has(c.handle)
zorgGrond([{ x: 0, z: 0 }], 2); for (let i = 0; i < 25; i++) zorgGrond([{ x: 0, z: 0 }], 2)
  const natuur = {
    w, landen, zorgGrond, heeftGrond, gebeurt, negeer, mensen, auto, bouwsel, ladder,
    vakje(x, y, z) {
      const a = stukNr(x), b = stukNr(z), o = landen.get(sleutel(a, b)); if (!o) return
      const i = x - a * STUK, k = z - b * STUK; o.c.setVoxel(i, y, k, wereld.vast(x, y, z)); for (const [d, e] of BUUR) { const n = landen.get(sleutel(a + d, b + e)); if (n) o.c.propagateVoxelChange(n.c, i, y, k, d * STUK, 0, e * STUK) }
    },
    voegDelenToe(body, vorm, plek, draai, dicht = 1) {
      return VORMEN[vorm].delen.map(d => {
        const c = (d.soort === 'doos' ? R.ColliderDesc.cuboid(...d.half) : d.soort === 'rol' ? R.ColliderDesc.cylinder(d.half, d.straal) : R.ColliderDesc.convexHull(new Float32Array(d.punten)))
          .setFriction(0.72).setRestitution(0.04).setDensity(dicht).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
        if (plek) c.setTranslation(plek.x, plek.y, plek.z).setRotation(draai)
        const k = w.createCollider(c, body); if (vorm === 'ladder') ladder.add(k.handle); return k
      })
    },
    maakBody(p, q, los, dun) {
      return w.createRigidBody((los ? R.RigidBodyDesc.dynamic() : R.RigidBodyDesc.fixed()).setTranslation(p.x, p.y, p.z).setRotation(q)
        .setLinearDamping(0.05).setAngularDamping(0.35).setCcdEnabled(!!dun).setSoftCcdPrediction(dun ? 0.4 : 0.1))
    },
    // past deze vorm hier? (een heel klein beetje kleiner gemeten, zodat blokken elkaar mogen raken)
    past(vorm, p, q, zonder, marge = 0.03) { return !proefvormen(vorm, marge).some(s => w.intersectionWithShape(p, q, s, undefined, undefined, undefined, zonder, bouwt)) },
    // staat er een bouwmeester of de auto in de weg?
    bezet(vorm, p, q) { return proefvormen(vorm, 0.03).some(s => w.intersectionWithShape(p, q, s, undefined, undefined, undefined, undefined, c => mensen.has(c.handle) || auto.has(c.handle))) },
    // hoe ver kan hij zakken?
    zakt(vorm, p, q, zonder, ver = 30) {
      let t = ver
      for (const s of proefvormen(vorm, 0)) { const h = w.castShape(p, q, { x: 0, y: -1, z: 0 }, s, 0, ver, true, undefined, undefined, undefined, zonder, bouwt); if (h) t = Math.min(t, h.time_of_impact) }
      return t
    },
    straal(o, r, ver = 80, zonderAuto) { const h = w.castRayAndGetNormal(new R.Ray(o, r), ver, true, undefined, undefined, undefined, undefined, zonderAuto ? bouwt : c => !negeer.has(c.handle)); return h && { bouwsel: bouwsel.has(h.collider.handle), auto: auto.has(h.collider.handle), t: h.timeOfImpact, n: h.normal, collider: h.collider, body: h.collider.parent(), punt: { x: o.x + r.x * h.timeOfImpact, y: o.y + r.y * h.timeOfImpact, z: o.z + r.z * h.timeOfImpact } } },
    // alle losse blokken in een doos (a, b, c = halve maten)
    inDoos(p, q, a, b, c) { const uit = new Set(); w.intersectionsWithShape(p, q, new R.Cuboid(a, b, c), k => { const o = k.parent(); if (o && bouwt(k)) uit.add(o); return true }); return [...uit] },
    // staat iemand tegen een ladder? Geeft de kant waar je naartoe moet duwen.
    bijLadder(p) { if (!ladder.size) return null; let uit = null; w.intersectionsWithShape({ x: p.x, y: p.y - 0.45, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, new R.Cuboid(0.42, 0.42, 0.42), k => { if (ladder.has(k.handle) && k.isValid()) { uit = k; return false } return true }); return uit && { p: uit.translation() } },
    waterVak: p => wereld.waterHoogte(p.x, p.y, p.z) !== null,
    drijf(body) {
      const p = body.translation(), top = wereld.waterHoogte(p.x, p.y, p.z); if (top === null) return false
      const diep = Math.max(0, Math.min(1, top - p.y + 0.42)), m = body.mass(), v = body.linvel(), a = body.angvel()
      body.applyImpulse({ x: -v.x * m * 0.03, y: m * (ZWAAR * 1.9 * diep * STAP - v.y * 0.07), z: -v.z * m * 0.03 }, false)
      body.setAngvel({ x: a.x * 0.96, y: a.y * 0.96, z: a.z * 0.96 }, false)
      return true
    },
  }
  const haal = w.removeRigidBody.bind(w); w.removeRigidBody = b => { for (let i = 0; i < b.numColliders(); i++) ladder.delete(b.collider(i).handle); haal(b) }
  w.step()
  return natuur
}
const bewaard = new Map()
function proefvormen(vorm, marge) {
  const k = vorm + marge; if (bewaard.has(k)) return bewaard.get(k)
  const uit = VORMEN[vorm].delen.map(d => {
    if (d.soort === 'doos') return new R.Cuboid(...d.half.map(h => h - Math.min(marge, h * 0.3)))
    if (d.soort === 'rol') return new R.Cylinder(d.half - marge, d.straal - marge)
    const n = d.punten.length / 3, c = [0, 1, 2].map(a => d.punten.reduce((s, x, i) => i % 3 === a ? s + x / n : s, 0))
    return new R.ConvexPolyhedron(new Float32Array(d.punten.map((x, i) => c[i % 3] + (x - c[i % 3]) * (1 - marge * 2))), null)
  })
  bewaard.set(k, uit); return uit
}
