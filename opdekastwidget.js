// opdekastwidget.js (v1, 24 dec 2026, Marcel: "Stekky op de kast, in Stekky zelf als een widget") - de widget 🖼️ Op de kast.
//
// In gewone woorden:
//   klein, op Home   de nieuwste foto of het nieuwste berichtje, van wie het is, en een hart.
//   ⛶ Groot scherm   voor een oude tablet op de kast: alleen de foto, de tijd, het weer en één groot hart. Het scherm
//                    blijft aan (als het toestel dat kan), de laatste tien wisselen elke minuut, en van 22:00 tot 7:00
//                    is het donker (tik = even kijken). Sluiten: de hoek rechtsboven 3 tellen vasthouden. Herstart de
//                    tablet, dan gaat het grote scherm vanzelf weer open zodra Stekky open is.
//   ⚙️               wie er iets op mag zetten. In het begin: niemand.
// De regels en de verbinding staan in opdekast.js. Weer: het station uit de widget ⛅ Weer, als dat gekozen is.
import { startKast, haalItems, leesKast, bewaarKast, nacht } from './opdekast.js?v=1'
import { startParen } from './paren.js?v=2'
import { lokaleVriendNaam } from './sync.js?v=270'
import { maakWeerOphaler, weerBeeld, VERS_MS } from './weerwidget.js?v=3'

// Engels (hier en niet in taal-en.js: dat bestand zit aan zijn grens, en zo laadt het alleen mee als je het gebruikt)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  "Log in om je kast te gebruiken.": "Log in to use your shelf.",
  "Vandaag om {tijd}": "Today at {tijd}",
  "Gisteren om {tijd}": "Yesterday at {tijd}",
  "Foto van {naam}": "Photo from {naam}",
  "Ik vind dit mooi": "I like this",
  "Nog leeg. Je vrienden zetten hier iets op vanuit jullie chat.": "Still empty. Your friends can put something here from your chat.",
  "Kies eerst wie hier een foto of berichtje op mag zetten.": "First choose who may put a photo or message here.",
  "Weg?": "Remove?",
  "Van de kast halen": "Take it off the shelf",
  "⛶ Groot scherm": "⛶ Full screen",
  "Kies vrienden": "Choose friends",
  "Wie mag er iets op zetten?": "Who may put something here?",
  "Wie mag er iets op je kast zetten?": "Who may put something on your shelf?",
  "Je hebt nog geen vrienden in Stekky, of er is even geen internet.": "You have no friends in {app} yet, or there is no internet right now.",
  "Op de kast": "On the shelf",
  "Sluiten: 3 tellen vasthouden": "Close: hold for 3 seconds",
  "Houd 3 tellen vast om te sluiten": "Hold for 3 seconds to close",
  "Hier komen foto's en berichtjes van je vrienden.": "Photos and messages from your friends will appear here.",
})

export const WISSEL_MS = 60000
export const HOUD_MS = 3000
const vul = (s, w) => String(s).replace(/\{(\w+)\}/g, (m, k) => (w && k in w ? w[k] : m))
const maak = (tag, klas, tekst) => { const e = document.createElement(tag); if (klas) e.className = klas; if (tekst != null) e.textContent = tekst; return e }
const knop = (klas, tekst, doe) => { const b = maak('button', klas, tekst); b.type = 'button'; b.onclick = e => { e.stopPropagation(); doe(e) }; return b }

