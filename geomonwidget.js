// geomonwidget.js (v2, 1 dec 2026, Marcel) - de widget 🥚 Geomon op Home: je geomon woont hier.
//
// In gewone woorden:
//   - Nog geen geomon? Dan kies je één van drie eieren; daar komt je eerste geomon uit.
//   - 🏠 Verblijf: je geomon woont in zijn hokje en rust (zijn meters zakken half zo snel).
//   - 🌿 Vrij: je laat hem eruit, dan is hij in tamagotchi-modus: voeren, borstelen en spelen.
//   - 📡 Radar aan/uit: met de radar aan telt de app hoeveel je loopt (geomonradar.js); elke 100 meter kom je een wilde
//     geomon tegen uit het gebied waar je bent (geomongebied.js). Vangen = 3 pogingen; een gevangen geomon wordt
//     "gedigitaliseerd" en woont daarna in je verblijf. Radar uit = de GPS blijft helemaal uit.
//   - Meer dan één geomon: met ◀ ▶ kies je wie er in de widget woont.
//   - Testmodus (binnen "lopen"): open Home met ?geomontest=1 (uit: ?geomontest=0); dan staat er een knop 🚶 +100 m.
// Hij beweegt met een eenvoudige animatie (ademen en wiebelen); met honger, vies of verdrietig beweegt hij trager.
// Alles staat op dit toestel (geomon.js); persoonlijk, dus alleen op je eigen Home.
import * as G from './geomon.js?v=2'
import { laadKaart, gebiedOp, BRON } from './geomongebied.js?v=1'
import { maakTeller, startRadar } from './geomonradar.js?v=1'

const vul = (s, w) => String(s).replace(/\{(\w+)\}/g, (m, k) => (w && k in w ? w[k] : m))
const STEM_ICOON = { blij: '\u{1F60A}', honger: '\u{1F37D}️', vies: '\u{1FAE7}', verdrietig: '\u{1F4A7}', gewoon: '' }
const ACTIE_ICOON = { voeren: '\u{1F34E}', borstelen: '\u{1FAA5}', spelen: '⚽' }
const GEBIED_ICOON = { water: '\u{1F30A}', stad: '\u{1F3D9}\uFE0F', bos: '\u{1F333}', platteland: '\u{1F33E}', onbekend: '\u{1F9ED}' }
const GEBIED_TEKST = { water: 'Bij het water', stad: 'In de stad', bos: 'In het bos of park', platteland: 'Op het platteland', onbekend: 'Ergens onderweg' }
const ZWEEF = { voeren: '\u{1F34E}', borstelen: '✨', spelen: '\u{1F49C}', aai: '\u{1F49C}' }

