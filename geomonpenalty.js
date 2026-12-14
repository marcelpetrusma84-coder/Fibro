// geomonpenalty.js (v2, 14 dec 2026, Marcel) - 🎾 Spelen met je geomon: een penaltyspel.
// Als je bij je geomon "Spelen" kiest, kies je eerst waar: 🛋️ de woonkamer of 🌳 de achtertuin (Marcels plaatjes,
// assets/geomon/penalty/). Daarna schiet jij vijf penalty's: links, midden of rechts. Je geomon staat op doel en duikt
// zelf (willekeurig) naar links, midden of rechts. Duikt hij dezelfde kant op, dan houdt hij hem tegen; anders: goal.
// Net als de gevechten en de kisten: om de beurt, met knoppen onder het veld, schermvullend (staand en liggend).
// Wat het met je geomon doet (blij, honger, vies) staat in geomon.js (PENALTY_PLEKKEN, naPenalty); de widget
// (geomonwidget.js) doet dat in opKlaar.
//
// Regels (zonder scherm, te testen):
//   RICHTINGEN, SCHOTEN (5), PLEKKEN (plaatje + waar het doel en de stip staan, als deel van het plaatje: 0..1)
//   nieuwSpel(plek) · schiet(spel, richting, rnd) -> { spel, schot: { richting, duik, raak } } · klaar(spel) · stand(spel)
//   doelPunt(plek, richting) -> waar de bal heen gaat (deel van het plaatje)
// Scherm:
//   kiesPlek({ tt, opKies(plek), opDicht, titel, extra })   extra (v2): knoppen eronder, zoals ⚔️ Oefengevecht
//     ([{ data, tekst, uitleg, uit (waarom het niet kan, of null), op }]) · openPenalty({ plek, mon, naam, tt, klank, tril, dierGeluid, opKlaar, opDicht })

export const RICHTINGEN = ['links', 'midden', 'rechts']
export const SCHOTEN = 5

const map = new URL('assets/geomon/penalty/', import.meta.url)
export const PLEKKEN = {
  woonkamer: { icoon: '\u{1F6CB}️', naam: 'Woonkamer', plaatje: new URL('woonkamer.webp?v=1', map).href,
    doel: { links: 0.347, rechts: 0.656, boven: 0.26, onder: 0.625 }, stip: { x: 0.5, y: 0.873 } },
  tuin: { icoon: '\u{1F333}', naam: 'Achtertuin', plaatje: new URL('tuin.webp?v=1', map).href,
    doel: { links: 0.37, rechts: 0.632, boven: 0.185, onder: 0.54 }, stip: { x: 0.5, y: 0.866 } },
}

export const nieuwSpel = plek => ({ plek: PLEKKEN[plek] ? plek : 'woonkamer', schoten: [] })

// Jij schiet; je geomon kiest willekeurig een kant (rnd: 0..1). Raak = hij dook een andere kant op.
export function schiet(spel, richting, rnd = Math.random) {
  if (!RICHTINGEN.includes(richting)) throw new Error('Onbekende richting: ' + richting)
  if (klaar(spel)) return { spel, schot: null }
  const duik = RICHTINGEN[Math.min(2, Math.floor(rnd() * 3))]
  const schot = { richting, duik, raak: duik !== richting }
  return { spel: { ...spel, schoten: [...spel.schoten, schot] }, schot }
}
export const klaar = spel => spel.schoten.length >= SCHOTEN
export function stand(spel) {
  const goals = spel.schoten.filter(s => s.raak).length
  return { goals, gestopt: spel.schoten.length - goals, over: SCHOTEN - spel.schoten.length }
}
const DEEL = { links: 0.2, midden: 0.5, rechts: 0.8 }
const HOOGTE = { links: 0.5, midden: 0.35, rechts: 0.5 }
export function doelPunt(plek, richting) {
  const d = (PLEKKEN[plek] || PLEKKEN.woonkamer).doel
  return { x: d.links + (d.rechts - d.links) * DEEL[richting], y: d.boven + (d.onder - d.boven) * HOOGTE[richting] }
}

