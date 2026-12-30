// sudoku-ui.js - het scherm van Sudoku 🧩 (24 dec 2026, Marcel). De puzzelmaker en de regels staan in sudoku.js; een
// nieuwe puzzel wordt gemaakt in sudoku-worker.js (los van het scherm). Begonnen uit het arcade-sjabloon
// (sjabloon-arcade-ui.js) van Stekky Studio; het spel zelf is "sudoku-js" van Thomas Baruchel (MIT, zie de kop van
// sudoku.js). Het scherm is nieuw, in de kleuren van Stekky.
//
// Zit erin: vier niveaus, tik op een vakje en dan op een cijfer (cijfers die daar niet kunnen zijn grijs, zoals in het
// origineel), ⌫, Proberen met blauwe cijfers (Houden / Weghalen), Fouten tonen, Oplossen, een klok, ❓ spelregels,
// ↻ nieuwe puzzel, pijltjes en cijfertoetsen, geluid en trillen, je potje blijft bewaard op dit toestel, en de punten
// gaan naar het scorebord (solo.nieuweScore).
import * as S from './sudoku.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { maakVriendScore, dagNr, pakDag, leesDag } from './vriendscore.js?v=1'
import { rng, seedUit } from './zaadje.js?v=1'
import { maakFeest } from './feestje.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Makkelijk': 'Easy', 'Normaal': 'Normal', 'Moeilijk': 'Hard', 'Heel moeilijk': 'Very hard', 'Spelregels': 'Rules',
  'Nieuwe puzzel': 'New puzzle', 'Kies een niveau': 'Choose a level', 'Puzzel maken…': 'Making a puzzle…',
  'Proberen': 'Try', 'Houden': 'Keep', 'Weghalen': 'Remove', 'Fouten tonen': 'Show mistakes', 'Oplossen': 'Solve',
  'Geen fouten!': 'No mistakes!', '1 fout': '1 mistake', '{n} fouten': '{n} mistakes', 'Opgelost! 🎉': 'Solved! 🎉',
  '{niveau} in {tijd}': '{niveau} in {tijd}', '{n} punten': '{n} points', '🏆 Nieuw record: {n} punten!': '🏆 New record: {n} points!',
  'Wil je de oplossing zien? Dan krijg je voor deze puzzel geen punten.': "Do you want to see the solution? Then you won't get points for this puzzle.",
  'Ja, oplossen': 'Yes, solve', 'Nee': 'No', 'Terug naar het spel': 'Back to the game', 'Opnieuw beginnen (deze puzzel)': 'Start over (this puzzle)',
  'De oplossing staat erin. Geen punten voor deze puzzel.': 'The solution is filled in. No points for this puzzle.',
  'Leeg maken': 'Clear', 'Tik op een leeg vakje en daarna op een cijfer.': 'Tap an empty square, then a number.',
  'Proberen staat aan: je cijfers worden blauw.': 'Try is on: your numbers turn blue.',
  'Vul elk leeg vakje met een cijfer van 1 tot en met 9. In elke rij, elke kolom en elk blok van 3 bij 3 komt elk cijfer precies één keer voor. Elke puzzel heeft maar één oplossing.':
    'Fill every empty square with a digit from 1 to 9. Every row, every column and every 3 by 3 box contains each digit exactly once. Every puzzle has only one solution.',
  'Tik op een leeg vakje en daarna op een cijfer. Cijfers die daar niet kunnen (omdat ze al in die rij, kolom of dat blok staan), zijn grijs. Met ⌫ maak je een vakje weer leeg. Op de computer: pijltjes en de cijfertoetsen.':
    "Tap an empty square, then a number. Numbers that can't go there (because they are already in that row, column or box) are grey. ⌫ clears a square. On a computer: arrow keys and number keys.",
  'Twijfel je? Zet Proberen aan: je cijfers worden blauw. Klopt het, kies dan Houden; zo niet, dan haalt Weghalen alle blauwe cijfers weer weg.':
    'Not sure? Turn on Try: your numbers turn blue. If it works out, choose Keep; if not, Remove takes all blue numbers away again.',
  'Hoe moeilijker en hoe sneller, hoe meer punten. Een hint en Fouten tonen kosten punten; met Oplossen krijg je geen punten.':
    'The harder and the faster, the more points. A hint and Show mistakes cost points; Solve gives no points.',
  '📅 Puzzel van de dag: elke dag één puzzel die voor iedereen hetzelfde is. Je tijd staat naast die van je vrienden. Een hint of Fouten tonen kost daar een halve minuut, en je mag hem één keer doen.':
    '📅 Puzzle of the day: one puzzle every day, the same for everyone. Your time is shown next to your friends\' times. There, a hint or Show mistakes costs half a minute, and you can only do it once.',
  'Hint': 'Hint', 'Hier hoort een {n}.': 'A {n} goes here.', 'Puzzel van de dag': 'Puzzle of the day', 'Begin': 'Start', 'Verder spelen': 'Continue',
  'Vandaag dezelfde puzzel voor iedereen. Wie is het snelst?': 'The same puzzle for everyone today. Who is the fastest?',
  'Een hint of Fouten tonen kost een halve minuut.': 'A hint or Show mistakes costs half a minute.',
  'Jouw tijd: {t}': 'Your time: {t}', 'Je hebt hem vandaag opgegeven. Morgen is er een nieuwe.': 'You gave up today. There is a new one tomorrow.',
  'Morgen is er een nieuwe.': 'There is a new one tomorrow.', 'Jij': 'You', 'Vriend': 'Friend', 'Even kijken…': 'Just a moment…',
  'Nog niemand van je vrienden heeft hem af.': 'None of your friends have finished it yet.', 'Andere puzzel': 'Another puzzle',
  'Gebaseerd op sudoku-js van Thomas Baruchel (MIT-licentie).': 'Based on sudoku-js by Thomas Baruchel (MIT licence).',
})

