// levensbalk.js (v2, 2 dec 2026, Marcel) - de levensbalk van Koningsjacht, als bouwsteen voor andere spellen.
//
// In gewone woorden:
//   - Een donkere balk met een groene vulling (glans bovenop), streepjes per stuk leven en het getal ❤ 40 / 52 erin.
//   - Raakt iemand je, dan zakt de groene vulling meteen en blijft er even een lichte "schadestreep" staan die daarna
//     rustig meezakt: zo zie je hoeveel je net kwijt bent.
//   - Bijna op (minder dan een kwart): de vulling wordt rood.
//   - Werkt met "minder bewegen" (prefers-reduced-motion): dan springt hij meteen.
//   - v2: ook de blauwe schildbalk van Koningsjacht (maakSchildbalk): hoeveel van de klap je schild opvangt.
//   - v3 (3 dec 2026): Koningsjacht gebruikt hem nu ook. Erbij: een eigen klasse (klasse), een streepje per zoveel
//     leven (stap, bijvoorbeeld 5) en een lege balk (wis) als er even geen tegenstander is.
//
// Gebruik:
//   import { maakLevensbalk } from './levensbalk.js?v=3'
//   const lb = maakLevensbalk({ label: 'Leven van de haan' })   // optioneel: klasse, vulKlasse, tekstKlasse, stap
//   lb.wis()                                                     // leeg: geen vulling, geen tekst
//   ouder.append(lb.el)
//   lb.zet(40, 52)                                               // waarde, maximum
//   const sb = maakSchildbalk({ label: 'Jouw schild' }); ouder.append(sb.el)
//   sb.zet(1, 2, '🛡 de helft')                                   // waarde, maximum, tekst erin
// De hoogte bepaalt het spel zelf, bijvoorbeeld .kj-hud .lb{height:23px} in Koningsjacht.

const CSS = `.lb{position:relative;height:18px;border-radius:2px;background:#071b0b;border:1px solid #0a0e08;overflow:hidden;box-shadow:inset 0 1px 4px #000}
.lb-vul,.lb-spoor{position:absolute;left:0;top:0;bottom:0;width:0}
.lb-vul{transition:width .55s cubic-bezier(.3,.7,.3,1),background .3s;background:linear-gradient(180deg,#9bd65b 0%,#63af32 20%,#338519 52%,#246312 54%,#4d981f 100%);box-shadow:inset 0 1px #d5f699aa,inset 0 -1px #102e08}
.lb-vul.laag{background:linear-gradient(180deg,#f2a08f 0%,#e0563f 20%,#b42a1a 52%,#8c1c10 54%,#c8361f 100%);box-shadow:inset 0 1px #ffd2c6aa,inset 0 -1px #3a0904}
.lb-spoor{background:#c8b67d;transition:width 1.1s ease .25s}
.lb::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(var(--lb-segment,25%) - 1px),#071a10cc calc(var(--lb-segment,25%) - 1px),#071a10cc var(--lb-segment,25%));mask-image:linear-gradient(#000 0 38%,transparent 75%);-webkit-mask-image:linear-gradient(#000 0 38%,transparent 75%)}
.lb-tekst{position:absolute;z-index:1;inset:0;display:flex;align-items:center;justify-content:center;gap:3px;color:#fffef1;font:800 11px/1 system-ui,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #000,1px 0 2px #000,-1px 0 2px #000}
.lb-tekst::before{content:"\\2764";color:#ff6b6b}
.lb-tekst:empty::before{content:none}
.lb-schild{position:relative;height:12px;margin-top:3px;border:1px solid #071116;border-radius:2px;background:#06121b;overflow:hidden;box-shadow:inset 0 1px 3px #000}
.lb-schildvul{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(#91def4,#2ba2ca 40%,#127798 55%,#1f90b0);box-shadow:inset 0 1px #c9f5ff99;transition:width .55s ease}
.lb-schild span{position:absolute;inset:0;text-align:center;color:#f1fcff;font:800 9px/11px system-ui,sans-serif;white-space:nowrap;text-shadow:0 1px 2px #000,1px 0 2px #000,-1px 0 2px #000}
@media(prefers-reduced-motion:reduce){.lb-vul,.lb-spoor,.lb-schildvul{transition:none}}`

export function levensbalkStijl(doc = document) {
  if (doc.getElementById('lb-css')) return
  const s = doc.createElement('style'); s.id = 'lb-css'; s.textContent = CSS
  doc.head.append(s)
}

// Hoe breed is één streepje? Per 10 leven, maar nooit meer dan ongeveer 10 streepjes. Met stap: per zoveel leven.
export function segment(max, vasteStap = 0) {
  const stap = vasteStap > 0 ? vasteStap : Math.max(10, Math.ceil(max / 10 / 10) * 10)
  return Math.min(100, 100 * stap / Math.max(1, max))
}

export function maakLevensbalk({ label = '', klasse = '', vulKlasse = '', tekstKlasse = '', stap = 0, doc = document } = {}) {
  levensbalkStijl(doc)
  const el = doc.createElement('div'); el.className = ('lb ' + klasse).trim(); el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0')
  if (label) { el.setAttribute('aria-label', label); el.title = label }
  const spoor = doc.createElement('div'); spoor.className = 'lb-spoor'
  const vul = doc.createElement('div'); vul.className = ('lb-vul ' + vulKlasse).trim()
  const tekst = doc.createElement('span'); tekst.className = ('lb-tekst ' + tekstKlasse).trim()
  el.append(spoor, vul, tekst)
  const zet = (waarde, max) => {
    max = Math.max(1, Math.round(max)); waarde = Math.max(0, Math.min(max, Math.round(waarde)))
    const pct = 100 * waarde / max + '%'
    vul.style.width = pct; spoor.style.width = pct
    vul.classList.toggle('laag', waarde / max < 0.25)
    el.style.setProperty('--lb-segment', segment(max, stap) + '%')
    el.setAttribute('aria-valuemax', max); el.setAttribute('aria-valuenow', waarde)
    tekst.textContent = waarde + ' / ' + max
  }
  const wis = () => {
    vul.style.width = '0%'; spoor.style.width = '0%'; vul.classList.remove('laag')
    el.setAttribute('aria-valuenow', '0'); tekst.textContent = ''
  }
  return { el, vul, spoor, tekst, zet, wis }
}

// De schildbalk (blauw, onder de levensbalk)
export function maakSchildbalk({ label = '', klasse = '', doc = document } = {}) {
  levensbalkStijl(doc)
  const el = doc.createElement('div'); el.className = ('lb-schild ' + klasse).trim(); el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0')
  if (label) { el.setAttribute('aria-label', label); el.title = label }
  const vul = doc.createElement('div'); vul.className = 'lb-schildvul'
  const tekst = doc.createElement('span')
  el.append(vul, tekst)
  const zet = (waarde, max, t = '') => {
    max = Math.max(1, max); waarde = Math.max(0, Math.min(max, waarde))
    vul.style.width = 100 * waarde / max + '%'
    el.setAttribute('aria-valuemax', max); el.setAttribute('aria-valuenow', waarde)
    tekst.textContent = t
  }
  return { el, vul, tekst, zet }
}
