// eenentwintigen-ui.js - Eenentwintigen, het derde kaartspel op de BLAUWDRUK voor kaartspellen (v1, 11 nov 2026).
//
// In gewone woorden: de regels staan in eenentwintigen.js, de tafel in kaartspel-hulp.js. Tik of veeg op de stapel
// voor een kaart, tik op "Ik blijf" als je genoeg hebt. Aan het eind draait de ander zijn kaarten om (ze vliegen
// open op tafel). Over het spelkanaal precies zoals Pesten: 'zet', 'vraag-stand'/'stand', 'opnieuw', 'kaartreactie'.
// 27 nov 2026 (Marcel): tegen de computer zet je tokens in (casino.js). spel.html zet window.fibroCasino klaar;
// in de chat (tegen een vriend) bestaat het niet en speel je zonder inzet.
import * as P from './eenentwintigen.js?v=1'
import { maakKaartTafel, REACTIES } from './kaartspel-hulp.js?v=42'
import { maakDelerKanaal } from './delerkanaal.js?v=1'
import { meldGeslagen } from './beurtspel-hulp.js?v=1'
import { verschil, uitbetaling } from './casino.js?v=9'
import { maakGilded, gildedOpties } from './gilded-tafel.js?v=3'
import { kiesSalonSpelers, salonPlaatje } from './salonspelers.js?v=1'   // 1 dec 2026 (Marcel): de Gilded Age-tafel, zoals Poker
import { benIkVolwassen } from './leeftijd.js?v=1'
import { maakBlackjackLounge } from './blackjack-lounge.js?v=2'
import { kinderKaart, rekenHand } from './blackjack-kinderen.js?v=1'
import { leesScorestem, maakScorestem, STEM_SLEUTEL } from './blackjack-stem.js?v=2'
import { verliesBom, nieuweRondeGeluid, inzetVensterGeluid, inzetKeuzeGeluid, blijfGeluid, eenentwintigGeluid } from './blackjack-geluid.js?v=3'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
const BEURT_SECONDEN = 30
const UITSLAG_PAUZE = 850
const BLIJF_INDRUKTIJD = 280
const wacht = ms => new Promise(k => setTimeout(k, ms))
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const SESSIE_ZONDER_INZET = 'stekky-blackjack-zonder-inzet-sessie'
const KINDER_INSTELLING = 'stekky-blackjack-kindermodus'
const BANK_SNELHEID = 'stekky-blackjack-bank-snelheid'
const EXTRA_KIJKTIJD = 'stekky-blackjack-extra-kijktijd'
const BANK_TELLING = 'stekky-blackjack-bank-telling'
function leesBankTelling() {
  try { return localStorage.getItem(BANK_TELLING) !== 'uit' } catch { return true }
}
function leesKijktijd() {
  try {
    const waarde = Number(localStorage.getItem(EXTRA_KIJKTIJD))
    return Number.isFinite(waarde) ? Math.min(5000, Math.max(0, waarde)) : 0
  } catch { return 0 }
}
function leesBankSnelheid() {
  try {
    const waarde = Number(localStorage.getItem(BANK_SNELHEID))
    return Number.isFinite(waarde) ? Math.min(4, Math.max(1, waarde)) : 1
  } catch { return 1 }
}
function leesKindermodus() {
  try { const v = JSON.parse(localStorage.getItem(KINDER_INSTELLING) || '{}'); return { aan: v.aan === true, stap: v.stap === true } }
  catch { return { aan: false, stap: false } }
}

function scoreCijfer(totaal) {
  const cijfer = document.createElement(totaal >= P.DOEL ? 'strong' : 'span')
  cijfer.className = 'bj-score'
  cijfer.textContent = totaal
  if (totaal > P.DOEL) cijfer.classList.add('bj-score-bust')
  if (totaal === P.DOEL) {
    cijfer.classList.add('bj-score-perfect')
    const icoon = document.createElement('span')
    icoon.setAttribute('aria-hidden', 'true')
    icoon.textContent = '🃏'
    cijfer.append(icoon)
  }
  return cijfer
}