function zetStijl() {
  if (document.getElementById('gmw-css')) return
  const s = document.createElement('style'); s.id = 'gmw-css'
  s.textContent = `.gmw{display:flex;flex-direction:column;gap:7px;width:100%;height:100%;min-height:0;font-size:12px;text-align:left}
.gmw-veld{position:relative;flex:1;min-height:110px;border-radius:14px;overflow:hidden;display:flex;align-items:flex-end;justify-content:center;
  background:radial-gradient(ellipse at 50% 115%,#4c8f3a 0 38%,transparent 39%),linear-gradient(#7cc7ef,#bfe6f7 70%)}
.gmw-veld.hok{background:linear-gradient(#3b2414,#2a170c);box-shadow:inset 0 0 0 6px #6b4022,inset 0 -18px 0 6px #5a351c}
.gmw-sprong{position:relative;z-index:1;height:88%;aspect-ratio:1;display:flex;align-items:flex-end;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.gmw-mon{width:100%;height:100%;object-fit:contain;transform-origin:50% 100%;animation:gmw-adem 2.2s ease-in-out infinite;pointer-events:none;user-select:none}
.gmw-mon.blij{animation-duration:1.5s}
.gmw-mon.honger,.gmw-mon.vies,.gmw-mon.verdrietig{animation-duration:3.6s;filter:saturate(.7)}
.gmw-veld.hok .gmw-mon{animation-duration:3.2s}
.gmw-sprong.hop{animation:gmw-hop .55s ease-out}
.gmw-tralies{position:absolute;inset:6px 6px 24px;z-index:2;pointer-events:none;
  background:repeating-linear-gradient(90deg,transparent 0 30px,#4a2a14 30px 37px,#8a5a32 37px 38px,transparent 38px 44px)}
.gmw-bak{position:absolute;left:12px;bottom:8px;z-index:3;font-size:20px}
.gmw-stem{position:absolute;right:10px;top:8px;z-index:3;font-size:22px;filter:drop-shadow(0 1px 2px #0006)}
.gmw-zweef{position:absolute;z-index:4;left:50%;bottom:55%;font-size:24px;pointer-events:none;animation:gmw-zweef 1s ease-out forwards}
.gmw-meters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.gmw-meter{display:flex;align-items:center;gap:4px;min-width:0}
.gmw-balk{flex:1;height:8px;border-radius:5px;background:#ffffff1f;overflow:hidden}
.gmw-vul{height:100%;border-radius:5px;background:#c084fc;transition:width .4s}
.gmw-vul.laag{background:#ff8fa3}
.gmw-acties{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.gmw-knop{min-height:36px;padding:6px 4px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gmw-knop:active{transform:scale(.96)}
.gmw-onder{display:flex;gap:6px}
.gmw-wissel{flex:1;display:grid;grid-template-columns:1fr 1fr;padding:3px;border-radius:14px;background:#ffffff14}
.gmw-wissel button{min-height:32px;border:0;border-radius:11px;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer;opacity:.75}
.gmw-wissel button.aan{background:#8b3fd1;color:#fff;opacity:1}
.gmw-radar{min-height:38px;padding:0 10px;border:0;border-radius:14px;background:#ffffff14;color:inherit;font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}
.gmw-radar.aan{background:#0e7490;color:#fff;box-shadow:0 0 10px #22d3ee88}
.gmw-kies{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;height:100%;text-align:center}
.gmw-kies-titel{font-size:15px;font-weight:900}
.gmw-eieren{display:flex;gap:14px;justify-content:center;align-items:flex-end}
.gmw-ei{width:58px;height:74px;border:3px solid #1d1622;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;cursor:pointer;
  background:radial-gradient(circle at 30% 30%,#fff9 0 12%,transparent 13%),radial-gradient(circle at 65% 62%,var(--vlek) 0 14%,transparent 15%),
  radial-gradient(circle at 35% 70%,var(--vlek) 0 9%,transparent 10%),radial-gradient(circle at 70% 30%,var(--vlek) 0 8%,transparent 9%),#f4ecd8;
  animation:gmw-wiebel 2.4s ease-in-out infinite;transform-origin:50% 90%}
.gmw-ei:nth-child(2){animation-delay:.4s}.gmw-ei:nth-child(3){animation-delay:.8s}
.gmw-ei.kraak{animation:gmw-kraak .9s ease-in-out forwards}
.gmw-uitleg{font-size:11px;opacity:.75;line-height:1.4}
.gmw-info{position:absolute;right:8px;bottom:8px;z-index:3;padding:3px 8px;border-radius:10px;background:#0e7490e6;color:#fff;font-size:11px;font-weight:700}
.gmw-pijlen{position:absolute;left:8px;top:8px;z-index:3;display:flex;align-items:center;gap:4px;padding:2px;border-radius:12px;background:#0007;color:#fff;font-size:11px;font-weight:700}
.gmw-pijlen button{width:28px;height:28px;border:0;border-radius:10px;background:#ffffff22;color:#fff;font:inherit;cursor:pointer}
.gmw-test{position:absolute;left:50%;top:8px;z-index:3;transform:translateX(-50%);padding:5px 10px;border:2px dashed #fde68a;border-radius:12px;background:#000a;color:#fde68a;font:inherit;font-weight:800;cursor:pointer}
.gmw-melding{position:absolute;left:8px;right:8px;top:42px;z-index:5;padding:8px 10px;border-radius:12px;background:#7f1d1df0;color:#fff;font-size:12px;line-height:1.35}
.gmo{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:#05010ccc;backdrop-filter:blur(3px);animation:gmo-in .25s ease-out}
.gmo-kaart{width:min(360px,92vw);padding:16px;border-radius:22px;background:#1a0a2e;border:2px solid #c084fc;box-shadow:0 0 30px #8b3fd188;color:#fff;text-align:center;font-family:inherit}
.gmo-titel{font-size:19px;font-weight:900}
.gmo-gebied{margin-top:2px;font-size:13px;opacity:.8}
.gmo-veld{position:relative;height:220px;margin:12px 0 10px;border-radius:16px;overflow:hidden;display:flex;align-items:flex-end;justify-content:center}
.gmo-veld[data-gebied=water]{background:linear-gradient(#7dd3fc,#0ea5e9 62%,#0369a1)}
.gmo-veld[data-gebied=stad]{background:linear-gradient(#c7d2fe,#94a3b8 62%,#475569)}
.gmo-veld[data-gebied=bos]{background:linear-gradient(#bbf7d0,#4ade80 55%,#166534)}
.gmo-veld[data-gebied=platteland]{background:linear-gradient(#bae6fd,#fef08a 58%,#65a30d 60%,#3f6212)}
.gmo-veld[data-gebied=onbekend]{background:linear-gradient(#e9d5ff,#a78bfa 60%,#5b21b6)}
.gmo-mon{height:88%;max-width:90%;object-fit:contain;transform-origin:50% 100%;animation:gmw-adem 1.8s ease-in-out infinite}
.gmo-mon.wild{filter:contrast(1.12) saturate(1.2) drop-shadow(0 6px 6px #0006)}
.gmo-mon.schud{animation:gmo-schud .5s ease-in-out}
.gmo-mon.weg{animation:gmo-weg .8s ease-in forwards}
.gmo-scan{position:absolute;inset:0;pointer-events:none;opacity:0;background:repeating-linear-gradient(0deg,#22d3ee55 0 2px,transparent 2px 6px)}
.gmo-veld.digi .gmo-scan{animation:gmo-scan 1.4s steps(14) forwards}
.gmo-veld.digi .gmo-mon{animation:gmo-digi 1.4s steps(10) forwards}
.gmo-tekst{min-height:20px;font-size:14px;font-weight:700;color:#e9d5ff}
.gmo-knoppen{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.gmo-knoppen.een{grid-template-columns:1fr}
.gmo-knop{min-height:46px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.gmo-knop.rustig{background:#ffffff1a}
.gmo-knop:disabled{opacity:.5}
.gmo-bron{margin-top:10px;font-size:10px;opacity:.55}
@keyframes gmo-in{from{opacity:0}to{opacity:1}}
@keyframes gmo-schud{0%,100%{transform:rotate(0)}25%{transform:rotate(-9deg) scale(.95)}50%{transform:rotate(9deg) scale(.95)}75%{transform:rotate(-5deg)}}
@keyframes gmo-weg{to{transform:translateX(140%) rotate(18deg);opacity:0}}
@keyframes gmo-scan{0%{opacity:1;transform:translateY(-100%)}60%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(0)}}
@keyframes gmo-digi{0%{filter:none;transform:none}20%{filter:hue-rotate(90deg) contrast(2);transform:translateX(-6px) skewX(8deg)}40%{filter:hue-rotate(180deg) brightness(1.6);transform:translateX(5px) scaleY(.9)}60%{filter:hue-rotate(270deg) contrast(1.8);transform:translateX(-3px) skewX(-6deg)}80%{filter:brightness(2.2);transform:scale(1.05)}100%{filter:none;transform:none}}
@keyframes gmw-adem{0%,100%{transform:translateY(0) scale(1,1)}50%{transform:translateY(-4px) scale(1.03,.97)}}
@keyframes gmw-hop{0%{transform:translateY(0)}35%{transform:translateY(-24%)}65%{transform:translateY(0) scaleY(.92)}100%{transform:none}}
@keyframes gmw-zweef{from{transform:translate(-50%,0);opacity:1}to{transform:translate(-50%,-60px);opacity:0}}
@keyframes gmw-wiebel{0%,70%,100%{transform:rotate(0)}78%{transform:rotate(-8deg)}86%{transform:rotate(8deg)}94%{transform:rotate(-4deg)}}
@keyframes gmw-kraak{0%{transform:rotate(0)}20%{transform:rotate(-14deg)}40%{transform:rotate(14deg)}60%{transform:rotate(-10deg) scale(1.08)}100%{transform:scale(1.4);opacity:0}}
@media (prefers-reduced-motion:reduce){.gmw-mon,.gmw-ei,.gmw-sprong.hop,.gmo-mon,.gmo-veld.digi .gmo-mon{animation:none}}`
  document.head.append(s)
}

