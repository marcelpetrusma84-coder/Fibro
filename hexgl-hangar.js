// hexgl-hangar.js (29 dec 2026, Marcel) - je voertuig kiezen in HexGP 🏁, in een hangar naar Marcels eigen ontwerp: het schip zweeft
// draaiend boven een platform, met pijlen links en rechts, de eigenschappen in bolletjes, en je lak en sticker.
//
//   const hangar = maakHangar(doos, { basis, klein, feisar, schipVan…, tik })
//     basis()    het adres van vendor/hexgl/        klein()  true = de kleine plaatjes (lage kwaliteit)
//     feisar()   { geo, beeld, neon } van de Feisar, of null zolang HexGL nog laadt
//     slot(ding) '' als een lak of sticker vrij is, anders hoe je hem krijgt
//     tik(ok)    geluid en trillen bij een tik
//   hangar.open({ keuze: { schip, lak, sticker }, stap, opLak(soort, id), opKies(id), opTerug() })
//   hangar.dicht(), hangar.isOpen(), hangar.toets(e) (pijltjes, Enter, Escape; true = gebruikt), hangar.stand() (voor de browsertest)
// Een eigen doorzichtig WebGL-doek over het plaatje van de hangar. Hij bestaat alleen zolang de hangar open is: in de race kost hij niets.
import * as H from './hexgl.js?v=1'
import { laadModel, modelMesh } from './hexgl-schepen.js?v=1'
import { lakDoek } from './hexgl-lak.js?v=1'
const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Voertuig selectie': 'Vehicle selection', 'Selecteer voertuig': 'Select vehicle', 'Vorig voertuig': 'Previous vehicle', 'Volgend voertuig': 'Next vehicle',
  'Stap {n} van 3': 'Step {n} of 3', 'Snelheid': 'Speed', 'Optrekken': 'Acceleration', 'Bochten': 'Cornering', 'Stevig': 'Sturdy',
  'Lak': 'Paint', 'Sticker': 'Sticker', 'Geen': 'None', 'Een sticker past alleen op de Feisar.': 'A sticker only fits the Feisar.', 'Laden…': 'Loading…',
})
const STIJL = `
.hh{position:absolute;inset:0;z-index:20;display:none;overflow:hidden;background:linear-gradient(#0b141c,#16232d 45%,#0c141b);color:#fff;font-family:inherit;touch-action:none}
.hh.open{display:block}
.hh-foto,.hh-doek{position:absolute;pointer-events:none;max-width:none}
.hh-foto.staand{-webkit-mask:linear-gradient(transparent,#000 14%,#000 84%,transparent);mask:linear-gradient(transparent,#000 14%,#000 84%,transparent)}
.hh-boven{position:absolute;left:0;right:0;top:0;padding:10px 12px;display:flex;align-items:center;gap:10px;pointer-events:none}
.hh-boven button{pointer-events:auto}
.hh-terug{flex:none;width:48px;height:48px;padding:0;border:1px solid #6fd8ff88;border-radius:12px;background:#12283acc;color:#bff0ff;display:grid;place-items:center}
.hh-terug svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.hh-kop{font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#cdeeff;line-height:1.25;text-align:left;text-shadow:0 1px 4px #000}
.hh-kop small{display:block;font-size:12px;font-weight:600;opacity:.8;text-transform:none;letter-spacing:0}
.hh-naam{position:absolute;left:50%;transform:translateX(-50%);top:68px;width:min(560px,94vw);text-align:center;pointer-events:none}
.hh-naam h2{margin:0;font:400 34px/1.1 Audiowide,sans-serif;text-transform:uppercase;letter-spacing:.03em;text-shadow:0 0 16px #4fc8ff,0 2px 6px #000}
.hh-naam p{margin:6px auto 0;display:inline-block;padding:5px 16px;font-size:14px;line-height:1.3;color:#d8f3ff;background:#12283ad9;border:1px solid #6fd8ff66;border-radius:4px 4px 12px 12px}
.hh-pijl{position:absolute;width:60px;height:96px;margin-top:-48px;padding:0;border:0;background:none;touch-action:manipulation;filter:drop-shadow(0 0 8px #38c8ff)}
.hh-pijl svg{width:100%;height:100%;fill:none;stroke-width:9;stroke-linejoin:miter}
.hh-pijl.links{left:2px}.hh-pijl.rechts{right:2px;transform:scaleX(-1)}
.hh-pijl:active{opacity:.6}
.hh-onder{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom,0px));width:min(620px,94vw);display:flex;flex-direction:column;align-items:center;gap:9px}
.hh-vak{box-sizing:border-box;width:100%;padding:10px 14px;background:#12222fe6;border:1px solid #6fd8ff77;border-radius:12px;box-shadow:0 0 18px #38c8ff33}
.hh-cijfers{display:grid;grid-template-columns:1fr 1fr;gap:7px 22px}
.hh-cijfer{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;font-weight:700;color:#e4f6ff}
.hh-bol{display:flex;gap:5px}
.hh-bol i{width:12px;height:12px;border-radius:50%;border:2px solid #8fe4ff;box-sizing:border-box;opacity:.55}
.hh-bol i.aan{background:#8fe9ff;opacity:1;box-shadow:0 0 8px #38c8ff}
.hh-rij{display:flex;gap:8px;width:100%;justify-content:center}
.hh-klein{flex:1 1 0;min-height:48px;padding:4px 10px;border:1px solid #6fd8ff77;border-radius:12px;background:#12283ae6;color:#e4f6ff;font:inherit;font-weight:700;font-size:15px}
.hh-klein.aan{background:#1f5673;border-color:#bff0ff}
.hh-kies{flex:2.2 1 0;min-height:54px;padding:6px 14px;border:2px solid #7fe4ff;border-radius:12px;background:#176084;color:#fff;font:inherit;font-weight:800;font-size:17px;text-transform:uppercase;letter-spacing:.02em;box-shadow:0 0 18px #38c8ff88,-3px 3px 0 -1px #ffb038}
.hh-kleuren{display:flex;gap:9px;justify-content:center;flex-wrap:wrap}
.hh-kleuren button{width:48px;height:48px;border-radius:50%;border:3px solid #ffffff55;padding:0;font-size:22px;line-height:1;background:#1c3345;color:#fff}
.hh-kleuren button.aan{border-color:#fff;box-shadow:0 0 12px #8fe9ff}
.hh-kleuren button.slot{opacity:.55}
.hh-uitleg{margin:8px 0 0;text-align:center;font-size:14px;min-height:1.3em;color:#d8f3ff}
.hh-wacht{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);font-size:15px;color:#bff0ff;pointer-events:none}
@media (max-width:420px){.hh-cijfers{gap:7px 14px}.hh-cijfer{font-size:13px;gap:4px}.hh-bol{gap:3px}.hh-bol i{width:10px;height:10px}}
@media (max-height:480px){.hh-naam{top:8px}.hh-naam h2{font-size:26px}.hh-naam p{margin-top:3px;padding:2px 14px;font-size:13px}.hh-naam{width:min(430px,56vw)}
  .hh-onder{width:min(760px,94vw);gap:6px;bottom:8px}.hh-vak{padding:7px 14px}.hh-cijfers{grid-template-columns:repeat(4,auto);gap:4px 14px}.hh-cijfer{font-size:13px;gap:6px}.hh-bol{gap:3px}.hh-bol i{width:9px;height:9px}.hh-kies{min-height:48px}.hh-uitleg{margin-top:4px}}
`
const PIJL = '<svg viewBox="0 0 60 96" aria-hidden="true"><path stroke="#ffb038" stroke-width="5" d="M33 10 9 48l24 38"/><path stroke="#8fe9ff" d="M52 20 34 48l18 28"/></svg>'
const FOTO_B = 1344, FOTO_H = 756   // het plaatje van de hangar; het schip zweeft boven het midden van het platform

