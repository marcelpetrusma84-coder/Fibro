// skinmaker.js (v1, 3 dec 2026, Marcel) - de bouwsteen voor skins van widgets.
//
// In gewone woorden: een skin is een plaatje (bijvoorbeeld een radio in neon-stijl) met daaroverheen de echte, werkende
// onderdelen van de widget: knoppen, een schermpje met tekst, een naaldje. Elke widget met skins gebruikt deze bouwsteen,
// zodat het overal op dezelfde manier werkt en je voor een nieuwe skin alleen een plaatje en de plekken nodig hebt.
//
// Eén vorm voor elke skin (in een bestand <widget>skins.js, zoals radioskins.js):
//   export const VAKKEN = { scherm: 'vak', play: 'knop', p: { soort: 'knop', aantal: 4 } }   // wat elke skin moet hebben
//   export const KLEUREN = ['tekst', 'accent']                                              // welke kleuren
//   export const SKINS = { neon: { naam: 'Neon', b: 608, h: 255, tekst: '#5ff2ff', accent: '#22f0ff',
//                                  scherm: [48, 12, 36.7, 26.7], play: [70, 68.6, 12.2, 29], p: [[...], ...] } }
//   export const skinPlaatje = naam => new URL('./<widget>skins/' + naam + '.webp?v=1', import.meta.url).href
//   - Een plek is [links, boven, breedte, hoogte] in procenten van het plaatje (b × h pixels).
//   - 'vak' = iets om te tonen (schermpje, speaker), 'knop' = iets om op te tikken. { soort, aantal } = een rij (1-4).
//     { soort, min, max } = een rij die per skin anders mag zijn (bijvoorbeeld 1 plaat of 2 spoeltjes die draaien).
//     vierkant: true = dat vak moet (in pixels) vierkant zijn: iets ronds, of iets dat draait.
//   Voor Stekky Studio (🎨 Skin maken) heeft het bestand ook WIDGET ({ id, naam, vorm }), VAK_UITLEG en KLEUR_UITLEG:
//   wat elk vak en elke kleur is, in gewone woorden. skinwidgets.js zegt welke widgets skins hebben.
//   - rond: true = ronde knoppen (het vlak krijgt dan de klasse sm-rond; de widget kiest welke knoppen rond worden).
//   tests/ui/test-skins.mjs controleert vanzelf elk bestand *skins.js: alle vakken, binnen het plaatje, kleuren, webp en
//   de maat van het plaatje.
//
// Gebruik in de widget:
//   import { maakSkinVlak, plek, skinKnop, stukVanPlaatje, maakSkinKiezer } from './skinmaker.js?v=2'
//   const vlak = maakSkinVlak(sk, skinPlaatje(naam), { klasse: 'rd-skin' })    // het plaatje (schaalt mee)
//   vlak.append(plek(scherm, sk.scherm))                                         // iets op zijn plek
//   vlak.append(skinKnop(sk.play, { label: 'Aan', doe: () => ..., klasse: 'rd-aan' }))
//   stukVanPlaatje(draaiknop, sk.knop, skinPlaatje(naam))                         // een stukje van het plaatje (kan draaien)
//   const lijst = maakSkinKiezer({ skins: SKINS, plaatjeVan: skinPlaatje, gekozen: 'neon', opKies: naam => ... })
// Tekst in een vak kan meeschalen met cqw/cqh (het vlak en elk vak zijn een "container").
// Geen <img>: de fotoviewer van de app (fotoviewer.js) zou een tik op een plaatje in een widget openen als foto.

const CSS = `.sm-vlak{position:relative;width:100%;flex:none;background-size:100% 100%;background-repeat:no-repeat;border-radius:12px;container-type:inline-size;filter:drop-shadow(0 4px 10px rgba(0,0,0,.45))}
.sm-vlak>*{position:absolute;box-sizing:border-box}
.sm-knop{border:none;background:transparent;padding:0;margin:0;cursor:pointer;border-radius:10px;-webkit-tap-highlight-color:transparent}
.sm-knop:focus-visible{outline:2px solid #fff;outline-offset:1px}
.sm-knop:active{background:rgba(255,255,255,.18)}
.sm-knop:disabled{cursor:default;background:rgba(0,0,0,.42)}
.sm-keus{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.sm-optie{display:flex;flex-direction:column;gap:5px;border:none;border-radius:12px;padding:6px;background:rgba(0,0,0,.25);color:#fff;cursor:pointer;font-family:inherit;text-align:left}
.sm-optie[aria-pressed="true"]{box-shadow:0 0 0 2px #c084fc}
.sm-optie .sm-voorbeeld{width:100%;border-radius:9px;background-size:100% 100%;background-repeat:no-repeat}
.sm-optie span{font-size:11.5px;font-weight:700;display:flex;flex-direction:column;gap:1px;line-height:1.25}
.sm-optie em{font-style:normal;font-weight:600;color:#c084fc;font-size:10.5px}`

