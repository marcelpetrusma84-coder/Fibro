// hexgl-blikvangers.js (29 dec 2026, Marcel) - de grote blikvangers en de trucs op de banen van HexGP 🏁, naar zijn eigen
// ontwerpen: een rotsboog en windringen (Duinenrit), een ingevroren ruimteschip en een sprong over een kloof (Poolnacht),
// een tempelpoort over de zijweg (Junglepad), lavafonteinen (Vuurkrater), een ruimtelift en een tunnel onder water
// (Koraalbaai), en een magneettunnel met een gedraaide toren (Neonstad).
//
//   bouwBlikvangers(d)   d = { scene, camera, b, baan, lijn, zij, Bouw, zijkanten, grond, DINGEN, toeval, textuur, doek }
//                        geeft een rijtje functies terug die elk beeld (dt) lopen
//   versierStad(hexGL)   Neonstad: de magneettunnel en de toren; je schip draait daar om zijn as (alleen te zien, het
//                        rijdt en telt precies zoals altijd)
// Wat een truc met je schip doet (zijwind, de duw van een lavafontein, de sprong), staat in hexgl-banen.js.
import { WEG_ONDER, KLOK, SPUIT_DUUR, spuitFase, spuit, gatVan } from './hexgl-banen.js?v=1'
import { Bouw as BouwStad, ZEE, BUIS_HOOG } from './hexgl-biomen.js?v=1'

const PI = Math.PI, AS_Y = () => new THREE.Vector3(0, 1, 0), AS_Z = () => new THREE.Vector3(0, 0, 1)
// het assenstelsel bij punt i van een lijn: plek(opzij, omhoog, vooruit)
function plekOp(lijn, z, i) {
  const n = lijn.length, p = lijn[(i % n + n) % n], [zx, zz] = z[(i % n + n) % n]
  const plek = (o, h, v = 0) => [p[0] + zx * o - zz * v, p[1] - WEG_ONDER + h + (p[4] || 0) * o, p[2] + zz * o + zx * v]
  return { plek, zij: [zx, zz], vooruit: [-zz, 0, zx], yaw: Math.atan2(-zz, zx), p }
}
// een ring in het vlak x-y, om door te vliegen
function ring(g, R, dik, n, kleur, licht, vinnen = 0) {
  const pt = (r, h) => [Math.cos(h) * r, Math.sin(h) * r, 0]
  for (let i = 0; i < n; i++) {
    const a = i / n * PI * 2, c = (i + 1) / n * PI * 2
    g.balk(pt(R, a), pt(R, c), dik, kleur); g.balk(pt(R - dik * 0.7, a), pt(R - dik * 0.7, c), dik * 0.35, licht, true)
  }
  for (let i = 0; i < vinnen; i++) { const a = i / vinnen * PI * 2; g.balk(pt(R, a), pt(R * 0.8, a + 0.22), dik * 0.7, licht, true) }
}
function zetRing(m, { plek, yaw }, hoog) { m.position.set(...plek(0, hoog)); m.useQuaternion = true; const q = new THREE.Quaternion(); q.setFromAxisAngle(AS_Y(), yaw); m.quaternion.copy(q); return q }

export function bouwBlikvangers(d) {
  const { scene, b, baan, lijn } = d, n = lijn.length, z = d.zijkanten(lijn), uit = [], op = f => plekOp(lijn, z, Math.round(f * n)), g = new d.Bouw(b.zon)
  const soort = { woestijn, ijs, jungle, vulkaan, strand }[baan.id]
  soort({ ...d, n, z, uit, op, g, half: baan.half })
  if (g.g.faces.length) scene.add(g.mesh())
  return uit
}

