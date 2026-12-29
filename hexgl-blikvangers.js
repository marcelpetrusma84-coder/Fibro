// hexgl-blikvangers.js (29 dec 2026, Marcel) - de grote blikvangers en de trucs op de banen van HexGP 🏁, naar zijn eigen
// ontwerpen: een rotsboog en windringen (Duinenrit), een ingevroren ruimteschip en een sprong over een kloof (Poolnacht),
// een tempelpoort over de zijweg (Junglepad), lavafonteinen (Vuurkrater), een ruimtelift en een tunnel onder water
// (Koraalbaai), een magneettunnel met een gedraaide toren (Neonstad), de aarde boven een maanbasis (Maanbasis), een stad
// onder glas (Marskloof) en de romp van een ruimteschip die met de baan meeloopt (Ruimtedok).
//
//   bouwBlikvangers(d)   d = { scene, camera, b, baan, lijn, zij, Bouw, zijkanten, grond, DINGEN, toeval, textuur, doek, huidVan }
//                        geeft een rijtje functies terug die elk beeld (dt) lopen
//   versierStad(hexGL)   Neonstad: de magneettunnel en de toren; je schip draait daar om zijn as (alleen te zien, het
//                        rijdt en telt precies zoals altijd)
// Wat een truc met je schip doet (zijwind, de duw van een lavafontein, de sprong), staat in hexgl-banen.js.
import { holoPlekken, bouwHolo } from './hexgl-hologram.js?v=1'
import { RECLAME, borden, bordUv, kiesPlekken, bouwBorden } from './hexgl-reclame.js?v=1'
import { baanVan, WEG_ONDER, KLOK, SPUIT_DUUR, spuitFase, spuit, gatVan } from './hexgl-banen.js?v=1'
import { Bouw as BouwStad, ZEE, BUIS_HOOG, huidVan } from './hexgl-biomen.js?v=1'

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

// een plat vlak met een plaatje: vier hoeken (linksonder, rechtsonder, rechtsboven, linksboven)
function plaatje(scene, map, hoeken, opties = {}, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
  const g = new THREE.Geometry()
  for (const h of hoeken) g.vertices.push(new THREE.Vector3(...h))
  for (let i = 0; i + 3 < hoeken.length; i += 4) { g.faces.push(new THREE.Face4(i, i + 1, i + 2, i + 3)); g.faceVertexUvs[0].push((Array.isArray(uv[0][0]) ? uv[i / 4] : uv).map(v => new THREE.UV(...v))) }
  g.computeFaceNormals(); g.computeBoundingSphere()
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...opties })); m.doubleSided = true; scene.add(m); return m
}
const GLOED = () => ({ blending: THREE.AdditiveBlending, fog: false })   // licht dat erbij komt: zwart is doorzichtig
// een staand plaatje dat altijd naar je toe draait (vuur, een gloed); het voetpunt staat op de plek
const staand = (scene, map, p, b, h, opties) => { const m = plaatje(scene, map, [[-b / 2, 0, 0], [b / 2, 0, 0], [b / 2, h, 0], [-b / 2, h, 0]], { ...GLOED(), ...opties }); m.position.set(...p); return m }
const kijk = (m, camera) => { m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z) }
function gloedDoek(doek, kleur) { const [d, g] = doek(128, 128), v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, kleur); v.addColorStop(0.35, kleur.replace(/[\d.]+\)$/, '.35)')); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = v; g.fillRect(0, 0, 128, 128); return d }

export function bouwBlikvangers(d) {
  const { scene, b, baan, lijn } = d, n = lijn.length, z = d.zijkanten(lijn), uit = [], op = f => plekOp(lijn, z, Math.round(f * n)), g = new d.Bouw(b.zon)
  const soort = { woestijn, ijs, jungle, vulkaan, strand, maan, mars, station }[baan.id]
  soort({ ...d, n, z, uit, op, g, half: baan.half })
  if (!g.leeg()) scene.add(g.mesh())
  return uit
}

// ——— Duinenrit: een rotsboog over de baan, en grote windturbines die zand over de weg blazen ———
function woestijn({ scene, b, baan, lijn, Bouw, toeval, textuur, doek, n, z, uit, op, g, half }) {
  const ruw = toeval(5), a = op(0.432), W = half + 118, H = 262, pt = [], st = [], r = g.met('rots')
  for (let i = 0; i <= 18; i++) { const h = i / 18 * PI, t = Math.abs(Math.cos(h)); pt.push(a.plek(Math.cos(h) * W, Math.pow(Math.sin(h), 0.8) * H - 40, (ruw() - 0.5) * 26)); st.push(50 + 44 * t * t + ruw() * 12) }
  pt.unshift(a.plek(W + 14, -150)); st.unshift(120); pt.push(a.plek(-W - 14, -150)); st.push(120)
  r.buis(pt, st, 11, 0xffffff, a.vooruit, false, ruw)
  for (const k of [1, -1]) r.stapel(...a.plek((W + 96) * k, -130), [[0, 130, 0xffffff], [90, 112, 0xffe0c8], [150, 100, 0xffffff], [250, 78, 0xffe0c8], [330, 58, 0xffffff], [370, 34, 0xffffff]], 10, k, ruw)
  // de turbines staan aan de kant waar de wind vandaan komt
  const kant = -Math.sign(baan.wind.kracht), R = 74, C = [0x6f6a66, 0x57524f, 0x8b857f]
  const [zd, zg] = doek(256, 128), kz = toeval(6); for (let i = 0; i < 150; i++) { const y = 10 + kz() * 108, l = 40 + kz() * 130, x = kz() * 256, v = zg.createLinearGradient(x, 0, x + l, 0); v.addColorStop(0, 'rgba(255,226,180,0)'); v.addColorStop(0.5, 'rgba(255,226,180,.3)'); v.addColorStop(1, 'rgba(255,226,180,0)'); zg.fillStyle = v; for (const o of [0, -256]) { zg.save(); zg.translate(o, 0); zg.fillRect(x, y, l, 2 + kz() * 9); zg.restore() } }
  const zand = textuur(zd, true), hoeken = [], uv = []
  for (const f of baan.wind.ringen) {
    const p = op(f), huis = new Bouw(b.zon), rad = new Bouw(b.zon), q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), as = AS_Z(); let h = f * 40
    ring(huis, R, 20, 18, C[0], b.neon); const staal = huis.met('metaal'); staal.buis([[0, 0, -9], [0, 0, 12]], 13, 10, C[1], [0, 1, 0])
    for (let i = 0; i < 6; i++) { const u = i / 6 * PI * 2 + 0.26; staal.balk([Math.cos(u) * (R + 9), Math.sin(u) * (R + 9), -13], [Math.cos(u) * (R + 9), Math.sin(u) * (R + 9), 13], 17, C[2]) }
    staal.blok([0, -R - 46, 0], [1, 0], 92, 40, 54, C[1], false, 0.75); staal.blok([0, -R - 130, 0], [1, 0], 120, 90, 70, C[0], false, 0.8)
    for (let i = 0; i < 10; i++) { const u = i / 10 * PI * 2, v = u + 0.2; rad.vlak([rad.punt(Math.cos(u) * 12, Math.sin(u) * 12, -4), rad.punt(Math.cos(u) * 62, Math.sin(u) * 62, -7), rad.punt(Math.cos(v) * 62, Math.sin(v) * 62, 7), rad.punt(Math.cos(v) * 12, Math.sin(v) * 12, 4)], [C[1], C[2], 0xb0a89f, C[0]], null, true) }
    rad.buis([[0, 0, -12], [0, 0, 17]], [15, 8], 10, b.neon, [0, 1, 0], true)
    q.setFromAxisAngle(AS_Y(), Math.atan2(-p.zij[0] * kant, -p.zij[1] * kant))
    for (const m of [huis.mesh(), rad.mesh()]) { m.position.set(...p.plek((half + 74) * kant, 74)); m.useQuaternion = true; m.quaternion.copy(q); scene.add(m); if (m.geometry === rad.g) uit.push(dt => { h += 0.09 * dt; q1.setFromAxisAngle(as, h); m.quaternion.multiply(q, q1) }) }
    for (const [v, h0, h1] of [[-46, 2, 30], [-20, 3, 46], [4, 2, 38], [30, 4, 50], [54, 2, 26]]) { const e = -(half + 46) * kant, c = (half + 56) * kant; hoeken.push(p.plek(c, h0 + 8, v), p.plek(e, h0, v * 2.4), p.plek(e, h1 * 0.6, v * 2.4), p.plek(c, h1 + 26, v)); uv.push([[0, 0], [1.4, 0], [1.4, 1], [0, 1]]) }
  }
  plaatje(scene, zand, hoeken, { opacity: 0.8 }, uv); let w = 0
  uit.push(dt => { w = (w + 0.016 * dt) % 1; zand.offset.x = 1 - w })
}

