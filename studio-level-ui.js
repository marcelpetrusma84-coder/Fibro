// studio-level-ui.js (16 dec 2026, Marcel) - Stekky Studio: 🧱 Leveleditor voor de platformspellen (platform: true in
// studio-spellen.js, zoals Sprongbot). Levels maken en veranderen met de leveleditor (leveleditor.js), meteen
// uitproberen (levelproef.js) en er een levelbestand van maken (<id>.stekkylevels.json). Dat zet Claude of Tijn in het
// spel met tests/tools/studio-level-installeer.mjs (in <id>-levels.js). Uitleg: BLAUWDRUK-PLATFORM.md.
//
// In gewone woorden:
//   - Kies het spel: je ziet de levels die er nu in zitten. ➕ nieuw, ⧉ kopie, ↑ ↓ volgorde, 🗑 weg.
//   - 18 dec 2026 (Marcel): in de keuzelijst staat altijd ➕ Nieuw spel: geef het een naam en je krijgt meteen de bouwer
//     met de blauwdruk-plaatjes (het kale platformspel, studio-platform-ui.js). Je eigen spellen in de maak staan er ook
//     in; kies er een en je bouwt verder.
//   - Per level een naam in het Nederlands en het Engels.
//   - Je werk blijft bewaard op deze computer of telefoon (ook als je de Studio dichtdoet); ↺ begint opnieuw met de
//     levels uit het spel.
//   - Een spel kan zijn eigen plaatjes en stenen in de editor laten zien: in <id>-ui.js `export function editorTegel`
//     (zoals tekenTegel van leveleditor.js) en `export const EDITOR_PALET`.
import { LEVEL_SPELLEN } from './levelspellen.js?v=1'
import { maakLevelEditor, PALET, tekenSimpel } from './leveleditor.js?v=1'
import { speelLevel } from './levelproef.js?v=1'
import { leegLevel, valideerLevelbestand, FORMAAT, MAX_LEVELS, MAX_NAAM, tekensVan } from './levelbewerk.js?v=1'
import { leesLevel, uitTeSpelen, uitTeSpelenLos } from './platformmotor.js?v=1'
import { eigenSpellen, nieuwEigenSpel, openEigenSpel } from './studio-platform-ui.js?v=1'

const $ = id => document.getElementById(id)
const blok = $('levelBlok'), houder = $('lvStudio')
const SPELLEN = LEVEL_SPELLEN   // levelspellen.js (17 dec 2026: ook Runner & Gunner)

function el(tag, opties = {}, kinderen = []) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(opties)) {
    if (k === 'tekst') e.textContent = v
    else if (k === 'klas') e.className = v
    else if (k === 'stijl') e.style.cssText = v
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v)
  }
  for (const kind of [].concat(kinderen)) if (kind) e.append(kind)
  return e
}

const stand = { spel: null, levels: [], nr: 0, mod: null }
let editor = null
const conceptSleutel = id => 'fibro_studio_levels_' + id
const bewaarConcept = () => { try { localStorage.setItem(conceptSleutel(stand.spel.id), JSON.stringify({ levels: stand.levels, nr: stand.nr })) } catch (e) {} }
const melding = (t, fout = false) => { const m = $('lvMelding'); m.textContent = t; m.style.color = fout ? '#fca5a5' : '' }

async function levelsVanSpel(s) {
  const mod = stand.mod && Array.isArray(stand.mod.LEVELS) ? stand.mod : await s.laad()   // de levels uit het spel zelf
  return mod.LEVELS.map(l => Object.assign({ naam: [l.naam[0], l.naam[1]], kaart: l.kaart.slice() }, l.thema ? { thema: l.thema } : {}, l.camera === true ? { camera: true } : {}))
}
async function kiesSpel(id) {
  if (vol) sluitBouwer()
  const s = SPELLEN.find(x => x.id === id); if (!s) return
  stand.spel = s; stand.mod = null; stand.laden = true
  const knop = document.getElementById('lvBouw'); if (knop) knop.disabled = true   // pas bouwen als het spel er is
  let mod = null
  try { mod = await s.laad() } catch (e) {}
  if (stand.spel !== s) return   // 31 dec 2026: intussen een ander spel gekozen (anders kwamen deze levels bij dat spel terecht)
  stand.mod = mod
  let concept = null
  try { concept = JSON.parse(localStorage.getItem(conceptSleutel(s.id)) || 'null') } catch (e) {}
  if (concept && Array.isArray(concept.levels) && concept.levels.length) {
    stand.levels = concept.levels; stand.nr = Math.min(concept.nr || 0, concept.levels.length - 1)
    melding('Je werk van de vorige keer staat er nog. Met ↺ begin je opnieuw met de levels uit het spel.')
  } else {
    const levels = await levelsVanSpel(s)
    if (stand.spel !== s) return
    stand.levels = levels; stand.nr = 0; melding('')
  }
  stand.laden = false
  bouw()
}