// ——— Duinenrit: een rotsboog over de baan, en ringen met zijwind ———
function woestijn({ scene, b, baan, lijn, Bouw, toeval, n, z, uit, op, g, half }) {
  const ruw = toeval(5), a = op(0.432), W = half + 95, H = 215, pt = [], st = []
  for (let i = 0; i <= 14; i++) { const h = i / 14 * PI, t = Math.abs(Math.cos(h)); pt.push(a.plek(Math.cos(h) * W, Math.sin(h) * H - 40, (ruw() - 0.5) * 16)); st.push(34 + 40 * t * t) }
  pt.unshift(a.plek(W + 12, -150)); st.unshift(95); pt.push(a.plek(-W - 12, -150)); st.push(95)
  g.buis(pt, st, 9, i => [0xb5623a, 0xc9703f, 0xd98550, 0xa8542f][Math.min(i, 16 - i) % 4], a.vooruit, false, ruw)
  for (const k of [1, -1]) g.stapel(...a.plek((W + 70) * k, -130), [[0, 110, 0xb5623a], [90, 92, 0xd98550], [130, 84, 0xa8542f], [240, 60, 0xe09a62], [285, 38, 0xb5623a]], 8, k, ruw)
  // de windringen: ze draaien, en het zand waait dwars over de weg
  for (const f of baan.wind.ringen) {
    const m = new Bouw(b.zon); ring(m, half + 34, 9, 16, 0x6b625c, b.neon, 8)
    const r = m.mesh(), q0 = zetRing(r, op(f), 26), as = AS_Z(), q1 = new THREE.Quaternion(); let h = f * 40
    scene.add(r); uit.push(dt => { h += 0.035 * dt; q1.setFromAxisAngle(as, h); r.quaternion.multiply(q0, q1) })
  }
  const i0 = Math.round(baan.wind.van * n), i1 = Math.round(baan.wind.tot * n), zand = new Bouw(b.zon), kant = Math.sign(baan.wind.kracht), breed = half + 60, P = 120
  for (let i = i0 + 2; i < i1 - 2; i++) {
    const s = plekOp(lijn, z, i), v = ruw() * 40, h = 3 + ruw() * 26, l = 34 + ruw() * 40
    for (let o = -breed; o < breed - P; o += P) zand.vlak([s.plek(o, h, v), s.plek(o + l, h, v), s.plek(o + l, h + 1.6, v + 1), s.plek(o, h + 1.6, v + 1)].map(p => zand.punt(...p)), 0xffe9c4, null, true)
  }
  const zm = zand.mesh({ transparent: true, opacity: 0.4, depthWrite: false }), zijde = plekOp(lijn, z, (i0 + i1) >> 1).zij; let w = 0
  scene.add(zm); uit.push(dt => { w = (w + 4.5 * dt) % P; zm.position.x = zijde[0] * w * kant; zm.position.z = zijde[1] * w * kant })
}

