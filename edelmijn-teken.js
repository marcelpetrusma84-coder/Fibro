// edelmijn-teken.js - het tekenwerk van Edelmijn ⛏️ (24 dec 2026, Marcel): de edelstenen, de speciale stenen (boor, TNT,
// nucleair, vleermuis), de obstakels (rots, graniet, steen in rots, houten stut, aarde), het mijnkarretje en de mijn erachter.
// Sinds 27 dec 2026 met Marcels eigen plaatjes (assets/edelmijn/stenen.webp, gemaakt door tests/gen/edelmijn_plaatjes.py).
// Zolang dat plaatje nog laadt (of als het niet lukt) tekent canvas de stenen zelf, zoals eerst.
// Hoort bij edelmijn-ui.js. Elke functie tekent in een vakje van maat m met (0, 0) linksboven.

import { maakAtlas, laadPlaatje, isGeladen } from './platformatlas.js?v=1'

// waar elk plaatje staat: [kolom, rij, breed, hoog] in vakken van 160 pixels. De eerste vier rijen: per kleur (0 t/m 5).
const PLEKKEN = { nucleair: [0, 4, 1, 1], rots: [1, 4, 1, 1], graniet: [2, 4, 1, 1], granietBarst: [3, 4, 1, 1], korst1: [4, 4, 1, 1], korst2: [5, 4, 1, 1], stut: [0, 5, 1, 1], aarde1: [1, 5, 1, 1], aarde2: [2, 5, 1, 1], kar: [3, 5, 1, 1] }
for (let k = 0; k < 6; k++) ['steen', 'boor', 'tnt', 'vleermuis'].forEach((n, rij) => { PLEKKEN[n + k] = [k, rij, 1, 1] })
let atlas = null
// één keer per pagina laden; opKlaar als de plaatjes er zijn (dan tekent het spel zijn iconen opnieuw)
export function laadPlaatjes(opKlaar) {
  if (!atlas) atlas = maakAtlas({ bron: new URL('./assets/edelmijn/stenen.webp?v=1', import.meta.url).href, plekken: PLEKKEN, vak: 160 })
  if (atlas.klaar()) opKlaar(); else atlas.img.addEventListener('load', opKlaar, { once: true })
}
export const plaatjesKlaar = () => !!(atlas && atlas.klaar())
function plaatje(ctx, naam, m, spiegel = false) {
  if (!plaatjesKlaar()) return false
  ctx.imageSmoothingQuality = 'high'
  return atlas.teken(ctx, naam, 0, 0, m, m, spiegel)
}

// de kleuren: [licht, midden, donker] per edelsteen (robijn, saffier, smaragd, topaas, amethist, barnsteen)
export const KLEUR = [
  ['#ff8a9a', '#e11d48', '#7f1d1d'],
  ['#93c5fd', '#2563eb', '#1e3a8a'],
  ['#86efac', '#16a34a', '#14532d'],
  ['#fef08a', '#eab308', '#854d0e'],
  ['#e9d5ff', '#9333ea', '#4c1d95'],
  ['#fed7aa', '#f97316', '#7c2d12'],
]

// de vorm van elke steen (punten op een cirkel van straal 1 rond het midden)
function vorm(k) {
  const veelhoek = (n, draai = 0, rx = 1, ry = 1) => [...Array(n)].map((_, i) => { const a = draai + (i / n) * Math.PI * 2; return [Math.cos(a) * rx, Math.sin(a) * ry] })
  switch (k) {
    case 0: return veelhoek(6, Math.PI / 6, 0.92, 0.92)                          // robijn: zeshoek
    case 1: return [[0, -1], [0.82, 0], [0, 1], [-0.82, 0]]                       // saffier: ruit
    case 2: return [[-0.5, -0.85], [0.5, -0.85], [0.8, -0.5], [0.8, 0.5], [0.5, 0.85], [-0.5, 0.85], [-0.8, 0.5], [-0.8, -0.5]]   // smaragd: geslepen rechthoek
    case 3: return null                                                          // topaas: rond
    case 4: return [[0, -0.95], [0.92, 0.72], [-0.92, 0.72]]                     // amethist: driehoek
    default: return veelhoek(5, -Math.PI / 2, 0.95, 0.95)                        // barnsteen: vijfhoek
  }
}
function pad(ctx, k, cx, cy, r) {
  const v = vorm(k)
  ctx.beginPath()
  if (!v) { ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2); return }
  v.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x * r, cy + y * r) : ctx.moveTo(cx + x * r, cy + y * r)))
  ctx.closePath()
}

