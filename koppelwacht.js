// koppelwacht.js (30 dec 2026): op een GEKOPPELD apparaat (koppelen.js): mag dit nog? Zo niet, dan alles van je wissen.
// Draait op elke pagina met een sessie (sessie.js) en op login.html. Op een gewoon toestel doet dit niets.
//   - verlopen (12 uur), halverwege afgebroken of geen inlogpas meer: meteen wissen;
//   - op je telefoon gestopt: de server zegt nee (koppel_geldig), en dan ook wissen.
// Wat er al op het apparaat stond van iemand anders, blijft staan (vlag.blijft en vlag.blijftDb).
// Je eigen pc (31 dec 2026, vlag.blijvend) stopt niet na 12 uur en wordt alleen gewist als je hem loskoppelt. Is alleen de
// inlogpas weg (bijvoorbeeld door een nieuw wachtwoord), dan blijft alles staan en log je in of koppel je opnieuw. Log je er
// zelf met je wachtwoord in, dan wordt het een gewoon toestel: handig als je telefoon kwijt is.
import { leesVlag, isEigen } from './koppelregels.js?v=1'

// Engels hier, zodat niet iedereen het op elke pagina laadt (taal-en.js)
if (globalThis.window && leesVlag()) Object.assign(window.FIBRO_EN = window.FIBRO_EN || {}, {
  "Koppeling stoppen? Alles van jou wordt van dit apparaat gewist. Op je telefoon blijft alles staan.": "Stop linking? Everything of yours will be erased from this device. Everything stays on your phone.",
  "Je eigen apparaat": "Your own device",
  "Stoppen: alles van jou wordt van dit apparaat gewist. Op je telefoon blijft alles staan.": "Stop: everything of yours is erased from this device. Everything stays on your phone.",
  "Stoppen en alles hier wissen": "Stop and erase everything here",
  "Telefoon kwijt of kapot? Maak dan van dit apparaat je hoofdtoestel. Er wordt niets gewist. Je logt één keer in met je naam en wachtwoord.": "Phone lost or broken? Then make this your main device. Nothing is erased. You log in once with your name and password.",
  "Dit wordt mijn hoofdtoestel": "Make this my main device",
  "Dit apparaat is uitgelogd. Koppel het opnieuw met je telefoon, of log in met je naam en wachtwoord. Je gegevens staan er nog.": "This device is logged out. Link it with your phone again, or log in with your name and password. Your data is still here.",
  "Log in met je naam en wachtwoord. Daarna is dit je hoofdtoestel.": "Log in with your name and password. After that this is your main device.",
  "🔗 Gekoppeld apparaat. Wat je hier aan je Home verandert, wordt niet op je telefoon bewaard.": "🔗 Linked device. Changes you make to your Home here are not saved on your phone.",
})

const T = (s, v) => (globalThis.T ? globalThis.T(s, v) : s)
const slaap = ms => new Promise(r => setTimeout(r, ms))
const supa = () => import('./supabase.js?v=95').then(m => m.supabase)

export function openDb() {
  return new Promise((ok, nee) => {
    const r = indexedDB.open('FibroDB', 2)
    r.onupgradeneeded = e => { const d = e.target.result; if (!d.objectStoreNames.contains('fotos')) d.createObjectStore('fotos', { keyPath: 'id' }) }
    r.onsuccess = () => ok(r.result); r.onerror = () => nee(r.error); r.onblocked = () => nee(new Error('geblokkeerd'))
  })
}
export function dbSleutels(db) {
  return new Promise((ok, nee) => { const q = db.transaction('fotos').objectStore('fotos').getAllKeys(); q.onsuccess = () => ok(q.result); q.onerror = () => nee(q.error) })
}

// Sommige spellen bewaren iets in een eigen databank (je stad in Citera, je Studio-spellen). Die onthouden we bij het
// koppelen (vlag.blijftDbs): wat er toen nog niet was, is hier door jou gemaakt en gaat bij het stoppen weg.
const EIGEN_DBS = ['stekky-isocity', 'fibro_studio_kaal']
export async function andereDbs() { try { return (await indexedDB.databases()).map(d => d.name).filter(n => EIGEN_DBS.includes(n)) } catch (e) { return EIGEN_DBS } }
const wisDb = naam => new Promise(ok => { const r = indexedDB.deleteDatabase(naam); r.onsuccess = r.onerror = r.onblocked = () => ok(); setTimeout(ok, 3000) })

