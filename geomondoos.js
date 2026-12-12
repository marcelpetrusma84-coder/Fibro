// geomondoos.js (v2, 12 dec 2026, Marcel: "ik wil de 3d doos op de geomon laten vallen om ze te vangen. de doos ploft
// neer en dan zie je een stofwolk. de doos wordt weggegooid als de geomon te sterk is") - de vangdoos van Geomon.
//
// In gewone woorden: tik je op Vangen, dan valt er een kartonnen verhuisdoos (Marcels plaatje, assets/geomon/doos.webp)
// van boven op de wilde geomon. Hij ploft neer (de doos plet even, het scherm trilt), er waait een stofwolk op en de
// geomon zit eronder. De doos wiebelt een paar keer (spannend!).
//   - Gelukt: een klik en een sterretje, en de doos blijft dicht op de geomon staan: hij zit erin (v2, Marcel: "digitaliseren
//     is niet meer nodig, vangen met de doos komt daarvoor in de plaats").
//   - Mislukt (de geomon is te sterk): de doos wiebelt wild, de geomon gooit hem weg (hij vliegt draaiend het beeld uit)
//     en de geomon staat er weer.
// Zonder beweging (prefers-reduced-motion) gaat alles korter en rustiger.
//
// Gebruik:
//   import { laatDoosVallen, DOOS_PLAATJE } from './geomondoos.js?v=1'
//   await laatDoosVallen(veld, geomonImg, { gelukt: true, klank: naam => ..., tril: ms => ..., wacht: ms => ... })
//   veld = het vlak waarin de geomon staat (wordt position: relative als het static is); geomonImg = het plaatje.
//   klank krijgt 'veeg' (de doos suist), 'leg' (plof), 'schud' (wiebelen), 'pop' (gelukt) of 'nee' (weggegooid).
//   Geeft { gelukt, doos } terug. Mislukt: de doos is weg. Gelukt: de doos blijft staan (data-dicht="1") tot het veld
//   verdwijnt, of tot je doos.remove() doet. Te testen zonder browser: doosStappen(gelukt) (de volgorde).

export const DOOS_PLAATJE = new URL('./assets/geomon/doos.webp?v=1', import.meta.url).href
const CSS_ID = 'gm-doos-css'
const STOF = 9            // zoveel wolkjes in de stofwolk

// de stappen op een rij (voor de tests en om te lezen): wat er gebeurt en hoe lang (ms)
export function doosStappen(gelukt, rustig = false) {
  const f = rustig ? 0.5 : 1
  return [
    ['val', Math.round(380 * f)],
    ['plof', Math.round(260 * f)],
    ['wiebel', Math.round(420 * f)],
    ['wiebel', Math.round(420 * f)],
    ...(gelukt ? [['klik', Math.round(450 * f)], ['dicht', Math.round(300 * f)]] : [['worstel', Math.round(520 * f)], ['weg', Math.round(650 * f)]]),
  ]
}

function zetStijl() {
  if (typeof document === 'undefined' || document.getElementById(CSS_ID)) return
  const s = document.createElement('style'); s.id = CSS_ID
  s.textContent = `
.gm-doos{position:absolute;z-index:6;pointer-events:none;transform-origin:50% 100%;will-change:transform,opacity}
.gm-doos img{display:block;width:100%;height:auto;filter:drop-shadow(0 8px 10px #0007)}
.gm-doos[data-stap=val]{animation:gm-doos-val var(--duur) cubic-bezier(.55,0,1,.6) forwards}
.gm-doos[data-stap=plof]{animation:gm-doos-plof var(--duur) ease-out forwards}
.gm-doos[data-stap=wiebel]{animation:gm-doos-wiebel var(--duur) ease-in-out}
.gm-doos[data-stap=klik]{animation:gm-doos-klik var(--duur) ease-out}
.gm-doos[data-stap=worstel]{animation:gm-doos-worstel var(--duur) linear}
.gm-doos[data-stap=dicht]{animation:gm-doos-dicht var(--duur) ease-out forwards}
.gm-doos[data-stap=weg]{animation:gm-doos-weg var(--duur) cubic-bezier(.3,.1,.7,1) forwards}
@keyframes gm-doos-val{from{transform:translateY(-260%) rotate(-6deg);opacity:.2}30%{opacity:1}to{transform:translateY(0) rotate(0)}}
@keyframes gm-doos-plof{0%{transform:scale(1.18,.78)}45%{transform:scale(.94,1.07)}75%{transform:scale(1.03,.97)}100%{transform:none}}
@keyframes gm-doos-wiebel{0%,100%{transform:none}25%{transform:rotate(-5deg)}55%{transform:rotate(4deg)}80%{transform:rotate(-2deg)}}
@keyframes gm-doos-klik{0%{transform:none}35%{transform:scale(1.06,.95)}100%{transform:none}}
@keyframes gm-doos-worstel{0%,100%{transform:none}12%{transform:translateX(-7px) rotate(-8deg)}25%{transform:translateX(6px) rotate(7deg) translateY(-6px)}
  37%{transform:translateX(-8px) rotate(-10deg)}50%{transform:translateX(8px) rotate(9deg) translateY(-10px)}62%{transform:translateX(-6px) rotate(-7deg)}
  75%{transform:translateX(7px) rotate(8deg) translateY(-8px)}88%{transform:rotate(-4deg)}}
@keyframes gm-doos-dicht{0%{transform:none}50%{transform:translateY(-4px)}100%{transform:none}}
@keyframes gm-doos-weg{0%{transform:none;opacity:1}100%{transform:translate(170%,-190%) rotate(560deg) scale(.6);opacity:0}}
.gm-stof{position:absolute;z-index:7;pointer-events:none}
.gm-stof i{position:absolute;left:50%;bottom:0;width:var(--g);height:var(--g);margin-left:calc(var(--g) / -2);border-radius:50%;
  background:radial-gradient(circle at 40% 35%,#efe2c8,#c8b08a 55%,#a88f6a00 72%);opacity:0;animation:gm-stof 900ms ease-out var(--w) forwards}
@keyframes gm-stof{0%{opacity:.95;transform:translate(0,0) scale(.35)}60%{opacity:.75}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.5)}}
.gm-ster{position:absolute;z-index:8;pointer-events:none;font-size:28px;animation:gm-ster 700ms ease-out forwards}
@keyframes gm-ster{0%{opacity:0;transform:scale(.3) rotate(-30deg)}40%{opacity:1;transform:scale(1.25) rotate(10deg)}100%{opacity:0;transform:scale(1) translateY(-18px)}}
.gm-doos-onder{visibility:hidden}
@media (prefers-reduced-motion:reduce){.gm-stof i{animation-duration:500ms}}`
  document.head.append(s)
}

