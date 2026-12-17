// vroegeknop.js (17 dec 2026): een knop waar je op tikt voordat de pagina helemaal geladen is.
// Marcel zag in Moderatie > Foutmeldingen "switchTab is not defined" (profiel.html, Android 10) en "gaTerug is not
// defined" (chat.html). Zo'n knop heeft onclick="switchTab('kleur')", maar switchTab komt uit een <script type="module">
// en dat draait pas als alle bestanden binnen zijn. Op een trage telefoon zie (en tik) je de knop al eerder.
//
// Dit script vangt zo'n tik op: bestaat de functie in onclick nog niet, dan gebeurt er nog niets (geen fout) en
// onthoudt het de knop. Komt de functie binnen 15 seconden alsnog, dan wordt de tik dan alsnog gedaan (alleen de
// laatste tik, zodat drie keer tikken niet drie keer iets doet).
// Zet hem direct na foutmelder.js:  <script src="vroegeknop.js?v=1"></script>  (niet async of defer).
;(function () {
  if (typeof window === 'undefined' || window.__vroegeKnop) return
  window.__vroegeKnop = true

  const WACHT_MS = 15000
  let wacht = null, klok = null

  // onclick="naam(...)" of "return naam(...)" of "window.naam(...)": geeft de naam als die functie (nog) ontbreekt
  function ontbreekt (el) {
    const code = el.getAttribute('onclick') || ''
    const m = /^\s*(?:return\s+)?(?:window\.)?([A-Za-z_$][\w$]*)\s*\(/.exec(code)
    if (!m) return null
    return typeof window[m[1]] === 'function' ? null : m[1]
  }

  function stop () { if (klok) clearInterval(klok); klok = null; wacht = null }

  function kijk () {
    if (!wacht || Date.now() > wacht.tot || !wacht.el.isConnected) return stop()
    if (typeof window[wacht.naam] !== 'function') return
    const el = wacht.el
    stop()
    el.click()
  }

  document.addEventListener('click', function (e) {
    const el = e.target && e.target.closest ? e.target.closest('[onclick]') : null
    if (!el) return
    const naam = ontbreekt(el)
    if (!naam) return
    e.stopPropagation() // in de opvangfase: de onclick van de knop zelf draait dan niet (en geeft geen fout)
    e.preventDefault()
    wacht = { el: el, naam: naam, tot: Date.now() + WACHT_MS }
    if (!klok) klok = setInterval(kijk, 100)
  }, true)
})()
