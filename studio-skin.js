// studio-skin.js (v1, 3 dec 2026, Marcel) - Stekky Studio: een skin maken voor een widget (zonder scherm, met tests).
// Het scherm is studio-skin-ui.js. Een skin is een plaatje met de plekken van de knoppen en het schermpje (skinmaker.js).
//
//   plekken(vakken)                  alle plekken die je moet aanwijzen: [{ sleutel: 'p.2', vak: 'p', nr: 2, soort, vierkant, nodig }]
//   naarProcent([x0, y0, x1, y1], b, h)   een vak in pixels -> [links, boven, breedte, hoogte] in procenten (2 decimalen)
//   maakVierkant([x0, y0, x1, y1], b, h)  het vak vierkant maken (het kleinste van breedte en hoogte, rond het midden)
//   maakSkin({ widget, naam, titel, b, h, kleuren, vakjes })  -> de skin in de vorm van <widget>skins.js
//   maakSkinBestand({ ..., titelEn, plaatje })   -> het bestand naam.stekkyskin.json (met het plaatje als data-url)
//   valideerSkinBestand(bestand, widgetInfo)     -> lijst met wat er niet klopt (leeg = goed)
//   maakSkinPrompt({ widget, thema, stijl })     -> een prompt voor Gemini
// Het bestand zet Claude of Tijn in de app met tests/tools/studio-skin-installeer.mjs.
import { controleerSkin, isRij, isVierkant } from './skinmaker.js?v=2'

export const SOORT = 'stekkyskin'
export const VERSIE = 1
export const MAX_KANT = 900          // groter plaatje = eerst kleiner gemaakt (een widget is nooit breder)
export const MIN_KANT = 200
export const MAX_PLAATJE = 1_500_000 // tekens van de data-url
export const MAX_TITEL = 40

export const maakSlug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 24)

// Alle plekken die je moet aanwijzen, in volgorde. Een rij met min/max: eerst zoveel als nodig, dan de rest (mag leeg).
export function plekken(vakken) {
  const uit = []
  for (const [vak, soort] of Object.entries(vakken)) {
    const s = typeof soort === 'object' ? soort : { soort }
    if (isRij(soort)) {
      const max = s.aantal || s.max || 1, min = s.aantal || s.min || 0
      for (let i = 0; i < max; i++) uit.push({ sleutel: vak + '.' + i, vak, nr: i, soort: s.soort, vierkant: !!s.vierkant, nodig: i < min, rij: true })
    } else uit.push({ sleutel: vak, vak, nr: 0, soort: s.soort, vierkant: !!s.vierkant, nodig: true, rij: false })
  }
  return uit
}

const r2 = n => Math.round(n * 100) / 100
export function naarProcent([x0, y0, x1, y1], b, h) {
  const a = Math.max(0, Math.min(x0, x1)), c = Math.min(b, Math.max(x0, x1)), d = Math.max(0, Math.min(y0, y1)), e = Math.min(h, Math.max(y0, y1))
  return [r2(a / b * 100), r2(d / h * 100), r2((c - a) / b * 100), r2((e - d) / h * 100)]
}
export function maakVierkant([x0, y0, x1, y1], b, h) {
  const a = Math.min(x0, x1), c = Math.max(x0, x1), d = Math.min(y0, y1), e = Math.max(y0, y1)
  const z = Math.min(c - a, e - d), mx = (a + c) / 2, my = (d + e) / 2
  let nx = Math.round(mx - z / 2), ny = Math.round(my - z / 2)
  nx = Math.max(0, Math.min(b - z, nx)); ny = Math.max(0, Math.min(h - z, ny))
  return [nx, ny, nx + Math.round(z), ny + Math.round(z)]
}

// vakjes: { sleutel: [x0, y0, x1, y1] in pixels }  ->  de skin (plekken in procenten), in de vorm van <widget>skins.js
export function maakSkin({ widget, titel, b, h, kleuren = {}, vakjes = {} }) {
  const sk = { naam: String(titel || '').trim().slice(0, MAX_TITEL) }
  for (const k of widget.mod.KLEUREN || []) sk[k] = String(kleuren[k] || '').toLowerCase()
  sk.b = b; sk.h = h
  for (const p of plekken(widget.mod.VAKKEN)) {
    const px = vakjes[p.sleutel]
    if (p.rij) {
      sk[p.vak] ||= []
      if (px) sk[p.vak].push(naarProcent(px, b, h))
    } else if (px) sk[p.vak] = naarProcent(px, b, h)
  }
  return sk
}

