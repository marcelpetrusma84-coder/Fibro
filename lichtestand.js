// lichtestand.js (17 dec 2026, Marcel: "Kan je Stekky ook optimaliseren voor lichtere/trage telefoons", keuze: alleen
// vanzelf, geen schakelaar): de lichte stand voor een trage telefoon.
//
// Wanneer aan (vanzelf, er is geen knop):
//   - weinig geheugen (navigator.deviceMemory 2 GB of minder, Chrome/Android)
//   - weinig rekenkernen (navigator.hardwareConcurrency 2 of minder; niet bij een test-browser)
//   - databesparing aan (navigator.connection.saveData)
//   - eerder te traag gemeten op dit toestel (fibro_licht_traag, 14 dagen geldig): na het laden kijkt de pagina één keer
//     hoe vlot het scherm ververst; haalt hij minder dan 25 beelden per seconde, dan onthoudt hij dat. Niet bij een
//     test-browser (navigator.webdriver), anders gaan de browsertests op GitHub vanzelf licht.
//   Voor testen: localStorage fibro_licht = 'aan' of 'uit' wint van alles.
//
// Wat het doet: de app doet alsof "minder beweging" (prefers-reduced-motion) aan staat. Bijna alles in Stekky luistert
// daar al naar (achtergrond-animaties, de radar met vogeltjes, wolken, regen; stickers; spellen): in JavaScript via
// matchMedia (die vangt dit script op) en in CSS via @media (die regels zet dit script aan, ook in stijlen die later
// pas op de pagina komen). Op <html> staat dan class="stekky-licht" voor wie nog meer wil weglaten.
// Zet hem direct na vroegeknop.js:  <script src="lichtestand.js?v=1"></script>  (niet async of defer: hij moet er zijn
// voordat andere scripts matchMedia vragen).
;(function () {
  if (typeof window === 'undefined' || window.stekkyLicht) return

  const TRAAG = 'fibro_licht_traag'
  const DWANG = 'fibro_licht'
  const GELDIG_MS = 14 * 24 * 3600 * 1000
  const TRAAG_BEELD_MS = 40 // langzamer dan 25 beelden per seconde

  function lees (k) { try { return localStorage.getItem(k) } catch (e) { return null } }
  function zet (k, v) { try { localStorage.setItem(k, v) } catch (e) {} }

  // Waarom (of waarom niet) licht? Geeft een korte reden of '' (uit).
  function beslis (nav, opslag) {
    const get = k => { try { return opslag.getItem(k) } catch (e) { return null } }
    const dwang = get(DWANG)
    if (dwang === 'aan') return 'zelf aan'
    if (dwang === 'uit') return ''
    const geheugen = Number(nav && nav.deviceMemory)
    if (Number.isFinite(geheugen) && geheugen > 0 && geheugen <= 2) return 'weinig geheugen'
    const kernen = Number(nav && nav.hardwareConcurrency)
    // niet bij een test-browser: de computers van GitHub hebben ook maar 2 kernen
    if (!(nav && nav.webdriver) && Number.isFinite(kernen) && kernen > 0 && kernen <= 2) return 'weinig kernen'
    try { if (nav && nav.connection && nav.connection.saveData) return 'databesparing' } catch (e) {}
    const traag = Number(get(TRAAG))
    if (traag && Date.now() - traag < GELDIG_MS) return 'traag gemeten'
    return ''
  }

  // "(prefers-reduced-motion: reduce)" -> altijd waar, "no-preference" -> nooit waar
  const RM = /\(\s*prefers-reduced-motion\s*(?::\s*(reduce|no-preference)\s*)?\)/gi
  function omzetten (tekst) {
    return String(tekst).replace(RM, (_, w) => (w && w.toLowerCase() === 'no-preference') ? '(max-width: 0px)' : '(min-width: 0px)')
  }

  const status = { aan: false, reden: '', beslis: beslis, omzetten: omzetten }
  window.stekkyLicht = status

  // ── JavaScript: matchMedia ──
  const echt = typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null
  if (echt) {
    window.matchMedia = function (q) {
      if (status.aan && typeof q === 'string' && /prefers-reduced-motion/i.test(q)) return echt(omzetten(q))
      return echt(q)
    }
  }

  // ── CSS: @media (prefers-reduced-motion: reduce) { ... } aanzetten ──
  function regels (lijst) {
    if (!lijst) return
    for (let i = 0; i < lijst.length; i++) {
      const r = lijst[i]
      try {
        if (r.media && r.cssRules && /prefers-reduced-motion/i.test(r.media.mediaText)) r.media.mediaText = omzetten(r.media.mediaText)
        if (r.cssRules) regels(r.cssRules)
      } catch (e) {}
    }
  }
  function blad (sheet) { try { regels(sheet && sheet.cssRules) } catch (e) { /* ander domein: overslaan */ } }
  function alleBladen () { try { for (const s of document.styleSheets) blad(s) } catch (e) {} }

  function stijlElement (el) {
    if (!el || el.nodeType !== 1) return
    if (el.tagName === 'STYLE') blad(el.sheet)
    else if (el.tagName === 'LINK' && /stylesheet/i.test(el.rel)) {
      if (el.sheet) blad(el.sheet)
      el.addEventListener('load', () => blad(el.sheet), { once: true })
    } else if (el.querySelectorAll) el.querySelectorAll('style, link[rel~="stylesheet"]').forEach(stijlElement)
  }

  function aanzetten (reden) {
    if (status.aan) return
    status.aan = true
    status.reden = reden
    document.documentElement.classList.add('stekky-licht')
    alleBladen()
    new MutationObserver(lijst => {
      for (const m of lijst) {
        if (m.target && m.target.tagName === 'STYLE') stijlElement(m.target) // tekst van een bestaande <style> vervangen
        for (const n of m.addedNodes) stijlElement(n)
      }
    }).observe(document.documentElement, { childList: true, subtree: true })
    document.addEventListener('DOMContentLoaded', alleBladen)
    window.addEventListener('load', alleBladen)
    try { window.dispatchEvent(new CustomEvent('stekky-licht', { detail: { reden } })) } catch (e) {}
  }
  status.aanzetten = aanzetten

  const reden = beslis(navigator, { getItem: lees })
  if (reden) { aanzetten(reden); return }

  // ── Eén keer meten hoe vlot het scherm ververst ──
  if (navigator.webdriver || lees(DWANG) === 'uit' || typeof requestAnimationFrame !== 'function') return
  function meet () {
    if (document.hidden) return
    const tijden = []
    let vorige = 0
    function beeld (t) {
      if (document.hidden) return
      if (vorige) tijden.push(t - vorige)
      vorige = t
      if (tijden.length < 60) return requestAnimationFrame(beeld)
      tijden.sort((a, b) => a - b)
      const midden = tijden[tijden.length >> 1]
      if (midden > TRAAG_BEELD_MS) { zet(TRAAG, String(Date.now())); aanzetten('traag gemeten') }
    }
    requestAnimationFrame(beeld)
  }
  window.addEventListener('load', () => setTimeout(meet, 2500), { once: true })
})()