export async function wisGeleend(vlag = leesVlag(), vlagWeg = true) {
  if (!vlag) return
  try { sessionStorage.clear(); sessionStorage.setItem('fibro_bewust_uitloggen', '1') } catch (e) {}
  // De foto's eerst; de vlag gaat als laatste weg, zodat een afgebroken wisbeurt de volgende keer verdergaat
  let gelukt = false
  try {
    const db = await openDb(), blijft = new Set(vlag.blijftDb || [])
    const weg = (await dbSleutels(db)).filter(k => !blijft.has(k))
    await new Promise((ok, nee) => {
      const tx = db.transaction('fotos', 'readwrite'), st = tx.objectStore('fotos')
      for (const k of weg) st.delete(k)
      tx.oncomplete = ok; tx.onerror = tx.onabort = () => nee(tx.error)
    })
    db.close(); gelukt = true
  } catch (e) { console.warn('[koppel] foto’s wissen lukte niet', e) }
  for (const naam of EIGEN_DBS) if (Array.isArray(vlag.blijftDbs) && !vlag.blijftDbs.includes(naam)) await wisDb(naam)
  const blijft = new Set(vlag.blijft || [])
  for (const k of Object.keys(localStorage)) {
    if (k === 'fibro_gekoppeld' || blijft.has(k)) continue
    if (/^(fibro_|stekky_|vriend_|sb-)/.test(k) || k.includes(vlag.uid)) localStorage.removeItem(k)
  }
  if (gelukt && vlagWeg) localStorage.removeItem('fibro_gekoppeld')
  else localStorage.setItem('fibro_gekoppeld', JSON.stringify({ ...vlag, tot: 0 }))
}

// Op een open pagina kan Stekky vlak na het wissen nog iets terugschrijven (bijv. je profiel). Daarom blijft de vlag dan
// staan als 'verlopen', en wist login.html (waar niets van je draait) alles nog een keer. Daarna is de vlag weg.
async function wisEnWeg(vlag) {
  const opLogin = /login(\.html)?$/.test(location.pathname)
  localStorage.setItem('fibro_gekoppeld', JSON.stringify({ ...vlag, tot: 0 }))
  await wisGeleend(vlag, opLogin)
  location.replace('login.html?gestopt=1')
}

// Stoppen op het apparaat zelf: eerst de server (dan staat hij niet meer in de lijst), dan hier alles weg
export async function stopHier() {
  const vlag = leesVlag()
  if (!vlag) return
  try {
    const s = await supa()
    await Promise.race([s.rpc('koppel_stop', { p_id: vlag.id }).then(() => s.auth.signOut({ scope: 'local' })), slaap(4000)])
  } catch (e) {}
  await wisEnWeg(vlag)
}

export function vraagStoppen() {
  if (isEigen()) return kiesEigen()
  if (confirm(T('Koppeling stoppen? Alles van jou wordt van dit apparaat gewist. Op je telefoon blijft alles staan.'))) return stopHier()
}

// Je eigen pc: wissen, of er je hoofdtoestel van maken
async function kiesEigen() {
  const { maakVel, knop, alinea, zetAan } = await import('./account.js?v=7'), lucht = e => { e.style.marginTop = '18px'; return e }
  const v = maakVel('eigenStop', T('Je eigen apparaat'))
  const stop = knop(T('Stoppen en alles hier wissen')), hoofd = knop(T('Dit wordt mijn hoofdtoestel')); stop.id = 'eigenWis'; hoofd.id = 'eigenHoofd'
  stop.onclick = () => { zetAan(stop, false); zetAan(hoofd, false); stopHier() }
  hoofd.onclick = () => { zetAan(stop, false); zetAan(hoofd, false); naarInloggen('hoofd') }
  v.kaart.append(alinea(T('Stoppen: alles van jou wordt van dit apparaat gewist. Op je telefoon blijft alles staan.')), stop,
    lucht(alinea(T('Telefoon kwijt of kapot? Maak dan van dit apparaat je hoofdtoestel. Er wordt niets gewist. Je logt één keer in met je naam en wachtwoord.'))), hoofd)
  v.toon()
}
// Uitloggen zonder te wissen
async function naarInloggen(waarom) {
  try { sessionStorage.setItem('fibro_bewust_uitloggen', '1') } catch (e) {}
  try { await Promise.race([(await supa()).auth.signOut({ scope: 'local' }), slaap(4000)]) } catch (e) {}
  location.replace('login.html?eigen=' + waarom)
}
const sessieNr = s => { try { return JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).session_id || null } catch (e) { return null } }