export function maakHangar(houder, { basis, klein, feisar, slot, tik = () => {} }) {
  const el = document.createElement('div'); el.className = 'hh'
  el.innerHTML = `<style>${STIJL}</style><img class="hh-foto" alt="" draggable="false"><div class="hh-wacht"></div>
    <div class="hh-boven"><button type="button" class="hh-terug" data-keus="hangar-terug"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10H9"/></svg></button><div class="hh-kop"></div></div>
    <div class="hh-naam"><h2></h2><p></p></div>
    <button type="button" class="hh-pijl links" data-keus="hangar-vorige">${PIJL}</button><button type="button" class="hh-pijl rechts" data-keus="hangar-volgende">${PIJL}</button>
    <div class="hh-onder"><div class="hh-vak"></div><div class="hh-rij"><button type="button" class="hh-klein" data-keus="hangar-lak"></button><button type="button" class="hh-kies" data-keus="hangar-kies"></button><button type="button" class="hh-klein" data-keus="hangar-sticker"></button></div></div>`
  houder.appendChild(el)
  const $ = s => el.querySelector(s), foto = $('.hh-foto'), vak = $('.hh-vak')
  let o = null, index = 0, paneel = null, uitleg = '', dr = null, beurt = 0, raf = 0

  // ——— het 3D-doek ———
  function maakDoek() {
    const canvas = document.createElement('canvas'); canvas.className = 'hh-doek'; foto.after(canvas)
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setClearColorHex(0x000000, 0)
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1.5, 0.1, 50), draai = new THREE.Object3D()
    camera.position.set(0, 0.9, 2.72); camera.lookAt(new THREE.Vector3(0, 0, 0)); scene.add(camera); scene.add(draai)
    const g = document.createElement('canvas'); g.width = g.height = 64; const c = g.getContext('2d'), v = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    v.addColorStop(0, 'rgba(235,252,255,1)'); v.addColorStop(0.25, 'rgba(90,210,255,.75)'); v.addColorStop(1, 'rgba(20,90,200,0)'); c.fillStyle = v; c.fillRect(0, 0, 64, 64)
    const gt = new THREE.Texture(g); gt.needsUpdate = true
    const vlam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); vlam.doubleSided = true; vlam.visible = false; scene.add(vlam)
    dr = { canvas, renderer, scene, camera, draai, vlam, lib: {}, schip: null, id: null, hoek: 0.75, t: 0, in: 1, kant: 0, achter: [0, 0, 0], beelden: 0 }
    plaats()
  }
  function weg() {
    cancelAnimationFrame(raf); raf = 0
    if (!dr) return
    const gl = dr.renderer.context || (dr.renderer.getContext && dr.renderer.getContext())
    try { const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext() } catch (e) { }
    dr.canvas.remove(); dr = null
  }
  // het plaatje, het doek en de pijlen op hun plek (staand: het plaatje in het midden, liggend: over het hele scherm)
  function plaats() {
    const B = el.clientWidth, h = el.clientHeight; if (!B || !h) return
    const staand = B / h < 1.1, s = staand ? Math.max(B / FOTO_B, h * 0.6 / FOTO_H) : Math.max(B / FOTO_B, h / FOTO_H), fb = FOTO_B * s, fh = FOTO_H * s, x = (B - fb) / 2, y = staand ? h * 0.15 : (h - fh) / 2
    foto.classList.toggle('staand', staand); Object.assign(foto.style, { left: x + 'px', top: y + 'px', width: fb + 'px', height: fh + 'px' })
    const my = y + fh * 0.45, cb = Math.min(B - (staand ? 0 : 150), fh * (staand ? 1 : 0.92)), ch = cb / 1.5
    for (const p of el.querySelectorAll('.hh-pijl')) p.style.top = my + (staand ? fh * 0.17 : 0) + 'px'
    if (!dr) return
    Object.assign(dr.canvas.style, { left: (B - cb) / 2 + 'px', top: my - ch / 2 + 'px', width: cb + 'px', height: ch + 'px' })
    const d = Math.min(2, window.devicePixelRatio || 1); dr.renderer.setSize(Math.round(cb * d), Math.round(ch * d)); Object.assign(dr.canvas.style, { width: cb + 'px', height: ch + 'px' })
  }
  // het gekozen schip op het platform zetten: altijd even groot, met het midden op de draaias
  function zetSchip(mesh, sleutel) {
    if (dr.schip) dr.draai.remove(dr.schip)
    const geo = mesh.geometry; geo.computeBoundingBox()
    const { min, max } = geo.boundingBox, r = Math.hypot(max.x - min.x, max.z - min.z) / 2, s = 1 / r
    mesh.scale.set(s, s, s); mesh.position.set(-(min.x + max.x) / 2 * s, -(min.y + max.y) / 2 * s, -(min.z + max.z) / 2 * s)
    dr.draai.add(mesh); dr.schip = mesh; dr.id = sleutel; dr.achter = [0, 0, -(max.z - min.z) / 2 * s * 0.97]; dr.in = 0
    $('.hh-wacht').textContent = ''
  }
  const sleutelNu = () => H.SCHEPEN[index].id + ':' + o.keuze.lak + (H.SCHEPEN[index].model ? '' : ':' + o.keuze.sticker)
  function zorgSchip() {   // staat het goede schip er al? Zo niet, haal het op
    const sch = H.SCHEPEN[index], sleutel = sleutelNu(), lak = H.lakVan(o.keuze.lak); if (dr.id === sleutel || dr.bezig === sleutel) return
    if (sch.model) {
      const nu = ++beurt; dr.bezig = sleutel; const d = dr
      laadModel(sch.model, basis(), klein()).then(m => { if (dr !== d || nu !== beurt) return; dr.bezig = null; if (m) zetSchip(modelMesh({ track: { lib: dr.lib } }, m, lak.hoofd ? parseInt(lak.hoofd.slice(1), 16) : null), sleutel); else { dr.bezig = sleutel; setTimeout(() => { if (dr === d && d.bezig === sleutel) d.bezig = null }, 3000) } })   // niet gelukt: zo nog eens
      return
    }
    const f = feisar(); if (!f) return
    beurt++; dr.bezig = null
    if (!dr.feisar) { const g = dr.feisar = new THREE.Geometry(); g.vertices = f.geo.vertices; g.faces = f.geo.faces; g.faceVertexUvs = f.geo.faceVertexUvs; g.computeBoundingSphere() }   // een eigen vorm: elk WebGL-doek heeft zijn eigen geheugen
    const t = new THREE.Texture(lakDoek(f.beeld, lak, H.stickerVan(o.keuze.sticker), !!f.neon)); t.needsUpdate = true
    zetSchip(new THREE.Mesh(dr.feisar, new THREE.MeshBasicMaterial({ map: t })), sleutel)
  }
  let vorige = 0, sleep = null
  function beeld(nu) {
    raf = 0; if (!o) return
    raf = requestAnimationFrame(beeld)
    if (!el.isConnected) { dicht(); return }
    const dt = Math.min(0.1, (nu - vorige) / 1000 || 0); vorige = nu
    if (!dr) { if (window.THREE && THREE.WebGLRenderer && window.bkcore && bkcore.BASIS) { try { maakDoek() } catch (e) { console.warn(e); o && ($('.hh-wacht').textContent = ''); return } } else return }
    zorgSchip()
    dr.t += dt; if (!sleep) dr.hoek += dt * 0.6
    dr.in = Math.min(1, dr.in + dt * 3.5); const uit = Math.pow(1 - dr.in, 3)
    dr.draai.rotation.y = dr.hoek; dr.draai.position.set(uit * dr.kant * 1.6, Math.sin(dr.t * 1.7) * 0.025, 0)
    if (dr.schip) {
      const s = Math.sin(dr.hoek), c = Math.cos(dr.hoek), [, , z] = dr.achter, p = dr.vlam.position; dr.vlam.visible = true
      p.set(z * s + dr.draai.position.x, dr.draai.position.y, z * c); dr.vlam.rotation.copy(dr.camera.rotation); const m = 0.5 + 0.05 * Math.sin(dr.t * 31); dr.vlam.scale.set(m, m, 1)
      dr.renderer.render(dr.scene, dr.camera); dr.beelden++
    }
  }

  // ——— wat eromheen staat ———
  function teken() {
    const sch = H.SCHEPEN[index], b = H.schipBalkjes(sch)
    $('.hh-kop').innerHTML = ''; $('.hh-kop').append(T('Voertuig selectie'), Object.assign(document.createElement('small'), { textContent: (o.stap ? T('Stap {n} van 3', { n: o.stap }) + ' · ' : '') + (index + 1) + '/' + H.SCHEPEN.length }))
    $('.hh-naam h2').textContent = sch.naam; $('.hh-naam p').textContent = T(sch.tekst)
    $('.hh-kies').textContent = T('Selecteer voertuig')
    for (const [soort, icoon, naam] of [['lak', '🎨', 'Lak'], ['sticker', '⭐', 'Sticker']]) { const k = $('[data-keus=hangar-' + soort + ']'); k.textContent = icoon + ' ' + T(naam); k.classList.toggle('aan', paneel === soort) }
    vak.innerHTML = ''
    if (!paneel) {
      const g = document.createElement('div'); g.className = 'hh-cijfers'
      for (const [naam, n] of [['Snelheid', b.snelheid], ['Optrekken', b.optrekken], ['Bochten', b.bochten], ['Stevig', b.stevig]]) {
        const c = document.createElement('div'); c.className = 'hh-cijfer'; c.innerHTML = '<span></span><span class="hh-bol">' + [1, 2, 3, 4, 5].map(i => `<i${i <= n ? ' class="aan"' : ''}></i>`).join('') + '</span>'
        c.firstChild.textContent = T(naam); c.dataset.n = n; c.setAttribute('aria-label', T(naam) + ': ' + n + '/5'); g.append(c)
      }
      vak.append(g); return
    }
    const rij = document.createElement('div'); rij.className = 'hh-kleuren'
    for (const d of paneel === 'lak' ? H.LAKKEN : H.STICKERS) {
      const dicht2 = slot(d), k = document.createElement('button'); k.type = 'button'; k.dataset.keus = paneel + '-' + d.id; k.title = T(d.naam); k.setAttribute('aria-label', T(d.naam))
      if (paneel === 'lak') k.style.background = d.hoofd ? `linear-gradient(135deg,${d.hoofd} 55%,${d.accent} 55%)` : 'linear-gradient(135deg,#8b3fd1 55%,#4fc8ff 55%)'
      k.textContent = dicht2 ? '🔒' : paneel === 'sticker' ? d.teken || '✕' : ''
      k.classList.toggle('slot', !!dicht2); k.classList.toggle('aan', o.keuze[paneel] === d.id)
      k.onclick = () => { tik(!dicht2); uitleg = dicht2 ? T(d.naam) + ': ' + dicht2 : T(d.naam); if (!dicht2) { o.keuze[paneel] = d.id; o.opLak(paneel, d.id) } teken() }
      rij.append(k)
    }
    const p = document.createElement('p'); p.className = 'hh-uitleg'
    p.textContent = uitleg || (paneel === 'sticker' && sch.model ? T('Een sticker past alleen op de Feisar.') : T((paneel === 'lak' ? H.lakVan(o.keuze.lak) : H.stickerVan(o.keuze.sticker)).naam))
    vak.append(rij, p)
  }
  function stap(d) {
    index = (index + d + H.SCHEPEN.length) % H.SCHEPEN.length; uitleg = ''; tik(true)
    if (dr) dr.kant = d
    if (H.SCHEPEN[index].model || !feisar()) { if (dr && dr.schip) { dr.draai.remove(dr.schip); dr.schip = null; dr.id = null; dr.vlam.visible = false; dr.renderer.clear() } $('.hh-wacht').textContent = T('Laden…') }
    teken()
    const b = H.SCHEPEN[(index + d + H.SCHEPEN.length) % H.SCHEPEN.length]; if (b.model && window.bkcore && bkcore.BASIS) laadModel(b.model, basis(), klein())   // de volgende alvast
  }
  const kies = () => { const p = o; tik(true); dicht(); p.opKies(H.SCHEPEN[index].id) }, terug = () => { const p = o; tik(true); dicht(); p.opTerug() }
  $('.hh-terug').onclick = terug; $('.hh-kies').onclick = kies; $('.links').onclick = () => stap(-1); $('.rechts').onclick = () => stap(1)
  for (const soort of ['lak', 'sticker']) $('[data-keus=hangar-' + soort + ']').onclick = () => { paneel = paneel === soort ? null : soort; uitleg = ''; tik(true); teken() }
  // met je vinger draai je het schip zelf
  el.addEventListener('pointerdown', e => { if (e.target.closest('button,.hh-vak') || !dr) return; sleep = { id: e.pointerId, x: e.clientX }; try { el.setPointerCapture(e.pointerId) } catch (x) { } })
  el.addEventListener('pointermove', e => { if (sleep && e.pointerId === sleep.id && dr) { dr.hoek += (e.clientX - sleep.x) * 0.012; sleep.x = e.clientX } })
  for (const s of ['pointerup', 'pointercancel']) el.addEventListener(s, e => { if (sleep && e.pointerId === sleep.id) sleep = null })
  const kijker = new ResizeObserver(() => { if (o) plaats() }); kijker.observe(el)

  function open(opties) {
    dicht(); o = opties; o.keuze = { ...o.keuze }; index = Math.max(0, H.SCHEPEN.findIndex(s => s.id === o.keuze.schip)); paneel = null; uitleg = ''
    if (!foto.src) foto.src = new URL('./vendor/hexgl/hangar.webp?v=1', import.meta.url).href
    $('.hh-terug').setAttribute('aria-label', T('Terug')); $('.links').setAttribute('aria-label', T('Vorig voertuig')); $('.rechts').setAttribute('aria-label', T('Volgend voertuig'))
    $('.hh-wacht').textContent = T('Laden…'); el.classList.add('open'); teken(); plaats(); vorige = performance.now(); raf = requestAnimationFrame(beeld)
  }
  function dicht() { if (!o) return; o = null; sleep = null; el.classList.remove('open'); weg() }
  function toets(e) {
    if (!o) return false
    if (e.code === 'ArrowLeft') stap(-1); else if (e.code === 'ArrowRight') stap(1); else if (e.code === 'Escape') terug()
    else if (e.code === 'Enter' && !e.repeat && !(document.activeElement && document.activeElement.closest('button'))) kies(); else return false
    return true
  }
  return { open, dicht, isOpen: () => !!o, toets, stand: () => o && { schip: H.SCHEPEN[index].id, staat: dr && dr.id, hoek: dr ? dr.hoek : null, beelden: dr ? dr.beelden : 0, doek: dr && dr.canvas } }
}
