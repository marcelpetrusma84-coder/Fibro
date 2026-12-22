// beginscherm.js (v248, 31 okt 2026): uitleg met tekeningen om Fibro op het beginscherm te zetten.
// Gebruikt door Home (menu: 📲 Fibro als app installeren, en de tip voor iPhone-gebruikers in Safari) en Profiel
// (Meldingen aanzetten: op de iPhone kan dat alleen als Fibro op het beginscherm staat).
//
// iPhone: de knoppen in Safari verschillen per iOS-versie (gecontroleerd 31 okt 2026):
//   iOS 27: de knop rechts naast het adres opent nu de tabbladen; Delen zit onder het knopje links naast het adres,
//           of houd je vinger op de adresbalk (Cult of Mac, "Safari in iOS 27").
//   iOS 26: ••• rechts naast het adres > Deel (MacRumors, "iOS 26: Add Web App or Bookmark to iPhone Home Screen").
//   ouder:  de deelknop (vierkantje met pijl) in de balk onderaan.
//   Daarna overal: Zet op beginscherm > Open als webapp aan > Voeg toe.
// De versie komt uit 'Version/27' in de browsergegevens van Safari; je kunt ook zelf een andere versie kiezen.
// De tekeningen zijn vereenvoudigd: ze laten zien wáár je tikt, niet hoe elk scherm er precies uitziet.
const T = window.T || ((s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))

// De Engelse teksten van de stappen per browser staan hier en niet in taal-en.js: zo laadt niet iedereen ze op elke pagina
Object.assign(window.FIBRO_EN = window.FIBRO_EN || {}, {
  "📲 Stekky installeren": "📲 Install {app}",
  "Jouw browser:": "Your browser:",
  "Klopt dit niet? Kies een ander toestel of een andere browser": "Not right? Choose another device or browser",
  "Andere": "Other",
  "Pagina toevoegen aan": "Add page to",
  "Toevoegen aan telefoon": "Add to phone",
  "Toevoegen aan startscherm": "Add to Home screen",
  "Lukt het niet, of zie je dit niet? Open Stekky dan in <b>Chrome</b> of <b>Edge</b>.": "Doesn't work, or can't find it? Open {app} in <b>Chrome</b> or <b>Edge</b>.",
  "Tik op <b>Installeren</b> of <b>Toevoegen</b>.": "Tap <b>Install</b> or <b>Add</b>.",
  "Je bekijkt Stekky nu binnen een andere app. Daar kun je niet installeren. Tik op <b>⋮</b> of <b>•••</b> en kies <b>Openen in browser</b>.": "You are viewing {app} inside another app, where installing isn't possible. Tap <b>⋮</b> or <b>•••</b> and choose <b>Open in browser</b>.",
  "Tik daarna in je browser weer op <b>Stekky installeren</b>.": "Then tap <b>Install {app}</b> again in your browser.",
  "Zie je een <b>installeerknopje</b> in de adresbalk? Tik daarop. Anders: tik rechtsonder op <b>☰</b>.": "See an <b>install button</b> in the address bar? Tap it. Otherwise tap <b>☰</b> at the bottom right.",
  "Tik op <b>Pagina toevoegen aan</b> en kies <b>Startscherm</b>.": "Tap <b>Add page to</b> and choose <b>Home screen</b>.",
  "Tik in Firefox naast de adresbalk op <b>⋮</b> (drie puntjes).": "In Firefox, tap <b>⋮</b> (three dots) next to the address bar.",
  "Tik op <b>Installeren</b>. Zie je dat niet? Tik op <b>Meer</b> en dan op <b>Toevoegen aan startscherm</b>.": "Tap <b>Install</b>. Don't see it? Tap <b>More</b>, then <b>Add to Home screen</b>.",
  "Tik in Edge onderaan op het <b>menu</b> (streepjes of puntjes).": "In Edge, tap the <b>menu</b> at the bottom (lines or dots).",
  "Tik op <b>Toevoegen aan telefoon</b> of <b>App installeren</b>. Zie je het niet? Veeg dan door het menu.": "Tap <b>Add to phone</b> or <b>Install app</b>. Don't see it? Swipe through the menu.",
  "Tik in Opera naast de adresbalk op <b>⋮</b> (drie puntjes).": "In Opera, tap <b>⋮</b> (three dots) next to the address bar.",
  "Tik op <b>Toevoegen aan</b> en kies <b>Startscherm</b>.": "Tap <b>Add to</b> and choose <b>Home screen</b>.",
  "Tik in Brave op <b>⋮</b> (drie puntjes, meestal rechtsonder).": "In Brave, tap <b>⋮</b> (three dots, usually at the bottom right).",
  "Open het <b>menu</b> van je browser (vaak drie puntjes of streepjes).": "Open your browser's <b>menu</b> (often three dots or lines).",
  "Kies <b>App installeren</b>, <b>Installeren</b> of <b>Toevoegen aan startscherm</b>.": "Choose <b>Install app</b>, <b>Install</b> or <b>Add to Home screen</b>.",
  "Klik rechts in de adresbalk op het <b>installeerknopje</b> (schermpje met een pijl).": "Click the <b>install button</b> (a screen with an arrow) at the right of the address bar.",
  "Klik op <b>Installeren</b>. Stekky opent dan in een eigen venster.": "Click <b>Install</b>. {app} then opens in its own window.",
  "Rechtsklik onderin op het Stekky-icoon en kies <b>Vastmaken aan taakbalk</b>. Dan staat Stekky altijd klaar.": "Right-click the {app} icon at the bottom and choose <b>Pin to taskbar</b>, so {app} is always within reach.",
  "Zie je het knopje niet? Klik op <b>•••</b>, dan <b>Meer hulpprogramma’s</b>, <b>Apps</b> en <b>Deze site als app installeren</b>.": "Don't see the button? Click <b>•••</b>, then <b>More tools</b>, <b>Apps</b> and <b>Install this site as an app</b>.",
  "Zie je het knopje niet? Open het <b>menu</b>, kies <b>Opslaan en delen</b> en dan <b>Stekky installeren</b>.": "Don't see the button? Open the <b>menu</b>, choose <b>Save and share</b>, then <b>Install {app}</b>.",
  "Klik rechts in de adresbalk op <b>Installeren</b>.": "Click <b>Install</b> at the right of the address bar.",
  "Zie je het niet? Rechtsklik bovenin op het <b>tabblad</b>, kies <b>Progressive Web Apps</b> en dan <b>Stekky installeren</b>.": "Don't see it? Right-click the <b>tab</b> at the top, choose <b>Progressive Web Apps</b>, then <b>Install {app}</b>.",
  "Windows: klik rechts in de adresbalk op het knopje <b>Tabblad aan taakbalk toevoegen</b>.": "Windows: click the <b>Add tab to taskbar</b> button at the right of the address bar.",
  "Stekky krijgt een eigen venster en een icoon op je taakbalk.": "{app} gets its own window and an icon on your taskbar.",
  "Mac of Linux, of zie je het knopje niet? Open Stekky dan in <b>Chrome</b> of <b>Edge</b>.": "Mac or Linux, or don't see the button? Open {app} in <b>Chrome</b> or <b>Edge</b>.",
  "Klik bovenin in de menubalk op <b>Archief</b> en kies <b>Voeg toe aan Dock</b>.": "In the menu bar at the top, click <b>File</b> and choose <b>Add to Dock</b>.",
  "Klik op <b>Voeg toe</b>. Stekky staat nu in je Dock.": "Click <b>Add</b>. {app} is now in your Dock.",
  "Log in de app opnieuw in. Die heeft eigen opslag, dus zet ook je sleutel terug.": "Log in again in the app. It has its own storage, so restore your key as well.",
  "Zie je het niet? Dit werkt vanaf macOS Sonoma (14). Op een oudere Mac gebruik je <b>Chrome</b> of <b>Edge</b>.": "Don't see it? This works from macOS Sonoma (14). On an older Mac, use <b>Chrome</b> or <b>Edge</b>.",
  "Opera op de computer kan websites niet als app installeren. Open Stekky in <b>Chrome</b> of <b>Edge</b> en klik daar op <b>Stekky installeren</b>.": "Opera on a computer can't install websites as apps. Open {app} in <b>Chrome</b> or <b>Edge</b> and click <b>Install {app}</b> there.",
  "Open het <b>menu</b> van je browser en zoek <b>App installeren</b>.": "Open your browser's <b>menu</b> and look for <b>Install app</b>.",
  "Zie je het knopje niet? Klik op <b>⋮</b>, dan <b>Casten, opslaan en delen</b> en <b>Pagina installeren als app</b>.": "Don't see the button? Click <b>⋮</b>, then <b>Cast, save and share</b> and <b>Install page as app</b>.",
})