const OPSLAG = 'fibro_sudoku_potje'
const tijdTekst = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')

// Een puzzel maken, liefst in de worker (dan blijft het scherm soepel); lukt dat niet, dan hier.
let werker = null, volgnr = 0, gemaakt = ''   // gemaakt: 'worker' of 'hier' (voor de browsertest)
function maak(niveau, dag = '') {   // dag: de tekst waar de dobbelsteen mee begint (Puzzel van de dag)
  return new Promise(ok => {
    const hier = () => setTimeout(() => (gemaakt = 'hier', ok(dag ? S.maakPuzzel(niveau, rng(seedUit(dag))) : S.maakPuzzel(niveau))), 30)
    try {
      werker ||= new Worker(new URL('./sudoku-worker.js?v=1', import.meta.url), { type: 'module' })
      const id = ++volgnr
      const klaar = ({ data }) => { if (data && data.id === id) { werker.removeEventListener('message', klaar); data.uit ? (gemaakt = 'worker', ok(data.uit)) : hier() } }
      werker.addEventListener('message', klaar)
      werker.onerror = () => { werker = null; hier() }
      werker.postMessage({ id, niveau, dag })
    } catch (e) { hier() }
  })
}

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🧩 Sudoku' // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)

  inhoud.innerHTML = `<style>
    .sdk{position:absolute;inset:0;background:#1a0a2e;color:#fff;user-select:none;-webkit-user-select:none;display:flex;flex-direction:column;align-items:center;padding:58px 10px 12px;box-sizing:border-box;gap:10px;overflow:hidden}
    .sdk-kop{display:flex;gap:8px;align-items:stretch;width:100%;max-width:480px}
    .sdk-vak{flex:1;background:#2d1450;border-radius:12px;padding:6px 10px;display:flex;flex-direction:column;justify-content:center;min-width:0}
    .sdk-vak b{font-size:18px;line-height:1.15}
    .sdk-vak small{font-size:13px;color:#c084fc;font-weight:700;font-variant-numeric:tabular-nums}
    .sdk-knop{border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:22px;min-width:52px;min-height:52px;padding:0 10px}
    .sdk-bord{display:grid;grid-template-columns:repeat(9,1fr);background:#8b3fd1;border:3px solid #8b3fd1;border-radius:10px;overflow:hidden;flex:none;box-sizing:border-box;gap:1px}
    .sdk-cel{border:0;padding:0;font:inherit;font-weight:700;background:#f3e8ff;color:#4c1d95;display:flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums;aspect-ratio:1}
    .sdk-cel.vast{background:#e9d5ff;color:#1a0a2e;font-weight:900}
    .sdk-cel.zelf{color:#8b3fd1}
    .sdk-cel.proef{color:#0a85ff;font-style:italic}
    .sdk-cel.buur{background:#ddd6fe}
    .sdk-cel.zelfde{background:#c4b5fd}
    .sdk-cel.gekozen{background:#fde68a !important;color:#78350f}
    .sdk-cel.fout{background:#fecaca !important;color:#b91c1c}
    .sdk-cel.r3{margin-right:2px}.sdk-cel.b3{margin-bottom:2px}
    .sdk-bord.klaar .sdk-cel{background:#bbf7d0;color:#14532d}
    .sdk-pad{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;width:100%;max-width:480px;flex:none}
    .sdk-pad button{min-height:46px;border:0;border-radius:10px;font:inherit;font-weight:900;font-size:22px;background:#6a2bab;color:#fff}
    .sdk-pad button:disabled{opacity:.28}
    .sdk-pad.proberen button.cijfer{color:#7cc4ff}
    .sdk-acties{display:flex;gap:6px;width:100%;max-width:480px;flex:none}
    .sdk-acties button{flex:1;min-height:44px;border:0;border-radius:10px;font:inherit;font-weight:700;font-size:14px;background:#2d1450;color:#fff;padding:0 4px}
    .sdk-acties button.aan{background:#0a85ff}
    .sdk-cel.hint{animation:sdk-hint 1.6s ease}
    @keyframes sdk-hint{0%,60%{background:#86efac;color:#14532d}}
    .sdk-dagen{list-style:none;margin:0;padding:0;width:100%;max-width:320px;display:grid;gap:6px;text-align:left}
    .sdk-dagen li{display:flex;gap:10px;background:#2d1450;border-radius:10px;padding:9px 12px;font-weight:700}
    .sdk-dagen li.ik{background:#6a2bab}
    .sdk-dagen li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .sdk-dagen li.leeg{justify-content:center;font-weight:500;opacity:.85}
    .sdk-acties button[hidden]{display:none}
    .sdk-tip{opacity:.75;font-size:13px;text-align:center;max-width:480px;min-height:1.2em}
    /* liggend: het bord links, de knoppen ernaast (27 dec 2026: eerst vielen de cijfers onder het scherm) */
    .sdk.breed{display:grid;grid-template-columns:auto minmax(0,440px);grid-template-rows:auto auto auto 1fr;justify-content:center;align-items:start;gap:7px 14px;padding:8px 10px}
    .sdk.breed .sdk-bord{grid-column:1;grid-row:1/5}
    .sdk.breed :is(.sdk-kop,.sdk-pad,.sdk-acties,.sdk-tip){grid-column:2;max-width:none}
    .sdk.breed .sdk-kop{padding-right:58px;box-sizing:border-box}
    .sdk-laag{position:absolute;inset:0;background:#1a0a2e;display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:12px;padding:24px;text-align:center;z-index:5;overflow:auto;box-sizing:border-box}
    .sdk-laag>:first-child{margin-top:auto}.sdk-laag>:last-child{margin-bottom:auto}
    .sdk-laag h2{margin:0;font-size:26px}
    .sdk-laag p{margin:0;opacity:.9;max-width:440px;line-height:1.45;white-space:pre-line}
    .sdk-laag .rij{display:flex;flex-direction:column;gap:10px;align-items:stretch;width:100%;max-width:320px}
    .sdk-laag .sdk-knop{font-size:17px;padding:0 20px}
    .sdk-laag .sdk-knop.licht{background:#3b1d63}
  </style>
  <div class="sdk">
    <div class="sdk-kop">
      <div class="sdk-vak"><b class="sdk-niveau"></b><small class="sdk-tijd">0:00</small></div>
      <button type="button" class="sdk-knop sdk-dag">📅</button>
      <button type="button" class="sdk-knop sdk-hulp">❓</button>
      <button type="button" class="sdk-knop sdk-nieuw">↻</button>
    </div>
    <div class="sdk-bord"></div>
    <div class="sdk-pad"></div>
    <div class="sdk-acties">
      <button type="button" class="sdk-proberen"></button>
      <button type="button" class="sdk-houden" hidden></button>
      <button type="button" class="sdk-weghalen" hidden></button>
      <button type="button" class="sdk-hint"></button>
      <button type="button" class="sdk-fouten"></button>
      <button type="button" class="sdk-oplossen"></button>
    </div>
    <div class="sdk-tip"></div>
    <div class="sdk-laag"><h2></h2><p></p><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.sdk'), bordEl = doos.querySelector('.sdk-bord'), pad = doos.querySelector('.sdk-pad'), laag = doos.querySelector('.sdk-laag')
  const $ = s => doos.querySelector(s)
  $('.sdk-hulp').setAttribute('aria-label', T('Spelregels')); $('.sdk-nieuw').setAttribute('aria-label', T('Nieuwe puzzel'))
  $('.sdk-proberen').textContent = '✏️ ' + T('Proberen'); $('.sdk-houden').textContent = '✓ ' + T('Houden'); $('.sdk-weghalen').textContent = '✗ ' + T('Weghalen')
  $('.sdk-fouten').textContent = '🔍 ' + T('Fouten tonen'); $('.sdk-oplossen').textContent = '🏁 ' + T('Oplossen'); $('.sdk-hint').textContent = '💡 ' + T('Hint')
  $('.sdk-dag').setAttribute('aria-label', T('Puzzel van de dag'))
  const feest = maakFeest(doos)

  let dag = 0   // 0 = een gewone puzzel; anders de dag van de Puzzel van de dag
  let spel = null, seconden = 0, gekozen = -1, foutVakjes = new Set(), gepauzeerd = false, bezig = false, klaarGemeld = false
  const cellen = []
  for (let i = 0; i < 81; i++) {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'sdk-cel'; c.dataset.i = i
    if (i % 9 === 2 || i % 9 === 5) c.classList.add('r3')
    if (Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5) c.classList.add('b3')
    c.onclick = e => { e.stopPropagation(); kies(i) }
    bordEl.appendChild(c); cellen.push(c)
  }
  const cijferKnoppen = []
  for (let c = 1; c <= 9; c++) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cijfer'; b.textContent = c; b.dataset.c = c
    b.onclick = e => { e.stopPropagation(); vul(c) }
    pad.appendChild(b); cijferKnoppen.push(b)
  }
  const wis = document.createElement('button'); wis.type = 'button'; wis.textContent = '⌫'; wis.setAttribute('aria-label', T('Leeg maken'))
  wis.onclick = e => { e.stopPropagation(); vul(0) }
  pad.appendChild(wis)

  // ---- tekenen ----
  function maat(r) {
    const rest = 58 + 12 + 52 + 10 + 98 + 10 + 44 + 10 + 20 + 10
    const breed = r.breed > r.hoog && r.hoog < rest + 330
    doos.classList.toggle('breed', breed)
    const m = breed ? Math.max(200, Math.floor(Math.min(r.hoog - 16, r.breed * 0.52))) : Math.max(250, Math.floor(Math.min(r.breed - 20, r.hoog - rest, 480)))
    bordEl.style.width = bordEl.style.height = m + 'px'
    for (const c of cellen) c.style.fontSize = Math.round(m / 9 * 0.55) + 'px'
  }
  function teken() {
    if (!spel) return
    const g = gekozen, gy = Math.floor(g / 9), gx = g % 9, gw = g >= 0 ? spel.bord[g] : 0
    for (let i = 0; i < 81; i++) {
      const c = cellen[i], w = spel.bord[i], y = Math.floor(i / 9), x = i % 9
      c.textContent = w || ''
      c.classList.toggle('vast', S.isVast(spel, i))
      c.classList.toggle('zelf', !S.isVast(spel, i) && !!w && !spel.proef[i])
      c.classList.toggle('proef', !!spel.proef[i])
      c.classList.toggle('gekozen', i === g)
      c.classList.toggle('buur', g >= 0 && i !== g && (y === gy || x === gx || (Math.floor(y / 3) === Math.floor(gy / 3) && Math.floor(x / 3) === Math.floor(gx / 3))))
      c.classList.toggle('zelfde', !!gw && i !== g && w === gw)
      c.classList.toggle('fout', foutVakjes.has(i))
      c.setAttribute('aria-label', (w || '·') + (S.isVast(spel, i) ? '' : ' ✎'))
    }
    // grijs wat in het gekozen vakje niet kan (zoals in het origineel); en een cijfer dat al 9 keer staat
    const mag = g >= 0 && !S.isVast(spel, g) && !spel.opgelost ? new Set((() => { const z = spel.bord.slice(); z[g] = 0; return S.kan(z, g) })()) : null
    for (const b of cijferKnoppen) {
      const c = +b.dataset.c
      const vol = spel.bord.filter(w => w === c).length >= 9
      b.disabled = !mag || !mag.has(c) || (vol && spel.bord[g] !== c)
    }
    wis.disabled = !mag || !spel.bord[g]
    pad.classList.toggle('proberen', spel.proberen)
    $('.sdk-proberen').classList.toggle('aan', spel.proberen)
    const proefIn = spel.proef.some(Boolean)
    $('.sdk-houden').hidden = $('.sdk-weghalen').hidden = !spel.proberen && !proefIn
    $('.sdk-fouten').hidden = $('.sdk-oplossen').hidden = $('.sdk-hint').hidden = spel.proberen || proefIn
    bordEl.classList.toggle('klaar', S.klaar(spel))
    $('.sdk-niveau').textContent = dag ? '📅 ' + dagDatum(dag) : T(S.NIVEAU_NAMEN[spel.niveau])
    $('.sdk-tijd').textContent = tijdTekst(seconden)
    $('.sdk-tip').textContent = spel.proberen ? T('Proberen staat aan: je cijfers worden blauw.') : (g < 0 ? T('Tik op een leeg vakje en daarna op een cijfer.') : '')
  }
  // potje.js: bewaard tot de puzzel klaar is
  const potje = maakPotje(OPSLAG, { uitpakken: S.laad })
  // de Puzzel van de dag heeft zijn eigen potje (je gewone puzzel blijft staan) en onthoudt je uitslag van vandaag
  const dagPotje = maakPotje(OPSLAG + '_dag', { uitpakken: o => { const l = S.laad(o); return l && o.dag > 0 ? { ...l, dag: o.dag } : null } })
  const dagKlaar = maakPotje(OPSLAG + '_dagklaar', { geldig: o => !!o && o.dag > 0 })   // { dag, sec } (sec -1 = opgegeven)
  const vrienden = maakVriendScore({ spel: 'sudoku-dag' })
  const dagDatum = n => new Date(2026, 0, n).toLocaleDateString((window.T && window.T.locale) || 'nl-NL', { day: 'numeric', month: 'short' })
  function bewaarPotje() { if (dag) dagPotje.bewaar(!spel || S.klaar(spel) ? null : { ...S.bewaar(spel, seconden), dag }); else potje.bewaar(!spel || S.klaar(spel) ? null : S.bewaar(spel, seconden)) }

  // ---- lagen ----
  // spellaag.js: knoppen [tekst, doe, licht]
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'sdk-knop' })
  const toonLaag = (kop, tekst, knoppen, extra) => spellaag.toon(kop, tekst, knoppen, { extra })
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()
  function kiesNiveau() {
    const knoppen = Object.keys(S.NIVEAUS).map(n => [T(S.NIVEAU_NAMEN[n]), () => nieuwePuzzel(n)])
    knoppen.push(['📅 ' + T('Puzzel van de dag'), toonDag, true])
    if (spel && !S.klaar(spel)) {
      knoppen.push([T('Opnieuw beginnen (deze puzzel)'), () => { spel = S.opnieuw(spel); if (!dag) seconden = 0; foutVakjes.clear(); gekozen = -1; klaarGemeld = false; bewaarPotje(); sluitLaag(); teken() }, true])
      knoppen.push([T('Terug naar het spel'), sluitLaag, true])
    }
    toonLaag(T('Kies een niveau'), '', knoppen)
    // een niveau-knop start een nieuwe puzzel: die mag Esc niet indrukken (24 dec 2026); de Puzzel van de dag ook niet
    laag.querySelectorAll('.rij button').forEach((b, i) => { if (i <= Object.keys(S.NIVEAUS).length) b.dataset.niveau = '1' })
  }
  // ---- 📅 de Puzzel van de dag (30 dec 2026, Marcel): voor iedereen dezelfde, met de tijden van je vrienden ----
  function toonDag() {
    const nu = dagNr(), klaar = dagKlaar.lees(), gedaan = klaar && klaar.dag === nu ? klaar : null, half = dagPotje.lees()
    if (!dag) bewaarPotje()
    const lijst = document.createElement('ul'); lijst.className = 'sdk-dagen'; lijst.innerHTML = '<li class="leeg"></li>'; lijst.firstChild.textContent = T('Even kijken…')
    const terug = spel && !S.klaar(spel) ? [[T('Terug naar het spel'), sluitLaag, true]] : [[T('Andere puzzel'), kiesNiveau, true]]
    if (gedaan) toonLaag('📅 ' + T('Puzzel van de dag'), gedaan.sec < 0 ? T('Je hebt hem vandaag opgegeven. Morgen is er een nieuwe.') : T('Jouw tijd: {t}', { t: tijdTekst(gedaan.sec) }) + '\n' + T('Morgen is er een nieuwe.'), terug, lijst)
    else toonLaag('📅 ' + T('Puzzel van de dag'), T('Vandaag dezelfde puzzel voor iedereen. Wie is het snelst?') + '\n' + T('Een hint of Fouten tonen kost een halve minuut.'),
      [['▶ ' + T(half && half.dag === nu ? 'Verder spelen' : 'Begin'), startDag], ...(dag === nu ? [] : terug)], lijst)
    vrienden.lijst().then(rijen => {
      if (!lijst.isConnected) return
      const van = rijen.map(r => ({ ...r, ...leesDag(r.score) })).filter(r => r.dag === nu)
      if (gedaan && gedaan.sec >= 0 && !van.some(r => r.ik)) van.push({ ik: true, seconden: gedaan.sec })
      van.sort((a, b) => a.seconden - b.seconden)
      lijst.replaceChildren(...van.map((r, i) => {
        const li = document.createElement('li'); if (r.ik) li.className = 'ik'
        const n = document.createElement('span'); n.textContent = (i + 1) + '. ' + (r.ik ? T('Jij') : r.naam || T('Vriend'))
        const t = document.createElement('b'); t.textContent = tijdTekst(r.seconden); li.append(n, t); return li
      }))
      if (!van.some(r => !r.ik)) { const li = document.createElement('li'); li.className = 'leeg'; li.textContent = T('Nog niemand van je vrienden heeft hem af.'); lijst.append(li) }
    })
  }
  async function startDag() {
    if (bezig) return
    const nu = dagNr(), half = dagPotje.lees()
    if (half && half.dag === nu) { dag = nu; spel = half.spel; seconden = half.seconden; gekozen = -1; foutVakjes = new Set(); klaarGemeld = false; sluitLaag(); teken(); return }
    await nieuwePuzzel('normaal', nu)
  }
  async function nieuwePuzzel(niveau, voorDag = 0) {
    if (bezig) return
    bezig = true
    toonLaag(T('Puzzel maken…'), T(S.NIVEAU_NAMEN[niveau]), [])
    const { puzzel, oplossing } = await maak(niveau, voorDag ? 'stekky-sudoku-' + voorDag : '')
    bezig = false
    if (!doos.isConnected) return
    dag = voorDag
    spel = S.nieuwSpel(puzzel, oplossing, niveau); seconden = 0; gekozen = -1; foutVakjes = new Set(); klaarGemeld = false
    bewaarPotje(); sluitLaag(); teken(); kaartGeluid.schud()
  }
  function toonRegels() {
    toonLaag('❓ ' + T('Spelregels'), [
      T('Vul elk leeg vakje met een cijfer van 1 tot en met 9. In elke rij, elke kolom en elk blok van 3 bij 3 komt elk cijfer precies één keer voor. Elke puzzel heeft maar één oplossing.'),
      T('Tik op een leeg vakje en daarna op een cijfer. Cijfers die daar niet kunnen (omdat ze al in die rij, kolom of dat blok staan), zijn grijs. Met ⌫ maak je een vakje weer leeg. Op de computer: pijltjes en de cijfertoetsen.'),
      T('Twijfel je? Zet Proberen aan: je cijfers worden blauw. Klopt het, kies dan Houden; zo niet, dan haalt Weghalen alle blauwe cijfers weer weg.'),
      T('Hoe moeilijker en hoe sneller, hoe meer punten. Een hint en Fouten tonen kosten punten; met Oplossen krijg je geen punten.'),
      T('📅 Puzzel van de dag: elke dag één puzzel die voor iedereen hetzelfde is. Je tijd staat naast die van je vrienden. Een hint of Fouten tonen kost daar een halve minuut, en je mag hem één keer doen.'),
      T('Gebaseerd op sudoku-js van Thomas Baruchel (MIT-licentie).'),
    ].join('\n\n'), [[T('Terug naar het spel'), sluitLaag]])
  }

  // ---- spelen ----
  function kies(i) {
    if (!spel || gepauzeerd || laagOpen()) return
    gekozen = i; teken(); kaartGeluid.tik()
  }
  function vul(c) {
    if (!spel || gepauzeerd || laagOpen() || gekozen < 0 || spel.opgelost) return
    const na = S.zet(spel, gekozen, c)
    if (na === spel) { kaartGeluid.nee(); tril(10); return }
    spel = na; foutVakjes.delete(gekozen)
    c ? kaartGeluid.leg() : kaartGeluid.veeg()
    tril(8); bewaarPotje(); teken()
    if (S.klaar(spel)) opgelost()
  }
  function opgelost() {
    if (klaarGemeld) return
    klaarGemeld = true
    const p = S.punten(spel, seconden), oudRecord = record()
    if (p > 0 && solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(p)
    bewaarPotje()
    kaartGeluid.win(); tril([40, 40, 80, 40, 120]); feest({ n: 90 })
    if (dag) {
      const sec = S.dagTijd(spel, seconden); dagKlaar.bewaar({ dag, sec }); vrienden.bewaar(pakDag(dag, sec))
      const ditDag = spel; setTimeout(() => { if (spel === ditDag && !laagOpen()) toonDag() }, 900)
      return
    }
    const dit = spel   // begin je meteen een nieuwe puzzel, dan komt dit er niet meer overheen
    setTimeout(() => spel === dit && !laagOpen() && toonLaag(p > oudRecord ? T('🏆 Nieuw record: {n} punten!', { n: p }) : T('Opgelost! 🎉'),
      T('{niveau} in {tijd}', { niveau: T(S.NIVEAU_NAMEN[spel.niveau]), tijd: tijdTekst(seconden) }) + ' · ' + T('{n} punten', { n: p }),
      [['↻ ' + T('Nieuwe puzzel'), kiesNiveau]]), 700)
  }
  $('.sdk-hint').onclick = e => {
    e.stopPropagation(); if (!spel || gepauzeerd || laagOpen()) return
    const h = S.hint(spel, gekozen); if (!h) return
    spel = h.spel; gekozen = h.i; foutVakjes.delete(h.i); bewaarPotje(); teken()
    const c = cellen[h.i]; c.classList.remove('hint'); void c.offsetWidth; c.classList.add('hint'); setTimeout(() => c.classList.remove('hint'), 1600)
    $('.sdk-tip').textContent = T('Hier hoort een {n}.', { n: h.cijfer }); kaartGeluid.pop(); tril(12)
    if (S.klaar(spel)) opgelost()
  }
  $('.sdk-dag').onclick = e => { e.stopPropagation(); if (!bezig && !laagOpen()) toonDag() }
  $('.sdk-proberen').onclick = e => { e.stopPropagation(); if (!spel || laagOpen() || spel.opgelost) return; spel = S.proberen(spel, !spel.proberen); bewaarPotje(); teken(); kaartGeluid.tik() }
  $('.sdk-houden').onclick = e => { e.stopPropagation(); if (!spel) return; spel = S.houden(spel); bewaarPotje(); teken(); kaartGeluid.leg(); if (S.klaar(spel)) opgelost() }
  $('.sdk-weghalen').onclick = e => { e.stopPropagation(); if (!spel) return; spel = S.weghalen(spel); bewaarPotje(); teken(); kaartGeluid.veeg() }
  $('.sdk-fouten').onclick = e => {
    e.stopPropagation(); if (!spel || laagOpen() || spel.opgelost) return
    const f = S.fouten(spel)
    spel = S.toonFouten(spel); foutVakjes = new Set(f); bewaarPotje(); teken()
    $('.sdk-tip').textContent = f.length ? (f.length === 1 ? T('1 fout') : T('{n} fouten', { n: f.length })) : T('Geen fouten!')
    f.length ? (kaartGeluid.nee(), tril([30, 40, 30])) : kaartGeluid.pop()
  }
  $('.sdk-oplossen').onclick = e => {
    e.stopPropagation(); if (!spel || laagOpen() || spel.opgelost) return
    toonLaag('💡 ' + T('Oplossen'), T('Wil je de oplossing zien? Dan krijg je voor deze puzzel geen punten.'), [
      [T('Ja, oplossen'), () => { spel = S.losOp(spel); klaarGemeld = true; if (dag) dagKlaar.bewaar({ dag, sec: -1 }); foutVakjes.clear(); gekozen = -1; bewaarPotje(); sluitLaag(); teken(); $('.sdk-tip').textContent = T('De oplossing staat erin. Geen punten voor deze puzzel.') }],
      [T('Nee'), sluitLaag, true]])
  }
  $('.sdk-hulp').onclick = e => { e.stopPropagation(); toonRegels() }
  $('.sdk-nieuw').onclick = e => { e.stopPropagation(); if (!bezig) kiesNiveau() }

  // toetsen: pijltjes, cijfers, 0/⌫/Delete, P = proberen (een controller via controller.js geeft pijltjes)
  const toets = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (laagOpen()) { if (e.key === 'Escape') { const k = [...laag.querySelectorAll('.rij button')].pop(); if (k && spel && !k.dataset.niveau) k.click(); e.preventDefault() } return }
    if (!spel) return
    const pijl = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (pijl) {
      e.preventDefault()
      if (gekozen < 0) gekozen = 40
      else {
        const y = Math.floor(gekozen / 9), x = gekozen % 9
        const ny = Math.max(0, Math.min(8, y + (pijl === 9 ? 1 : pijl === -9 ? -1 : 0))), nx = Math.max(0, Math.min(8, x + (pijl === 1 ? 1 : pijl === -1 ? -1 : 0)))
        gekozen = ny * 9 + nx
      }
      teken(); return
    }
    if (/^[1-9]$/.test(e.key)) { e.preventDefault(); vul(+e.key); return }
    if (['0', 'Backspace', 'Delete'].includes(e.key)) { e.preventDefault(); vul(0); return }
    if (e.key === 'p' || e.key === 'P') $('.sdk-proberen').click()
  }
  window.addEventListener('keydown', toets)
  const pauze = e => { gepauzeerd = !!(e.detail && e.detail.aan) }
  window.addEventListener('fibro-spel-pauze', pauze)
  // de klok: loopt alleen als je echt speelt
  const klok = setInterval(() => {
    if (!doos.isConnected) return
    if (!spel || gepauzeerd || laagOpen() || document.hidden || S.klaar(spel)) return
    seconden++
    $('.sdk-tijd').textContent = tijdTekst(seconden)
    if (seconden % 10 === 0) bewaarPotje()
  }, 1000)
  // canvasmaat.js: het bord groeit mee met het scherm
  const volger = volgMaat(doos, maat)
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); clearInterval(klok); volger.stop()
    window.removeEventListener('keydown', toets); window.removeEventListener('fibro-spel-pauze', pauze)
  }, 1000)

  const bewaard = potje.lees()
  if (bewaard) { spel = bewaard.spel; seconden = bewaard.seconden; teken() }
  else kiesNiveau()
  // voor de browsertest
  window.__sudoku = { werkt: () => gemaakt, dag: () => dag, spel: () => spel, seconden: () => seconden, zet: (s, sec = 0, d = 0) => { dag = d; spel = s; seconden = sec; gekozen = -1; foutVakjes = new Set(); klaarGemeld = false; sluitLaag(); teken() }, S }
}
