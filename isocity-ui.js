// isocity-ui.js - het scherm van Citera 🏙️ in Stekky (26 dec 2026, Marcel; het spel heette tot 28 dec 2026 Stekstad). Het spel zelf is IsoCity van Andrew Milich
// (MIT, https://github.com/amilich/isometric-city), gebouwd in vendor/isocity/ (zie LEESMIJ.txt daar en
// tests/gen/isocity/bouw.mjs). IsoCity is een React-programma met een eigen stijl; daarom draait het in een venster
// (iframe) binnen dit scherm, zodat de stijl van Stekky en die van IsoCity elkaar niet in de weg zitten.
//
// Wat dit bestand doet: het startscherm en de spelregels (spellaag.js), stil zetten bij pauze en als er een laag open is,
// geluid en trillen bij het bouwen, en je record (de meeste inwoners die je ooit had) naar het scorebord. Er is geen
// "gewonnen" of "verloren": je speelt door, en de stad wordt vanzelf bewaard op je telefoon (IndexedDB "stekky-isocity").
// Berichten met het venster: zie tests/gen/isocity/main.tsx.
//
// Samen met een vriend (26 dec 2026, vanuit de chat: start({ spelKanaal, benIkSpeler1, vriendNaam }) zonder solo): bij
// elkaar op bezoek of samen bouwen. Alles gaat rechtstreeks van telefoon naar telefoon (spelnet.js), niets blijft op de
// server. De stad is die van de eigenaar en draait op zijn telefoon; de gast ziet een kopie en bouwt via verzoeken (zie
// tests/gen/isocity/bezoek.tsx). De eigenaar moet eerst ja zeggen, en bepaalt met 👷 of de gast mag bouwen.
// Berichten: hallo { stad, n, heeft, rol }, nodig, vraag, ja, nee, niet, vol, stuk { id, i, n, d, vol, nr }, zet { l }, brug { p, s },
// weer { w } (het weer van de eigenaar, zonder zijn plaats), mag { aan }, plak { x, y, e }, briefjes { l }, cadeau, cadeau-al, feest { n }, weg.
import { MIJLPALEN, mijlpaal } from './isocity.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'
import { BEELD, soortVan, schoonWeer } from './stadsweer.js?v=1'
import { TIJDEN, MONUMENTEN, magVerder } from './stadstijd.js?v=1'
import { zetWeerGeluid, donder } from './geomonweer.js?v=1'
import { maakStadsklank } from './stadsklank.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Citera': 'Citera', 'Van steentijd tot nu': 'From Stone Age to today', 'Spelregels': 'Rules', 'Terug': 'Back', 'Even laden…': 'Loading…',
  'Bouw je eigen stad, met wegen, wijken, treinen en vliegtuigen. Je stad wordt vanzelf bewaard.': 'Build your own city, with roads, zones, trains and planes. Your city is saved automatically.',
  'Verder bouwen': 'Keep building', 'Begin je stad': 'Start your city', 'Nieuwe stad': 'New city', '{naam}: {n} inwoners': '{naam}: {n} residents',
  'Meeste inwoners: {n}': 'Most residents: {n}', 'Weet je het zeker?': 'Are you sure?',
  'Je huidige stad verdwijnt. Wil je hem houden? Bewaar hem dan eerst: Mijn stad en dan Instellingen.': 'Your current city will be gone. Want to keep it? Save it first: My city and then Settings.',
  'Ja, nieuwe stad': 'Yes, new city', 'Hoe heet je stad?': 'What is your city called?', 'Beginnen': 'Start',
  '🎉 {n} inwoners!': '🎉 {n} residents!', 'Het spel wil niet laden. Kijk of je internet hebt en probeer het opnieuw.': 'The game will not load. Check your internet and try again.',
  'Opnieuw proberen': 'Try again',
  'Leg eerst een weg aan. Teken daarnaast wijken: W (wonen), K (winkels) en F (fabrieken). Sleep met je vinger om een heel stuk in één keer te doen.':
    'First build a road. Draw zones next to it: R (residential), C (commercial) and I (industrial). Drag your finger to do a whole area at once.',
  'Gebouwen komen vanzelf, als er een weg, stroom en water is. Zet er dus een energiecentrale en een watertoren bij (Bouwen, bij Basis).':
    'Buildings appear by themselves when there is a road, power and water. So add a power plant and a water tower (Build, under Basics).',
  'De balkjes W, K en F bovenin laten zien wat je stad nodig heeft. Met politie, brandweer, scholen en parken worden je inwoners blijer.':
    'The bars R, C and I at the top show what your city needs. Police, fire stations, schools and parks make your residents happier.',
  'Je krijgt geld van belasting. Raak je geld kwijt, bouw dan even niets of verhoog de belasting een beetje. Tik bovenin op de naam van je stad voor alle cijfers.':
    'You earn money from taxes. Losing money? Stop building for a while or raise the tax a little. Tap the name of your city at the top for all the numbers.',
  'Schuif en zoom met twee vingers. Bij Kijken schuif je ook met één vinger.': 'Move and zoom with two fingers. With Look selected you can also move with one finger.',
  'Op de computer: sleep om te bouwen, schuif met W, A, S en D of de pijltjes en zoom met het muiswiel. Toetsen: 1 tot 7 voor de groepen, Q kijken, E bouwen, R weg, X slopen, P pauze.': 'On a computer: drag to build, move with W, A, S and D or the arrow keys and zoom with the mouse wheel. Keys: 1 to 7 for the groups, Q look, E build, R road, X demolish, P pause.',
  'Uitleg': 'Guide', 'Uitleg verbergen': 'Hide the guide', 'Verder met de uitleg': 'Continue the guide', 'Uitleg opnieuw doen': 'Do the guide again', 'Je was bij stap {n} van {m}.': 'You were at step {n} of {m}.', 'Verder waar ik was': 'Continue where I was', 'Opnieuw beginnen': 'Start over',
  'Nieuw in Citera? De uitleg in stappen helpt je op weg. Je kunt hem wegklikken, en hij staat altijd in het ☰-menu.': 'New to Citera? The step-by-step guide helps you get started. You can close it, and it is always in the ☰ menu.',
  'Je record is het grootste aantal inwoners dat je ooit had.': 'Your best score is the most residents you ever had.',
  'Samen met {naam}': 'Together with {naam}', 'Wachten op {naam}…': 'Waiting for {naam}…', 'Samen bouwen in mijn stad': 'Build together in my city', 'Op bezoek bij {naam}': 'Visit {naam}',
  'Alleen verder bouwen': 'Keep building alone', '{naam} is er!': '{naam} is here!', '{naam} heeft nog geen stad. Nodig {naam} uit in die van jou.': '{naam} has no city yet. Invite {naam} to yours.',
  'Jullie bezoeken elkaars stad of bouwen samen in één stad.': 'Visit each other\'s city or build together in one city.', 'Begin eerst je eigen stad, of ga op bezoek.': 'Start your own city first, or go for a visit.',
  '{naam} vraagt je mee te bouwen in {stad}.': '{naam} asks you to help build in {stad}.', '{naam} wil bij je stad op bezoek. Alleen kijken, tenzij jij 👷 aanzet.': '{naam} wants to visit your city. Looking only, unless you turn on 👷.',
  'Ja, leuk!': 'Yes, fun!', 'Nu niet': 'Not now', 'Wachten op antwoord van {naam}…': 'Waiting for {naam} to answer…', 'Annuleren': 'Cancel', '{naam} kan nu niet.': '{naam} can\'t right now.',
  'Op weg naar {stad}…': 'On the way to {stad}…', '👀 Bij {naam}': '👀 At {naam}\'s', '🏗️ Samen met {naam}': '🏗️ With {naam}', '{naam} is op bezoek!': '{naam} is visiting!', '{naam} is weer weg.': '{naam} has left.', 'De verbinding met {naam} is weg.': 'Lost the connection to {naam}.',
  'Je mag meebouwen!': 'You may build too!', 'Je mag nu alleen kijken.': 'You can only look now.', '{naam} mag meebouwen': '{naam} may build', '{naam} kijkt alleen': '{naam} can only look', 'Mag {naam} meebouwen?': 'May {naam} build?',
  'Briefje plakken': 'Leave a note', 'Kies een plaatje en tik dan op een plek in de stad.': 'Pick a picture and then tap a spot in the city.', 'Tik op een plek in de stad': 'Tap a spot in the city', '{naam} plakte een briefje: {e}': '{naam} left a note: {e}',
  'Cadeautje geven': 'Give a present', '🎁 {naam} geeft je stad $2.500!': '🎁 {naam} gives your city $2,500!', '🎁 Cadeautje gegeven: $2.500 voor de stad van {naam}': '🎁 Present given: $2,500 for {naam}\'s city', 'Je gaf vandaag al een cadeautje. Morgen weer!': 'You already gave a present today. Again tomorrow!',
  'Terug naar mijn stad': 'Back to my city', 'Stoppen met samen spelen': 'Stop playing together',
  'Samen met een vriend (vanuit de chat): ga op bezoek in elkaars stad, plak briefjes en geef elke dag een cadeautje. Of bouw samen: de eigenaar bepaalt met 👷 of de ander mag bouwen. Slopen kan alleen de eigenaar.':
    'With a friend (from the chat): visit each other\'s city, leave notes and give a present every day. Or build together: the owner decides with 👷 whether the other may build. Only the owner can bulldoze.',
  'In welke tijd begin je?': 'In which age do you start?', 'Je stad groeit door de tijd, tot een moderne stad.': 'Your city grows through time, up to a modern city.',
  'Middeleeuwen': 'Middle Ages', 'De tijd van stoom': 'The age of steam', 'Modern': 'Modern',
  'Steentijd': 'Stone Age', 'Hutten, een kampvuur en een hunebed. De langste weg, met de meeste monumenten.': 'Huts, a campfire and a dolmen. The longest road, with the most monuments.',
  'Kastelen, een kathedraal en paard en wagen.': 'Castles, a cathedral and horse carts.',
  'Fabrieken van baksteen, stoomtreinen en koetsen.': 'Brick factories, steam trains and carriages.', 'Auto\'s, vliegtuigen en wolkenkrabbers. Meteen alles.': 'Cars, planes and skyscrapers. Everything right away.',
  'Je stad heeft {n} inwoners. Bij {m} inwoners mag je naar: {t}.': 'Your city has {n} residents. At {m} residents you may move on to: {t}.', 'Je stad is klaar voor een nieuw tijdperk: {t}!': 'Your city is ready for a new age: {t}!',
  'De gebouwen veranderen dan één voor één, en je krijgt er nieuwe gebouwen bij. Teruggaan kan niet.': 'The buildings then change one by one, and you get new buildings. You cannot go back.',
  'Wil je een oud gebouw houden? Tik bij Kijken op het gebouw en kies: Bewaar als monument. Dat mag bij {n} gebouwen per tijdperk, en je inwoners worden er blijer van.': 'Want to keep an old building? With Look, tap the building and choose: Keep as a monument. You can do that for {n} buildings per age, and it makes your residents happier.',
  'Naar de volgende tijd': 'To the next age', 'Nog even wachten': 'Wait a little',
  'Je kiest zelf in welke tijd je stad begint: de steentijd, de middeleeuwen, de tijd van stoom of modern. Heb je genoeg inwoners, dan mag je naar de volgende tijd. Mooie oude gebouwen kun je bewaren als monument.':
    'You choose the age your city starts in: the Stone Age, the Middle Ages, the age of steam or modern. With enough residents you may move on to the next age. You can keep beautiful old buildings as monuments.',
  'Je stad maakt eten, bouwstenen, spullen en techniek. Tik op 📦 om te handelen: koop een voertuig en stuur het naar een buurstad. Een haven, station of vliegveld geeft meer mogelijkheden. Grote gebouwen, zoals een stadion, kosten ook spullen.':
    'Your city makes food, bricks, goods and technology. Tap 📦 to trade: buy a vehicle and send it to a neighbouring city. A harbour, station or airport gives you more options. Big buildings, such as a stadium, also cost goods.',
  'Het weer': 'The weather', 'Zon': 'Sun', 'Bewolkt': 'Cloudy', 'Regen': 'Rain', 'Sneeuw': 'Snow', 'Mist': 'Fog', 'Onweer': 'Thunder', 'Storm': 'Storm', 'Hitte': 'Heat',
  'Je inwoners zijn blijer. Met parken nog meer.': 'Your residents are happier. Even more with parks.', 'Gewoon weer: er verandert niets.': 'Ordinary weather: nothing changes.',
  'Minder kans op brand, maar bouwen gaat iets langzamer.': 'Less chance of fire, but building is a little slower.', 'Je inwoners zijn blijer, maar bouwen gaat langzamer.': 'Your residents are happier, but building is slower.',
  'Vliegtuigen blijven aan de grond.': 'Planes stay on the ground.', 'Heel soms slaat de bliksem in. Zet een brandweerkazerne in de buurt van je huizen.': 'Very rarely lightning strikes. Put a fire station near your houses.',
  'Bouwen gaat een stuk langzamer.': 'Building is a lot slower.', 'Je verdient meer, maar er is meer kans op brand.': 'You earn more, but there is more chance of fire.',
  'Dit is het echte weer van nu bij {naam}. Bron: KNMI.': 'This is the real weather right now at {naam}. Source: KNMI.', 'Dit is het echte weer in de stad van {naam}. Bron: KNMI.': 'This is the real weather in {naam}\'s city. Source: KNMI.',
  'Dit is het weer van het spel. Op gewone snelheid krijgt je stad weer het echte weer van {naam}.': 'This is the weather of the game. At normal speed your city gets the real weather of {naam} again.',
  'Dit is het weer van het spel.': 'This is the weather of the game.', 'Kies een plaats in de buurt, dan krijgt je stad het echte weer.': 'Pick a place nearby and your city gets the real weather.',
  'Het echte weer is nu niet op te halen.': 'The real weather is not available right now.', 'Kies je plaats': 'Pick your place', 'Andere plaats': 'Another place',
  'Welk weerstation is bij jou in de buurt? Alleen jij ziet welke plaats je kiest.': 'Which weather station is near you? Only you can see which place you pick.', 'Dit weer': 'Use this weather',
  'Muziek en geluid': 'Music and sound', 'Muziek: aan': 'Music: on', 'Muziek: uit': 'Music: off', 'Stadsgeluiden: aan': 'City sounds: on', 'Stadsgeluiden: uit': 'City sounds: off',
  'Elk tijdperk heeft zijn eigen muziek. En elke stad klinkt anders: je hoort wat er in beeld is.': 'Every age has its own music. And every city sounds different: you hear what is on the screen.',
  'Elk tijdperk heeft zijn eigen muziek, en je hoort wat er in je stad te zien is: water, verkeer, vogels of een smid. Met 🎵 zet je de muziek en de geluiden los van elkaar aan of uit.':
    'Every age has its own music, and you hear what you see in your city: water, traffic, birds or a blacksmith. With 🎵 you turn the music and the sounds on or off separately.',
  'Weer uitzetten': 'Turn weather off', 'Weer aanzetten': 'Turn weather on', '⛈️ De bliksem slaat in!': '⛈️ Lightning strikes!', 'Terug naar de stad': 'Back to the city',
  'Het weer doet mee. Op gewone snelheid is het in je stad hetzelfde weer als buiten (KNMI). Spoel je door, dan maakt het spel zelf weer. Tik linksboven op het weer om te zien wat het doet.':
    'The weather matters. At normal speed your city has the same weather as outside (KNMI). When you fast forward, the game makes its own weather. Tap the weather at the top left to see what it does.',
  'Gebaseerd op IsoCity van Andrew Milich (MIT-licentie).': 'Based on IsoCity by Andrew Milich (MIT licence).',
})