// ——— Poolnacht: een oud ruimteschip in het ijs, en een sprong over een kloof ———
function ijs(d) {
  const { scene, b, baan, lijn, Bouw, DINGEN, toeval, n, z, g: weg, grond } = d
  splitsBord(d)
  const g = new Bouw(b.zon), k = toeval(8), [cx, cz] = [700, 1500], y = grond(cx, cz) + 105, as = [0.96, 0.17, 0.22], p = t => [cx + as[0] * t, y + as[1] * t, cz + as[2] * t], ref = [0, 1, 0]
  const maat = [[-330, 62], [-300, 82], [-190, 96], [-60, 104], [90, 92], [210, 66], [310, 36], [380, 5]]
  g.buis(maat.map(m => p(m[0])), maat.map(m => m[1]), 10, i => [0x5d6b7c, 0x6f7f92, 0x8495a8][i % 3], ref)
  for (const [t, r] of [[-250, 94], [-120, 104], [40, 101], [160, 82]]) g.buis([p(t - 6), p(t + 6)], r, 10, 0xffb038, ref, true)
  const zijw = [as[2] / 0.985, 0, -as[0] / 0.985]
  for (const s of [1, -1]) {   // vleugels en motoren
    const v = (t, o, h) => { const q = p(t); return g.punt(q[0] + zijw[0] * o * s, q[1] + h, q[2] + zijw[2] * o * s) }
    g.vlak([v(-280, 70, 0), v(20, 80, 0), v(-190, 270, -34), v(-300, 260, -34)], 0x55636f); g.vlak([v(-280, 70, -14), v(20, 80, -14), v(-190, 270, -40), v(-300, 260, -40)], 0x3f4b57)
    const m = p(-300); g.buis([-60, -30, 60].map(t => [m[0] + as[0] * t + zijw[0] * 118 * s, m[1] + as[1] * t - 8, m[2] + as[2] * t + zijw[2] * 118 * s]), [30, 38, 26], 8, 0x4b5866, ref)
    g.buis([-64, -60].map(t => [m[0] + as[0] * t + zijw[0] * 118 * s, m[1] + as[1] * t - 8, m[2] + as[2] * t + zijw[2] * 118 * s]), 25, 8, 0xffc766, ref, true)
  }
  { const q = p(-270); g.blok([q[0], q[1] + 70, q[2]], [zijw[0], zijw[2]], 14, 150, 110, 0x6f7f92, false, 0.55) }
  for (const [t, o, s] of [[-200, 210, 0.75], [-330, -190, 0.85], [60, -215, 0.6], [190, 175, 0.5]]) { const q = p(t); DINGEN.ijsberg(g, q[0] + zijw[0] * o, grond(cx, cz), q[2] + zijw[2] * o, s, k) }
  const om = new Bouw(b.zon); for (const [t, o, s] of [[-110, 40, 0.95], [-20, -60, 0.8]]) { const q = p(t); DINGEN.ijsberg(om, q[0] + zijw[0] * o, y - 120, q[2] + zijw[2] * o, s, k) }
  const gy = grond(cx, cz); for (const q of [g, om]) for (const v of q.g.vertices) v.set(cx + (v.x - cx) * 1.55, gy + (v.y - gy) * 1.55, cz + (v.z - cz) * 1.55)   // groot: je ziet hem van ver
  scene.add(g.mesh()); scene.add(om.mesh({ transparent: true, opacity: 0.6, depthWrite: false }))   // het ijs waar je het schip doorheen ziet
  // de sprong: lichtringen boven de kloof, en pijlen op de schans
  const [g0, g1] = gatVan(baan, n), bogen = new Bouw(b.zon)
  for (let i = g0 - 1; i <= g1 + 1; i += 3) {
    const s = plekOp(lijn, z, i), R = baan.half + 26, pt = h => s.plek(Math.cos(h) * R, 16 + Math.sin(h) * 82)
    for (let q = -1; q < 13; q++) bogen.balk(pt(q / 12 * PI), pt((q + 1) / 12 * PI), 5, b.neon, true)
  }
  scene.add(bogen.mesh({ transparent: true, opacity: 0.85 }))
  for (const i of [g0 - 9, g0 - 6, g0 - 3]) { const s = plekOp(lijn, z, i); for (const k of [1, -1]) weg.vlak([s.plek(0, 1.2, 26), s.plek(46 * k, 1.2, -4), s.plek(46 * k, 1.2, -18), s.plek(0, 1.2, 12)].map(q => weg.punt(...q)), b.neon, null, true) }
  for (const i of [g0, g1]) { const s = plekOp(lijn, z, i); weg.balk(s.plek(-baan.half, 0, 0), s.plek(baan.half, 0, 0), 5, b.neon, true) }
}