const T0 = (s, v) => (globalThis.window?.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)

export function skinStijl(doc = document) {
  if (doc.getElementById('sm-css')) return
  const s = doc.createElement('style'); s.id = 'sm-css'; s.textContent = CSS
  doc.head.append(s)
}

// Iets op zijn plek zetten: r = [links, boven, breedte, hoogte] in procenten
export function plek(e, r) {
  e.style.left = r[0] + '%'; e.style.top = r[1] + '%'; e.style.width = r[2] + '%'; e.style.height = r[3] + '%'
  return e
}

// Het plaatje van de skin, even breed als de widget en met de goede verhouding
export function maakSkinVlak(sk, plaatje, { klasse = '', doc = document } = {}) {
  skinStijl(doc)
  const vlak = doc.createElement('div')
  vlak.className = ('sm-vlak ' + (sk.rond ? 'sm-rond ' : '') + klasse).trim()
  vlak.style.backgroundImage = 'url("' + plaatje + '")'
  vlak.style.aspectRatio = sk.b + ' / ' + sk.h
  return vlak
}

// Een onzichtbare knop op een plek van het plaatje (het plaatje laat zien hoe hij eruitziet)
export function skinKnop(r, { klasse = '', label = '', doe = null, doc = document } = {}) {
  const b = plek(doc.createElement('button'), r)
  b.type = 'button'; b.className = ('sm-knop ' + klasse).trim()
  if (label) { b.title = label; b.setAttribute('aria-label', label) }
  if (doe) b.onclick = e => { e.preventDefault(); e.stopPropagation(); doe(e) }
  return b
}

// Een stukje van het plaatje als achtergrond van e (bijvoorbeeld een draaiknop die echt kan draaien)
export function stukVanPlaatje(e, r, plaatje) {
  e.style.backgroundImage = 'url("' + plaatje + '")'
  e.style.backgroundRepeat = 'no-repeat'
  e.style.backgroundSize = (10000 / r[2]) + '% ' + (10000 / r[3]) + '%'
  e.style.backgroundPosition = (r[2] >= 100 ? 0 : r[0] / (100 - r[2]) * 100) + '% ' + (r[3] >= 100 ? 0 : r[1] / (100 - r[3]) * 100) + '%'
  return e
}

// Het keuzescherm: Standaard + alle skins, met een voorbeeld en ✓ Gekozen. opKies(naam) ('' = Standaard).
export function maakSkinKiezer({ skins, plaatjeVan, gekozen = '', opKies, standaard = true, standaardKlasse = '', klasse = '', optieKlasse = '', T = T0, doc = document } = {}) {
  skinStijl(doc)
  const lijst = doc.createElement('div'); lijst.className = ('sm-keus ' + klasse).trim()
  for (const naam of [...(standaard ? [''] : []), ...Object.keys(skins)]) {
    const sk = skins[naam]
    const b = doc.createElement('button')
    b.type = 'button'; b.className = ('sm-optie ' + optieKlasse).trim(); b.dataset.skin = naam || 'standaard'
    const is = (gekozen || '') === naam
    b.setAttribute('aria-pressed', String(is))
    const voorbeeld = doc.createElement('div')
    if (naam) {
      voorbeeld.className = 'sm-voorbeeld'
      voorbeeld.style.backgroundImage = 'url("' + plaatjeVan(naam) + '")'; voorbeeld.style.aspectRatio = sk.b + ' / ' + sk.h
    } else voorbeeld.className = standaardKlasse
    const onder = doc.createElement('span'), titel = doc.createElement('b'), vink = doc.createElement('em')
    titel.textContent = naam ? T(sk.naam || naam) : T('Standaard')
    vink.textContent = is ? '✓ ' + T('Gekozen') : ''
    onder.append(titel, vink)
    b.append(voorbeeld, onder)
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); opKies?.(naam) }
    lijst.append(b)
  }
  return lijst
}