function zetStijl() {
  if (document.getElementById('odk-css')) return
  const s = maak('style'); s.id = 'odk-css'
  s.textContent = `.odk{position:relative;display:flex;flex-direction:column;gap:8px;width:100%;height:100%;min-height:290px;text-align:left;color:#fff}
.odk-beeld{position:relative;flex:1 1 0;min-height:0;border-radius:12px;overflow:hidden;background:#12061f;display:flex;align-items:center;justify-content:center}
.odk-beeld img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.odk-tekst{padding:14px;font-size:20px;font-weight:800;line-height:1.35;text-align:center;overflow-wrap:anywhere}
.odk-bij{font-size:14px;line-height:1.3;overflow-wrap:anywhere}
.odk-rij{display:flex;align-items:center;gap:6px}
.odk-wie{flex:1;min-width:0;font-size:14px;font-weight:800}.odk-wie small{display:block;font-size:12px;font-weight:500;opacity:.8}
.odk-k{min-width:44px;min-height:44px;padding:0 10px;border:0;border-radius:12px;background:#ffffff1f;color:#fff;font:inherit;font-size:18px;cursor:pointer}
.odk-groot{flex:1;background:#8b3fd1;font-size:14px;font-weight:800}
.odk-leeg{margin:auto;padding:12px;text-align:center;font-size:15px;line-height:1.45}
.odk-lijst{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:4px}
.odk-lijst label{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 8px;border-radius:10px;background:#ffffff12;font-size:15px;cursor:pointer}
.odk-lijst input{width:22px;height:22px;accent-color:#8b3fd1}
.odk-hart svg{display:block;width:100%;height:100%;fill:#ffffff22;stroke:#fff;stroke-width:1.6}.odk-hart.aan svg{fill:#ff3b5c;stroke:#ff3b5c}
.odk-k.odk-hart{width:44px;padding:9px}
html.odk-open,html.odk-open body{overflow:hidden}
.odk-scherm{position:fixed;inset:0;z-index:99900;background:#12061f;color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}
.odk-scherm .odk-vlak{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
.odk-scherm .odk-vlak img{width:100%;height:100%;object-fit:contain}
.odk-scherm .odk-vlak .odk-tekst{max-width:84%;font-size:clamp(28px,6.5vmin,72px);padding-bottom:120px}
.odk-boven{position:absolute;left:0;right:0;top:0;padding:calc(env(safe-area-inset-top,0px) + 14px) 110px 40px 20px;background:linear-gradient(#000b,#0000);text-shadow:0 1px 4px #000;pointer-events:none}
.odk-klok{font-size:clamp(34px,7vmin,64px);font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
.odk-dag{margin-top:6px;font-size:clamp(16px,2.6vmin,24px)}
.odk-onder{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;gap:16px;padding:60px 20px calc(env(safe-area-inset-bottom,0px) + 18px);background:linear-gradient(#0000,#000c);text-shadow:0 1px 4px #000;pointer-events:none}
.odk-van{flex:1;min-width:0;font-size:clamp(20px,3.6vmin,34px);font-weight:800;line-height:1.25;overflow-wrap:anywhere}
.odk-van small{display:block;margin-top:4px;font-size:.68em;font-weight:500}
.odk-scherm .odk-hart{flex:none;width:112px;height:112px;padding:18px;border:0;border-radius:50%;background:#0008;cursor:pointer;pointer-events:auto}
.odk-hoek{position:absolute;right:0;top:0;width:96px;height:96px;border:0;background:none;color:#fff;font:inherit;font-size:24px;opacity:.55;cursor:pointer}
.odk-hoek::after{content:"";position:absolute;left:18px;right:18px;bottom:20px;height:5px;border-radius:5px;background:#c084fc;transform:scaleX(0);transform-origin:left}
.odk-hoek.vast{opacity:1}.odk-hoek.vast::after{transform:none;transition:transform ${HOUD_MS}ms linear}
.odk-tip{position:absolute;right:16px;top:92px;max-width:260px;padding:10px 14px;border-radius:12px;background:#8b3fd1;font-size:15px;font-weight:700}
.odk-scherm.nacht{background:#000}.odk-scherm.nacht .odk-vlak,.odk-scherm.nacht .odk-onder,.odk-scherm.nacht .odk-dag{display:none}
.odk-scherm.nacht .odk-boven{background:none;opacity:.22}.odk-scherm.nacht .odk-hoek{opacity:.12}`
  document.head.append(s)
}
const HART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.7-9.6-9.2C.9 8.400 2.700 4.500 6.500 4.500c2.300 0 4.100 1.300 5.500 3.200 1.400-1.900 3.200-3.200 5.500-3.200 3.800 0 5.600 3.900 4.100 7.300C19.500 16.300 12 21 12 21z"/></svg>'
const tijd = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')

