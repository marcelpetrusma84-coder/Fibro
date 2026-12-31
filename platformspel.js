// platformspel.js (v1, 22 dec 2026, Marcel) - DE GEDEELDE BASIS van elk platformspel uit Stekky Studio.
//
// In gewone woorden: vroeger kreeg elk nieuw platformspel een eigen kopie van dit hele bestand. Een verbetering kwam dan
// alleen in nieuwe spellen terecht. Nu heeft een spel alleen nog zijn eigen dingen (naam, plaatjes, knoppen, soort en
// levels) en komt al het andere hiervandaan: verbeter je hier iets, dan zit het meteen in elk platformspel.
// PAS OP dus: wat je hier verandert, verandert alle platformspellen. Iets dat maar één spel nodig heeft, geef je mee als
// optie; een spel dat echt anders is (Sprongbot, Runner & Gunner) heeft een eigen -ui.js.
//
//   const spel = maakPlatformspel({ id, naam, icoon, basis: import.meta.url, regels, beeld, besturing, stijl, ... })
//   export const { start, speelLevelProef, kanGehaald, kanGehaaldLos, LEVELS, EDITOR_PALET } = spel
//     id          van het spel (voor de eigen levels op je toestel)      naam, icoon   op de balk en het startscherm
//     basis       import.meta.url van het spel: daar vandaan gelden de paden naar plaatjes en muziek
//     regels      van maakRegels (platformregels.js), met de levels van het spel
//     beeld       de plaatjes van de vakjes en de soorten decor (platformbeeld.js); een vakje zonder plaatje = de
//                 blauwdruk-plekhouder, een level zonder achtergrond = de blauwdruk. null = eenvoudige vormen
//     besturing   de knoppen op het scherm (platformknoppen.js). Rechtop staan ze onder het speelveld, liggend eroverheen; op
//                 een computer zonder aanraakscherm zie je ze niet (behalve bij ▶ Uitproberen) en doen X, C en V wat de
//                 knoppen doen. null = vegen en tikken
//     stijl       de soort spel (platformsoorten.js): { soort, snel, hoog, dubbel, doel, auto }. null = gewoon
//     vingers     'schuif' (schuiven = lopen, tik = springen) of 'helften' (zoals Runner & Gunner; platformvinger.js)
//     atlasBron, atlasPlekken   in plaats van beeld: één plaatje met alle tegels (platformatlas.js)
//     geluid      { gebeurtenis: () => ... } om geluidjes te vervangen      editorPalet   andere stenen in de bouwer
// Zit erin: pijltjes of A/D en spatie/W (en een controller via controller.js), ❓ spelregels, ↻ opnieuw, geluid en trillen,
// record en scorebord (solo.nieuweScore), 🛠️ Bouw je eigen level (levelmaker.js) en ▶ Uitproberen in Studio.
// Het ☰-menu (spelmenu.js) en spelrust.js komen vanzelf van spel.html.
import { maakSpelgevoel, platformGebeurtenis } from './spelgevoel.js?v=1'   // stof, schudden, pletten (31 dec 2026)
import { camera, SPELER, VIJAND, tegel } from './platformmotor.js?v=1'
import { maakVingers } from './platformvinger.js?v=1'
import { maakKnoppen, metKnoppen, KNOPPEN } from './platformknoppen.js?v=1'
import { wereldOpties, GEWOON } from './platformsoorten.js?v=1'
import { tekenBlauwdruk } from './platformblauwdruk.js?v=1'
import { maakAtlas } from './platformatlas.js?v=1'
import { leesLevel, uitTeSpelen, uitTeSpelenLos } from './platformmotor.js?v=1'
import { openLevelMaker } from './levelmaker.js?v=1'
import { PALET, PALET_EXTRA } from './leveleditor.js?v=1'
import { openProefVenster } from './proefvenster.js?v=1'
import { maakVerderBouwen } from './verderbouwen.js?v=1'
import { toon, ontgrendel } from './geluidmaker.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'
import { maakBeeld, maakAchtergronden, maakMuziek, tekenWereldExtra, tekenSter } from './platformbeeld.js?v=1'

