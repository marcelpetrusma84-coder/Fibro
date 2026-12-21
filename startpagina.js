// startpagina.js (v4, 11 dec 2026: de Homes pas laden als je bij de Profiel Showcase bent; v3, 11 dec 2026: Nederlandse namen voor Dammen, Vier op een rij en Boter-kaas-en-eieren; v2, 8 dec 2026: vijf profielen, een achtergrond achter een Home; v1, 8 dec 2026, Marcel) - wat de startpagina van stekky.online (login.html) laat bewegen.
//
// In gewone woorden:
//  - Profiel Showcase: vijf telefoontjes scrollen langzaam door de Home van een verzonnen profiel (plaatjes van de echte
//    Home, gemaakt door tests/gen/landing_profielen.py). Raak je er een aan, dan scroll je zelf; even later gaat hij weer
//    vanzelf. Wie minder beweging wil (prefers-reduced-motion), krijgt stilstaande telefoontjes om zelf te scrollen.
//  - Game demo's: elk spel uit SOLO_SPELLEN (solo.js) als kaartje. Tik = het echte spel, 2 minuten (speldemo.js).
//  - De knoppen "Nu registreren" (computer, bovenin) en "Maak een account" openen het tabblad Registreren en scrollen naar het inlogvak.
// Zwaar spul (de spellenlijst, de titelschermen) laadt pas als de demo's bijna in beeld zijn.
const T = window.T || (s => s)
const taal = T.taal === 'en' ? 'en' : 'nl'
const stil = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ── Naar registreren ────────────────────────────────────────────────────────────────────────────────────────────
function naarRegistreren(e) {
  if (e) e.preventDefault()
  const dlg = document.getElementById('demoEinde')
  if (dlg && dlg.open) dlg.close()
  try { window.switchTab('registreren') } catch (x) {}
  const vak = document.getElementById('inlogvak')
  if (vak) vak.scrollIntoView({ behavior: stil ? 'auto' : 'smooth', block: 'start' })
  setTimeout(() => { const veld = document.getElementById('reg-eigennaam'); if (veld && !veld.closest('[hidden]')) veld.focus({ preventScroll: true }) }, stil ? 0 : 450)
}
for (const k of document.querySelectorAll('[data-naar-registreren]')) k.addEventListener('click', naarRegistreren)

// ── Profiel Showcase ────────────────────────────────────────────────────────────────────────────────────────────
const ICONEN = {   // dezelfde lijntekeningen als de menubalk van de app (index.html)
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  vrienden: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  store: '<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  profiel: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
}
const svg = pad => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + pad + '</svg>'
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
for (const balk of document.querySelectorAll('.l-menubalk')) {
  balk.innerHTML = [['home', 'Home'], ['vrienden', 'Vrienden'], ['chat', 'Chat'], ['store', 'Store'], ['profiel', 'Profiel']]
    .map(([id, naam]) => '<span>' + svg(ICONEN[id]) + esc(T(naam)) + '</span>').join('')
}

function laatScrollen(scherm) {
  let richting = 1, wachtTot = performance.now() + 1800, vorige = 0, zichtbaar = false, bezig = false, pos = 0
  const SNELHEID = 26   // pixels per seconde
  const pauze = ms => { wachtTot = performance.now() + ms }
  for (const ev of ['pointerdown', 'wheel', 'touchstart', 'keydown', 'focus']) scherm.addEventListener(ev, () => pauze(6000), { passive: true })
  scherm.addEventListener('scroll', () => { if (Math.abs(scherm.scrollTop - pos) > 2) { pos = scherm.scrollTop; pauze(6000) } }, { passive: true })
  const stap = t => {
    if (!zichtbaar) { bezig = false; return }
    const dt = vorige ? Math.min(0.1, (t - vorige) / 1000) : 0
    vorige = t
    if (t >= wachtTot && !document.hidden) {
      const max = scherm.scrollHeight - scherm.clientHeight
      pos = Math.max(0, Math.min(max, pos + richting * SNELHEID * dt * (richting < 0 ? 4 : 1)))
      scherm.scrollTop = pos
      if (pos >= max - 1 && richting > 0) { richting = -1; pauze(2200) }
      else if (pos <= 0 && richting < 0) { richting = 1; pauze(2600) }
    }
    requestAnimationFrame(stap)
  }
  new IntersectionObserver(([e]) => {
    zichtbaar = e.isIntersecting
    if (zichtbaar && !bezig) { bezig = true; vorige = 0; pos = scherm.scrollTop; requestAnimationFrame(stap) }
  }, { threshold: 0.25 }).observe(scherm)
}

