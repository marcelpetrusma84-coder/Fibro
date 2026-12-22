// platformknoppen.js (v1, 22 dec 2026, Marcel) - KNOPPEN op het scherm voor een platformspel, met Marcels eigen knoppen
// (assets/platform-knoppen/atlas.webp, gemaakt door tests/gen/platform_knoppen.py). Je kiest ze in Stekky Studio bij
// 🧱 Kaal platformspel, "🎮 Besturing" (studio-platform-ui.js); het spel (sjabloon-platform-ui.js) zet ze op het scherm.
//
// In gewone woorden:
//   - links LOPEN: 'schuif' (geen knoppen: vegen en tikken, platformvinger.js), of een van LOPEN: twee ronde knoppen, een
//     balk, een kruis (dicht of wijd), of een joystick. Je duim mag van knop naar knop schuiven zonder los te laten.
//   - rechts hoogstens 4 ACTIES (KNOPPEN): springen, rennen, dash, slaan, schieten, door een plank
//     zakken, glijden, pakken en gooien. Elke actie
//     heeft een paar uiterlijken (JUMP met schoen, vleugel of pijl, of gewoon A, B, X, Y).
//   - de besturing van een spel: { lopen: 'kruis', knoppen: [{ actie: 'spring', beeld: 'a' }, ...] }. Zonder besturing (of
//     lopen 'schuif'): zoals altijd, met je vinger. valideerBesturing zegt in gewone woorden wat er niet klopt.
//   - maakKnoppen(houder, besturing, { T }) -> { el, invoer(), allesLos(), hoogte, weg() }
//     invoer() = { links, rechts, omhoog, omlaag, spring, ren, dash, slaan, schiet, zak, glij, pak } voor stap() van platformmotor.js.
import { PLEKKEN, VEL } from './platformknoppen-plekken.js?v=1'

const LETTERS = ['a', 'b', 'x', 'y']
export const LOPEN = [
  { id: 'schuif', naam: 'Vegen (geen knoppen)', uitleg: 'Schuif = lopen, tik = springen' },
  { id: 'rond', naam: 'Links en rechts', uitleg: 'Twee ronde knoppen' },
  { id: 'balk', naam: 'Balk', uitleg: 'Eén balk: links en rechts' },
  { id: 'kruis', naam: 'Kruis', uitleg: 'Ook omhoog en omlaag (ladders)' },
  { id: 'wijd', naam: 'Wijd kruis', uitleg: 'Grotere pijlen, verder uit elkaar' },
  { id: 'ladder', naam: 'Links, rechts en ladder', uitleg: 'Ronde knoppen met ladderknoppen erboven' },
  { id: 'stok', naam: 'Joystick', uitleg: 'Eén duim, alle kanten op' },
  { id: 'geen', naam: 'Geen (vanzelf lopen)', uitleg: 'Alleen de knoppen rechts' },
]
export const KNOPPEN = [
  { id: 'spring', naam: 'Springen', beelden: ['schoen', 'vleugel', 'pijl', 'dubbel', ...LETTERS], uitleg: 'nog een keer in de lucht = dubbele sprong' },
  { id: 'ren', naam: 'Rennen', beelden: ['ren', ...LETTERS], uitleg: 'vasthouden = sneller' },
  { id: 'dash', naam: 'Dash', beelden: ['dash', 'knal', ...LETTERS], uitleg: 'een korte stoot vooruit' },
  { id: 'slaan', naam: 'Slaan', beelden: ['zwaard', 'vuist', 'knal', ...LETTERS], uitleg: 'verslaat een vijand vlak voor je' },
  { id: 'schiet', naam: 'Schieten', beelden: ['schiet', 'knal', ...LETTERS], uitleg: 'verslaat een vijand verderop' },
  { id: 'zak', naam: 'Omlaag door een plank', beelden: ['zak', ...LETTERS], uitleg: 'als je op een plank staat' },
  { id: 'glij', naam: 'Glijden', beelden: ['glij', 'knal', ...LETTERS], uitleg: 'een sliding, vijanden gaan omver' },
  { id: 'pak', naam: 'Pakken en gooien', beelden: ['pak', 'vuist', ...LETTERS], uitleg: 'pak een vijand, druk nog eens = gooien' },
]
export const MAX_KNOPPEN = 4
export const STANDAARD = { lopen: 'schuif', knoppen: [] }
export const metKnoppen = b => !!b && b.lopen !== 'schuif'
const soort = id => KNOPPEN.find(k => k.id === id)