// geluidjes per gebeurtenis (uit platformmotor.js en platformregels.js)
const GELUID = {
  spring: () => toon(420, 0.12, { naar: 760, type: 'square', luid: 0.035 }),
  dubbel: () => toon(620, 0.12, { naar: 1180, type: 'square', luid: 0.035 }),
  munt: () => { toon(988, 0.07, { type: 'square', luid: 0.04 }); toon(1319, 0.12, { type: 'square', luid: 0.04, wacht: 0.07 }) },
  stomp: () => toon(220, 0.12, { naar: 110, type: 'triangle', luid: 0.08 }),
  deur: () => { toon(660, 0.12, { type: 'triangle', luid: 0.06 }); toon(880, 0.18, { type: 'triangle', luid: 0.06, wacht: 0.11 }) },
  dood: () => { toon(440, 0.14, { naar: 220, type: 'sawtooth', luid: 0.05 }); toon(220, 0.3, { naar: 80, type: 'sawtooth', luid: 0.05, wacht: 0.14 }) },
  // 18 dec 2026: de nieuwe stenen
  veer: () => toon(260, 0.25, { naar: 900, type: 'triangle', luid: 0.07 }),
  ster: () => { for (let i = 0; i < 4; i++) toon(784 + i * 196, 0.08, { type: 'square', luid: 0.035, wacht: i * 0.06 }) },
  hart: () => { toon(523, 0.1, { type: 'triangle', luid: 0.06 }); toon(784, 0.18, { type: 'triangle', luid: 0.06, wacht: 0.09 }) },
  checkpoint: () => { toon(587, 0.1, { type: 'triangle', luid: 0.06 }); toon(880, 0.16, { type: 'triangle', luid: 0.06, wacht: 0.1 }) },
  dash: () => toon(300, 0.14, { naar: 900, type: 'sawtooth', luid: 0.035 }),
  slag: () => toon(700, 0.08, { naar: 250, type: 'triangle', luid: 0.06 }),
  schot: () => toon(900, 0.09, { naar: 300, type: 'square', luid: 0.03 }),
  raak: () => toon(220, 0.12, { naar: 110, type: 'triangle', luid: 0.08 }),
  glij: () => toon(240, 0.22, { naar: 120, type: 'sawtooth', luid: 0.03 }),
  pak: () => toon(330, 0.09, { naar: 520, type: 'triangle', luid: 0.06 }),
  gooi: () => toon(520, 0.14, { naar: 200, type: 'triangle', luid: 0.06 }),
  open: () => { for (let i = 0; i < 3; i++) toon(523 + i * 131, 0.12, { type: 'triangle', luid: 0.06, wacht: i * 0.09 }) },
  valt: () => toon(300, 0.25, { naar: 120, type: 'triangle', luid: 0.05 }),
}

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Tik om te beginnen': 'Tap to start', 'Pak de munten en ga door de deur!': 'Grab the coins and go through the door!',
  'Record {n}': 'Record {n}', 'Score {n}': 'Score {n}', 'Game over': 'Game over', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  '↻ Opnieuw spelen': '↻ Play again', 'Spelregels': 'Rules', 'Terug': 'Back',
  'Schuif met je vinger naar links of rechts om te lopen. Tik om te springen, tik twee keer voor een dubbele sprong. Op de computer: pijltjes en spatie. Munt = 10 punten, deur = 50. Pas op voor stekels en putten: je hebt 3 levens.':
    'Slide your finger left or right to walk. Tap to jump, tap twice for a double jump. On a computer: arrow keys and space. Coin = 10 points, door = 50. Watch out for spikes and pits: you have 3 lives.',
  'Links': 'Left', 'Rechts': 'Right', 'Omhoog': 'Up', 'Omlaag': 'Down', 'Springen': 'Jump', 'Rennen': 'Run', 'Dash': 'Dash', 'Slaan': 'Attack', 'Schieten': 'Shoot', 'Omlaag door een plank': 'Drop through a plank',
  'nog een keer in de lucht = dubbele sprong': 'once more in the air = double jump', 'vasthouden = sneller': 'hold = faster', 'een korte stoot vooruit': 'a short burst forward',
  'verslaat een vijand vlak voor je': 'beats an enemy right in front of you', 'verslaat een vijand verderop': 'beats an enemy further away', 'als je op een plank staat': 'when you stand on a plank',
  'Glijden': 'Slide', 'Pakken en gooien': 'Grab and throw', 'een sliding, vijanden gaan omver': 'a slide that knocks enemies over', 'pak een vijand, druk nog eens = gooien': 'grab an enemy, press again = throw',
  'Je loopt vanzelf en keert om bij een muur.': 'You walk by yourself and turn around at a wall.', 'De knoppen:': 'The buttons:',
  'De deur gaat pas open als je alle munten hebt.': 'The door only opens once you have all the coins.', 'De deur gaat pas open als je alle vijanden hebt verslagen.': 'The door only opens once you have beaten all the enemies.',
  'Loop met de knoppen links. De knoppen rechts:': 'Walk with the controls on the left. The buttons on the right:', 'toets {t}': '{t} key', 'spatie': 'space',
  'Op de computer: pijltjes om te lopen. Munt = 10 punten, deur = 50. Pas op voor stekels en putten: je hebt 3 levens.': 'On a computer: arrow keys to walk. Coin = 10 points, door = 50. Watch out for spikes and pits: you have 3 lives.',
  'Ladder: omhoog en omlaag. Trampoline: spring erop. Ster: even sneller en hoger. Hartje: een extra leven. Vlag: hier begin je na een val.': 'Ladder: up and down. Trampoline: jump on it. Star: faster and higher for a while. Heart: an extra life. Flag: you restart here after a fall.',
  'Ladder: houd je vinger vast en schuif omhoog of omlaag (pijltjes omhoog/omlaag). Trampoline: spring erop. Ster: even sneller en hoger. Hartje: een extra leven. Vlag: hier begin je na een val.':
    'Ladder: hold your finger and slide up or down (arrow keys up/down). Trampoline: jump on it. Star: faster and higher for a while. Heart: an extra life. Flag: you restart here after a fall.',
})