// ——— Poolnacht: een oud ruimteschip in het ijs, en een sprong over een kloof ———
function ijs(d) {
  const { scene, b, baan, lijn, Bouw, DINGEN, toeval, textuur, doek, n, z, g: weg, grond } = d
  splitsBord(d)
  const g = new Bouw(b.zon), wrak = g.met('schip'), sn = g.met('sneeuw'), k = toeval(8), [cx, cz] = [700, 1500], gy = grond(cx, cz), y = gy + 115, as = [0.94, 0.25, 0.23], ref = [0, 1, 0], l = Math.hypot(as[0], as[2]), zw = [as[2] / l, 0, -as[0] / l]
  const p = (t, o = 0, h = 0) => [cx + as[0] * t + zw[0] * o, y + as[1] * t + h, cz + as[2] * t + zw[2] * o]
  const romp = (stukken, o, h, m) => { wrak.buis(stukken.map(q => p(q[0], o, h)), stukken.map(q => q[1]), m, 0xffffff, ref); sn.buis(stukken.slice(1, -1).map(q => p(q[0], o, h + q[1] * 0.62)), stukken.slice(1, -1).map(q => q[1] * 0.56), m, 0xffffff, ref) }
  romp([[-360, 60], [-330, 92], [-150, 108], [-140, 96], [-40, 96], [-30, 112], [90, 106], [100, 88], [230, 80], [240, 66], [300, 64]], 0, 0, 8)
  for (const s of [1, -1]) romp([[-330, 24], [-310, 38], [-60, 40], [-50, 30], [150, 26], [170, 10]], 104 * s, -26, 6)
  for (const [o, h] of [[0, 42], [30, -20], [-30, -20]]) wrak.buis([p(290, o, h), p(400, o * 0.9, h), p(430, o * 0.7, h * 0.8)], [30, 24, 8], 5, 0xd8d0c8, ref)   // de opengescheurde neus
  wrak.buis([p(-230, 0, 80), p(-215, 0, 170)], [44, 34], 6, 0xffffff, [as[0], 0, as[2]]); romp([[-320, 20], [-300, 40], [-170, 44], [-130, 18]], 0, 186, 6)   // de brug
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) if (i % 4 !== 2) g.met('').balk(p(-120 + i * 30, 100 * s, 14), p(-102 + i * 30, 100 * s, 14), 6, i % 3 ? 0xffc766 : 0xff7a4a, true)
  for (const [t, o, s] of [[-400, 60, 0.95], [-420, -110, 0.85], [-240, -190, 0.42], [-250, 190, 0.36], [-20, 160, 0.22], [60, -150, 0.25]]) { const q = p(t, o); DINGEN.ijsberg(g, q[0], gy, q[2], s, k) }
  for (let i = 0; i < 8; i++) { const q = p(-300 + i * 60, (k() - 0.5) * 150); sn.stapel(q[0], gy - 20, q[2], [[0, 130, 0xffffff], [40 + k() * 40, 90, 0xffffff], [90 + k() * 30, 20, 0xffffff], [110, 0, 0xffffff]], 9, k() * 3, k) }   // waar hij in de sneeuw ligt
  g.alle(v => v.set(cx + (v.x - cx) * 1.55, gy + (v.y - gy) * 1.55, cz + (v.z - cz) * 1.55))   // groot: je ziet hem van ver
  scene.add(g.mesh())
  schans(d)
}

