// platformbeeld.js (v1, 18 dec 2026, Marcel) - hoe een (kaal) platformspel eruitziet en klinkt: de plaatjes van de
// vakjes, het decor, de achtergrond en de muziek per level. Hoort bij platformpakket.js en sjabloon-platform-ui.js.
//
// In gewone woorden:
//   - maakBeeld({ plaatjes, decor }): plaatjes = { speler: url, muur: url, ... } (een vakje zonder plaatje tekent het
//     spel zelf, als plekhouder); decor = [{ id, naam, voor, maat, bron }]. Geeft:
//       teken(ctx, naam, x, y, b, h, spiegel)   het plaatje van een vakje; zonder eigen plaatje de blauwdruk-plekhouder
//         (platformplekhouder.js; false = ook die is er (nog) niet: dan tekent het spel een eenvoudige vorm)
//       tekenSpeler(ctx, x, y, b, h, s, spiegel)   de speler: je eigen bewegende speler (beweging: 4 rijen van 4 plaatjes,
//         lopen, rennen, springen, klimmen), anders het eigen plaatje of de bewegende plekhouder-robot
//       beweegt()   true als er een eigen bewegende speler is
//       heeft(naam)   true als het vakje een EIGEN plaatje heeft
//       tekenDecor(ctx, lijst, { sx, sy, P, voor })   al het decor van een level: alleen 'achter' (voor: false) of 'vóór'
//         (sx, sy: van wereld naar scherm; P: een tegel in pixels). Zonder plaatje: een gestippeld vak met de naam.
//       soort(id)   de decorsoort
//   - tekenPlekhouder(ctx, x, y, b, h, tekst): een gestippeld vak met een naam (voor alles wat nog geen plaatje heeft).
//   - maakAchtergronden(): per url één achtergrond (die langzamer meeschuift, platformatlas.js maakAchtergrond).
//   - maakMuziek(): speel(url) laat een muziekje rondgaan, stop() zet het uit. Via de gedeelde geluidskaart
//     (geluidmaker.js), dus geluid uit in het ☰-menu = ook de muziek uit.
//   - tekenNieuweSteen(ctx, teken, x, y, p, { schud, aan, pijl }): de nieuwe stenen van de platformmotor (m M w H T p h C)
//     als eenvoudige vormen (de bouwer, en elk spel zolang er geen plaatje is).
//   - tekenWereldExtra(ctx, w, { sx, sy, P, plaatje, x0, x1, y0, y1 }): alles van de nieuwe stenen in een wereld van de
//     platformmotor: wegvallende platforms (trillen, even weg), ladders, trampolines, bewegende platforms, checkpoints
//     (groen = aan), superster en hartje; plaatje(naam, x, y, b, h) mag zelf tekenen (true) of niet. Sprongbot en het
//     sjabloon gebruiken het; met een glans om de speler als hij de superster heeft: tekenSter(ctx, w, sx, sy, P).
import { laadPlaatje, isGeladen, maakAchtergrond } from './platformatlas.js?v=1'
import { audio } from './geluidmaker.js?v=1'
import * as PH from './platformplekhouder.js?v=1'

export function tekenPlekhouder(ctx, x, y, b, h, tekst = '') {
  ctx.save()
  ctx.fillStyle = 'rgba(192,132,252,.16)'; ctx.strokeStyle = 'rgba(192,132,252,.85)'
  ctx.lineWidth = Math.max(1, Math.min(b, h) * 0.05); ctx.setLineDash([Math.max(2, b * 0.12), Math.max(2, b * 0.08)])
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x + 1, y + 1, b - 2, h - 2, Math.min(b, h) * 0.15); else ctx.rect(x + 1, y + 1, b - 2, h - 2)
  ctx.fill(); ctx.stroke()
  if (tekst && b > 18) {
    ctx.setLineDash([]); ctx.fillStyle = '#f3e8ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = '700 ' + Math.max(8, Math.min(14, b * 0.22)) + 'px system-ui,sans-serif'
    ctx.fillText(String(tekst).slice(0, 10), x + b / 2, y + h / 2, b - 4)
  }
  ctx.restore()
}

