// geomonweer.js (v1, 10 dec 2026, Marcel) - bewegend weer over een veld (het gevecht van Geomon), met geluid.
//
// In gewone woorden: twee doorzichtige tekenlagen over het plaatje: een ACHTER de geomon en een ERVOOR.
//   mist    slierten die langzaam voorbij drijven (achteraan bij de horizon, en vooraan over de geomon heen)
//   regen   druppels ver weg (klein) en dichtbij (groot), met spatjes op de grond
//   sneeuw  kleine en grote vlokken die heen en weer dwarrelen
//   onweer  hardere, schuine regen; af en toe een bliksemschicht met een flits, en daarna gerommel
//   nacht   twinkelende sterren (bij een heldere lucht) en vuurvliegjes (niet in de stad, niet als het nat is of sneeuwt)
// Geluid: zachte regen of wind, en de donder (geluidmaker.js). Stil als het spelgeluid of de muziek uit staat, als het
// scherm uit is, en vanzelf weg zodra het veld van het scherm verdwijnt.
// Met "minder beweging" op de telefoon: één stilstaand beeld, zonder flitsen. Hooguit 30 beelden per seconde (batterij).
//
//   zetWeer(veld, { gebied, weer, nacht })   aanzetten of bijwerken (nacht 0..1); het veld heeft position:relative
//   WEER_CSS                                 de stijl van de lagen
//                                            opDonder: jouw functie in plaats van het gerommel (Stekstad: ander venster)
//                                            geluid: false = alleen beeld
//   zetWeerGeluid(soort, hard)               alleen het geluid, zonder beeld: 'regen', 'wind' of null (uit)
//   donder()                                 één keer gerommel
//   weerStaat()                              voor de tests: { geluid: 'regen' | 'wind' | null, donder: aantal, velden }
import { audio } from './geluidmaker.js?v=2'

export const BEELD_MS = 1000 / 30
// De plaatjes zijn 1344 x 756 en staan als "cover, center 40%" op het veld: de sterren volgen het plaatje.
const PLAAT = { w: 1344, h: 756, y: 0.4 }
// Waar is lucht (deel van het plaatje: links, rechts, onder)? Zo staan er geen sterren op een dak of een boom.
const LUCHT = { platteland: [0.14, 1, 0.28], water: [0, 1, 0.28], stad: [0.2, 0.74, 0.14], bos: [0.43, 0.56, 0.14], onbekend: [0.25, 0.75, 0.18], kerkhof: [0.25, 0.75, 0.18] }

// Wat is er te zien? (zonder DOM, voor de tests)
export function weerPlan({ gebied = 'onbekend', weer = 'zon', nacht = 0 } = {}) {
  const donker = nacht >= 0.6, nat = weer === 'regen' || weer === 'onweer'
  return {
    regen: nat ? (weer === 'onweer' ? 1.5 : 1) : 0, sneeuw: weer === 'sneeuw', mist: weer === 'mist', onweer: weer === 'onweer',
    sterren: donker && weer === 'zon', vliegjes: donker && !nat && weer !== 'sneeuw' && gebied !== 'stad',
    geluid: nat ? 'regen' : weer === 'mist' || weer === 'sneeuw' ? 'wind' : null,
  }
}

