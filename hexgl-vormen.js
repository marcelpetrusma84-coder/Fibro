// hexgl-vormen.js (29 dec 2026, Marcel) - stukken baan in een andere vorm in HexGP 🏁: een buis waar je helemaal rond kunt,
// een halve pijp, een steile kombocht en een looping. Ook ringen om doorheen te mikken en laadstroken voor je schild.
//
// Hoe het werkt: het spel rekent gewoon door op de platte kaart (dezelfde lijn, botsingen, checkpoints, computerschepen,
// spookritten en berichten aan een vriend). Pas daarna BUIGEN we alles in de goede vorm: de weg, het schip, de camera. Een
// punt op de kaart is s (hoe ver op de lijn), o (hoe ver opzij) en h (hoe hoog boven de lijn); buig(vorm, s, o, h) zegt waar
// dat in het echt is. Aan het begin en eind van een vorm verandert er niets, dus de weg sluit vanzelf aan.
//
//   vormen: [{ soort, van, tot, kant }]    in BANEN (hexgl-banen.js); van en tot = punten van de lijn (40 uit elkaar)
//     buis     dicht: rijd je over het plafond verder, dan kom je aan de andere kant weer naar beneden
//     pijp     een halve pijp: de zijkanten staan bijna recht overeind
//     kom      een steile bocht: 6 graden aan de binnenkant tot 78 graden aan de buitenkant
//     looping  helemaal over de kop; de weg wordt smaller en schuift opzij, zodat hij zichzelf niet raakt
//   maakVormen(baan, lijn)  → { lijst, bij(i), lokaal(x, z), plek(x, y, z), stand(p, doel), wereld(s, o, h), help(ctrl), rond(ctrl) }
//   bouwVormen({…})         het wegdek, de randen en de lampen van de vormen, de ringen en de laadstroken (Three.js)
export const SOORTEN = ['buis', 'pijp', 'kom', 'looping']
export const RING_R = 30          // straal van een ring om doorheen te mikken
export const RING_RAAK = 24       // zo ver mag je ernaast zitten
export const LAAD_BREED = 13      // halve breedte van een laadstrook
export const LAAD_TEMPO = 0.004   // zoveel schild per beeld (van 1/60 tel); in 250 beelden van leeg naar vol
export const LOOP_R = 125, LOOP_SMAL = 0.5, LOOP_OPZIJ = 66
const PI = Math.PI, glad = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
const kruis = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const een = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
const min = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

// De looping: hoe ver je langs de grond opschiet (g) en hoe ver je rond bent (hoek). In het midden bijna niet vooruit,
// ervoor en erna wat sneller: dan wordt het een mooie ronde lus.
const LUS = (() => {
  const N = 400, bult = (t, m, b) => glad(1 - Math.abs(t - m) / b), g = [0]; let zak = 0, op = 0
  for (let i = 0; i < N; i++) { const t = (i + 0.5) / N; zak += 0.94 * bult(t, 0.5, 0.36) / N; op += (bult(t, 0.17, 0.16) + bult(t, 0.83, 0.16)) / N }
  for (let i = 0; i < N; i++) { const t = (i + 0.5) / N; g.push(g[i] + (1 - 0.94 * bult(t, 0.5, 0.36) + zak / op * (bult(t, 0.17, 0.16) + bult(t, 0.83, 0.16))) / N) }
  return t => { const u = Math.max(0, Math.min(1, t)) * N, i = Math.min(N - 1, Math.floor(u)); return { g: g[i] + (g[i + 1] - g[i]) * (u - i), hoek: 2 * PI * glad((t - 0.12) / 0.76) } }
})()

