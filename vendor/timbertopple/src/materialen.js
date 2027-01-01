// Hout, verf en water. Alles wordt met code getekend: geen plaatjes van anderen.
import * as THREE from '../lib/three.module.js?v=1'

export const KLEUREN = {   // hout = kleur van het hout, verf = [kleur, hoeveel]
  beuken: { naam: 'Beuken', hout: 0xdcab74, toon: '#d8a872' },
  eiken: { naam: 'Eiken', hout: 0x94643c, toon: '#94602f' },
  rood: { naam: 'Rood', hout: 0xe0b47c, verf: 0xbf4038, toon: '#c4423a' },
  blauw: { naam: 'Blauw', hout: 0xe0b47c, verf: 0x3b72a6, toon: '#3a73ad' },
  geel: { naam: 'Geel', hout: 0xe0b47c, verf: 0xe2b53a, toon: '#e6b833' },
  groen: { naam: 'Groen', hout: 0xe0b47c, verf: 0x5f9444, toon: '#5c9a40' },
}
function toeval(zaad) { return () => { zaad = (zaad * 1664525 + 1013904223) >>> 0; return zaad / 4294967296 } }
function ruis(zaad, px, py) {   // zachte ruis die naadloos doorloopt
  const r = toeval(zaad), t = Float32Array.from({ length: px * py }, r), f = v => v * v * (3 - 2 * v)
  return (u, v) => {
    const x = u * px, y = v * py, xi = Math.floor(x), yi = Math.floor(y), a = f(x - xi), b = f(y - yi)
    const g = (i, j) => t[((j % py + py) % py) * px + (i % px + px) % px]
    return (g(xi, yi) * (1 - a) + g(xi + 1, yi) * a) * (1 - b) + (g(xi, yi + 1) * (1 - a) + g(xi + 1, yi + 1) * a) * b
  }
}
function plaat(n, f) {
  const d = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) f(x / n, y / n).forEach((w, k) => { d[(y * n + x) * 4 + k] = Math.max(0, Math.min(255, w * 255)) })
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true
  return t
}
function maakNerf() {
  const golf = ruis(3, 3, 5), fijn = ruis(5, 6, 160), porie = ruis(8, 14, 256), vlek = ruis(11, 5, 7), slijt = ruis(17, 26, 60)
  return plaat(512, (u, v) => {
    const ring = 0.5 + 0.5 * Math.sin((v * 9 + golf(u, v) * 2.6) * Math.PI * 2)
    const p = porie(u, v), h = 0.5 + 0.3 * Math.pow(ring, 2.2) * -1 + 0.34 * (fijn(u, v) - 0.5) + 0.26 * (vlek(u, v) - 0.5) - (p > 0.8 ? (p - 0.8) * 1.3 : 0)
    return [h + 0.14, slijt(u, v) * 0.6 + fijn(u, v) * 0.4, 0, 1]
  })
}
function maakKops() {   // de jaarringen op de kopse kant
  const g = ruis(23, 5, 5), f = ruis(29, 90, 90), s = ruis(31, 30, 30)
  return plaat(256, (u, v) => {
    const r = Math.hypot(u - 0.62, v - 0.3) * (1 + 0.16 * g(u, v)), ring = 0.5 + 0.5 * Math.sin(r * 74)
    return [0.6 - 0.24 * Math.pow(ring, 1.8) + 0.2 * (f(u, v) - 0.5), s(u, v), 0, 1]
  })
}
// Het hout van Marcels eigen plaatje: zes lagen (beuken, eiken, kopshout, verf, gras, blad), gemaakt met gereedschap/texturen.py.
// Lukt het laden niet, dan tekenen we het hout zelf, net als vroeger.
const LAGEN = 6, LN = 512
let platen = null
// gedeeld door hout en water: de tijd, hoe donker het is (0 = dag) en hoe sterk de wolkenschaduwen zijn
export const tijd = { value: 0 }, nacht = { value: 0 }, wolkschaduw = { value: 0.34 }
export async function laadHout(bron = new URL('../textuur/hout.jpg?v=1', import.meta.url).href) {
  if (platen) return; const d = new Uint8Array(LN * LN * 4 * LAGEN), slijt = ruis(17, 26, 60), fijn = ruis(5, 6, 160); let px = null
  try {
    const b = new Image(); b.src = bron; await b.decode(); const c = document.createElement('canvas'); c.width = LN; c.height = LN * LAGEN; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); px = g.getImageData(0, 0, LN, LN * LAGEN).data
  } catch { const n = maakNerf().image.data, k = maakKops().image.data; px = new Uint8Array(d.length); for (let l = 0; l < LAGEN; l++) for (let i = 0; i < LN * LN; i++) { const v = l === 2 ? k[((i / LN >> 1) * 256 + (i % LN >> 1)) * 4] : n[i * 4]; px.fill(Math.min(255, 48 + v * (l > 2 ? 0.55 : 0.75)), (l * LN * LN + i) * 4, (l * LN * LN + i) * 4 + 3) } }
  const w = new Uint8Array(LN * LN); for (let i = 0; i < w.length; i++) { const u = i % LN / LN, v = Math.floor(i / LN) / LN; w[i] = (slijt(u, v) * 0.6 + fijn(u, v) * 0.4) * 255 }   // waar de verf het eerst slijt
  for (let i = 0; i < LN * LN * LAGEN; i++) { d[i * 4] = px[i * 4]; d[i * 4 + 1] = px[i * 4 + 1]; d[i * 4 + 2] = px[i * 4 + 2]; d[i * 4 + 3] = w[i % w.length] }
  platen = new THREE.DataArrayTexture(d, LN, LN, LAGEN); platen.wrapS = platen.wrapT = THREE.RepeatWrapping; platen.magFilter = THREE.LinearFilter; platen.minFilter = THREE.LinearMipmapLinearFilter; platen.generateMipmaps = true; platen.anisotropy = 4; platen.needsUpdate = true
}
export function houtmateriaal(extra = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.68, metalness: 0, envMapIntensity: 0.75, ...extra })
  m.onBeforeCompile = s => {
    s.uniforms.uHout = { value: platen }; s.uniforms.uTijd = tijd; s.uniforms.uNacht = nacht; s.uniforms.uWolk = wolkschaduw
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 hp; attribute vec3 hn; attribute float hrand; attribute vec3 iHout; attribute vec4 iVerf; attribute vec2 iPlek;
      varying vec3 vHp; varying vec3 vHn; varying float vRand; varying vec3 vHout; varying vec4 vVerf; varying vec2 vPlek; varying vec2 vWereld;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vHp = hp; vHn = hn; vRand = hrand; vHout = iHout; vVerf = iVerf; vPlek = iPlek;
      { vec4 w = vec4(position, 1.);
      #ifdef USE_INSTANCING
      w = instanceMatrix * w;
      #endif
      vWereld = (modelMatrix * w).xz; }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler2DArray uHout;
      varying vec3 vHp; varying vec3 vHn; varying float vRand; varying vec3 vHout; varying vec4 vVerf; varying vec2 vPlek; varying vec2 vWereld; uniform float uTijd, uNacht, uWolk;
      float houtHoogte;`)
      .replace('#include <map_fragment>', `
      vec3 an = abs(vHn), dx = dFdx(vHp), dy = dFdy(vHp); vec2 pl, px, py; const vec2 G = vec2(.4, .5); bool kop = an.x > an.y && an.x > an.z;
      if (kop) { pl = vHp.yz; px = dx.yz; py = dy.yz; } else if (an.y > an.z) { pl = vHp.xz; px = dx.xz; py = dy.xz; } else { pl = vHp.xy; px = dx.xy; py = dy.xy; }
      vec2 nu = pl * G + (an.y > an.z ? vPlek : vPlek.yx), nx = px * G, ny = py * G; float licht = dot(vHout, vec3(.3, .6, .1));
      vec4 h = kop ? textureGrad(uHout, vec3(pl * .78 + .5 + (vPlek - .5) * .2, 2.), px * .78, py * .78) : textureGrad(uHout, vec3(nu, licht < .33 ? 1. : 0.), nx, ny);
      vec3 hout = vHout * h.rgb * 2.; float hoog = dot(h.rgb, vec3(.34)) ;
      float weg = smoothstep(.62, .8, vRand * .62 + h.a * .52), dekt = min(vVerf.a, 1.) * (1. - weg); vec3 verf = vVerf.rgb;
      if (vVerf.a > 0.) {
        bool groen = vVerf.g > vVerf.r * 1.4 && vVerf.g > vVerf.b * 1.6; vec4 f = textureGrad(uHout, vec3(nu, groen ? (vVerf.g < .3 ? 5. : 4.) : 3.), nx, ny);
        verf *= f.rgb * 2.; hoog = mix(hoog, dot(f.rgb, vec3(.34)) * .8 + .22, dekt);
      }
      diffuseColor.rgb = mix(hout, verf, dekt);
      houtHoogte = hoog;`)
      .replace('#include <normal_fragment_maps>', `
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1), a = dFdx(houtHoogte), b = dFdy(houtHoogte);
        vec3 gr = sign(det) * (a * r1 + b * r2) * .012;
        normal = normalize(abs(det) * normal - gr); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (vVerf.a > 1.5) { diffuseColor.rgb *= 1. - uNacht * .85; totalEmissiveRadiance += vec3(1.75, .74, .17) * uNacht * (1.15 - vRand * .85); }   // een raam: 's avonds brandt er licht`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec2 w = vWereld * .052 + vec2(uTijd * .035, uTijd * .021); float s = sin(w.x + sin(w.y * 1.7 + 1.3) * 1.2) + sin(w.y * 1.25 + sin(w.x * 1.4) * 1.1);   // schaduwen van wolken die overdrijven
        float d = 1. - uWolk * (1. - uNacht) * smoothstep(.45, 1.35, s); reflectedLight.directDiffuse *= d; reflectedLight.directSpecular *= d; }`)
      .replace('#include <opaque_fragment>', `
      { float f = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight += diffuseColor.rgb * mix(vec3(1.05, .95, .78), vec3(.3, .42, .75), uNacht) * f * f * (.1 + .5 * smoothstep(.35, .95, vRand)); }   // licht op de ronde randjes
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'hout'
  return m
}
export function watermateriaal() {
  const m = new THREE.MeshStandardMaterial({ color: 0x1f74a8, roughness: 0.1, transparent: true, opacity: 0.84, envMapIntensity: 0.72 })
  m.onBeforeCompile = s => {
    s.uniforms.uTijd = tijd; s.uniforms.uNacht = nacht
    s.vertexShader = 'uniform float uTijd; varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 w = instanceMatrix * vec4(position, 1.); vW = w.xyz;
        if (position.y > 0.) transformed.y += (sin(uTijd * 1.6 + floor(w.x) * 1.3 + floor(w.z) * .9) * .03) ; }`)
    s.fragmentShader = 'uniform float uTijd, uNacht; varying vec3 vW; vec2 golfjes(vec2 p, float t){ return vec2(cos(p.x * 2.1 + t * 1.3 + sin(p.y * 1.7)) + .6 * cos(p.x * 4.7 - p.y * 2.3 - t * 1.9), cos(p.y * 2.4 - t * 1.1 + sin(p.x * 1.9)) + .6 * cos(p.y * 5.1 + p.x * 1.9 + t * 1.6)); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vW.xz * 2.2 + vec2(0., -uTijd * .7); float g = sin(p.x * 1.7 + sin(p.y * 1.3)) * sin(p.y * 1.9 + sin(p.x * 1.1 + uTijd));
        vec2 r = abs(fract(vW.xz) - .5); float naad = smoothstep(.42, .5, max(r.x, r.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .76, .88), smoothstep(.72, 1.05, g) * .3 + naad * .13); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 o = (vec4(normal, 0.) * viewMatrix).xyz; if (o.y > .5) { float ver = clamp(1. - length(vViewPosition) / 50., .15, 1.); o.xz += golfjes(vW.xz, uTijd) * .05 * ver; normal = normalize((viewMatrix * vec4(normalize(o), 0.)).xyz); } }`)
      .replace('#include <opaque_fragment>', `
      { float f = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 4.); outgoingLight += mix(vec3(.62, .8, .95), vec3(.08, .13, .28), uNacht) * f * .3; diffuseColor.a = mix(diffuseColor.a, 1., f);
        vec2 c = vW.xz * 5. + golfjes(vW.xz * .7, uTijd) * .35, h = floor(c), q = fract(c) - .5; float r = fract(sin(dot(h, vec2(12.9898, 78.233))) * 43758.5453), t = pow(.5 + .5 * sin(uTijd * (1.5 + r * 2.) + r * 60.), 14.);   // glinsteringen
        outgoingLight += mix(vec3(3.2, 2.9, 2.2), vec3(.9, 1.1, 1.6), uNacht) * t * step(.82, r) * smoothstep(.3, .0, length(q)) * smoothstep(38., 12., length(vViewPosition)); }
      #include <opaque_fragment>`)
  }
  return m
}
// Een groep houten dingen van dezelfde vorm: in één keer getekend, dus snel.
const k1 = new THREE.Color(), k2 = new THREE.Color()
export class Houtgroep {
  constructor(scene, geo, materiaal, max = 64) {
    this.geo = geo; this.materiaal = materiaal; this.scene = scene; this.maak(max)
  }
  maak(max) {
    const oud = this.mesh, g = this.geo.clone()
    const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); if (oud) a.array.set(oud.geometry.attributes[n].array); g.setAttribute(n, a) }
    this.eigen = !!this.geo.attributes.iHout   // dit ding heeft zijn eigen kleuren al
    if (!this.eigen) { at('iHout', 3); at('iVerf', 4); at('iPlek', 2) }
    const m = this.mesh = new THREE.InstancedMesh(g, this.materiaal, max)
    m.count = 0; m.castShadow = this.schaduw !== false; m.receiveShadow = true; m.frustumCulled = false
    if (oud) { m.instanceMatrix.array.set(oud.instanceMatrix.array); m.count = oud.count; this.scene.remove(oud); oud.geometry.dispose(); oud.dispose() }
    this.max = max; this.scene.add(m)
  }
  // Een eenvoudige vorm voor ver weg. Hij gebruikt dezelfde lijst met plekken en kleuren, dus dat kost geen extra geheugen.
  maakVer() {
    const m = this.mesh, g = this.verGeo.clone(); if (this.verMesh) { this.scene.remove(this.verMesh); this.verMesh.geometry = null }
    for (const n of ['iHout', 'iVerf', 'iPlek']) g.setAttribute(n, m.geometry.attributes[n])
    const v = this.verMesh = new THREE.InstancedMesh(g, this.materiaal, 1); v.instanceMatrix = m.instanceMatrix; v.count = m.count; v.receiveShadow = true; v.castShadow = this.schaduw !== false; this.verVan = m; this.scene.add(v)
  }
  toon(ver) { this.isVer = ver; const aan = this.mesh.count > 0; this.mesh.visible = aan && !(ver && this.verMesh); if (this.verMesh) this.verMesh.visible = aan && ver }
  leeg() { this.mesh.count = 0 }
  zet(matrix, hout, verf, sterk = 1, zaad = this.mesh.count) {
    if (this.mesh.count >= this.max) this.maak(this.max * 2)
    if (this.eigen) { this.mesh.setMatrixAt(this.mesh.count++, matrix); return this.mesh.count - 1 }
    const m = this.mesh, i = m.count++, a = m.geometry.attributes, w = n => { const v = Math.sin((zaad + 1) * n) * 43758.5453; return v - Math.floor(v) }
    k1.set(hout); const l = 0.9 + 0.2 * w(12.9898); a.iHout.setXYZ(i, k1.r * l, k1.g * l * (0.97 + 0.05 * w(7.13)), k1.b * l)
    if (verf === undefined) a.iVerf.setXYZW(i, 0, 0, 0, 0); else { k2.set(verf); a.iVerf.setXYZW(i, k2.r, k2.g, k2.b, sterk) }
    a.iPlek.setXY(i, w(78.233), w(37.719)); m.setMatrixAt(i, matrix)
    return i
  }
  klaar(bol) {   // bol = [x, y, z, straal] waar alles in past
    const m = this.mesh; m.castShadow = this.schaduw !== false
    if (this.buitenBeeld) { m.visible = m.count > 0; m.frustumCulled = true; if (bol) { m.boundingSphere ||= new THREE.Sphere(); m.boundingSphere.center.set(bol[0], bol[1], bol[2]); m.boundingSphere.radius = bol[3] } else if (m.count) m.computeBoundingSphere() }
    if (this.verGeo) { if (this.verVan !== m) this.maakVer(); this.verMesh.count = m.count; this.verMesh.boundingSphere = m.boundingSphere; this.toon(!!this.isVer) }
    m.instanceMatrix.needsUpdate = true; if (!this.eigen) for (const n of ['iHout', 'iVerf', 'iPlek']) m.geometry.attributes[n].needsUpdate = true }
}
// De appel, met een kwast geschilderd op het blokje.
export function appelplaat() {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const g = c.getContext('2d'), r = toeval(41)
  const vorm = () => { g.beginPath(); g.moveTo(128, 92); g.bezierCurveTo(100, 62, 38, 76, 42, 138); g.bezierCurveTo(46, 196, 92, 226, 128, 208); g.bezierCurveTo(164, 226, 210, 196, 214, 138); g.bezierCurveTo(218, 76, 156, 62, 128, 92); g.closePath() }
  vorm(); g.fillStyle = '#c4362e'; g.fill(); g.save(); vorm(); g.clip()
  for (let i = 0; i < 60; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(226,88,66,.24)' : 'rgba(140,28,28,.2)'; g.lineWidth = 3 + r() * 7; const x = 30 + r() * 190, y = 70 + r() * 150; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y + 26, x + 4, y + 56); g.stroke() }
  g.fillStyle = 'rgba(255,226,196,.75)'; g.beginPath(); g.ellipse(82, 118, 11, 24, 0.5, 0, 7); g.fill(); g.restore()
  g.strokeStyle = '#5d3a1e'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 94); g.quadraticCurveTo(128, 62, 142, 42); g.stroke()
  g.fillStyle = '#5c9a40'; g.beginPath(); g.moveTo(140, 66); g.quadraticCurveTo(164, 26, 206, 44); g.quadraticCurveTo(184, 82, 140, 66); g.fill()
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}
