// tanks-ui.js - het scherm van Tanks of Freedom 🪖 (24 dec 2026, Marcel). Begonnen uit het arcade-sjabloon van
// Stekky Studio. De regels staan in tanks.js, het tekenwerk in tanks-teken.js (pixelart van P1X, MIT).
//
// Kies een kaart en een tegenstander (de computer: makkelijk, normaal, moeilijk, of samen op één telefoon). Schuif de
// kaart met je vinger, knijp of gebruik + en − om te zoomen. Tik op je eenheid: de groene vakjes zijn waar hij heen kan;
// tik er een aan om te lopen. Rood = aanvallen of innemen. Tik op een gebouw van jou om een eenheid te maken.
// Toetsen: pijltjes = de kiezer, Enter = tikken, N = volgende eenheid, E = einde beurt, + en − = zoomen.
// Een potje blijft bewaard (fibro_tanks_potje).
// Online met een vriend (27 dec 2026, Marcel): speler 1 houdt het echte veld bij, en speler 2 krijgt alleen wat zijn eigen
// eenheden en gebouwen kunnen zien (sinds 31 dec 2026: delerkanaal.js en tanks-lijn.js). Speler 2 stuurt alleen wat hij wil
// doen. De berichten gaan eerst rechtstreeks (p2p), en als dat niet lukt via de server (p2pkanaal.js).
import * as S from './tanks.js?v=1'
import * as D from './tanks-teken.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'
import { maakSpelLaag, kiesTegenstander, beurtDoorgeven } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { maakSpelMuziek, MUZIEKREGEL } from './lusmuziek.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'
import { maakEffecten } from './effecten.js?v=1'
import { maakBeurtNet } from './beurtnet.js?v=1'
import { maakP2pKanaal } from './p2pkanaal.js?v=1'
import { maakDelerKanaal, maakBewaarplek } from './delerkanaal.js?v=1'
import * as L from './tanks-lijn.js?v=1'
import { maakStapUitleg } from './stapuitleg.js?v=1'
import * as les from './tanks-les.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))   // 30 dec 2026: wat van je vriend komt, blijft tekst
Object.assign(window.FIBRO_EN ||= {}, {
  'Kies een kaart': 'Choose a map', 'Tegen wie?': 'Against whom?', 'Makkelijk': 'Easy', 'Normaal': 'Normal', 'Moeilijk': 'Hard',
  'Samen op één telefoon': 'Together on one phone', 'Tegen de computer': 'Against the computer', 'Verder spelen': 'Continue',
  'Nieuw spel': 'New game', 'Terug': 'Back', 'Terug naar het spel': 'Back to the game', 'Spelregels': 'Rules', 'Opgeven': 'Give up',
  'Einde beurt': 'End turn', 'Volgende': 'Next', 'Beurt {n}': 'Turn {n}', 'Blauw': 'Blue', 'Rood': 'Red', 'Klein': 'Small',
  'Middel': 'Medium', 'Groot': 'Large', 'Record {n}': 'Best {n}', '{n} punten': '{n} points',
  'Kruispunt': 'Crossroad', 'Gesplitst': 'Split', 'Wildernis': 'Heart of the Wild', 'Hekwerk': 'Fences', 'Bosrand': 'Forest Edge',
  'Stadsarena': 'City Arena', 'Koning van de heuvel': 'King of the Hill', 'Rivierdal': 'River Valley', 'Grote stad': 'Big City',
  'Stadsrand': 'Outskirts', 'Grondgebied': 'Territorial',
  'Soldaat': 'Soldier', 'Tank': 'Tank', 'Helikopter': 'Helicopter', 'Hoofdkwartier': 'Headquarters', 'Kazerne': 'Barracks',
  'Fabriek': 'Factory', 'Vliegveld': 'Airport', 'Zendmast': 'Radio tower', 'van niemand': 'nobody\'s',
  'Leven': 'Life', 'Aanval': 'Attack', 'Kan terugslaan': 'Can strike back', 'Klaar voor deze beurt': 'Done for this turn',
  '+{n} AP per beurt': '+{n} AP per turn', 'Maak {wat} · {n} AP': 'Build {wat} · {n} AP', 'Te weinig AP': 'Not enough AP',
  'De uitgang is bezet': 'The exit is blocked', 'Tik op een eenheid of gebouw van jou.': 'Tap one of your units or buildings.',
  'Jouw beurt': 'Your turn', '{wie} is aan zet…': '{wie} is playing…', 'Beurt voor {wie}': 'Turn for {wie}',
  'Geef de telefoon aan {wie}.': 'Hand the phone to {wie}.', 'Ik ben er': 'I\'m ready', 'Gewonnen!': 'You won!', 'Verloren': 'You lost',
  '{wie} wint!': '{wie} wins!', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  '{b} beurten · {g} eenheden verslagen · {i} gebouwen ingenomen': '{b} turns · {g} units defeated · {i} buildings captured',
  'Weet je het zeker? Dan wint de ander.': 'Are you sure? Then the other side wins.', 'Ja, opgeven': 'Yes, give up', 'Nee': 'No',
  'Mist': 'Fog', 'Geen AP meer: tik op Einde beurt.': 'No AP left: tap End turn.',
  'Neem het hoofdkwartier van de ander in!': 'Capture the other side\'s headquarters!',
  'Twee legers vechten om de kaart. Win door met een soldaat het hoofdkwartier van de ander in te nemen.':
    'Two armies fight over the map. Win by capturing the other side\'s headquarters with a soldier.',
  'Elke beurt krijg je actiepunten (AP) van je gebouwen: het hoofdkwartier 20, een zendmast 15, een vliegveld 5. AP die je niet gebruikt, houd je.':
    'Every turn you get action points (AP) from your buildings: headquarters 20, a radio tower 15, an airport 5. AP you don\'t use, you keep.',
  'Lopen kost 1 AP per vakje, aanvallen en innemen 1 AP. Elke eenheid heeft ook zijn eigen AP per beurt: soldaat 4, tank 6, helikopter 8. Je ziet alleen wat je eenheden en gebouwen kunnen zien.':
    'Moving costs 1 AP per square, attacking and capturing 1 AP. Each unit also has its own AP per turn: soldier 4, tank 6, helicopter 8. You only see what your units and buildings can see.',
  'Aanvallen: soldaat 5 schade, tank 10, helikopter 8. Leeft de ander nog en heeft hij AP, dan slaat hij terug. Een tank kan geen helikopter raken.':
    'Attacking: soldier 5 damage, tank 10, helicopter 8. If the other one survives and has AP, it strikes back. A tank can\'t hit a helicopter.',
  'Alleen een soldaat kan een gebouw innemen: hij gaat naar binnen. Bij een zendmast blijft hij staan. In een kazerne of het hoofdkwartier maak je soldaten (25 en 40 AP), in een fabriek tanks (50), op een vliegveld helikopters (70).':
    'Only a soldier can capture a building: it goes inside. At a radio tower it stays outside. In barracks or headquarters you build soldiers (25 and 40 AP), in a factory tanks (50), at an airport helicopters (70).',
  'Jij': 'You', 'je vriend': 'your friend', 'Wachten op {naam}…': 'Waiting for {naam}…', '{naam} kiest een kaart.': '{naam} is choosing a map.',
  '{naam} kiest een kaart voor een nieuw spel.': '{naam} is choosing a map for a new game.',
  'Jij bent {kleur} en begint!': 'You are {kleur} and go first!', 'Jij bent {kleur}. {naam} begint.': 'You are {kleur}. {naam} goes first.',
  '{naam} geeft op.': '{naam} gives up.', 'Je tijd is om.': 'Your time is up.',
  'Je speelt met {naam}. Kies een kaart.': 'You are playing with {naam}. Choose a map.',
  'Rechtstreeks verbonden met {naam}': 'Connected directly to {naam}', 'Verbonden met {naam} via de tussenserver': 'Connected to {naam} through the relay server', 'Verbonden met {naam} via de server': 'Connected to {naam} through the server',
  'Even wachten': 'Hold on', 'Oké': 'OK', 'Het potje is weg. {naam} kiest een nieuwe kaart.': 'The game is gone. {naam} is choosing a new map.',
  'Online heb je 2 minuten per beurt.': 'Online you have 2 minutes per turn.',
  'Gebaseerd op Tanks of Freedom van P1X (MIT-licentie).': 'Based on Tanks of Freedom by P1X (MIT licence).',
})
// de uitleg in stappen (tanks-les.js)
Object.assign(window.FIBRO_EN, {
  'Jij bent blauw. Je wint als een soldaat van jou het rode hoofdkwartier inneemt. Dat staat hier. De gele ring wijst steeds aan waar je tikt.': 'You are blue. You win when one of your soldiers captures the red headquarters. It is right here. The yellow ring always shows where to tap.',
  'Tik op je soldaat en dan op het vakje in de ring. Elk vakje kost 1 actiepunt (⚡ AP).': 'Tap your soldier, then the square in the ring. Every square costs 1 action point (⚡ AP).',
  'Neem de kazerne in: tik op je soldaat en dan op het gebouw. Alleen soldaten kunnen dit. Hij gaat naar binnen.': 'Capture the barracks: tap your soldier, then the building. Only soldiers can do this. He goes inside.',
  'De kazerne is van jou. Tik erop en dan onderaan op Maak soldaat. Dat kost 25 AP.': 'The barracks are yours. Tap them, then Build soldier at the bottom. That costs 25 AP.',
  'Rijd met je tank naar de vijand: tik op de tank en dan op het vakje naast de rode soldaat.': 'Drive your tank to the enemy: tap the tank, then the square next to the red soldier.',
  'Vuur! Tik op je tank en dan op de rode soldaat.': 'Fire! Tap your tank, then the red soldier.',
  'Hier zie je je AP. Tussen haakjes staat hoeveel je er elke beurt bij krijgt van je gebouwen. Wat je overhoudt, blijf je houden.': 'Here you see your AP. The number in brackets is what your buildings give you every turn. What you don\'t use, you keep.',
  'Klaar voor nu. Tik op Einde beurt.': 'Done for now. Tap End turn.',
  'Hij viel je tank aan, maar je tank schoot terug! Dat gebeurt als een eenheid nog AP over heeft. Laat dus soms wat AP over.': 'He attacked your tank, but your tank shot back! That happens when a unit still has AP left. So sometimes save some AP.',
  'Nu winnen. Tik op je nieuwe soldaat en loop naar het vakje naast het rode hoofdkwartier.': 'Time to win. Tap your new soldier and walk to the square next to the red headquarters.',
  'Neem het hoofdkwartier in: tik op je soldaat en dan op het gebouw. Zo win je!': 'Capture the headquarters: tap your soldier, then the building. That wins the game!',
})
const SLEUTEL = 'fibro_tanks_potje'
const SPELERNAAM = ['Blauw', 'Rood'], KLEUR = ['#3aa0ff', '#ff4d5e']
const MAAKT_NAAM = ['soldaat', 'tank', 'helikopter']
// potje.js: het potje blijft bewaard tot het afgelopen is
const potje = maakPotje(SLEUTEL, { inpakken: s => ({ ...s, gebeurd: [] }), geldig: s => !s.afgelopen && S.KAARTEN.some(k => k.id === s.kaart) })

