// hexgl-beeld.js (31 dec 2026, Marcel: "HexGP met effecten aanpassen voor het beste resultaat op mobiel") - het eindbeeld
// van HexGP 🏁: scherper op een telefoon, neon dat gloeit, diepere kleuren en een snelheidsvervaging bij een boost.
//
// Licht voor de telefoon: het beeld ging al door één laatste stap (hexvignette: een grijze waas langs de randen). Die stap
// doet nu alles tegelijk. De gloed zelf wordt op een kwart van de breedte en hoogte gemaakt, dus met een zestiende van de puntjes.
//
//   puntjes({ kwaliteit, dpr, aanraak, breed, hoog })   hoeveel puntjes per schermpunt. Tot 31 dec 2026 was dat altijd 1: op een iPhone
//                                          (dpr 3) een negende van het scherm. Hapert het, dan zet hexgl-soepel.js het lager.
//   SFEER                                  per baan: gloed, kleur, contrast, en een tint voor licht en schaduw
//   maakEindbeeld(baan)                    geeft een functie voor hexGL.eindbeeld (HexGL.js, initGameComposer): (hexGL) => stappen
//   .tempo(snelheid, boost)                elk beeld: 0 tot 1, en of je boost
//   maakWeglicht(hexGL, { sterk })             het licht van je motor en een zachte schaduw op het wegdek: update(), stop()
//                                          Op de pc bij Hoog en Ultra minstens 1,5: dat haalt de kartelrandjes weg.
export const MEEST = 4.5e6   // nooit meer puntjes in beeld dan dit (een groot 4K-scherm)
export function puntjes({ kwaliteit = 1, dpr = 1, aanraak = false, breed = 0, hoog = 0 } = {}) {
  dpr = Number(dpr) > 0 ? Number(dpr) : 1
  if (kwaliteit === 0) return 1   // laag: zo licht mogelijk
  const wil = Math.min(kwaliteit === 1 ? 1.6 : 2, !aanraak && kwaliteit > 1 ? Math.max(1.5, dpr) : dpr)
  return Math.max(1, breed > 0 && hoog > 0 ? Math.min(wil, Math.sqrt(MEEST / (breed * hoog))) : wil)
}

