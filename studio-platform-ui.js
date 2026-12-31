// studio-platform-ui.js (v1, 18 dec 2026, Marcel) - Stekky Studio: een KAAL platformspel maken.
//
// In gewone woorden (Marcel: "een kale builder met placeholders, zodat je later dingen kan invoeren; standaard in Studio
// muziek, achtergronden en achtergrondobjecten toevoegen; dat kan niet in de builder van een gewoon spel die je deelt"):
//   0. Je spel: je kunt meer eigen spellen maken (➕ Nieuw spel, ook in de 🧱 Leveleditor) en kiezen aan welk je werkt.
//   1. Over je spel: naam, icoon, uitleg en spelregels.
//   2. Vakjes en decor: Speler, Vijand, Muur, Plank, Stekels, Munt, Deur en de nieuwe stenen beginnen als plekhouders
//      (Marcels blauwdruktekeningen, platformplekhouder.js; zolang die laden een gestippeld vak). Maak een
//      plaat met stickers (de prompt voor Gemini staat klaar), laad hem in: de Studio knipt hem los. Tik een vakje aan en
//      daarna een stukje: dat wordt het plaatje. Decor (wolken, bomen, gras) voeg je zelf toe, achter of vóór de speler.
//      🏃 Bewegende speler: één vel met 16 plaatjes (4 rijen: lopen, rennen, springen, ladder); zonder vel beweegt de
//      blauwdruk-robot.
//   3. Achtergronden en muziek: plaatjes en mp3's, die je per level kiest.
//   4. Levels: bouwen over het hele scherm (leveleditor.js) met de groep 🌳 Decor, en onder ⚙️ Level de achtergrond en
//      muziek. ▶ Uitproberen speelt het level in het sjabloonspel (sjabloon-platform-ui.js), met al je plaatjes.
//   🎯 Soort spel (22 dec 2026, Marcel; platformsoorten.js): klassiek, zwaardheld, schietspel, klimspel, één knop, ...: zet
//      de besturing, de snelheid, de sprong en het doel klaar, met een voorbeeldlevel. Alles is los te veranderen.
//   🎮 Besturing (22 dec 2026, Marcel): vegen, of knoppen op het scherm (platformknoppen.js) met Marcels knoppenplaat: hoe je
//      loopt (links) en welke acties er rechts zitten, met een voorbeeld van de telefoon.
//   5. 📦 Platformpakket maken (platformpakket.js): één bestand voor Claude (tests/tools/studio-platform-installeer.mjs).
// Alles wordt vanzelf bewaard op dit toestel (IndexedDB 'fibro_studio_kaal'), ook de plaatjes en de muziek.
import * as P from './platformpakket.js?v=1'
import { maakLevelEditor, PALET, PALET_EXTRA } from './leveleditor.js?v=1'
import { leegLevel } from './levelbewerk.js?v=1'
import { leesLevel, uitTeSpelen, uitTeSpelenLos } from './platformmotor.js?v=1'
import { vindStickers, maakUitsnede } from './studio-knippen.js?v=1'
import { LICENTIES } from './studio-pakket.js?v=1'
import { maakSpel, valideerSpel, maakId } from './spelmaker.js?v=5'
import { STUDIO_SPELLEN } from './studio-spellen.js?v=1'
import { tekenPlekhouder } from './platformbeeld.js?v=1'
import * as BD from './platformblauwdruk.js?v=1'
import * as G from './platformsoorten.js?v=1'
import * as K from './platformknoppen.js?v=1'
import * as PH from './platformplekhouder.js?v=1'

const houder = document.getElementById('kpStudio')
const $ = id => document.getElementById(id)
function el(tag, opties = {}, kinderen = []) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(opties)) {
    if (k === 'tekst') e.textContent = v
    else if (k === 'klas') e.className = v
    else if (k === 'stijl') e.style.cssText = v
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else if (k === 'value') e.value = v
    else if (k === 'checked' || k === 'disabled' || k === 'selected') e[k] = !!v
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v)
  }
  for (const kind of [].concat(kinderen)) if (kind) e.append(kind)
  return e
}
const T = x => (window.T ? window.T(x) : x)
const REGELS = 'Loop met je vinger naar links of rechts, tik om te springen (twee keer tikken = dubbele sprong). Pak de munten (10 punten) en ga door de deur (50 punten). Pas op voor stekels, putten en vijanden: je hebt 3 levens. Spring op een vijand om hem te verslaan.'
const DOELZIN = { munten: ' De deur gaat pas open als je alle munten hebt.', vijanden: ' De deur gaat pas open als je alle vijanden hebt verslagen.' }
const regelsNu = () => ((c.stijl.auto ? 'Je loopt vanzelf en keert om bij een muur. ' : '') + basisRegels().replace('Loop met de knoppen links en gebruik rechts:', c.stijl.auto ? 'Gebruik de knoppen:' : '$&')
  .replace('Loop met je vinger naar links of rechts, tik om te springen', c.stijl.auto ? 'Tik om te springen' : '$&') + (DOELZIN[c.stijl.doel] || '')).replace(/ \((twee keer tikken = dubbele sprong|nog een keer springen in de lucht = dubbele sprong)\)/, c.stijl.dubbel ? '$&' : '')
const basisRegels = () => K.metKnoppen(c.besturing) ? REGELS.replace('Loop met je vinger naar links of rechts, tik om te springen (twee keer tikken = dubbele sprong).',
  'Loop met de knoppen links en gebruik rechts: ' + c.besturing.knoppen.map(k => K.KNOPPEN.find(x => x.id === k.actie).naam.toLowerCase()).join(', ') + ' (nog een keer springen in de lucht = dubbele sprong).') : REGELS
// welk teken in de kaart bij welk vakje hoort (zie de kop van platformmotor.js)
export const TEKEN_VAKJE = { '#': 'muur', B: 'muur', '-': 'plank', '^': 'stekels', o: 'munt', x: 'vijand', S: 'speler', D: 'deur',
  m: 'bewegend', M: 'bewegend', w: 'wankel', H: 'ladder', T: 'veer', p: 'ster', h: 'hart', C: 'checkpoint' }   // 18 dec 2026: de nieuwe stenen

