// tanks-teken.js - het tekenwerk van Tanks of Freedom 🪖 (24 dec 2026, Marcel): de isometrische kaart met de
// pixelart van het origineel (P1X, MIT, assets/tanks/, zie LICENSE.txt daar). Gebruikt door tanks-ui.js.
//
// De wereld: elk vakje is een ruit van 64 bij 32; vakje (x, y) heeft zijn bovenste punt op ((x - y) * 32, (x + y) * 16).
// Alle plaatjes van 64 bij 64 (grond, bomen, huizen, gebouwen) hebben hun ruit op dezelfde plek: de bovenkant op y 26.
// Welke grondtegel waar komt, rekent grondTegels uit (zoals map_controller.gd generate_map en build_sprite_path).
import { GROND, SOLDAAT, TANK, HELI, EENHEID } from './tanks.js?v=1'

export const PLAATJES = ['grond', 'plantjes', 'bomen', 'huizen-klein', 'huizen-groot', 'gebouwen', 'vlaggen', 'hekken', 'beeld',
  'eenheden', 'levensbalk', 'schild', 'ontploffing', 'schade', 'vakjes', 'kiezer', 'golven', 'ondergrond', 'portretten']
export function laadPlaatjes(basis) {
  const uit = {}
  return Promise.all(PLAATJES.map(n => new Promise(ok => {
    const img = new Image(); img.onload = () => { uit[n] = img; ok() }; img.onerror = () => ok(); img.src = basis + n + '.png?v=1'
  }))).then(() => uit)
}

export const wereld = (x, y) => [(x - y) * 32, (x + y) * 16]   // bovenste punt van de ruit
export function vakVanWereld(X, Y) {
  const a = Y / 16, b = X / 32
  return { x: Math.floor((a + b) / 2), y: Math.floor((a - b) / 2) }
}