const WIT = [1, 1, 1]
export const SFEER = {
  stad: { gloed: 1.0, kleur: 1.14, contrast: 0.34, licht: WIT, schaduw: [0.92, 0.88, 1.12] },
  woestijn: { gloed: 0.45, kleur: 1.05, contrast: 0.34, licht: [1.02, 1.01, 0.97], schaduw: [0.92, 0.94, 1.08] },
  ijs: { gloed: 0.75, kleur: 1.14, contrast: 0.36, licht: [1, 1.01, 1.03], schaduw: [0.88, 0.95, 1.12] },
  jungle: { gloed: 0.5, kleur: 1.08, contrast: 0.34, licht: [1.02, 1.03, 0.96], schaduw: [0.9, 0.99, 1.02] },
  vulkaan: { gloed: 1.0, kleur: 1.16, contrast: 0.34, licht: [1.06, 1, 0.94], schaduw: [0.98, 0.92, 1.04] },
  strand: { gloed: 0.35, kleur: 1.12, contrast: 0.32, licht: [1.04, 1.02, 0.96], schaduw: [0.9, 0.97, 1.08] },
  maan: { gloed: 0.9, kleur: 1.1, contrast: 0.42, licht: WIT, schaduw: [0.9, 0.95, 1.12] },
  mars: { gloed: 0.5, kleur: 1.0, contrast: 0.36, licht: [1, 1, 0.98], schaduw: [0.93, 0.92, 1.08] },
  station: { gloed: 0.85, kleur: 1.14, contrast: 0.36, licht: WIT, schaduw: [0.92, 0.95, 1.1] },
}
const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
// alleen wat fel én kleurig is gloeit: neon wel, sneeuw en wolken bijna niet
const HELDER = `uniform sampler2D tDiffuse; uniform vec2 stap; varying vec2 vUv;
vec3 fel(vec2 p) { vec3 c = texture2D(tDiffuse, p).rgb; float m = max(c.r, max(c.g, c.b)), k = m - min(c.r, min(c.g, c.b)); return c * smoothstep(0.55, 0.95, m) * (0.06 + 0.94 * smoothstep(0.12, 0.5, k)); }
void main() { gl_FragColor = vec4((fel(vUv + stap) + fel(vUv - stap) + fel(vUv + vec2(stap.x, -stap.y)) + fel(vUv + vec2(-stap.x, stap.y))) * 0.25, 1.0); }`
const VAAG = `uniform sampler2D tDiffuse; uniform vec2 stap; varying vec2 vUv;
void main() { vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227;
c += (texture2D(tDiffuse, vUv + stap * 1.385).rgb + texture2D(tDiffuse, vUv - stap * 1.385).rgb) * 0.316;
c += (texture2D(tDiffuse, vUv + stap * 3.231).rgb + texture2D(tDiffuse, vUv - stap * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`
const EIND = `uniform sampler2D tDiffuse; uniform sampler2D tGloed; uniform float gloed, kleur, contrast, tempo; uniform vec3 licht, schaduw; varying vec2 vUv;
void main() { vec2 d = vUv - vec2(0.5, 0.46); float r = dot(d, d); vec3 c = texture2D(tDiffuse, vUv).rgb;
float v = tempo * smoothstep(0.05, 0.3, r);
if (v > 0.002) { vec2 s = d * v * 0.024; c = (c + texture2D(tDiffuse, vUv - s).rgb + texture2D(tDiffuse, vUv - s * 2.0).rgb + texture2D(tDiffuse, vUv - s * 3.0).rgb) * 0.25; }
if (gloed > 0.0) c += texture2D(tGloed, vUv).rgb * gloed;
float g = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(g), c, kleur) * mix(schaduw, licht, smoothstep(0.08, 0.6, g));
vec3 t = max(c - 0.8, 0.0); c = clamp(c - t + t / (1.0 + 2.2 * t), 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
gl_FragColor = vec4(c * (1.0 - 0.42 * smoothstep(0.16, 0.62, r)), 1.0); }`

export function maakEindbeeld(baan, { rustig = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } } } = {}) {
  const s = SFEER[baan] || SFEER.stad, stil = rustig()
  let eind = null, tempo = 0
  const eigen = hexGL => {
    const v3 = a => ({ type: 'v3', value: new THREE.Vector3(...a) }), f = value => ({ type: 'f', value }), tex = nr => ({ type: 't', value: nr, texture: null })
    const metGloed = hexGL.quality > 0, stappen = []
    eind = new THREE.ShaderPass({ uniforms: { tDiffuse: tex(0), tGloed: tex(1), gloed: f(metGloed ? s.gloed : 0), kleur: f(s.kleur), contrast: f(s.contrast), tempo: f(tempo), licht: v3(s.licht), schaduw: v3(s.schaduw) }, vertexShader: VERTEX, fragmentShader: EIND })
    eind.renderToScreen = true
    if (metGloed) {
      const b = Math.max(64, Math.round(hexGL.width / 4)), h = Math.max(64, Math.round(hexGL.height / 4)), soort = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBFormat, depthBuffer: false, stencilBuffer: false }
      const doel = [new THREE.WebGLRenderTarget(b, h, soort), new THREE.WebGLRenderTarget(b, h, soort)]
      const verf = (code, x, y) => new THREE.ShaderMaterial({ uniforms: { tDiffuse: tex(0), stap: { type: 'v2', value: new THREE.Vector2(x, y) } }, vertexShader: VERTEX, fragmentShader: code })
      const rij = [[verf(HELDER, 0.25 / b, 0.25 / h), null, 0], [verf(VAAG, 1.1 / b, 0), 0, 1], [verf(VAAG, 0, 1.1 / h), 1, 0], [verf(VAAG, 3 / b, 0), 0, 1], [verf(VAAG, 0, 3 / h), 1, 0]]
      eind.uniforms.tGloed.texture = doel[0]
      hexGL.extras.gloed = { doelen: doel }
      stappen.push({ enabled: true, needsSwap: false, clear: false, render(renderer, schrijf, lees) {
        const E = THREE.EffectComposer
        for (const [m, van, naar] of rij) { m.uniforms.tDiffuse.texture = van === null ? lees : doel[van]; E.quad.material = m; renderer.render(E.scene, E.camera, doel[naar], true) }
      } })
    }
    stappen.push(eind)
    return stappen
  }
  eigen.tempo = (snelheid, boost) => {
    const wil = stil ? 0 : boost ? 1 : Math.max(0, (Number(snelheid) || 0) - 0.88) * 1.4
    tempo += (Math.min(1, wil) - tempo) * 0.12; if (tempo < 0.004) tempo = 0
    if (eind) eind.uniforms.tempo.value = tempo
    return tempo
  }
  return eigen
}

