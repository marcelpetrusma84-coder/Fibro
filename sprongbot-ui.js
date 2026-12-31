// sprongbot-ui.js (v1, 15 dec 2026) - Sprongbot 🤖, het scherm. De regels staan in sprongbot.js, het lopen en springen
// in platformmotor.js. Gebouwd volgens BLAUWDRUK-ARCADE.md (zoals sjabloon-arcade-ui.js).
//
// In gewone woorden:
//   - Alles wordt getekend op één <canvas> (scherp op een telefoon). De plaatjes zijn van Marcel (Gemini, 15 dec 2026):
//     assets/sprongbot/tegels.webp (alles in één atlas, zie ATLAS), achtergrond.webp (de fabriek) en start.webp (het
//     startscherm), gemaakt door tests/gen/sprongbot_tegels.py. Zolang ze nog niet geladen zijn (of zonder internet)
//     tekenen we alles zelf in de kleuren van Stekky.
//   - Besturen op een telefoon (Marcel, 15 dec 2026):
//       * schuif je vinger naar links of rechts = lopen (zolang je vasthoudt; terug naar het midden = stilstaan);
//       * tik = springen (ook met een tweede vinger terwijl je loopt, of je vinger snel omhoog vegen);
//       * nog een tik in de lucht = dubbel springen;
//       * de knop 🧱 = bouwen: het spel staat stil, tik op een leeg vakje voor een blok, tik nog eens om het weg te halen.
//   - Met een toetsenbord: pijltjes of A/D lopen, pijltje omhoog, W of spatie springen, B = bouwen. Een controller werkt
//     ook (controller.js maakt er toetsen van). Op de computer klik je met de muis om te bouwen.
//   - Samen met een vriend (chat): start({ spelKanaal, benIkSpeler1, vriendNaam }) zonder `solo`. Ieder zijn eigen robot
//     (de vriend is de blauwgroene), gedeelde munten, punten en levens; de berichten gaan via spelnet.js (rechtstreeks
//     tussen de telefoons, anders via het spelkanaal). De regels: samenStap en samenOntvang in sprongbot.js.
//   - Punten en record via `solo` van spel.html (solo.record(), solo.nieuweScore(n): ook het scorebord, top 10).
//   - Geluid via geluidmaker.js (uit via het ☰-spelmenu), trillen via tril (kaartspel-hulp.js). Pauze: het ☰-menu zet
//     requestAnimationFrame stil; de stap is begrensd, dus geen sprong na een pauze.
import * as S from './sprongbot.js?v=1'
import { camera, SPELER, VIJAND, tegel, MAX_BLOKKEN, leesLevel, uitTeSpelen, uitTeSpelenLos } from './platformmotor.js?v=1'
import { openLevelMaker } from './levelmaker.js?v=1'
import { openProefVenster } from './proefvenster.js?v=1'
import { maakVerderBouwen } from './verderbouwen.js?v=1'
import { PALET, PALET_EXTRA } from './leveleditor.js?v=1'
import { maakSpelgevoel, platformGebeurtenis } from './spelgevoel.js?v=1'   // stof, schudden, pletten (31 dec 2026)
import { tekenWereldExtra, tekenSter } from './platformbeeld.js?v=1'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'
import { maakAtlas, maakAchtergrond } from './platformatlas.js?v=1'
import { maakGeest } from './platformsamen.js?v=1'
import { maakCameraMelder } from './spelcamera.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'
import { maakSpelMuziek, MUZIEKREGEL } from './lusmuziek.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
const ENGELS = () => (document.documentElement.lang || '').startsWith('en')

// De vingerbesturing is een bouwsteen geworden (platformvinger.js, 15 dec 2026); hier ook te importeren zoals vroeger.
export { maakVingers, SCHUIF, TIK_AFSTAND, TIK_TIJD, VEEG_OP, TIK_SPRONG } from './platformvinger.js?v=1'
import { maakVingers } from './platformvinger.js?v=1'

const KLEUR = {
  lucht1: '#1a0a2e', lucht2: '#2b1050', muur: '#2a1350', muurVlak: '#351a63', muurRand: '#8b3fd1', klink: '#c084fc',
  plank: '#c084fc', plankDonker: '#6a2bab', stekel: '#e9e3ff', stekelSchaduw: '#9d8cc4', munt: '#fcd34d', muntRand: '#b7791f',
  deur: '#22c55e', robot: '#c084fc', vriend: '#5ee7e0', oog: '#5ee7e0', antenne: '#ff5d9e', vijand: '#ff5d7a', blok: '#f59e0b', blokDonker: '#92400e',
}

// Waar elk plaatje in de atlas staat: [kolom, rij, breed, hoog] in vakken van 128 pixels (tests/gen/sprongbot_tegels.py).
// De figuren (held, vriend, slijmvijand) komen sinds 15 dec 2026 allemaal van Marcels personageblad.
export const ATLAS = {"muurBoven":[0,0,1,1],"muurBinnen":[1,0,1,1],"blok":[2,0,1,1],"plank":[3,0,1,1],"stekel_op":[4,0,1,1],"stekel_rechts":[5,0,1,1],"stekel_neer":[6,0,1,1],"stekel_links":[7,0,1,1],"munt0":[0,1,1,1],"munt1":[1,1,1,1],"munt2":[2,1,1,1],"munt3":[3,1,1,1],"held_staat":[4,1,1,1],"held_loop1":[5,1,1,1],"held_loop2":[6,1,1,1],"held_spring":[7,1,1,1],"held_val":[0,2,1,1],"held_juich":[1,2,1,1],"held_au":[2,2,1,1],"vriend_staat":[3,2,1,1],"vriend_loop1":[4,2,1,1],"vriend_loop2":[5,2,1,1],"vriend_spring":[6,2,1,1],"vriend_val":[7,2,1,1],"vriend_juich":[0,3,1,1],"vriend_au":[1,3,1,1],"vijand_loop1":[2,3,1,1],"vijand_loop2":[3,3,1,1],"vijand_plat":[4,3,1,1],"deur":[8,0,1,2]}
export const VAK = 128
// platformatlas.js laadt ze; één keer per pagina
let ATLAS_PL = null, ACHTER = null
const START_URL = () => new URL('./assets/sprongbot/start.webp?v=1', import.meta.url).href
function laadPlaatjes() {
  if (ATLAS_PL) return
  ATLAS_PL = maakAtlas({ bron: new URL('./assets/sprongbot/tegels.webp?v=1', import.meta.url).href, plekken: ATLAS, vak: VAK })
  ACHTER = maakAchtergrond(new URL('./assets/sprongbot/achtergrond.webp?v=1', import.meta.url).href)
}
const geladen = () => !!(ATLAS_PL && ATLAS_PL.klaar())