// een vast "toeval" per vakje (de kaart ziet er elke keer hetzelfde uit)
const toeval = (x, y, n = 0) => { let h = (x * 374761393 + y * 668265263 + n * 1013904223) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

// ——— welke tegel waar (eenmalig per kaart) ———
export function grondTegels(spel) {
  const g = (x, y) => (x < 0 || y < 0 || x >= spel.w || y >= spel.h ? -1 : spel.grond[y][x])
  const binair = (x, y, soorten) => (soorten.includes(g(x, y - 1)) ? 2 : 0) + (soorten.includes(g(x + 1, y)) ? 4 : 0)
    + (soorten.includes(g(x, y + 1)) ? 8 : 0) + (soorten.includes(g(x - 1, y)) ? 16 : 0)
  const rond = (x, y, soorten) => { let n = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (soorten.includes(g(x + dx, y + dy))) n++; return n }
  const tegels = [], dingen = []
  for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.w; x++) {
    const t = g(x, y)
    if (t < 0) continue
    const r = toeval(x, y)
    let tegel = 1
    const ding = (bron, sx, sy, extra = {}) => dingen.push({ x, y, bron, sx, sy, ...extra })
    if (t === GROND.vlakte || t === GROND.zand) {
      const leeg = binair(x, y, [-1])
      if (leeg === 10) tegel = 55
      else if (leeg === 20) tegel = 56
      else if (t === GROND.vlakte) {
        tegel = 1
        if (toeval(x, y, 1) * 10 < 7) tegels.push({ x, y, plantje: Math.floor(toeval(x, y, 2) * 3) })
        if (toeval(x, y, 3) * 10 < 4) tegels.push({ x, y, plantje: 8 + Math.floor(toeval(x, y, 4) * 8) })
      } else {
        tegel = 0
        if (toeval(x, y, 5) * 10 < 7) tegels.push({ x, y, plantje: 16 + Math.floor(toeval(x, y, 6) * 8) })
      }
    } else if (t === GROND.bos) { tegel = 1; ding('bomen', Math.floor(r * 10), 0) }
    else if (t === GROND.bergen) { tegel = 1; ding('bomen', 11 + Math.floor(r * 2), 0) }
    else if (t === GROND.stad || t === GROND.stadKapot) {
      tegel = 9
      const klein = rond(x, y, [GROND.weg, GROND.zandweg, GROND.brug, GROND.rivier]) > 0 || rond(x, y, [GROND.stad]) < 5
      ding(klein ? 'huizen-klein' : 'huizen-groot', Math.floor(r * (klein ? 6 : 4)), t === GROND.stadKapot ? 1 : 0)
    } else if (t === GROND.beeld) { tegel = 9; ding('beeld', 0, 0) }
    else if (t === GROND.spawn) tegel = 13
    else if (t === GROND.beton) tegel = r > 0.5 ? 3 : 4
    else if (t === GROND.hek) {
      tegel = rond(x, y, [0]) >= rond(x, y, [1]) ? 0 : 1
      const n = (g(x - 1, y) === GROND.hek ? 2 : 0) + (g(x + 1, y) === GROND.hek ? 4 : 0) + (g(x, y - 1) === GROND.hek ? 8 : 0) + (g(x, y + 1) === GROND.hek ? 16 : 0)
      const frame = { 2: 1, 4: 1, 6: 1, 8: 0, 16: 0, 24: 0, 10: 2, 12: 3, 20: 4, 18: 5, 26: 6, 14: 7, 28: 8, 22: 9, 30: 10 }[n] ?? 0
      ding('hekken', frame % 4, Math.floor(frame / 4))
    } else if (t === GROND.weg || t === GROND.zandweg) {
      const leeg = binair(x, y, [-1])
      if (leeg === 10) tegel = 55
      else if (leeg === 20) tegel = 56
      else {
        const n = binair(x, y, [t, GROND.brug])
        const basis = t === GROND.weg ? 19 : 36
        const m = { 10: 0, 2: 0, 8: 0, 20: 1, 16: 1, 4: 1, 24: 2, 12: 3, 18: 4, 6: 5, 26: 6, 28: 7, 14: 8, 22: 9, 30: 10 }[n]
        tegel = basis + (m === undefined ? 0 : m)
      }
    } else if (t === GROND.rivier) {
      const n = binair(x, y, [GROND.rivier, GROND.brug])
      const m = { 24: 49, 12: 50, 18: 51, 6: 52 }[n]
      tegel = m || ([10, 2, 8].includes(n) ? (r > 0.75 ? 47 : 53) : [20, 16, 4].includes(n) ? (r > 0.75 ? 48 : 54) : 53)
    } else if (t === GROND.brug) {
      const n = binair(x, y, [GROND.rivier])
      tegel = n === 10 ? 31 : n === 20 ? 30 : (binair(x, y, [GROND.weg, GROND.zandweg]) & 10 ? 31 : 30)
    } else if (t >= 11 && t <= 26) {
      // onder een gebouw: wit (vrij), blauw of rood, zoals het begon
      tegel = [11, 23, 24, 25, 26].includes(t) ? 11 : [12, 19, 20, 21, 22].includes(t) ? 12 : 10
    }
    tegels.push({ x, y, tegel })
  }
  // tegels eerst, plantjes daarna (per vakje gesorteerd zoals ze erin kwamen)
  tegels.sort((a, b) => (a.x + a.y) - (b.x + b.y) || ('tegel' in a ? -1 : 1) - ('tegel' in b ? -1 : 1))
  return { tegels, dingen }
}

const TEGEL_PLEK = '0,0 1,0 2,0 3,0 4,0 5,0 6,0 7,0 0,1 1,1 2,1 3,1 4,1 5,1 6,1 7,1 0,2 1,2 2,2 0,3 1,3 2,3 3,3 4,3 5,3 6,3 7,3 0,4 1,4 2,4 3,4 4,4 5,4 6,4 7,4 0,5 1,5 2,5 3,5 4,5 5,5 6,5 7,5 0,6 1,6 2,6 3,6 0,7 1,7 2,7 3,7 4,7 5,7 6,7 7,7 3,2 4,2'.split(' ').map(p => p.split(',').map(Number))   // tegel → [kolom, rij] in grond.png (summer_tileset.xml)