const standaardWacht = ms => new Promise(r => setTimeout(r, ms))
const rustigNu = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } }

export async function laatDoosVallen(veld, doel, { gelukt = false, klank = () => {}, tril = () => {}, wacht = standaardWacht, rustig = rustigNu() } = {}) {
  if (!veld || !doel || typeof document === 'undefined') return { gelukt }
  zetStijl()
  if (getComputedStyle(veld).position === 'static') veld.style.position = 'relative'
  const v = veld.getBoundingClientRect(), d = doel.getBoundingClientRect()
  // de doos: iets breder dan de geomon, met de onderkant op de voeten van de geomon
  const breed = Math.max(64, Math.min(v.width * 0.7, d.width * 1.12))
  const hoog = breed * (451 / 480)
  const links = d.left - v.left + d.width / 2 - breed / 2
  const onder = d.top - v.top + d.height * 0.96
  const doos = document.createElement('div'); doos.className = 'gm-doos'; doos.dataset.uitslag = gelukt ? 'gelukt' : 'mislukt'
  Object.assign(doos.style, { left: links + 'px', top: (onder - hoog) + 'px', width: breed + 'px' })
  const img = document.createElement('img'); img.src = DOOS_PLAATJE; img.alt = ''; img.draggable = false
  doos.append(img)
  veld.append(doos)
  const stap = async (naam, ms) => { doos.style.setProperty('--duur', ms + 'ms'); doos.dataset.stap = ''; void doos.offsetWidth; doos.dataset.stap = naam; await wacht(ms) }
  const stappen = doosStappen(gelukt, rustig)
  try {
    for (const [naam, ms] of stappen) {
      if (naam === 'val') { klank('veeg'); await stap(naam, ms); continue }
      if (naam === 'plof') {
        doel.classList.add('gm-doos-onder')                 // de geomon zit nu onder de doos
        klank('leg', 3); tril(45)
        stof(veld, links + breed / 2, onder, breed, rustig)
        await stap(naam, ms); continue
      }
      if (naam === 'wiebel') { klank('schud'); await stap(naam, ms); await wacht(Math.round(ms * 0.35)); continue }
      if (naam === 'klik') {
        klank('pop'); tril(20)
        const ster = document.createElement('div'); ster.className = 'gm-ster'; ster.textContent = '✨'
        Object.assign(ster.style, { left: (links + breed * 0.72) + 'px', top: (onder - hoog - 6) + 'px' })
        veld.append(ster); setTimeout(() => ster.remove(), 800)
        await stap(naam, ms); continue
      }
      if (naam === 'worstel') { klank('schud'); tril([20, 30, 20]); await stap(naam, ms); continue }
      if (naam === 'dicht') { doos.dataset.dicht = '1'; await stap(naam, ms); continue }
      if (naam === 'weg') { klank('nee'); klank('veeg'); doel.classList.remove('gm-doos-onder'); await stap(naam, ms); continue }
    }
  } finally {
    if (!(gelukt && doos.dataset.dicht === '1')) { doel.classList.remove('gm-doos-onder'); doos.remove() }   // gelukt: de doos blijft dicht staan
  }
  return { gelukt, doos }
}

// de stofwolk: wolkjes die vanaf de onderkant van de doos naar opzij en omhoog waaien
function stof(veld, x, y, breed, rustig) {
  const w = document.createElement('div'); w.className = 'gm-stof'
  Object.assign(w.style, { left: x + 'px', top: y + 'px', width: '0', height: '0' })
  const n = rustig ? 5 : STOF
  for (let i = 0; i < n; i++) {
    const kant = i % 2 ? 1 : -1, k = Math.floor(i / 2)
    const p = document.createElement('i')
    const g = Math.round(breed * (0.22 + (i % 3) * 0.06))
    p.style.setProperty('--g', g + 'px')
    p.style.setProperty('--x', Math.round(kant * breed * (0.35 + k * 0.13)) + 'px')
    p.style.setProperty('--y', Math.round(-breed * (0.05 + (i % 4) * 0.07)) + 'px')
    p.style.setProperty('--w', (i * 25) + 'ms')
    w.append(p)
  }
  veld.append(w)
  setTimeout(() => w.remove(), 1300)
}
