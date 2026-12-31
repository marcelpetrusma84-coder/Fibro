// elematter-ui.js - het scherm van Elematter 🔮 (24 dec 2026, Marcel). Begonnen uit het arcade-sjabloon van Stekky Studio.
// De regels staan in elematter.js (omgezet uit Elematter van Jack Rugile, MIT, zie BIBLIOTHEKEN.txt). Het origineel
// tekende met HTML en CSS en gekleurde blokjes; Stekky heeft een eigen thema (getekend in elematter-teken.js): de wezens
// van de vier elementen willen het Hartkristal stelen. Grote knoppen voor de telefoon.
//
// Op een staand scherm draait het veld een kwartslag (15 breed, 20 hoog), zodat de vakjes groot genoeg zijn om te tikken.
// Tik op een vrij vakje: bouwen. Tik op een toren: upgraden of verkopen. Onderin: ▶/⏸, de snelheid (×1, ×2, ×3) en
// "volgende golf nu" (met een bonus die langzaam minder wordt). Toetsen: pijltjes + Enter, 1-4 bouwen, U upgraden,
// V verkopen, P spelen/pauze, N volgende golf, S snelheid, Esc sluiten.
import { schudElement } from './spelgevoel.js?v=1'
import * as E from './elematter.js?v=1'
import * as Teken from './elematter-teken.js?v=1'
import { kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { toon, ruis, ontgrendel } from './geluidmaker.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakSpelMuziek, MUZIEKREGEL } from './lusmuziek.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Elematter': 'Elematter', 'Aarde': 'Earth', 'Water': 'Water', 'Lucht': 'Air', 'Vuur': 'Fire', 'Spelregels': 'Rules', 'Opnieuw': 'Play again',
  'Start': 'Start', 'Sluiten': 'Close', 'Terug naar het spel': 'Back to the game', 'Record {n}': 'Best {n}',
  'Golf {n}/{t}': 'Wave {n}/{t}', 'Volgende golf': 'Next wave', 'Volgende golf nu': 'Next wave now', 'Laatste golf': 'Last wave',
  'Bouw een toren': 'Build a tower', 'sterk tegen {x}': 'strong vs {x}', 'Schade': 'Damage', 'Bereik': 'Range', 'Snelheid': 'Speed',
  'Upgraden': 'Upgrade', 'Verkopen': 'Sell', 'Max': 'Max', 'Level {n}': 'Level {n}', 'maakt wezens trager': 'slows creatures down',
  'Gewonnen!': 'You won!', 'Verloren': 'You lost', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  '{n} punten': '{n} points', '{g} van de {t} golven gehaald': '{g} of {t} waves survived',
  'Nog {l} levens en {s} scherven over.': '{l} lives and {s} fragments left.',
  'Druk op ▶ als je klaar bent': 'Press ▶ when you are ready', 'Pauze': 'Paused', 'Te duur': 'Too expensive',
  'De wezens van de vier elementen willen het Hartkristal stelen! Bouw torens van aarde, water, lucht en vuur langs de oude weg en hou 20 golven tegen.':
    'The creatures of the four elements want to steal the Heart Crystal! Build towers of earth, water, air and fire along the old road and hold off 20 waves.',
  'Bouw eerst een paar torens langs de weg. Druk dan op ▶.': 'First build a few towers along the road. Then press ▶.',
  'Modderklodders, waterdruppels, wolkjes en vuurvonkjes lopen over de weg naar het Hartkristal. Komt er een bij het kristal, dan ben je een leven kwijt. Na 13 levens is het voorbij.':
    'Mud blobs, water drops, little clouds and fire sparks walk along the road to the Heart Crystal. If one reaches the crystal, you lose a life. After 13 lives it is over.',
  'Tik op een vrij vakje om een toren te bouwen: een steenzuil (aarde), een fontein (water), een windmolentje (lucht) of een vuurschaal (vuur). Een toren schiet vanzelf op wezens in de buurt. Elk element is 50% sterker tegen één ander: aarde tegen lucht, lucht tegen water, water tegen vuur en vuur tegen aarde. Water maakt wezens ook trager.':
    'Tap a free square to build a tower: a stone pillar (earth), a fountain (water), a little windmill (air) or a fire bowl (fire). A tower shoots creatures nearby by itself. Each element is 50% stronger against one other: earth against air, air against water, water against fire and fire against earth. Water also slows creatures down.',
  'Elk wezen dat je verslaat, geeft scherven. Daarmee bouw je meer torens, of tik je op een toren om hem te upgraden (2 keer) of te verkopen (je krijgt 75% terug).':
    'Every creature you defeat gives fragments. Use them to build more towers, or tap a tower to upgrade it (twice) or sell it (you get 75% back).',
  'Met "volgende golf nu" komt de volgende golf meteen, en krijg je een bonus: hoe sneller, hoe meer. Elke 5 golven komt er een baas. Met ×2 en ×3 gaat alles sneller.':
    'With "next wave now" the next wave comes right away and you get a bonus: the sooner, the more. Every 5 waves a boss comes. With ×2 and ×3 everything goes faster.',
  'Punten: 100 per golf die je haalt. Win je, dan krijg je er 100 per leven en al je scherven bij.':
    'Points: 100 per wave you survive. If you win, you also get 100 per life and all your fragments.',
  'Gebaseerd op Elematter van Jack Rugile (MIT-licentie).': 'Based on Elematter by Jack Rugile (MIT licence).',
})

