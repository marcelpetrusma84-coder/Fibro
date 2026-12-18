// sjabloon-platform-ui.js - SJABLOON voor een platformspel (v1, 15 dec 2026), zoals Sprongbot. Hoort bij
// sjabloon-platform.js (de regels). Stekky Studio kopieert dit naar <id>-ui.js voor een arcadespel met "platform": true.
// Uitleg en keuzes: BLAUWDRUK-PLATFORM.md.
//
// In gewone woorden: "Springer" met alles wat een platformspel in Stekky nodig heeft, gebouwd uit de bouwstenen:
//   - platformmotor.js: lopen, springen, botsen en de camera;
//   - platformvinger.js: schuif met je vinger = lopen, tik = springen (2× tik = dubbele sprong);
//     wil je het besturen van Runner & Gunner (links vasthouden = springen, rechts = actie), zet SOORT op 'helften';
//   - platformatlas.js: tegels en poppetjes uit één plaatje (ATLAS_BRON); zolang dat er niet is, tekent het sjabloon
//     zelf eenvoudige vormen (ook als je nog geen plaatje hebt);
//   - pijltjes of A/D en spatie/W (en een controller via controller.js);
//   - ❓ spelregels, ↻ opnieuw, geluid (geluidmaker.js) en trillen, record en scorebord (solo.nieuweScore).
//   Het ☰-menu (spelmenu.js) en spelrust.js (niet wegvegen, geen tekst kiezen) komen vanzelf van spel.html.
//   - 18 dec 2026 (Marcel): het KALE platformspel uit Stekky Studio (platformpakket.js, platformbeeld.js): BEELD = de
//     plaatjes van de vakjes en de soorten decor; per level (in <id>-levels.js) een achtergrond, muziek en decor (achter
//     of vóór de speler). Een vakje zonder plaatje = de blauwdruk-plekhouder (platformplekhouder.js; de speler loopt,
//     rent, springt en klimt), zolang die laadt de eenvoudige vorm. Zonder BEELD: zoals altijd.
import * as S from './sjabloon-platform.js?v=1'
import { camera, SPELER, VIJAND, tegel } from './platformmotor.js?v=1'
import { maakVingers } from './platformvinger.js?v=1'
import { maakAtlas } from './platformatlas.js?v=1'
import { leesLevel, uitTeSpelen, uitTeSpelenLos } from './platformmotor.js?v=1'
import { openLevelMaker } from './levelmaker.js?v=1'
import { PALET, PALET_EXTRA, tekenNieuweSteen } from './leveleditor.js?v=1'
import { openProefVenster } from './proefvenster.js?v=1'
import { toon, ontgrendel } from './geluidmaker.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'
import { maakBeeld, maakAchtergronden, maakMuziek } from './platformbeeld.js?v=1'

const SPEL_ID = 'sjabloonplatform'   // STUDIO-ID: de installer zet hier het id van het spel (voor de eigen levels op je toestel)
const SOORT = 'schuif'                 // of 'helften'
const ATLAS_BRON = null                // bijvoorbeeld './assets/<id>/tegels.webp?v=1' (zie BLAUWDRUK-PLATFORM.md)
// STUDIO-BEELD: tests/tools/studio-platform-installeer.mjs zet hier { plaatjes: { speler: 'assets/<id>/speler.webp', ... },
// beweging?: { lopen: ['assets/<id>/beweging-lopen-1.webp', ...], rennen, springen, klimmen },
// decor: [{ id, naam, voor, maat, bron }] } neer (paden vanaf dit bestand). null = alleen de eenvoudige vormen.
const BEELD = null
const ATLAS = { muur: [0, 0, 1, 1], plank: [1, 0, 1, 1], stekels: [2, 0, 1, 1], munt: [3, 0, 1, 1], deur: [4, 0, 1, 2], speler: [5, 0, 1, 1], vijand: [6, 0, 1, 1] }