// een wegwijzer boven de weg waar de route splitst
function splitsBord({ scene, b, baan, lijn, zij, textuur, doek, n, z, g }) {
  const i = Math.round(baan.zijweg.van * n) - 5, s = plekOp(lijn, z, i), w = baan.half + 12, q = zij[12], m = lijn[Math.round(baan.zijweg.van * n) + 12]
  const kant = Math.sign((q[0] - m[0]) * s.zij[0] + (q[2] - m[2]) * s.zij[1])   // + = links
  const [d, c] = doek(512, 64); c.fillStyle = 'rgba(10,14,30,.85)'; c.fillRect(0, 0, 512, 64); c.lineWidth = 9; c.lineCap = 'round'
  const pijl = (x, r, kleur) => { c.strokeStyle = kleur; for (const o of [0, 26, 52]) { c.beginPath(); c.moveTo(x + r * o, 14); c.lineTo(x + r * (o + 18), 32); c.lineTo(x + r * o, 50); c.stroke() } }
  const neon = '#' + ('00000' + b.neon.toString(16)).slice(-6); pijl(190, -1, kant > 0 ? neon : '#ffffff'); pijl(322, 1, kant > 0 ? '#ffffff' : neon)
  for (const k of [1, -1]) g.balk(s.plek(w * k, -30), s.plek(w * k, 62), 7, 0x3c4452)
  const geo = new THREE.Geometry(); for (const [o, h] of [[w, 42], [-w, 42], [-w, 64], [w, 64]]) geo.vertices.push(new THREE.Vector3(...s.plek(o, h)))
  geo.faces.push(new THREE.Face4(0, 1, 2, 3)); geo.faceVertexUvs[0].push([[0, 0], [1, 0], [1, 1], [0, 1]].map(v => new THREE.UV(...v))); geo.computeFaceNormals()
  const bord = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textuur(d), transparent: true })); bord.doubleSided = true; scene.add(bord)
}

// ——— Junglepad: de zijweg gaat dwars door een oude tempel ———
function jungle(d) {
  const { b, zij, zijkanten, g, scene, Bouw } = d
  splitsBord(d)
  const zz = zijkanten(zij), s = plekOp(zij, zz, Math.round(zij.length * 0.5)), binnen = zij[0][3] + 13, a = 0x8f9672, c = 0x767f5c, mos = 0x5c9a4a, L = 7, voet = -90
  for (let i = 0; i < L; i++) {
    const h0 = voet + i * 44, W = 235 - i * 26, D = 210 - i * 22, kl = i % 2 ? c : a
    if (h0 < 40) for (const k of [1, -1]) g.blok(s.plek((binnen + W) / 2 * k, h0), s.zij, W - binnen, 44, D, kl)
    else g.blok(s.plek(0, h0), s.zij, W * 2, 44, D, kl)
    if (i > 1) for (const k of [1, -1]) g.blok(s.plek((W - 8) * k, h0 + 40), s.zij, 26, 8, D * 0.9, mos)
  }
  const top = voet + L * 44, D = 88   // D = de voorkant van de poort
  g.blok(s.plek(0, top), s.zij, 96, 46, 60, a); g.blok(s.plek(0, top + 46), s.zij, 120, 12, 78, c); g.blok(s.plek(0, top + 58), s.zij, 104, 34, 66, mos, false, 0.15)
  // de poort: een lichtende lijst voor en achter, lampen binnenin en gouden tekens op de muur
  for (const v of [-1, 1]) {
    for (const k of [1, -1]) {
      g.balk(s.plek((binnen + 2) * k, 0, D * v), s.plek((binnen + 2) * k, 46, D * v), 8, b.neon, true)
      for (const [o, h, l, q] of [[88, 4, 20, 85], [120, 10, 24, 85], [152, 4, 16, 85], [40, 50, 22, 74], [96, 52, 24, 74]]) { g.balk(s.plek(o * k, h, q * v), s.plek(o * k, h + l, q * v), 4, b.neon, true); g.balk(s.plek(o * k, h + l, q * v), s.plek((o + 12) * k, h + l + 9, q * v), 4, b.neon, true) }
    }
    g.balk(s.plek(-binnen - 2, 46, D * v), s.plek(binnen + 2, 46, D * v), 8, b.neon, true)
    g.stapel(...s.plek(0, 90, 64 * v), [[0, 0, b.neon, true], [15, 16, b.neon, true], [30, 0, b.neon, true]], 4, 0.6)
  }
  for (const v of [-52, 0, 52]) for (const k of [1, -1]) g.balk(s.plek((binnen - 2) * k, 34, v - 12), s.plek((binnen - 2) * k, 34, v + 12), 4, b.neon, true)
  // het lichtscherm in de poort
  const p = new Bouw(b.zon), e = new THREE.Mesh(p.g, new THREE.MeshBasicMaterial({ color: b.neon, transparent: true, opacity: 0.2, depthWrite: false }))
  p.vlak([s.plek(-binnen, 0, -D), s.plek(binnen, 0, -D), s.plek(binnen, 46, -D), s.plek(-binnen, 46, -D)].map(q => p.punt(...q)), b.neon, null, true)
  p.g.computeFaceNormals(); p.g.computeBoundingSphere(); e.doubleSided = true; scene.add(e); let t = 0
  d.uit.push(dt => { t += dt; e.material.opacity = 0.2 + 0.1 * Math.sin(t * 0.08) })
}

