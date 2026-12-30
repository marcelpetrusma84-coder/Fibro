// edelmijn-ui.js - het scherm van Edelmijn ⛏️ (24 dec 2026, Marcel). De regels staan in edelmijn.js, de levels in
// edelmijn-levels.js en het tekenwerk in edelmijn-teken.js. Begonnen uit het arcade-sjabloon (sjabloon-arcade-ui.js) van Stekky
// Studio; de basis van de match-regels komt uit match3 van remarkablegames (MIT, zie de kop van edelmijn.js).
//
// Zit erin: de mijnkaart met 90 levels en sterren, per level een startkaart met de doelen, vegen of tikken om te
// wisselen (op de computer: pijltjes en Enter/spatie), animaties voor wisselen, wegspatten, vallen, boren, TNT,
// nucleair en de vleermuis (vliegt naar je doel), een eigen klap voor elk paar speciale stenen, een hint als je even niets doet, schudden als er geen zet meer is, ❓ spelregels, geluid en trillen, je
// Arcade (26 dec 2026, Marcel): COMBO ×n, punten die opspringen, stenen die naar je doel vliegen, een schuddend bord, de
// goudkoorts (balk vol = 3 zetten dubbele punten), vuurwerk met de zetten die over zijn, confetti. Bij "minder beweging" en
// op trage telefoons (lichtestand.js) rustig: niet schudden, geen flitsen. Je
// voortgang op dit toestel, en je totaal (de beste punten van elk level samen) op het scorebord.
import * as M from './edelmijn.js?v=1'
import { LEVELS, STUKKEN } from './edelmijn-levels.js?v=1'
import * as Teken from './edelmijn-teken.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'
import { maakLusMuziek } from './lusmuziek.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'
import { maakEffecten } from './effecten.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Edelmijn': 'Gem Mine', 'De Bovenmijn': 'The Upper Mine', 'De Diepe Gang': 'The Deep Tunnel', 'De Kristalgrot': 'The Crystal Cave',
  'De Oude Spoorlijn': 'The Old Railway', 'De Kleigroeve': 'The Clay Pit', 'De Vleermuizengrot': 'The Bat Cave', 'De Granietgangen': 'The Granite Tunnels',
  'De Goudader': 'The Gold Vein', 'Het Hart van de Berg': 'The Heart of the Mountain',
  'Level {n}': 'Level {n}', 'zetten': 'moves', 'Spelen': 'Play', 'Kaart': 'Map', 'Opnieuw': 'Try again', 'Volgend level': 'Next level',
  'Spelregels': 'Rules', 'Terug naar het spel': 'Back to the game', 'Je doel:': 'Your goal:', 'In {n} zetten': 'In {n} moves',
  'Verzamel {n}': 'Collect {n}', 'Sla alle rotsblokken en graniet kapot': 'Smash all boulders and granite',
  'Haal alle stenen uit de rots en alle stutten weg': 'Free all stones from the rock and remove all props',
  'Graaf alle aarde weg': 'Dig away all the dirt', 'Breng {n} karretjes naar beneden': 'Bring {n} carts down', 'Breng het karretje naar beneden': 'Bring the cart down',
  'Level gehaald!': 'Level complete!', '{n} punten': '{n} points', 'Bonus voor {n} zetten over: {p}': 'Bonus for {n} moves left: {p}',
  'Geen zetten meer': 'Out of moves', 'Nog te doen: {wat}': 'Still to do: {wat}', 'Geschud!': 'Shuffled!',
  'Je hebt alle levels gehaald! 🏆': 'You completed all levels! 🏆', 'Totaal {n} ⭐': 'Total {n} ⭐', 'Boor!': 'Drill!', 'TNT!': 'TNT!', 'Nucleair!': 'Nuclear!',
  'Wissel twee stenen naast elkaar door te vegen of op allebei te tikken. Drie of meer van dezelfde kleur op een rij verdwijnen. Op de computer: pijltjes en Enter.':
    'Swap two neighbouring stones by swiping or tapping both. Three or more of the same colour in a row disappear. On a computer: arrow keys and Enter.',
  '4 op een rij: een boor. Die boort een hele rij of kolom weg.': '4 in a row: a drill. It drills away a whole row or column.',
  'Een L- of T-vorm: TNT. Die blaast 3 bij 3 op.': 'An L or T shape: TNT. It blows up 3 by 3.',
  '5 op een rij: nucleair. Wissel hem met een steen en alle stenen van die kleur verdwijnen.': '5 in a row: nuclear. Swap it with a stone and all stones of that colour disappear.',
  'Een vierkant van 2 bij 2: een vleermuis. Die vliegt naar iets wat je nodig hebt voor je doel.': 'A 2 by 2 square: a bat. It flies to something you need for your goal.',
  'Dubbele klappen: wissel twee speciale stenen met elkaar. Elk paar doet iets anders!': 'Double blasts: swap two special stones with each other. Every pair does something different!',
  'een hele rij én een hele kolom': 'a whole row and a whole column', 'drie rijen en drie kolommen': 'three rows and three columns', '5 bij 5 weg': 'clears 5 by 5',
  'de vleermuis brengt de boor naar je doel': 'the bat takes the drill to your goal', 'de vleermuis laat TNT vallen op je doel': 'the bat drops TNT on your goal',
  'drie vleermuizen tegelijk': 'three bats at once', 'alle stenen van die kleur worden een boor': 'all stones of that colour become a drill',
  'alle stenen van die kleur worden TNT': 'all stones of that colour become TNT', 'alle stenen van die kleur worden een vleermuis': 'all stones of that colour become a bat', 'het hele bord': 'the whole board',
  'Muziek uitzetten': 'Turn music off', 'Muziek aanzetten': 'Turn music on',
  'De muziek verandert als je dieper komt. Je zet hem aan of uit met 🎵 in het ☰-menu.': 'The music changes as you go deeper. Turn it on or off with 🎵 in the ☰ menu.',
  'Goudkoorts!': 'Gold rush!', 'Goudkoorts': 'Gold rush', 'nog {n}×': '{n} left', 'punten': 'points', 'Lekker!': 'Sweet!', 'Geweldig!': 'Amazing!', 'Explosief!': 'Explosive!', 'Onstuitbaar!': 'Unstoppable!',
  'Zetten over = vuurwerk!': 'Moves left = fireworks!', 'Tik om over te slaan': 'Tap to skip',
  'elke steen die weggaat vult de balk. Vol: je volgende 3 zetten tellen de punten dubbel.': 'every stone you clear fills the bar. Full: your next 3 moves score double points.',
  'Vleermuis!': 'Bat!', 'Kruisboring!': 'Cross drill!', 'Megaboor!': 'Mega drill!', 'Superdynamiet!': 'Super dynamite!', 'Vliegende boor!': 'Flying drill!', 'Luchtbom!': 'Air drop!',
  'Vleermuizenzwerm!': 'Bat swarm!', 'Borenregen!': 'Drill rain!', 'TNT-regen!': 'TNT rain!', 'Vleermuizenplaag!': 'Bat plague!', 'Kernklap!': 'Nuclear blast!',
  'In de mijn: rotsblokken en graniet (twee klappen) gaan kapot door een match ernaast. Een steen in rots zit vast en komt los als hij zelf in een match zit. Een houten stut gaat weg door een match ernaast. Aarde graaf je weg met een match erop. Mijnkarretjes laat je naar beneden zakken.':
    'In the mine: boulders and granite (two hits) break when you make a match next to them. A stone in rock is stuck and comes free when it is part of a match itself. A wooden prop breaks with a match next to it. Dirt is dug away by a match on top of it. Let mine carts sink to the bottom.',
  'Haal de doelen voordat je zetten op zijn. Zetten die over zijn worden bonuspunten. Meer punten = meer sterren.':
    'Reach the goals before you run out of moves. Moves left over become bonus points. More points = more stars.',
  'Gebaseerd op match3 van remarkablegames (MIT-licentie). De mijn, de stenen en de levels zijn van Stekky.':
    "Based on match3 by remarkablegames (MIT licence). The mine, the stones and the levels are Stekky's own.",
})

const OPSLAG = 'fibro_mijn'
const KLEURNAMEN = ['robijnen', 'saffieren', 'smaragden', 'topazen', 'amethisten', 'barnstenen']
Object.assign(window.FIBRO_EN, { robijnen: 'rubies', saffieren: 'sapphires', smaragden: 'emeralds', topazen: 'topazes', amethisten: 'amethysts', barnstenen: 'ambers' })

// potje.js: hoe ver je bent en je beste uitslag per level
const voortgangOpslag = maakPotje(OPSLAG, { geldig: o => !!o && typeof o === 'object',
  uitpakken: o => (o && typeof o === 'object' ? { gehaald: Math.max(0, Math.min(LEVELS.length, Math.floor(+o.gehaald || 0))), best: o.best && typeof o.best === 'object' ? o.best : {} } : null) })
const leesVoortgang = () => voortgangOpslag.lees() || { gehaald: 0, best: {} }
const bewaarVoortgang = v => voortgangOpslag.bewaar(v)
const totaalPunten = v => Object.values(v.best).reduce((t, b) => t + (Number(b && b.punten) || 0), 0)
const totaalSterren = v => Object.values(v.best).reduce((t, b) => t + (Number(b && b.sterren) || 0), 0)
const stukVan = n => STUKKEN.find(s => n >= s.van && n <= s.tot) || STUKKEN[0]
const VLIEGTIJD = 560   // zo lang vliegt een vleermuis (ms)
const wacht = ms => new Promise(ok => setTimeout(ok, ms))