// wat het spel zelf meegeeft voor de editor (zie levelspellen.js)
const hulp = () => {
  const m = stand.mod || {}
  return {
    palet: Array.isArray(m.EDITOR_PALET) ? m.EDITOR_PALET : PALET,
    tekenTegel: typeof m.editorTegel === 'function' ? m.editorTegel : null,
    themas: Array.isArray(m.EDITOR_THEMAS) ? m.EDITOR_THEMAS : null,
    hoogte: m.LEVEL_HOOGTE || 0,
    nieuweKaart: typeof m.nieuweLevelKaart === 'function' ? m.nieuweLevelKaart : () => leegLevel(40, 12),
    kanGehaald: typeof m.kanGehaald === 'function' ? kaart => m.kanGehaald(kaart, 6e5) : kaart => uitTeSpelen(leesLevel(kaart), { max: 6e5 }),
    // 18 dec 2026: voor de editor in stukjes, zodat een trage telefoon niet vastloopt (uitTeSpelenLos)
    kanGehaaldLos: typeof m.kanGehaaldLos === 'function' ? (kaart, stop) => m.kanGehaaldLos(kaart, 6e5, stop)
      : typeof m.kanGehaald === 'function' ? kaart => m.kanGehaald(kaart, 6e5) : (kaart, stop) => uitTeSpelenLos(leesLevel(kaart), { max: 6e5, stop }),
    // uitproberen gaat met de platformmotor: een spel met andere tegels zet ze om (Runner & Gunner: naarMotor)
    proefKaart: typeof m.naarMotor === 'function' ? m.naarMotor : kaart => kaart,
    achtergrond: typeof m.editorAchtergrond === 'function' ? m.editorAchtergrond : null,
    // 18 dec 2026: een spel kan zelf uitproberen met het échte spel (Runner & Gunner: speelLevelProef)
    echtSpel: typeof m.speelLevelProef === 'function' ? m.speelLevelProef : null,
    // 18 dec 2026 (Marcel): 📹 Camera per level, als het spel samen met de camera kan (samen rustig lopen, spelcamera.js)
    camera: m.EDITOR_CAMERA === true,
  }
}
function bouw() {
  const s = stand.spel, lv = stand.levels[stand.nr], H = hulp()
  if ($('lvBouw')) $('lvBouw').disabled = !!stand.laden
  const lijst = $('lvLijst'); lijst.innerHTML = ''
  stand.levels.forEach((l, i) => lijst.append(el('button', { type: 'button', klas: 'knop stil lv-kies' + (i === stand.nr ? ' gekozen' : ''), 'aria-pressed': i === stand.nr ? 'true' : 'false',
    tekst: (i + 1) + '. ' + (l.naam[0] || '…') + (l.camera === true ? ' 📹' : ''), stijl: i === stand.nr ? 'outline:2px solid #c084fc' : '', onclick: () => { stand.nr = i; bewaarConcept(); bouw() } })))
  $('lvNieuw').disabled = $('lvKopie').disabled = stand.levels.length >= MAX_LEVELS
  $('lvWeg').disabled = stand.levels.length <= 1
  $('lvOmhoog').disabled = stand.nr === 0; $('lvOmlaag').disabled = stand.nr === stand.levels.length - 1
  $('lvNaamNl').value = lv.naam[0]; $('lvNaamEn').value = lv.naam[1]
  const themaEl = $('lvThema')
  themaEl.parentElement.hidden = !H.themas
  if (H.themas) {
    if (themaEl.dataset.spel !== s.id) { themaEl.innerHTML = ''; for (const t of H.themas) themaEl.append(el('option', { value: t.id, tekst: t.naam })); themaEl.dataset.spel = s.id }
    if (!H.themas.some(t => t.id === lv.thema)) lv.thema = H.themas[0].id
    themaEl.value = lv.thema
  }
  // een voorbeeldje van het level op de pagina; bouwen doe je schermvullend (🧱 Bouwen)
  tekenVoorbeeld()
  if (editor) { editor.zet(lv.kaart); if (lv.thema) editor.zetThema(lv.thema); if (H.camera) editor.zetCamera(lv.camera === true); vulPaneel() }
}

