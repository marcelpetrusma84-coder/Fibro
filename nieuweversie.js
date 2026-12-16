// nieuweversie.js (16 dec 2026, Marcel: "in privémodus zie ik de veranderingen wel, maar in de app op mijn beginscherm
// niet, ook niet na opnieuw starten") - merkt dat er online een nieuwere versie van deze pagina staat.
//
// Waarom: de portier (service-worker.js) wacht bij het openen hoogstens 0,4 seconde op internet en geeft anders de
// bewaarde kopie van de pagina. De nieuwe kopie hoort daarna op de achtergrond in de kast te komen, maar een iPhone legt
// dat vaak stil zodra je de app sluit. Dan bleef de app op het beginscherm steeds de oude versie tonen.
//
// Hoe: bouw-site.mjs zet in elke html-pagina een stempel: <meta name="stekky-versie" content="<vingerafdruk>">. Kort na
// het openen haalt dit script dezelfde pagina stil van internet (langs de portier heen, niet uit de browsercache) en
// vergelijkt de stempels. Anders?
//   - de nieuwe kopie gaat meteen in de kast van de portier (zodat herladen zeker de nieuwe geeft);
//   - net geopend (binnen 10 seconden) en nog nergens op getikt: de pagina laadt zichzelf één keer opnieuw;
//   - anders een balkje bovenaan: "Er is een nieuwe versie van Stekky." met de knop Vernieuwen (je verliest niets
//     waar je mee bezig bent tot je zelf tikt).
// Ook als je de app terughaalt uit de achtergrond (hoogstens eens per 10 minuten), dan alleen met het balkje.
// Zonder stempel (de code zoals hij in de repo staat, niet gebouwd), zonder internet of in een iframe: niets.
;(function () {
  if (typeof window === 'undefined' || window.__fibroNieuweVersie) return
  window.__fibroNieuweVersie = true
  if (window.top !== window) return
  const meta = document.querySelector('meta[name="stekky-versie"]')
  const eigen = meta && meta.getAttribute('content')
  if (!eigen || !window.fetch) return

  const START = Date.now()
  const AUTO_MS = 10000                 // zo lang na het openen mag de pagina zichzelf herladen
  const OPNIEUW_MS = 10 * 60 * 1000     // terug uit de achtergrond: hoogstens eens per 10 minuten kijken
  const HERLAAD = 'fibro_nieuweversie_herladen' // sessionStorage: voor welke stempel er al herladen is (geen rondje)
  let aangeraakt = false, laatst = 0, bezig = false, balk = null

  for (const soort of ['pointerdown', 'keydown']) {
    window.addEventListener(soort, function () { aangeraakt = true }, { capture: true, passive: true })
  }
  const T = function (s) { return typeof window.T === 'function' ? window.T(s) : s }
  // De zin over de nieuwe versie staat hier zelf in het Engels: taal-en.js zit aan zijn grens (tests/prestaties)
  const engels = function () { return typeof window.T === 'function' && window.T.taal === 'en' }

  function stempelUit (html) {
    const m = /<meta name="stekky-versie" content="([0-9a-f]+)"/.exec(html)
    return m ? m[1] : null
  }

  // Dezelfde sleutel als de portier (service-worker.js, 'Html-pagina's'): zonder ?... en #..., en / wordt /index.html
  function sleutel () {
    return location.origin + location.pathname + (location.pathname.endsWith('/') ? 'index.html' : '')
  }

  async function legInKast (res) {
    try {
      if (!window.caches) return
      const naam = (await caches.keys()).find(function (k) { return /^fibro-v\d+$/.test(k) })
      if (naam) await (await caches.open(naam)).put(sleutel(), res)
    } catch (e) {}
  }

  async function kijk () {
    if (bezig || navigator.onLine === false) return
    if (laatst && Date.now() - laatst < OPNIEUW_MS) return
    bezig = true
    laatst = Date.now()
    try {
      // Geen navigatie, dus de portier laat dit door naar internet; no-cache: altijd bij de server navragen.
      const res = await fetch(location.pathname, { cache: 'no-cache', credentials: 'same-origin' })
      if (!res.ok || res.type !== 'basic') return
      const kopie = res.clone()
      const nieuw = stempelUit(await res.text())
      if (!nieuw || nieuw === eigen) return
      await legInKast(kopie)
      let al = null
      try { al = sessionStorage.getItem(HERLAAD) } catch (e) {}
      if (!aangeraakt && Date.now() - START < AUTO_MS && al !== nieuw && document.visibilityState !== 'hidden') {
        try { sessionStorage.setItem(HERLAAD, nieuw) } catch (e) {}
        location.reload()
        return
      }
      toonBalk()
    } catch (e) {
      // geen internet of de server even weg: de volgende keer opnieuw
    } finally {
      bezig = false
    }
  }

  function toonBalk () {
    if (balk || !document.body) return
    balk = document.createElement('div')
    balk.id = 'nieuweVersieBalk'
    balk.setAttribute('role', 'status')
    balk.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top, 0px) + 8px);z-index:2147483000;' +
      'display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#1a0a2e;color:#fff;' +
      'border:1px solid #c084fc;box-shadow:0 6px 24px rgba(0,0,0,.45);font:15px/1.3 system-ui,sans-serif'
    const tekst = document.createElement('span')
    tekst.style.flex = '1'
    tekst.textContent = engels() ? 'There is a new version of Stekky.' : 'Er is een nieuwe versie van Stekky.'
    const knop = document.createElement('button')
    knop.type = 'button'
    knop.id = 'nieuweVersieKnop'
    knop.textContent = T('Vernieuwen')
    knop.style.cssText = 'background:#8b3fd1;color:#fff;border:0;border-radius:10px;padding:10px 16px;font:600 15px system-ui,sans-serif;min-height:44px'
    knop.addEventListener('click', function () { location.reload() })
    const weg = document.createElement('button')
    weg.type = 'button'
    weg.textContent = '✕'
    weg.setAttribute('aria-label', T('Sluiten'))
    weg.style.cssText = 'background:none;color:#c084fc;border:0;font-size:20px;min-width:44px;min-height:44px'
    weg.addEventListener('click', function () { balk.remove() })
    balk.append(tekst, knop, weg)
    document.body.appendChild(balk)
  }

  // Kort na het openen (het script staat met defer op de pagina; niet wachten op alle plaatjes)
  setTimeout(kijk, 1200)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') kijk()
  })
})()