// ——— de sprong (Poolnacht en Maanbasis): brede banden van licht boven de kloof, en een glazen schans met pijlen ———
function schans({ scene, b, baan, lijn, toeval, textuur, doek, n, z, g: weg }) {
  const kleur = [16, 8, 0].map(v => b.neon >> v & 255).join(','), css = 'rgb(' + kleur + ')'
  const [bd, c] = doek(512, 64), kb = toeval(4); c.fillStyle = 'rgba(' + kleur + ',.34)'; c.fillRect(0, 0, 512, 64); c.fillStyle = css; c.fillRect(0, 0, 512, 6); c.fillRect(0, 58, 512, 6); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5
  for (let i = 0; i < 16; i++) { const x = i * 32, h = 14 + Math.floor(kb() * 3) * 14; c.strokeRect(x + 4, h, 24, 12); if (i % 3 === 0) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x, 58); c.stroke() } }
  const band = textuur(bd, true), [g0, g1] = gatVan(baan, n), hoeken = [], uv = [], S = 28
  for (let i = g0 - 5; i <= g1 + 5; i += 4) {
    const s = plekOp(lijn, z, i), R = baan.half + 40, pt = (h, v, r = R) => s.plek(Math.cos(h) * r, 26 + Math.sin(h) * r * 0.95, v)
    for (let q = 0; q < S; q++) { const a = -0.22 + q / S * (PI + 0.44), e = -0.22 + (q + 1) / S * (PI + 0.44); hoeken.push(pt(a, -13), pt(e, -13), pt(e, 13), pt(a, 13)); uv.push([[q / 4, 0], [(q + 1) / 4, 0], [(q + 1) / 4, 1], [q / 4, 1]]); if (q % 7 < 5) { hoeken.push(pt(a, 0, R + 6), pt(e, 0, R + 6), pt(e, 0, R + 11), pt(a, 0, R + 11)); uv.push([[0, 0], [1, 0], [1, 0.06], [0, 0.06]]) } }
    for (const m of [1, -1]) { weg.balk(s.plek((R + 2) * m, -34), s.plek((R + 9) * m, 40), 17, 0x3a3f4a); weg.balk(s.plek((R - 8) * m, -6), s.plek((R - 1) * m, 34), 4, b.neon, true) }
  }
  plaatje(scene, band, hoeken, { fog: false }, uv)
  // de schans: een glazen plaat met pijlen
  const [sd, q] = doek(256, 256), v = q.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(150,235,255,.95)'); v.addColorStop(0.5, 'rgba(70,170,220,.45)'); v.addColorStop(1, 'rgba(70,170,220,.15)'); q.fillStyle = v; q.fillRect(0, 0, 256, 256); q.strokeStyle = '#d8f8ff'; q.lineWidth = 6; q.strokeRect(3, 3, 250, 250)
  q.strokeStyle = css; q.lineWidth = 20; q.shadowColor = css; q.shadowBlur = 14; for (const h of [90, 140, 190]) { q.beginPath(); q.moveTo(64, h + 28); q.lineTo(128, h - 14); q.lineTo(192, h + 28); q.stroke() }
  const glas = textuur(sd), W = baan.half - 6, h2 = []; for (let i = g0 - 4; i < g0; i++) { const s = plekOp(lijn, z, i), e = plekOp(lijn, z, i + 1); h2.push(s.plek(W, 1.3), s.plek(-W, 1.3), e.plek(-W, 1.3), e.plek(W, 1.3)) }
  plaatje(scene, glas, h2, {}, [0, 1, 2, 3].map(i => [[0, i / 4], [1, i / 4], [1, (i + 1) / 4], [0, (i + 1) / 4]]))
  for (const [i, m] of [[g0, -1], [g1, 1]]) { const s = plekOp(lijn, z, i); weg.balk(s.plek(-baan.half, -1, 0), s.plek(baan.half, -1, 0), 7, b.neon, true); weg.blok(s.plek(0, -26, -m * 14), s.zij, baan.half * 2 + 20, 22, 30, 0x4a4f58) }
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
  const { b, zij, zijkanten, g, scene, camera, textuur, doek, huidVan, toeval } = d, T = g.met('tempel'), M = g.met('gras'), S = g.met('schors'), kies = toeval(19)
  splitsBord(d)
  const zz = zijkanten(zij), s = plekOp(zij, zz, Math.round(zij.length * 0.5)), binnen = zij[0][3] + 14, L = 9, voet = -90, DEUR = 86, wit = 0xffffff
  for (let i = 0; i < L; i++) {
    const h0 = voet + i * 44, W = 262 - i * 24, D = 250 - i * 22, kl = i % 2 ? 0xffe8c8 : wit
    if (h0 < DEUR) for (const k of [1, -1]) T.blok(s.plek((binnen + W) / 2 * k, h0), s.zij, W - binnen, 44, D, kl, false, 0.97)
    else T.blok(s.plek(0, h0), s.zij, W * 2, 44, D, kl, false, 0.97)
    if (i > 1) for (const k of [1, -1]) { M.blok(s.plek((W - 9) * k, h0 + 40), s.zij, 30, 9, D * 0.92, wit); for (const v of [-1, 1]) M.blok(s.plek((W * 0.5 + 20) * k, h0 + 40, (D / 2 - 7) * v), s.zij, W * 0.8, 8, 22, wit) }
  }
  const top = voet + L * 44, D = 118   // D = de voorkant van de poort
  T.blok(s.plek(0, top), s.zij, 110, 64, 76, wit); T.blok(s.plek(0, top + 64), s.zij, 136, 16, 96, wit); M.blok(s.plek(0, top + 80), s.zij, 118, 40, 80, wit, false, 0.2)
  for (const v of [-1, 1]) {
    // twee zware pilaren met een balk erover, en de lichtende poort daartussen
    for (const k of [1, -1]) {
      T.blok(s.plek((binnen + 22) * k, -60, D * v), s.zij, 46, 60 + DEUR + 24, 44, 0xffe8c8, false, 0.86)
      g.balk(s.plek((binnen + 3) * k, 0, (D + 18) * v), s.plek((binnen + 3) * k, DEUR - 10, (D + 18) * v), 7, b.neon, true)
      for (const [o, h] of [[binnen + 14, 14], [binnen + 30, 42], [binnen + 14, 70]]) { g.balk(s.plek(o * k, h, (D + 21) * v), s.plek(o * k, h + 18, (D + 20) * v), 4, b.neon, true); g.balk(s.plek(o * k, h + 18, (D + 20) * v), s.plek((o + 12) * k, h + 24, (D + 20) * v), 4, b.neon, true) }
      // wortels die over de treden hangen
      for (let q = 0; q < 3; q++) { const o = 90 + kies() * 90, h = 130 + kies() * 70; S.buis([s.plek(o * k, h, 74 * v), s.plek((o + 12) * k, h - 60, 104 * v), s.plek((o - 6) * k, 20, 124 * v), s.plek((o + 22) * k, -60, 150 * v)], [5, 9, 11, 16], 5, wit, [s.zij[0], 0, s.zij[1]]) }
    }
    T.blok(s.plek(0, DEUR + 2, (D - 4) * v), s.zij, binnen * 2 + 96, 34, 52, wit); g.balk(s.plek(-binnen, DEUR - 6, (D + 18) * v), s.plek(binnen, DEUR - 6, (D + 18) * v), 7, b.neon, true)
    g.stapel(...s.plek(0, DEUR + 4, (D + 24) * v), [[0, 0, b.neon, true], [14, 15, b.neon, true], [28, 0, b.neon, true]], 4, 0.6)
  }
  for (const v of [-70, -20, 30, 80]) for (const k of [1, -1]) g.balk(s.plek((binnen - 1) * k, 60, v - 14), s.plek((binnen - 1) * k, 60, v + 14), 5, b.neon, true)
  // het licht in de poort: dichtbij wordt het doorzichtig, zodat je de weg ziet
  const licht = [-1, 1].map(v => plaatje(scene, huidVan('poort') || textuur(gloedDoek(doek, 'rgba(255,220,110,1)')), [[-1, 0], [1, 0], [1, DEUR], [-1, DEUR]].map(([o, h]) => s.plek(o * (binnen - 2) * -v, h, (D + 12) * v)), { opacity: 0.9 }))
  const [hx, hy, hz] = s.plek(0, -30), halo = staand(scene, textuur(gloedDoek(doek, 'rgba(255,206,90,.6)')), [hx, hy, hz], 420, 260); let t = 0
  d.uit.push(dt => { t += dt; const c = camera.position, ver = Math.hypot(c.x - hx, c.z - hz), f = Math.max(0, Math.min(1, (ver - 230) / 500)); licht.forEach(m => { m.material.opacity = 0.12 + f * (0.75 + 0.08 * Math.sin(t * 0.08)) }); halo.material.opacity = f * 0.8; kijk(halo, camera) })
  // watervallen langs de tempel en op een paar plekken langs de baan
  const [wd, c] = doek(64, 256), kw = toeval(2); c.fillStyle = 'rgba(190,232,226,.55)'; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 60; i++) { const x = kw() * 64, h = 30 + kw() * 120, y = kw() * 256; c.fillStyle = 'rgba(255,255,255,' + (0.25 + kw() * 0.6) + ')'; for (const o of [0, -256]) c.fillRect(x, y + o, 1 + kw() * 4, h) }
  const water = textuur(wd, true), h4 = [], uv = [], val = (q, o, h1, h0, v, b2) => { h4.push(q.plek(o - b2, h0, v), q.plek(o + b2, h0, v), q.plek(o + b2, h1, v), q.plek(o - b2, h1, v)); uv.push([[0, 0], [b2 / 14, 0], [b2 / 14, (h1 - h0) / 110], [0, (h1 - h0) / 110]]) }
  for (const v of [-1, 1]) for (const k of [1, -1]) { val(s, 158 * k, 130, -70, 122 * v, 13); val(s, 205 * k, 42, -80, 130 * v, 9) }
  for (const f of [0.1, 0.22, 0.34, 0.6, 0.72, 0.9]) {   // een rotswand met een waterval, naast de baan
    const q = d.op(f), k = kies() < 0.5 ? 1 : -1, o = (d.half + 190) * k, w = q.plek(o, 0); if (d.vrij && !d.vrij(w[0], w[2], 120)) continue
    T.stapel(w[0], w[1] - 120, w[2], [[0, 130, 0xd8e0c8], [120, 118, 0xd8e0c8], [250, 104, 0xd8e0c8], [270, 80, 0xd8e0c8]], 9, f * 9, kies); M.stapel(w[0], w[1] + 144, w[2], [[0, 112, wit], [16, 104, wit], [40, 40, wit], [46, 0, wit]], 9, f * 9, kies); val({ plek: (a, h, v) => q.plek(o - 122 * k, h, a) }, 0, 150, -60, 0, 24)
  }
  plaatje(scene, water, h4, {}, uv); d.uit.push(dt => { water.offset.y = (water.offset.y + 0.012 * dt) % 1 })
}

// ——— Vuurkrater: lavafonteinen. De ring vliegt in brand als hij gaat spuiten; vlieg je er dan door, dan krijg je een duw ———
function vulkaan({ scene, camera, b, baan, Bouw, toeval, textuur, doek, huidVan, uit, op, g, half }) {
  const kies = toeval(15), vuur = huidVan('fontein') || textuur(gloedDoek(doek, 'rgba(255,130,30,1)')), vlam = huidVan('vuurring'), gloed = textuur(gloedDoek(doek, 'rgba(255,110,20,.8)')), rots = g.met('basalt')
  baan.geisers.forEach((f, i) => {
    const s = op(f), m = new Bouw(b.zon); ring(m, half + 24, 9, 24, 0x5a5c66, 0xffffff)
    const r = m.mesh(), R = half + 24, Z = R / 0.85; zetRing(r, s, 18); scene.add(r)
    const brand = vlam && plaatje(scene, vlam, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => s.plek(x * Z, 18 + y * Z)), GLOED())
    const stralen = [1, -1].map(k => {
      const p = s.plek((half + 76) * k, -34); rots.stapel(p[0], p[1] - 90, p[2], [[0, 90, 0xffffff], [70, 62, 0xffffff], [104, 34, 0xffffff]], 10, k, kies); g.stapel(p[0], p[1] + 8, p[2], [[0, 30, 0xff6a1a, true], [8, 26, 0xffc23c, true]], 10)
      for (let q = 0; q < 3; q++) { const w = s.plek((half + 120 + kies() * 60) * k, -60, (q - 1) * 90 + kies() * 30), h = 110 + kies() * 130; rots.buis([w, [w[0] + 14, w[1] + h * 0.6, w[2]], [w[0] + 44, w[1] + h, w[2] + 12]], [44, 30, 2], 6, 0xffffff, [0, 0, 1], false, kies) }
      return [staand(scene, vuur, p, 130, 270), staand(scene, gloed, [p[0], p[1] - 60, p[2]], 300, 260)]
    })
    let h = 0.02
    uit.push(dt => {
      const fase = spuitFase(KLOK.t, i), aan = spuit(KLOK.t, i), straks = !aan && fase > SPUIT_DUUR - 2.3
      h += ((aan ? 1 + 0.07 * Math.sin(KLOK.t * 0.6 + i) : straks ? 0.24 : 0.1) - h) * Math.min(1, 0.16 * dt)
      stralen.forEach(([x, y], q) => { x.scale.set((0.55 + 0.45 * h) * (Math.floor(KLOK.t / 9) % 2 ^ q ? 1 : -1), h, 1); kijk(x, camera); y.material.opacity = 0.25 + 0.6 * h; kijk(y, camera) })
      if (brand) { brand.visible = aan || straks; brand.material.opacity = aan ? 0.9 + 0.1 * Math.sin(KLOK.t * 0.5) : 0.35 + 0.25 * Math.sin(KLOK.t * 0.25) }
      r.material.color.setHex(aan ? 0xff8a2a : straks ? 0xffb04a : 0x9adfee); r.children.forEach(c => c.material.color.setHex(aan ? 0xff8a2a : straks ? 0xffd23c : 0x5fe8ff))
    })
  })
  // de grote vulkaan spuit, met af en toe een bliksem in de rook
  const pluim = [[0, 1700, 0, 1000, 1500], [-1900, 1330, 3950, 700, 1000], [3300, 1380, -3500, 700, 1000]].map(([x, y, w, br, h]) => staand(scene, vuur, [x, y, w], br, h)), krans = staand(scene, gloed, [0, 1250, 0], 1900, 1700, { opacity: 0.7 })
  const flits = new Bouw(b.zon); for (let q = 0; q < 3; q++) { let p = [(q - 1) * 200, 2900 + q * 60, 60]; for (let k = 0; k < 8; k++) { const v = [p[0] + (kies() - 0.5) * 220, p[1] - 90 - kies() * 50, p[2] + (kies() - 0.5) * 120]; flits.balk(p, v, 12 - k, 0xffd8c8, true); p = v } }
  const bl = flits.mesh({ fog: false, transparent: true }); scene.add(bl); let t = 0
  uit.push(dt => { t += dt; pluim.forEach((m, i) => { m.scale.y = 1 + 0.09 * Math.sin(t * 0.07 + i * 2); kijk(m, camera) }); kijk(krans, camera); const f = t % 420; bl.visible = f < 26; bl.material.opacity = Math.max(0, 1 - f / 26) })
}

