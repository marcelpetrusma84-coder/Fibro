// elematter-teken.js - het tekenwerk van Elematter 🔮 (24 dec 2026, Marcel): het eigen thema van Stekky. De wezens van
// de vier elementen (modderklodders, waterdruppels, wolkjes en vuurvonkjes) willen het Hartkristal stelen; jij bouwt
// elementtorens langs de oude weg: een steenzuil met een kristal (aarde), een fontein (water), een windmolentje (lucht)
// en een vuurschaal (vuur). Alles met canvas getekend, zonder plaatjes. Gebruikt door elematter-ui.js.
//
// s = schaal (vakgrootte / 40): alle maten hieronder zijn in de 40-maat van het spel.

export const KLEUR = { e: 'hsl(120,70%,52%)', w: 'hsl(200,90%,60%)', a: 'hsl(55,95%,62%)', f: 'hsl(12,95%,58%)' }

// een vast "toeval" per vakje, zodat de achtergrond niet knippert
const ruis = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

// ——— de achtergrond: gras met bloemetjes, en een weg van keien ———
export function achtergrond(g, { kolommen, rijen, vak, naarVak, isPad, pad }) {
  // eerst het gras
  for (let k = 0; k < kolommen; k++) for (let r = 0; r < rijen; r++) {
    const [x, y] = naarVak(k, r)
    if (isPad(k, r)) continue
    const l = 15 + ruis(k, r) * 5
    g.fillStyle = `hsl(${150 + ruis(r, k) * 20},38%,${l}%)`; g.fillRect(x, y, vak, vak)
    // pollen gras en soms een bloemetje
    for (let i = 0; i < 3; i++) {
      const px = x + vak * (0.15 + ruis(k, r, i) * 0.7), py = y + vak * (0.2 + ruis(r, k, i + 5) * 0.7)
      g.strokeStyle = `hsla(140,45%,${30 + ruis(k, i, r) * 12}%,.9)`; g.lineWidth = Math.max(1, vak * 0.035)
      g.beginPath(); g.moveTo(px - vak * 0.05, py); g.lineTo(px - vak * 0.08, py - vak * 0.12); g.moveTo(px, py); g.lineTo(px, py - vak * 0.15); g.moveTo(px + vak * 0.05, py); g.lineTo(px + vak * 0.08, py - vak * 0.11); g.stroke()
    }
    if (ruis(k, r, 9) > 0.86) {
      const px = x + vak * (0.25 + ruis(k, r, 10) * 0.5), py = y + vak * (0.25 + ruis(k, r, 11) * 0.5)
      g.fillStyle = ['#f9a8d4', '#fde68a', '#c4b5fd', '#ffffff'][Math.floor(ruis(k, r, 12) * 4)]
      for (let i = 0; i < 5; i++) { const h = i * 1.2566; g.beginPath(); g.arc(px + Math.cos(h) * vak * 0.05, py + Math.sin(h) * vak * 0.05, vak * 0.04, 0, 7); g.fill() }
      g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(px, py, vak * 0.03, 0, 7); g.fill()
    }
  }
  // de weg: een zachte rand, dan zand met keien
  const lijn = (breedte, kleur) => {
    g.strokeStyle = kleur; g.lineWidth = breedte; g.lineJoin = 'round'; g.lineCap = 'square'; g.beginPath()
    pad.forEach(([k, r], i) => { const [x, y] = naarVak(k, r); i ? g.lineTo(x + vak / 2, y + vak / 2) : g.moveTo(x + vak / 2, y + vak / 2) }); g.stroke()
  }
  lijn(vak * 1.08, 'rgba(0,0,0,.35)')
  lijn(vak * 0.98, '#6b5a44')
  lijn(vak * 0.8, '#8a7556')
  for (let k = 0; k < kolommen; k++) for (let r = 0; r < rijen; r++) {
    if (!isPad(k, r)) continue
    const [x, y] = naarVak(k, r)
    for (let i = 0; i < 4; i++) {
      const px = x + vak * (0.15 + ruis(k, r, i) * 0.7), py = y + vak * (0.15 + ruis(r, k, i) * 0.7), rr = vak * (0.06 + ruis(k, i, r) * 0.06)
      g.fillStyle = `hsl(30,15%,${42 + ruis(i, k, r) * 18}%)`; g.beginPath(); g.ellipse(px, py, rr * 1.3, rr, ruis(r, i, k) * 3, 0, 7); g.fill()
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(px - rr * 0.3, py - rr * 0.3, rr * 0.5, rr * 0.35, 0, 0, 7); g.fill()
    }
  }
  // een donkere rand om het veld (het eiland houdt op)
  const rand = g.createLinearGradient(0, 0, 0, vak * 0.6)
  rand.addColorStop(0, 'rgba(13,6,24,.5)'); rand.addColorStop(1, 'rgba(13,6,24,0)')
  g.fillStyle = rand; g.fillRect(0, 0, kolommen * vak * 2, vak * 0.6)
}

