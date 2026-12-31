// De verborgen blackjack-uitdaging. Elk voorwerp is voor deze tafel getekend.
const voorwerpen = [
  ['Glanzende hakken', '<path fill="url(#lak)" d="M22 18c6 0 11 8 15 16l11 15c5 7 11 13 20 15l17 4c7 2 6 11-2 15-15 7-35 3-46-10l-9-10-3 17h-9l2-33c-4-7-7-19-4-25 2-3 5-4 8-4Z"/><path d="M22 25c7 6 12 20 25 31 8 7 16 11 30 14" stroke="#d7a9d0" fill="none" opacity=".8"/>'],
  ['Sokken', '<path fill="#f3b2b9" d="M27 15h34l-3 34c-1 8 10 14 23 19 13 6 7 21-8 20-21-2-29-12-47-21-6-4-5-8-4-15Z"/><path stroke="#b94d70" d="M26 26h34M24 33h35M65 72l-7 12"/>'],
  ['Broek', '<path fill="#39446e" d="M28 12h45l5 77-22 2-6-48-6 48-22-2Z"/><path d="M28 24h45m-23 0v19M37 24l-4 12m29-12 5 12" fill="none" stroke="#9e9cc9"/>'],
  ['Trui', '<path fill="#a65277" d="m31 18 11-6 8 8 8-8 11 6 13 10 13 41-15 7-12-28v39H32V48L20 76 5 69l13-41Z"/><path d="M32 79h36M29 32h42m-35 4 7 7-7 7 7 7-7 7 7 7m14-35 7 7-7 7 7 7-7 7 7 7" fill="none" stroke="#ffd1b4"/>'],
  ['Shirt', '<path fill="#f28a64" d="m33 14 17 7 17-7 24 11 4 22-18 7-9-13v47H32V41l-9 13-18-7 4-22Z"/><path d="M39 17c0 12 22 12 22 0m-4 23h10v13H57Z" fill="none" stroke="#ffe2b7"/>'],
  ['Hemdje', '<path fill="#fff1d2" d="m29 15 12 1c0 21 18 21 18 0l12-1v16c0 7 1 11 8 19l-5 37H26l-5-37c7-8 8-12 8-19Z"/><path d="M29 77h42" stroke="#cb9d88"/>'],
  ['Horloge', '<path fill="#834638" d="m35 7 29-1 6 87-33 1Z"/><circle fill="#f7be61" cx="51" cy="50" r="26"/><circle fill="#fff6d8" cx="51" cy="50" r="20"/><path d="M51 36v14l11 5" fill="none"/>'],
  ['Ketting', '<path d="M29 11c-28 33 0 61 19 65 19 0 52-28 30-58" stroke="#e6ac50" stroke-dasharray="3 4" stroke-width="5" fill="none"/><path fill="#f9ba56" d="m48 68 13 12-13 13-12-13Z"/><path fill="#fff0b1" d="m48 72 8 8-8 8-7-8Z"/>'],
  ['Bh', '<path fill="none" stroke="#e694ba" d="M20 50 12 23q-2-13 11-9l13 35m44 1 8-27q2-13-11-9L64 49"/><path fill="#a82a6b" d="M8 57q14-34 34-13l8 13 8-13q20-21 34 13l4 15q-27 14-46-4-19 18-46 4Z"/><path d="M8 65q21-2 34-11m50 11q-21-2-34-11" fill="none" stroke="#ffc2ce"/>'],
  ['Slipje', '<path fill="#c34382" d="M13 25q37 14 74 0l5 14Q67 54 62 77H38Q32 54 8 39Z"/><path d="M13 31q37 13 74 0m-37 8-10 5 2-9 8 4 8-4 2 9Z" fill="none" stroke="#ffd4df"/>'],
]

// Uitsneden uit de door Valentijn aangeleverde flatlay: echte stoffen en natuurlijke vormen
// vervangen de getekende kleding. Horloge blijft een losse vector omdat de referentie geen horloge bevat.
const kledingFoto = [
  [410, 820, 370, 390], [545, 645, 240, 280], [95, 438, 315, 640],
  [362, 96, 455, 415], [82, 126, 310, 310], [84, 132, 285, 290],
  null, [650, 476, 175, 155], [375, 452, 292, 226], [380, 652, 290, 190],
]

const STIJL = `
.bj-lounge-paneel{touch-action:manipulation}
.bj-lounge-paneel > div:first-child{user-select:none;-webkit-user-select:none}
.bj-lounge-optie{border-top:1px solid #d5aa6655;margin-top:8px;padding-top:8px}
.bj-lounge-optie label{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px}
.bj-lounge-optie small{display:block;color:#f5d6b1;margin:7px 0}
.bj-lounge-optie .bj-lounge-bereik{display:grid;grid-template-columns:1fr auto;gap:4px 10px}
.bj-lounge-bereik input{grid-column:1/-1;grid-row:2;width:100%;margin:5px 0;accent-color:#e3aa65}
.bj-lounge-prop{position:absolute;z-index:110;pointer-events:none;left:50%;top:48%;width:max-content;max-width:min(80vw,240px);text-align:center;
  transform:translate(-50%,-50%);animation:bj-lounge-prop 2.85s both;color:#fff4d2}
.bj-lounge-prop svg{width:96px;display:block;margin:auto;filter:drop-shadow(7px 10px 6px #000a)}
.bj-lounge-kleding{display:block;width:var(--kleding-w);height:var(--kleding-h);margin:0 auto 5px;border:5px solid #faf7f0;border-radius:10px;background-color:#f6f3eb;background-image:url(assets/blackjack-middernacht-kleding.webp?v=1);background-size:328px 492px;background-position:var(--kleding-x) var(--kleding-y);background-repeat:no-repeat;box-shadow:0 6px 16px #0009,inset 0 0 0 1px #b8afa0;}
.bj-lounge-prop strong{display:inline-block;background:#25120e;border:1px solid #b7794d;padding:3px 8px;border-radius:20px;font-size:12px;white-space:nowrap}
.bj-lounge-hand{position:absolute;right:-43px;top:31px;font-size:44px;transform:rotate(-30deg);animation:bj-lounge-hand 2.85s both}
@keyframes bj-lounge-prop{
  0%{opacity:0;transform:translate(-65%,-180%) rotate(-24deg)}
  13%,83%{opacity:1;transform:translate(-50%,-50%) rotate(-5deg)}
  89%{transform:translate(-28%,-52%) rotate(9deg)}
  100%{opacity:0;transform:translate(170%,-58%) rotate(18deg)}
}
@keyframes bj-lounge-hand{0%,75%{opacity:0;translate:70px 0} 85%,100%{opacity:1;translate:0 0}}
@media(prefers-reduced-motion:reduce){.bj-lounge-prop,.bj-lounge-hand{animation:none}.bj-lounge-hand{display:none}}
`

