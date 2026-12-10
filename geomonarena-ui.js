// geomonarena-ui.js (v6, 9 dec 2026, Marcel) - Geomon Arena: vechten en ruilen met een vriend (fase 5 van Geomon).
//
// In gewone woorden:
//   - Je kiest eerst wat jullie doen: ⚔️ Vechten of 🔄 Ruilen (ruilen alleen met een vriend), en dan een geomon uit je
//     verzameling (de widget Geomon, geomon.js). Tegen de computer kies je alleen vechten.
//   - Vechten: elke ronde kiezen jullie allebei tegelijk een aanval; de snelste gaat eerst (geomongevecht.js, speelRonde).
//     Het is een oefengevecht: je geomon raakt geen echt leven kwijt. Winnen geeft ervaring en munten (beloon).
//   - Ruilen: allebei een geomon aanbieden; zijn jullie allebei ✔ akkoord, dan wisselen ze (geomon.js, ruil). Speler 2
//     ruilt eerst en zegt "ok"; dan ruilt speler 1. Valt de verbinding weg vóór speler 2 ruilde, dan gebeurt er niets.
//   - Speler 1 (wie uitnodigde) houdt de stand bij; speler 2 stuurt alleen wat hij kiest. Wie wacht, vraagt elke 3
//     seconden de stand op (zoals elk beurtspel, BLAUWDRUK-BEURTSPEL.md).
// Protocol over het spelkanaal: 'actie' (speler 2 -> 1: modus, kies, akkoord, aanval, opgeven, ruil-ok), 'stand' (1 -> 2),
// 'vraag-stand', 'opnieuw'. Tegen de computer is de computer speler 2 (geomonarena.js).
// v3 (2 dec 2026): de levensbalk van Koningsjacht (levensbalk.js). v4: types (immuun, super effectief) in de tekst.
// v6 (9 dec 2026, Marcel): Marcels arena als achtergrond (assets/geomon/arena.webp: het hele spel donker, het
// gevechtsveld helder) en gevechtsmuziek tijdens het vechten (assets/geomon/arena-gevecht.mp3, een naadloze lus van 51 s,
// gemaakt door tests/gen/geomon_arenamuziek.py; zonder internet de noten van het deuntje 'geomon'). Stopt na het gevecht
// en als je het spel verlaat. Muziek uit via de titelmuziek-knop = stil.
import { webcamRuimte, opWebcamWissel, meldGeslagen } from './beurtspel-hulp.js?v=1'
import * as G from './geomon.js?v=19'
import * as V from './geomongevecht.js?v=13'
import { geomonStijl } from './geomonwidget.js?v=47'
import { maakLevensbalk } from './levensbalk.js?v=3'
import { mediteer } from './geomonmediteer.js?v=1'

const T = window.T || ((s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))
const isEn = () => { try { return localStorage.getItem('fibro_taal') === 'en' } catch (e) { return false } }
const soortNaam = id => { const s = G.soort(id); return s ? (isEn() ? s.naamEn : s.naam) : id }
const monNaam = m => (m && (m.naam || soortNaam(m.soort))) || ''
const aanvalNaam = id => { const a = V.AANVALLEN[id]; return a ? (isEn() ? a.naamEn : a.naam) : id }
const wacht = ms => new Promise(r => setTimeout(r, ms))

// ---- achtergrond en muziek (v6) ----
export const ARENA_PLAATJE = new URL('./assets/geomon/arena.webp?v=1', import.meta.url).href
export const ARENA_DEUNTJE = 'geomonarena'
let muziekMod = null
const laadMuziek = () => (muziekMod ||= import('./titelmuziek.js?v=13').then(m => {
  // het muziekbestand in een lus; de noten van het wilde-geomon-deuntje zijn de reserve zonder internet
  m.DEUNTJES[ARENA_DEUNTJE] ||= { bestand: './assets/geomon/arena-gevecht.mp3?v=1', bpm: 152, stemmen: m.DEUNTJES.geomon?.stemmen || [] }
  return m
}).catch(() => null))
function mijnUid() {
  try { return JSON.parse(localStorage.getItem('sb-qmgatbphiplrfxrljtbe-auth-token') || 'null')?.user?.id || '' } catch (e) { return '' }
}

