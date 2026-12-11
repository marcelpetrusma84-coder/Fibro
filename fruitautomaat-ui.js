// fruitautomaat-ui.js - de Fruitautomaat (v2, 28 nov 2026, Marcel; spellen/fruitautomaat.md). De regels staan in
// fruitautomaat.js.
//
// In gewone woorden: drie rollen met kersen, citroenen, sinaasappels, druiven, bellen, sterren en de 7. Kies je inzet
// (10, 25, 50 of 100 tokens, of zonder tokens) en tik op Draai. De rollen stoppen één voor één; drie dezelfde wint.
//  - Met tokens draait de SERVER (sql/casino-volwassen.sql), want een prijs kan tot 200× je inzet zijn.
//  - Zonder tokens (onder de 18, zonder internet of account) draait het toestel zelf, met dezelfde tabel.
//  - Twee manieren: als spel (start(), in #spelInhoud van spel.html) en als wachtspelletje in een kleiner vak
//    (maakFruitautomaat(host, { casino, server }), wachtspellen.js).
//  - 2 dec 2026 (Marcel): twee skins van Marcel, met de rollen erin. 'kast' (de hoge Liberty Bell-kast) als spel en als
//    wachtspelletje; 'mini' (Lucky Spin) als widget op Home (fruitautomaatwidget.js). De plaatjes staan in
//    assets/fruitautomaat/ (zonder tekst: de teksten zet de app erop, in het Nederlands of Engels). De symbolen op de
//    rollen zijn Marcels plaatjes; 'druif' is een pruim en 'ster' is BAR (de namen op de server blijven hetzelfde).
import * as F from './fruitautomaat.js?v=2'
import { ficheCss } from './fiches.js?v=1' // 1 dec 2026: Marcels pokerchips, één bouwsteen voor elk casinospel
import { zetStijl as zetKaartStijl, kaartGeluid, tril } from './kaartspel-hulp.js?v=39'
import { supabase } from './supabase.js?v=95'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Fruitautomaat': 'Fruit machine', 'Draai': 'Spin', 'Met tokens': 'With tokens', 'Zonder tokens': 'Without tokens', 'Inzet': 'Bet',
  'Kers': 'Cherry', 'Citroen': 'Lemon', 'Sinaasappel': 'Orange', 'Pruim': 'Plum', 'Bel': 'Bell', 'BAR': 'BAR', 'Zeven': 'Seven', 'Uitbetaling': 'Payouts',
  'Tik op Draai!': 'Tap to Spin!', 'Drie keer {naam}! +{n}': 'Three {naam}! +{n}', 'Drie keer {naam}!': 'Three {naam}!',
  'Twee kersen! +{n}': 'Two cherries! +{n}', 'Twee kersen!': 'Two cherries!', 'Een kers: je inzet terug': 'A cherry: your bet back', 'Een kers!': 'A cherry!',
  'Niets. Nog een keer?': 'Nothing. Again?',
  'Zoveel tokens heb je niet. Je kunt tot -100 staan.': "You don't have that many tokens. You can go down to -100.",
  'De server doet het nu niet. Speel zonder tokens of probeer het zo nog eens.': "The server isn't working right now. Play without tokens or try again in a moment.",
  'Spelregels van de Fruitautomaat': 'Fruit machine rules', 'Terug': 'Back',
  'Tik op Draai: de drie rollen draaien en stoppen één voor één.': 'Tap Spin: the three reels spin and stop one by one.',
  'Drie dezelfde wint (× je inzet):': 'Three of a kind wins (× your bet):',
  'Twee kersen = 4×. Een kers op de eerste rol = je inzet terug.': 'Two cherries = 4×. A cherry on the first reel = your bet back.',
  'Eerlijk gezegd: ongeveer 1 op de 4 keer win je iets, en op de lange duur krijg je ongeveer {p} van elke 100 terug.': 'To be honest: about 1 in 4 spins wins something, and in the long run you get back about {p} of every 100.',
  'Met tokens (18+) draait de server de rollen, zodat niemand valsspeelt. Zonder tokens speel je gewoon voor de lol.': 'With tokens (18+) the server spins the reels, so nobody can cheat. Without tokens you just play for fun.',
  'Spelregels': 'Rules',
})
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const wacht = ms => new Promise(k => setTimeout(k, ms))
const getal = n => new Intl.NumberFormat(T.locale || 'nl-NL').format(n)

