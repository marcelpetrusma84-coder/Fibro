// studio-skin-ui.js (v1, 3 dec 2026, Marcel) - Stekky Studio: 🎨 Skin maken voor een widget (radio, muziekspeler, ...).
// In gewone woorden:
//   1. Kies de widget. (Wil je het plaatje laten maken? Kopieer de prompt voor Gemini.)
//   2. Kies je plaatje. Te groot = het wordt vanzelf kleiner gemaakt.
//   3. Wijs elk vak aan: tik op het vak in het lijstje (of het gaat vanzelf naar het volgende) en sleep met je vinger of
//      de muis een rechthoek over die plek op het plaatje. Iets ronds wordt vanzelf een vierkantje.
//   4. Kies de kleuren en de naam (Nederlands en Engels). Het voorbeeld laat zien waar alles komt.
//   5. 🎨 Skinbestand maken: naam.stekkyskin.json. Stuur dat naar Claude of Tijn: die zetten het met
//      tests/tools/studio-skin-installeer.mjs in de app (in een pull request), daarna kun je de skin kiezen.
// De logica (zonder scherm) staat in studio-skin.js; de skins zelf in <widget>skins.js (skinmaker.js).
import { SKIN_WIDGETS, skinWidget } from './skinwidgets.js?v=66'
import { plekken, maakVierkant, maakSkin, maakSkinBestand, valideerSkinBestand, maakSkinPrompt, maakSlug, MAX_KANT, MAX_TITEL } from './studio-skin.js?v=1'
import { maakSkinVlak, plek as zetPlek } from './skinmaker.js?v=2'

const $ = id => document.getElementById(id)
function el(tag, opties = {}, kinderen = []) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(opties)) {
    if (k === 'tekst') e.textContent = v
    else if (k === 'klas') e.className = v
    else if (k === 'stijl') e.style.cssText = v
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else e.setAttribute(k, v)
  }
  for (const kind of [].concat(kinderen)) if (kind) e.append(kind)
  return e
}

const CSS = `.sk-werk{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:14px;margin-top:12px;align-items:start}
@media(max-width:700px){.sk-werk{grid-template-columns:1fr}}
.sk-plaat{position:relative;width:100%;background:repeating-conic-gradient(#2a1745 0 25%,#1f0f38 0 50%) 0 0/16px 16px;border-radius:10px;touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair;overflow:hidden}
.sk-plaat .sk-beeld{position:absolute;inset:0;background-size:100% 100%;background-repeat:no-repeat;pointer-events:none}
.sk-vakje{position:absolute;box-sizing:border-box;border:2px solid var(--sk-kleur,#c084fc);background:color-mix(in srgb,var(--sk-kleur,#c084fc) 22%,transparent);pointer-events:none}
.sk-vakje span{position:absolute;left:2px;top:1px;font-size:10px;font-weight:700;color:#fff;text-shadow:0 1px 2px #000;white-space:nowrap}
.sk-vakje.rond{border-radius:50%}
.sk-vakje.nu{border-style:dashed}
.sk-plekken{display:flex;flex-direction:column;gap:6px}
.sk-plekknop{display:flex;align-items:center;gap:8px;text-align:left;border:1.5px solid var(--border);background:rgba(0,0,0,.25);color:var(--text);border-radius:10px;padding:7px 9px;font:inherit;font-size:13px;cursor:pointer}
.sk-plekknop[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 2px rgba(192,132,252,.45)}
.sk-plekknop i{flex:none;width:12px;height:12px;border-radius:3px;background:var(--sk-kleur)}
.sk-plekknop b{margin-left:auto;font-size:12px}
.sk-plekknop.klaar b{color:var(--goed)}
.sk-plekknop .sk-mag{color:var(--muted);font-size:11px;font-weight:400}
.sk-voorbeeld{max-width:420px;margin-top:10px}
.sk-voorbeeld .sk-vb{display:flex;align-items:center;justify-content:center;outline:1.5px dashed rgba(255,255,255,.75);outline-offset:-1px;font:700 3.2cqw system-ui,sans-serif;overflow:hidden;text-align:center;line-height:1.15}
.sk-voorbeeld .sk-vb.rond{border-radius:50%}`
const KLEUR = { vak: '#22c55e', knop: '#ec4899' }
const RIJKLEUR = ['#38bdf8', '#f59e0b', '#a78bfa', '#f43f5e', '#14b8a6', '#eab308']