// ——— Koraalbaai: een ruimtelift in zee, en de weg duikt in een glazen tunnel door het koraal ———
function strand({ scene, camera, b, baan, lijn, Bouw, toeval, huidVan, textuur, doek, n, z, uit, g, grond, half }) {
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
    // zware bogen met een donkere sleuf en een lampje, en balken in de lengte
    if ((i - i0) % 5 === 0 || i === i1) { const dik = i === i0 || i === i1 ? 17 : 13; for (let q = 0; q < 10; q++) { g.balk(boog(i, q, 4), boog(i, q + 1, 4), dik, 0xdfe5e8); g.balk(boog(i, q, 4 - dik * 0.42), boog(i, q + 1, 4 - dik * 0.42), dik * 0.4, q === 3 || q === 6 ? 0x38c8ff : 0x4a545c, true) } for (const q of [3, 7]) { const p = boog(i, q, 3); g.stapel(p[0], p[1] - dik * 0.7, p[2], [[0, dik * 0.9, 0xc4ccd0], [dik * 1.4, dik * 0.9, 0xc4ccd0]], 6) } }
    if (i < i1) for (const q of [3, 7]) g.balk(boog(i, q, 2), boog(i + 1, q, 2), 8, 0xaab4ba)
  }
  scene.add(glas.mesh({ transparent: true, opacity: 0.13, depthWrite: false }))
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
  const zee = huidVan('onderwater'), h4 = [], uv = []; let lang = 0
  const muur = (p, q) => {
    if (!zee) return g.vlak([g.punt(p[0], 130, p[2]), g.punt(q[0], 130, q[2]), g.punt(q[0], ZEE - 1, q[2]), g.punt(p[0], ZEE - 1, p[2])], blauw, null, true)
    const u0 = lang / 700; lang += Math.hypot(q[0] - p[0], q[2] - p[2]); const u1 = lang / 700
    h4.push([p[0], 110, p[2]], [q[0], 110, q[2]], [q[0], ZEE - 1, q[2]], [p[0], ZEE - 1, p[2]]); uv.push([[u0, 0.02], [u1, 0.02], [u1, 0.98], [u0, 0.98]])
  }
  for (const k of [1, -1]) { lang = 0; for (let i = a0; i < a1; i += 2) muur(plekOp(lijn, z, i).plek(ver * k, 0), plekOp(lijn, z, Math.min(a1, i + 2)).plek(ver * k, 0)); for (const i of [a0, a1]) muur(plekOp(lijn, z, i).plek((W + 2) * k, 0), plekOp(lijn, z, i).plek(ver * k, 0)) }
  if (zee) plaatje(scene, zee, h4, { transparent: false, depthWrite: true, fog: false }, uv)
  // zonnestralen door het water, en koraalriffen
  const [sd, c] = doek(64, 64), v = c.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, 'rgb(120,190,200)'); v.addColorStop(1, '#000'); c.fillStyle = v; c.fillRect(0, 0, 64, 64); const w2 = c.createLinearGradient(0, 0, 64, 0); w2.addColorStop(0, '#000'); w2.addColorStop(0.5, 'rgba(0,0,0,0)'); w2.addColorStop(1, '#000'); c.fillStyle = w2; c.fillRect(0, 0, 64, 64)
  const h5 = []; for (let i = a0 + 3; i < a1 - 3; i += 3) for (const k of [1, -1]) { const s = plekOp(lijn, z, i), o = (W + 50 + kies() * 130) * k, p = s.plek(o, 0), q = s.plek(o, 0, 26 + kies() * 20); h5.push([p[0] - 50, 170, p[2]], [q[0] - 50, 170, q[2]], [q[0], ZEE - 2, q[2]], [p[0], ZEE - 2, p[2]]) }
  plaatje(scene, textuur(sd), h5, { ...GLOED(), opacity: 0.5 })
  const rif = g.met('koraal'); for (let q = 0; q < 46; q++) { const i = a0 + 2 + Math.floor(kies() * (a1 - a0 - 4)), o = (W + 40 + kies() * 230) * (q % 2 ? 1 : -1), p = plekOp(lijn, z, i).plek(o, 0), y = grond(p[0], p[2]) - 12, s = 0.6 + kies(); rif.stapel(p[0], y, p[2], [[0, 34 * s, 0xffffff], [22 * s, 30 * s, 0xffffff], [44 * s, 38 * s, 0xffffff], [54 * s, 20 * s, 0xffffff], [58 * s, 0, 0xffffff]], 9, kies() * 3, kies) }
  const KL = [0xff5f8a, 0xff9a3c, 0xb56cff, 0x38d8c0, 0xffd23c, 0xff4fb0]
  for (let q = 0; q < 90; q++) {
    const i = a0 + 2 + Math.floor(kies() * (a1 - a0 - 4)), o = (W + 26 + Math.pow(kies(), 1.6) * 250) * (kies() < 0.5 ? 1 : -1), p = plekOp(lijn, z, i).plek(o, 0, kies() * 30), y = grond(p[0], p[2]) - 3, s = 0.5 + kies() * 0.8, kl = KL[Math.floor(kies() * 6)]
    if (kies() < 0.55) for (let r = 0; r < 6; r++) { const h = r * 1.05 + kies(), l = (7 + kies() * 12) * s, u = (14 + kies() * 12) * s, e = [p[0] + Math.cos(h) * l * 0.6, y + u, p[2] + Math.sin(h) * l * 0.6]; g.balk([p[0], y, p[2]], e, 3.6 * s, kl); for (const w of [-0.5, 0.5]) g.balk(e, [e[0] + Math.cos(h + w) * l * 0.6, y + u * 1.9, e[2] + Math.sin(h + w) * l * 0.6], 2.4 * s, kl) }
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
  const [a, e] = TUNNEL, R = lijn[0][3] + 32, H = 34, cy = 0x38e8ff, ma = 0xff3fd1, st = 0x2a2440, S = g.met('stadmetaal'), dak = g.met('stadsdak')
  const om = (i, h, r = R) => plekOp(lijn, z, i).plek(Math.cos(h) * r, H + Math.sin(h) * r)
  // zware donkere ringen met een brede band licht, balken in de lengte en glas ertussen
  const [ld, lc] = [document.createElement('canvas')].map(q => { q.width = 256; q.height = 32; return [q, q.getContext('2d')] })[0], kl = [[0, '#ff6ae0'], [0.3, '#c88cff'], [0.5, '#9fe8ff'], [0.72, '#d08cff'], [1, '#ff6ae0']], lv = lc.createLinearGradient(0, 0, 256, 0); for (const [q, w] of kl) lv.addColorStop(q, w)
  lc.fillStyle = lv; lc.fillRect(0, 0, 256, 32); lc.fillStyle = 'rgba(255,255,255,.55)'; lc.fillRect(0, 12, 256, 8); lc.fillStyle = 'rgba(30,20,50,.5)'; lc.fillRect(0, 0, 256, 3); lc.fillRect(0, 29, 256, 3)
  const lt = new THREE.Texture(ld); lt.wrapS = THREE.RepeatWrapping; lt.needsUpdate = true
  const N = 16, om2 = (i, h, r, v) => plekOp(lijn, z, i).plek(Math.cos(h) * r, H + Math.sin(h) * r, v), hk = [], uv = [], glas = []
  for (let i = a; i <= e; i += 4) {
    for (let q = 0; q < N; q++) {
      const h = q / N * PI * 2, h2 = (q + 1) / N * PI * 2
      S.balk(om2(i, h, R + 6, -7), om2(i, h2, R + 6, -7), 13, st); S.balk(om2(i, h, R + 6, 7), om2(i, h2, R + 6, 7), 13, 0x3b3354)
      hk.push(om2(i, h, R - 1, -10), om2(i, h2, R - 1, -10), om2(i, h2, R - 1, 10), om2(i, h, R - 1, 10)); uv.push([[q / 5, 0], [(q + 1) / 5, 0], [(q + 1) / 5, 1], [q / 5, 1]])
      if (i < e) glas.push(om2(i, h, R), om2(i, h2, R), om2(i + 4, h2, R), om2(i + 4, h, R))
    }
    for (let q = 0; q < 8; q++) { const h = (q + 0.5) / 8 * PI * 2; S.balk(om2(i, h, R - 5, 0), om2(i, h, R + 13, 0), 24, 0x4a4164); g.balk(om2(i, h, R - 9, -7), om2(i, h, R - 9, 7), 3, ma, true) }
  }
  for (let i = a; i < e; i++) for (let q = 0; q < 8; q++) { const h = (q + 0.5) / 8 * PI * 2; S.balk(om(i, h, R + 3), om(i + 1, h, R + 3), 8, st); if (i % 2) g.balk(om2(i, h, R - 2, 6), om2(i, h, R - 2, 26), 2.6, q % 2 ? ma : 0xffb0f0, true) }
  plaatje(scene, lt, hk, { transparent: false, depthWrite: true, fog: false }, uv)
  plaatje(scene, null, glas, { color: 0x9a7cff, opacity: 0.09, fog: false })
  // de gedraaide toren: glad, met ramen en twee brede linten van licht
  const raam = k => { const t = hexGL.track.lib.get('textures', 'track.cityscape.scrapers' + k + '.diffuse'), i = t && t.image; if (!i) return null; const q = document.createElement('canvas'); q.width = q.height = 512; q.getContext('2d').drawImage(i, 0, 0, 512, 512); const u = new THREE.Texture(q); u.wrapS = u.wrapT = THREE.RepeatWrapping; u.needsUpdate = true; return u }
  const ramen = [raam(1), raam(2)], [tx, tz] = TOREN, V = 46, K = 24, HV = 36, tp = [], tuv = [], lp = [], luv = []
  const wand = (i, q, uitw = 0) => { const h = q / K * PI * 2 + i * 0.095, f = i / V, r = (176 - 92 * f) * (1 + 0.1 * Math.cos(q / K * PI * 4)) + uitw; return [tx + Math.cos(h) * r, TOREN[2] - 300 + i * HV, tz + Math.sin(h) * r] }
  for (let i = 0; i < V; i++) for (let q = 0; q < K; q++) {
    const lint = q % 12 < 3, h = [wand(i, q, lint ? 7 : 0), wand(i, q + 1, lint ? 7 : 0), wand(i + 1, q + 1, lint ? 7 : 0), wand(i + 1, q, lint ? 7 : 0)]
    if (lint) { lp.push(...h); luv.push([[q % 12 / 3, 0], [(q % 12 + 1) / 3, 0], [(q % 12 + 1) / 3, 1], [q % 12 / 3, 1]]) } else { tp.push(...h); tuv.push([[q / 6, i / 7], [(q + 1) / 6, i / 7], [(q + 1) / 6, (i + 1) / 7], [q / 6, (i + 1) / 7]]) }
  }
  const [rd, rc] = [document.createElement('canvas')].map(q => { q.width = 128; q.height = 32; return [q, q.getContext('2d')] })[0]; rc.fillStyle = '#2a1440'; rc.fillRect(0, 0, 128, 32); for (let q = 0; q < 8; q++) { rc.fillStyle = ['#ff5fe0', '#ff8cf0', '#c86aff', '#ff5fe0'][q % 4]; rc.fillRect(q * 16 + 2, 4, 12, 9); rc.fillRect(q * 16 + 2, 18, 12, 9) }
  const rt = new THREE.Texture(rd); rt.needsUpdate = true
  plaatje(scene, ramen[0], tp, { transparent: false, depthWrite: true, fog: false, color: 0xb8a8e8 }, tuv); plaatje(scene, rt, lp, { transparent: false, depthWrite: true, fog: false }, luv)
  g.stapel(tx, TOREN[2] - 300 + V * HV, tz, [[0, 84, 0x3a2c66], [30, 60, 0x3a2c66], [50, 26, 0x55488a], [130, 14, 0x55488a], [140, 5, ma, true], [420, 0, ma, true]], 10)
  // de stad eromheen: torens met verlichte ramen, tot in de diepte
  let s0 = 4242; const kies = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0; return s0 / 4294967296 }
  const lagen = [[], []], luvs = [[], []], staat = (hexGL.track.gebouwen || []).map(q => [(q[0] + q[1]) / 2, (q[2] + q[3]) / 2, Math.hypot(q[1] - q[0], q[3] - q[2]) / 2]).concat([[tx, tz, 230]]); let geteld = 0
  const dozen = hexGL.track.gebouwen || [], vormen = baanVan('stad').vormen, vrij = (x, y, r) => Math.hypot(x - tx, y - tz) > 230 + r && !dozen.some(q => Math.hypot(Math.max(q[0] - x, 0, x - q[1]), Math.max(q[2] - y, 0, y - q[3])) < r)
  const borden = huidVan('reclame') ? kiesPlekken({ lijn, half: lijn[0][3], vormen, ...RECLAME.stad, vrij }) : [], holo = huidVan('holo') ? holoPlekken({ id: 'stad', lijn, half: lijn[0][3], vormen, borden, vrij }) : []
  staat.push(...borden.concat(holo).map(p => [p.x, p.z, 100]))
  for (let i = 0; i < 900 && geteld < 120; i++) {
    const h = kies() * PI * 2, w = kies(), ver = i % 3 ? 2700 + w * 2600 : w * 2600, x = Math.cos(h) * ver, y = Math.sin(h) * ver, br = 90 + kies() * 130, di = 90 + kies() * 130, rad = Math.hypot(br, di) / 2 * 1.42
    if (lijn.some(p => Math.hypot(p[0] - x, p[2] - y) < p[3] + 60 + rad) || staat.some(p => Math.hypot(p[0] - x, p[1] - y) < p[2] + rad + 30)) continue
    staat.push([x, y, rad]); geteld++
    const top = (i % 3 ? 500 + kies() * 1100 : 100 + kies() * 700), voet = -900, k = i % 2, H4 = [[-br, -di], [br, -di], [br, di], [-br, di]].map(([o, v]) => [x + o / 2, y + v / 2])
    for (let q = 0; q < 4; q++) { const p = H4[q], v = H4[(q + 1) % 4], l = q % 2 ? di : br, u0 = Math.floor(kies() * 4) / 4; lagen[k].push([p[0], voet, p[1]], [v[0], voet, v[1]], [v[0], top, v[1]], [p[0], top, p[1]]); luvs[k].push([[u0, 0], [u0 + l / 330, 0], [u0 + l / 330, (top - voet) / 330], [u0, (top - voet) / 330]]) }
    dak.blok([x, top, y], [1, 0], br, 5, di, 0x2a2244); S.blok([x + br * 0.15, top + 5, y], [1, 0], br * 0.5, 24, di * 0.5, 0x352b55); if (i % 2) { g.balk([x, top, y], [x, top + 130, y], 4, 0x4a4164); g.blok([x, top + 128, y], [1, 0], 9, 9, 9, 0xff3a4a, true) }
    if (i % 4 === 0) { const c = [ma, cy, 0xffa03c][i % 3]; g.blok([H4[0][0], top - 260, (H4[0][1] + H4[3][1]) / 2], [1, 0], 6, 170, 34, c, true); g.balk([H4[0][0], top + 3, H4[0][1]], [H4[1][0], top + 3, H4[1][1]], 5, c, true) }
  }
  const gevel = huidVan('gebouw')   // de helft van de torens krijgt de gevel van Marcels vel met texturen, de rest zijn eerdere torens
  lagen.forEach((h, k) => plaatje(scene, k && gevel || ramen[k], h, { transparent: false, depthWrite: true, fog: false, color: k && gevel ? 0xffffff : 0xa890d8 }, luvs[k]))
  // reclameborden (29 dec 2026): alleen in Neon nacht (Klassiek heeft de plaatjes niet)
  const reclame = huidVan('reclame')
  if (reclame) hexGL.track.reclame = bouwBorden({ scene, id: 'stad', lijn, half: lijn[0][3], Bouw: BouwStad, zon: [0.3, 0.8, 0.4], map: reclame, mist: false, plekken: borden })
  hexGL.track.holo = null
  if (huidVan('holo')) {   // hologrammen (29 dec 2026), ook alleen in Neon nacht
    const h = bouwHolo({ scene, camera: hexGL.components.cameraChase.camera, id: 'stad', lijn, half: lijn[0][3], Bouw: BouwStad, zon: [0.3, 0.8, 0.4], map: huidVan('holo'), mist: false, plekken: holo }), eerst = hexGL.track.beweeg
    hexGL.track.holo = h.lijst; hexGL.track.beweeg = dt => { if (eerst) eerst(dt); h.beweeg(dt) }
  }
  const mesh = g.mesh({ fog: false }); scene.add(mesh); mesh.children.forEach(m => { m.material.fog = false })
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