// ---- bewaren op dit toestel (IndexedDB: de plaatjes en muziek zijn te groot voor localStorage) ----
const DB_NAAM = 'fibro_studio_kaal'
const open = () => new Promise((ok, nee) => { const r = indexedDB.open(DB_NAAM, 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => ok(r.result); r.onerror = () => nee(r.error) })
// 18 dec 2026 (Marcel): MEER eigen spellen tegelijk. 'lijst' = [{ sleutel, naam }], 'actief' = de sleutel van het spel waar
// je nu aan werkt, 'concept:<sleutel>' = dat spel. (Eerst was er één spel onder 'concept': dat wordt vanzelf het eerste.)
const lees = sleutel => open().then(d => new Promise(ok => { const t = d.transaction('c').objectStore('c').get(sleutel); t.onsuccess = () => ok(t.result ?? null); t.onerror = () => ok(null) })).catch(() => null)
const schrijfDb = (paren, weg = []) => open().then(d => new Promise(ok => { const t = d.transaction('c', 'readwrite'), st = t.objectStore('c'); for (const [k, v] of paren) st.put(v, k); for (const k of weg) st.delete(k); t.oncomplete = ok; t.onerror = ok })).catch(() => {})
let lijst = [], actief = null   // de eigen spellen, en welk spel nu open staat
const naamVan = x => (x.naam && x.naam[0] && x.naam[0].trim()) || 'Naamloos spel'
let bewaarKlok = 0, bewaard = Promise.resolve()
function bewaarNu() {
  clearTimeout(bewaarKlok)
  const item = lijst.find(x => x.sleutel === actief)
  if (item && item.naam !== naamVan(c)) { item.naam = naamVan(c); meldLijst() }
  bewaard = schrijfDb([['concept:' + actief, JSON.parse(JSON.stringify(c))], ['lijst', lijst.map(x => ({ ...x }))], ['actief', actief]])
  return bewaard
}
function bewaar() { clearTimeout(bewaarKlok); bewaarKlok = setTimeout(bewaarNu, 300) }
// anderen (de 🧱 Leveleditor, studio-level-ui.js) horen het als de lijst verandert
function meldLijst() {
  const k = document.getElementById('kpSpelKies')
  if (k) for (const o of k.options) { const x = lijst.find(y => y.sleutel === o.value); if (x) o.textContent = x.naam }
  try { window.dispatchEvent(new CustomEvent('kaal-spellen')) } catch (e) {}
}
async function laadAlles() {
  lijst = (await lees('lijst')) || []; actief = await lees('actief')
  if (!lijst.length) {   // de eerste keer (of nog van vóór 18 dec): het ene oude spel wordt het eerste in de lijst
    const oud = await lees('concept')
    actief = 'k1'; lijst = [{ sleutel: 'k1', naam: naamVan(oud || {}) }]
    if (oud) await schrijfDb([['concept:k1', oud], ['lijst', lijst], ['actief', actief]], ['concept'])
  }
  if (!lijst.some(x => x.sleutel === actief)) actief = lijst[0].sleutel
  return lees('concept:' + actief)
}
const vrijeSleutel = () => { for (let i = 1; ; i++) if (!lijst.some(x => x.sleutel === 'k' + i)) return 'k' + i }
// is dit spel nog helemaal leeg (geen naam, niets gebouwd, geen plaatjes)? Dan hoeft er geen nieuw bij.
const isLeeg = x => naamVan(x) === 'Naamloos spel' && !Object.keys(x.plaatjes || {}).length && !(x.decor || []).length && !(x.achtergronden || []).length
  && !(x.muziek || []).length && !x.beweging && !K.metKnoppen(x.besturing) && (x.levels || []).length <= 1 && (!x.levels[0] || x.levels[0].kaart.join('/') === leegLevel().join('/'))

let c = P.nieuwConcept(), nr = 0, doel = null   // doel: welk vakje of decor je net aantikte (daar komt het volgende stukje)
const stukken = []   // de losgeknipte stukjes van de plaat (canvassen)

// ---- plaatjes ----
const beelden = new Map()   // data-url -> Image
function beeld(url) {
  if (!url) return null
  let i = beelden.get(url)
  if (!i) { i = new Image(); i.onload = () => { if (editor) editor.zetThema(stand().achtergrond || ''); tekenKaartjes() }; i.src = url; beelden.set(url, i) }
  return i
}
const klaar = i => !!(i && i.complete && i.naturalWidth)
// een canvas naar een webp (lukt dat niet: png) en zo nodig kleiner tot het past
function naarData(canvas, max, { kwaliteit = 0.86 } = {}) {
  let k = kwaliteit, d = ''
  for (let i = 0; i < 6; i++) {
    d = canvas.toDataURL('image/webp', k)
    if (!d.startsWith('data:image/webp')) d = canvas.toDataURL('image/png')
    if (P.dataGrootte(d) <= max) return d
    k -= 0.12
  }
  const kleiner = document.createElement('canvas'); kleiner.width = Math.max(1, canvas.width >> 1); kleiner.height = Math.max(1, canvas.height >> 1)
  kleiner.getContext('2d').drawImage(canvas, 0, 0, kleiner.width, kleiner.height)
  return naarData(kleiner, max, { kwaliteit })
}
function verklein(bron, bw, bh, maxB, maxH) {
  const s = Math.min(1, maxB / bw, maxH / bh), cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(bw * s)); cv.height = Math.max(1, Math.round(bh * s))
  cv.getContext('2d').drawImage(bron, 0, 0, cv.width, cv.height); return cv
}
const leesBestand = (f, als = 'data') => new Promise((ok, nee) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => nee(r.error); als === 'data' ? r.readAsDataURL(f) : r.readAsArrayBuffer(f) })
const laadImg = url => new Promise((ok, nee) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nee; i.src = url })

// ---- het scherm ----
function stijl() {
  if (document.getElementById('kpStijl')) return
  document.head.append(el('style', { id: 'kpStijl', tekst: `
  #kpStudio h3{font-size:15px;margin:18px 0 6px}
  .kp-vakken{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
  .kp-vak{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;border:1px solid var(--border,#3b2360);border-radius:14px;background:rgba(139,63,209,.08);color:inherit;font:inherit;font-size:13px;cursor:pointer;min-width:0}
  .kp-vak.doel{outline:3px solid #c084fc;background:rgba(139,63,209,.22)}
  .kp-vak canvas{width:72px;height:72px}
  .kp-vak input,.kp-vak select{width:100%;font:inherit;font-size:12px;padding:4px;border-radius:8px;border:1px solid var(--border,#3b2360);background:#1a0a2e;color:#fff;box-sizing:border-box}
  .kp-weg{position:absolute;top:4px;right:4px;width:26px;height:26px;border:0;border-radius:50%;background:#3b2360;color:#fff;font-size:13px;cursor:pointer}
  .kp-stukken{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .kp-stuk{width:64px;height:64px;border:1px solid var(--border,#3b2360);border-radius:10px;background:repeating-conic-gradient(#2a1745 0 25%,#1f0f38 0 50%) 0 0/12px 12px;padding:2px;cursor:pointer}
  .kp-stuk canvas{width:100%;height:100%;object-fit:contain}
  .kp-lopen{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}
  .kp-lopen button,.kp-uiterlijk button{border:1px solid var(--border,#3b2360);border-radius:14px;background:rgba(139,63,209,.08);color:inherit;font:inherit;cursor:pointer}
  .kp-lopen button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;font-size:13px;min-width:0}
  .kp-lopen small{opacity:.75;font-size:11px}
  .kp-lopen [aria-pressed=true],.kp-uiterlijk [aria-pressed=true]{outline:3px solid #c084fc;background:rgba(139,63,209,.28)}
  .kp-stand{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
  .kp-stand label{display:flex;flex-direction:column;gap:4px;font-size:13px;flex:1 1 130px}
  .kp-stand select{font:inherit;font-size:14px;min-height:44px;padding:6px;border-radius:10px;border:1px solid var(--border,#3b2360);background:#1a0a2e;color:#fff}
  .kp-mini{height:66px;display:flex;align-items:center;justify-content:center;gap:3px;font-size:30px}
  .kp-actie{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px;border:1px solid var(--border,#3b2360);border-radius:12px;margin-top:6px}
  .kp-actie label{display:flex;gap:8px;align-items:center;flex:1 1 200px;min-height:44px;font-size:14px}
  .kp-actie input{width:22px;height:22px;accent-color:#8b3fd1}
  .kp-uiterlijk{display:flex;flex-wrap:wrap;gap:4px}
  .kp-uiterlijk button{width:50px;height:50px;display:flex;align-items:center;justify-content:center;padding:0}
  .kp-toestel{position:relative;width:340px;max-width:100%;height:250px;margin-top:10px;border:3px solid #3b2360;border-radius:22px;background:linear-gradient(#2a1745,#12061f);overflow:hidden}
  .kp-toestel p{margin:14px;text-align:center;font-size:12px;opacity:.75}
  .kp-lijst{display:flex;flex-direction:column;gap:8px}
  .kp-beweging{display:flex;flex-direction:column;gap:6px}
  .kp-bwrij{display:flex;align-items:center;gap:6px}
  .kp-bwrij span{width:72px;font-size:13px}
  .kp-bwrij img{width:56px;height:56px;object-fit:contain;border:1px solid var(--border,#3b2360);border-radius:10px;background:repeating-conic-gradient(#2a1745 0 25%,#1f0f38 0 50%) 0 0/12px 12px}
  .kp-rij{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px;border:1px solid var(--border,#3b2360);border-radius:12px}
  .kp-rij img{width:96px;height:54px;object-fit:cover;border-radius:8px}
  .kp-rij input,.kp-rij select{font:inherit;font-size:13px;padding:6px;border-radius:8px;border:1px solid var(--border,#3b2360);background:#1a0a2e;color:#fff}
  .kp-levels{display:flex;flex-wrap:wrap;gap:6px}
  .kp-paneel{display:flex;flex-direction:column;gap:10px;color:#e5d5f4;font-size:14px}
  .kp-paneel label{display:flex;flex-direction:column;gap:4px}
  .kp-paneel input,.kp-paneel select{font:inherit;font-size:15px;min-height:44px;padding:6px 10px;border-radius:10px;border:1px solid #6a2bab;background:#1a0a2e;color:#fff}
  .kp-paneel .kp-welk{display:flex;gap:8px;align-items:center}
  .kp-paneel .kp-welk button{min-width:44px;min-height:44px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font-size:20px}
  .kp-paneel .kp-welk span{flex:1;text-align:center;font-weight:700}
  ` }))
}