export function start({ spelKanaal, benIkSpeler1, vriendNaam }) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🎴 ' + T('Gilded Age Black Jack')   // 1 dec 2026 (Marcel): de nieuwe naam
  const ik = benIkSpeler1 ? 1 : 2, hij = ik === 1 ? 2 : 1
  const solo = Boolean(spelKanaal && spelKanaal.isSolo)
  // 1 dec 2026 (Marcel): tegen de computer is de dealer een Salonspeler (salonspelers.js), met portret en naam
  const dealer = solo ? kiesSalonSpelers(1)[0] : null
  const naam = solo ? dealer.volledig : (vriendNaam || T('vriend'))
  const naamHtml = esc(naam)   // in de pilletjes (html): de naam van je vriend veilig

  let staat = null, spelId = -1, nr = 0
  let bezig = 0
  let rij = Promise.resolve()
  const score = { [ik]: 0, [hij]: 0 }
  let nettoTokens = 0
  let zonderInzetOnthouden = false
  try { zonderInzetOnthouden = sessionStorage.getItem(SESSIE_ZONDER_INZET) === '1' } catch {}
  const kinderen = leesKindermodus()
  let bankSnelheid = leesBankSnelheid()
  let extraKijktijd = leesKijktijd()
  let bankTelling = leesBankTelling(), bankAanHetTonen = false
  const scorestemKeuze = leesScorestem()
  let viering = 0, bankZicht = 0, volgendeKaart = null, vorigeBeurt = ''
  const geteld = new Set()
  const muntAnimatieGetoond = new Set()
  const casino = solo && window.fibroCasino && window.fibroCasino.spel === 'eenentwintigen' ? window.fibroCasino : null
  const lounge = casino?.blackjackLounge && benIkVolwassen() === true ? maakBlackjackLounge(T) : null
  let blackjackDeck = 'salon'
  try { blackjackDeck = localStorage.getItem('stekky-blackjack-kaartenset') || localStorage.getItem('fibro_kaartstijl') || 'salon' } catch {}
  const niveau = spelKanaal?.niveau || 'normaal'
  let uitdaging = null, loungeRonde = null
  let pot = { inzet: 0 }       // de inzet van dit potje: { inzet, runId, saldo } (saldo = na het inzetten)
  let kiest = false            // het inzetscherm staat open
  let klokVoor = ''

  // 31 dec 2026: met een vriend deelt speler 1, en krijgt niemand de kaarten van de ander (delerkanaal.js)
  const lijn = solo ? spelKanaal : maakDelerKanaal(spelKanaal, { ik,
    regels: { geheim: P.geheim, doeStap: P.doeStap, geldigeStand: P.geldigeStand, aanZet: s => (s.klaar ? 0 : s.aanZet), klaar: s => s.klaar },
    onNieuw: () => nieuwSpelStarten(),
    onOudeVersie: () => tafel.melding(T('{naam} heeft nog een oude versie van Stekky. Vraag om even te verversen.', { naam })) })
  const gast = Boolean(lijn.gast)
  const stuur = (event, payload) => { try { lijn.send({ type: 'broadcast', event, payload }) } catch (e) {} }
  const nieuwer = (id, n) => id > spelId || (id === spelId && n > nr)
  const inRij = (fn, grensMs = solo && kinderen.aan && kinderen.stap ? 0 :
    (solo ? 22000 : 12000) + extraKijktijd + (scorestemKeuze.aan ? 12000 * (staat?.handen[hij]?.length || 2) : 0)) => { rij = rij.then(async () => {
    bezig++
    let grens
    try {
      if (grensMs) await Promise.race([Promise.resolve().then(fn), new Promise((_, fout) => { grens = setTimeout(() => fout(new Error('Animatie reageert niet')), grensMs) })])
      else await fn()
    } finally { clearTimeout(grens); bezig-- }
  }).catch(e => {
    console.error('[eenentwintigen]', e)
    // De stand is al verwerkt. Laat een haperende animatie de beurtknoppen niet verbergen.
    if (tafel.element.isConnected) { teken(); if (staat?.klaar) controleerEinde() }
  }); return rij }

  const tafelStijlOpties = gildedOpties('blackjack')
  tafelStijlOpties.ondergronden = { ...tafelStijlOpties.ondergronden, pokertafel: { naam: 'Pokertafel', klasse: 'pk-pokertafel' } }
  tafelStijlOpties.onOndergrond = (id, el, { info, midden, onder } = {}) => {
    if (id === 'pokertafel') onder?.append(info)
    else midden?.prepend(info)
    window.dispatchEvent(new Event('resize'))
  }
  const tafel = maakKaartTafel(inhoud, {
    solo, naamAnder: naam, plaatjeAnder: dealer ? salonPlaatje(dealer.id) : '',
    magSpelen: () => false,                          // je speelt geen kaarten uit je hand
    onSpeel() {},
    onPak: pakKaart,
    onHandActie: kant => {
      if (kant === 'links') pakKaart({ manier: 'tik' })
      else {
        const knop = tafel.element.querySelector('.kt-knop[data-naam="blijf"]')
        if (knop && !knop.disabled) blijf(knop)
      }
    },
    onReactie: emoji => { if (!solo) stuur('kaartreactie', { emoji }) },
    vulInstellingen: vulBlackjackInstellingen,
    stijlknopBijVasteKaarten: true,
    kaartWeergave: id => kinderen.aan ? kinderKaart(id) : null,
    aflegWaaier: solo,
    ...tafelStijlOpties,   // de achtergrond kiezen in 🎴: Gilded Age, groen casino, hout of Pokertafel
    stijl: blackjackDeck,
  })
  maakGilded(tafel)
  tafel.element.classList.add('pk-blackjack')
  tafel.element.classList.add('bj-tafel')
  let stemGepauzeerd = false
  const scorestem = maakScorestem({ instelling: () => scorestemKeuze, magSpreken: () => {
    if (!tafel.element.isConnected || document.hidden || stemGepauzeerd) return false
    try { return localStorage.getItem('fibro_spelgeluid') !== 'uit' } catch { return true }
  } })
  const stopStem = () => scorestem.stop()
  const stil = e => { if (!e.detail?.aan) stopStem() }
  const pauzeStem = e => { stemGepauzeerd = Boolean(e.detail?.aan); if (stemGepauzeerd) stopStem() }
  window.addEventListener('fibro-spel-geluid', stil)
  window.addEventListener('fibro-spel-pauze', pauzeStem)
  document.addEventListener('visibilitychange', stopStem)
  const stemWachter = new MutationObserver(() => {
    if (tafel.element.isConnected) return
    stopStem()
    stemWachter.disconnect()
    window.removeEventListener('fibro-spel-geluid', stil)
    window.removeEventListener('fibro-spel-pauze', pauzeStem)
    document.removeEventListener('visibilitychange', stopStem)
  })
  stemWachter.observe(document.body, { childList: true, subtree: true })
  if (solo) tafel.element.querySelector('.kt-afleg').classList.add('kt-open-waaier')
  if (!document.getElementById('bj-bank-stijl')) {
    const stijl = document.createElement('style')
    stijl.id = 'bj-bank-stijl'
    stijl.textContent = `.bj-tafel .kt-hand .kt-kaart.kt-niet{filter:none}
.bj-tafel .kt-hand .kt-kaart>.kt-svg,.bj-tafel .kt-afleg .kt-svg{box-shadow:0 3px 12px #0005;border-radius:7%}
.bj-bank{display:none;flex:none;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-sizing:border-box;width:58px;height:58px;border:3px double #fff2b0;border-radius:50%;background:radial-gradient(circle at 34% 26%,#fff5b8,#e3ae51 49%,#8d5625 78%,#573416);color:#301b0c;font-size:10px;font-weight:900;letter-spacing:.04em;line-height:1;box-shadow:0 4px 11px #0009,inset 0 0 0 3px #8f592d,inset 0 0 0 5px #ffe4a0;text-shadow:0 1px #fff8;white-space:nowrap;pointer-events:none}
.bj-bank::before{content:'🏛️';font-size:20px;line-height:1.1}
.bj-tafel.bj-bank-ander .bj-bank.bj-bank-boven,.bj-tafel.bj-bank-ik .bj-bank.bj-bank-onder{display:inline-flex}
.bj-bank-boven{position:relative;z-index:25}
.bj-tafel .kt-onder{position:relative}
.bj-bank-onder{position:absolute;bottom:calc(100% + 12px);left:clamp(12px,4vw,36px);z-index:25}
.bj-result{position:absolute;bottom:2px;z-index:5;pointer-events:none;filter:drop-shadow(0 5px 5px #0009)}
.bj-result[hidden]{display:none}
.bj-result-coins{position:relative;display:block;width:52px;height:70px}
.bj-result-coin{position:absolute;left:5px;width:42px;height:16px;border:2px solid #f9e6a4;border-radius:50%;background:linear-gradient(180deg,#fff4a8 0%,#e0ad3c 43%,#9c641f 75%,#f1cb65 100%);box-shadow:0 3px 0 #794711,0 5px 3px #0008,inset 0 2px 2px #fff9}
.bj-result-coin::after{content:'★';position:absolute;left:15px;top:-2px;color:#8f591d;font-size:13px;text-shadow:0 1px #ffe6a2}
.bj-result-count{position:absolute;right:0;bottom:-4px;padding:1px 5px;border-radius:9px;background:#33210de6;color:#ffeba5;font-size:11px;font-weight:900}
.bj-result-bag{display:block;width:112px;height:82px;object-fit:contain;filter:drop-shadow(0 5px 5px #0009)}
.bj-munt-vlucht{position:absolute;top:-32px;left:var(--bj-x);z-index:600;width:22px;height:22px;border:2px solid #fff0a5;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff5b4,#dfac3e 55%,#8d551d);box-shadow:0 2px 6px #0009,inset 0 0 0 2px #ad7728;pointer-events:none;animation:bjMuntVal var(--bj-duur) ease-in forwards}
.bj-munt-vlucht::after{content:'★';display:block;color:#80501b;text-align:center;font-size:13px;line-height:20px}
@keyframes bjMuntVal{0%{opacity:0;transform:translate(0,-30px) rotateY(0deg) rotateZ(0deg)}15%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translate(var(--bj-drift),var(--bj-afstand)) rotateY(600deg) rotateZ(65deg)}}
.bj-deck-keuze{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 12px}.bj-deck-keuze button{flex:1;min-width:120px;padding:10px;border:1px solid #d6aa4d;border-radius:12px;background:#1a1025;color:#fff;font:inherit;font-weight:800;cursor:pointer}.bj-deck-keuze button[aria-pressed=true]{background:linear-gradient(145deg,#ffe6a1,#c58b31);color:#27190b;box-shadow:0 3px 8px #0008}
.bj-gebaar{position:absolute;bottom:-80px;z-index:450;display:block;width:175px;height:262px;pointer-events:none;filter:drop-shadow(0 5px 8px #0008)}
.bj-gebaar img{display:block;width:100%;height:100%;object-fit:contain;object-position:center bottom}
.bj-gebaar-kaart{animation:bjTikHand var(--bj-snel,.7s) ease-in-out both}
.bj-gebaar-kaart img{transform:scaleX(-1)}
.bj-gebaar-pas{animation:bjVeegHand var(--bj-snel,.8s) ease-in-out both}
@keyframes bjTikHand{0%{opacity:0;transform:translateY(115px) rotate(var(--bj-hoek,0deg))}18%{opacity:1;transform:translateY(16px) rotate(var(--bj-hoek,0deg))}39%{transform:translateY(-3px) rotate(var(--bj-hoek,0deg))}52%{transform:translateY(11px) rotate(var(--bj-hoek,0deg))}68%{transform:translateY(-2px) rotate(var(--bj-hoek,0deg))}85%{opacity:1}100%{opacity:0;transform:translateY(115px) rotate(var(--bj-hoek,0deg))}}
@keyframes bjVeegHand{0%{opacity:0;transform:translate(0,115px) rotate(var(--bj-hoek,0deg))}22%{opacity:1;transform:translate(0,15px) rotate(var(--bj-hoek,0deg))}65%{opacity:1;transform:translate(var(--bj-veeg,30px),10px) rotate(var(--bj-hoek,0deg))}100%{opacity:0;transform:translate(var(--bj-veeg,30px),115px) rotate(var(--bj-hoek,0deg))}}
@media(hover:hover){.bj-tafel button:not(:disabled):hover,.bj-tafel .kt-stapel[role="button"]:hover{filter:brightness(1.22);box-shadow:0 0 0 2px #fff7,0 0 17px #f7d47c,0 5px 12px #0009;cursor:pointer}}
.bj-tafel button:focus-visible,.bj-tafel .kt-stapel:focus-visible{outline:2px solid #fff4bf;outline-offset:3px}
.bj-tafel .kt-knop.bj-blijf{background:linear-gradient(180deg,#fff3bf 0%,#f4c84a 38%,#d18a1f 100%);color:#2a1a07;border:1px solid #ffe9a3;border-bottom-color:#8a5312;border-bottom-width:4px;border-radius:12px;padding:10px 18px;font-weight:800;letter-spacing:.02em;text-shadow:0 1px 0 rgba(255,255,255,.45);box-shadow:0 4px 0 #8a5312,0 8px 14px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.75);transform:translateY(0);transition:transform .08s ease,box-shadow .08s ease,filter .15s ease;margin-bottom:4px}
.bj-tafel .kt-knop.bj-blijf:hover:not(:disabled):not([data-ingedrukt="1"]){filter:brightness(1.04)}
.bj-tafel .kt-knop.bj-blijf:active:not(:disabled),.bj-tafel .kt-knop.bj-blijf[data-ingedrukt="1"]{transform:translateY(3px);box-shadow:0 1px 0 #8a5312,0 3px 8px rgba(0,0,0,.28),inset 0 2px 6px rgba(0,0,0,.28);filter:brightness(.96);margin-bottom:1px}
.bj-tafel .kt-knop.bj-blijf:disabled{opacity:1;cursor:default}
@media(max-width:420px){.bj-bank{width:48px;height:48px;font-size:9px}.bj-bank::before{font-size:16px}.bj-gebaar{width:145px;height:218px;bottom:-70px}}
.bj-kinder-teller{flex:none;align-self:center;display:flex;flex-direction:column;gap:6px;max-width:min(94vw,560px);padding:7px 9px;border:2px solid #375f84;border-radius:16px;background:#fff9e9;color:#20354b;box-shadow:0 5px 15px #0007;font:700 14px/1.35 system-ui,sans-serif;text-align:center}
.bj-kinder-teller[hidden]{display:none}
.bj-kinder-teller strong{color:#145c94}.bj-kinder-teller .bj-telrij{display:block;padding:5px 10px;border:1px solid #9db4c4;border-radius:9px;background:#fff;box-shadow:0 2px 4px #2137501c}
.bj-kinder-teller button{margin:5px 0 0;padding:7px 14px;border:2px solid #225b91;border-radius:12px;background:#f8cc4f;color:#172e47;font:800 15px system-ui;cursor:pointer}
.bj-kinder-optie,.bj-kinder-stap{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;color:#fff;text-align:left;cursor:pointer}
.bj-kinder-stap{margin-left:18px}.bj-kinder-stap.bj-uit{opacity:.5;cursor:default}
.bj-kinder-optie input,.bj-kinder-stap input{width:20px;height:20px;flex:none;accent-color:#f5c955}
.bj-kinderkaart{border-radius:8%}
.bj-beurtmelding{position:relative;z-index:2;flex:none;align-self:center;max-width:calc(100% - 24px);margin:5px 12px 7px;padding:5px 13px;border-radius:999px;font:800 13px/1.2 system-ui,sans-serif;letter-spacing:.02em;text-align:center;transition:background .25s,box-shadow .25s,color .25s}
.bj-beurtmelding.bj-zichtbaar{animation:bjBeurtWeg 2.7s ease-out both}
@keyframes bjBeurtWeg{0%,74%{opacity:1}100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.bj-beurtmelding.bj-zichtbaar{animation:none;opacity:1}}
.bj-beurtmelding.bj-aan-zet{border:1px solid #fff3ae;background:linear-gradient(180deg,#fbd04d,#a36617);color:#28180b;box-shadow:0 0 0 2px #ffdc6040,0 0 18px #fbc145aa;text-shadow:0 1px #fff8}
.bj-beurtmelding.bj-wachten{border:1px solid #c4d5e473;background:#142236d9;color:#d9e8f4;box-shadow:inset 0 2px 9px #000a,0 3px 8px #0007}
.bj-tafel.bj-wacht .kt-hand{filter:brightness(.88)}
.bj-dealer-beurt{align-self:flex-start;padding:2px 6px;border-radius:8px;font:800 11px/1.2 system-ui,sans-serif;color:#d8e6ed;background:#112030a8}
.bj-dealer-beurt.bj-actief{color:#28180b;background:#ffdc6b;box-shadow:0 0 12px #ffd65ba0}
.kt-tafel.pk-pokertafel{background:#403329 url(kaarten/pokertafel.webp?v=1) center/cover no-repeat}
.bj-tafel.pk-pokertafel{--bj-poker-x:calc(50vw - 36dvh);--bj-poker-y:14dvh;padding:var(--bj-poker-y) var(--bj-poker-x)!important;background-color:#403329;background-image:linear-gradient(180deg,#00000008,#0000001c),url(kaarten/pokertafel.webp?v=1);background-position:center,center;background-size:100% 100%,auto 100%;background-repeat:no-repeat,no-repeat}
@media(orientation:portrait){.bj-tafel.pk-pokertafel{--bj-poker-x:0px;--bj-poker-y:14dvh}}
.bj-tafel.pk-pokertafel .kt-ander,.bj-tafel.pk-pokertafel .kt-onder{margin-inline:calc(0px - var(--bj-poker-x))}
.bj-tafel.pk-pokertafel .kt-ander{margin-top:calc(9dvh - var(--bj-poker-y))}
.bj-tafel.pk-pokertafel .kt-midden{transform:translateY(10dvh)}
.bj-tafel.pk-pokertafel .kt-onder{margin-bottom:calc(0px - var(--bj-poker-y))}
.bj-tafel.pk-pokertafel .kt-info{position:relative;inset:auto;left:auto;bottom:auto;transform:none;display:flex;flex:1 0 100%;order:-1;justify-content:center;max-width:100%;margin-bottom:2px}
@media(max-width:420px){.bj-kinder-teller{font-size:12px;padding:5px 8px}}`
    document.head.appendChild(stijl)
  }
  const bankBoven = document.createElement('span')
  bankBoven.className = 'bj-bank bj-bank-boven'
  bankBoven.textContent = T('Bank')
  tafel.element.querySelector('.kt-ander').appendChild(bankBoven)
  const bankOnder = document.createElement('span')
  bankOnder.className = 'bj-bank bj-bank-onder'
  bankOnder.textContent = T('Bank')
  tafel.element.querySelector('.kt-onder').appendChild(bankOnder)
  const resultaat = document.createElement('span')
  resultaat.className = 'bj-result'
  resultaat.hidden = true
  resultaat.setAttribute('role', 'img')
  tafel.element.querySelector('.kt-hand').appendChild(resultaat)
  const kinderTeller = document.createElement('div')
  kinderTeller.className = 'bj-kinder-teller'
  kinderTeller.hidden = true
  kinderTeller.setAttribute('role', 'status')
  tafel.element.querySelector('.kt-status').before(kinderTeller)
  const beurtMelding = document.createElement('div')
  beurtMelding.className = 'bj-beurtmelding'
  beurtMelding.setAttribute('role', 'status')
  tafel.element.querySelector('.kt-status').before(beurtMelding)
  const dealerBeurt = document.createElement('span')
  dealerBeurt.className = 'bj-dealer-beurt'
  tafel.element.querySelector('.kt-anderinfo').append(dealerBeurt)
  tafel.element.classList.toggle('bj-kindermodus', kinderen.aan)

  function vulBlackjackInstellingen(root) {
    const bankLabel = document.createElement('label')
    bankLabel.className = 'bj-kinder-optie'
    const bankTitel = document.createElement('b')
    bankTitel.textContent = T('Toon bankscore per kaart')
    const bankAan = document.createElement('input')
    bankAan.type = 'checkbox'
    bankAan.checked = bankTelling
    bankAan.onchange = () => {
      bankTelling = bankAan.checked
      try { localStorage.setItem(BANK_TELLING, bankTelling ? 'aan' : 'uit') } catch {}
      if (staat) tekenInfo(staat)
    }
    bankLabel.append(bankTitel, bankAan)
    root.append(bankLabel)
    const stemSectie = document.createElement('section')
    stemSectie.className = 'bj-scorestem'
    const stemLabel = document.createElement('label')
    stemLabel.className = 'bj-kinder-optie'
    const stemTitel = document.createElement('b')
    stemTitel.textContent = T('Scores uitspreken')
    const stemAan = document.createElement('input')
    stemAan.type = 'checkbox'
    stemAan.checked = scorestemKeuze.aan
    stemAan.disabled = !scorestem.beschikbaar
    stemLabel.append(stemTitel, stemAan)
    const stemOpties = document.createElement('fieldset')
    stemOpties.style.cssText = 'display:grid;gap:12px;margin:0 0 12px 16px;padding:12px;border:1px solid #ffffff40;border-radius:10px;min-width:0'
    const legenda = document.createElement('legend')
    legenda.textContent = T('Steminstellingen')
    stemOpties.append(legenda)
    const stemSelect = (titel, keuzes, veld) => {
      const label = document.createElement('label')
      label.style.cssText = 'display:grid;gap:6px;color:#fff'
      label.append(T(titel))
      const select = document.createElement('select')
      select.setAttribute('aria-label', T(titel))
      select.style.cssText = 'width:100%;min-width:0;min-height:44px;background:#1a0a2e;color:#fff;border:1px solid #c084fc;border-radius:8px;padding:6px;font:inherit'
      for (const [waarde, tekst] of keuzes) {
        const optie = document.createElement('option')
        optie.value = waarde; optie.textContent = T(tekst); select.append(optie)
      }
      select.value = scorestemKeuze[veld]
      select.onchange = () => { scorestemKeuze[veld] = select.value; bewaarStem() }
      label.append(select); stemOpties.append(label)
    }
    const bewaarStem = () => {
      scorestem.stop()
      try { localStorage.setItem(STEM_SLEUTEL, JSON.stringify(scorestemKeuze)) } catch {}
    }
    stemSelect('Uitspraak', [['nl', 'Nederlands'], ['en', 'Engels']], 'taal')
    stemSelect('Welke scores?', [['ik', 'Alleen jouw score'], ['bank', 'Alleen de bank'], ['beide', 'Beide']], 'wie')
    const werkStemBij = () => {
      stemOpties.disabled = !scorestemKeuze.aan || !scorestem.beschikbaar
      stemOpties.style.opacity = stemOpties.disabled ? '.45' : '1'
    }
    stemAan.onchange = () => { scorestemKeuze.aan = stemAan.checked; bewaarStem(); werkStemBij() }
    werkStemBij()
    stemSectie.append(stemLabel, stemOpties)
    if (!scorestem.beschikbaar) {
      const melding = document.createElement('p')
      melding.textContent = T('Dit toestel ondersteunt geen gesproken scores.')
      stemSectie.append(melding)
    }
    root.append(stemSectie)
    const snelheidLabel = document.createElement('label')
    snelheidLabel.style.cssText = 'display:grid;gap:10px;padding:12px 0;color:#fff'
    const snelheidTitel = document.createElement('span')
    snelheidTitel.textContent = T('Snelheid van de bank')
    const snelheidWaarde = document.createElement('output')
    snelheidWaarde.style.cssText = 'float:right;font-variant-numeric:tabular-nums'
    snelheidTitel.append(snelheidWaarde)
    const snelheid = document.createElement('input')
    snelheid.type = 'range'
    snelheid.min = '1'; snelheid.max = '4'; snelheid.step = '0.25'
    snelheid.value = String(bankSnelheid)
    snelheid.style.cssText = 'width:100%;margin:0;min-height:32px;accent-color:#c084fc;cursor:pointer'
    snelheid.setAttribute('aria-label', T('Snelheid van de bank'))
    const toonSnelheid = () => {
      snelheidWaarde.textContent = bankSnelheid + '×'
      snelheid.setAttribute('aria-valuetext', bankSnelheid + '×')
    }
    snelheid.oninput = () => {
      bankSnelheid = Number(snelheid.value)
      toonSnelheid()
      try { localStorage.setItem(BANK_SNELHEID, String(bankSnelheid)) } catch {}
    }
    toonSnelheid()
    const snelheidGrenzen = document.createElement('span')
    snelheidGrenzen.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;gap:12px'
    const langzaam = document.createElement('span')
    langzaam.textContent = T('Rustig')
    const snel = document.createElement('span')
    snel.textContent = T('Veel sneller')
    snelheidGrenzen.append(langzaam, snel)
    snelheidLabel.append(snelheidTitel, snelheid, snelheidGrenzen)
    root.append(snelheidLabel)
    const kijktijdLabel = document.createElement('label')
    kijktijdLabel.style.cssText = 'display:grid;gap:10px;padding:12px 0;color:#fff'
    const kijktijdTitel = document.createElement('span')
    kijktijdTitel.textContent = T('Pauze voor de uitslag')
    const kijktijdWaarde = document.createElement('output')
    kijktijdWaarde.style.cssText = 'float:right;font-variant-numeric:tabular-nums'
    kijktijdTitel.append(kijktijdWaarde)
    const kijktijd = document.createElement('input')
    kijktijd.type = 'range'
    kijktijd.min = '0'; kijktijd.max = '5000'; kijktijd.step = '250'
    kijktijd.value = String(extraKijktijd)
    kijktijd.style.cssText = 'width:100%;margin:0;min-height:32px;accent-color:#c084fc;cursor:pointer'
    kijktijd.setAttribute('aria-label', T('Pauze voor de uitslag'))
    const toonKijktijd = () => {
      const tekst = extraKijktijd ? T('+{n} s', { n: extraKijktijd / 1000 }) : T('Standaard')
      kijktijdWaarde.textContent = tekst
      kijktijd.setAttribute('aria-valuetext', tekst)
    }
    kijktijd.oninput = () => {
      extraKijktijd = Number(kijktijd.value)
      toonKijktijd()
      try { localStorage.setItem(EXTRA_KIJKTIJD, String(extraKijktijd)) } catch {}
    }
    toonKijktijd()
    const kijktijdGrenzen = document.createElement('span')
    kijktijdGrenzen.style.cssText = 'display:flex;justify-content:space-between;font-size:12px;gap:12px'
    const standaard = document.createElement('span')
    standaard.textContent = T('Standaard')
    const langer = document.createElement('span')
    langer.textContent = T('Meer kijktijd')
    kijktijdGrenzen.append(standaard, langer)
    kijktijdLabel.append(kijktijdTitel, kijktijd, kijktijdGrenzen)
    root.append(kijktijdLabel)
    const deckTitel = document.createElement('strong')
    deckTitel.className = 'bj-kinder-optie'
    deckTitel.textContent = T('Kaartenset')
    const deckRij = document.createElement('div')
    deckRij.className = 'bj-deck-keuze'
    const deckKeuzes = [['salon', 'Gilded'], ['perkament', 'Perkament'], ['vrolijk', 'Cartoon']]
    let deck = blackjackDeck
    try { deck = localStorage.getItem('stekky-blackjack-kaartenset') || blackjackDeck } catch {}
    for (const [id, label] of deckKeuzes) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = T(label)
      b.setAttribute('aria-pressed', String(deck === id))
      b.onclick = () => { deck = id; try { localStorage.setItem('stekky-blackjack-kaartenset', id) } catch {}; tafel.zetKaartStijl?.(id); deckRij.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))) }
      deckRij.appendChild(b)
    }
    const rij = document.createElement('label')
    rij.className = 'bj-kinder-optie'
    rij.innerHTML = '<span><b>' + esc(T('Kids playing modus')) + '</b><small style="display:block">' + esc(T('Grote cijfers en telpunten helpen bij optellen.')) + '</small></span><input type="checkbox">'
    const aan = rij.querySelector('input'); aan.checked = kinderen.aan
    const stapRij = document.createElement('label')
    stapRij.className = 'bj-kinder-stap'
    stapRij.innerHTML = '<span>' + esc(T('Bank legt één kaart per klik neer')) + '</span><input type="checkbox">'
    const stap = stapRij.querySelector('input'); stap.checked = kinderen.stap; stap.disabled = !kinderen.aan
    stapRij.classList.toggle('bj-uit', !kinderen.aan)
    const bewaar = () => { try { localStorage.setItem(KINDER_INSTELLING, JSON.stringify(kinderen)) } catch {} }
    aan.onchange = () => {
      kinderen.aan = aan.checked; stap.disabled = !kinderen.aan; stapRij.classList.toggle('bj-uit', !kinderen.aan)
      tafel.element.classList.toggle('bj-kindermodus', kinderen.aan)
      if (!kinderen.aan && volgendeKaart) { const klaar = volgendeKaart; volgendeKaart = null; klaar() }
      bewaar(); tafel.verversKaarten(); toonKinderTeller()
    }
    stap.onchange = () => {
      kinderen.stap = stap.checked; bewaar()
      if (!kinderen.stap && volgendeKaart) { const klaar = volgendeKaart; volgendeKaart = null; klaar() }
      toonKinderTeller()
    }
    root.append(deckTitel, deckRij, rij, stapRij)
    lounge?.vulInstellingen?.(root)
  }

  function toonKinderTeller() {
    kinderTeller.hidden = !kinderen.aan || !staat
    if (kinderTeller.hidden) return
    const rij = (naam, hand) => {
      const { waarden, totaal } = rekenHand(hand)
      return '<span class="bj-telrij">' + esc(naam) + ': ' + waarden.join(' + ') + ' = <strong>' + totaal + '</strong></span>'
    }
    kinderTeller.innerHTML = rij(T('Jij'), staat.handen[ik]) + (bankZicht ? rij(T('Bank'), staat.handen[hij].slice(0, bankZicht)) : '')
    if (volgendeKaart) {
      const knop = document.createElement('button')
      knop.type = 'button'
      knop.textContent = bankZicht <= 0 ? T('Toon eerste kaart van de bank') : T('Volgende kaart')
      knop.onclick = () => { const klaar = volgendeKaart; volgendeKaart = null; knop.remove(); klaar?.() }
      knop.style.cssText = 'padding:8px 14px;border-radius:10px;border:none;background:#ffd166;color:#1a1a1a;font-weight:800;cursor:pointer;box-shadow:0 2px 8px #0008'
      kinderTeller.appendChild(knop)
    }
  }

  function toonGebaar(actie) {
    tafel.element.querySelector('.bj-gebaar')?.remove()
    const gebaar = document.createElement('span')
    gebaar.className = 'bj-gebaar bj-gebaar-' + actie
    const afbeelding = document.createElement('img')
    afbeelding.src = new URL(actie === 'kaart' ? './kaarten/blackjack/hand-kaart.png?v=2' : './kaarten/blackjack/hand-pas.png?v=2', import.meta.url).href
    afbeelding.alt = ''
    gebaar.appendChild(afbeelding)
    gebaar.setAttribute('aria-hidden', 'true')
    const hand = tafel.element.querySelector('.kt-hand')
    hand.appendChild(gebaar)
    const kaarten = [...hand.querySelectorAll('.kt-kaart')].map(kaart => kaart.getBoundingClientRect())
    const vak = hand.getBoundingClientRect()
    const breedte = gebaar.getBoundingClientRect().width
    const marge = 12
    if (kaarten.length) {
      const rand = actie === 'kaart' ? Math.min(...kaarten.map(kaart => kaart.left)) : Math.max(...kaarten.map(kaart => kaart.right))
      // De vingertop blijft op het vilt naast de waaier; de arm mag buiten de tafel vallen.
      gebaar.style.left = (actie === 'kaart' ? rand - vak.left - breedte * .65 - marge : rand - vak.left + marge - breedte * .06) + 'px'
    } else gebaar.style.left = actie === 'kaart' ? '-60px' : 'calc(100% - 20px)'
    gebaar.style.setProperty('--bj-hoek', (Math.random() * 6 - 3).toFixed(1) + 'deg')
    gebaar.style.setProperty('--bj-snel', (actie === 'kaart' ? .62 + Math.random() * .1 : .72 + Math.random() * .13).toFixed(2) + 's')
    gebaar.style.setProperty('--bj-veeg', Math.round(22 + Math.random() * 15) + 'px')
    setTimeout(() => gebaar.remove(), 950)
  }

  function toonWinstMunten(inzet) {
    if (!inzet || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const aantal = Math.min(26, Math.max(3, Math.round(3 + 4 * Math.sqrt(inzet / 10))))
    for (let i = 0; i < aantal; i++) setTimeout(() => {
      if (!tafel.element.isConnected) return
      const munt = document.createElement('span')
      munt.className = 'bj-munt-vlucht'
      munt.setAttribute('aria-hidden', 'true')
      munt.style.setProperty('--bj-x', (10 + Math.random() * 80).toFixed(1) + '%')
      munt.style.setProperty('--bj-drift', Math.round((Math.random() - .5) * 150) + 'px')
      munt.style.setProperty('--bj-afstand', (tafel.element.clientHeight + 70) + 'px')
      munt.style.setProperty('--bj-duur', (1.3 + Math.random() * .6).toFixed(2) + 's')
      tafel.element.appendChild(munt)
      setTimeout(() => munt.remove(), 2100)
    }, i * 75)
  }

  function tekenResultaat() {
    const saldo = score[ik] - score[hij]
    resultaat.hidden = saldo === 0
    if (!saldo) return
    resultaat.setAttribute('aria-label', saldo > 0 ? T('Gewonnen: {n}', { n: saldo }) : T('Verloren: {n}', { n: -saldo }))
    if (saldo > 0) {
      const aantal = Math.min(saldo, 12)
      resultaat.innerHTML = '<span class="bj-result-coins">' + Array.from({ length: aantal }, (_, i) => '<span class="bj-result-coin" style="bottom:' + (i * 4 + 8) + 'px"></span>').join('') + '<span class="bj-result-count">+' + saldo + '</span></span>'
    } else {
      resultaat.innerHTML = '<img class="bj-result-bag" src="' + new URL('./kaarten/blackjack/empty-pouch.png?v=3', import.meta.url).href + '" alt="Leeg leren geldzakje">'
    }
    const hand = resultaat.parentElement
    const kaarten = [...hand.querySelectorAll('.kt-kaart')]
    if (!kaarten.length) return
    const vak = hand.getBoundingClientRect()
    const links = Math.min(...kaarten.map(k => k.getBoundingClientRect().left)) - vak.left
    const rechts = Math.max(...kaarten.map(k => k.getBoundingClientRect().right)) - vak.left
    const breedte = resultaat.getBoundingClientRect().width || 78
    const ruimteLinks = links, ruimteRechts = vak.width - rechts
    const linksPlaatsen = ruimteLinks >= breedte + 12 && ruimteLinks > ruimteRechts && !tafel.element.classList.contains('bj-bank-ik')
    const x = linksPlaatsen ? Math.max(4, links - breedte - 12) : Math.min(vak.width - breedte - 4, rechts + 12)
    resultaat.style.left = Math.max(4, x) + 'px'
    resultaat.style.right = 'auto'
  }

  // -- Wat de tafel laat zien --
  function statusTekst(s) {
    if (!s) return T('De kaarten worden geschud...')
    if (s.klaar) return ''
    const mijn = P.totaal(s.handen[ik])
    if (s.aanZet === ik && !s.gestopt[ik]) return T('Je hebt {n}. Tik op de stapel voor een kaart, of op Ik blijf', { n: mijn })
    if (s.gestopt[ik]) return T('Jij blijft op {n}. Nu is {naam}...', { n: mijn, naam })
    return solo ? T('{naam} is aan de beurt...', { naam }) : T('Wachten op {naam}...', { naam })   // 1 dec 2026: de dealer bij naam
  }
  function beeld(s, extra = {}) {
    return { hand: s.handen[ik], anderAantal: s.handen[hij].length, stapelAantal: s.stapel.length, afleg: s.klaar ? s.handen[hij] : [],
      mijnBeurt: P.magPakken(s, ik), speelbaar: [], status: statusTekst(s), ...extra }
  }
  function teken() {
    if (!staat) { tafel.status(statusTekst(null)); return }
    const mijnBeurt = !staat.klaar && (P.magPakken(staat, ik) || P.magBlijven(staat, ik))
    const beurtSleutel = spelId + ':' + staat.aanZet + ':' + staat.klaar + ':' + staat.gestopt[ik]
    beurtMelding.hidden = staat.klaar
    if (beurtSleutel !== vorigeBeurt) {
      vorigeBeurt = beurtSleutel
      beurtMelding.classList.remove('bj-zichtbaar')
      void beurtMelding.offsetWidth
      if (!staat.klaar) beurtMelding.classList.add('bj-zichtbaar')
    }
    beurtMelding.classList.toggle('bj-aan-zet', mijnBeurt)
    beurtMelding.classList.toggle('bj-wachten', !mijnBeurt)
    beurtMelding.textContent = mijnBeurt ? T('👉 Jij bent aan de beurt') : T('⏳ Wachten op {naam}', { naam })
    dealerBeurt.hidden = staat.klaar
    dealerBeurt.classList.toggle('bj-actief', !mijnBeurt)
    dealerBeurt.textContent = mijnBeurt ? T('⏳ Wacht') : T('👉 Aan de beurt')
    tafel.element.classList.toggle('bj-wacht', !mijnBeurt && !staat.klaar)
    const bankIk = !solo && staat.begint !== ik
    tafel.element.classList.toggle('bj-bank-ik', bankIk)
    tafel.element.classList.toggle('bj-bank-ander', !bankIk)
    tafel.toon(beeld(staat))
    tekenResultaat()
    const blijfBeschikbaar = P.magBlijven(staat, ik)
    const blijfIngedrukt = !blijfBeschikbaar && Boolean(staat.gestopt[ik]) && !staat.klaar
    tafel.knoppen((blijfBeschikbaar || blijfIngedrukt)
      ? [{ naam: 'blijf', tekst: T('✋ Ik blijf'), nadruk: true, opKlik: blijf, uit: blijfIngedrukt, ingedrukt: blijfIngedrukt, klasse: 'bj-blijf' }]
      : [])
    tekenInfo(staat)
    toonKinderTeller()
    const klok = staat.klaar ? '' : spelId + ':' + staat.aanZet
    if (klok !== klokVoor) { klokVoor = klok; tafel.beurtKlok(staat.klaar ? null : (staat.aanZet === ik ? 'ik' : 'ander'), BEURT_SECONDEN) }
  }
  // De pilletjes boven de stapel: jouw totaal (meteen bij het pakken bijgewerkt, niet pas na de animatie)
  function tekenInfo(staat) {
    const pil = (t, k) => '<span class="gd-pil"' + (k ? ' style="color:' + k + '"' : '') + '>' + t + '</span>'   // 1 dec 2026: gouden pilletjes (gilded-tafel.js)
    const mijn = P.totaal(staat.handen[ik])
    let info = pil(T('Jij: {n}', { n: scoreCijfer(mijn).outerHTML }))
    if (staat.gestopt[hij] && !staat.klaar) info += pil(T('{naam} blijft', { naam: naamHtml }))
    const bankNaam = solo || staat.begint === ik ? esc(T('Bank')) : naamHtml
    // Alleen al opengelegde kaarten meetellen; de eindstand is intern eerder bekend.
    if (bankAanHetTonen) {
      if (bankTelling && bankZicht > 0) info += pil(bankNaam + ': ' + scoreCijfer(P.totaal(staat.handen[hij].slice(0, bankZicht))).outerHTML)
    } else if (staat.klaar) info += pil(bankNaam + ': ' + scoreCijfer(P.totaal(staat.handen[hij])).outerHTML)
    if (pot.inzet) info += pil('🪙 ' + pot.inzet, '#fde68a')
    if (staat.lounge) info += pil(T('Lounge: {n}/{doel}', { n: staat.lounge.gewonnen, doel: uitdaging.doel }), '#f9b985')
    tafel.info(info)
  }

  // Einde: de ander draait zijn kaarten om, dan de uitslag
  async function omdraaien(s) {
    bankZicht = 0
    bankAanHetTonen = true
    beurtMelding.hidden = true
    tafel.toon(beeld(s, { anderAantal: 0, mijnBeurt: false, status: '' }))
    tekenInfo(s)
    toonKinderTeller()
    try {
      await tafel.anderSpeeltAnimatie(s.handen[hij], {
        leesbaar: solo,
        tempo: () => bankSnelheid,
        voorKaart: solo && kinderen.aan ? async () => {
          if (!kinderen.stap) return
          await new Promise(resolve => { volgendeKaart = resolve; toonKinderTeller() })
        } : undefined,
        naKaart: async i => {
          const toonScore = () => {
            bankZicht = i + 1
            tekenInfo(s)
            toonKinderTeller()
          }
          // Ook zonder tussenstanden: de laatste bankscore direct bij de landing,
          // vóór de lees- en uitslagpauze (ook als extra kijktijd aanstaat).
          if (bankTelling || (solo && kinderen.aan) || i === s.handen[hij].length - 1) {
            await scorestem.spreek('bank', P.totaal(s.handen[hij].slice(0, i + 1)), { toonScore })
          } else toonScore()
        },
      })
      await wacht((solo ? UITSLAG_PAUZE : 400) + extraKijktijd)
      if (s.lounge && s.winnaar === ik) await lounge.toonVoorwerp(tafel.element, s.lounge.gewonnen - 1)
    } finally { bankAanHetTonen = false }
  }
  function controleerEinde() {
    if (!staat || !staat.klaar) return
    const gewonnen = staat.winnaar === ik
    if (!geteld.has(spelId)) {
      geteld.add(spelId); if (staat.winnaar) score[staat.winnaar]++; if (staat.winnaar === hij) meldGeslagen('ik', 1, { geluid: false })
      nettoTokens += staat.lounge?.bonus || 0
      // De inzet: de uitslag naar de server (één keer per potje)
      if (casino && pot.inzet && pot.runId && !pot.uitslag) {
        pot.uitslag = gewonnen ? 'winst' : staat.winnaar ? 'verlies' : 'gelijk'
        nettoTokens += verschil(pot.inzet, pot.uitslag)
        casino.uitslag(pot.runId, pot.uitslag).catch(() => {})
      }
    }
    tekenResultaat()
    const a = P.totaal(staat.handen[ik]), b = P.totaal(staat.handen[hij])
    let tokens = ''
    if (pot.inzet && pot.uitslag) {
      const v = verschil(pot.inzet, pot.uitslag)
      tokens = '  ·  ' + (v > 0 ? T('+{n} tokens', { n: v }) : v < 0 ? T('-{n} tokens', { n: -v }) : T('Inzet terug')) +
        '  ·  ' + T('Saldo: 🪙 {n}', { n: pot.saldo + uitbetaling(pot.inzet, pot.uitslag) + (staat.lounge?.bonus || 0) })
    }
    const regels = [T('Gewonnen: {n}', { n: score[ik] }), T('Verloren: {n}', { n: score[hij] })]
    if (casino) {
      const n = nettoTokens > 0 ? '+' + nettoTokens : nettoTokens < 0 ? '-' + Math.abs(nettoTokens) : '0'
      regels.push(T('Netto deze sessie: {n} tokens', { n }))
    }
    if (staat.lounge?.bonus) regels.push(T('Middernachtbonus: +{n} tokens', { n: staat.lounge.bonus }))
    const sub = document.createDocumentFragment()
    const delen = { '{a}': scoreCijfer(a), '{b}': scoreCijfer(b), '{naam}': naam }
    for (const deel of T('Jij {a} — {naam} {b}').split(/(\{a\}|\{b\}|\{naam\})/)) {
      sub.append(delen[deel] ?? deel)
    }
    sub.append(tokens)
    tafel.einde({ gewonnen, gelijk: !staat.winnaar, regels, tikOpnieuw: true, geluid: a !== 21, duimbereik: true,
      titel: gewonnen ? T('🎉 Jij wint!') : staat.winnaar ? T('😔 {naam} wint!', { naam }) : T('🤝 Gelijkspel!'),
      sub,
      opnieuw: nieuwSpelStarten })
    if (gewonnen && pot.inzet && !muntAnimatieGetoond.has(spelId)) {
      muntAnimatieGetoond.add(spelId)
      toonWinstMunten(pot.inzet)
    }
  }
  function naZet(oud, verwerkt) {
    if (staat !== verwerkt || !tafel.element.isConnected) return
    teken()
    if (staat.klaar) controleerEinde()
    else if (staat.aanZet === ik && (!oud || oud.aanZet !== ik)) { tafel.geluid.beurt(); tafel.tril(15) }
  }
  function zet(nieuw, animatie, ingedrukteKnop = null) {
    const oud = staat
    staat = nieuw; nr++
    stuur('zet', { staat, nr, spelId })
    // Bij "Ik blijf": knop blijft zichtbaar en ingedrukt; andere knoppen verdwijnen.
    if (!ingedrukteKnop) tafel.knoppen([])
    else tafel.knoppen([{ naam: 'blijf', tekst: T('✋ Ik blijf'), nadruk: true, opKlik: () => {}, uit: true, ingedrukt: true, klasse: 'bj-blijf' }])
    inRij(async () => {
      if (ingedrukteKnop) {
        await drukBlijf(ingedrukteKnop)
      }
      if (animatie) await animatie()
      naZet(oud, nieuw)
    })
  }
  // Ben ik niet de deler, dan beslist zijn telefoon wat er van de stapel komt en hoe het afloopt
  function vraagDeler(stap, animatie, ingedrukteKnop = null) {
    bezig++
    if (!ingedrukteKnop) tafel.knoppen([])
    else tafel.knoppen([{ naam: 'blijf', tekst: T('✋ Ik blijf'), nadruk: true, opKlik: () => {}, uit: true, ingedrukt: true, klasse: 'bj-blijf' }])
    const traag = setTimeout(() => tafel.status(T('Wachten op {naam}...', { naam })), 1200)
    lijn.vraag(stap).then(p => {
      bezig--; clearTimeout(traag)
      if (!p) { teken(); return }
      const oud = staat, nieuw = p.staat
      staat = nieuw; nr = p.nr
      inRij(async () => {
        if (ingedrukteKnop) await drukBlijf(ingedrukteKnop)
        await animatie(nieuw)
        naZet(oud, nieuw)
      })
    })
  }
  async function drukBlijf(knop) {
    if (!knop) return
    knop.setAttribute('aria-disabled', 'true')
    knop.dataset.ingedrukt = '1'
    knop.setAttribute('aria-pressed', 'true')
    knop.style.filter = ''
    knop.style.boxShadow = ''
    knop.style.transform = ''
    await wacht(BLIJF_INDRUKTIJD)
  }

  // -- Jij pakt een kaart (tik of veeg op de stapel) --
  async function toonPak(nieuw, manier) {
    const l = nieuw.laatste
    tafel.toon(beeld(nieuw, { afleg: [], mijnBeurt: false, status: '' }))
    await tafel.pakAnimatie(l.kaarten, { manier, boog: 18 })
    await scorestem.spreek('ik', P.totaal(nieuw.handen[ik]), { toonScore: () => {
      tekenInfo({ ...nieuw, klaar: false })
      toonKinderTeller()
    } })
    if (l.soort === 'dood') { tafel.effect(T('{n}: te veel!', { n: l.totaal }), { geluid: false }); verliesBom(); tafel.tril([40, 60, 40]); await wacht(900) }
    else if (l.eenentwintig) { tafel.effect('21!', { geluid: false }); eenentwintigGeluid(viering++); await wacht(700) }
    if (nieuw.klaar) await omdraaien(nieuw)
  }
  function pakKaart({ manier }) {
    if (bezig || !P.magPakken(staat, ik)) return
    toonGebaar('kaart')
    if (staat.lounge) { zetLounge('pak', manier); return }
    if (gast) { vraagDeler({ soort: 'pak' }, nieuw => toonPak(nieuw, manier)); return }
    const nieuw = P.pak(staat, ik)
    if (nieuw) zet(nieuw, () => toonPak(nieuw, manier))
  }
  function blijf(ingedrukteKnop = null) {
    if (bezig || !P.magBlijven(staat, ik)) return
    blijfGeluid()
    toonGebaar('pas')
    if (staat.lounge) { zetLounge('blijf', null, ingedrukteKnop); return }
    if (gast) { vraagDeler({ soort: 'stop' }, async n => { if (n.klaar) await omdraaien(n) }, ingedrukteKnop); return }
    const n = P.stop(staat, ik)
    if (n) zet(n, async () => { if (n.klaar) await omdraaien(n) }, ingedrukteKnop)
  }
  async function vraagLounge(actie, versie, ronde = loungeRonde) {
    const r = await casino.blackjackLounge({ ...uitdaging, ronde, actie, versie, niveau })
    const klaar = r.winnaar !== null
    return { aanZet: ik, begint: ik, klaar, winnaar: r.winnaar, gestopt: { [ik]: klaar, [hij]: klaar },
      handen: { [ik]: r.hand, [hij]: r.ander || Array(r.anderAantal).fill(null) },
      stapel: Array(r.stapelAantal).fill(null), laatste: r.laatste, lounge: { ...r, ronde } }
  }
  function zetLounge(actie, manier, knop = null) {
    const oud = staat
    // Bij "Ik blijf": knop blijft zichtbaar en ingedrukt.
    if (knop && actie === 'blijf') {
      tafel.knoppen([{ naam: 'blijf', tekst: T('✋ Ik blijf'), nadruk: true, opKlik: () => {}, uit: true, ingedrukt: true, klasse: 'bj-blijf' }])
    } else {
      tafel.knoppen([])
    }
    inRij(async () => {
      if (staat !== oud || !tafel.element.isConnected) return
      if (knop) await drukBlijf(knop)
      let nieuw
      try { nieuw = await vraagLounge(actie, oud.lounge.versie, oud.lounge.ronde) }
      catch {
        teken()
        tafel.status(T('Verbinding met de lounge weg. Probeer je zet opnieuw.'))
        return
      }
      staat = nieuw
      if (nieuw.laatste.soort === 'pak' || nieuw.laatste.soort === 'dood') await toonPak(nieuw, manier || 'tik')
      else if (nieuw.klaar) await omdraaien(nieuw)
      naZet(oud, nieuw)
    }, 0) // Een serverantwoord kan langer duren dan een animatie.
  }

  // -- Een stand van de ander --
  async function verwerk(oud, nieuw) {
    const l = nieuw.laatste || {}
    if (l.soort === 'deel' || !oud) {
      scorestem.nieuweRonde()
      // Reset pas als het nieuwe potje echt getoond wordt (niet al bij klikken op "Opnieuw spelen").
      bankZicht = 0
      bankAanHetTonen = false
      volgendeKaart = null
      tafel.sluitEinde()
      tafel.info('')
      tafel.toon(beeld(nieuw, { mijnBeurt: false, afleg: [], status: '' }))
      kinderTeller.hidden = true
      await tafel.deelAnimatie({ mijnKaarten: nieuw.handen[ik], anderAantal: nieuw.handen[hij].length, open: null })
      await scorestem.spreek('ik', P.totaal(nieuw.handen[ik]), { toonScore: () => {
        tekenInfo({ ...nieuw, klaar: false })
        toonKinderTeller()
      } })
      if (P.totaal(nieuw.handen[ik]) === 21) { tafel.effect('21!', { geluid: false }); eenentwintigGeluid(viering++); await wacht(600) }
      if (nieuw.klaar) await omdraaien(nieuw)
    } else if ((l.soort === 'pak' || l.soort === 'dood') && l.wie === hij) {
      tafel.toon(beeld(nieuw, { afleg: [], mijnBeurt: false }))
      await tafel.anderPaktAnimatie(1)
      if (l.soort === 'dood') { tafel.effect(T('{naam}: te veel!', { naam })); meldGeslagen('ander', 1, { geluid: false }); await wacht(800) }
      if (nieuw.klaar) await omdraaien(nieuw)
    } else if (l.soort === 'stop' && l.wie === hij) {
      tafel.effect(T('{naam} blijft', { naam }), { gloed: false, geluid: false })
      await wacht(500)
      if (nieuw.klaar) await omdraaien(nieuw)
    }
  }
  function ontvang(p, alsNieuwSpel) {
    if (staat?.lounge) return
    if (!p || !P.geldigeStand(p.staat, gast ? ik : 0)) return
    const id = p.spelId ?? spelId, n = p.nr ?? 0
    if (!p.dwing && !(alsNieuwSpel ? id > spelId : nieuwer(id, n))) return
    const oud = id === spelId ? staat : null
    spelId = id; nr = n; staat = p.staat
    inRij(async () => { await verwerk(oud, p.staat); naZet(oud, p.staat) })
  }

  lijn.on('broadcast', { event: 'zet' }, msg => ontvang(msg.payload, false))
  lijn.on('broadcast', { event: 'stand' }, msg => ontvang(msg.payload, false))
  lijn.on('broadcast', { event: 'opnieuw' }, msg => ontvang(msg.payload, true))
  lijn.on('broadcast', { event: 'vraag-stand' }, msg => {
    const p = msg.payload || {}
    if (staat && (spelId > (p.spelId ?? -1) || (spelId === (p.spelId ?? -1) && nr > (p.nr ?? 0)))) stuur('stand', { staat, nr, spelId })
  })
  lijn.on('broadcast', { event: 'kaartreactie' }, msg => {
    const e = msg.payload && msg.payload.emoji
    if (REACTIES.includes(e)) tafel.reactie(e, 'ander')
  })

  async function nieuwSpelStarten() {
    if (kiest) return
    if (staat) nieuweRondeGeluid()
    if (gast) { tafel.sluitEinde(); tafel.status(T('Wachten op {naam}...', { naam })); lijn.vraagNieuw(); return }   // de deler schudt en deelt
    kiest = true
    pot = { inzet: 0 }
    tafel.sluitEinde()
    let nieuw = null, loungeFout = false
    try {
      if (casino && !kinderen.aan && !zonderInzetOnthouden) {
        try {
          pot = await casino.kiesInzet(tafel.element, { T, onthoudZonderInzet: true, zonderInzetOnthouden,
            onOpen: inzetVensterGeluid, onSelect: inzetKeuzeGeluid })
          if (pot.zonderInzetOnthouden === true) {
            zonderInzetOnthouden = true
            try { sessionStorage.setItem(SESSIE_ZONDER_INZET, '1') } catch {}
          } else {
            zonderInzetOnthouden = false
            try { sessionStorage.removeItem(SESSIE_ZONDER_INZET) } catch {}
          }
        } catch { pot = { inzet: 0 } }
      }
      if (!tafel.element.isConnected) return
      const doel = !kinderen.aan && lounge?.doel()
      if (doel) {
        if (uitdaging?.doel !== doel || staat?.lounge?.gewonnen === doel) {
          uitdaging = { sessie: crypto.randomUUID(), doel }
          loungeRonde = null
        }
        loungeRonde ||= crypto.randomUUID()
        try {
          nieuw = await vraagLounge('deel', 0)
          loungeRonde = null
        } catch { loungeFout = true }
      } else {
        uitdaging = null; loungeRonde = null
      }
    } finally { kiest = false }
    if (!tafel.element.isConnected) return
    const begint = staat ? (staat.begint === 1 ? 2 : 1) : 1
    const id = Math.max(Date.now(), spelId + 1)
    nieuw ||= P.nieuwSpel({ begint })
    bankZicht = 0
    spelId = id; nr = 0; staat = nieuw
    if (!nieuw.lounge) stuur('opnieuw', { staat, nr, spelId })
    inRij(async () => {
      await verwerk(null, nieuw); naZet(null, nieuw)
      if (loungeFout) tafel.effect(T('Lounge niet beschikbaar. Je speelt een gewoon potje.'), { gloed: false, geluid: false })
    })
  }

  const timer = setInterval(() => {
    if (!tafel.element.isConnected) { clearInterval(timer); lijn.stop?.(); return }
    // Ook na afloop vragen: zo komt een gemiste 'opnieuw' alsnog bij de ander aan.
    if (!staat?.lounge && (!staat || staat.klaar || staat.aanZet !== ik)) stuur('vraag-stand', { spelId, nr })
  }, 3000)

  teken()
  if (ik === 1) nieuwSpelStarten()
  else stuur('vraag-stand', { spelId, nr })
}