// ——— de ruimte (29 dec 2026) ———
// de aarde: een plaatje heel ver weg, dat met je meegaat (zo komt hij nooit dichterbij)
function aarde(d, richting, maat) {
  const map = d.huidVan('aarde'); if (!map) return
  const D = 9000, l = Math.hypot(...richting), r = richting.map(v => v / l), m = plaatje(d.scene, map, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * maat * D, y * maat * D, 0]), { fog: false }), gl = plaatje(d.scene, d.textuur(gloedDoek(d.doek, 'rgba(70,140,255,.55)')), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * maat * D * 1.55, y * maat * D * 1.55, -20]), GLOED())
  for (const q of [gl, m]) q.frustumCulled = false
  d.uit.push(() => { const c = d.camera.position; for (const q of [gl, m]) { q.position.set(c.x + r[0] * D, c.y + r[1] * D, c.z + r[2] * D); q.rotation.y = Math.atan2(-r[0], -r[2]) } })
}
// een ruimtestation dat langzaam voorbij draait
function satelliet(d, midden, straal, snel, maat) {
  const g = new d.Bouw(d.b.zon), D = g.met('dok'), wit = 0xe4e7ea
  D.buis([[0, 0, -70], [0, 0, 70]], 13, 10, 0xffffff, [0, 1, 0]); g.balk([-95, 0, 0], [95, 0, 0], 7, wit); g.balk([0, -62, 20], [0, 62, 20], 7, wit); D.buis([[0, 34, 20], [0, 62, 20]], 14, 8, 0xffffff, [0, 0, 1]); D.buis([[0, -62, 20], [0, -34, 20]], 12, 8, 0xffffff, [0, 0, 1])
  for (const x of [-86, -56, 56, 86]) for (const k of [1, -1]) g.vlak([[x - 12, 6 * k, 0], [x + 12, 6 * k, 0], [x + 12, 62 * k, 0], [x - 12, 62 * k, 0]].map(p => g.punt(...p)), [0x26407a, 0x3a62b0, 0x6c94dc, 0x3a62b0], null, true)
  for (const p of [[0, 0, 72], [-95, 0, 0], [95, 0, 0]]) g.stapel(...p, [[-3, 4, 0xff4a4a, true], [3, 4, 0xff4a4a, true]], 5)
  const m = g.mesh({ fog: false }); m.scale.set(maat, maat, maat); d.scene.add(m); let t = midden[3] || 0
  d.uit.push(dt => { t += snel * dt; m.position.set(midden[0] + Math.cos(t) * straal, midden[1] + 60 * Math.sin(t * 1.7), midden[2] + Math.sin(t) * straal); m.rotation.y = -t; m.rotation.z += 0.0011 * dt })
}
function maan(d) {
  schans(d); aarde(d, [0.28, 0.3, 1], 0.24)
  satelliet(d, [0, 1500, 0, 1], 2900, 0.00022, 2.2); satelliet(d, [300, 1250, 0, 3.4], 2300, -0.0003, 1.6)
}