const GELUID = {
  stap: () => toon(180, 0.04, { type: 'square', luid: 0.015 }),
  kies: () => toon(660, 0.05, { type: 'square', luid: 0.02 }),
  schiet: soort => soort === S.SOLDAAT ? ruis(0.12, { van: 3000, naar: 900, q: 2, luid: 0.12 }) : soort === S.TANK ? (ruis(0.3, { soort: 'lowpass', van: 1200, naar: 150, luid: 0.25 }), toon(90, 0.2, { naar: 45, luid: 0.08 })) : ruis(0.18, { van: 4000, naar: 1500, q: 3, luid: 0.14 }),
  boem: () => { ruis(0.7, { soort: 'lowpass', van: 1000, naar: 60, luid: 0.35 }); toon(70, 0.5, { naar: 35, luid: 0.12 }) },
  inname: () => [523, 659, 784, 1046].forEach((f, i) => toon(f, 0.12, { type: 'square', luid: 0.03, wacht: i * 0.09 })),
  maak: () => { toon(330, 0.08, { type: 'square', luid: 0.03 }); toon(494, 0.12, { type: 'square', luid: 0.03, wacht: 0.08 }) },
  beurt: () => { toon(392, 0.1, { type: 'triangle', luid: 0.05 }); toon(587, 0.16, { type: 'triangle', luid: 0.05, wacht: 0.1 }) },
}

const BEURTTIJD = 120 // online: seconden per beurt (veel eenheden, dus langer dan de 30 s van een gewoon beurtspel)

const MUZIEK = { mars: 48, vijand: 8 }   // tests/gen/spellen_muziek.py: hoe lang één rondje duurt