export function edelsteen(ctx, k, m, opties = {}) {
  if (plaatje(ctx, 'steen' + k, m)) return
  const [licht, midden, donker] = KLEUR[k] || KLEUR[0]
  const cx = m / 2, cy = m / 2, r = m * 0.4
  ctx.save()
  // schaduw
  ctx.fillStyle = 'rgba(0,0,0,.35)'; pad(ctx, k, cx + m * 0.03, cy + m * 0.05, r); ctx.fill()
  // de steen: verloop van licht linksboven naar donker rechtsonder
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
  g.addColorStop(0, licht); g.addColorStop(0.45, midden); g.addColorStop(1, donker)
  ctx.fillStyle = g; pad(ctx, k, cx, cy, r); ctx.fill()
  ctx.lineWidth = Math.max(1, m * 0.035); ctx.strokeStyle = donker; ctx.stroke()
  // facetten: een kleinere vorm in het midden en lijnen naar de hoeken
  ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, m * 0.02)
  pad(ctx, k, cx, cy, r * 0.52); ctx.stroke()
  const v = vorm(k)
  if (v) { ctx.beginPath(); for (const [x, y] of v) { ctx.moveTo(cx + x * r * 0.52, cy + y * r * 0.52); ctx.lineTo(cx + x * r, cy + y * r) } ctx.stroke() }
  ctx.globalAlpha = 1
  // glans
  const gl = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 0, cx - r * 0.35, cy - r * 0.4, r * 0.55)
  gl.addColorStop(0, 'rgba(255,255,255,.9)'); gl.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gl; pad(ctx, k, cx, cy, r); ctx.fill()
  if (opties.fonkel) { ctx.fillStyle = '#fff'; ster(ctx, cx + r * 0.45, cy - r * 0.5, m * 0.07) }
  ctx.restore()
}
function ster(ctx, x, y, s) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? s * 0.3 : s; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) }
  ctx.closePath(); ctx.fill()
}

