// verderbouwen.js (v1, 22 dec 2026, Marcel) - speel je een eigen level uit de bouwer (🛠️), dan kun je met één tik terug om
// het aan te passen: een knopje 🛠️ naast ☰, en "🛠️ Verder bouwen" bovenaan in het ☰-menu (spelmenu.js).
// Gebruikt door platformspel.js (alle platformspellen op de gedeelde basis), sprongbot-ui.js en runner-gunner-ui.js.
//
//   const terug = maakVerderBouwen(doos, () => openMaker())   doos: het spel; valt het uit de pagina, dan doet de knop niets meer
//   maakVerderBouwen(doos, terug, { ouder: document.body })   voor een spel dat gedraaid kan zijn (Runner & Gunner); ruim dan op met terug.weg()
//   terug.zet(true / false)                                   alleen aan zolang je een eigen level speelt
//   verderBouwenAan() / verderBouwen()                        voor het ☰-menu
//
// Wat aan staat, staat op window (en niet in deze module), zodat het menu en het spel altijd hetzelfde zien.
const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, { 'Verder bouwen': 'Keep building' })

export const verderBouwenAan = () => { const v = window.stekkyVerderBouwen; return !!(v && v.doos.isConnected) }
export function verderBouwen() { if (verderBouwenAan()) window.stekkyVerderBouwen.doe() }

export function maakVerderBouwen(doos, opTerug, { ouder = doos } = {}) {
  const knop = document.createElement('button')
  knop.type = 'button'; knop.className = 'verder-bouwen'; knop.textContent = '🛠️'; knop.hidden = true
  knop.title = T('Verder bouwen'); knop.setAttribute('aria-label', T('Verder bouwen'))
  // even groot als ☰ (spelmenu.js) en er links naast
  knop.style.cssText = 'position:fixed;top:10px;right:58px;z-index:259;width:44px;height:40px;padding:0;border:1px solid #c084fc;border-radius:12px;background:#8b3fd1;color:#fff;font-size:20px;line-height:1;cursor:pointer;touch-action:manipulation'
  const mijn = { doos, doe: () => { zet(false); opTerug() } }
  function zet(aan) {
    knop.hidden = !aan; knop.style.display = aan ? '' : 'none'
    if (aan) window.stekkyVerderBouwen = mijn
    else if (window.stekkyVerderBouwen === mijn) window.stekkyVerderBouwen = null
  }
  for (const s of ['pointerdown', 'touchstart']) knop.addEventListener(s, e => e.stopPropagation())   // het spel eronder mag hier niets mee doen
  knop.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); mijn.doe() })
  zet(false); ouder.append(knop)
  return { zet, knop, weg() { zet(false); knop.remove() } }
}