export function maakBeeld({ plaatjes = {}, decor = [], beweging = null, plekhouder = true } = {}) {
  const img = {}
  // de bewegende speler uit de Studio: { lopen: [4 urls], rennen, springen, klimmen } (alle plaatjes even groot)
  const frames = beweging && ['lopen', 'rennen', 'springen', 'klimmen'].every(r => Array.isArray(beweging[r]) && beweging[r].length === 4)
    ? Object.fromEntries(Object.entries(beweging).map(([r, l]) => [r, l.map(laadPlaatje)])) : null
  function tekenFrame(ctx, i, x, y, b, h, spiegel) {   // even hoog als de plekhouder-robot, onderaan in het midden
    if (!isGeladen(i)) return false
    const hh = h * 1.15, bb = hh * i.naturalWidth / i.naturalHeight, fx = x + (b - bb) / 2, fy = y + h - hh
    if (spiegel) { ctx.save(); ctx.translate(fx + bb, fy); ctx.scale(-1, 1); ctx.drawImage(i, 0, 0, bb, hh); ctx.restore() }
    else ctx.drawImage(i, fx, fy, bb, hh)
    return true
  }
  for (const [k, url] of Object.entries(plaatjes || {})) if (url) img[k] = laadPlaatje(url)
  const soorten = new Map()
  for (const d of decor || []) soorten.set(d.id, { ...d, img: d.bron ? laadPlaatje(d.bron) : null })
  function tekenStuk(ctx, s, x, y, P) {   // x, y = linksboven van het vakje (scherm); het plaatje staat op de onderkant
    const h = s.maat * P
    if (s.img && isGeladen(s.img)) {
      const b = h * s.img.naturalWidth / s.img.naturalHeight
      ctx.drawImage(s.img, x + P / 2 - b / 2, y + P - h, b, h)
    } else tekenPlekhouder(ctx, x, y + P - h, P, h, s.naam)
  }
  return {
    heeft: naam => !!img[naam],
    teken(ctx, naam, x, y, b, h, spiegel = false) {
      const i = img[naam]
      if (!i) return plekhouder ? PH.teken(ctx, naam, x, y, b, h, spiegel) : false
      if (!isGeladen(i)) return false
      if (spiegel) { ctx.save(); ctx.translate(x + b, y); ctx.scale(-1, 1); ctx.drawImage(i, 0, 0, b, h); ctx.restore() }
      else ctx.drawImage(i, x, y, b, h)
      return true
    },
    tekenSpeler(ctx, x, y, b, h, s, spiegel = false) {
      if (frames) {   // je eigen bewegende speler; stil staan = je eigen spelerplaatje (of het eerste loopplaatje)
        const f = PH.frameVan(s)
        if (f) return tekenFrame(ctx, frames[f.rij][f.nr], x, y, b, h, spiegel)
        return img.speler ? this.teken(ctx, 'speler', x, y, b, h, spiegel) : tekenFrame(ctx, frames.lopen[0], x, y, b, h, spiegel)
      }
      if (img.speler || !plekhouder) return this.teken(ctx, 'speler', x, y, b, h, spiegel)
      return PH.tekenSpeler(ctx, x, y, b, h, s, spiegel)
    },
    beweegt: () => !!frames,
    soort: id => soorten.get(id) || null,
    tekenDecor(ctx, lijst, { sx, sy, P, voor = false }) {
      for (const d of lijst || []) {
        const s = soorten.get(d.d); if (!s || !!s.voor !== !!voor) continue
        tekenStuk(ctx, s, sx(d.x), sy(d.y), P)
      }
    },
    tekenStuk: (ctx, id, x, y, P) => { const s = soorten.get(id); if (s) tekenStuk(ctx, s, x, y, P); return !!s },
    klaar: () => (!plekhouder || PH.klaar()) && Object.values(img).every(isGeladen) && (!frames || Object.values(frames).flat().every(isGeladen)) && [...soorten.values()].every(s => !s.img || isGeladen(s.img)),
  }
}

export function maakAchtergronden() {
  const cache = new Map()
  return { van: url => { if (!url) return null; if (!cache.has(url)) cache.set(url, maakAchtergrond(url)); return cache.get(url) } }
}