const NAAM = { e: 'Aarde', w: 'Water', a: 'Lucht', f: 'Vuur' }
const KLEUR = Teken.KLEUR
const ICOON = { e: '🌿', w: '💧', a: '🌪️', f: '🔥' }
const TOETS = { 1: 'e', 2: 'w', 3: 'a', 4: 'f' }

const GELUID = {
  bouw: () => { toon(330, 0.08, { type: 'triangle', luid: 0.05 }); toon(495, 0.1, { type: 'triangle', luid: 0.05, wacht: 0.06 }) },
  upgrade: () => { toon(440, 0.08, { luid: 0.05 }); toon(660, 0.08, { luid: 0.05, wacht: 0.07 }); toon(880, 0.12, { luid: 0.05, wacht: 0.14 }) },
  verkoop: () => toon(520, 0.12, { type: 'triangle', naar: 260, luid: 0.05 }),
  schiet: { e: () => toon(120, 0.09, { naar: 60, luid: 0.06 }), w: () => toon(480, 0.07, { naar: 980, luid: 0.035 }),
    a: () => ruis(0.09, { van: 6000, naar: 2500, q: 1, luid: 0.04 }), f: () => ruis(0.1, { soort: 'lowpass', van: 1800, naar: 300, luid: 0.08 }) },
  dood: (baas) => baas ? (ruis(0.8, { soort: 'lowpass', van: 1200, naar: 60, luid: 0.4 }), toon(110, 0.7, { naar: 40, luid: 0.14 })) : toon(620, 0.06, { type: 'triangle', naar: 900, luid: 0.025 }),
  leven: () => { toon(1320, 0.18, { type: 'triangle', naar: 660, luid: 0.05 }); ruis(0.15, { van: 5000, naar: 2000, q: 2, luid: 0.08 }) },
  golf: () => { toon(392, 0.12, { luid: 0.05 }); toon(523, 0.18, { luid: 0.05, wacht: 0.1 }) },
  nee: () => toon(150, 0.14, { type: 'square', luid: 0.025 }),
}