// ——— Vuurkrater: lavafonteinen. De ring kleurt oranje als hij gaat spuiten; vlieg je er dan door, dan krijg je een duw ———
function vulkaan({ scene, b, baan, Bouw, toeval, uit, op, g, half }) {
  const kies = toeval(15)
  baan.geisers.forEach((f, i) => {
    const s = op(f), m = new Bouw(b.zon); ring(m, half + 24, 8, 18, 0xbbbbbb, 0xffffff)
    const r = m.mesh(); zetRing(r, s, 18); scene.add(r)
    const straal = new Bouw(b.zon)
    for (let q = 0; q < 5; q++) { const h = q * 1.256, l = 150 + kies() * 60, u = 12 + kies() * 14; straal.stapel(Math.cos(h) * 7, 0, Math.sin(h) * 7, [[0, 11, 0xff5a14, true], [l * 0.6, 9, 0xff8a1e, true], [l, 0, 0xffd45a, true]], 5, h); straal.stapel(Math.cos(h) * u, 0, Math.sin(h) * u, [[l * 0.5, 0, 0xffb02e, true], [l * 0.62, 7, 0xffb02e, true], [l * 0.75, 0, 0xffe07a, true]], 5, h) }
    const stralen = [1, -1].map(k => {
      const p = s.plek((half + 58) * k, -30); g.stapel(p[0], p[1] - 90, p[2], [[0, 60, 0x2a1c1e], [70, 40, 0x3c2826], [96, 24, 0x4c3532], [97, 18, 0xff6a1a, true]], 9, k, kies)
      const x = k === 1 ? straal.mesh() : new THREE.Mesh(straal.g, new THREE.MeshBasicMaterial({ vertexColors: THREE.VertexColors })); x.position.set(p[0], p[1], p[2]); x.doubleSided = true; scene.add(x); return x
    })
    let h = 0.02
    uit.push(dt => {
      const fase = spuitFase(KLOK.t, i), aan = spuit(KLOK.t, i), straks = !aan && fase > SPUIT_DUUR - 2.3 && Math.floor(KLOK.t / 7) % 2 === 0
      h += ((aan ? 1 + 0.08 * Math.sin(KLOK.t * 0.6 + i) : 0.02) - h) * Math.min(1, 0.16 * dt)
      for (const x of stralen) { x.scale.set(0.5 + 0.5 * h, h, 0.5 + 0.5 * h); x.visible = h > 0.05; x.rotation.y += 0.05 * dt }
      r.material.color.setHex(aan ? 0xff8a2a : straks ? 0xffd23c : 0x3f9fb5)
    })
  })
}