// ---------------------------------------------------------------- scherm
const CSS = `
.gmp{position:fixed;inset:0;z-index:2147483200;display:flex;align-items:center;justify-content:center;background:#05010cdd;
  color:#fff;font-family:inherit;animation:gmp-in .25s ease-out}
@keyframes gmp-in{from{opacity:0}}
.gmp-kies{width:min(380px,92vw);padding:16px;border-radius:22px;background:#1a0a2e;border:2px solid #c084fc;box-shadow:0 0 30px #8b3fd188;text-align:center}
.gmp-titel{font-size:20px;font-weight:900;margin:2px 0 4px}
.gmp-uitleg{font-size:14px;opacity:.85;margin:0 0 12px}
.gmp-plekken{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gmp-plek{display:flex;flex-direction:column;gap:6px;padding:6px 6px 10px;border:2px solid #c084fc55;border-radius:16px;background:#ffffff0d;
  color:#fff;font:inherit;cursor:pointer;text-align:center}
.gmp-plek:active{transform:scale(.97)}
.gmp-plek img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:11px;display:block}
.gmp-plek b{font-size:16px}
.gmp-plek small{font-size:12px;opacity:.85;min-height:2.4em}
.gmp-knop{min-height:48px;padding:0 6px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.gmp-knop:disabled{opacity:.45;cursor:default}
.gmp-knop.rustig{background:#ffffff1a}
.gmp-kies>.gmp-knop{width:100%;margin-top:12px}
.gmp-extra{width:100%;margin-top:10px;display:flex;flex-direction:column;gap:2px;padding:10px;border:2px solid #c084fc55;border-radius:16px;
  background:#166534;color:#fff;font:inherit;cursor:pointer;text-align:center}
.gmp-extra b{font-size:16px}.gmp-extra small{font-size:12px;opacity:.9}
.gmp-extra:disabled{background:#ffffff12;cursor:default;opacity:.75}
.gmp-spel{position:fixed;inset:0;display:flex;flex-direction:column;background:#1a0a2e}
.gmp-kop{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px calc(6px);padding-top:max(10px,env(safe-area-inset-top))}
.gmp-kop b{font-size:17px}
.gmp-ballen{display:flex;gap:5px}
.gmp-ballen span{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:14px;background:#ffffff1a}
.gmp-ballen span.raak{background:#16a34a}
.gmp-ballen span.gestopt{background:#dc2626}
.gmp-veld{position:relative;flex:1;min-height:0;overflow:hidden;background:#000}
.gmp-veld>img.gmp-achter{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;user-select:none;pointer-events:none}
.gmp-keeper{position:absolute;transform-origin:50% 100%;pointer-events:none;user-select:none;filter:drop-shadow(0 6px 6px #0008)}
.gmp-bal{position:absolute;line-height:1;transform:translate(-50%,-50%);pointer-events:none;user-select:none;filter:drop-shadow(0 3px 3px #0009)}
.gmp-melding{position:absolute;left:50%;top:14%;transform:translateX(-50%);padding:6px 16px;border-radius:16px;background:#1a0a2ee6;
  border:2px solid #c084fc;font-size:22px;font-weight:900;white-space:nowrap;opacity:0;transition:opacity .2s}
.gmp-melding.zie{opacity:1}
.gmp-veld.goal{animation:gmp-schud .35s}
@keyframes gmp-schud{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.gmp-onder{padding:10px 12px;padding-bottom:max(12px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;background:#1a0a2e}
.gmp-tekst{min-height:2.6em;font-size:15px;text-align:center;white-space:pre-line}
.gmp-schoten{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.gmp-schoten .gmp-knop{min-height:56px;font-size:16px}
.gmp-rij{display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media (orientation:landscape) and (max-height:500px){
  .gmp-spel{flex-direction:row}.gmp-kop{position:absolute;left:0;top:0;right:auto;z-index:2;background:#1a0a2ecc;border-bottom-right-radius:14px}
  .gmp-onder{width:min(260px,36vw);justify-content:center}.gmp-schoten{grid-template-columns:1fr}.gmp-schoten .gmp-knop{min-height:46px}
}
@media (prefers-reduced-motion:reduce){.gmp-veld.goal{animation:none}}
`
function stijl() {
  if (document.getElementById('gmp-stijl')) return
  const s = document.createElement('style'); s.id = 'gmp-stijl'; s.textContent = CSS; document.head.append(s)
}
const el = (tag, klasse, tekst) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (tekst != null) e.textContent = tekst; return e }
const knop = (klasse, tekst, data) => { const b = el('button', klasse, tekst); b.type = 'button'; if (data) b.dataset.knop = data; return b }
const wacht = ms => new Promise(r => setTimeout(r, ms))

