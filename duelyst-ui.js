// duelyst-ui.js - het scherm van OpenDuelyst ⚔️ (24 dec 2026, Marcel). De regels staan in duelyst.js, de kaarten in
// duelyst-kaarten.js. De plaatjes, animaties en arena's komen uit OpenDuelyst (CC0 1.0), zie assets/duelyst/.
//
// Kies je leger en een tegenstander (de computer: makkelijk, normaal, moeilijk, of samen op één telefoon). Ruil aan het
// begin tot 2 kaarten om. Tik op een kaart in je hand en dan op een vakje om hem te spelen. Tik op een eenheid van jou:
// wit = lopen, rood = aanvallen. ⏎ Vervang: een keer per beurt een kaart omruilen. 🩸 = de bloedspreuk van je generaal.
// Toetsen: E = einde beurt, Esc = niets kiezen, 1-6 = een kaart kiezen, B = bloedspreuk.
// Een potje blijft bewaard (fibro_duelyst_potje).
// 31 dec 2026: met een vriend zit delerkanaal.js ertussen. Speler 1 houdt de echte stand bij (duelyst-lijn.js) en bewaart
// hem op zijn toestel; speler 2 krijgt alleen zijn eigen kaarten, en stuurt alleen wat hij wil doen.
import * as S from './duelyst.js?v=1'
import { KAARTEN, GENERAAL } from './duelyst-kaarten.js?v=1'
import { LEGERS } from './duelyst-kaarten.js?v=1'
import { PLAATJES } from './duelyst-plaatjes.js?v=1'
import { openDecks, leesDecks, deckKlaar } from './duelyst-decks.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'
import { maakSpelLaag, kiesTegenstander as kiesTegenwie, beurtDoorgeven } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { maakSpelMuziek, MUZIEKREGEL } from './lusmuziek.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'
import { tekenFrame as spriteFrame, frameNu as spriteNu, animDuur as spriteDuur, wachtOpPlaatjes } from './spriteanimatie.js?v=1'
import { maakBeurtNet } from './beurtnet.js?v=1'
import { maakDelerKanaal, maakBewaarplek } from './delerkanaal.js?v=1'
import { geheim, doeStap, geldigeStand, aanZet } from './duelyst-lijn.js?v=1'
import { maakStapUitleg } from './stapuitleg.js?v=1'
import * as les from './duelyst-les.js?v=1'
import { maakEffecten, zwevendGetal } from './effecten.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))   // 30 dec 2026: wat van je vriend komt, blijft tekst
Object.assign(window.FIBRO_EN ||= {}, {
  'Even wachten': 'Hold on', 'Oké': 'OK', 'Het potje is weg. Kies allebei een deck.': 'The game is gone. Both pick a deck.',
  'Kies je leger': 'Choose your faction', 'je vriend': 'your friend', 'Wachten op {naam}…': 'Waiting for {naam}…', '{naam} kiest een deck.': '{naam} is choosing a deck.', '{naam} heeft een deck gekozen.': '{naam} has chosen a deck.', '{naam} ruilt kaarten om.': '{naam} is swapping cards.', 'Ander deck': 'Other deck', '{naam} wil nog een keer!': '{naam} wants to play again!', 'Er komt een {naam} uit': 'A {naam} will hatch', 'Gedispeld': 'Dispelled', 'Provoceer': 'Provoke', 'Vliegen': 'Flying', 'Afstand': 'Ranged', 'Dubbel': 'Celerity', 'Razernij': 'Frenzy', 'Knal': 'Blast', 'Rugsteek': 'Backstab', 'Krachtveld': 'Forcefield', 'Spreuk-immuun': 'Spell immune', 'Kan niet lopen': 'Can\'t move', 'Slaat niet terug': 'No counterattack', 'Vernietigt': 'Destroys', 'Niet tegen generaals': 'Not against Generals',
  'Decks: kies een kant-en-klaar deck of bouw er zelf een bij Mijn decks: je generaal en 39 kaarten van je leger of neutraal, max 3 dezelfde. Alle 299 kaarten van de basisset doen mee.': 'Decks: pick a ready-made deck or build your own under My decks: your General and 39 cards of your faction or neutral, max 3 of the same. All 299 cards of the core set are in.', 'Kies je deck': 'Choose your deck', 'Speler 2: kies je deck': 'Player 2: choose your deck', 'kant-en-klaar': 'ready-made', 'Mijn decks': 'My decks', 'Mijn deck': 'My deck', 'Bouw je eigen decks met alle kaarten': 'Build your own decks with all cards', 'Kies een doel voor de openingszet': 'Choose a target for the Opening Gambit', 'Kies een vakje voor de openingszet': 'Choose a square for the Opening Gambit', 'Deze kaart kun je niet vervangen': 'This card cannot be replaced', '{naam} is nu de generaal!': '{naam} is now the General!', 'Artefact kapot: {naam}': 'Artifact broken: {naam}', 'Speler 2: kies je leger': 'Player 2: choose your faction', 'Tegen wie?': 'Against whom?',
  'Makkelijk': 'Easy', 'Normaal': 'Normal', 'Moeilijk': 'Hard', 'Samen op één telefoon': 'Together on one phone',
  'Tegen de computer': 'Against the computer', 'Verder spelen': 'Continue', 'Nieuw spel': 'New game', 'Terug': 'Back',
  'Terug naar het spel': 'Back to the game', 'Spelregels': 'Rules', 'Opgeven': 'Give up', 'Einde beurt': 'End turn',
  'Vervang': 'Replace', 'Jij': 'You', 'Computer': 'Computer', 'Speler 1': 'Player 1', 'Speler 2': 'Player 2',
  'Ruil kaarten om': 'Mulligan', 'Tik op tot 2 kaarten die je wilt omruilen.': 'Tap up to 2 cards you want to swap.',
  'Klaar': 'Done', 'Omruilen ({n})': 'Swap ({n})', 'Houden': 'Keep',
  'Jouw beurt': 'Your turn', '{wie} is aan zet…': '{wie} is playing…', 'Beurt voor {wie}': 'Turn for {wie}',
  'Geef de telefoon aan {wie}.': 'Hand the phone to {wie}.', 'Ik ben er': 'I\'m ready', 'Gewonnen!': 'You won!', 'Verloren': 'You lost',
  '{wie} wint!': '{wie} wins!', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!', '{n} punten': '{n} points', 'Record {n}': 'Best {n}',
  '{b} beurten · {g} vijanden verslagen': '{b} turns · {g} enemies defeated',
  'Weet je het zeker? Dan wint de ander.': 'Are you sure? Then the other side wins.', 'Ja, opgeven': 'Yes, give up', 'Nee': 'No',
  'Te weinig mana': 'Not enough mana', 'Hier kan niets': 'Nothing to target', 'Geen plek naast je eenheden': 'No space next to your units',
  'Tik op een vakje': 'Tap a square', 'Waar moet hij heen?': 'Where should it go?', 'Bloedspreuk': 'Bloodbound Spell',
  'Bloedspreuk is nog niet klaar': 'Bloodbound Spell is not ready yet', 'Je hebt al vervangen deze beurt': 'You already replaced this turn',
  'Generaal': 'General', 'Minion': 'Minion', 'Spreuk': 'Spell', 'Artefact': 'Artifact', 'Neutraal': 'Neutral',
  'Klaar voor deze beurt': 'Done for this turn', 'Moet nog een beurt wachten': 'Must wait a turn', 'Verdoofd': 'Stunned',
  'Kaart verbrand: je hand is vol': 'Card burned: your hand is full', 'Deck: {n}': 'Deck: {n}', '+1 mana': '+1 mana',
  'Versla de generaal van de ander!': 'Defeat the enemy General!',
  'Twee generaals vechten op een veld van 9 bij 5. Wie de generaal van de ander op 0 leven krijgt, wint.':
    'Two Generals fight on a 9 by 5 battlefield. Bring the enemy General to 0 health to win.',
  'Mana: je begint met 2 (de tweede speler met 3) en krijgt er elke beurt 1 bij, tot 9. De blauwe vakjes zijn manabronnen: wie erop komt, krijgt 1 mana extra.':
    'Mana: you start with 2 (the second player with 3) and get 1 more every turn, up to 9. The blue squares are mana springs: step on one for 1 extra mana.',
  'Kaarten: tik op een kaart en dan op een vakje. Een minion komt naast een eenheid van jou en moet een beurt wachten. Een keer per beurt mag je een kaart vervangen. Aan het eind van je beurt trek je een kaart (hand max 6).':
    'Cards: tap a card, then a square. A minion is summoned next to one of your units and must wait a turn. Once per turn you may replace a card. At the end of your turn you draw a card (max 6 in hand).',
  'Eenheden: lopen 2 vakjes (niet door vijanden heen), dan aanvallen op een vakje ernaast (ook schuin). Wie aangevallen wordt, slaat terug als hij kan. Artefacten maken je generaal sterker en gaan 3 klappen mee.':
    'Units: move 2 squares (not through enemies), then attack an adjacent square (diagonals too). The defender strikes back if it can. Artifacts make your General stronger and last 3 hits.',
  'Sleutelwoorden: Provoceer (vijanden ernaast kunnen niet weg), Vliegen (overal heen), Snel (meteen aanvallen), Afstand (alles raken), Dubbel (twee keer), Knal (een hele rij), Rugsteek (van achteren), IJver (naast je generaal), Infiltreer (bij de ander), Groei, Dodenwacht, Laatste wens, Openingszet, Luchtlanding (overal neerzetten).':
    'Keywords: Provoke (adjacent enemies can\'t leave), Flying (anywhere), Rush (attack at once), Ranged (hit anything), Celerity (twice), Blast (a whole line), Backstab (from behind), Zeal (next to your General), Infiltrate (on the enemy side), Grow, Deathwatch, Dying Wish, Opening Gambit, Airdrop (summon anywhere).',
  'De bloedspreuk van je generaal (🩸) kost 1 mana. Hij is klaar in je 3e en 5e beurt, en vanaf je 7e beurt elke beurt.':
    'Your General\'s Bloodbound Spell (🩸) costs 1 mana. It is ready on your 3rd and 5th turn, and every turn from your 7th.',
  'Gebaseerd op OpenDuelyst van Counterplay Games (CC0: vrij te gebruiken). Kaarten, plaatjes en animaties komen van het origineel.':
    'Based on OpenDuelyst by Counterplay Games (CC0: free to use). Cards, art and animations come from the original.',
})
// de uitleg in stappen (duelyst-les.js)
Object.assign(window.FIBRO_EN, {
  'Jij bent de generaal links. Versla de generaal rechts: haal zijn leven (het rode bolletje) naar 0. De gele ring wijst steeds aan waar je tikt.': 'You are the General on the left. Defeat the General on the right: bring its health (the red dot) to 0. The yellow ring always shows where to tap.',
  'Tik op je generaal en dan op het blauwe vakje. Lopen mag 2 vakjes ver. Dit is een manabron: je krijgt 1 mana (💧) erbij.': 'Tap your General, then the blue square. You can move up to 2 squares. This is a mana spring: it gives you 1 extra mana (💧).',
  'Je staat nu naast hem. Tik weer op je generaal en dan op de vijand. Let op: hij slaat terug!': 'You are next to him now. Tap your General again, then the enemy. Watch out: he strikes back!',
  'Speel een kaart. Tik onderaan op {kaart} en dan op het vakje naast je generaal. Linksboven op de kaart staat hoeveel mana hij kost.': 'Play a card. Tap {kaart} at the bottom, then the square next to your General. The top left of the card shows how much mana it costs.',
  'Een nieuwe minion moet een beurt wachten. Je mana is op, dus tik op Einde beurt.': 'A new minion must wait a turn. You are out of mana, so tap End turn.',
  'De ander heeft een minion neergezet. Gebruik een spreuk: tik op {kaart} en dan op die minion.': 'The other side has summoned a minion. Use a spell: tap {kaart}, then that minion.',
  'Een kaart die je niet nodig hebt, mag je ruilen: één keer per beurt. Tik op {kaart} en dan op Vervang.': 'You may swap a card you don\'t need, once per turn. Tap {kaart}, then Replace.',
  'Dit is de bloedspreuk van je generaal. Hij kost 1 mana en is voor het eerst klaar in je 3e beurt.': 'This is your General\'s Bloodbound Spell. It costs 1 mana and is first ready on your 3rd turn.',
  '{kaart} mag nu ook iets doen. Tik op hem en dan op de generaal van de ander. Zo win je!': '{kaart} can act now too. Tap it, then the other General. That wins the game!',
})
for (const k of Object.values(KAARTEN)) if (k.tekst[0]) window.FIBRO_EN[k.tekst[0]] = k.tekst[1]
for (const l of LEGERS) { window.FIBRO_EN[l.naam] = l.en; if (l.uitleg) window.FIBRO_EN[l.uitleg[0]] = l.uitleg[1] }

