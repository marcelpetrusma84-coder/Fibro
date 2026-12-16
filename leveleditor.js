// leveleditor.js (v1, 16 dec 2026, Marcel) - de leveleditor voor platformspellen (zoals een "maker"-spel): tegels en
// objecten op een rooster zetten, op de telefoon én op de computer. Het rekenwerk staat in levelbewerk.js; het level is
// tekst voor de platformmotor (platformmotor.js). Gebruikt door Stekky Studio (studio-level-ui.js, 🧱 Leveleditor) en in
// een spel zelf (Sprongbot: 🛠️ Bouw je eigen level). Uitleg: BLAUWDRUK-PLATFORM.md.
//
// In gewone woorden:
//   - Bovenaan de stenen en objecten (een vaste lijst per spel: `palet`), de gum en ✋ schuiven.
//   - Telefoon: tik of sleep met één vinger = tekenen; met twee vingers schuif je het level en zoom je in en uit.
//     Met ✋ schuif je ook met één vinger.
//   - Computer: linkermuisknop = tekenen, rechtermuisknop = gummen, middelste knop of spatie + slepen = schuiven,
//     scrollwiel = schuiven (Ctrl + scrollwiel = zoomen), Ctrl+Z / Ctrl+Y = ongedaan maken / opnieuw.
//   - ↶ ↷ ongedaan maken en opnieuw, ↔ en ↕ het level breder/smaller en hoger/lager.
//   - Onderaan zie je of het level klopt (een begin en een deur) en of de deur te halen is (`kanGehaald`, bijvoorbeeld
//     uitTeSpelen uit platformmotor.js). ▶ Uitproberen roept `opSpelen(kaart)` aan.
//
//   const ed = maakLevelEditor(houder, { kaart, palet, T, tekenTegel, kanGehaald, opSpelen, opVerander })
//     palet:      [{ teken: '#', naam: 'Muur', icoon: '🧱' }, ...]   (teken uit levelbewerk.js TEKENS)
//     tekenTegel: (ctx, teken, x, y, p, { tx, ty, raster }) => true als het spel hem zelf tekende (eigen plaatjes);
//                 anders tekent de editor een eenvoudige vorm
//     kanGehaald: kaart => true/false (mag even duren: de editor wacht tot je stopt met tekenen)
//     speelTekst: de tekst op de speelknop (standaard ▶ Uitproberen)
//     vasteHoogte: het level is altijd zo hoog (geen ↕); thema: gaat mee naar tekenTegel (ed.zetThema(t) verandert het)
//     achtergrond: (ctx, b, h, schuif, thema) tekent de achtergrond van het spel achter het level
//     De tegels die je mag zetten komen uit het palet (plus leeg).
//   ed.kaart() -> rijen   ed.zet(rijen)   ed.vernietig()   ed.el
import * as L from './levelbewerk.js?v=1'

const T0 = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  'Gum': 'Eraser', 'Schuiven': 'Move', 'Ongedaan maken': 'Undo', 'Opnieuw': 'Redo', 'Breedte': 'Width', 'Hoogte': 'Height',
  '▶ Uitproberen': '▶ Try it', '✅ Klopt: het einde is te halen': '✅ All good: the end can be reached',
  '⚠️ Het einde is (nog) niet te halen': '⚠️ The end cannot be reached (yet)', 'Even kijken…': 'Checking…',
  'Zet een begin neer.': 'Place a start.', 'Zet een deur neer.': 'Place a door.', 'Er is meer dan één begin.': 'There is more than one start.',
  'Er is meer dan één deur.': 'There is more than one door.', 'Het level is te klein of te groot.': 'The level is too small or too big.',
  'Muur': 'Wall', 'Plank': 'Platform', 'Stekels': 'Spikes', 'Munt': 'Coin', 'Vijand': 'Enemy', 'Deur': 'Door', 'Begin': 'Start',
  'Twee vingers: schuiven en zoomen': 'Two fingers: move and zoom',
  'Rechtermuisknop = gum · scrollwiel = schuiven · Ctrl + scrollwiel = zoomen': 'Right mouse button = eraser · scroll wheel = move · Ctrl + scroll wheel = zoom',
})