// ——— het Hartkristal aan het eind van de weg ———
export function kristal(ctx, x, y, s, t, geraakt = 0) {
  const g = 16 * s, puls = 1 + Math.sin(t * 0.06) * 0.06
  const gloed = ctx.createRadialGradient(x, y, 0, x, y, g * 2.2 * puls)
  gloed.addColorStop(0, geraakt ? 'rgba(255,90,110,.6)' : 'rgba(192,132,252,.55)'); gloed.addColorStop(1, 'rgba(192,132,252,0)')
  ctx.fillStyle = gloed; ctx.beginPath(); ctx.arc(x, y, g * 2.2 * puls, 0, 7); ctx.fill()
  const zw = Math.sin(t * 0.04) * 2 * s
  ctx.save(); ctx.translate(x, y + zw)
  const vlak = (pts, kleur) => { ctx.fillStyle = kleur; ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a * g, b * g) : ctx.moveTo(a * g, b * g)); ctx.closePath(); ctx.fill() }
  vlak([[0, -1.25], [0.6, -0.2], [0, 0.95], [-0.6, -0.2]], '#a855f7')
  vlak([[0, -1.25], [0.6, -0.2], [0, 0.1]], '#d8b4fe')
  vlak([[0, -1.25], [-0.6, -0.2], [0, 0.1]], '#c084fc')
  vlak([[-0.6, -0.2], [0, 0.1], [0, 0.95]], '#7e22ce')
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(-0.18 * g, -0.6 * g, 0.09 * g, 0, 7); ctx.fill()
  ctx.restore()
}