// Waar gaan jullie spelen?
export function kiesPlek({ tt = s => s, opKies, opDicht, titel: kopTekst = null, extra = [] } = {}) {
  stijl()
  const laag = el('div', 'gmp'); laag.dataset.scherm = 'penalty-kies'
  const kaart = el('div', 'gmp-kies')
  const titel = el('div', 'gmp-titel', kopTekst || '⚽ ' + tt('Penalty\'s schieten'))
  const uitleg = el('p', 'gmp-uitleg', kopTekst ? '⚽ ' + tt('Penalty\'s schieten') : tt('Waar gaan jullie spelen?'))   // v2: onder Spelen staat er meer
  const rij = el('div', 'gmp-plekken')
  const sluit = () => { laag.remove(); opDicht?.() }
  for (const [id, p] of Object.entries(PLEKKEN)) {
    const b = knop('gmp-plek', null, 'plek'); b.dataset.plek = id
    const im = el('img'); im.src = p.plaatje; im.alt = ''; im.draggable = false
    const n = el('b', null, p.icoon + ' ' + tt(p.naam))
    const k = el('small', null, id === 'tuin' ? tt('Nog blijer, maar wel vies!') : tt('Blij, en hij blijft schoon.'))
    b.append(im, n, k)
    b.onclick = () => { laag.remove(); opKies?.(id) }
    rij.append(b)
  }
  const meer = extra.map(x => {
    const b = knop('gmp-extra', null, x.data)
    const t = el('b', null, x.tekst), u = el('small', null, x.uit || x.uitleg || '')
    b.append(t, u); b.disabled = Boolean(x.uit)
    b.onclick = () => { laag.remove(); x.op?.() }
    return b
  })
  const terug = knop('gmp-knop rustig', tt('Terug'), 'terug'); terug.onclick = sluit
  kaart.append(titel, uitleg, rij, ...meer, terug)
  laag.append(kaart)
  laag.onclick = e => { if (e.target === laag) sluit() }
  document.body.append(laag)
  return laag
}

