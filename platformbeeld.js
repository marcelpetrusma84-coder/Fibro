// platformbeeld.js (v1, 18 dec 2026, Marcel) - hoe een (kaal) platformspel eruitziet en klinkt: de plaatjes van de
// vakjes, het decor, de achtergrond en de muziek per level. Hoort bij platformpakket.js en sjabloon-platform-ui.js.
//
// In gewone woorden:
//   - maakBeeld({ plaatjes, decor }): plaatjes = { speler: url, muur: url, ... } (een vakje zonder plaatje tekent het
//     spel zelf, als plekhouder); decor = [{ id, naam, voor, maat, bron }]. Geeft:
//       teken(ctx, naam, x, y, b, h, spiegel)   het plaatje van een vakje; zonder eigen plaatje de blauwdruk-plekhouder
//         (platformplekhouder.js; false = ook die is er (nog) niet: dan tekent het spel een eenvoudige vorm)
//       tekenSpeler(ctx, x, y, b, h, s, spiegel)   de speler: het eigen plaatje, of de bewegende plekhouder-robot
//       heeft(naam)   true als het vakje een EIGEN plaatje heeft
//       tekenDecor(ctx, lijst, { sx, sy, P, voor })   al het decor van een level: alleen 'achter' (voor: false) of 'vóór'
//         (sx, sy: van wereld naar scherm; P: een tegel in pixels). Zonder plaatje: een gestippeld vak met de naam.
//       soort(id)   de decorsoort
//   - tekenPlekhouder(ctx, x, y, b, h, tekst): een gestippeld vak met een naam (voor alles wat nog geen plaatje heeft).
//   - maakAchtergronden(): per url één achtergrond (die langzamer meeschuift, platformatlas.js maakAchtergrond).
//   - maakMuziek(): speel(url) laat een muziekje rondgaan, stop() zet het uit. Via de gedeelde geluidskaart
//     (geluidmaker.js), dus geluid uit in het ☰-menu = ook de muziek uit.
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

export function maakBeeld({ plaatjes = {}, decor = [], plekhouder = true } = {}) {
  const img = {}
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
      if (img.speler || !plekhouder) return this.teken(ctx, 'speler', x, y, b, h, spiegel)
      return PH.tekenSpeler(ctx, x, y, b, h, s, spiegel)
    },
    soort: id => soorten.get(id) || null,
    tekenDecor(ctx, lijst, { sx, sy, P, voor = false }) {
      for (const d of lijst || []) {
        const s = soorten.get(d.d); if (!s || !!s.voor !== !!voor) continue
        tekenStuk(ctx, s, sx(d.x), sy(d.y), P)
      }
    },
    tekenStuk: (ctx, id, x, y, P) => { const s = soorten.get(id); if (s) tekenStuk(ctx, s, x, y, P); return !!s },
    klaar: () => (!plekhouder || PH.klaar()) && Object.values(img).every(isGeladen) && [...soorten.values()].every(s => !s.img || isGeladen(s.img)),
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
