// platformpakket.js (v1, 18 dec 2026, Marcel) - het pakket van een KAAL platformspel uit Stekky Studio.
//
// In gewone woorden: in Stekky Studio begin je een platformspel met lege vakjes (Speler, Vijand, Muur, ...). Je bouwt
// de levels meteen, met grijze plekhouders. Later vul je de vakjes in met plaatjes uit één stickerplaat (Gemini), en per
// level kies je een achtergrond, muziek en decor (wolken, bomen, gras), achter of vóór de speler. Dat kan alleen in
// Studio: in de bouwer in het spel zelf (🛠️, levels die je deelt) zitten alleen de gewone stenen.
// Alles samen wordt één bestand (<id>.stekkyplatform.json). Claude zet het in de app met
// tests/tools/studio-platform-installeer.mjs. Geen scherm nodig: ook voor de tests en het installeerscript.
//
// Het pakket:
//   { formaat: 'stekky-platformpakket', versie: 1,
//     spel: { het spelbestand van spelmaker.js: id, naam, icoon, uitleg, plaatje (het spelicoon), soort 'arcade', platform },
//     plaatjes: { speler|vijand|muur|plank|stekels|munt|deur: 'data:image/webp;base64,...' }   (een vakje zonder = plekhouder)
//     decor: [ { id: 'd1', naam, voor: true|false, maat: 1..4 (zo veel tegels hoog), plaatje?: data-url } ],
//     achtergronden: [ { id: 'a1', naam, plaatje: data-url } ],
//     muziek: [ { id: 'm1', naam, mp3: 'data:audio/mpeg;base64,...', bron, licentie (zie studio-pakket.js LICENTIES) } ],
//     besturing?: { lopen, knoppen: [{ actie, beeld }] }   (22 dec 2026: knoppen op het scherm, platformknoppen.js; zonder = vegen)
//     stijl?: { soort, snel, hoog, dubbel, doel, auto }   (22 dec 2026: de soort spel, platformsoorten.js; zonder = gewoon)
//     levels: [ { naam: [nl, en], kaart: [rijen], achtergrond?: 'a1', muziek?: 'm1', decor?: [ { d: 'd1', x, y } ] } ] }
// Decor staat op een vakje van het rooster (x, y zoals in de kaart). Het plaatje staat met de onderkant op dat vakje
// en is 'maat' tegels hoog. Je kunt er niet tegenaan lopen.
import { controleer, MAX_LEVELS, MAX_NAAM, ALLE_TEKENS } from './levelbewerk.js?v=1'
import { valideerBesturing, metKnoppen, STANDAARD } from './platformknoppen.js?v=1'
import { valideerStijl, GEWOON } from './platformsoorten.js?v=1'
import { LICENTIES } from './studio-pakket.js?v=1'