// ——— Marskloof: de zijweg gaat dwars door een stad onder glas ———
function mars(d) {
  const { scene, b, zij, zijkanten, g, Bouw, toeval, textuur, doek, uit } = d, kies = toeval(27), D = g.met('dok')
  splitsBord(d)
  const zz = zijkanten(zij), s = plekOp(zij, zz, zij.length >> 1), R = 340, half = zij[0][3], G = new Bouw(b.zon), N = 24, L = 9, y0 = -40
  const pt = (i, q) => { const a = i / L * 1.52, h = (q + (i % 2) / 2) / N * PI * 2; return s.plek(Math.sin(h) * Math.cos(a) * R, y0 + Math.sin(a) * R * 0.8, Math.cos(h) * Math.cos(a) * R) }
  const poort = p => { const [cx, , cz] = s.plek(0, 0), x = p[0] - cx, z = p[2] - cz; return Math.abs(x * s.zij[0] + z * s.zij[1]) < half + 26 && p[1] < s.plek(0, 92)[1] }
  for (let i = 0; i < L; i++) for (let q = 0; q < N; q++) {
    const a = [pt(i, q), pt(i, q + 1), pt(i + 1, q + 1), pt(i + 1, q)]; if (a.filter(poort).length > 1) continue
    G.vlak(a.map(p => G.punt(...p)), (i * 5 + q) % 4 ? 0xbfe0e4 : 0xffffff, null, true); g.balk(a[0], a[3], 4.5, 0xe8eef0, true); g.balk(a[i % 2 ? 0 : 1], a[i % 2 ? 2 : 3], 4.5, 0xe8eef0, true); g.balk(a[0], a[1], 4, 0xc8d4d8, true)
  }
  scene.add(G.mesh({ transparent: true, opacity: 0.2, depthWrite: false }))
  // de rand van de koepel, en de poorten waar je in en uit gaat
  for (let q = 0; q < 36; q++) { const h = q / 36 * PI * 2, h2 = (q + 1) / 36 * PI * 2, p = (u, r, y) => s.plek(Math.sin(u) * r, y, Math.cos(u) * r); if (Math.abs(Math.sin((h + h2) / 2)) * R < half + 34) continue; D.vlak([p(h, R + 26, -150), p(h2, R + 26, -150), p(h2, R + 8, y0 + 14), p(h, R + 8, y0 + 14)].map(v => D.punt(...v)), 0xffe8dc, s.plek(0, -60)); D.vlak([p(h, R + 8, y0 + 14), p(h2, R + 8, y0 + 14), p(h2, R - 14, y0 + 14), p(h, R - 14, y0 + 14)].map(v => D.punt(...v)), 0xffffff); g.balk(p(h, R + 13, y0 + 6), p(h2, R + 13, y0 + 6), 6, b.neon, true) }
  for (const v of [-1, 1]) for (const [r, dik, kl, li] of [[half + 34, 26, 0x6a625e, false], [half + 20, 6, b.neon, true]]) for (let q = 0; q < 14; q++) { const p = i => { const h = -0.25 + i / 14 * (PI + 0.5); return s.plek(Math.cos(h) * r, Math.sin(h) * r * 0.86, (R - 4) * v) }; g.balk(p(q), p(q + 1), dik, kl, li) }
  // de vloer van de stad, en de torens aan weerszijden van de weg
  for (let q = 0; q < 24; q++) { const p = (h, r) => s.plek(Math.sin(h) * r, y0 - 6, Math.cos(h) * r); g.vlak([p(q / 12 * PI, R - 6), p((q + 1) / 12 * PI, R - 6), s.plek(0, y0 - 6)].map(v => g.punt(...v)), q % 2 ? 0x5f7a52 : 0x6d8a5c) }
  for (let q = 0; q < 34; q++) {
    const o = (half + 44 + kies() * 210) * (q % 2 ? 1 : -1), v = (kies() - 0.5) * 520, r = Math.hypot(o, v); if (r > R - 46) continue
    const br = 24 + kies() * 24, h = (Math.sqrt(R * R - r * r) * 0.8 - 34) * (0.45 + kies() * 0.5), kl = [0xb9c4c8, 0x93a4ac, 0xd8dedf][q % 3]
    g.blok(s.plek(o, y0 - 6, v), s.zij, br, h, br, kl, false, 0.86); for (let u = 0.15; u < 0.9; u += 0.17) g.blok(s.plek(o, y0 - 6 + h * u, v), s.zij, br * (1.01 - 0.13 * u), 5, br * (1.01 - 0.13 * u), q % 4 ? 0xffd9a0 : 0x8fe8ff, true)
  }
  // de ruimtelift aan de horizon
  const [tx, tz] = [2900, -2900], T = new Bouw(b.zon), wit = 0xe6cdb8; T.stapel(tx, 300, tz, [[0, 60, wit], [500, 26, wit], [1500, 20, wit], [7000, 8, wit]], 8); for (let i = 0; i < 4; i++) { const h = i * PI / 2 + 0.5; T.buis([[tx + Math.cos(h) * 260, 300, tz + Math.sin(h) * 260], [tx + Math.cos(h) * 110, 560, tz + Math.sin(h) * 110], [tx + Math.cos(h) * 34, 1000, tz + Math.sin(h) * 34]], [20, 16, 9], 6, wit, [-Math.sin(h), 0, Math.cos(h)]) }
  for (const [h, r] of [[1100, 90], [2100, 120], [3300, 80]]) T.stapel(tx, 300 + h, tz, [[0, r * 0.5, wit], [16, r, wit], [30, r, b.neon, true], [44, r * 0.5, wit]], 12); scene.add(T.mesh())
  // stofhozen die over de vlakte trekken
  const [sd, c] = doek(128, 128), ks = toeval(9), v = c.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(240,180,130,0)'); v.addColorStop(0.4, 'rgba(240,180,130,.5)'); v.addColorStop(1, 'rgba(225,150,100,.75)'); c.fillStyle = v; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(255,215,170,' + ks() * 0.35 + ')'; const y = ks() * 128, x = ks() * 128, l = 20 + ks() * 60; for (const o of [0, -128]) c.fillRect(x + o, y, l, 2 + ks() * 5) }
  const stof = textuur(sd, true); for (const [x, z, r0, sn] of [[-200, -100, 500, 0.0011], [1500, 1300, 420, -0.0013], [-1700, -1200, 360, 0.0015]]) {
    const h = [], uv = []; for (let i = 0; i < 6; i++) for (let q = 0; q < 10; q++) { const p = (k, e) => { const u = k / 6, r = 16 + 95 * Math.pow(u, 1.5), w = e / 10 * PI * 2; return [Math.cos(w) * r + 26 * Math.sin(u * 4), u * 520, Math.sin(w) * r] }; h.push(p(i, q), p(i, q + 1), p(i + 1, q + 1), p(i + 1, q)); uv.push([[q / 5, i / 6], [(q + 1) / 5, i / 6], [(q + 1) / 5, (i + 1) / 6], [q / 5, (i + 1) / 6]].map(([a, e]) => [a, e])) }
    const m = plaatje(scene, stof, h, { opacity: 0.55 }, uv); let t = r0; uit.push(dt => { t += sn * dt; const a = x + Math.cos(t) * r0, e = z + Math.sin(t) * r0; m.position.set(a, d.grond(a, e) - 20, e); m.rotation.y += 0.06 * dt })
  }
}