function tekenVak(cv, wat) {   // wat = { vakje } of { decor }
  const g = cv.getContext('2d'), z = cv.width; g.clearRect(0, 0, z, z)
  if (wat.vakje) {
    const v = P.VAKJES.find(x => x.id === wat.vakje), url = c.plaatjes[wat.vakje] || (wat.vakje === 'speler' && P.bewegingCompleet(c.beweging) ? c.beweging.lopen[0] : null), i = beeld(url)
    const h = v.h > 1 ? z * 0.9 : z * 0.7, b = v.h > 1 ? h / 2 : h
    if (klaar(i)) { const s = Math.min(b / i.naturalWidth, h / i.naturalHeight); g.drawImage(i, (z - i.naturalWidth * s) / 2, (z - i.naturalHeight * s) / 2, i.naturalWidth * s, i.naturalHeight * s) }
    else if (!PH.tekenPas(g, wat.vakje, (z - b) / 2, (z - h) / 2, b, h)) tekenPlekhouder(g, (z - b) / 2, (z - h) / 2, b, h, v.naam)
  } else {
    const d = c.decor.find(x => x.id === wat.decor); if (!d) return
    const i = beeld(d.plaatje), h = z * 0.85
    if (klaar(i)) { const s = Math.min(z * 0.9 / i.naturalWidth, h / i.naturalHeight); g.drawImage(i, (z - i.naturalWidth * s) / 2, (z - i.naturalHeight * s) / 2, i.naturalWidth * s, i.naturalHeight * s) }
    else tekenPlekhouder(g, z * 0.2, (z - h) / 2, z * 0.6, h, d.naam || 'Decor')
  }
}
function tekenKaartjes() { houder && houder.querySelectorAll('.kp-vak canvas').forEach(cv => tekenVak(cv, cv.parentElement.dataset.vakje ? { vakje: cv.parentElement.dataset.vakje } : { decor: cv.parentElement.dataset.decor })) }
function kiesDoel(d) { doel = d; houder.querySelectorAll('.kp-vak').forEach(k => k.classList.toggle('doel', Boolean(d && ((d.vakje && k.dataset.vakje === d.vakje) || (d.decor && k.dataset.decor === d.decor))))) }
// het volgende vakje zonder plaatje (na het vorige)
function volgendDoel() {
  const alle = [...P.VAKJES.map(v => ({ vakje: v.id })), ...c.decor.map(d => ({ decor: d.id }))]
  const leeg = x => x.vakje ? !c.plaatjes[x.vakje] : !(c.decor.find(d => d.id === x.decor) || {}).plaatje
  const i = doel ? alle.findIndex(x => x.vakje === doel.vakje && x.decor === doel.decor) : -1
  return [...alle.slice(i + 1), ...alle.slice(0, i + 1)].find(leeg) || null
}