// ---- nakijken (voor de tests en voor Stekky Studio) ----
const isPlek = r => Array.isArray(r) && r.length === 4 && r.every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0)
  && r[0] + r[2] <= 100.01 && r[1] + r[3] <= 100.01 && r[2] >= 1 && r[3] >= 1

// Is r (procenten) in pixels ongeveer vierkant? (6% speling)
export const isVierkant = (r, b, h) => { const w = r[2] * b, hh = r[3] * h; return Math.abs(w - hh) <= 0.06 * Math.max(w, hh) }

// Alle plekken van een vak als lijst ({ soort, aantal } en { min, max } zijn al lijsten)
export const isRij = soort => typeof soort === 'object' && (soort.aantal || soort.min != null || soort.max != null)

// Geeft een lijst met wat er niet klopt (leeg = goed)
export function controleerSkin(naam, sk, { vakken = {}, kleuren = [] } = {}) {
  const fout = []
  if (!/^[a-z][a-z0-9]*$/.test(naam)) fout.push(naam + ': de naam mag alleen kleine letters en cijfers hebben')
  if (!sk || typeof sk !== 'object') return [...fout, naam + ': geen skin']
  if (typeof sk.naam !== 'string' || !sk.naam) fout.push(naam + ': naam (wat je ziet) ontbreekt')
  if (!Number.isInteger(sk.b) || !Number.isInteger(sk.h) || sk.b < 50 || sk.h < 50) fout.push(naam + ': b en h (pixels van het plaatje) kloppen niet')
  for (const [vak, soort] of Object.entries(vakken)) {
    const aantal = typeof soort === 'object' ? soort.aantal : 0
    if (typeof soort === 'object' && (soort.min != null || soort.max != null)) {   // een rij van min tot max plekken (mag ook leeg)
      const lijst = sk[vak] ?? [], min = soort.min ?? 0, max = soort.max ?? Infinity
      if (!Array.isArray(lijst) || lijst.length < min || lijst.length > max) { fout.push(naam + '.' + vak + ': ' + min + ' tot ' + max + ' plekken'); continue }
      lijst.forEach((r, i) => { if (!isPlek(r)) fout.push(naam + '.' + vak + '[' + i + ']: geen goede plek ' + JSON.stringify(r)) })
    } else if (aantal) {
      if (!Array.isArray(sk[vak]) || sk[vak].length !== aantal) { fout.push(naam + '.' + vak + ': ' + aantal + ' plekken nodig'); continue }
      sk[vak].forEach((r, i) => { if (!isPlek(r)) fout.push(naam + '.' + vak + '[' + i + ']: geen goede plek ' + JSON.stringify(r)) })
    } else if (!isPlek(sk[vak])) fout.push(naam + '.' + vak + ': geen goede plek ' + JSON.stringify(sk[vak]))
  }
  for (const k of kleuren) if (!/^#[0-9a-f]{6}$/i.test(sk[k] || '')) fout.push(naam + '.' + k + ': geen kleur (#rrggbb)')
  if (!fout.length) for (const [vak, soort] of Object.entries(vakken)) {
    if (typeof soort !== 'object' || !soort.vierkant) continue
    const lijst = isRij(soort) ? (sk[vak] || []) : [sk[vak]]
    lijst.forEach((r, i) => { if (!isVierkant(r, sk.b, sk.h)) fout.push(naam + '.' + vak + (isRij(soort) ? '[' + i + ']' : '') + ': moet vierkant zijn (iets ronds)') })
  }
  return fout
}

// Breedte en hoogte uit de bytes van een .webp (om te zien of b × h klopt); null als het geen webp is
export function webpMaat(b) {
  const s = (i, n) => String.fromCharCode(...b.slice(i, i + n))
  if (b.length < 30 || s(0, 4) !== 'RIFF' || s(8, 4) !== 'WEBP') return null
  const soort = s(12, 4), lees16 = i => b[i] | (b[i + 1] << 8)
  if (soort === 'VP8 ') return [lees16(26) & 0x3fff, lees16(28) & 0x3fff]
  if (soort === 'VP8L') { const x = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return [(x & 0x3fff) + 1, ((x >>> 14) & 0x3fff) + 1] }
  if (soort === 'VP8X') return [1 + (b[24] | (b[25] << 8) | (b[26] << 16)), 1 + (b[27] | (b[28] << 8) | (b[29] << 16))]
  return null
}
