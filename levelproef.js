// levelproef.js (v1, 16 dec 2026, Marcel) - een level meteen uitproberen, los van het spel: voor de 🧱 Leveleditor in
// Stekky Studio (studio-level-ui.js). Lopen en springen met de platformmotor (platformmotor.js), besturen met je vinger
// (platformvinger.js: schuiven = lopen, tik = springen) of met de pijltjes en spatie. Uitleg: BLAUWDRUK-PLATFORM.md.
//
// In gewone woorden: een scherm over de editor heen. Val je af, dan begin je meteen opnieuw. Bij de deur: 🎉 Gehaald!
// met ↻ Opnieuw en ✕ Terug. Er zijn geen punten of levens: het gaat alleen om "kan je erdoor?".
//
//   const proef = speelLevel(houder, kaart, { T, tekenTegel, opDicht })   -> { dicht(), wereld() }
//     tekenTegel: dezelfde als bij leveleditor.js (eigen plaatjes van het spel); anders eenvoudige vormen
import { leesLevel, maakWereld, stap, camera, tegel, SPELER, VIJAND } from './platformmotor.js?v=1'
import { maakVingers } from './platformvinger.js?v=1'
import { tekenSimpel } from './leveleditor.js?v=1'

const T0 = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  '🎉 Gehaald!': '🎉 You made it!', '↻ Opnieuw': '↻ Again', '✕ Terug': '✕ Back', 'Au! Nog een keer.': 'Ouch! Try again.',
  'Schuif = lopen · tik = springen': 'Slide = walk · tap = jump',
})