function bouw() {
  if (!houder) return
  stijl()
  houder.innerHTML = ''
  // 0. welk eigen spel (18 dec 2026: je kunt er meer maken; ook vanuit de 🧱 Leveleditor met ➕ Nieuw spel)
  const nieuwRij = el('div', { klas: 'rij', id: 'kpSpelNieuwRij', stijl: 'margin-top:6px;display:none' }, [
    el('label', { klas: 'veld', stijl: 'flex:1 1 200px' }, ['Naam van je nieuwe spel', el('input', { type: 'text', id: 'kpSpelNaam', maxlength: '30', placeholder: 'bijvoorbeeld Kikkersprong',
      onkeydown: e => { if (e.key === 'Enter') $('kpSpelMaak').click() } })]),
    el('button', { type: 'button', klas: 'knop', id: 'kpSpelMaak', tekst: 'Maken', onclick: async () => { const n = $('kpSpelNaam').value.trim(); if (!n) { $('kpSpelNaam').focus(); return } await nieuwEigenSpel(n, { bouwen: false }) } }),
  ])
  houder.append(el('div', { klas: 'rij' }, [
    el('label', { klas: 'veld', stijl: 'flex:1 1 220px' }, ['Je spel', el('select', { id: 'kpSpelKies', onchange: e => openEigenSpel(e.target.value, { bouwen: false }) },
      lijst.map(x => el('option', { value: x.sleutel, tekst: x.naam, selected: x.sleutel === actief })))]),
    el('button', { type: 'button', klas: 'knop stil', id: 'kpSpelNieuw', tekst: '➕ Nieuw spel', onclick: () => { const dicht = nieuwRij.style.display === 'none'; nieuwRij.style.display = dicht ? '' : 'none'; if (dicht) $('kpSpelNaam').focus() } }),
  ]), nieuwRij)
  // 1. Over je spel
  const veld = (label, invoer) => el('label', { klas: 'veld' }, [label, invoer])
  const tekstVeld = (id, waarde, max, wijzig, ph = '') => el('input', { type: 'text', id, maxlength: String(max), value: waarde, placeholder: ph, oninput: e => { wijzig(e.target.value); bewaar() } })
  houder.append(el('h3', { tekst: '1. Over je spel' }),
    el('div', { klas: 'rij' }, [
      veld('Naam (Nederlands)', tekstVeld('kpNaamNl', c.naam[0], 30, v => { c.naam[0] = v; $('kpPrompt').value = P.geminiPrompt(c) }, 'bijvoorbeeld Kikkersprong')),
      veld('Naam (Engels)', tekstVeld('kpNaamEn', c.naam[1], 30, v => { c.naam[1] = v }, 'bijvoorbeeld Frog Jump')),
      el('label', { klas: 'veld smal' }, ['Icoon', tekstVeld('kpIcoon', c.icoon, 8, v => { c.icoon = v })]),
    ]),
    el('div', { klas: 'rij' }, [
      veld('Uitleg in de Store (Nederlands)', tekstVeld('kpUitlegNl', c.uitleg[0], 300, v => { c.uitleg[0] = v })),
      veld('Uitleg in de Store (Engels)', tekstVeld('kpUitlegEn', c.uitleg[1], 300, v => { c.uitleg[1] = v })),
    ]),
    veld('Spelregels', el('textarea', { id: 'kpRegels', rows: '3', maxlength: '2000', stijl: 'font:inherit;font-size:13px;padding:8px;border-radius:10px;background:#1a0a2e;color:#fff;border:1px solid var(--border)', oninput: e => { c.regels = e.target.value; bewaar() } })),
  )
  $('kpRegels').value = c.regels || regelsNu()

  // 2. Vakjes en decor
  houder.append(el('h3', { tekst: '2. Vakjes en decor' }),
    el('p', { klas: 'uitleg', tekst: 'Alles begint met een blauwdruk-plaatje: je kunt meteen bouwen en spelen. Tik een vakje aan en daarna een stukje uit je plaat: dat wordt het plaatje. Decor (wolken, bomen, gras) loop je niet tegenaan; kies of het achter of vóór de speler staat.' }))
  const vakken = el('div', { klas: 'kp-vakken', id: 'kpVakjes' })
  for (const v of P.VAKJES) {
    const k = el('div', { klas: 'kp-vak', 'data-vakje': v.id, role: 'button', tabindex: '0', 'aria-label': v.naam, onclick: () => kiesDoel({ vakje: v.id }) },
      [el('canvas', { width: '144', height: '144' }), el('span', { tekst: v.icoon + ' ' + v.naam })])
    if (c.plaatjes[v.id]) k.append(el('button', { type: 'button', klas: 'kp-weg', 'aria-label': 'Plaatje weg: ' + v.naam, tekst: '✕', onclick: e => { e.stopPropagation(); delete c.plaatjes[v.id]; bewaar(); bouw() } }))
    vakken.append(k)
  }
  for (const d of c.decor) {
    vakken.append(el('div', { klas: 'kp-vak', 'data-decor': d.id, role: 'button', tabindex: '0', 'aria-label': 'Decor ' + d.naam, onclick: e => { if (!e.target.closest('input,select,button')) kiesDoel({ decor: d.id }) } }, [
      el('canvas', { width: '144', height: '144' }),
      el('input', { type: 'text', klas: 'kp-decornaam', maxlength: String(P.MAX_TEKST), value: d.naam, 'aria-label': 'Naam van het decor', oninput: e => { d.naam = e.target.value; bewaar(); $('kpPrompt').value = P.geminiPrompt(c) } }),
      el('select', { klas: 'kp-decorplek', 'aria-label': 'Achter of vóór de speler', onchange: e => { d.voor = e.target.value === 'voor'; bewaar() } },
        [el('option', { value: 'achter', tekst: 'Achter de speler', selected: !d.voor }), el('option', { value: 'voor', tekst: 'Vóór de speler', selected: d.voor })]),
      el('select', { klas: 'kp-decormaat', 'aria-label': 'Hoe hoog', onchange: e => { d.maat = +e.target.value; bewaar(); $('kpPrompt').value = P.geminiPrompt(c) } },
        [1, 2, 3, 4].map(n => el('option', { value: String(n), tekst: n + ' ' + (n === 1 ? 'tegel' : 'tegels') + ' hoog', selected: d.maat === n }))),
      el('button', { type: 'button', klas: 'kp-weg', 'aria-label': 'Decor weg: ' + d.naam, tekst: '✕', onclick: e => { e.stopPropagation(); weg(d.id) } }),
    ]))
  }
  houder.append(vakken, el('div', { klas: 'rij', stijl: 'margin-top:8px' }, [
    el('button', { type: 'button', klas: 'knop stil', id: 'kpDecorNieuw', tekst: '🌳 + Decor', disabled: c.decor.length >= P.MAX_DECOR_SOORTEN, onclick: () => {
      const id = P.vrijId(c.decor, 'd'); if (!id) return
      c.decor.push({ id, naam: 'Decor ' + id.slice(1), voor: false, maat: 1 }); bewaar(); bouw(); kiesDoel({ decor: id })
    } }),
  ]))
  function weg(id) {
    c.decor = c.decor.filter(d => d.id !== id)
    for (const l of c.levels) if (l.decor) l.decor = l.decor.filter(x => x.d !== id)
    bewaar(); bouw()
  }
  houder.append(el('details', { stijl: 'margin-top:10px' }, [
    el('summary', { tekst: '🪄 Prompt voor Gemini (één plaat met alle stickers)', stijl: 'font-size:13px;cursor:pointer' }),
    el('textarea', { id: 'kpPrompt', rows: '7', readonly: true, stijl: 'width:100%;box-sizing:border-box;font:inherit;font-size:12px;margin-top:6px;padding:8px;border-radius:10px;background:#1a0a2e;color:#fff;border:1px solid var(--border)' }),
    el('button', { type: 'button', klas: 'knop stil', tekst: '📋 Kopiëren', onclick: () => { try { navigator.clipboard.writeText($('kpPrompt').value) } catch (e) {} } }),
  ]))
  $('kpPrompt').value = P.geminiPrompt(c)
  houder.append(el('label', { klas: 'veld', stijl: 'margin-top:10px' }, ['Plaat met stickers (PNG, JPG of WebP): de Studio knipt hem los',
    el('input', { type: 'file', id: 'kpPlaat', accept: 'image/png,image/jpeg,image/webp', onchange: e => knipPlaat(e.target.files[0]) })]),
    el('div', { klas: 'kp-stukken', id: 'kpStukken' }))
  toonStukken()
  bouwBeweging()

  bouwSoort()
  bouwBesturing()

  // 3. Achtergronden en muziek
  houder.append(el('h3', { tekst: '3. Achtergronden en muziek' }),
    el('p', { klas: 'uitleg', tekst: 'Per level kies je straks (bij ⚙️ Level in de builder) een achtergrond en muziek. Zonder eigen achtergrond zie je de blauwdruk, waarin elke tegel precies in een vakje past. Een eigen achtergrond schuift langzamer mee, dat geeft diepte. Muziek: een mp3 van hoogstens 2 MB; vul in waar hij vandaan komt.' }))
  const ag = el('div', { klas: 'kp-lijst', id: 'kpAchtergronden' })
  for (const a of c.achtergronden) ag.append(el('div', { klas: 'kp-rij', 'data-achtergrond': a.id }, [
    el('img', { src: a.plaatje, alt: '' }),
    el('input', { type: 'text', maxlength: String(P.MAX_TEKST), value: a.naam, 'aria-label': 'Naam van de achtergrond', oninput: e => { a.naam = e.target.value; bewaar() } }),
    el('button', { type: 'button', klas: 'knop stil', tekst: '✕', 'aria-label': 'Achtergrond weg', onclick: () => { c.achtergronden = c.achtergronden.filter(x => x !== a); for (const l of c.levels) if (l.achtergrond === a.id) delete l.achtergrond; bewaar(); bouw() } }),
  ]))
  houder.append(ag, el('label', { klas: 'veld', stijl: 'margin-top:6px' }, ['🖼️ Achtergrond toevoegen', el('input', { type: 'file', id: 'kpAchtergrondBestand', accept: 'image/png,image/jpeg,image/webp', disabled: c.achtergronden.length >= P.MAX_ACHTERGRONDEN, onchange: e => nieuweAchtergrond(e.target.files[0]) })]))
  const mz = el('div', { klas: 'kp-lijst', id: 'kpMuziek', stijl: 'margin-top:10px' })
  for (const m of c.muziek) mz.append(el('div', { klas: 'kp-rij', 'data-muziek': m.id }, [
    el('audio', { src: m.mp3, controls: true, preload: 'none', stijl: 'height:36px;max-width:220px' }),
    el('input', { type: 'text', maxlength: String(P.MAX_TEKST), value: m.naam, 'aria-label': 'Naam van de muziek', oninput: e => { m.naam = e.target.value; bewaar() } }),
    el('input', { type: 'text', klas: 'kp-bron', maxlength: String(P.MAX_BRON), value: m.bron || '', placeholder: 'Bron (waar komt het vandaan?)', 'aria-label': 'Bron', oninput: e => { m.bron = e.target.value; bewaar() } }),
    el('select', { klas: 'kp-licentie', 'aria-label': 'Licentie', onchange: e => { m.licentie = e.target.value; bewaar() } },
      [el('option', { value: '', tekst: 'Licentie…' }), ...Object.entries(LICENTIES).map(([k, l]) => el('option', { value: k, tekst: l.naam, selected: m.licentie === k }))]),
    el('button', { type: 'button', klas: 'knop stil', tekst: '✕', 'aria-label': 'Muziek weg', onclick: () => { c.muziek = c.muziek.filter(x => x !== m); for (const l of c.levels) if (l.muziek === m.id) delete l.muziek; bewaar(); bouw() } }),
  ]))
  houder.append(mz, el('label', { klas: 'veld', stijl: 'margin-top:6px' }, ['🎵 Muziek toevoegen (mp3)', el('input', { type: 'file', id: 'kpMuziekBestand', accept: 'audio/mpeg,.mp3', disabled: c.muziek.length >= P.MAX_MUZIEK, onchange: e => nieuweMuziek(e.target.files[0]) })]))

  // 4. Levels
  houder.append(el('h3', { tekst: '4. Levels' }), el('div', { klas: 'kp-levels', id: 'kpLevels' }),
    el('div', { klas: 'rij', stijl: 'margin-top:8px' }, [
      el('button', { type: 'button', klas: 'knop', id: 'kpBouw', tekst: '🧱 Bouwen (volledig scherm)', onclick: () => openBouwer() }),
      el('button', { type: 'button', klas: 'knop stil', id: 'kpLevelNieuw', tekst: '➕ Nieuw level', onclick: () => { c.levels.splice(nr + 1, 0, nieuwLevel()); nr++; bewaar(); toonLevels() } }),
      el('button', { type: 'button', klas: 'knop stil', id: 'kpLevelWeg', tekst: '🗑 Weg', onclick: () => { if (c.levels.length <= 1) return; c.levels.splice(nr, 1); nr = Math.max(0, nr - 1); bewaar(); toonLevels() } }),
    ]))
  toonLevels()

  // 5. Klaar
  houder.append(el('h3', { tekst: '5. Klaar' }),
    el('p', { klas: 'uitleg', tekst: 'Maak er één bestand van en geef het aan Claude: dan staat je spel in de app (Store, Home), met je levels, plaatjes, decor, achtergronden en muziek. Vakjes zonder plaatje blijven blauwdruk-plaatjes; die kun je later invullen en opnieuw een pakket maken.' }),
    el('div', { klas: 'rij' }, [
      el('button', { type: 'button', klas: 'knop', id: 'kpMaak', tekst: '📦 Platformpakket maken', onclick: () => maakBestand() }),
      el('button', { type: 'button', klas: 'knop stil', id: 'kpOpnieuw', tekst: '🗑 Opnieuw beginnen', onclick: e => {
        if (e.target.dataset.zeker !== '1') { e.target.dataset.zeker = '1'; e.target.textContent = '🗑 Zeker weten? Tik nog een keer'; return }
        c = P.nieuwConcept(); c.levels.push(nieuwLevel()); nr = 0; stukken.length = 0; bewaar(); bouw()
      } }),
    ]),
    el('div', { klas: 'melding', id: 'kpMelding', 'aria-live': 'polite' }))
  tekenKaartjes()
  kiesDoel(doel || volgendDoel())
}
const nieuwLevel = () => ({ naam: ['Level ' + (c.levels.length + 1), 'Level ' + (c.levels.length + 1)], kaart: leegLevel(), decor: [] })
const stand = () => c.levels[nr]
function toonLevels() {
  const l = $('kpLevels'); if (!l) return
  l.innerHTML = ''
  c.levels.forEach((lv, i) => l.append(el('button', { type: 'button', klas: 'knop stil kp-level' + (i === nr ? ' gekozen' : ''), 'aria-pressed': String(i === nr), stijl: i === nr ? 'outline:2px solid #c084fc' : '',
    tekst: (i + 1) + '. ' + (lv.naam[0] || '…') + (lv.achtergrond ? ' 🖼️' : '') + (lv.muziek ? ' 🎵' : '') + (lv.decor && lv.decor.length ? ' 🌳' : ''), onclick: () => { nr = i; toonLevels() } })))
  $('kpLevelNieuw').disabled = c.levels.length >= 30
  $('kpLevelWeg').disabled = c.levels.length <= 1
}