export const FORMAAT = 'stekky-platformpakket'
// De vakjes (de dingen die de platformmotor kent). 'h' = hoeveel tegels hoog het plaatje is (de deur is 2 hoog).
export const VAKJES = [
  { id: 'speler', naam: 'Speler', icoon: '🏃', h: 1, beschrijving: 'de held, naar rechts kijkend, staand' },
  { id: 'vijand', naam: 'Vijand', icoon: '👾', h: 1, beschrijving: 'een vijand die heen en weer loopt' },
  { id: 'muur', naam: 'Muur', icoon: '🧱', h: 1, beschrijving: 'een vierkant blok om op te staan (naadloos)' },
  { id: 'plank', naam: 'Plank', icoon: '➖', h: 1, beschrijving: 'een dunne plank (je springt er van onder doorheen)' },
  { id: 'stekels', naam: 'Stekels', icoon: '🔺', h: 1, beschrijving: 'gevaarlijke stekels op de grond' },
  { id: 'munt', naam: 'Munt', icoon: '🪙', h: 1, beschrijving: 'een munt of iets om te pakken' },
  { id: 'deur', naam: 'Deur', icoon: '🚪', h: 2, beschrijving: 'de uitgang van het level (twee keer zo hoog als breed)' },
  // 18 dec 2026: de nieuwe stenen (platformmotor.js)
  { id: 'bewegend', naam: 'Bewegend platform', icoon: '↔️', h: 1, beschrijving: 'een zwevend platform dat beweegt (één tegel breed, naadloos aan elkaar te zetten)' },
  { id: 'wankel', naam: 'Wegvallend platform', icoon: '🪵', h: 1, beschrijving: 'een wankel platform dat zo naar beneden valt (houten plank met barstjes)' },
  { id: 'ladder', naam: 'Ladder', icoon: '🪜', h: 1, beschrijving: 'een stuk ladder (één tegel, boven en onder naadloos aan elkaar te zetten)' },
  { id: 'veer', naam: 'Trampoline', icoon: '🤸', h: 1, beschrijving: 'een trampoline of veer om hoog op te springen' },
  { id: 'ster', naam: 'Superster', icoon: '⭐', h: 1, beschrijving: 'een power-up die je sneller en hoger laat springen' },
  { id: 'hart', naam: 'Extra leven', icoon: '💖', h: 1, beschrijving: 'een hartje: een extra leven' },
  { id: 'checkpoint', naam: 'Checkpoint', icoon: '🚩', h: 2, beschrijving: 'een vlag als checkpoint (twee keer zo hoog als breed)' },
]
export const VAKJE_IDS = VAKJES.map(v => v.id)
// 18 dec 2026 (Marcel): de BEWEGENDE speler: 4 rijen van 4 plaatjes (één vel, in de Studio losgeknipt). Zonder eigen vel
// beweegt de blauwdruk-robot (platformplekhouder.js). Dezelfde rijen en volgorde als zijn vel.
export const BEWEGING = [
  { id: 'lopen', naam: 'Lopen', beschrijving: '4 stappen van een loopje' },
  { id: 'rennen', naam: 'Rennen', beschrijving: '4 stappen van hard rennen (met de superster)' },
  { id: 'springen', naam: 'Springen', beschrijving: 'buigen, afzetten, zweven, landen' },
  { id: 'klimmen', naam: 'Ladder', beschrijving: '4 plaatjes van een ladder op klimmen, van achteren gezien, zonder ladder' },
]
export const BEWEGING_IDS = BEWEGING.map(r => r.id), FRAMES = 4
export const MAX_FRAME = 60 * 1024             // één plaatje van de bewegende speler
// is het vel compleet (4 rijen van 4 plaatjes)?
export const bewegingCompleet = b => !!b && typeof b === 'object' && BEWEGING_IDS.every(r => Array.isArray(b[r]) && b[r].length === FRAMES && b[r].every(d => typeof d === 'string' && d))
export const MAX_PLAATJE = 150 * 1024          // een vakje of decor
export const MAX_ACHTERGROND = 450 * 1024      // een achtergrondplaat
export const MAX_MP3 = 2 * 1024 * 1024         // een muziekje (ongeveer 2 minuten bij 128 kbps)
export const MAX_DECOR_SOORTEN = 24, MAX_DECOR_PER_LEVEL = 400, MAX_ACHTERGRONDEN = 8, MAX_MUZIEK = 6
export const MAX_DECOR_MAAT = 4
export const MAX_TEKST = 40, MAX_BRON = 120

const goedeTekst = (t, max = MAX_TEKST) => typeof t === 'string' && t.trim().length > 0 && t.length <= max && !/[<>"`\\]/.test(t)
const goedId = (id, letter) => typeof id === 'string' && new RegExp('^' + letter + '[1-9][0-9]?$').test(id)
// grootte van een data-url (base64) in bytes, zonder hem te ontcijferen
export function dataGrootte(d) {
  const m = /^data:[a-z]+\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/]*={0,2})$/.exec(String(d || ''))
  if (!m) return -1
  return Math.floor(m[1].length * 3 / 4) - (m[1].endsWith('==') ? 2 : m[1].endsWith('=') ? 1 : 0)
}
const isPlaatje = d => /^data:image\/(webp|png);base64,/.test(String(d || ''))
const isMp3 = d => /^data:audio\/(mpeg|mp3);base64,/.test(String(d || ''))

// een nieuw, leeg concept (zo begint de Studio)
export function nieuwConcept() {
  return { naam: ['', ''], icoon: '🏃', uitleg: ['', ''], plaatjes: {}, beweging: null, decor: [], achtergronden: [], muziek: [], levels: [], besturing: { ...STANDAARD, knoppen: [] }, stijl: { ...GEWOON } }
}
// het volgende vrije id ('d3', 'a2', 'm1')
export function vrijId(lijst, letter) {
  for (let i = 1; i < 100; i++) if (!lijst.some(x => x.id === letter + i)) return letter + i
  return null
}