// ---------- geluid ----------
let lus = null, donders = 0          // lus = { soort, uit }
const magGeluid = () => {
  try { if (localStorage.getItem('fibro_spelgeluid') === 'uit' || localStorage.getItem('fibro_titelmuziek') === 'uit') return false } catch (e) {}
  return typeof document !== 'undefined' && !document.hidden
}
let ruisBuf = null
function ruisLus(a) {                 // 3 seconden ruis die naadloos rondloopt
  if (ruisBuf?.sampleRate === a.sampleRate) return ruisBuf
  const n = a.sampleRate * 3, rand = Math.floor(a.sampleRate * 0.25), tmp = new Float32Array(n + rand)
  for (let i = 0; i < tmp.length; i++) tmp[i] = Math.random() * 2 - 1
  ruisBuf = a.createBuffer(1, n, a.sampleRate)
  const d = ruisBuf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = i < rand ? tmp[i] * Math.sqrt(i / rand) + tmp[n + i] * Math.sqrt(1 - i / rand) : tmp[i]
  return ruisBuf
}
function stopLus() {
  if (!lus) return
  const { a, g, bronnen } = lus; lus = null
  try { g.gain.cancelScheduledValues(a.currentTime); g.gain.setTargetAtTime(0, a.currentTime, 0.25) } catch (e) {}
  setTimeout(() => { for (const b of bronnen) try { b.stop() } catch (e) {}; try { g.disconnect() } catch (e) {} }, 1500)
}
function zetLus(soort, hard = 1) {
  const sleutel = soort && soort + hard
  if (lus?.sleutel === sleutel) return
  stopLus()
  if (!soort) return
  const a = audio(); if (!a || a.state !== 'running') return          // nog niet getikt: de volgende keer opnieuw
  try {
    const g = a.createGain(), bron = a.createBufferSource(), f = a.createBiquadFilter(), bronnen = [bron]
    bron.buffer = ruisLus(a); bron.loop = true
    g.gain.value = 0
    let luid
    if (soort === 'regen') { f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.35; luid = 0.035 * hard }
    else {
      f.type = 'lowpass'; f.frequency.value = 380; luid = 0.05
      const lfo = a.createOscillator(), diep = a.createGain()         // de wind zwelt aan en zakt weg
      lfo.frequency.value = 0.13; diep.gain.value = 180; lfo.connect(diep); diep.connect(f.frequency); lfo.start(); bronnen.push(lfo)
    }
    bron.connect(f); f.connect(g); g.connect(a.destination); bron.start()
    g.gain.setTargetAtTime(luid, a.currentTime, 0.6)
    lus = { soort, sleutel, a, g, bronnen }
  } catch (e) {}
}
export function donder() {
  donders++
  if (!magGeluid()) return
  const a = audio(); if (!a || a.state !== 'running') return
  try {
    const t = a.currentTime + 0.02, bron = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    bron.buffer = ruisLus(a); bron.loop = true
    f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(70, t + 3.2)
    g.gain.setValueAtTime(0.0001, t)
    for (const [dt, v] of [[0.08, 0.4], [0.45, 0.16], [0.8, 0.3], [1.4, 0.12], [1.8, 0.2], [3.4, 0.0001]]) g.gain.exponentialRampToValueAtTime(v, t + dt)
    bron.connect(f); f.connect(g); g.connect(a.destination); bron.start(t); bron.stop(t + 3.5)
  } catch (e) {}
}