// ---- speciale stenen ----
export function boor(ctx, k, m, richting, t = 0) {
  if (plaatjesKlaar()) {
    ctx.save()
    if (richting === 'V') {   // staand: de steen blijft rechtop, alleen de boor zelf (uit hetzelfde plaatje geknipt) draait
      plaatje(ctx, 'steen' + k, m)
      ctx.translate(m / 2, m / 2); ctx.rotate(Math.PI / 2)
      ctx.save(); ctx.beginPath()
      for (const kant of [1, -1]) { ctx.moveTo(kant * m * 0.03, -m * 0.18); ctx.lineTo(kant * m * 0.1, -m * 0.18); ctx.lineTo(kant * m * 0.5, 0); ctx.lineTo(kant * m * 0.1, m * 0.18); ctx.lineTo(kant * m * 0.03, m * 0.18); ctx.closePath() }
      ctx.moveTo(m * 0.1, 0); ctx.arc(0, 0, m * 0.1, 0, Math.PI * 2)
      ctx.clip(); ctx.translate(-m / 2, -m / 2); plaatje(ctx, 'boor' + k, m); ctx.restore()
    } else { plaatje(ctx, 'boor' + k, m); ctx.translate(m / 2, m / 2) }
    // een glans die over de punten naar buiten loopt: de boor draait
    for (const kant of [1, -1]) {
      ctx.save(); ctx.scale(kant, 1)
      ctx.beginPath(); ctx.moveTo(m * 0.09, -m * 0.14); ctx.lineTo(m * 0.45, 0); ctx.lineTo(m * 0.09, m * 0.14); ctx.closePath(); ctx.clip()
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = m * 0.03
      for (let i = 0; i < 3; i++) { const x = m * 0.08 + ((i * m * 0.13 + t * m * 0.3) % (m * 0.39)); ctx.beginPath(); ctx.moveTo(x, -m * 0.15); ctx.lineTo(x + m * 0.04, m * 0.15); ctx.stroke() }
      ctx.restore()
    }
    ctx.restore(); return
  }
  edelsteen(ctx, k, m)
  ctx.save()
  ctx.translate(m / 2, m / 2)
  if (richting === 'V') ctx.rotate(Math.PI / 2)
  const l = m * 0.46, d = m * 0.17
  // de boor: een zilveren punt met draaiende strepen, aan beide kanten
  for (const kant of [1, -1]) {
    ctx.save(); ctx.scale(kant, 1)
    const g = ctx.createLinearGradient(0, -d, 0, d); g.addColorStop(0, '#f1f5f9'); g.addColorStop(0.5, '#94a3b8'); g.addColorStop(1, '#475569')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.moveTo(m * 0.05, -d); ctx.lineTo(l, 0); ctx.lineTo(m * 0.05, d); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = '#334155'; ctx.lineWidth = Math.max(1, m * 0.02); ctx.stroke()
    ctx.strokeStyle = 'rgba(30,41,59,.7)'
    for (let i = 0; i < 3; i++) { const x = m * 0.1 + ((i * m * 0.11 + t * m * 0.3) % (m * 0.33)); const h = d * (1 - x / l); ctx.beginPath(); ctx.moveTo(x, -h); ctx.lineTo(x + m * 0.05, h); ctx.stroke() }
    ctx.restore()
  }
  // het midden
  ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = Math.max(1, m * 0.02)
  ctx.beginPath(); ctx.arc(0, 0, m * 0.09, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.restore()
}
export function tnt(ctx, k, m, t = 0) {
  if (plaatje(ctx, 'tnt' + k, m)) {   // het vonkje aan de lont flakkert
    const v = 0.6 + 0.4 * Math.sin(t * 12)
    ctx.save(); ctx.fillStyle = `rgba(254,240,138,${v})`; ster(ctx, m * 0.72, m * 0.1, m * 0.1 * (0.7 + v * 0.5)); ctx.restore(); return
  }
  const [licht, midden, donker] = KLEUR[k] || KLEUR[0]
  ctx.save()
  // drie staven dynamiet, met een band in de kleur van de steen
  const sb = m * 0.17, sh = m * 0.62, y0 = m * 0.25
  for (let i = -1; i <= 1; i++) {
    const x = m / 2 + i * sb * 1.05 - sb / 2
    const g = ctx.createLinearGradient(x, 0, x + sb, 0); g.addColorStop(0, '#fca5a5'); g.addColorStop(0.5, '#dc2626'); g.addColorStop(1, '#7f1d1d')
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y0 + (i === 0 ? -m * 0.04 : 0), sb, sh, sb * 0.3); ctx.fill()
    ctx.strokeStyle = '#450a0a'; ctx.lineWidth = Math.max(1, m * 0.02); ctx.stroke()
  }
  ctx.fillStyle = midden; ctx.fillRect(m / 2 - sb * 1.6, y0 + sh * 0.42, sb * 3.2, sh * 0.2)
  ctx.strokeStyle = donker; ctx.strokeRect(m / 2 - sb * 1.6, y0 + sh * 0.42, sb * 3.2, sh * 0.2)
  ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(m * 0.13)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('TNT', m / 2, y0 + sh * 0.52)
  // de lont met een vonkje
  ctx.strokeStyle = '#a16207'; ctx.lineWidth = Math.max(1.5, m * 0.03)
  ctx.beginPath(); ctx.moveTo(m / 2, y0 - m * 0.04); ctx.quadraticCurveTo(m * 0.62, m * 0.1, m * 0.7, m * 0.1); ctx.stroke()
  const v = 0.6 + 0.4 * Math.sin(t * 12)
  ctx.fillStyle = `rgba(253,224,71,${v})`; ster(ctx, m * 0.72, m * 0.1, m * 0.09 * (0.8 + v * 0.4))
  ctx.fillStyle = licht; ctx.beginPath(); ctx.arc(m * 0.72, m * 0.1, m * 0.025, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}
export function nucleair(ctx, m, t = 0) {
  const cx = m / 2, cy = m / 2, r = m * 0.4
  ctx.save()
  // gloed
  const p = 0.5 + 0.5 * Math.sin(t * 5)
  const gl = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 1.25)
  gl.addColorStop(0, `rgba(190,242,100,${0.5 + p * 0.3})`); gl.addColorStop(1, 'rgba(190,242,100,0)')
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2); ctx.fill()
  if (plaatje(ctx, 'nucleair', m)) {   // het teken in het midden draait langzaam
    ctx.beginPath(); ctx.arc(cx, cy, m * 0.31, 0, Math.PI * 2); ctx.clip()
    ctx.translate(cx, cy); ctx.rotate(t * 0.8); ctx.translate(-cx, -cy); plaatje(ctx, 'nucleair', m)
    ctx.restore(); return
  }
  // de bol
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r)
  g.addColorStop(0, '#fef9c3'); g.addColorStop(0.5, '#facc15'); g.addColorStop(1, '#a16207')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#422006'; ctx.lineWidth = Math.max(1, m * 0.03); ctx.stroke()
  // het teken: drie bladen en een rondje, draait langzaam
  ctx.translate(cx, cy); ctx.rotate(t * 0.8)
  ctx.fillStyle = '#1c1917'
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 - Math.PI / 2
    ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.5) * r * 0.22, Math.sin(a - 0.5) * r * 0.22)
    ctx.arc(0, 0, r * 0.78, a - 0.5, a + 0.5); ctx.lineTo(Math.cos(a + 0.5) * r * 0.22, Math.sin(a + 0.5) * r * 0.22)
    ctx.arc(0, 0, r * 0.22, a + 0.5, a - 0.5, true); ctx.closePath(); ctx.fill()
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