export function valideerBesturing(b) {
  if (!b || typeof b !== 'object' || !LOPEN.some(l => l.id === b.lopen) || !Array.isArray(b.knoppen)) return ['De besturing klopt niet.']
  const f = [], k = b.knoppen
  if (!metKnoppen(b)) return k.length ? ['Bij vegen horen geen knoppen.'] : []
  if (k.length > MAX_KNOPPEN) f.push('Hoogstens ' + MAX_KNOPPEN + ' knoppen rechts.')
  if (k.some(x => !x || !soort(x.actie) || !soort(x.actie).beelden.includes(x.beeld))) return [...f, 'Een knop van de besturing klopt niet.']
  if (!k.some(x => x.actie === 'spring')) f.push('Er moet een knop zijn om te springen.')
  if (new Set(k.map(x => x.actie)).size < k.length) f.push('Een actie staat er twee keer in.')
  if (new Set(k.map(x => x.beeld)).size < k.length) f.push('Twee knoppen zien er hetzelfde uit.')
  return f
}

// ---- tekenen ----
export const PLAAT = () => new URL('assets/platform-knoppen/atlas.webp?v=1', import.meta.url).href
// een knop uit het vel als achtergrond van een element (b breed, h hoog, in pixels)
export function kleed(e, beeld, b, h) {
  const [x, y, w, hh] = PLEKKEN[beeld], s = Math.min(b / w, h / hh), bx = w * s, hx = hh * s
  e.style.cssText += `;width:${bx}px;height:${hx}px;background:url("${PLAAT()}") ${-x * s}px ${-y * s}px / ${VEL[0] * s}px ${VEL[1] * s}px no-repeat`
  return e
}
// waar alles staat, in een vak van B x H (linksonder = 0,0 is linksboven van het vak). [naam, beeld, x, y, b, h, richtingen]
export const HOOG = 172
function links(lopen) {
  const H = HOOG
  if (lopen === 'rond') return { b: 158, delen: [['links', 'rond-links', 0, H - 112, 74, 74], ['rechts', 'rond-rechts', 82, H - 112, 74, 74]] }
  if (lopen === 'ladder') return { b: 158, delen: [['links', 'rond-links', 0, H - 78, 74, 74], ['rechts', 'rond-rechts', 82, H - 78, 74, 74], ['omhoog', 'ladder-op', 8, H - 162, 60, 72], ['omlaag', 'ladder-neer', 90, H - 162, 60, 72]] }
  if (lopen === 'balk') return { b: 164, delen: [['links', 'balk-links', 0, H - 112, 82, 68], ['rechts', 'balk-rechts', 80, H - 112, 82, 68]] }
  if (lopen === 'kruis') return { b: 162, delen: [['omhoog', 'kruis-op', 53, H - 166, 58, 72], ['links', 'kruis-links', 0, H - 112, 72, 58], ['rechts', 'kruis-rechts', 90, H - 112, 72, 58], ['omlaag', 'kruis-neer', 53, H - 74, 58, 72]] }
  if (lopen === 'wijd') return { b: 172, delen: [['omhoog', 'wijd-op', 58, H - 172, 56, 68], ['links', 'wijd-links', 0, H - 114, 68, 56], ['rechts', 'wijd-rechts', 104, H - 114, 68, 56], ['omlaag', 'wijd-neer', 58, H - 68, 56, 68]] }
  if (lopen === 'geen') return { b: 0, delen: [] }
  return { b: 150, stok: true, delen: [['stok', 'stok', 0, H - 156, 150, 150]] }
}
function rechts(n) {   // de eerste knop (springen) staat het makkelijkst onder je duim; x vanaf rechts
  const H = HOOG
  if (n <= 1) return { b: 92, plek: [[92, H - 122, 92]] }
  if (n === 2) return { b: 152, plek: [[80, H - 146, 80], [152, H - 90, 76]] }
  if (n === 3) return { b: 156, plek: [[114, H - 82, 76], [72, H - 158, 72], [156, H - 158, 72]] }
  return { b: 160, plek: [[111, H - 64, 62], [62, H - 116, 62], [160, H - 116, 62], [111, H - 168, 62]] }
}