// een toonladder zonder valse noten (pentatonisch, vanaf C5)
const ladder = i => 523.25 * Math.pow(2, ([0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 5)) / 12)
// geluiden (Web Audio, gaan vanzelf uit met het ☰-menu)
const GELUID = {
  wissel: () => toon(320, 0.05, { luid: 0.03, type: 'triangle' }),
  nee: () => toon(150, 0.14, { type: 'square', luid: 0.025 }),
  // elke steen een toon hoger in een vrolijke ladder; elke volgende match in dezelfde zet begint hoger
  pop: (keer, n = 3) => { for (let i = 0; i < Math.min(7, n); i++) { toon(ladder((keer - 1) * 2 + i), 0.13, { type: 'triangle', luid: 0.06, wacht: i * 0.035 }); toon(ladder((keer - 1) * 2 + i) * 2, 0.07, { luid: 0.018, wacht: i * 0.035 + 0.01 }) } },
  combo: (keer) => { for (const [i, st] of [0, 2, 4].entries()) toon(ladder(Math.min(10, keer * 2) + st), 0.22, { type: 'square', luid: 0.018, wacht: 0.05 + i * 0.05 }); toon(110, 0.16, { naar: 55, luid: 0.12 }) },
  doel: (i) => toon(ladder(9 + (i % 5)), 0.08, { luid: 0.035 }),
  plof: () => toon(170, 0.06, { type: 'triangle', naar: 90, luid: 0.05 }),
  koorts: () => { for (let i = 0; i < 10; i++) toon(ladder(i + 2), 0.16, { type: 'square', luid: 0.022, wacht: i * 0.05 }); ruis(0.9, { van: 5000, naar: 9000, q: 1.2, luid: 0.08, wacht: 0.1 }); toon(80, 0.6, { naar: 160, luid: 0.1 }) },
  ster: (i) => { for (const [j, st] of [0, 2, 4, 7].entries()) toon(ladder(4 + i * 3 + st), 0.3, { type: 'triangle', luid: 0.05, wacht: j * 0.03 }); toon(100, 0.2, { naar: 50, luid: 0.14 }) },
  weinig: () => toon(880, 0.09, { type: 'square', luid: 0.02 }),
  maak: () => { toon(660, 0.08, { luid: 0.05 }); toon(990, 0.12, { luid: 0.05, wacht: 0.07 }) },
  boor: () => { ruis(0.4, { van: 2600, naar: 500, q: 2.5, luid: 0.22 }); toon(200, 0.35, { type: 'sawtooth', naar: 90, luid: 0.025 }) },
  tnt: () => { ruis(0.55, { soort: 'lowpass', van: 1100, naar: 120, luid: 0.4, afnemend: true }); toon(90, 0.4, { naar: 40, luid: 0.12 }) },
  nuke: () => { ruis(1.1, { soort: 'lowpass', van: 700, naar: 50, luid: 0.5 }); toon(70, 1, { naar: 28, luid: 0.22 }); toon(1400, 0.4, { naar: 300, luid: 0.03 }) },
  // de vleermuis: twee piepjes en gefladder; aankomen: een tik
  vlieg: () => { toon(2100, 0.06, { naar: 2700, luid: 0.03 }); toon(2400, 0.07, { naar: 1900, luid: 0.03, wacht: 0.09 }); for (let i = 0; i < 4; i++) toon(150, 0.04, { type: 'triangle', luid: 0.05, wacht: i * 0.09 }) },
  land: () => toon(420, 0.1, { type: 'triangle', naar: 160, luid: 0.07 }),
  regen: () => { for (let i = 0; i < 6; i++) toon(500 + i * 140, 0.07, { type: 'triangle', luid: 0.05, wacht: i * 0.05 }) },
  blok: () => ruis(0.12, { van: 1900, naar: 800, q: 3, luid: 0.22 }),
  kar: () => { toon(880, 0.1, { luid: 0.05 }); toon(1320, 0.16, { luid: 0.05, wacht: 0.08 }) },
  bonus: (i) => toon(700 + i * 60, 0.07, { type: 'triangle', luid: 0.04 }),
}

// de muziek (30 dec 2026, Marcel; tests/gen/edelmijn_muziek.py): hoe dieper je bent, hoe stoerder. goud = de trommels van de goudkoorts
export const MUZIEK = { boven: 57.6, diep: 57.6, hart: 57.6, goud: 9.6 }
export const muziekVan = n => n <= 30 ? 'boven' : n <= 60 ? 'diep' : 'hart'
const MUZIEKKEUS = 'fibro_edelmijn_muziek'