export function toestel() {
  const ua = navigator.userAgent || ''
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const android = !ios && /Android/.test(ua)
  let app = false
  try { app = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true } catch (e) {}
  const v = ua.match(/Version\/(\d+)/)
  const safari = ios && v ? Number(v[1]) : 0
  const iosVersie = !ios ? null : safari >= 27 ? 'ios27' : safari === 26 || !safari ? 'ios26' : 'ouder'
  const anderBrowser = ios && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)
  return { ios, android, app, iosVersie, anderBrowser }
}

// v5 (21 dec 2026, Marcel): "voor alle bekende browsers op Android en op de pc". Welke browser is dit?
// Een browser binnen een andere app (Instagram, Facebook, ...) kan niets installeren: 'inapp'.
// Vivaldi (en soms Brave) doet zich voor als Chrome; de knoppen lijken daar genoeg op, en je kunt zelf kiezen.
export function browserSoort(nav = navigator) {
  const ua = nav.userAgent || ''
  if (/; wv\)|FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Snapchat|LinkedInApp/i.test(ua)) return 'inapp'
  if (/SamsungBrowser\//.test(ua)) return 'samsung'
  if (/EdgA?\//.test(ua)) return 'edge'
  if (/OPR\/|OPX\/|Opera/.test(ua)) return 'opera'
  if (/Vivaldi\//.test(ua)) return 'vivaldi'
  if (/Firefox\//.test(ua)) return 'firefox'
  if (nav.brave) return 'brave'
  if (/DuckDuckGo\/|Ddg\//.test(ua)) return 'anders'
  if (/Chrome\//.test(ua)) return 'chrome'
  if (/Macintosh/.test(ua) && /Version\/\d+.*Safari\//.test(ua)) return 'safari'
  return 'anders'
}
const BROWSERS = {
  android: [['chrome', 'Chrome'], ['samsung', 'Samsung Internet'], ['firefox', 'Firefox'], ['edge', 'Edge'], ['opera', 'Opera'], ['brave', 'Brave']],
  computer: [['chrome', 'Chrome'], ['edge', 'Edge'], ['firefox', 'Firefox'], ['safari', 'Safari (Mac)'], ['opera', 'Opera'], ['brave', 'Brave'], ['vivaldi', 'Vivaldi']],
}

// Eén tik (startpagina, Over Stekky): kan de browser het zelf vragen, dan meteen die vraag; anders de uitleg.
// Geeft 'geinstalleerd', 'geweigerd' (niets meer doen) of 'uitleg' terug.
export async function installeerOfUitleg(opties = {}) {
  const vraag = window.StekkyInstall
  if (vraag && vraag.beschikbaar()) {
    try { return await vraag.open() ? 'geinstalleerd' : 'geweigerd' } catch (e) {}
  }
  openBeginschermUitleg(opties)
  return 'uitleg'
}

// Maak van een knop een installeerknop. Verborgen als Stekky al als app draait.
// melding: het element voor "Stekky is geïnstalleerd" (de knop gaat dan weg).
export function maakInstalleerKnop(knop, { melding = null, houder = knop, reden = '' } = {}) {
  let app = toestel().app
  try { app = app || !!(window.FibroApk && window.FibroApk.inApp()) } catch (e) {}
  if (app) return false
  const klaar = () => {
    knop.hidden = true
    houder.hidden = true
    if (melding) { melding.hidden = false; melding.textContent = T('Stekky is geïnstalleerd. Kijk op je beginscherm of in het appmenu naar het nieuwe icoon.') }
  }
  window.addEventListener('stekky-app-geinstalleerd', klaar)
  knop.addEventListener('click', async () => {
    if (knop.disabled) return
    knop.disabled = true
    try { if (await installeerOfUitleg({ reden }) === 'geinstalleerd') klaar() } finally { knop.disabled = false }
  })
  houder.hidden = false
  return true
}

// Op de iPhone werken meldingen alleen in de app op het beginscherm (Safari zelf heeft geen PushManager)
export function iphoneZonderApp() {
  const t = toestel()
  return t.ios && !t.app
}

// ── Tekeningen (SVG). Kleuren: lichte telefoon (zoals Safari standaard), paars = waar je tikt ──
const PAARS = '#c084fc'
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
function scherm(inhoud, h = 150) {
  // het onderste of bovenste stuk van een telefoon, 200 breed
  return `<svg viewBox="0 0 200 ${h}" width="100%" style="max-width:240px;display:block;margin:6px auto 0" role="img" aria-hidden="true">
    <rect x="4" y="4" width="192" height="${h - 8}" rx="22" fill="#f2f2f7" stroke="#3b2f55" stroke-width="5"/>${inhoud}</svg>`
}
const tik = (x, y, r = 15) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${PAARS}" stroke-width="3.5"/><circle cx="${x}" cy="${y}" r="${r + 7}" fill="none" stroke="${PAARS}" stroke-width="1.5" opacity="0.5"/>`
const vinger = (x, y) => `<text x="${x}" y="${y}" font-size="22" text-anchor="middle">\u{1F446}</text>`
const tekst = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-family="-apple-system,system-ui,sans-serif" font-size="${o.g || 10}" fill="${o.k || '#1c1c1e'}" font-weight="${o.w || 400}" text-anchor="${o.a || 'start'}">${esc(t)}</text>`
const deelIcoon = (x, y, k = '#0a84ff') => `<g stroke="${k}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${x - 5} ${y - 2} h-2 v10 h14 v-10 h-2"/><path d="M${x} ${y + 3} v-12 M${x - 4} ${y - 5} l4 -4 4 4"/></g>`
const plusIcoon = (x, y) => `<g stroke="#1c1c1e" stroke-width="1.5" fill="none"><rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3.5"/><path d="M${x} ${y - 4} v8 M${x - 4} ${y} h8"/></g>`
const fibroIcoon = (x, y, s = 30) => `<image href="icon-192.png?v=5" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" clip-path="inset(0 round ${s * 0.22}px)"/>`

// De adresbalk van Safari onderaan, per versie (y = midden van de balk)
function safariBalk(versie, y = 118) {
  const pil = `<rect x="44" y="${y - 13}" width="112" height="26" rx="13" fill="#fff" stroke="#d1d1d6"/>${tekst(100, y + 3.5, 'stekky.online', { a: 'middle', g: 11, k: '#3a3a3c' })}`
  if (versie === 'ouder') {
    // een rij knoppen onder het adres: < > deel boek tabs
    return `<rect x="10" y="${y - 40}" width="180" height="26" rx="13" fill="#fff" stroke="#d1d1d6"/>${tekst(100, y - 23.5, 'stekky.online', { a: 'middle', g: 11, k: '#3a3a3c' })}
      ${tekst(28, y + 5, '‹', { a: 'middle', g: 20, k: '#0a84ff' })}${tekst(62, y + 5, '›', { a: 'middle', g: 20, k: '#c7c7cc' })}
      ${deelIcoon(100, y + 1)}
      <g stroke="#0a84ff" stroke-width="1.6" fill="none"><path d="M131 ${y - 5} q6 -2 8 1 q2 -3 8 -1 v12 q-6 -2 -8 1 q-2 -3 -8 -1z"/><rect x="164" y="${y - 6}" width="10" height="10" rx="2"/><rect x="167" y="${y - 9}" width="10" height="10" rx="2"/></g>`
  }
  const links = versie === 'ios27'
    ? `<g stroke="#3a3a3c" stroke-width="1.5" fill="none"><rect x="15" y="${y - 8}" width="13" height="16" rx="2.5"/><path d="M18 ${y - 3} h7 M18 ${y + 1} h7 M18 ${y + 5} h5"/></g>`
    : tekst(22, y + 6, '‹', { a: 'middle', g: 22, k: '#3a3a3c' })
  const rechts = versie === 'ios27'
    ? `<g stroke="#3a3a3c" stroke-width="1.5" fill="none"><rect x="172" y="${y - 6}" width="11" height="11" rx="2.5"/><rect x="175" y="${y - 9}" width="11" height="11" rx="2.5"/></g>`
    : `<circle cx="179" cy="${y}" r="13" fill="#fff" stroke="#d1d1d6"/>${tekst(179, y + 4, '•••', { a: 'middle', g: 10, k: '#3a3a3c', w: 700 })}`
  return links + pil + rechts
}

const TEKENING = {
  // iPhone, stap 1 per versie
  ios27_1: () => scherm(`${tekst(100, 40, 'stekky.online', { a: 'middle', g: 12, k: '#8e8e93' })}${safariBalk('ios27')}${tik(100, 118, 18)}${vinger(112, 146)}`, 160),
  ios26_1: () => scherm(`${tekst(100, 40, 'stekky.online', { a: 'middle', g: 12, k: '#8e8e93' })}${safariBalk('ios26')}${tik(179, 118)}${vinger(186, 150)}`, 160),
  ouder_1: () => scherm(`${tekst(100, 40, 'stekky.online', { a: 'middle', g: 12, k: '#8e8e93' })}${safariBalk('ouder')}${tik(100, 118)}${vinger(108, 150)}`, 160),
  // iPhone, stap 2: het menuutje met Deel
  menu: (versie) => scherm(`<rect x="${versie === 'ios27' ? 30 : 70}" y="18" width="116" height="78" rx="12" fill="#fff" stroke="#d1d1d6"/>
    ${[T('Kopieer'), T('Deel'), T('Voeg bladwijzer toe')].map((r, i) => (i ? `<line x1="${versie === 'ios27' ? 30 : 70}" x2="${versie === 'ios27' ? 146 : 186}" y1="${18 + i * 26}" y2="${18 + i * 26}" stroke="#e5e5ea"/>` : '') +
      tekst((versie === 'ios27' ? 30 : 70) + 12, 35 + i * 26, r, { g: 10.5, w: i === 1 ? 700 : 400 }) + (i === 1 ? deelIcoon((versie === 'ios27' ? 30 : 70) + 102, 31 + i * 26, '#1c1c1e') : '')).join('')}
    <rect x="${versie === 'ios27' ? 32 : 72}" y="46" width="112" height="24" rx="7" fill="none" stroke="${PAARS}" stroke-width="3"/>
    ${safariBalk(versie, 128)}`, 160),
  // iPhone, stap 3: het deelmenu met Zet op beginscherm
  delen: () => scherm(`<rect x="14" y="14" width="172" height="120" rx="14" fill="#fff" stroke="#d1d1d6"/>
    ${fibroIcoon(36, 34, 22)}${tekst(54, 31, 'Stekky', { g: 10.5, w: 700 })}${tekst(54, 43, 'stekky.online', { g: 8.5, k: '#8e8e93' })}
    <line x1="14" x2="186" y1="54" y2="54" stroke="#e5e5ea"/>
    ${tekst(26, 72, T('Kopieer'), { g: 10.5 })}<line x1="14" x2="186" y1="80" y2="80" stroke="#e5e5ea"/>
    ${tekst(26, 98, T('Voeg toe aan leeslijst'), { g: 10.5 })}<line x1="14" x2="186" y1="106" y2="106" stroke="#e5e5ea"/>
    ${tekst(26, 124, T('Zet op beginscherm'), { g: 10.5, w: 700 })}${plusIcoon(168, 120)}
    <rect x="17" y="108" width="166" height="23" rx="7" fill="none" stroke="${PAARS}" stroke-width="3"/>
    ${tekst(100, 146, '↓ ' + T('scrol omlaag als je het niet ziet'), { a: 'middle', g: 8.5, k: '#8e8e93' })}`, 156),
  // iPhone, stap 4: Open als webapp aan, Voeg toe
  toevoegen: () => scherm(`${tekst(24, 30, T('Annuleer'), { g: 10.5, k: '#0a84ff' })}
    ${tekst(178, 30, T('Voeg toe'), { a: 'end', g: 10.5, k: '#0a84ff', w: 700 })}<rect x="128" y="15" width="57" height="21" rx="10.5" fill="none" stroke="${PAARS}" stroke-width="3"/>${vinger(170, 58)}
    <rect x="14" y="44" width="172" height="44" rx="12" fill="#fff"/>${fibroIcoon(38, 66, 28)}${tekst(60, 63, 'Stekky', { g: 11, w: 600 })}${tekst(60, 76, 'stekky.online', { g: 8.5, k: '#8e8e93' })}
    <rect x="14" y="96" width="172" height="32" rx="12" fill="#fff"/>${tekst(26, 116, T('Open als webapp'), { g: 10.5 })}
    <rect x="148" y="103" width="30" height="18" rx="9" fill="#34c759"/><circle cx="169" cy="112" r="7.5" fill="#fff"/>
    <rect x="144" y="99" width="38" height="26" rx="13" fill="none" stroke="${PAARS}" stroke-width="2.5" stroke-dasharray="4 3"/>`, 140),
  // stap 5: het icoon op het beginscherm
  icoon: () => scherm(`${[0, 1, 2, 3].map((k) => [0, 1].map((r) => (k === 1 && r === 1) ? '' :
      `<rect x="${24 + k * 42}" y="${22 + r * 52}" width="30" height="30" rx="7" fill="${['#ffd60a', '#30d158', '#0a84ff', '#ff453a', '#bf5af2', '#64d2ff', '#ff9f0a', '#5e5ce6'][k + r * 4]}" opacity="0.55"/>`).join('')).join('')}
    ${fibroIcoon(81, 89, 30)}${tik(81, 89, 19)}${tekst(81, 126, 'Stekky', { a: 'middle', g: 9.5, w: 600 })}${vinger(112, 128)}`, 140),
  // Android (Chrome): ⋮ rechtsboven, App installeren, Installeren
  android_1: () => scherm(`<rect x="14" y="16" width="146" height="26" rx="13" fill="#fff" stroke="#d1d1d6"/>${tekst(30, 33, 'stekky.online', { g: 11, k: '#3a3a3c' })}
    ${tekst(177, 34, '⋮', { a: 'middle', g: 20, k: '#3a3a3c', w: 700 })}${tik(177, 29)}${vinger(170, 72)}
    ${tekst(100, 100, 'Stekky', { a: 'middle', g: 13, k: '#8e8e93' })}`, 130),
  android_2: () => scherm(`<rect x="60" y="14" width="128" height="104" rx="10" fill="#fff" stroke="#d1d1d6"/>
    ${[T('Nieuw tabblad'), T('Bladwijzers'), T('App installeren'), T('Delen…')].map((r, i) => tekst(72, 35 + i * 24, r, { g: 10.5, w: i === 2 ? 700 : 400 })).join('')}
    <rect x="63" y="70" width="122" height="22" rx="7" fill="none" stroke="${PAARS}" stroke-width="3"/>`, 130),
  android_3: () => scherm(`<rect x="22" y="22" width="156" height="92" rx="16" fill="#fff" stroke="#d1d1d6"/>
    ${fibroIcoon(46, 50, 26)}${tekst(66, 47, T('App installeren'), { g: 11, w: 700 })}${tekst(66, 60, 'Stekky', { g: 9.5, k: '#8e8e93' })}
    ${tekst(84, 98, T('Annuleren'), { a: 'middle', g: 10.5, k: '#5e5ce6' })}${tekst(140, 98, T('Installeren'), { a: 'middle', g: 10.5, k: '#5e5ce6', w: 700 })}${tik(140, 94, 17)}`, 136),
  // Android, andere browsers: een menu met één regel die je nodig hebt
  android_menu: (regel) => scherm(`<rect x="22" y="14" width="156" height="104" rx="10" fill="#fff" stroke="#d1d1d6"/>
    ${[T('Nieuw tabblad'), T('Bladwijzers'), regel, T('Delen…')].map((r, i) => tekst(34, 35 + i * 24, r, { g: 10, w: i === 2 ? 700 : 400 })).join('')}
    <rect x="25" y="70" width="150" height="22" rx="7" fill="none" stroke="${PAARS}" stroke-width="3"/>`, 130),
  // Android: het menuknopje onderaan rechts (Samsung Internet: ☰)
  android_onder: () => scherm(`${tekst(100, 46, 'Stekky', { a: 'middle', g: 13, k: '#8e8e93' })}<line x1="8" x2="192" y1="82" y2="82" stroke="#d1d1d6"/>
    ${tekst(30, 108, '‹', { a: 'middle', g: 20, k: '#3a3a3c' })}${tekst(70, 108, '›', { a: 'middle', g: 20, k: '#c7c7cc' })}
    <g stroke="#3a3a3c" stroke-width="2.2" stroke-linecap="round"><path d="M163 97 h14 M163 102 h14 M163 107 h14"/></g>${tik(170, 102)}`, 136),
  // Computer: het installeerknopje rechts in de adresbalk
  pc_balk: () => `<svg viewBox="0 0 300 110" width="100%" style="max-width:340px;display:block;margin:6px auto 0" role="img" aria-hidden="true">
    <rect x="4" y="4" width="292" height="102" rx="10" fill="#f2f2f7" stroke="#3b2f55" stroke-width="5"/>
    <rect x="18" y="26" width="236" height="26" rx="13" fill="#fff" stroke="#d1d1d6"/>${tekst(32, 43, 'stekky.online', { g: 11, k: '#3a3a3c' })}
    <g stroke="#3a3a3c" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M235 34 h-9 v10 h14 v-4 M230 47 h6 M238 31 v7 M235 36 l3 3 3 -3"/></g>
    ${tekst(275, 45, '⋮', { a: 'middle', g: 18, k: '#3a3a3c', w: 700 })}${tik(233, 39, 14)}${tekst(150, 84, 'Stekky', { a: 'middle', g: 13, k: '#8e8e93' })}</svg>`,
}

// De stappen per toestel; elke stap: [tekst (mag <b> bevatten), tekening]
function stappenIphone(versie) {
  const eerste = {
    ios27: [T('Houd je vinger op de <b>adresbalk</b> onderaan in Safari. (Of tik op het knopje <b>links</b> naast het adres.)'), TEKENING.ios27_1()],
    ios26: [T('Tik in Safari rechts naast het adres op <b>•••</b>.'), TEKENING.ios26_1()],
    ouder: [T('Tik onderaan in Safari op de <b>deelknop</b> (vierkantje met een pijl omhoog).'), TEKENING.ouder_1()],
  }[versie]
  return [
    eerste,
    ...(versie === 'ouder' ? [] : [[T('Tik op <b>Deel</b>.'), TEKENING.menu(versie)]]),
    [T('Tik op <b>Zet op beginscherm</b>. Zie je het niet? Scrol dan omlaag.'), TEKENING.delen()],
    [T('Laat <b>Open als webapp</b> aan staan (groen) en tik rechtsboven op <b>Voeg toe</b>.'), TEKENING.toevoegen()],
    [T('Klaar! Open Stekky voortaan via het <b>nieuwe icoon</b> op je beginscherm.'), TEKENING.icoon()],
  ]
}
const klaarStap = () => [T('Klaar! Open Stekky voortaan via het <b>nieuwe icoon</b>.'), TEKENING.icoon()]
const andereBrowser = () => [T('Lukt het niet, of zie je dit niet? Open Stekky dan in <b>Chrome</b> of <b>Edge</b>.'), '']
function stappenAndroid(browser = 'chrome') {
  const bevestig = [T('Tik op <b>Installeren</b> of <b>Toevoegen</b>.'), TEKENING.android_3()]
  const start = T('Toevoegen aan startscherm')
  if (browser === 'inapp') return [
    [T('Je bekijkt Stekky nu binnen een andere app. Daar kun je niet installeren. Tik op <b>⋮</b> of <b>•••</b> en kies <b>Openen in browser</b>.'), ''],
    [T('Tik daarna in je browser weer op <b>Stekky installeren</b>.'), ''],
  ]
  if (browser === 'samsung') return [
    [T('Zie je een <b>installeerknopje</b> in de adresbalk? Tik daarop. Anders: tik rechtsonder op <b>☰</b>.'), TEKENING.android_onder()],
    [T('Tik op <b>Pagina toevoegen aan</b> en kies <b>Startscherm</b>.'), TEKENING.android_menu(T('Pagina toevoegen aan'))],
    bevestig, klaarStap(),
  ]
  if (browser === 'firefox') return [
    [T('Tik in Firefox naast de adresbalk op <b>⋮</b> (drie puntjes).'), TEKENING.android_1()],
    [T('Tik op <b>Installeren</b>. Zie je dat niet? Tik op <b>Meer</b> en dan op <b>Toevoegen aan startscherm</b>.'), TEKENING.android_menu(T('Installeren'))],
    bevestig, klaarStap(),
  ]
  if (browser === 'edge') return [
    [T('Tik in Edge onderaan op het <b>menu</b> (streepjes of puntjes).'), TEKENING.android_onder()],
    [T('Tik op <b>Toevoegen aan telefoon</b> of <b>App installeren</b>. Zie je het niet? Veeg dan door het menu.'), TEKENING.android_menu(T('Toevoegen aan telefoon'))],
    bevestig, klaarStap(),
  ]
  if (browser === 'opera') return [
    [T('Tik in Opera naast de adresbalk op <b>⋮</b> (drie puntjes).'), TEKENING.android_1()],
    [T('Tik op <b>Toevoegen aan</b> en kies <b>Startscherm</b>.'), TEKENING.android_menu(start)],
    bevestig, klaarStap(), andereBrowser(),
  ]
  if (browser === 'brave') return [
    [T('Tik in Brave op <b>⋮</b> (drie puntjes, meestal rechtsonder).'), ''],
    [T('Tik op <b>App installeren</b> (of <b>Toevoegen aan startscherm</b>).'), TEKENING.android_2()],
    bevestig, klaarStap(),
  ]
  if (browser === 'anders') return [
    [T('Open het <b>menu</b> van je browser (vaak drie puntjes of streepjes).'), ''],
    [T('Kies <b>App installeren</b>, <b>Installeren</b> of <b>Toevoegen aan startscherm</b>.'), TEKENING.android_menu(start)],
    klaarStap(), andereBrowser(),
  ]
  return [
    [T('Tik in Chrome rechtsboven op <b>⋮</b> (drie puntjes).'), TEKENING.android_1()],
    [T('Tik op <b>App installeren</b> (of <b>Toevoegen aan startscherm</b>).'), TEKENING.android_2()],
    [T('Tik op <b>Installeren</b>.'), TEKENING.android_3()],
    klaarStap(),
  ]
}

function stappenComputer(browser = 'chrome') {
  const balk = [T('Klik rechts in de adresbalk op het <b>installeerknopje</b> (schermpje met een pijl).'), TEKENING.pc_balk()]
  const bevestig = [T('Klik op <b>Installeren</b>. Stekky opent dan in een eigen venster.'), '']
  const vast = [T('Rechtsklik onderin op het Stekky-icoon en kies <b>Vastmaken aan taakbalk</b>. Dan staat Stekky altijd klaar.'), '']
  if (browser === 'edge') return [balk, [T('Zie je het knopje niet? Klik op <b>•••</b>, dan <b>Meer hulpprogramma’s</b>, <b>Apps</b> en <b>Deze site als app installeren</b>.'), ''], bevestig, vast]
  if (browser === 'brave') return [balk, [T('Zie je het knopje niet? Open het <b>menu</b>, kies <b>Opslaan en delen</b> en dan <b>Stekky installeren</b>.'), ''], bevestig, vast]
  if (browser === 'vivaldi') return [
    [T('Klik rechts in de adresbalk op <b>Installeren</b>.'), TEKENING.pc_balk()],
    [T('Zie je het niet? Rechtsklik bovenin op het <b>tabblad</b>, kies <b>Progressive Web Apps</b> en dan <b>Stekky installeren</b>.'), ''], bevestig, vast]
  if (browser === 'firefox') return [
    [T('Windows: klik rechts in de adresbalk op het knopje <b>Tabblad aan taakbalk toevoegen</b>.'), TEKENING.pc_balk()],
    [T('Stekky krijgt een eigen venster en een icoon op je taakbalk.'), ''],
    [T('Mac of Linux, of zie je het knopje niet? Open Stekky dan in <b>Chrome</b> of <b>Edge</b>.'), '']]
  if (browser === 'safari') return [
    [T('Klik bovenin in de menubalk op <b>Archief</b> en kies <b>Voeg toe aan Dock</b>.'), ''],
    [T('Klik op <b>Voeg toe</b>. Stekky staat nu in je Dock.'), ''],
    [T('Log in de app opnieuw in. Die heeft eigen opslag, dus zet ook je sleutel terug.'), ''],
    [T('Zie je het niet? Dit werkt vanaf macOS Sonoma (14). Op een oudere Mac gebruik je <b>Chrome</b> of <b>Edge</b>.'), '']]
  if (browser === 'opera') return [
    [T('Opera op de computer kan websites niet als app installeren. Open Stekky in <b>Chrome</b> of <b>Edge</b> en klik daar op <b>Stekky installeren</b>.'), '']]
  if (browser === 'anders' || browser === 'inapp') return [
    [T('Open het <b>menu</b> van je browser en zoek <b>App installeren</b>.'), ''], andereBrowser()]
  return [balk, [T('Zie je het knopje niet? Klik op <b>⋮</b>, dan <b>Casten, opslaan en delen</b> en <b>Pagina installeren als app</b>.'), ''], bevestig, vast]
}

// De uitleg openen. reden: 'meldingen' (Profiel > Meldingen aanzetten op een iPhone in Safari), 'account' (aanmelden op
// een iPhone in Safari: eerst op het beginscherm, dan daar het account maken), 'setup' (na het aanmelden) of leeg.
export function openBeginschermUitleg({ reden = '' } = {}) {
  document.getElementById('beginschermScherm')?.remove()
  const t = toestel()
  const achter = document.createElement('div')
  achter.id = 'beginschermScherm'
  achter.style.cssText = 'position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,0.6);display:flex;align-items:flex-end;justify-content:center'
  const kaart = document.createElement('div')
  kaart.setAttribute('role', 'dialog')
  kaart.setAttribute('aria-modal', 'true')
  kaart.setAttribute('aria-labelledby', 'bsTitel')
  kaart.tabIndex = -1
  kaart.style.cssText = 'width:100%;max-width:480px;max-height:90vh;overflow-y:auto;outline:none;background:#1a0a2e;border:0.5px solid var(--border,rgba(255,255,255,.15));border-radius:20px 20px 0 0;padding:20px 16px calc(20px + env(safe-area-inset-bottom));color:var(--text,#f3e8ff);font-family:inherit'
  const el = (tag, css, html) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; return e }
  const titel = el('h2', 'font-size:18px;margin:0 0 10px;color:var(--accent,#c084fc)')
  titel.id = 'bsTitel'
  titel.textContent = reden === 'meldingen' ? T('\u{1F514} Meldingen op je iPhone')
    : reden === 'account' ? T('\u{1F4F2} Eerst Stekky op je beginscherm')
    : reden === 'desktop' ? T('Icon op desktop plaatsen')
    : !reden && !t.ios && !t.android ? T('\u{1F4F2} Stekky installeren') : T('\u{1F4F2} Stekky op je beginscherm zetten')
  kaart.appendChild(titel)
  const alinea = (html, css = '') => kaart.appendChild(el('p', 'font-size:14px;line-height:1.5;margin:0 0 12px;' + css, html))
  if (t.app) alinea(T('✓ Je gebruikt Stekky nu al als app.'), 'color:#86efac;font-weight:600')
  if (reden === 'meldingen') {
    alinea(T('Op de iPhone werken meldingen <b>alleen</b> als Stekky op je beginscherm staat. Zo zet je Stekky daar neer:'))
  } else if (reden === 'account') {
    alinea(T('Maak je account in de app op je beginscherm. Dan hoef je daarna niet opnieuw in te loggen, en kun je meteen meldingen aanzetten.'))
  } else {
    alinea(T('Dan opent Stekky als een gewone app: over het hele scherm, met meldingen en een bolletje bij ongelezen berichten.'))
  }
  if (t.anderBrowser) alinea(T('Je gebruikt nu een andere browser dan Safari. Open Stekky het makkelijkst in <b>Safari</b> en volg dan deze stappen.'), 'font-size:13px;opacity:0.9')

  // keuze: iPhone (met versie), Android of computer (met browser)
  // 21 dec 2026 (Marcel): Stekky weet zelf welke browser je hebt, dus de keuzes staan verborgen achter een klein linkje
  const keuzes = el('div', 'gap:6px;flex-wrap:wrap;margin:0 0 10px;display:none')
  keuzes.id = 'bsKeuzes'
  const anders = el('button', 'display:block;width:100%;min-height:44px;margin:0 0 8px;padding:8px;border:0;background:none;color:var(--text,#f3e8ff);opacity:0.8;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer')
  anders.type = 'button'
  anders.id = 'bsAnders'
  anders.textContent = T('Klopt dit niet? Kies een ander toestel of een andere browser')
  anders.onclick = () => { keuzes.style.display = 'flex'; anders.remove(); kaart.scrollTop = 0; keuzes.querySelector('button')?.focus() }
  const stappenPlek = el('ol', 'list-style:none;margin:0;padding:0')
  let soort = t.android ? 'android' : t.ios ? 'iphone' : 'computer'
  let versie = t.iosVersie || 'ios26'
  const eigenSoort = soort, eigenBrowser = t.ios ? null : browserSoort()
  let browser = eigenBrowser || 'chrome'
  const knop = (label, actief, fn) => {
    const b = el('button', 'min-height:34px;padding:6px 12px;border-radius:17px;font:inherit;font-size:13px;cursor:pointer;border:1px solid ' +
      (actief ? 'var(--accent,#c084fc);background:rgba(192,132,252,0.22);color:#fff;font-weight:600' : 'rgba(255,255,255,0.18);background:transparent;color:rgba(255,255,255,0.75)'))
    b.type = 'button'
    b.textContent = label
    b.setAttribute('aria-pressed', actief ? 'true' : 'false')
    b.onclick = fn
    return b
  }
  const kiesSoort = (s) => { soort = s; browser = s === eigenSoort && eigenBrowser ? eigenBrowser : 'chrome'; teken() }
  let teken = function () {
    keuzes.textContent = ''
    keuzes.append(knop('iPhone', soort === 'iphone', () => { soort = 'iphone'; teken() }),
      knop('Android', soort === 'android', () => kiesSoort('android')),
      knop(T('Computer'), soort === 'computer', () => kiesSoort('computer')))
    if (soort === 'iphone') {
      const rij = el('div', 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;width:100%;margin-top:4px')
      rij.appendChild(el('span', 'font-size:12px;opacity:0.7;margin-right:2px', esc(T('Jouw iOS:'))))
      for (const [v, naam] of [['ios27', 'iOS 27'], ['ios26', 'iOS 26'], ['ouder', T('ouder')]]) {
        rij.appendChild(knop(naam + (t.iosVersie === v ? ' · ' + T('deze iPhone') : ''), versie === v, () => { versie = v; teken() }))
      }
      keuzes.appendChild(rij)
    } else {
      const rij = el('div', 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;width:100%;margin-top:4px')
      rij.id = 'bsBrowsers'
      rij.appendChild(el('span', 'font-size:12px;opacity:0.7;margin-right:2px', esc(T('Jouw browser:'))))
      for (const [b, naam] of [...BROWSERS[soort], ['anders', T('Andere')]]) {
        const k = knop(naam, browser === b, () => { browser = b; teken() })
        k.dataset.browser = b
        rij.appendChild(k)
      }
      keuzes.appendChild(rij)
    }
    stappenPlek.textContent = ''
    const stappen = soort === 'iphone' ? stappenIphone(versie) : soort === 'android' ? stappenAndroid(browser) : stappenComputer(browser)
    stappen.forEach(([html, svg], i) => {
      const li = el('li', 'border:0.5px solid var(--border,rgba(255,255,255,.15));border-radius:14px;padding:12px 12px 10px;margin:0 0 10px;background:rgba(255,255,255,0.04)')
      li.appendChild(el('div', 'display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45',
        `<span style="flex-shrink:0;width:24px;height:24px;border-radius:50%;background:var(--accent,#c084fc);color:#1a0a2e;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center">${i + 1}</span><span>${html}</span>`))
      if (svg) li.appendChild(el('div', '', svg))
      stappenPlek.appendChild(li)
    })
  }
  // na het installeren (iPhone): de app op het beginscherm heeft eigen opslag, dus opnieuw inloggen en de sleutel
  // terugzetten; voor meldingen nog de laatste stap. (Op Android deelt de app de opslag met Chrome.)
  const daarna = el('section', 'border:1px solid rgba(192,132,252,0.45);border-radius:14px;padding:12px 14px;margin:2px 0 12px;background:rgba(192,132,252,0.08);font-size:13.5px;line-height:1.5')
  function tekenDaarna() {
    daarna.textContent = ''
    daarna.appendChild(el('div', 'font-weight:700;margin-bottom:4px', esc(T('Daarna, in de app:'))))
    const lijst = el('ul', 'margin:0;padding-left:18px')
    if (reden === 'account') {
      // nog geen account: dat maak je meteen in de app
      lijst.appendChild(el('li', '', T('Tik op <b>Registreren</b> en maak daar je account.')))
    } else if (soort === 'iphone') {
      lijst.appendChild(el('li', '', T('Log opnieuw in. De app op je beginscherm heeft eigen opslag.')))
      lijst.appendChild(el('li', '', T('Zet je sleutel terug met Face ID of je herstelcode, zodat je je berichten kunt lezen.')))
    }
    lijst.appendChild(el('li', '', T('Ga naar <b>Profiel</b> en tik op <b>Meldingen aanzetten</b>.')))
    daarna.appendChild(lijst)
  }
  const tekenStappen = teken
  teken = () => { tekenStappen(); tekenDaarna() }
  teken()
  const installeer = el('button', 'width:100%;min-height:44px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;margin:0 0 12px')
  installeer.type = 'button'
  installeer.textContent = T('Stekky installeren')
  const toonInstallatie = () => { installeer.hidden = t.app || !window.StekkyInstall?.beschikbaar() }
  toonInstallatie()
  installeer.onclick = async () => {
    installeer.disabled = true
    const gelukt = await window.StekkyInstall.open().catch(() => false)
    installeer.disabled = false
    toonInstallatie()
    if (gelukt) alinea(T('Stekky is geïnstalleerd. Kijk op je beginscherm of in het appmenu naar het nieuwe icoon.'))
  }
  window.addEventListener('stekky-install-beschikbaar', toonInstallatie)
  window.addEventListener('stekky-app-geinstalleerd', toonInstallatie)
  kaart.append(installeer, keuzes, stappenPlek, daarna, anders)
  kaart.appendChild(el('p', 'font-size:11.5px;opacity:0.6;margin:0 0 12px', esc(T('De tekeningen zijn vereenvoudigd: ze laten zien waar je tikt.'))))
  const sluit = el('button', 'width:100%;min-height:44px;border-radius:12px;border:0.5px solid var(--border,rgba(255,255,255,.15));background:rgba(255,255,255,0.08);color:var(--text,#fff);font-size:15px;cursor:pointer;font-family:inherit')
  sluit.type = 'button'
  sluit.textContent = T('Sluiten')
  const dicht = () => {
    achter.remove(); document.removeEventListener('keydown', escToets, true)
    window.removeEventListener('stekky-install-beschikbaar', toonInstallatie)
    window.removeEventListener('stekky-app-geinstalleerd', toonInstallatie)
  }
  const escToets = (e) => { if (e.key === 'Escape') dicht() }
  document.addEventListener('keydown', escToets, true)
  sluit.onclick = dicht
  achter.onclick = (e) => { if (e.target === achter) dicht() }
  kaart.appendChild(sluit)
  achter.appendChild(kaart)
  document.body.appendChild(achter)
  kaart.focus()
  return achter
}