// Het decor van één level nakijken (ook voor de Studio zelf): bestaande soorten, op het rooster, niet te veel.
export function valideerDecor(lijst, { b, h, soorten }) {
  const f = []
  if (lijst === undefined) return f
  if (!Array.isArray(lijst)) return ['het decor is geen lijst.']
  if (lijst.length > MAX_DECOR_PER_LEVEL) f.push('hoogstens ' + MAX_DECOR_PER_LEVEL + ' stukjes decor.')
  for (const d of lijst) {
    if (!d || !soorten.includes(d.d)) { f.push('onbekend decor.'); break }
    if (!Number.isInteger(d.x) || !Number.isInteger(d.y) || d.x < 0 || d.y < 0 || d.x >= b || d.y >= h) { f.push('decor buiten het level.'); break }
  }
  return f
}

// Het hele pakket nakijken. Geeft een lijst met fouten in gewone woorden (leeg = goed).
export function valideerPakket(p, { spelOk = null } = {}) {
  const f = []
  if (!p || typeof p !== 'object') return ['Dit is geen platformpakket.']
  if (p.formaat !== FORMAAT || p.versie !== 1) f.push('Dit is geen platformpakket van Stekky Studio.')
  const s = p.spel
  if (!s || typeof s !== 'object' || !/^[a-z][a-z0-9]{2,19}$/.test(String(s.id || ''))) f.push('Het spel (naam en id) ontbreekt.')
  else {
    if (s.soort !== 'arcade' || s.platform !== true) f.push('Het spel moet een platformspel zijn.')
    if (spelOk) f.push(...spelOk(s))
  }
  // de vakjes
  const pl = p.plaatjes || {}
  if (typeof pl !== 'object' || Array.isArray(pl)) f.push('De plaatjes van de vakjes kloppen niet.')
  else for (const [k, d] of Object.entries(pl)) {
    if (!VAKJE_IDS.includes(k)) f.push('Onbekend vakje: ' + String(k).slice(0, 20) + '.')
    else if (!isPlaatje(d)) f.push(k + ': geen plaatje (webp of png).')
    else if (dataGrootte(d) > MAX_PLAATJE) f.push(k + ': het plaatje is te groot (hoogstens 150 kB).')
  }
  // de bewegende speler (mag ontbreken)
  if (p.beweging !== undefined) {
    if (!bewegingCompleet(p.beweging) || Object.keys(p.beweging).some(k => !BEWEGING_IDS.includes(k))) f.push('De bewegende speler moet 4 rijen van 4 plaatjes hebben.')
    else for (const r of BEWEGING_IDS) p.beweging[r].forEach((d, i) => {
      if (!isPlaatje(d)) f.push('Bewegende speler, ' + r + ' ' + (i + 1) + ': geen plaatje (webp of png).')
      else if (dataGrootte(d) > MAX_FRAME) f.push('Bewegende speler, ' + r + ' ' + (i + 1) + ': het plaatje is te groot (hoogstens 60 kB).')
    })
  }
  // de besturing (mag ontbreken: vegen en tikken)
  if (p.besturing !== undefined) f.push(...valideerBesturing(p.besturing))
  if (p.stijl !== undefined || (p.besturing && p.besturing.lopen === 'geen')) f.push(...valideerStijl(p.stijl || GEWOON, p.besturing))
  // decor
  const decor = Array.isArray(p.decor) ? p.decor : (f.push('Het decor ontbreekt.'), [])
  if (decor.length > MAX_DECOR_SOORTEN) f.push('Hoogstens ' + MAX_DECOR_SOORTEN + ' soorten decor.')
  const ids = new Set()
  for (const d of decor) {
    const wie = 'Decor ' + (d && d.naam ? d.naam : '?') + ': '
    if (!d || !goedId(d.id, 'd') || ids.has(d.id)) { f.push(wie + 'het id klopt niet.'); continue }
    ids.add(d.id)
    if (!goedeTekst(d.naam)) f.push(wie + 'de naam ontbreekt of heeft rare tekens.')
    if (typeof d.voor !== 'boolean') f.push(wie + 'achter of vóór de speler?')
    if (!Number.isInteger(d.maat) || d.maat < 1 || d.maat > MAX_DECOR_MAAT) f.push(wie + 'de grootte is 1 tot ' + MAX_DECOR_MAAT + ' tegels.')
    if (d.plaatje !== undefined && (!isPlaatje(d.plaatje) || dataGrootte(d.plaatje) > MAX_PLAATJE)) f.push(wie + 'het plaatje klopt niet of is te groot.')
  }
  // achtergronden
  const achter = Array.isArray(p.achtergronden) ? p.achtergronden : (f.push('De achtergronden ontbreken.'), [])
  if (achter.length > MAX_ACHTERGRONDEN) f.push('Hoogstens ' + MAX_ACHTERGRONDEN + ' achtergronden.')
  const aIds = new Set()
  for (const a of achter) {
    if (!a || !goedId(a.id, 'a') || aIds.has(a.id)) { f.push('Een achtergrond heeft een fout id.'); continue }
    aIds.add(a.id)
    if (!goedeTekst(a.naam)) f.push('Achtergrond ' + a.id + ': de naam ontbreekt.')
    if (!isPlaatje(a.plaatje) || dataGrootte(a.plaatje) > MAX_ACHTERGROND) f.push('Achtergrond ' + a.id + ': het plaatje klopt niet of is te groot (hoogstens 450 kB).')
  }
  // muziek
  const muziek = Array.isArray(p.muziek) ? p.muziek : (f.push('De muziek ontbreekt.'), [])
  if (muziek.length > MAX_MUZIEK) f.push('Hoogstens ' + MAX_MUZIEK + ' muziekjes.')
  const mIds = new Set()
  for (const m of muziek) {
    if (!m || !goedId(m.id, 'm') || mIds.has(m.id)) { f.push('Een muziekje heeft een fout id.'); continue }
    mIds.add(m.id)
    const wie = 'Muziek ' + (goedeTekst(m.naam) ? m.naam : m.id) + ': '
    if (!goedeTekst(m.naam)) f.push(wie + 'de naam ontbreekt.')
    if (!isMp3(m.mp3) || dataGrootte(m.mp3) > MAX_MP3) f.push(wie + 'geen mp3, of te groot (hoogstens 2 MB).')
    if (!LICENTIES[m.licentie]) f.push(wie + 'kies waar het vandaan komt (de licentie).')
    if (!goedeTekst(m.bron, MAX_BRON)) f.push(wie + 'vul in waar het vandaan komt (de bron).')
  }
  // levels
  if (!Array.isArray(p.levels) || !p.levels.length) return [...f, 'Er staan geen levels in.']
  if (p.levels.length > MAX_LEVELS) f.push('Hoogstens ' + MAX_LEVELS + ' levels.')
  p.levels.forEach((l, i) => {
    const wie = 'Level ' + (i + 1) + ': '
    if (!l || !Array.isArray(l.naam) || l.naam.length !== 2 || l.naam.some(n => !goedeTekst(n, MAX_NAAM))) f.push(wie + 'de naam (Nederlands en Engels) ontbreekt of heeft rare tekens.')
    for (const x of controleer(l && l.kaart, { tekens: ALLE_TEKENS })) f.push(wie + x.charAt(0).toLowerCase() + x.slice(1))
    if (!l) return
    if (l.achtergrond !== undefined && !aIds.has(l.achtergrond)) f.push(wie + 'onbekende achtergrond.')
    if (l.muziek !== undefined && !mIds.has(l.muziek)) f.push(wie + 'onbekende muziek.')
    const b = Array.isArray(l.kaart) && l.kaart[0] ? l.kaart[0].length : 0, h = Array.isArray(l.kaart) ? l.kaart.length : 0
    for (const x of valideerDecor(l.decor, { b, h, soorten: [...ids] })) f.push(wie + x)
  })
  return f
}