// Het licht van je motor op het wegdek en een zachte schaduw: zo hangt je schip echt boven de weg
export function maakWeglicht(hexGL, { kleur = 0x3f8cff, sterk = 1 } = {}) {
  const c = hexGL.components.shipControls, scene = hexGL.manager.get('game').scene
  const maak = (stops, opties) => {
    const d = document.createElement('canvas'); d.width = d.height = 64; const g = d.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 31)
    for (const [p, k] of stops) v.addColorStop(p, k); g.fillStyle = v; g.fillRect(0, 0, 64, 64)
    const t = new THREE.Texture(d); t.needsUpdate = true
    const geo = new THREE.Geometry(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) geo.vertices.push(new THREE.Vector3(x, 0, z))
    geo.faces.push(new THREE.Face4(0, 1, 2, 3)); geo.faceVertexUvs[0].push([[0, 0], [1, 0], [1, 1], [0, 1]].map(p => new THREE.UV(...p))); geo.computeFaceNormals(); geo.computeBoundingSphere(); geo.dynamic = true
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, opacity: 0, ...opties })); m.doubleSided = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m
  }
  const schaduw = maak([[0, 'rgba(0,0,0,1)'], [0.5, 'rgba(0,0,0,.7)'], [1, 'rgba(0,0,0,0)']], {})
  const gloed = maak([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']], { color: kleur, blending: THREE.AdditiveBlending })
  for (const m of [schaduw, gloed]) { m.material.polygonOffset = true; m.material.polygonOffsetFactor = -6; m.material.polygonOffsetUnits = -40 }   // een bolle weg snijdt er dan niet doorheen
  const op = new THREE.Vector3(), voor = new THREE.Vector3(), zij = new THREE.Vector3()
  // de vier hoeken plat op de weg onder het schip, ook op zijn kop in een looping
  const leg = (m, p, breed, lang, achter, hoog) => m.geometry.vertices.forEach((v, i) => {
    const a = (i === 0 || i === 3 ? -1 : 1) * breed, b = (i < 2 ? -1 : 1) * lang - achter
    v.set(p.x - op.x * hoog + zij.x * a + voor.x * b, p.y - op.y * hoog + zij.y * a + voor.y * b, p.z - op.z * hoog + zij.z * a + voor.z * b)
  })
  let k = 0
  return {
    update() {
      const s = c.mesh, aan = !!(s && s.visible && c.active && !c.destroyed && !(c.lucht > 0))
      schaduw.visible = gloed.visible = aan; if (!aan) return
      op.set(0, 1, 0); voor.set(0, 0, 1); s.matrix.rotateAxis(voor); if (s.omhoog) op.copy(s.omhoog); else s.matrix.rotateAxis(op)
      zij.cross(op, voor).normalize(); voor.cross(zij, op).normalize()
      const snel = Math.min(1, (c.speed || 0) / (c.maxSpeed || 1)); k += ((c.boost > 0 ? 1 : 0) - k) * 0.15
      leg(schaduw, s.position, 4.6, 5.6, 0.6, 2.5); leg(gloed, s.position, 5 + 2 * k, 5.5 + 4 * k, 3.5 + 3 * k, 2.2)
      for (const m of [schaduw, gloed]) m.geometry.verticesNeedUpdate = true
      schaduw.material.opacity = 0.5; gloed.material.opacity = (0.18 + 0.27 * snel + 0.4 * k) * sterk
    },
    schaduw, gloed,
    stop() { scene.remove(schaduw); scene.remove(gloed) },
  }
}