// ---- 🧱 Bouwen: de builder over het hele scherm (17 dec 2026, Marcel), met de paarse balk bovenaan ----
let vol = null, paneelEl = null
function proefSpelen(H, kaart) {
  const lv = stand.levels[stand.nr]
  return H.echtSpel ? H.echtSpel(document.body, { naam: lv.naam[0] || 'Level', kaart, thema: lv.thema })
    : speelLevel(document.body, H.proefKaart(kaart), { T: window.T || (x => x), tekenTegel: H.tekenTegel ? (ctx, ch, x, y, p, info) => H.tekenTegel(ctx, ch, x, y, p, Object.assign({}, info, { thema: lv.thema })) : null })
}
function openBouwer() {
  if (vol || stand.laden) return
  const H = hulp(), lv = stand.levels[stand.nr]
  vol = el('div', { klas: 'lvs-vol', stijl: 'position:fixed;inset:0;z-index:10000;display:flex;background:#12061f;padding:calc(8px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left))' })
  document.body.append(vol)
  editor = maakLevelEditor(vol, {
    kaart: lv.kaart, palet: H.palet, T: window.T || (x => x), tekenTegel: H.tekenTegel, vasteHoogte: H.hoogte, thema: lv.thema || '', achtergrond: H.achtergrond,
    kanGehaald: H.kanGehaaldLos, opSpelen: kaart => proefSpelen(H, kaart),
    opVerander: kaart => { stand.levels[stand.nr].kaart = kaart; bewaarConcept() },
    levelPaneel: plek => { paneelEl = plek; vulPaneel() },
    opKlaar: () => sluitBouwer(),
    camera: H.camera ? { aan: lv.camera === true, opWissel: aan => zetCamera(aan) } : null,
  })
  editor.spel = stand.spel.id; houder.lvEditor = editor   // voor de browsertest (proef449)
}
function sluitBouwer() {
  if (!vol) return
  editor.vernietig(); editor = null; vol.remove(); vol = null; paneelEl = null; houder.lvEditor = null
  bouw()
}
// 18 dec 2026 (Marcel): 📹 camera van het gekozen level aan/uit; het vinkje, 📹 op de balk en de lijst lopen gelijk
function zetCamera(aan) {
  const lv = stand.levels[stand.nr]
  if (aan) lv.camera = true; else delete lv.camera
  bewaarConcept()
  const knop = document.querySelectorAll('#lvLijst .lv-kies')[stand.nr]; if (knop) knop.textContent = (stand.nr + 1) + '. ' + (lv.naam[0] || '…') + (aan ? ' 📹' : '')
  const vink = document.getElementById('lvVolCamera'); if (vink) vink.checked = !!aan
  if (editor && editor.cameraAan !== !!aan) editor.zetCamera(!!aan)
}
// onder ⚙️ Level in de builder: welk level (‹ ›), de namen, het gebied en 📹 Camera
function vulPaneel() {
  if (!paneelEl) return
  const H = hulp(), lv = stand.levels[stand.nr]
  paneelEl.innerHTML = ''
  const stijl = 'height:46px;border-radius:12px;border:1px solid rgba(192,132,252,.5);background:#2b1050;color:#fff;font:inherit;font-size:15px'
  const ga = d => { const j = stand.nr + d; if (j < 0 || j >= stand.levels.length) return; stand.nr = j; bewaarConcept(); bouw() }
  paneelEl.append(
    el('div', { stijl: 'display:flex;gap:8px;align-items:center' }, [
      el('button', { type: 'button', id: 'lvVolVorige', 'aria-label': 'Vorig level', stijl: stijl + ';min-width:46px', tekst: '‹', disabled: stand.nr === 0, onclick: () => ga(-1) }),
      el('div', { id: 'lvVolWelk', stijl: 'flex:1;text-align:center;font-weight:700', tekst: 'Level ' + (stand.nr + 1) + ' van ' + stand.levels.length + ': ' + (lv.naam[0] || '…') }),
      el('button', { type: 'button', id: 'lvVolVolgende', 'aria-label': 'Volgend level', stijl: stijl + ';min-width:46px', tekst: '›', disabled: stand.nr === stand.levels.length - 1, onclick: () => ga(1) }),
    ]),
    el('div', { stijl: 'display:flex;gap:8px;flex-wrap:wrap' }, [
      el('label', { stijl: 'display:flex;flex-direction:column;gap:4px;flex:1 1 180px;font-size:12px;color:#e5d5f4' }, ['Naam', el('input', { type: 'text', id: 'lvVolNl', maxlength: MAX_NAAM, value: lv.naam[0], stijl: stijl + ';padding:0 12px;user-select:text;-webkit-user-select:text',
        oninput: e => { lv.naam[0] = e.target.value; bewaarConcept(); $('lvVolWelk').textContent = 'Level ' + (stand.nr + 1) + ' van ' + stand.levels.length + ': ' + e.target.value } })]),
      el('label', { stijl: 'display:flex;flex-direction:column;gap:4px;flex:1 1 180px;font-size:12px;color:#e5d5f4' }, ['Naam in het Engels', el('input', { type: 'text', id: 'lvVolEn', maxlength: MAX_NAAM, value: lv.naam[1], stijl: stijl + ';padding:0 12px;user-select:text;-webkit-user-select:text',
        oninput: e => { lv.naam[1] = e.target.value; bewaarConcept() } })]),
      H.themas ? el('label', { stijl: 'display:flex;flex-direction:column;gap:4px;flex:1 1 180px;font-size:12px;color:#e5d5f4' }, ['Gebied', el('select', { id: 'lvVolThema', stijl: stijl + ';padding:0 8px',
        onchange: e => { lv.thema = e.target.value; bewaarConcept(); if (editor) editor.zetThema(e.target.value) } }, H.themas.map(t => { const o = el('option', { value: t.id, tekst: t.naam }); if (t.id === lv.thema) o.selected = true; return o }))]) : null,
    ]),
    H.camera ? el('label', { stijl: 'display:flex;align-items:center;gap:10px;min-height:46px;font-size:14px;color:#e5d5f4;cursor:pointer' }, [
      el('input', { type: 'checkbox', id: 'lvVolCamera', checked: lv.camera === true, stijl: 'width:24px;height:24px;accent-color:#8b3fd1;flex:none',
        onchange: e => zetCamera(e.target.checked) }),
      el('span', { tekst: '📹 Camera: samen rustig lopen (in dit level zie je elkaar als je samen speelt)' }),
    ]) : null,
  )
}
// een klein plaatje van het level op de pagina (met de tekeningen van het spel)
function tekenVoorbeeld() {
  const c = $('lvVoorbeeld'); if (!c) return
  const H = hulp(), lv = stand.levels[stand.nr], rijen = lv.kaart.map(r => r.split(''))
  const p = Math.max(3, Math.min(12, Math.floor(c.clientWidth / rijen[0].length) || 6))
  c.width = rijen[0].length * p; c.height = rijen.length * p
  const g = c.getContext('2d'); g.fillStyle = '#1a0a2e'; g.fillRect(0, 0, c.width, c.height)
  if (H.achtergrond) try { H.achtergrond(g, c.width, c.height, 0, lv.thema) } catch (e) {}
  rijen.forEach((rij, ty) => rij.forEach((ch, tx) => { if (ch === '.') return
    if (!(H.tekenTegel && H.tekenTegel(g, ch, tx * p, ty * p, p, { tx, ty, raster: rijen, thema: lv.thema }))) tekenSimpel(g, ch, tx * p, ty * p, p, rijen, tx, ty) }))
}