const ATLAS = { muur: [0, 0, 1, 1], plank: [1, 0, 1, 1], stekels: [2, 0, 1, 1], munt: [3, 0, 1, 1], deur: [4, 0, 1, 2], speler: [5, 0, 1, 1], vijand: [6, 0, 1, 1] }

export function maakPlatformspel({ id, naam, icoon = '🕹️', basis, regels: S, beeld: spelBeeld = null, besturing: spelBesturing = null, stijl: spelStijl = null,
  vingers: vingers0 = 'schuif', atlasBron = null, atlasPlekken = ATLAS, geluid = {}, editorPalet = [...PALET, ...PALET_EXTRA] }) {
  const geluiden = { ...GELUID, ...geluid }
  // een pad uit het beeld of uit de levels: vanaf het bestand van het spel (een data- of blob-url blijft zoals hij is)
  const pad = u => (!u ? null : /^(data|blob):/.test(u) ? u : new URL(u, basis).href)
  const beeldMet = b => b ? { plaatjes: Object.fromEntries(Object.entries(b.plaatjes || {}).map(([k, u]) => [k, pad(u)])), decor: (b.decor || []).map(d => ({ ...d, bron: pad(d.bron) })),
    beweging: b.beweging ? Object.fromEntries(Object.entries(b.beweging).map(([r, l]) => [r, l.map(pad)])) : null } : null
  // ▶ Uitproberen in Studio met dit échte spel (proefvenster.js). Uit Studio komen beeld, besturing en stijl mee.
  function speelLevelProef(houder, level, { opDicht = null, beeld = null, besturing = null, stijl = null } = {}) {
    return openProefVenster(houder, { opDicht, start: vak => start({ inhoud: vak, proefLevel: level, beeld, besturing, stijl }) })
  }
  // voor de leveleditor in Studio: kan je bij de deur met de snelheid, de sprong en de knoppen van dit spel?
  const zoekOpties = () => wereldOpties(spelStijl, spelBesturing).zoek
  const kanGehaald = (kaart, max = 6e5) => uitTeSpelen(leesLevel(kaart), { max, ...zoekOpties() })
  const kanGehaaldLos = (kaart, max = 6e5, stop = null) => uitTeSpelenLos(leesLevel(kaart), { max, stop, ...zoekOpties() })

  function start({ solo, inhoud: eigenVak = null, proefLevel = null, beeld: eigenBeeld = null, besturing: eigenBesturing = null, stijl: eigenStijl = null } = {}) {
    const inhoud = eigenVak || document.getElementById('spelInhoud')
    const titel = eigenVak ? null : document.getElementById('spelTitelBar')
    if (titel) titel.textContent = icoon + ' ' + T(naam)
    const record = () => (solo && typeof solo.record === 'function' ? solo.record() : 0)

    inhoud.innerHTML = '<div class="sjp" style="position:absolute;inset:0;background:#1a0a2e;touch-action:none;user-select:none;-webkit-user-select:none">'
      + '<canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>'
      + '<div class="sjp-hud" style="position:absolute;top:56px;left:12px;right:12px;display:flex;justify-content:space-between;color:#fff;font-weight:900;font-size:20px;text-shadow:0 2px 6px #000;pointer-events:none"><span class="sjp-score"></span><span class="sjp-levens"></span></div>'
      + '<button type="button" class="sjp-hulp" style="position:absolute;left:12px;bottom:16px;width:52px;height:52px;border:0;border-radius:50%;background:#8b3fd1;color:#fff;font-size:24px">❓</button>'
      + '<div class="sjp-bord" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;text-align:center;padding:20px;background:rgba(26,10,46,.78)">'
      + '<div class="sjp-titel" style="font-size:28px;font-weight:900"></div><div class="sjp-sub" style="opacity:.9;max-width:420px;line-height:1.4"></div>'
      + '<button type="button" class="sjp-maak" style="padding:10px 18px;border:1px solid #c084fc;border-radius:14px;background:transparent;color:#fff;font:inherit;font-weight:700"></button>'
      + '<button type="button" class="sjp-start" style="margin-top:8px;padding:14px 24px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:17px"></button></div></div>'
    const doos = inhoud.querySelector('.sjp'), canvas = doos.querySelector('canvas'), ctx = canvas.getContext('2d')
    const bord = doos.querySelector('.sjp-bord'), hulpKnop = doos.querySelector('.sjp-hulp'), maakKnop = doos.querySelector('.sjp-maak')
    const atlas = atlasBron ? maakAtlas({ bron: pad(atlasBron), plekken: atlasPlekken, vak: 128 }) : null
    const beeldBron = eigenBeeld || beeldMet(spelBeeld)
    const beeld = beeldBron ? maakBeeld(beeldBron) : null, achtergronden = maakAchtergronden(), muziek = maakMuziek()
    // het level dat je nu speelt, met achtergrond, muziek en decor (een eigen level uit 🛠️ heeft die niet)
    const levelInfo = () => proefLevel || (spel.eigen ? null : S.LEVELS[spel.levelNr % S.LEVELS.length]) || null

    const stijl = { ...GEWOON, ...(eigenStijl || spelStijl || {}) }, { wereld, zoek: zoekMet } = wereldOpties(stijl, eigenBesturing || spelBesturing)
    let spel = S.nieuwSpel({ wereld }), speelt = false, vorige = 0, raf = 0, tegelPx = 32
    const vingers = maakVingers({ soort: vingers0, breed: () => canvas.getBoundingClientRect().width })
    const toetsen = { links: false, rechts: false, spring: false, omhoog: false, omlaag: false }
    // de knoppen op het scherm (22 dec 2026); de acties naast springen zitten op de computer onder X, C en V
    const besturing = eigenBesturing || spelBesturing, heeftKnoppen = metKnoppen(besturing)
    const aanraak = navigator.maxTouchPoints > 0 || (window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches)
    const knoppen = heeftKnoppen && (aanraak || eigenBesturing) ? maakKnoppen(doos, besturing, { T }) : null
    const extra = heeftKnoppen ? besturing.knoppen.map(k => k.actie).filter(a => a !== 'spring') : []
    const TOETS = ['x', 'c', 'v'], actieBij = key => { const k = String(key).toLowerCase(); return extra[k === 'q' ? 1 : TOETS.indexOf(k)] }   // Q: de tweede knop van een controller
    if (knoppen) { hulpKnop.style.cssText += ';width:40px;height:40px;font-size:18px;opacity:.7'; hulpKnop.style.bottom = 'auto'; hulpKnop.style.top = '92px'; doos.insertBefore(knoppen.el, bord) }
    let liggend = false
    function plaatsKnoppen() {   // rechtop: het speelveld stopt boven de knoppen; liggend: eroverheen
      if (!knoppen) return
      const r = doos.getBoundingClientRect(), onder = r.height > r.width ? 'calc(100% - ' + knoppen.hoogte + 'px - env(safe-area-inset-bottom))' : '100%'
      if (canvas.style.height !== onder) canvas.style.height = onder
      knoppen.el.style.visibility = speelt ? '' : 'hidden'
      liggend = r.width >= r.height
      knoppen.el.style.opacity = liggend ? '.85' : ''
      hulpKnop.style.top = liggend ? '56px' : '92px'; hulpKnop.style.left = liggend ? 'calc(50% - 20px)' : '12px'
    }
    const actieTik = new Set()
    const fx = maakSpelgevoel(); doos.sjpGevoel = fx   // spelgevoel.js (ook voor de browsertest)
    let springTik = false   // een korte druk op spatie (tussen twee beelden in) telt ook
    let rooster = null   // waar tegel (0,0) ligt en hoe groot een tegel is
    doos.sjpRooster = () => rooster
    doos.sjpStand = () => spel   // voor de browsertest

    function maat() {
      plaatsKnoppen()
      const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.max(1, Math.round(r.width * d)); canvas.height = Math.max(1, Math.round(r.height * d))
      tegelPx = Math.max(22, Math.min(r.width / 9, r.height / 11)) * d
    }
    // eerst het plaatje proberen, anders een eenvoudige vorm
    const plaatje = (naam, x, y, b, h, spiegel) => !!((beeld && beeld.teken(ctx, naam, x, y, b, h, spiegel)) || (atlas && atlas.teken(ctx, naam, x, y, b, h, spiegel)))
    function teken() {
      const b = canvas.width, h = canvas.height, w = spel.w, lv = w.lv, P = tegelPx
      ctx.fillStyle = '#1a0a2e'; ctx.fillRect(0, 0, b, h)
      const cam = camera(w, b / P, h / P, { onder: 0.6 })
      if (knoppen && liggend) {   // aan het begin en het eind schuift het level verder door, zodat je niet onder de knoppen staat
        const rand = 185 * (b / Math.max(1, canvas.clientWidth)) / P, ruim = b / P
        if (ruim < lv.b + rand * 2) cam.x = Math.max(-rand, Math.min(lv.b - ruim + rand, w.speler.x - ruim / 2))
      }
      const sx = x => (x - cam.x) * P, sy = y => (y - cam.y) * P, schok = fx.schok(), rek = fx.maat()
      rooster = { x: sx(0), y: sy(0), P }
      const info = levelInfo()
      const ag = info && info.achtergrond ? achtergronden.van(pad(info.achtergrond)) : null
      if (ag) ag.teken(ctx, b, h, cam.x * P * 0.35, { donker: null })   // de achtergrond schuift langzamer mee (diepte)
      else if (beeld) tekenBlauwdruk(ctx, Math.floor(sx(0)), Math.floor(sy(0)), P, [0, 0, b, h])   // kaal spel zonder achtergrond: de blauwdruk, één vakje = één tegel (22 dec 2026)
      ctx.save(); ctx.translate(schok.x * P, schok.y * P)   // de wereld schudt, de achtergrond niet
      if (beeld && info && info.decor) beeld.tekenDecor(ctx, info.decor, { sx, sy, P, voor: false })   // decor achter de speler
      for (let ty = Math.floor(cam.y); ty < cam.y + h / P + 1; ty++) for (let tx = Math.floor(cam.x); tx < cam.x + b / P + 1; tx++) {
        const c = tegel(lv, tx, ty), x = Math.floor(sx(tx)), y = Math.floor(sy(ty)), p = Math.ceil(P)
        if (c === '#' || c === 'B') { if (!plaatje('muur', x, y, p, p)) { ctx.fillStyle = '#6a2bab'; ctx.fillRect(x, y, p, p); ctx.fillStyle = '#8b3fd1'; ctx.fillRect(x, y, p, p * 0.18) } }
        else if (c === '-') { if (!plaatje('plank', x, y, p, p)) { ctx.fillStyle = '#c084fc'; ctx.fillRect(x, y, p, p * 0.22) } }
        else if (c === '^') { if (!plaatje('stekels', x, y, p, p)) { ctx.fillStyle = '#ff5c7a'; ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(x + i * p / 3, y + p); ctx.lineTo(x + (i + 0.5) * p / 3, y + p * 0.4); ctx.lineTo(x + (i + 1) * p / 3, y + p) } ctx.fill() } }
      }
      // 18 dec 2026: de nieuwe stenen (platformbeeld.js): wegvallend, ladder, trampoline, bewegend, checkpoint, ster, hartje
      tekenWereldExtra(ctx, w, { sx, sy, P, plaatje, x0: Math.floor(cam.x), x1: Math.ceil(cam.x + b / P), y0: Math.floor(cam.y), y1: Math.ceil(cam.y + h / P) })
      if (lv.deur && !plaatje('deur', sx(lv.deur.x - 0.5), sy(lv.deur.y - 2), P, P * 2)) { ctx.fillStyle = '#fde68a'; ctx.fillRect(sx(lv.deur.x - 0.4), sy(lv.deur.y - 1.8), P * 0.8, P * 1.8) }
      if (lv.deur && !w.open) {   // de deur is nog op slot
        ctx.fillStyle = 'rgba(15,5,30,.6)'; ctx.fillRect(sx(lv.deur.x - 0.5), sy(lv.deur.y - 2), P, P * 2)
        ctx.font = Math.round(P * 0.7) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('🔒', sx(lv.deur.x), sy(lv.deur.y - 0.9)); ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'
      }
      for (const m of w.munten) if (!m.weg && !plaatje('munt', sx(m.x - 0.4), sy(m.y - 0.4), P * 0.8, P * 0.8)) {
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(sx(m.x), sy(m.y), P * 0.28, 0, 7); ctx.fill()
      }
      for (const v of w.vijanden) if (!v.dood) {
        const x = sx(v.x - VIJAND.b / 2), y = sy(v.y - VIJAND.h)
        if (!plaatje('vijand', x, y, VIJAND.b * P, VIJAND.h * P, v.vx > 0)) { ctx.fillStyle = '#ff5c7a'; ctx.beginPath(); ctx.roundRect(x, y, VIJAND.b * P, VIJAND.h * P, P * 0.2); ctx.fill() }
      }
      const s = w.speler, ph = SPELER.h * (s.glij > 0 ? 0.62 : 1), x = sx(s.x - SPELER.b / 2), y = sy(s.y - ph)   // glijden = laag
      // dash (strepen), slaan (een boog) en kogels
      if (s.dash > 0) { ctx.fillStyle = 'rgba(232,121,249,.55)'; for (let i = 0; i < 3; i++) ctx.fillRect(sx(s.x - s.kijk * (0.5 + i * 0.15)) - (s.kijk > 0 ? P * 0.9 : 0), y + P * (0.18 + i * 0.24), P * 0.9, P * 0.07) }
      if (s.slag > 0) { ctx.strokeStyle = '#f5d0fe'; ctx.lineWidth = P * 0.12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(sx(s.x + s.kijk * 0.35), y + P * 0.43, P * 0.75, s.kijk > 0 ? -1 : Math.PI - 1, s.kijk > 0 ? 1 : Math.PI + 1); ctx.stroke() }
      for (const k of w.kogels) { ctx.fillStyle = '#e879f9'; ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), P * 0.14, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), P * 0.06, 0, 7); ctx.fill() }
      tekenSter(ctx, w, sx, sy, P, SPELER.h)   // superster
      ctx.save(); ctx.translate(sx(s.x), sy(s.y)); ctx.scale(rek.x, rek.y); ctx.translate(-sx(s.x), -sy(s.y))   // pletten en uitrekken vanaf de voeten
      if (!(beeld && beeld.tekenSpeler(ctx, x, y, SPELER.b * P, ph * P, s, s.kijk < 0)) && !plaatje('speler', x, y, SPELER.b * P, ph * P, s.kijk < 0)) {
        ctx.fillStyle = '#5eead4'; ctx.beginPath(); ctx.roundRect(x, y, SPELER.b * P, ph * P, P * 0.18); ctx.fill()
        ctx.fillStyle = '#1a0a2e'; ctx.fillRect(sx(s.x + s.kijk * 0.12) - P * 0.06, y + P * 0.22, P * 0.12, P * 0.16)
      }
      ctx.restore()
      fx.teken(ctx, { sx, sy, P })
      if (beeld && info && info.decor) beeld.tekenDecor(ctx, info.decor, { sx, sy, P, voor: true })   // decor vóór de speler
      ctx.restore()
      doos.querySelector('.sjp-score').textContent = T('Score {n}', { n: S.punten(spel) }) + (w.open ? '' : ' · ' + (w.doel === 'munten' ? '🪙 ' + w.munten.filter(m => !m.weg).length : '👾 ' + w.vijanden.filter(v => !v.dood).length))
      doos.querySelector('.sjp-levens').textContent = '❤️'.repeat(Math.max(0, spel.levens))
    }

    function lus(nu) {
      if (!doos.isConnected) return
      const dt = vorige ? Math.min(0.05, (nu - vorige) / 1000) : 0
      vorige = nu
      fx.stap(dt)
      if (fx.stil()) { teken(); raf = requestAnimationFrame(lus); return }   // een rake klap: heel even stil (een tik blijft bewaard)
      const v = vingers.invoer()
      const invoer = { links: toetsen.links || v.links, rechts: toetsen.rechts || v.rechts, spring: toetsen.spring || springTik || v.spring, omhoog: toetsen.omhoog || v.omhoog, omlaag: toetsen.omlaag || v.omlaag }
      if (heeftKnoppen) {
        const k = knoppen ? knoppen.invoer() : {}
        for (const n of ['links', 'rechts', 'spring', 'omhoog', 'omlaag']) invoer[n] = invoer[n] || !!k[n]
        for (const a of extra) { invoer[a] = !!k[a] || !!toetsen[a] || actieTik.has(a) }
        invoer.zak = invoer.zak || invoer.omlaag   // omlaag op een plank = erdoor zakken
        actieTik.clear()
      }
      springTik = false
      const s0 = spel.w.speler, voor = { x: s0.x, y: s0.y, vy: s0.vy }
      S.stap(spel, dt, invoer)
      if (spel.gebeurt.includes('begin')) speelMuziek()   // een nieuw level: misschien andere muziek
      for (const g of spel.gebeurt) {
        if (geluiden[g]) geluiden[g]()
        platformGebeurtenis(fx, g, spel.w, voor)
        if (g === 'munt') tril(8); else if (g === 'stomp' || g === 'veer' || g === 'raak') tril(15); else if (g === 'ster' || g === 'hart' || g === 'checkpoint') tril(20); else if (g === 'dood' || g === 'over') tril([40, 60, 40])
      }
      teken()
      if (spel.fase === 'over') return gameOver()
      raf = requestAnimationFrame(lus)
    }
    const terugBouwen = maakVerderBouwen(doos, () => openMaker())   // tijdens je eigen level: 🛠️ naast ☰ en in het menu (22 dec 2026)
    let eigenLevel = null, maker = null   // een eigen level (🛠️) of het level uit Studio (proefLevel)
    function begin() {
      if (speelt) return
      ontgrendel()
      spel = eigenLevel ? S.nieuwSpel({ eigen: eigenLevel, wereld }) : S.nieuwSpel({ wereld }); speelt = true; vorige = 0; fx.leeg()
      bord.style.display = 'none'; vingers.allesLos()
      terugBouwen.zet(!!eigenLevel && !proefLevel)
      if (knoppen) { knoppen.allesLos(); plaatsKnoppen() }
      speelMuziek()
      raf = requestAnimationFrame(lus)
    }
    function speelMuziek() { const info = levelInfo(); muziek.speel(info && info.muziek ? pad(info.muziek) : null) }
    doos.sjpMuziek = () => muziek.speelt; doos.sjpInfo = () => levelInfo(); doos.sjpBeeld = () => beeld   // voor de browsertest
    function gameOver() {
      speelt = false
      muziek.stop()
      const dit = spel; fx.nagloei(dt => { if (speelt || maker || spel !== dit || !doos.isConnected) return false; fx.stap(dt); teken() })
      const score = S.punten(spel)
      if (spel.eigen) {   // een eigen level telt niet voor het scorebord
        toonBord(spel.gewonnen ? '🎉 ' + T('Gehaald!') : T('Game over'), '🛠️ ' + spel.eigen.naam + ' · ' + T('Score {n}', { n: score }), '↻ ' + T('Nog een keer'))
        return
      }
      const nieuw = solo && typeof solo.nieuweScore === 'function' ? solo.nieuweScore(score) : false   // ook naar het scorebord (top 10)
      toonBord(nieuw ? T('🏆 Nieuw record: {n}!', { n: score }) : T('Game over'), T('Score {n}', { n: score }) + ' · ' + T('Record {n}', { n: record() }), T('↻ Opnieuw spelen'))
    }
    function toonBord(t, sub, knop) {
      doos.querySelector('.sjp-titel').textContent = t
      doos.querySelector('.sjp-sub').textContent = sub
      doos.querySelector('.sjp-start').textContent = knop
      maakKnop.hidden = !!proefLevel || regelsOpen
      maakKnop.textContent = '🛠️ ' + (eigenLevel ? T('Verder bouwen') : T('Bouw je eigen level'))
      bord.style.display = 'flex'; terugBouwen.zet(false)   // op het bord staat de knop zelf
      if (knoppen) { knoppen.allesLos(); plaatsKnoppen() }
    }
    function openMaker() {
      if (maker || proefLevel) return
      speelt = false; cancelAnimationFrame(raf); vingers.allesLos(); bord.style.display = 'none'; muziek.stop(); terugBouwen.zet(false)
      maker = openLevelMaker(doos, {
        sleutel: 'fibro_' + id + '_eigen', palet: editorPalet, T, kies: eigenLevel && eigenLevel.id,
        kanGehaald: (kaart, stop) => uitTeSpelenLos(leesLevel(kaart), { max: 4e5, stop, ...zoekMet }),
        opSpelen: level => { eigenLevel = level; const m = maker; maker = null; m.dicht(); begin() },
        opDicht: () => { if (!maker) return; maker = null; eigenLevel = null; spel = S.nieuwSpel({ wereld }); teken(); toonBord(T(naam), T('Pak de munten en ga door de deur!') + ' · ' + T('Record {n}', { n: record() }), T('Tik om te beginnen')) },
      })
      doos.sjpMaker = maker   // voor de browsertest
    }
    let regelsOpen = false
    function toonRegels() {
      if (speelt) { speelt = false; cancelAnimationFrame(raf); vingers.allesLos(); muziek.stop() }
      regelsOpen = true
      if (heeftKnoppen) {
        const soort = a => KNOPPEN.find(k => k.id === a)
        const lijst = ['spring', ...extra].map(a => T(soort(a).naam) + ' (' + T(soort(a).uitleg) + '; ' + T('toets {t}', { t: a === 'spring' ? T('spatie') : TOETS[extra.indexOf(a)].toUpperCase() }) + ')')
        toonBord('❓ ' + T('Spelregels'), (stijl.auto ? T('Je loopt vanzelf en keert om bij een muur.') + ' ' + T('De knoppen:') : T('Loop met de knoppen links. De knoppen rechts:')) + ' ' + lijst.join(', ') + '. '
          + (stijl.doel === 'munten' ? T('De deur gaat pas open als je alle munten hebt.') + ' ' : stijl.doel === 'vijanden' ? T('De deur gaat pas open als je alle vijanden hebt verslagen.') + ' ' : '') + T('Op de computer: pijltjes om te lopen. Munt = 10 punten, deur = 50. Pas op voor stekels en putten: je hebt 3 levens.')
          + ' ' + T('Ladder: omhoog en omlaag. Trampoline: spring erop. Ster: even sneller en hoger. Hartje: een extra leven. Vlag: hier begin je na een val.'), T('Terug'))
        return
      }
      toonBord('❓ ' + T('Spelregels'), T('Schuif met je vinger naar links of rechts om te lopen. Tik om te springen, tik twee keer voor een dubbele sprong. Op de computer: pijltjes en spatie. Munt = 10 punten, deur = 50. Pas op voor stekels en putten: je hebt 3 levens.')
        + ' ' + T('Ladder: houd je vinger vast en schuif omhoog of omlaag (pijltjes omhoog/omlaag). Trampoline: spring erop. Ster: even sneller en hoger. Hartje: een extra leven. Vlag: hier begin je na een val.'), T('Terug'))
    }

    // toetsen (een controller wordt via controller.js vanzelf toetsen)
    const toets = (e, aan) => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) { toetsen.links = aan; e.preventDefault() }
      else if (['ArrowRight', 'd', 'D'].includes(e.key)) { toetsen.rechts = aan; e.preventDefault() }
      else if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) {
        toetsen.spring = aan; if (e.key !== ' ') toetsen.omhoog = aan   // pijltje omhoog / W bij een ladder = klimmen (18 dec 2026)
        if (aan && !e.repeat) springTik = true; e.preventDefault(); if (aan && !speelt && !e.repeat) startKnop()
      }
      else if (['ArrowDown', 's', 'S'].includes(e.key)) { toetsen.omlaag = aan; e.preventDefault() }
      else if (actieBij(e.key) && !e.ctrlKey && !e.metaKey) { const a = actieBij(e.key); toetsen[a] = aan; if (aan && !e.repeat) actieTik.add(a); e.preventDefault() }
    }
    const omlaag = e => toets(e, true), omhoog = e => toets(e, false)
    window.addEventListener('keydown', omlaag); window.addEventListener('keyup', omhoog)
    // vingers: alleen op het speelveld, niet op de knoppen
    const plek = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    doos.addEventListener('pointerdown', e => { if (!speelt || knoppen || e.target !== canvas) return; const p = plek(e); vingers.neer(e.pointerId, p.x, p.y); try { doos.setPointerCapture(e.pointerId) } catch {} })
    doos.addEventListener('pointermove', e => { if (!speelt) return; const p = plek(e); vingers.beweeg(e.pointerId, p.x, p.y) })
    doos.addEventListener('pointerup', e => vingers.op(e.pointerId))
    doos.addEventListener('pointercancel', e => vingers.weg(e.pointerId))
    function startKnop() { if (regelsOpen) { regelsOpen = false; toonBord(T(naam), T('Pak de munten en ga door de deur!') + ' · ' + T('Record {n}', { n: record() }), T('Tik om te beginnen')) } else begin() }
    doos.querySelector('.sjp-start').onclick = e => { e.stopPropagation(); startKnop() }
    maakKnop.onclick = e => { e.stopPropagation(); openMaker() }
    hulpKnop.onclick = e => { e.stopPropagation(); toonRegels() }
    const ro = new ResizeObserver(() => { maat(); teken() }); ro.observe(canvas); ro.observe(doos)
    const weg = setInterval(() => {   // opruimen als het spel dichtgaat
      if (doos.isConnected) return
      clearInterval(weg); cancelAnimationFrame(raf); ro.disconnect(); muziek.stop()
      window.removeEventListener('keydown', omlaag); window.removeEventListener('keyup', omhoog)
    }, 1000)

    maat(); teken()
    if (proefLevel) { eigenLevel = { naam: [].concat(proefLevel.naam || 'Level')[0], kaart: proefLevel.kaart }; begin(); return }
    toonBord(T(naam), T('Pak de munten en ga door de deur!') + ' · ' + T('Record {n}', { n: record() }), T('Tik om te beginnen'))
  }

  return { start, speelLevelProef, kanGehaald, kanGehaaldLos, LEVELS: S.LEVELS, EDITOR_PALET: editorPalet }
}