export function start({ solo, spelKanaal, benIkSpeler1 = true, vriendNaam } = {}) {
  const online = !!spelKanaal && !solo, ikOnline = benIkSpeler1 ? 0 : 1
  const gast = online && ikOnline === 1   // speler 2: krijgt alleen wat hij kan zien (delerkanaal.js)
  const vriend = vriendNaam || T('je vriend')
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🪖 ' + 'Tanks of Freedom' // STUDIO-TITEL

  inhoud.innerHTML = `<style>
    .tk{position:absolute;inset:0;background:#1a0a2e;color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden;display:flex;flex-direction:column;padding-top:58px;box-sizing:border-box;font-family:inherit}
    .tk-kop{display:flex;gap:6px;align-items:center;padding:0 8px 6px;font-weight:800;font-size:15px;flex-wrap:wrap}
    .tk-kop span{background:#2a1450;border-radius:12px;padding:6px 10px;white-space:nowrap}
    .tk-kop.online{flex-wrap:nowrap}
    .tk-kop.online .tk-wie{min-width:0;overflow:hidden;text-overflow:ellipsis}
    .tk-kop .tk-wie i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:6px;vertical-align:-1px}
    .tk-kop button{margin-left:auto;min-width:44px;min-height:40px;border:0;border-radius:12px;background:#3a1d66;color:#fff;font-size:18px}
    .tk-veld{position:relative;flex:1;min-height:0;background:#2b8fd6;touch-action:none}
    .tk-veld canvas{position:absolute;inset:0;width:100%;height:100%;display:block;image-rendering:pixelated;touch-action:none}
    .tk-zoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px}
    .tk-zoom button{width:44px;height:44px;border:0;border-radius:12px;background:#1a0a2ecc;color:#fff;font-size:22px;font-weight:800}
    .tk-melding{position:absolute;left:50%;top:10px;transform:translateX(-50%);background:#1a0a2ee6;border-radius:14px;padding:8px 14px;font-weight:700;font-size:15px;display:none;white-space:nowrap;max-width:90%;overflow:hidden;text-overflow:ellipsis}
    .tk-onder{display:flex;gap:8px;padding:8px;align-items:stretch;background:#1a0a2e}
    .tk-kaartje{flex:1;min-width:0;background:#2a1450;border-radius:14px;padding:6px 8px;display:flex;gap:8px;align-items:center;font-size:13px;min-height:52px}
    .tk-kaartje canvas{width:32px;height:42px;image-rendering:pixelated;flex:none}
    .tk-kaartje b{font-size:15px}
    .tk-kaartje .tk-k-tekst{min-width:0;line-height:1.3}
    .tk-kaartje button{margin-left:auto;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:14px;min-height:44px;padding:0 10px}
    .tk-kaartje button:disabled{opacity:.4}
    .tk-volgende span{display:none}
    @media(min-width:430px){.tk-volgende span{display:inline}}
    .tk-knop{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:15px;min-height:52px;padding:0 12px}
    .tk-knop:disabled{opacity:.4}
    .tk-einde.pols{animation:tkpols 1s ease-in-out infinite}
    @keyframes tkpols{50%{box-shadow:0 0 0 6px #c084fc66}}
    .tk-laag{position:absolute;inset:0;background:rgba(26,10,46,.93);display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:70px 16px 16px;text-align:center;z-index:5;box-sizing:border-box;overflow:auto}
    .tk-laag h2{margin:0;font-size:26px}
    .tk-laag p{margin:0;opacity:.92;max-width:480px;line-height:1.45;white-space:pre-line}
    .tk-laag .rij{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;width:min(520px,100%)}
    .tk-laag .rij button small{display:block;font-weight:600;font-size:12px;opacity:.85}
    .tk-laag .rij [data-keus=uitleg]{grid-column:1/-1}
    .tk-laag .rij [data-keus=uitleg]:first-child{box-shadow:0 0 0 2px #ffd65a}
    .tk-laag .rij.lijst{grid-template-columns:1fr;width:min(340px,100%)}
  </style>
  <div class="tk">
    <div class="tk-kop${online ? ' online' : ''}"><span class="tk-wie"></span><span class="tk-ap"></span><button type="button" class="tk-menu" aria-label="Menu">⚙️</button></div>
    <div class="tk-veld"><canvas></canvas><div class="tk-zoom"><button type="button" class="tk-in" aria-label="+">+</button><button type="button" class="tk-uit" aria-label="−">−</button></div><div class="tk-melding"></div></div>
    <div class="tk-onder"><div class="tk-kaartje"></div><button type="button" class="tk-knop tk-volgende">▶ <span></span></button><button type="button" class="tk-knop tk-einde"></button></div>
    <div class="tk-laag"><h2></h2><p></p><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.tk'), veld = doos.querySelector('.tk-veld'), canvas = veld.querySelector('canvas'), g = canvas.getContext('2d')
  const kaartje = doos.querySelector('.tk-kaartje'), laag = doos.querySelector('.tk-laag'), melding = doos.querySelector('.tk-melding')
  const knopEinde = doos.querySelector('.tk-einde'), knopVolgende = doos.querySelector('.tk-volgende')
  knopEinde.textContent = T('Einde beurt'); knopVolgende.querySelector('span').textContent = T('Volgende')

  let img = null, spel = null, kaartPlaat = null, onder = null, keuze = null, bereik = null, zichtSet = null
  let cam = { x: 0, y: 0, z: 1.5 }, cursor = null, bezig = false, voorbij = false, gepauzeerd = false
  let animPos = new Map(), schade = [], spoken = [], tijd0 = performance.now(), vuil = true
  const effecten = maakEffecten()   // effecten.js: ontploffingen en getallen
  const dpr = Math.min(2, window.devicePixelRatio || 1)

  // ——— maten ———
  let W = 0, H = 0
  // canvasmaat.js: groeit mee met het scherm (ook als het vak op een iPhone bij het begin nog geen maat heeft)
  const volger = volgMaat(veld, m => {
    W = Math.max(100, m.breed); H = Math.max(100, m.hoog)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); vuil = true
  }, { minBreed: 60, minHoog: 60 })

  // ——— wereld ↔ scherm ———
  const midden = (x, y) => { const [wx, wy] = D.wereld(x, y); return [onder.ox + wx, onder.oy + wy + 16] }
  const naarScherm = (px, py) => [(px - cam.x) * cam.z + W / 2, (py - cam.y) * cam.z + H / 2]
  function vakOp(sx, sy) {
    const px = (sx - W / 2) / cam.z + cam.x, py = (sy - H / 2) / cam.z + cam.y
    return D.vakVanWereld(px - onder.ox, py - onder.oy)
  }
  function kijkNaar(x, y, direct = true) { const [px, py] = midden(x, y); if (direct) { cam.x = px; cam.y = py } else { camDoel = { x: px, y: py } } vuil = true }
  let camDoel = null
  const zoom = (f, sx = W / 2, sy = H / 2) => {
    const px = (sx - W / 2) / cam.z + cam.x, py = (sy - H / 2) / cam.z + cam.y
    cam.z = Math.max(0.6, Math.min(4, cam.z * f))
    cam.x = px - (sx - W / 2) / cam.z; cam.y = py - (sy - H / 2) / cam.z; vuil = true
  }
  doos.querySelector('.tk-in').onclick = () => zoom(1.25)
  doos.querySelector('.tk-uit').onclick = () => zoom(0.8)

  // ——— wie speelt ———
  // Online: spel.blauw = welke speler (0 = de uitnodiger) blauw is; dat wisselt elk potje, want blauw begint.
  const ikKleur = () => (spel && spel.blauw === ikOnline ? 0 : 1)
  const mens = p => spel && (online ? p === ikKleur() : !spel.computer[p])
  const wieNaam = p => (online ? (p === ikKleur() ? T('Jij') : vriend) : T(SPELERNAAM[p]))
  const tegenComputer = () => spel && (spel.computer[0] || spel.computer[1])
  const kijker = () => (online ? ikKleur() : !tegenComputer() ? spel.speler : spel.computer[0] ? 1 : 0)   // wiens mist we tekenen
  const zichtbaar = (x, y) => !spel.mist || (zichtSet && zichtSet.has(x + ',' + y))
  function verversZicht() { zichtSet = S.zicht(spel, kijker()); vuil = true }

  // ——— tekenen ———
  function teken(nu) {
    if (!spel || !onder || !img) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2b8fd6'; g.fillRect(0, 0, canvas.width, canvas.height); return }
    const tijd = nu - tijd0
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false
    g.fillStyle = '#2b8fd6'; g.fillRect(0, 0, canvas.width, canvas.height)
    g.setTransform(cam.z * dpr, 0, 0, cam.z * dpr, (W / 2 - cam.x * cam.z) * dpr, (H / 2 - cam.y * cam.z) * dpr)
    g.imageSmoothingEnabled = false
    g.drawImage(onder.canvas, 0, 0)
    for (const s of schade) { const [cx, cy] = midden(s.x, s.y); D.tekenSchade(g, img, s.frame, cx, cy) }
    // markeringen
    if (bereik && keuze && keuze.eenheid) {
      const u = spel.eenheden.find(e => e.id === keuze.eenheid)
      if (u) for (const t of bereik.values()) {
        const [cx, cy] = midden(t.x, t.y)
        D.tekenMarkering(g, img, u.ap - t.kost >= 1 ? (doelNaast(u, t.x, t.y) ? 1 : 0) : 2, cx, cy)
      }
      if (u) for (const d of doelenVan(u)) { const [cx, cy] = midden(d.x, d.y); D.tekenMarkering(g, img, 3, cx, cy) }
    }
    // kiezer (op de grond, onder de eenheden)
    const k = keuze ? (keuze.eenheid ? spel.eenheden.find(e => e.id === keuze.eenheid) : keuze.gebouw ? spel.gebouwen.find(b => b.id === keuze.gebouw) : keuze.vak) : null
    if (k) { const a = keuze.eenheid && animPos.get(keuze.eenheid); const [cx, cy] = midden(a ? a.x : k.x, a ? a.y : k.y); D.tekenKiezer(g, img, cx, cy, tijd) }
    // alles wat hoog is, van achter naar voren
    const lijst = []
    for (const d of kaartPlaat.dingen) lijst.push({ x: d.x, y: d.y, z: 0, f: (cx, cy) => D.tekenDing(g, img, d, cx, cy) })
    for (const b of spel.gebouwen) lijst.push({ x: b.x, y: b.y, z: 0, f: (cx, cy) => D.tekenGebouw(g, img, b, cx, cy, tijd) })
    for (const u of [...spel.eenheden, ...spoken.map(s => s.u)]) {
      const a = animPos.get(u.id)
      const x = a ? a.x : u.x, y = a ? a.y : u.y
      if (!a && !zichtbaar(u.x, u.y) && u.speler !== kijker()) continue
      if (a && a.verborgen) continue
      const spook = spoken.find(s => s.u === u)
      lijst.push({ x, y, z: 1, f: (cx, cy) => D.tekenEenheid(g, img, u, cx, cy, tijd, { omgedraaid: (a ? a.links : u.links) || false,
        moe: u.speler === spel.speler && mens(u.speler) && u.ap < 1, flits: spook && !spook.gewoon ? Math.floor(tijd / 80) % 2 === 0 : (a && a.flits) }) })
    }
    lijst.sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.z - b.z || a.x - b.x)
    for (const l of lijst) { const [wx, wy] = D.wereld(l.x, l.y); l.f(onder.ox + wx, onder.oy + wy + 16) }
    // de mist
    if (spel.mist) {
      g.fillStyle = 'rgba(12,8,30,.5)'
      g.beginPath()
      for (let y = 0; y < spel.h; y++) for (let x = 0; x < spel.w; x++) {
        if (spel.grond[y][x] < 0 || zichtbaar(x, y)) continue
        const [cx, cy] = midden(x, y)
        g.moveTo(cx, cy - 16); g.lineTo(cx + 32, cy); g.lineTo(cx, cy + 16); g.lineTo(cx - 32, cy); g.closePath()
      }
      g.fill()
    }
    if (cursor) { const [cx, cy] = midden(cursor.x, cursor.y); g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy - 16); g.lineTo(cx + 32, cy); g.lineTo(cx, cy + 16); g.lineTo(cx - 32, cy); g.closePath(); g.stroke() }
    // ontploffingen en getallen
    effecten.teken(g, {
      boem: (g, e, fase) => { const [cx, cy] = midden(e.x, e.y); D.tekenOntploffing(g, img, cx, cy, fase, e.groot) },
      tekst: (g, e, fase) => { const [cx, cy] = midden(e.x, e.y); g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(e.tekst, cx + 1, cy - 24 - fase * 14 + 1); g.fillStyle = e.kleur; g.fillText(e.tekst, cx, cy - 24 - fase * 14) },
    })
  }
  function doelNaast(u, x, y) {
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const ex = x + dx, ey = y + dy
      const d = S.eenheidOp(spel, ex, ey)
      if (d && d.speler !== u.speler && zichtbaar(ex, ey) && S.kanRaken(u, d) && u.aanvallen > 0) return true
      const b = S.gebouwOp(spel, ex, ey)
      if (b && u.soort === S.SOLDAAT && b.speler !== u.speler) return true
    }
    return false
  }
  function doelenVan(u) {
    const uit = []
    for (const d of spel.eenheden) if (S.magAanvallen(spel, u, d) && zichtbaar(d.x, d.y)) uit.push(d)
    for (const b of spel.gebouwen) if (S.magInnemen(spel, u, b)) uit.push(b)
    return uit
  }

  // ——— kop, kaartje en knoppen ———
  function werkBij() {
    if (!spel) return
    const p = spel.speler
    doos.querySelector('.tk-wie').innerHTML = `<i style="background:${KLEUR[p]}"></i>`
    doos.querySelector('.tk-wie').append(klokTekst() + wieNaam(p) + ' · ' + T('Beurt {n}', { n: spel.beurt }))
    const pot = online ? ikKleur() : p   // online zie je altijd je eigen AP
    const bonus = spel.gebouwen.filter(b => b.speler === pot).reduce((s, b) => s + S.GEBOUW[b.soort].bonus, 0)
    doos.querySelector('.tk-ap').textContent = '⚡ ' + spel.ap[pot] + ' AP  (+' + bonus + ')'
    const aanZet = mens(p) && !bezig && !voorbij
    knopEinde.disabled = !aanZet; knopVolgende.disabled = !aanZet
    knopEinde.classList.toggle('pols', aanZet && !spel.les && (spel.ap[p] < 1 || !spel.eenheden.some(u => u.speler === p && u.ap >= 1)))
    vulKaartje()
    vuil = true
  }
  function portret(soort, speler) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 42
    const cg = c.getContext('2d'); cg.imageSmoothingEnabled = false
    if (img && img.portretten) { const [sx, sy, sw, sh] = D.portretVlak(soort, speler); cg.drawImage(img.portretten, sx, sy, sw, sh, 0, 0, 32, 42) }
    return c
  }
  function vulKaartje() {
    kaartje.innerHTML = ''
    const tekst = document.createElement('div'); tekst.className = 'tk-k-tekst'
    const u = keuze && keuze.eenheid ? spel.eenheden.find(e => e.id === keuze.eenheid) : null
    const b = keuze && keuze.gebouw ? spel.gebouwen.find(e => e.id === keuze.gebouw) : null
    if (u) {
      const e = S.EENHEID[u.soort]
      kaartje.appendChild(portret(u.soort, u.speler))
      tekst.innerHTML = `<b style="color:${KLEUR[u.speler]}"></b><br>❤️ ${esc(u.leven)}/${e.leven} · ⚡ ${esc(u.ap)}/${e.ap} · 💥 ${e.aanval}<br><span style="opacity:.8"></span>`
      tekst.querySelector('b').textContent = T(e.naam)
      tekst.querySelector('span').textContent = u.ap >= 1 ? T('Kan terugslaan') : T('Klaar voor deze beurt')
      kaartje.appendChild(tekst)
    } else if (b) {
      const info = S.GEBOUW[b.soort]
      tekst.innerHTML = `<b></b><br><span></span>`
      tekst.querySelector('b').textContent = T(info.naam)
      tekst.querySelector('b').style.color = b.speler >= 0 ? KLEUR[b.speler] : '#ddd'
      tekst.querySelector('span').textContent = (b.speler >= 0 ? T(SPELERNAAM[b.speler]) : T('van niemand')) + (info.bonus ? ' · ' + T('+{n} AP per beurt', { n: info.bonus }) : '')
      kaartje.appendChild(tekst)
      if (b.speler === spel.speler && mens(spel.speler) && info.maakt !== null && !voorbij) {
        const knop = document.createElement('button'); knop.type = 'button'; knop.className = 'tk-maak'
        knop.textContent = T('Maak {wat} · {n} AP', { wat: T(MAAKT_NAAM[info.maakt]), n: info.prijs })
        knop.disabled = bezig || !S.magMaken(spel, b)
        if (knop.disabled && !bezig) knop.title = spel.ap[b.speler] < info.prijs ? T('Te weinig AP') : T('De uitgang is bezet')
        knop.onclick = e => { e.stopPropagation(); doeMaak(b) }
        kaartje.appendChild(knop)
      }
    } else {
      tekst.textContent = voorbij ? '' : mens(spel.speler) ? (spel.ap[spel.speler] < 1 ? T('Geen AP meer: tik op Einde beurt.') : T('Tik op een eenheid of gebouw van jou.')) : T('{wie} is aan zet…', { wie: wieNaam(spel.speler) })
      kaartje.appendChild(tekst)
    }
  }
  function toonMelding(t, ms = 1800) {
    melding.textContent = t; melding.style.display = 'block'
    clearTimeout(toonMelding.t); toonMelding.t = setTimeout(() => { melding.style.display = 'none' }, ms)
  }

  // ——— kiezen en handelen ———
  function kies(k) {
    keuze = k; bereik = null
    if (k && k.eenheid) { const u = spel.eenheden.find(e => e.id === k.eenheid); if (u && u.speler === spel.speler && mens(u.speler)) bereik = S.bereik(spel, u, zichtSet) }
    werkBij()
  }
  const wacht = ms => new Promise(r => setTimeout(r, ms))
  async function tik(x, y) {
    if (!spel || bezig || voorbij || !mens(spel.speler) || laagOpen()) return
    ontgrendel()
    const u = keuze && keuze.eenheid ? spel.eenheden.find(e => e.id === keuze.eenheid) : null
    const hier = S.eenheidOp(spel, x, y), b = S.gebouwOp(spel, x, y)
    const zie = zichtbaar(x, y)
    if (u && u.speler === spel.speler) {
      if (bereik && bereik.has(x + ',' + y)) return mijnZet({ soort: 'beweeg', eenheid: u, x, y })
      if (hier && zie && S.magAanvallen(spel, u, hier)) return mijnZet({ soort: 'aanval', eenheid: u, doel: hier })
      if (b && S.magInnemen(spel, u, b)) return mijnZet({ soort: 'inname', eenheid: u, gebouw: b })
    }
    if (hier && (zie || hier.speler === spel.speler)) { if (hier.speler === spel.speler) GELUID.kies(); return kies({ eenheid: hier.id }) }
    if (b) { GELUID.kies(); return kies({ gebouw: b.id }) }
    if (keuze) { kies(null); return }
  }
  function doeMaak(b) {
    if (bezig || !S.magMaken(spel, b)) return
    mijnZet({ soort: 'maak', gebouw: b })
  }
  // Een zet van jou. Online: speler 1 voert hem uit, speler 2 vraagt het aan speler 1
  async function mijnZet(z) {
    if (online) return stapOnline(S.zetBericht(z))
    const dit = spel
    if (spel.les && !uitleg.mag(z)) return
    await voerUit(z)
    if (dit.les && spel === dit && !spel.afgelopen) uitleg.gedaan()
  }

  // Een zet uitvoeren, met animatie. Voor de mens en de computer (online: neemOver, hieronder).
  async function voerUit(z, { snel = false } = {}) {
    bezig = true; werkBij()
    try {
      if (z.soort === 'beweeg') {
        const u = z.eenheid, van = { x: u.x, y: u.y }
        const route = S.beweeg(spel, u, z.x, z.y)
        if (route && !snel && (u.speler === kijker() || route.some(p => zichtbaar(p.x, p.y)) || zichtbaar(van.x, van.y))) await toonBeweeg(u, [van, ...route])
      } else if (z.soort === 'aanval') {
        const u = z.eenheid, d = z.doel, uKopie = { ...u }, dKopie = { ...d }
        const uit = S.valAan(spel, u, d)
        if (uit && !snel && (zichtbaar(d.x, d.y) || zichtbaar(u.x, u.y) || u.speler === kijker() || d.speler === kijker())) await toonAanval(uKopie, dKopie, uit)
      } else if (z.soort === 'inname') {
        const u = z.eenheid, b = z.gebouw
        const uit = S.neemIn(spel, u, b)
        if (uit && !snel && (zichtbaar(b.x, b.y) || u.speler === kijker() || b.speler === kijker())) await toonInname(u, b, uit.binnen)
      } else if (z.soort === 'maak') {
        const nieuw = S.maak(spel, z.gebouw)
        if (nieuw && !snel && (zichtbaar(nieuw.x, nieuw.y) || nieuw.speler === kijker())) await toonMaak(nieuw)
        if (nieuw && mens(nieuw.speler)) keuze = { eenheid: nieuw.id }
      }
    } finally {
      bezig = false
      verversZicht()
      if (keuze) kies(keuze); else werkBij()
      bewaar()
      if (spel.afgelopen) einde()
    }
  }
  // De animaties. Het spel zelf is dan al bijgewerkt.
  // punten: waar hij langs kwam, het beginpunt voorop; null = daar was hij in de mist (online weten we niet waar)
  async function toonBeweeg(u, punten) {
    let vorige = null
    for (const p of punten) {
      if (p && vorige) {
        const links = p.x < vorige.x || p.y > vorige.y ? false : true
        u.links = links
        const stappen = 6
        for (let i = 1; i <= stappen; i++) { animPos.set(u.id, { x: vorige.x + (p.x - vorige.x) * i / stappen, y: vorige.y + (p.y - vorige.y) * i / stappen, links, verborgen: !zichtbaar(p.x, p.y) && u.speler !== kijker() }); vuil = true; await wacht(16) }
        GELUID.stap()
        if (u.speler === kijker()) verversZicht()
      } else if (p) { animPos.set(u.id, { x: p.x, y: p.y, links: u.links }); vuil = true; if (p !== punten[0]) await wacht(120) }
      else { animPos.set(u.id, { x: vorige.x, y: vorige.y, verborgen: true }); vuil = true; await wacht(150) }
      vorige = p
    }
    animPos.delete(u.id)
  }
  async function toonAanval(u, d, uit) {
    GELUID.schiet(u.soort); tril(20)
    animPos.set(d.id, { x: d.x, y: d.y, flits: true })
    boem(d.x, d.y, false); getal(d.x, d.y, '-' + uit.schade, '#ffd166')
    if (uit.dood) { spoken.push({ u: d }); await wacht(380); spoken = spoken.filter(s => s.u !== d); boem(d.x, d.y, true); GELUID.boem(); tril([40, 30, 60]); schade.push({ x: d.x, y: d.y, frame: Math.floor(Math.random() * 8) }) }
    else await wacht(380)
    animPos.delete(d.id)
    if (uit.terug) {
      GELUID.schiet(d.soort)
      animPos.set(u.id, { x: u.x, y: u.y, flits: true })
      boem(u.x, u.y, false); getal(u.x, u.y, '-' + uit.terug, '#ff8fa3')
      if (uit.aanvallerDood) { spoken.push({ u }); await wacht(380); spoken = spoken.filter(s => s.u !== u); boem(u.x, u.y, true); GELUID.boem(); schade.push({ x: u.x, y: u.y, frame: Math.floor(Math.random() * 8) }) }
      else await wacht(380)
      animPos.delete(u.id)
    }
  }
  async function toonInname(u, b, binnen) {
    if (u && binnen) {
      const start = { x: u.x, y: u.y }
      spoken.push({ u })
      for (let i = 1; i <= 8; i++) { animPos.set(u.id, { x: start.x + (b.x - start.x) * i / 8, y: start.y + (b.y - start.y) * i / 8 }); vuil = true; await wacht(25) }
      spoken = spoken.filter(s => s.u !== u); animPos.delete(u.id)
    }
    GELUID.inname(); tril(25); getal(b.x, b.y, '🚩', '#fff'); await wacht(250)
  }
  async function toonMaak(u) { GELUID.maak(); boem(u.x, u.y, false); await wacht(200) }
  const boem = (x, y, groot) => effecten.voeg({ soort: 'boem', x, y, groot, duur: groot ? 600 : 420 })
  const getal = (x, y, tekst, kleur) => effecten.voeg({ soort: 'tekst', x, y, tekst, kleur, duur: 900 })

  // ——— beurten ———
  async function eindeBeurt() {
    if (!spel || bezig || voorbij || !mens(spel.speler)) return
    if (spel.les && !uitleg.mag({ soort: 'einde' })) return
    const dit = spel
    GELUID.beurt()
    if (online) { kies(null); return stapOnline({ soort: 'einde' }) }
    S.eindeBeurt(spel); kies(null); verversZicht(); bewaar()
    await volgendeBeurt()
    if (dit.les && spel === dit) uitleg.gedaan()
  }
  // Online: de beurt is gewisseld (door jou of door de ander)
  function beurtBegint() {
    klokStart = Date.now()
    if (mens(spel.speler)) { GELUID.beurt(); tril(30); naarEigenHq(); toonMelding(T('Jouw beurt') + ' · ⚡ ' + spel.ap[spel.speler] + ' AP') }
    else toonMelding(T('{wie} is aan zet…', { wie: vriend }))
    werkBij()
  }
  async function volgendeBeurt() {
    if (voorbij) return
    if (spel.computer[spel.speler]) return computerBeurt()
    if (!tegenComputer()) {
      // samen op één telefoon: eerst doorgeven
      zichtSet = new Set(); vuil = true
      await beurtDoorgeven(spellaag, T(SPELERNAAM[spel.speler]))   // spellaag.js
      verversZicht()
    }
    naarEigenHq(); toonMelding(T('Jouw beurt') + ' · ⚡ ' + spel.ap[spel.speler] + ' AP'); werkBij()
  }
  function naarEigenHq() {
    const wie = online ? ikKleur() : spel.speler
    const hq = spel.gebouwen.find(b => b.soort === S.HQ && b.speler === wie)
    const eerste = spel.eenheden.find(u => u.speler === wie && u.ap >= 1)
    const p = eerste || hq
    if (p) kijkNaar(p.x, p.y, false)
  }
  async function computerBeurt() {
    bezig = true; werkBij()
    toonMelding(T('{wie} is aan zet…', { wie: T(SPELERNAAM[spel.speler]) }), 1200)
    await wacht(400)
    for (let n = 0; n < 250 && doos.isConnected && !voorbij; n++) {
      while (gepauzeerd && doos.isConnected) await wacht(200)
      const z = spel.les ? uitleg.vijandZet() : S.computerZet(spel)
      if (!z) break
      const ziet = await toonZet(z)
      bezig = true
      if (spel.afgelopen) break
      if (ziet) await wacht(120)
    }
    bezig = false
    if (spel.afgelopen || voorbij) return
    S.eindeBeurt(spel); GELUID.beurt(); verversZicht(); bewaar()
    await volgendeBeurt()
  }
  // Een zet van de computer: de kaart schuift erheen als jij het kunt zien. Geeft of je het zag.
  async function toonZet(z) {
    const plek = z.soort === 'maak' ? z.gebouw.spawn : z.soort === 'beweeg' ? { x: z.x, y: z.y } : z.soort === 'aanval' ? z.doel : z.gebouw
    const ziet = plek && (zichtbaar(plek.x, plek.y) || (z.eenheid && zichtbaar(z.eenheid.x, z.eenheid.y)))
    if (ziet) { kijkNaar(plek.x, plek.y, false); await wacht(260) }
    await voerUit(z, { snel: !ziet })
    return ziet
  }
  function volgendeEenheid() {
    if (!spel || bezig || !mens(spel.speler)) return
    const mijn = spel.eenheden.filter(u => u.speler === spel.speler && u.ap >= 1)
    if (!mijn.length) { toonMelding(T('Geen AP meer: tik op Einde beurt.')); return }
    const nu = keuze && keuze.eenheid ? mijn.findIndex(u => u.id === keuze.eenheid) : -1
    const u = mijn[(nu + 1) % mijn.length]
    GELUID.kies(); kies({ eenheid: u.id }); kijkNaar(u.x, u.y, false)
  }
  knopEinde.onclick = () => eindeBeurt()
  knopVolgende.onclick = () => volgendeEenheid()

  // ——— einde ———
  function einde() {
    if (voorbij) return
    voorbij = true; bewaar(); kies(null)
    if (spel.les) { kaartGeluid.win(); tril([30, 40, 30]); setTimeout(() => { if (doos.isConnected && spel && spel.les && voorbij) uitleg.gedaan() }, 900); return }
    const w = spel.winnaar, ik = online ? ikKleur() : tegenComputer() ? (spel.computer[0] ? 1 : 0) : null
    const won = ik === null ? true : w === ik
    // Het scorebord (25 dec 2026): winnen tegen de computer telt per niveau (spel.html; in de chat bestaat dit niet)
    if (!online && ik !== null && typeof window.fibroSoloUitslag === 'function') window.fibroSoloUitslag(won ? 'winst' : 'verlies', { niveau: spel.niveau })
    muziek.demp(1800)
    if (won) { kaartGeluid.win(); tril([30, 40, 30, 40, 80]) } else { kaartGeluid.verlies(); tril([80, 60, 80]) }
    const s = spel.stats[ik === null ? w : ik]
    const kop = ik === null ? T('{wie} wint!', { wie: T(SPELERNAAM[w]) }) : !won ? T('Verloren') : '🏆 ' + T('Gewonnen!')
    const regels = [T('{b} beurten · {g} eenheden verslagen · {i} gebouwen ingenomen', { b: spel.beurt, g: s.gedood, i: s.ingenomen })]
    if (online && spel.opgegeven === 1 - ik) regels.unshift(T('{naam} geeft op.', { naam: vriend }))
    const dit = spel
    eindscherm = null
    setTimeout(() => { if (doos.isConnected && spel === dit && !kiezend) { eindscherm = () => toonLaag(kop, regels.concat(online && vriendKiest ? ['', T('{naam} kiest een kaart voor een nieuw spel.', { naam: vriend })] : []).join('\n'),
      online && vriendKiest ? [] : [['↻ ' + T('Nieuw spel'), () => kiesKaart(), '', 'opnieuw']]); eindscherm() } }, 900)
  }

  // ——— online met een vriend ———
  let klokStart = Date.now(), eindscherm = null, kiezend = false, vriendKiest = 0, vraagKaart = null, maakt = false, stil = false   // stil: alleen voor de browsertest
  const kanaal = online ? maakP2pKanaal(spelKanaal, { host: benIkSpeler1, naam: 'tk', levend: () => doos.isConnected }) : null
  const LIJN = { direct: 'Rechtstreeks verbonden met {naam}', turn: 'Verbonden met {naam} via de tussenserver', server: 'Verbonden met {naam} via de server' }
  // delerkanaal.js haalt eruit wat speler 2 niet mag zien, en laat speler 1 de stappen van speler 2 uitvoeren (tanks-lijn.js)
  const kast = maakBewaarplek('fibro_tanks_vriend')
  const lijn = online ? maakDelerKanaal(kanaal, {
    ik: ikOnline + 1, regels: { geheim: L.geheim, doeStap: L.doeStap, geldigeStand: L.geldigeStand, aanZet: s => (voorbij ? 0 : L.aanZet(s)), klaar: s => s.afgelopen },
    bewaar: kast.bewaar, haalOp: kast.haalOp, onKwijt: potjeKwijt, onOudeVersie: oudeVersie,
  }) : null
  const net = online ? maakBeurtNet(lijn, { ontvang, huidig: () => spel, pakIn: L.pakIn }) : null
  const klokTekst = () => (!online || voorbij ? '' : '⏱' + Math.max(0, Math.ceil(BEURTTIJD - (Date.now() - klokStart) / 1000)) + ' ')
  // Een nieuw potje. Speler 1 maakt het; koos speler 2 de kaart, dan vraagt hij het aan speler 1. Wie het eerste potje kiest,
  // is blauw; daarna wisselt het.
  async function nieuwOnline(i, wieKoos = ikOnline) {
    if (gast) {
      vraagKaart = { kaart: S.KAARTEN[i].id, na: net.spelId }; net.stuur('kaart', vraagKaart)
      toonLaag('🪖 ' + T('Wachten op {naam}…', { naam: vriend }), '', [[T('Terug'), () => { vraagKaart = null; kiesKaart() }]], true)
      return
    }
    if (maakt) return
    maakt = true
    const s = S.nieuwSpel({ kaart: i, computer: [false, false], losseNummers: true })
    s.gebeurd = []; s.blauw = spel ? 1 - spel.blauw : wieKoos
    net.begin(s)
    try { await laad(S.uitpakken(JSON.parse(JSON.stringify(L.pakIn(s)))), true) } finally { maakt = false }
  }
  // Een stap van jou (S.zetBericht, of einde beurt). Speler 2 wacht even op het antwoord van speler 1.
  async function stapOnline(stap) {
    if (bezig || !spel || voorbij) return
    if (!gast) {
      const n = L.doeStap(spel, 1, stap)
      if (!n) return
      if (L.merkt(spel, n)) net.stuurZet(n); else lijn.stil(n)   // in de mist: de ander hoort er niets van
      return neemOver(n)
    }
    bezig = true; werkBij()
    const zin = T('Wachten op {naam}…', { naam: vriend }), traag = setTimeout(() => toonMelding(zin, 60000), 2500)
    const p = await lijn.vraag(stap)
    clearTimeout(traag); if (melding.textContent === zin) melding.style.display = 'none'
    bezig = false
    if (voorbij) return   // intussen gaf je op, of gaf de ander op
    if (!p || !doos.isConnected) { if (keuze) kies(keuze); else werkBij(); return }
    net.zet(p.spelId, p.nr)
    await neemOver(p.staat)
  }
  // De nieuwe stand laten zien, met een animatie van wat jij ervan ziet (L.blik). Gaat er daarin iets mis, dan klopt het spel toch.
  async function neemOver(p, metBeeld = true) {
    const s = S.uitpakken(JSON.parse(JSON.stringify(p)))
    if (!s) return
    const b = metBeeld ? L.blik(p, ikKleur()) : null, ev = b && JSON.parse(JSON.stringify(b)), wie = spel.speler
    bezig = true
    try {
      if (ev && ev.wie !== ikKleur()) {   // van de ander: de kaart schuift erheen
        const plek = ev.soort === 'beweeg' ? ev.punten.at(-1) : ev.soort === 'aanval' ? ev.d : ev.soort === 'inname' ? s.gebouwen.find(g => g.id === ev.gebouw) : ev.u
        if (plek) { kijkNaar(plek.x, plek.y, false); await wacht(260) }
      }
      spel = s; werkBij()
      if (ev) await toonBlik(ev)
    } catch (e) { console.warn('[tanks] animatie', e); spel = s; spoken = []; animPos.clear() } finally {
      bezig = false
      if (wie === ikKleur() && spel.speler !== wie) keuze = null
      verversZicht()
      if (keuze) kies(keuze); else werkBij()
    }
    if (spel.afgelopen) einde()
    else if (spel.speler !== wie) beurtBegint()
  }
  async function toonBlik(ev) {
    const hier = id => spel.eenheden.find(u => u.id === id)
    if (ev.soort === 'beweeg') {
      const u = hier(ev.u.id) || ev.u, spook = u === ev.u ? { u, gewoon: true } : null   // hij verdween in de mist
      if (spook) spoken.push(spook)
      await toonBeweeg(u, ev.punten)
      if (spook) spoken = spoken.filter(x => x !== spook)
    } else if (ev.soort === 'aanval') await toonAanval(ev.u, ev.d, ev.uit)
    else if (ev.soort === 'inname') { const b = spel.gebouwen.find(g => g.id === ev.gebouw); if (b) await toonInname(ev.u, b, ev.binnen) }
    else if (ev.soort === 'maak') { await toonMaak(ev.u); if (ev.wie === ikKleur()) keuze = { eenheid: ev.u.id } }
  }
  // Een nieuwere stand van de ander (beurtnet.js regelt de volgorde). Was het precies de volgende zet? Dan met de animatie.
  async function ontvang(p, { nieuw, volgend }) {
    const s = S.uitpakken(p)
    if (!s) return
    while (bezig && doos.isConnected) await wacht(40)
    if (nieuw || !spel) { await laad(s, true); if (spel.afgelopen) einde(); return }
    if (voorbij) return
    await neemOver(p, volgend)
  }
  // Je vriend heeft nog een Stekky die alles meestuurt: dat werkt niet samen. Ververst hij, dan kun je gewoon verder
  let oudGezegd = false
  function oudeVersie() {
    if (oudGezegd) return
    oudGezegd = true
    toonLaag(T('Even wachten'), T('{naam} heeft nog een oude versie van Stekky. Vraag om even te verversen.', { naam: vriend }), [[T('Oké'), () => { if (spel && !voorbij) sluitLaag(); else if (gast) wachtOpKaart(); else kiesKaart() }, undefined, 'oud']], true)
  }
  // Speler 1 opende het spel opnieuw, maar zijn telefoon weet het potje niet meer: hij kiest een nieuwe kaart
  function potjeKwijt() {
    net.zet(0, 0)
    if (!spel || voorbij) return
    spel = null; keuze = null; bereik = null; vraagKaart = null; kiezend = false; spoken = []; animPos = new Map(); vuil = true
    toonLaag('🪖 ' + T('Wachten op {naam}…', { naam: vriend }), T('Het potje is weg. {naam} kiest een nieuwe kaart.', { naam: vriend }), [], true)
  }
  function geefOpOnline() {
    if (!spel || voorbij) return
    geefOp(ikKleur())
    if (!stil) net.stuur('opgeef', { spelId: net.spelId })
    einde()
  }
  function geefOp(p) { S.geefOp(spel, p); spel.gebeurd = []; spel.opgegeven = p; if (!gast) net.stuurZet(spel) }
  if (online) {
    net.on('opgeef', async p => {
      while (bezig && doos.isConnected) await wacht(40)
      if (!spel || voorbij || p.spelId !== net.spelId) return
      geefOp(1 - ikKleur()); sluitLaag(); einde()
    })
    // jij gaf op, maar de ander speelt nog door of wacht op jou: hij miste het bericht
    const nogEens = p => { if (spel && voorbij && spel.opgegeven === ikKleur() && p.spelId === net.spelId) net.stuur('opgeef', { spelId: net.spelId }) }
    net.on('zet', nogEens); kanaal.on('broadcast', { event: 'vraag-stand' }, m => nogEens((m && m.payload) || {}))
    if (!gast) {
      // speler 2 koos een kaart
      net.on('kaart', p => {
        const i = S.KAARTEN.findIndex(k => k.id === p.kaart)
        if (i >= 0 && !(spel && !voorbij) && !(p.na && net.spelId && p.na !== net.spelId)) nieuwOnline(i, 1)
      })
      kanaal.on('broadcast', { event: 'zet' }, m => { if (m && m.payload && m.payload.spel) oudeVersie() })   // speler 2 stuurt nooit een stand, behalve een oude Stekky
    }
    net.on('kiest', () => {
      if (spel && !voorbij) return
      if (kiezend && ikOnline === 0) return   // allebei tegelijk op Nieuw spel: de uitnodiger kiest
      vriendKiest = Date.now()
      if (kiezend) { kiezend = false; vraagKaart = null; wachtOpKaart() }
      else if (eindscherm) eindscherm()
    })
  }
  const wachtOpKaart = () => toonLaag('🪖 ' + T('Wachten op {naam}…', { naam: vriend }), T('{naam} kiest een kaart.', { naam: vriend }), [], true)
  // Elke seconde: de beurtklok. Elke 3 seconden: zeggen dat je kiest, of de stand opvragen als je op de ander wacht.
  let tel = 0
  const klokTimer = online ? setInterval(() => {
    if (!doos.isConnected) { opruimen(); return }
    if (gepauzeerd) klokStart += 1000
    if (spel && !voorbij) {
      const el = doos.querySelector('.tk-wie')
      if (el.childNodes[1]) el.childNodes[1].textContent = klokTekst() + wieNaam(spel.speler) + ' · ' + T('Beurt {n}', { n: spel.beurt })
      if (mens(spel.speler) && !bezig && !gepauzeerd && Date.now() - klokStart > BEURTTIJD * 1000) { sluitLaag(); eindeBeurt().then(() => toonMelding(T('Je tijd is om.'))) }
    }
    if (vriendKiest && Date.now() - vriendKiest > 9000) {   // hij is weg: dan mag jij weer kiezen
      vriendKiest = 0
      if (voorbij && !kiezend) { if (eindscherm) eindscherm(); else kiesKaart() }
    }
    if (++tel % 3 === 0) {
      if (kiezend) net.stuur('kiest', {})
      if (vraagKaart) net.stuur('kaart', vraagKaart)
      if (!spel || voorbij || !mens(spel.speler)) net.vraagStand()
    }
  }, 1000) : null

  // ——— lagen ———
  // spellaag.js: knoppen [tekst, doe, klein, keus]
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'tk-knop', opKnop: ontgrendel })
  const toonLaag = (kop, tekst, knoppen, lijst = true) => spellaag.toon(kop, tekst, knoppen, { lijst })
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()
  const grootte = k => { const n = k.veld.join('').replace(/\./g, '').length; return n < 300 ? T('Klein') : n < 600 ? T('Middel') : T('Groot') }
  function kiesKaart() {
    const knoppen = []
    if (online && !kiezend) { kiezend = true; eindscherm = null; net.stuur('kiest', {}) }
    const oud = online ? null : potje.lees()
    if (oud) {
      const k = S.KAARTEN.find(k => k.id === oud.kaart)
      knoppen.push(['▶ ' + T('Verder spelen'), () => laad(oud), T(k.naam[0]) + ' · ' + T('Beurt {n}', { n: oud.beurt }), 'verder'])
    }
    const leer = online ? null : uitleg.knop(), leerKnop = leer && [leer.tekst, () => uitleg.start(), leer.klein, 'uitleg']
    if (leer && leer.eerst) knoppen.unshift(leerKnop)
    S.KAARTEN.forEach((k, i) => knoppen.push([T(k.naam[0]), () => (online ? nieuwOnline(i) : kiesTegen(i)), grootte(k) + ' · ' + k.w + '×' + k.h, 'kaart-' + k.id]))
    toonLaag('🪖 Tanks of Freedom', T('Twee legers vechten om de kaart. Win door met een soldaat het hoofdkwartier van de ander in te nemen.') + '\n\n' + (online ? T('Je speelt met {naam}. Kies een kaart.', { naam: vriend }) : T('Kies een kaart')), leer && !leer.eerst ? [...knoppen, leerKnop] : knoppen, false)
  }
  function kiesTegen(i) {
    const k = S.KAARTEN[i]
    kiesTegenstander(spellaag, { kop: T(k.naam[0]), tekst: T('Tegen wie?'), samenKlein: '🔵 ' + T('Blauw') + ' – 🔴 ' + T('Rood'),
      kies: n => (n === 'samen' ? nieuw(i, 'normaal', false) : nieuw(i, n, true)), terug: () => kiesKaart() })
  }
  function nieuw(i, niveau, computer) {
    laad(S.nieuwSpel({ kaart: i, niveau, computer: [false, computer] }), true)
  }
  async function laad(s, vers = false) {
    if (!img) img = await plaatjesKlaar
    if (!s.les) uitleg.sluit()
    kiezend = false; vriendKiest = 0; vraagKaart = null; eindscherm = null; klokStart = Date.now()
    spel = s; spel.gebeurd = []; voorbij = false; keuze = null; bereik = null; schade = []; effecten.leeg(); spoken = []; animPos = new Map()
    kaartPlaat = D.grondTegels(spel); onder = img ? D.tekenOndergrond(spel, img, kaartPlaat) : null
    sluitLaag(); verversZicht()
    cam.z = W < 520 ? 1.5 : 2
    naarEigenHq(); if (camDoel) { cam.x = camDoel.x; cam.y = camDoel.y; camDoel = null }
    werkBij(); bewaar()
    if (online) { GELUID.beurt(); toonMelding(T(mens(spel.speler) ? 'Jij bent {kleur} en begint!' : 'Jij bent {kleur}. {naam} begint.', { kleur: T(SPELERNAAM[ikKleur()]).toLowerCase(), naam: vriend }), 3200) }
    else if (vers && !s.les) toonMelding(T('Neem het hoofdkwartier van de ander in!'), 2600)
    if (spel.computer[spel.speler]) computerBeurt()
  }
  function bewaar() { if (online || (spel && spel.les)) return; if (spel && !spel.afgelopen) potje.bewaar(spel); else potje.wis() }
  // muziek (30 dec 2026, Marcel): een mars, met spannende trommels erbij als de ander aan zet is
  const muziek = maakSpelMuziek({ spel: 'tanks', doos, stukken: MUZIEK, kies: () => (
    { stuk: 'mars', laag: spel && !voorbij && !laagOpen() && !mens(spel.speler) ? 'vijand' : null, hard: laagOpen() ? 0.65 : 1 }) })
  // De uitleg in stappen (30 dec 2026, Marcel): stapuitleg.js, met het oefenpotje van tanks-les.js
  const uitleg = maakStapUitleg({
    sleutel: 'fibro_tanks_uitleg', doos, voor: veld, les, spel: () => spel, zelfde: les.zelfde,
    laad: s => laad(s), stop: () => { spel = null; keuze = null; vuil = true; kiesKaart() },
    // schuif de kaart zo dat je de eenheid én het doel ziet
    kijk(stap, z) {
      kies(null)
      const plekken = !z ? [typeof stap.wijs === 'function' && stap.wijs(spel)] : [z.eenheid || z.gebouw, z.doel || (z.soort === 'beweeg' ? z : z.gebouw)]
      const p = plekken.filter(Boolean)
      if (p.length) kijkNaar(p.reduce((t, q) => t + q.x, 0) / p.length, p.reduce((t, q) => t + q.y, 0) / p.length, false)
    },
    klaar: () => toonLaag('🎓 ' + T('Uitleg klaar!'), T('Je kent nu de basis. Tip: begin met een potje op Makkelijk.'), [[T('Een echt potje'), () => kiesKaart(), undefined, 'echt'], [T('Uitleg opnieuw'), () => uitleg.start(true), true, 'opnieuw']]),
    wijs(stap, z) {
      if (laagOpen() || bezig || !onder) return null
      const op = (x, y) => { const [sx, sy] = naarScherm(...midden(x, y)), r = canvas.getBoundingClientRect(); return { x: r.left + sx, y: r.top + sy, r: 22 * cam.z } }
      if (!z) { if (stap.wijs === 'ap') return doos.querySelector('.tk-ap'); const b = stap.wijs && stap.wijs(spel); return b ? op(b.x, b.y) : null }
      if (z.soort === 'einde') return knopEinde
      if (z.soort === 'maak') return keuze && keuze.gebouw === z.gebouw.id ? kaartje.querySelector('.tk-maak') : op(z.gebouw.x, z.gebouw.y)
      if (!keuze || keuze.eenheid !== z.eenheid.id) return op(z.eenheid.x, z.eenheid.y)
      const d = z.doel || z.gebouw || z
      return op(d.x, d.y)
    },
  })
  function toonRegels() {
    toonLaag('❓ ' + T('Spelregels'), [
      T('Twee legers vechten om de kaart. Win door met een soldaat het hoofdkwartier van de ander in te nemen.'),
      T('Elke beurt krijg je actiepunten (AP) van je gebouwen: het hoofdkwartier 20, een zendmast 15, een vliegveld 5. AP die je niet gebruikt, houd je.'),
      T('Lopen kost 1 AP per vakje, aanvallen en innemen 1 AP. Elke eenheid heeft ook zijn eigen AP per beurt: soldaat 4, tank 6, helikopter 8. Je ziet alleen wat je eenheden en gebouwen kunnen zien.'),
      T('Aanvallen: soldaat 5 schade, tank 10, helikopter 8. Leeft de ander nog en heeft hij AP, dan slaat hij terug. Een tank kan geen helikopter raken.'),
      T('Alleen een soldaat kan een gebouw innemen: hij gaat naar binnen. Bij een zendmast blijft hij staan. In een kazerne of het hoofdkwartier maak je soldaten (25 en 40 AP), in een fabriek tanks (50), op een vliegveld helikopters (70).'),
      ...(online ? [T('Online heb je 2 minuten per beurt.')] : []),
      T(MUZIEKREGEL),
      T('Gebaseerd op Tanks of Freedom van P1X (MIT-licentie).'),
    ].join('\n\n'), [[T('Terug naar het spel'), () => { if (voorbij && eindscherm) eindscherm(); else if (spel) sluitLaag(); else kiesKaart() }]])
  }
  function menu() {
    if (!online && bezig && spel && !mens(spel.speler)) return
    if (spel && spel.les && !voorbij) {
      toonLaag('🎓 ' + T('Leer het spel'), '', [[T('Terug naar het spel'), () => sluitLaag()], ['❓ ' + T('Spelregels'), () => toonRegels()],
        ...(uitleg.klaarVoorZet() ? [['↻ ' + T('Uitleg opnieuw'), () => uitleg.start(true), undefined, 'opnieuw']] : []), [T('Stoppen met de uitleg'), () => { sluitLaag(); uitleg.weg() }, undefined, 'stop']])
      return
    }
    const knoppen = [[T('Terug naar het spel'), () => sluitLaag()], ['❓ ' + T('Spelregels'), () => toonRegels()], ...(online ? [] : [['↻ ' + T('Nieuw spel'), () => kiesKaart()], ['🎓 ' + T('Leer het spel'), () => uitleg.start(), undefined, 'uitleg']])]
    if (spel && !voorbij) knoppen.push(['🏳️ ' + T('Opgeven'), () => toonLaag(T('Opgeven'), T('Weet je het zeker? Dan wint de ander.'), [[T('Ja, opgeven'), () => { sluitLaag(); if (online) { geefOpOnline(); return } S.geefOp(spel); einde() }], [T('Nee'), () => sluitLaag()]])])
    toonLaag('⚙️', online ? T(LIJN[kanaal.modus()] || LIJN.server, { naam: vriend }) : '', knoppen)
  }
  doos.querySelector('.tk-menu').onclick = () => menu()

  // ——— vinger, muis en toetsen ———
  const vingers = new Map()
  let sleep = null, knijp = null
  canvas.addEventListener('pointerdown', e => {
    ontgrendel()
    vingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    try { canvas.setPointerCapture(e.pointerId) } catch (x) {}
    if (vingers.size === 1) sleep = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, weg: 0 }
    else if (vingers.size === 2) { const [a, b] = [...vingers.values()]; knijp = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; sleep = null }
  })
  canvas.addEventListener('pointermove', e => {
    if (!vingers.has(e.pointerId)) return
    vingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (knijp && vingers.size >= 2) {
      const [a, b] = [...vingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y)
      const r = canvas.getBoundingClientRect()
      const f = (knijp.z * d / knijp.d) / cam.z
      zoom(f, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top)
    } else if (sleep) {
      const dx = e.clientX - sleep.x, dy = e.clientY - sleep.y
      sleep.weg = Math.max(sleep.weg, Math.hypot(dx, dy))
      if (sleep.weg > 8) { cam.x = sleep.cx - dx / cam.z; cam.y = sleep.cy - dy / cam.z; camDoel = null; vuil = true }
    }
  })
  const los = e => {
    if (!vingers.has(e.pointerId)) return
    vingers.delete(e.pointerId)
    if (sleep && sleep.weg <= 8 && vingers.size === 0 && spel && onder && e.type === 'pointerup') {
      const r = canvas.getBoundingClientRect(), v = vakOp(e.clientX - r.left, e.clientY - r.top)
      cursor = null
      tik(v.x, v.y)
    }
    if (vingers.size < 2) knijp = null
    if (vingers.size === 0) sleep = null
  }
  canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', los)
  canvas.addEventListener('wheel', e => { e.preventDefault(); const r = canvas.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - r.left, e.clientY - r.top) }, { passive: false })
  const toets = e => {
    if (!doos.isConnected) return
    // niet bij "Beurt voor …": dan ging de laag dicht zonder dat de beurt verderging
    if (laagOpen()) { if (e.key === 'Escape' && spel && !voorbij && !doos.querySelector('.tk-laag [data-keus=ikbener]')) { sluitLaag(); e.preventDefault() } return }
    const pijl = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]
    if (pijl && spel) {
      // op het scherm: omhoog = (−1, −1) in de kaart; we laten pijltjes langs de randen van de ruit gaan
      const k = keuze ? (keuze.eenheid ? spel.eenheden.find(u => u.id === keuze.eenheid) : spel.gebouwen.find(b => b.id === keuze.gebouw)) : null
      cursor = cursor || (k ? { x: k.x, y: k.y } : { x: Math.floor(spel.w / 2), y: Math.floor(spel.h / 2) })
      cursor = { x: Math.max(0, Math.min(spel.w - 1, cursor.x + pijl[0])), y: Math.max(0, Math.min(spel.h - 1, cursor.y + pijl[1])) }
      kijkNaar(cursor.x, cursor.y, false); e.preventDefault(); return
    }
    if (e.key === 'Enter' || e.key === ' ') { if (cursor) tik(cursor.x, cursor.y); e.preventDefault() }
    else if (e.key === 'Escape') { kies(null); cursor = null }
    else if (e.key.toLowerCase() === 'e') { eindeBeurt(); e.preventDefault() }
    else if (e.key.toLowerCase() === 'n') { volgendeEenheid(); e.preventDefault() }
    else if (e.key === '+' || e.key === '=') zoom(1.25)
    else if (e.key === '-') zoom(0.8)
  }
  window.addEventListener('keydown', toets, true)
  const pauze = e => { gepauzeerd = !!(e.detail && e.detail.aan) }
  window.addEventListener('fibro-spel-pauze', pauze)

  // ——— de lus ———
  let raf = 0, vorigBeeld = 0
  const lus = nu => {
    if (!doos.isConnected) { opruimen(); return }
    if (camDoel) {
      cam.x += (camDoel.x - cam.x) * 0.18; cam.y += (camDoel.y - cam.y) * 0.18; vuil = true
      if (Math.abs(camDoel.x - cam.x) < 0.5 && Math.abs(camDoel.y - cam.y) < 0.5) camDoel = null
    }
    const druk = vuil || effecten.bezig() || animPos.size || spoken.length
    if (druk || nu - vorigBeeld > 110) { teken(nu); vorigBeeld = nu; vuil = false }
    raf = requestAnimationFrame(lus)
  }
  function opruimen() { if (klokTimer) clearInterval(klokTimer); if (net) { net.stop(); lijn.stop() } if (kanaal) kanaal.stop(); cancelAnimationFrame(raf); volger.stop(); window.removeEventListener('keydown', toets, true); window.removeEventListener('fibro-spel-pauze', pauze) }

  raf = requestAnimationFrame(lus)
  if (online && ikOnline === 1) { wachtOpKaart(); net.vraagStand() } else { kiesKaart(); if (online) net.vraagStand() }
  const plaatjesKlaar = D.laadPlaatjes(new URL('./assets/tanks/', import.meta.url).href)
  plaatjesKlaar.then(p => {
    img = p
    if (spel && !onder) { onder = D.tekenOndergrond(spel, img, kaartPlaat); werkBij() }
    vuil = true
  })

  // voor de browsertest
  window.__tanks = {
    uitleg,
    muziek: muziek.staat, spel: () => spel, S, D, L, bezig: () => bezig, voorbij: () => voorbij, keuze: () => keuze, cam: () => cam, klaar: () => !!img && !!onder,
    tik: (x, y) => tik(x, y), eindeBeurt: () => eindeBeurt(), nieuw: (i, niveau, computer = true) => nieuw(i, niveau, computer),
    laad: s => laad(s), scherm: (x, y) => { const [px, py] = midden(x, y); const r = canvas.getBoundingClientRect(); const [sx, sy] = naarScherm(px, py); return { x: r.left + sx, y: r.top + sy } },
    kijk: (x, y) => kijkNaar(x, y, true), verversZicht: () => { verversZicht(); werkBij() },
    online: online ? { ik: ikOnline, lijn: () => kanaal.modus(), kleur: ikKleur, nr: () => net.nr, spelId: () => net.spelId, mis: n => lijn.mis(n), stuur: () => net.stuurZet(spel), klokTerug: s => { klokStart -= s * 1000 }, stil: aan => { stil = aan } } : null,
  }
}
