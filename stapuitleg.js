// stapuitleg.js - leer een spel met een oefenpotje (30 dec 2026, Marcel). Een kaartje boven het speelveld zegt steeds één
// ding dat je moet doen, en een ring wijst aan waar je tikt. Alleen de goede zet mag, dus de les kan niet vastlopen.
// Wegklikken mag altijd: later ga je verder bij dezelfde stap, of je begint opnieuw. Gebruikt door OpenDuelyst en Tanks of Freedom.
//
//   const uitleg = maakStapUitleg({ sleutel, doos, voor, les, spel, zelfde, wijs, laad, kijk, stop, klaar })
//     sleutel   localStorage, bv. 'fibro_tanks_uitleg';  doos = het hele spel;  voor = het kaartje komt vóór dit element
//     les       { versie, begin() → stand, STAPPEN } (zonder scherm, zoals tanks-les.js). Een stap:
//               { id, tekst, woorden, zet(spel) → de zet die nu moet, vijand: [spel => zet], wijs: vrij te kiezen }
//               zonder zet: alleen lezen, met een knop Verder
//     spel()    de stand nu;  zelfde(a, b) → is dit de gevraagde zet?
//     wijs(stap, zet) → een element, of { x, y, r } op het scherm (client-maten), of null
//     laad(stand)  toon deze stand;  kijk(stap, zet)  een nieuwe stap begint (bv. de kaart erheen schuiven)
//     stop()    de speler klikt de uitleg weg;  klaar()  de laatste stap is gedaan
//   uitleg.start(opnieuw)   beginnen, of verder waar je was;  uitleg.aan() → loopt hij nu?
//   uitleg.mag(zet)         vóór elke zet van de speler: true = doen (daarna uitleg.gedaan()), false = niet de bedoeling
//   uitleg.gedaan()         de zet (en de beurt van de vijand) is klaar: volgende stap
//   uitleg.vijandZet()      de volgende vaste zet van de vijand in deze stap, of null
//   uitleg.knop() → { tekst, klein, eerst }  voor het startscherm;  uitleg.sluit()  weg ermee, zonder stop()
import { maakPotje } from './potje.js?v=1'
const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Stap {n} van {m}': 'Step {n} of {m}', 'Verder': 'Next', 'Uitleg sluiten': 'Close tutorial', 'Leer het spel': 'Learn the game',
  'Oefenpotje in {m} stappen': 'Practice game in {m} steps', 'Uitleg: ga verder': 'Tutorial: continue', 'Uitleg opnieuw': 'Tutorial again',
  'Doe eerst wat hier staat.': 'First do what it says here.', 'De ander is aan zet. Kijk wat hij doet.': 'The other side is playing. Watch what it does.',
  'Uitleg klaar!': 'Tutorial done!', 'Je kent nu de basis. Tip: begin met een potje op Makkelijk.': 'You know the basics now. Tip: start with a game on Easy.',
  'Een echt potje': 'A real game', 'Stoppen met de uitleg': 'Leave the tutorial',
})
const STIJL = `
.su-kaart{position:relative;box-sizing:border-box;min-height:114px;display:flex;gap:8px;align-items:center;margin:0 8px 6px;padding:8px 8px 8px 12px;border-radius:14px;background:#3a1d66;box-shadow:0 0 0 2px #c084fc;color:#fff;font-size:14px;line-height:1.35;flex:none}
.su-kaart .su-t{flex:1;min-width:0}
.su-kaart small{display:block;color:#d9b8ff;font-weight:800;font-size:12px}
.su-kaart button{border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;min-height:44px;min-width:44px;padding:0 12px;flex:none}
.su-kaart .su-x{background:#1a0a2e;padding:0}
@media(min-width:700px){.su-kaart{min-height:66px}}
.su-kaart.nee{animation:sunee .3s}
@keyframes sunee{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.su-ring{position:absolute;z-index:4;pointer-events:none;box-sizing:border-box;border:3px solid #ffd65a;border-radius:14px;box-shadow:0 0 0 2px #1a0a2e,0 0 14px #ffd65a;display:none;animation:suring 1s ease-in-out infinite}
.su-ring.rond{border-radius:50%}
@keyframes suring{50%{opacity:.55;transform:scale(1.08)}}
@media(prefers-reduced-motion:reduce){.su-ring,.su-kaart.nee{animation:none}}`