export function maakKnoppen(houder, besturing, { T = x => x } = {}) {
  const el = document.createElement('div')
  el.className = 'pk'
  el.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:' + HOOG + 'px;box-sizing:content-box;padding:0 max(10px,env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));display:flex;justify-content:space-between;pointer-events:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;z-index:2'
  const L = links(besturing.lopen), ks = besturing.knoppen.slice().sort((a, b) => (b.actie === 'spring') - (a.actie === 'spring')), R = rechts(ks.length)
  const delen = []   // { naam, e, kant }
  const vak = b => { const v = document.createElement('div'); v.style.cssText = 'position:relative;flex:none;width:' + b + 'px;height:' + HOOG + 'px'; el.append(v); return v }
  const zet = (v, naam, beeld, x, y, b, h, label, kant) => {
    const e = document.createElement('div')
    e.className = 'pk-knop'; e.dataset.knop = naam; e.setAttribute('role', 'button'); e.setAttribute('aria-label', label)
    e.style.cssText = `position:absolute;left:${x}px;top:${y}px;pointer-events:auto;touch-action:none`
    kleed(e, beeld, b, h); v.append(e); delen.push({ naam, e, kant }); return e
  }
  const NAAM = { links: 'Links', rechts: 'Rechts', omhoog: 'Omhoog', omlaag: 'Omlaag', stok: 'Joystick' }
  const lv = vak(L.b), rv = vak(R.b)
  for (const [naam, beeld, x, y, b, h] of L.delen) zet(lv, naam, beeld, x, y, b, h, T(NAAM[naam]), 'l')
  ks.forEach((k, i) => { const [x, y, m] = R.plek[i]; zet(rv, k.actie, k.beeld, R.b - x, y, m, m, T(soort(k.actie).naam), 'r') })
  let dop = null, stok = null
  if (L.stok) {
    stok = delen.find(d => d.naam === 'stok').e
    dop = document.createElement('div'); dop.className = 'pk-dop'; dop.style.cssText = 'position:absolute;left:41px;top:41px;pointer-events:none'; kleed(dop, 'dop', 68, 68); stok.append(dop)
  }
  houder.append(el)

  const vingers = new Map()   // pointerId -> { kant, naam, dx, dy }
  const tikken = new Set()    // kort ingedrukt tussen twee beelden in: telt toch één keer
  const toon = () => {
    const aan = new Set([...vingers.values()].map(v => v.naam))
    for (const d of delen) { const a = aan.has(d.naam); d.e.classList.toggle('aan', a); if (d.naam !== 'stok') { d.e.style.transform = a ? 'scale(.93)' : ''; d.e.style.filter = a ? 'brightness(1.3)' : '' } }
    if (dop) { const v = [...vingers.values()].find(x => x.naam === 'stok'); dop.style.transform = v ? `translate(${v.dx * 34}px,${v.dy * 34}px)` : '' }
  }
  // op welke knop (van deze kant) ligt je vinger? Met een randje van 10 pixels; anders de laatste knop.
  function zoek(v, x, y) {
    if (v.naam === 'stok') {
      const r = stok.getBoundingClientRect(); let dx = (x - r.left - r.width / 2) / (r.width * 0.36), dy = (y - r.top - r.height / 2) / (r.height * 0.36)
      const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l }
      v.dx = dx; v.dy = dy; return
    }
    let best = null, ver = 1e9
    for (const d of delen) {
      if (d.kant !== v.kant) continue
      const r = d.e.getBoundingClientRect()
      if (x < r.left - 10 || x > r.right + 10 || y < r.top - 10 || y > r.bottom + 10) continue
      const a = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2); if (a < ver) { ver = a; best = d.naam }
    }
    if (best && best !== v.naam) { v.naam = best; tikken.add(best) }
  }
  const neer = e => {
    const d = delen.find(q => q.e === e.target || q.e.contains(e.target)); if (!d) return
    e.preventDefault(); e.stopPropagation()
    const v = { kant: d.kant, naam: d.naam, dx: 0, dy: 0 }; vingers.set(e.pointerId, v); tikken.add(d.naam)
    try { el.setPointerCapture(e.pointerId) } catch (x) {}
    zoek(v, e.clientX, e.clientY); toon()
  }
  const beweeg = e => { const v = vingers.get(e.pointerId); if (!v) return; e.stopPropagation(); zoek(v, e.clientX, e.clientY); toon() }
  const los = e => { if (vingers.delete(e.pointerId)) { e.stopPropagation(); toon() } }
  el.addEventListener('pointerdown', neer); el.addEventListener('pointermove', beweeg)
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, los)
  el.addEventListener('contextmenu', e => e.preventDefault())
  return {
    el, hoogte: HOOG + 10,
    invoer() {
      const aan = new Set([...tikken, ...[...vingers.values()].map(v => v.naam)]); tikken.clear()
      const s = [...vingers.values()].find(v => v.naam === 'stok') || { dx: 0, dy: 0 }
      const uit = { links: aan.has('links') || s.dx < -0.3, rechts: aan.has('rechts') || s.dx > 0.3, omhoog: aan.has('omhoog') || s.dy < -0.55, omlaag: aan.has('omlaag') || s.dy > 0.55 }
      for (const k of KNOPPEN) uit[k.id] = aan.has(k.id)
      return uit
    },
    allesLos() { vingers.clear(); tikken.clear(); toon() },
    weg() { el.remove() },
  }
}