export function legeArena(spelId = 0) {
  return { fase: 'kiezen', modus: null, mon: { 1: null, 2: null }, akkoord: { 1: false, 2: false }, gekozen: { 1: false, 2: false },
    gv: null, ronde: 0, log: null, uitslag: null, ruilId: '', spelId }
}

function zetStijl() {
  geomonStijl()
  if (document.getElementById('gma-arena-css')) return
  const s = document.createElement('style'); s.id = 'gma-arena-css'
  s.textContent = `.gar{display:flex;flex-direction:column;gap:10px;width:min(420px,94vw);margin:0 auto;padding:8px 0 16px;color:#fff;font-family:inherit}
.gar-kop{display:flex;align-items:center;justify-content:space-between;gap:8px}
.gar-titel{font-size:18px;font-weight:900}
.gar-vraag{width:36px;height:36px;border:0;border-radius:50%;background:#ffffff1a;color:#fff;font:inherit;font-weight:900;cursor:pointer}
.gar-status{min-height:22px;text-align:center;font-weight:700;color:#e9d5ff;white-space:pre-line}
.gar-groot{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gar-groot button{min-height:96px;border:0;border-radius:20px;background:#8b3fd1;color:#fff;font:inherit;font-size:18px;font-weight:900;cursor:pointer}
.gar-groot button:disabled{opacity:.4}
.gar-lijst{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.gar-mon{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border:2px solid transparent;border-radius:16px;background:#ffffff12;color:#fff;font:inherit;cursor:pointer}
.gar-mon.gekozen{border-color:#fde68a;background:#8b3fd155}
.gar-mon img{width:72px;height:72px;object-fit:contain}
.gar-mon span{font-size:12px;font-weight:800}
.gar-ruil{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px}
.gar-ruilkaart{display:flex;flex-direction:column;align-items:center;gap:3px;min-height:150px;padding:10px 6px;border-radius:18px;background:#ffffff12;text-align:center}
.gar-ruilkaart img{width:90px;height:90px;object-fit:contain}
.gar-ruilkaart.akkoord{box-shadow:0 0 0 3px #4ade80}
.gar-klein{font-size:11px;opacity:.75}
.gar-pijl{font-size:26px}
.gar-knop{min-height:48px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-size:15px;font-weight:900;cursor:pointer}
.gar-knop.rustig{background:#ffffff1a}
.gar-knop:disabled{opacity:.45}
.gar-achter{background:linear-gradient(#08040fb3,#08040fe6),var(--gar-plaatje) center 30%/cover no-repeat #08040f}
.gmg-arena[data-gebied=arena]{background:var(--gar-plaatje) center 62%/cover no-repeat #0b1a33;box-shadow:inset 0 0 0 2px #ffffff22}
.gar-uitleg{position:fixed;inset:0;z-index:9600;display:flex;align-items:center;justify-content:center;background:#05010ccc}
.gar-uitleg > div{width:min(380px,90vw);max-height:80vh;overflow:auto;padding:16px;border-radius:20px;background:#1a0a2e;border:2px solid #c084fc;line-height:1.5}`
  document.head.append(s)
}