// ---- 🎯 de soort spel (22 dec 2026) ----
const isLeegLevel = l => !!l && l.kaart.join('/') === leegLevel().join('/')
function bouwSoort() {
  houder.append(el('h3', { tekst: '🎯 Soort spel' }), el('div', { id: 'kpSoort' }))
  tekenSoort()
}
function naKeuze() { bewaar(); tekenSoort(); tekenBesturing(); if (!c.regels) $('kpRegels').value = regelsNu() }
function kiesSoort(id) {
  c.stijl = G.stijlVan(id); c.besturing = G.besturingVan(id)
  // een nog leeg level wordt het voorbeeldlevel; wat je al bouwde blijft staan
  // 31 dec 2026: een naam, achtergrond, muziek of decor dat je al koos, blijft ook in een nog leeg level
  if (isLeegLevel(stand())) {
    const oud = stand(), nieuw = G.levelVan(id), eigen = Array.isArray(oud.naam) && oud.naam[0] && !/^(Level \d+|Voorbeeld .*)$/.test(oud.naam[0])
    c.levels[nr] = { ...oud, ...nieuw, ...(eigen ? { naam: oud.naam } : {}), decor: oud.decor && oud.decor.length ? oud.decor : nieuw.decor }
    toonLevels()
  }
  naKeuze()
}
function tekenSoort() {
  const vak = $('kpSoort'), s = c.stijl
  const kies = (id, label, lijst, waarde, zet) => el('label', {}, [label, el('select', { id, onchange: e => { zet(lijst[e.target.selectedIndex][0]); naKeuze() } }, lijst.map(x => el('option', { tekst: x[1], selected: x[0] === waarde })))])
  vak.innerHTML = ''
  vak.append(el('p', { klas: 'uitleg', tekst: 'Kies wat voor spel het wordt. Dat zet de knoppen, de snelheid en het doel klaar. Je kunt daarna alles nog los veranderen; de levels die je al bouwde blijven staan.' }),
    el('div', { klas: 'kp-lopen', id: 'kpSoorten' }, G.SOORTEN.map(x => el('button', { type: 'button', 'data-soort': x.id, 'aria-pressed': String(s.soort === x.id && K.metKnoppen(c.besturing)), onclick: () => kiesSoort(x.id) },
      [el('span', { stijl: 'font-size:28px', tekst: x.icoon }), el('span', { tekst: x.naam }), el('small', { tekst: x.uitleg })]))),
    el('div', { klas: 'kp-stand' }, [
      kies('kpSnel', 'Snelheid', G.SNEL, s.snel, v => { s.snel = v }),
      kies('kpHoog', 'Springen', G.HOOG, s.hoog, v => { s.hoog = v }),
      kies('kpDubbel', 'Dubbele sprong', [[true, 'Ja'], [false, 'Nee']], s.dubbel, v => { s.dubbel = v }),
      kies('kpAuto', 'Vanzelf lopen', [[false, 'Nee'], [true, 'Ja']], s.auto, v => { s.auto = v; if (!v && c.besturing.lopen === 'geen') c.besturing.lopen = 'rond' }),
      kies('kpDoel', 'Wanneer mag je door de deur?', G.DOELEN, s.doel, v => { s.doel = v }),
    ]),
    el('button', { type: 'button', klas: 'knop stil', id: 'kpVoorbeeld', stijl: 'margin-top:10px', tekst: '➕ Voorbeeldlevel van deze soort', disabled: c.levels.length >= 30, onclick: () => { c.levels.splice(nr + 1, 0, G.levelVan(c.stijl.soort)); nr++; bewaar(); toonLevels(); tekenSoort() } }))
}