function zetStijl() {
  if (document.getElementById('spb-stijl')) return
  const st = document.createElement('style')
  st.id = 'spb-stijl'
  st.textContent = `
  .spb{position:absolute;inset:0;background:${KLEUR.lucht1};touch-action:none;user-select:none;-webkit-user-select:none;
    -webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overflow:hidden;font-family:inherit;color:#fff}
  .spb canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  .spb-hud{position:absolute;top:52px;left:10px;right:10px;display:flex;align-items:center;gap:8px;pointer-events:none;
    font-weight:900;text-shadow:0 2px 6px #000;font-size:18px}
  .spb-hud .spb-punten{flex:1}
  .spb-hud .spb-level{font-size:12px;font-weight:700;opacity:.85;text-align:center;flex:1}
  .spb-hud .spb-levens{flex:1;text-align:right;letter-spacing:2px;font-size:16px}
  .spb-knop{position:absolute;border:0;border-radius:50%;width:64px;height:64px;font-size:28px;line-height:1;color:#fff;
    background:rgba(139,63,209,.55);box-shadow:0 4px 14px rgba(0,0,0,.45);border:2px solid rgba(192,132,252,.7);
    display:flex;align-items:center;justify-content:center;flex-direction:column;cursor:pointer;touch-action:none;padding:0}
  .spb-knop small{font-size:10px;font-weight:800;margin-top:1px}
  .spb-knop.aan{background:${KLEUR.blok};border-color:#fde68a;box-shadow:0 0 18px rgba(245,158,11,.75)}
  .spb-bouw{right:14px;bottom:calc(18px + env(safe-area-inset-bottom))}
  .spb-hulp{left:14px;bottom:calc(18px + env(safe-area-inset-bottom));width:46px;height:46px;font-size:22px}
  .spb-melding{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:26px;font-weight:900;pointer-events:none;
    text-shadow:0 3px 10px #000;opacity:0;transition:opacity .25s}
  .spb-melding small{display:block;font-size:15px;font-weight:700;opacity:.9;margin-top:6px}
  .spb-bouwtip{position:absolute;left:12px;right:90px;bottom:calc(30px + env(safe-area-inset-bottom));font-size:13px;font-weight:700;
    background:rgba(26,10,46,.85);border:1px solid ${KLEUR.blok};border-radius:12px;padding:8px 10px;pointer-events:none;display:none}
  .spb.bouwt .spb-bouwtip{display:block}
  .spb.bouwt .spb-hulp{display:none}
  .spb-bord{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;
    text-align:center;padding:24px;background:rgba(10,4,22,.72)}
  .spb-bord[hidden]{display:none}
  .spb-bord.met-plaatje{background:linear-gradient(rgba(10,4,22,.74),rgba(10,4,22,.86)),var(--spb-start) center/cover no-repeat}
  .spb-bord h2{font-size:30px;font-weight:900;margin:0}
  .spb-bord p{margin:0;opacity:.9;max-width:34ch;line-height:1.45}
  .spb-bord .spb-uitleg{font-size:14px;opacity:.85}
  .spb-start{margin-top:8px;padding:14px 26px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;
    font-weight:800;font-size:18px;cursor:pointer}
  .spb-regels{padding:10px 18px;border:1px solid rgba(192,132,252,.6);border-radius:12px;background:transparent;color:#fff;
    font:inherit;font-weight:700;cursor:pointer}
  .spb-regeltekst{text-align:left;font-size:14px;line-height:1.5;max-width:40ch;max-height:60vh;overflow-y:auto;
    background:rgba(255,255,255,.06);border-radius:12px;padding:12px 14px}
  .spb-regeltekst p{margin:0 0 8px;opacity:1}
  `
  document.head.appendChild(st)
}

// --- geluidjes (geluidmaker.js; uit via het ☰-menu) ---
const GELUID = {
  spring: () => toon(420, 0.12, { naar: 760, type: 'square', luid: 0.035 }),
  dubbel: () => toon(620, 0.12, { naar: 1180, type: 'square', luid: 0.035 }),
  munt: () => { toon(988, 0.07, { type: 'square', luid: 0.04 }); toon(1319, 0.12, { type: 'square', luid: 0.04, wacht: 0.07 }) },
  stomp: () => { ruis(0.1, { van: 900, naar: 200, luid: 0.2 }); toon(220, 0.12, { naar: 110, type: 'triangle', luid: 0.08 }) },
  land: () => ruis(0.04, { van: 500, naar: 200, luid: 0.06 }),
  dood: () => { toon(440, 0.14, { naar: 220, type: 'sawtooth', luid: 0.05 }); toon(220, 0.3, { naar: 80, type: 'sawtooth', luid: 0.05, wacht: 0.14 }) },
  deur: () => [523, 659, 784, 1047].forEach((f, i) => toon(f, 0.14, { type: 'triangle', luid: 0.07, wacht: i * 0.09 })),
  blok: () => ruis(0.06, { van: 1400, naar: 600, luid: 0.14 }),
  weg: () => ruis(0.06, { van: 600, naar: 1400, luid: 0.1 }),
  over: () => [392, 330, 262, 196].forEach((f, i) => toon(f, 0.22, { type: 'triangle', luid: 0.07, wacht: i * 0.16 })),
  // 18 dec 2026: de nieuwe stenen
  veer: () => toon(260, 0.25, { naar: 900, type: 'triangle', luid: 0.07 }),
  ster: () => { for (let i = 0; i < 4; i++) toon(784 + i * 196, 0.08, { type: 'square', luid: 0.035, wacht: i * 0.06 }) },
  hart: () => { toon(523, 0.1, { type: 'triangle', luid: 0.06 }); toon(784, 0.18, { type: 'triangle', luid: 0.06, wacht: 0.09 }) },
  checkpoint: () => { toon(587, 0.1, { type: 'triangle', luid: 0.06 }); toon(880, 0.16, { type: 'triangle', luid: 0.06, wacht: 0.1 }) },
  valt: () => toon(300, 0.25, { naar: 120, type: 'triangle', luid: 0.05 }),
}
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  'Ladder: houd je vinger vast en schuif omhoog of omlaag (pijltjes omhoog/omlaag). Trampoline: spring erop. Ster: even sneller en hoger. Hartje: een extra leven. Vlag: hier begin je na een val.':
    'Ladder: hold your finger and slide up or down (arrow keys up/down). Trampoline: jump on it. Star: faster and higher for a while. Heart: an extra life. Flag: you restart here after a fall.',
  'Checkpoint!': 'Checkpoint!', 'Extra leven!': 'Extra life!', 'Superster!': 'Super star!',
})

// De leveleditor (leveleditor.js) met Sprongbots eigen plaatjes: in het spel (🛠️ Bouw je eigen level) en in Stekky
// Studio (🧱 Leveleditor, studio-level-ui.js). Alle stenen en objecten van de platformmotor.
// 18 dec 2026 (Marcel): ook de nieuwe stenen (platforms, ladder, trampoline, ster, hartje, checkpoint)
export const EDITOR_PALET = [...PALET, ...PALET_EXTRA]
export const LEVELS = S.LEVELS   // voor de 🧱 Leveleditor in Studio (levelspellen.js)
export const EDITOR_CAMERA = true   // 18 dec 2026: in de builder 📹 Camera per level (samen rustig lopen, spelcamera.js)
export function editorTegel(c2, c, x, y, p, { tx, ty, raster }) {
  laadPlaatjes()
  if (!geladen()) return false
  const leeg = (a, b) => !raster[b] || raster[b][a] !== '#'
  if (c === '#') return ATLAS_PL.teken(c2, leeg(tx, ty - 1) ? 'muurBoven' : 'muurBinnen', x, y, p + 1, p + 1)
  if (c === '-') return ATLAS_PL.teken(c2, 'plank', x, y, p + 1, p)
  if (c === '^') {   // zoals leesLevel: de punt wijst van de muur af
    const vast = (a, b) => raster[b] && raster[b][a] === '#'
    const r = vast(tx, ty + 1) ? 'op' : vast(tx - 1, ty) ? 'rechts' : vast(tx + 1, ty) ? 'links' : vast(tx, ty - 1) ? 'neer' : 'op'
    return ATLAS_PL.teken(c2, 'stekel_' + r, x, y, p, p)
  }
  if (c === 'o') return ATLAS_PL.teken(c2, 'munt0', x + p * 0.14, y + p * 0.14, p * 0.72, p * 0.72)
  if (c === 'x') return ATLAS_PL.teken(c2, 'vijand_loop1', x, y, p, p)
  if (c === 'S') return ATLAS_PL.teken(c2, 'held_staat', x, y, p, p)
  if (c === 'D') return ATLAS_PL.teken(c2, 'deur', x, y - p, p, p * 2)
  return false
}