// Het spel. mon = de soort (geomon.js soort()), plaatjes via mon.houdingen; naam = de naam van je geomon.
export function openPenalty({ plek = 'woonkamer', mon, naam = '', tt = s => s, klank = () => {}, tril = () => {}, dierGeluid = () => {},
  opKlaar = () => {}, opDicht = () => {}, opNieuw = () => {}, rnd = null, snel = false } = {}) {
  stijl()
  const P = PLEKKEN[plek] || PLEKKEN.woonkamer
  let spel = nieuwSpel(plek), bezig = false, geteld = false
  const pose = h => mon?.houdingen?.[h] || mon?.plaatje || ''
  const tijd = ms => snel ? Math.min(ms, 30) : ms

  const laag = el('div', 'gmp'); laag.dataset.scherm = 'penalty'; laag.dataset.plek = plek
  const scherm = el('div', 'gmp-spel')
  const kop = el('div', 'gmp-kop')
  const tit = el('b', null, P.icoon + ' ' + tt('Penalty\'s schieten'))
  const ballen = el('div', 'gmp-ballen')
  for (let i = 0; i < SCHOTEN; i++) ballen.append(el('span', null, '⚽'))
  kop.append(tit, ballen)
  const veld = el('div', 'gmp-veld')
  const achter = el('img', 'gmp-achter'); achter.src = P.plaatje; achter.alt = ''; achter.draggable = false
  const keeper = el('img', 'gmp-keeper'); keeper.src = pose('voor'); keeper.alt = naam; keeper.draggable = false
  const bal = el('span', 'gmp-bal', '⚽')
  const melding = el('div', 'gmp-melding')
  veld.append(achter, keeper, bal, melding)
  const onder = el('div', 'gmp-onder')
  const tekst = el('div', 'gmp-tekst', tt('Schiet de bal erin! {naam} staat op doel.', { naam }))
  const schoten = el('div', 'gmp-schoten')
  const knoppen = {}
  for (const [r, icoon, woord] of [['links', '⬅️', 'Links'], ['midden', '⬆️', 'Midden'], ['rechts', '➡️', 'Rechts']]) {
    const b = knop('gmp-knop', icoon + ' ' + tt(woord), 'schiet'); b.dataset.richting = r
    b.onclick = () => beurt(r); knoppen[r] = b; schoten.append(b)
  }
  const stop = knop('gmp-knop rustig', '\u{1F3F3}️ ' + tt('Stoppen'), 'stop')
  stop.onclick = () => sluit()
  onder.append(tekst, schoten, stop)
  scherm.append(kop, veld, onder)
  laag.append(scherm)
  document.body.append(laag)

  // Waar staat een punt van het plaatje op het scherm (het plaatje vult het veld: object-fit cover)?
  const IB = 1344, IH = 756
  function opScherm(x, y) {
    const W = veld.clientWidth, H = veld.clientHeight, sch = Math.max(W / IB, H / IH)
    return { x: (W - IB * sch) / 2 + x * IB * sch, y: (H - IH * sch) / 2 + y * IH * sch, sch }
  }
  let doelB = 0
  function zet() {
    const lb = opScherm(P.doel.links, P.doel.onder), rb = opScherm(P.doel.rechts, P.doel.boven)
    doelB = rb.x - lb.x
    const hoog = (lb.y - rb.y) * 0.92
    keeper.style.height = hoog + 'px'; keeper.style.width = 'auto'
    keeper.style.left = (lb.x + doelB / 2) + 'px'; keeper.style.top = (lb.y - hoog + hoog * 0.04) + 'px'
    keeper.style.translate = '-50% 0'
    const st = opScherm(P.stip.x, P.stip.y)
    bal.style.left = st.x + 'px'; bal.style.top = (st.y - doelB * 0.03) + 'px'; bal.style.fontSize = Math.max(26, doelB * 0.17) + 'px'
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(zet) : null
  ro?.observe(veld); zet()
  achter.onload = zet

  function zegMelding(t) { melding.textContent = t; melding.classList.add('zie') }
  function zetBallen() {
    spel.schoten.forEach((s, i) => { const b = ballen.children[i]; b.className = s.raak ? 'raak' : 'gestopt'; b.textContent = s.raak ? '⚽' : '\u{1F9E4}' })
  }
  function knoppenAan(aan) { for (const b of Object.values(knoppen)) b.disabled = !aan }
  const anim = (e, frames, ms) => {
    try { return e.animate(frames, { duration: tijd(ms), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).finished.catch(() => {}) }
    catch (x) { return wacht(tijd(ms)) }
  }

  async function beurt(richting) {
    if (bezig || klaar(spel)) return
    bezig = true; knoppenAan(false); melding.classList.remove('zie'); veld.classList.remove('goal')
    const r = schiet(spel, richting, rnd || (() => Math.random())); spel = r.spel
    const { duik, raak } = r.schot
    laag.dataset.schot = String(spel.schoten.length); laag.dataset.richting = richting; laag.dataset.duik = duik
    klank('tik'); tril(15)
    // de bal vliegt naar het doel (en wordt kleiner: verder weg)
    const start = opScherm(P.stip.x, P.stip.y), doel = doelPunt(plek, richting), d = opScherm(doel.x, doel.y)
    const dx = d.x - start.x, dy = d.y - start.y
    const balVlucht = anim(bal, [{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.45) rotate(540deg)` }], 520)
    // je geomon duikt
    await wacht(tijd(90))
    keeper.src = pose(duik === 'midden' ? 'voor' : 'verdedig')
    const kx = duik === 'links' ? -doelB * 0.24 : duik === 'rechts' ? doelB * 0.24 : 0      // binnen de palen blijven
    const kr = duik === 'links' ? -16 : duik === 'rechts' ? 16 : 0
    const ky = duik === 'midden' ? -0.12 * keeper.clientHeight : 0
    anim(keeper, [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${kx}px,${ky}px) rotate(${kr}deg)` }], 380)
    await balVlucht
    if (raak) {
      veld.classList.add('goal'); zegMelding('⚽ ' + tt('Goal!')); klank('win'); tril([20, 40, 20])
      tekst.textContent = tt('Goal! {naam} dook naar {kant}.', { naam, kant: tt(KANT[duik]) })
    } else {
      // tegengehouden: de bal stuitert terug
      anim(bal, [{ transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.45)` },
        { transform: `translate(calc(-50% + ${dx * 0.4 + (duik === 'midden' ? 60 : -kx * 0.6)}px),calc(-50% + ${dy * 0.2}px)) scale(.8) rotate(-300deg)` }], 420)
      keeper.src = pose('voor'); zegMelding('\u{1F9E4} ' + tt('Gestopt!')); dierGeluid(); klank('pop')
      tekst.textContent = tt('{naam} houdt hem tegen!', { naam })
    }
    zetBallen()
    await wacht(tijd(1100))
    if (!laag.isConnected) return
    if (klaar(spel)) { einde(); return }
    // terug op de plek voor de volgende
    keeper.getAnimations?.().forEach(a => a.cancel()); bal.getAnimations?.().forEach(a => a.cancel())
    keeper.src = pose('voor'); melding.classList.remove('zie')
    const s = stand(spel)
    tekst.textContent = tt('Nog {n} over. Waar schiet je heen?', { n: s.over })
    bezig = false; knoppenAan(true)
  }
  const KANT = { links: 'links', midden: 'het midden', rechts: 'rechts' }

  function tel() { if (geteld || !spel.schoten.length) return; geteld = true; opKlaar(plek, stand(spel)) }
  function einde() {
    tel()
    const s = stand(spel)
    laag.dataset.uitslag = s.goals > s.gestopt ? 'jij' : 'geomon'
    melding.textContent = s.goals > s.gestopt ? '\u{1F3C6} ' + tt('Jij wint!') : '\u{1F3C6} ' + tt('{naam} wint!', { naam }); melding.classList.add('zie')
    klank(s.goals > s.gestopt ? 'win' : 'pop'); dierGeluid()
    keeper.getAnimations?.().forEach(a => a.cancel()); keeper.src = pose('voor')
    bal.getAnimations?.().forEach(a => a.cancel()); bal.hidden = true
    tekst.textContent = tt('Jij scoorde {g} van de 5. {naam} hield er {n} tegen.', { g: s.goals, naam, n: s.gestopt }) + '\n' +
      (plek === 'tuin' ? '\u{1F60A} ' + tt('Heel blij') + '  ·  \u{1F356} ' + tt('Hongeriger') + '  ·  \u{1F6C1} ' + tt('Viezer')
        : '\u{1F60A} ' + tt('Blijer') + '  ·  \u{1F356} ' + tt('Hongeriger'))
    const rij = el('div', 'gmp-rij')
    const nog = knop('gmp-knop', '↻ ' + tt('Nog een keer'), 'opnieuw')
    nog.onclick = () => { ro?.disconnect(); laag.remove(); opNieuw(openPenalty({ plek, mon, naam, tt, klank, tril, dierGeluid, opKlaar, opDicht, opNieuw, rnd, snel })) }
    const ok = knop('gmp-knop rustig', '✔ ' + tt('Klaar'), 'klaar'); ok.onclick = () => sluit()
    rij.append(nog, ok)
    schoten.replaceWith(rij); stop.remove()
  }
  function sluit() { tel(); ro?.disconnect(); laag.remove(); opDicht() }
  laag.sluit = sluit
  return laag
}