// 2 dec 2026: de namen die je ziet (de server kent alleen kers, citroen, sinaas, druif, bel, ster, zeven)
export const NAAM = { ...F.NAAM, druif: 'Pruim', ster: 'BAR' }
const v = '?v=1'
const plaatjeSrc = n => new URL('./assets/fruitautomaat/' + n + '.webp' + v, import.meta.url).href
const letter = n => new URL('./lettertypen/playfair-display-latin-700-' + n + '.woff2', import.meta.url).href

// De skins: het plaatje (w × h pixels) en waar alles op dat plaatje staat: [links, boven, rechts, onder] in pixels.
export const SKINS = {
  kast: { bestand: 'kast', w: 704, h: 1419, rolGat: 14, fiches: { y: 347, r: 43, x: [150, 250, 350, 452, 552] },
    vak: { tabel: [84, 186, 268, 282], saldo: [446, 189, 612, 227], wissel: [449, 234, 606, 266], rollen: [106, 512, 599, 814],
      melding: [170, 990, 535, 1070], draai: [200, 1107, 497, 1220], draaiTekst: [312, 1107, 480, 1220], uitleg: [528, 1115, 615, 1205],
      hendel: [664, 470, 704, 965] } },
  mini: { bestand: 'mini', w: 816, h: 738, rolGat: 12, fiches: { y: 202, r: 37, x: [207, 292, 379, 464, 552] },
    vak: { saldo: [227, 114, 353, 150], wissel: [372, 114, 544, 152], rollen: [125, 265, 635, 535], melding: [240, 560, 525, 624],
      draai: [245, 622, 499, 715], draaiTekst: [337, 622, 470, 715], uitleg: [524, 635, 597, 705], hendel: [745, 226, 810, 490] } },
}
// Een vak als plek in procenten (en de letters naar de hoogte van het vak, in cqw van de kast)
function plek(sk, [x0, y0, x1, y1], letters = 0) {
  const pc = (a, b) => (a / b * 100).toFixed(3) + '%'
  return 'left:' + pc(x0, sk.w) + ';top:' + pc(y0, sk.h) + ';width:' + pc(x1 - x0, sk.w) + ';height:' + pc(y1 - y0, sk.h)
    + (letters ? ';font-size:' + ((y1 - y0) * letters / sk.w * 100).toFixed(3) + 'cqw' : '')
}

