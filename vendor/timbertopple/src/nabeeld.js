// Het hele beeld mooier maken, nadat de wereld getekend is: zachte donkere hoekjes waar blokken elkaar raken, gloed om wat
// licht geeft, een warme kleur en iets donkerder randen. Van bovenaf gezien worden de boven- en onderkant een beetje wazig,
// dan lijkt de wereld op echt speelgoed. Kan het apparaat dit niet, dan tekent het spel gewoon zoals eerst.
import * as THREE from '../lib/three.module.js?v=1'

const VP = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }'
const DIEP = `uniform sampler2D diep; uniform mat4 terug;
  vec3 plek(vec2 p){ vec4 a = terug * vec4(vec3(p, texture2D(diep, p).x) * 2. - 1., 1.); return a.xyz / a.w; }`
export function maakNabeeld(beeld) {
  const gl = beeld.getContext(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), vlak = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), doek = new THREE.Scene(); vlak.frustumCulled = false; doek.add(vlak)
  const maak = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VP, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra }), U = v => ({ value: v })
  const hoek = maak(`varying vec2 u; uniform vec2 maat; uniform float schaal; ${DIEP}
    void main(){
      float d = texture2D(diep, u).x; if (d > .99999) { gl_FragColor = vec4(1.); return; }
      vec3 p = plek(u), x1 = plek(u + vec2(maat.x, 0.)) - p, x2 = p - plek(u - vec2(maat.x, 0.)), y1 = plek(u + vec2(0., maat.y)) - p, y2 = p - plek(u - vec2(0., maat.y));
      vec3 n = normalize(cross(abs(x1.z) < abs(x2.z) ? x1 : x2, abs(y1.z) < abs(y2.z) ? y1 : y2)); float ver = -p.z;
      if (ver > 45.) { gl_FragColor = vec4(1.); return; }
      vec2 g = mod(gl_FragCoord.xy, 4.); float a = (g.x + g.y * 4.) * 2.39996, r = min(schaal * .62 / ver, .12), som = 0.;
      for (int i = 0; i < AANTAL; i++) {
        float k = (float(i) + .5 + fract((g.x * 7. + g.y * 3.) * .125)) / float(AANTAL + 1), h = a + float(i) * 2.39996;
        vec3 v = plek(u + vec2(cos(h), sin(h)) * k * r * vec2(maat.x / maat.y, 1.)) - p; float l = dot(v, v);
        som += max(0., dot(v, n) - .018 - ver * .0016) / (l + .02) * smoothstep(1.1, .25, l);
      }
      float o = max(0., 1. - som * .9 / float(AANTAL)); gl_FragColor = vec4(vec3(mix(o, 1., smoothstep(26., 45., ver))), 1.);
    }`, { diep: U(null), terug: U(null), maat: U(new THREE.Vector2()), schaal: U(1) }, { defines: { AANTAL: 8 } })
  const veeg = maak(`varying vec2 u; uniform sampler2D in_; uniform vec2 maat; ${DIEP}
    void main(){ float z = plek(u).z, s = 0., w = 0.; for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) { vec2 p = u + (vec2(x, y) - .5) * maat; float k = 1. / (.02 + abs(plek(p).z - z)); s += texture2D(in_, p).x * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.); }`, { in_: U(null), diep: U(null), terug: U(null), maat: U(new THREE.Vector2()) })
  const fel = maak(`varying vec2 u; uniform sampler2D in_; uniform vec2 maat; uniform float vanaf;
    vec3 f(vec2 o){ vec3 c = min(texture2D(in_, u + o * maat).rgb, vec3(8.)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(vanaf, vanaf + .9, l) / (1. + l * .25); }
    void main(){ gl_FragColor = vec4((f(vec2(-1., -1.)) + f(vec2(1., -1.)) + f(vec2(-1., 1.)) + f(vec2(1., 1.))) * .25, 1.); }`, { in_: U(null), maat: U(new THREE.Vector2()), vanaf: U(1.25) })
  const klein = maak(`varying vec2 u; uniform sampler2D in_; uniform vec2 maat; void main(){ vec3 c = texture2D(in_, u).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.); c += texture2D(in_, u + o * maat).rgb; } gl_FragColor = vec4(c / 8., 1.); }`, { in_: U(null), maat: U(new THREE.Vector2()) })
  const groot = maak(`varying vec2 u; uniform sampler2D in_; uniform vec2 maat; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 8; i++) { float a = float(i) * .7854; c += texture2D(in_, u + vec2(cos(a), sin(a)) * maat * 1.6).rgb; } gl_FragColor = vec4(c / 8., 1.); }`, { in_: U(null), maat: U(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true })
  const samen = maak(`varying vec2 u; uniform sampler2D in_, hoekjes, gloed; uniform vec2 maat; uniform float metHoek, nacht, wazig;
    void main(){
      vec3 c = texture2D(in_, u).rgb; float w = wazig * smoothstep(.17, .5, abs(u.y - .47));
      if (w > .01) { for (int i = 0; i < 14; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 14.) * w * .011; c += min(texture2D(in_, u + vec2(cos(a) * maat.x / maat.y, sin(a)) * r).rgb, vec3(3.)); } c /= 15.; }
      if (metHoek > 0.) { float o = texture2D(hoekjes, u).x; c *= mix(vec3(1.), mix(vec3(.3, .17, .1), vec3(1.), o), .9); }
      c += texture2D(gloed, u).rgb * mix(.34, .62, nacht);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      vec3 k = gl_FragColor.rgb; float l = dot(k, vec3(.25, .65, .1)); k = mix(vec3(l), k, 1.13); k = mix(k, k * k * (3. - 2. * k), .16); k *= mix(vec3(1.02, 1., .965), vec3(.97, 1., 1.05), nacht);
      vec2 v = (u - .5) * vec2(.92, 1.); k *= 1. - dot(v, v) * .42; gl_FragColor.rgb = max(k, 0.);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
    }`, { in_: U(null), hoekjes: U(null), gloed: U(null), maat: U(new THREE.Vector2()), metHoek: U(1), nacht: U(0), wazig: U(0) }, { toneMapped: true })
  let kan = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')), vol = null, hk = null, hv = null, trap = [], b = 0, h = 0, getest = false
  const soort = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, mm = new THREE.Vector2()
  function weg() { vol?.depthTexture?.dispose(); for (const t of [vol, hk, hv, ...trap]) t?.dispose(); vol = hk = hv = null; trap = []; b = h = 0 }
  function pas(x, y) {
    weg(); b = x; h = y; vol = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, samples: 4 }); vol.depthTexture = new THREE.DepthTexture(x, y, THREE.UnsignedIntType)
    const half = [Math.ceil(x / 2), Math.ceil(y / 2)]; hk = new THREE.WebGLRenderTarget(...half, { depthBuffer: false }); hv = new THREE.WebGLRenderTarget(...half, { depthBuffer: false })
    for (let i = 2; i < 6; i++) trap.push(new THREE.WebGLRenderTarget(Math.max(2, x >> i), Math.max(2, y >> i), soort))
  }
  const doe = (m, doel) => { vlak.material = m; beeld.setRenderTarget(doel); beeld.render(doek, cam) }, per = (m, t) => { m.uniforms.in_.value = t.texture; m.uniforms.maat.value.set(1 / t.width, 1 / t.height) }
  return {
    aan: true, hoekjes: true, nacht: 0, wazig: 0, kan: () => kan, weg, sterk(n) { if (hoek.defines.AANTAL !== n) { hoek.defines.AANTAL = n; hoek.needsUpdate = true } },
    teken(scene, camera) {
      if (!kan || !this.aan) { if (vol) weg(); beeld.render(scene, camera); return false }
      beeld.getDrawingBufferSize(mm); if (mm.x !== b || mm.y !== h) pas(mm.x, mm.y)
      beeld.setRenderTarget(vol); beeld.render(scene, camera)
      if (!getest) { getest = true; if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { kan = false; beeld.setRenderTarget(null); beeld.shadowMap.needsUpdate = true; return this.teken(scene, camera) } }
      if (this.hoekjes) {
        for (const m of [hoek, veeg]) { m.uniforms.diep.value = vol.depthTexture; m.uniforms.terug.value = camera.projectionMatrixInverse; m.uniforms.maat.value.set(1 / hk.width, 1 / hk.height) }
        hoek.uniforms.schaal.value = camera.projectionMatrix.elements[5] * 0.5; doe(hoek, hk); veeg.uniforms.in_.value = hk.texture; doe(veeg, hv)
      }
      per(fel, vol); fel.uniforms.maat.value.multiplyScalar(1.5); doe(fel, trap[0]); for (let i = 1; i < trap.length; i++) { per(klein, trap[i - 1]); doe(klein, trap[i]) }
      const wis = beeld.autoClear; beeld.autoClear = false; for (let i = trap.length - 1; i > 0; i--) { per(groot, trap[i]); doe(groot, trap[i - 1]) } beeld.autoClear = wis
      const s = samen.uniforms; per(samen, vol); s.hoekjes.value = hv.texture; s.gloed.value = trap[0].texture; s.metHoek.value = this.hoekjes ? 1 : 0; s.nacht.value = this.nacht; s.wazig.value = this.wazig; doe(samen, null)
      return true
    },
  }
}
