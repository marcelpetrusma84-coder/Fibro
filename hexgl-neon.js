// hexgl-neon.js (25 dec 2026, Marcel) - de look "Neon nacht" voor HexGL 🏁: een donkere stad met neon, in de kleuren
// van Stekky. Licht voor de telefoon: we tekenen de plaatjes van HexGL één keer opnieuw bij het laden (de baan, de
// torens, de lucht) en voegen een paar lichte effecten toe (een lichtspoor achter je schip, vonken als je de rand raakt,
// en een snelheidsgevoel bij een boost). Geen extra 3D-modellen, geen zware schaduwen.
//
//   kleurNeon(hexGL)               na hexGL.load en vóór hexGL.init: de plaatjes in de bibliotheek vervangen
//   const fx = maakNeonEffecten(hexGL)   na hexGL.init; elk beeld fx.update(); fx.reset(); fx.stop()
// De oude look (Klassiek) blijft te kiezen in Instellingen (instellingen.look).
import { metAfdruk } from './hexgl-bestanden.js?v=1'
export const NEON = {
  lucht: ['#06020f', '#140726', '#3a0f5c', '#b0247a'],   // van boven naar de horizon
  baan: '#1a0a2e', streep: '#ff3fd1', rand: '#38e8ff', raam: ['#ff3fd1', '#38e8ff', '#c084fc', '#c084fc', '#ff9a3c'],
  spoor: 0xc084fc, vonk: 0x7ff6ff, mist: 0x1a0a2e, vignet: 0x8b3fd1,
}

const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
function doekVan(img) {
  const d = document.createElement('canvas'); d.width = img.width; d.height = img.height
  const g = d.getContext('2d'); g.drawImage(img, 0, 0)
  return [d, g, g.getImageData(0, 0, d.width, d.height)]
}
// een vast toeval (zodat de ramen elke keer op dezelfde plek aan zijn)
function toeval(zaad) { let s = zaad >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

// de baan: donker paars; de gouden strepen worden roze neon, de blauwgroene lampjes en de zigzag cyaan
export function neonBaan(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), s = max ? (max - min) / max : 0, v = max / 255
  const [br, bg, bb] = hex(NEON.baan)
  if (s > 0.35 && r > b && r >= g && v > 0.35) { const [nr, ng, nb] = hex(NEON.streep), f = Math.min(1.25, v * 1.4); return [nr * f, ng * f, nb * f] }   // goud
  if (s > 0.2 && b > r && v > 0.25) { const [nr, ng, nb] = hex(NEON.rand), f = Math.min(1.2, v * 1.6); return [nr * f, ng * f, nb * f] }   // blauw
  const f = 0.35 + v * 0.9
  return [br * f + v * 30, bg * f + v * 18, bb * f + v * 46]
}
// de torens: 's nachts; de lichte ramen zijn donker blauw of (soms) aan in een neonkleur
function kleurTorens(img, zaad) {
  const [d, g, data] = doekVan(img), p = data.data, w = d.width, h = d.height, kies = toeval(zaad)
  const kolom = w / 13, rij = h / 7, aan = []
  for (let i = 0; i < 13 * 7; i++) aan.push(kies() < 0.2 ? hex(NEON.raam[Math.floor(kies() * NEON.raam.length)]) : null)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, v = Math.max(p[i], p[i + 1], p[i + 2]) / 255
    const cel = aan[Math.floor(y / rij) * 13 + Math.floor(x / kolom)]
    if (v > 0.45 && cel) { const f = 0.25 + 0.45 * v; p[i] = 12 + cel[0] * f; p[i + 1] = 6 + cel[1] * f; p[i + 2] = 26 + cel[2] * f }
    else { p[i] = 10 + v * 40; p[i + 1] = 6 + v * 22; p[i + 2] = 24 + v * 70 }
  }
  g.putImageData(data, 0, 0)
  return d
}
function donker(img, f) {
  const [d, g, data] = doekVan(img), p = data.data
  for (let i = 0; i < p.length; i += 4) { p[i] *= f; p[i + 1] *= f; p[i + 2] *= f }
  g.putImageData(data, 0, 0)
  return d
}
function kleurBaan(img) {
  const [d, g, data] = doekVan(img), p = data.data
  for (let i = 0; i < p.length; i += 4) { const [r, gg, b] = neonBaan(p[i], p[i + 1], p[i + 2]); p[i] = r; p[i + 1] = gg; p[i + 2] = b }
  g.putImageData(data, 0, 0)
  return d
}
// de lucht: een kleurverloop naar een roze horizon, met sterren boven
function luchtVlak(maat, soort) {
  const d = document.createElement('canvas'); d.width = d.height = maat
  const g = d.getContext('2d'), [boven, midden, laag, horizon] = NEON.lucht
  if (soort === 'boven') { g.fillStyle = boven; g.fillRect(0, 0, maat, maat) }
  else if (soort === 'onder') { g.fillStyle = '#05010c'; g.fillRect(0, 0, maat, maat) }
  else {
    const v = g.createLinearGradient(0, 0, 0, maat)
    v.addColorStop(0, boven); v.addColorStop(0.35, midden); v.addColorStop(0.47, laag); v.addColorStop(0.5, horizon); v.addColorStop(0.53, '#2a0b3a'); v.addColorStop(1, '#05010c')
    g.fillStyle = v; g.fillRect(0, 0, maat, maat)
  }
  if (soort !== 'onder') {   // sterren
    const kies = toeval(soort === 'boven' ? 7 : 11 + maat)
    for (let i = 0; i < (soort === 'boven' ? 220 : 90); i++) {
      const x = kies() * maat, y = kies() * (soort === 'boven' ? maat : maat * 0.42), r = kies() < 0.1 ? 1.6 : 0.8
      g.fillStyle = 'rgba(255,255,255,' + (0.4 + kies() * 0.6) + ')'; g.beginPath(); g.arc(x, y, r * maat / 512, 0, Math.PI * 2); g.fill()
    }
  }
  return d
}