// ——— Ruimtedok: de hele baan ligt binnen in een ruimteschip. De romp loopt met de weg mee: wanden met tribunes, hangars en
// ramen, een plafond met lampen, en grote ringen die je een duw geven ———
function station(d) {
  const { scene, b, baan, lijn, Bouw, toeval, textuur, doek, huidVan, n, z, uit, half } = d, g = d.g, wand = g.met('dok'), dak = g.met('plafond'), kies = toeval(33)
  aarde(d, [0.75, 0.1, -0.65], 0.62)
  const P = (i, k, o, h, v = 0) => plekOp(lijn, z, i).plek(o * k, h - (lijn[(i % n + n) % n][4] || 0) * o * k, v)   // de romp helt niet mee met de bochten
  const VLOER = -130, blok = i => Math.floor(i / 10), aantal = Math.floor(n / 10), soort = i => blok(i) >= aantal ? 0 : blok(i) % 4   // elk blok van 10 punten: 0 en 2 = tribune met raam, 1 = hangar, 3 = scherm
  const glasH = [], volk = [], volkUv = [], scherm = [], schermUv = []
  for (const k of [1, -1]) for (let i = 0; i < n; i += 2) {
    const j = i + 2 > n ? n : i + 2, s = (soort(i) + (k < 0 ? 1 : 0)) % 4, w = i % 10, rand = w === 0 || w === 8, vl = (B, o0, h0, o1, h1, kl, licht) => B.vlak([P(i, k, o0, h0), P(j, k, o0, h0), P(j, k, o1, h1), P(i, k, o1, h1)].map(p => B.punt(...p)), kl, P(i, k, 0, 80), licht)
    vl(wand, 0, VLOER, 190, VLOER, 0x9098a0); vl(wand, 190, VLOER, 214, -40, 0xffffff)
    if (s === 1 && !rand) {   // een hangar: een verlichte ruimte in de wand
      vl(wand, 214, -40, 330, -40, 0xffffff); vl(wand, 330, -40, 330, 74, 0xb0d8f0); vl(wand, 330, 74, 246, 74, 0xffffff); vl(g, 326, 40, 326, 52, 0x8fe8ff, true); vl(g, 300, 73, 280, 73, 0xffe0a0, true)
    } else vl(wand, 214, -40, 246, 74, 0xffffff)
    if (s % 2 === 0) {   // de tribune
      vl(wand, 246, 74, 238, 92, 0xffffff); vl(g, 237, 88, 237, 92, 0xffc23c, true); const h = [P(i, k, 240, 92), P(j, k, 240, 92), P(j, k, 304, 138), P(i, k, 304, 138)]; volk.push(...h); volkUv.push([[i / 3, 0], [j / 3, 0], [j / 3, 0.75], [i / 3, 0.75]]); vl(wand, 304, 138, 304, 164, 0xffffff); vl(g, 296, 166, 270, 172, 0xfff0d0, true); vl(wand, 304, 164, 262, 176, 0xffffff)
    } else { vl(wand, 246, 74, 268, 120, 0xffffff); vl(wand, 268, 120, 262, 176, 0xffffff) }
    if (!rand && s !== 3) glasH.push(P(i, k, 262, 176), P(j, k, 262, 176), P(j, k, 196, 296), P(i, k, 196, 296))   // een raam naar de ruimte
    else vl(wand, 262, 176, 196, 296, 0xffffff)
    if (s === 3 && w >= 2 && w <= 6) { scherm.push(P(i, k, 250, 184), P(j, k, 250, 184), P(j, k, 196, 282), P(i, k, 196, 282)); const u = [(w - 2) / 6, w / 6]; schermUv.push(k > 0 ? [[u[1], 0], [u[0], 0], [u[0], 1], [u[1], 1]].map(([a, e]) => [1 - a, e]) : [[u[0], 0], [u[1], 0], [u[1], 1], [u[0], 1]]) }
    vl(dak, 196, 296, 90, 326, 0xffffff); vl(dak, 90, 326, 0, 326, 0xffffff); if (w < 8) vl(g, 132, 312, 108, 319, 0xe8f6ff, true); if (w === 4 && k > 0) g.balk(P(i, 1, 90, 322), P(i, 1, -90, 322), 10, 0x4a4f57)
    if (rand && w === 0) {   // een zwaar spant
      const vorm = [[186, VLOER], [208, -40], [238, 74], [294, 138], [252, 176], [186, 290], [88, 318], [0, 318]]
      for (let q = 0; q < vorm.length - 1; q++) g.balk(P(i, k, ...vorm[q]), P(i, k, ...vorm[q + 1]), 26, q % 2 ? 0x565c64 : 0x666c74); for (const q of [1, 4]) g.balk(P(i, k, vorm[q][0] - 15, vorm[q][1] + 12), P(i, k, vorm[q + 1][0] - 15, vorm[q + 1][1] - 14), 4, q === 1 ? 0xffa83c : b.neon, true)
      wand.stapel(...P(i, k, 208, -48), [[0, 26, 0xffffff], [16, 26, 0xffffff]], 6)
    }
    if (s === 1 && w === 4) {   // een schip in de hangar
      const p = plekOp(lijn, z, i), kl = [0xd8dce0, 0xe0a03c, 0xb0b8c0][blok(i) % 3], q = (o, h, v) => P(i, k, o, h, v); g.buis([q(276, -14, -52), q(276, -10, -30), q(276, -8, 14), q(276, -16, 62)], [8, 15, 14, 2], 7, kl, [0, 1, 0]); g.vlak([q(276, -14, 12), q(240, -20, -40), q(276, -14, -34), q(312, -20, -40)].map(v => g.punt(...v)), 0x7a828a); g.balk(q(276, -10, -56), q(276, -10, -52), 13, 0x5fe0ff, true); g.blok(q(312, -40, 70), p.zij, 22, 20, 22, 0xb07a3a); g.blok(q(312, -20, 74), p.zij, 14, 14, 14, 0x8a6a40)
    }
  }
  plaatje(scene, null, glasH, { color: 0x6fb4ff, opacity: 0.07, fog: false })
  plaatje(scene, huidVan('publiek'), volk, { transparent: false, depthWrite: true }, volkUv)
  // schermen met de race erop
  const [sd, c] = doek(256, 128), ks = toeval(14); c.fillStyle = '#0a2a44'; c.fillRect(0, 0, 256, 128); for (let i = 0; i < 26; i++) { c.strokeStyle = ['#5fe0ff', '#e87cff', '#ffc23c', '#8ff0ff'][i % 4]; c.globalAlpha = 0.35 + ks() * 0.5; c.lineWidth = 1 + ks() * 4; c.beginPath(); c.moveTo(128, 44); c.lineTo(128 + (ks() - 0.5) * 640, 160); c.stroke() } c.globalAlpha = 1; c.fillStyle = '#ffc93c'; c.beginPath(); c.moveTo(128, 70); c.lineTo(154, 104); c.lineTo(128, 96); c.lineTo(102, 104); c.fill(); c.strokeStyle = '#9ff0ff'; c.lineWidth = 6; c.strokeRect(3, 3, 250, 122)
  const beeld = textuur(sd), rec = huidVan('reclame'), nrs = borden('station'), recH = [], recUv = [], namen = []; plaatje(scene, beeld, scherm, { transparent: false, depthWrite: true, fog: false }, schermUv)
  const hang = [], hangUv = []; for (const f of [0.045, 0.25, 0.43, 0.65, 0.7, 0.93]) { const i = Math.round(f * n), q = (o, h, v) => P(i, 1, o, h, v); g.balk(q(0, 326, 0), q(0, 184, 0), 12, 0x4a4f57); for (const e of [1, -1]) { hang.push(q(134 * e, 122, -30), q(10 * e, 116, 6), q(10 * e, 180, 6), q(134 * e, 186, -30)); hangUv.push([[e > 0 ? 0 : 1, 0], [e > 0 ? 1 : 0, 0], [e > 0 ? 1 : 0, 1], [e > 0 ? 0 : 1, 1]]); g.balk(q(0, 184, 5), q(134 * e, 190, -29), 7, 0x4a4f57); g.balk(q(0, 114, 5), q(134 * e, 118, -29), 7, 0x4a4f57) } }
  // reclame (29 dec 2026): op de schermen boven de weg, op de helft van de schermen aan de wand, en onder de tribunes
  const zet = (h, nr) => { recH.push(...h); recUv.push(bordUv(nr)); namen.push({ nr, merk: RECLAME.station.merken[nr] }) }
  if (rec) {
    // hang: links van de weg (e = 1) loopt het bord van buiten naar binnen, rechts andersom: zo lees je het altijd van links naar rechts
    for (let i = 0; i < hang.length; i += 4) { const h = hang.slice(i, i + 4), l = i / 4; zet(l % 2 ? [h[1], h[0], h[3], h[2]] : h, nrs[(l * 3) % nrs.length]) }
    let t = 1
    for (const k of [1, -1]) for (let i = 0; i + 8 < n; i += 10) {
      const s = (soort(i) + (k < 0 ? 1 : 0)) % 4, lees = (a, e, o0, h0, o1, h1) => { const [v, w] = k > 0 ? [a, e] : [a, e]; return [P(v, k, o0, h0), P(w, k, o0, h0), P(w, k, o1, h1), P(v, k, o1, h1)] }
      const zetK = (h, nr) => zet(k > 0 ? h : [h[1], h[0], h[3], h[2]], nr)
      if (s % 2 === 0) for (const a of [0, 4]) zetK(lees(i + a, i + a + 4, 222, 2, 242, 80), nrs[(t++ * 3) % nrs.length])
      if (s === 3 && blok(i) % 8 > 3) zetK(lees(i + 2, i + 6, 241, 195, 200, 270), nrs[(t++ * 3) % nrs.length])
    }
    const vast = plaatje(scene, rec, recH, { transparent: false, depthWrite: true, fog: false }, recUv); vast.doubleSided = true; d.reclameKlaar && d.reclameKlaar(namen)
  } else plaatje(scene, beeld, hang, { opacity: 0.88, fog: false }, hangUv)
  // de ringen: vlieg je erdoor, dan krijg je een duw. Ze pulsen, zodat je ze van ver ziet
  for (const f of baan.poorten) {
    const s = plekOp(lijn, z, Math.round(f * n)), m = new Bouw(b.zon); ring(m, half + 40, 18, 24, 0x6d737b, 0xffffff); for (let q = 0; q < 8; q++) { const u = q / 8 * PI * 2 + 0.39; m.balk([Math.cos(u) * (half + 46), Math.sin(u) * (half + 46), -14], [Math.cos(u) * (half + 46), Math.sin(u) * (half + 46), 14], 22, q % 2 ? 0x8a9098 : 0x565c64) }
    const r = m.mesh(), vel = plaatje(scene, textuur(gloedDoek(doek, 'rgba(95,224,255,.5)')), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => s.plek(x * (half + 34), 34 + y * (half + 34))), { ...GLOED(), opacity: 0.4 }); zetRing(r, s, 34); scene.add(r); let t = f * 50
    uit.push(dt => { t += dt; const w = 0.5 + 0.5 * Math.sin(t * 0.09); vel.material.opacity = 0.18 + 0.25 * w; r.children.forEach(q => q.material.color.setRGB(0.35 + 0.4 * w, 0.85, 1)) })
  }
  // twee korte tunnels met dikke lichtbogen
  for (const f of [0.14, 0.86]) { const a = Math.round(f * n), R = half + 30; for (let i = a; i < a + 16; i++) for (let q = 0; q < 12; q++) { const p = (e, u, r) => { const h = -0.12 + u / 12 * (PI + 0.24); return plekOp(lijn, z, e).plek(Math.cos(h) * r, Math.sin(h) * r) }, kap = q === 3 || q === 8; if (!kap) wand.vlak([p(i, q, R + 14), p(i, q + 1, R + 14), p(i + 1, q + 1, R + 14), p(i + 1, q, R + 14)].map(v => wand.punt(...v)), 0xd8e0e8, plekOp(lijn, z, i).plek(0, 0)); if ((i - a) % 5 === 0) { g.balk(p(i, q, R + 8), p(i, q + 1, R + 8), i === a || i === a + 15 ? 30 : 14, 0x6a7078); g.balk(p(i, q, R - 4), p(i, q + 1, R - 4), 5, b.neon, true) } } }
  // kleine schepen die door de hal vliegen
  for (let q = 0; q < 5; q++) {
    const m = new Bouw(b.zon), kl = [0xe0a03c, 0xd8dce0, 0x8fa0b0][q % 3]; m.buis([[0, 0, -26], [0, 2, -14], [0, 2, 10], [0, 0, 34]], [5, 9, 8, 1], 7, kl, [0, 1, 0]); m.vlak([[0, 0, 8], [-30, -2, -20], [0, 0, -16], [30, -2, -20]].map(p => m.punt(...p)), 0x7a828a); m.balk([0, 1, -40], [0, 1, -26], 6, 0x5fe0ff, true)
    const s = m.mesh(), r = q % 2 ? 1 : -1, kant = q % 2 ? 120 : -120; let u = kies() * n; scene.add(s)
    uit.push(dt => { u = (u + 0.11 * dt * r * (1 + q * 0.12) + n) % n; const i = Math.floor(u), w = plekOp(lijn, z, i), p = P(i, 1, kant, 212 + 14 * Math.sin(u * 0.4 + q), (u - i) * 40); s.position.set(...p); s.rotation.y = w.yaw + (r < 0 ? PI : 0) })
  }
  satelliet(d, [0, 900, 0, 0.5], 3600, 0.00025, 2.4)
}