// 31 dec 2026: de bonus hangt af van het aantal kledingstukken (sql/blackjack-lounge.sql)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, { 'Een knipoog naar Lounge Lizards. Win kledingstukken van de dealer. Is je set compleet, dan krijg je 50 tokens per kledingstuk (hoogstens 1000 per dag).': 'A nod to Lounge Lizards. Win clothes from the dealer. When your set is complete you get 50 tokens per item (1000 per day at most).' })
export function maakBlackjackLounge(T) {
  let gevonden = false, actief = false, doel = 4
  function vulInstellingen(rij) {
    if (!document.getElementById('bj-lounge-stijl')) {
      const stijl = document.createElement('style'); stijl.id = 'bj-lounge-stijl'; stijl.textContent = STIJL
      document.head.appendChild(stijl)
    }
    const paneel = rij.parentElement
    paneel.classList.add('bj-lounge-paneel')
    const groep = document.createElement('div')
    groep.className = 'bj-lounge-optie'
    groep.hidden = !gevonden

    const label = document.createElement('label')
    const naam = document.createElement('b'); naam.textContent = T('18+ · Middernachtlounge')
    const aan = document.createElement('input'); aan.type = 'checkbox'; aan.checked = actief
    label.append(naam, aan)

    const instellingen = document.createElement('div')
    const uitleg = document.createElement('small')
    uitleg.textContent = T('Een knipoog naar Lounge Lizards. Win kledingstukken van de dealer. Is je set compleet, dan krijg je 50 tokens per kledingstuk (hoogstens 1000 per dag).')
    const bereik = document.createElement('label'); bereik.className = 'bj-lounge-bereik'
    const vraag = document.createElement('span'); vraag.textContent = T('Hoeveel kledingstukken?')
    const schuif = document.createElement('input'); schuif.type = 'range'; schuif.min = '2'; schuif.max = '10'; schuif.value = doel
    const aantal = document.createElement('output'); aantal.value = doel
    bereik.append(vraag, schuif, aantal)
    instellingen.append(uitleg, bereik); instellingen.hidden = !actief
    groep.append(label, instellingen); rij.append(groep)
    aan.onchange = () => { actief = aan.checked; instellingen.hidden = !actief }
    schuif.oninput = () => { doel = Number(schuif.value); aantal.value = doel }

    let vorige = 0, tikken = 0
    paneel.addEventListener('click', e => {
      if (gevonden || e.detail === 0 || e.target.closest('button,input,label,a')) return
      const nu = performance.now()
      tikken = nu - vorige <= 480 ? tikken + 1 : 1
      vorige = nu
      if (tikken === 3) { gevonden = true; groep.hidden = false }
    })
  }

  async function toonVoorwerp(tafel, index) {
    const voorwerp = voorwerpen[index]
    if (!voorwerp || !tafel.isConnected) return
    const [naam, tekening] = voorwerp
    const crop = kledingFoto[index]
    const prop = document.createElement('div')
    prop.className = 'bj-lounge-prop'
    prop.setAttribute('role', 'status')
    if (crop) {
      const [x, y, w, h] = crop, schaal = .32
      prop.innerHTML = '<div class="bj-lounge-kleding" aria-hidden="true"></div><strong></strong><span class="bj-lounge-hand" aria-hidden="true">🫳</span>'
      const uitsnede = prop.querySelector('.bj-lounge-kleding')
      uitsnede.style.setProperty('--kleding-x', `${-x * schaal - 5}px`)
      uitsnede.style.setProperty('--kleding-y', `${-y * schaal - 5}px`)
      uitsnede.style.setProperty('--kleding-w', `${w * schaal + 10}px`)
      uitsnede.style.setProperty('--kleding-h', `${h * schaal + 10}px`)
    } else {
      prop.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#361527" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">'
        + '<defs><linearGradient id="lak" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#a383ab"/><stop offset=".42" stop-color="#140f20"/><stop offset="1" stop-color="#342236"/></linearGradient></defs>'
        + tekening + '</svg><strong></strong><span class="bj-lounge-hand" aria-hidden="true">🫳</span>'
    }
    prop.querySelector('strong').textContent = T(naam)
    tafel.append(prop)
    await new Promise(resolve => setTimeout(resolve, 2850))
    prop.remove()
  }

  return { vulInstellingen, toonVoorwerp, doel: () => actief ? doel : 0 }
}
