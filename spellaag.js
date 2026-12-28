// spellaag.js - het scherm over een spel heen (25 dec 2026, Marcel): het startscherm, de spelregels, het ⚙️-menu,
// het eindscherm, "Tegen wie?" en "Beurt voor …". Samengevoegd uit de negen spellen van 24 dec 2026 (2048, Parity,
// Sudoku, Torenbouw, Edelmijn, Elematter, Patience, Tanks of Freedom, OpenDuelyst), die dit elk zelf bouwden.
//
//   const laag = maakSpelLaag(element, { knopKlasse, html, extra, opKnop })
//     element: een bestaande laag met <h2>, <p> en <div class="rij"> (de stijl houdt het spel zelf), óf een vak waarin
//              de laag gemaakt wordt (met de standaardstijl, klasse sl-laag).
//     knopKlasse: de klasse van de knoppen ('t48-knop'). html: knopteksten als HTML (met <small>). extra: een
//     selector voor een vak in de laag waar extra inhoud komt. opKnop(): eerst bij elke tik (bv. geluid ontgrendelen).
//   laag.toon(kop, tekst, knoppen, { lijst, midden, extra }) → het .rij-element
//     een knop: [tekst, doe, derde, keus] of { tekst, doe, klein, licht, keus, data, klasse }
//       derde = een tekst (komt klein onder de knop), true (klasse 'licht') of een object { klein, licht, keus, … }
//       keus = data-keus (zo vinden de browsertests de knop)
//     lijst: knoppen onder elkaar (klasse 'lijst' op de rij); midden: tekst in het midden (klasse 'mid' op de p);
//     extra: een element dat boven de knoppen komt (en bij de volgende toon of sluit weer weggaat)
//   laag.logo(kop, adres) → een plaatje in plaats van deze ene kop (op de andere schermen blijft het een gewone kop). Laadt het
//     plaatje niet, dan blijft de tekst staan. Eigen stijl? Geef .logo h2 een maat en background:var(--logo).
//   laag.sluit(), laag.open() (staat hij open?), laag.el (het element)
//
//   kiesTegenstander(laag, { kop, tekst, kies, terug, samen = true, niveaus, samenKlein })  → "Tegen wie?"
//     kies(niveau) met 'makkelijk' | 'normaal' | 'moeilijk' | 'samen'
//   beurtDoorgeven(laag, wie) → Promise: "Beurt voor {wie}. Geef de telefoon aan {wie}." met "Ik ben er"
const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Tegen wie?': 'Against whom?', 'Makkelijk': 'Easy', 'Normaal': 'Normal', 'Moeilijk': 'Hard', 'Tegen de computer': 'Against the computer',
  'Samen op één telefoon': 'Together on one phone', 'Terug': 'Back', 'Beurt voor {wie}': 'Turn for {wie}',
  'Geef de telefoon aan {wie}.': 'Hand the phone to {wie}.', 'Ik ben er': 'I\'m ready',
})

export const NIVEAUS = ['makkelijk', 'normaal', 'moeilijk']
const NIVEAU_NAAM = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' }

// De standaardstijl voor een nieuwe laag (een spel met een eigen laag houdt zijn eigen stijl).
export const SPELLAAG_STIJL = `
.sl-laag{position:absolute;inset:0;background:rgba(26,10,46,.94);display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:70px 14px 16px;text-align:center;z-index:5;box-sizing:border-box;overflow:auto;color:#fff}
.sl-laag h2{margin:0;font-size:24px}
.sl-laag.logo h2{flex:none;width:min(420px,92vw,80vh);aspect-ratio:var(--logo-maat,3);background:var(--logo) center/contain no-repeat;font-size:0;color:transparent}
.sl-laag p{margin:0;opacity:.92;max-width:500px;line-height:1.45;white-space:pre-line}
.sl-laag .rij{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;width:min(520px,100%)}
.sl-laag .rij.lijst{grid-template-columns:1fr;width:min(340px,100%)}
.sl-knop{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:16px;min-height:50px;padding:6px 12px}
.sl-knop small{display:block;font-weight:600;font-size:12px;opacity:.85;margin-top:2px}
.sl-knop.licht{background:#3a1d66}`

function stijlErbij() {
  if (typeof document === 'undefined' || document.getElementById('spellaag-stijl')) return
  const s = document.createElement('style'); s.id = 'spellaag-stijl'; s.textContent = SPELLAAG_STIJL
  document.head.appendChild(s)
}