function zetStijl() {
  if (document.getElementById('fa-css')) return
  const s = document.createElement('style'); s.id = 'fa-css'
  s.textContent = `@font-face{font-family:'FA Playfair';font-style:normal;font-weight:700;font-display:swap;src:url('${letter('normal')}') format('woff2')}
@font-face{font-family:'FA Playfair';font-style:italic;font-weight:700;font-display:swap;src:url('${letter('italic')}') format('woff2')}
.fa{position:relative;display:flex;flex-direction:column;align-items:center;width:100%;color:#fff;text-align:center;font-family:'FA Playfair',Georgia,'Times New Roman',serif}
.fa.vol{position:absolute;inset:0;padding:58px 8px 10px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#3a2412,#120a06 75%);container-type:size;justify-content:center}
.fa-kast{position:relative;width:100%;background:center/100% 100% no-repeat;container-type:inline-size;user-select:none;-webkit-user-select:none}
.fa.vol .fa-kast{width:min(100cqw,calc(100cqh * var(--fa-vorm)))}
.fa:not(.vol):not(.fa-skin-mini) .fa-kast{width:min(100%,calc(62dvh * var(--fa-vorm)))}
.fa-kast>*{position:absolute;box-sizing:border-box}
.fa-rollen{display:grid;grid-template-columns:repeat(3,1fr)}
.fa-rol{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:3cqw;
  background:linear-gradient(#8c7552,#e9dcbc 16%,#fbf4e2 38%,#fffaf0 50%,#fbf4e2 62%,#e9dcbc 84%,#8c7552);box-shadow:inset 0 0 2cqw #5a3d1a66}
.fa-rol::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(#0006,transparent 22%,transparent 78%,#0006)}
.fa-rol img{width:78%;max-height:62%;object-fit:contain;filter:drop-shadow(0 .6cqw .4cqw #0005)}
.fa-rol.draait img{animation:fa-wip .09s linear infinite;filter:blur(.5cqw) drop-shadow(0 .6cqw .4cqw #0005)}
.fa-rol.win{box-shadow:inset 0 0 0 1cqw #facc15,0 0 3cqw #facc15}
@keyframes fa-wip{from{transform:translateY(-18%)}to{transform:translateY(18%)}}
.fa-saldo,.fa-wissel,.fa-melding,.fa-tabel{display:flex;align-items:center;justify-content:center;line-height:1;white-space:nowrap}
.fa-saldo{font-weight:700;color:#3b210c;text-shadow:0 1px 0 #f5d9a888;font-variant-numeric:tabular-nums}
.fa-saldo.min{color:#8a1020}
.fa-skin-mini .fa-saldo{color:#f6dfb0;text-shadow:0 1px 1px #000}
.fa-skin-mini .fa-saldo.min{color:#ff8fa3}
.fa-wissel{padding:0;border:0;border-radius:1cqw;background:transparent;color:#f3d9a4;font:inherit;font-weight:700;text-shadow:0 1px 1px #000;cursor:pointer}
.fa-wissel[hidden],.fa-fiches[hidden]{display:none}
.fa-wissel:disabled{opacity:.5}
.fa-fiches{inset:0;pointer-events:none}
.fa-fiches .fa-fiche{position:absolute;pointer-events:auto}
${ficheCss('.fa-fiche')}
.fa-melding{font-style:italic;font-weight:700;color:#fbe7bf;text-shadow:0 .25cqw 0 #3a1f08,0 0 .8cqw #3a1f08,0 0 1.6cqw #000a}
.fa-skin-kast .fa-melding{color:#fff3d6}
.fa-melding.goud{color:#ffe27a;text-shadow:0 .25cqw 0 #5a3500,0 0 1cqw #3a1f08,0 0 3cqw #facc15}
.fa-knop{padding:0;border:0;border-radius:2cqw;background:transparent;color:#f6dfb0;font:inherit;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fa-knop[data-naam=draai]{display:block}
.fa-knop .fa-draai-tekst{position:absolute;display:flex;align-items:center;justify-content:center;text-shadow:0 .3cqw .3cqw #000c}
.fa-knop:active:not(:disabled){filter:brightness(1.25)}
.fa-knop:disabled{filter:grayscale(.6) brightness(.75);cursor:not-allowed}
.fa-knop[data-naam=uitleg]{font-size:0;color:transparent}
.fa-hendel{padding:0;border:0;background:transparent;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fa-tabel{flex-direction:column;gap:.5cqw;color:#3b210c;padding:1cqw 1.5cqw}
.fa-tabel b{font-size:2.1cqw;letter-spacing:.2cqw;text-transform:uppercase}
.fa-tabel .rijen{display:grid;grid-template-columns:1fr 1fr;gap:.5cqw 2.5cqw;font-size:2.6cqw;font-weight:700;font-variant-numeric:tabular-nums}
.fa-tabel .rijen span{display:flex;align-items:center;justify-content:space-between;gap:1cqw}
.fa-tabel img{height:3.6cqw;width:auto}
.fa-regels{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:10px;background:#120a06e6;border-radius:16px;font-family:system-ui,sans-serif}
.fa-regels>div{max-width:420px;max-height:100%;overflow:auto;text-align:left;padding:14px 16px;border:1px solid #c9a46a88;border-radius:16px;background:#2a1a0e}
.fa-regels ul{margin:0 0 12px;padding-left:18px;line-height:1.45;font-size:14px}
.fa-regels .fa-uitbetaling{display:grid;grid-template-columns:repeat(2,auto);gap:4px 16px;justify-content:start;margin:4px 0 2px;list-style:none;padding:0}
.fa-regels .fa-uitbetaling span{display:flex;align-items:center;gap:6px;font-weight:700}
.fa-regels .fa-uitbetaling img{height:22px;width:auto}
.fa-regels .fa-terug{min-width:130px;padding:12px 18px;border-radius:14px;border:1px solid #c9a46a;background:#7a1f2b;color:#fff;font:inherit;font-weight:800;cursor:pointer}`
  document.head.append(s)
}
const plaatje = s => '<img src="' + plaatjeSrc(s) + '" alt="" draggable="false">'
// de uitbetalingen (drie dezelfde), van hoog naar laag
const UITBETALING = ['zeven', 'ster', 'bel', 'druif', 'sinaas', 'citroen', 'kers']