const stand = { widget: SKIN_WIDGETS[0], plaatje: '', b: 0, h: 0, vakjes: {}, nu: null, kleuren: {} }

function lijst() { return plekken(stand.widget.mod.VAKKEN) }
function naamVan(p) {
  const u = stand.widget.mod.VAK_UITLEG?.[p.vak] || p.vak
  return p.rij ? u + ' ' + (p.nr + 1) : u
}
function kleurVan(p) { return p.rij ? RIJKLEUR[p.nr % RIJKLEUR.length] : KLEUR[p.soort] || '#c084fc' }

// ── 1. de widget ──
function kiesWidget(id) {
  stand.widget = skinWidget(id) || SKIN_WIDGETS[0]
  stand.vakjes = {}; stand.nu = lijst()[0]?.sleutel || null
  // de kleuren van de eerste skin als begin
  const eerste = Object.values(stand.widget.mod.SKINS)[0] || {}
  stand.kleuren = Object.fromEntries((stand.widget.mod.KLEUREN || []).map(k => [k, eerste[k] || '#ffffff']))
  $('skVorm').textContent = 'Vorm: ' + (stand.widget.vorm || 'liggend') + '. Wat erop moet: ' + lijst().filter(p => p.nodig || !p.rij || p.nr === 0)
    .map(p => p.rij ? (stand.widget.mod.VAK_UITLEG?.[p.vak] || p.vak).toLowerCase() : naamVan(p).toLowerCase()).filter((x, i, a) => a.indexOf(x) === i).join(', ') + '.'
  tekenPrompt(); tekenKleuren(); tekenAlles()
}

function tekenPrompt() { $('skPromptTekst').value = maakSkinPrompt({ widget: stand.widget, thema: $('skThema').value.trim(), stijl: $('skStijl').value.trim() }) }

// ── 2. het plaatje ──
function laadPlaatje(bestand) {
  const m = $('skMelding')
  if (!bestand || !/^image\/(png|jpeg|webp)$/.test(bestand.type)) { m.className = 'melding fout'; m.textContent = 'Kies een PNG, JPG of WebP.'; return }
  const lezer = new FileReader()
  lezer.onload = () => {
    const beeld = new Image()
    beeld.onload = () => {
      const schaal = Math.min(1, MAX_KANT / Math.max(beeld.naturalWidth, beeld.naturalHeight))
      const b = Math.round(beeld.naturalWidth * schaal), h = Math.round(beeld.naturalHeight * schaal)
      const c = el('canvas'); c.width = b; c.height = h
      c.getContext('2d').drawImage(beeld, 0, 0, b, h)
      let data = c.toDataURL('image/webp', 0.9)
      if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/png')       // Safari kan geen webp maken: dan png (de installer maakt er webp van)
      Object.assign(stand, { plaatje: data, b, h, vakjes: {} })
      stand.nu = lijst()[0]?.sleutel || null
      m.className = 'melding'; m.textContent = ''
      $('skWerk').classList.remove('verborgen')
      tekenAlles()
    }
    beeld.onerror = () => { m.className = 'melding fout'; m.textContent = 'Dit plaatje kan ik niet openen.' }
    beeld.src = lezer.result
  }
  lezer.readAsDataURL(bestand)
}

// ── 3. vakken aanwijzen ──
function tekenPlekken() {
  const doos = $('skPlekken'); doos.textContent = ''
  for (const p of lijst()) {
    const klaar = !!stand.vakjes[p.sleutel]
    const knop = el('button', { type: 'button', klas: 'sk-plekknop' + (klaar ? ' klaar' : ''), 'data-plek': p.sleutel, 'aria-pressed': String(stand.nu === p.sleutel),
      onclick: () => { stand.nu = p.sleutel; tekenAlles() } },
    [el('i'), el('span', {}, [naamVan(p), !p.nodig ? el('span', { klas: 'sk-mag', tekst: ' (mag leeg)' }) : null]), el('b', { tekst: klaar ? '✓' : (p.nodig ? '…' : '') })])
    knop.style.setProperty('--sk-kleur', kleurVan(p))
    doos.append(knop)
  }
  const wis = el('button', { type: 'button', klas: 'speel stil', id: 'skWis', tekst: '🗑 Dit vak wissen', onclick: () => { if (stand.nu) { delete stand.vakjes[stand.nu]; tekenAlles() } } })
  doos.append(wis)
}