const SLEUTEL = 'fibro_duelyst_potje'
const SLEUTELS = [['provoceer', 'Provoceer'], ['vliegen', 'Vliegen'], ['afstand', 'Afstand'], ['dubbel', 'Dubbel'], ['razernij', 'Razernij'], ['knal', 'Knal'], ['rugsteek', 'Rugsteek'], ['krachtveld', 'Krachtveld'], ['spreukImmuun', 'Spreuk-immuun'], ['kanNietLopen', 'Kan niet lopen'], ['geenTerugslag', 'Slaat niet terug'], ['vernietigBijSchade', 'Vernietigt'], ['nietTegenGeneraals', 'Niet tegen generaals']]
const KLEUR = ['#4fb7ff', '#ff5a6e']
const BASIS = new URL('./assets/duelyst/', import.meta.url).href

const GELUID = {
  stap: () => toon(200, 0.05, { type: 'triangle', luid: 0.02 }),
  kies: () => toon(740, 0.05, { type: 'square', luid: 0.018 }),
  slag: () => ruis(0.14, { van: 2600, naar: 500, q: 2, luid: 0.16 }),
  au: () => toon(140, 0.12, { naar: 80, type: 'sawtooth', luid: 0.04 }),
  dood: () => { ruis(0.5, { soort: 'lowpass', van: 900, naar: 80, luid: 0.25 }); toon(110, 0.4, { naar: 45, luid: 0.08 }) },
  neer: () => { toon(330, 0.08, { type: 'triangle', luid: 0.05 }); toon(660, 0.14, { type: 'triangle', luid: 0.04, wacht: 0.06 }) },
  spreuk: () => [880, 1175, 1568].forEach((f, i) => toon(f, 0.12, { type: 'sine', luid: 0.04, wacht: i * 0.06 })),
  bron: () => [523, 784, 1046].forEach((f, i) => toon(f, 0.1, { type: 'sine', luid: 0.05, wacht: i * 0.07 })),
  beurt: () => { toon(392, 0.1, { type: 'triangle', luid: 0.05 }); toon(587, 0.16, { type: 'triangle', luid: 0.05, wacht: 0.1 }) },
  fout: () => toon(150, 0.12, { type: 'square', luid: 0.02 }),
  genees: () => [660, 880].forEach((f, i) => toon(f, 0.12, { type: 'sine', luid: 0.04, wacht: i * 0.07 })),
}

const MUZIEK = { arena: 57.6, spanning: 9.6 }   // tests/gen/spellen_muziek.py: hoe lang één rondje duurt
const SPANNEND = 10                            // vanaf zoveel leven van een generaal komen de trommels erbij