export function maakStapUitleg({ sleutel, doos, voor, les, spel, zelfde, wijs, laad, kijk = () => {}, stop = () => {}, klaar = () => {} }) {
  const STAPPEN = les.STAPPEN, m = STAPPEN.length
  const potje = maakPotje(sleutel, { geldig: s => !!s.klaar || (s.versie === les.versie && !!STAPPEN[s.stap] && !!s.spel) })
  let nr = -1, kaart = null, ring = null, raf = 0, bezig = false, straksWeg = false, vijand = 0
  const aan = () => nr >= 0
  const zetNu = () => { const s = STAPPEN[nr]; return s && s.zet ? s.zet(spel()) : null }

  function bouw() {
    if (kaart) return
    if (!document.getElementById('stapuitleg-stijl')) { const s = document.createElement('style'); s.id = 'stapuitleg-stijl'; s.textContent = STIJL; document.head.appendChild(s) }
    kaart = document.createElement('div'); kaart.className = 'su-kaart'; kaart.setAttribute('role', 'status')
    kaart.innerHTML = '<div class="su-t"><small></small><span></span></div><button type="button" class="su-verder"></button><button type="button" class="su-x">✕</button>'
    kaart.querySelector('.su-verder').textContent = T('Verder'); kaart.querySelector('.su-x').setAttribute('aria-label', T('Uitleg sluiten'))
    kaart.querySelector('.su-verder').onclick = () => { if (!bezig) volgende() }
    // midden in een zet: eerst de zet afmaken, dan pas weg
    kaart.querySelector('.su-x').onclick = () => { if (bezig) { straksWeg = true; kaart.style.opacity = '.5' } else weg() }
    voor.before(kaart)
    ring = document.createElement('div'); ring.className = 'su-ring'; doos.appendChild(ring)
    const lus = () => { if (!kaart) return; if (!doos.isConnected) { sluit(); return } zetRing(); raf = requestAnimationFrame(lus) }
    raf = requestAnimationFrame(lus)
  }
  function zetRing() {
    let p = null
    if (!bezig) { try { p = wijs(STAPPEN[nr], zetNu()) } catch (e) { p = null } }
    if (!p) { ring.style.display = 'none'; return }
    const d = doos.getBoundingClientRect()
    let v
    if (p.getBoundingClientRect) { const r = p.getBoundingClientRect(); v = [r.left - 4, r.top - 4, r.width + 8, r.height + 8]; ring.classList.remove('rond') }
    else {
      const vak = voor.getBoundingClientRect()
      if (p.x < vak.left || p.x > vak.right || p.y < vak.top || p.y > vak.bottom) { ring.style.display = 'none'; return }
      v = [p.x - p.r, p.y - p.r, p.r * 2, p.r * 2]; ring.classList.add('rond')
    }
    Object.assign(ring.style, { display: 'block', left: v[0] - d.left + 'px', top: v[1] - d.top + 'px', width: v[2] + 'px', height: v[3] + 'px' })
  }
  const schrijf = tekst => { kaart.querySelector('small').textContent = '🎓 ' + T('Stap {n} van {m}', { n: nr + 1, m }); kaart.querySelector('span').textContent = tekst }
  function toon() {
    const s = STAPPEN[nr]
    bouw(); bezig = false; vijand = 0
    schrijf(T(s.tekst, s.woorden)); kaart.querySelector('.su-verder').style.display = s.zet ? 'none' : ''
    potje.bewaar({ versie: les.versie, stap: nr, spel: spel() })
    kijk(s, zetNu())
  }
  function volgende() { if (straksWeg && nr < m - 1) { nr++; potje.bewaar({ versie: les.versie, stap: nr, spel: spel() }); weg(); return } if (nr >= m - 1) { potje.bewaar({ klaar: true }); sluit(); klaar(); return } nr++; toon() }
  function sluit() { nr = -1; bezig = false; straksWeg = false; cancelAnimationFrame(raf); if (kaart) { kaart.remove(); ring.remove(); kaart = ring = null } }
  function weg() { sluit(); stop() }

  return {
    aan, sluit, weg: () => { if (bezig) straksWeg = true; else if (aan()) weg() },
    async start(opnieuw = false) {
      const oud = opnieuw ? null : potje.lees(), verder = oud && !oud.klaar
      sluit()
      const stand = verder ? oud.spel : les.begin()
      nr = verder ? oud.stap : 0; bouw(); bezig = true
      await laad(stand)
      if (aan()) toon()
    },
    mag(z) {
      if (!aan()) return true
      const moet = bezig ? null : zetNu()
      if (moet && zelfde(z, moet)) { bezig = true; if (STAPPEN[nr].vijand) schrijf(T('De ander is aan zet. Kijk wat hij doet.')); return true }
      if (!bezig) { kaart.classList.remove('nee'); void kaart.offsetWidth; kaart.classList.add('nee'); kijk(STAPPEN[nr], moet) }
      return false
    },
    gedaan() { if (aan() && bezig) volgende() },
    vijandZet() { const l = aan() && STAPPEN[nr].vijand; return l && vijand < l.length ? l[vijand++](spel()) : null },
    knop() {
      const s = potje.lees()
      return !s ? { tekst: '🎓 ' + T('Leer het spel'), klein: T('Oefenpotje in {m} stappen', { m }), eerst: true }
        : s.klaar ? { tekst: '🎓 ' + T('Uitleg opnieuw'), klein: T('Oefenpotje in {m} stappen', { m }), eerst: false }
          : { tekst: '🎓 ' + T('Uitleg: ga verder'), klein: T('Stap {n} van {m}', { n: s.stap + 1, m }), eerst: true }
    },
    // voor de browsertest
    stap: () => (aan() ? STAPPEN[nr].id : null), moet: zetNu, klaarVoorZet: () => aan() && !bezig,
  }
}