// Uit het concept van de Studio het pakket maken (alleen wat ingevuld is; lege dingen gaan niet mee).
export function maakPakket(concept, spel) {
  const plaatjes = {}
  for (const k of VAKJE_IDS) if (concept.plaatjes && concept.plaatjes[k]) plaatjes[k] = concept.plaatjes[k]
  const decor = (concept.decor || []).map(d => Object.assign({ id: d.id, naam: String(d.naam || '').trim(), voor: !!d.voor, maat: Math.max(1, Math.min(MAX_DECOR_MAAT, Math.round(d.maat) || 1)) }, d.plaatje ? { plaatje: d.plaatje } : {}))
  const soorten = decor.map(d => d.id)
  const st = { ...GEWOON, ...(concept.stijl || {}) }, stijl = Object.fromEntries(Object.keys(GEWOON).map(k => [k, st[k]]))
  return {
    formaat: FORMAAT, versie: 1, spel,
    ...(Object.keys(GEWOON).some(k => stijl[k] !== GEWOON[k]) ? { stijl } : {}),
    ...(metKnoppen(concept.besturing) ? { besturing: { lopen: concept.besturing.lopen, knoppen: concept.besturing.knoppen.map(k => ({ actie: k.actie, beeld: k.beeld })) } } : {}),
    plaatjes, decor,
    ...(bewegingCompleet(concept.beweging) ? { beweging: Object.fromEntries(BEWEGING_IDS.map(r => [r, concept.beweging[r].slice()])) } : {}),
    achtergronden: (concept.achtergronden || []).map(a => ({ id: a.id, naam: String(a.naam || '').trim(), plaatje: a.plaatje })),
    muziek: (concept.muziek || []).map(m => ({ id: m.id, naam: String(m.naam || '').trim(), mp3: m.mp3, bron: String(m.bron || '').trim(), licentie: m.licentie })),
    levels: (concept.levels || []).map(l => Object.assign({ naam: [String(l.naam[0] || '').trim(), String(l.naam[1] || l.naam[0] || '').trim()], kaart: l.kaart.slice() },
      l.achtergrond ? { achtergrond: l.achtergrond } : {}, l.muziek ? { muziek: l.muziek } : {},
      Array.isArray(l.decor) && l.decor.length ? { decor: l.decor.filter(d => soorten.includes(d.d)).map(d => ({ d: d.d, x: d.x, y: d.y })) } : {})),
  }
}