// ——— Koraalbaai: een ruimtelift in zee, en de weg duikt in een glazen tunnel door het koraal ———
function strand({ scene, camera, b, baan, lijn, Bouw, toeval, n, z, uit, g, grond, half }) {
  const [tx, tz] = [950, -1480], wit = 0xf4f8fb, grijs = 0xb8c6d2
  g.stapel(tx, ZEE - 30, tz, [[0, 190, grijs], [42, 180, grijs], [50, 170, wit], [58, 120, wit]], 14)
  for (let i = 0; i < 4; i++) { const h = i * PI / 2 + 0.4, p = (r, y) => [tx + Math.cos(h) * r, ZEE + y, tz + Math.sin(h) * r]; g.buis([p(165, 10), p(95, 130), p(52, 300), p(34, 520)], [22, 18, 13, 9], 6, wit, [-Math.sin(h), 0, Math.cos(h)]) }
  g.stapel(tx, ZEE, tz, [[20, 46, grijs], [300, 34, wit], [700, 26, grijs], [1500, 20, wit], [3400, 12, wit], [6500, 4, wit]], 10)
  for (const [h, r] of [[330, 105], [760, 80], [1350, 120], [2300, 90]]) { g.stapel(tx, ZEE + h, tz, [[0, r * 0.7, grijs], [10, r, wit], [22, r, b.neon, true], [30, r, b.neon, true], [42, r * 0.6, wit]], 14); }
  const lift = new Bouw(b.zon); lift.stapel(0, 0, 0, [[0, 30, wit], [20, 38, 0x38c8ff, true], [50, 38, 0x38c8ff, true], [70, 24, wit]], 10); const lm = lift.mesh(); lm.position.set(tx, ZEE, tz); scene.add(lm)
  let t = 0; uit.push(dt => { t += dt; lm.position.y = ZEE + 140 + 1100 * (0.5 - 0.5 * Math.cos(t * 0.0022)) })

  // de tunnel
  const m = Math.round(baan.duik.op * n), L = baan.duik.lang, stuk = []
  for (let i = m - (L >> 1); i <= m + (L >> 1); i++) if (lijn[i][1] - WEG_ONDER < ZEE + 12) stuk.push(i)
  const i0 = stuk[0], i1 = stuk[stuk.length - 1], W = half + 13, HB = BUIS_HOOG + WEG_ONDER, glas = new Bouw(b.zon), boog = (i, q, r = 0) => { const s = plekOp(lijn, z, i), h = q / 10 * PI; return s.plek(Math.cos(h) * (W + r), Math.pow(Math.sin(h), 0.7) * (HB + r)) }
  for (let i = i0; i <= i1; i++) {
    if (i < i1) for (let q = 0; q < 10; q++) glas.vlak([boog(i, q), boog(i, q + 1), boog(i + 1, q + 1), boog(i + 1, q)].map(p => glas.punt(...p)), q % 5 ? 0x7fd8f0 : 0xc8f4ff, null, true)
    if ((i - i0) % 4 === 0 || i === i1) { const poort = i === i0 || i === i1; for (let q = 0; q < 10; q++) g.balk(boog(i, q, 2), boog(i, q + 1, 2), poort ? 13 : 5, q % 2 || !poort ? wit : b.neon, true) }
  }
  scene.add(glas.mesh({ transparent: true, opacity: 0.2, depthWrite: false }))
  // de kade om de plek waar de weg het water in gaat
  for (let i = i0 - 1; i <= i1; i++) {
    const y = lijn[i][1] - WEG_ONDER; if (y + HB < ZEE - 14) continue
    for (const k of [1, -1]) {
      const v = (q, o, h) => { const s = plekOp(lijn, z, q), p = s.plek(o * k, 0); return g.punt(p[0], h, p[2]) }
      g.vlak([v(i, W, ZEE + 9), v(i + 1, W, ZEE + 9), v(i + 1, W + 92, ZEE + 9), v(i, W + 92, ZEE + 9)], wit); g.vlak([v(i, W + 92, ZEE + 9), v(i + 1, W + 92, ZEE + 9), v(i + 1, W + 92, ZEE - 20), v(i, W + 92, ZEE - 20)], b.neon, null, true)
      g.vlak([v(i, W, ZEE + 9), v(i + 1, W, ZEE + 9), v(i + 1, W, ZEE - 14), v(i, W, ZEE - 14)], grijs, null, true)
    }
  }
  // onder water: een blauw gordijn in de verte, koraal en vissen
  const diep = stuk.filter(i => lijn[i][1] < ZEE - 25), a0 = diep[0], a1 = diep[diep.length - 1], ver = half + 380, kies = toeval(12), blauw = [0x0b4f7c, 0x0b4f7c, 0x2fa8cc, 0x2fa8cc]
  const muur = (p, q) => g.vlak([g.punt(p[0], 130, p[2]), g.punt(q[0], 130, q[2]), g.punt(q[0], ZEE - 1, q[2]), g.punt(p[0], ZEE - 1, p[2])], blauw, null, true)
  for (const k of [1, -1]) { for (let i = a0; i < a1; i += 2) muur(plekOp(lijn, z, i).plek(ver * k, 0), plekOp(lijn, z, Math.min(a1, i + 2)).plek(ver * k, 0)); for (const i of [a0, a1]) muur(plekOp(lijn, z, i).plek((W + 2) * k, 0), plekOp(lijn, z, i).plek(ver * k, 0)) }
  const KL = [0xff5f8a, 0xff9a3c, 0xb56cff, 0x38d8c0, 0xffd23c, 0xff4fb0]
  for (let q = 0; q < 120; q++) {
    const i = a0 + 2 + Math.floor(kies() * (a1 - a0 - 4)), o = (W + 26 + Math.pow(kies(), 1.6) * 250) * (kies() < 0.5 ? 1 : -1), p = plekOp(lijn, z, i).plek(o, 0, kies() * 30), y = grond(p[0], p[2]) - 3, s = 0.8 + kies() * 1.4, kl = KL[Math.floor(kies() * 6)]
    if (kies() < 0.55) for (let r = 0; r < 4; r++) { const h = kies() * 6.28, l = 14 * s; g.balk([p[0], y, p[2]], [p[0] + Math.cos(h) * l, y + (26 + kies() * 22) * s, p[2] + Math.sin(h) * l], 5 * s, kl) }
    else g.stapel(p[0], y, p[2], [[0, 5 * s, kl], [14 * s, 6 * s, kl], [20 * s, 24 * s, kl], [26 * s, 22 * s, kl]], 8, 0, kies)
  }
  for (let q = 0; q < 6; q++) {
    const school = new Bouw(b.zon), kl = KL[q]
    for (let r = 0; r < 9; r++) { const x = (kies() - 0.5) * 60, y = (kies() - 0.5) * 34, v = (kies() - 0.5) * 70, l = 7 + kies() * 5, pt = (a, h) => school.punt(x, y + h * l, v + a * l); school.vlak([pt(1, 0), pt(0, 0.5), pt(-0.8, 0), pt(0, -0.5)], kl, null, true); school.vlak([pt(-0.7, 0), pt(-1.4, 0.5), pt(-1.4, -0.5)], kl, null, true) }
    const s = school.mesh(), k = q % 2 ? 1 : -1, A = a0 + 5, B = a1 - 5; let u = kies(), r = q < 3 ? 1 : -1; scene.add(s)
    uit.push(dt => { u += 0.0007 * dt * r; if (u > 1 || u < 0) { r = -r; u = Math.max(0, Math.min(1, u)) } const f = A + u * (B - A), i = Math.floor(f), w = plekOp(lijn, z, i), p = w.plek((W + 34 + q * 11) * k, 40 + 12 * Math.sin(u * 30 + q), (f - i) * 40); s.position.set(p[0], p[1], p[2]); s.rotation.y = w.yaw + (r < 0 ? PI : 0) })
  }
  // de mist kleurt mee als je onder water bent
  let onder = null
  uit.push(() => { const o = camera.position.y < ZEE - 4; if (o === onder) return; onder = o; scene.fog.color.setHex(o ? 0x2a93bb : b.mist); scene.fog.near = o ? 60 : b.mistVan * 0.35; scene.fog.far = o ? 1500 : 4300 })
}

