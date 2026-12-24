// tanks-ui.js - het scherm van Tanks of Freedom 🪖 (24 dec 2026, Marcel). Begonnen uit het arcade-sjabloon van
// Stekky Studio. De regels staan in tanks.js, het tekenwerk in tanks-teken.js (pixelart van P1X, MIT).
//
// Kies een kaart en een tegenstander (de computer: makkelijk, normaal, moeilijk, of samen op één telefoon). Schuif de
// kaart met je vinger, knijp of gebruik + en − om te zoomen. Tik op je eenheid: de groene vakjes zijn waar hij heen kan;
// tik er een aan om te lopen. Rood = aanvallen of innemen. Tik op een gebouw van jou om een eenheid te maken.
// Toetsen: pijltjes = de kiezer, Enter = tikken, N = volgende eenheid, E = einde beurt, + en − = zoomen.
// Een potje blijft bewaard (fibro_tanks_potje).
import * as S from './tanks.js?v=1'
import * as D from './tanks-teken.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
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
  'Gebaseerd op Tanks of Freedom van P1X (MIT-licentie).': 'Based on Tanks of Freedom by P1X (MIT licence).',
})
const SLEUTEL = 'fibro_tanks_potje'
const SPELERNAAM = ['Blauw', 'Rood'], KLEUR = ['#3aa0ff', '#ff4d5e']
const MAAKT_NAAM = ['soldaat', 'tank', 'helikopter']
const bewaarJson = s => JSON.stringify({ ...s, gebeurd: [] })