export function start({ solo, spelKanaal, benIkSpeler1 = true, vriendNaam } = {}) {
  // Online met een vriend (25 dec 2026, stap 3): speler 1 maakt het spel, houdt de echte stand bij en stuurt na elke zet
  // wat speler 2 mag zien ('zet', 'vraag-stand', 'stand'); speler 2 stuurt zijn deck en daarna alleen zijn stappen ('actie').
  // Speler 2 ziet het veld gespiegeld, zodat jij altijd links staat.
  const online = !!spelKanaal && !solo, ikOnline = benIkSpeler1 ? 0 : 1
  const vriend = vriendNaam || T('je vriend')
  const gast = online && ikOnline === 1, spiegel = gast   // speler 2: krijgt alleen wat hij mag zien (delerkanaal.js)
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '⚔️ ' + 'OpenDuelyst' // STUDIO-TITEL

  inhoud.innerHTML = `<style>
    .du{position:absolute;inset:0;background:#1a0a2e;color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden;display:flex;flex-direction:column;padding-top:58px;box-sizing:border-box;font-family:inherit}
    .du-kop{display:flex;gap:6px;align-items:center;padding:0 8px 6px;font-weight:800;font-size:14px}
    .du-sp{display:flex;align-items:center;gap:6px;background:#2a1450;border-radius:12px;padding:5px 9px;white-space:nowrap;min-width:0}
    .du-sp.aan{box-shadow:0 0 0 2px var(--k)}
    .du.spiegel .du-sp1{order:-1}
    .du-sp i{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--k);flex:none}
    .du-sp .du-art{font-size:12px;opacity:.9}
    .du-kop .du-menu{margin-left:auto;min-width:44px;min-height:40px;border:0;border-radius:12px;background:#3a1d66;color:#fff;font-size:18px;flex:none}
    .du-veld{position:relative;flex:1;min-height:0;touch-action:none;background:#0d0620}
    .du-veld canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
    .du-melding{position:absolute;left:50%;top:8px;transform:translateX(-50%);background:#1a0a2ee6;border-radius:14px;padding:7px 14px;font-weight:700;font-size:14px;display:none;white-space:nowrap;max-width:92%;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
    .du-info{min-height:44px;padding:4px 10px;font-size:13px;line-height:1.3;background:#22103f;display:flex;gap:8px;align-items:center}
    .du-info b{font-size:14px}
    .du-info .du-i-tekst{flex:1;min-width:0}
    .du-info button{border:0;border-radius:12px;background:#3a1d66;color:#fff;font:inherit;font-weight:800;min-height:40px;padding:0 10px;flex:none}
    .du-info button:disabled{opacity:.4}
    .du-hand{display:flex;gap:5px;padding:6px 8px 4px;justify-content:center}
    .du-kaart{position:relative;flex:1;max-width:72px;height:74px;border:0;border-radius:10px;background:#2a1450;padding:0;color:#fff;font:inherit}
    .du-kaart canvas{position:absolute;inset:0;width:100%;height:100%}
    .du-kaart.kies{box-shadow:0 0 0 3px #c084fc;background:#3d1d6e}
    .du-kaart.kan{box-shadow:0 0 0 2px #59d17a99}
    .du-kaart.leeg{opacity:.25}
    .du-onder{display:flex;gap:8px;padding:4px 8px 8px}
    .du-knop{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:15px;min-height:50px;padding:0 12px}
    .du-knop:disabled{opacity:.4}
    .du-bloed{background:#5a1a2e;flex:1;display:flex;align-items:center;justify-content:center;gap:6px}
    .du-bloed.klaar{background:#a3213e;box-shadow:0 0 0 2px #ff8fa3}
    .du-bloed.kies{box-shadow:0 0 0 3px #c084fc}
    .du-einde{flex:1.4}
    .du-einde.pols{animation:dupols 1s ease-in-out infinite}
    @keyframes dupols{50%{box-shadow:0 0 0 6px #c084fc66}}
    .du-laag{position:absolute;inset:0;background:rgba(26,10,46,.94);display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:70px 14px 16px;text-align:center;z-index:5;box-sizing:border-box;overflow:auto}
    .du-laag h2{margin:0;font-size:24px}
    .du-laag p{margin:0;opacity:.92;max-width:500px;line-height:1.45;white-space:pre-line;text-align:left}
    .du-laag p.mid{text-align:center}
    .du-laag .rij{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;width:min(520px,100%)}
    .du-laag .rij.lijst{grid-template-columns:1fr;width:min(340px,100%)}
    .du-laag .rij button small{display:block;font-weight:600;font-size:12px;opacity:.85;margin-top:2px}
    .du-leger{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 6px 10px!important}
    .du-leger canvas{width:84px;height:84px}
    .du-laag .rij [data-keus=uitleg]{grid-column:1/-1;justify-content:center;min-height:62px}
    .du-leger.kies{box-shadow:0 0 0 3px #c084fc}
    .du-om{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;width:min(520px,100%)}
    .du-om .du-kaart{flex:none;width:92px;max-width:none;height:112px}
    .du-om .du-kaart.weg{opacity:.45;box-shadow:0 0 0 3px #ff5a6e}
  </style>
  <div class="du">
    <div class="du-kop"><span class="du-sp du-sp0"></span><span class="du-sp du-sp1"></span><button type="button" class="du-menu" aria-label="Menu">⚙️</button></div>
    <div class="du-veld"><canvas></canvas><div class="du-melding"></div></div>
    <div class="du-info"></div>
    <div class="du-hand"></div>
    <div class="du-onder"><button type="button" class="du-knop du-bloed">🩸 <span></span></button><button type="button" class="du-knop du-einde"></button></div>
    <div class="du-laag"><h2></h2><p></p><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.du'), veld = doos.querySelector('.du-veld'), canvas = veld.querySelector('canvas'), g = canvas.getContext('2d')
  const info = doos.querySelector('.du-info'), hand = doos.querySelector('.du-hand'), laag = doos.querySelector('.du-laag'), melding = doos.querySelector('.du-melding')
  const knopEinde = doos.querySelector('.du-einde'), knopBloed = doos.querySelector('.du-bloed')
  doos.classList.toggle('spiegel', spiegel)
  knopEinde.textContent = T('Einde beurt'); knopBloed.querySelector('span').textContent = T('Bloedspreuk')

  let spel = null, keuze = null, bezig = false, voorbij = false, gepauzeerd = false, wachtOpWissel = false
  const isMij = p => (online ? p === ikOnline : !spel.computer[p])
  const sx = x => (spiegel ? 8 - x : x)
  let beeld = new Map(), tijd0 = performance.now(), arena = null, bronPlaat = null
  const effecten = maakEffecten({ nu: () => performance.now() - tijd0 })   // effecten.js: getallen, spreuken, flitsen
  const dpr = Math.min(2, window.devicePixelRatio || 1)

  // ——— plaatjes ———
  const platen = new Map()
  function plaat(naam) {
    if (!platen.has(naam)) { const im = new Image(); im.onload = () => { vuil = true; tekenHand() }; im.src = BASIS + 'kaarten/' + naam + '.webp?v=1'; platen.set(naam, im) }
    return platen.get(naam)
  }
  function laadArena(i) { arena = new Image(); arena.onload = () => { vuil = true }; arena.src = BASIS + 'arena' + i + '.webp?v=1' }
  bronPlaat = new Image(); bronPlaat.src = BASIS + 'bron.webp?v=1'
  function laadAlles(sp, gebeurd = []) {
    const ids = new Set([...sp.spelers.flatMap(s => [s.generaal, KAARTEN[s.generaal].bloed, ...s.deck, ...s.hand]), ...sp.eenheden.map(e => e.kaart), ...gebeurd.map(g => g.kaart), 'faction4_wraithling', 'faction3_irondervish'])
    return wachtOpPlaatjes([...ids].filter(id => KAARTEN[id]).map(plaat))   // een dichte kaart ('?') heeft geen plaatje
  }
  // Teken een plaatje uit een animatie. anker: 'voet' = onderkant op (x,y), 'midden' = midden op (x,y).
  // (spriteanimatie.js; de maten van elk plaatje staan in PLAATJES)
  const tekenFrame = (c, id, anim, nr, x, y, schaal, spiegel = false, anker = 'voet', alfa = 1) => spriteFrame(c, plaat(id), PLAATJES[id], anim, nr, x, y, schaal, { spiegel, anker, alfa })
  const frameNu = (id, anim, ms) => spriteNu(PLAATJES[id], anim, ms)
  const animDuur = (id, anim) => spriteDuur(PLAATJES[id], anim)

  // ——— maten ———
  let W = 0, H = 0, TS = 40, BX = 0, BY = 0, vuil = true
  // canvasmaat.js: groeit mee met het scherm (ook als het vak op een iPhone bij het begin nog geen maat heeft)
  const volger = volgMaat(veld, m => {
    W = Math.max(100, m.breed); H = Math.max(100, m.hoog)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    TS = Math.floor(Math.min((W - 8) / 9, (H - 14) / 5.5))
    BX = Math.round((W - 9 * TS) / 2); BY = Math.round((H - 5 * TS) / 2 + TS * 0.22)
    vuil = true
  }, { minBreed: 60, minHoog: 60 })
  const maat = () => volger.meet()
  const vakMidden = (x, y) => [BX + (sx(x) + 0.5) * TS, BY + (y + 0.5) * TS]
  function vakOp(px, py) { const x = Math.floor((px - BX) / TS), y = Math.floor((py - BY) / TS); return S.opVeld(x, y) ? [sx(x), y] : null }

  // ——— beeld: wat het scherm laat zien (loopt achter op het spel tijdens animaties) ———
  function bouwBeeld() {
    beeld = new Map()
    for (const e of spel.eenheden) beeld.set(e.id, { id: e.id, kaart: e.kaart, speler: e.speler, x: e.x, y: e.y, hp: S.leven(spel, e), anim: 'breathing', t0: 0, alfa: 1 })
    vuil = true
  }
  function synchroniseer() {
    const nu = new Set(spel.eenheden.map(e => e.id))
    for (const id of [...beeld.keys()]) if (!nu.has(id)) beeld.delete(id)
    for (const e of spel.eenheden) {
      const b = beeld.get(e.id)
      if (b) { b.x = e.x; b.y = e.y; b.hp = S.leven(spel, e); b.kaart = e.kaart; b.speler = e.speler; if (b.anim !== 'breathing' && !b.vast) b.anim = 'breathing'; b.alfa = 1 }
      else beeld.set(e.id, { id: e.id, kaart: e.kaart, speler: e.speler, x: e.x, y: e.y, hp: S.leven(spel, e), anim: 'breathing', t0: 0, alfa: 1 })
    }
    vuil = true
  }

  // ——— tekenen ———
  function tekenVeld() {
    const nu = performance.now() - tijd0
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = '#0d0620'; g.fillRect(0, 0, W, H)
    if (arena && arena.complete && arena.naturalWidth) {
      const s = TS / 95, aw = 1280 * s, ah = 720 * s
      const cx = BX + 4.5 * TS, cy = BY + 2.5 * TS - 10 * s
      let k = 1
      if (aw < W) k = W / aw
      if (ah * k < H) k = H / ah
      g.drawImage(arena, cx - aw * k / 2, cy - ah * k / 2, aw * k, ah * k)
    }
    // vakjes
    for (let x = 0; x < 9; x++) for (let y = 0; y < 5; y++) {
      g.fillStyle = (x + y) % 2 ? 'rgba(10,8,30,.34)' : 'rgba(10,8,30,.26)'
      g.fillRect(BX + x * TS + 1, BY + y * TS + 1, TS - 2, TS - 2)
    }
    g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1
    for (let x = 0; x <= 9; x++) { g.beginPath(); g.moveTo(BX + x * TS + .5, BY); g.lineTo(BX + x * TS + .5, BY + 5 * TS); g.stroke() }
    for (let y = 0; y <= 5; y++) { g.beginPath(); g.moveTo(BX, BY + y * TS + .5); g.lineTo(BX + 9 * TS, BY + y * TS + .5); g.stroke() }
    if (!spel) return
    // manabronnen
    for (const b of spel.bronnen) {
      const [cx, cy] = vakMidden(b.x, b.y)
      const p = 0.5 + 0.5 * Math.sin(nu / 400)
      g.fillStyle = `rgba(60,150,255,${0.18 + 0.12 * p})`; g.fillRect(BX + sx(b.x) * TS + 2, BY + b.y * TS + 2, TS - 4, TS - 4)
      if (bronPlaat.complete && bronPlaat.naturalWidth) { const s = TS * 0.62; g.drawImage(bronPlaat, cx - s / 2, cy - s / 2, s, s) }
    }
    // schaduwkruip
    for (const k of spel.kruip) {
      g.fillStyle = 'rgba(110,40,190,.45)'; g.fillRect(BX + sx(k.x) * TS + 2, BY + k.y * TS + 2, TS - 4, TS - 4)
      g.strokeStyle = KLEUR[k.speler]; g.lineWidth = 2; g.strokeRect(BX + sx(k.x) * TS + 3, BY + k.y * TS + 3, TS - 6, TS - 6)
    }
    // markeringen
    const m = markeringen()
    const kleurM = { loop: 'rgba(255,255,255,.28)', aanval: 'rgba(255,70,90,.42)', neer: 'rgba(255,255,255,.28)', doel: 'rgba(255,214,90,.40)', tweede: 'rgba(120,220,255,.36)', plek: 'rgba(192,132,252,.45)' }
    for (const [soort, vakken] of Object.entries(m)) for (const [x, y] of vakken) {
      g.fillStyle = kleurM[soort]; g.fillRect(BX + sx(x) * TS + 3, BY + y * TS + 3, TS - 6, TS - 6)
    }
    if (keuze && keuze.soort === 'eenheid') {
      const b = beeld.get(keuze.id)
      if (b) { g.strokeStyle = '#c084fc'; g.lineWidth = 3; g.strokeRect(BX + sx(b.x) * TS + 2.5, BY + b.y * TS + 2.5, TS - 5, TS - 5) }
    }
    // eenheden (van achter naar voren)
    const lijst = [...beeld.values()].sort((a, b) => a.y - b.y)
    const schaal = TS / 95 * 1.7
    for (const b of lijst) {
      const [cx, cy] = vakMidden(b.x, b.y)
      const voet = cy + TS * 0.34
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, voet - TS * 0.04, TS * 0.3, TS * 0.1, 0, 0, Math.PI * 2); g.fill()
      const e = S.eenheidMet(spel, b.id)
      const t = b.anim === 'breathing' ? nu + b.id * 137 : nu - b.t0
      const nr = b.anim === 'breathing' || b.anim === 'walk' ? frameNu(b.kaart, b.anim, t) : Math.floor(t / ((PLAATJES[b.kaart]?.a[b.anim] || [0, 1, 80])[2]))
      const verdoofd = e && e.verdoofd > 0
      tekenFrame(g, b.kaart, b.anim, nr, cx, voet + TS * 0.3, schaal * (KAARTEN[b.kaart].generaal ? 1.08 : 1), (b.speler === 1) !== spiegel, 'voet', b.alfa)
      if (verdoofd) { g.font = `${Math.round(TS * 0.3)}px sans-serif`; g.textAlign = 'center'; g.fillText('💫', cx, cy - TS * 0.42) }
      if (b.anim === 'death') continue
      // aanval en leven
      const atk = e ? S.aanval(spel, e) : KAARTEN[b.kaart].atk
      const r = Math.max(8, TS * 0.17), yb = cy + TS * 0.36
      bol(cx - TS * 0.3, yb, r, '#f5c542', '#3a2a00', atk)
      bol(cx + TS * 0.3, yb, r, '#e2384d', '#fff', Math.max(0, b.hp))
      g.fillStyle = KLEUR[b.speler]; g.fillRect(cx - TS * 0.12, yb + r * 0.55, TS * 0.24, 3)
      if (e && e.speler === spel.aan && isMij(spel.aan) && !voorbij && (S.magAanvallen(spel, e) || S.magLopen(spel, e)) && !bezig) {
        g.fillStyle = '#59d17a'; g.beginPath(); g.arc(cx, cy - TS * 0.44, 3, 0, Math.PI * 2); g.fill()
      }
    }
    // effecten
    effecten.teken(g, {
      getal: (g, f, t) => zwevendGetal(g, { ...f, grootte: TS * 0.36, hoogte: TS * 0.6 }, t),
      spreuk: (g, f) => tekenFrame(g, f.kaart, 'active', Math.floor((nu - f.begin) / ((PLAATJES[f.kaart]?.a.active || [0, 1, 80])[2])), f.x, f.y, TS / 48 * 0.9, false, 'midden'),
      flits: (g, f, t) => { g.fillStyle = f.kleur.replace('A', String(0.6 * (1 - t))); g.fillRect(BX + sx(f.vx) * TS, BY + f.vy * TS, TS, TS) },
    })
  }
  function bol(x, y, r, kleur, tekst, n) {
    g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(x, y, r + 1.5, 0, Math.PI * 2); g.fill()
    g.fillStyle = kleur; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
    g.fillStyle = tekst; g.font = `900 ${Math.round(r * 1.25)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(String(n), x, y + 0.5); g.textBaseline = 'alphabetic'
  }

  function markeringen() {
    const m = {}
    if (!spel || !keuze || bezig) return m
    const p = spel.aan
    if (keuze.soort === 'eenheid') {
      const e = S.eenheidMet(spel, keuze.id)
      if (e && e.speler === p && isMij(p)) { m.loop = S.loopVakken(spel, e); m.aanval = S.aanvalDoelen(spel, e) }
    } else if (keuze.soort === 'kaart' || keuze.soort === 'bloed') {
      const id = kaartIdKeuze(); const inf = S.kaartInfo(spel, p, id, keuze.soort === 'bloed')
      if (keuze.gambit2) m.tweede = S.vervolgTweede(spel, p, id, keuze.gambit[0], keuze.gambit[1], keuze.gambit2[0], keuze.gambit2[1])
      else if (keuze.gambit) { m.doel = S.vervolgDoelen(spel, p, id, keuze.gambit[0], keuze.gambit[1]); m.plek = [keuze.gambit] }
      else if (keuze.tweede) m.tweede = S.tweedeDoelen(spel, p, KAARTEN[id], keuze.tweede[0], keuze.tweede[1])
      else if (inf.plekken) m.neer = inf.plekken
      else if (inf.doelen) m.doel = inf.doelen
    }
    return m
  }
  const kaartIdKeuze = () => keuze.soort === 'bloed' ? KAARTEN[spel.spelers[spel.aan].generaal].bloed : spel.spelers[spel.aan].hand[keuze.index]

  // ——— kop, hand, info ———
  const naamVan = p => online ? (p === ikOnline ? T('Jij') : vriend) : spel.computer[p] ? T('Computer') : spel.computer[1 - p] ? T('Jij') : T('Speler ' + (p + 1))
  function tekenKop() {
    if (!spel) return
    for (const p of [0, 1]) {
      const el = doos.querySelector('.du-sp' + p), s = spel.spelers[p], gen = S.generaalVan(spel, p)
      el.style.setProperty('--k', KLEUR[p]); el.classList.toggle('aan', spel.aan === p && !voorbij)
      const art = s.artefacten.map(a => '🛡' + esc(a.duur)).join(' ')
      el.innerHTML = `<i></i>${esc(naamVan(p))} ❤️${gen ? esc(S.leven(spel, gen)) : 0} 💧${esc(s.mana)}/${esc(s.maxMana)}${spel.aan === p ? klokTekst() : ''}${art ? ` <span class="du-art">${art}</span>` : ''}`
    }
  }
  function kaartCanvas(c, id, groot = false, prijs = null) {
    const k = KAARTEN[id], r = c.getBoundingClientRect(), w = Math.max(40, r.width), h = Math.max(50, r.height)
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr)
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h)
    const kl = LEGERS[k.leger].kleur
    x.fillStyle = kl + '33'; x.fillRect(0, 0, w, h)
    if (k.soort === 'eenheid') tekenFrame(x, id, 'breathing', 0, w / 2, h * 1.02, Math.min(w / 100, h / 100) * 1.9, false, 'voet')
    else tekenFrame(x, id, 'idle', 0, w / 2, h * 0.46, Math.min(w, h) / 48 * 0.8, false, 'midden')
    const r0 = Math.max(9, w * 0.15)
    x.fillStyle = prijs != null && prijs < k.mana ? '#2f9e44' : prijs != null && prijs > k.mana ? '#c0392b' : '#1f6fd6'; x.beginPath(); x.arc(r0 + 2, r0 + 2, r0, 0, Math.PI * 2); x.fill()
    x.fillStyle = '#fff'; x.font = `900 ${Math.round(r0 * 1.3)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(prijs ?? k.mana, r0 + 2, r0 + 3)
    if (k.soort === 'eenheid') {
      const rr = Math.max(8, w * 0.13)
      x.fillStyle = '#f5c542'; x.beginPath(); x.arc(rr + 2, h - rr - 2, rr, 0, Math.PI * 2); x.fill()
      x.fillStyle = '#3a2a00'; x.font = `900 ${Math.round(rr * 1.25)}px sans-serif`; x.fillText(k.atk, rr + 2, h - rr - 1)
      x.fillStyle = '#e2384d'; x.beginPath(); x.arc(w - rr - 2, h - rr - 2, rr, 0, Math.PI * 2); x.fill()
      x.fillStyle = '#fff'; x.fillText(k.hp, w - rr - 2, h - rr - 1)
    }
    if (groot) { x.fillStyle = '#fff'; x.font = '700 11px sans-serif'; x.textBaseline = 'alphabetic'; x.fillText(k.naam.length > 15 ? k.naam.slice(0, 14) + '…' : k.naam, w / 2, h - (k.soort === 'eenheid' ? 26 : 6)) }
  }
  function tekenHand() {
    if (!spel) { hand.innerHTML = ''; return }
    const p = zichtbareSpeler(), s = spel.spelers[p]
    const verborgen = (!online && spel.computer[p]) || wachtOpWissel
    hand.innerHTML = ''
    for (let i = 0; i < 6; i++) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'du-kaart'; b.dataset.i = i
      const id = s.hand[i]
      if (!id || verborgen) { b.classList.add('leeg'); b.disabled = !id; hand.appendChild(b); continue }
      const c = document.createElement('canvas'); b.appendChild(c)
      b.setAttribute('aria-label', KAARTEN[id].naam)
      if (keuze && keuze.soort === 'kaart' && keuze.index === i) b.classList.add('kies')
      else if (p === spel.aan && !bezig && !voorbij && S.kaartInfo(spel, p, id).mag) b.classList.add('kan')
      b.onclick = () => kiesKaart(i)
      hand.appendChild(b)
      const prijs = S.kost(spel, p, id)
      requestAnimationFrame(() => kaartCanvas(c, id, false, prijs))
    }
    const bl = KAARTEN[KAARTEN[s.generaal].bloed]
    knopBloed.classList.toggle('klaar', s.bloedKlaar && p === spel.aan)
    knopBloed.classList.toggle('kies', !!keuze && keuze.soort === 'bloed')
    knopBloed.disabled = verborgen || voorbij
    knopBloed.title = bl.naam
    const mijnBeurt = spel.aan === p && isMij(p) && spel.fase === 'spel' && !bezig && !voorbij && !wachtOpWissel
    knopEinde.disabled = !mijnBeurt
    knopEinde.classList.toggle('pols', mijnBeurt && !spel.les && !S.alleZetten(spel, p).some(z => z.soort !== 'loop'))
  }
  const zichtbareSpeler = () => (online ? ikOnline : spel.computer[1] ? 0 : spel.computer[0] ? 1 : spel.aan)
  function toonInfo(id, eenheid) {
    if (!id && !spel) { info.innerHTML = ''; return }
    if (!id) {
      const p = zichtbareSpeler()
      info.innerHTML = spel && !voorbij ? `<div class="du-i-tekst">${spel.aan === p && isMij(spel.aan) ? T('Jouw beurt') : T('{wie} is aan zet…', { wie: esc(naamVan(spel.aan)) })} · ${T('Deck: {n}', { n: esc(spel.spelers[p].deck.length) })}</div>` : ''
      return
    }
    const k = KAARTEN[id]
    const soort = k.generaal ? T('Generaal') : k.soort === 'eenheid' ? T('Minion') : k.soort === 'spreuk' ? T('Spreuk') : T('Artefact')
    let stats = ''
    if (k.soort === 'eenheid') {
      const atk = eenheid ? S.aanval(spel, eenheid) : k.atk, hp = eenheid ? S.leven(spel, eenheid) : k.hp
      stats = ` · ⚔️${esc(atk)} ❤️${esc(hp)}`
      if (eenheid && eenheid.ei) stats += ' · ' + T('Er komt een {naam} uit', { naam: KAARTEN[eenheid.ei].naam })
      if (eenheid && eenheid.gedispeld) stats += ' · ' + T('Gedispeld')
      if (eenheid) { const extra = SLEUTELS.filter(([n]) => S.heeft(spel, eenheid, n) && !(k[n] && !eenheid.gedispeld)).map(([, t]) => T(t)); if (extra.length) stats += ' · ' + extra.join(', ') }
      if (eenheid && eenheid.verdoofd > 0) stats += ' · ' + T('Verdoofd')
      else if (eenheid && eenheid.moe && eenheid.speler === spel.aan) stats += ' · ' + T('Moet nog een beurt wachten')
    }
    const leger = T(LEGERS[k.leger].naam)
    info.innerHTML = `<div class="du-i-tekst"><b>${k.naam}</b> · 💧${esc(spel && !eenheid ? S.kost(spel, spel.aan, id, keuze && keuze.soort === 'bloed') : k.mana)}${stats} <small>(${soort}, ${leger})</small><br>${T(k.tekst[0]) || ''}</div>`
    if (keuze && keuze.soort === 'kaart' && !eenheid) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'du-vervang'; b.textContent = '⏎ ' + T('Vervang')
      b.disabled = !S.magVervangen(spel, spel.aan, keuze.index)
      b.onclick = () => vervang()
      info.appendChild(b)
    }
  }
  let meldTimer = 0
  function meld(tekst, ms = 1600) { melding.textContent = tekst; melding.style.display = 'block'; clearTimeout(meldTimer); meldTimer = setTimeout(() => { melding.style.display = 'none' }, ms) }
  function ververs() { tekenKop(); tekenHand(); if (!keuze) toonInfo(null); vuil = true }

  // ——— kiezen en tikken ———
  function kiesKaart(i) {
    if (!spel || bezig || voorbij || wachtOpWissel) return
    ontgrendel()
    const p = spel.aan
    if (!isMij(p)) return
    if (keuze && keuze.soort === 'kaart' && keuze.index === i) { keuze = null; ververs(); return }
    const id = spel.spelers[p].hand[i]
    if (!id) return
    keuze = { soort: 'kaart', index: i }
    GELUID.kies()
    const inf = S.kaartInfo(spel, p, id)
    toonInfo(id)
    if (!inf.mag) spel.les || meld(inf.reden === 'mana' ? T('Te weinig mana') : inf.reden === 'plek' ? T('Geen plek naast je eenheden') : T('Hier kan niets'))
    else if (KAARTEN[id].soort === 'artefact' || inf.doelen === null) meld(T('Tik op een vakje'))
    tekenHand(); vuil = true
  }
  function kiesBloed() {
    if (!spel || bezig || voorbij || wachtOpWissel) return
    ontgrendel()
    const p = spel.aan, s = spel.spelers[p]
    if (!isMij(p)) return
    if (keuze && keuze.soort === 'bloed') { keuze = null; ververs(); return }
    const id = KAARTEN[s.generaal].bloed
    if (!s.bloedKlaar) { toonInfo(id); meld(T('Bloedspreuk is nog niet klaar')); return }
    keuze = { soort: 'bloed' }
    toonInfo(id)
    const inf = S.kaartInfo(spel, p, id, true)
    if (!inf.mag) meld(inf.reden === 'mana' ? T('Te weinig mana') : T('Hier kan niets'))
    else if (inf.doelen === null) meld(T('Tik op een vakje'))
    tekenHand(); vuil = true
  }
  knopBloed.onclick = kiesBloed
  knopEinde.onclick = () => eindeBeurt()

  async function tik(x, y) {
    if (!spel || bezig || voorbij || wachtOpWissel || gepauzeerd) return
    ontgrendel()
    const p = spel.aan
    const op = S.eenheidOp(spel, x, y)
    if (!isMij(p)) { if (op) toonInfo(op.kaart, op); return }
    if (keuze && (keuze.soort === 'kaart' || keuze.soort === 'bloed')) {
      const id = kaartIdKeuze(), k = KAARTEN[id], inf = S.kaartInfo(spel, p, id, keuze.soort === 'bloed')
      const index = keuze.soort === 'bloed' ? 'bloed' : keuze.index
      const bevat = (l, a2, b2) => (l || []).some(([a, b]) => a === a2 && b === b2)
      // een openingszet met een doel: eerst het vakje, dan het doel (en soms nog een tweede doel)
      if (keuze.gambit2) {
        const [gx, gy] = keuze.gambit, [dx, dy] = keuze.gambit2
        if (bevat(S.vervolgTweede(spel, p, id, gx, gy, dx, dy), x, y)) { keuze = null; await voerUit({ soort: 'speel', index, x: gx, y: gy, x2: dx, y2: dy, x3: x, y3: y }); return }
        meld(T('Kies een vakje voor de openingszet')); return
      }
      if (keuze.gambit) {
        const [gx, gy] = keuze.gambit
        if (bevat(S.vervolgDoelen(spel, p, id, gx, gy), x, y)) {
          if (k.gambitTweede && S.vervolgTweede(spel, p, id, gx, gy, x, y).length) { keuze.gambit2 = [x, y]; meld(T('Waar moet hij heen?')); vuil = true; return }
          keuze = null; await voerUit({ soort: 'speel', index, x: gx, y: gy, x2: x, y2: y }); return
        }
        meld(T('Kies een doel voor de openingszet')); return
      }
      if (keuze.tweede) {
        if (bevat(S.tweedeDoelen(spel, p, k, keuze.tweede[0], keuze.tweede[1]), x, y)) { const [a, b] = keuze.tweede; keuze = null; await voerUit({ soort: 'speel', index, x: a, y: b, x2: x, y2: y }); return }
      } else if (inf.mag && (k.soort === 'artefact' || inf.doelen === null)) { keuze = null; await voerUit({ soort: 'speel', index }); return }
      else if (inf.mag && bevat(inf.plekken || inf.doelen, x, y)) {
        if (k.tweedeDoel) { keuze.tweede = [x, y]; meld(T('Waar moet hij heen?')); vuil = true; return }
        if (k.soort === 'eenheid' && k.gambitDoel && S.vervolgDoelen(spel, p, id, x, y).length) { keuze.gambit = [x, y]; meld(T('Kies een doel voor de openingszet')); toonInfo(id); vuil = true; return }
        keuze = null; await voerUit({ soort: 'speel', index, x, y }); return
      }
    }
    if (keuze && keuze.soort === 'eenheid') {
      const e = S.eenheidMet(spel, keuze.id)
      if (e && e.speler === p) {
        if (S.aanvalDoelen(spel, e).some(([a, b]) => a === x && b === y)) { await voerUit({ soort: 'aanval', id: e.id, x, y }); return }
        if (S.loopVakken(spel, e).some(([a, b]) => a === x && b === y)) { await voerUit({ soort: 'loop', id: e.id, x, y }); return }
      }
    }
    if (op) {
      keuze = { soort: 'eenheid', id: op.id }
      toonInfo(op.kaart, op)
      if (op.speler === p) { GELUID.kies(); if (!S.magLopen(spel, op) && !S.magAanvallen(spel, op)) meld(op.verdoofd > 0 ? T('Verdoofd') : op.moe ? T('Moet nog een beurt wachten') : T('Klaar voor deze beurt')) }
    } else { keuze = null; toonInfo(null) }
    tekenHand(); vuil = true
  }

  async function vervang() {
    if (!keuze || keuze.soort !== 'kaart') return
    if (spel.les && !uitleg.mag({ soort: 'vervang', index: keuze.index })) return
    if (!S.magVervangen(spel, spel.aan, keuze.index)) { meld(spel.spelers[spel.aan].vast.includes(spel.spelers[spel.aan].hand[keuze.index]) ? T('Deze kaart kun je niet vervangen') : T('Je hebt al vervangen deze beurt')); return }
    const i = keuze.index
    if (gast) { GELUID.kies(); tril(10); await viaDeler({ soort: 'vervang', index: i }); return }
    S.vervang(spel, spel.aan, i)
    keuze = null; S.gebeurtenissen(spel); GELUID.kies(); tril(10)
    if (online) stuurZet([])
    await laadAlles(spel); bewaar(); ververs()
    if (spel.les) uitleg.gedaan()
  }

  // ——— uitvoeren met animaties ———
  const wacht = ms => new Promise(r => setTimeout(r, document.hidden || window.__duelystSnel ? Math.min(ms, 5) : ms))
  async function voerUit(z) {
    if (bezig || (spel.les && !uitleg.mag(z))) return false
    if (gast) return viaDeler(z)
    bezig = true; keuze = null
    const p = spel.aan
    const ok = S.doeZet(spel, p, z)
    if (!ok) { bezig = false; GELUID.fout(); ververs(); return false }
    const gebeurd = S.gebeurtenissen(spel)
    if (online) stuurZet(gebeurd)
    await speelAf(gebeurd)
    synchroniseer()
    bezig = false
    bewaar(); ververs(); toonInfo(null)
    if (spel.winnaar !== null) await einde()
    else if (spel.les) uitleg.gedaan()
    return true
  }

  // Gaat er in een animatie iets mis, dan slaan we de rest over: het spel zelf klopt al, en het mag nooit blijven hangen (30 dec 2026)
  async function speelAf(lijst) { try { await speelAf2(lijst) } catch (e) { console.warn('[duelyst] animatie', e); bouwBeeld() } }
  async function speelAf2(lijst) {
    for (const gb of lijst) {
      const b = gb.eenheid != null ? beeld.get(gb.eenheid) : null
      const nu = () => performance.now() - tijd0
      if (gb.soort === 'loop' && b) {
        GELUID.stap()
        b.anim = 'walk'; b.t0 = nu()
        const [x0, y0] = gb.van, [x1, y1] = gb.naar, afstand = Math.abs(x1 - x0) + Math.abs(y1 - y0), duur = gb.vliegen ? 420 : 170 * afstand
        const start = performance.now()
        // via een pad van rechte stappen (eerst x, dan y), vliegen in een rechte lijn
        const pad = [[x0, y0]]
        if (!gb.vliegen) { let cx = x0, cy = y0; while (cx !== x1) { cx += Math.sign(x1 - cx); pad.push([cx, cy]) } while (cy !== y1) { cy += Math.sign(y1 - cy); pad.push([cx, cy]) } } else pad.push([x1, y1])
        await new Promise(r => {
          const stap = () => {
            const t = Math.min(1, (performance.now() - start) / Math.max(1, duur)), f = t * (pad.length - 1), i = Math.min(pad.length - 2, Math.floor(f)), u = f - i
            b.x = pad[i][0] + (pad[i + 1][0] - pad[i][0]) * u; b.y = pad[i][1] + (pad[i + 1][1] - pad[i][1]) * u; vuil = true
            if (t < 1 && !document.hidden && !window.__duelystSnel) requestAnimationFrame(stap); else { b.x = x1; b.y = y1; r() }
          }
          stap()
        })
        b.anim = 'breathing'
      } else if (gb.soort === 'teleport' && b) {
        effect({ soort: 'flits', vx: gb.van[0], vy: gb.van[1], kleur: 'rgba(120,220,255,A)', duur: 400 })
        b.x = gb.naar[0]; b.y = gb.naar[1]
        effect({ soort: 'flits', vx: gb.naar[0], vy: gb.naar[1], kleur: 'rgba(120,220,255,A)', duur: 400 })
        GELUID.spreuk(); await wacht(250)
      } else if ((gb.soort === 'aanval' || gb.soort === 'terug') && b) {
        b.anim = 'attack'; b.t0 = nu(); b.vast = true
        GELUID.slag(); tril(15)
        await wacht(Math.min(520, animDuur(b.kaart, 'attack') * 0.55))
        setTimeout(() => { b.anim = 'breathing'; b.vast = false; vuil = true }, Math.min(500, animDuur(b.kaart, 'attack') * 0.45))
      } else if (gb.soort === 'schade') {
        if (b) { b.hp -= gb.n; if (b.anim === 'breathing') { b.anim = 'damage'; b.t0 = nu(); setTimeout(() => { if (b.anim === 'damage') b.anim = 'breathing'; vuil = true }, animDuur(b.kaart, 'damage') || 240) } }
        const [cx, cy] = vakMidden(gb.x, gb.y)
        effect({ soort: 'getal', tekst: '-' + gb.n, kleur: '#ff6b6b', x: cx, y: cy - TS * 0.2, duur: 900 })
        GELUID.au(); await wacht(180)
      } else if ((gb.soort === 'buff' || gb.soort === 'groei') && b) {
        const [cx, cy] = vakMidden(b.x, b.y)
        const teken = n => (n >= 0 ? '+' : '') + n
        const tekst = (gb.atk ? teken(gb.atk) : '') + (gb.hp ? (gb.atk ? '/' : '') + teken(gb.hp) : '')
        if (tekst) effect({ soort: 'getal', tekst, kleur: (gb.atk || 0) + (gb.hp || 0) < 0 ? '#ff8a5c' : '#59d17a', x: cx, y: cy - TS * 0.3, duur: 900 })
        b.hp += gb.hp || 0
        await wacht(tekst ? 220 : 60)
      } else if (gb.soort === 'dood' && b) {
        b.anim = 'death'; b.t0 = nu(); b.vast = true
        GELUID.dood(); tril(25)
        await wacht(Math.min(700, animDuur(b.kaart, 'death')))
        beeld.delete(gb.eenheid); vuil = true
      } else if (gb.soort === 'neer') {
        beeld.set(gb.eenheid, { id: gb.eenheid, kaart: gb.kaart, speler: gb.speler, x: gb.x, y: gb.y, hp: KAARTEN[gb.kaart].hp, anim: 'breathing', t0: 0, alfa: 1 })
        effect({ soort: 'flits', vx: gb.x, vy: gb.y, kleur: 'rgba(255,255,255,A)', duur: 450 })
        GELUID.neer(); await wacht(320)
      } else if (gb.soort === 'speel') {
        const k = KAARTEN[gb.kaart]
        if (k.soort !== 'eenheid') {
          const [cx, cy] = gb.x != null ? vakMidden(gb.x, gb.y) : (() => { const gen = S.generaalVan(spel, gb.speler); return gen ? vakMidden(gen.x, gen.y) : [W / 2, H / 2] })()
          effect({ soort: 'spreuk', kaart: gb.kaart, x: cx, y: cy, duur: Math.min(1400, animDuur(gb.kaart, 'active') || 800) })
          if (!isMij(gb.speler)) meld(k.naam)
          GELUID.spreuk(); await wacht(Math.min(650, (animDuur(gb.kaart, 'active') || 600) * 0.6))
        } else if (!isMij(gb.speler)) meld(k.naam, 1200)
      } else if (gb.soort === 'bron') {
        effect({ soort: 'flits', vx: gb.x, vy: gb.y, kleur: 'rgba(80,170,255,A)', duur: 600 })
        const [cx, cy] = vakMidden(gb.x, gb.y); effect({ soort: 'getal', tekst: T('+1 mana'), kleur: '#6fd0ff', x: cx, y: cy, duur: 1000 })
        GELUID.bron(); await wacht(200)
      } else if (gb.soort === 'genees' && b) {
        b.hp += gb.n
        const [cx, cy] = vakMidden(gb.x, gb.y); effect({ soort: 'getal', tekst: '+' + gb.n, kleur: '#59d17a', x: cx, y: cy - TS * 0.2, duur: 900 })
        GELUID.genees(); await wacht(200)
      } else if (gb.soort === 'dispel') {
        effect({ soort: 'flits', vx: gb.x, vy: gb.y, kleur: 'rgba(255,255,255,A)', duur: 500 }); GELUID.spreuk(); await wacht(200)
      } else if (gb.soort === 'kruip') {
        effect({ soort: 'flits', vx: gb.x, vy: gb.y, kleur: 'rgba(140,60,220,A)', duur: 500 }); await wacht(120)
      } else if (gb.soort === 'krachtveld' && b) {
        const [cx, cy] = vakMidden(gb.x, gb.y); effect({ soort: 'getal', tekst: '🛡', kleur: '#6fd0ff', x: cx, y: cy - TS * 0.2, duur: 800 }); await wacht(200)
      } else if (gb.soort === 'terugHand' && b) {
        effect({ soort: 'flits', vx: gb.x, vy: gb.y, kleur: 'rgba(120,220,255,A)', duur: 500 }); beeld.delete(gb.eenheid); GELUID.kies(); await wacht(250)
      } else if (gb.soort === 'verander' && b) {
        b.kaart = gb.kaart; effect({ soort: 'flits', vx: b.x, vy: b.y, kleur: 'rgba(255,255,255,A)', duur: 500 }); GELUID.spreuk(); await wacht(300)
      } else if (gb.soort === 'overnemen' && b) {
        b.speler = gb.speler; effect({ soort: 'flits', vx: b.x, vy: b.y, kleur: 'rgba(192,132,252,A)', duur: 600 }); GELUID.spreuk(); await wacht(300)
      } else if (gb.soort === 'nieuweGeneraal' && b) {
        meld(T('{naam} is nu de generaal!', { naam: KAARTEN[b.kaart].naam }), 2000); await wacht(500)
      } else if (gb.soort === 'artefactKapot') {
        meld(T('Artefact kapot: {naam}', { naam: KAARTEN[gb.kaart].naam }), 1400); await wacht(150)
      } else if (gb.soort === 'mech') {
        meld('MECHAZ0R ' + Math.min(100, gb.n * 20) + '%', 1400); await wacht(150)
      } else if (gb.soort === 'rust' && b) {
        effect({ soort: 'flits', vx: b.x, vy: b.y, kleur: 'rgba(89,209,122,A)', duur: 500 }); await wacht(150)
      } else if (gb.soort === 'verdoofd') { await wacht(150) }
      else if (gb.soort === 'verbrand' && isMij(gb.speler)) meld(T('Kaart verbrand: je hand is vol'))
      vuil = true; tekenKop()
    }
  }
  function effect(f) { effecten.voeg(f); vuil = true }

  // ——— beurten ———
  async function eindeBeurt() {
    if (!spel || bezig || voorbij || wachtOpWissel || !isMij(spel.aan) || spel.fase !== 'spel') return
    if (spel.les && !uitleg.mag({ soort: 'einde' })) return
    if (gast) { if (await viaDeler({ soort: 'einde' })) await naBeurtWissel(); return }
    const dit = spel
    keuze = null
    bezig = true
    S.eindeBeurt(spel)
    spel.beurtStart = Date.now()
    const gebeurd = S.gebeurtenissen(spel)
    if (online) stuurZet(gebeurd)
    await speelAf(gebeurd); synchroniseer()
    bezig = false
    bewaar(); ververs()
    await naBeurtWissel()
    if (dit.les && spel === dit) uitleg.gedaan()
  }
  async function naBeurtWissel() {
    if (spel.winnaar !== null) { await einde(); return }
    GELUID.beurt()
    if (online) { if (isMij(spel.aan)) meld(T('Jouw beurt')); ververs(); return }
    if (spel.computer[spel.aan]) { await computerBeurt(); return }
    if (!spel.computer[0] && !spel.computer[1]) { await wissel(); return }
    meld(T('Jouw beurt')); ververs()
  }
  async function wissel(wie = spel.aan) {
    wachtOpWissel = true; ververs()
    await beurtDoorgeven(spellaag, naamVan(wie))   // spellaag.js
    wachtOpWissel = false; ververs()
  }
  async function computerBeurt() {
    const p = spel.aan, dit = spel   // begin je intussen een ander potje, dan stopt deze beurt
    toonInfo(null)
    let n = 0
    while (spel === dit && !voorbij && spel.winnaar === null && spel.aan === p && n < 40) {
      while (gepauzeerd) await wacht(200)
      await wacht(n === 0 ? 500 : 280)
      if (spel !== dit) return
      const z = spel.les ? uitleg.vijandZet() : S.computerZet(spel, p)
      if (!z) break
      bezig = true
      if (!S.doeZet(spel, p, z)) { bezig = false; break }
      await speelAf(S.gebeurtenissen(spel)); synchroniseer()
      bezig = false; n++; tekenKop(); vuil = true
    }
    if (spel.winnaar !== null) { bewaar(); ververs(); await einde(); return }
    if (spel.aan === p) { bezig = true; S.eindeBeurt(spel); await speelAf(S.gebeurtenissen(spel)); synchroniseer(); bezig = false }
    bewaar(); ververs()
    await naBeurtWissel()
  }

  async function einde() {
    if (voorbij) return
    if (spel.les) { voorbij = true; keuze = null; ververs(); if (uitleg.aan()) { tril([30, 40, 30]); await wacht(900); uitleg.gedaan() } return }
    voorbij = true; keuze = null; muziek.demp(1500); ververs()
    const w = spel.winnaar
    const mens = online ? ikOnline : spel.computer[0] ? 1 : spel.computer[1] ? 0 : null
    let kop, regels = []
    if (mens === null) kop = T('{wie} wint!', { wie: naamVan(w) })
    else kop = w === mens ? '🏆 ' + T('Gewonnen!') : T('Verloren')
    if (mens !== null) regels.push(T('{b} beurten · {g} vijanden verslagen', { b: spel.spelers[mens].eigenBeurten, g: spel.stats[mens].gedood }))
    // Het scorebord (25 dec 2026): winnen tegen de computer telt per niveau (spel.html; in de chat bestaat dit niet)
    if (!online && mens !== null && typeof window.fibroSoloUitslag === 'function') window.fibroSoloUitslag(w === mens ? 'winst' : 'verlies', { niveau: spel.niveau })
    if (!online) potje.wis()   // 31 dec 2026: je bewaarde potje tegen de computer blijft staan
    tril(w === mens ? [30, 40, 30] : 60)
    await wacht(900)
    toonLaag(kop, regels.join('\n'), [['↻ ' + T('Nieuw spel'), () => opnieuw()], ['❓ ' + T('Spelregels'), () => toonRegels(() => einde2(kop, regels))]], true)
  }
  function einde2(kop, regels) { toonLaag(kop, regels.join('\n'), [['↻ ' + T('Nieuw spel'), () => opnieuw()], ['❓ ' + T('Spelregels'), () => toonRegels(() => einde2(kop, regels))]], true) }

  // ——— bewaren ———
  // potje.js: alleen offline bewaren
  const potje = maakPotje(SLEUTEL, { inpakken: s => ({ ...s, gebeurd: [] }), geldig: s => !!s.spelers && s.winnaar === null })
  function bewaar() { if (!online && spel && !spel.les && spel.winnaar === null) potje.bewaar(spel) }
  const bewaard = () => potje.lees()

  // ——— online met een vriend ———
  const BEURTTIJD = 90 // seconden per beurt (zoals in Duelyst); daarna eindigt je beurt vanzelf
  // beurtnet.js: 'zet' (de stand plus wat er gebeurde), 'vraag-stand' en 'stand'; 'deck' en 'nog-eens' doen we hier zelf.
  // delerkanaal.js haalt eruit wat speler 2 niet mag zien, en laat speler 1 de stappen van speler 2 uitvoeren.
  let ronde = 0, mijnDeck = null, vriendDeck = null, vriendKlaar = false, omruilBezig = false
  const kast = maakBewaarplek('fibro_duelyst_vriend')
  const lijn = online ? maakDelerKanaal(spelKanaal, {
    ik: ikOnline + 1, regels: { geheim, doeStap, geldigeStand, aanZet: s => (voorbij ? 0 : aanZet(s)), klaar: s => s.winnaar !== null },
    bewaar: kast.bewaar, haalOp: kast.haalOp, onKwijt: potjeKwijt, onOudeVersie: oudeVersie,
  }) : null
  const net = online ? maakBeurtNet(lijn, { ontvang, huidig: () => spel }) : null
  const stuur = (event, payload) => { if (net) net.stuur(event, payload) }
  function stuurZet(gebeurd) { if (net && !gast) net.stuurZet({ ...spel, gebeurd }) }
  // Speler 2: vraag speler 1 om dit te doen, en laat zien wat er gebeurde. false = het mocht niet
  async function viaDeler(stap) {
    if (bezig) return false
    bezig = true; keuze = null; ververs()
    const traag = setTimeout(() => meld(T('Wachten op {naam}…', { naam: vriend }), 60000), 2500)
    const p = await lijn.vraag(stap)
    clearTimeout(traag); if (melding.textContent === T('Wachten op {naam}…', { naam: vriend })) melding.style.display = 'none'
    if (!p || !doos.isConnected) { bezig = false; GELUID.fout(); ververs(); if (spel && !voorbij && stap.soort === 'speel') meld(T('Hier kan niets')); return false }
    const sp = JSON.parse(JSON.stringify(p.staat)), gebeurd = sp.gebeurd; sp.gebeurd = []
    net.zet(p.spelId, p.nr); zetKlok(sp, true)
    await laadAlles(sp, gebeurd)
    spel = sp
    await speelAf(gebeurd); synchroniseer()
    bezig = false; ververs(); toonInfo(null)
    if (spel.winnaar !== null) await einde()
    return true
  }
  // De beurtklok loopt op je EIGEN klok: loopt de klok van de ander voor of achter, dan scheelt dat anders in je beurttijd (30 dec 2026)
  function zetKlok(sp, zelfdePotje) {
    if (sp.fase === 'spel') sp.beurtStart = spel && zelfdePotje && spel.fase === 'spel' && spel.aan === sp.aan && spel.beurt === sp.beurt && spel.beurtStart ? spel.beurtStart : Date.now()
  }
  const wachtLaag = () => toonLaag(T('Wachten op {naam}…', { naam: vriend }), vriendKlaar ? '' : T('{naam} kiest een deck.', { naam: vriend }), [[T('Ander deck'), () => { mijnDeck = null; kiesLeger() }, { keus: 'ander' }]], true)
  // Je vriend heeft nog een Stekky die alles meestuurt: dat werkt niet samen. Ververst hij, dan gaat het potje gewoon verder
  function oudeVersie() {
    const verder = () => { sluitLaag(); omruilBezig = false; if (spel && !voorbij) omruilOnline(); else if (mijnDeck) wachtLaag(); else kiesLeger() }
    toonLaag(T('Even wachten'), T('{naam} heeft nog een oude versie van Stekky. Vraag om even te verversen.', { naam: vriend }), [[T('Oké'), verder, { keus: 'oud' }]], true)
  }
  // Speler 1 opende het spel opnieuw, maar zijn telefoon weet het potje niet meer: samen opnieuw beginnen
  function potjeKwijt() {
    net.zet(0, 0)
    if (!spel || voorbij) return
    spel = null; keuze = null; mijnDeck = vriendDeck = null; vriendKlaar = false; omruilBezig = false; beeld = new Map(); effecten.leeg()
    ververs(); kiesLeger(false, T('Het potje is weg. Kies allebei een deck.'))
  }
  // Speler 1 hoeft alleen te weten welk deck speler 2 koos; speler 2 hoort alleen dat speler 1 gekozen heeft
  const stuurDeck = () => stuur('deck', gast ? { deck: mijnDeck, ronde } : { klaar: true, ronde })
  function kiesDeckOnline(deck) {
    mijnDeck = deck
    stuurDeck()
    if (ikOnline === 0 && vriendDeck) { maakOnline(); return }
    wachtLaag()
  }
  async function maakOnline() {
    const sp = S.nieuwSpel({ decks: [mijnDeck, vriendDeck], niveau: 'normaal', computer: [false, false] })
    sp.arena = Math.floor(Math.random() * 5)
    mijnDeck = vriendDeck = null; vriendKlaar = false
    spel = sp
    net.begin(sp, { minimaal: ronde + 1 })
    await laad(sp)
  }
  // Omruilen gaat om de beurt: eerst speler 1, dan speler 2.
  function omruilOnline() {
    if (!spel || spel.fase !== 'omruilen' || omruilBezig) return
    const aanDeBeurt = spel.omgeruild[0] ? 1 : 0
    if (aanDeBeurt !== ikOnline) { toonLaag(T('Wachten op {naam}…', { naam: vriend }), T('{naam} ruilt kaarten om.', { naam: vriend }), [], true); return }
    omruilBezig = true
    kiesOmruil(ikOnline, T('Ruil kaarten om')).then(async weg => {
      omruilBezig = false
      if (!spel || spel.fase !== 'omruilen' || spel.omgeruild[ikOnline]) return
      if (gast) { if (!await viaDeler({ soort: 'omruilen', weg })) { if (spel) omruilOnline(); return } }
      else { S.omruilen(spel, ikOnline, weg); stuurZet(S.gebeurtenissen(spel)); await laadAlles(spel) }
      bouwBeeld(); ververs()
      if (spel.fase === 'omruilen') omruilOnline()
      else { GELUID.beurt(); meld(isMij(spel.aan) ? T('Jouw beurt') : T('Versla de generaal van de ander!'), 2400) }
    })
  }
  // Een nieuwere stand van de ander (beurtnet.js zorgt voor de volgorde en gooit oude standen weg)
  async function ontvang(sp, { nieuw: anderPotje, volgend }) {
    while (bezig && doos.isConnected) await wacht(40)   // eerst mijn eigen zet laten zien
    if (!spel && sp.winnaar !== null) return   // je opent het spel opnieuw en het vorige potje was al klaar: gewoon een deck kiezen
    const gebeurd = sp.gebeurd || []; sp.gebeurd = []
    zetKlok(sp, !anderPotje)
    const zelfde = volgend && spel && spel.fase === 'spel' && sp.fase === 'spel'
    const nieuw = anderPotje || !spel
    const wasMijn = spel && spel.fase === 'spel' && isMij(spel.aan)
    if (nieuw) { voorbij = false; keuze = null; effecten.leeg(); omruilBezig = false; mijnDeck = vriendDeck = null; vriendKlaar = false; sluitLaag(); laadArena(sp.arena ?? 0); maat() }
    await laadAlles(sp, gebeurd)
    if (zelfde && gebeurd.length) { spel = sp; bezig = true; await speelAf(gebeurd); synchroniseer(); bezig = false }
    else { spel = sp; bouwBeeld() }
    ververs()
    if (spel.winnaar !== null) { await einde(); return }
    if (spel.fase === 'omruilen') { omruilOnline(); return }
    if (laag.style.display === 'flex' && !voorbij && laag.querySelector('h2').textContent.startsWith(T('Wachten op {naam}…', { naam: vriend }).slice(0, 6))) sluitLaag()
    if (!wasMijn && isMij(spel.aan)) { GELUID.beurt(); meld(T('Jouw beurt')) }
  }
  // Opgeven mag ook als de ander aan zet is. Dan kan zijn zet jouw opgave kruisen (allebei hetzelfde nummer), of je bericht raakt
  // zoek. Daarom een eigen bericht erbij, en we herhalen het zolang de ander nog doorspeelt (30 dec 2026: hij bleef anders
  // eeuwig wachten).
  let ikGafOp = 0   // het spelId van het potje dat ik opgaf
  function geefOpOnline() {
    if (!spel || voorbij) return
    ikGafOp = net.spelId
    S.geefOp(spel, ikOnline)
    stuurZet(S.gebeurtenissen(spel)); stuur('opgeef', { spelId: ikGafOp })
    einde()
  }
  function opnieuw() {
    if (!online) { kiesLeger(); return }
    ronde = Math.max(Date.now(), ronde + 1, net.spelId + 1)
    mijnDeck = vriendDeck = null; vriendKlaar = false
    stuur('nog-eens', { ronde })
    kiesLeger()
  }
  if (online) {
    net.on('opgeef', async p => {
      while (bezig && doos.isConnected) await wacht(40)
      if (!spel || voorbij || p.spelId !== net.spelId) return
      S.geefOp(spel, 1 - ikOnline); stuurZet(S.gebeurtenissen(spel)); sluitLaag(); await einde()
    })
    // ik gaf op, maar de ander speelt nog door of wacht op mij: hij miste het bericht
    const nogEens = p => { if (ikGafOp && voorbij && p.spelId === ikGafOp) stuur('opgeef', { spelId: ikGafOp }) }
    net.on('zet', nogEens); spelKanaal.on('broadcast', { event: 'vraag-stand' }, m => nogEens((m && m.payload) || {}))
    net.on('deck', p => {
      if (!gast && (!p.deck || S.deckFouten(p.deck).length)) return
      if ((p.ronde ?? 0) > ronde && (voorbij || !spel)) { ronde = p.ronde }
      if ((p.ronde ?? 0) !== ronde) return
      if (spel && !voorbij && net.spelId > ronde) return // er loopt al een spel
      vriendKlaar = true
      if (ikOnline === 0) { vriendDeck = p.deck; if (mijnDeck) maakOnline(); else if (laag.style.display === 'flex' && !mijnDeck) kiesLeger() }
    })
    net.on('nog-eens', p => {
      if ((p.ronde ?? 0) <= ronde) return
      ronde = p.ronde; mijnDeck = vriendDeck = null; vriendKlaar = false
      if (voorbij || !spel) kiesLeger(false, T('{naam} wil nog een keer!', { naam: vriend }))   // 31 dec 2026: in de laag (de melding eronder zag je niet)
    })
  }
  // Elke seconde: de beurtklok. Elke 3 seconden: de stand opvragen als je wacht, of je deck nog eens sturen.
  let tel = 0
  const klokTimer = online ? setInterval(() => {
    if (!doos.isConnected) { clearInterval(klokTimer); net.stop(); lijn.stop(); return }
    tel++
    if (spel && spel.fase === 'spel' && !voorbij && spel.beurtStart) {
      if (gepauzeerd) spel.beurtStart += 1000
      tekenKop()
      if (isMij(spel.aan) && !bezig && !gepauzeerd && Date.now() - spel.beurtStart > BEURTTIJD * 1000) { keuze = null; sluitLaag(); eindeBeurt() }
    }
    if (tel % 3 === 0) {
      if (mijnDeck && (!spel || voorbij || net.spelId <= ronde)) stuurDeck()
      const wacht2 = !spel || voorbij ? false : spel.fase === 'omruilen' ? (spel.omgeruild[0] ? 1 : 0) !== ikOnline : !isMij(spel.aan)
      if (!spel || wacht2 || (mijnDeck && ikOnline === 1)) net.vraagStand()   // !spel: je opende het spel opnieuw; loopt er nog een potje, dan krijg je dat terug
    }
  }, 1000) : null
  const klokTekst = () => {
    if (!online || !spel || spel.fase !== 'spel' || voorbij || !spel.beurtStart) return ''
    const rest = Math.max(0, Math.ceil(BEURTTIJD - (Date.now() - spel.beurtStart) / 1000))
    return ` ⏱${rest}`
  }

  // ——— lagen (menu's) ———
  // spellaag.js: knoppen [tekst (HTML), doe, { keus }]; extra = een vak boven de knoppen (de kaarten bij omruilen)
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'du-knop', html: true, opKnop: ontgrendel })
  const toonLaag = (kop, tekst, knoppen, midden = false, lijst = true, extra) => spellaag.toon(kop, tekst, knoppen, { midden, lijst, extra })
  const sluitLaag = () => spellaag.sluit()

  let gekozen = null
  // Een kant-en-klaar deck per leger: het startdeck uit Duelyst, aangevuld tot 39 kaarten (steeds hetzelfde).
  const klaarDeck = l => S.computerDeck(l, l * 101)
  function generaalCanvas(c, id, maat) {
    const teken = () => { c.width = maat * dpr; c.height = maat * dpr; const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, maat, maat); tekenFrame(x, id, 'breathing', 0, maat / 2, maat, maat / 100) }
    const im = plaat(id); if (im.complete) teken(); else im.addEventListener('load', teken, { once: true })
  }
  // Het beginscherm: kies een deck (verder spelen, een kant-en-klaar deck of een eigen deck), of bouw je decks.
  function kiesLeger(tweede = false, bericht = '') {
    sluitLaag()
    let erbij = null
    if (online && (vriendKlaar || bericht)) { erbij = document.createElement('p'); erbij.className = 'mid'; erbij.textContent = vriendKlaar ? T('{naam} heeft een deck gekozen.', { naam: vriend }) : bericht }
    const rij = toonLaag(tweede ? T('Speler 2: kies je deck') : T('Kies je deck'), '', [], true, false, erbij)
    const oud = bewaard()
    const knopje = (keus, html, f, kleur, generaal) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'du-knop du-leger'; b.dataset.keus = keus
      b.style.background = '#2a1450'; if (kleur) b.style.boxShadow = `inset 0 -4px 0 ${kleur}`
      if (generaal) { const c = document.createElement('canvas'); b.appendChild(c); generaalCanvas(c, generaal, 84) }
      const n = document.createElement('div'); n.innerHTML = html; b.appendChild(n)
      b.onclick = () => { ontgrendel(); f() }
      rij.appendChild(b); return b
    }
    const leer = !tweede && !online && uitleg.knop()
    const leerKnop = () => { knopje('uitleg', leer.tekst + `<small>${leer.klein}</small>`, () => uitleg.start(), '#ffd65a') }
    if (leer && leer.eerst) leerKnop()
    if (!tweede && oud && !online) knopje('verder', '▶ ' + T('Verder spelen') + `<small>${T(LEGERS[oud.spelers[0].leger].naam)} – ${T(LEGERS[oud.spelers[1].leger].naam)}</small>`, () => { sluitLaag(); laad(oud) })
    const gekozenDeck = deck => { if (online) { kiesDeckOnline(deck); return } if (tweede) start2(gekozen.computer, gekozen.niveau, gekozen.deck, deck); else { gekozen = { deck }; kiesTegenstander() } }
    leesDecks().forEach((d, i) => {
      if (!deckKlaar(d)) return
      const b = knopje('deck-' + i, `<span></span><small>${T(LEGERS[d.leger].naam)} · ${KAARTEN[d.generaal].naam}</small>`, () => gekozenDeck(d), LEGERS[d.leger].kleur, d.generaal)
      b.querySelector('span').textContent = '🃏 ' + (d.naam || T('Mijn deck'))
    })
    for (const l of LEGERS.slice(1)) knopje('leger-' + l.id, `${T(l.naam)}<small>${KAARTEN[GENERAAL[l.id]].naam} · ${T('kant-en-klaar')}<br>${T(l.uitleg[0])}</small>`, () => gekozenDeck(klaarDeck(l.id)), l.kleur, GENERAAL[l.id])
    if (!tweede) knopje('decks', '🃏 ' + T('Mijn decks') + `<small>${T('Bouw je eigen decks met alle kaarten')}</small>`, () => { sluitLaag(); openDecks({ doos, teken: { kaartCanvas, generaal: generaalCanvas }, terug: () => kiesLeger(), geluid: GELUID.kies }) }, '#c084fc')
    if (leer && !leer.eerst) leerKnop()
  }
  // spellaag.js: "Tegen wie?" (de computer op drie niveaus, of samen op één telefoon)
  const kiesTegenstander = () => kiesTegenwie(spellaag, { niveaus: S.NIVEAUS, kies: n => (n === 'samen' ? kiesLeger(true) : start2(true, n, gekozen.deck)), terug: () => kiesLeger() })
  function start2(computer, niveau, d1, d2) {
    if (computer) {
      const andere = [1, 2, 3, 4, 5, 6].filter(x => x !== d1.leger), l2 = andere[Math.floor(Math.random() * andere.length)]
      d2 = { ...S.computerDeck(l2, Math.floor(Math.random() * 100000)), generaal: S.GENERAALS[l2][Math.floor(Math.random() * 3)] }
    }
    nieuw({ decks: [d1, d2], niveau: niveau || 'normaal', computer: [false, !!computer] })
  }

  function nieuw(opties) {
    const sp = S.nieuwSpel(opties)
    sp.arena = Math.floor(Math.random() * 5)
    return laad(sp)
  }
  async function laad(sp) {
    sluitLaag(); if (!sp.les) uitleg.sluit()
    spel = sp; voorbij = false; keuze = null; bezig = false; wachtOpWissel = false; effecten.leeg()
    laadArena(spel.arena ?? 0)
    maat()
    await laadAlles(spel)
    bouwBeeld(); ververs()
    if (online) { if (spel.fase === 'omruilen') omruilOnline(); return }
    if (spel.fase === 'omruilen') await omruilFase()
    else if (spel.computer[spel.aan]) await computerBeurt()
    else if (!spel.computer[0] && !spel.computer[1]) await wissel()
  }

  // Het omruil-scherm: tik op tot 2 kaarten; geeft de gekozen indexen.
  function kiesOmruil(p, titelTekst) {
    return new Promise(r => {
      const weg = new Set()
      const knoppen = [[T('Houden'), () => { sluitLaag(); r([...weg]) }, { keus: 'houden' }]]
      const om = document.createElement('div'); om.className = 'du-om'
      toonLaag(titelTekst, T('Tik op tot 2 kaarten die je wilt omruilen.'), knoppen, true, true, om)
      const knop = laag.querySelector('.rij button')
      spel.spelers[p].hand.forEach((id, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'du-kaart'; b.dataset.i = i
        const c = document.createElement('canvas'); b.appendChild(c); om.appendChild(b)
        requestAnimationFrame(() => kaartCanvas(c, id, true))
        b.onclick = () => {
          if (weg.has(i)) weg.delete(i); else if (weg.size < 2) weg.add(i)
          b.classList.toggle('weg', weg.has(i)); GELUID.kies()
          knop.textContent = weg.size ? T('Omruilen ({n})', { n: weg.size }) : T('Houden')
        }
      })
    })
  }
  // Aan het begin: tot 2 kaarten omruilen.
  async function omruilFase() {
    for (const p of [0, 1]) {
      if (spel.omgeruild[p]) continue
      if (spel.computer[p]) { S.computerOmruilen(spel, p); continue }
      if (!spel.computer[0] && !spel.computer[1]) await wissel(p)
      const titelTekst = (!spel.computer[0] && !spel.computer[1] ? naamVan(p) + ': ' : '') + T('Ruil kaarten om')
      const weg = await kiesOmruil(p, titelTekst)
      S.omruilen(spel, p, weg)
    }
    S.gebeurtenissen(spel)
    await laadAlles(spel); bouwBeeld(); bewaar(); ververs()
    GELUID.beurt()
    if (spel.computer[spel.aan]) await computerBeurt()
    else if (!spel.computer[0] && !spel.computer[1]) await wissel()
    else meld(T('Versla de generaal van de ander!'), 2400)
  }

  // muziek (30 dec 2026, Marcel): koor en hoorns; is een van de generaals bijna verslagen, dan komen er trommels bij
  const muziek = maakSpelMuziek({ spel: 'duelyst', doos, stukken: MUZIEK, kies: () => {
    const open = laag.style.display === 'flex'
    const spannend = spel && spel.fase === 'spel' && !voorbij && [0, 1].some(p => { const g = S.generaalVan(spel, p); return g && S.leven(spel, g) <= SPANNEND })
    return { stuk: 'arena', laag: spannend ? 'spanning' : null, hard: open || !spel ? 0.65 : 1 }
  } })
  // De uitleg in stappen (30 dec 2026, Marcel): stapuitleg.js, met het oefenpotje van duelyst-les.js
  const uitleg = maakStapUitleg({
    sleutel: 'fibro_duelyst_uitleg', doos, voor: veld, les, spel: () => spel, zelfde: les.zelfde,
    laad: sp => laad(sp), stop: () => { spel = null; ververs(); kiesLeger() },
    kijk: () => { keuze = null; ververs() },
    klaar: () => toonLaag('🎓 ' + T('Uitleg klaar!'), T('Je kent nu de basis. Tip: begin met een potje op Makkelijk.'), [[T('Een echt potje'), () => kiesLeger(), { keus: 'echt' }], [T('Uitleg opnieuw'), () => uitleg.start(true), { keus: 'opnieuw', licht: true }]], true),
    wijs(stap, z) {
      if (laag.style.display === 'flex' || bezig) return null
      const opVeld = (x, y) => { const [cx, cy] = vakMidden(x, y), r = canvas.getBoundingClientRect(); return { x: r.left + cx, y: r.top + cy, r: TS * 0.56 } }
      if (!z) { if (stap.wijs === 'bloed') return knopBloed; const e = stap.wijs && stap.wijs(spel); return e ? opVeld(e.x, e.y) : null }
      if (z.soort === 'einde') return knopEinde
      if (z.soort === 'loop' || z.soort === 'aanval') { if (keuze && keuze.soort === 'eenheid' && keuze.id === z.id) return opVeld(z.x, z.y); const e = S.eenheidMet(spel, z.id); return e && opVeld(e.x, e.y) }
      if (!keuze || keuze.soort !== 'kaart' || keuze.index !== z.index) return hand.children[z.index]
      return z.soort === 'vervang' ? info.querySelector('.du-vervang') : opVeld(z.x, z.y)
    },
  })
  function toonRegels(terug) {
    toonLaag('❓ ' + T('Spelregels'), [
      T('Twee generaals vechten op een veld van 9 bij 5. Wie de generaal van de ander op 0 leven krijgt, wint.'),
      T('Mana: je begint met 2 (de tweede speler met 3) en krijgt er elke beurt 1 bij, tot 9. De blauwe vakjes zijn manabronnen: wie erop komt, krijgt 1 mana extra.'),
      T('Kaarten: tik op een kaart en dan op een vakje. Een minion komt naast een eenheid van jou en moet een beurt wachten. Een keer per beurt mag je een kaart vervangen. Aan het eind van je beurt trek je een kaart (hand max 6).'),
      T('Eenheden: lopen 2 vakjes (niet door vijanden heen), dan aanvallen op een vakje ernaast (ook schuin). Wie aangevallen wordt, slaat terug als hij kan. Artefacten maken je generaal sterker en gaan 3 klappen mee.'),
      T('De bloedspreuk van je generaal (🩸) kost 1 mana. Hij is klaar in je 3e en 5e beurt, en vanaf je 7e beurt elke beurt.'),
      T('Decks: kies een kant-en-klaar deck of bouw er zelf een bij Mijn decks: je generaal en 39 kaarten van je leger of neutraal, max 3 dezelfde. Alle 299 kaarten van de basisset doen mee.'),
      T('Sleutelwoorden: Provoceer (vijanden ernaast kunnen niet weg), Vliegen (overal heen), Snel (meteen aanvallen), Afstand (alles raken), Dubbel (twee keer), Knal (een hele rij), Rugsteek (van achteren), IJver (naast je generaal), Infiltreer (bij de ander), Groei, Dodenwacht, Laatste wens, Openingszet, Luchtlanding (overal neerzetten).'),
      T(MUZIEKREGEL),
      T('Gebaseerd op OpenDuelyst van Counterplay Games (CC0: vrij te gebruiken). Kaarten, plaatjes en animaties komen van het origineel.'),
    ].join('\n\n'), [[T('Terug'), () => (terug ? terug() : sluitLaag())]])
  }
  function toonMenu() {
    if (!spel || voorbij) return
    if (spel.les) {
      toonLaag('🎓 ' + T('Leer het spel'), '', [[T('Terug naar het spel'), () => sluitLaag()], ['❓ ' + T('Spelregels'), () => toonRegels(toonMenu)],
        ...(bezig || !uitleg.klaarVoorZet() ? [] : [['↻ ' + T('Uitleg opnieuw'), () => uitleg.start(true), { keus: 'opnieuw' }]]), [T('Stoppen met de uitleg'), () => { sluitLaag(); uitleg.weg() }, { keus: 'stop' }]])
      return
    }
    toonLaag('⚔️ OpenDuelyst', '', [
      [T('Terug naar het spel'), () => sluitLaag()],
      ['❓ ' + T('Spelregels'), () => toonRegels(toonMenu)],
      ...(online ? [] : [['↻ ' + T('Nieuw spel'), () => kiesLeger()], ['🎓 ' + T('Leer het spel'), () => uitleg.start(), { keus: 'uitleg' }]]),
      ['🏳️ ' + T('Opgeven'), () => toonLaag(T('Opgeven'), T('Weet je het zeker? Dan wint de ander.'), [[T('Ja, opgeven'), () => { sluitLaag(); if (online) { geefOpOnline(); return } S.geefOp(spel, spel.computer[0] ? 1 : spel.computer[1] ? 0 : spel.aan); einde() }], [T('Nee'), () => toonMenu()]], true)],
    ])
  }
  doos.querySelector('.du-menu').onclick = () => { ontgrendel(); toonMenu() }

  // ——— invoer ———
  canvas.addEventListener('pointerdown', ev => {
    const r = canvas.getBoundingClientRect(), v = vakOp(ev.clientX - r.left, ev.clientY - r.top)
    if (v) tik(v[0], v[1])
  })
  function toets(ev) {
    if (!spel || laag.style.display === 'flex') return
    const k = ev.key
    if (k === 'e' || k === 'E') { eindeBeurt(); ev.preventDefault() }
    else if (k === 'Escape') { keuze = null; ververs() }
    else if (k === 'b' || k === 'B') kiesBloed()
    else if (/^[1-6]$/.test(k)) kiesKaart(Number(k) - 1)
  }
  window.addEventListener('keydown', toets)
  const pauze = ev => { gepauzeerd = !!(ev && ev.detail && ev.detail.aan) }
  window.addEventListener('fibro-spel-pauze', pauze)

  // ——— tekenlus ———
  let lopend = true
  function lus() {
    if (!lopend) return
    if (!document.hidden && W > 0) tekenVeld()
    requestAnimationFrame(lus)
  }
  maat(); requestAnimationFrame(lus)

  // test-haakje
  window.__duelyst = {
    uitleg,
    muziek: muziek.staat, S, spel: () => spel, bezig: () => bezig, voorbij: () => voorbij, keuze: () => keuze, klaar: () => !!spel && !bezig,
    tik, kiesKaart, kiesBloed, eindeBeurt: () => eindeBeurt(), nieuw, laad, vervang, online: { ik: ikOnline, nr: () => net && net.nr, spelId: () => net && net.spelId, ronde: () => ronde, mis: n => lijn && lijn.mis(n), gemist: () => lijn && lijn.gemist },
    scherm: (x, y) => { const [cx, cy] = vakMidden(x, y), r = canvas.getBoundingClientRect(); return { x: r.left + cx, y: r.top + cy } },
  }

  kiesLeger(); if (online) net.vraagStand()
  return () => { lopend = false; uitleg.sluit(); if (klokTimer) clearInterval(klokTimer); window.removeEventListener('keydown', toets); window.removeEventListener('fibro-spel-pauze', pauze); volger.stop(); if (net) { net.stop(); lijn.stop() } }
}