// ——— de torens ———
function voet(ctx, s, level) {
  // een ronde stenen voet; hoe hoger het level, hoe groter, met gouden steentjes erop
  const b = (14 + level * 1.5) * s
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 6 * s, b, b * 0.55, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#6b6b7a'; ctx.beginPath(); ctx.ellipse(0, 4 * s, b, b * 0.55, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#8d8d9c'; ctx.beginPath(); ctx.ellipse(0, 2 * s, b * 0.92, b * 0.48, 0, 0, 7); ctx.fill()
  for (let i = 0; i <= level; i++) {
    const h = Math.PI * (0.25 + i * 0.25), gx = Math.cos(h) * b * 0.8, gy = 2 * s + Math.sin(h) * b * 0.42
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(gx, gy, 2.3 * s, 0, 7); ctx.fill()
  }
}
function vlam(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur; ctx.beginPath(); ctx.moveTo(x - b, y)
  ctx.quadraticCurveTo(x - b, y - h * 0.6, x, y - h); ctx.quadraticCurveTo(x + b, y - h * 0.6, x + b, y)
  ctx.quadraticCurveTo(x, y + b * 0.8, x - b, y); ctx.fill()
}
// hoek: waar de toren op richt (in schermhoek); actief: hij heeft een doel
export function toren(ctx, soort, x, y, s, { hoek = 0, t = 0, level = 0, actief = false, nr = 0 } = {}) {
  ctx.save(); ctx.translate(x, y)
  voet(ctx, s, level)
  const groei = 1 + level * 0.1
  if (soort === 'e') {
    // een zuil van gestapelde stenen met een groen kristal dat naar de vijand wijst
    ctx.fillStyle = '#5c4a3a'; ctx.beginPath(); ctx.roundRect(-7 * s * groei, -10 * s, 14 * s * groei, 13 * s, 3 * s); ctx.fill()
    ctx.fillStyle = '#76604c'; ctx.beginPath(); ctx.roundRect(-5.5 * s * groei, -16 * s, 11 * s * groei, 8 * s, 3 * s); ctx.fill()
    ctx.fillStyle = '#4d7c3a'; ctx.beginPath(); ctx.ellipse(-3 * s, -9 * s, 4 * s, 2 * s, 0.3, 0, 7); ctx.fill()
    ctx.save(); ctx.translate(0, -20 * s + Math.sin(t * 0.05 + nr) * 1.2 * s); ctx.rotate(hoek + Math.PI / 2)
    if (actief) { ctx.fillStyle = 'rgba(74,222,128,.35)'; ctx.beginPath(); ctx.arc(0, 0, 9 * s, 0, 7); ctx.fill() }
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.moveTo(0, -9 * s * groei); ctx.lineTo(4.5 * s, 0); ctx.lineTo(0, 6 * s); ctx.lineTo(-4.5 * s, 0); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#86efac'; ctx.beginPath(); ctx.moveTo(0, -9 * s * groei); ctx.lineTo(4.5 * s, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill()
    ctx.restore()
  } else if (soort === 'w') {
    // een fontein: een kom met water, een zwevende waterbol en kringen
    ctx.fillStyle = '#5b6b85'; ctx.beginPath(); ctx.ellipse(0, -3 * s, 11 * s * groei, 6 * s, 0, 0, 7); ctx.fill()
    ctx.fillStyle = '#2b7fd0'; ctx.beginPath(); ctx.ellipse(0, -4 * s, 9 * s * groei, 4.5 * s, 0, 0, 7); ctx.fill()
    const kring = (t * 0.03 + nr * 0.37) % 1
    ctx.strokeStyle = `rgba(186,230,253,${0.7 * (1 - kring)})`; ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.ellipse(0, -4 * s, 9 * s * kring * groei, 4.5 * s * kring, 0, 0, 7); ctx.stroke()
    const zw = Math.sin(t * 0.06 + nr) * 1.5 * s
    ctx.fillStyle = 'rgba(56,189,248,.35)'; ctx.beginPath(); ctx.arc(0, -16 * s + zw, (actief ? 9 : 7.5) * s, 0, 7); ctx.fill()
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, -16 * s + zw, 6 * s * groei, 0, 7); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(-2 * s, -18 * s + zw, 1.8 * s, 0, 7); ctx.fill()
    // een straaltje naar het doel
    ctx.save(); ctx.translate(0, -16 * s + zw); ctx.rotate(hoek); ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.arc(8 * s, 0, 1.8 * s, 0, 7); ctx.fill(); ctx.restore()
  } else if (soort === 'a') {
    // een windmolentje: een paal met vier wieken (sneller als hij schiet) en een windwijzer
    ctx.fillStyle = '#e7e5e4'; ctx.beginPath(); ctx.moveTo(-4 * s, 2 * s); ctx.lineTo(-2 * s, -16 * s); ctx.lineTo(2 * s, -16 * s); ctx.lineTo(4 * s, 2 * s); ctx.closePath(); ctx.fill()
    ctx.save(); ctx.translate(0, -16 * s); ctx.rotate(t * (actief ? 0.18 : 0.05) + nr)
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2)
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(3.5 * s, -11 * s * groei); ctx.lineTo(-1 * s, -12 * s * groei); ctx.closePath(); ctx.fill()
    }
    ctx.fillStyle = '#a16207'; ctx.beginPath(); ctx.arc(0, 0, 2.2 * s, 0, 7); ctx.fill()
    ctx.restore()
    ctx.save(); ctx.translate(0, -2 * s); ctx.rotate(hoek); ctx.strokeStyle = 'rgba(254,249,195,.8)'; ctx.lineWidth = 1.4 * s
    ctx.beginPath(); ctx.arc(8 * s, 0, 3 * s, -1.2, 1.2); ctx.stroke(); ctx.restore()
  } else {
    // een vuurschaal op drie pootjes, met dansende vlammen die naar het doel leunen
    ctx.fillStyle = '#3f3f46'; for (const px of [-7, 0, 7]) ctx.fillRect((px - 1) * s, -6 * s, 2 * s, 9 * s)
    ctx.fillStyle = '#52525b'; ctx.beginPath(); ctx.ellipse(0, -7 * s, 10 * s * groei, 4 * s, 0, 0, Math.PI); ctx.fill()
    ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.ellipse(0, -7 * s, 10 * s * groei, 3 * s, 0, 0, 7); ctx.fill()
    const leun = Math.cos(hoek) * 3 * s
    const f = actief ? 1.25 : 1
    for (let i = 0; i < 3; i++) {
      const fl = 1 + Math.sin(t * 0.3 + i * 2 + nr) * 0.15
      vlam(ctx, (i - 1) * 4.5 * s + leun * 0.5, -7 * s, 4 * s, 15 * s * fl * f * (i === 1 ? 1.2 : 0.85) * groei, '#f97316')
    }
    vlam(ctx, leun * 0.6, -7 * s, 3 * s, 11 * s * f * groei * (1 + Math.sin(t * 0.4 + nr) * 0.12), '#fde047')
  }
  ctx.restore()
}