function laadHome(telefoon) {
  const img = telefoon.querySelector('.l-scherm img[data-src]')
  if (!img) return
  const scherm = img.closest('.l-scherm'), achtergrond = telefoon.dataset.achtergrond
  // v2: een achtergrond achter de Home (de Home zelf is daar doorzichtig, tests/gen/landing_profielen.py)
  if (achtergrond && /^assets\/landing\/[a-z0-9-]+\.webp(\?v=\w+)?$/.test(achtergrond)) scherm.style.backgroundImage = 'url("' + achtergrond + '")'
  img.src = img.dataset.src.replace('{taal}', taal)
  img.removeAttribute('data-src')
  if (!stil) laatScrollen(scherm)
}
// v4 (11 dec 2026, Marcel): de vijf Homes zijn samen ongeveer 2 MB. Pas laden als je in de buurt van de Profiel Showcase
// komt, en in de schuifrij alleen de telefoontjes die (bijna) in beeld zijn. Een nieuwe bezoeker hoeft dan niet alles
// meteen binnen te halen.
const telefoonRij = document.getElementById('telefoons')
const telefoons = telefoonRij ? [...telefoonRij.querySelectorAll('.l-telefoon')].filter(f => f.querySelector('.l-scherm img[data-src]')) : []
// Andere telefoontjes met een scrollende Home (de chat bij Samen) laden zoals eerst meteen
for (const f of document.querySelectorAll('.l-telefoon')) if (!telefoons.includes(f) && f.querySelector('.l-scherm img[data-src]')) laadHome(f)
if (telefoonRij && 'IntersectionObserver' in window) {
  const inRij = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { inRij.unobserve(e.target); laadHome(e.target) }
  }, { root: telefoonRij, rootMargin: '0px 320px' })
  const dichtbij = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { dichtbij.disconnect(); for (const f of telefoons) inRij.observe(f) }
  }, { rootMargin: '250px 0px' })
  dichtbij.observe(telefoonRij)
} else telefoons.forEach(laadHome)

// ── Game demo's ─────────────────────────────────────────────────────────────────────────────────────────────────
const lijst = document.getElementById('demoLijst')
const dialoog = document.getElementById('demoEinde')
if (dialoog) dialoog.querySelector('.l-nee').addEventListener('click', () => {
  dialoog.close()
  const demos = document.getElementById('demos')
  if (demos) demos.scrollIntoView({ behavior: stil ? 'auto' : 'smooth', block: 'start' })
})

let demoModule = null
// v3 (11 dec 2026, Marcel): in de app heten deze spellen (nog) Engels; op de Nederlandse startpagina gewoon Nederlands
const NL_NAMEN = { dammen: 'Dammen', vieroprij: 'Vier op een rij', botkaaseiren: 'Boter-kaas-en-eieren' }
const nlNaam = id => (taal === 'nl' && NL_NAMEN[id]) || null
function demoVoorbij({ id, naam }) {
  if (!dialoog) return
  naam = nlNaam(id) || naam
  document.getElementById('demoEindeTekst').textContent =
    T('Vond je {spel} leuk? Met een account speel je zo lang je wilt, ook samen met je vrienden.', { spel: naam })
  try { dialoog.showModal() } catch (e) { dialoog.setAttribute('open', '') }
}