// ——— Neonstad: de magneettunnel en de gedraaide toren ———
export const TUNNEL = [704, 748]   // op het lange rechte stuk (punten van de lijn)
export const TOREN = [960, 800, 0]   // x, z en hoe hoog hij begint
export function versierStad(hexGL, lijn) {
  const scene = hexGL.manager.get('game').scene, n = lijn.length, g = new BouwStad([0.3, 0.8, 0.4]), z = lijn.map((p, i) => { const a = lijn[(i - 1 + n) % n], c = lijn[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1; return [(c[2] - a[2]) / l, -(c[0] - a[0]) / l] })
  const [a, e] = TUNNEL, R = lijn[0][3] + 32, H = 34, cy = 0x38e8ff, ma = 0xff3fd1, st = 0x2a2440
  const om = (i, h, r = R) => plekOp(lijn, z, i).plek(Math.cos(h) * r, H + Math.sin(h) * r)
  for (let i = a, k = 0; i <= e; i += 4, k++) for (let q = 0; q < 12; q++) {
    const h = q / 12 * PI * 2, h2 = (q + 1) / 12 * PI * 2; g.balk(om(i, h), om(i, h2), 6, st, true); g.balk(om(i, h, R - 4), om(i, h2, R - 4), 2.4, k % 2 ? ma : cy, true)
  }
  // de rail aan het plafond, en twee linten die als een kurkentrekker om je heen draaien
  for (let i = a; i < e; i++) {
    for (const o of [-0.16, 0.16]) g.balk(om(i, PI / 2 + o), om(i + 1, PI / 2 + o), 4, ma, true)
    for (const [f, kl] of [[0, cy], [PI, ma]]) { const h = q => f + (q - a) / (e - a) * PI * 4; g.balk(om(i, h(i), R - 7), om(i + 1, h(i + 1), R - 7), 3, kl, true) }
  }
  // de gedraaide toren
  const [tx, tz] = TOREN, V = 26, kant = 4, hoek = i => i * 0.085, straal = i => 170 - i * 3.2, vloer = []
  for (let i = 0; i <= V; i++) { const r = []; for (let q = 0; q < kant; q++) { const h = hoek(i) + q / kant * PI * 2; r.push(g.punt(tx + Math.cos(h) * straal(i), TOREN[2] + i * 62, tz + Math.sin(h) * straal(i))) } vloer.push(r) }
  for (let i = 0; i < V; i++) for (let q = 0; q < kant; q++) {
    const j = (q + 1) % kant, k = [vloer[i][q], vloer[i][j], vloer[i + 1][j], vloer[i + 1][q]], w = i % 2 ? 0x241b3d : 0x1a1430
    g.vlak(k, [w, 0x3a2c66, 0x3a2c66, w], null, true)
    const p = x => { const v = g.g.vertices[x]; return [v.x, v.y, v.z] }; g.balk(p(k[0]), p(k[3]), 9, q % 2 ? ma : cy, true); if (i % 2) g.balk(p(k[0]), p(k[1]), 4, i % 4 === 1 ? 0xffc766 : 0x6a7cff, true)
  }
  g.stapel(tx, TOREN[2] + V * 62, tz, [[0, 88, 0x241b3d], [30, 60, 0x3a2c66], [60, 12, ma, true], [420, 0, ma, true]], 6)
  const mesh = g.mesh({ fog: false }); scene.add(mesh)
  // je schip draait in de tunnel twee keer om zijn as: na de camera, zodat het beeld zelf rustig recht blijft staan
  const as = AS_Z(), glad = t => t * t * (3 - 2 * t)
  let rol = 0
  hexGL.track.naCamera = () => {
    const c = hexGL.components.shipControls, cam = hexGL.components.cameraChase, s = c && c.mesh; rol = 0
    if (!s || !c.active || cam.mode !== cam.modes.CHASE) return
    const p = c.dummy.position, x = plekOp(lijn, z, a), y = plekOp(lijn, z, e), vx = y.p[0] - x.p[0], vz = y.p[2] - x.p[2], l = vx * vx + vz * vz, u = ((p.x - x.p[0]) * vx + (p.z - x.p[2]) * vz) / l
    if (u <= 0 || u >= 1 || Math.abs((p.x - x.p[0]) * vz - (p.z - x.p[2]) * vx) / Math.sqrt(l) > 120) return
    rol = glad(u) * PI * 4
    s.matrix.rotateByAxis(as, rol); s.rotation.setEulerFromRotationMatrix(new THREE.Matrix4().extractRotation(s.matrix), s.eulerOrder); s.updateMatrixWorld(true)
  }
  return { mesh, rol: () => rol }
}
