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
//     (level = { id, naam, kaart, thema?, camera? })
//   openLevelMaker(houder, { sleutel, palet, T, tekenTegel, kanGehaald, opSpelen, opDicht, kies, max, speelTekst,
//                            themas: [{ id, naam }], nieuweKaart: () => rijen, vasteHoogte, metCamera })
//     metCamera (18 dec 2026): een vinkje 📹 Camera: in dit level zie je elkaar als je samen speelt (rustig lopen)
//     -> { dicht(), level() }   (kies = id van het level dat open moet)
import { maakLevelEditor } from './leveleditor.js?v=1'
import { leegLevel, controleer, MAX_NAAM, TEKENS, tekensVan, goedThema } from './levelbewerk.js?v=1'

const T0 = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  'Mijn level {n}': 'My level {n}', '📹 Camera: samen rustig lopen': '📹 Camera: walk together calmly', 'Thema': 'Theme', 'Gebied': 'Area', 'Nieuw level': 'New level', 'Weggooien': 'Delete', 'Terug': 'Back',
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
      if (level.camera === true) schoon.camera = true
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
  .lvm{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;padding:calc(8px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));
    background:#12061f;color:#fff;font:14px system-ui,sans-serif}
  .lvm-kop{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .lvm-kop button,.lvm-kop select,.lvm-kop input{height:46px;border-radius:12px;border:1px solid rgba(192,132,252,.5);background:#2b1050;color:#fff;font:inherit;font-size:15px}
  .lvm-kop button{min-width:46px;padding:0 12px;cursor:pointer}
  .lvm-kop select{flex:1 1 140px;min-width:0;padding:0 8px}
  .lvm-kop input{flex:1 1 180px;min-width:0;padding:0 12px;user-select:text;-webkit-user-select:text}
  .lvm-kop label{display:flex;flex-direction:column;gap:4px;flex:1 1 180px;font-size:12px;color:#e5d5f4}
  .lvm-kop label input,.lvm-kop label select{flex:none;width:100%;box-sizing:border-box}
  .lvm-melding{font-size:13px;color:#fca5a5}
  .lvm-camlabel{display:flex;align-items:center;gap:10px;min-height:44px;font-size:14px;color:#e5d5f4;cursor:pointer}
  .lvm-camlabel input{width:24px;height:24px;accent-color:#8b3fd1;flex:none}
  .lvm-melding:empty{display:none}
  `
  document.head.appendChild(st)
}

// Schermvullend (17 dec 2026, Marcel): de paarse balk bovenaan (leveleditor.js), je levels, de naam en het gebied onder
// ⚙️ Level, en ✓ Klaar om terug te gaan. Het scherm hangt aan de pagina zelf (niet in het spel, dat gedraaid kan zijn).
export function openLevelMaker(houder, { sleutel, palet, T = T0, tekenTegel, kanGehaald, opSpelen, opDicht, kies, max = 20, speelTekst = '', themas = null, nieuweKaart, vasteHoogte = 0, achtergrond = null, metCamera = false } = {}) {
  zetStijl()
  const opslag = eigenLevels(sleutel, { max, tekens: palet ? tekensVan(palet) : TEKENS, nieuweKaart, thema: themas && themas[0] && themas[0].id })
  const el = document.createElement('div'); el.className = 'lvm'
  ;(document.body || houder).append(el)
  // wat er onder ⚙️ Level staat
  const paneel = document.createElement('div'); paneel.className = 'lvm-paneel'
  paneel.innerHTML = '<div class="lvm-kop"><select class="lvm-lijst"></select><button type="button" class="lvm-nieuw">➕</button><button type="button" class="lvm-weg">🗑</button></div>'
    + '<div class="lvm-kop"><label><span class="lvm-naamlabel"></span><input type="text" class="lvm-naam" maxlength="' + MAX_NAAM + '"></label>'
    + (themas ? '<label><span class="lvm-themalabel"></span><select class="lvm-thema"></select></label>' : '') + '</div>'
    + (metCamera ? '<label class="lvm-camlabel"><input type="checkbox" class="lvm-camera"><span></span></label>' : '')
    + '<div class="lvm-melding" aria-live="polite"></div>'
  const lijstEl = paneel.querySelector('.lvm-lijst'), naamEl = paneel.querySelector('.lvm-naam'), melding = paneel.querySelector('.lvm-melding')
  paneel.querySelector('.lvm-nieuw').title = T('Nieuw level'); paneel.querySelector('.lvm-nieuw').setAttribute('aria-label', T('Nieuw level'))
  paneel.querySelector('.lvm-weg').title = T('Weggooien'); paneel.querySelector('.lvm-weg').setAttribute('aria-label', T('Weggooien'))
  paneel.querySelector('.lvm-naamlabel').textContent = T('Naam van je level')
  lijstEl.setAttribute('aria-label', T('Je eigen levels'))
  naamEl.placeholder = T('Naam van je level'); naamEl.setAttribute('aria-label', T('Naam van je level'))
  // een thema per level (Runner & Gunner: het gebied)
  const themaEl = paneel.querySelector('.lvm-thema')
  if (themaEl) {
    paneel.querySelector('.lvm-themalabel').textContent = T('Gebied')
    themaEl.setAttribute('aria-label', T('Thema'))
    for (const t of themas) { const o = document.createElement('option'); o.value = t.id; o.textContent = t.naam; themaEl.append(o) }
    themaEl.addEventListener('change', () => { if (!huidig) return; huidig.thema = themaEl.value; editor.zetThema(huidig.thema); bewaar() })
  }

  // 18 dec 2026 (Marcel): 📹 camera in dit level (samen in de chat zie je elkaar dan, als je rustig samen loopt)
  const camEl = paneel.querySelector('.lvm-camera')
  if (camEl) {
    paneel.querySelector('.lvm-camlabel span').textContent = T('📹 Camera: samen rustig lopen')
    camEl.addEventListener('change', () => zetCamera(camEl.checked))
  }

  let huidig = null, bewaarKlok = 0
  // het vinkje en 📹 op de paarse balk lopen gelijk
  function zetCamera(aan) {
    if (!huidig) return
    if (aan) huidig.camera = true; else delete huidig.camera
    if (camEl) camEl.checked = !!aan
    if (editor.cameraAan !== !!aan) editor.zetCamera(!!aan)
    bewaar()
  }
  const bewaar = () => { if (!huidig) return; huidig.naam = naamEl.value.trim() || huidig.naam; opslag.bewaar(huidig); vulLijst() }
  const editor = maakLevelEditor(el, {
    kaart: nieuweKaart ? nieuweKaart() : leegLevel(30, 12), palet, T, tekenTegel, kanGehaald, speelTekst, vasteHoogte, achtergrond, thema: themas && themas[0] ? themas[0].id : '',
    levelPaneel: plek => plek.append(paneel), opKlaar: () => api.dicht(),
    camera: metCamera ? { aan: false, opWissel: aan => zetCamera(aan) } : null,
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
    if (camEl) { camEl.checked = huidig.camera === true; editor.zetCamera(huidig.camera === true) }
    editor.zet(huidig.kaart); vulLijst()
  }
  function nieuw() {
    const l = opslag.nieuw(T('Mijn level {n}', { n: opslag.lijst().length + 1 }))
    if (!l) { melding.textContent = T('Hoogstens {n} levels: gooi er eerst een weg.', { n: max }); return }
    open(l)
  }
  lijstEl.addEventListener('change', () => { const l = opslag.pak(lijstEl.value); if (l) open(l) })
  naamEl.addEventListener('input', () => { if (huidig) { clearTimeout(bewaarKlok); bewaarKlok = setTimeout(bewaar, 300) } })
  paneel.querySelector('.lvm-nieuw').addEventListener('click', nieuw)
  paneel.querySelector('.lvm-weg').addEventListener('click', () => {
    if (!huidig || !confirm(T('Dit level weggooien?'))) return
    opslag.weg(huidig.id); huidig = null
    const rest = opslag.lijst(); if (rest.length) open(rest[rest.length - 1]); else nieuw()
  })
  const api = {
    level: () => huidig && { ...huidig, kaart: editor.kaart() },
    dicht() { if (!el.isConnected) return; clearTimeout(bewaarKlok); if (huidig) bewaar(); editor.vernietig(); el.remove(); if (opDicht) opDicht() },
    editor,
  }
  editor.klaarKnop.classList.add('lvm-dicht')   // ✓ Klaar in de paarse balk
  const bestaand = opslag.lijst()
  const eerst = (kies && opslag.pak(kies)) || bestaand[bestaand.length - 1]
  if (eerst) open(eerst); else nieuw()
  return api
}