async function laadDemos() {
  if (!lijst || lijst.dataset.klaar) return
  lijst.dataset.klaar = '1'
  try {
    const [demo, solo, titel, icoon] = await Promise.all([
      import('./speldemo.js?v=38'), import('./solo.js?v=410'), import('./titelscherm.js?v=109'), import('./spelicoon.js?v=98')])
    demoModule = demo
    const spellen = demo.demoSpellen(solo.SOLO_SPELLEN, { naamVan: id => nlNaam(id) || titel.titelNaam(id), icoonVan: icoon.spelIcoonSrc })
    const tijd = demo.klokTekst(demo.DEMO_SECONDEN)
    lijst.innerHTML = spellen.map(s => `<li data-soort="${esc(s.soort)}">
      <button type="button" class="l-demo" data-spel="${esc(s.id)}" data-soort="${esc(s.soort)}">
        <span class="l-demobeeld">${s.icoon ? `<img src="${esc(s.icoon)}" alt="" width="128" height="128" loading="lazy" decoding="async">` : `<span class="l-emoji" aria-hidden="true">${esc(s.emoji)}</span>`}</span>
        <span class="l-demotekst"><span class="l-demonaam">${esc(s.naam)}</span>
        <span class="l-demoknop">${esc(T('▶ Speel demo · {tijd}', { tijd }))}</span></span>
      </button></li>`).join('')
    lijst.removeAttribute('aria-busy')
    lijst.addEventListener('click', e => {
      const knop = e.target.closest('.l-demo')
      if (knop) demo.startDemo(knop.dataset.spel, { T, opEinde: demoVoorbij })
    })
  } catch (e) {
    console.error('[startpagina] demo\'s laden', e)
    lijst.removeAttribute('aria-busy')
    lijst.innerHTML = '<li class="l-samen" style="grid-column:1/-1">' + esc(T('De demo\'s konden niet laden. Probeer het later nog eens.')) + '</li>'
  }
}

for (const knop of document.querySelectorAll('.l-filter button')) {
  knop.addEventListener('click', () => {
    const soort = knop.dataset.soort
    for (const k of document.querySelectorAll('.l-filter button')) k.setAttribute('aria-pressed', String(k === knop))
    for (const li of lijst.querySelectorAll('li[data-soort]')) li.hidden = !!soort && li.dataset.soort !== soort
  })
}

if (lijst) {
  if ('IntersectionObserver' in window) {
    const kijker = new IntersectionObserver(([e]) => { if (e.isIntersecting) { kijker.disconnect(); laadDemos() } }, { rootMargin: '600px 0px' })
    kijker.observe(lijst)
  } else laadDemos()
}

