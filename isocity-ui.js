// isocity-ui.js - het scherm van Stekstad 🏙️ in Stekky (26 dec 2026, Marcel). Het spel zelf is IsoCity van Andrew Milich
// (MIT, https://github.com/amilich/isometric-city), gebouwd in vendor/isocity/ (zie LEESMIJ.txt daar en
// tests/gen/isocity/bouw.mjs). IsoCity is een React-programma met een eigen stijl; daarom draait het in een venster
// (iframe) binnen dit scherm, zodat de stijl van Stekky en die van IsoCity elkaar niet in de weg zitten.
//
// Wat dit bestand doet: het startscherm en de spelregels (spellaag.js), stil zetten bij pauze en als er een laag open is,
// geluid en trillen bij het bouwen, en je record (de meeste inwoners die je ooit had) naar het scorebord. Er is geen
// "gewonnen" of "verloren": je speelt door, en de stad wordt vanzelf bewaard op je telefoon (IndexedDB "stekky-isocity").
// Berichten met het venster: zie tests/gen/isocity/main.tsx.
import { MIJLPALEN, mijlpaal } from './isocity.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Stekstad': 'Stekstad', 'Spelregels': 'Rules', 'Terug': 'Back', 'Even laden…': 'Loading…',
  'Bouw je eigen stad, met wegen, wijken, treinen en vliegtuigen. Je stad wordt vanzelf bewaard.': 'Build your own city, with roads, zones, trains and planes. Your city is saved automatically.',
  'Verder bouwen': 'Keep building', 'Begin je stad': 'Start your city', 'Nieuwe stad': 'New city', '{naam}: {n} inwoners': '{naam}: {n} residents',
  'Meeste inwoners: {n}': 'Most residents: {n}', 'Weet je het zeker?': 'Are you sure?',
  'Je huidige stad verdwijnt. Wil je hem houden? Bewaar hem dan eerst: ••• en dan Instellingen.': 'Your current city will be gone. Want to keep it? Save it first: ••• and then Settings.',
  'Ja, nieuwe stad': 'Yes, new city', 'Hoe heet je stad?': 'What is your city called?', 'Beginnen': 'Start',
  '🎉 {n} inwoners!': '🎉 {n} residents!', 'Het spel wil niet laden. Kijk of je internet hebt en probeer het opnieuw.': 'The game will not load. Check your internet and try again.',
  'Opnieuw proberen': 'Try again',
  'Leg eerst een weg aan. Teken daarnaast wijken: W (wonen), K (winkels) en F (fabrieken). Sleep met je vinger om een heel stuk in één keer te doen.':
    'First build a road. Draw zones next to it: R (residential), C (commercial) and I (industrial). Drag your finger to do a whole area at once.',
  'Gebouwen komen vanzelf, als er een weg, stroom en water is. Zet er dus een energiecentrale en een watertoren bij (••• en dan Stroom en water).':
    'Buildings appear by themselves when there is a road, power and water. So add a power plant and a water tower (••• and then Utilities).',
  'De balkjes W, K en F bovenin laten zien wat je stad nodig heeft. Met politie, brandweer, scholen en parken worden je inwoners blijer.':
    'The bars R, C and I at the top show what your city needs. Police, fire stations, schools and parks make your residents happier.',
  'Je krijgt geld van belasting. Raak je geld kwijt, bouw dan even niets of verhoog de belasting een beetje. Tik bovenin op de naam van je stad voor alle cijfers.':
    'You earn money from taxes. Losing money? Stop building for a while or raise the tax a little. Tap the name of your city at the top for all the numbers.',
  'Schuif en zoom met twee vingers. Met het pijltje schuif je ook met één vinger.': 'Move and zoom with two fingers. With the arrow selected you can also move with one finger.',
  'Je record is het grootste aantal inwoners dat je ooit had.': 'Your best score is the most residents you ever had.',
  'Gebaseerd op IsoCity van Andrew Milich (MIT-licentie).': 'Based on IsoCity by Andrew Milich (MIT licence).',
})