export function maakMuziek({ luid = 0.45 } = {}) {
  const buffers = new Map()
  let bron = null, nu = null, nr = 0
  const stop = () => { nr++; nu = null; if (bron) { try { bron.stop() } catch (e) {} bron = null } }
  async function speel(url) {
    if (url === nu && bron) return
    stop()
    if (!url) return
    const a = audio(); if (!a) return
    const mijn = ++nr; nu = url
    try {
      let buf = buffers.get(url)
      if (!buf) { const r = await fetch(url); buf = await a.decodeAudioData(await r.arrayBuffer()); buffers.set(url, buf) }
      if (mijn !== nr) return   // intussen al iets anders gekozen
      const s = a.createBufferSource(); s.buffer = buf; s.loop = true
      const g = a.createGain(); g.gain.value = luid
      s.connect(g); g.connect(a.destination); s.start()
      bron = s
    } catch (e) { if (mijn === nr) nu = null }
  }
  return { speel, stop, get speelt() { return nu } }
}

// 18 dec 2026: de nieuwe stenen als eenvoudige vormen (ook in het sjabloonspel, zolang er geen plaatje is)
export function tekenNieuweSteen(ctx, c, x, y, p, { schud = 0, aan = false, pijl = true } = {}) {
  if (c === 'm' || c === 'M') {
    ctx.fillStyle = '#0e7490'; ctx.fillRect(x, y, p, p * 0.35); ctx.fillStyle = '#5ee7e0'; ctx.fillRect(x, y, p, p * 0.12)
    if (pijl) {   // in de bouwer: welke kant hij op gaat
      ctx.fillStyle = '#e0f2fe'; ctx.font = '700 ' + Math.round(p * 0.3) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(c === 'm' ? '↔' : '↕', x + p / 2, y + p * 0.62)
    }
  } else if (c === 'w') {
    const dx = schud ? Math.sin(schud * 60) * p * 0.05 : 0
    ctx.fillStyle = '#92400e'; ctx.fillRect(x + dx, y, p, p * 0.3); ctx.fillStyle = '#d97706'; ctx.fillRect(x + dx, y, p, p * 0.1)
    ctx.strokeStyle = '#451a03'; ctx.lineWidth = Math.max(1, p * 0.04); ctx.beginPath(); ctx.moveTo(x + dx + p * 0.3, y + p * 0.05); ctx.lineTo(x + dx + p * 0.42, y + p * 0.28); ctx.moveTo(x + dx + p * 0.7, y + p * 0.08); ctx.lineTo(x + dx + p * 0.6, y + p * 0.28); ctx.stroke()
  } else if (c === 'H') {
    ctx.strokeStyle = '#d6a76c'; ctx.lineWidth = Math.max(2, p * 0.09); ctx.beginPath()
    ctx.moveTo(x + p * 0.22, y); ctx.lineTo(x + p * 0.22, y + p); ctx.moveTo(x + p * 0.78, y); ctx.lineTo(x + p * 0.78, y + p)
    for (const f of [0.2, 0.5, 0.8]) { ctx.moveTo(x + p * 0.22, y + p * f); ctx.lineTo(x + p * 0.78, y + p * f) }
    ctx.stroke()
  } else if (c === 'T') {
    ctx.fillStyle = '#334155'; ctx.fillRect(x + p * 0.1, y + p * 0.55, p * 0.08, p * 0.45); ctx.fillRect(x + p * 0.82, y + p * 0.55, p * 0.08, p * 0.45)
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.roundRect(x + p * 0.02, y + p * 0.4, p * 0.96, p * 0.2, p * 0.1); ctx.fill()
    ctx.strokeStyle = '#bbf7d0'; ctx.lineWidth = Math.max(1, p * 0.05); ctx.beginPath(); ctx.moveTo(x + p * 0.25, y + p * 0.3); ctx.lineTo(x + p * 0.5, y + p * 0.12); ctx.lineTo(x + p * 0.75, y + p * 0.3); ctx.stroke()
  } else if (c === 'p') {
    ctx.fillStyle = '#facc15'; ctx.beginPath()
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.17 : 0.4) * p; ctx.lineTo(x + p / 2 + Math.cos(a) * r, y + p / 2 + Math.sin(a) * r) }
    ctx.closePath(); ctx.fill()
  } else if (c === 'h') {
    ctx.fillStyle = '#f472b6'; ctx.beginPath(); const cx = x + p / 2, cy = y + p * 0.42, r = p * 0.17
    ctx.arc(cx - r, cy, r, Math.PI, 0); ctx.arc(cx + r, cy, r, Math.PI, 0); ctx.lineTo(cx, y + p * 0.82); ctx.closePath(); ctx.fill()
  } else if (c === 'C') {
    ctx.fillStyle = '#e5e7eb'; ctx.fillRect(x + p * 0.3, y - p * 0.9, p * 0.08, p * 1.9)
    ctx.fillStyle = aan ? '#22c55e' : '#ef4444'; ctx.beginPath(); ctx.moveTo(x + p * 0.38, y - p * 0.9); ctx.lineTo(x + p * 0.9, y - p * 0.65); ctx.lineTo(x + p * 0.38, y - p * 0.4); ctx.closePath(); ctx.fill()
  } else return false
  return true
}