export function tekenGeomonWidget(c, { uid = '', T = globalThis.T || vul, storage = globalThis.localStorage, nu = () => Date.now() } = {}) {
  zetStijl()
  const tt = (s, w) => { try { return T(s, w) } catch (e) { return vul(s, w) } }
  const isEn = () => { try { return localStorage.getItem('fibro_taal') === 'en' } catch (e) { return false } }
  const soortNaam = s => (isEn() ? s.naamEn : s.naam)
  let st = G.laad(storage, uid, nu())
  const doos = document.createElement('div'); doos.className = 'gmw'
  c.replaceChildren(doos)
  const bewaar = () => G.bewaar(storage, uid, st)
  const testmodus = (() => {
    try {
      const q = new URLSearchParams(location.search).get('geomontest')
      if (q === '1') localStorage.setItem('fibro_geomon_test', '1')
      if (q === '0') localStorage.removeItem('fibro_geomon_test')
      return localStorage.getItem('fibro_geomon_test') === '1'
    } catch (e) { return false }
  })()

  // ---- de radar: alleen met de radar aan, alleen zolang de widget op het scherm staat ----
  let kaart = null, gebied = 'onbekend', stopGps = null, infoEl = null
  const teller = maakTeller()
  const werkInfoBij = () => { if (infoEl) infoEl.textContent = (GEBIED_ICOON[gebied] || '') + ' ' + tt('nog {m} m', { m: teller.totTot() }) }
  const stopRadar = () => { if (stopGps) { stopGps(); stopGps = null } }
  function meld(tekst) {
    const veld = doos.querySelector('.gmw-veld'); if (!veld) return
    const m = document.createElement('div'); m.className = 'gmw-melding'; m.textContent = tekst
    veld.append(m); setTimeout(() => m.remove(), 7000)
  }
  function zorgRadar() {
    if (!st.radar || !doos.isConnected) { stopRadar(); return }
    if (stopGps) return
    laadKaart().then(k => { kaart = k })
    stopGps = startRadar(p => {
      if (!doos.isConnected || !st.radar) { stopRadar(); return }
      gebied = gebiedOp(kaart, p.lat, p.lon)
      const n = teller.punt(p)
      werkInfoBij()
      if (n > 0) ontmoeting(gebied)
    }, fout => {
      if (fout !== 'geweigerd' && fout !== 'geen-gps') return     // even geen signaal: gewoon doorgaan
      stopRadar(); st = G.zetRadar(st, false); bewaar(); teken()
      meld(fout === 'geweigerd' ? tt('Stekky mag je locatie niet gebruiken. Zet het aan in de instellingen van je telefoon of browser.')
        : tt('Deze telefoon kan geen locatie geven.'))
    })
  }

  // ---- een wilde geomon! ----
  let open = null
  function ontmoeting(waar) {
    if (open && open.isConnected) return
    const s = G.kiesOntmoeting(waar)
    try { navigator.vibrate?.([90, 50, 90]) } catch (e) {}
    const naam = soortNaam(s)
    const laag = document.createElement('div'); laag.className = 'gmo'; laag.dataset.soort = s.id
    const kaartEl = document.createElement('div'); kaartEl.className = 'gmo-kaart'
    const titel = document.createElement('div'); titel.className = 'gmo-titel'; titel.textContent = tt('Een wilde {naam}!', { naam })
    const plek = document.createElement('div'); plek.className = 'gmo-gebied'; plek.textContent = (GEBIED_ICOON[waar] || '') + ' ' + tt(GEBIED_TEKST[waar] || GEBIED_TEKST.onbekend)
    const veld = document.createElement('div'); veld.className = 'gmo-veld'; veld.dataset.gebied = GEBIED_ICOON[waar] ? waar : 'onbekend'
    const mon = document.createElement('img'); mon.className = 'gmo-mon wild'; mon.alt = naam; mon.src = s.wild || s.plaatje; mon.draggable = false
    const scan = document.createElement('div'); scan.className = 'gmo-scan'
    veld.append(mon, scan)
    const tekst = document.createElement('div'); tekst.className = 'gmo-tekst'
    const knoppen = document.createElement('div'); knoppen.className = 'gmo-knoppen'
    const bron = document.createElement('div'); bron.className = 'gmo-bron'; bron.textContent = tt('Kaart: {bron}', { bron: tt(BRON) })
    const sluit = () => { laag.remove(); open = null; teken() }
    const eenKnop = (label, op) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gmo-knop'; b.dataset.knop = 'klaar'; b.textContent = label; b.onclick = op
      knoppen.className = 'gmo-knoppen een'; knoppen.replaceChildren(b)
    }
    let over = G.VANG_POGINGEN
    const vangKnop = document.createElement('button'); vangKnop.type = 'button'; vangKnop.className = 'gmo-knop'; vangKnop.dataset.knop = 'vang'
    const laatKnop = document.createElement('button'); laatKnop.type = 'button'; laatKnop.className = 'gmo-knop rustig'; laatKnop.dataset.knop = 'laat'
    laatKnop.textContent = '\u{1F3C3} ' + tt('Laat gaan'); laatKnop.onclick = sluit
    const zetVangTekst = () => { vangKnop.textContent = '\u{1F3AF} ' + tt('Vangen ({n})', { n: over }) }
    zetVangTekst()
    vangKnop.onclick = () => {
      vangKnop.disabled = laatKnop.disabled = true
      mon.classList.remove('schud'); void mon.offsetWidth; mon.classList.add('schud')
      tekst.textContent = tt('Vangen...')
      setTimeout(() => {
        over--
        if (G.lukt()) {
          veld.classList.add('digi')
          tekst.textContent = tt('Digitaliseren...')
          setTimeout(() => { mon.src = s.plaatje; mon.classList.remove('wild') }, 700)
          setTimeout(() => {
            st = G.vang(st, s.id, nu()); bewaar()
            laag.dataset.uitslag = 'gevangen'
            tekst.textContent = tt('Gevangen! {naam} woont nu in je verblijf.', { naam })
            eenKnop('✔ ' + tt('Mooi!'), sluit)
          }, 1450)
        } else if (over > 0) {
          tekst.textContent = tt('Bijna! Hij glipte weg.')
          zetVangTekst(); vangKnop.disabled = laatKnop.disabled = false
        } else {
          mon.classList.add('weg')
          laag.dataset.uitslag = 'weg'
          tekst.textContent = tt('{naam} is weggelopen.', { naam })
          eenKnop(tt('Sluiten'), sluit)
        }
      }, 550)
    }
    knoppen.append(vangKnop, laatKnop)
    kaartEl.append(titel, plek, veld, tekst, knoppen, bron)
    laag.append(kaartEl)
    laag.onclick = e => e.stopPropagation()
    document.body.append(laag)
    open = laag
  }

  const knop = (klasse, tekst, op) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = klasse; b.textContent = tekst
    b.onclick = e => { e.stopPropagation(); op(b) }
    return b
  }
  const zweef = (veld, icoon) => {
    const z = document.createElement('div'); z.className = 'gmw-zweef'; z.textContent = icoon
    veld.append(z); setTimeout(() => z.remove(), 1100)
  }
  const hop = sprong => { sprong.classList.remove('hop'); void sprong.offsetWidth; sprong.classList.add('hop') }

  function kiesScherm() {
    const k = document.createElement('div'); k.className = 'gmw-kies'
    const titel = document.createElement('div'); titel.className = 'gmw-kies-titel'; titel.textContent = tt('Kies je eerste geomon')
    const uitleg = document.createElement('div'); uitleg.className = 'gmw-uitleg'; uitleg.textContent = tt('Tik op een ei. Wat komt eruit?')
    const rij = document.createElement('div'); rij.className = 'gmw-eieren'
    let bezig = false
    for (const s of G.SOORTEN) {
      const ei = knop('gmw-ei', '', b => {
        if (bezig) return
        bezig = true
        b.classList.add('kraak')
        setTimeout(() => { st = G.kiesEerste(st, s.id, nu()); bewaar(); teken(true) }, 900)
      })
      ei.dataset.soort = s.id
      ei.style.setProperty('--vlek', s.kleur)
      ei.setAttribute('aria-label', tt('Ei'))
      rij.append(ei)
    }
    k.append(titel, rij, uitleg)
    doos.replaceChildren(k)
  }

  let meterEls = null, monEl = null, stemEl = null
  function werkMetersBij() {
    const g = G.actieve(st)
    if (!g || !meterEls) return
    for (const [k, el] of Object.entries(meterEls)) {
      el.style.width = Math.round(g[k]) + '%'
      el.classList.toggle('laag', g[k] < 25)
      el.parentElement.title = Math.round(g[k]) + '%'
    }
    const stem = G.stemming(g)
    monEl.className = 'gmw-mon ' + stem
    stemEl.textContent = STEM_ICOON[stem] || ''
    doos.dataset.stemming = stem
  }

  function teken(net = false) {
    const g = G.actieve(st)
    if (!g) { kiesScherm(); return }
    const s = G.soort(g.soort)
    doos.dataset.modus = st.vrij ? 'vrij' : 'verblijf'
    const veld = document.createElement('div'); veld.className = 'gmw-veld' + (st.vrij ? '' : ' hok')
    const sprong = document.createElement('div'); sprong.className = 'gmw-sprong'
    monEl = document.createElement('img'); monEl.alt = g.naam || soortNaam(s); monEl.src = s.plaatje; monEl.draggable = false
    sprong.append(monEl)
    stemEl = document.createElement('div'); stemEl.className = 'gmw-stem'
    veld.append(sprong, stemEl)
    if (!st.vrij) {
      const tralies = document.createElement('div'); tralies.className = 'gmw-tralies'
      const bak = document.createElement('div'); bak.className = 'gmw-bak'; bak.textContent = '\u{1F963}'
      veld.append(tralies, bak)
    }
    infoEl = null
    if (st.radar) {
      infoEl = document.createElement('div'); infoEl.className = 'gmw-info'; veld.append(infoEl)
      if (testmodus) {
        veld.append(knop('gmw-test', '\u{1F6B6} +100 m', () => {
          const lijst = ['water', 'stad', 'bos', 'platteland']
          if (teller.loop(100) > 0) ontmoeting(gebied !== 'onbekend' ? gebied : lijst[Math.floor(Math.random() * lijst.length)])
          werkInfoBij()
        }))
      }
    }
    if (st.geomon.length > 1) {
      const pijlen = document.createElement('div'); pijlen.className = 'gmw-pijlen'
      const i = st.geomon.findIndex(x => x.id === g.id)
      const naar = d => { const n = st.geomon[(i + d + st.geomon.length) % st.geomon.length]; st = G.kiesActief(st, n.id, nu()); bewaar(); teken() }
      const tel = document.createElement('span'); tel.textContent = (i + 1) + '/' + st.geomon.length
      const terug = knop('', '◀', () => naar(-1)); terug.dataset.pijl = 'terug'
      const verder = knop('', '▶', () => naar(1)); verder.dataset.pijl = 'verder'
      pijlen.append(terug, tel, verder)
      veld.append(pijlen)
    }
    sprong.onclick = e => {
      e.stopPropagation()
      hop(sprong)
      if (st.vrij) zweef(veld, ZWEEF.aai)
    }

    const meters = document.createElement('div'); meters.className = 'gmw-meters'
    meterEls = {}
    for (const [k, icoon, naam] of [['buik', '\u{1F356}', 'Buik'], ['blij', '\u{1F49C}', 'Blij'], ['schoon', '✨', 'Schoon']]) {
      const m = document.createElement('div'); m.className = 'gmw-meter'; m.dataset.meter = k
      const i = document.createElement('span'); i.textContent = icoon; i.title = tt(naam)
      const balk = document.createElement('div'); balk.className = 'gmw-balk'
      const v = document.createElement('div'); v.className = 'gmw-vul'
      balk.append(v); m.append(i, balk); meters.append(m)
      meterEls[k] = v
    }

    const delen = [veld, meters]
    if (st.vrij) {
      const acties = document.createElement('div'); acties.className = 'gmw-acties'
      for (const [actie, naam] of [['voeren', 'Voeren'], ['borstelen', 'Borstelen'], ['spelen', 'Spelen']]) {
        const b = knop('gmw-knop', ACTIE_ICOON[actie] + ' ' + tt(naam), () => {
          st = G.verzorg(st, actie, nu()); bewaar()
          hop(sprong); zweef(veld, ZWEEF[actie]); werkMetersBij()
        })
        b.dataset.actie = actie
        acties.append(b)
      }
      delen.push(acties)
    }

    const onder = document.createElement('div'); onder.className = 'gmw-onder'
    const wissel = document.createElement('div'); wissel.className = 'gmw-wissel'
    const zet = vrij => { if (st.vrij === vrij) return; st = G.zetVrij(st, vrij, nu()); bewaar(); teken() }
    const hokKnop = knop(st.vrij ? '' : 'aan', '\u{1F3E0} ' + tt('Verblijf'), () => zet(false)); hokKnop.dataset.modus = 'verblijf'
    const vrijKnop = knop(st.vrij ? 'aan' : '', '\u{1F33F} ' + tt('Vrij'), () => zet(true)); vrijKnop.dataset.modus = 'vrij'
    wissel.append(hokKnop, vrijKnop)
    const radar = knop('gmw-radar' + (st.radar ? ' aan' : ''), '\u{1F4E1} ' + (st.radar ? tt('Radar aan') : tt('Radar uit')), () => {
      st = G.zetRadar(st, !st.radar); bewaar(); teken()
    })
    radar.title = st.radar ? tt('Elke 100 meter kom je een geomon tegen. Kaart: {bron}', { bron: tt(BRON) }) : tt('Uit: de app gebruikt je locatie niet')
    onder.append(wissel, radar)
    delen.push(onder)
    doos.replaceChildren(...delen)
    werkMetersBij()
    werkInfoBij()
    if (net) { hop(sprong); zweef(veld, '✨') }
    zorgRadar()
  }

  teken()
  // Eén keer per minuut de meters bijwerken zolang de widget op het scherm staat
  const klok = setInterval(() => {
    if (!doos.isConnected) { clearInterval(klok); stopRadar(); return }
    st = G.bijwerken(st, nu()); werkMetersBij()
  }, 60000)
  return { stand: () => st, ontmoeting }
}
