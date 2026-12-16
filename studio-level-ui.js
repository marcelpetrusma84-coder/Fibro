// studio-level-ui.js (16 dec 2026, Marcel) - Stekky Studio: 🧱 Leveleditor voor de platformspellen (platform: true in
// studio-spellen.js, zoals Sprongbot). Levels maken en veranderen met de leveleditor (leveleditor.js), meteen
// uitproberen (levelproef.js) en er een levelbestand van maken (<id>.stekkylevels.json). Dat zet Claude of Tijn in het
// spel met tests/tools/studio-level-installeer.mjs (in <id>-levels.js). Uitleg: BLAUWDRUK-PLATFORM.md.
//
// In gewone woorden:
//   - Kies het spel: je ziet de levels die er nu in zitten. ➕ nieuw, ⧉ kopie, ↑ ↓ volgorde, 🗑 weg.
//   - Per level een naam in het Nederlands en het Engels.
//   - Je werk blijft bewaard op deze computer of telefoon (ook als je de Studio dichtdoet); ↺ begint opnieuw met de
//     levels uit het spel.
//   - Een spel kan zijn eigen plaatjes en stenen in de editor laten zien: in <id>-ui.js `export function editorTegel`
//     (zoals tekenTegel van leveleditor.js) en `export const EDITOR_PALET`.
import { STUDIO_SPELLEN } from './studio-spellen.js?v=1'
import { maakLevelEditor, PALET } from './leveleditor.js?v=1'
import { speelLevel } from './levelproef.js?v=1'
import { leegLevel, valideerLevelbestand, FORMAAT, MAX_LEVELS, MAX_NAAM } from './levelbewerk.js?v=1'
import { leesLevel, uitTeSpelen } from './platformmotor.js?v=1'

const $ = id => document.getElementById(id)
const blok = $('levelBlok'), houder = $('lvStudio')
const SPELLEN = STUDIO_SPELLEN.filter(s => s.platform)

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
  const mod = await import('./' + s.id + '-levels.js?v=' + s.v)   // (levelBestand in studio-spellen.js)
  return mod.LEVELS.map(l => ({ naam: [l.naam[0], l.naam[1]], kaart: l.kaart.slice() }))
}
async function kiesSpel(id) {
  if (editor) { editor.vernietig(); editor = null }
  const s = SPELLEN.find(x => x.id === id); if (!s) return
  stand.spel = s
  try { stand.mod = await import('./' + s.id + '-ui.js?v=' + s.v) } catch (e) { stand.mod = null }
  let concept = null
  try { concept = JSON.parse(localStorage.getItem(conceptSleutel(s.id)) || 'null') } catch (e) {}
  if (concept && Array.isArray(concept.levels) && concept.levels.length) {
    stand.levels = concept.levels; stand.nr = Math.min(concept.nr || 0, concept.levels.length - 1)
    melding('Je werk van de vorige keer staat er nog. Met ↺ begin je opnieuw met de levels uit het spel.')
  } else {
    stand.levels = await levelsVanSpel(s); stand.nr = 0; melding('')
  }
  bouw()
}

function bouw() {
  const s = stand.spel, lv = stand.levels[stand.nr]
  const lijst = $('lvLijst'); lijst.innerHTML = ''
  stand.levels.forEach((l, i) => lijst.append(el('button', { type: 'button', klas: 'knop stil lv-kies' + (i === stand.nr ? ' gekozen' : ''), 'aria-pressed': i === stand.nr ? 'true' : 'false',
    tekst: (i + 1) + '. ' + (l.naam[0] || '…'), stijl: i === stand.nr ? 'outline:2px solid #c084fc' : '', onclick: () => { stand.nr = i; bewaarConcept(); bouw() } })))
  $('lvNieuw').disabled = $('lvKopie').disabled = stand.levels.length >= MAX_LEVELS
  $('lvWeg').disabled = stand.levels.length <= 1
  $('lvOmhoog').disabled = stand.nr === 0; $('lvOmlaag').disabled = stand.nr === stand.levels.length - 1
  $('lvNaamNl').value = lv.naam[0]; $('lvNaamEn').value = lv.naam[1]
  const tekenTegel = stand.mod && typeof stand.mod.editorTegel === 'function' ? stand.mod.editorTegel : null
  const palet = stand.mod && Array.isArray(stand.mod.EDITOR_PALET) ? stand.mod.EDITOR_PALET : PALET
  if (!editor || editor.spel !== s.id) {
    if (editor) editor.vernietig()
    editor = maakLevelEditor($('lvWerk'), {
      kaart: lv.kaart, palet, T: window.T || (x => x), tekenTegel,
      kanGehaald: kaart => uitTeSpelen(leesLevel(kaart), { max: 6e5 }),
      opSpelen: kaart => speelLevel(document.body, kaart, { T: window.T || (x => x), tekenTegel }),
      opVerander: kaart => { stand.levels[stand.nr].kaart = kaart; bewaarConcept() },
    })
    editor.spel = s.id; houder.lvEditor = editor   // voor de browsertest (proef449)
  } else editor.zet(lv.kaart)
}