async function kijkEigen(vlag, pas) {
  if (navigator.onLine === false) return
  const s = await supa()
  if (pas) {
    const { data, error } = await s.rpc('koppel_geldig', { p_id: vlag.id })
    if (error || data !== false) return
  }
  const { data: stand, error } = await s.rpc('koppel_toestand', { p_id: vlag.id })
  if (error || !stand) return
  if (stand === 'weg') return wisEnWeg(vlag) // op je telefoon losgekoppeld, of het account bestaat niet meer
  if (!pas) { // op login.html: zeggen wat er aan de hand is
    const m = document.getElementById('login-msg')
    if (m && !m.textContent.trim()) { m.className = 'message info'; m.textContent = new URLSearchParams(location.search).get('eigen') === 'hoofd' ? T('Log in met je naam en wachtwoord. Daarna is dit je hoofdtoestel.') : T('Dit apparaat is uitgelogd. Koppel het opnieuw met je telefoon, of log in met je naam en wachtwoord. Je gegevens staan er nog.') }
    return
  }
  const sessie = (await s.auth.getSession()).data?.session
  if (!sessie) return
  if (vlag.sessie && sessieNr(sessie) === vlag.sessie) return naarInloggen('uit') // de pas van de koppeling, maar die is ingetrokken
  // Zelf ingelogd met je wachtwoord: vanaf nu een gewoon toestel
  if (sessie.user.id === vlag.uid) await s.rpc('koppel_stop', { p_id: vlag.id }).then(() => {}, () => {})
  localStorage.removeItem('fibro_gekoppeld')
  if (!/login(\.html)?$/.test(location.pathname)) location.reload()
}

function toonBalk() {
  if (document.body.dataset.fibroPage !== 'home' || document.getElementById('koppelBalk')) return
  const b = document.createElement('div'); b.id = 'koppelBalk'
  b.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:center;padding:8px 14px;background:#3b1a5e;color:#f3e8ff;font-size:14px;line-height:1.4;text-align:center'
  const t = document.createElement('span'); t.textContent = T('🔗 Gekoppeld apparaat. Wat je hier aan je Home verandert, wordt niet op je telefoon bewaard.')
  const k = document.createElement('button'); k.type = 'button'; k.id = 'koppelStop'; k.textContent = T('Stoppen')
  k.style.cssText = 'min-height:44px;padding:0 18px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:700;cursor:pointer'
  k.onclick = vraagStoppen
  b.append(t, k); document.body.prepend(b)
}

let bezig = false
async function kijk(eersteKeer) {
  const vlag = leesVlag()
  if (!vlag || bezig) return
  bezig = true
  try {
    const pas = Object.keys(localStorage).some(k => k.startsWith('sb-') && k.endsWith('-auth-token'))
    if (isEigen() && !vlag.bezig) { await kijkEigen(vlag, pas); return }
    let weg = !(vlag.tot > Date.now()) || (eersteKeer && (vlag.bezig || !pas))
    if (!weg && !vlag.bezig && navigator.onLine !== false) {
      const { data, error } = await (await supa()).rpc('koppel_geldig', { p_id: vlag.id })
      weg = !error && data === false
    }
    if (weg) await wisEnWeg(vlag)
  } catch (e) { console.warn('[koppel] controle lukte niet', e) } finally { bezig = false }
}
if (typeof document !== 'undefined' && leesVlag()) {
  kijk(true)
  const start = () => {
    if (leesVlag()?.bezig) return
    if (!isEigen()) toonBalk()
    else if (document.body.dataset.fibroPage === 'home') import('./eigentoestel.js?v=1').then(m => m.toonPc(document.getElementById('meekijkSlot'), document.getElementById('beginschermTip'))).catch(e => console.warn('[eigen]', e))
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start()
  setInterval(() => kijk(false), 60000)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kijk(false) })
}
// Op je telefoon: is er een eigen pc gekoppeld, luister dan of die er is (niet in een spel)
if (typeof document !== 'undefined' && !leesVlag() && Object.keys(localStorage).some(k => k.startsWith('fibro_eigen_toestellen_'))) {
  setTimeout(() => { if (['home', 'chat', 'style'].includes(document.body?.dataset.fibroPage)) import('./eigentoestel.js?v=1').then(m => m.startTelefoon()).catch(e => console.warn('[eigen]', e)) }, 2500)
}