// geluidjes per gebeurtenis (uit platformmotor.js en sjabloon-platform.js)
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
  valt: () => toon(300, 0.25, { naar: 120, type: 'triangle', luid: 0.05 }),
}

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Springer': 'Jumper', 'Tik om te beginnen': 'Tap to start', 'Pak de munten en ga door de deur!': 'Grab the coins and go through the door!',
  'Record {n}': 'Record {n}', 'Score {n}': 'Score {n}', 'Game over': 'Game over', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  '↻ Opnieuw spelen': '↻ Play again', 'Spelregels': 'Rules', 'Terug': 'Back',
  'Schuif met je vinger naar links of rechts om te lopen. Tik om te springen, tik twee keer voor een dubbele sprong. Op de computer: pijltjes en spatie. Munt = 10 punten, deur = 50. Pas op voor stekels en putten: je hebt 3 levens.':
    'Slide your finger left or right to walk. Tap to jump, tap twice for a double jump. On a computer: arrow keys and space. Coin = 10 points, door = 50. Watch out for spikes and pits: you have 3 lives.',
  'Ladder: houd je vinger vast en schuif omhoog of omlaag (pijltjes omhoog/omlaag). Trampoline: spring erop. Ster: even sneller en hoger. Hartje: een extra leven. Vlag: hier begin je na een val.':
    'Ladder: hold your finger and slide up or down (arrow keys up/down). Trampoline: jump on it. Star: faster and higher for a while. Heart: an extra life. Flag: you restart here after a fall.',
})

// 🛠️ Bouw je eigen level (levelmaker.js) en ▶ Uitproberen in Stekky Studio met dit échte spel (proefvenster.js), 17 dec 2026.
// Wil je andere stenen in de bouwer? Zet ze in EDITOR_PALET (alles wat de platformmotor kent: PALET uit leveleditor.js).
// 18 dec 2026 (Marcel): met de nieuwe stenen (PALET_EXTRA): bewegende en wegvallende platforms, ladders, trampolines,
// superster, extra leven en checkpoints.
export const EDITOR_PALET = [...PALET, ...PALET_EXTRA]
export const LEVELS = S.LEVELS   // voor de 🧱 Leveleditor in Studio (levelspellen.js)
// beeld (18 dec 2026): de plaatjes en het decor uit de Studio (kaal platformspel), met data-urls; level kan achtergrond,
// muziek (urls) en decor hebben.
export function speelLevelProef(houder, level, { opDicht = null, beeld = null } = {}) {
  return openProefVenster(houder, { opDicht, start: vak => start({ inhoud: vak, proefLevel: level, beeld }) })
}
// een pad uit BEELD of uit de levels: vanaf dit bestand (een data- of blob-url blijft zoals hij is)
const pad = u => (!u ? null : /^(data|blob):/.test(u) ? u : new URL(u, import.meta.url).href)
const beeldMet = b => b ? { plaatjes: Object.fromEntries(Object.entries(b.plaatjes || {}).map(([k, u]) => [k, pad(u)])), decor: (b.decor || []).map(d => ({ ...d, bron: pad(d.bron) })),
  beweging: b.beweging ? Object.fromEntries(Object.entries(b.beweging).map(([r, l]) => [r, l.map(pad)])) : null } : null