// de dubbele klappen (M.COMBO): [melding, de twee stenen, wat het doet, geluid, trillen]
const KLAP = {
  kruisboring: ['Kruisboring!', ['boorH', 'boorV'], 'een hele rij én een hele kolom', () => { GELUID.boor(); toon(320, 0.4, { type: 'sawtooth', naar: 140, luid: 0.025, wacht: 0.08 }) }, [30, 30, 30]],
  megaboor: ['Megaboor!', ['boorH', 'tnt'], 'drie rijen en drie kolommen', () => { GELUID.boor(); GELUID.tnt() }, [50, 30, 70]],
  superdynamiet: ['Superdynamiet!', ['tnt', 'tnt'], '5 bij 5 weg', () => { GELUID.tnt(); toon(60, 0.7, { naar: 28, luid: 0.2, wacht: 0.12 }) }, [70, 30, 90]],
  vliegendeboor: ['Vliegende boor!', ['vleermuis', 'boorH'], 'de vleermuis brengt de boor naar je doel', () => toon(200, 0.4, { type: 'sawtooth', naar: 320, luid: 0.02 }), 30],
  luchtbom: ['Luchtbom!', ['vleermuis', 'tnt'], 'de vleermuis laat TNT vallen op je doel', () => toon(1300, 0.45, { naar: 400, luid: 0.04 }), 30],
  zwerm: ['Vleermuizenzwerm!', ['vleermuis', 'vleermuis'], 'drie vleermuizen tegelijk', () => toon(1700, 0.2, { naar: 2500, luid: 0.03, wacht: 0.16 }), [20, 20, 20, 20, 20]],
  borenregen: ['Borenregen!', ['nuke', 'boorH'], 'alle stenen van die kleur worden een boor', () => GELUID.regen(), [60, 40, 120]],
  tntregen: ['TNT-regen!', ['nuke', 'tnt'], 'alle stenen van die kleur worden TNT', () => GELUID.regen(), [60, 40, 120]],
  vleermuisplaag: ['Vleermuizenplaag!', ['nuke', 'vleermuis'], 'alle stenen van die kleur worden een vleermuis', () => GELUID.regen(), [60, 40, 120]],
  kernklap: ['Kernklap!', ['nuke', 'nuke'], 'het hele bord', () => { GELUID.nuke(); toon(45, 1.4, { naar: 22, luid: 0.25, wacht: 0.2 }) }, [100, 40, 100, 40, 200]],
}

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '⛏️ ' + T('Edelmijn') // STUDIO-TITEL

  inhoud.innerHTML = `<style>
    .mijn{position:absolute;inset:0;background:#120a05;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden}
    .mijn-achter{position:absolute;inset:0;width:100%;height:100%}
    .mijn-kop{position:absolute;left:8px;right:8px;top:58px;display:flex;gap:6px;align-items:stretch;justify-content:center;z-index:2}
    .mijn-vak{background:rgba(45,20,80,.85);border:1px solid #6a2bab;border-radius:12px;padding:4px 10px;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:60px}
    .mijn-vak small{font-size:11px;color:#c084fc;font-weight:800;text-transform:uppercase;letter-spacing:.04em}
    .mijn-vak b{font-size:22px;line-height:1.1;font-variant-numeric:tabular-nums}
    .mijn-doelen{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;flex:1;max-width:330px;background:rgba(45,20,80,.85);border:1px solid #6a2bab;border-radius:12px;padding:4px 6px}
    .mijn-doel{display:flex;align-items:center;gap:3px;font-weight:900;font-size:16px;font-variant-numeric:tabular-nums}
    .mijn-doel canvas{width:28px;height:28px}
    .mijn-doel.klaar b{color:#86efac}
    .mijn-knop{border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:22px;min-width:52px;min-height:52px;padding:0 10px}
    .mijn-balk{position:absolute;left:8px;right:8px;display:flex;gap:8px;align-items:center;justify-content:center;z-index:2}
    .mijn-score{background:rgba(20,10,5,.78);border-radius:12px;padding:3px 9px;min-width:92px;text-align:right;font-weight:900;font-size:20px;color:#fde68a;font-variant-numeric:tabular-nums;text-shadow:0 2px 0 #7c2d12}
    .mijn-koorts{position:relative;flex:1;max-width:290px;height:24px;border-radius:12px;background:rgba(18,10,5,.85);border:2px solid #a16207;overflow:hidden}
    .mijn-koorts i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(180deg,#fef08a,#f59e0b 55%,#b45309);transition:width .35s cubic-bezier(.3,1.6,.6,1)}
    .mijn-koorts span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;text-shadow:0 1px 3px #000,0 0 3px #000}
    .mijn.koorts .mijn-koorts{border-color:#fef08a;box-shadow:0 0 16px #f59e0b}
    .mijn.koorts .mijn-bord{box-shadow:0 0 0 3px #fbbf24,0 0 34px 8px rgba(245,158,11,.75);animation:mijn-gloed 1.1s ease-in-out infinite alternate}
    .mijn.koorts .mijn-achter{filter:sepia(.7) saturate(2.4) brightness(1.5)}
    @keyframes mijn-gloed{to{box-shadow:0 0 0 4px #fef08a,0 0 52px 14px rgba(245,158,11,.95)}}
    .mijn-vak.laatste{border-color:#f87171;animation:mijn-klop .7s ease-in-out infinite alternate}.mijn-vak.laatste b{color:#fca5a5}
    @keyframes mijn-klop{to{transform:scale(1.1);box-shadow:0 0 16px #ef4444}}
    .mijn-voor{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6}
    .mijn-overslaan{position:absolute;left:0;right:0;bottom:14px;text-align:center;font-weight:800;opacity:.85;z-index:3;display:none;pointer-events:none}
    @media (prefers-reduced-motion:reduce){.mijn.koorts .mijn-bord,.mijn-vak.laatste{animation:none}}
    .mijn-bord{position:absolute;touch-action:none;z-index:1}
    .mijn-melding{position:absolute;left:0;right:0;text-align:center;font-weight:900;font-size:34px;color:#fde68a;text-shadow:0 3px 0 #7c2d12,0 0 18px #000;pointer-events:none;z-index:3;opacity:0;transition:opacity .2s}
    .mijn-laag{position:absolute;inset:0;background:rgba(18,10,5,.93);display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:12px;padding:64px 16px 20px;text-align:center;z-index:5;overflow:auto;box-sizing:border-box;touch-action:pan-y}
    .mijn-laag>:first-child{margin-top:auto}.mijn-laag>:last-child{margin-bottom:auto}
    .mijn-laag h2{margin:0;font-size:26px}
    .mijn-laag p{margin:0;opacity:.92;max-width:440px;line-height:1.45;white-space:pre-line}
    .mijn-laag .rij{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
    .mijn-laag .mijn-knop{font-size:17px;padding:0 20px}
    .mijn-laag .mijn-knop.licht{background:#3b1d63}
    .mijn-sterren{font-size:44px;letter-spacing:6px}
    .mijn-sterren span{display:inline-block;animation:mijn-ster .4s ease backwards}
    @keyframes mijn-ster{from{transform:scale(0) rotate(-40deg)}}
    .mijn-lijst{display:flex;flex-direction:column;gap:8px;text-align:left;max-width:360px;width:100%}
    .mijn-lijst div{display:flex;align-items:center;gap:10px;background:#2d1450;border-radius:12px;padding:8px 10px;font-weight:700}
    .mijn-lijst canvas{width:36px;height:36px;flex:none}
    .mijn-lijst b{color:#fde68a}
    .mijn-paar{display:flex;flex:none}.mijn-lijst .mijn-paar canvas{width:32px;height:32px}
    .mijn-kaart{width:100%;max-width:420px;display:flex;flex-direction:column;gap:14px}
    .mijn-stuk h3{margin:0 0 6px;font-size:16px;color:#fdba74;text-align:left}
    .mijn-levels{display:grid;grid-template-columns:repeat(5,minmax(44px,1fr));gap:8px}
    .mijn-levels button{min-height:56px;border:0;border-radius:12px;font:inherit;font-weight:900;font-size:17px;background:#3b1d63;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:2px}
    .mijn-levels button small{font-size:10px;letter-spacing:1px;color:#fde68a}
    .mijn-levels button.gehaald{background:#6a2bab}
    .mijn-levels button.nu{background:#f59e0b;color:#451a03}
    .mijn-levels button:disabled{opacity:.35}
  </style>
  <div class="mijn">
    <canvas class="mijn-achter"></canvas>
    <div class="mijn-kop">
      <div class="mijn-vak"><small class="mijn-levelnaam"></small><b class="mijn-zetten">0</b></div>
      <div class="mijn-doelen"></div>
      <button type="button" class="mijn-knop mijn-hulp">❓</button>
    </div>
    <div class="mijn-balk"><div class="mijn-score">0</div><div class="mijn-koorts"><i></i><span></span></div></div>
    <canvas class="mijn-bord"></canvas>
    <canvas class="mijn-voor"></canvas>
    <div class="mijn-overslaan"></div>
    <div class="mijn-melding"></div>
    <div class="mijn-laag"><h2></h2><div class="mijn-extra"></div><p></p><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.mijn'), $ = s => doos.querySelector(s)
  const achter = $('.mijn-achter'), bordEl = $('.mijn-bord'), ctx = bordEl.getContext('2d'), laag = $('.mijn-laag'), melding = $('.mijn-melding')
  const voor = $('.mijn-voor'), voorCtx = voor.getContext('2d'), scoreEl = $('.mijn-score'), balk = $('.mijn-balk')
  $('.mijn-overslaan').textContent = T('Tik om over te slaan')
  $('.mijn-hulp').setAttribute('aria-label', T('Spelregels'))

  let voortgang = leesVoortgang()
  let spel = null, level = null, cel = 40, dpr = 1, bezig = false, gekozen = null, cursor = null, hintTijd = 0, hint = null
  let cellen = []                // de obstakels zoals ze nu getekend worden
  const stukken = new Map()       // id -> wat er getekend wordt
  const nu = () => performance.now()
  const effecten = maakEffecten({ nu }), deeltjes = maakEffecten({ nu })   // effecten.js
  // over het hele scherm (het doek .mijn-voor): punten, combo's, stenen die naar het doel vliegen, confetti
  const vooraan = maakEffecten({ nu })
  // rustig = "minder beweging" (ook de lichte stand voor trage telefoons, lichtestand.js): niet schudden, geen flitsen, minder deeltjes
  const rustig = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } }
  let schok = 0, schokT = 0, flitsT = 0, tempo = 1, slaOver = false, inFinale = false
  let score = 0, scoreToon = 0   // de punten zoals ze oplopen
  const even = ms => wacht(slaOver ? 0 : ms * tempo)
  const schud = n => { if (!rustig()) { schok = Math.max(schok, n); schokT = nu() } }
  const flits = (kleur, sterk) => { if (rustig() || nu() - flitsT < 700) return; flitsT = nu(); vooraan.voeg({ soort: 'flits', kleur, sterk, duur: 260 }) }

  // ---- de maat ----
  // canvasmaat.js: groeit mee met het scherm (ook als het vak op een iPhone bij het begin nog geen maat heeft)
  let volger = null
  const maat = () => { if (volger) volger.meet() }
  // de mijn erachter; is het schilderij nog niet geladen, dan komt het er later vanzelf (in de maat van dat moment)
  function tekenAchter() {
    const a = achter.getContext('2d'); a.setTransform(dpr, 0, 0, dpr, 0, 0)
    Teken.mijnAchtergrond(a, achter.width / dpr, achter.height / dpr, () => { if (doos.isConnected) tekenAchter() })
  }
  function opMaat(m) {
    const r = { width: m.breed, height: m.hoog }
    dpr = m.dpr
    achter.width = Math.round(r.width * dpr); achter.height = Math.round(r.height * dpr)
    tekenAchter()
    voor.width = achter.width; voor.height = achter.height
    if (!spel) return
    const balkTop = 58 + ($('.mijn-kop').offsetHeight || 60) + 6
    balk.style.top = balkTop + 'px'
    const kopOnder = balkTop + 24 + 10
    const vrijB = r.width - 16, vrijH = r.height - kopOnder - 12
    cel = Math.max(24, Math.floor(Math.min(vrijB / spel.b, vrijH / spel.h, 64)))
    const bb = cel * spel.b, hh = cel * spel.h
    Object.assign(bordEl.style, { width: bb + 'px', height: hh + 'px', left: Math.round((r.width - bb) / 2) + 'px', top: Math.round(kopOnder + Math.min(24, Math.max(0, (vrijH - hh) / 2))) + 'px' })
    bordEl.width = Math.round(bb * dpr); bordEl.height = Math.round(hh * dpr)
    melding.style.top = (parseFloat(bordEl.style.top) + hh / 2 - 24) + 'px'
    cache.clear()
  }

  // ---- tekenen ----
  const cache = new Map()   // stilstaande stenen één keer tekenen
  Teken.laadPlaatjes(() => cache.clear())   // Marcels plaatjes (27 dec 2026): zijn ze er, dan alles opnieuw tekenen
  function gecached(s) {
    const sl = s.kar ? 'kar' : s.k + ':' + (s.sp || '')
    if (s.sp) return null   // speciale stenen bewegen: elke keer tekenen
    if (!cache.has(sl)) {
      const c = document.createElement('canvas'); c.width = c.height = Math.round(cel * dpr)
      const g = c.getContext('2d'); g.scale(dpr, dpr); Teken.stuk(g, s, cel); cache.set(sl, c)
    }
    return cache.get(sl)
  }
  function vanSnapshot(snap) {
    cellen = snap.map(c => ({ ...c }))
    const ids = new Set()
    snap.forEach((c, i) => {
      if (!c.s) return
      ids.add(c.s.id)
      const x = i % spel.b, y = Math.floor(i / spel.b)
      const st = stukken.get(c.s.id)
      if (st) Object.assign(st, { x, y, k: c.s.k, sp: c.s.sp, kar: c.s.kar, schaal: 1, alpha: 1, tween: null })
      else stukken.set(c.s.id, { id: c.s.id, x, y, k: c.s.k, sp: c.s.sp, kar: c.s.kar, schaal: 1, alpha: 1, tween: null })
    })
    for (const id of [...stukken.keys()]) if (!ids.has(id)) stukken.delete(id)
  }
  function tween(st, naar, duur, gemak = 'uit') {
    st.tween = { van: { x: st.x, y: st.y, schaal: st.schaal, alpha: st.alpha }, naar: { x: st.x, y: st.y, schaal: st.schaal, alpha: st.alpha, ...naar }, t0: nu(), duur: Math.max(1, slaOver ? 1 : duur * tempo), gemak }
  }
  const gemak = { uit: t => 1 - (1 - t) * (1 - t), in: t => t * t, lijn: t => t, terug: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) }
  function stap() {
    const t = nu()
    for (const st of stukken.values()) {
      if (!st.tween) continue
      const f = Math.min(1, (t - st.tween.t0) / st.tween.duur), e = gemak[st.tween.gemak](f)
      for (const k of ['x', 'y', 'schaal', 'alpha']) st[k] = st.tween.van[k] + (st.tween.naar[k] - st.tween.van[k]) * e
      if (f >= 1) { if (st.valt) { st.valt = false; st.plof = t } st.tween = null }
    }
  }
  function teken() {
    if (!spel) return
    stap()
    const t = nu() / 1000
    // schudden: het bord trilt even en komt tot rust
    if (schok) {
      const s = schok * Math.exp(-(nu() - schokT) / 110)
      if (s < 0.4) { schok = 0; bordEl.style.transform = '' }
      else bordEl.style.transform = `translate(${(Math.random() - 0.5) * 2 * s}px,${(Math.random() - 0.5) * 2 * s}px) rotate(${(Math.random() - 0.5) * s * 0.12}deg)`
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cel * spel.b, cel * spel.h)
    // de vakjes en de aarde
    for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) {
      const c = cellen[y * spel.b + x]
      if (!c || c.gat) continue
      ctx.fillStyle = (x + y) % 2 ? 'rgba(40,28,52,.88)' : 'rgba(52,36,66,.88)'
      ctx.fillRect(x * cel, y * cel, cel, cel)
      if (c.aarde) { ctx.save(); ctx.translate(x * cel, y * cel); Teken.aarde(ctx, cel, c.aarde, x * 7 + y); ctx.restore() }
    }
    // rand om het bord
    ctx.strokeStyle = 'rgba(160,112,60,.9)'; ctx.lineWidth = 2
    for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) {
      const c = cellen[y * spel.b + x]; if (!c || c.gat) continue
      const leeg = (xx, yy) => { const d = cellen[yy * spel.b + xx]; return xx < 0 || yy < 0 || xx >= spel.b || yy >= spel.h || !d || d.gat }
      ctx.beginPath()
      if (leeg(x, y - 1)) { ctx.moveTo(x * cel, y * cel); ctx.lineTo(x * cel + cel, y * cel) }
      if (leeg(x, y + 1)) { ctx.moveTo(x * cel, y * cel + cel); ctx.lineTo(x * cel + cel, y * cel + cel) }
      if (leeg(x - 1, y)) { ctx.moveTo(x * cel, y * cel); ctx.lineTo(x * cel, y * cel + cel) }
      if (leeg(x + 1, y)) { ctx.moveTo(x * cel + cel, y * cel); ctx.lineTo(x * cel + cel, y * cel + cel) }
      ctx.stroke()
    }
    // hint en keuze
    const kader = (p, kleur, dik) => { if (!p) return; ctx.strokeStyle = kleur; ctx.lineWidth = dik; ctx.beginPath(); ctx.roundRect(p.x * cel + 2, p.y * cel + 2, cel - 4, cel - 4, cel * 0.18); ctx.stroke() }
    if (hint && !bezig && nu() > hintTijd) { const a = 0.5 + 0.5 * Math.sin(t * 6); for (const p of hint) kader(p, `rgba(253,230,138,${a})`, 3) }
    kader(cursor, 'rgba(192,132,252,.9)', 2)
    kader(gekozen, '#fde68a', 4)
    // de stenen (en karretjes), van onder naar boven zodat vallende stenen netjes over elkaar gaan
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, cel * spel.b, cel * spel.h); ctx.clip()
    for (const st of stukken.values()) {
      if (st.alpha <= 0.01) continue
      ctx.save()
      ctx.globalAlpha = st.alpha
      ctx.translate(st.x * cel + cel / 2, st.y * cel + cel / 2); ctx.scale(st.schaal, st.schaal)
      if (st.plof) {   // geland: even plat en weer terug
        const f = (nu() - st.plof) / 260
        if (f >= 1) st.plof = 0
        else { const q = Math.sin(f * Math.PI * 2) * (1 - f) * 0.2; ctx.translate(0, cel / 2); ctx.scale(1 + q, 1 - q); ctx.translate(0, -cel / 2) }
      }
      ctx.translate(-cel / 2, -cel / 2)
      const c = gecached(st)
      if (c) ctx.drawImage(c, 0, 0, cel, cel); else Teken.stuk(ctx, st, cel, t)
      ctx.restore()
    }
    // af en toe fonkelt er een steen
    if (!rustig() && !bezig) {
      const beurt = Math.floor(t / 0.8), f = (t / 0.8) % 1, st = [...stukken.values()][(beurt * 7919) % Math.max(1, stukken.size)]
      if (st && !st.kar) glans(ctx, (st.x + 0.66) * cel, (st.y + 0.3) * cel, cel * 0.3 * Math.sin(f * Math.PI), f * 1.5)
    }
    ctx.restore()
    // obstakels bovenop (steen in rots, stut) en de blokken
    for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.b; x++) {
      const c = cellen[y * spel.b + x]; if (!c || c.gat) continue
      ctx.save(); ctx.translate(x * cel, y * cel)
      if (c.blok) Teken.rotsblok(ctx, cel, c.blok.soort, c.blok.hp, x * 3 + y * 5 + 1)
      if (c.korst) Teken.korst(ctx, cel, c.korst, x + y)
      if (c.stut) Teken.stut(ctx, cel)
      ctx.restore()
    }
    // effecten: boorstraal, TNT-flits, nucleaire golf
    effecten.teken(ctx, { vlieg: (ctx, e, f) => {   // een vleermuis met een boogje naar zijn doel, met een boor of TNT onder zich
      const g = f * f * (3 - 2 * f), dx = e.naar.x - e.x, dy = e.naar.y - e.y
      const px = (e.x + dx * g) * cel, py = (e.y + dy * g - Math.sin(f * Math.PI) * 0.9) * cel, groot = 1 + 0.35 * Math.sin(f * Math.PI)
      ctx.save(); ctx.translate(px + cel / 2, py + cel / 2); ctx.scale(groot, groot); ctx.translate(-cel / 2, -cel / 2)
      if (e.lading) { ctx.save(); ctx.translate(cel * 0.2, cel * 0.5); Teken.stuk(ctx, { k: e.k, sp: e.lading }, cel * 0.6, t); ctx.restore() }
      Teken.vleermuis(ctx, e.k, cel, t + e.x, true); ctx.restore()
    }, '*': (ctx, e, f) => {
      ctx.save()
      const cx = e.x * cel + cel / 2, cy = e.y * cel + cel / 2
      if (e.soort === 'boorH' || e.soort === 'boorV' || e.soort === 'kruis' || e.soort === 'kruis3') {
        // twee boren schieten vanuit het midden naar de randen, met een gloeiend spoor
        const dik = cel * (e.soort === 'kruis3' ? 2.6 : 0.75) * (1 - f * 0.7), ver = Math.min(1, f * 1.7) * Math.max(spel.b, spel.h) * cel
        const straal = richting => {
          ctx.save(); ctx.translate(cx, cy); if (richting === 'V') ctx.rotate(Math.PI / 2)
          ctx.globalAlpha = 1 - f
          for (const [kleur, d] of [['rgba(251,146,60,.55)', 1], ['rgba(253,224,71,.8)', 0.6], ['#fff', 0.25]]) { ctx.fillStyle = kleur; ctx.fillRect(-ver, -dik * d / 2, ver * 2, dik * d) }
          ctx.globalAlpha = 1
          for (const kant of [-1, 1]) { ctx.save(); ctx.translate(kant * ver, 0); const m = cel * 1.15; ctx.translate(-m / 2, -m / 2); Teken.stuk(ctx, { k: e.k ?? 3, sp: 'boorH' }, m, t * 6); ctx.restore() }
          ctx.restore()
        }
        if (e.soort !== 'boorV') straal('H')
        if (e.soort !== 'boorH') straal('V')
      } else {
        const groot = e.soort === 'nuke' || e.soort === 'alles' ? Math.max(spel.b, spel.h) * cel : e.soort === 'groot' ? cel * 3 : cel * 1.8
        const r = groot * (0.3 + f)
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        const kl = e.soort === 'nuke' || e.soort === 'alles' ? '190,242,100' : '251,146,60'
        g.addColorStop(0, `rgba(255,255,220,${1 - f})`); g.addColorStop(0.4, `rgba(${kl},${0.8 * (1 - f)})`); g.addColorStop(1, `rgba(${kl},0)`)
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
        // de schokgolf
        ctx.globalAlpha = 1 - f; ctx.strokeStyle = '#fff'; ctx.lineWidth = cel * 0.16 * (1 - f) + 1
        ctx.beginPath(); ctx.arc(cx, cy, groot * (0.2 + f * 1.1), 0, Math.PI * 2); ctx.stroke()
      }
      ctx.restore()
    } })
    // deeltjes
    deeltjes.teken(ctx, { deeltje: (ctx, d, f) => {
      const tt = (nu() - d.begin) / 1000
      ctx.globalAlpha = 1 - f; ctx.fillStyle = d.kleur
      // scherfjes die ronddraaien
      ctx.save(); ctx.translate(d.x + d.vx * tt, d.y + d.vy * tt + 420 * tt * tt); ctx.rotate(tt * d.vx * 0.08); const q = d.r * (1 - f * 0.4)
      ctx.beginPath(); ctx.moveTo(0, -q * 1.5); ctx.lineTo(q, 0); ctx.lineTo(0, q * 1.2); ctx.lineTo(-q, 0); ctx.closePath(); ctx.fill(); ctx.restore()
    } })
    ctx.globalAlpha = 1
  }
  // een glinstering (een ster met vier punten)
  function glans(g, x, y, m, draai = 0) {
    if (m <= 0.5) return
    g.save(); g.translate(x, y); g.rotate(draai); g.fillStyle = '#fff'; g.beginPath()
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, q = i % 2 ? m * 0.2 : m; g.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
    g.closePath(); g.fill(); g.restore()
  }
  // ---- het doek vooraan ----
  const opScherm = (x, y) => ({ x: bordEl.offsetLeft + (x + 0.5) * cel, y: bordEl.offsetTop + (y + 0.5) * cel })
  function groteTekst(g, tekst, x, y, maatT, kleur, breed) {
    g.font = `900 ${Math.round(maatT)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
    const w = g.measureText(tekst).width, s = Math.min(1, breed / Math.max(1, w))
    g.save(); g.translate(x, y); g.scale(s, s)
    g.lineWidth = maatT * 0.22; g.strokeStyle = '#3b0764'; g.strokeText(tekst, 0, maatT * 0.05)
    const v = g.createLinearGradient(0, -maatT / 2, 0, maatT / 2); v.addColorStop(0, '#fff'); v.addColorStop(0.45, kleur[0]); v.addColorStop(1, kleur[1])
    g.fillStyle = v; g.fillText(tekst, 0, 0); g.restore()
  }
  const TEKENAARS = {
    flits: (g, e, f) => { g.globalAlpha = e.sterk * (1 - f); g.fillStyle = e.kleur; g.fillRect(0, 0, doos.clientWidth, doos.clientHeight); g.globalAlpha = 1 },
    // COMBO ×3: knalt groot binnen, veert en vervaagt
    knal: (g, e, f) => {
      const s = f < 0.18 ? 0.3 + f / 0.18 * 1.0 : 1 + 0.3 * Math.exp(-(f - 0.18) * 16) * Math.cos((f - 0.18) * 40)
      g.save(); g.globalAlpha = f > 0.75 ? (1 - f) * 4 : 1; g.translate(e.x, e.y - f * 14); g.rotate(e.scheef); g.scale(s, s)
      groteTekst(g, e.tekst, 0, 0, e.maat, e.kleur, doos.clientWidth * 0.88)
      if (e.onder) groteTekst(g, e.onder, 0, e.maat * 0.85, e.maat * 0.55, ['#fef08a', '#f59e0b'], doos.clientWidth * 0.88)
      g.restore()
    },
    // een steen vliegt met een boog naar zijn doel bovenin
    naarDoel: (g, e, f) => {
      const u = f * f, bx = (e.x + e.naar.x) / 2 + e.boog, by = (e.y + e.naar.y) / 2, px = (1 - u) * (1 - u) * e.x + 2 * u * (1 - u) * bx + u * u * e.naar.x, py = (1 - u) * (1 - u) * e.y + 2 * u * (1 - u) * by + u * u * e.naar.y
      const m = cel * (0.95 - 0.4 * u)
      g.save(); g.translate(px - m / 2, py - m / 2)
      if (e.k != null) Teken.edelsteen(g, e.k, m); else { g.translate(m / 2, m / 2); glans(g, 0, 0, m * 0.4, f * 8) }
      g.restore()
    },
    snipper: (g, e, f) => {
      const tt = f * e.duur / 1000
      g.save(); g.globalAlpha = f > 0.8 ? (1 - f) * 5 : 1; g.translate(e.x + e.vx * tt + Math.sin(tt * 5 + e.d) * 12, e.y + e.vy * tt + 330 * tt * tt); g.rotate(e.d + tt * 6); g.scale(1, Math.cos(tt * 9 + e.d))
      g.fillStyle = e.kleur; g.fillRect(-e.r, -e.r * 0.6, e.r * 2, e.r * 1.2); g.restore()
    },
  }
  let voorLeeg = true
  function tekenVoor() {
    if (!vooraan.bezig()) { if (!voorLeeg) { voorCtx.setTransform(1, 0, 0, 1, 0, 0); voorCtx.clearRect(0, 0, voor.width, voor.height); voorLeeg = true } return }
    voorLeeg = false
    voorCtx.setTransform(dpr, 0, 0, dpr, 0, 0); voorCtx.clearRect(0, 0, doos.clientWidth, doos.clientHeight)
    vooraan.teken(voorCtx, TEKENAARS)
  }
  function confetti(n, vanBoven = false) {
    if (rustig()) n = Math.round(n / 4)
    const b = doos.clientWidth, h = doos.clientHeight, goud = ['#fef08a', '#fbbf24', '#f59e0b']
    for (let i = 0; i < n; i++) vooraan.voeg({ soort: 'snipper', x: vanBoven ? Math.random() * b : i % 2 ? -5 : b + 5, y: vanBoven ? -20 - Math.random() * 80 : h * 0.55, vx: vanBoven ? 0 : (i % 2 ? 1 : -1) * (80 + Math.random() * 330), vy: vanBoven ? 60 : -250 - Math.random() * 420, d: Math.random() * 6, r: 4 + Math.random() * 4,
      kleur: vanBoven ? goud[i % 3] : Teken.KLEUR[i % 6][1], duur: 1700 + Math.random() * 900, wacht: Math.random() * (vanBoven ? 700 : 250) })
  }
  const knal = (tekst, kleur, o = {}) => vooraan.voeg({ soort: 'knal', tekst, kleur, x: bordEl.offsetLeft + bordEl.offsetWidth / 2, y: bordEl.offsetTop + bordEl.offsetHeight * 0.26, maat: 40, scheef: rustig() ? 0 : (Math.random() - 0.5) * 0.16, duur: 1000, ...o })
  // de punten lopen op
  const toonGetal = n => Math.round(n).toLocaleString((window.T && window.T.locale) || 'nl-NL')
  function loopScore() {
    if (scoreToon === score) return
    scoreToon = score - scoreToon < 3 ? score : scoreToon + (score - scoreToon) * 0.14
    scoreEl.textContent = toonGetal(scoreToon)
  }
  function toonKoorts() {
    const aan = spel.koortsZetten > 0
    muziek.laag(aan && !spel.klaar ? 'goud' : null)   // goudkoorts: trommels en rinkelende munten erbij
    doos.classList.toggle('koorts', aan)
    $('.mijn-koorts i').style.width = (aan ? spel.koortsZetten / M.KOORTS.zetten : spel.koorts / M.KOORTS.vol) * 100 + '%'
    $('.mijn-koorts span').textContent = aan ? '🔥 ×2 ' + T('punten') + ' · ' + T('nog {n}×', { n: spel.koortsZetten }) : '⛏️ ' + T('Goudkoorts')
  }

  function spat(x, y, kleur, n = 11) {
    if (rustig()) n = Math.ceil(n / 3)
    if (doos.classList.contains('koorts')) kleur = Math.random() < 0.5 ? '#fbbf24' : kleur
    const cx = x * cel + cel / 2, cy = y * cel + cel / 2
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 70 + Math.random() * 220; deeltjes.voeg({ soort: 'deeltje', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: cel * (0.05 + Math.random() * 0.06), kleur, duur: 450 + Math.random() * 250 }) }
  }
  let raf = 0
  const lus = () => { if (!doos.isConnected) return; teken(); tekenVoor(); loopScore(); raf = requestAnimationFrame(lus) }

  // ---- de bovenbalk ----
  // een icoon buiten het bord: getekend, en nog een keer zodra de plaatjes geladen zijn
  function icoon(c, tekenen) {
    const g = c.getContext('2d')
    const doe = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(2, 2); g.save(); tekenen(g); g.restore() }
    if (!Teken.plaatjesKlaar()) { doe(); Teken.laadPlaatjes(doe) } else doe()
    return c
  }
  function doelIcoon(d, m = 28) {
    const c = document.createElement('canvas'); c.width = c.height = Math.round(m * 2)
    return icoon(c, g => {
      if (d.soort === 'kleur') Teken.edelsteen(g, d.k, m)
      else if (d.soort === 'blok') Teken.rotsblok(g, m, 'rots', 1, 3)
      else if (d.soort === 'korst') { Teken.edelsteen(g, 2, m); Teken.korst(g, m, 1, 1) }
      else if (d.soort === 'aarde') Teken.aarde(g, m, 1, 2)
      else if (d.soort === 'kar') Teken.karretje(g, m)
    })
  }
  function doelTekst(d) {
    if (d.soort === 'kleur') return T('Verzamel {n}', { n: d.tot }) + ' ' + T(KLEURNAMEN[d.k])
    if (d.soort === 'blok') return T('Sla alle rotsblokken en graniet kapot')
    if (d.soort === 'korst') return T('Haal alle stenen uit de rots en alle stutten weg')
    if (d.soort === 'aarde') return T('Graaf alle aarde weg')
    return d.tot === 1 ? T('Breng het karretje naar beneden') : T('Breng {n} karretjes naar beneden', { n: d.tot })
  }
  let kopBeurt = 0
  function kop() {
    if (!spel) return
    kopBeurt++
    $('.mijn-vak').classList.toggle('laatste', spel.zetten <= 3 && !spel.klaar)
    toonKoorts()
    $('.mijn-levelnaam').textContent = T('Level {n}', { n: spel.nummer })
    $('.mijn-zetten').textContent = spel.zetten
    const lijst = $('.mijn-doelen'); lijst.innerHTML = ''
    for (const d of M.doelenStand(spel)) {
      const el = document.createElement('div'); el.className = 'mijn-doel' + (d.over === 0 ? ' klaar' : ''); el.dataset.doel = d.soort + (d.k ?? ''); el.dataset.over = d.over
      el.appendChild(doelIcoon(d)); const b = document.createElement('b'); b.textContent = d.over === 0 ? '✓' : d.over; el.appendChild(b)
      el.title = doelTekst(d); lijst.appendChild(el)
    }
  }
  // wat je nodig hebt, vliegt naar het doel bovenin; daar telt het af met een tikje
  function naarDoelen(golf) {
    const r0 = doos.getBoundingClientRect()
    let i = 0
    for (const [sleutel, p, k] of [...golf.weg.map(w => ['kleur' + w.k, w, w.k]), ...golf.blok.map(w => ['blok', w]), ...[...golf.korst, ...golf.stut].map(w => ['korst', w]), ...golf.aarde.map(w => ['aarde', w])]) {
      const el = $(`.mijn-doel[data-doel="${sleutel}"]`)
      if (!el || +el.dataset.over <= 0) continue
      const c = el.firstChild.getBoundingClientRect(), duur = 480 + Math.min(i, 14) * 35, beurt = kopBeurt, nr = i++
      if (nr < 24) vooraan.voeg({ soort: 'naarDoel', ...opScherm(p.x, p.y), k, naar: { x: c.left - r0.left + c.width / 2, y: c.top - r0.top + c.height / 2 }, boog: (Math.random() - 0.5) * 160, duur })
      setTimeout(() => {
        if (beurt !== kopBeurt || !doos.isConnected) return
        const over = Math.max(0, +el.dataset.over - 1); el.dataset.over = over
        el.lastChild.textContent = over || '✓'; el.classList.toggle('klaar', !over)
        if (nr < 10) GELUID.doel(nr)
        if (!rustig() && el.animate) el.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 180 })
      }, duur)
    }
  }
  function toonMelding(tekst, ms = 900) {
    melding.textContent = tekst; melding.style.opacity = '1'
    if (!rustig() && melding.animate) melding.animate([{ transform: 'scale(.3) rotate(-6deg)' }, { transform: 'scale(1.3) rotate(3deg)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' })
    clearTimeout(toonMelding.t); toonMelding.t = setTimeout(() => { melding.style.opacity = '0' }, ms)
  }

  // ---- lagen ----
  // spellaag.js: knoppen [tekst, doe, licht]; extra = de levelkaart (in .mijn-extra)
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'mijn-knop', extra: '.mijn-extra', opKnop: ontgrendel })
  const toonLaag = (kop, tekst, knoppen, extra) => spellaag.toon(kop, tekst, knoppen, { extra })
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()

  // ---- muziek: begint na je eerste tik; aan en uit met 🎵 in het ☰-menu (window.fibroSpelItem) ----
  const muziek = maakLusMuziek({ map: './assets/edelmijn/', stukken: MUZIEK, luid: 0.22, laagLuid: 0.2 })
  let muziekAan = true
  try { muziekAan = (localStorage.getItem(MUZIEKKEUS) || (localStorage.getItem('fibro_titelmuziek') === 'uit' ? 'uit' : 'aan')) !== 'uit' } catch (e) { }
  muziek.zet(muziekAan)
  const muziekKnop = { icoon: '🎵', tekst: () => T(muziekAan ? 'Muziek uitzetten' : 'Muziek aanzetten'), doe() {
    muziekAan = !muziekAan; ontgrendel(); muziek.zet(muziekAan)
    try { localStorage.setItem(MUZIEKKEUS, muziekAan ? 'aan' : 'uit') } catch (e) { }
  } }
  window.fibroSpelItem = muziekKnop
  const sterrenTekst = n => '★'.repeat(n) + '☆'.repeat(3 - n)

  function toonKaart() {
    const k = document.createElement('div'); k.className = 'mijn-kaart'
    for (const st of STUKKEN) {
      const blok = document.createElement('div'); blok.className = 'mijn-stuk'
      const h = document.createElement('h3'); h.textContent = '⛏️ ' + T(st.naam); blok.appendChild(h)
      const r = document.createElement('div'); r.className = 'mijn-levels'
      for (let n = st.van; n <= st.tot; n++) {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.level = n
        const best = voortgang.best[n]
        b.innerHTML = '<span></span><small></small>'
        b.firstChild.textContent = n > voortgang.gehaald + 1 ? '🔒' : n
        b.lastChild.textContent = best ? sterrenTekst(best.sterren) : ''
        if (best) b.classList.add('gehaald')
        if (n === Math.min(LEVELS.length, voortgang.gehaald + 1)) b.classList.add('nu')
        b.disabled = n > voortgang.gehaald + 1
        b.onclick = e => { e.stopPropagation(); kaartGeluid.tik(); toonStart(n) }
        r.appendChild(b)
      }
      blok.appendChild(r); k.appendChild(blok)
    }
    muziek.laag(null); muziek.speel(muziekVan(Math.min(LEVELS.length, voortgang.gehaald + 1)))
    toonLaag('⛏️ ' + T('Edelmijn'), T('Totaal {n} ⭐', { n: totaalSterren(voortgang) }), [], k)
    const nuKnop = k.querySelector('button.nu'); if (nuKnop) setTimeout(() => { laag.scrollTop = Math.max(0, nuKnop.offsetTop - laag.clientHeight / 2) }, 0)
  }
  function toonStart(n) {
    const lv = LEVELS[n - 1]
    muziek.laag(null); muziek.speel(muziekVan(n))
    const proef = M.nieuwSpel(lv, Math.random)
    const lijst = document.createElement('div'); lijst.className = 'mijn-lijst'
    for (const d of M.doelenStand(proef)) { const r = document.createElement('div'); r.appendChild(doelIcoon(d, 36)); const s = document.createElement('span'); s.textContent = doelTekst(d); r.appendChild(s); lijst.appendChild(r) }
    const best = voortgang.best[n]
    toonLaag(T('Level {n}', { n }) + ' · ' + T(stukVan(n).naam), T('In {n} zetten', { n: lv.zetten }) + (best ? '  ·  ' + sterrenTekst(best.sterren) : ''),
      [['▶ ' + T('Spelen'), () => begin(n, proef)], ['🗺️ ' + T('Kaart'), toonKaart, true]], lijst)
  }
  // een icoon van een speciale steen (voor de spelregels)
  function steenIcoon(sp, m = 36, k = 4) {
    const c = document.createElement('canvas'); c.width = c.height = m * 2
    return icoon(c, g => Teken.stuk(g, { k, sp }, m, 0.4))
  }
  function regelLijst() {
    const lijst = document.createElement('div'); lijst.className = 'mijn-lijst'
    const rij = (iconen, naam, tekst) => {
      const r = document.createElement('div'), p = document.createElement('span'), s = document.createElement('span'); p.className = 'mijn-paar'
      p.append(...iconen)
      if (naam) { const b = document.createElement('b'); b.textContent = naam + ' '; s.appendChild(b) }
      s.append(tekst); r.append(p, s); lijst.appendChild(r)
    }
    const zin = t => { const h = document.createElement('span'); h.style.fontWeight = '800'; h.style.lineHeight = '1.4'; h.textContent = t; lijst.appendChild(h) }
    zin(T('Wissel twee stenen naast elkaar door te vegen of op allebei te tikken. Drie of meer van dezelfde kleur op een rij verdwijnen. Op de computer: pijltjes en Enter.'))
    rij([steenIcoon('boorH')], '', T('4 op een rij: een boor. Die boort een hele rij of kolom weg.'))
    rij([steenIcoon('tnt')], '', T('Een L- of T-vorm: TNT. Die blaast 3 bij 3 op.'))
    rij([steenIcoon('nuke')], '', T('5 op een rij: nucleair. Wissel hem met een steen en alle stenen van die kleur verdwijnen.'))
    rij([steenIcoon('vleermuis')], '', T('Een vierkant van 2 bij 2: een vleermuis. Die vliegt naar iets wat je nodig hebt voor je doel.'))
    const vuur = document.createElement('span'); vuur.textContent = '🔥'; vuur.style.cssText = 'font-size:28px;width:36px;text-align:center'
    rij([vuur], T('Goudkoorts!'), T('elke steen die weggaat vult de balk. Vol: je volgende 3 zetten tellen de punten dubbel.'))
    zin(T('Dubbele klappen: wissel twee speciale stenen met elkaar. Elk paar doet iets anders!'))
    for (const [naam, paar, tekst] of Object.values(KLAP)) rij(paar.map((sp, i) => steenIcoon(sp, 32, i ? 1 : 4)), T(naam), T(tekst))
    return lijst
  }
  function toonRegels() {
    toonLaag('❓ ' + T('Spelregels'), [
      T('In de mijn: rotsblokken en graniet (twee klappen) gaan kapot door een match ernaast. Een steen in rots zit vast en komt los als hij zelf in een match zit. Een houten stut gaat weg door een match ernaast. Aarde graaf je weg met een match erop. Mijnkarretjes laat je naar beneden zakken.'),
      T('Haal de doelen voordat je zetten op zijn. Zetten die over zijn worden bonuspunten. Meer punten = meer sterren.'),
      T('De muziek verandert als je dieper komt. Je zet hem aan of uit met 🎵 in het ☰-menu.'),
      T('Gebaseerd op match3 van remarkablegames (MIT-licentie). De mijn, de stenen en de levels zijn van Stekky.'),
    ].join('\n\n'), [[spel && !spel.klaar ? T('Terug naar het spel') : '🗺️ ' + T('Kaart'), () => { if (spel && !spel.klaar) sluitLaag(); else toonKaart() }]], regelLijst())
  }

  // ---- een level spelen ----
  function begin(n, klaarGezet) {
    level = LEVELS[n - 1]
    spel = klaarGezet || M.nieuwSpel(level, Math.random)
    gekozen = null; cursor = null; hint = null; bezig = false
    stukken.clear(); effecten.leeg(); deeltjes.leeg(); vooraan.leeg()
    score = spel.punten; scoreToon = -1; tempo = 1; slaOver = false; schok = 0; bordEl.style.transform = ''
    sluitLaag(); maat(); vanSnapshot(M.momentopname(spel)); kop()
    muziek.speel(muziekVan(n)); muziek.laag(null)
    // de stenen vallen binnen
    for (const st of stukken.values()) { const y = st.y; st.y = y - spel.h - 1; st.valt = true; tween(st, { y }, 380 + y * 40, 'uit') }
    zetHint()
    kaartGeluid.schud()
  }
  function zetHint() { hint = spel && !spel.klaar ? M.eenZet(spel) : null; hintTijd = nu() + 6000 }

  async function speelZet(a, b) {
    if (bezig || !spel || spel.klaar) return
    const r = M.zet(spel, a, b, Math.random)
    bezig = true; gekozen = null
    const sa = [...stukken.values()].find(s => Math.round(s.x) === a.x && Math.round(s.y) === a.y && !s.tween)
    const sb = [...stukken.values()].find(s => Math.round(s.x) === b.x && Math.round(s.y) === b.y && !s.tween)
    GELUID.wissel()
    if (sa) tween(sa, { x: b.x, y: b.y }, 150); if (sb) tween(sb, { x: a.x, y: a.y }, 150)
    await wacht(160)
    if (!r.ok) {
      GELUID.nee(); tril(15)
      if (sa) tween(sa, { x: a.x, y: a.y }, 150); if (sb) tween(sb, { x: b.x, y: b.y }, 150)
      await wacht(160); bezig = false; return
    }
    spel = r.spel
    $('.mijn-zetten').textContent = spel.zetten
    for (const ronde of r.rondes) await speelRonde(ronde)
    tempo = 1
    if (r.rondes.length >= 3) knal(T(['Lekker!', 'Geweldig!', 'Explosief!', 'Onstuitbaar!'][Math.min(3, r.rondes.length - 3)]), ['#86efac', '#16a34a'], { y: bordEl.offsetTop + bordEl.offsetHeight * 0.72, maat: 36 })
    score = spel.punten - (spel.bonus || 0)
    vanSnapshot(M.momentopname(spel)); kop()
    if (spel.koortsStart) {
      spel.koortsStart = false; melding.style.opacity = '0'
      GELUID.koorts(); tril([30, 30, 30, 30, 120]); schud(9); flits('#fde047', 0.4); confetti(70, true)
      knal(T('Goudkoorts!'), ['#fef08a', '#f59e0b'], { onder: '×2 ' + T('punten'), maat: 54, duur: 1500, y: bordEl.offsetTop + bordEl.offsetHeight * 0.45 })
    }
    if (!spel.klaar && spel.zetten <= 3) GELUID.weinig()
    if (spel.geschud) { toonMelding(T('Geschud!')); spel.geschud = false; for (const st of stukken.values()) { st.schaal = 0.2; tween(st, { schaal: 1 }, 400, 'terug') } }
    bezig = false
    if (M.gewonnen(spel)) return gewonnen()
    if (M.verloren(spel)) return verloren()
    zetHint()
  }
  async function speelRonde(ronde, vuurwerk = false) {
    // hoe langer de reeks, hoe sneller en hoger; vanaf de tweede match: COMBO ×2, ×3, ...
    if (!vuurwerk) {
      tempo = Math.max(0.68, 1 - 0.07 * (ronde.keer - 1))
      if (ronde.keer >= 2) {
        knal('COMBO ×' + ronde.keer, [['#7dd3fc', '#2563eb'], ['#f0abfc', '#c026d3'], ['#fdba74', '#ea580c'], ['#fda4af', '#e11d48']][Math.min(3, ronde.keer - 2)], { maat: Math.min(62, 32 + ronde.keer * 6), duur: 850 })
        GELUID.combo(ronde.keer); schud(Math.min(8, ronde.keer))
      }
      score += ronde.punten
      if (ronde.weg.length) {   // de punten springen uit het midden van wat er wegging
        const n = ronde.weg.length, p = opScherm(ronde.weg.reduce((t, w) => t + w.x, 0) / n, ronde.weg.reduce((t, w) => t + w.y, 0) / n)
        vooraan.getal(p.x, p.y, '+' + toonGetal(ronde.punten), doos.classList.contains('koorts') ? '#fde047' : '#fff', { grootte: Math.min(46, 20 + Math.sqrt(ronde.punten) * 0.7), duur: 950 })
      }
    }
    // 0. een dubbele klap: melding, geluid; bij een "regen" veranderen eerst alle stenen van die kleur
    const klap = KLAP[ronde.combo]
    if (klap) { toonMelding(T(klap[0]), 1300); klap[3](); muziek.demp(900); tril(klap[4]) }
    if (ronde.verandert.length) {
      for (const v of ronde.verandert) { const st = stukken.get(v.id); if (st) { st.sp = v.sp; st.schaal = 0.4; tween(st, { schaal: 1 }, 260, 'terug') } }
      await even(480)
    }
    // 1. weg: stenen spatten uit elkaar, speciale stenen gaan af, obstakels krijgen een klap. In golven: wat een vleermuis
    //    raakt, gebeurt pas als hij aankomt (golf 1, 2, ...)
    const golven = Math.max(0, ...ronde.vluchten.map(v => v.golf + 1))
    for (let golf = 0; golf <= golven; golf++) {
      const nuVan = lijst => lijst.filter(p => p.golf === golf)
      const weg = nuVan(ronde.weg), blok = nuVan(ronde.blok), korst = nuVan(ronde.korst), stut = nuVan(ronde.stut), aarde = nuVan(ronde.aarde)
      const eff = nuVan(ronde.effecten), vluchten = nuVan(ronde.vluchten)
      let groot = 0
      for (const w of weg) {
        const st = stukken.get(w.id)
        if (st) tween(st, { schaal: 0, alpha: 0 }, 200, 'in')
        if (Number.isInteger(w.k)) spat(w.x, w.y, Teken.KLEUR[w.k][1])
      }
      for (const e of eff) {
        effecten.voeg({ ...e, duur: e.soort === 'nuke' || e.soort === 'alles' ? 700 : 420 })
        const w = e.soort === 'nuke' || e.soort === 'alles' ? 3 : e.soort === 'tnt' || e.soort === 'groot' ? 2 : 1
        groot = Math.max(groot, w)
      }
      for (const p of [...blok, ...korst, ...stut]) spat(p.x, p.y, stut.includes(p) ? '#a0703c' : '#a8a29e', 6)
      for (const p of aarde) spat(p.x, p.y, '#8a5a2b', 4)
      if (!vuurwerk) naarDoelen({ weg, blok, korst, stut, aarde })
      if (groot === 3) { schud(18); flits('#ecfccb', 0.55) } else if (groot === 2) { schud(11); flits('#fed7aa', 0.3) } else if (eff.length) schud(6); else if (weg.length > 4) schud(3)
      if (golf > 0) GELUID.land()
      if (weg.length) GELUID.pop(ronde.keer, weg.length)
      if (blok.length || korst.length || stut.length) GELUID.blok()
      // de dubbele klap heeft zijn eigen melding en geluid al gehad
      const zelf = klap && golf === 0
      if (groot === 3) { if (!zelf) { GELUID.nuke(); muziek.demp(1100); toonMelding(T('Nucleair!'), 1100); tril([60, 40, 120]) } }
      else if (groot === 2) { if (!zelf) { GELUID.tnt(); muziek.demp(450); if (!klap && !vuurwerk) toonMelding(T('TNT!')); tril([40, 30, 60]) } }
      else if (eff.length) { if (!zelf) { GELUID.boor(); if (!klap && !vuurwerk) toonMelding(T('Boor!')); tril(30) } }
      else if (vluchten.length && !klap) toonMelding(T('Vleermuis!'))
      for (const v of vluchten) effecten.voeg({ ...v, soort: 'vlieg', duur: VLIEGTIJD * tempo })
      if (vluchten.length) GELUID.vlieg()
      const pauze = groot === 3 ? 520 : 220
      await even(pauze)
      // de obstakels van deze golf zijn nu stuk
      const vak = p => cellen[p.y * spel.b + p.x]
      for (const p of blok) vak(p).blok = p.hp > 0 ? { soort: p.soort, hp: p.hp } : null
      for (const p of korst) vak(p).korst = p.over
      for (const p of stut) vak(p).stut = false
      for (const p of aarde) vak(p).aarde = p.over
      if (golf < golven) await even(Math.max(0, VLIEGTIJD - pauze))
    }
    // nieuwe speciale stenen verschijnen; de obstakels zoals ze nu zijn
    for (const n of ronde.nieuweSpeciaal) {
      const st = { id: n.id, x: n.x, y: n.y, k: n.k, sp: n.sp, schaal: 0.2, alpha: 1, tween: null }
      stukken.set(n.id, st); tween(st, { schaal: 1 }, 260, 'terug')
    }
    if (ronde.nieuweSpeciaal.length) GELUID.maak()
    for (const w of ronde.weg) if (!ronde.nieuweSpeciaal.some(n => n.id === w.id)) stukken.delete(w.id)
    cellen = ronde.bord.map(c => ({ ...c, s: null }))
    // 2. vallen
    let langst = 0
    const eind = new Map()
    ronde.bord.forEach((c, i) => { if (c.s) eind.set(c.s.id, c.s) })
    for (const v of ronde.val) {
      let st = stukken.get(v.id)
      const info = eind.get(v.id) || { k: 0 }
      if (!st) { st = { id: v.id, x: v.van.x, y: v.van.y, k: info.k, sp: info.sp, kar: info.kar, schaal: 1, alpha: 1, tween: null }; stukken.set(v.id, st) }
      else { st.x = v.van.x; st.y = v.van.y }
      const afstand = Math.max(1, v.naar.y - v.van.y), duur = 70 + 55 * afstand
      st.valt = true
      langst = Math.max(langst, duur)
      tween(st, { x: v.naar.x, y: v.naar.y }, duur, 'in')
    }
    if (ronde.karren.length) { GELUID.kar(); for (const k of ronde.karren) { const st = stukken.get(k.id); if (st) tween(st, { y: k.y + 1, alpha: 0 }, 400, 'in') } }
    await even(Math.max(langst, ronde.karren.length ? 400 : 0) + 30)
    if (langst) GELUID.plof()
    for (const st of stukken.values()) if (st.valt) { st.valt = false; st.plof = nu() }
    vanSnapshot(ronde.bord)
  }
  // De zetten die over zijn worden boren en TNT, en die gaan samen af (M.finale). Tikken = overslaan.
  async function vuurwerk(over) {
    if (over > 0 && !rustig()) {
      inFinale = true; bezig = true; tempo = 0.75
      const stop = () => { slaOver = true }
      doos.addEventListener('pointerdown', stop); window.addEventListener('keydown', stop); $('.mijn-overslaan').style.display = 'block'
      const f = M.finale(spel, Math.random)
      knal(T('Zetten over = vuurwerk!'), ['#fef08a', '#f59e0b'], { maat: 34, duur: 1300 })
      for (const [i, p] of f.start.entries()) {
        if (slaOver) break
        const st = stukken.get(p.id)
        if (st) { st.sp = p.sp; st.schaal = 0.3; tween(st, { schaal: 1 }, 240, 'terug') }
        const plek = opScherm(p.x, p.y); vooraan.getal(plek.x, plek.y, '+150', '#fde047', { grootte: 20 })
        $('.mijn-zetten').textContent = Math.max(0, over - i - 1); score += 150; GELUID.bonus(i); spat(p.x, p.y, '#fbbf24', 6)
        await even(110)
      }
      score = spel.punten; $('.mijn-zetten').textContent = 0
      await even(260)
      for (const ronde of f.rondes) { if (slaOver || !doos.isConnected) break; await speelRonde(ronde, true) }
      await even(200)
      doos.removeEventListener('pointerdown', stop); window.removeEventListener('keydown', stop); $('.mijn-overslaan').style.display = 'none'
      tempo = 1; slaOver = false; inFinale = false; bezig = false
    }
    score = spel.punten
  }
  async function gewonnen() {
    // eerst bewaren: wie tijdens het vuurwerk weggaat, houdt zijn sterren
    const over = Math.round((spel.bonus || 0) / 150)
    const n = spel.nummer, ster = M.sterren(spel)
    const oud = voortgang.best[n]
    if (!oud || spel.punten > oud.punten) voortgang.best[n] = { punten: spel.punten, sterren: Math.max(ster, oud ? oud.sterren : 0) }
    else if (ster > oud.sterren) oud.sterren = ster
    voortgang.gehaald = Math.max(voortgang.gehaald, n)
    bewaarVoortgang(voortgang)
    if (solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(totaalPunten(voortgang))   // je totaal: de beste punten van elk level
    await vuurwerk(over)
    if (!doos.isConnected) return
    muziek.laag(null); muziek.demp(1800); kaartGeluid.win(); tril([40, 40, 80, 40, 120]); confetti(110)
    for (let i = 0; i < ster; i++) setTimeout(() => { if (doos.isConnected && laagOpen()) GELUID.ster(i) }, 200 + i * 250)
    const sterren = document.createElement('div'); sterren.className = 'mijn-sterren'
    for (let i = 0; i < 3; i++) { const s = document.createElement('span'); s.textContent = i < ster ? '★' : '☆'; s.style.color = i < ster ? '#fde68a' : '#57534e'; s.style.animationDelay = (0.2 + i * 0.25) + 's'; sterren.appendChild(s) }
    const tekst = T('{n} punten', { n: spel.punten }) + (spel.bonus ? '\n' + T('Bonus voor {n} zetten over: {p}', { n: over, p: spel.bonus }) : '')
    if (n >= LEVELS.length) return toonLaag(T('Je hebt alle levels gehaald! 🏆'), tekst, [['🗺️ ' + T('Kaart'), toonKaart]], sterren)
    toonLaag(T('Level gehaald!'), tekst, [['▶ ' + T('Volgend level'), () => toonStart(n + 1)], ['↻ ' + T('Opnieuw'), () => toonStart(n), true], ['🗺️ ' + T('Kaart'), toonKaart, true]], sterren)
  }
  function verloren() {
    muziek.laag(null); muziek.demp(1500); kaartGeluid.verlies(); tril([40, 60, 40])
    const rest = M.doelenStand(spel).filter(d => d.over > 0).map(d => d.soort === 'kleur' ? d.over + ' ' + T(KLEURNAMEN[d.k]) : d.soort === 'kar' ? d.over + ' 🛒' : doelTekst(d)).join(', ')
    toonLaag(T('Geen zetten meer'), T('Nog te doen: {wat}', { wat: rest }), [['↻ ' + T('Opnieuw'), () => toonStart(spel.nummer)], ['🗺️ ' + T('Kaart'), toonKaart, true]])
  }

  // ---- besturen: vegen of twee keer tikken; toetsen ----
  const vakVan = e => { const r = bordEl.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / cel), y: Math.floor((e.clientY - r.top) / cel) } }
  const geldig = p => spel && p.x >= 0 && p.y >= 0 && p.x < spel.b && p.y < spel.h && !cellen[p.y * spel.b + p.x]?.gat
  let veeg = null
  bordEl.addEventListener('pointerdown', e => {
    if (bezig || laagOpen() || !spel || spel.klaar) return
    ontgrendel()
    const p = vakVan(e); if (!geldig(p)) return
    hintTijd = nu() + 6000
    veeg = { p, x: e.clientX, y: e.clientY, id: e.pointerId, klaar: false }
    try { bordEl.setPointerCapture(e.pointerId) } catch (er) {}
  })
  bordEl.addEventListener('pointermove', e => {
    if (!veeg || veeg.klaar || e.pointerId !== veeg.id) return
    const dx = e.clientX - veeg.x, dy = e.clientY - veeg.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cel * 0.35) return
    veeg.klaar = true
    const d = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) }
    const naar = { x: veeg.p.x + d.x, y: veeg.p.y + d.y }
    if (geldig(naar)) speelZet(veeg.p, naar)
  })
  bordEl.addEventListener('pointerup', e => {
    if (!veeg || e.pointerId !== veeg.id) return
    const v = veeg; veeg = null
    if (v.klaar) return
    // tikken: eerst een steen kiezen, dan een steen ernaast
    if (gekozen && Math.abs(gekozen.x - v.p.x) + Math.abs(gekozen.y - v.p.y) === 1) { const a = gekozen; gekozen = null; speelZet(a, v.p); return }
    gekozen = gekozen && gekozen.x === v.p.x && gekozen.y === v.p.y ? null : v.p
    if (gekozen) kaartGeluid.tik()
  })
  bordEl.addEventListener('pointercancel', () => { veeg = null })
  const RICHTING = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
  const toets = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (laagOpen()) { if (e.key === 'Enter' || e.key === ' ') { const b = laag.querySelector('.rij button'); if (b) { b.click(); e.preventDefault() } } else if (e.key === 'Escape' && spel && !spel.klaar) { sluitLaag(); e.preventDefault() } return }
    if (!spel || bezig || spel.klaar) return
    const r = RICHTING[e.key]
    if (r) {
      e.preventDefault(); hintTijd = nu() + 6000
      if (gekozen) { const naar = { x: gekozen.x + r[0], y: gekozen.y + r[1] }; const a = gekozen; gekozen = null; if (geldig(naar)) speelZet(a, naar); return }
      cursor = cursor || { x: Math.floor(spel.b / 2), y: Math.floor(spel.h / 2) }
      const n = { x: Math.max(0, Math.min(spel.b - 1, cursor.x + r[0])), y: Math.max(0, Math.min(spel.h - 1, cursor.y + r[1])) }
      cursor = n; return
    }
    if ((e.key === 'Enter' || e.key === ' ') && cursor) { e.preventDefault(); gekozen = gekozen ? null : { ...cursor } }
  }
  window.addEventListener('keydown', toets)
  $('.mijn-hulp').onclick = e => { e.stopPropagation(); if (!inFinale && !(bezig && spel && spel.klaar)) toonRegels() }   // niet tussen je laatste zet en de uitslag
  volger = volgMaat(doos, opMaat)
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); cancelAnimationFrame(raf); volger.stop(); window.removeEventListener('keydown', toets)
    if (window.fibroSpelItem === muziekKnop) delete window.fibroSpelItem
  }, 1000)
  const kijker = new MutationObserver(() => { if (!doos.isConnected) { kijker.disconnect(); muziek.stop() } })   // het spel dicht: meteen stil
  kijker.observe(document.body, { childList: true, subtree: true })

  raf = requestAnimationFrame(lus)
  // beginnen: na level 1 meteen de kaart, anders de uitleg van level 1
  if (voortgang.gehaald === 0) toonStart(1); else toonKaart()
  // voor de browsertest
  window.__mijn = { spel: () => spel, bezig: () => bezig, voortgang: () => voortgang, zet: speelZet, begin, M, LEVELS, stukken: () => stukken.size, plaatjes: Teken.plaatjesKlaar, inFinale: () => inFinale, muziek: muziek.staat }
}
