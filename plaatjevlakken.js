// plaatjevlakken.js (v1, 3 dec 2026, Marcel) - een getekend plaatje dat werkt: knoppen en vakjes precies op de tekening.
//
// In gewone woorden: je tekent een machine, kast of bord (bijvoorbeeld een automaat met een schermpje, vakjes en een
// knop). Dit maakt er een element van met je tekening als achtergrond, en zet daar jouw eigen knoppen en teksten
// overheen, precies op de plek waar ze op de tekening staan. Plekken geef je in procenten van de tekening, dus het
// klopt op elk scherm. Het plaatje wordt zo groot als past (smal scherm: bijna de hele breedte; laag scherm: kleiner).
// Uit Geomon (de zes automaten, geomonwidget.js: UITERLIJK).
//
//   const kast = maakPlaatje({ plaatje: './assets/x.webp?v=1', r: 1.92, klasse: 'mijn-kast', maxBreed: 380 })
//     r         hoogte gedeeld door breedte van de tekening (1200 x 600 = 2)
//     maxBreed  hoogstens zo breed (px); hoogstens 92% van het scherm en 88% van de hoogte
//   kast.append(vlak(knop, [27.5, 83.6, 45, 5.9]))
//     [links, boven, breed, hoog] in % van de tekening. Meten: leg een raster van 5% over je tekening (of open hem in een
//     tekenprogramma en deel de pixels door de breedte/hoogte).
//   Afdekken (bijv. een getekende tekst in een andere taal): geef het vlak een eigen achtergrondkleur.
const STIJL = `
.pv-plaatje{position:relative;width:min(92vw,var(--pv-max,380px),calc(88dvh / var(--r)));aspect-ratio:1/var(--r);background:center/100% 100% no-repeat}
.pv-plaatje>*{position:absolute;box-sizing:border-box}
`

function zetStijl() {
  if (typeof document === 'undefined' || document.getElementById('pv-plaatje-stijl')) return
  const s = document.createElement('style'); s.id = 'pv-plaatje-stijl'; s.textContent = STIJL
  document.head.append(s)
}

export function maakPlaatje({ plaatje, r, klasse = '', maxBreed = 380 } = {}) {
  zetStijl()
  const e = document.createElement('div')
  e.className = 'pv-plaatje' + (klasse ? ' ' + klasse : '')
  e.style.setProperty('--r', r)
  if (maxBreed) e.style.setProperty('--pv-max', maxBreed + 'px')
  if (plaatje) e.style.backgroundImage = 'url(' + plaatje + ')'
  return e
}

// Zet een element op een plek van de tekening: [links, boven, breed, hoog] in %.
export function vlak(e, [l, t, w, h]) {
  Object.assign(e.style, { left: l + '%', top: t + '%', width: w + '%', height: h + '%' })
  return e
}