function maakBestand() {
  const H = hulp()
  const bestand = { formaat: FORMAAT, versie: 1, spel: stand.spel.id, levels: stand.levels.map(l => Object.assign({ naam: [l.naam[0].trim(), l.naam[1].trim()], kaart: l.kaart }, H.themas && l.thema ? { thema: l.thema } : {}, H.camera && l.camera === true ? { camera: true } : {})) }
  const fouten = valideerLevelbestand(bestand, { tekens: tekensVan(H.palet), themas: H.themas && H.themas.map(t => t.id) })
  if (fouten.length) { melding('Dit klopt nog niet: ' + fouten.join(' '), true); return null }
  const vast = bestand.levels.map((l, i) => H.kanGehaald(l.kaart) ? null : (i + 1) + '. ' + l.naam[0]).filter(Boolean)
  const blob = new Blob([JSON.stringify(bestand, null, 1)], { type: 'application/json' })
  const a = el('a', { href: URL.createObjectURL(blob), download: stand.spel.id + '.stekkylevels.json' })
  document.body.append(a); a.click(); a.remove()
  melding('✓ ' + stand.spel.id + '.stekkylevels.json is gemaakt (' + bestand.levels.length + ' levels). Geef het aan Claude: dan staan de levels in het spel.'
    + (vast.length ? ' Let op: in ' + vast.join(', ') + ' is het einde misschien niet te halen. Probeer het even uit.' : ''), vast.length > 0)
  houder.lvBestand = bestand   // voor de browsertest
  return bestand
}

