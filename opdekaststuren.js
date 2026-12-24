// opdekaststuren.js (v1, 24 dec 2026, Marcel) - iets op de kast van een vriend zetten, vanuit de chat.
//
// In gewone woorden: heeft je vriend de widget 🖼️ Op de kast en mag jij er iets op zetten, dan staat er in jullie chat
// de knop "🖼️ Zet iets op de kast". Je kiest een foto, typt er iets bij (of alleen een berichtje) en klaar.
//   koppelKastKnop({ uid, voor })   maakt de knop boven element `voor`; geeft kies({ id, naam } of null) terug (chat.html)
//   startHartjes(uid)               laat "❤️ ... vindt het mooi" zien (chat.html en index.html)
import { zoekKast, zetOpKast, luisterHartjes, MAX_TEKST } from './opdekast.js?v=1'
import { opOnline } from './paren.js?v=2'
import { lokaleVriendNaam } from './sync.js?v=270'

// Engels (hier en niet in taal-en.js: dat bestand zit aan zijn grens, en zo laadt het alleen mee als je het gebruikt)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  "🖼️ Op de kast bij {naam}": "🖼️ On {naam}'s shelf",
  "📷 Kies een foto": "📷 Choose a photo",
  "Typ er iets bij (mag ook zonder foto)": "Add a message (a photo is optional)",
  "Zet op de kast": "Put on the shelf",
  "Je gekozen foto": "Your chosen photo",
  "Deze foto lukt niet. Kies een andere.": "This photo does not work. Choose another one.",
  "Onderweg naar de kast…": "On its way to the shelf…",
  "✅ Het staat op de kast!": "✅ It is on the shelf!",
  "De kast van {naam} staat nu niet aan. Probeer het later nog eens.": "{naam}'s shelf is not on right now. Try again later.",
  "Het is niet aangekomen. Probeer het nog eens.": "It did not arrive. Please try again.",
  "🖼️ Zet iets op de kast bij {naam}": "🖼️ Put something on {naam}'s shelf",
  "❤️ {naam} vindt mooi wat je op de kast zette!": "❤️ {naam} likes what you put on the shelf!",
})

const T = (s, v) => (globalThis.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w ? w[k] : m))))(s, v)
const maak = (tag, klas, tekst) => { const e = document.createElement(tag); if (klas) e.className = klas; if (tekst != null) e.textContent = tekst; return e }

function zetStijl() {
  if (document.getElementById('kst-css')) return
  const s = maak('style'); s.id = 'kst-css'
  s.textContent = `.kst-knop{display:block;width:calc(100% - 24px);margin:6px 12px 2px;min-height:44px;border:1px solid #c084fc66;border-radius:14px;background:#8b3fd133;color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kst-knop[hidden]{display:none}
.kst{position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
.kst-blad{width:100%;max-width:480px;max-height:100%;overflow:auto;box-sizing:border-box;background:#1a0a2e;color:#fff;border-radius:20px 20px 0 0;padding:20px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px}
.kst-blad h2{margin:0;font-size:19px;color:#c084fc}
.kst-foto{display:flex;align-items:center;justify-content:center;min-height:120px;border:2px dashed #c084fc88;border-radius:16px;background:#ffffff0d;color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer;padding:0;overflow:hidden}
.kst-foto img{display:block;max-width:100%;max-height:38vh}
.kst-blad textarea{box-sizing:border-box;width:100%;min-height:72px;resize:none;border:1px solid #c084fc66;border-radius:14px;background:#ffffff14;color:#fff;font:inherit;font-size:16px;padding:10px 12px}
.kst-stuur,.kst-nee{min-height:50px;border:0;border-radius:14px;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer}
.kst-stuur{background:#8b3fd1}.kst-stuur:disabled{opacity:.45}.kst-nee{background:none;min-height:44px;font-weight:600}
.kst-meld{min-height:20px;margin:0;font-size:14px;text-align:center}
.kst-hart{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 14px);z-index:10002;max-width:420px;margin:0 auto;padding:14px 16px;border-radius:16px;background:#8b3fd1;color:#fff;font-size:16px;font-weight:700;text-align:center;box-shadow:0 8px 30px #0008}`
  document.head.append(s)
}

// Altijd JPEG: dat kan ook een oude tablet laten zien. Een doorzichtige foto krijgt een witte achtergrond.
export async function maakKleiner(bestand, max = 1600) {
  const url = URL.createObjectURL(bestand)
  try {
    const img = new Image(); img.src = url
    await new Promise((ok, nee) => { img.onload = ok; img.onerror = () => nee(new Error('geen foto')) })
    const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * r)); c.height = Math.max(1, Math.round(img.naturalHeight * r))
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise((ok, nee) => c.toBlob(b => (b ? ok(b) : nee(new Error('geen foto'))), 'image/jpeg', 0.85))
  } finally { URL.revokeObjectURL(url) }
}

