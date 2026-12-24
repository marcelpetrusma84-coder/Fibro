// elematter-ui.js - het scherm van Elematter 🔮 (24 dec 2026, Marcel). Begonnen uit het arcade-sjabloon van Stekky Studio.
// De regels staan in elematter.js (omgezet uit Elematter van Jack Rugile, MIT, zie BIBLIOTHEKEN.txt). Het origineel
// tekende met HTML en CSS; hier tekenen we alles zelf op een canvas, in de stijl van het origineel (draaiende torens,
// gekleurde blokjes), met grote knoppen voor de telefoon.
//
// Op een staand scherm draait het veld een kwartslag (15 breed, 20 hoog), zodat de vakjes groot genoeg zijn om te tikken.
// Tik op een vrij vakje: bouwen. Tik op een toren: upgraden of verkopen. Onderin: ▶/⏸, de snelheid (×1, ×2, ×3) en
// "volgende golf nu" (met een bonus die langzaam minder wordt). Toetsen: pijltjes + Enter, 1-4 bouwen, U upgraden,
// V verkopen, P spelen/pauze, N volgende golf, S snelheid, Esc sluiten.
import * as E from './elematter.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Elematter': 'Elematter', 'Aarde': 'Earth', 'Water': 'Water', 'Lucht': 'Air', 'Vuur': 'Fire', 'Spelregels': 'Rules', 'Opnieuw': 'Play again',
  'Start': 'Start', 'Sluiten': 'Close', 'Terug naar het spel': 'Back to the game', 'Record {n}': 'Best {n}',
  'Golf {n}/{t}': 'Wave {n}/{t}', 'Volgende golf': 'Next wave', 'Volgende golf nu': 'Next wave now', 'Laatste golf': 'Last wave',
  'Bouw een toren': 'Build a tower', 'sterk tegen {x}': 'strong vs {x}', 'Schade': 'Damage', 'Bereik': 'Range', 'Snelheid': 'Speed',
  'Upgraden': 'Upgrade', 'Verkopen': 'Sell', 'Max': 'Max', 'Level {n}': 'Level {n}', 'maakt vijanden trager': 'slows enemies down',
  'Gewonnen!': 'You won!', 'Verloren': 'You lost', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  '{n} punten': '{n} points', '{g} van de {t} golven gehaald': '{g} of {t} waves survived',
  'Nog {l} levens en {s} scherven over.': '{l} lives and {s} fragments left.',
  'Druk op ▶ als je klaar bent': 'Press ▶ when you are ready', 'Pauze': 'Paused', 'Te duur': 'Too expensive',
  'Hou de vijanden tegen met torens van de vier elementen: aarde, water, lucht en vuur. Overleef 20 golven!':
    'Stop the enemies with towers of the four elements: earth, water, air and fire. Survive 20 waves!',
  'Bouw eerst een paar torens langs het pad. Druk dan op ▶.': 'First build a few towers along the path. Then press ▶.',
  'Vijanden lopen over het pad. Komt er een aan het eind, dan ben je een leven kwijt. Na 13 levens is het voorbij.':
    'Enemies walk along the path. If one reaches the end, you lose a life. After 13 lives it is over.',
  'Tik op een vrij vakje om een toren te bouwen. Een toren schiet vanzelf op vijanden in de buurt. Elk element is 50% sterker tegen één ander: aarde tegen lucht, lucht tegen water, water tegen vuur en vuur tegen aarde. Water maakt vijanden ook trager.':
    'Tap a free square to build a tower. A tower shoots enemies nearby by itself. Each element is 50% stronger against one other: earth against air, air against water, water against fire and fire against earth. Water also slows enemies down.',
  'Elke vijand die je verslaat, geeft scherven. Daarmee bouw je meer torens, of tik je op een toren om hem te upgraden (2 keer) of te verkopen (je krijgt 75% terug).':
    'Every enemy you defeat gives fragments. Use them to build more towers, or tap a tower to upgrade it (twice) or sell it (you get 75% back).',
  'Met "volgende golf nu" komt de volgende golf meteen, en krijg je een bonus: hoe sneller, hoe meer. Elke 5 golven komt er een baas. Met ×2 en ×3 gaat alles sneller.':
    'With "next wave now" the next wave comes right away and you get a bonus: the sooner, the more. Every 5 waves a boss comes. With ×2 and ×3 everything goes faster.',
  'Punten: 100 per golf die je haalt. Win je, dan krijg je er 100 per leven en al je scherven bij.':
    'Points: 100 per wave you survive. If you win, you also get 100 per life and all your fragments.',
  'Gebaseerd op Elematter van Jack Rugile (MIT-licentie).': 'Based on Elematter by Jack Rugile (MIT licence).',
})