// Eigen plaatjes voor Neon nacht (25 dec 2026, Marcel maakte ze met Gemini): vendor/hexgl/textures.neon/. Wat er is,
// komt in de plaats van het opnieuw gekleurde origineel; wat er (nog) niet is, kleuren we zelf zoals hieronder.
// Bij de laagste kwaliteit de kleine versie (512), anders de grote (1024).
export const NEON_PLAATJES = {
  'track.cityscape.diffuse': 'baan',
  'track.cityscape.scrapers1.diffuse': 'toren-1',
  'track.cityscape.scrapers2.diffuse': 'toren-2',
  'track.cityscape.start.banner': 'startbord',
  'track.cityscape.start.diffuse': 'startpoort',
  'bonus.base.diffuse': 'versnelling',
  'booster.diffuse': 'motorvlam',
  'ship.feisar.diffuse': 'schip',   // alleen jouw schip (via hexgl-lak.js); de computer en het spook houden het origineel
}
const ZONDER_KLEIN = ['startbord']
export function neonPad(naam, klein) { return 'textures.neon/' + naam + (klein && !ZONDER_KLEIN.includes(naam) ? '-klein' : '') + '.webp?v=1' }
// alle eigen plaatjes laden (tegelijk met HexGL); een plaatje dat niet laadt, slaan we over
// alleenSchip: op de banen met een eigen landschap (hexgl-biomen.js) is de stad er niet
export function laadNeonPlaatjes(basis, klein, alleenSchip = false) {
  return Promise.all(Object.entries(NEON_PLAATJES).filter(([k]) => !alleenSchip || !/^(track|bonus)\./.test(k)).map(([sleutel, naam]) => new Promise(klaar => {
    const img = new Image()
    img.onload = () => klaar([sleutel, img]); img.onerror = () => klaar(null)
    img.src = metAfdruk(new URL(neonPad(naam, klein), basis).href)
  }))).then(l => Object.fromEntries(l.filter(Boolean)))
}