// De Fruitautomaat in host. casino = maakCasino({ spel: 'fruitautomaat' }) of null (dan zonder tokens).
//   skin 'kast' (standaard: als spel en als wachtspelletje) of 'mini' (de widget op Home).
//   opUitslag('winst' | 'verlies') na elke draai (het scorebord). Geeft { el }.
export function maakFruitautomaat(host, { casino = null, server = casino ? F.maakFruitServer({ supabase }) : null, vol = false, skin = 'kast', opUitslag = () => {} } = {}) {
  zetKaartStijl(); zetStijl()
  const sk = SKINS[skin] || SKINS.kast
  let saldo = null, metTokens = false, bezig = false
  let inzet = (() => { try { const n = Number(localStorage.getItem('fibro_fruitautomaat_inzet')); return F.INZETTEN.includes(n) ? n : 10 } catch (e) { return 10 } })()
  let rollen = ['kers', 'bel', 'zeven']
  const doos = document.createElement('div'); doos.className = 'fa fa-skin-' + (SKINS[skin] ? skin : 'kast') + (vol ? ' vol fa-vol' : '')
  const vk = sk.vak, d = sk.fiches.r * 2
  const tabel = vk.tabel ? '<div class="fa-tabel" style="' + plek(sk, vk.tabel) + '"><b>' + esc(T('Uitbetaling')) + '</b><div class="rijen">'
    + UITBETALING.slice(0, 6).map(n => '<span>' + plaatje(n) + '<em>' + F.TABEL[n] + '</em></span>').join('') + '</div></div>' : ''
  doos.innerHTML = '<div class="fa-kast" style="aspect-ratio:' + sk.w + '/' + sk.h + ';--fa-vorm:' + (sk.w / sk.h).toFixed(5) + ';background-image:url(\'' + plaatjeSrc(sk.bestand) + '\')">'
    + tabel
    + '<div class="fa-saldo" style="' + plek(sk, vk.saldo, 0.62) + '"></div>'
    + '<button type="button" class="fa-wissel" style="' + plek(sk, vk.wissel, 0.5) + '" hidden></button>'
    + '<div class="fa-fiches" hidden></div>'
    + '<div class="fa-rollen" style="' + plek(sk, vk.rollen) + ';gap:' + (sk.rolGat / (vk.rollen[2] - vk.rollen[0]) * 100).toFixed(2) + '%">' + '<div class="fa-rol"></div>'.repeat(3) + '</div>'
    + '<div class="fa-melding" style="' + plek(sk, vk.melding, 0.5) + '" aria-live="polite"></div>'
    + '<button type="button" class="fa-knop groot" data-naam="draai" style="' + plek(sk, vk.draai) + '"><span class="fa-draai-tekst" style="'
    + plek({ w: vk.draai[2] - vk.draai[0], h: vk.draai[3] - vk.draai[1] }, [vk.draaiTekst[0] - vk.draai[0], 0, vk.draaiTekst[2] - vk.draai[0], vk.draai[3] - vk.draai[1]])
    + ';font-size:' + ((vk.draai[3] - vk.draai[1]) * 0.36 / sk.w * 100).toFixed(3) + 'cqw"></span></button>'
    + '<button type="button" class="fa-knop" data-naam="uitleg" style="' + plek(sk, vk.uitleg) + '" aria-label="' + esc(T('Spelregels')) + '">❓</button>'
    + '<button type="button" class="fa-hendel" style="' + plek(sk, vk.hendel) + '" tabindex="-1" aria-hidden="true"></button>'
    + '</div>'
  const $ = s => doos.querySelector(s)
  const melding = (t, goud = false) => { $('.fa-melding').textContent = t; $('.fa-melding').classList.toggle('goud', goud) }

  function tekenRollen(win = false) {
    doos.querySelectorAll('.fa-rol').forEach((el, i) => { el.innerHTML = plaatje(rollen[i]); el.dataset.s = rollen[i]; el.classList.toggle('win', win); el.setAttribute('aria-label', T(NAAM[rollen[i]])) })
  }
  function teken() {
    const s = $('.fa-saldo')
    s.textContent = metTokens ? '🪙 ' + getal(saldo) : ''   // onder de 18 (of zonder tokens) niets over tokens
    s.classList.toggle('min', metTokens && saldo < 0)
    const w = $('.fa-wissel'); w.hidden = saldo === null; w.textContent = metTokens ? T('Zonder tokens') : T('Met tokens'); w.disabled = bezig
    // past je gekozen fiche niet meer (je zou onder -100 komen), dan de grootste die nog wel kan
    if (metTokens && saldo - inzet < -100) { const ok = F.INZETTEN.filter(n => saldo - n >= -100); if (ok.length) inzet = ok[ok.length - 1] }
    const f = $('.fa-fiches'); f.hidden = !metTokens
    f.innerHTML = F.INZETTEN.map((n, i) => '<button type="button" class="fa-fiche' + (n === inzet ? ' gekozen' : '') + '" data-inzet="' + n + '" style="'
      + plek(sk, [sk.fiches.x[i] - sk.fiches.r, sk.fiches.y - sk.fiches.r, sk.fiches.x[i] + sk.fiches.r, sk.fiches.y + sk.fiches.r]) + '"'
      + (bezig || saldo - n < -100 ? ' disabled' : '') + ' aria-label="' + esc(T('Inzet') + ' ' + n) + '">' + n + '</button>').join('')
    for (const b of f.querySelectorAll('.fa-fiche')) b.onclick = e => { e.stopPropagation(); inzet = Number(b.dataset.inzet); try { localStorage.setItem('fibro_fruitautomaat_inzet', String(inzet)) } catch (e2) {} ; teken() }
    const dr = $('[data-naam=draai]'); dr.querySelector('.fa-draai-tekst').textContent = T('Draai'); dr.setAttribute('aria-label', T('Draai'))
    dr.disabled = bezig || (metTokens && saldo - inzet < -100)
  }

  async function speel() {
    if (bezig || $('[data-naam=draai]').disabled) return
    bezig = true; melding(''); tekenRollen(); teken()
    const els = [...doos.querySelectorAll('.fa-rol')]
    let wip = true
    for (const el of els) el.classList.add('draait')
    kaartGeluid.schud()
    // tijdens het draaien wisselen de plaatjes
    ;(async () => { while (wip && doos.isConnected) { els.forEach(el => { if (el.classList.contains('draait')) el.innerHTML = plaatje(F.SYMBOLEN[Math.floor(Math.random() * 7)]) }); await wacht(90) } })()
    let uit
    try {
      uit = metTokens ? await server.draai(inzet) : { rollen: F.draai(), inzet: 0, uitbetaling: 0, saldo }
    } catch (e) {
      wip = false; els.forEach(el => el.classList.remove('draait')); bezig = false; tekenRollen(); teken()
      melding(e.reden === 'te-weinig' ? T('Zoveel tokens heb je niet. Je kunt tot -100 staan.') : T('De server doet het nu niet. Speel zonder tokens of probeer het zo nog eens.'))
      kaartGeluid.nee(); return
    }
    await wacht(500)
    rollen = uit.rollen
    for (let i = 0; i < 3; i++) {
      els[i].classList.remove('draait'); els[i].innerHTML = plaatje(rollen[i]); els[i].dataset.s = rollen[i]
      els[i].animate([{ transform: 'translateY(-6%)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' })
      kaartGeluid.deel(); await wacht(320)
    }
    wip = false
    if (metTokens) saldo = uit.saldo
    const m = F.maal(rollen), plus = metTokens ? uit.uitbetaling - uit.inzet : 0
    tekenRollen(m > 0)
    if (m >= 10) { const naam = T(NAAM[rollen[0]]); melding(metTokens ? T('Drie keer {naam}! +{n}', { naam, n: getal(plus) }) : T('Drie keer {naam}!', { naam }), true); kaartGeluid.win(); tril([40, 60, 40, 60, 80]) }
    else if (m === F.TWEE_KERSEN) { melding(metTokens ? T('Twee kersen! +{n}', { n: getal(plus) }) : T('Twee kersen!'), true); kaartGeluid.win(); tril([30, 40, 30]) }
    else if (m === F.EERSTE_KERS) { melding(metTokens ? T('Een kers: je inzet terug') : T('Een kers!')); kaartGeluid.speciaal() }
    else { melding(T('Niets. Nog een keer?')); kaartGeluid.verlies() }
    try { opUitslag(m > 1 ? 'winst' : 'verlies') } catch (e) {}
    bezig = false; teken()
  }
  function toonRegels() {
    doos.querySelector('.fa-regels')?.remove()
    const p = Math.round(F.terugKans().terug * 100)
    const lijst = [esc(T('Tik op Draai: de drie rollen draaien en stoppen één voor één.')),
      esc(T('Drie dezelfde wint (× je inzet):')) + '<ul class="fa-uitbetaling">' + UITBETALING.map(n => '<li><span>' + plaatje(n) + plaatje(n) + plaatje(n) + ' = ' + F.TABEL[n] + '</span></li>').join('') + '</ul>',
      esc(T('Twee kersen = 4×. Een kers op de eerste rol = je inzet terug.'))]
    if (casino) {   // onder de 18 is er geen casino en ook geen uitleg over tokens
      lijst.push(esc(T('Eerlijk gezegd: ongeveer 1 op de 4 keer win je iets, en op de lange duur krijg je ongeveer {p} van elke 100 terug.', { p })))
      lijst.push(esc(T('Met tokens (18+) draait de server de rollen, zodat niemand valsspeelt. Zonder tokens speel je gewoon voor de lol.')))
    }
    const r = document.createElement('div'); r.className = 'fa-regels'
    r.innerHTML = '<div role="dialog" aria-modal="true"><div style="font-weight:800;font-size:17px;margin-bottom:8px">' + esc(T('Spelregels van de Fruitautomaat')) + '</div><ul>'
      + lijst.map(t => '<li>' + t + '</li>').join('') + '</ul><button type="button" class="fa-terug">' + esc(T('Terug')) + '</button></div>'
    r.querySelector('.fa-terug').onclick = e => { e.stopPropagation(); r.remove() }
    r.onclick = e => e.stopPropagation()
    doos.appendChild(r)
  }
  // tikken in het spel gaat niet door naar wat eronder ligt (de widget op Home)
  const tik = f => e => { e.stopPropagation(); f() }
  $('[data-naam=draai]').onclick = tik(speel)
  $('.fa-hendel').onclick = tik(speel)   // aan de hendel trekken draait ook
  $('[data-naam=uitleg]').onclick = tik(toonRegels)
  $('.fa-wissel').onclick = tik(() => { if (bezig || saldo === null) return; metTokens = !metTokens; melding(''); teken() })
  host.replaceChildren(doos)
  tekenRollen(); teken(); melding(T('Tik op Draai!'))
  // Tokens? (18+, account, internet en de SQL op de server). Zonder: gewoon voor de lol.
  ;(async () => {
    let ov = null
    try { ov = casino && server ? await casino.overzicht() : null } catch (e) { ov = null }
    if (!ov || !doos.isConnected) return
    saldo = ov.saldo
    if (!bezig) metTokens = true
    teken()
  })()
  return { el: doos }
}

// Als spel (spel.html): window.fibroCasino staat klaar als je 18+ bent (en anders null).
export function start() {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🍒 ' + T('Fruitautomaat')
  const casino = window.fibroCasino && window.fibroCasino.spel === 'fruitautomaat' ? window.fibroCasino : null
  maakFruitautomaat(inhoud, { casino, vol: true, opUitslag: u => window.fibroSoloUitslag?.(u) })
}