// het standaardpalet: alles wat de platformmotor kent
export const PALET = [
  { teken: '#', naam: 'Muur', icoon: '🧱' }, { teken: '-', naam: 'Plank', icoon: '➖' }, { teken: '^', naam: 'Stekels', icoon: '🔺' },
  { teken: 'o', naam: 'Munt', icoon: '🪙' }, { teken: 'x', naam: 'Vijand', icoon: '👾' }, { teken: 'S', naam: 'Begin', icoon: '🤖' },
  { teken: 'D', naam: 'Deur', icoon: '🚪' },
]

function zetStijl() {
  if (document.getElementById('lvedStijl')) return
  const st = document.createElement('style'); st.id = 'lvedStijl'
  st.textContent = `
  .lved{display:flex;flex-direction:column;gap:6px;width:100%;height:100%;min-height:0;color:#fff;font:14px system-ui,sans-serif;user-select:none;-webkit-user-select:none}
  .lved-balk{display:flex;gap:6px;overflow-x:auto;padding:2px;scrollbar-width:thin;flex:0 0 auto}
  .lved-palet{flex-wrap:wrap;overflow:visible}
  .lved-balk button{flex:0 0 auto;min-width:46px;height:46px;border:2px solid transparent;border-radius:12px;background:#2b1050;color:#fff;font:inherit;font-size:20px;cursor:pointer;padding:0 8px}
  .lved-balk button.aan{border-color:#c084fc;background:#8b3fd1}
  .lved-balk button:disabled{opacity:.35}
  .lved-balk .lved-tekst{font-size:14px;font-weight:700}
  .lved-maat{display:flex;align-items:center;gap:4px;flex:0 0 auto;background:#2b1050;border-radius:12px;padding:0 4px}
  .lved-maat button{min-width:36px;height:40px;font-size:18px;background:transparent}
  .lved-maat span{min-width:44px;text-align:center;font-size:13px}
  .lved-veld{position:relative;flex:1 1 auto;min-height:200px;border-radius:12px;overflow:hidden;background:#12061f;touch-action:none}
  .lved-veld canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  .lved-tip{position:absolute;left:8px;bottom:6px;font-size:11px;opacity:.6;pointer-events:none}
  .lved-onder{display:flex;gap:8px;align-items:center;flex-wrap:wrap;flex:0 0 auto}
  .lved-status{flex:1 1 180px;font-size:13px;line-height:1.3}
  .lved-status.fout{color:#fca5a5}
  .lved-speel{height:46px;padding:0 18px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:16px;cursor:pointer}
  `
  document.head.appendChild(st)
}

// eenvoudige vormen in de kleuren van Stekky (als het spel geen eigen plaatje tekent)
export function tekenSimpel(ctx, c, x, y, p, raster, tx, ty) {
  if (c === '#') {
    const boven = !raster[ty - 1] || raster[ty - 1][tx] !== '#'
    ctx.fillStyle = '#351a63'; ctx.fillRect(x, y, p, p)
    ctx.fillStyle = '#2a1350'; ctx.fillRect(x, y + p * 0.85, p, p * 0.15)
    if (boven) { ctx.fillStyle = '#8b3fd1'; ctx.fillRect(x, y, p, p * 0.18) }
  } else if (c === '-') {
    ctx.fillStyle = '#6a2bab'; ctx.fillRect(x, y + p * 0.06, p, p * 0.28); ctx.fillStyle = '#c084fc'; ctx.fillRect(x, y, p, p * 0.16)
  } else if (c === '^') {
    ctx.fillStyle = '#e9e3ff'; ctx.beginPath()
    for (let i = 0; i < 3; i++) { ctx.moveTo(x + i * p / 3, y + p); ctx.lineTo(x + (i + 0.5) * p / 3, y + p * 0.35); ctx.lineTo(x + (i + 1) * p / 3, y + p) }
    ctx.fill()
  } else if (c === 'o') {
    ctx.fillStyle = '#b7791f'; ctx.beginPath(); ctx.arc(x + p / 2, y + p / 2, p * 0.3, 0, 7); ctx.fill()
    ctx.fillStyle = '#fcd34d'; ctx.beginPath(); ctx.arc(x + p / 2, y + p / 2, p * 0.21, 0, 7); ctx.fill()
  } else if (c === 'x') {
    ctx.fillStyle = '#ff5d7a'; ctx.beginPath(); ctx.roundRect(x + p * 0.08, y + p * 0.34, p * 0.84, p * 0.66, p * 0.25); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.fillRect(x + p * 0.3, y + p * 0.5, p * 0.12, p * 0.14); ctx.fillRect(x + p * 0.58, y + p * 0.5, p * 0.12, p * 0.14)
  } else if (c === 'D') {
    ctx.fillStyle = '#14532d'; ctx.fillRect(x + p * 0.05, y - p * 0.95, p * 0.9, p * 1.95)
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = Math.max(2, p * 0.08); ctx.strokeRect(x + p * 0.05, y - p * 0.95, p * 0.9, p * 1.95)
  } else if (c === 'S') {
    ctx.fillStyle = '#c084fc'; ctx.beginPath(); ctx.roundRect(x + p * 0.16, y + p * 0.12, p * 0.68, p * 0.86, p * 0.16); ctx.fill()
    ctx.fillStyle = '#5ee7e0'; ctx.fillRect(x + p * 0.3, y + p * 0.32, p * 0.4, p * 0.16)
  }
}

