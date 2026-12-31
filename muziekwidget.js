// muziekwidget.js (v1, 18 nov 2026) - de muziek-widget: een album of nummer van Funkwhale op je profiel.
// v3 (25 nov 2026): Bandcamp is eruit. Volgens de voorwaarden van Bandcamp mag hun muziek alleen voor persoonlijk,
// niet-commercieel gebruik. Een Bandcamp-code geeft nu een melding; een oude Bandcamp-widget (ook van een vriend) is leeg.
// v2 (18 nov 2026): titel vanzelf. Funkwhale: titel, artiest en albumhoes via de API (haalInfo, voorbeeldplaatje.js),
// alleen bij het opslaan op het toestel van de eigenaar; de hoes wordt de achtergrond van het kaartje en gaat via sync
// naar vrienden.
//
// In gewone woorden: je plakt een link naar een nummer of album op Funkwhale. Op je profiel (en bij je vrienden) staat
// dan een rustig kaartje met "▶ Luisteren". Pas als iemand daarop tikt, maakt zijn toestel verbinding met de
// Funkwhale-server. Net als de PeerTube-widget (peertube.js):
//  - alleen goedgekeurde servers (FUNKWHALE hieronder). Ze staan ook in de huisregel (frame-src van
//    index.html en vriend-profiel.html); een test controleert dat dat gelijk blijft.
//  - de speler zit in een afgesloten kader (sandbox zonder allow-popups): links in de speler doen niets,
//    zoals andere externe links in Stekky. Er gaat geen "van welke pagina kom je" mee (referrerpolicy no-referrer).
//
// Opslag: localStorage 'muziekwidget_<uid>' = JSON. Vrienden krijgen hem via sync.js ('klein:muziekwidget'), net als
// de quote. Wat binnenkomt van een vriend gaat altijd eerst door normaliseer().
//   Funkwhale: { bron: 'funkwhale', server: 'open.audio', soort: 'album'|'track', id: '123', titel }
//
// Gebruik:
//   leesInvoer(tekst)   -> config zonder titel, of { fout }
//   normaliseer(cfg)    -> config of null
//   speelUrl(cfg)       -> { src, hoogte } of null
//   tekenMuziekWidget(el, { cfg, eigen, bewaar })
//
// v4 (3 dec 2026, Marcel): skins (muziekskins.js, via de bouwsteen skinmaker.js). De eigenaar kiest met 🎨 Skin een
// muziekspeler (cassettedeck, platenspeler, ...). Het schermpje toont de titel, ▶ start de Funkwhale-speler (die komt
// eronder), en spoeltjes of een plaat draaien zolang hij speelt. De skin is alleen een naam in de config ({ ..., skin }).

import { haalJson, plaatjeOpServer, maakPlaatje } from './voorbeeldplaatje.js?v=1'
import { SKINS, SKIN_NAMEN, skinPlaatje } from './muziekskins.js?v=1'
import { maakSkinVlak, plek, skinKnop, stukVanPlaatje, maakSkinKiezer } from './skinmaker.js?v=2'

Object.assign(window.FIBRO_EN ||= {}, {
  'Ophalen…': 'Fetching…',
  'Nog geen muziek': 'No music yet', '➕ Muziek kiezen': '➕ Choose music', '▶ Luisteren': '▶ Listen',
  'Funkwhale-album': 'Funkwhale album', 'Funkwhale-nummer': 'Funkwhale track', 'van {bron}': 'from {bron}',
  'Pas als je op luisteren tikt, maakt je toestel verbinding met {bron}.': 'Only when you tap listen does your device connect to {bron}.',
  'Plak een link van Funkwhale': 'Paste a Funkwhale link',
  'Titel (mag leeg)': 'Title (optional)', 'Opslaan ✓': 'Save ✓', 'Annuleren': 'Cancel', '✏️ Wijzigen': '✏️ Change',
  '🗑 Weghalen': '🗑 Remove', '✕ Stoppen': '✕ Stop',
  'Funkwhale ({servers}): plak de link van een nummer of album.': 'Funkwhale ({servers}): paste the link of a track or album.',
  'Plak eerst een link of code.': 'Paste a link or code first.',
  'Bandcamp kan niet in Stekky. Plak een link van Funkwhale.': 'Bandcamp is not supported in {app}. Paste a Funkwhale link.',
  'Deze Funkwhale-server staat (nog) niet in de lijst: {server}': 'This Funkwhale server is not on the list (yet): {server}',
  'Dit is geen link naar een nummer of album.': 'This is not a link to a track or album.',
  'Alleen Funkwhale kan.': 'Only Funkwhale is supported.',
  '🎨 Skin': '🎨 Skin', 'Kies een skin voor je muziekspeler': 'Choose a skin for your music player', 'Standaard': 'Standard',
  'Gekozen': 'Selected', 'Cassette': 'Cassette', 'Platenspeler': 'Record player', '■ Stoppen': '■ Stop',
})
const T = window.T || ((s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))