// ——— de wezens ———
// grootte: 14 (gewoon) of 20 (baas); hoek: waar het heen loopt (schermhoek); hp: 0..1
export function wezen(ctx, soort, x, y, s, { grootte = 14, hoek = 0, t = 0, nr = 0, geraakt = false, traag = false, baas = false, hp = 1 } = {}) {
  const g = grootte * s * 0.62, hup = Math.abs(Math.sin(t * 0.18 + nr)) * 2.2 * s
  ctx.save(); ctx.translate(x, y)
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, g * 0.85, g * 0.9, g * 0.3, 0, 0, 7); ctx.fill()
  ctx.translate(0, -hup)
  const kleur = geraakt ? '#ffffff' : null
  if (soort === 'e') {
    // een modderklodder met steentjes
    ctx.fillStyle = kleur || '#7c5a3a'; ctx.beginPath(); ctx.ellipse(0, 0, g, g * 0.85, 0, 0, 7); ctx.fill()
    ctx.fillStyle = kleur || '#5b8a3a'; ctx.beginPath(); ctx.ellipse(0, -g * 0.7, g * 0.55, g * 0.25, 0, 0, 7); ctx.fill()
    ctx.fillStyle = '#a8a29e'; ctx.beginPath(); ctx.arc(-g * 0.55, g * 0.35, g * 0.16, 0, 7); ctx.arc(g * 0.6, g * 0.25, g * 0.12, 0, 7); ctx.fill()
  } else if (soort === 'w') {
    // een waterdruppel
    ctx.fillStyle = kleur || 'rgba(56,160,248,.92)'; ctx.beginPath(); ctx.moveTo(0, -g * 1.45)
    ctx.quadraticCurveTo(g * 1.05, -g * 0.1, g * 0.9, g * 0.35); ctx.arc(0, g * 0.3, g * 0.9, 0, Math.PI); ctx.quadraticCurveTo(-g * 1.05, -g * 0.1, 0, -g * 1.45); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-g * 0.4, -g * 0.35, g * 0.15, g * 0.3, 0.4, 0, 7); ctx.fill()
  } else if (soort === 'a') {
    // een boos wolkje met een staartje wind
    ctx.fillStyle = kleur || '#f5f5f0'
    for (const [cx, cy, r] of [[-g * 0.55, g * 0.15, g * 0.6], [g * 0.55, g * 0.15, g * 0.6], [0, -g * 0.25, g * 0.75], [0, g * 0.3, g * 0.6]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill() }
    ctx.strokeStyle = 'rgba(253,224,71,.9)'; ctx.lineWidth = 1.5 * s
    const ax = -Math.cos(hoek), ay = -Math.sin(hoek)
    ctx.beginPath(); ctx.moveTo(ax * g * 1.1, ay * g * 1.1); ctx.quadraticCurveTo(ax * g * 1.6 - ay * g * 0.4, ay * g * 1.6 + ax * g * 0.4, ax * g * 2, ay * g * 2); ctx.stroke()
  } else {
    // een vuurvonkje: een gloeiend bolletje met een vlam erop
    const fl = 1 + Math.sin(t * 0.35 + nr) * 0.15
    ctx.fillStyle = 'rgba(249,115,22,.35)'; ctx.beginPath(); ctx.arc(0, 0, g * 1.35, 0, 7); ctx.fill()
    vlam(ctx, 0, -g * 0.3, g * 0.7, g * 1.6 * fl, kleur || '#fb923c')
    ctx.fillStyle = kleur || '#dc2626'; ctx.beginPath(); ctx.arc(0, 0, g * 0.9, 0, 7); ctx.fill()
    ctx.fillStyle = kleur || '#f97316'; ctx.beginPath(); ctx.arc(0, g * 0.1, g * 0.6, 0, 7); ctx.fill()
  }
  // oogjes die kijken waar het wezen heen loopt
  const kx = Math.cos(hoek) * g * 0.18, ky = Math.sin(hoek) * g * 0.18, oy = soort === 'w' ? g * 0.1 : -g * 0.05
  for (const ox of [-g * 0.33, g * 0.33]) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ox, oy, g * 0.26, 0, 7); ctx.fill()
    ctx.fillStyle = '#1a0a2e'; ctx.beginPath(); ctx.arc(ox + kx, oy + ky, g * 0.13, 0, 7); ctx.fill()
  }
  // boze wenkbrauwen
  ctx.strokeStyle = '#1a0a2e'; ctx.lineWidth = Math.max(1, g * 0.1)
  ctx.beginPath(); ctx.moveTo(-g * 0.55, oy - g * 0.38); ctx.lineTo(-g * 0.12, oy - g * 0.25); ctx.moveTo(g * 0.55, oy - g * 0.38); ctx.lineTo(g * 0.12, oy - g * 0.25); ctx.stroke()
  if (traag) {
    ctx.strokeStyle = 'rgba(186,230,253,.95)'; ctx.lineWidth = 1.5 * s; ctx.setLineDash([3 * s, 2 * s])
    ctx.beginPath(); ctx.arc(0, 0, g * 1.35, 0, 7); ctx.stroke(); ctx.setLineDash([])
  }
  if (baas) {
    // een kroontje
    const ky2 = soort === 'w' ? -g * 1.5 : -g * 1.05
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.moveTo(-g * 0.5, ky2); ctx.lineTo(-g * 0.5, ky2 - g * 0.45); ctx.lineTo(-g * 0.25, ky2 - g * 0.2)
    ctx.lineTo(0, ky2 - g * 0.55); ctx.lineTo(g * 0.25, ky2 - g * 0.2); ctx.lineTo(g * 0.5, ky2 - g * 0.45); ctx.lineTo(g * 0.5, ky2); ctx.closePath(); ctx.fill()
  }
  ctx.restore()
  // levensbalkje als het wezen geraakt is
  if (hp < 1) {
    const b = (baas ? 28 : 18) * s, by = y - g * (baas ? 2.3 : 1.8) - hup
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - b / 2, by, b, 3 * s)
    ctx.fillStyle = hp > 0.5 ? '#4ade80' : hp > 0.25 ? '#facc15' : '#f87171'; ctx.fillRect(x - b / 2, by, b * Math.max(0, hp), 3 * s)
  }
}