const GELUID = {
  bouw: () => { toon(300, 0.06, { type: 'triangle', luid: 0.05 }); toon(450, 0.08, { type: 'triangle', luid: 0.04, wacht: 0.05 }) },
  weg: () => toon(180, 0.05, { type: 'triangle', luid: 0.05 }),
  sloop: () => ruis(0.16, { soort: 'lowpass', van: 1400, naar: 200, luid: 0.16 }),
  feest: () => [523, 659, 784, 1047].forEach((f, i) => toon(f, 0.16, { type: 'triangle', luid: 0.06, wacht: i * 0.1 })),
}

const BRIEFJES = ['❤️', '👍', '😂', '😮', '🌳', '🚒', '🏠', '🎉']   // dezelfde als in tests/gen/isocity/bezoek.tsx
const WEER = {
  zon: ['Zon', 'Je inwoners zijn blijer. Met parken nog meer.'], bewolkt: ['Bewolkt', 'Gewoon weer: er verandert niets.'], regen: ['Regen', 'Minder kans op brand, maar bouwen gaat iets langzamer.'],
  sneeuw: ['Sneeuw', 'Je inwoners zijn blijer, maar bouwen gaat langzamer.'], mist: ['Mist', 'Vliegtuigen blijven aan de grond.'], onweer: ['Onweer', 'Heel soms slaat de bliksem in. Zet een brandweerkazerne in de buurt van je huizen.'],
  storm: ['Storm', 'Bouwen gaat een stuk langzamer.'], hitte: ['Hitte', 'Je verdient meer, maar er is meer kans op brand.'],
}
const vandaag = () => new Date().toLocaleDateString('sv-SE')

