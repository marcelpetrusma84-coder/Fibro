// Swipe navigatie: Home → Vrienden → Chat → Store → Profiel
const PAGINAS = ['index.html', 'vrienden.html', 'chat.html', 'store.html', 'profiel.html'] // 18 dec 2026: Store als vijfde knop

function huidigePagina() {
  const pad = window.location.pathname
  let bestand = pad.split('/').pop()
  if (!bestand || bestand === '') bestand = 'index.html'
  if (!bestand.includes('.')) bestand += '.html'
  const idx = PAGINAS.indexOf(bestand)
  if (idx === -1) {
    return PAGINAS.findIndex(p => pad.includes(p.replace('.html', '')))
  }
  return idx
}

function swipeNaar(richting) {
  const huidig = huidigePagina()
  if (huidig === -1) return
  const nieuw = huidig + richting
  if (nieuw < 0 || nieuw >= PAGINAS.length) return
  window.location.href = PAGINAS[nieuw]
}

let startX = 0
let startY = 0
let bezig = false

// Elementen die zelf horizontaal schuiven: die mogen de veeg houden.
// v220: ook het menu onderin (daar schuif je met menuschuif.js van knopje naar knopje)
// 31 dec 2026: en een schuifbalk (tekstgrootte van je quote, zoom van een achtergrond)
const NIET_SWIPEN = '.main-tabs, .sticker-galerij, #spelOverlay, [data-geen-swipe], .bottom-nav, input[type=range], .wbg-bewerk'
let negeer = false

document.addEventListener('touchstart', (e) => {
  startX = e.touches[0].clientX
  startY = e.touches[0].clientY
  bezig = false
  negeer = !!(e.target.closest && e.target.closest(NIET_SWIPEN))
}, { passive: true })

// 15 dec 2026 (Marcel): niet naar een andere pagina vegen zolang er een spel open is (ook het spelvenster op Home,
// waar je onderin net naast het spel kunt komen). spelrust.js zet window.fibroSpelOpen klaar; zonder: zelf kijken.
const spelOpen = () => (typeof window.fibroSpelOpen === 'function' ? window.fibroSpelOpen()
  : !!document.querySelector('.fibro-spelvenster, #spelOverlay.open:not([hidden])'))

document.addEventListener('touchmove', (e) => {
  if (negeer) return
  if (spelOpen()) return
  if (bezig) return
  const dx = e.touches[0].clientX - startX
  const dy = e.touches[0].clientY - startY
  if (Math.abs(dx) < Math.abs(dy)) return
  if (Math.abs(dx) < 50) return
  bezig = true
  if (dx < 0) swipeNaar(1)
  else swipeNaar(-1)
}, { passive: true })