// Een level uitproberen met het échte Sprongbot (Stekky Studio, ▶ Uitproberen; 17 dec 2026): proefvenster.js
export function speelLevelProef(houder, level, { opDicht = null } = {}) {
  return openProefVenster(houder, { opDicht, start: vak => start({ inhoud: vak, proefLevel: level }) })
}

// tests/gen/spellen_muziek.py: hoe lang één rondje duurt
const MUZIEK = { fabriek: 46.08, drums: 7.68 }

// inhoud/proefLevel: in een eigen vak en meteen één level spelen (speelLevelProef)
export function start({ solo, spelKanaal, benIkSpeler1 = true, vriendNaam, inhoud: eigenVak = null, proefLevel = null } = {}) {
  // samen met een vriend: gestart vanuit de chat (een spelkanaal, en geen solo van spel.html)
  const samen = !!spelKanaal && !solo
  const vriend = String(vriendNaam || T('je vriend')).slice(0, 24)
  zetStijl()
  laadPlaatjes()
  const inhoud = eigenVak || document.getElementById('spelInhoud')
  const titel = eigenVak ? null : document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🤖 ' + T('Sprongbot')
  const record = () => (solo && typeof solo.record === 'function' ? solo.record() : 0)

  inhoud.innerHTML = '<div class="spb" data-geluid-afspelen>'
    + '<canvas></canvas>'
    + '<div class="spb-hud"><div class="spb-punten"></div><div class="spb-level"></div><div class="spb-levens"></div></div>'
    + '<div class="spb-melding"></div>'
    + '<div class="spb-bouwtip"></div>'
    + '<button type="button" class="spb-knop spb-hulp" aria-label=""></button>'
    + '<button type="button" class="spb-knop spb-bouw" aria-pressed="false"></button>'
    + '<div class="spb-bord"><h2></h2><p class="spb-sub"></p><p class="spb-uitleg"></p>'
    + '<button type="button" class="spb-start"></button><button type="button" class="spb-regels"></button><button type="button" class="spb-regels spb-maak"></button></div>'
    + '</div>'
  const doos = inhoud.querySelector('.spb'), canvas = doos.querySelector('canvas'), ctx = canvas.getContext('2d')
  const puntenEl = doos.querySelector('.spb-punten'), levelEl = doos.querySelector('.spb-level'), levensEl = doos.querySelector('.spb-levens')
  const melding = doos.querySelector('.spb-melding'), bord = doos.querySelector('.spb-bord')
  const bouwKnop = doos.querySelector('.spb-bouw'), hulpKnop = doos.querySelector('.spb-hulp'), maakKnop = doos.querySelector('.spb-maak')
  bord.style.setProperty('--spb-start', 'url("' + START_URL() + '")'); bord.classList.add('met-plaatje')
  // een plaatje uit de atlas tekenen (false = nog niet geladen: dan tekent de functie het zelf)
  const sprite = (naam, x, y, b, h, spiegel = false) => ATLAS_PL.teken(ctx, naam, x, y, b, h, spiegel)
  doos.querySelector('.spb-bouwtip').textContent = T('Tik op een leeg vakje voor een blok, tik nog eens om het weg te halen.')
  hulpKnop.textContent = '❓'; hulpKnop.setAttribute('aria-label', T('Spelregels'))

  let spel = samen ? S.nieuwSamen({ host: !!benIkSpeler1 }) : S.nieuwSpel(), speelt = false, vorige = 0, raf = 0, tegelPx = 32, dpr = 1, meldTot = 0, wijs = null
  const vingers = maakVingers()
  const fx = maakSpelgevoel(); doos.spbGevoel = fx   // spelgevoel.js
  doos.spbStand = () => spel   // voor de browsertest (proef444)
  let maker = null, eigenLevel = null   // 🛠️ Bouw je eigen level (openMaker)
  const toetsen = { links: false, rechts: false, spring: false, springTik: false, omhoog: false, omlaag: false }

  function maat() {
    const r = canvas.getBoundingClientRect()
    dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr))
    // staand ongeveer 9 tegels breed, liggend ongeveer 11 tegels hoog
    tegelPx = Math.max(22, Math.min(r.width / 9, r.height / 11)) * dpr
  }

  // ---- tekenen ----
  function tekenAchtergrond(b, h, cam) {
    // Marcels fabriek, schuift langzamer mee (diepte), herhaald in de breedte
    if (ACHTER.teken(ctx, b, h, cam.x * tegelPx * 0.25)) return
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, KLEUR.lucht2); g.addColorStop(1, KLEUR.lucht1)
    ctx.fillStyle = g; ctx.fillRect(0, 0, b, h)
    // pijpen en ramen achter in de fabriek (bewegen langzamer mee: diepte)
    const t = tegelPx, ox = -cam.x * t * 0.35, oy = -cam.y * t * 0.35
    ctx.fillStyle = 'rgba(192,132,252,0.07)'
    const stap = t * 6
    for (let x = ((ox % stap) + stap) % stap - stap; x < b + stap; x += stap) {
      ctx.fillRect(x + t * 0.5, 0, t * 0.35, h)
      ctx.fillRect(x + t * 2, oy % (t * 4) + t, t * 2.2, t * 1.4)
    }
    ctx.fillStyle = 'rgba(192,132,252,0.05)'
    for (let y = ((oy % (t * 5)) + t * 5) % (t * 5); y < h; y += t * 5) ctx.fillRect(0, y, b, t * 0.25)
  }
  function tekenMuur(x, y, t, lv, tx, ty) {
    const bovenLeeg = !['#', 'B'].includes(tegel(lv, tx, ty - 1))
    if (sprite(bovenLeeg ? 'muurBoven' : 'muurBinnen', x, y, t + 1, t + 1)) return
    ctx.fillStyle = KLEUR.muur; ctx.fillRect(x, y, t + 1, t + 1)
    ctx.fillStyle = KLEUR.muurVlak; ctx.fillRect(x + t * 0.08, y + t * 0.08, t * 0.84, t * 0.84)
    if (bovenLeeg) { ctx.fillStyle = KLEUR.muurRand; ctx.fillRect(x, y, t + 1, t * 0.16) }
    ctx.fillStyle = KLEUR.klink
    const k = t * 0.07
    for (const [a, c] of [[0.2, 0.32], [0.8, 0.32], [0.2, 0.8], [0.8, 0.8]]) ctx.fillRect(x + t * a - k / 2, y + t * c - k / 2, k, k)
  }
  function tekenBlok(x, y, t) {
    if (sprite('blok', x, y, t, t)) return
    ctx.fillStyle = KLEUR.blokDonker; ctx.fillRect(x, y, t, t)
    ctx.fillStyle = KLEUR.blok; ctx.fillRect(x + t * 0.08, y + t * 0.08, t * 0.84, t * 0.84)
    ctx.strokeStyle = KLEUR.blokDonker; ctx.lineWidth = Math.max(2, t * 0.08)
    ctx.beginPath(); ctx.moveTo(x + t * 0.15, y + t * 0.15); ctx.lineTo(x + t * 0.85, y + t * 0.85)
    ctx.moveTo(x + t * 0.85, y + t * 0.15); ctx.lineTo(x + t * 0.15, y + t * 0.85); ctx.stroke()
  }
  function tekenPlank(x, y, t) {
    if (sprite('plank', x, y, t + 1, t)) return
    ctx.fillStyle = KLEUR.plankDonker; ctx.fillRect(x, y + t * 0.05, t + 1, t * 0.3)
    ctx.fillStyle = KLEUR.plank; ctx.fillRect(x, y, t + 1, t * 0.16)
    ctx.fillStyle = 'rgba(106,43,171,0.6)'; ctx.fillRect(x + t * 0.45, y + t * 0.35, t * 0.1, t * 0.25)
  }
  function tekenStekel(x, y, t, richting) {
    if (sprite('stekel_' + richting, x, y, t, t)) return
    ctx.save(); ctx.translate(x + t / 2, y + t / 2)
    ctx.rotate({ op: 0, rechts: Math.PI / 2, neer: Math.PI, links: -Math.PI / 2 }[richting] || 0)
    for (let i = 0; i < 3; i++) {
      const a = -t / 2 + i * t / 3
      ctx.fillStyle = KLEUR.stekelSchaduw
      ctx.beginPath(); ctx.moveTo(a, t / 2); ctx.lineTo(a + t / 6, t * 0.02); ctx.lineTo(a + t / 3, t / 2); ctx.fill()
      ctx.fillStyle = KLEUR.stekel
      ctx.beginPath(); ctx.moveTo(a, t / 2); ctx.lineTo(a + t / 6, t * 0.02); ctx.lineTo(a + t / 6, t / 2); ctx.fill()
    }
    ctx.restore()
  }
  function tekenDeur(x, y, t, tijd) {
    const gloed = 0.5 + 0.5 * Math.sin(tijd * 4)
    if (geladen()) {
      ctx.save(); ctx.shadowColor = KLEUR.deur; ctx.shadowBlur = t * (0.2 + 0.35 * gloed)
      sprite('deur', x - t / 2, y - t * 2, t, t * 2)
      ctx.restore(); return
    }
    ctx.save()
    ctx.shadowColor = KLEUR.deur; ctx.shadowBlur = t * (0.3 + 0.4 * gloed)
    ctx.fillStyle = '#14532d'; ctx.fillRect(x - t * 0.45, y - t * 1.8, t * 0.9, t * 1.8)
    ctx.restore()
    ctx.strokeStyle = KLEUR.deur; ctx.lineWidth = Math.max(2, t * 0.1)
    ctx.strokeRect(x - t * 0.45, y - t * 1.8, t * 0.9, t * 1.8)
    ctx.fillStyle = KLEUR.deur; ctx.font = `900 ${Math.round(t * 0.55)}px system-ui,sans-serif`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('➜', x, y - t * 0.9)
  }
  function tekenMunt(x, y, t, tijd, i) {
    if (geladen()) {
      const yy = y + Math.sin(tijd * 2.5 + i) * t * 0.06, m = t * 0.72
      sprite('munt' + (Math.floor(tijd * 8 + i * 1.7) % 4), x - m / 2, yy - m / 2, m, m)
      return
    }
    const draai = Math.abs(Math.cos(tijd * 3 + i)), r = t * 0.28
    const yy = y + Math.sin(tijd * 2.5 + i) * t * 0.06
    ctx.fillStyle = KLEUR.muntRand
    ctx.beginPath(); ctx.ellipse(x, yy, Math.max(r * 0.15, r * draai), r, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = KLEUR.munt
    ctx.beginPath(); ctx.ellipse(x, yy, Math.max(r * 0.08, r * draai * 0.72), r * 0.72, 0, 0, Math.PI * 2); ctx.fill()
  }
  function tekenRobot(s, x, y, t, tijd, w, kleur = KLEUR.robot, knipperNu = false, wie = 'held', houding = null) {
    // x, y = midden van de voeten; rekken en pletten bij springen en landen
    const rek = s.opGrond ? 1 : Math.max(0.85, Math.min(1.15, 1 - s.vy * 0.012))
    const bb = SPELER.b * t / rek, hh = SPELER.h * t * rek
    const af = knipperNu || (w && (spel.fase === 'af' || spel.fase === 'over' || (spel.samen && spel.samen.ikAf > 0)))
    const knipper = af ? (Math.floor(tijd * 12) % 2) : 0
    if (geladen()) {
      // Marcels robot: staan, lopen (twee standen, wipt een beetje), springen, vallen, juichen en au
      const loopt = s.opGrond && Math.abs(s.vx) > 0.5
      let stand = af ? 'au' : houding || (!s.opGrond ? (s.vy < -1 ? 'spring' : 'val') : loopt ? (Math.floor((s.t || 0) * 8) % 2 ? 'loop1' : 'loop2') : 'staat')
      if (!ATLAS[wie + '_' + stand]) stand = { loop2: 'loop1', loop1: 'staat' }[stand] || 'staat'
      const S = t * 1.38, wip = loopt ? Math.abs(Math.sin((s.t || 0) * 16)) * t * 0.04 : 0
      if (knipper) ctx.globalAlpha = 0.35
      sprite(wie + '_' + stand, x - S / 2, y - S - wip + t * 0.02, S, S, (s.kijk || 1) < 0)
      ctx.globalAlpha = 1
      return
    }
    if (knipper) return
    const loop = s.opGrond && Math.abs(s.vx) > 0.5 ? Math.sin(s.t * 18) : 0
    // voetjes
    ctx.fillStyle = '#6a2bab'
    ctx.fillRect(x - bb * 0.38, y - hh * 0.16 + Math.max(0, loop) * hh * 0.06, bb * 0.28, hh * 0.16)
    ctx.fillRect(x + bb * 0.1, y - hh * 0.16 + Math.max(0, -loop) * hh * 0.06, bb * 0.28, hh * 0.16)
    // lijf
    const top = y - hh, lijfH = hh * 0.84
    ctx.fillStyle = kleur; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, t * 0.05)
    ctx.beginPath(); ctx.roundRect(x - bb / 2, top, bb, lijfH, bb * 0.3); ctx.fill(); ctx.stroke()
    // vizier met oog (kijkt de looprichting op)
    ctx.fillStyle = KLEUR.lucht1
    ctx.beginPath(); ctx.roundRect(x - bb * 0.32, top + lijfH * 0.2, bb * 0.64, lijfH * 0.38, lijfH * 0.12); ctx.fill()
    ctx.fillStyle = KLEUR.oog
    ctx.beginPath(); ctx.arc(x + s.kijk * bb * 0.12, top + lijfH * 0.39, Math.max(2, bb * 0.11), 0, Math.PI * 2); ctx.fill()
    // antenne
    const wieb = Math.sin(tijd * 6) * t * 0.04 - s.vx * t * 0.006
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, t * 0.04)
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + wieb, top - t * 0.2); ctx.stroke()
    ctx.fillStyle = KLEUR.antenne
    ctx.beginPath(); ctx.arc(x + wieb, top - t * 0.22, Math.max(2, t * 0.07), 0, Math.PI * 2); ctx.fill()
  }
  function tekenVijand(v, x, y, t, tijd) {
    if (geladen()) {
      const S = t * 1.2
      if (v.dood) { if (v.t > 0.6) return; ctx.globalAlpha = Math.max(0, 1 - v.t / 0.6) }
      sprite(v.dood ? 'vijand_plat' : (!v.stil && Math.floor(v.t * 6) % 2 ? 'vijand_loop2' : 'vijand_loop1'), x - S / 2, y - S + t * 0.02, S, S, v.vx < 0)
      ctx.globalAlpha = 1
      return
    }
    const bb = VIJAND.b * t, hh = VIJAND.h * t
    if (v.dood) {
      if (v.t > 0.5) return
      ctx.globalAlpha = 1 - v.t / 0.5
      ctx.fillStyle = KLEUR.vijand; ctx.fillRect(x - bb / 2, y - hh * 0.22, bb, hh * 0.22)
      ctx.globalAlpha = 1; return
    }
    const hup = Math.abs(Math.sin(v.t * 10)) * hh * 0.06
    ctx.fillStyle = '#9f1239'
    ctx.fillRect(x - bb * 0.38, y - hh * 0.14, bb * 0.22, hh * 0.14); ctx.fillRect(x + bb * 0.16, y - hh * 0.14, bb * 0.22, hh * 0.14)
    ctx.fillStyle = KLEUR.vijand
    ctx.beginPath(); ctx.roundRect(x - bb / 2, y - hh - hup, bb, hh * 0.9, [bb * 0.45, bb * 0.45, bb * 0.12, bb * 0.12]); ctx.fill()
    ctx.fillStyle = '#fff'
    for (const d of [-0.18, 0.18]) { ctx.beginPath(); ctx.arc(x + bb * d, y - hh * 0.62 - hup, bb * 0.12, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = KLEUR.lucht1
    for (const d of [-0.18, 0.18]) { ctx.beginPath(); ctx.arc(x + bb * d + v.vx * bb * 0.05, y - hh * 0.6 - hup, bb * 0.06, 0, Math.PI * 2); ctx.fill() }
  }

  function teken(nu) {
    const b = canvas.width, h = canvas.height, w = spel.w, t = tegelPx, tijd = nu / 1000
    const zichtB = b / t, zichtH = h / t
    const cam = camera(w, zichtB, zichtH, { onder: 0.6 })
    tekenAchtergrond(b, h, cam)
    const px = gx => Math.round((gx - cam.x) * t), py = gy => Math.round((gy - cam.y) * t)
    const lv = w.lv, schok = fx.schok(), rek = fx.maat()
    ctx.save(); ctx.translate(schok.x * t, schok.y * t)   // de wereld schudt, de achtergrond niet
    const x0 = Math.max(0, Math.floor(cam.x)), x1 = Math.min(lv.b - 1, Math.ceil(cam.x + zichtB))
    const y0 = Math.max(0, Math.floor(cam.y)), y1 = Math.min(lv.h - 1, Math.ceil(cam.y + zichtH))
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const c = lv.rijen[ty][tx]
      if (c === '#') tekenMuur(px(tx), py(ty), Math.ceil(t), lv, tx, ty)
      else if (c === 'B') tekenBlok(px(tx), py(ty), Math.ceil(t))
      else if (c === '-') tekenPlank(px(tx), py(ty), Math.ceil(t))
    }
    for (const k of lv.stekels) if (k.tx >= x0 - 1 && k.tx <= x1 + 1) tekenStekel(px(k.tx), py(k.ty), t, k.richting)
    tekenWereldExtra(ctx, w, { sx: px, sy: py, P: t, x0, x1, y0, y1 })   // 18 dec 2026: platforms, ladders, trampolines, checkpoints, ster, hartje
    if (lv.deur) tekenDeur(px(lv.deur.x), py(lv.deur.y), t, tijd)
    w.munten.forEach((m, i) => { if (!m.weg) tekenMunt(px(m.x), py(m.y), t, tijd, i) })
    for (const v of w.vijanden) tekenVijand(v, px(v.x), py(v.y), t, tijd)
    const a = anderPlek()
    if (a) {
      ctx.globalAlpha = a.weg ? 0.4 : 1
      tekenRobot(a, px(a.x), py(a.y), t, tijd, null, KLEUR.vriend, a.af, 'vriend', a.bijDeur ? 'juich' : null)
      ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(Math.max(11 * dpr, t * 0.3))}px system-ui,sans-serif`
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'
      ctx.fillText(vriend, px(a.x), py(a.y) - t * 1.3)
      ctx.globalAlpha = 1
    }
    tekenSter(ctx, w, px, py, t, SPELER.h)   // superster: een gouden glans
    const juicht = spel.fase === 'gehaald' || (spel.samen && spel.samen.bijDeur)
    const vx = px(w.speler.x), vy = py(w.speler.y)
    ctx.save(); ctx.translate(vx, vy); ctx.scale(rek.x, rek.y); ctx.translate(-vx, -vy)   // pletten en uitrekken vanaf de voeten
    tekenRobot(w.speler, vx, vy, t, tijd, w, KLEUR.robot, false, 'held', juicht ? 'juich' : null)
    ctx.restore()
    fx.teken(ctx, { sx: px, sy: py, P: t })
    ctx.restore()
    // bouwen: een raster, en het vakje onder je vinger of muis
    if (spel.bouwen) {
      ctx.strokeStyle = 'rgba(253,230,138,0.18)'; ctx.lineWidth = 1
      ctx.beginPath()
      for (let tx = x0; tx <= x1 + 1; tx++) { ctx.moveTo(px(tx), 0); ctx.lineTo(px(tx), h) }
      for (let ty = y0; ty <= y1 + 1; ty++) { ctx.moveTo(0, py(ty)); ctx.lineTo(b, py(ty)) }
      ctx.stroke()
      if (wijs) {
        const tx = Math.floor(cam.x + wijs.x * dpr / t), ty = Math.floor(cam.y + wijs.y * dpr / t)
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = Math.max(2, t * 0.08)
        ctx.strokeRect(px(tx) + 1, py(ty) + 1, t - 2, t - 2)
      }
    }
    // even rood na een leven kwijt, even groen na de deur
    if (spel.fase === 'af' || spel.fase === 'over') { ctx.fillStyle = 'rgba(255,40,80,0.18)'; ctx.fillRect(0, 0, b, h) }
    if (spel.fase === 'gehaald') { ctx.fillStyle = 'rgba(34,197,94,0.14)'; ctx.fillRect(0, 0, b, h) }
    return cam
  }

  const vorigeHud = {}
  const zet = (el, sleutel, waarde, html = false) => {
    if (vorigeHud[sleutel] === waarde) return
    vorigeHud[sleutel] = waarde
    if (html) el.innerHTML = waarde; else el.textContent = waarde
  }
  function hud() {
    zet(puntenEl, 'p', String(S.zichtbarePunten(spel)))
    zet(levelEl, 'l', spel.eigen ? '🛠️ ' + spel.eigen.naam : (samen ? '👥 ' : '') + T('Level {n}', { n: spel.levelNr + 1 + spel.ronde * S.LEVELS.length }) + ' · ' + S.levelNaam(spel, ENGELS() ? 1 : 0))
    zet(levensEl, 'h', '❤'.repeat(Math.max(0, spel.levens)) + '♡'.repeat(Math.max(0, S.LEVENS - spel.levens)))
    const over = MAX_BLOKKEN - spel.w.blokken
    zet(bouwKnop, 'b', (spel.bouwen ? '✓' : '🧱') + '<small>' + (spel.bouwen ? T('Klaar') : over) + '</small>', true)
    if (vorigeHud.bouwen !== !!spel.bouwen) {
      vorigeHud.bouwen = !!spel.bouwen
      bouwKnop.classList.toggle('aan', !!spel.bouwen)
      bouwKnop.setAttribute('aria-pressed', spel.bouwen ? 'true' : 'false')
      bouwKnop.setAttribute('aria-label', spel.bouwen ? T('Klaar met bouwen') : T('Blokken neerzetten'))
      doos.classList.toggle('bouwt', !!spel.bouwen)
    }
  }
  function meld(tekst, klein = '', ms = 1400) {
    melding.innerHTML = ''
    melding.append(tekst)
    if (klein) { const s = document.createElement('small'); s.textContent = klein; melding.append(s) }
    melding.style.opacity = '1'; meldTot = performance.now() + ms
  }

  let cam = { x: 0, y: 0 }
  // de vriend vloeiend tekenen: schuift naar de laatst ontvangen plek
  const geest = maakGeest()   // platformsamen.js
  function anderPlek() {
    const a = samen && spel.samen.ander
    if (!a || a.lv !== S.levelSleutel(spel) || spel.fase === 'wacht') { geest.wis(); return null }
    geest.zet(a)
    return geest.plek()
  }
  function volgAnder(dt) { geest.stap(dt) }
  // berichten naar de vriend (spelnet.js)
  let net = null, laatsteSnel = 0, laatsteHallo = 0
  async function verbind() {
    const { maakSpelNet } = await import('./spelnet.js?v=1')
    net = maakSpelNet({ spelKanaal, host: !!benIkSpeler1, naam: 'spb', isActief: () => doos.isConnected,
      opBericht: m => S.samenOntvang(spel, m) })
    if (benIkSpeler1) net.verbind()
  }
  function stuurBerichten(nu) {
    if (!net) return
    for (const m of spel.uit.splice(0)) net.stuurZeker(m)
    if (!spel.samen.anderKlaar && nu - laatsteHallo > 1500) { laatsteHallo = nu; net.stuurZeker({ t: 'hallo' }) }
    if (spel.fase !== 'wacht' && nu - laatsteSnel > 66) { laatsteSnel = nu; net.stuurSnel(S.samenStand(spel)) }
  }

  // 18 dec 2026 (Marcel): samen in een rustig level (📹 in de builder) mag de camera aan (spelcamera.js, chat.html)
  const camMelder = maakCameraMelder()
  function lus(nu) {
    if (!doos.isConnected) { if (samen) camMelder.uit(); return }
    const dt = vorige ? Math.min(0.05, (nu - vorige) / 1000) : 0
    vorige = nu
    fx.stap(dt)
    if (!samen && fx.stil()) { cam = teken(nu); raf = requestAnimationFrame(lus); return }   // een rake klap: heel even stil (een tik blijft bewaard)
    const vinger = vingers.invoer()
    const invoer = speelt ? { links: toetsen.links || vinger.links, rechts: toetsen.rechts || vinger.rechts, spring: toetsen.spring || toetsen.springTik || vinger.spring,
      omhoog: toetsen.omhoog || vinger.omhoog, omlaag: toetsen.omlaag || vinger.omlaag } : {}   // omhoog/omlaag: ladders (18 dec 2026)
    toetsen.springTik = false
    // tikken in de bouwstand: een blok neerzetten of weghalen
    for (const p of vingers.tikken()) tikOp(p.x, p.y)
    const s0 = spel.w.speler, voor = { x: s0.x, y: s0.y, vy: s0.vy }
    if (samen) S.samenStap(spel, dt, invoer); else S.stap(spel, dt, invoer)
    for (const g of spel.gebeurt) { gebeurtenis(g); platformGebeurtenis(fx, g, spel.w, voor, { samen }) }
    if (samen) { volgAnder(dt); stuurBerichten(nu); if (!speelt) samenBord(); camMelder.zet(!maker && S.cameraMag(spel)) }
    cam = teken(nu)
    hud()
    if (meldTot && nu > meldTot) { melding.style.opacity = '0'; meldTot = 0 }
    if (!samen && spel.fase === 'over') return gameOver()
    raf = requestAnimationFrame(lus)
  }
  function tikOp(cx, cy) {
    const tx = Math.floor(cam.x + cx * dpr / tegelPx), ty = Math.floor(cam.y + cy * dpr / tegelPx)
    const r = samen ? S.samenTikBlok(spel, tx, ty) : S.tikBlok(spel, tx, ty)
    if (r === 'neer') { GELUID.blok(); tril(8) }
    else if (r === 'weg') { GELUID.weg(); tril(6) }
  }
  function gebeurtenis(g) {
    const levens = () => T('Nog {n} levens', { n: spel.levens })
    if (g === 'spring') GELUID.spring()
    else if (g === 'dubbel') { GELUID.dubbel(); tril(6) }
    else if (g === 'munt' || g === 'muntAnder') GELUID.munt()
    else if (g === 'land') GELUID.land()
    else if (g === 'veer') { GELUID.veer(); tril(15) }
    else if (g === 'valt') GELUID.valt()
    else if (g === 'ster') { GELUID.ster(); tril(20); meld(T('Superster!'), '', 1000) }
    else if (g === 'hart') { GELUID.hart(); tril(20); meld(T('Extra leven!'), '', 1000) }
    else if (g === 'itemAnder') GELUID.munt()
    else if (g === 'checkpoint') { GELUID.checkpoint(); tril(20); meld(T('Checkpoint!'), '', 1000) }
    else if (g === 'stomp' || g === 'stompAnder') { GELUID.stomp(); if (g === 'stomp') tril(20) }
    else if (g === 'blokAnder') GELUID.blok()
    else if (g === 'dood') { GELUID.dood(); muziek?.demp(500); tril([60, 40, 60]); if (samen || spel.levens > 0) meld(T('Au!'), samen ? T('Terug naar het begin') : levens()) }
    else if (g === 'doodAnder') meld(T('{naam}: au!', { naam: vriend }), levens())
    else if (g === 'deur' && samen) { GELUID.deur(); meld(T('Bij de deur!'), T('Wachten op {naam}…', { naam: vriend }), 2500) }
    else if (g === 'deur' || g === 'gehaald') { GELUID.deur(); tril(30); meld(T('Level gehaald!'), T('Tijdbonus +{n}', { n: spel.bonus || 0 })) }
    else if (g === 'begin') {
      vingers.allesLos()
      if (samen && !speelt) { speelt = true; bord.hidden = true; bord.querySelector('.spb-regels').hidden = false; ontgrendel() }
      meld(S.levelNaam(spel, ENGELS() ? 1 : 0), spel.ronde ? T('Ronde {n}: alles gaat sneller!', { n: spel.ronde + 1 }) : '', 1600)
    }
    else if (g === 'over' && samen) { speelt = false; muziek?.demp(1400); GELUID.over(); tril([40, 60, 40]); melding.style.opacity = '0'; samenBord(true) }
    else if (g === 'weg') meld(T('{naam} is weg…', { naam: vriend }), '', 3000)
    else if (g === 'terug') meld(T('{naam} is er weer', { naam: vriend }), '', 1500)
  }
  // het bord bij samen spelen: wachten, starten, game over
  let bordStand = ''
  function samenBord(nu = false) {
    const sm = spel.samen, over = spel.fase === 'over'
    const stand = [spel.fase, sm.anderKlaar, sm.host, spel.punten].join('|')
    if (maker) return   // de host bouwt even een eigen level
    if (!nu && (stand === bordStand || !bord.querySelector('.spb-regels') || bord.querySelector('.spb-regeltekst'))) return
    bordStand = stand
    const knop = bord.querySelector('.spb-start')
    const kop = over ? (spel.gewonnen ? '🎉 ' + T('Gehaald!') : T('Game over')) : '🤖 ' + T('Sprongbot')
    const eigen = sm.host ? eigenLevel && eigenLevel.naam : spel.eigen && spel.eigen.naam
    const sub = (over ? T('Samen {n} punten', { n: spel.punten }) : T('Samen met {naam}', { naam: vriend })) + (eigen ? ' · 🛠️ ' + eigen : '')
    let uitleg = over ? '' : uitlegTekst()
    if (sm.host) {
      toonBord(kop, sub, uitleg, sm.anderKlaar ? (over ? '↻ ' + T('Opnieuw spelen') : '▶ ' + T('Start')) : T('Wachten op {naam}…', { naam: vriend }))
      knop.disabled = !sm.anderKlaar
    } else {
      uitleg = (uitleg ? uitleg + ' ' : '') + (over ? T('Wachten tot {naam} opnieuw start…', { naam: vriend }) : T('Wachten tot {naam} op Start drukt…', { naam: vriend }))
      toonBord(kop, sub, uitleg, '')
    }
    knop.hidden = !sm.host
  }
  // muziek (30 dec 2026, Marcel): vrolijke robotmuziek, met drums erbij zolang je loopt en springt. Niet bij het uitproberen
  // van een level van een ander (dan staat dit spel in een venster van een ander spel of de chat).
  const muziek = proefLevel ? null : maakSpelMuziek({ spel: 'sprongbot', doos, stukken: MUZIEK, kies: () => {
    const druk = speelt && spel.fase !== 'over' && !spel.bouwen
    return { stuk: 'fabriek', laag: druk ? 'drums' : null, hard: druk ? 1 : 0.65 }
  } })
  const terugBouwen = maakVerderBouwen(doos, () => openMaker())   // tijdens je eigen level (alleen): 🛠️ naast ☰ en in het menu (22 dec 2026)
  function begin() {
    if (speelt) return
    if (samen) { if (spel.samen.anderKlaar) { ontgrendel(); S.samenStart(spel, { eigen: eigenLevel }) } return }
    ontgrendel()
    spel = eigenLevel ? S.nieuwSpel({ eigen: eigenLevel }) : S.nieuwSpel(); speelt = true; vorige = 0; fx.leeg()
    vingers.allesLos()
    bord.hidden = true
    terugBouwen.zet(!!eigenLevel && !proefLevel)
    meld(S.levelNaam(spel, ENGELS() ? 1 : 0), '', 1500)
    raf = requestAnimationFrame(lus)
  }
  function gameOver() {
    speelt = false
    const dit = spel; fx.nagloei(dt => { if (speelt || maker || spel !== dit || !doos.isConnected) return false; fx.stap(dt); teken(performance.now()) })
    const score = S.punten(spel)
    if (spel.eigen) {   // een eigen level: telt niet voor het scorebord
      if (!spel.gewonnen) { GELUID.over(); tril([40, 60, 40]) }
      melding.style.opacity = '0'
      toonBord(spel.gewonnen ? '🎉 ' + T('Gehaald!') : T('Game over'), '🛠️ ' + spel.eigen.naam + ' · ' + T('Score {n}', { n: score }), '', '↻ ' + T('Nog een keer'))
      return
    }
    const nieuw = solo && typeof solo.nieuweScore === 'function' ? solo.nieuweScore(score) : false   // ook naar het scorebord
    GELUID.over(); muziek?.demp(1400); tril([40, 60, 40])
    melding.style.opacity = '0'
    toonBord(nieuw ? T('🏆 Nieuw record: {n}!', { n: score }) : T('Game over'),
      T('Score {n}', { n: score }) + ' · ' + T('Record {n}', { n: record() }), '', '↻ ' + T('Opnieuw spelen'))
  }
  function uitlegTekst() {
    return T('Schuif je vinger naar links of rechts om te lopen. Tik om te springen, nog een tik in de lucht = dubbel springen. Met 🧱 zet je blokken neer.')
  }
  function toonBord(kop, sub, uitleg, knop) {
    bord.querySelector('h2').textContent = kop
    bord.querySelector('.spb-sub').textContent = sub
    bord.querySelector('.spb-uitleg').textContent = uitleg
    bord.querySelector('.spb-start').textContent = knop
    bord.querySelector('.spb-regels').textContent = '❓ ' + T('Spelregels')
    maakKnop.hidden = (samen && !spel.samen.host) || !!proefLevel   // samen: alleen de host kiest; uitproberen: geen bouwer
    maakKnop.textContent = '🛠️ ' + (eigenLevel && (samen || spel.eigen) && (samen || spel.fase === 'over') ? T('Verder bouwen') : T('Bouw je eigen level'))
    bord.hidden = false
  }
  let wasBezig = false
  function toonRegels() {
    wasBezig = speelt
    if (speelt) { speelt = false; if (!samen) cancelAnimationFrame(raf) }
    vingers.allesLos()
    bord.querySelector('h2').textContent = '❓ ' + T('Spelregels')
    bord.querySelector('.spb-sub').textContent = ''
    const u = bord.querySelector('.spb-uitleg')
    u.textContent = ''
    const blok = document.createElement('div'); blok.className = 'spb-regeltekst'
    for (const r of [
      T('Loop en spring door de fabriek en ga door de groene deur.'),
      T('Munt: 10 punten. Spring op een vijand: 50 punten. Deur: 100 punten plus een tijdbonus (hoe sneller, hoe meer).'),
      T('Stekels, een vijand van opzij of in een put vallen kost een leven. Je hebt 3 levens.'),
      T('Na het laatste level begin je opnieuw, maar dan gaat alles sneller.'),
      T('Telefoon: schuif je vinger naar links of rechts om te lopen en tik om te springen (ook met een tweede vinger, of snel omhoog vegen).'),
      T('Tik nog een keer terwijl je in de lucht bent om dubbel te springen.'),
      T('Ladder: houd je vinger vast en schuif omhoog of omlaag (pijltjes omhoog/omlaag). Trampoline: spring erop. Ster: even sneller en hoger. Hartje: een extra leven. Vlag: hier begin je na een val.'),
      T('Samen met een vriend: ieder zijn eigen robot. Munten, punten en levens zijn van jullie samen, en het level is pas gehaald als jullie allebei bij de deur staan.'),
      T('🧱 Bouwen: het spel staat stil. Tik op een leeg vakje voor een blok, tik op je blok om het weg te halen. Hoogstens {n} blokken per level. De tijd loopt wel door.', { n: MAX_BLOKKEN }),
      T('Toetsenbord: pijltjes of A en D lopen, pijltje omhoog, W of spatie springen, B bouwen.'),
      T('🛠️ Bouw je eigen level: kies stenen en objecten, teken ze op het rooster en speel je level alleen of samen. Samen in de chat kiest wie uitnodigde het level. Een eigen level telt niet voor het scorebord.'),
      T(MUZIEKREGEL),
    ]) { const p = document.createElement('p'); p.textContent = r; blok.append(p) }
    u.append(blok)
    bord.querySelector('.spb-start').textContent = wasBezig ? '▶ ' + T('Verder spelen') : samen ? '✓ ' + T('Terug') : '▶ ' + T('Start')
    bord.querySelector('.spb-start').hidden = false; bord.querySelector('.spb-start').disabled = false
    bord.querySelector('.spb-regels').textContent = ''
    bord.querySelector('.spb-regels').hidden = true
    maakKnop.hidden = true
    bord.hidden = false
  }
  function startKnop() {
    bord.querySelector('.spb-regels').hidden = false
    maakKnop.hidden = (samen && !spel.samen.host) || !!proefLevel
    const regels = !!bord.querySelector('.spb-regeltekst')
    if (regels) bord.querySelector('.spb-uitleg').textContent = ''
    if (wasBezig) { wasBezig = false; bord.hidden = true; speelt = true; if (!samen) { vorige = 0; raf = requestAnimationFrame(lus) } return }
    if (samen && regels) { bordStand = ''; samenBord(true); return }
    begin()
  }

  // ---- besturen ----
  const toets = (e, aan) => {
    if (e.target && e.target.closest && e.target.closest('input,textarea')) return
    const k = e.key
    if (['ArrowLeft', 'a', 'A'].includes(k)) { toetsen.links = aan; e.preventDefault() }
    else if (['ArrowRight', 'd', 'D'].includes(k)) { toetsen.rechts = aan; e.preventDefault() }
    else if (['ArrowUp', 'w', 'W', ' '].includes(k)) {
      if (aan && !speelt && !bord.hidden && k === ' ') { startKnop(); e.preventDefault(); return }
      if (aan && !toetsen.spring) toetsen.springTik = true   // ook een heel korte druk telt (los voor het volgende beeld)
      toetsen.spring = aan; if (k !== ' ') toetsen.omhoog = aan; e.preventDefault()   // pijltje omhoog / W bij een ladder = klimmen
    } else if (['ArrowDown', 's', 'S'].includes(k)) { toetsen.omlaag = aan; e.preventDefault()
    } else if (aan && (k === 'b' || k === 'B') && speelt) { wisselBouw(); e.preventDefault() }
    else if (aan && k === 'Enter' && !speelt && !bord.hidden) { startKnop(); e.preventDefault() }
  }
  const omlaag = e => toets(e, true), omhoog = e => toets(e, false)
  window.addEventListener('keydown', omlaag); window.addEventListener('keyup', omhoog)
  const opKnop = e => e.target && e.target.closest && e.target.closest('button, .spb-bord')
  const plek = e => { const r = doos.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  doos.addEventListener('pointerdown', e => {
    if (opKnop(e) || !speelt) return
    ontgrendel()
    const p = plek(e)
    try { doos.setPointerCapture(e.pointerId) } catch (x) {}
    vingers.neer(e.pointerId, p.x, p.y, { bouwen: spel.bouwen })
    if (spel.bouwen) wijs = p
    e.preventDefault()
  })
  doos.addEventListener('pointermove', e => {
    const p = plek(e)
    if (spel.bouwen && (e.pointerType === 'mouse' || e.buttons)) wijs = p
    if (!speelt) return
    vingers.beweeg(e.pointerId, p.x, p.y, { bouwen: spel.bouwen })
  })
  const los = e => { if (speelt) vingers.op(e.pointerId, { bouwen: spel.bouwen }); else vingers.weg(e.pointerId) }
  doos.addEventListener('pointerup', los)
  doos.addEventListener('pointercancel', e => vingers.weg(e.pointerId))
  doos.addEventListener('contextmenu', e => e.preventDefault())
  function wisselBouw() {
    if (!speelt) return
    S.wisselBouwen(spel); vingers.allesLos(); wijs = null; toetsen.links = toetsen.rechts = toetsen.spring = toetsen.omhoog = toetsen.omlaag = false
    tril(10); hud()
  }
  bouwKnop.addEventListener('click', e => { e.stopPropagation(); ontgrendel(); wisselBouw() })
  hulpKnop.addEventListener('click', e => { e.stopPropagation(); toonRegels() })
  bord.querySelector('.spb-start').onclick = e => { e.stopPropagation(); startKnop() }
  bord.querySelector('.spb-regels').onclick = e => { e.stopPropagation(); toonRegels() }
  maakKnop.onclick = e => { e.stopPropagation(); openMaker() }

  // ---- 🛠️ Bouw je eigen level (16 dec 2026, Marcel): levelmaker.js + leveleditor.js, met Sprongbots eigen plaatjes ----
  function openMaker() {
    if (maker || (samen && (!spel.samen.host || speelt))) return
    speelt = false; vingers.allesLos(); terugBouwen.zet(false)
    if (!samen) cancelAnimationFrame(raf)   // samen loopt de lus door (berichten, de vriend)
    bord.hidden = true; melding.style.opacity = '0'
    maker = openLevelMaker(doos, {
      sleutel: 'fibro_sprongbot_eigen', palet: EDITOR_PALET, T, tekenTegel: editorTegel, kies: eigenLevel && eigenLevel.id,
      kanGehaald: (kaart, stop) => uitTeSpelenLos(leesLevel(kaart), { max: 4e5, stop }), metCamera: true,
      speelTekst: samen ? '▶ ' + T('Samen dit level spelen') : '',
      // samen: ▶ = samen dit level spelen (de vriend krijgt het mee); wacht hij nog, dan staat het klaar voor Start
      opSpelen: level => { eigenLevel = level; const m = maker; maker = null; m.dicht(); if (samen && !spel.samen.anderKlaar) { bordStand = ''; samenBord(true) } else begin() },
      opDicht: () => {
        if (!maker) return
        maker = null; eigenLevel = null
        if (samen) { bordStand = ''; samenBord(true); return }   // terug naar de gewone levels
        spel = S.nieuwSpel(); teken(performance.now()); hud(); beginBord()
      },
    })
    doos.spbMaker = maker   // voor de browsertest (proef448)
  }
  // even weg (andere app, scherm uit): alles loslaten, zodat hij niet doorloopt
  const zichtbaar = () => { if (document.hidden) { vingers.allesLos(); toetsen.links = toetsen.rechts = toetsen.spring = toetsen.omhoog = toetsen.omlaag = false; vorige = 0 } }
  document.addEventListener('visibilitychange', zichtbaar)
  const ro = new ResizeObserver(() => { maat(); teken(performance.now()) }); ro.observe(canvas)
  // opruimen als het spel dichtgaat
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); cancelAnimationFrame(raf); ro.disconnect()
    window.removeEventListener('keydown', omlaag); window.removeEventListener('keyup', omhoog)
    document.removeEventListener('visibilitychange', zichtbaar)
    if (net) try { net.sluit() } catch (e) {}
  }, 1000)

  maat(); teken(performance.now()); hud()
  if (samen) {
    samenBord(true)
    verbind().catch(e => { console.warn('[sprongbot] verbinden', e); meld(T('Verbinden lukt niet'), '', 4000) })
    raf = requestAnimationFrame(lus)   // samen loopt de lus altijd (berichten, de vriend tekenen)
  } else if (proefLevel) { eigenLevel = { naam: String(proefLevel.naam || 'Level').slice(0, 30), kaart: proefLevel.kaart }; begin() }
  else beginBord()
  function beginBord() { toonBord('🤖 ' + T('Sprongbot'), T('Record {n}', { n: record() }), uitlegTekst(), '▶ ' + T('Start')) }
  if (muziek) window.__sprongbot = { muziek: muziek.staat, spel: () => spel, einde: () => { spel.levens = 0; spel.fase = 'over' } }   // voor de browsertest (proef527)
}