export function start({ solo, spelKanaal, benIkSpeler1, vriendNaam } = {}) {
  const inhoud = document.getElementById('spelInhoud'), titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🏙️ ' + T('Citera') // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)
  const taal = window.T && window.T.taal === 'en' ? 'en' : 'nl'
  const getal = n => Number(n || 0).toLocaleString(taal === 'en' ? 'en-GB' : 'nl-NL')

  inhoud.innerHTML = `<style>
    .stk{position:absolute;inset:0;background:#1a0a2e;color:#fff;overflow:hidden;display:flex;flex-direction:column;box-sizing:border-box}
    .stk iframe{flex:1;width:100%;border:0;display:block;background:#1a0a2e}
    @media (orientation:landscape) and (max-height:480px){.stk-feest{top:70px!important}}
    .stk-feest{position:absolute;left:50%;top:114px;transform:translateX(-50%);background:#8b3fd1;border-radius:16px;padding:12px 18px;font-weight:800;font-size:18px;white-space:nowrap;z-index:4;opacity:0;transition:opacity .3s;pointer-events:none}
    .stk-feest.aan{opacity:1}
    .stk-balk{position:absolute;left:8px;top:6px;right:62px;height:46px;display:none;align-items:center;gap:6px;z-index:3}
    .stk-balk.aan{display:flex}
    .stk-balk b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}
    .stk-balk button{border:0;border-radius:12px;background:#3a1d66;color:#fff;font-size:20px;width:44px;height:44px;flex:none;padding:0}
    .stk-balk button.vol{background:#8b3fd1}
    .stk.samen{padding-top:56px!important}
    .stk-keus{display:grid;grid-template-columns:repeat(4,56px);gap:8px;justify-content:center}
    .stk-keus button{width:56px;height:56px;border:0;border-radius:14px;background:#3a1d66;font-size:28px}
    .stk-naam{width:min(300px,80%);min-height:48px;border-radius:14px;border:2px solid #8b3fd1;background:#24103f;color:#fff;font:inherit;font-size:18px;text-align:center;box-sizing:border-box}
  </style><div class="stk"><div class="stk-balk"><b></b></div><div class="stk-feest" role="status"></div></div>`
  const doos = inhoud.querySelector('.stk'), feest = doos.querySelector('.stk-feest')
  const venster = document.createElement('iframe')
  venster.title = T('Citera')
  doos.prepend(venster)
  const spellaag = maakSpelLaag(doos, { opKnop: ontgrendel })
  spellaag.logo('🏙️ ' + T('Citera'), new URL('./vendor/isocity/logo.webp?v=1', import.meta.url).href)   // van Marcel, 28 dec 2026

  let klaar = null, stand = null, hoogste = 0, doorgegeven = record(), menuPauze = false, laatsteGeluid = 0, feestTimer = 0, laadTimer = 0, uit = false
  const zeg = b => { try { venster.contentWindow.postMessage(b, location.origin) } catch (e) { } }
  const stil = () => menuPauze || (spellaag.open() && !rol)   // samen blijft de stad lopen als je een laag open hebt
  const samen = !!spelKanaal && !solo, vriend = String(vriendNaam || T('je vriend')).slice(0, 30)
  const balk = doos.querySelector('.stk-balk')
  let net = null, rol = null, mag = false, ander = null, laatstGezien = 0, wacht = null, halloKlok = 0, rij = [], rijKlok = 0, stukken = null, pakId = 0, cadeauVan = ''
  const zetStil = () => zeg({ stekky: stil() ? 'pauze' : 'verder' })

  // je record: het hoogste aantal inwoners. Naar het scorebord bij een mijlpaal, bij pauze en als je stopt.
  function geefDoor() {
    if (hoogste > doorgegeven && hoogste > 0) { doorgegeven = hoogste; if (solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(hoogste) }
  }

  // ——— muziek en stadsgeluiden (stadsklank.js) ———
  const KLANKKEUS = 'fibro_isocity_klank', klank = maakStadsklank()
  let klankKeus = { muziek: true, geluid: true }, begonnen = false, klankLaag = false
  try { klankKeus = { muziek: localStorage.getItem('fibro_titelmuziek') !== 'uit', geluid: true, ...JSON.parse(localStorage.getItem(KLANKKEUS) || '{}') } } catch (e) { }
  const zetKlank = () => klank.zet({ muziek: !!klankKeus.muziek, geluid: !!klankKeus.geluid, aan: begonnen && !menuPauze && !document.hidden && (!spellaag.open() || klankLaag) })
  const stuurKlank = () => zeg({ stekky: 'klank', aan: !!(klankKeus.muziek || klankKeus.geluid) })
  function toonKlank() {
    const knop = (wat, tekst) => [tekst, () => {
      klankKeus = { ...klankKeus, [wat]: !klankKeus[wat] }
      try { localStorage.setItem(KLANKKEUS, JSON.stringify(klankKeus)) } catch (e) { }
      stuurKlank(); toonKlank()
    }, { licht: !klankKeus[wat] }, 'klank-' + wat]
    spellaag.toon('🎵 ' + T('Muziek en geluid'), T('Elk tijdperk heeft zijn eigen muziek. En elke stad klinkt anders: je hoort wat er in beeld is.'),
      [knop('muziek', '🎵 ' + T(klankKeus.muziek ? 'Muziek: aan' : 'Muziek: uit')), knop('geluid', '🐦 ' + T(klankKeus.geluid ? 'Stadsgeluiden: aan' : 'Stadsgeluiden: uit')), [T('Terug naar de stad'), begin, undefined, 'terug']], { lijst: true, midden: true })
    klankLaag = true; zetStil(); zetKlank(); weerGeluid()
  }

  function begin() { spellaag.sluit(); wacht = null; klankLaag = false; if (!begonnen) { begonnen = true; try { window.dispatchEvent(new CustomEvent('fibro-spel-begint')) } catch (e) { } } zetStil(); zetKlank(); try { venster.focus() } catch (e) { } }
  function toonStart() {
    wacht = null
    if (samen && klaar) return toonSamen()
    if (!klaar) { spellaag.toon('🏙️ ' + T('Citera'), T('Even laden…'), [[T('Spelregels'), () => toonRegels(), { licht: true }, 'regels']], { lijst: true, midden: true }); return }
    const s = stand || klaar
    const regels = [T('Van steentijd tot nu'), T('Bouw je eigen stad, met wegen, wijken, treinen en vliegtuigen. Je stad wordt vanzelf bewaard.')]
    if (record()) regels.push(T('Meeste inwoners: {n}', { n: getal(record()) }))
    const knoppen = klaar.heeft
      ? [['▶ ' + T('Verder bouwen'), begin, { klein: T('{naam}: {n} inwoners', { naam: s.naam, n: getal(s.bevolking) }) }, 'verder'], [T('Nieuwe stad'), zeker, { licht: true }, 'nieuw']]
      : [['▶ ' + T('Begin je stad'), kiesTijd, undefined, 'begin']]
    knoppen.push(['❓ ' + T('Spelregels'), () => toonRegels(), { licht: true }, 'regels'])
    spellaag.toon('🏙️ ' + T('Citera'), regels.join('\n\n'), knoppen, { lijst: true, midden: true })
    zetStil()
  }
  const zeker = () => spellaag.toon(T('Weet je het zeker?'), T('Je huidige stad verdwijnt. Wil je hem houden? Bewaar hem dan eerst: Mijn stad en dan Instellingen.'),
    [[T('Ja, nieuwe stad'), kiesTijd, undefined, 'ja'], [T('Terug'), toonStart, { licht: true }, 'terug']], { lijst: true, midden: true })
  const TIJDTEKST = { o: 'Hutten, een kampvuur en een hunebed. De langste weg, met de meeste monumenten.', m: 'Kastelen, een kathedraal en paard en wagen.', s: 'Fabrieken van baksteen, stoomtreinen en koetsen.', n: 'Auto\'s, vliegtuigen en wolkenkrabbers. Meteen alles.' }
  function kiesTijd() {
    const knoppen = Object.keys(TIJDEN).map(t => [TIJDEN[t].teken + ' ' + T(TIJDEN[t].naam), () => vraagNaam(t), { klein: T(TIJDTEKST[t]) }, 'tijd-' + t])
    spellaag.toon(T('In welke tijd begin je?'), T('Je stad groeit door de tijd, tot een moderne stad.'), [...knoppen, [T('Terug'), toonStart, { licht: true }, 'terug']], { lijst: true, midden: true })
  }
  // het knopje met het tijdperk (tijd.tsx): hoe ver ben je, en mag je naar de volgende tijd?
  function toonTijd(b) {
    const nu = TIJDEN[b.tijd]; if (!nu || !nu.volgende) return
    const na = TIJDEN[nu.volgende], t = na.teken + ' ' + T(na.naam), regels = []
    const mag = magVerder({ nu: b.tijd }, b.inwoners)
    regels.push(mag ? T('Je stad is klaar voor een nieuw tijdperk: {t}!', { t }) : T('Je stad heeft {n} inwoners. Bij {m} inwoners mag je naar: {t}.', { n: getal(b.inwoners), m: getal(nu.vanaf), t }))
    if (mag) regels.push(T('De gebouwen veranderen dan één voor één, en je krijgt er nieuwe gebouwen bij. Teruggaan kan niet.'))
    regels.push(T('Wil je een oud gebouw houden? Tik bij Kijken op het gebouw en kies: Bewaar als monument. Dat mag bij {n} gebouwen per tijdperk, en je inwoners worden er blijer van.', { n: MONUMENTEN }))
    const terug = [mag ? T('Nog even wachten') : T('Terug naar de stad'), begin, mag ? { licht: true } : undefined, 'terug']
    spellaag.toon(nu.teken + ' ' + T(nu.naam), regels.join('\n\n'), mag ? [['➜ ' + T('Naar de volgende tijd'), () => { zeg({ stekky: 'tijd-verder' }); begin() }, undefined, 'verder'], terug] : [terug], { lijst: true, midden: true })
    zetStil()
  }
  let tijdNu = null
  function vraagNaam(tijd) {
    const veld = document.createElement('input')
    veld.className = 'stk-naam'; veld.maxLength = 24; veld.value = T('Citera'); veld.setAttribute('aria-label', T('Hoe heet je stad?'))
    const ga = () => { klaar.heeft = true; stand = null; zeg({ stekky: 'nieuw', naam: veld.value.trim() || T('Citera'), tijd }); begin() }
    veld.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ga() }
    spellaag.toon(T('Hoe heet je stad?'), '', [['▶ ' + T('Beginnen'), ga, undefined, 'beginnen'], [T('Terug'), kiesTijd, { licht: true }, 'terug']], { lijst: true, midden: true, extra: veld })
  }
  function toonRegels() {
    const tijdens = !spellaag.open()
    spellaag.toon('❓ ' + T('Spelregels'), [
      T('Nieuw in Citera? De uitleg in stappen helpt je op weg. Je kunt hem wegklikken, en hij staat altijd in het ☰-menu.'),
      T('Leg eerst een weg aan. Teken daarnaast wijken: W (wonen), K (winkels) en F (fabrieken). Sleep met je vinger om een heel stuk in één keer te doen.'),
      T('Gebouwen komen vanzelf, als er een weg, stroom en water is. Zet er dus een energiecentrale en een watertoren bij (Bouwen, bij Basis).'),
      T('De balkjes W, K en F bovenin laten zien wat je stad nodig heeft. Met politie, brandweer, scholen en parken worden je inwoners blijer.'),
      T('Je krijgt geld van belasting. Raak je geld kwijt, bouw dan even niets of verhoog de belasting een beetje. Tik bovenin op de naam van je stad voor alle cijfers.'),
      T('Schuif en zoom met twee vingers. Bij Kijken schuif je ook met één vinger.'),
      T('Op de computer: sleep om te bouwen, schuif met W, A, S en D of de pijltjes en zoom met het muiswiel. Toetsen: 1 tot 7 voor de groepen, Q kijken, E bouwen, R weg, X slopen, P pauze.'),
      T('Je kiest zelf in welke tijd je stad begint: de steentijd, de middeleeuwen, de tijd van stoom of modern. Heb je genoeg inwoners, dan mag je naar de volgende tijd. Mooie oude gebouwen kun je bewaren als monument.'),
      T('Je stad maakt eten, bouwstenen, spullen en techniek. Tik op 📦 om te handelen: koop een voertuig en stuur het naar een buurstad. Een haven, station of vliegveld geeft meer mogelijkheden. Grote gebouwen, zoals een stadion, kosten ook spullen.'),
      T('Het weer doet mee. Op gewone snelheid is het in je stad hetzelfde weer als buiten (KNMI). Spoel je door, dan maakt het spel zelf weer. Tik linksboven op het weer om te zien wat het doet.'),
      T('Elk tijdperk heeft zijn eigen muziek, en je hoort wat er in je stad te zien is: water, verkeer, vogels of een smid. Met 🎵 zet je de muziek en de geluiden los van elkaar aan of uit.'),
      T('Samen met een vriend (vanuit de chat): ga op bezoek in elkaars stad, plak briefjes en geef elke dag een cadeautje. Of bouw samen: de eigenaar bepaalt met 👷 of de ander mag bouwen. Slopen kan alleen de eigenaar.'),
      T('Je record is het grootste aantal inwoners dat je ooit had.'),
      T('Gebaseerd op IsoCity van Andrew Milich (MIT-licentie).'),
    ].join('\n\n'), [[T('Terug'), () => tijdens ? begin() : toonStart(), undefined, 'terug']], { lijst: true, midden: false })
    zetStil()
  }

  // ——— de uitleg in stappen (stadsuitleg.js, uitleg.tsx): een knop in het ☰-menu ———
  let uitleg = { staat: 'nieuw', open: false, stap: 0, van: 0 }
  const zegUitleg = doe => { zeg({ stekky: 'uitleg', doe }); begin() }
  const uitlegKnop = {
    icoon: '🎓',
    tekst: () => !begonnen || rol === 'gast' || spellaag.open() ? '' : T(uitleg.open ? 'Uitleg verbergen' : uitleg.staat === 'bezig' ? 'Verder met de uitleg' : uitleg.staat === 'klaar' ? 'Uitleg opnieuw doen' : 'Uitleg'),
    doe() {
      if (uitleg.open) return zegUitleg('dicht')
      if (uitleg.staat !== 'bezig' || uitleg.stap < 2) return zegUitleg('opnieuw')
      spellaag.toon('🎓 ' + T('Uitleg'), T('Je was bij stap {n} van {m}.', { n: uitleg.stap, m: uitleg.van }), [
        ['▶ ' + T('Verder waar ik was'), () => zegUitleg('verder'), undefined, 'uitleg-verder'], ['↻ ' + T('Opnieuw beginnen'), () => zegUitleg('opnieuw'), { licht: true }, 'uitleg-opnieuw'], [T('Terug naar de stad'), begin, { licht: true }, 'terug']], { lijst: true, midden: true })
      zetStil()
    },
  }
  window.fibroSpelItem = uitlegKnop

  function meld(tekst, ms = 2600) {
    feest.textContent = tekst; feest.classList.add('aan')
    clearTimeout(feestTimer); feestTimer = setTimeout(() => feest.classList.remove('aan'), ms)
  }
  function vier(n) {
    meld(T('🎉 {n} inwoners!', { n: getal(n) }))
    if (rol === 'eigenaar') stuur({ t: 'feest', n })
    GELUID.feest(); tril([20, 40, 20, 40, 60])
  }
  function bericht(b) {
    if (b.stad === 'klank') { if (klankLaag) return   // in het geluidsmenu staat de stad stil; je blijft horen wat je hoorde
      klank.meting(b.m); if (b.m) klank.tijdperk(b.m.tijd); return }
    if (b.stad === 'uitleg') { uitleg = b; return }
    if (b.stad === 'klank-tik') { toonKlank(); return }
    if (b.stad === 'klaar') stuurKlank()
    if (weerBericht(b)) return
    if (b.stad === 'handel') { if (b.tekst) meld(String(b.tekst || '').slice(0, 60), 3500); if (b.feest) { GELUID.feest(); tril([20, 40, 20]) } else GELUID.weg(); return }
    if (b.stad === 'tijd-tik') { if (rol !== 'gast') toonTijd(b); return }
    if (b.stad === 'tijd') {   // een nieuw tijdperk: feest (niet bij het openen of een nieuwe stad)
      const was = tijdNu; tijdNu = b.nu
      if (was && TIJDEN[was] && TIJDEN[was].volgende === b.nu && !spellaag.open()) { meld(TIJDEN[b.nu].teken + ' ' + T(TIJDEN[b.nu].naam) + '!', 4000); GELUID.feest(); tril([20, 40, 20, 40, 60]) }
      return
    }
    if (rol && berichtSamen(b)) return
    if (b.stad === 'plak') { zeg({ stekky: 'plak', x: b.x, y: b.y, e: b.e, van: T('Jij') }); return }
    if (b.stad === 'briefje-weg') { zeg({ stekky: 'briefje-weg', i: b.i }); return }
    if (b.stad === 'klaar') { stuurWeer(); clearTimeout(laadTimer); klaar = { heeft: !!b.heeft, naam: b.naam, bevolking: b.bevolking }; hoogste = Math.max(record(), b.bevolking || 0); if (!laagIsRegels()) toonStart() }
    else if (b.stad === 'stand') {
      stand = b
      if (b.bevolking > hoogste) { const m = mijlpaal(hoogste, b.bevolking); hoogste = b.bevolking; if (m) { vier(m); geefDoor() } }
    } else if (b.stad === 'bouw') {
      const nu = performance.now(); if (nu - laatsteGeluid < 70) return   // slepen: niet elk vakje een geluid
      laatsteGeluid = nu
      ;(b.soort === 'bulldoze' ? GELUID.sloop : /^(road|rail|subway|zone_)/.test(b.soort) ? GELUID.weg : GELUID.bouw)(); tril(8)
    }
  }

  // ——— het weer (stadsweer.js; het beeld en de regels zitten in het venster: weer.tsx) ———
  // Je kiest een weerstation; dat blijft op dit toestel. Zonder keuze: de plaats van je weer-widget (weerwidget.js).
  const WEERKEUS = 'fibro_isocity_weer'
  let weerNu = null, echtWeer = null, plaats = null, stations = null, weerKlok = 0, geluidKlok = 0
  const leesWeer = () => { try { return JSON.parse(localStorage.getItem(WEERKEUS) || 'null') || {} } catch (e) { return {} } }
  const zetKeus = k => { try { localStorage.setItem(WEERKEUS, JSON.stringify({ ...leesWeer(), ...k })) } catch (e) { } }
  const stuurWeer = () => { if (rol !== 'gast') zeg({ stekky: 'weer', aan: !leesWeer().uit, echt: echtWeer, kies: !!stations && !plaats }) }
  async function widgetPlaats() {
    try {
      const { supabase } = await import('./supabase.js?v=95'), { data } = await supabase.auth.getSession()
      return JSON.parse(localStorage.getItem('fibro_weer_' + data.session.user.id) || 'null')
    } catch (e) { return null }
  }
  async function haalEchtWeer() {
    if (uit) return
    try {
      const { stationLijst, sfeerWeer } = await import('./geomonsfeer.js?v=1')
      stations = await stationLijst()
      plaats = leesWeer().station ? leesWeer() : await widgetPlaats()
      const st = plaats && stations && stations.find(s => s.id === plaats.station)
      echtWeer = st ? { soort: soortVan({ ...sfeerWeer(st), t: st.t }), t: st.t == null ? null : Math.round(st.t) } : null
    } catch (e) { echtWeer = null }
    if (!uit) stuurWeer()
  }
  function weerBericht(b) {
    if (b.stad === 'weer') {
      weerNu = schoonWeer(b); weerGeluid()
      if (rol === 'eigenaar') stuur({ t: 'weer', w: weerNu })
    } else if (b.stad === 'weer-tik') toonWeer()
    else if (b.stad === 'donder') { if (!stil() && klankKeus.geluid) donder() }
    else if (b.stad === 'inslag') { meld(T('⛈️ De bliksem slaat in!')); if (klankKeus.geluid) donder(); tril([40, 60, 80]) }
    else return false
    return true
  }
  function weerGeluid() {
    zetKlank()
    const s = weerNu && !stil() && klankKeus.geluid ? weerNu.soort : null
    zetWeerGeluid(s === 'regen' || s === 'onweer' ? 'regen' : s === 'storm' || s === 'sneeuw' || s === 'mist' ? 'wind' : null, s === 'onweer' ? 1.5 : 1)
  }
  function toonWeer() {
    const w = weerNu, gast = rol === 'gast', regels = []
    if (w) {
      regels.push(T(WEER[w.soort][1]))
      if (w.echt) regels.push(gast ? T('Dit is het echte weer in de stad van {naam}. Bron: KNMI.', { naam: vriend }) : T('Dit is het echte weer van nu bij {naam}. Bron: KNMI.', { naam: plaats.naam }))
      else if (gast) regels.push(T('Dit is het weer van het spel.'))
      else if (echtWeer) regels.push(T('Dit is het weer van het spel. Op gewone snelheid krijgt je stad weer het echte weer van {naam}.', { naam: plaats.naam }))
      else regels.push(T('Dit is het weer van het spel.') + ' ' + (stations ? T('Kies een plaats in de buurt, dan krijgt je stad het echte weer.') : T('Het echte weer is nu niet op te halen.')))
    }
    const knoppen = [[T('Terug naar de stad'), begin, undefined, 'terug']]
    if (!gast && w && stations) knoppen.push(['📍 ' + (plaats ? T('Andere plaats') : T('Kies je plaats')), kiesPlaats, { licht: true }, 'plaats'])
    if (!gast) knoppen.push([T(w ? 'Weer uitzetten' : 'Weer aanzetten'), () => { zetKeus({ uit: !!w }); stuurWeer(); begin() }, { licht: true }, 'weeruit'])
    spellaag.toon(w ? BEELD[w.soort] + ' ' + T(WEER[w.soort][0]) + (w.t == null ? '' : ' ' + w.t + '°') : T('Het weer'), regels.join('\n\n'), knoppen, { lijst: true, midden: true })
    zetStil()
  }
  function kiesPlaats() {
    const lijst = document.createElement('select')
    lijst.className = 'stk-naam'; lijst.setAttribute('aria-label', T('Kies je plaats'))
    for (const s of [...stations].filter(s => s.naam).sort((a, b) => a.naam.localeCompare(b.naam, 'nl'))) lijst.add(new Option(s.naam, s.id, false, !!plaats && plaats.station === s.id))
    const ga = () => { const o = lijst.selectedOptions[0]; if (o) zetKeus({ station: o.value, naam: o.text }); haalEchtWeer(); begin() }
    spellaag.toon('📍 ' + T('Kies je plaats'), T('Welk weerstation is bij jou in de buurt? Alleen jij ziet welke plaats je kiest.'),
      [[T('Dit weer'), ga, undefined, 'ditweer'], [T('Terug'), toonWeer, { licht: true }, 'terug']], { lijst: true, midden: true, extra: lijst })
  }

  // ——— samen: op bezoek en samen bouwen ———
  const stuur = m => { if (net) net.stuurZeker(m) }
  // de stad gaat in stukjes (spelnet stuurt hooguit 16000 tekens per bericht); via de reserve (Supabase) langzamer
  function stuurPak(b) {
    const id = ++pakId, maat = 12000, n = Math.max(1, Math.ceil(b.data.length / maat))
    if (b.vol) rij = []
    for (let i = 0; i < n; i++) rij.push({ t: 'stuk', id, i, n, vol: b.vol ? 1 : 0, nr: b.nr, d: b.data.slice(i * maat, (i + 1) * maat) })
    pomp()
  }
  function pomp() {
    clearTimeout(rijKlok); if (!rij.length || uit || !net) return
    const direct = net.rechtstreeks()
    for (const m of rij.splice(0, direct ? 6 : 1)) stuur(m)
    if (rij.length) rijKlok = setTimeout(pomp, direct ? 40 : 300)
  }
  function pakAan(m) {
    if (!Number.isInteger(m.n) || m.n < 1 || m.n > 600 || typeof m.d !== 'string' || m.d.length > 12000) return
    if (!stukken || stukken.id !== m.id) { if (m.i !== 0) return; stukken = { id: m.id, l: [] } }
    if (m.i !== stukken.l.length) return
    stukken.l.push(m.d)
    if (stukken.l.length === m.n) { zeg({ stekky: 'pak', vol: m.vol, nr: m.nr, data: stukken.l.join('') }); stukken = null }
  }
  const mijnStad = () => { const s = stand || klaar || {}; return { stad: String(s.naam || '').slice(0, 24), n: s.bevolking || 0, heeft: !!(klaar && klaar.heeft) } }
  let vriendWeer = null
  let eigen = null   // jouw eigen stad, zolang je op bezoek bent
  const hallo = () => stuur({ t: 'hallo', ...(eigen || mijnStad()), rol })

  function toonSamen() {
    const regels = [ander ? T('{naam} is er!', { naam: vriend }) : T('Wachten op {naam}…', { naam: vriend }), T('Jullie bezoeken elkaars stad of bouwen samen in één stad.')]
    if (ander && !ander.heeft && klaar.heeft) regels.push(T('{naam} heeft nog geen stad. Nodig {naam} uit in die van jou.', { naam: vriend }))
    if (!klaar.heeft) regels.push(T('Begin eerst je eigen stad, of ga op bezoek.'))
    const s = stand || klaar, knoppen = []
    if (ander && klaar.heeft) knoppen.push(['🏗️ ' + T('Samen bouwen in mijn stad'), () => vraagAan('nodig'), { klein: T('{naam}: {n} inwoners', { naam: s.naam, n: getal(s.bevolking) }) }, 'samenbouwen'])
    if (ander && ander.heeft) knoppen.push(['👀 ' + T('Op bezoek bij {naam}', { naam: vriend }), () => vraagAan('vraag'), { klein: T('{naam}: {n} inwoners', { naam: ander.stad, n: getal(ander.n) }) }, 'bezoek'])
    knoppen.push(klaar.heeft ? ['▶ ' + T('Alleen verder bouwen'), begin, { licht: true }, 'verder'] : ['▶ ' + T('Begin je stad'), kiesTijd, { licht: !!(ander && ander.heeft) }, 'begin'])
    knoppen.push(['❓ ' + T('Spelregels'), () => toonRegels(), { licht: true }, 'regels'])
    spellaag.toon('🏙️ ' + T('Samen met {naam}', { naam: vriend }), regels.join('\n\n'), knoppen, { lijst: true, midden: true })
    wacht = { soort: 'menu' }; zetStil()
  }
  function vraagAan(soort) {
    stuur({ t: soort }); wacht = { soort }
    spellaag.toon('🏙️ ' + T('Citera'), T('Wachten op antwoord van {naam}…', { naam: vriend }), [[T('Annuleren'), () => { stuur({ t: 'niet' }); toonStart() }, { licht: true }, 'annuleer']], { lijst: true, midden: true })
  }
  function krijgVraag(soort) {
    if (rol || !klaar || (soort === 'vraag' && !klaar.heeft)) return stuur({ t: 'nee' })
    if (wacht && (wacht.soort === 'nodig' || wacht.soort === 'vraag')) {   // jullie vroegen het tegelijk: speler 1 gaat voor
      if (benIkSpeler1) return
      return neemAan(soort)
    }
    wacht = { soort: 'gevraagd' }; tril([30, 40, 30])
    spellaag.toon('🏙️ ' + vriend, soort === 'nodig' ? T('{naam} vraagt je mee te bouwen in {stad}.', { naam: vriend, stad: (ander && ander.stad) || T('Citera') }) : T('{naam} wil bij je stad op bezoek. Alleen kijken, tenzij jij 👷 aanzet.', { naam: vriend }),
      [[T('Ja, leuk!'), () => neemAan(soort), undefined, 'ja'], [T('Nu niet'), () => { stuur({ t: 'nee' }); toonStart() }, { licht: true }, 'nee']], { lijst: true, midden: true })
    zetStil()
  }
  function neemAan(soort) { stuur({ t: 'ja', soort }); if (soort === 'nodig') wordGast(true); else wordEigenaar(false) }

  function toonBalk() {
    balk.classList.toggle('aan', !!rol); doos.classList.toggle('samen', !!rol); zeg({ stekky: 'balk', aan: !!rol })
    for (const k of [...balk.querySelectorAll('button')]) k.remove()
    if (!rol) return
    balk.querySelector('b').textContent = rol === 'gast' && !mag ? T('👀 Bij {naam}', { naam: vriend }) : T('🏗️ Samen met {naam}', { naam: vriend })
    const knop = (tekst, uitleg, doe, naam, vol) => { const k = document.createElement('button'); k.type = 'button'; k.textContent = tekst; k.setAttribute('aria-label', uitleg); k.dataset.samen = naam; if (vol) k.className = 'vol'; k.onclick = e => { e.stopPropagation(); ontgrendel(); doe() }; balk.append(k) }
    knop('💬', T('Briefje plakken'), kiesBriefje, 'briefje')
    if (rol === 'eigenaar') knop('👷', T('Mag {naam} meebouwen?', { naam: vriend }), () => zetMag(!mag), 'mag', mag)
    else knop('🎁', T('Cadeautje geven'), geefCadeau, 'cadeau')
    knop('🚪', rol === 'gast' ? T('Terug naar mijn stad') : T('Stoppen met samen spelen'), () => { stuur({ t: 'weg' }); stopSamen() }, 'weg')
  }
  function zetMag(aan) {
    mag = aan; stuur({ t: 'mag', aan }); toonBalk()
    meld(aan ? T('{naam} mag meebouwen', { naam: vriend }) : T('{naam} kijkt alleen', { naam: vriend }))
  }
  function kiesBriefje() {
    const vak = document.createElement('div'); vak.className = 'stk-keus'
    for (const e of BRIEFJES) { const k = document.createElement('button'); k.type = 'button'; k.textContent = e; k.dataset.briefje = e; k.onclick = ev => { ev.stopPropagation(); spellaag.sluit(); zetStil(); zeg({ stekky: 'kies', e }); meld(T('Tik op een plek in de stad')) }; vak.append(k) }
    spellaag.toon('💬 ' + T('Briefje plakken'), T('Kies een plaatje en tik dan op een plek in de stad.'), [[T('Terug'), () => { spellaag.sluit(); zetStil() }, { licht: true }, 'terug']], { lijst: true, midden: true, extra: vak })
  }
  // één cadeautje per dag; de telefoon van de eigenaar telt ook mee
  const CADEAU = 'fibro_isocity_cadeau'
  const leesDag = s => { try { return localStorage.getItem(CADEAU + s) } catch (e) { return null } }
  const zetDag = s => { try { localStorage.setItem(CADEAU + s, vandaag()) } catch (e) { } }
  function geefCadeau() {
    if (leesDag('_aan_' + vriend) === vandaag()) return meld(T('Je gaf vandaag al een cadeautje. Morgen weer!'))
    stuur({ t: 'cadeau' })
  }

  function wordEigenaar(magNu) {
    rol = 'eigenaar'; mag = magNu; begin(); toonBalk(); hallo()
    zeg({ stekky: 'deel', aan: true, traag: !net.rechtstreeks() })
    stuur({ t: 'mag', aan: mag }); stuur({ t: 'weer', w: weerNu })
    meld(T('{naam} is op bezoek!', { naam: vriend })); GELUID.feest()
  }
  function wordGast(magNu) {
    eigen = mijnStad(); rol = 'gast'; mag = magNu; stukken = null; geefDoor(); hallo()
    zeg({ stekky: 'pauze' })   // je eigen stad bewaren en stilzetten
    spellaag.toon('🏙️ ' + vriend, T('Op weg naar {stad}…', { stad: (ander && ander.stad) || T('Citera') }), [[T('Terug naar mijn stad'), () => { stuur({ t: 'weg' }); stopSamen() }, { licht: true }, 'terug']], { lijst: true, midden: true })
    toonBalk()
    setTimeout(() => { if (rol === 'gast' && !uit) open(true) }, 700)
  }
  function stopSamen(tekst) {
    if (!rol) return
    const was = rol
    rol = null; mag = false; rij = []; stukken = null; eigen = null; toonBalk()
    if (was === 'eigenaar') { zeg({ stekky: 'deel', aan: false }); zeg({ stekky: 'kies', e: null }); zetStil() } else laad()
    if (tekst) meld(tekst, 3500)
  }

  // wat het venster zegt terwijl jullie samen zijn; true = klaar mee
  function berichtSamen(b) {
    if (rol === 'eigenaar') {
      if (b.stad === 'pak') { stuurPak(b); return true }
      if (b.stad === 'briefjes') { stuur({ t: 'briefjes', l: b.l }); return true }
      return false
    }
    if (b.stad === 'klaar') { clearTimeout(laadTimer); zeg({ stekky: 'mag', aan: mag }); zeg({ stekky: 'weer', vast: vriendWeer }); stuur({ t: 'vol' }) }
    else if (b.stad === 'opnieuw') stuur({ t: 'vol' })
    else if (b.stad === 'binnen') { if (wacht === null || !wacht.binnen) { wacht = { binnen: true }; spellaag.sluit(); klankLaag = false; begonnen = true; GELUID.feest(); if (mag) meld(T('Je mag meebouwen!')) } }
    else if (b.stad === 'zet' && mag) stuur({ t: 'zet', l: b.l })
    else if (b.stad === 'brug' && mag) stuur({ t: 'brug', p: b.p, s: b.s })
    else if (b.stad === 'plak') stuur({ t: 'plak', x: b.x, y: b.y, e: b.e })
    else if (b.stad === 'bouw') return false
    return true
  }
  // wat je vriend stuurt
  function vanVriend(m) {
    if (uit || !m || typeof m.t !== 'string') return
    laatstGezien = Date.now()
    if (m.t === 'hallo') {
      const nieuw = !ander || ander.heeft !== !!m.heeft
      ander = { stad: String(m.stad || '').slice(0, 24), n: Math.max(0, Number(m.n) || 0), heeft: !!m.heeft, rol: m.rol }
      if (nieuw && wacht && wacht.soort === 'menu' && klaar && spellaag.open()) toonSamen()
    } else if (m.t === 'nodig' || m.t === 'vraag') krijgVraag(m.t)
    else if (m.t === 'niet') { if (wacht && wacht.soort === 'gevraagd') toonStart() }
    else if (m.t === 'ja') { if (!rol && wacht && wacht.soort === m.soort) { if (m.soort === 'nodig') wordEigenaar(true); else wordGast(false) } }
    else if (m.t === 'nee') { if (wacht && (wacht.soort === 'nodig' || wacht.soort === 'vraag')) { toonStart(); meld(T('{naam} kan nu niet.', { naam: vriend })) } }
    else if (m.t === 'weg') stopSamen(T('{naam} is weer weg.', { naam: vriend }))
    else if (rol === 'eigenaar') {
      if (m.t === 'vol') zeg({ stekky: 'vol' })
      else if (m.t === 'zet' && mag) zeg({ stekky: 'zet', l: m.l })
      else if (m.t === 'brug' && mag) zeg({ stekky: 'brug', p: m.p, s: m.s })
      else if (m.t === 'plak') { if (BRIEFJES.includes(m.e)) { zeg({ stekky: 'plak', x: m.x, y: m.y, e: m.e, van: vriend }); meld(T('{naam} plakte een briefje: {e}', { naam: vriend, e: m.e })); tril(15) } }
      else if (m.t === 'cadeau') {
        if (cadeauVan === vandaag() || leesDag('_van_' + vriend) === vandaag()) return stuur({ t: 'cadeau-al' })
        cadeauVan = vandaag(); zetDag('_van_' + vriend); zeg({ stekky: 'cadeau' }); stuur({ t: 'cadeau-ok' })
        meld(T('🎁 {naam} geeft je stad $2.500!', { naam: vriend }), 3500); GELUID.feest(); tril([20, 40, 20])
      }
    } else if (rol === 'gast') {
      if (m.t === 'stuk') pakAan(m)
      else if (m.t === 'weer') { vriendWeer = schoonWeer(m.w); zeg({ stekky: 'weer', vast: vriendWeer }) }
      else if (m.t === 'briefjes') zeg({ stekky: 'briefjes', l: m.l })
      else if (m.t === 'mag') { const was = mag; mag = !!m.aan; zeg({ stekky: 'mag', aan: mag }); toonBalk(); if (was !== mag) meld(mag ? T('Je mag meebouwen!') : T('Je mag nu alleen kijken.')) }
      else if (m.t === 'feest') { if (Number.isFinite(m.n)) vier(m.n) }
      else if (m.t === 'cadeau-ok') { zetDag('_aan_' + vriend); meld(T('🎁 Cadeautje gegeven: $2.500 voor de stad van {naam}', { naam: vriend }), 3500); GELUID.feest() }
      else if (m.t === 'cadeau-al') { zetDag('_aan_' + vriend); meld(T('Je gaf vandaag al een cadeautje. Morgen weer!')) }
    }
  }
  async function verbindSamen() {
    const { maakSpelNet } = await import('./spelnet.js?v=1')
    if (uit) return
    net = maakSpelNet({ spelKanaal, host: !!benIkSpeler1, naam: 'stk', isActief: () => doos.isConnected && !uit, opBericht: vanVriend,
      opModus: () => { if (rol === 'eigenaar') { zeg({ stekky: 'deel', aan: true, traag: !net.rechtstreeks() }); zeg({ stekky: 'vol' }) } } })
    if (benIkSpeler1) net.verbind()
    hallo()
    halloKlok = setInterval(() => {
      hallo()
      if (laatstGezien && Date.now() - laatstGezien > 15000) {   // vriend weg (app dicht of geen internet)
        laatstGezien = 0; ander = null
        if (rol) stopSamen(T('De verbinding met {naam} is weg.', { naam: vriend }))
        else if (wacht && klaar && wacht.soort !== 'menu') toonStart(); else if (wacht && klaar && spellaag.open()) toonSamen()
      }
    }, 2000)
  }

  const laagIsRegels = () => spellaag.open() && /^❓/.test(spellaag.el.querySelector('h2').textContent)
  const luisteren = new AbortController()
  // alleen berichten van ons eigen venster
  window.addEventListener('message', e => { if (e.source === venster.contentWindow && e.origin === location.origin && e.data && e.data.stad) bericht(e.data) }, { signal: luisteren.signal })

  const pauze = e => { menuPauze = !!(e.detail && e.detail.aan); zetStil(); zetKlank(); if (menuPauze) geefDoor() }
  window.addEventListener('fibro-spel-pauze', pauze)
  const verborgen = () => { zetKlank(); if (document.hidden) geefDoor() }
  document.addEventListener('visibilitychange', verborgen)

  // opruimen als het spel dichtgaat (het venster bewaart de stad zelf bij het sluiten)
  const kijker = new MutationObserver(() => { if (!doos.isConnected) stop() })
  function stop() {
    if (uit) return
    if (window.fibroSpelItem === uitlegKnop) delete window.fibroSpelItem
    uit = true; kijker.disconnect(); clearTimeout(feestTimer); clearTimeout(laadTimer); clearTimeout(rijKlok); clearInterval(halloKlok); clearInterval(weerKlok); clearInterval(geluidKlok); zetWeerGeluid(null); klank.stop()
    if (net) { if (rol) try { net.stuurNu({ t: 'weg' }) } catch (e) { } net.sluit() }
    geefDoor()
    luisteren.abort(); window.removeEventListener('fibro-spel-pauze', pauze); document.removeEventListener('visibilitychange', verborgen)
  }
  kijker.observe(inhoud, { childList: true })

  function open(bezoek) {
    clearTimeout(laadTimer)
    venster.src = new URL('vendor/isocity/index.html?v=1', import.meta.url).href + '&taal=' + taal + (bezoek ? '&bezoek=1' : '') + (window.__stekstadTest ? '&test=1' : '')
    laadTimer = setTimeout(() => { if (uit || (bezoek ? wacht && wacht.binnen : klaar)) return; if (bezoek) return stopSamen(T('De verbinding met {naam} is weg.', { naam: vriend })); spellaag.toon('🏙️ ' + T('Citera'), T('Het spel wil niet laden. Kijk of je internet hebt en probeer het opnieuw.'), [[T('Opnieuw proberen'), laad, undefined, 'opnieuw']], { lijst: true, midden: true }) }, 45000)
  }
  function laad() { klaar = null; stand = null; wacht = null; toonStart(); open(false) }
  laad()
  haalEchtWeer(); weerKlok = setInterval(haalEchtWeer, 10 * 60e3 + 5000); geluidKlok = setInterval(weerGeluid, 700)
  if (samen) verbindSamen()
  window.__stekstad = { klaar: () => !!klaar, stand: () => stand, hoogste: () => hoogste, venster, stil, stop, regels: toonRegels, weer: toonWeer, klank: () => klank.staat(), MIJLPALEN, test: { gast: w => { vriendWeer = schoonWeer(w); ander = ander || { stad: 'Tijnstad', n: 1, heeft: true }; wordGast(false) } }, samen: () => ({ rol, mag, ander, modus: net && net.modus() }), stuur }
}