export function speelLevel(houder, kaart, { T = T0, tekenTegel = null, opDicht = null } = {}) {
  const lv = leesLevel(kaart)
  const el = document.createElement('div')
  el.className = 'lvp'
  el.style.cssText = 'position:fixed;inset:0;z-index:10050;background:#1a0a2e;touch-action:none;user-select:none;-webkit-user-select:none;color:#fff;font:15px system-ui,sans-serif'
  el.innerHTML = '<canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>'
    + '<div class="lvp-tip" style="position:absolute;top:20px;left:14px;opacity:.75;font-size:13px;pointer-events:none"></div>'
    + '<div class="lvp-bord" style="position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(10,4,22,.75)">'
    + '<h2 style="margin:0;font-size:30px"></h2><button type="button" class="lvp-opnieuw" style="height:50px;padding:0 24px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:17px"></button></div>'
    + '<button type="button" class="lvp-dicht" style="position:absolute;top:12px;right:12px;height:44px;padding:0 14px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:700"></button>'
  houder.append(el)
  const canvas = el.querySelector('canvas'), ctx = canvas.getContext('2d'), bord = el.querySelector('.lvp-bord')
  el.querySelector('.lvp-dicht').textContent = T('✕ Terug')
  el.querySelector('.lvp-opnieuw').textContent = T('↻ Opnieuw')
  el.querySelector('.lvp-tip').textContent = T('Schuif = lopen · tik = springen')
  bord.querySelector('h2').textContent = T('🎉 Gehaald!')

  let w = maakWereld(lv), vorige = 0, raf = 0, P = 32, dpr = 1, klaar = false, au = 0
  const vingers = maakVingers()
  const toetsen = { links: false, rechts: false, spring: false }; let springTik = false
  const raster = lv.rijen

  function maat() {
    const r = canvas.getBoundingClientRect(); dpr = window.stekkyLicht && window.stekkyLicht.aan ? 1 : Math.min(2, window.devicePixelRatio || 1)   // lichte stand: gewone scherpte (18 dec 2026)
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr))
    P = Math.max(22, Math.min(r.width / 11, r.height / 11)) * dpr
  }
  const tegelOp = (c, x, y, tx, ty) => { if (!(tekenTegel && tekenTegel(ctx, c, x, y, Math.ceil(P), { tx, ty, raster }))) tekenSimpel(ctx, c, x, y, Math.ceil(P), raster, tx, ty) }
  function teken() {
    const b = canvas.width, h = canvas.height
    ctx.fillStyle = '#1a0a2e'; ctx.fillRect(0, 0, b, h)
    const cam = camera(w, b / P, h / P, { onder: 0.6 })
    const sx = x => Math.floor((x - cam.x) * P), sy = y => Math.floor((y - cam.y) * P)
    for (let ty = Math.floor(cam.y); ty < cam.y + h / P + 1; ty++) for (let tx = Math.floor(cam.x); tx < cam.x + b / P + 1; tx++) {
      const c = tegel(lv, tx, ty)
      if (c === '#' || c === '-' || c === '^') { if (ty >= 0 && ty < lv.h && tx >= 0 && tx < lv.b) tegelOp(c, sx(tx), sy(ty), tx, ty) }
    }
    if (lv.deur) tegelOp('D', sx(lv.deur.x - 0.5), sy(lv.deur.y - 1), Math.floor(lv.deur.x), Math.floor(lv.deur.y - 1))
    w.munten.forEach(m => { if (!m.weg) tegelOp('o', sx(m.x - 0.5), sy(m.y - 0.5), 0, 0) })
    w.vijanden.forEach(v => { if (!v.dood) tegelOp('x', sx(v.x - 0.5), sy(v.y - 1), 0, 0) })
    const s = w.speler
    if (!(au > 0 && Math.floor(au * 10) % 2)) tegelOp('S', sx(s.x - 0.5), sy(s.y - 1), 0, 0)
    if (au > 0) { ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(16 * dpr)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(T('Au! Nog een keer.'), b / 2, h * 0.3) }
  }
  function lus(nu) {
    if (!el.isConnected) return
    const dt = vorige ? Math.min(0.05, (nu - vorige) / 1000) : 0; vorige = nu
    if (!klaar) {
      const v = vingers.invoer()
      stap(w, dt, { links: toetsen.links || v.links, rechts: toetsen.rechts || v.rechts, spring: toetsen.spring || springTik || v.spring })
      springTik = false
      if (au > 0) au = Math.max(0, au - dt)
      if (w.klaar) { klaar = true; bord.style.display = 'flex'; vingers.allesLos() }
      else if (w.dood) { w = maakWereld(lv); au = 1.2 }
    }
    teken()
    raf = requestAnimationFrame(lus)
  }
  function opnieuw() { w = maakWereld(lv); klaar = false; au = 0; bord.style.display = 'none'; vingers.allesLos() }
  const plek = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  canvas.addEventListener('pointerdown', e => { const p = plek(e); vingers.neer(e.pointerId, p.x, p.y); try { canvas.setPointerCapture(e.pointerId) } catch (x) {} e.preventDefault() })
  canvas.addEventListener('pointermove', e => { const p = plek(e); vingers.beweeg(e.pointerId, p.x, p.y) })
  canvas.addEventListener('pointerup', e => vingers.op(e.pointerId))
  canvas.addEventListener('pointercancel', e => vingers.weg(e.pointerId))
  const toets = e => {
    const aan = e.type === 'keydown'
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) toetsen.links = aan
    else if (['ArrowRight', 'd', 'D'].includes(e.key)) toetsen.rechts = aan
    else if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { toetsen.spring = aan; if (aan && !e.repeat) springTik = true }
    else if (aan && e.key === 'Escape') api.dicht()
    else return
    e.preventDefault(); e.stopPropagation()
  }
  window.addEventListener('keydown', toets, true); window.addEventListener('keyup', toets, true)
  el.querySelector('.lvp-opnieuw').onclick = opnieuw
  el.querySelector('.lvp-dicht').onclick = () => api.dicht()
  const ro = new ResizeObserver(maat); ro.observe(canvas)
  const api = {
    wereld: () => w,
    dicht() { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', toets, true); window.removeEventListener('keyup', toets, true); el.remove(); if (opDicht) opDicht() },
  }
  el.lvpProef = api   // voor de browsertest (proef449)
  maat(); raf = requestAnimationFrame(lus)
  return api
}