export function maakVormen(baan, lijn) {
  const n = lijn.length, half = baan.half
  const zij = lijn.map((p, i) => { const a = lijn[(i - 1 + n) % n], b = lijn[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l] })
  // een punt op de lijn (ook ertussen): plek en de richting opzij
  const op = s => { const i = Math.floor(s), f = s - i, a = lijn[(i % n + n) % n], b = lijn[((i + 1) % n + n) % n], u = zij[(i % n + n) % n], v = zij[((i + 1) % n + n) % n], zx = u[0] + (v[0] - u[0]) * f, zz = u[1] + (v[1] - u[1]) * f, l = Math.hypot(zx, zz); return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], z: [zx / l, 0, zz / l], k: (a[4] || 0) + ((b[4] || 0) - (a[4] || 0)) * f } }
  const yawOp = s => { const { z } = op(s); return Math.atan2(-z[2], z[0]) }
  const lijst = (baan.vormen || []).map(v => {
    const w = { ...v, rand: v.soort === 'buis' ? 9 : 8 }
    // de buitenkant van een kombocht: + = links (de kant van zijkant)
    if (v.soort === 'kom') { const a = yawOp(v.van), b = yawOp(v.tot), d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); w.buiten = d > 0 ? -1 : 1 }
    if (v.soort === 'looping') { const a = op(v.van).p, b = op(v.tot).p; w.weg = een([b[0] - a[0], 0, b[2] - a[2]]) }
    const s = lijn.slice(v.van, v.tot + 1); w.doos = [Math.min(...s.map(p => p[0])) - half - 60, Math.max(...s.map(p => p[0])) + half + 60, Math.min(...s.map(p => p[2])) - half - 60, Math.max(...s.map(p => p[2])) + half + 60]
    return w
  })
  const deel = (v, s) => glad((s - v.van) / v.rand) * glad((v.tot - s) / v.rand)   // 0 aan het begin en eind, 1 = helemaal in vorm

  const plat = (s, o, h) => { const { p, z, k } = op(s); return [p[0] + z[0] * o, p[1] + k * o + h, p[2] + z[2] * o] }
  // de dwarsdoorsnede: hoe ver opzij, hoe hoog, en welke hoek het wegdek daar heeft
  function snede(v, e, o) {
    if (v.soort === 'kom') {
      const W = half * (1 + 0.15 * e), A = 42 * PI / 180 * e, B = 36 * PI / 180 * e, u = o / half * v.buiten
      if (e < 1e-4) return [o, 0, 0]
      const f = q => [W / B * (Math.sin(A + B * q) - Math.sin(A)), W / B * (Math.cos(A) - Math.cos(A + B * q))], [x, y] = f(u)
      return [x * v.buiten, y - f(-1)[1], (A + B * u) * v.buiten]
    }
    const F = (v.soort === 'buis' ? PI : 1.62) * e, W = half * (1 + (v.soort === 'buis' ? 1 : 0.35) * e), a = o / half * F
    if (F < 1e-4) return [o, 0, 0]
    return [W / F * Math.sin(a), W / F * (1 - Math.cos(a)), a]
  }
  function buig(v, s, o, h) {
    if (v.soort === 'looping') {
      const t = (s - v.van) / (v.tot - v.van), { g, hoek } = LUS(t), b = op(v.van + g * (v.tot - v.van)), sm = 1 - (1 - LOOP_SMAL) * glad(t / 0.2) * glad((1 - t) / 0.2), q = o * sm + LOOP_OPZIJ * Math.sin(2 * PI * t)
      const R = LOOP_R - h, si = Math.sin(hoek) * R, co = LOOP_R - Math.cos(hoek) * R   // h staat altijd haaks op de lus
      return [b.p[0] + b.z[0] * q + v.weg[0] * si, b.p[1] + b.k * q + co, b.p[2] + b.z[2] * q + v.weg[2] * si]
    }
    const e = deel(v, s), { p, z, k } = op(s), [x, y, a] = snede(v, e, o), q = x - Math.sin(a) * h
    return [p[0] + z[0] * q, p[1] + k * o * (1 - e) + y + Math.cos(a) * h, p[2] + z[2] * q]
  }
  // het assenstelsel op een plek: vooruit, opzij en omhoog, op de platte kaart (f = plat) of gebogen
  const stelsel = f => { const vo = een(min(f(0.15, 0), f(-0.15, 0))), op1 = een(min(f(0, 1), f(0, -1))), om = een(kruis(vo, op1)); return [kruis(om, vo), om, vo] }

  const bij = i => { i = (i % n + n) % n; return lijst.find(v => i >= v.van && i <= v.tot) || null }
  // in welke vorm ligt (x, z), en waar daarin
  function lokaal(x, z) {
    for (const v of lijst) {
      if (x < v.doos[0] || x > v.doos[1] || z < v.doos[2] || z > v.doos[3]) continue
      let d = 1e18, s = 0, o = 0
      for (let i = v.van; i < v.tot; i++) {
        const a = lijn[i], b = lijn[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], L = dx * dx + dz * dz, t = ((x - a[0]) * dx + (z - a[2]) * dz) / L
        if (i === v.van && t < 0 || i === v.tot - 1 && t > 1) { const q = Math.max(0, Math.min(1, t)), e = (a[0] + dx * q - x) ** 2 + (a[2] + dz * q - z) ** 2; if (e < d) { d = e; s = -1 } continue }
        const q = Math.max(0, Math.min(1, t)), ex = x - a[0] - dx * q, ez = z - a[2] - dz * q, e = ex * ex + ez * ez
        if (e < d) { d = e; s = i + q; o = (ex * dz - ez * dx) / Math.sqrt(L) }
      }
      if (s >= 0 && d < (half + 60) ** 2) return { v, s, o }
    }
    return null
  }
  // waar een punt van de platte kaart echt is
  function naar(l, p) { const a = plat(l.s, l.o, 0), h = p[1] - a[1], b = buig(l.v, l.s, l.o, h), c = plat(l.s, l.o, h); return [p[0] + b[0] - c[0], p[1] + b[1] - c[1], p[2] + b[2] - c[2]] }
  function plek(x, y, z) { const l = lokaal(x, z); return l ? naar(l, [x, y, z]) : [x, y, z] }
  // de verplaatsing van een schip: { plek, R (3 bij 3, rij voor rij), omhoog }, of null als het op een gewoon stuk rijdt
  function stand(p) {
    const l = lokaal(p.x, p.z); if (!l) return null
    const { v, s, o } = l, A = stelsel((ds, d) => plat(s + ds, o + d, 0)), B = stelsel((ds, d) => buig(v, s + ds, o + d, 0))
    const R = [0, 1, 2].map(i => [0, 1, 2].map(j => B[0][i] * A[0][j] + B[1][i] * A[1][j] + B[2][i] * A[2][j]))
    return { plek: naar(l, [p.x, p.y, p.z]), R, omhoog: [R[0][1], R[1][1], R[2][1]], ...l }
  }
  const wereld = (s, o, h) => { const v = bij(Math.floor(s)); return v && s >= v.van && s <= v.tot ? buig(v, s, o, h) : plat(s, o, h) }

  // de magneet: de bocht gaat in een vorm vanzelf mee, zodat je met volle snelheid door kunt en je plek op de wand houdt
  function help(c) {
    const p = c.dummy.position, l = lokaal(p.x, p.z)
    if (!l) { c.vormYaw = null; return null }
    const y = yawOp(l.s), d = c.vormYaw == null ? 0 : Math.atan2(Math.sin(y - c.vormYaw), Math.cos(y - c.vormYaw)); c.vormYaw = y
    if (c.rotation && Math.abs(d) < 0.12) c.rotation.y += Math.tan(d / 2)
    // over het plafond van een buis: verder aan de andere kant
    if (l.v.soort === 'buis' && Math.abs(l.o) > half && deel(l.v, l.s) >= 1) { const { z } = op(l.s), w = -2 * half * Math.sign(l.o); p.x += z[0] * w; p.z += z[2] * w; l.o += w }
    return l
  }
  // hoe ver je in een dichte buis voorbij de rand mag (de kaart van hexgl-banen.js is daar iets breder)
  const dicht = s => { const v = bij(Math.floor(s)); return !!v && v.soort === 'buis' && deel(v, s) >= 1 }
  return { lijst, bij, lokaal, plek, stand, wereld, help, dicht, deel, op, half, n }
}