// ── Geomon: de echte radar (radar-demo.html, geomondemo.js) en wat je daar zou vinden ──────────────────────────────
// De radar laadt pas als hij bijna in beeld is. "Bekijk de radar bij jou in de buurt" vraagt één keer je plek en geeft die
// aan de radar in het adres (afgerond op ~1 m); hij wordt nergens bewaard. De radar meldt elk gekozen signaal
// (postMessage 'radar-signaal'); het kaartje ernaast laat zien wat je daar zou vinden.
const radar = document.getElementById('radarDemo')
if (radar) {
  const radarScherm = radar.parentElement
  const schaal = () => radarScherm.style.setProperty('--schaal', String(radarScherm.clientWidth / 360))
  schaal(); if ('ResizeObserver' in window) new ResizeObserver(schaal).observe(radarScherm)
  const kijk = new IntersectionObserver(([e]) => { if (e.isIntersecting) { kijk.disconnect(); if (!radar.src) radar.src = radar.dataset.src } }, { rootMargin: '300px 0px' })
  kijk.observe(radar)
  const knop = document.getElementById('radarPlek'), noot = document.getElementById('radarNoot')
  knop.addEventListener('click', () => {
    if (!navigator.geolocation) { noot.textContent = T('Je toestel kan je plek niet delen. Je ziet het centrum van Utrecht.'); return }
    knop.disabled = true
    navigator.geolocation.getCurrentPosition(p => {
      knop.disabled = false
      const r = x => Math.round(x * 1e5) / 1e5
      radar.src = radar.dataset.src + '#lat=' + r(p.coords.latitude) + '&lon=' + r(p.coords.longitude)
      noot.textContent = T('De radar staat nu op jouw plek. Je precieze plek blijft op je toestel. Alleen de kaart van jouw buurt wordt opgehaald.')
    }, () => { knop.disabled = false; noot.textContent = T('Je plek is niet gedeeld. Je ziet het centrum van Utrecht.') },
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 })
  })
  let geomonMod = null
  const kaart = document.getElementById('radarVondst'), beeld = document.getElementById('vondstBeeld')
  const titel = document.getElementById('vondstTitel'), tekst = document.getElementById('vondstTekst')
  window.addEventListener('message', async e => {
    if (e.origin !== location.origin || e.source !== radar.contentWindow) return
    const d = e.data || {}
    if (d.fibro !== 'radar-signaal') return
    if (d.eigen === false && radar.src.includes('#lat=')) noot.textContent = T('Je plek ligt buiten de kaart (Geomon is er nu in Nederland, België en Luxemburg). Je ziet het centrum van Utrecht.')
    try { geomonMod ||= await Promise.all([import('./geomon.js?v=27'), import('./geomonkist.js?v=24')]) } catch (x) { return }
    const [G, K] = geomonMod
    const waar = (Number.isFinite(d.afstand) ? d.afstand + ' m' : '') + (d.windstreek ? ' ' + T('richting') + ' ' + d.windstreek : '')
    let b, t, x
    if (d.soort === 'geomon') {
      const s = G.soort(d.geomon) || G.SOORTEN[0], naam = taal === 'en' ? s.naamEn : s.naam
      b = s.plaatje; t = T('Hier leeft misschien een {naam}', { naam }); x = T('Een geomon, {waar}. Loop erheen en vang hem!', { waar })
    } else if (d.soort === 'kist') {
      b = K.plaatje(K.kiesKist(d.gebied), false, true); t = T('Er glinstert een kist!'); x = T('{waar}. Open hem met slaan, gooien, schudden of trekken.', { waar })
    } else if (d.soort === 'kruiden') {
      b = './assets/geomon/kruiden.webp?v=1'; t = T('Geneeskrachtige kruiden'); x = T('{waar}. Goed voor de levensbalk van je geomon.', { waar })
    } else if (d.soort === 'nest') {
      b = './assets/geomon/marker-nest.webp?v=1'; t = T('Een nest met een geomon-ei!'); x = T('{waar}. Broed het uit in je tas.', { waar })
    } else return
    kaart.classList.add('wissel')
    setTimeout(() => { beeld.src = b; titel.textContent = t; tekst.textContent = x; kaart.classList.remove('wissel') }, stil ? 0 : 250)
  })
}

// ── Samen: de kop en de balk van de chat (stil), en de video van samen spelen ──────────────────────────────────────
for (const img of document.querySelectorAll('.l-chatscherm > img[data-src]')) { img.src = img.dataset.src.replace('{taal}', taal); img.removeAttribute('data-src') }
const video = document.getElementById('samenVideo')
if (video) {
  video.poster = video.dataset.poster.replace('{taal}', taal)
  if (stil) video.controls = true            // minder beweging: niet vanzelf spelen, wel met een knop
  const kijk = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (!video.currentSrc && video.querySelector('source[data-src]')) {   // WebM (VP9) eerst, anders MP4 (H.264)
        for (const bron of video.querySelectorAll('source[data-src]')) { bron.src = bron.dataset.src.replace('{taal}', taal); bron.removeAttribute('data-src') }
        video.load()
      }
      if (!stil) video.play().catch(e => { if (e && e.name === 'NotAllowedError') video.controls = true })   // geen vanzelf spelen toegestaan: dan met knoppen
    } else if (!video.paused) video.pause()
  }, { threshold: 0.3 })
  kijk.observe(video)
}
