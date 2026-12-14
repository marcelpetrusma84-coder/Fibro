// geomonsymbool.js (v1, 14 dec 2026, Marcel) - kleine tekeningetjes bij het hoofd van je geomon die laten zien hoe hij
// zich voelt (zoals in een tamagotchi-spel). In de stijl van de geomon zelf: kleurig en cartoonachtig, met een witte rand
// en een zachte schaduw, zodat ze op elke achtergrond goed te zien zijn. Elk tekeningetje beweegt een beetje.
//   ✨ blij        twee gele fonkelsterren die twinkelen
//   💤 moe/slaapt  drie Z's die omhoog zweven
// (Marcel, 14 dec 2026: alleen deze twee; bij honger, vies en verdrietig geen tekeningetje)
//
//   symboolVoor(g, { inHok })  welk tekeningetje (of null): de stemming (geomon.js stemming); slaapt hij in zijn hok
//                              en is hij nog wat moe (en verder niets aan de hand), dan 'slaapt' (Z's); anders null
//   SYMBOLEN[naam]             de tekening (svg)
//   zetSymbool(el, naam)       zet het tekeningetje in een element (alleen als het verandert, zodat het blijft bewegen)
//   SYMBOOL_CSS                de stijl (één keer in de pagina)
import { stemming } from './geomon.js?v=27'

const RAND = 'stroke="#fff" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke"'
const ster = (x, y, r, kl) => {
  const k = r * 0.32
  return `<path class="gms-ster ${kl}" d="M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r}Z" fill="url(#gms-goud)" ${RAND}/>`
}

export const SYMBOLEN = {
  blij: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gms-goud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff59d"/><stop offset=".55" stop-color="#fde047"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
    ${ster(38, 24, 17, 'a')}${ster(15, 46, 10, 'b')}<circle class="gms-ster c" cx="52" cy="48" r="3.4" fill="#fde047" ${RAND}/></svg>`,
  slaapt: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gms-nacht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7d2fe"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs>
    <g font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="url(#gms-nacht)" ${RAND}>
      <text class="gms-z a" x="10" y="58" font-size="17">Z</text><text class="gms-z b" x="24" y="42" font-size="22">Z</text><text class="gms-z c" x="38" y="24" font-size="28">Z</text></g></svg>`,
}
SYMBOLEN.moe = SYMBOLEN.slaapt

export function symboolVoor(g, { inHok = false } = {}) {
  if (!g) return null
  const s = stemming(g)
  if (s === 'moe') return 'moe'
  if (s === 'gewoon' || s === 'blij') {
    if (inHok && (g.moe ?? 0) >= 10) return 'slaapt'          // in zijn hok slaapt hij bij
    return s === 'blij' ? 'blij' : null
  }
  return null                                                   // honger, vies, verdrietig: geen tekeningetje
}

export function zetSymbool(el, naam) {
  if (!el) return
  el.hidden = !naam
  const nu = el.dataset.symbool || ''
  if (nu === (naam || '') && (naam ? el.firstChild : true)) return
  el.dataset.symbool = naam || ''
  el.innerHTML = naam && SYMBOLEN[naam] ? SYMBOLEN[naam] : ''
  el.hidden = !naam
}

export const SYMBOOL_CSS = `
.gms-vak svg{display:block;width:100%;height:auto;overflow:visible;filter:drop-shadow(0 2px 2px #0007)}
.gms-ster{transform-box:fill-box;transform-origin:center;animation:gms-twinkel 1.6s ease-in-out infinite}
.gms-ster.b{animation-delay:.55s}.gms-ster.c{animation-delay:1s}
@keyframes gms-twinkel{0%,100%{transform:scale(1) rotate(0);opacity:1}50%{transform:scale(.6) rotate(20deg);opacity:.7}}
.gms-z{animation:gms-z 2.7s ease-in-out infinite;opacity:0}
.gms-z.b{animation-delay:.9s}.gms-z.c{animation-delay:1.8s}
@keyframes gms-z{0%{opacity:0;transform:translate(-4px,8px)}25%,70%{opacity:1}100%{opacity:0;transform:translate(4px,-8px)}}
@media (prefers-reduced-motion:reduce){.gms-vak *{animation:none!important;opacity:1!important}}
`