export function start({ solo, inhoud: eigenVak = null, proefLevel = null, beeld: eigenBeeld = null } = {}) {
  const inhoud = eigenVak || document.getElementById('spelInhoud')
  const titel = eigenVak ? null : document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🕹️ ' + T('Springer') // STUDIO-TITEL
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
  const atlas = ATLAS_BRON ? maakAtlas({ bron: new URL(ATLAS_BRON, import.meta.url).href, plekken: ATLAS, vak: 128 }) : null
  const beeldBron = eigenBeeld || beeldMet(BEELD)
  const beeld = beeldBron ? maakBeeld(beeldBron) : null, achtergronden = maakAchtergronden(), muziek = maakMuziek()
  // het level dat je nu speelt, met achtergrond, muziek en decor (een eigen level uit 🛠️ heeft die niet)
  const levelInfo = () => proefLevel || (spel.eigen ? null : S.LEVELS[spel.levelNr % S.LEVELS.length]) || null

  let spel = S.nieuwSpel(), speelt = false, vorige = 0, raf = 0, tegelPx = 32
  const vingers = maakVingers({ soort: SOORT, breed: () => canvas.getBoundingClientRect().width })
  const toetsen = { links: false, rechts: false, spring: false, omhoog: false, omlaag: false }
  let springTik = false   // een korte druk op spatie (tussen twee beelden in) telt ook
  doos.sjpStand = () => spel   // voor de browsertest

  function maat() {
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
    const sx = x => (x - cam.x) * P, sy = y => (y - cam.y) * P
    const info = levelInfo()
    const ag = info && info.achtergrond ? achtergronden.van(pad(info.achtergrond)) : null
    if (ag) ag.teken(ctx, b, h, cam.x * P * 0.35, { donker: null })   // de achtergrond schuift langzamer mee (diepte)
    if (beeld && info && info.decor) beeld.tekenDecor(ctx, info.decor, { sx, sy, P, voor: false })   // decor achter de speler
    for (let ty = Math.floor(cam.y); ty < cam.y + h / P + 1; ty++) for (let tx = Math.floor(cam.x); tx < cam.x + b / P + 1; tx++) {
      const c = tegel(lv, tx, ty), x = Math.floor(sx(tx)), y = Math.floor(sy(ty)), p = Math.ceil(P)
      if (c === '#' || c === 'B') { if (!plaatje('muur', x, y, p, p)) { ctx.fillStyle = '#6a2bab'; ctx.fillRect(x, y, p, p); ctx.fillStyle = '#8b3fd1'; ctx.fillRect(x, y, p, p * 0.18) } }
      else if (c === '-') { if (!plaatje('plank', x, y, p, p)) { ctx.fillStyle = '#c084fc'; ctx.fillRect(x, y, p, p * 0.22) } }
      else if (c === '^') { if (!plaatje('stekels', x, y, p, p)) { ctx.fillStyle = '#ff5c7a'; ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(x + i * p / 3, y + p); ctx.lineTo(x + (i + 0.5) * p / 3, y + p * 0.4); ctx.lineTo(x + (i + 1) * p / 3, y + p) } ctx.fill() } }
      // 18 dec 2026: de nieuwe stenen (een weggevallen platform is er even niet; vlak voor het valt trilt het)
      else if (c === 'w') { const k = tx + ',' + ty; if (w.weg.has(k)) continue; const e = w.wankel.get(k), dx = e ? Math.sin(e.t * 60) * p * 0.05 : 0; if (!plaatje('wankel', x + dx, y, p, p)) tekenNieuweSteen(ctx, 'w', x, y, p, { schud: e ? e.t : 0 }) }
      else if (c === 'H') { if (!plaatje('ladder', x, y, p, p)) tekenNieuweSteen(ctx, 'H', x, y, p) }
      else if (c === 'T') { if (!plaatje('veer', x, y, p, p)) tekenNieuweSteen(ctx, 'T', x, y, p) }
    }
    for (const pl of w.platforms) for (let i = 0; i < pl.b; i++) {   // bewegende platforms
      const x = Math.floor(sx(pl.x + i)), y = Math.floor(sy(pl.y)), p = Math.ceil(P)
      if (!plaatje('bewegend', x, y, p, p)) tekenNieuweSteen(ctx, pl.as === 'x' ? 'm' : 'M', x, y, p, { pijl: false })
    }
    for (const c of lv.checkpoints || []) {   // checkpoints (groen als hij aan staat)
      const x = sx(c.x - 0.5), y = sy(c.y - 1)
      if (!plaatje('checkpoint', x, y - P, P, P * 2)) tekenNieuweSteen(ctx, 'C', x, y, P, { aan: w.checkpoint === c })
      else if (w.checkpoint === c) { ctx.fillStyle = 'rgba(34,197,94,.35)'; ctx.beginPath(); ctx.arc(x + P / 2, y - P * 0.6, P * 0.5, 0, 7); ctx.fill() }
    }
    for (const it of w.items) if (!it.weg) {   // superster en extra leven
      const x = sx(it.x - 0.45), y = sy(it.y - 0.45) + Math.sin(w.tijd * 4) * P * 0.06
      if (!plaatje(it.soort, x, y, P * 0.9, P * 0.9)) tekenNieuweSteen(ctx, it.soort === 'ster' ? 'p' : 'h', x, y, P * 0.9)
    }
    if (lv.deur && !plaatje('deur', sx(lv.deur.x - 0.5), sy(lv.deur.y - 2), P, P * 2)) { ctx.fillStyle = '#fde68a'; ctx.fillRect(sx(lv.deur.x - 0.4), sy(lv.deur.y - 1.8), P * 0.8, P * 1.8) }
    for (const m of w.munten) if (!m.weg && !plaatje('munt', sx(m.x - 0.4), sy(m.y - 0.4), P * 0.8, P * 0.8)) {
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(sx(m.x), sy(m.y), P * 0.28, 0, 7); ctx.fill()
    }
    for (const v of w.vijanden) if (!v.dood) {
      const x = sx(v.x - VIJAND.b / 2), y = sy(v.y - VIJAND.h)
      if (!plaatje('vijand', x, y, VIJAND.b * P, VIJAND.h * P, v.vx > 0)) { ctx.fillStyle = '#ff5c7a'; ctx.beginPath(); ctx.roundRect(x, y, VIJAND.b * P, VIJAND.h * P, P * 0.2); ctx.fill() }
    }
    const s = w.speler, x = sx(s.x - SPELER.b / 2), y = sy(s.y - SPELER.h)
    if (s.ster > 0) { ctx.fillStyle = 'rgba(250,204,21,' + (0.25 + 0.15 * Math.sin(w.tijd * 12)) + ')'; ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y - SPELER.h / 2), P * 0.75, 0, 7); ctx.fill() }   // superster
    if (!(beeld && beeld.tekenSpeler(ctx, x, y, SPELER.b * P, SPELER.h * P, s, s.kijk < 0)) && !plaatje('speler', x, y, SPELER.b * P, SPELER.h * P, s.kijk < 0)) {
      ctx.fillStyle = '#5eead4'; ctx.beginPath(); ctx.roundRect(x, y, SPELER.b * P, SPELER.h * P, P * 0.18); ctx.fill()
      ctx.fillStyle = '#1a0a2e'; ctx.fillRect(sx(s.x + s.kijk * 0.12) - P * 0.06, y + P * 0.22, P * 0.12, P * 0.16)
    }
    if (beeld && info && info.decor) beeld.tekenDecor(ctx, info.decor, { sx, sy, P, voor: true })   // decor vóór de speler
    doos.querySelector('.sjp-score').textContent = T('Score {n}', { n: S.punten(spel) })
    doos.querySelector('.sjp-levens').textContent = '❤️'.repeat(Math.max(0, spel.levens))
  }

  function lus(nu) {
    if (!doos.isConnected) return
    const dt = vorige ? Math.min(0.05, (nu - vorige) / 1000) : 0
    vorige = nu
    const v = vingers.invoer()
    const invoer = { links: toetsen.links || v.links, rechts: toetsen.rechts || v.rechts, spring: toetsen.spring || springTik || v.spring, omhoog: toetsen.omhoog || v.omhoog, omlaag: toetsen.omlaag || v.omlaag }
    springTik = false
    S.stap(spel, dt, invoer)
    if (spel.gebeurt.includes('begin')) speelMuziek()   // een nieuw level: misschien andere muziek
    for (const g of spel.gebeurt) {
      if (GELUID[g]) GELUID[g]()
      if (g === 'munt') tril(8); else if (g === 'stomp' || g === 'veer') tril(15); else if (g === 'ster' || g === 'hart' || g === 'checkpoint') tril(20); else if (g === 'dood' || g === 'over') tril([40, 60, 40])
    }
    teken()
    if (spel.fase === 'over') return gameOver()
    raf = requestAnimationFrame(lus)
  }
  let eigenLevel = null, maker = null   // een eigen level (🛠️) of het level uit Studio (proefLevel)
  function begin() {
    if (speelt) return
    ontgrendel()
    spel = eigenLevel ? S.nieuwSpel({ eigen: eigenLevel }) : S.nieuwSpel(); speelt = true; vorige = 0
    bord.style.display = 'none'; vingers.allesLos()
    speelMuziek()
    raf = requestAnimationFrame(lus)
  }
  function speelMuziek() { const info = levelInfo(); muziek.speel(info && info.muziek ? pad(info.muziek) : null) }
  doos.sjpMuziek = () => muziek.speelt; doos.sjpInfo = () => levelInfo(); doos.sjpBeeld = () => beeld   // voor de browsertest
  function gameOver() {
    speelt = false
    muziek.stop()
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
    bord.style.display = 'flex'
  }
  function openMaker() {
    if (maker || proefLevel) return
    speelt = false; cancelAnimationFrame(raf); vingers.allesLos(); bord.style.display = 'none'; muziek.stop()
    maker = openLevelMaker(doos, {
      sleutel: 'fibro_' + SPEL_ID + '_eigen', palet: EDITOR_PALET, T, kies: eigenLevel && eigenLevel.id,
      kanGehaald: (kaart, stop) => uitTeSpelenLos(leesLevel(kaart), { max: 4e5, stop }),
      opSpelen: level => { eigenLevel = level; const m = maker; maker = null; m.dicht(); begin() },
      opDicht: () => { if (!maker) return; maker = null; eigenLevel = null; spel = S.nieuwSpel(); teken(); toonBord(T('Springer'), T('Pak de munten en ga door de deur!') + ' · ' + T('Record {n}', { n: record() }), T('Tik om te beginnen')) },
    })
    doos.sjpMaker = maker   // voor de browsertest
  }
  let regelsOpen = false
  function toonRegels() {
    if (speelt) { speelt = false; cancelAnimationFrame(raf); vingers.allesLos(); muziek.stop() }
    regelsOpen = true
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
  }
  const omlaag = e => toets(e, true), omhoog = e => toets(e, false)
  window.addEventListener('keydown', omlaag); window.addEventListener('keyup', omhoog)
  // vingers: alleen op het speelveld, niet op de knoppen
  const plek = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  doos.addEventListener('pointerdown', e => { if (!speelt || e.target !== canvas) return; const p = plek(e); vingers.neer(e.pointerId, p.x, p.y); try { doos.setPointerCapture(e.pointerId) } catch {} })
  doos.addEventListener('pointermove', e => { if (!speelt) return; const p = plek(e); vingers.beweeg(e.pointerId, p.x, p.y) })
  doos.addEventListener('pointerup', e => vingers.op(e.pointerId))
  doos.addEventListener('pointercancel', e => vingers.weg(e.pointerId))
  function startKnop() { if (regelsOpen) { regelsOpen = false; toonBord(T('Springer'), T('Pak de munten en ga door de deur!') + ' · ' + T('Record {n}', { n: record() }), T('Tik om te beginnen')) } else begin() }
  doos.querySelector('.sjp-start').onclick = e => { e.stopPropagation(); startKnop() }
  maakKnop.onclick = e => { e.stopPropagation(); openMaker() }
  hulpKnop.onclick = e => { e.stopPropagation(); toonRegels() }
  const ro = new ResizeObserver(() => { maat(); teken() }); ro.observe(canvas)
  const weg = setInterval(() => {   // opruimen als het spel dichtgaat
    if (doos.isConnected) return
    clearInterval(weg); cancelAnimationFrame(raf); ro.disconnect(); muziek.stop()
    window.removeEventListener('keydown', omlaag); window.removeEventListener('keyup', omhoog)
  }, 1000)

  maat(); teken()
  if (proefLevel) { eigenLevel = { naam: [].concat(proefLevel.naam || 'Level')[0], kaart: proefLevel.kaart }; begin(); return }
  toonBord(T('Springer'), T('Pak de munten en ga door de deur!') + ' · ' + T('Record {n}', { n: record() }), T('Tik om te beginnen'))
}
