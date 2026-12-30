// tegels2048-ui.js - het scherm van 2048 🔢 (24 dec 2026, Marcel). De spelregels staan in tegels2048.js.
// Begonnen uit het arcade-sjabloon (sjabloon-arcade-ui.js) van Stekky Studio; het spel zelf is "2048" van Gabriele
// Cirulli (MIT, zie de kop van tegels2048.js). Het origineel tekent met losse <div>-tegels die met CSS schuiven; dat
// doen we hier ook, in de kleuren van Stekky.
//
// Zit erin: vegen met je vinger, pijltjes of W/A/S/D (en een controller via controller.js), ❓ spelregels,
// ↻ nieuw spel, geluid en trillen, je record (solo.record) en het scorebord (solo.nieuweScore, top 10), en je potje
// blijft bewaard op dit toestel: ga je weg en kom je terug, dan speel je verder.
import * as S from './tegels2048.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { maakFeest } from './feestje.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Score': 'Score', 'Record': 'Best', 'Nieuw spel': 'New game', 'Spelregels': 'Rules', 'Doorspelen': 'Keep going',
  'Je hebt 2048 gehaald! 🎉': 'You made 2048! 🎉', 'Je mag doorspelen voor meer punten.': 'You can keep going for more points.',
  'Geen zetten meer': 'No moves left', 'Score {n}': 'Score {n}', 'Record {n}': 'Best {n}', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  'Hoogste tegel {n}': 'Highest tile {n}', 'Terug naar het spel': 'Back to the game', 'Begin je opnieuw? Dit potje is dan weg.': 'Start over? This game will be lost.',
  '↶ Zet terug ({n})': '↶ Undo ({n})', 'Nieuwe tegel!': 'New tile!',
  'Verkeerd geveegd? Met ↶ neem je je laatste zet terug, 3 keer per potje.': 'Swiped the wrong way? ↶ takes back your last move, 3 times per game.',
  'Ja, opnieuw': 'Yes, start over', 'Nee': 'No',
  'Veeg om de tegels te schuiven. Twee dezelfde worden er één.': 'Swipe to move the tiles. Two equal ones become one.',
  'Veeg met je vinger naar links, rechts, omhoog of omlaag. Op de computer: de pijltjes of W, A, S en D. Alle tegels schuiven dan die kant op.':
    'Swipe left, right, up or down. On a computer: the arrow keys or W, A, S and D. All tiles then slide that way.',
  'Botsen twee tegels met hetzelfde getal, dan worden ze één tegel met het dubbele: 2 en 2 worden 4, 4 en 4 worden 8. Dat getal krijg je erbij als punten.':
    'When two tiles with the same number touch, they become one tile with double the number: 2 and 2 make 4, 4 and 4 make 8. You get that number as points.',
  'Na elke zet komt er een nieuwe tegel bij. Haal de tegel 2048 om te winnen, en speel daarna gerust door. Kan er niets meer schuiven, dan is het spel voorbij.':
    'After every move a new tile appears. Make the 2048 tile to win, and feel free to keep going. When nothing can move any more, the game is over.',
  'Gebaseerd op 2048 van Gabriele Cirulli (MIT-licentie).': 'Based on 2048 by Gabriele Cirulli (MIT licence).',
})

const OPSLAG = 'fibro_2048_potje'
// kleuren per tegel: van licht paars naar goud (Stekky-kleuren); daarboven donkerroze
const KLEUR = {
  2: ['#f3e8ff', '#4c1d95'], 4: ['#e9d5ff', '#4c1d95'], 8: ['#d8b4fe', '#3b0764'], 16: ['#c084fc', '#fff'],
  32: ['#a855f7', '#fff'], 64: ['#8b3fd1', '#fff'], 128: ['#fde68a', '#78350f'], 256: ['#fcd34d', '#78350f'],
  512: ['#fbbf24', '#fff'], 1024: ['#f59e0b', '#fff'], 2048: ['#f97316', '#fff'],
}
const kleurVan = w => KLEUR[w] || ['#db2777', '#fff']

