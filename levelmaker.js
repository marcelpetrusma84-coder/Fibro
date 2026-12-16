// levelmaker.js (v1, 16 dec 2026, Marcel) - "Bouw je eigen level" in een spel: een scherm met je eigen levels en de
// leveleditor (leveleditor.js). De levels blijven op je eigen toestel (localStorage, een fibro_-sleutel per spel).
// Eerste spel: Sprongbot (🛠️ op het startscherm). Uitleg: BLAUWDRUK-PLATFORM.md.
//
// In gewone woorden:
//   - Bovenaan: ✕ terug, je levels (kiezen), ➕ nieuw level, 🗑 weggooien en de naam van het level.
//   - Daaronder de editor met de vaste stenen en objecten van het spel (palet).
//   - Alles wordt vanzelf bewaard. ▶ Uitproberen geeft het level aan het spel (opSpelen).
//
//   eigenLevels(sleutel, { max, tekens, nieuweKaart, thema }) -> { lijst(), pak(id), bewaar(level), weg(id), nieuw(naam) }
//     (level = { id, naam, kaart, thema? })
//   openLevelMaker(houder, { sleutel, palet, T, tekenTegel, kanGehaald, opSpelen, opDicht, kies, max, speelTekst,
//                            themas: [{ id, naam }], nieuweKaart: () => rijen, vasteHoogte })
//     -> { dicht(), level() }   (kies = id van het level dat open moet)
import { maakLevelEditor } from './leveleditor.js?v=1'
import { leegLevel, controleer, MAX_NAAM, TEKENS, tekensVan, goedThema } from './levelbewerk.js?v=1'

const T0 = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  'Mijn level {n}': 'My level {n}', 'Thema': 'Theme', 'Nieuw level': 'New level', 'Weggooien': 'Delete', 'Terug': 'Back',
  'Naam van je level': 'Name of your level', 'Dit level weggooien?': 'Delete this level?', 'Je eigen levels': 'Your own levels',
  'Hoogstens {n} levels: gooi er eerst een weg.': 'At most {n} levels: delete one first.',
})

export function eigenLevels(sleutel, { max = 20, tekens = TEKENS, nieuweKaart = () => leegLevel(30, 12), thema = undefined } = {}) {
  const lees = () => {
    try { const x = JSON.parse(localStorage.getItem(sleutel) || '[]'); return Array.isArray(x) ? x.filter(l => l && l.id && Array.isArray(l.kaart) && goedThema(l.thema) && !controleer(l.kaart, { tekens }).some(f => /geen level|even lang|te klein|Onbekende/.test(f))) : [] }
    catch (e) { return [] }
  }
  const schrijf = lijst => { try { localStorage.setItem(sleutel, JSON.stringify(lijst)) } catch (e) {} }
  return {
    max,
    lijst: lees,
    pak: id => lees().find(l => l.id === id) || null,
    bewaar(level) {
      const lijst = lees(), i = lijst.findIndex(l => l.id === level.id)
      const schoon = { id: level.id, naam: String(level.naam || '').slice(0, MAX_NAAM), kaart: level.kaart.slice(), tijd: Date.now() }
      if (goedThema(level.thema) && level.thema) schoon.thema = level.thema
      if (i >= 0) lijst[i] = schoon; else if (lijst.length < max) lijst.push(schoon); else return false
      schrijf(lijst); return true
    },
    weg(id) { schrijf(lees().filter(l => l.id !== id)) },
    nieuw(naam) {
      const lijst = lees(); if (lijst.length >= max) return null
      const level = { id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), naam: String(naam || '').slice(0, MAX_NAAM), kaart: nieuweKaart() }
      if (thema) level.thema = thema
      this.bewaar(level); return level
    },
  }
}

function zetStijl() {
  if (document.getElementById('lvmStijl')) return
  const st = document.createElement('style'); st.id = 'lvmStijl'
  st.textContent = `
  .lvm{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;gap:8px;padding:52px 10px calc(10px + env(safe-area-inset-bottom));
    background:#1a0a2e;color:#fff;font:14px system-ui,sans-serif}
  .lvm-kop{display:flex;gap:6px;align-items:center;flex-wrap:wrap;flex:0 0 auto}
  .lvm-kop button,.lvm-kop select,.lvm-kop input{height:44px;border-radius:12px;border:1px solid rgba(192,132,252,.5);background:#2b1050;color:#fff;font:inherit;font-size:15px}
  .lvm-kop button{min-width:44px;padding:0 10px;cursor:pointer}
  .lvm-kop select{flex:1 1 120px;min-width:0;padding:0 8px}
  .lvm-kop input{flex:1 1 160px;min-width:0;padding:0 10px;user-select:text;-webkit-user-select:text}
  .lvm-werk{flex:1 1 auto;min-height:0;display:flex}
  .lvm-melding{font-size:13px;color:#fca5a5;min-height:0}
  `
  document.head.appendChild(st)
}