// ——— de vaste ondergrond (water, rotsen, grond, plantjes) in één keer op een eigen canvas ———
// Geeft { canvas, ox, oy }: wereldpunt (0, 0) staat op (ox, oy) in het canvas.
export function tekenOndergrond(spel, img, kaart) {
  const marge = 5 * 32
  const ox = spel.h * 32 + marge, oy = 64 + marge
  const bw = (spel.w + spel.h) * 32 + 2 * marge, bh = (spel.w + spel.h) * 16 + 2 * marge + 96
  const c = document.createElement('canvas'); c.width = bw; c.height = bh
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false
  g.fillStyle = '#2b8fd6'; g.fillRect(0, 0, bw, bh)
  const land = (x, y) => x >= 0 && y >= 0 && x < spel.w && y < spel.h && spel.grond[y][x] >= 0
  // golven rond het land
  for (let y = -5; y < spel.h + 5; y++) for (let x = -5; x < spel.w + 5; x++) {
    if (land(x, y)) continue
    let dichtbij = false
    for (let dx = -4; dx <= 4 && !dichtbij; dx++) for (let dy = -4; dy <= 4; dy++) if (land(x + dx, y + dy)) { dichtbij = true; break }
    if (!dichtbij) continue
    const [wx, wy] = wereld(x, y)
    g.drawImage(img.golven, Math.floor(toeval(x, y, 7) * 6) * 64, 0, 64, 64, ox + wx - 32, oy + wy - 4, 64, 64)
  }
  // rotsen onder het land (een blok onder elk vakje)
  for (let s = 0; s < spel.w + spel.h; s++) for (let x = 0; x < spel.w; x++) {
    const y = s - x
    if (!land(x, y)) continue
    const [wx, wy] = wereld(x, y)
    g.drawImage(img.ondergrond, 0, 0, 64, 64, ox + wx - 32, oy + wy, 64, 64)
  }
  // de grond en de plantjes
  for (const t of kaart.tegels) {
    const [wx, wy] = wereld(t.x, t.y)
    if ('tegel' in t) g.drawImage(img.grond, TEGEL_PLEK[t.tegel][0] * 64, TEGEL_PLEK[t.tegel][1] * 64, 64, 64, ox + wx - 32, oy + wy - 26, 64, 64)
    else g.drawImage(img.plantjes, (t.plantje % 8) * 64, Math.floor(t.plantje / 8) * 64, 64, 64, ox + wx - 32, oy + wy - 26, 64, 64)
  }
  return { canvas: c, ox, oy }
}

// ——— eenheden ———
// Het blad: 6 bij 4 plaatjes van 16 bij 16. Soldaat blauw 0-2, rood 3-5; tank 6-8 / 9-11; helikopter 12-15 / 16-19.
const EERSTE = [[0, 3], [6, 9], [12, 16]], AANTAL = [3, 3, 4]
export function eenheidFrame(u, tijd) {
  const f = EERSTE[u.soort][u.speler] + (Math.floor(tijd / (u.soort === HELI ? 90 : 220) + u.id) % AANTAL[u.soort])
  return [(f % 6) * 16, Math.floor(f / 6) * 16]
}
// Tekent een eenheid met zijn midden op (cx, cy) (het midden van zijn ruit), schaal 1 = wereldpixels.
export function tekenEenheid(g, img, u, cx, cy, tijd, { omgedraaid = false, moe = false, flits = false } = {}) {
  const [sx, sy] = eenheidFrame(u, tijd)
  g.save()
  g.translate(Math.round(cx), Math.round(cy))
  if (omgedraaid) g.scale(-1, 1)
  if (moe) g.filter = 'grayscale(0.7) brightness(0.8)'
  g.drawImage(img.eenheden, sx, sy, 16, sy === 48 ? 15 : 16, -8, -13 - (u.soort === HELI ? 4 + Math.sin(tijd / 200 + u.id) : 0), 16, sy === 48 ? 15 : 16)
  if (flits) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(-8, -18, 16, 18) }
  g.restore()
  // levensbalk en schild (kan nog terugslaan)
  const leven = u.leven / EENHEID[u.soort].leven
  const frame = Math.min(9, Math.max(0, Math.floor((1 - leven) * 10)))
  g.drawImage(img.levensbalk, 0, frame * 4, 12, 4, Math.round(cx) - 6, Math.round(cy) - 20 - (u.soort === HELI ? 4 : 0), 12, 4)
  if (u.ap >= 1 && !moe) g.drawImage(img.schild, Math.round(cx) + 5, Math.round(cy) - 3)
}