// na hexGL.load, vóór hexGL.init (dan bouwt HexGL de materialen met onze plaatjes)
export function kleurNeon(hexGL, eigen = {}) {
  const lib = hexGL.track.lib, stad = !hexGL.track.eigenBaan
  const vervang = (sleutel, maak) => { if (!stad && /^(track|bonus)\./.test(sleutel)) return; try { const t = lib.get('textures', sleutel); if (t && t.image) { t.image = eigen[sleutel] || maak(t.image); t.needsUpdate = true } } catch (e) { } }
  for (const k of ['track.cityscape.start.banner', 'track.cityscape.start.diffuse', 'bonus.base.diffuse', 'booster.diffuse']) vervang(k, img => img)
  hexGL.neonSchip = eigen['ship.feisar.diffuse'] || null
  vervang('track.cityscape.diffuse', kleurBaan)
  vervang('hex', img => { const d = document.createElement('canvas'); d.width = d.height = 8; const g = d.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); return d })   // geen honingraat over het beeld
  vervang('track.cityscape.scrapers1.diffuse', img => kleurTorens(img, 1))
  vervang('track.cityscape.scrapers2.diffuse', img => kleurTorens(img, 2))
  // bij hoge kwaliteit: minder glans en weerspiegeling (anders worden de torens 's nachts wit)
  for (const k of ['track.cityscape.scrapers1.specular', 'track.cityscape.scrapers2.specular', 'track.cityscape.specular']) vervang(k, img => donker(img, 0.25))
  if (stad) try {   // de lucht (een kubus: +x, -x, +y, -y, +z, -z)
    const kubus = lib.get('texturesCube', 'skybox.dawnclouds'), maat = (kubus.image && kubus.image[0] && kubus.image[0].width) || 512
    kubus.image = ['zij', 'zij', 'boven', 'onder', 'zij', 'zij'].map(s => luchtVlak(maat, s)); kubus.needsUpdate = true
  } catch (e) { }
  hexGL.neon = true   // Cityscape.js: de vignetkleur (zie LEESMIJ.txt)
}

// de neonranden: twee lichtende linten langs de baan. Waar de rand is, lezen we uit de botsingskaart van HexGL (rood
// < 255 = muur), vanaf de lijn (hexgl-baan.js) naar links en naar rechts; één keer bij het laden.
export function neonRandPunten(lijn, kant, isBaan, extra = -1) {
  const n = lijn.length, uit = []
  for (let i = 0; i < n; i++) {
    const a = lijn[(i - 1 + n) % n], b = lijn[(i + 1) % n], p = lijn[i]
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1
    const nx = dz / l * kant, nz = -dx / l * kant
    let w = 0
    while (w < 400 && isBaan(p[0] + nx * (w + 2), p[2] + nz * (w + 2))) w += 2
    w = Math.max(4, w + extra)
    uit.push([p[0] + nx * w, p[1] + (p[4] || 0) * w * kant, p[2] + nz * w, nx, nz])   // (p[4]: hoe schuin de weg ligt)
  }
  return uit
}
function maakRand(scene, lijn, kant, kleur, isBaan) {
  const geo = new THREE.Geometry(), pt = neonRandPunten(lijn, kant, isBaan), breed = -1.2, hoog = 0.8   // (breed < 0: naar binnen)
  for (const [x, y, z, nx, nz] of pt) { geo.vertices.push(new THREE.Vector3(x, y + hoog, z), new THREE.Vector3(x + nx * breed, y + hoog, z + nz * breed)) }
  const n = pt.length
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; geo.faces.push(new THREE.Face4(i * 2, i * 2 + 1, j * 2 + 1, j * 2)) }
  geo.computeFaceNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: kleur, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  mesh.doubleSided = true
  scene.add(mesh)
  return mesh
}