const MUZIEK = { kristal: 60, golf: 10, baas: 10 }   // tests/gen/spellen_muziek.py: hoe lang één rondje duurt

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
  let deeltjes = [], teksten = [], beeld = 0, raf = 0, kristalGeraakt = 0

  // ——— veld: logisch (k, r) ↔ scherm. Staand: een kwartslag gedraaid (kolom ↔ rij). ———
  const breedVakken = () => staand ? E.RIJEN : E.KOLOMMEN, hoogVakken = () => staand ? E.KOLOMMEN : E.RIJEN
  const naarScherm = (x, y) => staand ? [y * vak / E.VAK, x * vak / E.VAK] : [x * vak / E.VAK, y * vak / E.VAK]
  const hoekScherm = h => staand ? Math.atan2(Math.cos(h), Math.sin(h)) : h
  const vakVanScherm = (sx, sy) => { const c = Math.floor(sx / vak), r = Math.floor(sy / vak); return staand ? { k: r, r: c } : { k: c, r } }

  // canvasmaat.js: groeit mee met het scherm (de iPhone weet zijn echte maat soms pas na het starten)
  let volger = null
  function opMaat(r) {
    const w = Math.max(100, r.breed - 8), h = Math.max(100, r.hoog - 4)
    const liggend = Math.floor(Math.min(w / E.KOLOMMEN, h / E.RIJEN)), rechtop = Math.floor(Math.min(w / E.RIJEN, h / E.KOLOMMEN))
    staand = rechtop > liggend
    vak = Math.max(10, Math.min(48, staand ? rechtop : liggend))
    const dpr = r.dpr
    const bw = breedVakken() * vak, bh = hoogVakken() * vak
    canvas.width = bw * dpr; canvas.height = bh * dpr; canvas.style.width = bw + 'px'; canvas.style.height = bh + 'px'
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    achtergrond = tekenAchtergrond(bw, bh, dpr)
  }

  function tekenAchtergrond(bw, bh, dpr) {
    const c = document.createElement('canvas'); c.width = bw * dpr; c.height = bh * dpr
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = '#0d0618'; g.fillRect(0, 0, bw, bh)
    Teken.achtergrond(g, { kolommen: E.KOLOMMEN, rijen: E.RIJEN, vak, isPad: E.isPad, pad: E.PAD, naarVak: (k, r) => naarScherm(k * E.VAK, r * E.VAK) })
    return c
  }

  // ——— tekenen ———
  function tekenBereik(t) {
    const [x, y] = naarScherm(t.cx, t.cy)
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.strokeStyle = KLEUR[t.soort]; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(x, y, t.rng * vak / E.VAK, 0, 7); ctx.fill(); ctx.stroke()
  }
  function tekenToren(t) {
    const [x, y] = naarScherm(t.cx, t.cy), s = vak / E.VAK
    Teken.toren(ctx, t.soort, x, y + 4 * s, s, { hoek: hoekScherm(t.hoek), t: beeld, level: t.level, actief: !!t.doel, nr: t.id })
    if (E.kanUpgraden(spel, t)) {
      const [ux, uy] = naarScherm(t.cx + 14, t.cy - 14)
      ctx.fillStyle = '#8b3fd1'; ctx.beginPath(); ctx.arc(ux, uy, 4.5 * s + 1.5, 0, 7); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(6 * s + 3)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('▲', ux, uy + 0.5); ctx.textBaseline = 'alphabetic'
    }
  }
  function tekenVijand(v) {
    const [x, y] = naarScherm(v.cx, v.cy)
    Teken.wezen(ctx, v.soort, x, y, vak / E.VAK, { grootte: v.grootte, hoek: hoekScherm(v.draai), t: beeld, nr: v.id, geraakt: v.geraakt > 0, traag: v.traag > 0, baas: v.baas, hp: v.hp / v.hpTotaal })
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
    // het Hartkristal aan het eind van de weg
    const eind = E.PAD[E.PAD.length - 1], [kx, ky] = naarScherm(eind[0] * E.VAK + E.VAK / 2, Math.min(E.RIJEN - 1, eind[1]) * E.VAK + E.VAK / 2)
    Teken.kristal(ctx, kx, ky, vak / E.VAK, beeld, kristalGeraakt > 0); if (kristalGeraakt > 0) kristalGeraakt--
    if (keuze && keuze.toren) tekenBereik(keuze.toren)
    // van boven naar beneden, zodat wat lager staat ervoor komt
    const dingen = [...spel.torens.map(t => ({ y: naarScherm(t.cx, t.cy)[1], doe: () => tekenToren(t) })), ...spel.vijanden.map(v => ({ y: naarScherm(v.cx, v.cy)[1], doe: () => tekenVijand(v) }))]
    dingen.sort((a, b) => a.y - b.y).forEach(d => d.doe())
    for (const b of spel.kogels) { const [x, y] = naarScherm(b.x + 3, b.y + 3); Teken.schot(ctx, b.soort, x, y, vak / E.VAK, { hoek: hoekScherm(b.hoek), t: beeld }) }
    deeltjes = deeltjes.filter(d => (d.t -= 1) > 0)
    for (const d of deeltjes) { d.x += d.vx; d.y += d.vy; d.vx *= 0.94; d.vy *= 0.94; ctx.globalAlpha = Math.min(1, d.t / 20); ctx.fillStyle = d.kleur; ctx.beginPath(); ctx.arc(d.x, d.y, d.g * (0.5 + d.t / 90), 0, 7); ctx.fill() }
    teksten = teksten.filter(d => (d.t -= 1) > 0)
    ctx.font = `bold ${Math.max(11, Math.round(vak * 0.45))}px sans-serif`; ctx.textAlign = 'center'
    for (const d of teksten) { d.y -= 0.5; ctx.globalAlpha = Math.min(1, d.t / 20); ctx.fillStyle = d.kleur; ctx.fillText(d.tekst, d.x, d.y) }
    ctx.globalAlpha = 1
    if (spel.begonnen && !spel.bezig && !voorbij) {
      ctx.fillStyle = '#0008'; ctx.fillRect(0, bh / 2 - 22, bw, 44); ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('⏸ ' + T('Pauze'), bw / 2, bh / 2); ctx.textBaseline = 'alphabetic'
    }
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
    // Het paneel alleen opnieuw maken als er iets in verandert. Eerst gebeurde dat bij elke scherf die erbij kwam, en dan
    // verdween de knop onder je vinger: je tik deed niets (27 dec 2026).
    if (keuze && paneelStand() !== paneelWas) vulPaneel()
  }
  let paneelWas = ''
  const paneelStand = () => keuze.bouwen ? 'bouw' + E.ELEMENTEN.map(s => (spel.scherven < E.prijs(s) ? 0 : 1)).join('') : ['toren', keuze.toren.id, keuze.toren.level, E.kanUpgraden(spel, keuze.toren)].join('|')

  function meter(label, n, kleur) { return `<span class="elw-meter" style="--k:${kleur}">${label} <i class="${n >= 1 ? 'aan' : ''}"></i><i class="${n >= 2 ? 'aan' : ''}"></i><i class="${n >= 3 ? 'aan' : ''}"></i></span>` }
  function vulPaneel() {
    if (!keuze) return
    paneelWas = paneelStand()
    const kop = (tekst) => { const h = document.createElement('h3'); h.append(tekst); const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', T('Sluiten')); x.onclick = e => { e.stopPropagation(); sluitPaneel() }; h.appendChild(x); return h }
    paneel.innerHTML = ''
    if (keuze.bouwen) {
      paneel.appendChild(kop(T('Bouw een toren')))
      const rooster = document.createElement('div'); rooster.className = 'elw-keus'
      E.ELEMENTEN.forEach((s, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--k', KLEUR[s]); b.dataset.element = s
        const m = E.METERS[s]
        b.innerHTML = `<span class="n"><span>${ICOON[s]} ${T(NAAM[s])}</span><span>💠 ${E.prijs(s)}</span></span>` +
          `<span class="s">${T('sterk tegen {x}', { x: T(NAAM[E.TORENS[s].sterk]).toLowerCase() })}${s === 'w' ? ' · ' + T('maakt wezens trager') : ''}</span>` +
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
      else if (g.soort === 'dood') { knal(g.x, g.y, KLEUR[g.element], g.baas ? 50 : 12, g.baas); GELUID.dood(g.baas); if (g.baas) { schudElement(canvas, 5, 320); muziek.demp(900); tril([40, 30, 60]) } const [x, y] = naarScherm(g.x, g.y); teksten.push({ x, y, tekst: '+' + g.waarde, kleur: '#c084fc', t: 45 }) }
      else if (g.soort === 'leven') { GELUID.leven(); tril(60); schudElement(canvas, 6); kristalGeraakt = 24 }
      else if (g.soort === 'golf') { if (g.golf > 1) GELUID.golf() }
      else if (g.soort === 'gewonnen' || g.soort === 'verloren') einde()
    }
  }

  function einde() {
    if (gemeld) return
    gemeld = true; voorbij = true; sluitPaneel()
    const p = E.punten(spel), oud = record()
    if (p > 0 && solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(p)
    muziek.demp(1800)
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
  // spellaag.js: knoppen [tekst, doe]
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'elw-knop', opKnop: ontgrendel })
  const toonLaag = (kop, tekst, knoppen) => spellaag.toon(kop, tekst, knoppen)
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()
  // muziek (30 dec 2026, Marcel): klokjes en harp; trommels als er wezens lopen, zwaardere trommels als er een baas bij is
  const muziek = maakSpelMuziek({ spel: 'elematter', doos, stukken: MUZIEK, kies: () => {
    const vecht = spel && spel.bezig && !voorbij && spel.vijanden.length > 0
    return { stuk: 'kristal', laag: !vecht ? null : spel.vijanden.some(v => v.baas) ? 'baas' : 'golf', hard: laagOpen() ? 0.65 : 1 }
  } })
  let wasBezig = false
  function toonRegels() {
    wasBezig = !!(spel && spel.bezig)
    if (wasBezig) E.startStop(spel)
    toonLaag('❓ ' + T('Spelregels'), [
      T('Modderklodders, waterdruppels, wolkjes en vuurvonkjes lopen over de weg naar het Hartkristal. Komt er een bij het kristal, dan ben je een leven kwijt. Na 13 levens is het voorbij.'),
      T('Tik op een vrij vakje om een toren te bouwen: een steenzuil (aarde), een fontein (water), een windmolentje (lucht) of een vuurschaal (vuur). Een toren schiet vanzelf op wezens in de buurt. Elk element is 50% sterker tegen één ander: aarde tegen lucht, lucht tegen water, water tegen vuur en vuur tegen aarde. Water maakt wezens ook trager.'),
      T('Elk wezen dat je verslaat, geeft scherven. Daarmee bouw je meer torens, of tik je op een toren om hem te upgraden (2 keer) of te verkopen (je krijgt 75% terug).'),
      T('Met "volgende golf nu" komt de volgende golf meteen, en krijg je een bonus: hoe sneller, hoe meer. Elke 5 golven komt er een baas. Met ×2 en ×3 gaat alles sneller.'),
      T('Punten: 100 per golf die je haalt. Win je, dan krijg je er 100 per leven en al je scherven bij.'),
      T(MUZIEKREGEL),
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
    window.removeEventListener('keydown', toets, true); window.removeEventListener('fibro-spel-pauze', pauze)
    if (volger) volger.stop()
  }

  nieuw()
  volger = volgMaat(veld, opMaat, { minBreed: 100, minHoog: 100 })
  raf = requestAnimationFrame(lus)
  toonLaag('🔮 ' + T('Elematter'), T('De wezens van de vier elementen willen het Hartkristal stelen! Bouw torens van aarde, water, lucht en vuur langs de oude weg en hou 20 golven tegen.') + '\n\n' +
    T('Bouw eerst een paar torens langs de weg. Druk dan op ▶.') + '\n' + T('Record {n}', { n: record() }), [['▶ ' + T('Start'), sluitLaag]])

  // voor de browsertest
  window.__elematter = {
    muziek: muziek.staat, spel: () => spel, E, staand: () => staand, vak: () => vak, voorbij: () => voorbij, open: openVak, keuze: () => keuze,
    // naar een vakje op het scherm (midden), in px t.o.v. het canvas
    plek: (k, r) => { const [x, y] = naarScherm(k * E.VAK + E.VAK / 2, r * E.VAK + E.VAK / 2); return { x, y } },
    vooruit: (n) => { for (let i = 0; i < n && spel.bezig; i++) E.stap(spel) },
  }
}