// ——— hoe het eruitziet ———
const doekje = (b, h) => { const d = document.createElement('canvas'); d.width = b; d.height = h; return [d, d.getContext('2d')] }
function plaat(d, herhaal) { const t = new THREE.Texture(d); if (herhaal) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t }
class Vlakken {
  constructor() { this.g = new THREE.Geometry() }
  vier(p, uv) { const g = this.g, i = g.vertices.length; for (const q of p) g.vertices.push(new THREE.Vector3(q[0], q[1], q[2])); g.faces.push(new THREE.Face4(i, i + 1, i + 2, i + 3)); g.faceVertexUvs[0].push((uv || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(v => new THREE.UV(v[0], v[1]))) }
  zet(scene, opties) { const g = this.g; if (!g.faces.length) return null; g.computeFaceNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, opties.isMat || new THREE.MeshBasicMaterial(opties)); m.doubleSided = true; scene.add(m); return m }
}
const LICHT = kleur => ({ color: kleur, fog: false })
const GLOED = kleur => ({ color: kleur, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })

// dek = het materiaal van de weg; keer = hoe vaak het plaatje per ronde herhaalt; onder = hoe ver het wegdek onder de lijn ligt
export function bouwVormen({ scene, baan, vormen, neon, tweede, steen, dek, rand, keer, onder }) {
  const { lijst, wereld, half, n } = vormen, bewegen = []
  const weg = new Vlakken(), kant = new Vlakken(), buiten = new Vlakken(), lamp = new Vlakken(), lamp2 = new Vlakken(), W = (s, o, h) => wereld(s, o, h - onder)
  for (const v of lijst) {
    const D = v.soort === 'buis' ? 24 : 12, stap = v.soort === 'looping' ? 0.25 : 0.5
    for (let s = v.van; s < v.tot - 1e-6; s += stap) {
      const e = Math.min(v.tot, s + stap), v0 = s / n * keer, v1 = e / n * keer
      for (let k = 0; k < D; k++) {
        const a = half * (1 - 2 * k / D), b = half * (1 - 2 * (k + 1) / D), u = k / D, w = (k + 1) / D
        weg.vier([W(s, a, 0), W(s, b, 0), W(e, b, 0), W(e, a, 0)], [[u, v0], [w, v0], [w, v1], [u, v1]])
        if (k % 2 === 0) { const c = half * (1 - 2 * (k + 2) / D); buiten.vier([W(s, a, -7), W(s, c, -7), W(e, c, -7), W(e, a, -7)]) }
      }
      for (const q of [1, -1]) {   // de rand: een dikke lip met een lijn van licht (een dichte buis heeft die niet)
        if (v.soort === 'buis' && vormen.dicht(s) && vormen.dicht(e)) continue
        const o = half * q, r = (half + 7) * q
        buiten.vier([W(s, o, -7), W(s, r, 9), W(e, r, 9), W(e, o, -7)]); const u0 = s % 2 / 2, u1 = u0 + stap / 2; kant.vier([W(s, o, -0.5), W(e, o, -0.5), W(e, r, 9), W(s, r, 9)], [[u0, 0.62], [u1, 0.62], [u1, 1], [u0, 1]])
        const x = (half + 9.5) * q; (q > 0 ? lamp : lamp2).vier([W(s, r, 9), W(s, x, 9), W(e, x, 9), W(e, r, 9)])
      }
      if (v.soort === 'buis' || v.soort === 'pijp') for (const f of v.soort === 'buis' ? [0.5, -0.5, 0.98] : [0.62, -0.62]) if (Math.floor(s) % 3 < 2) (f < 0 ? lamp2 : lamp).vier([W(s, half * f - 1.4, 0.7), W(s, half * f + 1.4, 0.7), W(e, half * f + 1.4, 0.7), W(e, half * f - 1.4, 0.7)])
    }
    // ringen van licht om de vorm heen
    const om = v.soort === 'buis' ? 4 : v.soort === 'looping' ? 2 : 5
    for (let s = v.van + 2; s < v.tot - 1; s += om) for (let k = 0; k < D; k++) {
      const a = half * (1 - 2 * k / D), b = half * (1 - 2 * (k + 1) / D)
      buiten.vier([W(s, a, -11), W(s, b, -11), W(s + 0.5, b, -11), W(s + 0.5, a, -11)])
      ;(Math.round((s - v.van) / om) % 2 ? lamp : lamp2).vier([W(s + 0.1, a, -14), W(s + 0.1, b, -14), W(s + 0.4, b, -14), W(s + 0.4, a, -14)])
      if (v.soort === 'buis') (Math.round((s - v.van) / om) % 2 ? lamp : lamp2).vier([W(s, a, 0.6), W(s, b, 0.6), W(s + 0.12, b, 0.6), W(s + 0.12, a, 0.6)])
    }
  }
  // een looping hangt in een poort van twee masten
  for (const v of lijst) if (v.soort === 'looping') {
    const m = (v.van + v.tot) / 2, { p, z } = vormen.op(m), t = [v.weg[0], 0, v.weg[2]], blok = (o, h0, h1, br, L) => {
      const q = (a, c, h) => [p[0] + z[0] * (o + a) + t[0] * c, p[1] + h, p[2] + z[2] * (o + a) + t[2] * c], r = [[-br, -br], [br, -br], [br, br], [-br, br]]
      for (let i = 0; i < 4; i++) { const [a, c] = r[i], [e, f] = r[(i + 1) % 4]; L.vier([q(a, c, h0), q(e, f, h0), q(e, f, h1), q(a, c, h1)]) }
    }
    for (const k of [1, -1]) { const o = (half + 40) * k; blok(o, -200, 2 * LOOP_R + 34, 8, buiten); for (let h = 10; h < 2 * LOOP_R; h += 50) blok(o, h, h + 22, 10.5, k > 0 ? lamp : lamp2) }
    const L = half + 48, y = 2 * LOOP_R + 20, q = (o, h, c) => [p[0] + z[0] * o + t[0] * c, p[1] + h, p[2] + z[2] * o + t[2] * c]
    for (const c of [-8, 8]) { buiten.vier([q(-L, y, c), q(L, y, c), q(L, y + 14, c), q(-L, y + 14, c)]); lamp.vier([q(-L, y + 5, c * 1.4), q(L, y + 5, c * 1.4), q(L, y + 9, c * 1.4), q(-L, y + 9, c * 1.4)]) }
    buiten.vier([q(-L, y, -8), q(L, y, -8), q(L, y, 8), q(-L, y, 8)])
  }
  weg.zet(scene, { isMat: dek }); kant.zet(scene, { isMat: rand }); buiten.zet(scene, { color: steen }); lamp.zet(scene, LICHT(neon)); lamp2.zet(scene, LICHT(tweede))

  // de laadstroken: groen, met plusjes die naar je toe lopen
  if ((baan.laad || []).length) {
    const [d, g] = doekje(64, 128); g.fillStyle = 'rgba(20,120,70,.75)'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#5dffa0'; g.fillRect(0, 0, 5, 128); g.fillRect(59, 0, 5, 128); g.fillStyle = '#d8ffe6'; g.fillRect(26, 36, 12, 56); g.fillRect(10, 58, 44, 12)
    const t = plaat(d, true), l = new Vlakken()
    for (const { van, tot, opzij } of baan.laad) for (let s = van; s < tot; s += 0.5) { const o = opzij * half; l.vier([W(s, o - LAAD_BREED, 1.1), W(s, o + LAAD_BREED, 1.1), W(s + 0.5, o + LAAD_BREED, 1.1), W(s + 0.5, o - LAAD_BREED, 1.1)], [[0, s], [1, s], [1, s + 0.5], [0, s + 0.5]]) }
    l.zet(scene, { map: t, transparent: true, depthWrite: false }); let u = 0; bewegen.push(dt => { u = (u + dt * 0.02) % 1; t.offset.y = u })
  }
  // de ringen: een vaste ring met een kroon die erin ronddraait, en een straal van licht erboven
  const ringen = []
  for (const r of baan.hoepels || []) {
    const s = r.bij, o = r.opzij * half, hoog = r.zweef ? 3 : 14 - onder + 3, m = wereld(s, o, hoog), a = wereld(s - 0.2, o, hoog), b = wereld(s + 0.2, o, hoog), om = een(min(wereld(s, o, hoog + 6), m)), vo = een(min(b, a)), zijw = een(kruis(om, vo)), op2 = kruis(vo, zijw)
    const M = new THREE.Matrix4(zijw[0], op2[0], vo[0], m[0], zijw[1], op2[1], vo[1], m[1], zijw[2], op2[2], vo[2], m[2], 0, 0, 0, 1)
    const maak = (geo, mat) => { geo.applyMatrix(M); geo.computeBoundingSphere(); const q = new THREE.Mesh(geo, mat); q.doubleSided = true; scene.add(q); return q }
    maak(new THREE.TorusGeometry(RING_R, 2.6, 6, 28), new THREE.MeshBasicMaterial(LICHT(0xffc53d)))
    maak(new THREE.TorusGeometry(RING_R, 6, 6, 24), new THREE.MeshBasicMaterial({ ...GLOED(0xff9a2e), opacity: 0.28 }))
    const kroon = new THREE.Geometry(); for (let k = 0; k < 6; k++) { const h = k / 6 * 2 * PI, p = (u, q) => new THREE.Vector3(Math.cos(h + u) * q, Math.sin(h + u) * q, 0), i = kroon.vertices.length; kroon.vertices.push(p(-0.12, RING_R - 3), p(0.3, RING_R - 3), p(0.36, RING_R - 9)); kroon.faces.push(new THREE.Face3(i, i + 1, i + 2)) } kroon.computeFaceNormals()
    const k = new THREE.Mesh(kroon, new THREE.MeshBasicMaterial(LICHT(0xffffff))); k.doubleSided = true; k.matrixAutoUpdate = false; scene.add(k)
    if (!vormen.bij(Math.floor(s))) { const c = new THREE.CylinderGeometry(9, 2.5, 190, 8, 1, true); c.applyMatrix(new THREE.Matrix4().makeTranslation(0, RING_R + 97, 0)); maak(c, new THREE.MeshBasicMaterial({ ...GLOED(0xffb84a), opacity: 0.3 })) }
    ringen.push({ m, k }); let u = 0; const Z = new THREE.Matrix4(); bewegen.push(dt => { u += dt * 0.035; Z.makeRotationZ(u); k.matrix.multiply(M, Z); k.matrixWorldNeedsUpdate = true })
  }
  for (const f of bewegen) f(0)
  return { bewegen, ringen }
}