// ---- 🎮 de besturing (22 dec 2026): vegen, of knoppen op het scherm ----
function bouwBesturing() {
  const vak = el('div', { id: 'kpBesturing' })
  houder.append(el('h3', { tekst: '🎮 Besturing' }), vak)
  tekenBesturing(vak)
}
const MINI = { rond: ['rond-links', 'rond-rechts'], balk: ['balk-links', 'balk-rechts'], kruis: ['kruis-links', 'kruis-op', 'kruis-neer', 'kruis-rechts'], wijd: ['wijd-links', 'wijd-op', 'wijd-neer', 'wijd-rechts'], ladder: ['rond-links', 'rond-rechts', 'ladder-op', 'ladder-neer'], stok: ['stok'] }
function tekenBesturing(vak = $('kpBesturing')) {
  const b = c.besturing
  // na elke keuze: bewaren, opnieuw tekenen en de spelregels bijwerken (als je ze niet zelf schreef)
  const zet = naKeuze
  const plaat = (beeld, m) => K.kleed(el('span', { 'aria-hidden': 'true' }), beeld, m, m)
  vak.innerHTML = ''
  vak.append(el('p', { klas: 'uitleg', tekst: 'Hoe loop je? Kies vegen, of knoppen op het scherm. Bij knoppen kies je ook welke acties er rechts zitten.' }),
    el('div', { klas: 'kp-lopen', id: 'kpLopen' }, K.LOPEN.map(l => el('button', { type: 'button', 'data-lopen': l.id, 'aria-pressed': String(b.lopen === l.id), onclick: () => {
      b.lopen = l.id
      if (l.id === 'geen') c.stijl.auto = true
      if (!K.metKnoppen(b)) b.knoppen = []; else if (!b.knoppen.length) b.knoppen = [{ actie: 'spring', beeld: 'schoen' }]
      zet()
    } }, [el('span', { klas: 'kp-mini' }, MINI[l.id] ? MINI[l.id].map(n => plaat(n, l.id === 'stok' ? 62 : MINI[l.id].length > 2 ? 28 : 46)) : [l.id === 'geen' ? '🏃' : '👆']), el('span', { tekst: l.naam }), el('small', { tekst: l.uitleg })]))))
  if (!K.metKnoppen(b)) return
  vak.append(el('p', { klas: 'uitleg', stijl: 'margin-top:12px', tekst: 'Knoppen rechts (hoogstens ' + K.MAX_KNOPPEN + '). Zet een actie aan en kies hoe de knop eruitziet.' }))
  for (const s of K.KNOPPEN) {
    const k = b.knoppen.find(x => x.actie === s.id), bezet = b.knoppen.filter(x => x !== k).map(x => x.beeld)
    vak.append(el('div', { klas: 'kp-actie', 'data-actie': s.id }, [
      el('label', {}, [el('input', { type: 'checkbox', checked: !!k, disabled: s.id === 'spring' || (!k && b.knoppen.length >= K.MAX_KNOPPEN), onchange: e => {
        if (e.target.checked) b.knoppen.push({ actie: s.id, beeld: s.beelden.find(x => !bezet.includes(x)) }); else b.knoppen = b.knoppen.filter(x => x !== k)
        zet()
      } }), el('span', {}, [el('b', { tekst: s.naam }), ' · ' + s.uitleg])]),
      k && el('div', { klas: 'kp-uiterlijk' }, s.beelden.map(x => el('button', { type: 'button', 'data-beeld': x, 'aria-label': 'Uiterlijk ' + x, 'aria-pressed': String(k.beeld === x), disabled: bezet.includes(x), stijl: bezet.includes(x) ? 'opacity:.3' : '', onclick: () => { k.beeld = x; zet() } }, [plaat(x, 42)]))),
    ]))
  }
  const toestel = el('div', { klas: 'kp-toestel', id: 'kpToestel' }, [el('p', { tekst: 'Zo staat het op een telefoon. Probeer het echt met ▶ Uitproberen in de builder.' })])
  // het voorbeeld is 360 breed getekend en krimpt mee op een smalle telefoon
  const binnen = el('div', { stijl: 'position:absolute;left:0;bottom:0;width:360px;height:190px;transform-origin:0 100%' })
  toestel.append(binnen); vak.append(toestel); K.maakKnoppen(binnen, b)
  const pas = () => { if (toestel.clientWidth) binnen.style.transform = 'scale(' + Math.min(1, toestel.clientWidth / 360) + ')' }
  new ResizeObserver(pas).observe(toestel); pas()
}

// ---- 🏃 de bewegende speler: één vel met 4 rijen van 4 plaatjes (lopen, rennen, springen, ladder) ----
function bouwBeweging() {
  const heeft = P.bewegingCompleet(c.beweging)
  const vak = el('div', { klas: 'kp-beweging', id: 'kpBeweging' })
  houder.append(el('h3', { tekst: '🏃 Bewegende speler (mag ook later)' }),
    el('p', { klas: 'uitleg', tekst: heeft
      ? 'Je speler beweegt met jouw plaatjes: lopen, rennen (met de superster), springen en de ladder op. Stil staan = het plaatje van het vakje Speler (of het eerste loopplaatje).'
      : 'Nu beweegt de blauwdruk-robot. Wil je dat jouw speler loopt, rent, springt en klimt? Maak één vel met 16 plaatjes: 4 rijen van 4 (lopen, rennen, springen, ladder op), van links naar rechts. De Studio knipt het los.' }), vak)
  if (heeft) {
    for (const r of P.BEWEGING) vak.append(el('div', { klas: 'kp-bwrij', 'data-rij': r.id }, [el('span', { tekst: r.naam }), ...c.beweging[r.id].map((d, i) => el('img', { src: d, alt: r.naam + ' ' + (i + 1) }))]))
    vak.append(el('button', { type: 'button', klas: 'knop stil', id: 'kpBewegingWeg', tekst: '✕ Weghalen (weer de robot)', onclick: () => { c.beweging = null; bewaar(); bouw() } }))
  }
  houder.append(el('details', { stijl: 'margin-top:8px' }, [
    el('summary', { tekst: '🪄 Prompt voor Gemini (het vel met de bewegende speler)', stijl: 'font-size:13px;cursor:pointer' }),
    el('textarea', { id: 'kpBewegingPrompt', rows: '7', readonly: true, stijl: 'width:100%;box-sizing:border-box;font:inherit;font-size:12px;margin-top:6px;padding:8px;border-radius:10px;background:#1a0a2e;color:#fff;border:1px solid var(--border)' }),
    el('button', { type: 'button', klas: 'knop stil', tekst: '📋 Kopiëren', onclick: () => { try { navigator.clipboard.writeText($('kpBewegingPrompt').value) } catch (e) {} } }),
  ]), el('label', { klas: 'veld', stijl: 'margin-top:8px' }, [(heeft ? 'Ander vel inladen' : 'Vel met 16 plaatjes inladen') + ' (PNG, JPG of WebP)',
    el('input', { type: 'file', id: 'kpBewegingVel', accept: 'image/png,image/jpeg,image/webp', onchange: e => knipBeweging(e.target.files[0]) })]))
  $('kpBewegingPrompt').value = P.bewegingPrompt(c)
}
async function knipBeweging(f) {
  if (!f) return
  const m = $('kpMelding')
  try {
    const img = await laadImg(await leesBestand(f))
    const cv = verklein(img, img.naturalWidth, img.naturalHeight, 2000, 2000), g = cv.getContext('2d', { willReadFrequently: true })
    const data = g.getImageData(0, 0, cv.width, cv.height).data
    let { stickers } = vindStickers(data, cv.width, cv.height)
    if (stickers.length < 16) { m.className = 'melding fout'; m.textContent = 'Ik vond ' + stickers.length + ' plaatjes in plaats van 16. Staan ze los van elkaar op een effen achtergrond, in 4 rijen van 4?'; return }
    // meer dan 16 (een tekstje, een streepje)? Dan de 16 grootste, weer op leesvolgorde
    if (stickers.length > 16) { const groot = new Set(stickers.slice().sort((a, b) => b.n - a.n).slice(0, 16)); stickers = stickers.filter(x => groot.has(x)) }
    const los = stickers.map(st => { const u = maakUitsnede(data, cv.width, cv.height, st); const k = document.createElement('canvas'); k.width = u.w; k.height = u.h; k.getContext('2d').putImageData(new ImageData(u.rgba, u.w, u.h), 0, 0); return k })
    // alle plaatjes even groot (zelfde schaal), het figuur onderaan in het midden: dan staat hij in het spel stil op zijn plek
    const mb = Math.max(...los.map(k => k.width)), mh = Math.max(...los.map(k => k.height)), sc = Math.min(1, 220 / mh)
    const B = Math.max(1, Math.round(mb * sc)), H = Math.max(1, Math.round(mh * sc))
    const urls = los.map(k => {
      const z = document.createElement('canvas'); z.width = B; z.height = H
      const w = Math.round(k.width * sc), h = Math.round(k.height * sc)
      z.getContext('2d').drawImage(k, Math.round((B - w) / 2), H - h, w, h)
      return naarData(z, P.MAX_FRAME)
    })
    c.beweging = Object.fromEntries(P.BEWEGING_IDS.map((r, i) => [r, urls.slice(i * 4, i * 4 + 4)]))
    bewaar(); bouw()
    const m2 = $('kpMelding'); m2.className = 'melding goed'; m2.textContent = 'Je bewegende speler staat klaar: 16 plaatjes. Probeer het uit met ▶ Uitproberen in de bouwer.'
  } catch (e) { m.className = 'melding fout'; m.textContent = 'Dit plaatje kon niet gelezen worden.' }
}