function maakBestand() {
  const bestand = { formaat: FORMAAT, versie: 1, spel: stand.spel.id, levels: stand.levels.map(l => ({ naam: [l.naam[0].trim(), l.naam[1].trim()], kaart: l.kaart })) }
  const fouten = valideerLevelbestand(bestand)
  if (fouten.length) { melding('Dit klopt nog niet: ' + fouten.join(' '), true); return null }
  const vast = bestand.levels.map((l, i) => uitTeSpelen(leesLevel(l.kaart), { max: 6e5 }) ? null : (i + 1) + '. ' + l.naam[0]).filter(Boolean)
  const blob = new Blob([JSON.stringify(bestand, null, 1)], { type: 'application/json' })
  const a = el('a', { href: URL.createObjectURL(blob), download: stand.spel.id + '.stekkylevels.json' })
  document.body.append(a); a.click(); a.remove()
  melding('✓ ' + stand.spel.id + '.stekkylevels.json is gemaakt (' + bestand.levels.length + ' levels). Geef het aan Claude: dan staan de levels in het spel.'
    + (vast.length ? ' Let op: in ' + vast.join(', ') + ' is de deur misschien niet te halen. Probeer het even uit.' : ''), vast.length > 0)
  houder.lvBestand = bestand   // voor de browsertest
  return bestand
}

function opbouw() {
  if (!SPELLEN.length) { houder.append(el('p', { klas: 'uitleg', tekst: 'Er is nog geen platformspel.' })); return }
  houder.append(
    el('div', { klas: 'rij' }, [el('label', { klas: 'veld', stijl: 'flex:1 1 220px' }, ['Spel', el('select', { id: 'lvSpel', onchange: e => kiesSpel(e.target.value) },
      SPELLEN.map(s => el('option', { value: s.id, tekst: s.icoon + ' ' + s.naam[0] })))])]),
    el('div', { klas: 'rij', id: 'lvLijst', stijl: 'margin-top:10px;gap:6px' }),
    el('div', { klas: 'rij', stijl: 'margin-top:8px;gap:6px' }, [
      el('button', { type: 'button', klas: 'knop stil', id: 'lvNieuw', tekst: '➕ Nieuw level', onclick: () => { stand.levels.splice(stand.nr + 1, 0, { naam: ['Nieuw level', 'New level'], kaart: leegLevel(40, 12) }); stand.nr++; bewaarConcept(); bouw() } }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvKopie', tekst: '⧉ Kopie', onclick: () => { const l = stand.levels[stand.nr]; stand.levels.splice(stand.nr + 1, 0, { naam: [(l.naam[0] + ' 2').slice(0, MAX_NAAM), (l.naam[1] + ' 2').slice(0, MAX_NAAM)], kaart: editor.kaart() }); stand.nr++; bewaarConcept(); bouw() } }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvOmhoog', tekst: '↑', 'aria-label': 'Eerder', onclick: () => schuif(-1) }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvOmlaag', tekst: '↓', 'aria-label': 'Later', onclick: () => schuif(1) }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvWeg', tekst: '🗑 Weg', onclick: () => { if (!confirm('Dit level weggooien?')) return; stand.levels.splice(stand.nr, 1); stand.nr = Math.max(0, stand.nr - 1); bewaarConcept(); bouw() } }),
      el('button', { type: 'button', klas: 'knop stil', id: 'lvOpnieuw', tekst: '↺ Levels uit het spel', onclick: async () => { if (!confirm('Opnieuw beginnen met de levels uit het spel? Je eigen werk is dan weg.')) return; try { localStorage.removeItem(conceptSleutel(stand.spel.id)) } catch (e) {} await kiesSpel(stand.spel.id) } }),
    ]),
    el('div', { klas: 'rij', stijl: 'margin-top:8px' }, [
      el('label', { klas: 'veld', stijl: 'flex:1 1 200px' }, ['Naam van het level', el('input', { type: 'text', id: 'lvNaamNl', maxlength: MAX_NAAM, oninput: e => { stand.levels[stand.nr].naam[0] = e.target.value; bewaarConcept(); const k = $('lvLijst').children[stand.nr]; if (k) k.textContent = (stand.nr + 1) + '. ' + e.target.value } })]),
      el('label', { klas: 'veld', stijl: 'flex:1 1 200px' }, ['Naam in het Engels', el('input', { type: 'text', id: 'lvNaamEn', maxlength: MAX_NAAM, oninput: e => { stand.levels[stand.nr].naam[1] = e.target.value; bewaarConcept() } })]),
    ]),
    el('div', { id: 'lvWerk', stijl: 'margin-top:10px;height:min(72vh,640px);min-height:420px;display:flex;background:#1a0a2e;border-radius:14px;padding:8px' }),
    el('div', { klas: 'rij', stijl: 'margin-top:14px' }, [el('button', { type: 'button', klas: 'knop', id: 'lvMaak', tekst: '🧱 Levelbestand maken', onclick: maakBestand })]),
    el('div', { klas: 'melding', id: 'lvMelding', 'aria-live': 'polite' }),
  )
}
function schuif(d) {
  const j = stand.nr + d; if (j < 0 || j >= stand.levels.length) return
  const [l] = stand.levels.splice(stand.nr, 1); stand.levels.splice(j, 0, l); stand.nr = j; bewaarConcept(); bouw()
}

// pas opbouwen als het blok opengaat (dan heeft de editor een maat)
let gestart = false
async function start() { if (gestart || !blok.open) return; gestart = true; opbouw(); if (SPELLEN.length) await kiesSpel(SPELLEN[0].id) }
blok.addEventListener('toggle', start)
start()