// potje.js: bewaard zolang het potje niet voorbij is
const potje = maakPotje(OPSLAG, { inpakken: S.bewaar, uitpakken: S.laad })
const leesPotje = () => potje.lees()
const bewaarPotje = spel => potje.bewaar(!spel || spel.over ? null : spel)

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🔢 2048' // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)

  inhoud.innerHTML = `<style>
    .t48{position:absolute;inset:0;background:#1a0a2e;color:#fff;touch-action:none;user-select:none;-webkit-user-select:none;display:flex;flex-direction:column;align-items:center;padding:58px 12px 16px;box-sizing:border-box;gap:12px;overflow:hidden}
    .t48-kop{display:flex;gap:8px;align-items:stretch;width:100%;max-width:460px}
    .t48-vak{flex:1;background:#2d1450;border-radius:12px;padding:6px 8px;text-align:center;min-width:0}
    .t48-vak small{display:block;font-size:12px;font-weight:800;color:#c084fc;text-transform:uppercase;letter-spacing:.04em}
    .t48-vak b{display:block;font-size:22px;line-height:1.15;font-variant-numeric:tabular-nums}
    .t48-knop{border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:22px;min-width:52px;min-height:52px;padding:0 10px}
    .t48-bord{position:relative;background:#2d1450;border-radius:14px;flex:none}
    .t48-cel{position:absolute;background:#3b1d63;border-radius:10px}
    .t48-tegel{position:absolute;display:flex;align-items:center;justify-content:center;border-radius:10px;font-weight:900;transition:transform .11s ease-in-out;will-change:transform;font-variant-numeric:tabular-nums}
    .t48-tegel.nieuw{animation:t48-in .18s ease .08s backwards}
    .t48-tegel.samen{animation:t48-pop .18s ease .08s backwards;z-index:2}
    @keyframes t48-in{from{opacity:0;scale:0}to{opacity:1;scale:1}}
    @keyframes t48-pop{0%{scale:.6}50%{scale:1.15}100%{scale:1}}
    @media (prefers-reduced-motion:reduce){.t48-tegel{transition:none}.t48-tegel.nieuw,.t48-tegel.samen{animation:none}}
    .t48-erbij{position:absolute;right:8px;top:2px;font-weight:900;color:#fde68a;animation:t48-op .6s ease forwards;pointer-events:none}
    @keyframes t48-op{to{transform:translateY(-22px);opacity:0}}
    .t48-terug{border:0;border-radius:12px;background:#3b1d63;color:#fff;font:inherit;font-weight:800;font-size:16px;min-height:44px;padding:0 20px}
    .t48-terug:disabled{opacity:.35}
    .t48-tip{opacity:.75;font-size:14px;text-align:center;max-width:460px}
    .t48-laag{position:absolute;inset:0;background:rgba(26,10,46,.86);display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;z-index:5}
    .t48-laag h2{margin:0;font-size:26px}
    .t48-laag p{margin:0;opacity:.9;max-width:440px;line-height:1.4;white-space:pre-line}
    .t48-laag .t48-knop{font-size:17px;padding:0 20px}
    .t48-laag .rij{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  </style>
  <div class="t48">
    <div class="t48-kop">
      <div class="t48-vak"><small></small><b class="t48-score">0</b></div>
      <div class="t48-vak"><small></small><b class="t48-record">0</b></div>
      <button type="button" class="t48-knop t48-hulp" aria-label="">❓</button>
      <button type="button" class="t48-knop t48-opnieuw" aria-label="">↻</button>
    </div>
    <div class="t48-bord"></div>
    <button type="button" class="t48-terug"></button>
    <div class="t48-tip"></div>
    <div class="t48-laag"><h2></h2><p></p><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.t48'), bord = doos.querySelector('.t48-bord'), laag = doos.querySelector('.t48-laag')
  const [scoreLabel, recordLabel] = doos.querySelectorAll('.t48-vak small')
  scoreLabel.textContent = T('Score'); recordLabel.textContent = T('Record')
  doos.querySelector('.t48-hulp').setAttribute('aria-label', T('Spelregels'))
  doos.querySelector('.t48-opnieuw').setAttribute('aria-label', T('Nieuw spel'))
  doos.querySelector('.t48-tip').textContent = T('Veeg om de tegels te schuiven. Twee dezelfde worden er één.')

  let spel = leesPotje() || S.nieuwSpel()
  let gepauzeerd = false, maatPx = 0, gemeld = false
  let eerder = []   // de spellen van voor je laatste zetten (om een zet terug te nemen)
  const feest = maakFeest(doos), terugKnop = doos.querySelector('.t48-terug')
  const els = new Map()   // tegel-id -> <div>

  // ---- tekenen ----
  function maat(r) {
    const vrij = Math.min(r.breed - 24, r.hoog - 58 - 16 - 64 - 12 - 40 - 56, 460)
    maatPx = Math.max(200, Math.floor(vrij))
    bord.style.width = bord.style.height = maatPx + 'px'
    bord.querySelectorAll('.t48-cel').forEach(c => c.remove())
    const { stap, vak } = afm()
    for (let x = 0; x < S.MAAT; x++) for (let y = 0; y < S.MAAT; y++) {
      const c = document.createElement('div'); c.className = 't48-cel'
      Object.assign(c.style, { width: vak + 'px', height: vak + 'px', left: (rand() + x * stap) + 'px', top: (rand() + y * stap) + 'px' })
      bord.prepend(c)
    }
    for (const el of els.values()) el.remove()
    els.clear()
    teken(true)
  }
  const rand = () => Math.round(maatPx * 0.03)
  const afm = () => { const g = rand(), vak = (maatPx - g * (S.MAAT + 1)) / S.MAAT; return { vak, stap: vak + g } }
  const plek = (x, y) => { const { stap } = afm(); return `translate(${rand() + x * stap}px,${rand() + y * stap}px)` }

  function maakTegel(t, klasse) {
    const { vak } = afm(), [bg, ink] = kleurVan(t.waarde)
    const el = document.createElement('div')
    el.className = 't48-tegel' + (klasse ? ' ' + klasse : '')
    el.dataset.waarde = t.waarde
    const cijfers = String(t.waarde).length
    Object.assign(el.style, { width: vak + 'px', height: vak + 'px', background: bg, color: ink, fontSize: Math.round(vak * (cijfers <= 2 ? 0.46 : cijfers === 3 ? 0.38 : cijfers === 4 ? 0.3 : 0.24)) + 'px', transform: plek(t.x, t.y) })
    el.textContent = t.waarde
    bord.appendChild(el)
    return el
  }

  function teken(alles = false) {
    const nu = new Set()
    for (const t of S.tegels(spel)) {
      nu.add(t.id)
      let el = els.get(t.id)
      if (el) { el.style.transform = plek(t.x, t.y); continue }
      if (!alles && t.samen) {
        // de twee oude tegels schuiven naar de plek van de nieuwe en verdwijnen daarna
        for (const oudId of t.samen) {
          const oud = els.get(oudId)
          if (oud) { oud.style.transform = plek(t.x, t.y); els.delete(oudId); setTimeout(() => oud.remove(), 120) }
        }
      }
      el = maakTegel(t, alles ? '' : (t.samen ? 'samen' : (t.nieuw ? 'nieuw' : '')))
      els.set(t.id, el)
    }
    for (const [id, el] of els) if (!nu.has(id)) { el.remove(); els.delete(id) }
    doos.querySelector('.t48-score').textContent = spel.punten
    terugKnop.textContent = T('↶ Zet terug ({n})', { n: spel.terug }); terugKnop.disabled = !eerder.length || spel.terug < 1
    doos.querySelector('.t48-record').textContent = Math.max(record(), spel.punten)
  }

  function puntjesErbij(n) {
    const vak = doos.querySelector('.t48-score').parentElement
    vak.style.position = 'relative'
    const e = document.createElement('span'); e.className = 't48-erbij'; e.textContent = '+' + n
    vak.appendChild(e); setTimeout(() => e.remove(), 650)
  }

  // ---- de lagen (gewonnen, verloren, regels, opnieuw?) ----
  // spellaag.js: knoppen [tekst, doe]
  const spellaag = maakSpelLaag(laag, { knopKlasse: 't48-knop' })
  const toonLaag = (kop, tekst, knoppen) => spellaag.toon(kop, tekst, knoppen)
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()

  function meldScore() {
    // één keer per potje naar je record en het scorebord
    if (gemeld || !spel.punten) return false
    gemeld = true
    return solo && typeof solo.nieuweScore === 'function' ? !!solo.nieuweScore(spel.punten) : false
  }
  function nieuwPotje() {
    meldScore()
    spel = S.nieuwSpel(); gemeld = false; eerder = []
    bewaarPotje(spel); sluitLaag()
    for (const el of els.values()) el.remove()
    els.clear(); teken(); kaartGeluid.schud()
  }
  function vraagOpnieuw() {
    if (spel.over || spel.zetten === 0) return nieuwPotje()
    toonLaag(T('Nieuw spel'), T('Begin je opnieuw? Dit potje is dan weg.'), [[T('Ja, opnieuw'), nieuwPotje], [T('Nee'), sluitLaag]])
  }
  function toonRegels() {
    toonLaag('❓ ' + T('Spelregels'), [
      T('Veeg met je vinger naar links, rechts, omhoog of omlaag. Op de computer: de pijltjes of W, A, S en D. Alle tegels schuiven dan die kant op.'),
      T('Botsen twee tegels met hetzelfde getal, dan worden ze één tegel met het dubbele: 2 en 2 worden 4, 4 en 4 worden 8. Dat getal krijg je erbij als punten.'),
      T('Na elke zet komt er een nieuwe tegel bij. Haal de tegel 2048 om te winnen, en speel daarna gerust door. Kan er niets meer schuiven, dan is het spel voorbij.'),
      T('Verkeerd geveegd? Met ↶ neem je je laatste zet terug, 3 keer per potje.'),
      T('Gebaseerd op 2048 van Gabriele Cirulli (MIT-licentie).'),
    ].join('\n\n'), [[T('Terug naar het spel'), sluitLaag]])
  }

  // ---- een zet ----
  function neemTerug() {
    if (gepauzeerd || !eerder.length || spel.terug < 1) return
    spel = S.zetTerug(spel, eerder.pop()); gemeld = false
    sluitLaag(); teken(); bewaarPotje(spel); kaartGeluid.veeg(); tril(12)
  }
  function schuif(richting) {
    if (gepauzeerd || laagOpen()) return
    const na = S.zet(spel, richting)
    if (na === spel) { tril(8); return }
    const hoogst = Math.max(64, S.hoogsteTegel(spel))   // vanaf 128 is elke nieuwe hoogste tegel een feestje
    eerder.push(spel); if (eerder.length > S.TERUG) eerder.shift()
    spel = na
    const potjeNu = na   // tik je meteen op ↻, dan hoort de uitslag niet over het nieuwe spel te komen
    teken()
    const l = spel.laatste
    if (l.erbij) { puntjesErbij(l.erbij); (l.grootste >= 128 ? kaartGeluid.speciaal : kaartGeluid.pop)(); tril(12) } else kaartGeluid.veeg()
    if (l.grootste > hoogst) feest({ n: Math.min(120, 14 * Math.log2(l.grootste) - 60), tekst: l.gewonnenNu ? '' : l.grootste + '!' })
    bewaarPotje(spel)
    if (l.gewonnenNu) {
      kaartGeluid.win(); tril([60, 40, 60, 40, 120])
      setTimeout(() => spel === potjeNu && toonLaag(T('Je hebt 2048 gehaald! 🎉'), T('Je mag doorspelen voor meer punten.') + '\n' + T('Score {n}', { n: spel.punten }),
        [[T('Doorspelen'), () => { spel = S.doorspelen(spel); bewaarPotje(spel); sluitLaag() }], ['↻ ' + T('Nieuw spel'), nieuwPotje]]), 350)
    } else if (spel.over) {
      const nieuw = meldScore()
      kaartGeluid.verlies(); tril([40, 60, 40])
      setTimeout(() => spel === potjeNu && toonLaag(nieuw ? T('🏆 Nieuw record: {n}!', { n: spel.punten }) : T('Geen zetten meer'),
        T('Score {n}', { n: spel.punten }) + ' · ' + T('Hoogste tegel {n}', { n: S.hoogsteTegel(spel) }) + ' · ' + T('Record {n}', { n: record() }),
        [['↻ ' + T('Nieuw spel'), nieuwPotje], ...(spel.terug > 0 && eerder.length ? [[T('↶ Zet terug ({n})', { n: spel.terug }), neemTerug]] : [])]), 450)
    }
  }

  // ---- besturen: vegen, toetsen (en een controller via controller.js) ----
  const TOETS = { ArrowUp: 'boven', ArrowRight: 'rechts', ArrowDown: 'onder', ArrowLeft: 'links', w: 'boven', d: 'rechts', s: 'onder', a: 'links', W: 'boven', D: 'rechts', S: 'onder', A: 'links' }
  const toets = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (laagOpen() && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { laag.querySelector('.rij button')?.click(); e.preventDefault(); return }
    if ((e.key === 'u' || e.key === 'U') && !laagOpen()) { neemTerug(); return }
    const r = TOETS[e.key]
    if (r) { e.preventDefault(); if (!e.repeat) schuif(r) }
  }
  window.addEventListener('keydown', toets)
  let veeg = null
  doos.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; veeg = { x: e.clientX, y: e.clientY, id: e.pointerId } })
  const veegKlaar = e => {
    if (!veeg || e.pointerId !== veeg.id) return
    const dx = e.clientX - veeg.x, dy = e.clientY - veeg.y
    veeg = null
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
    schuif(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'rechts' : 'links') : (dy > 0 ? 'onder' : 'boven'))
  }
  doos.addEventListener('pointerup', veegKlaar)
  doos.addEventListener('pointercancel', () => { veeg = null })
  doos.querySelector('.t48-hulp').onclick = e => { e.stopPropagation(); toonRegels() }
  terugKnop.onclick = e => { e.stopPropagation(); if (!laagOpen()) neemTerug() }
  doos.querySelector('.t48-opnieuw').onclick = e => { e.stopPropagation(); vraagOpnieuw() }
  const pauze = e => { gepauzeerd = !!(e.detail && e.detail.aan) }
  window.addEventListener('fibro-spel-pauze', pauze)
  // canvasmaat.js: het bord groeit mee met het scherm (ook als het vak op een iPhone bij het begin nog geen maat heeft)
  const volger = volgMaat(doos, maat)

  // opruimen als het spel dichtgaat (het potje blijft bewaard)
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); volger.stop()
    window.removeEventListener('keydown', toets); window.removeEventListener('fibro-spel-pauze', pauze)
  }, 1000)

  bewaarPotje(spel)
  if (spel.gewonnen && !spel.doorspelen) toonLaag(T('Je hebt 2048 gehaald! 🎉'), T('Je mag doorspelen voor meer punten.'),
    [[T('Doorspelen'), () => { spel = S.doorspelen(spel); bewaarPotje(spel); sluitLaag() }], ['↻ ' + T('Nieuw spel'), nieuwPotje]])
  // voor de browsertest: kijk mee en zet een bord neer
  window.__tegels2048 = { spel: () => spel, schuif, zet: (o) => { const n = S.laad(o); if (n) { spel = n; gemeld = false; eerder = []; for (const el of els.values()) el.remove(); els.clear(); teken(true) } } }
}