// De goedgekeurde bronnen. Zet je er een bij, zet hem dan ook in frame-src van index.html en vriend-profiel.html.
export const FUNKWHALE = ['open.audio'] // de server van The Funkwhale Collective zelf (vrij gelicentieerde muziek)

const MAX_TITEL = 80
const FW_ID = /^(\d{1,10}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
const SOORT = new Set(['album', 'track'])
const tekst = (s, max) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max)
const entities = s => String(s).replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&quot;/g, '"')
// Wat is er geplakt? Een Funkwhale-link of -insluitcode.
export function leesInvoer(invoer) {
  const t = entities(String(invoer == null ? '' : invoer).trim()).slice(0, 4000)
  if (!t) return { fout: T('Plak eerst een link of code.') }

  // v3: Bandcamp kan niet meer (alleen voor persoonlijk, niet-commercieel gebruik)
  if (/bandcamp/i.test(t)) return { fout: T('Bandcamp kan niet in Stekky. Plak een link van Funkwhale.') }

  // Een iframe-code: neem de src eruit
  const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(t)
  const ruw = src ? src[1] : t
  let u
  try { u = new URL(/^https?:\/\//i.test(ruw) ? ruw : 'https://' + ruw) } catch (e) { return { fout: T('Alleen Funkwhale kan.') } }
  if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password || u.port) return { fout: T('Alleen Funkwhale kan.') }
  const host = u.hostname.toLowerCase().replace(/\.$/, '')

  // Funkwhale: /library/tracks/123, /library/albums/123, of /front/embed.html?type=album&id=123 (ook /embed.html)
  const delen = u.pathname.split('/').filter(Boolean)
  let soort = null, id = null
  if (/^(front\/)?embed\.html$/.test(delen.join('/'))) {
    soort = u.searchParams.get('type'); id = u.searchParams.get('id')
  } else if (delen[0] === 'library' && (delen[1] === 'tracks' || delen[1] === 'albums') && delen.length === 3) {
    soort = delen[1] === 'tracks' ? 'track' : 'album'; id = delen[2]
  } else {
    return { fout: FUNKWHALE.includes(host) ? T('Dit is geen link naar een nummer of album.') : T('Alleen Funkwhale kan.') }
  }
  if (!FUNKWHALE.includes(host)) return { fout: T('Deze Funkwhale-server staat (nog) niet in de lijst: {server}', { server: host }) }
  if (!SOORT.has(soort) || !FW_ID.test(id || '')) return { fout: T('Dit is geen link naar een nummer of album.') }
  return { bron: 'funkwhale', server: host, soort, id }
}

// Uit opslag of van een vriend: altijd netjes. Kapot of niet toegestaan = null.
export function normaliseer(cfg) {
  if (!cfg || typeof cfg !== 'object' || !SOORT.has(cfg.soort)) return null
  const titel = tekst(cfg.titel, MAX_TITEL)
  // v3: een oude Bandcamp-widget is niet meer goed (null)
  if (cfg.bron === 'funkwhale') {
    const server = typeof cfg.server === 'string' ? cfg.server.toLowerCase() : ''
    if (!FUNKWHALE.includes(server) || !FW_ID.test(String(cfg.id || ''))) return null
    const uit = { bron: 'funkwhale', server, soort: cfg.soort, id: String(cfg.id), titel }
    if (SKIN_NAMEN.includes(cfg.skin)) uit.skin = cfg.skin          // v4: alleen bekende skins (komt ook van vrienden)
    return uit
  }
  return null
}

// De speler: link en hoogte (in px).
export function speelUrl(cfg) {
  const c = normaliseer(cfg)
  if (!c) return null
  return {
    src: 'https://' + c.server + '/front/embed.html?&type=' + c.soort + '&id=' + encodeURIComponent(c.id),
    hoogte: c.soort === 'album' ? 330 : 150,
  }
}

// v2: titel, artiest en hoes van Funkwhale, via de API (alleen bij het opslaan, op het toestel van de eigenaar).
// Geeft { titel, plaatje }; wat niet lukt, ontbreekt.
export async function haalInfo(cfg, opties = {}) {
  const c = normaliseer(cfg)
  if (!c || c.bron !== 'funkwhale') return {}
  const d = await haalJson('https://' + c.server + '/api/v1/' + (c.soort === 'album' ? 'albums' : 'tracks') + '/' + encodeURIComponent(c.id) + '/', opties)
  if (!d || typeof d !== 'object') return {}
  const naam = tekst(d.title, MAX_TITEL)
  const credits = Array.isArray(d.artist_credit) ? d.artist_credit.map(x => (x && (x.credit || (x.artist && x.artist.name)) || '') + (x && x.joinphrase || '')).join('') : ''
  const artiest = tekst((d.artist && d.artist.name) || credits, 60)
  const uit = {}
  if (naam) uit.titel = tekst(artiest ? naam + ' – ' + artiest : naam, MAX_TITEL)
  const hoes = (d.cover && d.cover.urls) || (d.album && d.album.cover && d.album.cover.urls) || null
  const adres = hoes && (plaatjeOpServer(hoes.large_square_crop, c.server) || plaatjeOpServer(hoes.medium_square_crop, c.server) || plaatjeOpServer(hoes.original, c.server))
  if (adres) { const p = await maakPlaatje(adres, opties); if (p) uit.plaatje = p }
  return uit
}

const bronNaam = c => c.server
const standaardTitel = c => c.soort === 'album' ? T('Funkwhale-album') : T('Funkwhale-nummer')

// ── kleine hulpjes ──
function el(tag, stijl, inhoud) {
  const e = document.createElement(tag)
  if (stijl) e.style.cssText = stijl
  if (inhoud != null) e.textContent = inhoud
  return e
}
const KNOP = 'border:none;border-radius:10px;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit'
const HOOFDKNOP = KNOP + ';background:var(--knop,#8b3fd1);color:#fff'
const GRIJSKNOP = KNOP + ';background:rgba(255,255,255,0.12);color:#fff'
const VELD = 'width:100%;box-sizing:border-box;background:rgba(255,255,255,0.07);border:0.5px solid var(--border,rgba(255,255,255,0.18));border-radius:8px;padding:8px 10px;color:var(--text,#fff);font-size:13px;font-family:inherit;outline:none'
const stop = f => e => { e.stopPropagation(); f() }

// v4: wat bij een skin hoort (het plaatje en de knoppen zelf komen uit skinmaker.js)
const SKIN_CSS = `.mw-skin{margin:0 auto;max-width:100%}
.mw-sscherm{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1px;padding:0 3cqw;overflow:hidden;container-type:size;pointer-events:none;text-align:center}
.mw-sscherm b{font-size:min(40cqh,8cqw);font-weight:800;line-height:1.15;max-width:100%;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}
.mw-sscherm span{font-size:min(26cqh,5.5cqw);font-weight:600;opacity:.95}
.mw-draai{border-radius:50%;pointer-events:none}
.mw-speelt .mw-draai{animation:mw-rond 2.4s linear infinite}
@keyframes mw-rond{to{transform:rotate(360deg)}}
.mw-skin .sm-knop.mw-speel{border-radius:18%}
.mw-speelt .mw-skin .sm-knop.mw-speel{background:rgba(0,0,0,.72);box-shadow:0 0 14px var(--mw-accent);color:#fff;font-size:5cqw}
.mw-skin .sm-knop.mw-speel{font-size:0}
.mw-skinoptie .mw-standaard{aspect-ratio:2/1;border-radius:9px;background:linear-gradient(160deg,#5b2a86,#2a1240 72%);display:grid;place-items:center;font-size:28px}
@media(prefers-reduced-motion:reduce){.mw-speelt .mw-draai{animation:none}}`
function skinStijlMw() {
  if (document.getElementById('mw-skin-css')) return
  const st = document.createElement('style'); st.id = 'mw-skin-css'; st.textContent = SKIN_CSS
  document.head.append(st)
}

// ── De widget ──
export function tekenMuziekWidget(c, { cfg = null, eigen = false, bewaar = null } = {}) {
  const v = normaliseer(cfg)
  c.querySelectorAll('.mwkaart').forEach(x => x.remove())
  const kaart = el('div', 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;width:100%;height:100%;min-height:120px;text-align:center;position:relative;z-index:2')
  kaart.className = 'mwkaart'
  c.appendChild(kaart)

  function leeg() {
    kaart.textContent = ''
    kaart.appendChild(el('div', 'font-size:30px', '🎧'))
    kaart.appendChild(el('div', 'font-size:13px;color:rgba(255,255,255,0.75)', T('Nog geen muziek')))
    if (eigen && bewaar) {
      const k = el('button', HOOFDKNOP, T('➕ Muziek kiezen'))
      k.className = 'mw-kies'
      k.onclick = stop(invoer)
      kaart.appendChild(k)
    }
  }

  function invoer() {
    kaart.textContent = ''
    kaart.style.alignItems = 'stretch'
    kaart.style.justifyContent = 'flex-start'
    kaart.style.gap = '6px'
    kaart.style.overflowY = 'auto' // past het niet in het vak, dan kun je scrollen (de uitleg valt niet weg)
    const veld = el('textarea', VELD + ';resize:none;min-height:44px;flex-shrink:0')
    veld.className = 'mw-invoer'; veld.rows = 2; veld.autocomplete = 'off'; veld.spellcheck = false
    veld.placeholder = T('Plak een link van Funkwhale')
    if (v) veld.value = 'https://' + v.server + '/library/' + (v.soort === 'album' ? 'albums' : 'tracks') + '/' + v.id
    const titel = el('input', VELD)
    titel.className = 'mw-titel'; titel.maxLength = MAX_TITEL
    titel.placeholder = T('Titel (mag leeg)')
    if (v) titel.value = v.titel
    const melding = el('div', 'font-size:12px;color:#fca5a5;line-height:1.35')
    melding.className = 'mw-melding'
    const uitleg = el('div', 'font-size:11px;color:rgba(255,255,255,0.6);line-height:1.4;text-align:left')
    uitleg.append(el('div', null, T('Funkwhale ({servers}): plak de link van een nummer of album.', { servers: FUNKWHALE.join(', ') })))
    const rij = el('div', 'display:flex;gap:6px;flex-wrap:wrap;justify-content:center')
    const ok = el('button', HOOFDKNOP, T('Opslaan ✓'))
    ok.className = 'mw-opslaan'
    ok.onclick = stop(async () => {
      const r = leesInvoer(veld.value)
      if (r.fout) { melding.textContent = r.fout; return }
      // v2: zelf getypte titel gaat voor; anders die van Funkwhale
      ok.disabled = true; ok.textContent = T('Ophalen…')
      // 31 dec 2026: een ander nummer met nog de titel van het vorige: dan de titel opnieuw ophalen
      const oudeTitel = v && !(r.server === v.server && r.soort === v.soort && String(r.id) === String(v.id)) && tekst(titel.value, MAX_TITEL) === v.titel
      try { await bewaar({ ...r, titel: (oudeTitel ? '' : tekst(titel.value, MAX_TITEL)) || r.titel || '', ...(v?.skin ? { skin: v.skin } : {}) }) }   // v4: de skin blijft
      finally { if (ok.isConnected) { ok.disabled = false; ok.textContent = T('Opslaan ✓') } }
    })
    rij.appendChild(ok)
    if (v) {
      const terug = el('button', GRIJSKNOP, T('Annuleren'))
      terug.onclick = stop(toon)
      const weg = el('button', GRIJSKNOP, T('🗑 Weghalen'))
      weg.className = 'mw-weg'
      weg.onclick = stop(() => bewaar(null))
      rij.append(terug, weg)
    }
    for (const x of [veld, titel]) {
      x.onclick = e => e.stopPropagation()
      x.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && x === titel) ok.click() }
      x.oninput = () => { melding.textContent = '' }
    }
    kaart.append(veld, titel, melding, rij, uitleg)
  }

  function toon() {
    if (v.skin && SKINS[v.skin]) return toonSkin(SKINS[v.skin])
    kaart.textContent = ''
    kaart.classList.remove('mw-speelt')
    kaart.style.justifyContent = 'center'
    kaart.style.alignItems = 'center'
    kaart.style.gap = '8px'
    kaart.style.overflowY = ''
    kaart.appendChild(el('div', 'font-size:28px;line-height:1', '🎧'))
    kaart.appendChild(el('div', 'font-size:15px;font-weight:700;line-height:1.25;word-break:break-word;text-shadow:0 1px 4px rgba(0,0,0,0.7)', v.titel || standaardTitel(v)))
    kaart.appendChild(el('div', 'font-size:12px;color:rgba(255,255,255,0.7)', T('van {bron}', { bron: bronNaam(v) })))
    const rij = el('div', 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center')
    const speel = el('button', HOOFDKNOP + ';padding:9px 18px;font-size:14px', T('▶ Luisteren'))
    speel.className = 'mw-speel'
    speel.onclick = stop(speler)
    rij.appendChild(speel)
    if (eigen && bewaar) {
      const w = el('button', GRIJSKNOP, T('✏️ Wijzigen'))
      w.className = 'mw-wijzig'
      w.onclick = stop(invoer)
      rij.append(w, skinKnopje())
    }
    kaart.appendChild(rij)
    kaart.appendChild(el('div', 'font-size:11px;color:rgba(255,255,255,0.55);line-height:1.35;max-width:300px',
      T('Pas als je op luisteren tikt, maakt je toestel verbinding met {bron}.', { bron: bronNaam(v) })))
  }

  // v4: 🎨 Skin (alleen de eigenaar)
  function skinKnopje() {
    const k = el('button', GRIJSKNOP, T('🎨 Skin'))
    k.className = 'mw-skinknop'
    k.onclick = stop(kiesSkin)
    return k
  }
  function kiesSkin() {
    skinStijlMw()
    kaart.textContent = ''
    kaart.classList.remove('mw-speelt')
    kaart.style.justifyContent = 'flex-start'; kaart.style.alignItems = 'stretch'; kaart.style.gap = '8px'; kaart.style.overflowY = 'auto'
    const balk = el('div', 'display:flex;align-items:center;gap:8px')
    const terug = el('button', GRIJSKNOP, T('Annuleren'))
    terug.onclick = stop(toon)
    balk.append(el('div', 'flex:1;font-size:13px;font-weight:700;text-align:left', T('Kies een skin voor je muziekspeler')), terug)
    const lijst = maakSkinKiezer({
      skins: SKINS, plaatjeVan: skinPlaatje, gekozen: v.skin || '', T,
      klasse: 'mw-skinkeus', optieKlasse: 'mw-skinoptie', standaardKlasse: 'mw-standaard',
      opKies: naam => { const nieuw = { ...v }; if (naam) nieuw.skin = naam; else delete nieuw.skin; bewaar(nieuw) },
    })
    lijst.querySelector('.mw-standaard')?.append('🎧')
    kaart.append(balk, lijst)
  }

  // v4: de muziekspeler met een skin: het plaatje, het schermpje met de titel, ▶ en de delen die draaien
  function toonSkin(sk) {
    skinStijlMw()
    kaart.textContent = ''
    kaart.classList.remove('mw-speelt')
    kaart.style.justifyContent = 'flex-start'; kaart.style.alignItems = 'stretch'; kaart.style.gap = '6px'; kaart.style.overflowY = 'auto'
    kaart.style.setProperty('--mw-accent', sk.accent)
    const plaatje = skinPlaatje(v.skin)
    const vlak = maakSkinVlak(sk, plaatje, { klasse: 'mw-skin' })
    const scherm = plek(el('div'), sk.scherm)
    scherm.className = 'mw-sscherm'
    const titel = el('b', 'color:' + sk.tekst, v.titel || standaardTitel(v))
    scherm.append(titel, el('span', 'color:' + sk.sub, T('van {bron}', { bron: bronNaam(v) })))
    const draai = (sk.draai || []).map(r => { const d = stukVanPlaatje(plek(el('div'), r), r, plaatje); d.className = 'mw-draai'; return d })
    let f = null
    const speel = skinKnop(sk.speel, { klasse: 'mw-speel', label: T('▶ Luisteren'), doe: () => (f ? uit() : aan()) })
    speel.setAttribute('aria-pressed', 'false')
    vlak.append(...draai, scherm, speel)
    kaart.appendChild(vlak)
    const uitleg = el('div', 'font-size:11px;color:rgba(255,255,255,0.55);line-height:1.35;text-align:center',
      T('Pas als je op luisteren tikt, maakt je toestel verbinding met {bron}.', { bron: bronNaam(v) }))
    kaart.appendChild(uitleg)
    if (eigen && bewaar) {
      const rij = el('div', 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center')
      const w = el('button', GRIJSKNOP, T('✏️ Wijzigen'))
      w.className = 'mw-wijzig'
      w.onclick = stop(invoer)
      rij.append(w, skinKnopje())
      kaart.appendChild(rij)
    }
    function aan() {
      f = maakSpeler(); if (!f) return
      vlak.after(f)
      kaart.classList.add('mw-speelt')
      speel.textContent = '■'; speel.setAttribute('aria-pressed', 'true'); speel.setAttribute('aria-label', T('■ Stoppen'))
      uitleg.hidden = true
    }
    function uit() {
      f?.remove(); f = null                                     // speler weg = verbinding weg
      kaart.classList.remove('mw-speelt')
      speel.textContent = ''; speel.setAttribute('aria-pressed', 'false'); speel.setAttribute('aria-label', T('▶ Luisteren'))
      uitleg.hidden = false
    }
  }

  // De Funkwhale-speler (pas hier wordt er iets van buiten geladen)
  function maakSpeler() {
    const s = speelUrl(v)
    if (!s) return null
    const f = document.createElement('iframe')
    f.className = 'mw-speler'
    f.title = v.titel || standaardTitel(v)
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin')
    f.setAttribute('allow', 'autoplay')
    f.setAttribute('referrerpolicy', 'no-referrer')
    f.style.cssText = 'flex-shrink:0;width:100%;height:' + s.hoogte + 'px;border:0;border-radius:10px;background:#1a0a2e'
    f.src = s.src
    return f
  }

  // Pas hier wordt er iets van buiten geladen
  function speler() {
    const s = speelUrl(v)
    if (!s) return
    kaart.textContent = ''
    kaart.style.justifyContent = 'flex-start'
    kaart.appendChild(maakSpeler())
    const dicht = el('button', GRIJSKNOP + ';padding:6px 12px;font-size:12px', T('✕ Stoppen'))
    dicht.className = 'mw-stop'
    dicht.onclick = stop(toon) // speler weg = verbinding weg
    kaart.appendChild(dicht)
  }

  if (v) toon()
  else leeg()
}
