// levelbewerk.js (v1, 16 dec 2026, Marcel) - het rekenwerk van de leveleditor (leveleditor.js), zonder scherm.
// Voor platformspellen op de platformmotor (platformmotor.js): een level is tekst, elke regel een rij tegels.
//
// In gewone woorden:
//   - Een raster (lijst van rijen met losse tekens) waarin je tegels zet en weghaalt. Een begin (S) en een deur (D) zijn
//     er altijd hoogstens één: zet je er een nieuwe, dan verdwijnt de oude.
//   - Groter of kleiner maken: breder komt er rechts bij, hoger komt er bovenop (de vloer blijft onderaan).
//   - Ongedaan maken en opnieuw (geschiedenis), een lijn tussen twee vakjes (slepen met je vinger mist er geen),
//     en controleren of een level klopt (begin, deur, maat, bekende tekens).
//   - Een levelcode: het hele level als één korte regel tekst ("SL1.…"), om te bewaren of te delen.
//   - Het levelbestand van Stekky Studio (🧱 Leveleditor): valideerLevelbestand.
//
//   leegLevel(b, h)                -> rijen (tekst) met een vloer, een begin en een deur
//   naarRaster(rijen) / naarRijen(raster)
//   zet(raster, x, y, teken)        -> true als er iets veranderde
//   lijn(x0, y0, x1, y1)            -> [[x, y], ...] alle vakjes ertussen
//   veranderMaat(raster, b, h)      -> een nieuw raster
//   controleer(rijen, { tekens })   -> lijst met wat er mis is (leeg = goed)
//   maakGeschiedenis(max)           -> { bewaar, ongedaan, opnieuw, kanOngedaan, kanOpnieuw, wis }
//   naarCode(rijen) / uitCode(code) -> korte tekst en terug (null als de code niet klopt)
//   valideerLevelbestand(bestand, { tekens, themas }) -> lijst met wat er mis is (leeg = goed)
//   Elk spel kan eigen tegels hebben (tekens; tekensVan(palet)) en een thema per level (zoals het gebied in Runner & Gunner).

export const LEEG = '.'
export const TEKENS = ['#', '-', '^', 'o', 'x', 'D', 'S', LEEG]   // zie de kop van platformmotor.js
// 18 dec 2026 (Marcel): de nieuwe stenen van de platformmotor (het kale platformspel; Sprongbot gebruikt ze niet):
// bewegende platforms m (heen en weer) en M (op en neer), wegvallend platform w, ladder H, trampoline T, superster p,
// extra leven h, checkpoint C
export const TEKENS_EXTRA = ['m', 'M', 'w', 'H', 'T', 'p', 'h', 'C']
export const ALLE_TEKENS = [...TEKENS, ...TEKENS_EXTRA]
export const UNIEK = ['S', 'D']
export const MIN_B = 12, MAX_B = 200, MIN_H = 8, MAX_H = 40
export const MAX_LEVELS = 30, MAX_NAAM = 30
export const FORMAAT = 'stekky-levels'

export const naarRaster = rijen => rijen.map(r => String(r).replace(/ /g, LEEG).split(''))
export const naarRijen = raster => raster.map(r => r.join(''))
export const zoek = (raster, teken) => { for (let y = 0; y < raster.length; y++) { const x = raster[y].indexOf(teken); if (x >= 0) return { x, y } } return null }

export function leegLevel(b = 30, h = 12) {
  b = Math.max(MIN_B, Math.min(MAX_B, Math.round(b) || 30)); h = Math.max(MIN_H, Math.min(MAX_H, Math.round(h) || 12))
  const raster = Array.from({ length: h }, (_, y) => Array(b).fill(y >= h - 2 ? '#' : LEEG))
  raster[h - 3][2] = 'S'; raster[h - 3][b - 3] = 'D'
  return naarRijen(raster)
}

// tekens: welke tegels dit spel kent (17 dec 2026: Runner & Gunner heeft er andere dan de platformmotor)
export function zet(raster, x, y, teken, tekens = TEKENS) {
  if (!raster[y] || x < 0 || x >= raster[y].length || !tekens.includes(teken)) return false
  if (raster[y][x] === teken) return false
  if (UNIEK.includes(teken)) for (const rij of raster) for (let i = 0; i < rij.length; i++) if (rij[i] === teken) rij[i] = LEEG
  raster[y][x] = teken
  return true
}

export function lijn(x0, y0, x1, y1) {
  const uit = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1
  let fout = dx + dy, x = x0, y = y0
  for (let i = 0; i < 2000; i++) {
    uit.push([x, y])
    if (x === x1 && y === y1) break
    const f2 = 2 * fout
    if (f2 >= dy) { fout += dy; x += sx }
    if (f2 <= dx) { fout += dx; y += sy }
  }
  return uit
}

export function veranderMaat(raster, b, h) {
  b = Math.max(MIN_B, Math.min(MAX_B, Math.round(b))); h = Math.max(MIN_H, Math.min(MAX_H, Math.round(h)))
  const oudH = raster.length
  const rijen = raster.map(r => { const n = r.slice(0, b); while (n.length < b) n.push(LEEG); return n })
  const boven = h - oudH
  if (boven >= 0) return [...Array.from({ length: boven }, () => Array(b).fill(LEEG)), ...rijen]
  return rijen.slice(-boven)
}

