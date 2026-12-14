// geomonsymbool.js (v1, 14 dec 2026, Marcel) - kleine tekeningetjes bij het hoofd van je geomon die laten zien hoe hij
// zich voelt (zoals in een tamagotchi-spel). In de stijl van de geomon zelf: kleurig en cartoonachtig, met een witte rand
// en een zachte schaduw, zodat ze op elke achtergrond goed te zien zijn. Elk tekeningetje beweegt een beetje.
//   ✨ blij        twee gele fonkelsterren die twinkelen
//   💤 moe/slaapt  drie Z's die omhoog zweven, en een slaapbelletje
//   🍗 honger      een kippenbout die wiebelt
//   〰️ vies        groene stinklijntjes die omhoog kringelen
//   💧 verdrietig  een traan die valt
//
//   symboolVoor(g, { inHok })  welk tekeningetje (of null): de stemming (geomon.js stemming); slaapt hij in zijn hok
//                              en is hij nog wat moe (en verder niets aan de hand), dan 'slaapt' (Z's)
//   SYMBOLEN[naam]             de tekening (svg)
//   zetSymbool(el, naam)       zet het tekeningetje in een element (alleen als het verandert, zodat het blijft bewegen)
//   SYMBOOL_CSS                de stijl (één keer in de pagina)
import { stemming } from './geomon.js?v=25'

const RAND = 'stroke="#fff" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke"'
const ster = (x, y, r, kl) => {
  const k = r * 0.32
  return `<path class="gms-ster ${kl}" d="M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r}Z" fill="url(#gms-goud)" ${RAND}/>`
}

export const SYMBOLEN = {
  blij: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gms-goud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff59d"/><stop offset=".55" stop-color="#fde047"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>
    ${ster(38, 24, 17, 'a')}${ster(15, 46, 10, 'b')}<circle class="gms-ster c" cx="52" cy="48" r="3.4" fill="#fde047" ${RAND}/></svg>`,
  slaapt: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gms-nacht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7d2fe"/><stop offset="1" stop-color="#6366f1"/></linearGradient>
    <radialGradient id="gms-bel" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#bae6fd" stop-opacity=".6"/><stop offset="1" stop-color="#38bdf8" stop-opacity=".45"/></radialGradient></defs>
    <circle class="gms-bel" cx="12" cy="50" r="8" fill="url(#gms-bel)" stroke="#fff" stroke-width="2"/>
    <g font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="url(#gms-nacht)" ${RAND}>
      <text class="gms-z a" x="24" y="56" font-size="16">Z</text><text class="gms-z b" x="36" y="40" font-size="20">Z</text><text class="gms-z c" x="46" y="22" font-size="25">Z</text></g></svg>`,
  honger: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gms-vlees" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdba74"/><stop offset=".5" stop-color="#ea580c"/><stop offset="1" stop-color="#9a3412"/></linearGradient></defs>
    <g class="gms-bout"><path d="M14 46 L25 35" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="M14 46 L25 35" stroke="#f5f0e6" stroke-width="5.5" stroke-linecap="round"/>
    <circle cx="10" cy="45" r="4.6" fill="#f5f0e6" stroke="#fff" stroke-width="2.4" paint-order="stroke"/><circle cx="15" cy="50" r="4.6" fill="#f5f0e6" stroke="#fff" stroke-width="2.4" paint-order="stroke"/>
    <path d="M24 36 C18 22 30 8 44 10 C58 12 60 30 48 38 C40 44 30 44 24 36Z" fill="url(#gms-vlees)" ${RAND}/>
    <path d="M34 16 C40 13 48 15 51 21" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/></g></svg>`,
  vies: `<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke-linecap="round">
    <path class="gms-stank a" d="M16 58 C8 50 24 44 16 36 C8 28 24 22 16 14" stroke="#fff" stroke-width="8"/><path class="gms-stank a" d="M16 58 C8 50 24 44 16 36 C8 28 24 22 16 14" stroke="#84cc16" stroke-width="4.5"/>
    <path class="gms-stank b" d="M32 60 C24 52 40 46 32 38 C24 30 40 24 32 16 C26 10 34 6 32 4" stroke="#fff" stroke-width="8"/><path class="gms-stank b" d="M32 60 C24 52 40 46 32 38 C24 30 40 24 32 16 C26 10 34 6 32 4" stroke="#65a30d" stroke-width="4.5"/>
    <path class="gms-stank c" d="M48 58 C40 50 56 44 48 36 C40 28 56 22 48 14" stroke="#fff" stroke-width="8"/><path class="gms-stank c" d="M48 58 C40 50 56 44 48 36 C40 28 56 22 48 14" stroke="#a3e635" stroke-width="4.5"/></g></svg>`,
  verdrietig: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="gms-traan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bae6fd"/><stop offset=".5" stop-color="#60a5fa"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>
    <g class="gms-traan"><path d="M30 8 C30 8 14 30 14 40 C14 50 21 57 30 57 C39 57 46 50 46 40 C46 30 30 8 30 8Z" fill="url(#gms-traan)" ${RAND}/>
    <path d="M22 40 C22 34 25 30 27 27" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="3.4" stroke-linecap="round"/></g>
    <path class="gms-plons" d="M40 60 L44 56 M48 60 L50 54" stroke="#93c5fd" stroke-width="3" stroke-linecap="round"/></svg>`,
}
SYMBOLEN.moe = SYMBOLEN.slaapt

export function symboolVoor(g, { inHok = false } = {}) {
  if (!g) return null
  const s = stemming(g)
  if (s === 'gewoon' || s === 'blij') {
    if (inHok && (g.moe ?? 0) >= 10) return 'slaapt'          // in zijn hok slaapt hij bij
    return s === 'blij' ? 'blij' : null
  }
  return SYMBOLEN[s] ? s : null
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
.gms-bel{transform-box:fill-box;transform-origin:center;animation:gms-bel 2.7s ease-in-out infinite}
@keyframes gms-bel{0%,100%{transform:scale(.55)}55%{transform:scale(1.15)}}
.gms-bout{transform-box:fill-box;transform-origin:30% 80%;animation:gms-wiebel 1.1s ease-in-out infinite}
@keyframes gms-wiebel{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
.gms-stank{animation:gms-stank 2.2s ease-in-out infinite}
.gms-stank.b{animation-delay:.5s}.gms-stank.c{animation-delay:1s}
@keyframes gms-stank{0%{opacity:0;transform:translateY(8px)}35%,70%{opacity:1}100%{opacity:0;transform:translateY(-8px)}}
.gms-traan{animation:gms-traan 2s ease-in infinite}
@keyframes gms-traan{0%{transform:translateY(-6px);opacity:0}25%{opacity:1}80%{transform:translateY(4px);opacity:1}100%{transform:translateY(8px);opacity:0}}
.gms-plons{opacity:0;animation:gms-plons 2s ease-out infinite}
@keyframes gms-plons{0%,78%{opacity:0}88%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.gms-vak *{animation:none!important;opacity:1!important}}
`