// ——— dingen op de kaart (bomen, huizen, gebouwen) ———
export function tekenDing(g, img, d, cx, cy) {
  const plaat = img[d.bron]; if (!plaat) return
  g.drawImage(plaat, d.sx * 64, d.sy * 64, 64, 64, Math.round(cx) - 32, Math.round(cy) - 42, 64, 64)
}
// Gebouwen: rij per soort (kazerne, fabriek, vliegveld, hoofdkwartier, zendmast), kolom per speler (vrij, blauw, rood).
const GEBOUW_RIJ = { 1: 0, 2: 1, 3: 2, 0: 3, 4: 4 }
export function tekenGebouw(g, img, b, cx, cy, tijd) {
  const kolom = b.speler + 1
  g.drawImage(img.gebouwen, kolom * 64, GEBOUW_RIJ[b.soort] * 64, 64, 64, Math.round(cx) - 32, Math.round(cy) - 42, 64, 64)
  // de vlag (wit, blauw of rood) wappert
  const f = Math.floor(tijd / 160 + b.id) % 4
  g.drawImage(img.vlaggen, f * 16, kolom * 16, 16, 16, Math.round(cx) + 14, Math.round(cy) - 15, 16, 16)
}

// ——— de markering van vakjes (de action_tiles van het origineel): 0 groen (lopen), 1 lopen + iets doen, 2 lopen en
// dan geen AP meer om iets te doen, 3 rood (aanvallen / innemen) ———
export function tekenMarkering(g, img, soort, cx, cy) {
  g.drawImage(img.vakjes, soort * 64, 32, 64, 32, Math.round(cx) - 32, Math.round(cy) - 16, 64, 32)
}
// De kiezer (de groene pijltjes om het gekozen vakje)
export function tekenKiezer(g, img, cx, cy, tijd, rood = false) {
  const f = Math.floor(tijd / 200) % 4
  g.drawImage(img.kiezer, (rood ? 1 + f % 3 : f) * 64, rood ? 192 : 0, 64, 64, Math.round(cx) - 32, Math.round(cy) - 34, 64, 64)
}
// Een ontploffing (12 plaatjes van 32 bij 32), fase 0..1
export function tekenOntploffing(g, img, cx, cy, fase, groot = false) {
  const f = Math.min(11, Math.floor(fase * 12))
  const m = groot ? 2 : 1
  g.drawImage(img.ontploffing, (f % 4) * 32, Math.floor(f / 4) * 32, 32, 32, Math.round(cx) - 16 * m, Math.round(cy) - 28 * m, 32 * m, 32 * m)
}
// Een kapot stuk grond waar iets ontplofte
export function tekenSchade(g, img, frame, cx, cy) {
  g.drawImage(img.schade, (frame % 4) * 64, Math.floor(frame / 4) * 64, 64, 64, Math.round(cx) - 32, Math.round(cy) - 34, 64, 64)
}
// Een portret voor het kaartje (32 bij 42): soldaat 0/1, tank 4/5, helikopter 6/7 (blauw/rood)
export function portretVlak(soort, speler) {
  const f = (soort === SOLDAAT ? 0 : soort === TANK ? 4 : 6) + speler
  return [(f % 6) * 32, Math.floor(f / 6) * 42, 32, 42]
}