// ——— de effecten ———
export function maakNeonEffecten(hexGL, lijn) {
  const scene = hexGL.manager.get('game').scene, lib = hexGL.track.lib
  const c = () => hexGL.components.shipControls
  const vonkTex = lib.get('textures', 'spark')
  // het lichtspoor: een lint over de baan, over de plekken waar je schip net was (smaller naar achteren)
  const SPOOR = 16, plekken = []
  const spoorGeo = new THREE.Geometry()
  for (let i = 0; i < SPOOR; i++) spoorGeo.vertices.push(new THREE.Vector3(), new THREE.Vector3())
  for (let i = 0; i < SPOOR - 1; i++) spoorGeo.faces.push(new THREE.Face4(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
  spoorGeo.computeFaceNormals(); spoorGeo.dynamic = true
  const spoorMesh = new THREE.Mesh(spoorGeo, new THREE.MeshBasicMaterial({ color: NEON.spoor, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  spoorMesh.doubleSided = true; spoorMesh.visible = false; scene.add(spoorMesh)
  // vonken: een vaste voorraad, die we hergebruiken
  const VONKEN = 24, vonken = []
  for (let i = 0; i < VONKEN; i++) {
    const sp = new THREE.Sprite({ map: vonkTex, useScreenCoordinates: false, color: NEON.vonk, blending: THREE.AdditiveBlending })
    sp.scale.set(0.012, 0.012, 1); sp.visible = false; scene.add(sp)
    vonken.push({ sp, leeft: 0, vx: 0, vy: 0, vz: 0 })
  }
  let volgende = 0, tel = 0, fovBasis = null
  let randen = []
  try {
    const s0 = c(), kaart = s0.collisionMap, ratio = s0.collisionPixelRatio
    const isBaan = (x, z) => kaart.getPixel(Math.round(kaart.pixels.width / 2 + x * ratio), Math.round(kaart.pixels.height / 2 + z * ratio)).r === 255
    if (lijn && !hexGL.track.eigenBaan && kaart && kaart.pixels) randen = [maakRand(scene, lijn, 1, 0x38e8ff, isBaan), maakRand(scene, lijn, -1, 0xff3fd1, isBaan)]
  } catch (e) { randen = [] }
  function spat(p, zijkant) {
    for (let k = 0; k < 5; k++) {
      const v = vonken[volgende]; volgende = (volgende + 1) % VONKEN
      v.leeft = 1; v.sp.visible = true; v.sp.position.set(p.x, p.y + 1, p.z)
      v.vx = (Math.random() - 0.5) * 1.2 + zijkant * 0.4; v.vy = Math.random() * 1.2; v.vz = (Math.random() - 0.5) * 1.2
    }
  }
  function update() {
    const s = c(); if (!s || !s.dummy) return
    const p = (s.mesh || s.dummy).position, actief = s.active && s.mesh && s.mesh.visible
    // spoor: elke 2 beelden een plek erbij
    if (++tel % 2 === 0) { if (!actief) plekken.length = 0; else { { const a = p.clone(); a.om = s.mesh.omhoog ? s.mesh.omhoog.clone() : new THREE.Vector3(0, 1, 0); plekken.unshift(a) } if (plekken.length > SPOOR) plekken.pop() } }
    const snel = Math.min(1, (s.speed || 0) / (s.maxSpeed || 1))
    spoorMesh.visible = plekken.length >= 3 && snel > 0.15
    if (spoorMesh.visible) {
      const v = spoorGeo.vertices
      for (let i = 0; i < SPOOR; i++) {
        const a = plekken[Math.min(i, plekken.length - 1)], b = plekken[Math.min(i + 1, plekken.length - 1)] || a
        const om = a.om, dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z   // haaks op de weg, ook op zijn kop in een looping
        let qx = om.y * dz - om.z * dy, qy = om.z * dx - om.x * dz, qz = om.x * dy - om.y * dx; const l = Math.hypot(qx, qy, qz) || 1
        const w = 1.6 * (1 - i / SPOOR) * (0.4 + 0.6 * snel) / l; qx *= w; qy *= w; qz *= w
        const x = a.x - om.x * 1.5, y = a.y - om.y * 1.5, z = a.z - om.z * 1.5
        v[i * 2].set(x + qx, y + qy, z + qz); v[i * 2 + 1].set(x - qx, y - qy, z - qz)
      }
      spoorGeo.verticesNeedUpdate = true
      spoorMesh.material.opacity = 0.25 + 0.4 * snel
    }
    // vonken bij de rand
    if (actief && (s.collision.left || s.collision.right) && s.speed > 1 && tel % 3 === 0) spat(p, s.collision.left ? 2 : -2)
    for (const v of vonken) {
      if (v.leeft <= 0) continue
      v.leeft -= 0.08; v.vy -= 0.08
      v.sp.position.x += v.vx; v.sp.position.y += v.vy; v.sp.position.z += v.vz
      v.sp.opacity = Math.max(0, v.leeft); if (v.leeft <= 0) v.sp.visible = false
    }
    // boost: de camera even wijder (snelheidsgevoel)
    try {
      const cam = hexGL.components.cameraChase.camera
      if (fovBasis == null) fovBasis = cam.fov
      const doel = fovBasis + (s.boost > 0 ? 12 : 0) + snel * 6
      if (Math.abs(cam.fov - doel) > 0.05) { cam.fov += (doel - cam.fov) * 0.08; cam.updateProjectionMatrix() }
    } catch (e) { }
  }
  return {
    update,
    boost: () => { const s = c(); return !!(s && s.boost > 0) },
    reset() { plekken.length = 0; spoorMesh.visible = false; for (const v of vonken) { v.leeft = 0; v.sp.visible = false } },
    randen, spoor: spoorMesh,
    stop() { scene.remove(spoorMesh); for (const v of vonken) scene.remove(v.sp); for (const r of randen) scene.remove(r) },
  }
}