export function controleer(rijen, { tekens = TEKENS } = {}) {
  const f = []
  if (!Array.isArray(rijen) || !rijen.length || rijen.some(r => typeof r !== 'string')) return ['Dit is geen level.']
  const b = rijen[0].length
  if (rijen.some(r => r.length !== b)) f.push('Niet alle rijen zijn even lang.')
  if (b < MIN_B || b > MAX_B || rijen.length < MIN_H || rijen.length > MAX_H) f.push('Het level is te klein of te groot.')
  const tel = t => rijen.reduce((n, r) => n + r.split(t).length - 1, 0)
  const vreemd = [...new Set(rijen.join(''))].filter(c => !tekens.includes(c))
  if (vreemd.length) f.push('Onbekende tegel: ' + vreemd.join(' ') + '.')
  if (tel('S') === 0) f.push('Zet een begin neer.')
  if (tel('S') > 1) f.push('Er is meer dan één begin.')
  if (tel('D') === 0) f.push('Zet een deur neer.')
  if (tel('D') > 1) f.push('Er is meer dan één deur.')
  return f
}

export function maakGeschiedenis(max = 100) {
  let terug = [], vooruit = []
  return {
    // bewaar de stand van vóór een verandering
    bewaar(rijen) { terug.push(rijen.slice()); if (terug.length > max) terug.shift(); vooruit = [] },
    ongedaan(nu) { if (!terug.length) return null; vooruit.push(nu.slice()); return terug.pop() },
    opnieuw(nu) { if (!vooruit.length) return null; terug.push(nu.slice()); return vooruit.pop() },
    kanOngedaan: () => terug.length > 0,
    kanOpnieuw: () => vooruit.length > 0,
    wis() { terug = []; vooruit = [] },
  }
}

// ---- levelcode: "SL1." + base64url van de rijen met herhalingen ingekort ("12#" = twaalf muren) ----
const b64 = s => (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); return typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary') }
export function naarCode(rijen) {
  const kort = rijen.map(r => r.replace(/(.)\1*/g, m => (m.length > 2 ? m.length : m.length === 2 ? m[0] : '') + m[0])).join('/')
  return 'SL1.' + b64(kort)
}
const veiligeTekens = tekens => tekens.every(t => typeof t === 'string' && t.length === 1 && !/[0-9/]/.test(t))
export const tekensVan = palet => [...new Set([...palet.map(x => x.teken), LEEG])]
export function uitCode(code, { tekens = TEKENS } = {}) {
  try {
    const m = /^SL1\.([A-Za-z0-9_-]{1,20000})$/.exec(String(code || '').trim())
    if (!m) return null
    const kort = unb64(m[1])
    if (!veiligeTekens(tekens) || ![...kort].every(c => /[0-9/]/.test(c) || tekens.includes(c))) return null
    const rijen = kort.split('/').map(r => r.replace(/(\d+)(\D)/g, (x, n, c) => c.repeat(Math.min(MAX_B, +n))))
    return controleer(rijen, { tekens }).some(f => /geen level|even lang|te klein|Onbekende/.test(f)) ? null : rijen
  } catch (e) { return null }
}

// ---- het levelbestand uit Stekky Studio (tests/tools/studio-level-installeer.mjs) ----
// een thema (bijvoorbeeld het gebied van Runner & Gunner): een kort woord, of niets
export const goedThema = t => t === undefined || (typeof t === 'string' && /^[a-z]{2,12}$/.test(t))
export function valideerLevelbestand(s, { tekens = TEKENS, themas = null } = {}) {
  const f = []
  if (!s || typeof s !== 'object') return ['Dit is geen levelbestand.']
  if (s.formaat !== FORMAAT || s.versie !== 1) f.push('Dit is geen levelbestand van Stekky Studio.')
  if (!/^[a-z][a-z0-9]{2,19}$/.test(String(s.spel || ''))) f.push('Bij welk spel horen de levels?')
  if (!Array.isArray(s.levels) || !s.levels.length) return [...f, 'Er staan geen levels in.']
  if (s.levels.length > MAX_LEVELS) f.push('Hoogstens ' + MAX_LEVELS + ' levels.')
  s.levels.forEach((l, i) => {
    const wie = 'Level ' + (i + 1) + ': '
    if (!l || !Array.isArray(l.naam) || l.naam.length !== 2 || l.naam.some(n => typeof n !== 'string' || !n.trim() || n.length > MAX_NAAM || /[<>"`\\]/.test(n)))
      f.push(wie + 'de naam (Nederlands en Engels) ontbreekt of heeft rare tekens.')
    for (const x of controleer(l && l.kaart, { tekens })) f.push(wie + x.charAt(0).toLowerCase() + x.slice(1))
    if (l && (!goedThema(l.thema) || (l.thema !== undefined && themas && !themas.includes(l.thema)))) f.push(wie + 'onbekend thema.')
    if (l && l.camera !== undefined && l.camera !== true) f.push(wie + 'camera is true of staat er niet.')   // 18 dec 2026: rustig samen lopen met de camera
  })
  return f
}
