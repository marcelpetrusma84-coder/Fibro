// Kleine dingen die de wereld laten leven: stofwolkjes, zwevend stuifmeel overdag en vuurvliegjes in het donker.
import * as THREE from '../lib/three.module.js?v=1'

const MAX = 140
export function maakSfeer(scene, tijd) {
  const maak = (n, vertexShader, fragmentShader, uniforms, blending = THREE.NormalBlending) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('kl', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('dik', new THREE.BufferAttribute(new Float32Array(n), 1))
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, blending })); p.frustumCulled = false; p.renderOrder = 3; scene.add(p); return p
  }
  const U = { hoog: { value: 800 }, licht: { value: 1 }, uTijd: tijd, oog: { value: new THREE.Vector3() }, nacht: { value: 0 } }, TEKEN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'
  // ---- stof: wolkjes die groter worden en oplossen
  const stof = maak(MAX, 'attribute vec4 kl; attribute float dik; varying vec4 k; uniform float hoog; void main(){ k = kl; vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = min(190., dik * hoog * projectionMatrix[1][1] * .5 / max(.5, -p.z)); k.a *= smoothstep(.6, 2., -p.z); gl_Position = projectionMatrix * p; }',
    'varying vec4 k; uniform float licht; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1.) discard; float a = (1. - r) * (1. - r); gl_FragColor = vec4(k.rgb * licht * (1.06 - p.y * .22), a * k.a);' + TEKEN + '}', U), lijst = [], kl = new THREE.Color(), r = () => Math.random() * 2 - 1
  // ---- zweven: de grafische kaart houdt ze in een doos om je heen, dus dit kost bijna niets
  const zweef = maak(160, 'attribute vec4 kl; attribute float dik; varying vec4 k; uniform float hoog, uTijd, nacht; uniform vec3 oog; void main(){ const vec3 D = vec3(26., 9., 26.); vec3 w = position * D + vec3(sin(uTijd * .31 + dik * 40.) * 1.3 + uTijd * mix(.35, .05, nacht), sin(uTijd * .43 + dik * 70.) * .7, cos(uTijd * .27 + dik * 55.) * 1.3); w = mod(w - oog + D * .5, D) - D * .5 + oog; w.y = mix(w.y, min(w.y, oog.y + 1.5), nacht); vec4 p = viewMatrix * vec4(w, 1.); float z = -p.z; float puls = pow(.5 + .5 * sin(uTijd * (1.1 + dik * 1.7) + dik * 90.), 3.); gl_PointSize = mix(.035 + dik * .035, .13, nacht) * hoog * projectionMatrix[1][1] * .5 / max(.5, z); k = mix(vec4(1., .95, .78, .55), vec4(2.6, 2.3, .6, puls), nacht); k.a *= smoothstep(1., 3., z) * smoothstep(13., 9., z); gl_Position = projectionMatrix * p; }',
    'varying vec4 k; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1. || k.a < .01) discard; gl_FragColor = vec4(k.rgb, (1. - r) * (1. - r) * k.a);' + TEKEN + '}', U)
  { const a = zweef.geometry.attributes; for (let i = 0; i < 160; i++) { a.position.setXYZ(i, Math.random(), Math.random(), Math.random()); a.dik.setX(i, Math.random()) } } zweef.geometry.setDrawRange(0, 0)
  return {
    stof(p, n = 4, kleur = 0xe6cfa6, hard = 1, dik = 1) { kl.set(kleur); for (let i = 0; i < n && lijst.length < MAX; i++) lijst.push({ p: new THREE.Vector3(p.x + r() * 0.3, p.y + Math.random() * 0.15, p.z + r() * 0.3), v: new THREE.Vector3(r() * 1.7 * hard, (0.25 + Math.random() * 0.7) * hard, r() * 1.7 * hard), t: 0, d: 0.55 + Math.random() * 0.5, m: (0.45 + Math.random() * 0.45) * dik, k: [kl.r, kl.g, kl.b] }) },
    aantal(n) { zweef.geometry.setDrawRange(0, n); zweef.visible = n > 0 }, lijst,
    stap(dt, oog, hoog, nacht, licht) {
      U.oog.value.copy(oog); U.hoog.value = hoog; U.nacht.value = nacht; U.licht.value = licht
      const a = stof.geometry.attributes; let n = 0
      for (let i = lijst.length - 1; i >= 0; i--) { const d = lijst[i]; d.t += dt; if (d.t >= d.d) { lijst.splice(i, 1); continue } const f = d.t / d.d; d.v.multiplyScalar(Math.exp(-dt * 3)); d.p.addScaledVector(d.v, dt); a.position.setXYZ(n, d.p.x, d.p.y, d.p.z); a.dik.setX(n, d.m * (0.5 + f * 1.3)); a.kl.setXYZW(n++, ...d.k, 0.5 * (1 - f) * Math.min(1, f * 8)) }
      stof.visible = n > 0; stof.geometry.setDrawRange(0, n); if (n) for (const k in a) a[k].needsUpdate = true
    },
  }
}