export function start({ Bordgeluid, spelKanaal, benIkSpeler1, vriendNaam }) {
  zetStijl()
  const inhoud = document.getElementById('spelInhoud')
  const titelBar = document.getElementById('spelTitelBar')
  if (titelBar) titelBar.textContent = '⚔️ Geomon Arena'
  const ik = benIkSpeler1 ? 1 : 2, ander = ik === 1 ? 2 : 1
  const solo = Boolean(spelKanaal && spelKanaal.isSolo)
  const naamAnder = solo ? T('de computer') : (vriendNaam || T('vriend'))
  const uid = mijnUid()
  const opslag = globalThis.localStorage
  let st = G.laad(opslag, uid)
  const bewaar = () => G.bewaar(opslag, uid, st)
  let staat = legeArena(0), nr = 0
  let beloond = new Set(), getoondeRonde = 0, bezigMetAnimatie = false

  const doos = document.createElement('div'); doos.className = 'gar'
  inhoud.replaceChildren(doos)
  // v6: de arena als achtergrond van het hele spel (ook in een spelvenster op Home)
  inhoud.style.setProperty('--gar-plaatje', `url("${ARENA_PLAATJE}")`)
  inhoud.classList.add('gar-achter')
  let muziekSpeelt = false
  const muziek = aan => {
    if (aan === muziekSpeelt) return
    muziekSpeelt = aan
    laadMuziek().then(m => { try {
      if (aan && m?.muziekAan()) m.speelTitelMuziek(ARENA_DEUNTJE)
      else if (!aan && m?.speeltNu() === ARENA_DEUNTJE) m.stopTitelMuziek(0.8)
    } catch (e) {} })
  }
  const stuur = (event, payload) => { try { spelKanaal.send({ type: 'broadcast', event, payload }) } catch (e) {} }
  let geluid = null
  const laadGeluid = () => (geluid ||= import('./kaartspel-hulp.js?v=33').catch(() => null))
  const klank = (n, ...a) => { laadGeluid().then(m => { try { m?.kaartGeluid?.[n]?.(...a) } catch (e) {} }) }
  const tril = p => { laadGeluid().then(m => { try { m?.tril?.(p) } catch (e) {} }) }
  const el = (tag, k, tekst) => { const e = document.createElement(tag); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e }
  const knop = (k, tekst, op, data) => { const b = el('button', k, tekst); b.type = 'button'; b.onclick = op; if (data) b.dataset.knop = data; return b }

  // ── speler 1 houdt de stand bij ──
  function verstuurStand() { nr++; stuur('stand', { staat, nr, spelId: staat.spelId }) }
  function verwerk(wie, a) {   // alleen bij speler 1
    if (!a || typeof a !== 'object') return
    const s = staat
    if (a.soort === 'modus' && s.fase === 'kiezen' && !s.modus && (a.modus === 'vecht' || (a.modus === 'ruil' && !solo))) s.modus = a.modus
    else if (a.soort === 'kies' && s.fase === 'kiezen' && s.modus && a.mon && G.soort(a.mon.soort)) {
      s.mon[wie] = { ...a.mon, level: Math.max(1, Math.min(V.MAX_LEVEL, Math.floor(a.mon.level) || 1)) }
      s.akkoord = { 1: false, 2: false }
      if (s.modus === 'vecht' && s.mon[1] && s.mon[2]) {
        s.fase = 'vechten'
        s.gv = V.nieuwGevecht({ soort: s.mon[1].soort, level: s.mon[1].level }, { soort: s.mon[2].soort, level: s.mon[2].level })
        s.ronde = 1; s.gekozen = { 1: false, 2: false }; keuzes = {}
      }
    } else if (a.soort === 'akkoord' && s.fase === 'kiezen' && s.modus === 'ruil' && s.mon[1] && s.mon[2]) {
      s.akkoord[wie] = !s.akkoord[wie]
      if (s.akkoord[1] && s.akkoord[2]) { s.fase = 'ruilen'; s.ruilId = 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36) }
    } else if (a.soort === 'ruil-ok' && s.fase === 'ruilen' && a.ruilId === s.ruilId && wie === 2) {
      const r = G.ruil(st, s.mon[1].id, s.mon[2], s.ruilId)
      if (r.gelukt) { st = r.st; bewaar() }
      s.fase = 'klaar'; s.uitslag = 'geruild'
    } else if ((a.soort === 'aanval' || a.soort === 'opgeven') && s.fase === 'vechten' && a.ronde === s.ronde && !s.gekozen[wie]) {
      keuzes[wie] = a.soort === 'opgeven' ? { soort: 'opgeven' } : { soort: 'aanval', id: a.id }
      s.gekozen[wie] = true
      if (keuzes[1] && keuzes[2]) {
        const r = V.speelRonde(s.gv, keuzes[1], keuzes[2])
        s.gv = r.gv; s.log = { ronde: s.ronde, gebeurd: r.gebeurd }
        keuzes = {}; s.gekozen = { 1: false, 2: false }
        if (s.gv.klaar) { s.fase = 'klaar'; s.uitslag = s.gv.klaar === 'gewonnen' ? 'winst1' : 'winst2' }
        else s.ronde++
      }
    } else return
    verstuurStand(); teken()
  }
  let keuzes = {}
  function doe(a) {
    if (ik === 1) verwerk(1, a)
    else { stuur('actie', { ...a, spelId: staat.spelId }); pendingTeken() }
  }
  const pendingTeken = () => setTimeout(() => stuur('vraag-stand', { spelId: staat.spelId, nr }), 250)

  spelKanaal.on('broadcast', { event: 'actie' }, msg => {
    const p = msg.payload || {}
    if (ik !== 1 || (p.spelId ?? staat.spelId) !== staat.spelId) return
    verwerk(2, p)
  })
  spelKanaal.on('broadcast', { event: 'stand' }, msg => {
    const p = msg.payload || {}
    if (ik === 1 || !p.staat) return
    if ((p.spelId ?? 0) < staat.spelId || ((p.spelId ?? 0) === staat.spelId && (p.nr ?? 0) <= nr)) return
    staat = p.staat; nr = p.nr ?? nr; staat.spelId = p.spelId ?? staat.spelId
    // speler 2 ruilt eerst, en zegt dan ok (ook nog een keer als het bericht dubbel komt)
    if (staat.fase === 'ruilen' && staat.ruilId) {
      const r = G.ruil(st, staat.mon[2].id, staat.mon[1], staat.ruilId)
      if (r.gelukt) { st = r.st; bewaar() }
      stuur('actie', { soort: 'ruil-ok', ruilId: staat.ruilId, spelId: staat.spelId })
    }
    teken()
  })
  spelKanaal.on('broadcast', { event: 'vraag-stand' }, () => { if (ik === 1) stuur('stand', { staat, nr, spelId: staat.spelId }) })
  spelKanaal.on('broadcast', { event: 'opnieuw' }, msg => {
    const id = (msg.payload && msg.payload.spelId) || staat.spelId + 1
    if (id > staat.spelId) nieuwSpel(id)
  })
  function nieuwSpel(id) { staat = legeArena(id); nr = 0; keuzes = {}; getoondeRonde = 0; st = G.laad(opslag, uid); teken() }

  // ── tekenen ──
  function kop() {
    const k = el('div', 'gar-kop')
    k.append(el('div', 'gar-titel'), knop('gar-vraag', '❓', toonUitleg, 'uitleg'))   // de titel staat al in de titelbalk van het spel
    return k
  }
  function toonUitleg() {
    const laag = el('div', 'gar-uitleg'); const d = el('div')
    for (const r of [T('Kies samen: vechten of ruilen. Daarna kiest ieder een geomon uit zijn verzameling.'),
      T('Vechten: elke ronde kiezen jullie allebei een aanval. De snelste geomon valt eerst aan. Wie het leven van de ander op 0 krijgt, wint. Het is oefenen: je geomon raakt echt geen leven kwijt. Winnen geeft ervaring en munten.'),
      T('Ruilen: jullie zien wat de ander aanbiedt. Zijn jullie allebei akkoord, dan wisselen de geomon van eigenaar.')]) d.append(el('p', '', r))
    d.append(knop('gar-knop', T('Sluiten'), () => laag.remove()))
    laag.append(d); laag.onclick = e => { if (e.target === laag) laag.remove() }
    document.body.append(laag)
  }
  const status = tekst => { const s = el('div', 'gar-status', tekst); s.setAttribute('role', 'status'); return s }

  function teken() {
    muziek(staat.fase === 'vechten')
    doos.style.transform = webcamRuimte() ? 'scale(.94)' : ''
    if (bezigMetAnimatie) return
    const delen = [kop()]
    const s = staat
    if (!st.geomon.length) {
      delen.push(status(T('Je hebt nog geen geomon. Zet de widget Geomon op Home en kies een ei.')))
      doos.replaceChildren(...delen); return
    }
    if (s.fase === 'kiezen' && !s.modus) {
      delen.push(status(solo ? T('Oefen tegen de computer') : T('Wat gaan jullie doen?')))
      const g = el('div', 'gar-groot')
      g.append(knop('', '⚔️ ' + T('Vechten'), () => doe({ soort: 'modus', modus: 'vecht' }), 'vecht'))
      const r = knop('', '\u{1F504} ' + T('Ruilen'), () => doe({ soort: 'modus', modus: 'ruil' }), 'ruil'); r.disabled = solo
      if (solo) r.title = T('Ruilen kan alleen met een vriend')
      g.append(r)
      delen.push(g)
    } else if (s.fase === 'kiezen' && s.modus === 'vecht') {
      delen.push(status(s.mon[ik] ? T('Wachten tot {naam} een geomon kiest...', { naam: naamAnder }) : T('Met welke geomon vecht je?')))
      delen.push(monLijst())
    } else if ((s.fase === 'kiezen' || s.fase === 'ruilen') && s.modus === 'ruil') {
      delen.push(ruilScherm())
    } else if (s.fase === 'vechten' || (s.fase === 'klaar' && s.gv && s.uitslag !== 'geruild')) {
      delen.push(...gevechtScherm())
    } else if (s.fase === 'klaar' && s.uitslag === 'geruild') {
      delen.push(...klaarRuil())
    }
    doos.replaceChildren(...delen)
  }

  function monLijst() {
    const l = el('div', 'gar-lijst')
    for (const g of st.geomon) {
      const b = el('button', 'gar-mon' + (staat.mon[ik]?.id === g.id ? ' gekozen' : '')); b.type = 'button'; b.dataset.mon = g.id
      const img = el('img'); img.src = G.soort(g.soort).plaatje; img.alt = ''
      b.append(img, el('span', '', monNaam(g)), el('span', 'gar-klein', 'Lv ' + g.level))
      b.onclick = () => doe({ soort: 'kies', mon: G.deelbaar(G.bijwerken(st).geomon.find(x => x.id === g.id)) })
      l.append(b)
    }
    return l
  }

  function ruilKaart(m, wie, akkoord) {
    const k = el('div', 'gar-ruilkaart' + (akkoord ? ' akkoord' : '')); k.dataset.wie = wie
    k.append(el('div', 'gar-klein', wie === 'ik' ? T('Jij geeft') : T('Je krijgt')))
    if (m) {
      const img = el('img'); img.src = G.soort(m.soort)?.plaatje || ''; img.alt = ''
      k.append(img, el('div', 'gma-naam', monNaam(m)), el('div', 'gar-klein', 'Lv ' + m.level + ' · ❤️ ' + Math.round(m.leven) + '%'))
    } else k.append(el('div', 'gar-klein', wie === 'ik' ? T('Kies hieronder') : T('{naam} kiest nog...', { naam: naamAnder })))
    if (akkoord) k.append(el('div', 'gar-klein', '✔ ' + T('akkoord')))
    return k
  }
  function ruilScherm() {
    const s = staat
    const w = el('div'); w.style.cssText = 'display:flex;flex-direction:column;gap:10px'
    const r = el('div', 'gar-ruil')
    r.append(ruilKaart(s.mon[ik], 'ik', s.akkoord[ik]), el('div', 'gar-pijl', '⇄'), ruilKaart(s.mon[ander], 'ander', s.akkoord[ander]))
    w.append(r)
    if (s.fase === 'ruilen') { w.append(status(T('Ruilen...'))); return w }
    const ak = knop('gar-knop', s.akkoord[ik] ? T('✖ Toch niet') : '✔ ' + T('Akkoord'), () => doe({ soort: 'akkoord' }), 'akkoord')
    ak.disabled = !(s.mon[1] && s.mon[2])
    w.append(status(s.akkoord[ander] && !s.akkoord[ik] ? T('{naam} is akkoord. Jij ook?', { naam: naamAnder }) : T('Kies welke geomon jij wilt ruilen.')), ak, monLijst())
    return w
  }
  function klaarRuil() {
    const s = staat
    const kreeg = s.mon[ander]
    return [status('\u{1F504} ' + T('Geruild! {naam} woont nu in je verblijf.', { naam: monNaam(kreeg) })), ruilKaart(kreeg, 'ander', true),
      knop('gar-knop', '↻ ' + T('Opnieuw spelen'), opnieuw, 'opnieuw')]
  }

  // het gevecht: ik onderaan links, de ander bovenaan rechts (speler 2 ziet het gespiegeld)
  let schermDelen = null
  function gevechtScherm() {
    const s = staat, gv = s.gv
    const mijnKant = ik === 1 ? 'mijn' : 'wild', zijnKant = ik === 1 ? 'wild' : 'mijn'
    const balk = (kant, m) => {
      const b = el('div', 'gmg-balk'); b.dataset.kant = kant
      const v = gv[kant]
      const lb = maakLevensbalk({ label: T('Leven van {naam}', { naam: monNaam(m) }), vulKlasse: 'gmg-hpvul', tekstKlasse: 'gmg-getal' })
      lb.zet(v.leven, v.max)
      b.append(el('div', 'gmg-kop', monNaam(m) + ' · Lv ' + v.level), lb.el)
      return { b, lb }
    }
    const bz = balk(zijnKant, s.mon[ander]), bm = balk(mijnKant, s.mon[ik])
    const arena = el('div', 'gmo-veld gmg-arena gmv-diepte'); arena.dataset.gebied = 'arena'   // v7: diepte (geomonveld.js)
    // 4 dec 2026: jouw geomon van achteren, die van je vriend van voren (bijna op: gewond); een kip zweeft als een ballonnetje
    const soZ = G.soort(s.mon[ander].soort), soM = G.soort(s.mon[ik].soort), vz = gv[zijnKant]
    const gewond = vz.leven > 0 && vz.leven / vz.max < 0.25
    const imgZ = el('img', 'gmg-wild'); imgZ.src = G.plaatjeVan(soZ, gewond ? 'gewond' : 'voor'); imgZ.alt = ''
    const imgM = el('img', 'gmg-mijn'); imgM.src = G.plaatjeVan(soM, 'achter'); imgM.alt = ''
    const ballonZ = el('div', 'gmg-ballon wild' + (G.zweeftIn(soZ, gewond ? 'gewond' : 'voor') ? ' zweeft' : '')), ballonM = el('div', 'gmg-ballon mijn' + (G.zweeftIn(soM, 'achter') ? ' zweeft' : ''))
    ballonZ.append(imgZ); ballonM.append(imgM)
    if (!gewond) mediteer(imgZ, ballonZ, soZ)        // Yogi landt soms en spiekt (6 dec 2026)
    arena.append(ballonZ, ballonM)
    const tekst = el('div', 'gmg-tekst')
    const rij = el('div', 'gmg-aanvallen')
    const onder = el('div', 'gmg-onder')
    if (s.fase === 'vechten') {
      for (const id of gv[mijnKant].aanvallen) {
        const b = el('button', 'gmg-knop', aanvalNaam(id)); b.type = 'button'; b.dataset.aanval = id
        b.disabled = s.gekozen[ik]
        b.onclick = () => { for (const x of rij.children) x.disabled = true; klank('tik'); doe({ soort: 'aanval', id, ronde: s.ronde }) }
        rij.append(b)
      }
      const opg = knop('gmg-knop rustig', '\u{1F3F3}️ ' + T('Opgeven'), () => doe({ soort: 'opgeven', ronde: s.ronde }), 'opgeven'); opg.disabled = s.gekozen[ik]
      onder.append(opg)
      tekst.textContent = s.gekozen[ik] ? T('Wachten op {naam}...', { naam: naamAnder })
        : (s.gekozen[ander] ? T('{naam} heeft gekozen. Wat doe jij?', { naam: naamAnder }) : T('Ronde {n}: wat doet {mon}?', { n: s.ronde, mon: monNaam(s.mon[ik]) }))
    } else {
      const ikWon = (s.uitslag === 'winst1') === (ik === 1)
      tekst.textContent = ikWon ? '\u{1F389} ' + T('Jij wint!') : '\u{1F622} ' + T('{naam} wint!', { naam: naamAnder })
      const bel = beloning(ikWon)
      if (bel) tekst.textContent += '\n' + bel
      onder.append(knop('gmg-knop', '↻ ' + T('Opnieuw spelen'), opnieuw, 'opnieuw'))
      onder.style.gridTemplateColumns = '1fr'
    }
    schermDelen = { bz, bm, imgZ, imgM, tekst, arena, mijnKant, zijnKant }
    return [bz.b, arena, bm.b, tekst, rij, onder]
  }

  // Een nieuwe ronde: eerst laten zien wat er gebeurde (met de balken van voor de ronde), dan pas het nieuwe scherm
  async function speelLogAf(vorigeGv) {
    const s = staat
    if (!s.log || s.log.ronde <= getoondeRonde) return false
    getoondeRonde = s.log.ronde
    if (!vorigeGv) return false
    bezigMetAnimatie = true
    const echt = s.gv, echtFase = s.fase, echtGekozen = s.gekozen
    // het scherm van vóór de ronde (nog niet laten zien wie wint: dat komt na de animatie)
    s.gv = vorigeGv; s.fase = 'vechten'; s.gekozen = { 1: true, 2: true }
    bezigMetAnimatie = false; oudTeken(); bezigMetAnimatie = true
    const d = schermDelen, getoond = { mijn: vorigeGv.mijn.leven, wild: vorigeGv.wild.leven }
    for (const x of d.arena.parentElement?.querySelectorAll('.gmg-knop') || []) x.disabled = true
    for (const g of s.log.gebeurd) {
      const ikDeed = g.wie === d.mijnKant
      const doel = g.wie === 'mijn' ? 'wild' : 'mijn'
      const wieNaam = ikDeed ? monNaam(s.mon[ik]) : monNaam(s.mon[ander]), doelImg = ikDeed ? d.imgZ : d.imgM
      if (g.opgeven) { d.tekst.textContent = T('{naam} geeft op.', { naam: ikDeed ? T('Jij') : naamAnder }); await wacht(700); continue }
      d.tekst.textContent = T('{naam} gebruikt {aanval}!', { naam: wieNaam, aanval: aanvalNaam(g.aanval) })
      const ikImg = ikDeed ? d.imgM : d.imgZ
      ikImg.classList.remove('val-mijn', 'val-wild'); void ikImg.offsetWidth; ikImg.classList.add(ikDeed ? 'val-mijn' : 'val-wild')
      await wacht(450)
      if (!g.raak) { d.tekst.textContent = T('Mis!'); klank('nee') }
      else if (g.effectief === 'immuun') { d.tekst.textContent = T('Immuun! Het doet niets.'); klank('nee') }
      else if (g.schade) {
        if (g.effectief) d.tekst.textContent += '\n' + T(g.effectief === 'super' ? 'Super effectief!' : 'Niet zo effectief...')
        getoond[doel] -= g.schade
        doelImg.classList.remove('geraakt'); void doelImg.offsetWidth; doelImg.classList.add('geraakt')
        const b = doel === d.mijnKant ? d.bm : d.bz, max = echt[doel].max
        b.lb.zet(getoond[doel], max)
        klank('leg', 1); tril(30)
      } else if (g.genezen) {
        getoond[g.wie] += g.genezen
        const b = g.wie === d.mijnKant ? d.bm : d.bz, max = echt[g.wie].max
        b.lb.zet(getoond[g.wie], max)
        klank('pop')
      } else if (g.effect === 'aanval-omlaag' || g.effect === 'verdediging-omlaag') {
        const doelNaam = ikDeed ? monNaam(s.mon[ander]) : monNaam(s.mon[ik])
        d.tekst.textContent = g.effect === 'aanval-omlaag' ? T('De aanval van {naam} gaat omlaag!', { naam: doelNaam }) : T('De verdediging van {naam} gaat omlaag!', { naam: doelNaam })
        klank('straf')
      }
      await wacht(650)
    }
    s.gv = echt; s.fase = echtFase; s.gekozen = echtGekozen; bezigMetAnimatie = false
    return true
  }

  let evolutieTekst = ''
  function beloning(ikWon) {
    const s = staat, sleutel = s.spelId + ':' + s.ronde
    const mijnMon = s.mon[ik]
    const tegen = s.mon[ander]?.level || 1
    const xp = ikWon ? 10 + 5 * tegen : 5
    const munten = ikWon ? (solo ? 1 : 3) : 0
    if (!beloond.has(sleutel)) {
      beloond.add(sleutel); evolutieTekst = ''
      if (st.geomon.some(g => g.id === mijnMon.id)) {
        const r = G.beloon(G.laad(opslag, uid), mijnMon.id, { xp, munten }); st = r.st; bewaar()
        if (r.omhoog) setTimeout(() => klank('speciaal'), 600)
        if (r.evolutie) evolutieTekst = ' · ✨ ' + T('{oud} is nu een {nieuw}!', { oud: mijnMon.naam || soortNaam(r.evolutie.van), nieuw: soortNaam(r.evolutie.naar) })   // 9 dec 2026
      }
      klank(ikWon ? 'win' : 'straf')
      if (!ikWon) meldGeslagen('ik', 1, { geluid: false })
      if (solo) { try { window.fibroSoloUitslag?.(ikWon ? 'winst' : 'verlies') } catch (e) {} }
    }
    return T('+{n} ervaring', { n: xp }) + (munten ? '  ·  ' + T('+{n} munten', { n: munten }) : '') + evolutieTekst
  }

  function opnieuw() { const id = Math.max(Date.now(), staat.spelId + 1); nieuwSpel(id); stuur('opnieuw', { spelId: id }) }

  // Elke nieuwe stand: eerst de ronde laten zien, dan tekenen. Trillen als je weer mag kiezen.
  let vorigeGv = null
  const oudTeken = teken
  teken = function () {
    const s = staat
    if (s.log && s.log.ronde > getoondeRonde && vorigeGv && !bezigMetAnimatie) {
      const v = vorigeGv; vorigeGv = s.gv ? JSON.parse(JSON.stringify(s.gv)) : null
      speelLogAf(v).then(() => { oudTeken(); if (staat.fase === 'vechten') tril([40, 30, 40]) })
      return
    }
    if (s.log && s.log.ronde > getoondeRonde && !vorigeGv) getoondeRonde = s.log.ronde
    vorigeGv = s.gv ? JSON.parse(JSON.stringify(s.gv)) : null
    oudTeken()
  }

  const stopWebcam = opWebcamWissel(() => teken())
  const timer = setInterval(() => {
    if (!doos.isConnected) { clearInterval(timer); stopWebcam(); muziek(false); inhoud.classList.remove('gar-achter'); return }
    if (ik === 2) stuur('vraag-stand', { spelId: staat.spelId, nr })
    else if (staat.fase === 'ruilen') verstuurStand()     // speler 1 wacht op het ok van speler 2
  }, 3000)
  nieuwSpel(0)
  if (ik === 2) stuur('vraag-stand', { spelId: 0, nr: 0 })
}
