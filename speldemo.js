// speldemo.js (v1, 8 dec 2026, Marcel) - een spel even uitproberen zonder account, met een klokje.
//
// In gewone woorden: op de startpagina (login.html) staat elk spel dat je tegen de computer of alleen kunt spelen
// (SOLO_SPELLEN in solo.js). Tik je erop, dan komt het titelscherm en speel je het echte spel in een venster
// (spel.html?demo=1: geen tokens, geen scorebord, geen vrienden). Linksboven loopt een klokje af (DEMO_SECONDEN). Staat
// het op 0, dan sluit het venster en vraagt de pagina of je een account wilt maken. Zit je in een ander tabblad of is
// je scherm uit, dan staat het klokje stil.
//
// Gebruik:
//   import { demoSpellen, startDemo } from './speldemo.js?v=19'
//   const lijst = demoSpellen(SOLO_SPELLEN)         // [{ id, naam, soort, icoon, emoji }]
//   startDemo('dammen', { T, opEinde: ({ id, naam }) => ... })
//
// Zonder DOM bruikbaar (voor tests): klokTekst, maakAftelklok, demoSpellen, demoAdres, SOORTEN.
export const DEMO_SECONDEN = 120

// Welke soort een spel is (voor de knopjes Kaarten / Bord / Arcade op de startpagina). Onbekend = 'arcade'.
export const SOORTEN = ['kaart', 'bord', 'arcade']
const SOORT_VAN = {
  pesten: 'kaart', toepen: 'kaart', eenentwintigen: 'kaart', koningsjacht: 'kaart', eenendertigen: 'kaart',
  pokertexasholdem: 'kaart', videopoker: 'kaart', hogerlager: 'kaart', fruitautomaat: 'kaart',
  botkaaseiren: 'bord', vieroprij: 'bord', schaken: 'bord', dammen: 'bord', geomonarena: 'bord',
}
// De volgorde op de pagina: eerst de spellen die het meest "Stekky" zijn, daarna de rest zoals in solo.js.
const EERST = ['koningsjacht', 'geomonarena', 'pokertexasholdem', 'schaken', 'dammen', 'shmup', 'pesten', 'toepen']

export const soortVan = id => SOORT_VAN[id] || 'arcade'
export const demoAdres = id => 'spel.html?spel=' + encodeURIComponent(id) + '&demo=1'

// 125 -> '2:05'
export function klokTekst(seconden) {
  const s = Math.max(0, Math.ceil(Number(seconden) || 0))
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

// Het klokje zonder scherm: tik() geeft de seconden die nog over zijn. Alleen tijd waarin zichtbaar() waar is, telt.
export function maakAftelklok({ seconden = DEMO_SECONDEN, nu = () => Date.now(), zichtbaar = () => true } = {}) {
  let gebruikt = 0, vorige = nu()
  return {
    tik() {
      const t = nu()
      if (zichtbaar()) gebruikt += Math.max(0, t - vorige)
      vorige = t
      return Math.max(0, seconden - gebruikt / 1000)
    },
  }
}

// De lijst voor de startpagina uit SOLO_SPELLEN (solo.js): elk spel dat je zonder vriend kunt spelen.
// naamVan(id) geeft de naam in de goede taal (titelNaam uit titelscherm.js); icoonVan(id) het plaatje (spelicoon.js).
export function demoSpellen(soloSpellen, { naamVan = null, icoonVan = null } = {}) {
  const ids = Object.keys(soloSpellen || {}).filter(id => /^[a-z][a-z0-9_-]{1,30}$/.test(id) && !soloSpellen[id].wachtspel)   // een wachtspelletje staat er niet tussen (30 dec 2026)
  const plek = id => { const i = EERST.indexOf(id); return i < 0 ? EERST.length + ids.indexOf(id) : i }
  return ids.sort((a, b) => plek(a) - plek(b)).map(id => ({
    id, soort: soortVan(id),
    naam: (naamVan && naamVan(id)) || soloSpellen[id].naam || id,
    emoji: soloSpellen[id].icon || '🎮',
    icoon: (icoonVan && icoonVan(id)) || null,
  }))
}

// ── Op de pagina ──────────────────────────────────────────────────────────────────────────────────────────────────
let css = false
function zetCss(doc) {
  if (css) return
  css = true
  const st = doc.createElement('style')
  st.textContent = `
.sd-klok { position:fixed; z-index:10046; left:calc(env(safe-area-inset-left, 0px) + 12px); top:calc(env(safe-area-inset-top, 0px) + 12px);
  display:flex; align-items:center; gap:6px; padding:6px 12px 6px 10px; border-radius:999px; background:rgba(20,8,36,.82);
  border:1px solid rgba(192,132,252,.6); color:#fff; font:700 14px/1 'DM Sans',system-ui,sans-serif; letter-spacing:.02em;
  box-shadow:0 6px 18px rgba(0,0,0,.35); backdrop-filter:blur(6px); pointer-events:none; font-variant-numeric:tabular-nums; }
.sd-klok small { font-weight:600; font-size:11px; opacity:.8; text-transform:uppercase; letter-spacing:.08em; }
.sd-klok.bijna { border-color:#fbbf24; color:#fde68a; animation:sdPuls 1s ease-in-out infinite; }
@keyframes sdPuls { 50% { transform:scale(1.06); } }
@media (prefers-reduced-motion: reduce) { .sd-klok.bijna { animation:none; } }`
  doc.head.appendChild(st)
}

let lopend = null   // de demo die nu loopt: { stop }

// Start een demo. Geeft niets terug; opEinde({ id, naam }) als de tijd op is (niet als je zelf het venster sluit).
export async function startDemo(id, { T = s => s, seconden = DEMO_SECONDEN, opEinde = null, doc = document } = {}) {
  if (lopend) lopend.stop()
  const { openSpelMetTitel, sluitSpel, titelNaam } = await import('./titelscherm.js?v=109')
  const naam = titelNaam(id)
  zetCss(doc)
  let klok = null, timer = 0, klaar = false
  const stop = () => {
    klaar = true
    clearInterval(timer)
    if (klok) klok.remove()
    klok = null
    if (lopend && lopend.stop === stop) lopend = null
  }
  lopend = { stop }
  openSpelMetTitel(id, demoAdres(id), {
    altijdVenster: true,
    bijOpen() {
      if (klaar) return
      const teller = maakAftelklok({ seconden, zichtbaar: () => doc.visibilityState !== 'hidden' })
      klok = doc.createElement('div')
      klok.className = 'sd-klok'
      klok.setAttribute('role', 'timer')
      klok.setAttribute('aria-live', 'off')
      const tijd = doc.createElement('span')
      const label = doc.createElement('small'); label.textContent = T('Demo')
      klok.append('⏱', tijd, label)
      doc.body.appendChild(klok)
      const werk = () => {
        const over = teller.tik()
        tijd.textContent = klokTekst(over)
        klok.classList.toggle('bijna', over <= 15)
        klok.setAttribute('aria-label', T('Nog {tijd} demo', { tijd: klokTekst(over) }))
        if (over > 0) return
        stop()
        sluitSpel()
        if (typeof opEinde === 'function') opEinde({ id, naam })
      }
      werk()
      timer = setInterval(werk, 250)
    },
    bijDicht: stop,
  })
}
