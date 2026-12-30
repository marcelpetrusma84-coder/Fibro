// patience-ui.js - het scherm van Patience 🃏 (Klondike, 24 dec 2026, Marcel). Begonnen uit het arcade-sjabloon van
// Stekky Studio. De regels staan in patience.js (gebaseerd op js-solitaire van Radovan Janjic, MIT, zie
// BIBLIOTHEKEN.txt). De kaarten zijn die van Stekky (kaartSvg en achterkantSvg uit kaartspel-hulp.js), in de kaartstijl
// die je zelf gekozen hebt.
//
// Spelen: sleep een kaart (met de open kaarten eronder) waar je wilt; mag het daar niet, dan gaat hij terug. Tik op de
// stapel om te trekken. (Tikken op een kaart doet niets: Marcel wilde geen "tik = naar de beste plek".) Onderin: ↶ ongedaan, 💡 hint, ✨ afmaken,
// ↻ nieuw spel. Toetsen: T of spatie = trekken, U of Ctrl+Z = ongedaan, H = hint, A = afmaken.
// Je potje blijft bewaard (fibro_patience_potje), ook als je het spel dichtdoet.
import * as P from './patience.js?v=1'
import { kaartSvg, achterkantSvg, kaartNaam, zetStijl, kaartGeluid, tril } from './kaartspel-hulp.js?v=42'
import { ontgrendel } from './geluidmaker.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { maakSpelMuziek, MUZIEKREGEL } from './lusmuziek.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Patience': 'Solitaire', 'Spelregels': 'Rules', 'Ongedaan': 'Undo', 'Hint': 'Hint', 'Afmaken': 'Finish', 'Nieuw': 'New',
  'Makkelijk': 'Easy', 'Normaal': 'Normal', 'Moeilijk': 'Hard', 'Verder spelen': 'Continue', 'Nieuw spel': 'New game',
  '1 kaart trekken': 'Draw 1 card', '3 kaarten trekken': 'Draw 3 cards', '3 kaarten, maar 3 keer de stapel rond': 'Draw 3, only 3 passes through the deck',
  'Kies een niveau': 'Choose a level', 'Terug naar het spel': 'Back to the game', 'Record {n}': 'Best {n}',
  '{n} punten': '{n} points', 'Zetten: {n}': 'Moves: {n}', 'Gewonnen!': 'You won!', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!',
  'Tijd {t} · {z} zetten · tijdbonus {b}': 'Time {t} · {z} moves · time bonus {b}',
  'Geen zetten meer': 'No more moves', 'Je kan niets meer doen. Maak een zet ongedaan, of begin opnieuw.': 'There is nothing left to do. Undo a move, or start again.',
  'Geen zet gevonden: trek een kaart of maak iets ongedaan.': 'No move found: draw a card or undo something.',
  'Nog {n} keer de stapel rond': '{n} more passes', 'De stapel is op': 'The deck is used up', 'Stapel': 'Deck',
  'Leg alle kaarten op de vier stapels rechtsboven: per kleur, van aas tot heer.': 'Put all cards on the four piles at the top right: by suit, from ace to king.',
  'In de rijen leg je kaarten om en om rood en zwart, steeds één lager (een rode 9 op een zwarte 10). Je mag ook een hele rij open kaarten tegelijk verplaatsen. Op een lege rij mag alleen een heer. Gaat er een kaart weg, dan draait de kaart eronder om.':
    'In the rows you place cards alternating red and black, one lower each time (a red 9 on a black 10). You may also move a whole run of open cards at once. Only a king may go on an empty row. When a card leaves, the card below it turns over.',
  'Sleep een kaart naar de plek waar je hem wilt hebben. Mag hij daar niet liggen, dan gaat hij terug. Tik op de stapel linksboven om kaarten te trekken.':
    'Drag a card to where you want it. If it is not allowed there, it goes back. Tap the deck at the top left to draw cards.',
  'Makkelijk: 1 kaart trekken. Normaal: 3 kaarten. Moeilijk: 3 kaarten, en maar 3 keer de stapel rond.':
    'Easy: draw 1 card. Normal: 3 cards. Hard: 3 cards, and only 3 passes through the deck.',
  'Punten: +10 voor een kaart op een eindstapel, +5 van de stapel naar een rij en voor een kaart die omgaat, -15 terug van een eindstapel, en een tijdbonus als je wint. Op het scorebord komen je punten als je wint.':
    'Points: +10 for a card on a final pile, +5 from the deck to a row and for a card that turns over, -15 back from a final pile, and a time bonus when you win. Your points go to the scoreboard when you win.',
  'Gebaseerd op js-solitaire van Radovan Janjic (MIT-licentie).': 'Based on js-solitaire by Radovan Janjic (MIT licence).',
})
const SLEUTEL = 'fibro_patience_potje', NIVEAU_SLEUTEL = 'fibro_patience_niveau'
const NIVEAU_NAAM = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' }
const NIVEAU_UITLEG = { makkelijk: '1 kaart trekken', normaal: '3 kaarten trekken', moeilijk: '3 kaarten, maar 3 keer de stapel rond' }
const tijdTekst = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
// potje.js: het potje (Infinity = de stapel onbeperkt rond) en het laatste niveau
const potje = maakPotje(SLEUTEL, { inpakken: spel => ({ ...spel, geschiedenis: spel.geschiedenis.slice(-60) }),
  vervang: (k, v) => (v === Infinity ? 'Infinity' : v), herstel: (k, v) => (v === 'Infinity' ? Infinity : v),
  geldig: s => !!(s && s.rijen && s.eind && !s.gewonnen) })