function tekenPlaat() {
  const plaat = $('skPlaat')
  plaat.style.aspectRatio = stand.b + ' / ' + stand.h
  plaat.querySelector('.sk-beeld').style.backgroundImage = stand.plaatje ? 'url("' + stand.plaatje + '")' : ''
  plaat.querySelectorAll('.sk-vakje').forEach(v => v.remove())
  for (const p of lijst()) {
    const px = stand.vakjes[p.sleutel]; if (!px) continue
    plaat.append(vakjeEl(p, px))
  }
}
function vakjeEl(p, [x0, y0, x1, y1], tijdelijk = false) {
  const kort = (stand.widget.mod.VAK_UITLEG?.[p.vak] || p.vak).replace(/\s*\(.*\)\s*/, '') + (p.rij ? ' ' + (p.nr + 1) : '')   // zonder de uitleg tussen haakjes
  const v = el('div', { klas: 'sk-vakje' + (p.vierkant ? ' rond' : '') + (tijdelijk || stand.nu === p.sleutel ? ' nu' : ''), 'data-plek': p.sleutel }, [el('span', { tekst: kort })])
  v.style.setProperty('--sk-kleur', kleurVan(p))
  v.style.left = Math.min(x0, x1) / stand.b * 100 + '%'; v.style.top = Math.min(y0, y1) / stand.h * 100 + '%'
  v.style.width = Math.abs(x1 - x0) / stand.b * 100 + '%'; v.style.height = Math.abs(y1 - y0) / stand.h * 100 + '%'
  return v
}

function slepen() {
  const plaat = $('skPlaat')
  let start = null, tijdelijk = null
  const punt = e => { const r = plaat.getBoundingClientRect(); return [Math.max(0, Math.min(stand.b, (e.clientX - r.left) / r.width * stand.b)), Math.max(0, Math.min(stand.h, (e.clientY - r.top) / r.height * stand.h))] }
  const vak = (a, b) => { const p = lijst().find(x => x.sleutel === stand.nu); let r = [Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1])]; if (p?.vierkant) r = maakVierkant(r, stand.b, stand.h); return [p, r] }
  plaat.addEventListener('pointerdown', e => {
    if (!stand.plaatje || !stand.nu) return
    e.preventDefault(); try { plaat.setPointerCapture(e.pointerId) } catch (x) {}   // (niet elke browser kan dit)
    start = punt(e)
  })
  plaat.addEventListener('pointermove', e => {
    if (!start) return
    const [p, r] = vak(start, punt(e))
    tijdelijk?.remove(); tijdelijk = vakjeEl(p, r, true); plaat.append(tijdelijk)
  })
  const los = e => {
    if (!start) return
    const [p, r] = vak(start, punt(e)); start = null; tijdelijk?.remove(); tijdelijk = null
    if (Math.abs(r[2] - r[0]) < 6 || Math.abs(r[3] - r[1]) < 6) return            // per ongeluk getikt
    stand.vakjes[p.sleutel] = r
    // door naar het volgende vak dat nog leeg is (eerst de nodige)
    const rest = lijst().filter(x => !stand.vakjes[x.sleutel])
    stand.nu = (rest.find(x => x.nodig) || rest[0] || p).sleutel
    tekenAlles()
  }
  plaat.addEventListener('pointerup', los)
  plaat.addEventListener('pointercancel', () => { start = null; tijdelijk?.remove(); tijdelijk = null })
}

// ── 4. kleuren, naam, voorbeeld ──
function tekenKleuren() {
  const doos = $('skKleuren'); doos.textContent = ''
  for (const k of stand.widget.mod.KLEUREN || []) {
    const veld = el('input', { type: 'color', value: stand.kleuren[k] || '#ffffff', 'data-kleur': k, oninput: e => { stand.kleuren[k] = e.target.value; tekenVoorbeeld() } })
    doos.append(el('label', { klas: 'veld' }, [stand.widget.mod.KLEUR_UITLEG?.[k] || k, veld]))
  }
}