// alles van de nieuwe stenen in een wereld (platformmotor.js maakWereld)
export function tekenWereldExtra(ctx, w, { sx, sy, P, plaatje = () => false, x0 = 0, x1 = Infinity, y0 = 0, y1 = Infinity }) {
  const lv = w.lv, p = Math.ceil(P)
  for (let ty = Math.max(0, y0); ty <= Math.min(lv.h - 1, y1); ty++) for (let tx = Math.max(0, x0); tx <= Math.min(lv.b - 1, x1); tx++) {
    const c = lv.rijen[ty][tx]
    if (c !== 'w' && c !== 'H' && c !== 'T') continue
    const x = Math.floor(sx(tx)), y = Math.floor(sy(ty))
    if (c === 'w') {
      const k = tx + ',' + ty; if (w.weg && w.weg.has(k)) continue
      const e = w.wankel && w.wankel.get(k), dx = e ? Math.sin(e.t * 60) * p * 0.05 : 0
      if (!plaatje('wankel', x + dx, y, p, p)) tekenNieuweSteen(ctx, 'w', x, y, p, { schud: e ? e.t : 0 })
    }
    else if (c === 'H') { if (!plaatje('ladder', x, y, p, p)) tekenNieuweSteen(ctx, 'H', x, y, p) }
    else if (!plaatje('veer', x, y, p, p)) tekenNieuweSteen(ctx, 'T', x, y, p)
  }
  for (const pl of w.platforms || []) for (let i = 0; i < pl.b; i++) {
    const x = Math.floor(sx(pl.x + i)), y = Math.floor(sy(pl.y))
    if (!plaatje('bewegend', x, y, p, p)) tekenNieuweSteen(ctx, pl.as === 'x' ? 'm' : 'M', x, y, p, { pijl: false })
  }
  for (const c of lv.checkpoints || []) {
    const x = sx(c.x - 0.5), y = sy(c.y - 1), aan = w.checkpoint === c
    if (!plaatje('checkpoint', x, y - P, P, P * 2)) tekenNieuweSteen(ctx, 'C', x, y, P, { aan })
    else if (aan) { ctx.fillStyle = 'rgba(34,197,94,.35)'; ctx.beginPath(); ctx.arc(x + P / 2, y - P * 0.6, P * 0.5, 0, 7); ctx.fill() }
  }
  for (const it of w.items || []) if (!it.weg) {
    const x = sx(it.x - 0.45), y = sy(it.y - 0.45) + Math.sin((w.tijd || 0) * 4) * P * 0.06
    if (!plaatje(it.soort, x, y, P * 0.9, P * 0.9)) tekenNieuweSteen(ctx, it.soort === 'ster' ? 'p' : 'h', x, y, P * 0.9)
  }
}
// een gouden glans om de speler zolang hij de superster heeft (s.y = voeten, h = hoe hoog de speler is in tegels)
export function tekenSter(ctx, w, sx, sy, P, h = 0.86) {
  const s = w.speler; if (!(s.ster > 0)) return
  ctx.fillStyle = 'rgba(250,204,21,' + (0.25 + 0.15 * Math.sin((w.tijd || 0) * 12)) + ')'
  ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y - h / 2), P * 0.75, 0, 7); ctx.fill()
}