const niveauOpslag = maakPotje(NIVEAU_SLEUTEL, { ruw: true, geldig: n => !!P.NIVEAUS[n] })

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🃏 ' + T('Patience') // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)
  zetStijl()

  inhoud.innerHTML = `<style>
    .pa{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,#1f6b45,#0f3d27 75%);color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding-top:58px;box-sizing:border-box;font-family:inherit}
    .pa-kop{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;padding:0 8px 6px;font-weight:800;font-size:15px}
    .pa-kop span{background:#0008;border-radius:12px;padding:5px 10px;white-space:nowrap}
    .pa-bord{position:relative;flex:1;min-height:0;width:100%;max-width:760px;touch-action:none}
    .pa-plek{position:absolute;border-radius:7%;border:2px dashed #ffffff40;box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:#ffffff55;font-weight:800}
    .pa-plek.stapel{border-style:solid;cursor:pointer}
    .pa-kaart{position:absolute;left:0;top:0;border-radius:7%;box-shadow:0 1px 4px #0008;transition:transform .2s cubic-bezier(.2,.8,.3,1),opacity .3s;will-change:transform;touch-action:none}
    .pa-kaart.sleep{transition:none;box-shadow:0 8px 20px #000a}
    .pa-kaart.dicht{cursor:default}
    .pa-kaart.hint,.pa-plek.hint{box-shadow:0 0 0 3px #fde047,0 0 14px #fde047}
    .pa-balk{display:flex;gap:6px;padding:8px;width:100%;max-width:640px;box-sizing:border-box;justify-content:center}
    .pa-balk button,.pa-knop{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:15px;min-height:50px;padding:0 10px;flex:1;line-height:1.05}
    .pa-balk button:disabled{opacity:.4}
    .pa-balk .pa-afmaken{background:#16a34a}
    .pa-melding{position:absolute;left:50%;transform:translateX(-50%);bottom:76px;background:#000c;border-radius:14px;padding:10px 14px;font-size:14px;display:none;z-index:300;max-width:90%;text-align:center}
    .pa-laag{position:absolute;inset:0;background:rgba(26,10,46,.9);display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:70px 22px 22px;text-align:center;z-index:400;box-sizing:border-box;overflow:auto}
    .pa-laag h2{margin:0;font-size:28px}
    .pa-laag p{margin:0;opacity:.92;max-width:460px;line-height:1.45;white-space:pre-line}
    .pa-laag .rij{display:flex;gap:10px;flex-direction:column;align-items:stretch;width:min(320px,100%)}
    .pa-laag .rij button{min-height:56px;flex:none}
    .pa-laag .rij small{display:block;font-weight:600;font-size:12px;opacity:.85}
  </style>
  <div class="pa">
    <div class="pa-kop"><span class="pa-punten"></span><span class="pa-tijd"></span><span class="pa-zetten"></span></div>
    <div class="pa-bord"></div>
    <div class="pa-balk">
      <button type="button" class="pa-ongedaan">↶ <span></span></button><button type="button" class="pa-hint">💡 <span></span></button>
      <button type="button" class="pa-afmaken">✨ <span></span></button><button type="button" class="pa-nieuw">↻ <span></span></button><button type="button" class="pa-hulp" style="flex:0 0 50px">❓</button>
    </div>
    <div class="pa-melding"></div>
    <div class="pa-laag"><h2></h2><p></p><div class="rij"></div></div>
  </div>`
  const doos = inhoud.querySelector('.pa'), bord = doos.querySelector('.pa-bord'), laag = doos.querySelector('.pa-laag'), melding = doos.querySelector('.pa-melding')
  const knop = n => doos.querySelector('.pa-' + n)
  knop('ongedaan').querySelector('span').textContent = T('Ongedaan'); knop('hint').querySelector('span').textContent = T('Hint')
  knop('afmaken').querySelector('span').textContent = T('Afmaken'); knop('nieuw').querySelector('span').textContent = T('Nieuw')
  knop('hulp').setAttribute('aria-label', T('Spelregels'))

  let spel = null, maten = null, voorbij = false, gepauzeerd = false, bezigAfmaken = false
  const kaartEl = new Map(), plekken = {}

  // ——— de plekken (lege vakjes) ———
  function maakPlek(sleutel, klasse, tekst) {
    const d = document.createElement('div'); d.className = 'pa-plek ' + klasse; d.textContent = tekst || ''; bord.appendChild(d); plekken[sleutel] = d; return d
  }
  maakPlek('stapel', 'stapel', '')
  for (let e = 0; e < 4; e++) maakPlek('eind' + e, 'eind', 'A')
  for (let r = 0; r < 7; r++) maakPlek('rij' + r, 'rij', '')
  plekken.stapel.setAttribute('role', 'button'); plekken.stapel.setAttribute('aria-label', T('Stapel'))
  plekken.stapel.addEventListener('pointerdown', e => { e.preventDefault(); if (!laagOpen()) doeTrek() })

  // ——— maten ———
  // canvasmaat.js: groeit mee met het scherm (ook als het vak op een iPhone bij het begin nog geen maat heeft)
  let volger = null
  function opMaat(m) {
    const r = { width: m.breed, height: m.hoog }
    const W = Math.max(200, r.width - 8), H = Math.max(200, r.height)
    const gat = W < 420 ? 4 : 8
    let w = Math.floor((W - 6 * gat) / 7)
    w = Math.min(w, 96, Math.floor((H - 2 * gat) / 1.4 / 3.2))   // niet te hoog op een breed, laag scherm
    const h = Math.round(w * 1.4)
    const x0 = Math.round((r.width - (7 * w + 6 * gat)) / 2)
    maten = { w, h, gat, x0, boven: 4, rijTop: 4 + h + gat * 2 + 4, hoog: H }
    for (const d of bord.querySelectorAll('.pa-plek')) { d.style.width = w + 'px'; d.style.height = h + 'px'; d.style.fontSize = Math.round(w * 0.36) + 'px' }
    plaatsPlek(plekken.stapel, 0, maten.boven)
    for (let e = 0; e < 4; e++) plaatsPlek(plekken['eind' + e], 3 + e, maten.boven)
    for (let rr = 0; rr < 7; rr++) plaatsPlek(plekken['rij' + rr], rr, maten.rijTop)
    for (const el of kaartEl.values()) { el.style.width = w + 'px'; el.style.height = h + 'px' }
    teken(true)
  }
  const kolX = k => maten.x0 + k * (maten.w + maten.gat)
  function plaatsPlek(d, k, y) { d.style.left = kolX(k) + 'px'; d.style.top = y + 'px' }

  // ——— kaarten ———
  function kaart(id) {
    let el = kaartEl.get(id)
    if (!el) {
      el = document.createElement('div'); el.className = 'pa-kaart'; el.dataset.id = id
      if (maten) { el.style.width = maten.w + 'px'; el.style.height = maten.h + 'px' }
      el.addEventListener('pointerdown', drukKaart)
      bord.appendChild(el); kaartEl.set(id, el)
    }
    return el
  }
  function zetGezicht(el, open) {
    const s = open ? 'open' : 'dicht'
    if (el.dataset.gezicht === s) return
    el.dataset.gezicht = s
    el.innerHTML = open ? kaartSvg(el.dataset.id) : achterkantSvg()
    el.classList.toggle('dicht', !open)
    el.setAttribute('aria-label', open ? kaartNaam(el.dataset.id) : '')
  }

  // Waar ligt elke kaart? Geeft een lijst { id, x, y, z, open, van }.
  function posities() {
    const { w, h, boven, rijTop, hoog } = maten, lijst = []
    let z = 1
    // de stapel (dicht), een paar randjes dik
    spel.stapel.forEach((id, i) => lijst.push({ id, x: kolX(0) + Math.min(3, Math.floor(i / 8)) * -1, y: boven - Math.min(3, Math.floor(i / 8)), z: z++, open: false }))
    // de getrokken kaarten: bij 3 trekken de laatste 3 naast elkaar
    const zicht = Math.max(1, Math.min(spel.zichtbaar || 1, 3)), vanaf = spel.open.length - zicht
    spel.open.forEach((id, i) => {
      const plek = Math.max(0, i - vanaf)
      lijst.push({ id, x: kolX(1) + plek * Math.round(w * 0.3), y: boven, z: z++, open: true, van: i === spel.open.length - 1 ? { plek: 'open' } : null })
    })
    spel.eind.forEach((st, e) => st.forEach((id, i) => lijst.push({ id, x: kolX(3 + e), y: boven, z: z++, open: true, van: i === st.length - 1 ? { plek: 'eind', e } : null })))
    // de rijen: dichte kaarten dicht op elkaar, open kaarten verder uit elkaar; past het niet, dan dichter
    const ruimte = hoog - rijTop - h - 4
    spel.rijen.forEach((rij, r) => {
      const dicht = rij.filter(k => !k.open).length, open = rij.length - dicht
      let dd = h * 0.13, oo = h * 0.36
      const nodig = Math.max(0, dicht * dd + Math.max(0, open - 1) * oo)
      if (nodig > ruimte && nodig > 0) { const f = ruimte / nodig; dd *= f; oo = Math.max(h * 0.12, oo * f) }
      let y = rijTop
      rij.forEach((k, i) => { lijst.push({ id: k.id, x: kolX(r), y: Math.round(y), z: 100 + i, open: k.open, van: k.open ? { plek: 'rij', rij: r, index: i } : null }); y += k.open ? oo : dd })
    })
    return lijst
  }
  let vanVan = new Map()
  function teken() {
    if (!spel || !maten) return
    vanVan = new Map()
    for (const p of posities()) {
      const el = kaart(p.id)
      zetGezicht(el, p.open)
      if (!el.classList.contains('sleep')) { el.style.transform = `translate(${p.x}px,${p.y}px)`; el.style.zIndex = p.z }
      el._x = p.x; el._y = p.y; el._z = p.z
      vanVan.set(p.id, p.van)
    }
    // de stapel: ↻ als je kan omdraaien, ✕ als het niet meer mag
    plekken.stapel.textContent = spel.stapel.length ? '' : (P.magTrekken(spel) ? '↻' : '✕')
    werkKopBij()
  }

  function werkKopBij() {
    doos.querySelector('.pa-punten').textContent = '⭐ ' + T('{n} punten', { n: spel.punten })
    doos.querySelector('.pa-tijd').textContent = '⏱ ' + tijdTekst(spel.tijd)
    doos.querySelector('.pa-zetten').textContent = T('Zetten: {n}', { n: spel.zetten })
    knop('ongedaan').disabled = !P.kanOngedaan(spel) || bezigAfmaken
    knop('hint').disabled = voorbij || bezigAfmaken
    knop('afmaken').style.display = P.kanAfmaken(spel) ? '' : 'none'
    knop('hint').style.display = P.kanAfmaken(spel) ? 'none' : ''
  }
  function toonMelding(tekst, ms = 2200) {
    melding.textContent = tekst; melding.style.display = 'block'
    clearTimeout(toonMelding.t); toonMelding.t = setTimeout(() => { melding.style.display = 'none' }, ms)
  }
  const bewaar = () => { if (spel && !voorbij) potje.bewaar(spel); else potje.wis() }

  // ——— zetten ———
  function naZet(res) {
    if (res && res.omgedraaid) setTimeout(() => kaartGeluid.tik(), 120)
    teken(); bewaar()
    if (spel.gewonnen) return gewonnen()
    if (P.geenZetten(spel)) setTimeout(() => { if (spel && !spel.gewonnen && P.geenZetten(spel)) toonMelding(T('Geen zetten meer') + ': ' + T('Je kan niets meer doen. Maak een zet ongedaan, of begin opnieuw.'), 5000) }, 400)
  }
  function doeZet(van, naar) {
    const res = P.zet(spel, van, naar)
    if (!res.ok) return false
    kaartGeluid.leg(); tril(8)
    naZet(res)
    return true
  }
  function doeTrek() {
    if (!spel || voorbij || bezigAfmaken || sleep) return
    ontgrendel()
    const res = P.trek(spel)
    if (!res.ok) { kaartGeluid.nee && kaartGeluid.nee(); if (spel.stapel.length === 0) toonMelding(T('De stapel is op')); return }
    if (res.terug) kaartGeluid.schud(); else kaartGeluid.veeg()
    if (res.terug && spel.rondes !== Infinity) toonMelding(T('Nog {n} keer de stapel rond', { n: spel.rondes - spel.rond - 1 }))
    naZet(res)
  }

  // ——— slepen ———
  let sleep = null
  function drukKaart(e) {
    if (laagOpen() || !spel || voorbij || bezigAfmaken) return
    e.preventDefault(); ontgrendel()
    if (sleep) return   // een tweede vinger: de kaart onder de eerste niet loslaten (die bleef anders zweven)
    const id = e.currentTarget.dataset.id
    if (spel.stapel.includes(id)) { doeTrek(); return }
    const van = vanVan.get(id)
    sleep = { id, van, vinger: e.pointerId, sx: e.clientX, sy: e.clientY, bezig: false, ids: van ? P.oppakken(spel, van) : [] }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch (x) {}
  }
  function beweeg(e) {
    if (!sleep || e.pointerId !== sleep.vinger) return
    const dx = e.clientX - sleep.sx, dy = e.clientY - sleep.sy
    if (!sleep.bezig) {
      if (Math.hypot(dx, dy) < 8 || !sleep.ids.length) return
      sleep.bezig = true
      sleep.ids.forEach((id, i) => { const el = kaartEl.get(id); el.classList.add('sleep'); el.style.zIndex = 500 + i })
    }
    for (const id of sleep.ids) { const el = kaartEl.get(id); el.style.transform = `translate(${el._x + dx}px,${el._y + dy}px)` }
  }
  function doelOnder(dx, dy) {
    // het midden van de bovenste gesleepte kaart: welke stapel of rij ligt daar het dichtst bij?
    const el = kaartEl.get(sleep.ids[0]), cx = el._x + dx + maten.w / 2, cy = el._y + dy + maten.h / 2
    let best = null, bestA = Infinity
    const kandidaat = (naar, x, y) => { const a = Math.hypot(cx - (x + maten.w / 2), cy - (y + maten.h / 2)); if (a < bestA && P.magZet(spel, sleep.van, naar)) { best = naar; bestA = a } }
    for (let e = 0; e < 4; e++) kandidaat({ plek: 'eind', e }, kolX(3 + e), maten.boven)
    for (let r = 0; r < 7; r++) {
      const rij = spel.rijen[r], laatste = rij.length ? kaartEl.get(rij[rij.length - 1].id) : null
      kandidaat({ plek: 'rij', rij: r }, kolX(r), laatste && !sleep.ids.includes(rij[rij.length - 1].id) ? laatste._y : maten.rijTop)
    }
    return bestA < maten.w * 1.3 ? best : null
  }
  function los(e) {
    if (!sleep || e.pointerId !== sleep.vinger) return
    const s = sleep
    if (!s.bezig) { sleep = null; return }   // gewoon tikken op een kaart doet niets
    const naar = doelOnder(e.clientX - s.sx, e.clientY - s.sy)
    s.ids.forEach(id => kaartEl.get(id).classList.remove('sleep'))
    sleep = null
    if (!naar || !doeZet(s.van, naar)) { teken(); if (naar === null) kaartGeluid.tik() }
  }
  bord.addEventListener('pointermove', beweeg)
  bord.addEventListener('pointerup', los)
  bord.addEventListener('pointercancel', e => { if (sleep && e.pointerId === sleep.vinger) { sleep.ids.forEach(id => kaartEl.get(id).classList.remove('sleep')); sleep = null; teken() } })

  // ——— knoppen ———
  function doeOngedaan() { if (spel && !sleep && P.ongedaan(spel)) { kaartGeluid.tik(); teken(); bewaar() } }
  function doeHint() {
    if (!spel || voorbij) return
    const h = P.hint(spel)
    for (const x of bord.querySelectorAll('.hint')) x.classList.remove('hint')
    if (!h) { toonMelding(T('Geen zet gevonden: trek een kaart of maak iets ongedaan.')); return }
    const licht = []
    if (h.trek) licht.push(spel.stapel.length ? kaartEl.get(spel.stapel[spel.stapel.length - 1]) : plekken.stapel)
    else {
      for (const id of P.oppakken(spel, h.van)) licht.push(kaartEl.get(id))
      if (h.naar.plek === 'eind') { const st = spel.eind[h.naar.e]; licht.push(st.length ? kaartEl.get(st[st.length - 1]) : plekken['eind' + h.naar.e]) }
      else { const rij = spel.rijen[h.naar.rij]; licht.push(rij.length ? kaartEl.get(rij[rij.length - 1].id) : plekken['rij' + h.naar.rij]) }
    }
    licht.forEach(x => x && x.classList.add('hint'))
    kaartGeluid.tik()
    setTimeout(() => licht.forEach(x => x && x.classList.remove('hint')), 1400)
  }
  function doeAfmaken() {
    if (!spel || !P.kanAfmaken(spel) || bezigAfmaken) return
    bezigAfmaken = true; werkKopBij()
    const stap = () => {
      if (!doos.isConnected) return
      const s = P.afmaakStap(spel)
      if (!s) { bezigAfmaken = false; werkKopBij(); return }
      P.zet(spel, s.van, s.naar); kaartGeluid.leg(); teken()
      if (spel.gewonnen) { bezigAfmaken = false; bewaar(); gewonnen(); return }
      setTimeout(stap, 90)
    }
    stap()
  }
  knop('ongedaan').onclick = () => doeOngedaan()
  knop('hint').onclick = () => doeHint()
  knop('afmaken').onclick = () => doeAfmaken()
  knop('nieuw').onclick = () => kiesNiveau()
  knop('hulp').onclick = () => toonRegels()

  // ——— winnen ———
  function gewonnen() {
    if (voorbij) return
    voorbij = true; bewaar()
    const dit = spel   // begin je tijdens het feest al een nieuw spel, dan hoort dit er niet meer overheen
    const bonus = P.tijdBonus(spel.tijd), p = P.eindPunten(spel), oud = record()
    if (solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(p)
    kaartGeluid.win(); tril([30, 40, 30, 40, 80])
    // de kaarten springen van de stapels af
    const alle = [...spel.eind.flat()].reverse()
    alle.forEach((id, i) => setTimeout(() => {
      const el = kaartEl.get(id); if (!el || !doos.isConnected || spel !== dit) return
      const r = bord.getBoundingClientRect(), x = Math.random() * r.width - maten.w / 2, y = r.height * (0.5 + Math.random() * 0.6)
      el.style.transition = 'transform 1.1s cubic-bezier(.3,-0.4,.7,1),opacity 1.1s'
      el.style.transform = `translate(${x}px,${y}px) rotate(${Math.random() * 720 - 360}deg)`; el.style.opacity = '0.15'
    }, 300 + i * 35))
    setTimeout(() => {
      if (!doos.isConnected || spel !== dit) return
      toonLaag(p > oud ? T('🏆 Nieuw record: {n}!', { n: p }) : '🏆 ' + T('Gewonnen!'),
        T('{n} punten', { n: p }) + '\n' + T('Tijd {t} · {z} zetten · tijdbonus {b}', { t: tijdTekst(spel.tijd), z: spel.zetten, b: bonus }) + '\n' + T('Record {n}', { n: Math.max(oud, p) }),
        [['↻ ' + T('Nieuw spel'), () => kiesNiveau()]])
    }, 300 + alle.length * 35 + 900)
  }

  // ——— lagen ———
  // spellaag.js: knoppen [tekst, doe, klein]
  const spellaag = maakSpelLaag(laag, { knopKlasse: 'pa-knop', opKnop: ontgrendel })
  const toonLaag = (kop, tekst, knoppen) => spellaag.toon(kop, tekst, knoppen)
  const sluitLaag = () => spellaag.sluit()
  const laagOpen = () => spellaag.open()
  function nieuwSpel(niveau) {
    niveauOpslag.bewaar(niveau)
    for (const el of kaartEl.values()) el.remove()
    kaartEl.clear()
    spel = P.nieuwSpel(niveau); voorbij = false; bezigAfmaken = false
    sluitLaag(); melding.style.display = 'none'
    kaartGeluid.schud()
    teken(); bewaar()
  }
  function kiesNiveau(metVerder) {
    const knoppen = []
    if (metVerder) knoppen.push(['▶ ' + T('Verder spelen'), () => { sluitLaag(); teken() }, T(NIVEAU_NAAM[spel.niveau]) + ' · ' + tijdTekst(spel.tijd)])
    else if (spel && !voorbij && spel.zetten > 0) knoppen.push([T('Terug naar het spel'), () => sluitLaag()])
    for (const n of Object.keys(P.NIVEAUS)) knoppen.push([T(NIVEAU_NAAM[n]), () => nieuwSpel(n), T(NIVEAU_UITLEG[n])])
    toonLaag('🃏 ' + T('Patience'), T('Leg alle kaarten op de vier stapels rechtsboven: per kleur, van aas tot heer.') + '\n' + T('Record {n}', { n: record() }) + '\n\n' + T('Kies een niveau'), knoppen)
  }
  function toonRegels() {
    toonLaag('❓ ' + T('Spelregels'), [
      T('Leg alle kaarten op de vier stapels rechtsboven: per kleur, van aas tot heer.'),
      T('In de rijen leg je kaarten om en om rood en zwart, steeds één lager (een rode 9 op een zwarte 10). Je mag ook een hele rij open kaarten tegelijk verplaatsen. Op een lege rij mag alleen een heer. Gaat er een kaart weg, dan draait de kaart eronder om.'),
      T('Sleep een kaart naar de plek waar je hem wilt hebben. Mag hij daar niet liggen, dan gaat hij terug. Tik op de stapel linksboven om kaarten te trekken.'),
      T('Makkelijk: 1 kaart trekken. Normaal: 3 kaarten. Moeilijk: 3 kaarten, en maar 3 keer de stapel rond.'),
      T('Punten: +10 voor een kaart op een eindstapel, +5 van de stapel naar een rij en voor een kaart die omgaat, -15 terug van een eindstapel, en een tijdbonus als je wint. Op het scorebord komen je punten als je wint.'),
      T(MUZIEKREGEL),
      T('Gebaseerd op js-solitaire van Radovan Janjic (MIT-licentie).'),
    ].join('\n\n'), [[voorbij ? '↻ ' + T('Nieuw spel') : T('Terug naar het spel'), () => { if (voorbij) kiesNiveau(); else sluitLaag() }]])
  }

  // ——— toetsen ———
  const toets = e => {
    if (!doos.isConnected) return
    if (laagOpen()) { if (e.key === 'Escape') { const b = laag.querySelector('.rij button'); if (b && spel && !voorbij) { b.click(); e.preventDefault() } } return }
    const k = e.key.toLowerCase()
    if (k === 't' || k === ' ') { doeTrek(); e.preventDefault() }
    else if (k === 'u' || (k === 'z' && (e.ctrlKey || e.metaKey))) { doeOngedaan(); e.preventDefault() }
    else if (k === 'h') { doeHint(); e.preventDefault() }
    else if (k === 'a') { doeAfmaken(); e.preventDefault() }
  }
  window.addEventListener('keydown', toets, true)

  // ——— de klok (alleen als je speelt) ———
  const pauze = e => { gepauzeerd = !!(e.detail && e.detail.aan) }
  window.addEventListener('fibro-spel-pauze', pauze)
  const klok = setInterval(() => {
    if (!doos.isConnected) { opruimen(); return }
    if (!spel || voorbij || gepauzeerd || laagOpen() || document.hidden || spel.zetten === 0) return
    spel.tijd++; werkKopBij(); if (spel.tijd % 5 === 0) bewaar()
  }, 1000)
  function opruimen() { clearInterval(klok); if (volger) volger.stop(); window.removeEventListener('keydown', toets, true); window.removeEventListener('fibro-spel-pauze', pauze) }

  // rustige pianomuziek op de achtergrond (30 dec 2026; tests/gen/rustige_muziek.py)
  const muziek = maakSpelMuziek({ spel: 'patience', doos, stukken: { kaarten: 64 * 60 / 84 }, luid: 0.16, kies: () => ({ stuk: 'kaarten', hard: laagOpen() ? 0.7 : 1 }) })

  // ——— begin: een bewaard potje, of een nieuw spel ———
  const oud = potje.lees()
  if (oud) { spel = oud; spel.geschiedenis ||= [] }
  else spel = P.nieuwSpel(niveauOpslag.lees() || 'normaal')
  volger = volgMaat(bord, opMaat, { minBreed: 100, minHoog: 100 })
  kiesNiveau(!!oud && spel === oud)
  if (!(oud && spel === oud)) bewaar()

  // voor de browsertest
  window.__patience = {
    muziek: muziek.staat, spel: () => spel, P, maten: () => maten, voorbij: () => voorbij, kaart: id => kaartEl.get(id), teken: () => teken(), bewaar,
    zet: (van, naar) => doeZet(van, naar), trek: () => doeTrek(),
    // een eigen spel klaarzetten (de test)
    zetSpel: s => { for (const el of kaartEl.values()) el.remove(); kaartEl.clear(); spel = s; voorbij = false; bezigAfmaken = false; sluitLaag(); teken(); bewaar() },
  }
}