// de vleermuis (26 dec 2026): in de kleur van de steen, met klapperende vleugels (snel = als hij vliegt)
export function vleermuis(ctx, k, m, t = 0, snel = false) {
  const [licht, midden, donker] = KLEUR[k] || KLEUR[0]
  const klap = Math.sin(t * (snel ? 28 : 5)) * (snel ? 0.5 : 0.18)
  if (plaatjesKlaar()) {   // het lijf staat stil, de vleugels links en rechts klappen in en uit
    ctx.save(); ctx.translate(m / 2, m / 2 + (snel ? 0 : Math.sin(t * 2.5) * m * 0.02))
    const breed = 1 - (klap + (snel ? 0.5 : 0.18)) * 0.6, lijf = m * 0.13
    for (const kant of [-1, 1]) {
      ctx.save(); ctx.translate(kant * lijf, 0); ctx.scale(breed, 1); ctx.translate(-kant * lijf, 0)
      ctx.beginPath(); ctx.rect(kant > 0 ? lijf - 0.5 : -m / 2, -m / 2, m / 2 - lijf + 0.5, m); ctx.clip()
      ctx.translate(-m / 2, -m / 2); plaatje(ctx, 'vleermuis' + k, m); ctx.restore()
    }
    ctx.beginPath(); ctx.rect(-lijf, -m / 2, lijf * 2, m); ctx.clip(); ctx.translate(-m / 2, -m / 2); plaatje(ctx, 'vleermuis' + k, m)
    ctx.restore(); return
  }
  ctx.save()
  ctx.translate(m / 2, m * 0.52 + (snel ? 0 : Math.sin(t * 2.5) * m * 0.02))
  ctx.lineJoin = 'round'
  // de vleugels
  for (const kant of [-1, 1]) {
    ctx.save(); ctx.scale(kant, 1); ctx.rotate(-klap)
    const g = ctx.createLinearGradient(0, -m * 0.25, m * 0.48, m * 0.2); g.addColorStop(0, midden); g.addColorStop(1, donker)
    ctx.beginPath(); ctx.moveTo(m * 0.08, -m * 0.06)
    ctx.quadraticCurveTo(m * 0.2, -m * 0.34, m * 0.36, -m * 0.3); ctx.quadraticCurveTo(m * 0.47, -m * 0.14, m * 0.47, m * 0.14)
    ctx.quadraticCurveTo(m * 0.4, m * 0.02, m * 0.33, m * 0.13); ctx.quadraticCurveTo(m * 0.26, m * 0.03, m * 0.2, m * 0.17)
    ctx.quadraticCurveTo(m * 0.15, m * 0.08, m * 0.06, m * 0.14); ctx.closePath()
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, m * 0.045); ctx.stroke()
    ctx.strokeStyle = licht; ctx.lineWidth = Math.max(1, m * 0.02)
    ctx.beginPath(); ctx.moveTo(m * 0.36, -m * 0.28); ctx.lineTo(m * 0.33, m * 0.1); ctx.moveTo(m * 0.36, -m * 0.28); ctx.lineTo(m * 0.2, m * 0.13); ctx.stroke()
    ctx.restore()
  }
  // oren, lijf en kop
  ctx.fillStyle = donker; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, m * 0.04)
  ctx.beginPath(); ctx.moveTo(-m * 0.15, -m * 0.1); ctx.lineTo(-m * 0.14, -m * 0.34); ctx.lineTo(-m * 0.03, -m * 0.2); ctx.lineTo(m * 0.03, -m * 0.2)
  ctx.lineTo(m * 0.14, -m * 0.34); ctx.lineTo(m * 0.15, -m * 0.1); ctx.quadraticCurveTo(m * 0.17, m * 0.26, 0, m * 0.3); ctx.quadraticCurveTo(-m * 0.17, m * 0.26, -m * 0.15, -m * 0.1)
  ctx.closePath(); ctx.stroke(); ctx.fill()
  // ogen en tandjes
  for (const kant of [-1, 1]) {
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(kant * m * 0.065, -m * 0.06, m * 0.05, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#1c1917'; ctx.beginPath(); ctx.arc(kant * m * 0.055, -m * 0.055, m * 0.024, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(kant * m * 0.02, m * 0.04); ctx.lineTo(kant * m * 0.07, m * 0.04); ctx.lineTo(kant * m * 0.045, m * 0.1); ctx.closePath(); ctx.fill()
  }
  ctx.restore()
}

