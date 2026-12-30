// feestje.js (30 dec 2026, Marcel) - een kort feestje over een spel: papiersnippers en (als je wilt) een groot woord.
//
//   const feest = maakFeest(doos)          doos = het vak van het spel (position absolute of relative)
//   feest({ n: 40, tekst: '256!' })        n = hoeveel snippers; tekst = groot in beeld, 1,3 seconde
// Je kunt gewoon doorspelen: het ligt eroverheen en vangt geen tikken. Bij "minder beweging" komt alleen het woord.
const KLEUREN = ['#c084fc', '#fde047', '#4ade80', '#60a5fa', '#fb7185', '#ffffff']
const STIJL = `.fst{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:9}
.fst-woord{position:absolute;left:50%;top:34%;translate:-50% -50%;pointer-events:none;z-index:10;font-weight:900;font-size:clamp(30px,11vw,58px);line-height:1.05;text-align:center;color:#fde68a;-webkit-text-stroke:6px #1a0a2e;paint-order:stroke fill;text-shadow:0 4px 18px #0009;animation:fst-in 1.4s ease forwards;width:max-content;max-width:92%}
@keyframes fst-in{0%{opacity:0;scale:.4}14%{opacity:1;scale:1.12}24%{scale:1}78%{opacity:1}100%{opacity:0;scale:1.04}}`

export function maakFeest(doos) {
  if (!document.getElementById('fst-css')) { const s = document.createElement('style'); s.id = 'fst-css'; s.textContent = STIJL; document.head.append(s) }
  let doek = null, bits = [], bezig = 0, vorige = 0
  const rustig = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches } catch (e) { return false } }
  function lus(nu) {
    const g = doek && doek.getContext('2d'); if (!g || !doos.isConnected) { stop(); return }
    const dt = Math.min(0.05, (nu - vorige) / 1000 || 0.016); vorige = nu
    const f = doek.width / (doos.clientWidth || 1), H = doos.clientHeight
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, doek.width, doek.height)
    for (const p of bits) {
      p.vy += 620 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.d * dt
      g.setTransform(f, 0, 0, f, p.x * f, p.y * f); g.rotate(p.h); g.fillStyle = p.k; g.fillRect(-p.m / 2, -p.m / 4, p.m, p.m / 2 * Math.abs(Math.cos(p.h * 2)) + 1)
    }
    bits = bits.filter(p => p.y < H + 20)
    bits.length ? bezig = requestAnimationFrame(lus) : stop()
  }
  function stop() { cancelAnimationFrame(bezig); bezig = 0; bits = []; if (doek) { doek.remove(); doek = null } }
  return function feest({ n = 40, tekst = '' } = {}) {
    if (!doos.isConnected) return
    if (tekst) { doos.querySelector('.fst-woord')?.remove(); const w = document.createElement('div'); w.className = 'fst-woord'; w.textContent = tekst; doos.append(w); setTimeout(() => w.remove(), 1400) }
    if (rustig() || n <= 0) return
    const W = doos.clientWidth, H = doos.clientHeight, f = Math.min(2, window.devicePixelRatio || 1)
    if (!doek) { doek = document.createElement('canvas'); doek.className = 'fst'; doos.append(doek) }
    if (doek.width !== Math.round(W * f)) { doek.width = Math.round(W * f); doek.height = Math.round(H * f) }
    for (let i = 0; i < Math.min(140, n); i++) bits.push({ x: W * (0.3 + Math.random() * 0.4), y: H * 0.42, vx: (Math.random() - 0.5) * W * 1.5, vy: -H * (0.35 + Math.random() * 0.55), h: Math.random() * 6, d: (Math.random() - 0.5) * 14, m: 6 + Math.random() * 7, k: KLEUREN[i % KLEUREN.length] })
    if (!bezig) { vorige = performance.now(); bezig = requestAnimationFrame(lus) }
  }
}