const GELUID = {
  bouw: () => { toon(300, 0.06, { type: 'triangle', luid: 0.05 }); toon(450, 0.08, { type: 'triangle', luid: 0.04, wacht: 0.05 }) },
  weg: () => toon(180, 0.05, { type: 'triangle', luid: 0.05 }),
  sloop: () => ruis(0.16, { soort: 'lowpass', van: 1400, naar: 200, luid: 0.16 }),
  feest: () => [523, 659, 784, 1047].forEach((f, i) => toon(f, 0.16, { type: 'triangle', luid: 0.06, wacht: i * 0.1 })),
}

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud'), titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🏙️ ' + T('Stekstad') // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)
  const taal = window.T && window.T.taal === 'en' ? 'en' : 'nl'
  const getal = n => Number(n || 0).toLocaleString(taal === 'en' ? 'en-GB' : 'nl-NL')

  inhoud.innerHTML = `<style>
    .stk{position:absolute;inset:0;background:#1a0a2e;color:#fff;overflow:hidden;display:flex;flex-direction:column;padding-top:56px;box-sizing:border-box}
    .stk iframe{flex:1;width:100%;border:0;display:block;background:#1a0a2e}
    @media (orientation:landscape) and (max-height:480px){.stk{padding-top:0}.stk-feest{top:70px!important}}
    .stk-feest{position:absolute;left:50%;top:170px;transform:translateX(-50%);background:#8b3fd1;border-radius:16px;padding:12px 18px;font-weight:800;font-size:18px;white-space:nowrap;z-index:4;opacity:0;transition:opacity .3s;pointer-events:none}
    .stk-feest.aan{opacity:1}
    .stk-naam{width:min(300px,80%);min-height:48px;border-radius:14px;border:2px solid #8b3fd1;background:#24103f;color:#fff;font:inherit;font-size:18px;text-align:center;box-sizing:border-box}
  </style><div class="stk"><div class="stk-feest" role="status"></div></div>`
  const doos = inhoud.querySelector('.stk'), feest = doos.querySelector('.stk-feest')
  const venster = document.createElement('iframe')
  venster.title = T('Stekstad')
  doos.prepend(venster)
  const spellaag = maakSpelLaag(doos, { opKnop: ontgrendel })

  let klaar = null, stand = null, hoogste = 0, doorgegeven = record(), menuPauze = false, laatsteGeluid = 0, feestTimer = 0, laadTimer = 0, uit = false
  const zeg = b => { try { venster.contentWindow.postMessage(b, location.origin) } catch (e) { } }
  const stil = () => menuPauze || spellaag.open()
  const zetStil = () => zeg({ stekky: stil() ? 'pauze' : 'verder' })

  // je record: het hoogste aantal inwoners. Naar het scorebord bij een mijlpaal, bij pauze en als je stopt.
  function geefDoor() {
    if (hoogste > doorgegeven && hoogste > 0) { doorgegeven = hoogste; if (solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(hoogste) }
  }

  function begin() { spellaag.sluit(); zetStil(); try { venster.focus() } catch (e) { } }
  function toonStart() {
    if (!klaar) { spellaag.toon('🏙️ ' + T('Stekstad'), T('Even laden…'), [[T('Spelregels'), () => toonRegels(), { licht: true }, 'regels']], { lijst: true, midden: true }); return }
    const s = stand || klaar
    const regels = [T('Bouw je eigen stad, met wegen, wijken, treinen en vliegtuigen. Je stad wordt vanzelf bewaard.')]
    if (record()) regels.push(T('Meeste inwoners: {n}', { n: getal(record()) }))
    const knoppen = klaar.heeft
      ? [['▶ ' + T('Verder bouwen'), begin, { klein: T('{naam}: {n} inwoners', { naam: s.naam, n: getal(s.bevolking) }) }, 'verder'], [T('Nieuwe stad'), zeker, { licht: true }, 'nieuw']]
      : [['▶ ' + T('Begin je stad'), vraagNaam, undefined, 'begin']]
    knoppen.push(['❓ ' + T('Spelregels'), () => toonRegels(), { licht: true }, 'regels'])
    spellaag.toon('🏙️ ' + T('Stekstad'), regels.join('\n\n'), knoppen, { lijst: true, midden: true })
    zetStil()
  }
  const zeker = () => spellaag.toon(T('Weet je het zeker?'), T('Je huidige stad verdwijnt. Wil je hem houden? Bewaar hem dan eerst: ••• en dan Instellingen.'),
    [[T('Ja, nieuwe stad'), vraagNaam, undefined, 'ja'], [T('Terug'), toonStart, { licht: true }, 'terug']], { lijst: true, midden: true })
  function vraagNaam() {
    const veld = document.createElement('input')
    veld.className = 'stk-naam'; veld.maxLength = 24; veld.value = T('Stekstad'); veld.setAttribute('aria-label', T('Hoe heet je stad?'))
    const ga = () => { klaar.heeft = true; stand = null; zeg({ stekky: 'nieuw', naam: veld.value.trim() || T('Stekstad') }); begin() }
    veld.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ga() }
    spellaag.toon(T('Hoe heet je stad?'), '', [['▶ ' + T('Beginnen'), ga, undefined, 'beginnen'], [T('Terug'), toonStart, { licht: true }, 'terug']], { lijst: true, midden: true, extra: veld })
  }
  function toonRegels() {
    const tijdens = !spellaag.open()
    spellaag.toon('❓ ' + T('Spelregels'), [
      T('Leg eerst een weg aan. Teken daarnaast wijken: W (wonen), K (winkels) en F (fabrieken). Sleep met je vinger om een heel stuk in één keer te doen.'),
      T('Gebouwen komen vanzelf, als er een weg, stroom en water is. Zet er dus een energiecentrale en een watertoren bij (••• en dan Stroom en water).'),
      T('De balkjes W, K en F bovenin laten zien wat je stad nodig heeft. Met politie, brandweer, scholen en parken worden je inwoners blijer.'),
      T('Je krijgt geld van belasting. Raak je geld kwijt, bouw dan even niets of verhoog de belasting een beetje. Tik bovenin op de naam van je stad voor alle cijfers.'),
      T('Schuif en zoom met twee vingers. Met het pijltje schuif je ook met één vinger.'),
      T('Je record is het grootste aantal inwoners dat je ooit had.'),
      T('Gebaseerd op IsoCity van Andrew Milich (MIT-licentie).'),
    ].join('\n\n'), [[T('Terug'), () => tijdens ? begin() : toonStart(), undefined, 'terug']], { lijst: true, midden: false })
    zetStil()
  }

  function vier(n) {
    feest.textContent = T('🎉 {n} inwoners!', { n: getal(n) }); feest.classList.add('aan')
    clearTimeout(feestTimer); feestTimer = setTimeout(() => feest.classList.remove('aan'), 2600)
    GELUID.feest(); tril([20, 40, 20, 40, 60])
  }
  function bericht(b) {
    if (b.stad === 'klaar') { clearTimeout(laadTimer); klaar = { heeft: !!b.heeft, naam: b.naam, bevolking: b.bevolking }; hoogste = Math.max(record(), b.bevolking || 0); if (!laagIsRegels()) toonStart() }
    else if (b.stad === 'stand') {
      stand = b
      if (b.bevolking > hoogste) { const m = mijlpaal(hoogste, b.bevolking); hoogste = b.bevolking; if (m) { vier(m); geefDoor() } }
    } else if (b.stad === 'bouw') {
      const nu = performance.now(); if (nu - laatsteGeluid < 70) return   // slepen: niet elk vakje een geluid
      laatsteGeluid = nu
      ;(b.soort === 'bulldoze' ? GELUID.sloop : /^(road|rail|subway|zone_)/.test(b.soort) ? GELUID.weg : GELUID.bouw)(); tril(8)
    }
  }
  const laagIsRegels = () => spellaag.open() && /^❓/.test(spellaag.el.querySelector('h2').textContent)
  const luisteren = new AbortController()
  // alleen berichten van ons eigen venster
  window.addEventListener('message', e => { if (e.source === venster.contentWindow && e.origin === location.origin && e.data && e.data.stad) bericht(e.data) }, { signal: luisteren.signal })

  const pauze = e => { menuPauze = !!(e.detail && e.detail.aan); zetStil(); if (menuPauze) geefDoor() }
  window.addEventListener('fibro-spel-pauze', pauze)
  const verborgen = () => { if (document.hidden) geefDoor() }
  document.addEventListener('visibilitychange', verborgen)

  // opruimen als het spel dichtgaat (het venster bewaart de stad zelf bij het sluiten)
  const kijker = new MutationObserver(() => { if (!doos.isConnected) stop() })
  function stop() {
    if (uit) return
    uit = true; kijker.disconnect(); clearTimeout(feestTimer); clearTimeout(laadTimer); geefDoor()
    luisteren.abort(); window.removeEventListener('fibro-spel-pauze', pauze); document.removeEventListener('visibilitychange', verborgen)
  }
  kijker.observe(inhoud, { childList: true })

  function laad() {
    klaar = null; toonStart()
    venster.src = new URL('vendor/isocity/index.html?v=1', import.meta.url).href + '&taal=' + taal + (window.__stekstadTest ? '&test=1' : '')
    laadTimer = setTimeout(() => { if (!klaar && !uit) spellaag.toon('🏙️ ' + T('Stekstad'), T('Het spel wil niet laden. Kijk of je internet hebt en probeer het opnieuw.'), [[T('Opnieuw proberen'), laad, undefined, 'opnieuw']], { lijst: true, midden: true }) }, 45000)
  }
  laad()
  window.__stekstad = { klaar: () => !!klaar, stand: () => stand, hoogste: () => hoogste, venster, stil, stop, regels: toonRegels, MIJLPALEN }
}