let grootScherm = null // hoogstens één per pagina

export async function tekenOpDeKastWidget(c, { supabase = null, uid = '', T = globalThis.T || vul } = {}) {
  zetStijl()
  const tt = (s, w) => { try { return T(s, w) } catch (e) { return vul(s, w) } }
  const taal = globalThis.T?.taal === 'en' ? 'en-GB' : 'nl-NL'
  const doos = maak('div', 'odk'); c.replaceChildren(doos)
  if (!uid) { doos.append(maak('div', 'odk-leeg', tt('Log in om je kast te gebruiken.'))); return null }
  const kast = startKast(uid)
  let items = [], instellen = false, adressen = []
  const namen = new Map()
  const naam = id => lokaleVriendNaam(id, uid) || namen.get(id) || tt('Een vriend')
  async function haalNamen(ids) {
    const mis = ids.filter(id => !lokaleVriendNaam(id, uid) && !namen.has(id))
    if (!mis.length || !supabase) return
    try { const { data } = await supabase.from('profiles').select('id, username').in('id', mis); for (const p of data || []) if (typeof p.username === 'string') namen.set(p.id, p.username.slice(0, 40)) } catch (e) {}
  }
  const wanneer = t => {
    const d = new Date(t), nu = new Date(), gisteren = new Date(nu); gisteren.setDate(nu.getDate() - 1)
    if (d.toDateString() === nu.toDateString()) return tt('Vandaag om {tijd}', { tijd: tijd(d) })
    if (d.toDateString() === gisteren.toDateString()) return tt('Gisteren om {tijd}', { tijd: tijd(d) })
    return d.toLocaleDateString(taal, { day: 'numeric', month: 'long' })
  }
  const beeldVan = (item, bewaarAdres) => {
    if (!item.bytes) return maak('div', 'odk-tekst', item.tekst)
    const img = maak('img'); const u = URL.createObjectURL(new Blob([item.bytes], { type: item.type })); bewaarAdres(u)
    img.src = u; img.alt = item.tekst || tt('Foto van {naam}', { naam: naam(item.van) }); img.draggable = false
    return img
  }
  const hartKnop = (item, klas) => {
    const b = knop(klas + (item.hart ? ' aan' : ''), null, () => { b.classList.add('aan'); b.setAttribute('aria-pressed', 'true'); try { navigator.vibrate?.(40) } catch (e) {} kast.geefHart(item) })
    b.innerHTML = HART; b.setAttribute('aria-label', tt('Ik vind dit mooi')); b.setAttribute('aria-pressed', String(!!item.hart))
    return b
  }

  // ── Klein, op Home ──
  function teken() {
    adressen.forEach(u => URL.revokeObjectURL(u)); adressen = []
    doos.replaceChildren()
    if (instellen) return tekenInstellen()
    const mag = leesKast(uid).mag, item = items[0]
    const beeld = maak('div', 'odk-beeld')
    if (item) beeld.append(beeldVan(item, u => adressen.push(u)))
    else beeld.append(maak('div', 'odk-leeg', mag.length ? tt('Nog leeg. Je vrienden zetten hier iets op vanuit jullie chat.') : tt('Kies eerst wie hier een foto of berichtje op mag zetten.')))
    doos.append(beeld)
    if (item) {
      if (item.bytes && item.tekst) doos.append(maak('div', 'odk-bij', item.tekst))
      const rij = maak('div', 'odk-rij'), wie = maak('div', 'odk-wie', naam(item.van)); wie.append(maak('small', '', wanneer(item.tijd)))
      const weg = knop('odk-k', '🗑', () => {
        if (weg.dataset.zeker) return kast.weg(item)
        weg.dataset.zeker = '1'; weg.textContent = tt('Weg?'); setTimeout(() => { delete weg.dataset.zeker; weg.textContent = '🗑' }, 3000)
      })
      weg.setAttribute('aria-label', tt('Van de kast halen'))
      rij.append(wie, weg, hartKnop(item, 'odk-k odk-hart')); doos.append(rij)
    }
    const onder = maak('div', 'odk-rij')
    if (mag.length) onder.append(knop('odk-k odk-groot', tt('⛶ Groot scherm'), () => openGroot(true)))
    const inst = knop('odk-k' + (mag.length ? '' : ' odk-groot'), mag.length ? '⚙️' : tt('Kies vrienden'), () => { instellen = true; teken() })
    if (mag.length) inst.setAttribute('aria-label', tt('Wie mag er iets op zetten?'))
    onder.append(inst); doos.append(onder)
  }
  async function tekenInstellen() {
    const lijst = maak('div', 'odk-lijst')
    doos.append(maak('div', 'odk-wie', tt('Wie mag er iets op je kast zetten?')), lijst, knop('odk-k odk-groot', tt('✓ Klaar'), () => { instellen = false; teken() }))
    lijst.append(maak('div', 'odk-leeg', tt('Laden...')))
    const ids = await startParen(uid); await haalNamen(ids)
    if (!lijst.isConnected) return
    lijst.replaceChildren()
    if (!ids.length) { lijst.append(maak('div', 'odk-leeg', tt('Je hebt nog geen vrienden in Stekky, of er is even geen internet.'))); return }
    for (const id of [...ids].sort((a, b) => naam(a).localeCompare(naam(b)))) {
      const l = maak('label'), v = maak('input'); v.type = 'checkbox'; v.checked = leesKast(uid).mag.includes(id)
      v.onchange = () => { const m = new Set(leesKast(uid).mag); if (v.checked) m.add(id); else m.delete(id); kast.zetMag([...m]) }
      l.append(v, maak('span', '', naam(id))); lijst.append(l)
    }
  }

  // ── Het grote scherm ──
  function openGroot(metTik) {
    if (grootScherm) return
    bewaarKast(uid, { groot: true })
    const laag = maak('div', 'odk-scherm'); laag.setAttribute('role', 'dialog'); laag.setAttribute('aria-modal', 'true'); laag.setAttribute('aria-label', tt('Op de kast')); laag.setAttribute('data-geen-swipe', '')
    const vlak = maak('div', 'odk-vlak'), boven = maak('div', 'odk-boven'), klok = maak('div', 'odk-klok'), dag = maak('div', 'odk-dag'), onder = maak('div', 'odk-onder')
    boven.append(klok, dag)
    const hoek = maak('button', 'odk-hoek', '✕'); hoek.type = 'button'; hoek.setAttribute('aria-label', tt('Sluiten: 3 tellen vasthouden'))
    laag.append(vlak, boven, onder, hoek)
    let plek = 0, url = null, wakker = 0, weer = '', weerTijd = 0, slot = null, open = true, sinds = Date.now(), toonId = null
    const volledig = () => { try { if (!document.fullscreenElement) (laag.requestFullscreen || laag.webkitRequestFullscreen)?.call(laag)?.catch?.(() => {}) } catch (e) {} }
    const houdAan = async () => {
      if (!open || document.hidden || slot || !navigator.wakeLock) return
      try { slot = await navigator.wakeLock.request('screen'); if (!open) { slot.release(); return } slot.addEventListener('release', () => { slot = null }) } catch (e) { slot = null }
    }
    const toon = () => {
      sinds = Date.now()
      if (plek >= items.length) plek = 0
      const item = items[plek], oud = url; url = null; toonId = item?.id || null
      vlak.replaceChildren(item ? beeldVan(item, u => { url = u }) : maak('div', 'odk-tekst', tt('Hier komen foto\'s en berichtjes van je vrienden.')))
      onder.replaceChildren()
      if (item) {
        const van = maak('div', 'odk-van', item.bytes && item.tekst ? item.tekst : naam(item.van))
        van.append(maak('small', '', (item.bytes && item.tekst ? naam(item.van) + ' · ' : '') + wanneer(item.tijd)))
        onder.append(van, hartKnop(item, 'odk-hart'))
      }
      if (oud) URL.revokeObjectURL(oud)
    }
    const haalWeer = async () => {
      weerTijd = Date.now()
      try {
        const keuze = JSON.parse(localStorage.getItem('fibro_weer_' + uid) || 'null'); if (!keuze || !supabase) { weer = ''; return }
        const r = await maakWeerOphaler(async () => (await supabase.auth.getSession()).data?.session?.access_token || null)()
        const st = (r.stations || []).find(s => s.id === keuze.station)
        weer = st && st.t != null ? weerBeeld(st).emoji + ' ' + Math.round(st.t) + '° (' + tt('Bron: KNMI') + ')' : ''
      } catch (e) { weer = '' }
      if (open) tik()
    }
    const tik = () => {
      const nu = new Date()
      klok.textContent = tijd(nu); dag.textContent = [nu.toLocaleDateString(taal, { weekday: 'long', day: 'numeric', month: 'long' }), weer].filter(Boolean).join(' · ')
      laag.classList.toggle('nacht', nacht(nu) && Date.now() > wakker)
      if (Date.now() - weerTijd > VERS_MS) haalWeer()
      if (items.length > 1 && Date.now() - sinds >= WISSEL_MS) { plek = (plek + 1) % items.length; toon() }
    }
    const bijBeeld = () => { if (!document.hidden) { houdAan(); tik() } }
    let vast = null, tip = null
    const los = kort => {
      if (!vast) return
      clearTimeout(vast); vast = null; hoek.classList.remove('vast')
      if (kort && open) { tip?.remove(); tip = maak('div', 'odk-tip', tt('Houd 3 tellen vast om te sluiten')); laag.append(tip); const t = tip; setTimeout(() => t.remove(), 3000) }
    }
    const begin = () => { if (!vast) { hoek.classList.add('vast'); vast = setTimeout(() => { vast = null; dicht() }, HOUD_MS) } }
    hoek.addEventListener('pointerdown', e => { e.stopPropagation(); try { hoek.setPointerCapture(e.pointerId) } catch (e2) {} begin() })
    for (const s of ['pointerup', 'pointercancel']) hoek.addEventListener(s, () => los(s === 'pointerup'))
    hoek.addEventListener('contextmenu', e => e.preventDefault())
    hoek.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); begin() } }
    hoek.onkeyup = () => los(true); hoek.onblur = () => los(false)
    // eerste tik na een herstart: weer schermvullend; 's nachts: een minuut kijken
    laag.addEventListener('click', e => { e.stopPropagation(); if (!open) return; volledig(); houdAan(); wakker = Date.now() + 60000; tik() })
    const timer = setInterval(tik, 5000)
    document.addEventListener('visibilitychange', bijBeeld)
    function dicht() {
      open = false; grootScherm = null; bewaarKast(uid, { groot: false })
      clearInterval(timer); document.removeEventListener('visibilitychange', bijBeeld)
      try { slot?.release() } catch (e) {}
      try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) } catch (e) {}
      if (url) URL.revokeObjectURL(url)
      document.documentElement.classList.remove('odk-open'); laag.remove()
      if (doos.isConnected) teken()
    }
    grootScherm = { ververs(soort) {
      if (soort === 'hart') return
      if (soort === 'nieuw') plek = 0
      else { const i = items.findIndex(x => x.id === toonId); if (i >= 0) { plek = i; return } }
      toon()
    } }
    document.documentElement.classList.add('odk-open'); document.body.append(laag)
    toon(); tik(); houdAan(); if (metTik) volledig()
  }

  const af = kast.opVerandering(async soort => {
    if (!doos.isConnected) { af(); return }
    items = await haalItems(uid); await haalNamen(items.map(i => i.van))
    if (!instellen) teken()
    grootScherm?.ververs(soort)
  })
  items = await haalItems(uid)
  teken()
  if (leesKast(uid).groot) openGroot(false)
  haalNamen(items.map(i => i.van)).then(() => { if (namen.size && doos.isConnected && !instellen) { teken(); grootScherm?.ververs('naam') } })
  return kast
}
