// Houten tikjes, met code gemaakt (geen geluidsbestanden).
let ctx = null, ruis = null, laatst = 0
export const stil = { aan: false, stekky: false }   // aan: uitgezet in dit spel; stekky: uitgezet in het ☰-menu van Stekky
const isStil = () => stil.aan || stil.stekky
let na = null
export const naGeluid = f => { na = f }
export function ontgrendel() {
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume() } catch { /* geen geluid */ }
}
function tik(hoog, hard, lang = 0.09, wacht = 0) {
  if (!ctx || isStil() || ctx.state !== 'running') return
  if (!ruis) { ruis = ctx.createBuffer(1, 2205, 44100); const d = ruis.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3 }
  const t = ctx.currentTime + wacht, uit = ctx.createGain(); uit.connect(ctx.destination); uit.gain.setValueAtTime(hard, t); uit.gain.exponentialRampToValueAtTime(0.0008, t + lang)
  for (const [f, v] of [[1, 0.7], [2.71, 0.3]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hoog * f * 1.12, t); o.frequency.exponentialRampToValueAtTime(hoog * f, t + 0.02); g.gain.value = v; o.connect(g).connect(uit); o.start(t); o.stop(t + lang) }
  const b = ctx.createBufferSource(), f = ctx.createBiquadFilter(); b.buffer = ruis; f.type = 'bandpass'; f.frequency.value = hoog * 3; f.Q.value = 0.8; b.connect(f).connect(uit); b.start(t)
}
let mot = null
export function motor(v) {   // zacht houten geratel van de auto
  if (!ctx || ctx.state !== 'running') return
  if (!mot) { const o = ctx.createOscillator(), l = ctx.createOscillator(), d = ctx.createGain(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'triangle'; l.type = 'square'; d.gain.value = 0.5; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 520; const t = ctx.createGain(); t.gain.value = 0.5; l.connect(d).connect(t.gain); o.connect(t).connect(f).connect(g).connect(ctx.destination); o.start(); l.start(); mot = { o, l, g } }
  const t = ctx.currentTime; mot.o.frequency.setTargetAtTime(62 + v * 9, t, 0.1); mot.l.frequency.setTargetAtTime(5 + v * 2.2, t, 0.1); mot.g.gain.setTargetAtTime(isStil() || !v ? 0 : 0.05 + Math.min(0.05, v * 0.006), t, 0.12)
}
export function bots(snel, groot) {
  const nu = performance.now(); if (nu - laatst < 22) return; laatst = nu
  tik((820 - groot * 130) * (0.88 + Math.random() * 0.26), Math.min(0.4, 0.035 * snel), 0.07 + groot * 0.02)
}
export function geluid(n) {
  na?.(n)
  if (n === 'plaats') tik(560, 0.28); else if (n === 'til') tik(760, 0.16, 0.06); else if (n === 'hak') { tik(300, 0.3, 0.07); tik(480, 0.16, 0.06, 0.045) }
  else if (n === 'nee') tik(170, 0.22, 0.12); else if (n === 'pluk') tik(930, 0.2, 0.08); else if (n === 'gooi') tik(240, 0.2, 0.1)
  else if (n === 'plons') { tik(190, 0.3, 0.16); tik(520, 0.14, 0.12, 0.06); tik(340, 0.12, 0.14, 0.13) } else if (n === 'knal') { tik(70, 0.7, 0.5); tik(130, 0.5, 0.35, 0.03); tik(330, 0.35, 0.12, 0.09); tik(250, 0.3, 0.12, 0.19); tik(410, 0.2, 0.1, 0.3) }
  else if (n === 'klaar') [660, 830, 990, 1320].forEach((f, i) => tik(f, 0.24, 0.22, i * 0.075))
}
// De stemmen van de dieren: [golf, [toon begin, toon eind], lengte, trilling, hoe vaak, filter]
const STEM = { draak: ['sawtooth', [150, 62], 1.2, 23, 1, 900], reus: ['sawtooth', [95, 52], 0.9, 13, 1, 420], skelet: ['square', [1250, 900], 0.035, 0, 5, 3200], skeletridder: ['square', [1000, 700], 0.045, 0, 4, 2600], ridder: ['square', [300, 180], 0.1, 0, 2, 1200], worm: ['sawtooth', [620, 240], 0.22, 26, 1, 1500], koe: ['sawtooth', [165, 118], 0.95, 4, 1, 480], schaap: ['sawtooth', [430, 360], 0.6, 11, 1, 1500], varken: ['sawtooth', [210, 130], 0.13, 30, 3, 700], kip: ['square', [880, 620], 0.07, 0, 3, 1900], paard: ['sawtooth', [980, 380], 0.75, 14, 1, 1700], hond: ['sawtooth', [420, 190], 0.11, 0, 2, 1100], eend: ['square', [420, 300], 0.13, 20, 2, 1300], hert: ['triangle', [300, 220], 0.25, 6, 1, 800], konijn: ['triangle', [900, 1200], 0.05, 0, 2, 2500], vis: ['sine', [300, 700], 0.08, 0, 2, 2000] }
export function roep(n, hard = 1) {
  const s = STEM[n]; if (!s || !ctx || isStil() || ctx.state !== 'running' || hard <= 0) return; const [golf, [a, b], lang, tril, keer, top] = s, h = 0.94 + Math.random() * 0.12
  for (let i = 0; i < keer; i++) {
    const t = ctx.currentTime + i * (lang + 0.07), o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = golf; o.frequency.setValueAtTime(a * h, t); o.frequency.exponentialRampToValueAtTime(b * h, t + lang); f.type = 'lowpass'; f.frequency.setValueAtTime(top * 0.5, t); f.frequency.linearRampToValueAtTime(top, t + lang * 0.3); f.frequency.linearRampToValueAtTime(top * 0.5, t + lang)
    if (tril) { const l = ctx.createOscillator(), d = ctx.createGain(); l.frequency.value = tril; d.gain.value = a * 0.07; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + lang) }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1 * hard, t + Math.min(0.04, lang * 0.3)); g.gain.exponentialRampToValueAtTime(0.0005, t + lang); o.connect(f).connect(g).connect(ctx.destination); o.start(t); o.stop(t + lang)
  }
}