export function maakSkinBestand({ widget, naam, titel, titelEn, b, h, kleuren, vakjes, plaatje }) {
  return { soort: SOORT, versie: VERSIE, widget: widget.id, naam: maakSlug(naam || titel), titelEn: String(titelEn || '').trim().slice(0, MAX_TITEL),
    skin: maakSkin({ widget, titel, b, h, kleuren, vakjes }), plaatje }
}

// widgetInfo: een item uit SKIN_WIDGETS (skinwidgets.js). bestaand: namen die al bestaan (dan: kies een andere naam)
export function valideerSkinBestand(f, widgetInfo, { bestaand = [] } = {}) {
  const fout = []
  if (!f || typeof f !== 'object' || f.soort !== SOORT) return ['Dit is geen skinbestand van Stekky Studio.']
  if (f.versie !== VERSIE) fout.push('Onbekende versie van het skinbestand.')
  if (!widgetInfo || widgetInfo.id !== f.widget) return [...fout, 'Onbekende widget: ' + f.widget]
  if (!/^[a-z][a-z0-9]{1,23}$/.test(f.naam || '')) fout.push('De naam moet met een letter beginnen en mag alleen kleine letters en cijfers hebben (2 tot 24).')
  if (bestaand.includes(f.naam)) fout.push('Er is al een skin met de naam "' + f.naam + '". Kies een andere naam.')
  if (!f.titelEn) fout.push('De Engelse naam ontbreekt.')
  const sk = f.skin || {}
  if (!(sk.b >= MIN_KANT && sk.h >= 50 && sk.b <= MAX_KANT && sk.h <= MAX_KANT)) fout.push('Het plaatje moet tussen ' + MIN_KANT + ' en ' + MAX_KANT + ' pixels breed zijn.')
  if (typeof f.plaatje !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(f.plaatje)) fout.push('Het plaatje ontbreekt.')
  else if (f.plaatje.length > MAX_PLAATJE) fout.push('Het plaatje is te groot.')
  const vakFout = controleerSkin(f.naam || 'skin', sk, { vakken: widgetInfo.mod.VAKKEN, kleuren: widgetInfo.mod.KLEUREN || [] })
  // in gewone woorden: welk vak nog aangewezen moet worden
  for (const r of vakFout) {
    const m = /^[^.]+\.(\w+)(\[(\d+)\])?: (.*)$/.exec(r)
    const vak = m && m[1], uitleg = (vak && widgetInfo.mod.VAK_UITLEG?.[vak]) || (vak && widgetInfo.mod.KLEUR_UITLEG?.[vak]) || vak
    if (m && /vierkant/.test(m[4])) fout.push(uitleg + (m[3] != null ? ' ' + (Number(m[3]) + 1) : '') + ': moet vierkant zijn (sleep een vierkantje)')
    else if (m && /kleur/.test(m[4])) fout.push('Kies een kleur voor: ' + uitleg)
    else if (m && /plekken|plek/.test(m[4])) fout.push('Wijs nog aan: ' + uitleg)
    else if (!/naam/.test(r)) fout.push(r)
    else if (/naam \(wat je ziet\)/.test(r)) fout.push('De naam (wat je ziet) ontbreekt.')
  }
  return [...new Set(fout)]
}

export function maakSkinPrompt({ widget, thema = '', stijl = '' } = {}) {
  const m = widget.mod, onderdelen = []
  for (const [vak, soort] of Object.entries(m.VAKKEN)) {
    const s = typeof soort === 'object' ? soort : { soort }
    const n = s.aantal ? s.aantal + ' × ' : s.max ? (s.min ? s.min : '0') + ' tot ' + s.max + ' × ' : ''
    onderdelen.push('- ' + n + (m.VAK_UITLEG?.[vak] || vak) + (s.vierkant ? ' (rond)' : ''))
  }
  return ['Make one image of a ' + widget.naam.toLowerCase() + ' widget for a phone app, seen straight from the front, ' + (thema ? 'in the theme "' + thema + '"' : 'in a fun theme') + (stijl ? ', style: ' + stijl : '') + '.',
    'Shape: ' + (widget.vorm || 'landscape') + '. The object fills the whole image, with a transparent or plain dark background around the edges.',
    'It must clearly show these parts (Dutch descriptions), each one big enough to tap with a finger:',
    ...onderdelen,
    'Screens and labels must be EMPTY: no text, no letters, no numbers on them (the app writes the real text there).',
    'No watermark, no logo, no extra objects around it.'].join('\n')
}