export function maakLevelEditor(houder, { kaart, palet = PALET, T = T0, tekenTegel = null, kanGehaald = null, opSpelen = null, opVerander = null, speelTekst = '', vasteHoogte = 0, thema = '', achtergrond = null } = {}) {
  const tekens = L.tekensVan(palet)
  zetStijl()
  const el = document.createElement('div'); el.className = 'lved'
  el.innerHTML = '<div class="lved-balk lved-palet" role="toolbar"></div>'
    + '<div class="lved-balk lved-acties"></div>'
    + '<div class="lved-veld"><canvas></canvas><div class="lved-tip"></div></div>'
    + '<div class="lved-onder"><div class="lved-status" aria-live="polite"></div>' + (opSpelen ? '<button type="button" class="lved-speel"></button>' : '') + '</div>'
  houder.append(el)
  const veld = el.querySelector('.lved-veld'), canvas = veld.querySelector('canvas'), ctx = canvas.getContext('2d')
  const statusEl = el.querySelector('.lved-status')
  const muis = !!(window.matchMedia && matchMedia('(pointer: fine)').matches)
  el.querySelector('.lved-tip').textContent = muis ? T('Rechtermuisknop = gum · scrollwiel = schuiven · Ctrl + scrollwiel = zoomen') : T('Twee vingers: schuiven en zoomen')

  let raster = L.naarRaster(kaart && kaart.length ? kaart : L.leegLevel())
  const gesch = L.maakGeschiedenis(150)
  let gekozen = palet[0].teken, gereedschap = 'teken'   // teken | gum | hand
  let p = 32, camX = 0, camY = 0, dpr = 1, wijs = null
  const B = () => raster[0].length, H = () => raster.length

  // ---- knoppen ----
  const knop = (ouder, inhoud, titel, klik) => {
    const k = document.createElement('button'); k.type = 'button'; k.innerHTML = inhoud; k.title = titel; k.setAttribute('aria-label', titel)
    k.addEventListener('click', e => { e.preventDefault(); klik() }); ouder.append(k); return k
  }
  const paletEl = el.querySelector('.lved-palet'), actieEl = el.querySelector('.lved-acties')
  const paletKnoppen = palet.map(x => { const k = knop(paletEl, x.icoon, T(x.naam), () => kies('teken', x.teken)); k.dataset.teken = x.teken; return k })
  const gumKnop = knop(paletEl, '🧽', T('Gum'), () => kies('gum'))
  const handKnop = knop(paletEl, '✋', T('Schuiven'), () => kies('hand'))
  const terugKnop = knop(actieEl, '↶', T('Ongedaan maken'), ongedaan)
  const vooruitKnop = knop(actieEl, '↷', T('Opnieuw'), opnieuw)
  const maatKnop = (teken, titel, wat) => {
    const doos = document.createElement('div'); doos.className = 'lved-maat'
    knop(doos, '−', titel + ' −', () => maat(wat, -1))
    const s = document.createElement('span'); doos.append(s)
    knop(doos, '+', titel + ' +', () => maat(wat, 1))
    doos.title = titel; actieEl.append(doos); return s
  }
  const breedEl = maatKnop('↔', T('Breedte'), 'b'), hoogEl = maatKnop('↕', T('Hoogte'), 'h')
  if (vasteHoogte) hoogEl.parentElement.style.display = 'none'   // een spel met een vaste hoogte (Runner & Gunner)
  const speelKnop = el.querySelector('.lved-speel')
  if (speelKnop) { speelKnop.textContent = speelTekst || T('▶ Uitproberen'); speelKnop.onclick = () => opSpelen(api.kaart()) }

  function kies(soort, teken) {
    gereedschap = soort; if (teken) gekozen = teken
    paletKnoppen.forEach(k => k.classList.toggle('aan', soort === 'teken' && k.dataset.teken === gekozen))
    gumKnop.classList.toggle('aan', soort === 'gum'); handKnop.classList.toggle('aan', soort === 'hand')
    veld.style.cursor = soort === 'hand' ? 'grab' : 'crosshair'
  }
  function knoppen() {
    terugKnop.disabled = !gesch.kanOngedaan(); vooruitKnop.disabled = !gesch.kanOpnieuw()
    breedEl.textContent = '↔ ' + B(); hoogEl.textContent = '↕ ' + H()
  }

  // ---- veranderen ----
  let controleKlok = 0, controleNr = 0
  function veranderd() {
    knoppen(); teken()
    const rijen = api.kaart()
    if (opVerander) opVerander(rijen)
    const fouten = L.controleer(rijen, { tekens })
    clearTimeout(controleKlok)
    if (fouten.length) { status(fouten.map(f => T(f)).join(' '), true); return }
    if (!kanGehaald) { status('✅', false); return }
    status(T('Even kijken…'), false)
    const nr = ++controleNr
    controleKlok = setTimeout(() => { if (nr !== controleNr) return; const ok = kanGehaald(rijen); status(ok ? T('✅ Klopt: het einde is te halen') : T('⚠️ Het einde is (nog) niet te halen'), !ok) }, 450)
  }
  function status(t, fout) { statusEl.textContent = t; statusEl.classList.toggle('fout', !!fout); el.dataset.status = fout ? 'fout' : 'goed' }
  function ongedaan() { const r = gesch.ongedaan(api.kaart()); if (r) { raster = L.naarRaster(r); veranderd() } }
  function opnieuw() { const r = gesch.opnieuw(api.kaart()); if (r) { raster = L.naarRaster(r); veranderd() } }
  function maat(wat, d) {
    const stap = wat === 'b' ? 5 : 1
    const nb = wat === 'b' ? B() + d * stap : B(), nh = wat === 'h' ? H() + d : H()
    const nieuw = L.veranderMaat(raster, nb, nh)
    if (nieuw.length === H() && nieuw[0].length === B()) return
    gesch.bewaar(api.kaart()); if (wat === 'h') camY += (nieuw.length - H()) * p
    raster = nieuw; houdBinnen(); veranderd()
  }

  // ---- tekenen ----
  function teken() {
    const b = canvas.width, h = canvas.height
    ctx.fillStyle = '#12061f'; ctx.fillRect(0, 0, b, h)
    const x0 = -camX, y0 = -camY
    ctx.fillStyle = '#1a0a2e'; ctx.fillRect(x0, y0, B() * p, H() * p)
    if (achtergrond) {   // de achtergrond van het spel (bijvoorbeeld het gebied van Runner & Gunner), alleen achter het level
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, B() * p, H() * p); ctx.clip(); ctx.translate(x0, y0)
      try { achtergrond(ctx, B() * p, H() * p, 0, thema) } catch (e) {}
      ctx.restore()
    }
    // rooster
    ctx.strokeStyle = 'rgba(192,132,252,.12)'; ctx.lineWidth = 1; ctx.beginPath()
    for (let x = 0; x <= B(); x++) { const sx = Math.round(x0 + x * p) + 0.5; ctx.moveTo(sx, y0); ctx.lineTo(sx, y0 + H() * p) }
    for (let y = 0; y <= H(); y++) { const sy = Math.round(y0 + y * p) + 0.5; ctx.moveTo(x0, sy); ctx.lineTo(x0 + B() * p, sy) }
    ctx.stroke()
    const tx0 = Math.max(0, Math.floor(camX / p)), ty0 = Math.max(0, Math.floor(camY / p))
    const tx1 = Math.min(B() - 1, Math.floor((camX + b) / p)), ty1 = Math.min(H() - 1, Math.floor((camY + h) / p) + 1)
    const later = []
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const c = raster[ty][tx]; if (c === L.LEEG) continue
      if (c === 'D' || c === 'S' || c === 'x') { later.push([c, tx, ty]); continue }   // die steken uit: als laatste
      const x = Math.floor(x0 + tx * p), y = Math.floor(y0 + ty * p)
      if (!(tekenTegel && tekenTegel(ctx, c, x, y, Math.ceil(p), { tx, ty, raster, thema }))) tekenSimpel(ctx, c, x, y, Math.ceil(p), raster, tx, ty)
    }
    for (const [c, tx, ty] of later) {
      const x = Math.floor(x0 + tx * p), y = Math.floor(y0 + ty * p)
      if (!(tekenTegel && tekenTegel(ctx, c, x, y, Math.ceil(p), { tx, ty, raster, thema }))) tekenSimpel(ctx, c, x, y, Math.ceil(p), raster, tx, ty)
    }
    // de onderkant: daar val je eruit
    ctx.fillStyle = 'rgba(255,93,122,.35)'; ctx.fillRect(x0, y0 + H() * p, B() * p, Math.max(2, p * 0.08))
    if (wijs && gereedschap !== 'hand') {
      ctx.strokeStyle = gereedschap === 'gum' ? '#fca5a5' : '#fff'; ctx.lineWidth = 2
      ctx.strokeRect(x0 + wijs.tx * p + 1, y0 + wijs.ty * p + 1, p - 2, p - 2)
    }
  }
  function grootte() {
    const r = veld.getBoundingClientRect(), oudDpr = dpr
    dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr))
    p = p / oudDpr * dpr
    houdBinnen(); teken()
  }
  function houdBinnen() {
    const marge = p * 2
    camX = Math.max(-marge, Math.min(B() * p - canvas.width + marge, camX))
    camY = Math.max(-marge, Math.min(H() * p - canvas.height + marge, camY))
    if (B() * p + 2 * marge < canvas.width) camX = (B() * p - canvas.width) / 2
    if (H() * p + 2 * marge < canvas.height) camY = (H() * p - canvas.height) / 2
  }
  function zoom(f, cx, cy) {   // cx, cy in canvaspixels
    const np = Math.max(14 * dpr, Math.min(72 * dpr, p * f)); if (np === p) return
    const wx = (cx + camX) / p, wy = (cy + camY) / p
    p = np; camX = wx * p - cx; camY = wy * p - cy; houdBinnen(); teken()
  }

  // ---- vingers en muis ----
  const vingers = new Map()   // id -> { x, y } in canvaspixels
  let streek = null, schuif = null, knijp = null
  const plek = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr } }
  const vak = q => ({ tx: Math.floor((q.x + camX) / p), ty: Math.floor((q.y + camY) / p) })
  function verf(van, naar, wat) {
    let ander = false
    for (const [tx, ty] of L.lijn(van.tx, van.ty, naar.tx, naar.ty)) {
      if (!raster[ty] || tx < 0 || tx >= B()) continue
      if (raster[ty][tx] === wat) continue
      if (!streek.bewaard) { gesch.bewaar(api.kaart()); streek.bewaard = true }
      if (L.zet(raster, tx, ty, wat, tekens)) ander = true
      if (L.UNIEK.includes(wat)) break   // een begin of deur: één vakje
    }
    if (ander) veranderd(); else teken()
  }
  let spatie = false
  veld.addEventListener('pointerdown', e => {
    e.preventDefault()
    try { veld.setPointerCapture(e.pointerId) } catch (x) {}
    const q = plek(e); vingers.set(e.pointerId, q)
    if (vingers.size === 2) {   // tweede vinger: niet tekenen, maar schuiven en zoomen
      if (streek && streek.bewaard) { const r = gesch.ongedaan(api.kaart()); if (r) { raster = L.naarRaster(r); veranderd() } }
      streek = null
      const [a, b] = [...vingers.values()]
      knijp = { afstand: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
      return
    }
    if (vingers.size > 2) return
    const hand = gereedschap === 'hand' || e.button === 1 || spatie
    if (hand) { schuif = { x: q.x, y: q.y }; veld.style.cursor = 'grabbing'; return }
    const wat = e.button === 2 || gereedschap === 'gum' ? L.LEEG : gekozen
    const v = vak(q); streek = { wat, laatst: v, bewaard: false }
    verf(v, v, wat)
  })
  veld.addEventListener('pointermove', e => {
    const q = plek(e)
    if (!vingers.has(e.pointerId)) { if (e.pointerType === 'mouse') { wijs = vak(q); teken() } return }
    vingers.set(e.pointerId, q)
    if (knijp && vingers.size >= 2) {
      const [a, b] = [...vingers.values()]
      const afstand = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
      camX -= mx - knijp.mx; camY -= my - knijp.my
      if (knijp.afstand > 10) zoom(afstand / knijp.afstand, mx, my)
      knijp = { afstand, mx, my }; houdBinnen(); teken(); return
    }
    if (schuif) { camX -= q.x - schuif.x; camY -= q.y - schuif.y; schuif = q; houdBinnen(); teken(); return }
    if (streek) { const v = vak(q); if (v.tx !== streek.laatst.tx || v.ty !== streek.laatst.ty) { verf(streek.laatst, v, streek.wat); streek.laatst = v } }
    if (e.pointerType === 'mouse') { wijs = vak(q); teken() }
  })
  const los = e => {
    vingers.delete(e.pointerId)
    if (vingers.size < 2) knijp = null
    if (!vingers.size) { streek = null; schuif = null; kies(gereedschap) }
  }
  veld.addEventListener('pointerup', los); veld.addEventListener('pointercancel', los)
  veld.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !vingers.size) { wijs = null; teken() } })
  veld.addEventListener('contextmenu', e => e.preventDefault())
  veld.addEventListener('wheel', e => {
    e.preventDefault()
    const q = plek(e)
    if (e.ctrlKey || e.metaKey) zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, q.x, q.y)
    else { camX += (e.shiftKey ? e.deltaY : e.deltaX) * dpr; camY += (e.shiftKey ? 0 : e.deltaY) * dpr; houdBinnen(); teken() }
  }, { passive: false })
  const toets = e => {
    if (!el.isConnected || (e.target && e.target.closest && e.target.closest('input,textarea,select'))) return
    if (e.key === ' ') { spatie = e.type === 'keydown'; if (e.type === 'keydown') e.preventDefault(); return }
    if (e.type !== 'keydown') return
    const k = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? opnieuw() : ongedaan() }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); opnieuw() }
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      camX += ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0) * p * 2; camY += ({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0) * p * 2
      houdBinnen(); teken()
    }
  }
  window.addEventListener('keydown', toets); window.addEventListener('keyup', toets)
  const ro = new ResizeObserver(grootte); ro.observe(veld)

  const api = {
    el,
    kaart: () => L.naarRijen(raster),
    zet(rijen, { wisGeschiedenis = true } = {}) {
      raster = L.naarRaster(rijen && rijen.length ? rijen : L.leegLevel())
      if (wisGeschiedenis) gesch.wis()
      camX = 0; camY = H() * p - canvas.height + p; houdBinnen(); veranderd()
    },
    kies: teken => kies('teken', teken),
    zetThema(t) { thema = t || ''; teken() },
    // waar een vakje op het scherm staat (css-pixels in het veld; voor tests)
    plekVan: (tx, ty) => ({ x: ((tx + 0.5) * p - camX) / dpr, y: ((ty + 0.5) * p - camY) / dpr }),
    vernietig() { ro.disconnect(); clearTimeout(controleKlok); window.removeEventListener('keydown', toets); window.removeEventListener('keyup', toets); el.remove() },
  }
  kies('teken', gekozen)
  grootte(); api.zet(L.naarRijen(raster))
  // eigen plaatjes van het spel komen misschien nog binnen: de eerste seconden af en toe opnieuw tekenen
  if (tekenTegel) { let n = 0; const klok = setInterval(() => { if (!el.isConnected || ++n > 15) clearInterval(klok); else teken() }, 400) }
  return api
}