export function maakSpelLaag(element, { knopKlasse, html = false, extra = null, opKnop = null } = {}) {
  let el = element
  if (!el.querySelector(':scope > h2')) {
    stijlErbij()
    el = document.createElement('div'); el.className = 'sl-laag'
    el.innerHTML = '<h2></h2><p></p><div class="rij"></div>'
    element.appendChild(el)
    knopKlasse = knopKlasse || 'sl-knop'
  }
  const kop = el.querySelector(':scope > h2'), tekstEl = el.querySelector(':scope > p'), rijEl = el.querySelector(':scope > .rij')
  const extraVak = extra ? el.querySelector(extra) : null
  let erbij = null, logoKop = null
  const zetLogo = () => el.classList.toggle('logo', logoKop !== null && kop.textContent === logoKop)
  const haalExtraWeg = () => { if (erbij) { erbij.remove(); erbij = null } if (extraVak) extraVak.innerHTML = '' }

  function maakKnop(k) {
    const o = Array.isArray(k) ? { tekst: k[0], doe: k[1], ...(typeof k[2] === 'string' ? { klein: k[2] } : k[2] === true ? { licht: true } : (k[2] && typeof k[2] === 'object' ? k[2] : {})), ...(k[3] ? { keus: k[3] } : {}) } : k
    const b = document.createElement('button'); b.type = 'button'
    b.className = [knopKlasse, o.licht ? 'licht' : '', o.klasse || ''].filter(Boolean).join(' ')
    if (html || o.html) b.innerHTML = o.tekst; else b.textContent = o.tekst
    if (o.klein) { const s = document.createElement('small'); s.textContent = o.klein; b.appendChild(s) }
    if (o.keus) b.dataset.keus = o.keus
    if (o.data) for (const [a, w] of Object.entries(o.data)) b.dataset[a] = w
    b.onclick = e => { e.stopPropagation(); if (opKnop) opKnop(); if (o.doe) o.doe() }
    return b
  }
  const laag = {
    el,
    toon(titel, tekst, knoppen = [], opties = {}) {
      kop.textContent = titel; zetLogo()
      tekstEl.textContent = tekst || ''
      tekstEl.style.display = tekst ? '' : 'none'
      if (opties.midden !== undefined) tekstEl.classList.toggle('mid', !!opties.midden)
      haalExtraWeg()
      const rij = rijEl; rij.innerHTML = ''
      if (opties.lijst !== undefined) rij.classList.toggle('lijst', !!opties.lijst)
      if (opties.extra) { if (extraVak) extraVak.appendChild(opties.extra); else { erbij = opties.extra; el.insertBefore(erbij, rij) } }
      for (const k of knoppen) rij.appendChild(maakKnop(k))
      el.style.display = 'flex'
      // Een laag die zijn inhoud in het midden zet (justify-content:center), laat lange spelregels op een klein scherm aan de
      // bovenkant buiten beeld vallen, en daar kun je niet naartoe scrollen. Met automatische marges staat het nog steeds in
      // het midden als het past, en begint het anders gewoon bovenaan (27 dec 2026: Patience, Elematter, 2048, Torenbouw).
      if (typeof getComputedStyle === 'function' && getComputedStyle(el).justifyContent === 'center') {
        Object.assign(el.style, { justifyContent: 'flex-start', overflowY: 'auto', touchAction: 'pan-y' })
        kop.style.marginTop = 'auto'; rijEl.style.marginBottom = 'auto'
      }
      el.scrollTop = 0
      return rij
    },
    knop: maakKnop,
    logo(titel, adres) {
      const plaat = new Image()
      plaat.onload = () => { logoKop = titel; kop.style.setProperty('--logo', 'url("' + plaat.src + '")'); kop.style.setProperty('--logo-maat', plaat.naturalWidth + '/' + plaat.naturalHeight); zetLogo() }
      plaat.src = adres
    },
    sluit() { el.style.display = 'none'; haalExtraWeg() },
    open: () => el.style.display === 'flex',
  }
  return laag
}

// "Tegen wie?": de computer op drie niveaus, of samen op één telefoon.
export function kiesTegenstander(laag, { kop = T('Tegen wie?'), tekst = '', kies, terug, samen = true, niveaus = NIVEAUS, samenKlein = '', lijst } = {}) {
  const knoppen = niveaus.map(n => [T(NIVEAU_NAAM[n] || n), () => kies(n), T('Tegen de computer'), n])
  if (samen) knoppen.push([T('Samen op één telefoon'), () => kies('samen'), samenKlein || undefined, 'samen'])
  if (terug) knoppen.push([T('Terug'), terug, undefined, 'terug'])
  return laag.toon(kop, tekst, knoppen, { lijst: lijst ?? true, midden: true })
}

// "Beurt voor …": de telefoon doorgeven bij samen op één telefoon. Klaar als de volgende speler op "Ik ben er" tikt.
export function beurtDoorgeven(laag, wie) {
  return new Promise(klaar => laag.toon(T('Beurt voor {wie}', { wie }), T('Geef de telefoon aan {wie}.', { wie }), [[T('Ik ben er'), () => { laag.sluit(); klaar() }, undefined, 'ikbener']], { midden: true }))
}