const NAAM = { e: 'Aarde', w: 'Water', a: 'Lucht', f: 'Vuur' }
const KLEUR = { e: 'hsl(120,90%,60%)', w: 'hsl(200,90%,60%)', a: 'hsl(60,90%,60%)', f: 'hsl(0,90%,60%)' }
const DONKER = { e: 'hsl(120,60%,22%)', w: 'hsl(200,60%,24%)', a: 'hsl(60,55%,24%)', f: 'hsl(0,60%,26%)' }
const ICOON = { e: '🌿', w: '💧', a: '🌪️', f: '🔥' }
const TOETS = { 1: 'e', 2: 'w', 3: 'a', 4: 'f' }

const GELUID = {
  bouw: () => { toon(330, 0.08, { type: 'triangle', luid: 0.05 }); toon(495, 0.1, { type: 'triangle', luid: 0.05, wacht: 0.06 }) },
  upgrade: () => { toon(440, 0.08, { luid: 0.05 }); toon(660, 0.08, { luid: 0.05, wacht: 0.07 }); toon(880, 0.12, { luid: 0.05, wacht: 0.14 }) },
  verkoop: () => toon(520, 0.12, { type: 'triangle', naar: 260, luid: 0.05 }),
  schiet: { e: () => toon(140, 0.06, { type: 'square', naar: 90, luid: 0.012 }), w: () => ruis(0.07, { van: 3000, naar: 1200, q: 4, luid: 0.05 }),
    a: () => ruis(0.09, { van: 6000, naar: 2500, q: 1, luid: 0.04 }), f: () => ruis(0.1, { soort: 'lowpass', van: 1800, naar: 300, luid: 0.08 }) },
  dood: (baas) => baas ? (ruis(0.8, { soort: 'lowpass', van: 1200, naar: 60, luid: 0.4 }), toon(110, 0.7, { naar: 40, luid: 0.14 })) : toon(620, 0.06, { type: 'triangle', naar: 900, luid: 0.025 }),
  leven: () => toon(220, 0.25, { type: 'sawtooth', naar: 110, luid: 0.05 }),
  golf: () => { toon(392, 0.12, { luid: 0.05 }); toon(523, 0.18, { luid: 0.05, wacht: 0.1 }) },
  nee: () => toon(150, 0.14, { type: 'square', luid: 0.025 }),
}

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🔮 ' + T('Elematter') // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)

  inhoud.innerHTML = `<style>
    .elw{position:absolute;inset:0;background:#1a0a2e;color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding-top:58px;box-sizing:border-box;font-family:inherit}
    .elw-kop{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;padding:0 8px 4px;font-weight:800;font-size:16px}
    .elw-kop span{background:#2a1450;border-radius:12px;padding:6px 10px;white-space:nowrap}
    .elw-volgend{font-size:13px;opacity:.9;min-height:18px;padding-bottom:4px;display:flex;gap:8px;align-items:center}
    .elw-volgend b{display:inline-flex;align-items:center;gap:3px}
    .elw-volgend i{display:inline-block;width:10px;height:10px;border-radius:2px}
    .elw-veld{position:relative;flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
    .elw-veld canvas{display:block;touch-action:none;border-radius:6px}
    .elw-balk{display:flex;gap:8px;padding:8px;width:100%;max-width:640px;box-sizing:border-box;justify-content:center}
    .elw-balk button,.elw-knop{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:17px;min-height:52px;padding:0 14px}
    .elw-balk button:disabled,.elw-knop:disabled{opacity:.4}
    .elw-balk .elw-vroeg{flex:1;font-size:15px;line-height:1.1}
    .elw-balk .elw-speel.pols{animation:elwpols 1.1s ease-in-out infinite}
    @keyframes elwpols{50%{box-shadow:0 0 0 6px #c084fc66}}
    .elw-paneel{position:absolute;left:0;right:0;bottom:0;background:#24103f;border-radius:18px 18px 0 0;padding:12px 12px 14px;box-shadow:0 -4px 20px #0008;display:none;z-index:3;max-width:640px;margin:0 auto}
    .elw-paneel.boven{top:58px;bottom:auto;border-radius:0 0 18px 18px;box-shadow:0 4px 20px #0008}
    .elw-paneel h3{margin:0 0 8px;font-size:18px;display:flex;justify-content:space-between;align-items:center;gap:8px}
    .elw-paneel h3 button{min-height:40px;min-width:40px;border:0;border-radius:12px;background:#3a1d66;color:#fff;font-size:18px}
    .elw-keus{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .elw-keus button{border:0;border-radius:14px;background:#3a1d66;color:#fff;font:inherit;text-align:left;padding:8px 10px;min-height:76px;display:flex;flex-direction:column;gap:3px;border-left:6px solid var(--k)}
    .elw-keus button:disabled{opacity:.45}
    .elw-keus .n{font-weight:800;font-size:16px;display:flex;justify-content:space-between;gap:6px}
    .elw-keus .s{font-size:12px;opacity:.85}
    .elw-meter{display:flex;gap:3px;align-items:center;font-size:11px;opacity:.85}
    .elw-meter i{display:inline-block;width:12px;height:5px;border-radius:2px;background:#ffffff33}
    .elw-meter i.aan{background:var(--k)}
    .elw-stats{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:15px;margin-bottom:10px}
    .elw-stats b{opacity:.8;font-weight:600}
    .elw-rij{display:flex;gap:8px}.elw-rij button{flex:1}
    .elw-laag{position:absolute;inset:0;background:rgba(26,10,46,.9);display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:70px 22px 22px;text-align:center;z-index:5;box-sizing:border-box;overflow:auto}
    .elw-laag h2{margin:0;font-size:28px}
    .elw-laag p{margin:0;opacity:.92;max-width:460px;line-height:1.45;white-space:pre-line}
    .elw-laag .rij{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  </style>
  <div class="elw">
    <div class="elw-kop"><span class="elw-levens"></span><span class="elw-scherven"></span><span class="elw-golf"></span></div>
    <div class="elw-volgend"></div>
    <div class="elw-veld"><canvas></canvas></div>
    <div class="elw-balk"><button type="button" class="elw-speel">▶</button><button type="button" class="elw-snel">×1</button><button type="button" class="elw-vroeg"></button><button type="button" class="elw-hulp">❓</button></div>
    <div class="elw-paneel"></div>
    <div class="elw-laag"><h2></h2><p></p><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.elw'), veld = doos.querySelector('.elw-veld'), canvas = veld.querySelector('canvas'), ctx = canvas.getContext('2d')
  const paneel = doos.querySelector('.elw-paneel'), laag = doos.querySelector('.elw-laag')
  const knopSpeel = doos.querySelector('.elw-speel'), knopSnel = doos.querySelector('.elw-snel'), knopVroeg = doos.querySelector('.elw-vroeg')
  doos.querySelector('.elw-hulp').setAttribute('aria-label', T('Spelregels'))

  let spel = null, snelheid = 1, gepauzeerd = false, voorbij = false, gemeld = false
  let staand = false, vak = 24, achtergrond = null, keuze = null, cursor = { k: 3, r: 3 }, toonCursor = false
  let deeltjes = [], teksten = [], beeld = 0, raf = 0

  // ——— veld: logisch (k, r) ↔ scherm. Staand: een kwartslag gedraaid (kolom ↔ rij). ———
  const breedVakken = () => staand ? E.RIJEN : E.KOLOMMEN, hoogVakken = () => staand ? E.KOLOMMEN : E.RIJEN
  const naarScherm = (x, y) => staand ? [y * vak / E.VAK, x * vak / E.VAK] : [x * vak / E.VAK, y * vak / E.VAK]
  const hoekScherm = h => staand ? Math.atan2(Math.cos(h), Math.sin(h)) : h
  const vakVanScherm = (sx, sy) => { const c = Math.floor(sx / vak), r = Math.floor(sy / vak); return staand ? { k: r, r: c } : { k: c, r } }

  function maat() {
    const r = veld.getBoundingClientRect()
    const w = Math.max(100, r.width - 8), h = Math.max(100, r.height - 4)
    const liggend = Math.floor(Math.min(w / E.KOLOMMEN, h / E.RIJEN)), rechtop = Math.floor(Math.min(w / E.RIJEN, h / E.KOLOMMEN))
    staand = rechtop > liggend
    vak = Math.max(10, Math.min(48, staand ? rechtop : liggend))
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const bw = breedVakken() * vak, bh = hoogVakken() * vak
    canvas.width = bw * dpr; canvas.height = bh * dpr; canvas.style.width = bw + 'px'; canvas.style.height = bh + 'px'
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    achtergrond = tekenAchtergrond(bw, bh, dpr)
  }

  function tekenAchtergrond(bw, bh, dpr) {
    const c = document.createElement('canvas'); c.width = bw * dpr; c.height = bh * dpr
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = '#0d0618'; g.fillRect(0, 0, bw, bh)
    for (let k = 0; k < E.KOLOMMEN; k++) for (let r = 0; r < E.RIJEN; r++) {
      const [x, y] = naarScherm(k * E.VAK, r * E.VAK)
      if (E.isPad(k, r)) { g.fillStyle = '#3b2a55'; g.fillRect(x, y, vak, vak) }
      else { g.fillStyle = (k + r) % 2 ? '#1c0f30' : '#190d2b'; g.fillRect(x + 1, y + 1, vak - 2, vak - 2) }
    }
    // de lijn van het pad, met begin en eind
    g.strokeStyle = '#ffffff22'; g.lineWidth = Math.max(2, vak * 0.12); g.setLineDash([vak * 0.25, vak * 0.25]); g.beginPath()
    E.PAD.forEach(([k, r], i) => { const [x, y] = naarScherm(k * E.VAK + E.VAK / 2, r * E.VAK + E.VAK / 2); i ? g.lineTo(x, y) : g.moveTo(x, y) })
    g.stroke(); g.setLineDash([])
    const eind = E.PAD[E.PAD.length - 1], [ex, ey] = naarScherm(eind[0] * E.VAK + E.VAK / 2, Math.min(E.RIJEN - 1, eind[1]) * E.VAK + E.VAK / 2)
    g.fillStyle = '#ff4d6d'; g.font = `${Math.round(vak * 0.7)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('❤️', ex, ey)
    return c
  }

  // ——— tekenen ———
  function tekenToren(t, nu) {
    const [x, y] = naarScherm(t.cx, t.cy), s = vak / E.VAK
    const geselecteerd = keuze && keuze.toren === t
    if (geselecteerd) { ctx.fillStyle = KLEUR[t.soort].replace('hsl', 'hsla').replace(')', ',0.12)'); ctx.strokeStyle = KLEUR[t.soort]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, t.rng * s, 0, 7); ctx.fill(); ctx.stroke() }
    // voet (draait langzaam), loop (naar het doel), kern (klopt)
    ctx.save(); ctx.translate(x, y)
    ctx.save(); ctx.rotate(-nu * 0.025); ctx.fillStyle = DONKER[t.soort]; const v = 15 * s; ctx.fillRect(-v, -v, v * 2, v * 2); ctx.restore()
    ctx.save(); ctx.rotate(hoekScherm(t.hoek)); ctx.fillStyle = '#e9e3f5'; ctx.fillRect(0, -3.5 * s, 18 * s, 7 * s); ctx.restore()
    ctx.fillStyle = '#2a1450'; ctx.beginPath(); ctx.arc(0, 0, 10 * s, 0, 7); ctx.fill()
    const klop = t.doel ? 0.75 + Math.sin(nu * 0.75) * 0.12 : 0.55 + Math.sin(nu / 30) * 0.15
    ctx.fillStyle = KLEUR[t.soort]; ctx.beginPath(); ctx.arc(0, 0, 8 * s * klop, 0, 7); ctx.fill()
    ctx.restore()
    // level-streepjes
    for (let i = 0; i <= t.level; i++) { ctx.fillStyle = KLEUR[t.soort]; const [lx, ly] = naarScherm(t.cx - 12 + i * 9, t.cy + 17); ctx.fillRect(lx - 3 * s, ly - 1.5 * s, 6 * s, 3 * s) }
    if (E.kanUpgraden(spel, t)) { ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(11 * s + 4)}px sans-serif`; ctx.textAlign = 'center'; const [ux, uy] = naarScherm(t.cx + 14, t.cy - 14); ctx.fillText('▲', ux, uy + 4) }
  }
  function tekenVijand(v) {
    const [x, y] = naarScherm(v.cx, v.cy), s = vak / E.VAK, g = v.grootte * s
    ctx.save(); ctx.translate(x, y); ctx.rotate(hoekScherm(v.draai) + Math.PI / 4)
    ctx.fillStyle = v.geraakt ? '#fff' : KLEUR[v.soort]; ctx.fillRect(-g / 2, -g / 2, g, g)
    const binnen = g * 0.7 * Math.max(0, v.hp / v.hpTotaal)
    ctx.fillStyle = DONKER[v.soort]; ctx.fillRect(-binnen / 2, -binnen / 2, binnen, binnen)
    if (v.traag) { ctx.strokeStyle = 'hsl(200,90%,75%)'; ctx.lineWidth = 2; ctx.strokeRect(-g / 2 - 2, -g / 2 - 2, g + 4, g + 4) }
    ctx.restore()
    if (v.baas) { const b = 30 * s; ctx.fillStyle = '#000a'; ctx.fillRect(x - b / 2, y - g - 6, b, 4); ctx.fillStyle = KLEUR[v.soort]; ctx.fillRect(x - b / 2, y - g - 6, b * Math.max(0, v.hp / v.hpTotaal), 4) }
  }
  function teken() {
    beeld++
    const bw = breedVakken() * vak, bh = hoogVakken() * vak
    ctx.clearRect(0, 0, bw, bh)
    if (achtergrond) ctx.drawImage(achtergrond, 0, 0, bw, bh)
    if (!spel) return
    // gekozen vakje
    const plek = keuze ? keuze : (toonCursor ? cursor : null)
    if (plek) {
      const [x, y] = naarScherm(plek.k * E.VAK, plek.r * E.VAK)
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash(keuze ? [] : [4, 3]); ctx.strokeRect(x + 1.5, y + 1.5, vak - 3, vak - 3); ctx.setLineDash([])
      if (keuze && keuze.bouwen && keuze.soort) { const [cx, cy] = naarScherm(plek.k * E.VAK + E.VAK / 2, plek.r * E.VAK + E.VAK / 2); ctx.strokeStyle = KLEUR[keuze.soort]; ctx.beginPath(); ctx.arc(cx, cy, E.TORENS[keuze.soort].stats[0].rng * vak / E.VAK, 0, 7); ctx.stroke() }
    }
    const nu = spel.tik
    for (const t of spel.torens) tekenToren(t, beeld)
    for (const v of spel.vijanden) tekenVijand(v)
    for (const b of spel.kogels) {
      const [x, y] = naarScherm(b.x + 3, b.y + 3), g = 6 * vak / E.VAK
      ctx.save(); ctx.translate(x, y); ctx.rotate(hoekScherm(b.hoek) + Math.PI / 4); ctx.fillStyle = KLEUR[b.soort]; ctx.fillRect(-g / 2, -g / 2, g, g); ctx.restore()
    }
    deeltjes = deeltjes.filter(d => (d.t -= 1) > 0)
    for (const d of deeltjes) { d.x += d.vx; d.y += d.vy; d.vx *= 0.94; d.vy *= 0.94; ctx.globalAlpha = Math.min(1, d.t / 20); ctx.fillStyle = d.kleur; ctx.fillRect(d.x - d.g / 2, d.y - d.g / 2, d.g, d.g) }
    teksten = teksten.filter(d => (d.t -= 1) > 0)
    ctx.font = `bold ${Math.max(11, Math.round(vak * 0.45))}px sans-serif`; ctx.textAlign = 'center'
    for (const d of teksten) { d.y -= 0.5; ctx.globalAlpha = Math.min(1, d.t / 20); ctx.fillStyle = d.kleur; ctx.fillText(d.tekst, d.x, d.y) }
    ctx.globalAlpha = 1
    if (spel.begonnen && !spel.bezig && !voorbij) {
      ctx.fillStyle = '#0008'; ctx.fillRect(0, bh / 2 - 22, bw, 44); ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('⏸ ' + T('Pauze'), bw / 2, bh / 2); ctx.textBaseline = 'alphabetic'
    }
    void nu
  }

  function knal(x, y, kleur, n, baas) {
    const [sx, sy] = naarScherm(x, y)
    for (let i = 0; i < n; i++) { const h = Math.random() * 7, v = (baas ? 3 : 1.6) * (0.4 + Math.random()); deeltjes.push({ x: sx, y: sy, vx: Math.cos(h) * v, vy: Math.sin(h) * v, t: 26 + Math.random() * 20, g: Math.max(2, vak * 0.12), kleur }) }
  }

  // ——— de knoppen, de kop en de panelen ———
  let laatsteKop = ''
  function werkKopBij() {
    if (!spel) return
    const kop = [spel.levens, Math.floor(spel.scherven), spel.golf, spel.bezig, Math.ceil(spel.vroegBonus), snelheid, spel.wachtend.length].join('|')
    if (kop === laatsteKop) return
    laatsteKop = kop
    doos.querySelector('.elw-levens').textContent = '❤️ ' + Math.max(0, spel.levens)
    doos.querySelector('.elw-scherven').textContent = '💠 ' + Math.floor(spel.scherven)
    doos.querySelector('.elw-golf').textContent = '🌊 ' + T('Golf {n}/{t}', { n: spel.golf, t: E.GOLVEN.length })
    const volg = doos.querySelector('.elw-volgend')
    if (spel.wachtend.length) {
      const t = E.telGolf(spel.golf)
      volg.innerHTML = ''
      volg.append(T('Volgende golf') + ':')
      for (const s of E.ELEMENTEN) if (t[s]) { const b = document.createElement('b'); b.innerHTML = `<i style="background:${KLEUR[s]}"></i>`; b.append(String(t[s])); b.title = T(NAAM[s]); volg.appendChild(b) }
      if (t.baas) volg.append(' 👑')
    } else volg.textContent = T('Laatste golf')
    knopSpeel.textContent = spel.bezig ? '❚❚' : '▶'
    knopSpeel.setAttribute('aria-label', spel.bezig ? T('Pauze') : T('Start'))
    knopSpeel.classList.toggle('pols', !spel.begonnen && spel.torens.length > 0)
    knopSnel.textContent = '×' + snelheid
    knopVroeg.disabled = !spel.bezig || !spel.wachtend.length
    knopVroeg.textContent = spel.wachtend.length ? '» ' + T('Volgende golf nu') + (spel.bezig ? ' +' + Math.ceil(spel.vroegBonus) : '') : T('Laatste golf')
    if (keuze) vulPaneel()
  }

  function meter(label, n, kleur) { return `<span class="elw-meter" style="--k:${kleur}">${label} <i class="${n >= 1 ? 'aan' : ''}"></i><i class="${n >= 2 ? 'aan' : ''}"></i><i class="${n >= 3 ? 'aan' : ''}"></i></span>` }
  function vulPaneel() {
    if (!keuze) return
    const kop = (tekst) => { const h = document.createElement('h3'); h.append(tekst); const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', T('Sluiten')); x.onclick = e => { e.stopPropagation(); sluitPaneel() }; h.appendChild(x); return h }
    paneel.innerHTML = ''
    if (keuze.bouwen) {
      paneel.appendChild(kop(T('Bouw een toren')))
      const rooster = document.createElement('div'); rooster.className = 'elw-keus'
      E.ELEMENTEN.forEach((s, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--k', KLEUR[s]); b.dataset.element = s
        const m = E.METERS[s]
        b.innerHTML = `<span class="n"><span>${ICOON[s]} ${T(NAAM[s])}</span><span>💠 ${E.prijs(s)}</span></span>` +
          `<span class="s">${T('sterk tegen {x}', { x: T(NAAM[E.TORENS[s].sterk]).toLowerCase() })}${s === 'w' ? ' · ' + T('maakt vijanden trager') : ''}</span>` +
          `<span style="display:flex;gap:8px;flex-wrap:wrap">${meter(T('Schade'), m.dmg, KLEUR[s])}${meter(T('Bereik'), m.rng, KLEUR[s])}${meter(T('Snelheid'), m.rte, KLEUR[s])}</span>`
        b.setAttribute('aria-label', `${i + 1}: ${T(NAAM[s])}, ${E.prijs(s)}`)
        b.disabled = spel.scherven < E.prijs(s)
        b.onpointerenter = () => { keuze.soort = s }
        b.onclick = e => { e.stopPropagation(); bouwHier(s) }
        rooster.appendChild(b)
      })
      paneel.appendChild(rooster)
    } else {
      const t = keuze.toren, s = E.TORENS[t.soort].stats, nu = s[t.level], volgend = s[t.level + 1]
      paneel.appendChild(kop(`${ICOON[t.soort]} ${T(NAAM[t.soort])} · ${T('Level {n}', { n: t.level + 1 })}`))
      const st = document.createElement('div'); st.className = 'elw-stats'
      const rij = (label, a, b) => `<b>${label}</b><span>${a}${b != null ? ' → ' + b : ''}</span>`
      st.innerHTML = rij(T('Schade'), nu.dmg, volgend && volgend.dmg) + rij(T('Bereik'), nu.rng, volgend && volgend.rng) + rij(T('Snelheid'), 60 - nu.rte, volgend && 60 - volgend.rte) +
        `<b></b><span style="opacity:.8">${T('sterk tegen {x}', { x: T(NAAM[E.TORENS[t.soort].sterk]).toLowerCase() })}</span>`
      paneel.appendChild(st)
      const r = document.createElement('div'); r.className = 'elw-rij'
      const up = document.createElement('button'); up.type = 'button'; up.className = 'elw-knop elw-upgrade'
      up.textContent = volgend ? `▲ ${T('Upgraden')} · ${volgend.cst}` : T('Max')
      up.disabled = !E.kanUpgraden(spel, t)
      up.onclick = e => { e.stopPropagation(); doeUpgrade() }
      const weg = document.createElement('button'); weg.type = 'button'; weg.className = 'elw-knop elw-verkoop'; weg.style.background = '#3a1d66'
      weg.textContent = `${T('Verkopen')} +${E.terugwaarde(t)}`
      weg.onclick = e => { e.stopPropagation(); doeVerkoop() }
      r.append(up, weg); paneel.appendChild(r)
    }
    // ligt het vakje onderin, dan komt het paneel bovenin (anders zit het vakje eronder)
    const [, py] = naarScherm(keuze.k * E.VAK + E.VAK / 2, keuze.r * E.VAK + E.VAK / 2), cr = canvas.getBoundingClientRect(), dr = doos.getBoundingClientRect()
    paneel.classList.toggle('boven', cr.top + py - dr.top > dr.height * 0.55)
    paneel.style.display = 'block'
  }
  function openVak(k, r) {
    if (voorbij || !spel) return
    if (k < 0 || r < 0 || k >= E.KOLOMMEN || r >= E.RIJEN) return
    const t = E.torenOp(spel, k, r)
    if (t) { keuze = { k, r, toren: t }; kaartGeluid.tik() }
    else if (E.magBouwen(spel, k, r)) { keuze = { k, r, bouwen: true, soort: null }; kaartGeluid.tik() }
    else { sluitPaneel(); return }
    cursor = { k, r }
    vulPaneel()
  }
  function sluitPaneel() { keuze = null; paneel.style.display = 'none'; paneel.innerHTML = '' }
  function bouwHier(s) {
    if (!keuze || !keuze.bouwen) return
    const t = E.bouw(spel, keuze.k, keuze.r, s)
    if (!t) { GELUID.nee(); tril(20); return }
    tril(12); sluitPaneel(); werkKopBij()
  }
  function doeUpgrade() { if (keuze && keuze.toren && E.upgrade(spel, keuze.toren)) { tril(12); werkKopBij() } else { GELUID.nee() } }
  function doeVerkoop() { if (keuze && keuze.toren && E.verkoop(spel, keuze.toren)) { tril(15); sluitPaneel(); werkKopBij() } }

  function speelPauze() {
    if (!spel || voorbij) return
    ontgrendel()
    const eerste = !spel.begonnen
    E.startStop(spel)
    if (!eerste) kaartGeluid.tik()
    werkKopBij()
  }
  function wisselSnelheid() { snelheid = snelheid % 3 + 1; kaartGeluid.tik(); werkKopBij() }
  function vroeg() { if (spel && E.stuurVroeg(spel)) tril(10); werkKopBij() }
  knopSpeel.onclick = e => { e.stopPropagation(); speelPauze() }
  knopSnel.onclick = e => { e.stopPropagation(); wisselSnelheid() }
  knopVroeg.onclick = e => { e.stopPropagation(); vroeg() }

  canvas.addEventListener('pointerdown', e => {
    if (laagOpen()) return
    ontgrendel()
    const r = canvas.getBoundingClientRect(), p = vakVanScherm(e.clientX - r.left, e.clientY - r.top)
    toonCursor = false
    if (keuze && keuze.k === p.k && keuze.r === p.r) { sluitPaneel(); return }
    openVak(p.k, p.r)
  })

  // ——— gebeurtenissen: geluid, trillen, deeltjes ———
  let schietGeluid = 0
  function verwerk() {
    for (const g of E.gebeurtenissen(spel)) {
      if (g.soort === 'bouw') GELUID.bouw()
      else if (g.soort === 'upgrade') GELUID.upgrade()
      else if (g.soort === 'verkoop') GELUID.verkoop()
      else if (g.soort === 'schiet') { if (performance.now() - schietGeluid > 70) { schietGeluid = performance.now(); GELUID.schiet[g.element]() } }
      else if (g.soort === 'raak') knal(g.x, g.y, KLEUR[g.element], 3)
      else if (g.soort === 'dood') { knal(g.x, g.y, KLEUR[g.element], g.baas ? 50 : 12, g.baas); GELUID.dood(g.baas); if (g.baas) tril([40, 30, 60]); const [x, y] = naarScherm(g.x, g.y); teksten.push({ x, y, tekst: '+' + g.waarde, kleur: '#c084fc', t: 45 }) }
      else if (g.soort === 'leven') { GELUID.leven(); tril(60) }
      else if (g.soort === 'golf') { if (g.golf > 1) GELUID.golf() }
      else if (g.soort === 'gewonnen' || g.soort === 'verloren') einde()
    }
  }

  function einde() {
    if (gemeld) return
    gemeld = true; voorbij = true; sluitPaneel()
    const p = E.punten(spel), oud = record()
    if (p > 0 && solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(p)
    if (spel.gewonnen) { kaartGeluid.win(); tril([30, 40, 30, 40, 80]) } else { kaartGeluid.verlies(); tril([80, 60, 80]) }
    const regels = [T('{n} punten', { n: p }), T('{g} van de {t} golven gehaald', { g: E.golvenKlaar(spel), t: E.GOLVEN.length })]
    if (spel.gewonnen) regels.push(T('Nog {l} levens en {s} scherven over.', { l: spel.levens, s: Math.floor(spel.scherven) }))
    regels.push(T('Record {n}', { n: Math.max(oud, p) }))
    setTimeout(() => {
      if (!doos.isConnected) return
      toonLaag(p > oud && p > 0 ? T('🏆 Nieuw record: {n}!', { n: p }) : spel.gewonnen ? '🏆 ' + T('Gewonnen!') : T('Verloren'), regels.join('\n'), [['↻ ' + T('Opnieuw'), nieuw]])
    }, 900)
  }

  // ——— lagen (start, regels, einde) ———
  function toonLaag(kop, tekst, knoppen) {
    laag.querySelector('h2').textContent = kop
    laag.querySelector('p').textContent = tekst
    const rij = laag.querySelector('.rij'); rij.innerHTML = ''
    for (const [label, doe] of knoppen) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'elw-knop'; b.textContent = label
      b.onclick = e => { e.stopPropagation(); ontgrendel(); doe() }
      rij.appendChild(b)
    }
    laag.style.display = 'flex'
  }
  const sluitLaag = () => { laag.style.display = 'none' }
  const laagOpen = () => laag.style.display === 'flex'
  let wasBezig = false
  function toonRegels() {
    wasBezig = !!(spel && spel.bezig)
    if (wasBezig) E.startStop(spel)
    toonLaag('❓ ' + T('Spelregels'), [
      T('Vijanden lopen over het pad. Komt er een aan het eind, dan ben je een leven kwijt. Na 13 levens is het voorbij.'),
      T('Tik op een vrij vakje om een toren te bouwen. Een toren schiet vanzelf op vijanden in de buurt. Elk element is 50% sterker tegen één ander: aarde tegen lucht, lucht tegen water, water tegen vuur en vuur tegen aarde. Water maakt vijanden ook trager.'),
      T('Elke vijand die je verslaat, geeft scherven. Daarmee bouw je meer torens, of tik je op een toren om hem te upgraden (2 keer) of te verkopen (je krijgt 75% terug).'),
      T('Met "volgende golf nu" komt de volgende golf meteen, en krijg je een bonus: hoe sneller, hoe meer. Elke 5 golven komt er een baas. Met ×2 en ×3 gaat alles sneller.'),
      T('Punten: 100 per golf die je haalt. Win je, dan krijg je er 100 per leven en al je scherven bij.'),
      T('Gebaseerd op Elematter van Jack Rugile (MIT-licentie).'),
    ].join('\n\n'), [[voorbij ? '↻ ' + T('Opnieuw') : T('Terug naar het spel'), () => { if (voorbij) nieuw(); else { sluitLaag(); if (wasBezig && spel && !spel.bezig) E.startStop(spel); werkKopBij() } }]])
  }
  doos.querySelector('.elw-hulp').onclick = e => { e.stopPropagation(); toonRegels() }

  function nieuw() {
    sluitLaag(); sluitPaneel()
    spel = E.nieuwSpel(); voorbij = false; gemeld = false; snelheid = 1; deeltjes = []; teksten = []; laatsteKop = ''
    werkKopBij()
  }

  // ——— toetsen ———
  const toets = e => {
    if (!doos.isConnected) return
    if (laagOpen()) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { const b = laag.querySelector('.rij button'); if (b) { b.click(); e.preventDefault() } } return }
    const k = e.key
    const pijl = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]
    if (pijl) {
      // op het scherm bewegen: staand is het veld gedraaid
      const [dx, dy] = staand ? [pijl[1], pijl[0]] : pijl
      cursor = { k: Math.max(0, Math.min(E.KOLOMMEN - 1, cursor.k + dx)), r: Math.max(0, Math.min(E.RIJEN - 1, cursor.r + dy)) }
      toonCursor = true; if (keuze) sluitPaneel(); e.preventDefault(); return
    }
    if (k === 'Enter' || k === ' ') { if (keuze) sluitPaneel(); else { toonCursor = true; openVak(cursor.k, cursor.r) } e.preventDefault(); return }
    if (k === 'Escape') { if (keuze) { sluitPaneel(); e.preventDefault() } return }
    if (TOETS[k] && keuze && keuze.bouwen) { bouwHier(TOETS[k]); e.preventDefault(); return }
    const l = k.toLowerCase()
    if (l === 'u' && keuze && keuze.toren) { doeUpgrade(); e.preventDefault() }
    else if (l === 'v' && keuze && keuze.toren) { doeVerkoop(); e.preventDefault() }
    else if (l === 'p') { speelPauze(); e.preventDefault() }
    else if (l === 'n') { vroeg(); e.preventDefault() }
    else if (l === 's') { wisselSnelheid(); e.preventDefault() }
  }
  window.addEventListener('keydown', toets, true)

  // pauze via het ☰-menu
  const pauze = e => { gepauzeerd = !!(e.detail && e.detail.aan) }
  window.addEventListener('fibro-spel-pauze', pauze)
  const opnieuwMaat = () => { if (doos.isConnected) maat() }
  window.addEventListener('resize', opnieuwMaat)

  // ——— de lus: 60 tikken per seconde, ×2 en ×3 doen er meer per keer ———
  let vorige = performance.now(), rest = 0
  const lus = (nu) => {
    if (!doos.isConnected) { cleanup(); return }
    const dt = Math.min(100, nu - vorige); vorige = nu
    if (spel && spel.bezig && !gepauzeerd && !laagOpen()) {
      rest += dt * 60 / 1000
      let stappen = Math.min(6, Math.floor(rest)); rest -= stappen
      for (let i = 0; i < stappen * snelheid && spel.bezig; i++) E.stap(spel)
    } else rest = 0
    if (spel) { verwerk(); werkKopBij() }
    teken()
    raf = requestAnimationFrame(lus)
  }
  function cleanup() {
    cancelAnimationFrame(raf)
    window.removeEventListener('keydown', toets, true); window.removeEventListener('fibro-spel-pauze', pauze); window.removeEventListener('resize', opnieuwMaat)
  }

  nieuw()
  maat()
  raf = requestAnimationFrame(lus)
  toonLaag('🔮 ' + T('Elematter'), T('Hou de vijanden tegen met torens van de vier elementen: aarde, water, lucht en vuur. Overleef 20 golven!') + '\n\n' +
    T('Bouw eerst een paar torens langs het pad. Druk dan op ▶.') + '\n' + T('Record {n}', { n: record() }), [['▶ ' + T('Start'), sluitLaag]])

  // voor de browsertest
  window.__elematter = {
    spel: () => spel, E, staand: () => staand, vak: () => vak, voorbij: () => voorbij, open: openVak, keuze: () => keuze,
    // naar een vakje op het scherm (midden), in px t.o.v. het canvas
    plek: (k, r) => { const [x, y] = naarScherm(k * E.VAK + E.VAK / 2, r * E.VAK + E.VAK / 2); return { x, y } },
    vooruit: (n) => { for (let i = 0; i < n && spel.bezig; i++) E.stap(spel) },
  }
}