// ——— de schoten ———
export function schot(ctx, soort, x, y, s, { hoek = 0, t = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(hoek)
  if (soort === 'e') {
    ctx.fillStyle = '#78716c'; ctx.beginPath(); ctx.ellipse(0, 0, 4 * s, 3.2 * s, t * 0.3, 0, 7); ctx.fill()
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(1 * s, -1 * s, 1.2 * s, 0, 7); ctx.fill()
  } else if (soort === 'w') {
    ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.moveTo(5 * s, 0); ctx.quadraticCurveTo(0, 3.5 * s, -4 * s, 0); ctx.quadraticCurveTo(0, -3.5 * s, 5 * s, 0); ctx.fill()
  } else if (soort === 'a') {
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.6 * s
    ctx.beginPath(); ctx.arc(0, 0, 4 * s, t * 0.4, t * 0.4 + 4); ctx.stroke()
    ctx.beginPath(); ctx.arc(0, 0, 2 * s, t * 0.4 + 2, t * 0.4 + 5); ctx.stroke()
  } else {
    ctx.fillStyle = 'rgba(249,115,22,.4)'; ctx.beginPath(); ctx.arc(0, 0, 6 * s, 0, 7); ctx.fill()
    ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.moveTo(-8 * s, 0); ctx.quadraticCurveTo(-2 * s, -4 * s, 3.5 * s, 0); ctx.quadraticCurveTo(-2 * s, 4 * s, -8 * s, 0); ctx.fill()
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(1 * s, 0, 2.6 * s, 0, 7); ctx.fill()
  }
  ctx.restore()
}