// ---- obstakels ----
function rotsvorm(ctx, m, inset, zaad) {
  const n = 9, cx = m / 2, cy = m / 2
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, w = 0.86 + 0.14 * Math.sin(zaad * 7.3 + i * 2.1)
    const r = (m / 2 - inset) * w
    i ? ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
  }
  ctx.closePath()
}
export function rotsblok(ctx, m, soort = 'rots', hp = 1, zaad = 1) {
  if (plaatje(ctx, soort !== 'graniet' ? 'rots' : hp < 2 ? 'granietBarst' : 'graniet', m, zaad % 2 === 0)) return   // om en om gespiegeld
  ctx.save()
  const graniet = soort === 'graniet'
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.translate(m * 0.03, m * 0.05); rotsvorm(ctx, m, m * 0.06, zaad); ctx.fill(); ctx.translate(-m * 0.03, -m * 0.05)
  const g = ctx.createLinearGradient(0, 0, m, m)
  if (graniet) { g.addColorStop(0, '#9ca3af'); g.addColorStop(0.5, '#4b5563'); g.addColorStop(1, '#1f2937') }
  else { g.addColorStop(0, '#d6d3d1'); g.addColorStop(0.5, '#a8a29e'); g.addColorStop(1, '#57534e') }
  ctx.fillStyle = g; rotsvorm(ctx, m, m * 0.06, zaad); ctx.fill()
  ctx.strokeStyle = graniet ? '#111827' : '#44403c'; ctx.lineWidth = Math.max(1, m * 0.03); ctx.stroke()
  // spikkels (graniet) of vlakken (rots)
  ctx.save(); rotsvorm(ctx, m, m * 0.06, zaad); ctx.clip()
  for (let i = 0; i < (graniet ? 18 : 5); i++) {
    const x = m * (0.15 + 0.7 * ((Math.sin(zaad * 13 + i * 3.7) + 1) / 2)), y = m * (0.15 + 0.7 * ((Math.sin(zaad * 5 + i * 1.9) + 1) / 2))
    ctx.fillStyle = graniet ? (i % 3 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.4)') : 'rgba(255,255,255,.18)'
    ctx.beginPath(); ctx.arc(x, y, graniet ? m * 0.02 : m * 0.07, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
  // barst als graniet al een klap heeft gehad
  if (graniet && hp < 2) barst(ctx, m, '#0b0f17')
  ctx.restore()
}
function barst(ctx, m, kleur) {
  ctx.strokeStyle = kleur; ctx.lineWidth = Math.max(1.2, m * 0.03); ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(m * 0.3, m * 0.18); ctx.lineTo(m * 0.45, m * 0.42); ctx.lineTo(m * 0.38, m * 0.55); ctx.lineTo(m * 0.6, m * 0.8)
  ctx.moveTo(m * 0.45, m * 0.42); ctx.lineTo(m * 0.7, m * 0.36); ctx.stroke()
}
// een steen in rots: de steen eronder is half te zien
export function korst(ctx, m, lagen = 1, zaad = 1) {
  ctx.save()
  if (plaatjesKlaar()) { ctx.globalAlpha = lagen > 1 ? 0.92 : 0.82; plaatje(ctx, lagen > 1 ? 'korst2' : 'korst1', m); ctx.restore(); return }
  ctx.globalAlpha = lagen > 1 ? 0.92 : 0.78
  const g = ctx.createLinearGradient(0, 0, m, m); g.addColorStop(0, '#d6d3d1'); g.addColorStop(1, lagen > 1 ? '#44403c' : '#78716c')
  ctx.fillStyle = g
  ctx.beginPath()
  // brokken rots aan de randen, het midden open (de steen schemert erdoor)
  ctx.roundRect(m * 0.04, m * 0.04, m * 0.92, m * 0.92, m * 0.16)
  if (lagen < 2) { ctx.moveTo(m * 0.5 + m * 0.2, m * 0.5); ctx.arc(m * 0.5, m * 0.5, m * 0.2, 0, Math.PI * 2, true) }
  ctx.fill('evenodd')
  ctx.globalAlpha = 1
  ctx.strokeStyle = '#292524'; ctx.lineWidth = Math.max(1, m * 0.025); ctx.stroke()
  barst(ctx, m, 'rgba(41,37,36,.8)')
  if (lagen > 1) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `900 ${Math.round(m * 0.2)}px system-ui`; ctx.textAlign = 'right'; ctx.fillText('×2', m * 0.9, m * 0.9) }
  ctx.restore()
}
export function stut(ctx, m) {
  if (plaatje(ctx, 'stut', m)) return
  ctx.save()
  const plank = (draai) => {
    ctx.save(); ctx.translate(m / 2, m / 2); ctx.rotate(draai)
    const g = ctx.createLinearGradient(0, -m * 0.09, 0, m * 0.09); g.addColorStop(0, '#d6a26a'); g.addColorStop(1, '#7c4a1e')
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-m * 0.52, -m * 0.09, m * 1.04, m * 0.18, m * 0.03); ctx.fill()
    ctx.strokeStyle = '#3f2410'; ctx.lineWidth = Math.max(1, m * 0.02); ctx.stroke()
    ctx.strokeStyle = 'rgba(63,36,16,.5)'; ctx.beginPath(); ctx.moveTo(-m * 0.4, -m * 0.02); ctx.lineTo(m * 0.4, -m * 0.03); ctx.stroke()
    ctx.fillStyle = '#cbd5e1'; for (const x of [-0.38, 0.38]) { ctx.beginPath(); ctx.arc(x * m, 0, m * 0.03, 0, Math.PI * 2); ctx.fill() }
    ctx.restore()
  }
  plank(Math.PI / 4); plank(-Math.PI / 4)
  ctx.restore()
}
export function aarde(ctx, m, lagen = 1, zaad = 1) {
  if (plaatje(ctx, lagen > 1 ? 'aarde2' : 'aarde1', m, zaad % 2 === 0)) return
  ctx.save()
  ctx.fillStyle = lagen > 1 ? '#5b3a1e' : '#8a5a2b'
  ctx.beginPath(); ctx.roundRect(m * 0.03, m * 0.03, m * 0.94, m * 0.94, m * 0.12); ctx.fill()
  for (let i = 0; i < 7; i++) {
    const x = m * (0.15 + 0.7 * ((Math.sin(zaad * 9 + i * 2.3) + 1) / 2)), y = m * (0.15 + 0.7 * ((Math.cos(zaad * 4 + i * 1.7) + 1) / 2))
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.25)' : 'rgba(255,220,170,.25)'
    ctx.beginPath(); ctx.ellipse(x, y, m * 0.05, m * 0.035, i, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}
export function karretje(ctx, m) {
  if (plaatje(ctx, 'kar', m)) return
  ctx.save()
  const y0 = m * 0.32, h = m * 0.42
  // erts in de bak
  for (let i = 0; i < 4; i++) { ctx.fillStyle = KLEUR[i][1]; ctx.beginPath(); ctx.arc(m * (0.3 + i * 0.13), y0 + m * 0.02 - (i % 2) * m * 0.04, m * 0.08, 0, Math.PI * 2); ctx.fill() }
  // de bak
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#a16207'); g.addColorStop(1, '#451a03')
  ctx.fillStyle = g
  ctx.beginPath(); ctx.moveTo(m * 0.12, y0); ctx.lineTo(m * 0.88, y0); ctx.lineTo(m * 0.78, y0 + h); ctx.lineTo(m * 0.22, y0 + h); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = '#1c0a00'; ctx.lineWidth = Math.max(1, m * 0.03); ctx.stroke()
  ctx.fillStyle = '#64748b'; ctx.fillRect(m * 0.12, y0 + h * 0.3, m * 0.76, m * 0.05)
  // wielen
  for (const x of [0.32, 0.68]) {
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(m * x, y0 + h + m * 0.03, m * 0.09, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(m * x, y0 + h + m * 0.03, m * 0.035, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

// een steen zoals hij op het bord ligt (normaal, speciaal of karretje)
export function stuk(ctx, s, m, t = 0) {
  if (!s) return
  if (s.kar) return karretje(ctx, m)
  if (s.sp === 'nuke') return nucleair(ctx, m, t)
  if (s.sp === 'tnt') return tnt(ctx, s.k, m, t)
  if (s.sp === 'boorH') return boor(ctx, s.k, m, 'H', t)
  if (s.sp === 'boorV') return boor(ctx, s.k, m, 'V', t)
  if (s.sp === 'vleermuis') return vleermuis(ctx, s.k, m, t)
  edelsteen(ctx, s.k, m)
}

// de mijn achter het bord: rotswand, houten balken en lantaarns
// Sinds 27 dec 2026 Marcels schilderij: staand voor een telefoon, liggend voor een breed scherm. Alleen het plaatje dat
// nodig is wordt geladen; opKlaar als het er is (dan opnieuw tekenen). Tot die tijd de getekende mijn hieronder.
const mijn = {}
const MIJN_BRON = {
  staand: () => new URL('./assets/edelmijn/mijn-staand.webp?v=1', import.meta.url).href,
  liggend: () => new URL('./assets/edelmijn/mijn-liggend.webp?v=1', import.meta.url).href,
}
export function mijnAchtergrond(ctx, b, h, opKlaar) {
  const soort = b > h ? 'liggend' : 'staand'
  const img = mijn[soort] = mijn[soort] || laadPlaatje(MIJN_BRON[soort]())
  if (isGeladen(img)) {
    // vullend, in het midden. Is het scherm smaller dan het plaatje, dan eerst hoogstens 10% smaller maken: zo blijven de
    // houten palen aan de zijkant in beeld op een lange telefoon
    const s = Math.max(b / img.naturalWidth, h / img.naturalHeight), hh = img.naturalHeight * s
    const bb = Math.max(b, img.naturalWidth * s * 0.9)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, (b - bb) / 2, (h - hh) / 2, bb, hh)
    return
  }
  if (opKlaar) img.addEventListener('load', opKlaar, { once: true })
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1a10'); g.addColorStop(1, '#120a05')
  ctx.fillStyle = g; ctx.fillRect(0, 0, b, h)
  // stenen in de wand
  for (let i = 0; i < 60; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * b, y = ((Math.sin(i * 78.233) * 12345.678) % 1 + 1) % 1 * h
    ctx.fillStyle = i % 3 ? 'rgba(120,90,60,.18)' : 'rgba(0,0,0,.3)'
    ctx.beginPath(); ctx.ellipse(x, y, 14 + (i % 5) * 6, 9 + (i % 4) * 4, i, 0, Math.PI * 2); ctx.fill()
  }
  // een paar fonkelende kristallen in de wand
  for (let i = 0; i < 10; i++) {
    const x = ((Math.sin(i * 3.1 + 1) * 9999) % 1 + 1) % 1 * b, y = ((Math.sin(i * 7.7 + 2) * 7777) % 1 + 1) % 1 * h
    ctx.fillStyle = KLEUR[i % 6][1] + '99'; ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill()
  }
  // houten stutten links en rechts, en een balk bovenin
  const hout = (x, y, w, hh) => { const gg = ctx.createLinearGradient(x, 0, x + w, 0); gg.addColorStop(0, '#6b4423'); gg.addColorStop(0.5, '#a0703c'); gg.addColorStop(1, '#4a2e15'); ctx.fillStyle = gg; ctx.fillRect(x, y, w, hh) }
  hout(4, 0, 18, h); hout(b - 22, 0, 18, h)
  ctx.save(); ctx.fillStyle = '#7c5230'; ctx.fillRect(0, 0, b, 14); ctx.restore()
  // lantaarns met licht
  for (const x of [32, b - 32]) {
    const l = ctx.createRadialGradient(x, 60, 2, x, 60, 120); l.addColorStop(0, 'rgba(253,186,116,.45)'); l.addColorStop(1, 'rgba(253,186,116,0)')
    ctx.fillStyle = l; ctx.beginPath(); ctx.arc(x, 60, 120, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(x, 60, 6, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2; ctx.strokeRect(x - 7, 50, 14, 20)
  }
}