export function openKastSturen(uid, vriend) {
  zetStijl()
  document.querySelector('.kst')?.remove()
  const laag = maak('div', 'kst'); laag.setAttribute('data-geen-swipe', '')
  const blad = maak('div', 'kst-blad'); blad.setAttribute('role', 'dialog'); blad.setAttribute('aria-modal', 'true')
  const kop = maak('h2', '', T('🖼️ Op de kast bij {naam}', { naam: vriend.naam })); blad.setAttribute('aria-label', kop.textContent)
  const fotoKnop = maak('button', 'kst-foto', T('📷 Kies een foto')); fotoKnop.type = 'button'
  const kies = maak('input'); kies.type = 'file'; kies.accept = 'image/*'; kies.hidden = true
  const tekst = maak('textarea'); tekst.maxLength = MAX_TEKST; tekst.placeholder = T('Typ er iets bij (mag ook zonder foto)'); tekst.setAttribute('aria-label', tekst.placeholder)
  const stuur = maak('button', 'kst-stuur', T('Zet op de kast')); stuur.type = 'button'; stuur.disabled = true
  const meld = maak('p', 'kst-meld'); meld.setAttribute('role', 'status')
  const nee = maak('button', 'kst-nee', T('Annuleren')); nee.type = 'button'
  let foto = null, bezig = false, beeld = null
  const werkBij = () => { stuur.disabled = bezig || !(foto || tekst.value.trim()) }
  const dicht = () => { if (beeld) URL.revokeObjectURL(beeld); document.removeEventListener('keydown', toets, true); laag.remove() }
  const toets = e => { if (e.key === 'Escape' && !bezig) dicht() }
  document.addEventListener('keydown', toets, true)
  fotoKnop.onclick = () => { if (!bezig) kies.click() }
  kies.onchange = async () => {
    const f = kies.files?.[0]; kies.value = ''
    if (!f) return
    meld.textContent = ''
    try {
      foto = await maakKleiner(f)
      if (beeld) URL.revokeObjectURL(beeld)
      beeld = URL.createObjectURL(foto)
      const img = maak('img'); img.src = beeld; img.alt = T('Je gekozen foto'); fotoKnop.replaceChildren(img)
    } catch (e) { meld.textContent = T('Deze foto lukt niet. Kies een andere.') }
    werkBij()
  }
  tekst.oninput = werkBij
  nee.onclick = dicht
  laag.onclick = e => { if (e.target === laag && !bezig) dicht() }
  stuur.onclick = async () => {
    bezig = true; werkBij(); tekst.disabled = true; meld.textContent = T('Onderweg naar de kast…')
    const uit = await zetOpKast(uid, vriend.id, { foto, tekst: tekst.value })
    bezig = false; tekst.disabled = false
    if (uit === 'ok') { meld.textContent = T('✅ Het staat op de kast!'); stuur.disabled = true; nee.textContent = T('Sluiten'); setTimeout(() => { if (laag.isConnected) dicht() }, 1800); return }
    meld.textContent = uit === 'uit' ? T('De kast van {naam} staat nu niet aan. Probeer het later nog eens.', { naam: vriend.naam }) : T('Het is niet aangekomen. Probeer het nog eens.')
    werkBij()
  }
  blad.append(kop, fotoKnop, kies, tekst, stuur, meld, nee); laag.append(blad); document.body.append(laag)
  return { dicht }
}

// Heb ik deze kast al eens gezien? Dan blijft de knop staan, ook als de tablet even uit is.
const BEKEND = (uid, id) => 'vriend_' + id + '_opdekast_' + uid // begint met vriend_<id>: opruimen.js gooit hem weg
export function koppelKastKnop({ uid, voor }) {
  zetStijl()
  const knop = maak('button', 'kst-knop'); knop.type = 'button'; knop.id = 'opDeKastKnop'; knop.hidden = true
  voor.before(knop)
  let vriend = null, timers = []
  const bekend = id => { try { return localStorage.getItem(BEKEND(uid, id)) === '1' } catch (e) { return false } }
  const toon = () => { knop.hidden = !vriend || !bekend(vriend.id); if (vriend) knop.textContent = T('🖼️ Zet iets op de kast bij {naam}', { naam: vriend.naam }) }
  const vraag = async () => {
    const v = vriend; if (!v) return
    if (!await zoekKast(uid, v.id)) return
    try { localStorage.setItem(BEKEND(uid, v.id), '1') } catch (e) {}
    timers.forEach(clearTimeout); timers = []
    if (vriend?.id === v.id) toon()
  }
  knop.onclick = () => { if (vriend) openKastSturen(uid, vriend) }
  opOnline(({ id, online, gelijk }) => { if (vriend && id === vriend.id && online && !gelijk) setTimeout(vraag, 1000) })
  return function kies(v) {
    timers.forEach(clearTimeout); timers = []
    vriend = v ? { id: v.id, naam: v.naam } : null
    toon()
    if (vriend) timers = [0, 2500, 7000].map(ms => setTimeout(vraag, ms)) // het kanaal is kort na het openen nog niet klaar
  }
}

let hartjesAan = null
export function startHartjes(uid) {
  if (hartjesAan === uid) return
  hartjesAan = uid
  const toon = van => {
    if (document.hidden) { document.addEventListener('visibilitychange', () => toon(van), { once: true }); return }
    zetStijl()
    const m = maak('div', 'kst-hart', T('❤️ {naam} vindt mooi wat je op de kast zette!', { naam: lokaleVriendNaam(van, uid) || T('Je vriend') }))
    m.setAttribute('role', 'status'); m.onclick = () => m.remove()
    document.body.append(m); setTimeout(() => m.remove(), 7000)
  }
  luisterHartjes(uid, toon)
}