export function openLevelMaker(houder, { sleutel, palet, T = T0, tekenTegel, kanGehaald, opSpelen, opDicht, kies, max = 20, speelTekst = '', themas = null, nieuweKaart, vasteHoogte = 0, achtergrond = null } = {}) {
  zetStijl()
  const opslag = eigenLevels(sleutel, { max, tekens: palet ? tekensVan(palet) : TEKENS, nieuweKaart, thema: themas && themas[0] && themas[0].id })
  const el = document.createElement('div'); el.className = 'lvm'
  el.innerHTML = '<div class="lvm-kop"><button type="button" class="lvm-dicht"></button><select class="lvm-lijst"></select>'
    + '<button type="button" class="lvm-nieuw">➕</button><button type="button" class="lvm-weg">🗑</button></div>'
    + '<div class="lvm-kop"><input type="text" class="lvm-naam" maxlength="' + MAX_NAAM + '">' + (themas ? '<select class="lvm-thema"></select>' : '') + '</div>'
    + '<div class="lvm-melding" aria-live="polite"></div><div class="lvm-werk"></div>'
  houder.append(el)
  const lijstEl = el.querySelector('.lvm-lijst'), naamEl = el.querySelector('.lvm-naam'), melding = el.querySelector('.lvm-melding')
  el.querySelector('.lvm-dicht').textContent = '✕ ' + T('Terug')
  el.querySelector('.lvm-nieuw').title = T('Nieuw level'); el.querySelector('.lvm-nieuw').setAttribute('aria-label', T('Nieuw level'))
  el.querySelector('.lvm-weg').title = T('Weggooien'); el.querySelector('.lvm-weg').setAttribute('aria-label', T('Weggooien'))
  lijstEl.setAttribute('aria-label', T('Je eigen levels'))
  naamEl.placeholder = T('Naam van je level'); naamEl.setAttribute('aria-label', T('Naam van je level'))
  // een thema per level (Runner & Gunner: het gebied)
  const themaEl = el.querySelector('.lvm-thema')
  if (themaEl) {
    themaEl.setAttribute('aria-label', T('Thema'))
    for (const t of themas) { const o = document.createElement('option'); o.value = t.id; o.textContent = t.naam; themaEl.append(o) }
    themaEl.addEventListener('change', () => { if (!huidig) return; huidig.thema = themaEl.value; editor.zetThema(huidig.thema); bewaar() })
  }

  let huidig = null, bewaarKlok = 0
  const bewaar = () => { if (!huidig) return; huidig.naam = naamEl.value.trim() || huidig.naam; opslag.bewaar(huidig); vulLijst() }
  const editor = maakLevelEditor(el.querySelector('.lvm-werk'), {
    kaart: nieuweKaart ? nieuweKaart() : leegLevel(30, 12), palet, T, tekenTegel, kanGehaald, speelTekst, vasteHoogte, achtergrond, thema: themas && themas[0] ? themas[0].id : '',
    opSpelen: opSpelen ? kaart => { if (huidig) { huidig.kaart = kaart; bewaar() } opSpelen({ ...huidig, kaart }) } : null,
    opVerander: kaart => { if (!huidig) return; huidig.kaart = kaart; clearTimeout(bewaarKlok); bewaarKlok = setTimeout(bewaar, 300) },
  })
  function vulLijst() {
    const lijst = opslag.lijst()
    lijstEl.innerHTML = ''
    for (const l of lijst) { const o = document.createElement('option'); o.value = l.id; o.textContent = l.naam || '…'; o.selected = huidig && l.id === huidig.id; lijstEl.append(o) }
  }
  function open(level) {
    clearTimeout(bewaarKlok); if (huidig) bewaar()
    huidig = { ...level }; naamEl.value = huidig.naam || ''; melding.textContent = ''
    if (themaEl) { if (!themas.some(t => t.id === huidig.thema)) huidig.thema = themas[0].id; themaEl.value = huidig.thema; editor.zetThema(huidig.thema) }
    editor.zet(huidig.kaart); vulLijst()
  }
  function nieuw() {
    const l = opslag.nieuw(T('Mijn level {n}', { n: opslag.lijst().length + 1 }))
    if (!l) { melding.textContent = T('Hoogstens {n} levels: gooi er eerst een weg.', { n: max }); return }
    open(l)
  }
  lijstEl.addEventListener('change', () => { const l = opslag.pak(lijstEl.value); if (l) open(l) })
  naamEl.addEventListener('input', () => { if (huidig) { clearTimeout(bewaarKlok); bewaarKlok = setTimeout(bewaar, 300) } })
  el.querySelector('.lvm-nieuw').addEventListener('click', nieuw)
  el.querySelector('.lvm-weg').addEventListener('click', () => {
    if (!huidig || !confirm(T('Dit level weggooien?'))) return
    opslag.weg(huidig.id); huidig = null
    const rest = opslag.lijst(); if (rest.length) open(rest[rest.length - 1]); else nieuw()
  })
  const api = {
    level: () => huidig && { ...huidig, kaart: editor.kaart() },
    dicht() { clearTimeout(bewaarKlok); if (huidig) bewaar(); editor.vernietig(); el.remove(); if (opDicht) opDicht() },
    editor,
  }
  el.querySelector('.lvm-dicht').addEventListener('click', () => api.dicht())
  const bestaand = opslag.lijst()
  const eerst = (kies && opslag.pak(kies)) || bestaand[bestaand.length - 1]
  if (eerst) open(eerst); else nieuw()
  return api
}