// 'wit' -> 'witte', 'groen' -> 'groene' (voor in de prompt)
const bijvoeglijk = k => ({ wit: 'witte', zwart: 'zwarte', grijs: 'grijze' })[k] || k + 'e'

// De prompt voor Gemini: één plaat met alle stickers (de vakjes en het decor) in dezelfde stijl.
export function geminiPrompt(concept, { stijl = '', achtergrond = 'wit' } = {}) {
  const regels = VAKJES.map((v, i) => (i + 1) + '. ' + v.naam + ': ' + v.beschrijving)
  ;(concept.decor || []).forEach((d, i) => regels.push((VAKJES.length + i + 1) + '. ' + (d.naam || 'decor') + ': decor' + (d.maat > 1 ? ', ' + d.maat + ' keer zo hoog als breed' : '')))
  const naam = (concept.naam && concept.naam[0]) || 'mijn platformspel'
  return 'Maak één afbeelding met ' + regels.length + ' losse stickers voor een 2D-platformspel "' + naam + '"'
    + (stijl ? ', in deze stijl: ' + stijl : ', in een vrolijke, duidelijke cartoonstijl') + '. '
    + 'Zet ze in een rooster met veel ruimte ertussen, op een effen ' + bijvoeglijk(achtergrond) + ' achtergrond, zonder schaduw, zonder tekst en zonder rand om de plaat. '
    + 'Alles van opzij gezien (zijaanzicht). De stickers, in deze volgorde (links naar rechts, rij voor rij):\n' + regels.join('\n')
}

// De prompt voor Gemini: één vel met de bewegende speler (4 rijen van 4), zo dat de Studio het netjes losknipt.
export function bewegingPrompt(concept, { achtergrond = 'wit' } = {}) {
  const naam = (concept.naam && concept.naam[0]) || 'mijn platformspel'
  return 'Maak één afbeelding met 16 losse plaatjes van de held van het 2D-platformspel "' + naam + '", steeds hetzelfde figuur '
    + '(gebruik het plaatje van mijn speler als voorbeeld), van opzij gezien en naar rechts kijkend. '
    + 'Zet ze in een rooster van 4 rijen en 4 kolommen, van links naar rechts:\n'
    + BEWEGING.map((r, i) => 'Rij ' + (i + 1) + ', ' + r.naam.toLowerCase() + ': ' + r.beschrijving).join('\n') + '\n'
    + 'Het figuur is in alle 16 plaatjes even groot, met de voeten op dezelfde hoogte. '
    + 'Effen ' + bijvoeglijk(achtergrond) + ' achtergrond, veel ruimte tussen de plaatjes, niets raakt elkaar. Geen schaduw, geen tekst, geen nummers, geen kaders en geen lijnen.'
}