// ---------- tekenen ----------
const R = (a, b) => a + Math.random() * (b - a)
function wolkje(kleur, w, h, vlekken) {                                  // een zacht, vaag plaatje (mist, vlok, lichtje)
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d')
  for (const [px, py, r] of vlekken) {
    x.save(); x.translate(px * w, py * h); x.scale(1, h / w * 1.4)
    const g = x.createRadialGradient(0, 0, 0, 0, 0, r * w)
    g.addColorStop(0, `rgba(${kleur},.5)`); g.addColorStop(0.5, `rgba(${kleur},.2)`); g.addColorStop(1, `rgba(${kleur},0)`)
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * w, 0, 7); x.fill(); x.restore()
  }
  return c
}
let sliert = null, lichtje = null, vlokje = null
function bol(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 32
  const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16)
  for (const [p, k] of stops) g.addColorStop(p, k)
  x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c
}
function plaatjes() {
  sliert ||= wolkje('236,240,245', 256, 96, [[0.3, 0.55, 0.28], [0.5, 0.45, 0.3], [0.7, 0.55, 0.28], [0.42, 0.6, 0.24], [0.6, 0.5, 0.25]])
  lichtje ||= bol([[0, 'rgba(255,255,220,1)'], [0.18, 'rgba(240,255,130,.95)'], [0.45, 'rgba(200,255,90,.28)'], [1, 'rgba(190,255,80,0)']])
  vlokje ||= bol([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']])
}

function schicht() {                                                      // een bliksemschicht (0..1 over het veld)
  const x0 = R(0.2, 0.85), lijnen = []
  const tak = (x, y, eind, dik) => {
    const p = [[x, y]]
    while (y < eind) { y += R(0.015, 0.04); x += R(-0.028, 0.028); p.push([x, y]); if (dik > 1 && Math.random() < 0.22) tak(x, y, Math.min(eind, y + R(0.05, 0.12)), 1) }
    lijnen.push({ p, dik })
  }
  tak(x0, -0.02, 0.26, 2.4)
  return lijnen
}

const velden = new WeakMap()
let aantal = 0

function maakWeer(veld) {
  const maak = klasse => { const c = document.createElement('canvas'); c.className = klasse; c.setAttribute('aria-hidden', 'true'); return c }
  const achter = maak('gmv-achter'), voor = maak('gmv-voor')
  veld.querySelector(':scope > .gmv-weer')?.after(achter)
  if (!achter.parentNode) veld.prepend(achter)
  veld.append(voor)
  const ca = achter.getContext('2d'), cv = voor.getContext('2d')
  let plan = weerPlan(), gebied = 'onbekend', sleutel = '', W = 0, H = 0, dpr = 1
  let druppels = [], spatten = [], vlokken = [], slierten = [], sterren = [], vliegjes = []
  let flits = null, volgendeFlits = 0, gezien = false, loopt = false, stilGetekend = '', begin = 0, vorige = 0, rommel = 0
  const stil = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches } catch (e) { return false } }

  function vul() {
    plaatjes()
    druppels = plan.regen ? Array.from({ length: Math.round(W * H / 750 * plan.regen) }, () => { const z = Math.random(); return { x: R(-0.2, 1.1), y: Math.random(), z, v: 1.1 + z * 1.2 } }) : []
    spatten = plan.regen ? Array.from({ length: Math.round(26 * plan.regen) }, () => ({ x: Math.random(), y: R(0.45, 1), t: Math.random() })) : []
    vlokken = plan.sneeuw ? Array.from({ length: Math.round(W * H / 850) }, () => { const z = Math.random() ** 1.6; return { x: Math.random(), y: Math.random(), z, f: R(0, 6.3), s: R(0.5, 1.2) } }) : []
    slierten = plan.mist ? Array.from({ length: 12 }, (_, i) => ({ voor: i > 4, x: R(-0.3, 1), y: i > 4 ? R(0.62, 1) : R(0.3, 0.55), b: i > 4 ? R(0.9, 1.5) : R(0.6, 1), v: (i % 2 ? 1 : 0.7) * (i > 4 ? 0.035 : 0.016), a: i > 4 ? R(0.55, 0.8) : R(0.5, 0.75), f: R(0, 6) })) : []
    const [l, r, o] = LUCHT[gebied] || LUCHT.onbekend
    sterren = plan.sterren ? Array.from({ length: Math.round(44 * (r - l) + 5) }, () => ({ x: R(l, r), y: R(0, o), g: R(0.7, 1.7), f: R(0, 6.3), s: R(1.2, 3.2) })) : []
    vliegjes = plan.vliegjes ? Array.from({ length: 12 }, (_, i) => ({ voor: i % 3 === 0, x: R(0.04, 0.96), y: R(0.42, 0.9), f: R(0, 6.3), s: R(0.5, 1.1), g: R(6, 12) })) : []
  }
  function maat() {
    const w = veld.clientWidth, h = veld.clientHeight
    if (!w || !h) return false
    if (w === W && h === H) return true
    W = w; H = h; dpr = Math.min(1.5, globalThis.devicePixelRatio || 1)
    for (const c of [achter, voor]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
    vul(); return true
  }

  function teken(t, dt) {
    for (const c of [ca, cv]) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H) }
    if (sterren.length) {
      const s = Math.max(W / PLAAT.w, H / PLAAT.h), ox = (W - PLAAT.w * s) / 2, oy = (H - PLAAT.h * s) * PLAAT.y
      ca.fillStyle = '#fff'
      for (const p of sterren) {
        const x = ox + p.x * PLAAT.w * s, y = oy + p.y * PLAAT.h * s, g = Math.max(0, Math.sin(t * p.s + p.f))
        ca.globalAlpha = 0.15 + 0.85 * g; ca.beginPath(); ca.arc(x, y, p.g * 0.7, 0, 7); ca.fill()
        if (p.g > 1.4 && g > 0.8) { ca.globalAlpha = (g - 0.8) * 4; ca.fillRect(x - 4, y - 0.4, 8, 0.8); ca.fillRect(x - 0.4, y - 4, 0.8, 8) }
      }
    }
    for (const p of slierten) {
      p.x += p.v * dt; if (p.x > 1.05) p.x = -p.b - 0.05
      const c = p.voor ? cv : ca, b = p.b * W, h = H * (p.voor ? 0.5 : 0.34)
      c.globalAlpha = p.a * (0.75 + 0.25 * Math.sin(t * 0.5 + p.f)); c.drawImage(sliert, p.x * W, p.y * H - h / 2, b, h)
    }
    if (druppels.length) {
      const scheef = plan.onweer ? 0.3 : 0.12
      for (const c of [ca, cv]) { c.strokeStyle = '#dbeafe'; c.lineCap = 'round' }
      // in drie dieptes tegelijk tekenen (zuinig): ver, midden (achter de geomon) en dichtbij (ervoor)
      for (const [c, van, tot, dik, alfa] of [[ca, 0, 0.45, 0.7, 0.35], [ca, 0.45, 0.8, 1, 0.45], [cv, 0.8, 1.01, 1.5, 0.5]]) {
        c.globalAlpha = alfa; c.lineWidth = dik; c.beginPath()
        for (const p of druppels) if (p.z >= van && p.z < tot) {
          const l = 7 + p.z * 17, x = p.x * W, y = p.y * H * 1.1 - 20
          c.moveTo(x, y); c.lineTo(x - scheef * l, y + l)
        }
        c.stroke()
      }
      for (const p of druppels) { p.y += p.v * dt; p.x -= scheef * p.v * dt * H / W; if (p.y > 1) { p.y -= 1.05; p.x = R(-0.05, 1.2) } }
      ca.strokeStyle = '#eff6ff'
      for (const p of spatten) {
        p.t += dt * 3; if (p.t > 1) { p.t = 0; p.x = Math.random(); p.y = R(0.45, 1) }
        const gr = (1.5 + (p.y - 0.4) * 10) * (0.3 + p.t)
        ca.globalAlpha = 0.6 * (1 - p.t); ca.lineWidth = 0.9
        ca.beginPath(); ca.ellipse(p.x * W, p.y * H, gr, gr * 0.35, 0, 0, 7); ca.stroke()
        if (p.t < 0.5) { const y = p.y * H - p.t * 9; ca.beginPath(); ca.moveTo(p.x * W - gr * 0.5, y); ca.lineTo(p.x * W - gr * 0.5, y - 1.5); ca.moveTo(p.x * W + gr * 0.5, y); ca.lineTo(p.x * W + gr * 0.5, y - 1.5); ca.stroke() }
      }
    }
    for (const p of vlokken) {
      p.y += (0.07 + p.z * 0.17) * p.s * dt; if (p.y > 1.04) { p.y = -0.04; p.x = Math.random() }
      const c = p.z > 0.72 ? cv : ca, g = 2 + p.z * 8, x = p.x * W + Math.sin(t * p.s + p.f) * (6 + p.z * 16)
      c.globalAlpha = p.z > 0.72 ? 0.8 : 0.6 + p.z * 0.4; c.drawImage(vlokje, x - g / 2, p.y * H - g / 2, g, g)
    }
    for (const p of vliegjes) {
      const aan = Math.max(0, Math.sin(t * p.s * 1.6 + p.f)), c = p.voor ? cv : ca
      const x = (p.x + Math.sin(t * p.s * 0.5 + p.f) * 0.05) * W, y = (p.y + Math.sin(t * p.s * 0.8 + p.f * 2) * 0.035) * H
      c.globalAlpha = aan; c.drawImage(lichtje, x - p.g, y - p.g, p.g * 2, p.g * 2)
    }
    if (flits) {
      const o = t - flits.t, kracht = o < 0.09 ? 1 : o < 0.17 ? 0.25 : o < 0.45 ? 0.7 * (1 - (o - 0.17) / 0.28) : 0
      if (kracht <= 0) flits = null
      else {
        ca.globalAlpha = kracht * 0.5; ca.fillStyle = '#dfe4ff'; ca.fillRect(0, 0, W, H)
        ca.strokeStyle = '#fff'; ca.shadowColor = '#c7b8ff'; ca.shadowBlur = 12; ca.lineJoin = 'round'
        for (const { p, dik } of flits.lijnen) { ca.globalAlpha = kracht; ca.lineWidth = dik; ca.beginPath(); p.forEach(([x, y], i) => ca[i ? 'lineTo' : 'moveTo'](x * W, y * H)); ca.stroke() }
        ca.shadowBlur = 0
        cv.globalAlpha = kracht * 0.16; cv.fillStyle = '#dfe4ff'; cv.fillRect(0, 0, W, H)
      }
    }
  }

  let eigenGeluid = false, opDonder = null, stom = false
  const geluidUit = () => { if (eigenGeluid) { eigenGeluid = false; stopLus() } }
  function stop() { loopt = false; aantal--; geluidUit(); clearTimeout(rommel); velden.delete(veld); achter.remove(); voor.remove() }
  function beeld(nu) {
    if (!loopt) return
    if (veld.isConnected) gezien = true
    else if (gezien || nu - begin > 10000) return stop()               // van het scherm: alles uit
    requestAnimationFrame(beeld)
    if (nu - vorige < BEELD_MS - 2) return
    const dt = Math.min(0.1, (nu - vorige) / 1000); vorige = nu
    if (!gezien || document.hidden || !maat()) return
    const t = nu / 1000
    if (plan.onweer && !stil()) {
      if (!volgendeFlits) volgendeFlits = t + R(1.5, 4)
      if (t > volgendeFlits) { flits = { t, lijnen: schicht() }; volgendeFlits = t + R(6, 13); clearTimeout(rommel); rommel = setTimeout(() => { if (loopt && veld.isConnected) (opDonder || donder)() }, R(500, 1600)) }
    }
    if (stil()) { const s = sleutel + W + H; if (s !== stilGetekend) { stilGetekend = s; teken(1, 0) } }
    else teken(t, dt)
  }
  // het geluid apart (ook als het beeld stilstaat omdat het scherm uit gaat): elke halve seconde kijken
  const oor = setInterval(() => {
    if (!loopt) return clearInterval(oor)
    if (!veld.isConnected) return
    if (plan.geluid && !stom && magGeluid()) { eigenGeluid = true; zetLus(plan.geluid, plan.regen || 1) }
    else geluidUit()
  }, 500)

  return {
    zet(o) {
      opDonder = o.opDonder || null; stom = o.geluid === false
      const nieuw = [o.gebied, o.weer, o.nacht >= 0.6].join()
      if (nieuw === sleutel) return
      sleutel = nieuw; gebied = o.gebied; plan = weerPlan(o); flits = null; volgendeFlits = 0
      if (W) vul()
      if (!loopt) { loopt = true; aantal++; begin = vorige = performance.now(); requestAnimationFrame(beeld) }
    },
  }
}

export function zetWeer(veld, { gebied = 'onbekend', weer = 'zon', nacht = 0, opDonder = null, geluid = true } = {}) {
  if (!veld || typeof document === 'undefined') return
  let w = velden.get(veld)
  if (!w) { w = maakWeer(veld); velden.set(veld, w) }
  w.zet({ gebied, weer, nacht, opDonder, geluid })
}
export const zetWeerGeluid = (soort, hard = 1) => (soort && magGeluid() ? zetLus(soort, hard) : stopLus())
export const weerStaat = () => ({ geluid: lus?.soort || null, donder: donders, velden: aantal })

export const WEER_CSS = `
.gmv-achter,.gmv-voor{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
.gmv-voor{z-index:4}
`