const GELUID = {
  stap: () => toon(180, 0.04, { type: 'square', luid: 0.015 }),
  kies: () => toon(660, 0.05, { type: 'square', luid: 0.02 }),
  schiet: soort => soort === S.SOLDAAT ? ruis(0.12, { van: 3000, naar: 900, q: 2, luid: 0.12 }) : soort === S.TANK ? (ruis(0.3, { soort: 'lowpass', van: 1200, naar: 150, luid: 0.25 }), toon(90, 0.2, { naar: 45, luid: 0.08 })) : ruis(0.18, { van: 4000, naar: 1500, q: 3, luid: 0.14 }),
  boem: () => { ruis(0.7, { soort: 'lowpass', van: 1000, naar: 60, luid: 0.35 }); toon(70, 0.5, { naar: 35, luid: 0.12 }) },
  inname: () => [523, 659, 784, 1046].forEach((f, i) => toon(f, 0.12, { type: 'square', luid: 0.03, wacht: i * 0.09 })),
  maak: () => { toon(330, 0.08, { type: 'square', luid: 0.03 }); toon(494, 0.12, { type: 'square', luid: 0.03, wacht: 0.08 }) },
  beurt: () => { toon(392, 0.1, { type: 'triangle', luid: 0.05 }); toon(587, 0.16, { type: 'triangle', luid: 0.05, wacht: 0.1 }) },
}

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🪖 ' + 'Tanks of Freedom' // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)

  inhoud.innerHTML = `<style>
    .tk{position:absolute;inset:0;background:#1a0a2e;color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden;display:flex;flex-direction:column;padding-top:58px;box-sizing:border-box;font-family:inherit}
    .tk-kop{display:flex;gap:6px;align-items:center;padding:0 8px 6px;font-weight:800;font-size:15px;flex-wrap:wrap}
    .tk-kop span{background:#2a1450;border-radius:12px;padding:6px 10px;white-space:nowrap}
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
    .tk-laag .rij.lijst{grid-template-columns:1fr;width:min(340px,100%)}
  </style>
  <div class="tk">
    <div class="tk-kop"><span class="tk-wie"></span><span class="tk-ap"></span><button type="button" class="tk-menu" aria-label="Menu">⚙️</button></div>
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
  let animPos = new Map(), effecten = [], schade = [], spoken = [], tijd0 = performance.now(), vuil = true
  const dpr = Math.min(2, window.devicePixelRatio || 1)

  // ——— maten ———
  let W = 0, H = 0
  function maat() {
    const r = veld.getBoundingClientRect(); W = Math.max(100, r.width); H = Math.max(100, r.height)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); vuil = true
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(maat) : null
  if (ro) ro.observe(veld)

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
  const mens = p => spel && !spel.computer[p]
  const tegenComputer = () => spel && (spel.computer[0] || spel.computer[1])
  const kijker = () => (!tegenComputer() ? spel.speler : spel.computer[0] ? 1 : 0)   // wiens mist we tekenen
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
        moe: u.speler === spel.speler && mens(u.speler) && u.ap < 1, flits: spook ? Math.floor(tijd / 80) % 2 === 0 : (a && a.flits) }) })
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
    effecten = effecten.filter(e => nu < e.eind)
    for (const e of effecten) {
      const fase = (nu - e.begin) / (e.eind - e.begin)
      if (fase < 0) continue
      const [cx, cy] = midden(e.x, e.y)
      if (e.soort === 'boem') D.tekenOntploffing(g, img, cx, cy, fase, e.groot)
      else if (e.soort === 'tekst') { g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(e.tekst, cx + 1, cy - 24 - fase * 14 + 1); g.fillStyle = e.kleur; g.fillText(e.tekst, cx, cy - 24 - fase * 14) }
    }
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
    doos.querySelector('.tk-wie').append(T(SPELERNAAM[p]) + ' · ' + T('Beurt {n}', { n: spel.beurt }))
    const bonus = spel.gebouwen.filter(b => b.speler === p).reduce((s, b) => s + S.GEBOUW[b.soort].bonus, 0)
    doos.querySelector('.tk-ap').textContent = '⚡ ' + spel.ap[p] + ' AP  (+' + bonus + ')'
    const aanZet = mens(p) && !bezig && !voorbij
    knopEinde.disabled = !aanZet; knopVolgende.disabled = !aanZet
    knopEinde.classList.toggle('pols', aanZet && (spel.ap[p] < 1 || !spel.eenheden.some(u => u.speler === p && u.ap >= 1)))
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
      tekst.innerHTML = `<b style="color:${KLEUR[u.speler]}"></b><br>❤️ ${u.leven}/${e.leven} · ⚡ ${u.ap}/${e.ap} · 💥 ${e.aanval}<br><span style="opacity:.8"></span>`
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
      tekst.textContent = voorbij ? '' : mens(spel.speler) ? (spel.ap[spel.speler] < 1 ? T('Geen AP meer: tik op Einde beurt.') : T('Tik op een eenheid of gebouw van jou.')) : T('{wie} is aan zet…', { wie: T(SPELERNAAM[spel.speler]) })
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
      if (bereik && bereik.has(x + ',' + y)) return voerUit({ soort: 'beweeg', eenheid: u, x, y })
      if (hier && zie && S.magAanvallen(spel, u, hier)) return voerUit({ soort: 'aanval', eenheid: u, doel: hier })
      if (b && S.magInnemen(spel, u, b)) return voerUit({ soort: 'inname', eenheid: u, gebouw: b })
    }
    if (hier && (zie || hier.speler === spel.speler)) { if (hier.speler === spel.speler) GELUID.kies(); return kies({ eenheid: hier.id }) }
    if (b) { GELUID.kies(); return kies({ gebouw: b.id }) }
    if (keuze) { kies(null); return }
  }
  function doeMaak(b) {
    if (bezig || !S.magMaken(spel, b)) return
    voerUit({ soort: 'maak', gebouw: b })
  }

  // Een zet uitvoeren, met animatie. Voor de mens en de computer.
  async function voerUit(z, { snel = false } = {}) {
    bezig = true; werkBij()
    const zichtbaarVoor = (x, y) => zichtbaar(x, y)
    try {
      if (z.soort === 'beweeg') {
        const u = z.eenheid, van = { x: u.x, y: u.y }
        const route = S.beweeg(spel, u, z.x, z.y)
        if (route) {
          const toon = !snel && (u.speler === kijker() || route.some(p => zichtbaarVoor(p.x, p.y)) || zichtbaarVoor(van.x, van.y))
          if (toon) {
            let vorige = van
            for (const p of route) {
              const links = p.x < vorige.x || p.y > vorige.y ? false : true
              u.links = links
              const stappen = 6
              for (let i = 1; i <= stappen; i++) { animPos.set(u.id, { x: vorige.x + (p.x - vorige.x) * i / stappen, y: vorige.y + (p.y - vorige.y) * i / stappen, links, verborgen: !zichtbaarVoor(p.x, p.y) && u.speler !== kijker() }); vuil = true; await wacht(16) }
              GELUID.stap(); vorige = p
              if (u.speler === kijker()) verversZicht()
            }
          }
          animPos.delete(u.id)
        }
      } else if (z.soort === 'aanval') {
        const u = z.eenheid, d = z.doel, uKopie = { ...u }, dKopie = { ...d }
        const uit = S.valAan(spel, u, d)
        if (uit) {
          const toon = !snel && (zichtbaarVoor(d.x, d.y) || zichtbaarVoor(u.x, u.y) || u.speler === kijker() || d.speler === kijker())
          if (toon) {
            GELUID.schiet(uKopie.soort); tril(20)
            animPos.set(d.id, { x: d.x, y: d.y, flits: true })
            boem(dKopie.x, dKopie.y, false); getal(dKopie.x, dKopie.y, '-' + uit.schade, '#ffd166')
            if (uit.dood) { spoken.push({ u: dKopie }); await wacht(380); spoken = spoken.filter(s => s.u !== dKopie); boem(dKopie.x, dKopie.y, true); GELUID.boem(); tril([40, 30, 60]); schade.push({ x: dKopie.x, y: dKopie.y, frame: Math.floor(Math.random() * 8) }) }
            else await wacht(380)
            animPos.delete(d.id)
            if (uit.terug) {
              GELUID.schiet(dKopie.soort)
              animPos.set(u.id, { x: uKopie.x, y: uKopie.y, flits: true })
              boem(uKopie.x, uKopie.y, false); getal(uKopie.x, uKopie.y, '-' + uit.terug, '#ff8fa3')
              if (uit.aanvallerDood) { spoken.push({ u: uKopie }); await wacht(380); spoken = spoken.filter(s => s.u !== uKopie); boem(uKopie.x, uKopie.y, true); GELUID.boem(); schade.push({ x: uKopie.x, y: uKopie.y, frame: Math.floor(Math.random() * 8) }) }
              else await wacht(380)
              animPos.delete(u.id)
            }
          }
        }
      } else if (z.soort === 'inname') {
        const u = z.eenheid, b = z.gebouw, start = { x: u.x, y: u.y }
        const uit = S.neemIn(spel, u, b)
        if (uit) {
          const toon = !snel && (zichtbaarVoor(b.x, b.y) || u.speler === kijker() || b.speler === kijker())
          if (toon && uit.binnen) {
            spoken.push({ u })
            for (let i = 1; i <= 8; i++) { animPos.set(u.id, { x: start.x + (b.x - start.x) * i / 8, y: start.y + (b.y - start.y) * i / 8 }); vuil = true; await wacht(25) }
            spoken = spoken.filter(s => s.u !== u); animPos.delete(u.id)
          }
          if (toon) { GELUID.inname(); tril(25); getal(b.x, b.y, '🚩', '#fff'); await wacht(250) }
        }
      } else if (z.soort === 'maak') {
        const nieuw = S.maak(spel, z.gebouw)
        if (nieuw && !snel && (zichtbaarVoor(nieuw.x, nieuw.y) || nieuw.speler === kijker())) { GELUID.maak(); boem(nieuw.x, nieuw.y, false); await wacht(200) }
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
  function boem(x, y, groot) { const nu = performance.now(); effecten.push({ soort: 'boem', x, y, groot, begin: nu, eind: nu + (groot ? 600 : 420) }) }
  function getal(x, y, tekst, kleur) { const nu = performance.now(); effecten.push({ soort: 'tekst', x, y, tekst, kleur, begin: nu, eind: nu + 900 }) }

  // ——— beurten ———
  async function eindeBeurt() {
    if (!spel || bezig || voorbij || !mens(spel.speler)) return
    GELUID.beurt()
    S.eindeBeurt(spel); kies(null); verversZicht(); bewaar()
    await volgendeBeurt()
  }
  async function volgendeBeurt() {
    if (voorbij) return
    if (spel.computer[spel.speler]) return computerBeurt()
    if (!tegenComputer()) {
      // samen op één telefoon: eerst doorgeven
      zichtSet = new Set(); vuil = true
      await new Promise(ok => toonLaag(T('Beurt voor {wie}', { wie: T(SPELERNAAM[spel.speler]) }), T('Geef de telefoon aan {wie}.', { wie: T(SPELERNAAM[spel.speler]) }), [[T('Ik ben er'), () => { sluitLaag(); ok() }]]))
      verversZicht()
    }
    naarEigenHq(); toonMelding(T('Jouw beurt') + ' · ⚡ ' + spel.ap[spel.speler] + ' AP'); werkBij()
  }
  function naarEigenHq() {
    const hq = spel.gebouwen.find(b => b.soort === S.HQ && b.speler === spel.speler)
    const eerste = spel.eenheden.find(u => u.speler === spel.speler && u.ap >= 1)
    const p = eerste || hq
    if (p) kijkNaar(p.x, p.y, false)
  }
  async function computerBeurt() {
    bezig = true; werkBij()
    toonMelding(T('{wie} is aan zet…', { wie: T(SPELERNAAM[spel.speler]) }), 1200)
    await wacht(400)
    for (let n = 0; n < 250 && doos.isConnected && !voorbij; n++) {
      while (gepauzeerd && doos.isConnected) await wacht(200)
      const z = S.computerZet(spel)
      if (!z) break
      const plek = z.soort === 'maak' ? z.gebouw.spawn : z.soort === 'beweeg' ? { x: z.x, y: z.y } : z.soort === 'aanval' ? z.doel : z.gebouw
      const ziet = plek && (zichtbaar(plek.x, plek.y) || (z.eenheid && zichtbaar(z.eenheid.x, z.eenheid.y)))
      if (ziet) { kijkNaar(plek.x, plek.y, false); await wacht(260) }
      await voerUit(z, { snel: !ziet })
      bezig = true
      if (spel.afgelopen) break
      if (ziet) await wacht(120)
    }
    bezig = false
    if (spel.afgelopen || voorbij) return
    S.eindeBeurt(spel); GELUID.beurt(); verversZicht(); bewaar()
    await volgendeBeurt()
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
    const w = spel.winnaar, ik = tegenComputer() ? (spel.computer[0] ? 1 : 0) : null
    const won = ik === null ? true : w === ik
    const p = ik !== null && won ? S.punten(spel, ik) : 0, oud = record()
    if (p > 0 && solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(p)
    if (won) { kaartGeluid.win(); tril([30, 40, 30, 40, 80]) } else { kaartGeluid.verlies(); tril([80, 60, 80]) }
    const s = spel.stats[ik === null ? w : ik]
    const kop = ik === null ? T('{wie} wint!', { wie: T(SPELERNAAM[w]) }) : !won ? T('Verloren') : p > oud ? T('🏆 Nieuw record: {n}!', { n: p }) : '🏆 ' + T('Gewonnen!')
    const regels = [T('{b} beurten · {g} eenheden verslagen · {i} gebouwen ingenomen', { b: spel.beurt, g: s.gedood, i: s.ingenomen })]
    if (p) regels.unshift(T('{n} punten', { n: p }))
    if (ik !== null) regels.push(T('Record {n}', { n: Math.max(oud, p) }))
    setTimeout(() => { if (doos.isConnected) toonLaag(kop, regels.join('\n'), [['↻ ' + T('Nieuw spel'), () => kiesKaart()]]) }, 900)
  }

  // ——— lagen ———
  function toonLaag(kop, tekst, knoppen, lijst = true) {
    laag.querySelector('h2').textContent = kop
    laag.querySelector('p').textContent = tekst
    const rij = laag.querySelector('.rij'); rij.innerHTML = ''; rij.classList.toggle('lijst', lijst)
    for (const [label, doe, klein, data] of knoppen) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tk-knop'; b.textContent = label
      if (klein) { const s = document.createElement('small'); s.textContent = klein; b.appendChild(s) }
      if (data) b.dataset.keus = data
      b.onclick = e => { e.stopPropagation(); ontgrendel(); doe() }
      rij.appendChild(b)
    }
    laag.style.display = 'flex'
  }
  const sluitLaag = () => { laag.style.display = 'none' }
  const laagOpen = () => laag.style.display === 'flex'
  const grootte = k => { const n = k.veld.join('').replace(/\./g, '').length; return n < 300 ? T('Klein') : n < 600 ? T('Middel') : T('Groot') }
  function kiesKaart() {
    const knoppen = []
    let oud = null
    try { const t = localStorage.getItem(SLEUTEL); if (t) oud = JSON.parse(t) } catch (e) {}
    if (oud && !oud.afgelopen && S.KAARTEN.some(k => k.id === oud.kaart)) {
      const k = S.KAARTEN.find(k => k.id === oud.kaart)
      knoppen.push(['▶ ' + T('Verder spelen'), () => laad(oud), T(k.naam[0]) + ' · ' + T('Beurt {n}', { n: oud.beurt }), 'verder'])
    }
    S.KAARTEN.forEach((k, i) => knoppen.push([T(k.naam[0]), () => kiesTegen(i), grootte(k) + ' · ' + k.w + '×' + k.h, 'kaart-' + k.id]))
    toonLaag('🪖 Tanks of Freedom', T('Twee legers vechten om de kaart. Win door met een soldaat het hoofdkwartier van de ander in te nemen.') + '\n' + T('Record {n}', { n: record() }) + '\n\n' + T('Kies een kaart'), knoppen, false)
  }
  function kiesTegen(i) {
    const k = S.KAARTEN[i]
    toonLaag(T(k.naam[0]), T('Tegen wie?'), [
      [T('Makkelijk'), () => nieuw(i, 'makkelijk', true), T('Tegen de computer'), 'makkelijk'],
      [T('Normaal'), () => nieuw(i, 'normaal', true), T('Tegen de computer'), 'normaal'],
      [T('Moeilijk'), () => nieuw(i, 'moeilijk', true), T('Tegen de computer'), 'moeilijk'],
      [T('Samen op één telefoon'), () => nieuw(i, 'normaal', false), '🔵 ' + T('Blauw') + ' – 🔴 ' + T('Rood'), 'samen'],
      [T('Terug'), () => kiesKaart()],
    ])
  }
  function nieuw(i, niveau, computer) {
    laad(S.nieuwSpel({ kaart: i, niveau, computer: [false, computer] }), true)
  }
  async function laad(s, vers = false) {
    if (!img) img = await plaatjesKlaar
    spel = s; spel.gebeurd = []; voorbij = false; keuze = null; bereik = null; schade = []; effecten = []; spoken = []; animPos = new Map()
    kaartPlaat = D.grondTegels(spel); onder = img ? D.tekenOndergrond(spel, img, kaartPlaat) : null
    sluitLaag(); verversZicht()
    cam.z = W < 520 ? 1.5 : 2
    naarEigenHq(); if (camDoel) { cam.x = camDoel.x; cam.y = camDoel.y; camDoel = null }
    werkBij(); bewaar()
    if (vers) toonMelding(T('Neem het hoofdkwartier van de ander in!'), 2600)
    if (spel.computer[spel.speler]) computerBeurt()
  }
  function bewaar() { try { if (spel && !spel.afgelopen) localStorage.setItem(SLEUTEL, bewaarJson(spel)); else localStorage.removeItem(SLEUTEL) } catch (e) {} }
  function toonRegels() {
    toonLaag('❓ ' + T('Spelregels'), [
      T('Twee legers vechten om de kaart. Win door met een soldaat het hoofdkwartier van de ander in te nemen.'),
      T('Elke beurt krijg je actiepunten (AP) van je gebouwen: het hoofdkwartier 20, een zendmast 15, een vliegveld 5. AP die je niet gebruikt, houd je.'),
      T('Lopen kost 1 AP per vakje, aanvallen en innemen 1 AP. Elke eenheid heeft ook zijn eigen AP per beurt: soldaat 4, tank 6, helikopter 8. Je ziet alleen wat je eenheden en gebouwen kunnen zien.'),
      T('Aanvallen: soldaat 5 schade, tank 10, helikopter 8. Leeft de ander nog en heeft hij AP, dan slaat hij terug. Een tank kan geen helikopter raken.'),
      T('Alleen een soldaat kan een gebouw innemen: hij gaat naar binnen. Bij een zendmast blijft hij staan. In een kazerne of het hoofdkwartier maak je soldaten (25 en 40 AP), in een fabriek tanks (50), op een vliegveld helikopters (70).'),
      T('Gebaseerd op Tanks of Freedom van P1X (MIT-licentie).'),
    ].join('\n\n'), [[T('Terug naar het spel'), () => { if (spel) sluitLaag(); else kiesKaart() }]])
  }
  function menu() {
    if (bezig && spel && !mens(spel.speler)) return
    const knoppen = [[T('Terug naar het spel'), () => sluitLaag()], ['❓ ' + T('Spelregels'), () => toonRegels()], ['↻ ' + T('Nieuw spel'), () => kiesKaart()]]
    if (spel && !voorbij) knoppen.push(['🏳️ ' + T('Opgeven'), () => toonLaag(T('Opgeven'), T('Weet je het zeker? Dan wint de ander.'), [[T('Ja, opgeven'), () => { sluitLaag(); S.geefOp(spel); einde() }], [T('Nee'), () => sluitLaag()]])])
    toonLaag('⚙️', '', knoppen)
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
    if (laagOpen()) { if (e.key === 'Escape' && spel && !voorbij) { sluitLaag(); e.preventDefault() } return }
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
    const druk = vuil || effecten.length || animPos.size || spoken.length
    if (druk || nu - vorigBeeld > 110) { teken(nu); vorigBeeld = nu; vuil = false }
    raf = requestAnimationFrame(lus)
  }
  function opruimen() { cancelAnimationFrame(raf); if (ro) ro.disconnect(); window.removeEventListener('keydown', toets, true); window.removeEventListener('fibro-spel-pauze', pauze) }

  maat()
  raf = requestAnimationFrame(lus)
  kiesKaart()
  const plaatjesKlaar = D.laadPlaatjes(new URL('./assets/tanks/', import.meta.url).href)
  plaatjesKlaar.then(p => {
    img = p
    if (spel && !onder) { onder = D.tekenOndergrond(spel, img, kaartPlaat); werkBij() }
    vuil = true
  })

  // voor de browsertest
  window.__tanks = {
    spel: () => spel, S, D, bezig: () => bezig, voorbij: () => voorbij, keuze: () => keuze, cam: () => cam, klaar: () => !!img && !!onder,
    tik: (x, y) => tik(x, y), eindeBeurt: () => eindeBeurt(), nieuw: (i, niveau, computer = true) => nieuw(i, niveau, computer),
    laad: s => laad(s), scherm: (x, y) => { const [px, py] = midden(x, y); const r = canvas.getBoundingClientRect(); const [sx, sy] = naarScherm(px, py); return { x: r.left + sx, y: r.top + sy } },
    kijk: (x, y) => kijkNaar(x, y, true),
  }
}