// ---- de plaat knippen ----
async function knipPlaat(f) {
  if (!f) return
  const m = $('kpMelding')
  try {
    const img = await laadImg(await leesBestand(f))
    const cv = verklein(img, img.naturalWidth, img.naturalHeight, 2000, 2000), g = cv.getContext('2d', { willReadFrequently: true })
    const data = g.getImageData(0, 0, cv.width, cv.height).data
    const { stickers } = vindStickers(data, cv.width, cv.height)
    stukken.length = 0
    for (const s of stickers) {
      const u = maakUitsnede(data, cv.width, cv.height, s)
      const st = document.createElement('canvas'); st.width = u.w; st.height = u.h
      st.getContext('2d').putImageData(new ImageData(u.rgba, u.w, u.h), 0, 0)
      stukken.push(st)
    }
    toonStukken()
    m.className = 'melding ' + (stukken.length ? 'goed' : 'fout')
    m.textContent = stukken.length ? stukken.length + ' stukjes gevonden. Tik een vakje aan en daarna een stukje.' : 'Geen stukjes gevonden. Staan de stickers op een effen achtergrond met ruimte ertussen?'
  } catch (e) { m.className = 'melding fout'; m.textContent = 'Dit plaatje kon niet gelezen worden.' }
}
function toonStukken() {
  const w = $('kpStukken'); if (!w) return
  w.innerHTML = ''
  stukken.forEach((st, i) => {
    const k = el('button', { type: 'button', klas: 'kp-stuk', 'data-stuk': String(i), 'aria-label': 'Stukje ' + (i + 1), onclick: () => gebruikStuk(i) })
    const kl = document.createElement('canvas'), s = Math.min(1, 128 / Math.max(st.width, st.height)); kl.width = Math.max(1, Math.round(st.width * s)); kl.height = Math.max(1, Math.round(st.height * s))
    kl.getContext('2d').drawImage(st, 0, 0, kl.width, kl.height); k.append(kl); w.append(k)
  })
}
function gebruikStuk(i) {
  const st = stukken[i]; if (!st || !doel) return
  const d = naarData(verklein(st, st.width, st.height, 256, 256), P.MAX_PLAATJE)
  if (doel.vakje) c.plaatjes[doel.vakje] = d
  else { const x = c.decor.find(y => y.id === doel.decor); if (x) x.plaatje = d }
  bewaar()
  const volgend = volgendDoel()
  bouw(); kiesDoel(volgend || doel)
}
async function nieuweAchtergrond(f) {
  if (!f || c.achtergronden.length >= P.MAX_ACHTERGRONDEN) return
  try {
    const img = await laadImg(await leesBestand(f))
    const id = P.vrijId(c.achtergronden, 'a')
    c.achtergronden.push({ id, naam: (f.name || 'Achtergrond').replace(/\.[a-z0-9]+$/i, '').replace(/[<>"`\\]/g, '').slice(0, P.MAX_TEKST) || 'Achtergrond', plaatje: naarData(verklein(img, img.naturalWidth, img.naturalHeight, 1920, 720), P.MAX_ACHTERGROND, { kwaliteit: 0.8 }) })
    bewaar(); bouw()
  } catch (e) { const m = $('kpMelding'); m.className = 'melding fout'; m.textContent = 'Dit plaatje kon niet gelezen worden.' }
}
async function nieuweMuziek(f) {
  if (!f || c.muziek.length >= P.MAX_MUZIEK) return
  const m = $('kpMelding')
  if (f.size > P.MAX_MP3) { m.className = 'melding fout'; m.textContent = 'Deze mp3 is te groot (hoogstens 2 MB). Maak hem korter of kleiner.'; return }
  let d = await leesBestand(f)
  d = d.replace(/^data:[^;]*;/, 'data:audio/mpeg;')
  c.muziek.push({ id: P.vrijId(c.muziek, 'm'), naam: (f.name || 'Muziek').replace(/\.[a-z0-9]+$/i, '').replace(/[<>"`\\]/g, '').slice(0, P.MAX_TEKST) || 'Muziek', mp3: d, bron: '', licentie: '' })
  bewaar(); bouw()
}

// ---- 🧱 Bouwen: over het hele scherm, met het decor en ⚙️ Level (achtergrond, muziek) ----
let vol = null, editor = null, paneelEl = null
function tekenTegel(ctx, ch, x, y, p) {
  const v = TEKEN_VAKJE[ch], i = v && beeld(c.plaatjes[v])
  if (!v) return false
  if (ch === 'S' && !c.plaatjes.speler && P.bewegingCompleet(c.beweging)) {   // de bewegende speler: het eerste loopplaatje
    const f = beeld(c.beweging.lopen[0]); if (!klaar(f)) return false
    const hh = p * 0.99, bb = hh * f.naturalWidth / f.naturalHeight
    ctx.drawImage(f, x + (p - bb) / 2, y + p - hh, bb, hh); return true
  }
  if (!klaar(i)) return !c.plaatjes[v] && tekenPlek(ctx, ch, v, x, y, p)
  if (ch === 'D' || ch === 'C') ctx.drawImage(i, x, y - p, p, p * 2)
  else ctx.drawImage(i, x, y, p, p)
  return true
}
// een vakje zonder eigen plaatje: de blauwdruk-plekhouder, zo groot als in het spel (sjabloon-platform-ui.js)
function tekenPlek(ctx, ch, v, x, y, p) {
  let ok
  if (ch === 'D' || ch === 'C') ok = PH.teken(ctx, v, x, y - p, p, p * 2)
  else if (ch === 'S') ok = PH.teken(ctx, v, x + p * 0.16, y + p * 0.14, p * 0.68, p * 0.86)
  else if (ch === 'x') ok = PH.teken(ctx, v, x + p * 0.08, y + p * 0.34, p * 0.84, p * 0.66)
  else if (ch === 'o') ok = PH.teken(ctx, v, x + p * 0.1, y + p * 0.1, p * 0.8, p * 0.8)
  else if (ch === 'p' || ch === 'h') ok = PH.teken(ctx, v, x + p * 0.05, y + p * 0.05, p * 0.9, p * 0.9)
  else ok = PH.teken(ctx, v, x, y, p, p)
  if (ok && (ch === 'm' || ch === 'M')) {   // welke kant hij op gaat
    ctx.fillStyle = '#e0f2fe'; ctx.font = '700 ' + Math.round(p * 0.3) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(ch === 'm' ? '↔' : '↕', x + p / 2, y + p * 0.72)
  }
  return ok
}
function tekenStuk(ctx, id, x, y, p) {
  const d = c.decor.find(z => z.id === id); if (!d) return
  const h = d.maat * p, i = beeld(d.plaatje)
  if (klaar(i)) { const b = h * i.naturalWidth / i.naturalHeight; ctx.drawImage(i, x + p / 2 - b / 2, y + p - h, b, h) }
  else tekenPlekhouder(ctx, x, y + p - h, p, h, d.naam)
}
function tekenAchtergrond(ctx, b, h, schuif, id, tegel) {
  if (!id) { BD.tekenBlauwdruk(ctx, 0, 0, tegel, [0, 0, b, h]); return }   // geen eigen achtergrond: Marcels blauwdruk, één vakje = één tegel
  const a = c.achtergronden.find(x => x.id === id), i = a && beeld(a.plaatje)
  if (!klaar(i)) return
  const s = h / i.naturalHeight, bb = i.naturalWidth * s
  for (let x = 0; x < b; x += bb) ctx.drawImage(i, x, 0, bb + 1, h)
}
const decorSoorten = () => c.decor.map(d => ({ id: d.id, naam: d.naam || 'Decor', voor: d.voor, maat: d.maat }))
function openBouwer() {
  if (vol) return
  const lv = stand()
  vol = el('div', { klas: 'kp-vol', stijl: 'position:fixed;inset:0;z-index:10000;display:flex;background:#12061f;padding:calc(8px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left))' })
  document.body.append(vol)
  editor = maakLevelEditor(vol, {
    kaart: lv.kaart, palet: [...PALET, ...PALET_EXTRA], T, tekenTegel, thema: lv.achtergrond || '', achtergrond: tekenAchtergrond,
    kanGehaald: (kaart, stop) => uitTeSpelenLos(leesLevel(kaart), { max: 4e5, stop, ...G.wereldOpties(c.stijl, c.besturing).zoek }), opSpelen: kaart => proef(kaart),
    opVerander: kaart => { stand().kaart = kaart; bewaar() },
    levelPaneel: plek => { paneelEl = plek; vulPaneel() },
    opKlaar: () => sluitBouwer(),
    decor: { soorten: decorSoorten(), tekenStuk, lijst: lv.decor || [], opVerander: lijst => { stand().decor = lijst; bewaar() } },
  })
  houder.kpEditor = editor   // voor de browsertest
}
function sluitBouwer() {
  if (!vol) return
  editor.vernietig(); editor = null; vol.remove(); vol = null; paneelEl = null; houder.kpEditor = null
  toonLevels()
}
function wisselLevel(n) {
  nr = Math.max(0, Math.min(c.levels.length - 1, n)); const lv = stand()
  if (editor) { editor.zet(lv.kaart, { decor: lv.decor || [] }); editor.zetThema(lv.achtergrond || '') }
  vulPaneel(); toonLevels(); bewaar()
}
function vulPaneel() {
  if (!paneelEl) return
  const lv = stand()
  paneelEl.innerHTML = ''
  const kies = (id, label, lijst, waarde, zet, leeg = '— geen —') => el('label', {}, [label, el('select', { id, onchange: e => zet(e.target.value || undefined) },
    [el('option', { value: '', tekst: leeg }), ...lijst.map(x => el('option', { value: x.id, tekst: x.naam, selected: x.id === waarde }))])])
  paneelEl.append(el('div', { klas: 'kp-paneel' }, [
    el('div', { klas: 'kp-welk' }, [
      el('button', { type: 'button', id: 'kpVolVorige', 'aria-label': 'Vorig level', tekst: '‹', disabled: nr === 0, onclick: () => wisselLevel(nr - 1) }),
      el('span', { id: 'kpVolWelk', tekst: 'Level ' + (nr + 1) + ' van ' + c.levels.length }),
      el('button', { type: 'button', id: 'kpVolVolgende', 'aria-label': 'Volgend level', tekst: '›', disabled: nr >= c.levels.length - 1, onclick: () => wisselLevel(nr + 1) }),
    ]),
    el('label', {}, ['Naam (Nederlands)', el('input', { type: 'text', id: 'kpVolNl', maxlength: '30', value: lv.naam[0], oninput: e => { lv.naam[0] = e.target.value; bewaar() } })]),
    el('label', {}, ['Naam (Engels)', el('input', { type: 'text', id: 'kpVolEn', maxlength: '30', value: lv.naam[1], oninput: e => { lv.naam[1] = e.target.value; bewaar() } })]),
    kies('kpVolAchtergrond', '🖼️ Achtergrond', c.achtergronden, lv.achtergrond, v => { if (v) lv.achtergrond = v; else delete lv.achtergrond; bewaar(); if (editor) editor.zetThema(v || '') }, 'Blauwdruk (elk vakje = één tegel)'),
    kies('kpVolMuziek', '🎵 Muziek', c.muziek, lv.muziek, v => { if (v) lv.muziek = v; else delete lv.muziek; bewaar() }),
  ]))
}
// ▶ Uitproberen: het sjabloonspel met al je plaatjes, decor, achtergrond en muziek
const beeldVoorProef = () => ({ plaatjes: { ...c.plaatjes }, beweging: P.bewegingCompleet(c.beweging) ? c.beweging : null, decor: c.decor.map(d => ({ id: d.id, naam: d.naam, voor: d.voor, maat: d.maat, bron: d.plaatje || null })) })
async function proef(kaart) {
  const lv = stand(), m = await import('./sjabloon-platform-ui.js?v=1')
  const a = c.achtergronden.find(x => x.id === lv.achtergrond), mz = c.muziek.find(x => x.id === lv.muziek)
  return m.speelLevelProef(document.body, { naam: lv.naam, kaart, decor: (editor && editor.decor()) || lv.decor || [], achtergrond: a ? a.plaatje : null, muziek: mz ? mz.mp3 : null }, { beeld: beeldVoorProef(), besturing: K.metKnoppen(c.besturing) ? JSON.parse(JSON.stringify(c.besturing)) : null, stijl: { ...c.stijl } })
}

// ---- 📦 het pakket ----
function spelIcoon() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128
  const g = cv.getContext('2d'); g.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText((c.icoon || '🏃').trim(), 64, 70)
  const d = cv.toDataURL('image/webp', 0.9); return d.startsWith('data:image/webp') ? d : cv.toDataURL('image/png')
}
function maakBestand() {
  const m = $('kpMelding')
  const spel = maakSpel({ soort: 'arcade', platform: true, naam: c.naam[0], naamEn: c.naam[1], icoon: c.icoon, uitleg: c.uitleg[0], uitlegEn: c.uitleg[1],
    regels: c.regels || regelsNu(), doel: 'Pak de munten en ga door de deur.', met: { vriend: false }, spraak: 'uit', plaatje: spelIcoon(), id: maakId(c.naam[0]) })
  const pakket = P.maakPakket(c, spel)
  const f = P.valideerPakket(pakket, { spelOk: s => valideerSpel(s, { bestaand: STUDIO_SPELLEN.filter(x => x.id !== s.id).map(x => x.id) }) })
  if (f.length) { m.className = 'melding fout'; m.textContent = 'Nog niet goed:'; m.append(el('ul', {}, f.slice(0, 12).map(t => el('li', { tekst: t })))); return null }
  const blob = new Blob([JSON.stringify(pakket)], { type: 'application/json' })
  const a = el('a', { href: URL.createObjectURL(blob), download: spel.id + '.stekkyplatform.json' })
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  const leeg = P.VAKJES.filter(v => !c.plaatjes[v.id]).map(v => v.naam)
  m.className = 'melding goed'
  m.textContent = 'Het platformpakket ' + spel.id + '.stekkyplatform.json is gemaakt. Geef het aan Claude: dan staat je spel in de app.' + (leeg.length ? ' Nog zonder eigen plaatje (blijft een blauwdruk-plaatje): ' + leeg.join(', ') + '.' : '')
  return pakket
}

// ---- meer eigen spellen (ook voor de 🧱 Leveleditor: ➕ Nieuw spel) ----
let gereed = Promise.resolve()
export async function eigenSpellen() { await gereed; return lijst.map(x => ({ sleutel: x.sleutel, naam: x.naam })) }
// een ander eigen spel openen (bouwen = meteen de bouwer over het hele scherm, met de blauwdrukken)
export async function openEigenSpel(sleutel, { bouwen = true } = {}) {
  await gereed
  if (!lijst.some(x => x.sleutel === sleutel)) return false
  if (vol) sluitBouwer()
  if (sleutel !== actief) {
    await bewaarNu()
    const nieuw = await lees('concept:' + sleutel)
    actief = sleutel; c = Object.assign(P.nieuwConcept(), nieuw || {}); if (!c.levels.length) c.levels.push(nieuwLevel())
    nr = 0; doel = null; stukken.length = 0
    await bewaarNu()
  }
  bouw()
  const b = document.getElementById('platformBlok'); if (b) { b.open = true; b.scrollIntoView({ block: 'start' }) }
  if (bouwen) openBouwer()
  return true
}
// een nieuw eigen spel met een naam; is het spel waar je nu aan werkt nog helemaal leeg, dan krijgt dát de naam
export async function nieuwEigenSpel(naam, { bouwen = true } = {}) {
  await gereed
  naam = String(naam || '').replace(/[<>"`\\]/g, '').trim().slice(0, 30)
  if (!naam) return null
  if (!isLeeg(c)) {
    await bewaarNu()
    const sleutel = vrijeSleutel()
    lijst.push({ sleutel, naam }); actief = sleutel
    c = P.nieuwConcept(); c.levels.push(nieuwLevel()); nr = 0; doel = null; stukken.length = 0
  }
  c.naam[0] = naam
  await bewaarNu(); meldLijst()
  await openEigenSpel(actief, { bouwen })
  return actief
}

// ---- beginnen ----
if (houder) {
  gereed = laadAlles().then(opgeslagen => {
    if (opgeslagen && opgeslagen.levels) c = Object.assign(P.nieuwConcept(), opgeslagen)
    if (!c.levels.length) c.levels.push(nieuwLevel())
    bouw(); meldLijst()
    Promise.all([PH.wanneerKlaar(), BD.wanneerKlaar()]).then(() => { tekenKaartjes(); if (editor) editor.zetThema(stand().achtergrond || '') })
    houder.kpKlaar = true   // voor de browsertest
  })
  houder.kpBewaard = () => (clearTimeout(bewaarKlok), bewaarNu())   // voor de browsertest
  houder.kpConcept = () => c
}
