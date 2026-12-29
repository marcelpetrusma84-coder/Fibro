// hexgl-schepen.js (25 dec 2026, Marcel) - echte andere schepen in HexGL 🏁: 11 schepen van Quaternius ("Ultimate
// Spaceships", CC0), gemaakt met tests/gen/hexgl_schepen.py (in vendor/hexgl/schepen/: <naam>.json met de vorm en
// <naam>.webp met de kleuren). De schepen in de garage (hexgl.js, SCHEPEN: model) en de computerschepen gebruiken ze.
//
//   laadModel(naam, basis, klein)   -> Promise met { vorm, beeld } (één keer laden, daarna uit het geheugen)
//   modelMesh(hexGL, model, kleur)  -> een THREE.Mesh, met de paarse delen in de kleur van je lak (of null: paars)
//   zetEigenModel(hexGL, model, kleur)  jouw schip: het model in plaats van de Feisar (null = de Feisar terug)
// Licht voor de telefoon: geen echte lampen (MeshBasicMaterial), de schaduw zit in de kleur van elke hoek.

import { metAfdruk } from './hexgl-bestanden.js?v=1'

export const MODELLEN = ['striker', 'omen', 'challenger', 'spitfire', 'imperial', 'dispatcher', 'zenith', 'executioner', 'insurgent', 'pancake', 'bob']
export const TEGEN_MODELLEN = ['striker', 'omen', 'challenger', 'spitfire', 'imperial']   // die rijden tegen je (die laden we vooraf)

const geladen = new Map()
export function modelPad(naam, soort, klein) {
  return 'schepen/' + naam + (soort === 'vorm' ? '.json' : (klein ? '-klein' : '') + '.webp') + '?v=1'
}
export function laadModel(naam, basis, klein = false) {
  const sleutel = naam + (klein ? ':k' : '')
  if (!geladen.has(sleutel)) {
    const url = p => metAfdruk(new URL(modelPad(naam, p, klein), basis).href)
    geladen.set(sleutel, Promise.all([
      fetch(url('vorm')).then(r => { if (!r.ok) throw new Error(r.status); return r.json() }),
      new Promise((ok, mis) => { const img = new Image(); img.onload = () => ok(img); img.onerror = mis; img.src = url('beeld') }),
    ]).then(([vorm, beeld]) => ({ naam, vorm, beeld })).catch(() => { geladen.delete(sleutel); return null }))
  }
  return geladen.get(sleutel)
}

// de schaduw in de hoeken: licht van boven-voor, nooit helemaal donker
export function hoekLicht(nx, ny, nz) {
  const l = Math.hypot(nx, ny, nz) || 1, lx = 0.3, ly = 0.85, lz = 0.42, ll = Math.hypot(lx, ly, lz)
  return 0.5 + 0.5 * Math.max(0, (nx * lx + ny * ly + nz * lz) / (l * ll))
}
// de paarse delen van de kleuren (Quaternius: grijs met paars) in een andere kleur, met de helderheid van het origineel
export function isPaars(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b); if (!max || (max - min) / max < 0.3) return false
  let h = max === r ? 60 * (((g - b) / (max - min)) % 6) : max === g ? 60 * ((b - r) / (max - min) + 2) : 60 * ((r - g) / (max - min) + 4)
  if (h < 0) h += 360
  return h >= 250 && h <= 310
}
function kleurDoek(beeld, kleur) {
  const d = document.createElement('canvas'); d.width = beeld.width; d.height = beeld.height
  const g = d.getContext('2d'); g.drawImage(beeld, 0, 0)
  if (kleur != null) {
    const data = g.getImageData(0, 0, d.width, d.height), p = data.data, kr = kleur >> 16 & 255, kg = kleur >> 8 & 255, kb = kleur & 255
    for (let i = 0; i < p.length; i += 4) if (isPaars(p[i], p[i + 1], p[i + 2])) {
      const f = Math.max(p[i], p[i + 1], p[i + 2]) / 160
      p[i] = Math.min(255, kr * f); p[i + 1] = Math.min(255, kg * f); p[i + 2] = Math.min(255, kb * f)
    }
    g.putImageData(data, 0, 0)
  }
  return d
}

// per keer laden (elk WebGL heeft zijn eigen vormen en plaatjes)
const perLib = new WeakMap()
function voorLib(lib) { if (!perLib.has(lib)) perLib.set(lib, { vormen: new Map(), mats: new Map() }); return perLib.get(lib) }
function vormVan(lib, model) {
  const c = voorLib(lib)
  if (c.vormen.has(model.naam)) return c.vormen.get(model.naam)
  const { v, t, i } = model.vorm, geo = new THREE.Geometry()
  for (let k = 0; k < v.length; k += 3) geo.vertices.push(new THREE.Vector3(v[k], v[k + 1], v[k + 2]))
  const uv = k => THREE.UV ? new THREE.UV(t[k * 2], t[k * 2 + 1]) : new THREE.Vector2(t[k * 2], t[k * 2 + 1])   // (Three.js r50: THREE.UV met u en v)
  for (let k = 0; k < i.length; k += 3) {
    geo.faces.push(new THREE.Face3(i[k], i[k + 1], i[k + 2]))
    geo.faceVertexUvs[0].push([uv(i[k]), uv(i[k + 1]), uv(i[k + 2])])
  }
  geo.computeFaceNormals(); geo.computeVertexNormals()
  for (const f of geo.faces) f.vertexColors = f.vertexNormals.map(n => { const s = hoekLicht(n.x, n.y, n.z); return new THREE.Color().setRGB(s, s, s) })
  geo.computeBoundingSphere()
  c.vormen.set(model.naam, geo)
  return geo
}
export function modelMesh(hexGL, model, kleur = null) {
  const lib = hexGL.track.lib, c = voorLib(lib), sleutel = model.naam + ':' + kleur
  let mat = c.mats.get(sleutel)
  if (!mat) {
    const tex = new THREE.Texture(kleurDoek(model.beeld, kleur)); tex.needsUpdate = true
    mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: THREE.VertexColors })
    c.mats.set(sleutel, mat)
  }
  return new THREE.Mesh(vormVan(lib, model), mat)
}
// de motorvlam van een schip naar de achterkant van het model (de Feisar: 0, 0.665, -3.8)
export function zetVlam(mesh, lib, model) {
  for (const kind of mesh.children) if (kind.geometry === lib.get('geometries', 'booster')) {
    if (model) kind.position.set(0, model.vorm.maat[1] * 0.45, model.vorm.achter + 0.3)
    else kind.position.set(0, 0.665, -3.8)
  }
}

// jouw schip: het model als kind van het schip van HexGL; de Feisar zelf onzichtbaar (een doorzichtig materiaal)
const onzichtbaar = new WeakMap()
export function zetEigenModel(hexGL, model, kleur = null) {
  const c = hexGL.components && hexGL.components.shipControls, mesh = c && c.mesh; if (!mesh) return false
  const lib = hexGL.track.lib
  if (mesh.__model) { mesh.remove(mesh.__model); mesh.__model = null }
  if (!model) {
    if (mesh.__feisarMat) { mesh.material = mesh.__feisarMat; mesh.__feisarMat = null }
    zetVlam(mesh, lib, null)
    return true
  }
  if (!mesh.__feisarMat) {
    mesh.__feisarMat = mesh.material
    if (!onzichtbaar.has(lib)) onzichtbaar.set(lib, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
    mesh.material = onzichtbaar.get(lib)
  }
  const m = modelMesh(hexGL, model, kleur)
  mesh.add(m); mesh.__model = m
  zetVlam(mesh, lib, model)
  return true
}