function opbouw() {
  houder.append(
    el('div', { klas: 'rij' }, [el('label', { klas: 'veld', stijl: 'flex:1 1 220px' }, ['Spel', el('select', { id: 'lvSpel', onchange: e => kiesKeuze(e.target) })])]),
    el('div', { klas: 'rij', id: 'lvNieuwSpel', stijl: 'margin-top:8px;display:none' }, [
      el('label', { klas: 'veld', stijl: 'flex:1 1 220px' }, ['Naam van je nieuwe spel', el('input', { type: 'text', id: 'lvNieuwNaam', maxlength: '30', placeholder: 'bijvoorbeeld Kikkersprong',
        onkeydown: e => { if (e.key === 'Enter') $('lvNieuwMaak').click() } })]),
      el('button', { type: 'button', klas: 'knop', id: 'lvNieuwMaak', tekst: '🧱 Maken en bouwen', onclick: maakNieuwSpel }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvNieuwTerug', tekst: 'Annuleren', onclick: () => { $('lvNieuwSpel').style.display = 'none' } }),
    ]),
    el('div', { klas: 'rij', id: 'lvLijst', stijl: 'margin-top:10px;gap:6px' }),
    el('div', { klas: 'rij', stijl: 'margin-top:8px;gap:6px' }, [
      el('button', { type: 'button', klas: 'knop stil', id: 'lvNieuw', tekst: '➕ Nieuw level', onclick: () => { const H = hulp(); stand.levels.splice(stand.nr + 1, 0, Object.assign({ naam: ['Nieuw level', 'New level'], kaart: H.nieuweKaart() }, H.themas ? { thema: stand.levels[stand.nr].thema || H.themas[0].id } : {})); stand.nr++; bewaarConcept(); bouw() } }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvKopie', tekst: '⧉ Kopie', onclick: () => { const l = stand.levels[stand.nr]; stand.levels.splice(stand.nr + 1, 0, Object.assign({ naam: [(l.naam[0] + ' 2').slice(0, MAX_NAAM), (l.naam[1] + ' 2').slice(0, MAX_NAAM)], kaart: l.kaart.slice() }, l.thema ? { thema: l.thema } : {}, l.camera === true ? { camera: true } : {})); stand.nr++; bewaarConcept(); bouw() } }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvOmhoog', tekst: '↑', 'aria-label': 'Eerder', onclick: () => schuif(-1) }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvOmlaag', tekst: '↓', 'aria-label': 'Later', onclick: () => schuif(1) }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvWeg', tekst: '🗑 Weg', onclick: () => { if (!confirm('Dit level weggooien?')) return; stand.levels.splice(stand.nr, 1); stand.nr = Math.max(0, stand.nr - 1); bewaarConcept(); bouw() } }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvOpnieuw', tekst: '↺ Levels uit het spel', onclick: async () => { if (!confirm('Opnieuw beginnen met de levels uit het spel? Je eigen werk is dan weg.')) return; try { localStorage.removeItem(conceptSleutel(stand.spel.id)) } catch (e) {} await kiesSpel(stand.spel.id) } }),
    ]),
    el('div', { klas: 'rij', stijl: 'margin-top:8px' }, [
      el('label', { klas: 'veld', stijl: 'flex:1 1 200px' }, ['Naam van het level', el('input', { type: 'text', id: 'lvNaamNl', maxlength: MAX_NAAM, oninput: e => { stand.levels[stand.nr].naam[0] = e.target.value; bewaarConcept(); const k = $('lvLijst').children[stand.nr]; if (k) k.textContent = (stand.nr + 1) + '. ' + e.target.value } })]),
      el('label', { klas: 'veld', stijl: 'flex:1 1 200px' }, ['Naam in het Engels', el('input', { type: 'text', id: 'lvNaamEn', maxlength: MAX_NAAM, oninput: e => { stand.levels[stand.nr].naam[1] = e.target.value; bewaarConcept() } })]),
      // een thema per level, als het spel dat heeft (Runner & Gunner: het gebied)
      el('label', { klas: 'veld', stijl: 'flex:1 1 160px' }, ['Gebied', el('select', { id: 'lvThema', onchange: e => { stand.levels[stand.nr].thema = e.target.value; bewaarConcept(); tekenVoorbeeld(); if (editor) editor.zetThema(e.target.value) } })]),
    ]),
    el('div', { stijl: 'margin-top:10px;overflow:auto;background:#1a0a2e;border-radius:14px;padding:8px' }, [el('canvas', { id: 'lvVoorbeeld', stijl: 'display:block;width:100%;image-rendering:pixelated' })]),
    el('div', { klas: 'rij', stijl: 'margin-top:10px' }, [el('button', { type: 'button', klas: 'knop', id: 'lvBouw', tekst: '🧱 Bouwen (volledig scherm)', onclick: openBouwer })]),
    el('div', { klas: 'rij', stijl: 'margin-top:14px' }, [el('button', { type: 'button', klas: 'knop', id: 'lvMaak', tekst: '🧱 Levelbestand maken', onclick: maakBestand })]),
    el('div', { klas: 'melding', id: 'lvMelding', 'aria-live': 'polite' }),
  )
}
// ---- de keuzelijst: de spellen met levels, je eigen spellen in de maak en altijd ➕ Nieuw spel ----
async function vulKeuze() {
  const k = $('lvSpel'); if (!k) return
  let eigen = []; try { eigen = await eigenSpellen() } catch (e) {}
  // een leeg, naamloos spel (zoals het eerste dat de Studio vanzelf maakt) hoeft er niet in
  eigen = eigen.filter(x => x.naam !== 'Naamloos spel')
  k.innerHTML = ''
  for (const s of SPELLEN) k.append(el('option', { value: s.id, tekst: s.icoon + ' ' + s.naam[0] }))
  if (eigen.length) k.append(el('optgroup', { label: 'Je eigen spellen (in de maak)' }, eigen.map(x => el('option', { value: 'eigen:' + x.sleutel, tekst: '🏃 ' + x.naam }))))
  k.append(el('option', { value: 'nieuw', tekst: '➕ Nieuw spel…' }))
  if (stand.spel) k.value = stand.spel.id
}
function kiesKeuze(k) {
  const v = k.value
  if (stand.spel) k.value = stand.spel.id   // de keuzelijst blijft op het spel waarvan je de levels ziet
  if (v === 'nieuw') { $('lvNieuwSpel').style.display = ''; $('lvNieuwNaam').value = ''; $('lvNieuwNaam').focus(); return }
  if (v.startsWith('eigen:')) { openEigenSpel(v.slice(6)); return }
  $('lvNieuwSpel').style.display = 'none'
  kiesSpel(v)
}
async function maakNieuwSpel() {
  const n = $('lvNieuwNaam').value.trim()
  if (!n) { melding('Geef je spel eerst een naam.', true); $('lvNieuwNaam').focus(); return }
  $('lvNieuwSpel').style.display = 'none'; melding('')
  await nieuwEigenSpel(n)   // opent de bouwer over het hele scherm, met de blauwdruk-plaatjes
}
window.addEventListener('kaal-spellen', () => { if (gestart) vulKeuze() })

function schuif(d) {
  const j = stand.nr + d; if (j < 0 || j >= stand.levels.length) return
  const [l] = stand.levels.splice(stand.nr, 1); stand.levels.splice(j, 0, l); stand.nr = j; bewaarConcept(); bouw()
}

// pas opbouwen als het blok opengaat (dan heeft de editor een maat)
let gestart = false
async function start() { if (gestart || !blok.open) return; gestart = true; opbouw(); await vulKeuze(); if (SPELLEN.length) await kiesSpel(SPELLEN[0].id) }
blok.addEventListener('toggle', start)
start()