function huidigeSkin() {
  return maakSkin({ widget: stand.widget, titel: $('skTitel').value, b: stand.b, h: stand.h, kleuren: stand.kleuren, vakjes: stand.vakjes })
}
function tekenVoorbeeld() {
  const doos = $('skVoorbeeld'); doos.textContent = ''
  if (!stand.plaatje) return
  const sk = huidigeSkin()
  const vlak = maakSkinVlak(sk, stand.plaatje)
  const tekst = sk.tekst || '#fff'
  for (const p of lijst()) {
    const r = p.rij ? (sk[p.vak] || [])[p.nr] : sk[p.vak]
    if (!r) continue
    const v = zetPlek(el('div', { klas: 'sk-vb' + (p.vierkant ? ' rond' : '') }), r)
    if (p.soort === 'vak' && /scherm/.test(p.vak)) { v.textContent = 'Voorbeeldtekst'; v.style.color = tekst }
    vlak.append(v)
  }
  doos.append(vlak)
  // wat er nog mist (kort)
  const f = valideerSkinBestand(bestand(), stand.widget).filter(x => /^Wijs nog aan|vierkant|kleur/.test(x))
  const m = $('skStatus')
  m.className = 'melding' + (f.length ? ' let-op' : ' goed')
  m.textContent = f.length ? f[0] : '✓ Alle vakken staan erop.'
}

function bestand() {
  return maakSkinBestand({ widget: stand.widget, naam: $('skNaam').value || $('skTitel').value, titel: $('skTitel').value, titelEn: $('skTitelEn').value,
    b: stand.b, h: stand.h, kleuren: stand.kleuren, vakjes: stand.vakjes, plaatje: stand.plaatje })
}

function maakBestand() {
  const f = bestand()
  const fouten = valideerSkinBestand(f, stand.widget, { bestaand: Object.keys(stand.widget.mod.SKINS) })
  const m = $('skMelding')
  if (fouten.length) { m.className = 'melding fout'; m.textContent = 'Nog niet goed:'; m.append(el('ul', {}, fouten.map(t => el('li', { tekst: t })))); return null }
  const naam = stand.widget.id + '-' + f.naam + '.stekkyskin.json'
  const blob = new Blob([JSON.stringify(f, null, 2)], { type: 'application/json' })
  const a = el('a', { href: URL.createObjectURL(blob), download: naam })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  m.className = 'melding goed'
  m.textContent = '✓ ' + naam + ' is gemaakt. Stuur dit bestand naar Claude of Tijn: die zetten het in de app (in een pull request), daarna kun je de skin kiezen bij 🎨 Skin.'
  return f
}

function tekenAlles() {
  tekenPlekken(); tekenPlaat(); tekenVoorbeeld()
  const m = $('skMelding'); if (/fout/.test(m.className)) { m.className = 'melding'; m.textContent = '' }   // een oude foutmelding weg
}

export function startSkinMaker() {
  if (!$('skinBlok')) return
  if (!document.getElementById('sk-css')) { const s = el('style', { id: 'sk-css' }); s.textContent = CSS; document.head.append(s) }
  const kies = $('skWidget')
  for (const w of SKIN_WIDGETS) kies.append(el('option', { value: w.id, tekst: w.naam + ' (' + Object.keys(w.mod.SKINS).length + ' skins)' }))
  kies.addEventListener('change', () => kiesWidget(kies.value))
  for (const id of ['skThema', 'skStijl']) $(id).addEventListener('input', tekenPrompt)
  $('skKopieer').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('skPromptTekst').value); $('skKopieerMelding').textContent = '✓ Gekopieerd' } catch (e) { $('skPromptTekst').select() }
  })
  const drop = $('skDrop'), invoer = $('skBestand')
  drop.addEventListener('click', () => invoer.click())
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); invoer.click() } })
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('boven') })
  drop.addEventListener('dragleave', () => drop.classList.remove('boven'))
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('boven'); laadPlaatje(e.dataTransfer.files[0]) })
  invoer.addEventListener('change', () => laadPlaatje(invoer.files[0]))
  $('skTitel').maxLength = MAX_TITEL; $('skTitelEn').maxLength = MAX_TITEL
  $('skTitel').addEventListener('input', () => { if (!$('skNaam').dataset.zelf) $('skNaam').value = maakSlug($('skTitel').value); tekenVoorbeeld() })
  $('skNaam').addEventListener('input', () => { $('skNaam').dataset.zelf = '1' })
  $('skMaak').addEventListener('click', maakBestand)
  slepen()
  kiesWidget(SKIN_WIDGETS[0].id)
}
startSkinMaker()
