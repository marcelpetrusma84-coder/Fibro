// spelrust.js (v1, 15 dec 2026, Marcel) - rust in een spel: niet per ongeluk naar een andere pagina vegen, en met je
// vinger geen tekst selecteren. Geldt voor elk spel, nu en later.
//
// In gewone woorden:
//   - Een spel staat open als er een spelscherm is: #spelOverlay (spel.html, het spel in de chat en in de groepschat;
//     in de chat en de groep alleen als het open is), het spelvenster op Home (.fibro-spelvenster, titelscherm.js), of
//     een pagina die zelf een spel is (<html data-spelrust>, zoals spellen/runner-gunner.html).
//   - Dan kun je in het spel geen tekst selecteren (geen blauwe selectie, geen vergrootglas, geen menuutje bij lang
//     drukken). In een invulvak (de chatbalk in een spel, je naam) mag het wel.
//   - Dan veeg je niet per ongeluk naar een andere pagina: geen vegen naar de vorige pagina vanaf de rand van het scherm
//     (iPhone, Android) en niet "terug" door over de rand te schuiven (Chrome, trackpad van een pc). Ook swipe.js
//     (Home, Vrienden, Chat, Profiel) doet niets zolang er een spel open is (spelOpen()).
//   - Gewoon laden met <script src="spelrust.js?v=1"></script>; zonder spel doet het niets.
;(function () {
  if (typeof window === 'undefined' || window.__fibroSpelRust) return
  window.__fibroSpelRust = true
  const SPEL = '#spelOverlay.spel-scherm, #spelOverlay.open:not([hidden]), .fibro-spelvenster, html[data-spelrust]'
  const INVUL = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]'
  const RAND = 18   // zo dicht bij de rand van het scherm begint een veeg naar de vorige pagina
  const spelOpen = () => !!document.querySelector(SPEL)
  window.fibroSpelOpen = spelOpen
  const inSpel = el => !!(el && el.closest && (el.closest('#spelOverlay') || document.documentElement.hasAttribute('data-spelrust')))
  const invul = el => !!(el && el.closest && el.closest(INVUL))

  // geen tekst selecteren in een spel (wel in een invulvak)
  const stijl = document.createElement('style')
  stijl.id = 'spelrust-stijl'
  stijl.textContent = `
  #spelOverlay, #spelOverlay *, html[data-spelrust] body, html[data-spelrust] body * {
    -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent }
  #spelOverlay :is(${INVUL}), html[data-spelrust] :is(${INVUL}) { -webkit-user-select:text; user-select:text; -webkit-touch-callout:default }
  html.spelrust-open, html.spelrust-open body { overscroll-behavior:none }`
  ;(document.head || document.documentElement).appendChild(stijl)
  document.addEventListener('selectstart', e => { if (inSpel(e.target) && !invul(e.target)) e.preventDefault() })
  document.addEventListener('contextmenu', e => { if (inSpel(e.target) && !invul(e.target) && !(e.target.closest && e.target.closest('a[href]'))) e.preventDefault() })

  // niet terug vegen vanaf de rand van het scherm zolang er een spel open is
  document.addEventListener('touchstart', e => {
    const open = spelOpen()
    document.documentElement.classList.toggle('spelrust-open', open)
    if (!open || !e.touches || e.touches.length !== 1 || invul(e.target)) return
    const x = e.touches[0].clientX
    if (x < RAND || x > window.innerWidth - RAND) e.preventDefault()
  }, { passive: false, capture: true })
  // ook zonder aanraken (pc, trackpad): niet terug door over de rand te schuiven
  let gepland = false
  const zet = () => {
    if (gepland) return
    gepland = true
    requestAnimationFrame(() => { gepland = false; document.documentElement.classList.toggle('spelrust-open', spelOpen()) })
  }
  try { new MutationObserver(zet).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] }) } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', zet); else zet()
})()
