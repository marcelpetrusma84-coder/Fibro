// koppelen.js (30 dec 2026, Marcel): 🔗 een ander apparaat koppelen aan je telefoon: voor 12 uur, of altijd (je eigen pc).
//
// In gewone woorden:
//   - koppelDitApparaat()  op login.html van het ANDERE apparaat: toont een QR-code, vraagt daarna de 4 cijfers die op je
//     telefoon staan, haalt je Home, widgets, foto's en berichten van je telefoon en opent Stekky. Geen wachtwoord nodig.
//   - openKoppelen(uid)    op je TELEFOON (☰ > Accountinstellingen > 🔗 Apparaat koppelen): scannen, ja zeggen, de 4 cijfers
//     tonen, alles versturen, en de lijst met gekoppelde apparaten.
// De 4 cijfers staan op je telefoon en niet op het andere apparaat (Marcels keuze, de veilige): wie jou een QR-code
// toestuurt, ziet ze niet. De server telt de pogingen (sql/apparaat-koppelen.sql).
// Kies je op je telefoon 'mijn eigen apparaat' (31 dec 2026), dan geeft je telefoon ook een geheim mee (de band). Daarmee
// werkt je telefoon die pc later vanzelf bij, zonder QR-code (eigentoestel.js, eigenregels.js).
// De gegevens gaan rechtstreeks en versleuteld (koppelregels.js); de server bewaart er niets van.
import { supabase } from './supabase.js?v=95'
import * as R from './koppelregels.js?v=1'
import * as E from './eigenregels.js?v=1'
import { bewaarStaat } from './eigentoestel.js?v=1'
import { haalMerkjeWeg } from './tweedetoestel.js?v=1'
import { openDb, dbSleutels, andereDbs, wisGeleend, stopHier } from './koppelwacht.js?v=1'
import { laadScript, startScan } from './qrscan.js?v=1'
import { maakVel, knop as gewoneKnop, alinea, zetAan } from './account.js?v=7'

// Engels: hier en niet in taal-en.js, want dat laadt op elke pagina en dit scherm is maar af en toe nodig
Object.assign(window.FIBRO_EN = window.FIBRO_EN || {}, {
  "Te vaak geprobeerd. Wacht even en probeer het later opnieuw.": "Too many attempts. Wait a while and try again later.",
  "Dit is zelf een gekoppeld apparaat. Koppelen kan alleen vanaf je telefoon.": "This is a linked device itself. You can only link from your phone.",
  "De apparaten konden elkaar niet vinden. Zet ze op dezelfde wifi, houd Stekky open en probeer het opnieuw.": "The devices couldn't find each other. Put them on the same Wi-Fi, keep {app} open and try again.",
  "Er is te weinig opslagruimte op dit apparaat.": "There isn't enough storage on this device.",
  "📷 QR-code scannen": "📷 Scan QR code",
  "Lange code van het andere apparaat": "Long code from the other device",
  "Lukt scannen niet? Typ de lange code over": "Can't scan? Type the long code instead",
  "Open stekky.online op het andere apparaat en tik daar op Koppelen met je telefoon. Scan dan hier de QR-code.": "Open stekky.online on the other device and tap Link with your phone there. Then scan the QR code here.",
  "Richt de camera op de QR-code.": "Point the camera at the QR code.",
  "Dit is geen code om te koppelen.": "This isn't a linking code.",
  "Stekky mag de camera niet gebruiken. Typ dan de lange code over.": "{app} isn't allowed to use the camera. Type the long code instead.",
  "Scannen lukt hier niet. Typ dan de lange code over.": "Scanning doesn't work here. Type the long code instead.",
  "De code klopt niet: het zijn 16 letters en cijfers.": "That code isn't right: it has 16 letters and numbers.",
  "Nu gekoppeld": "Linked now",
  "tot {tijd}": "until {tijd}",
  "✓ {naam} is uitgelogd. Zodra Stekky daar open is, worden je gegevens gewist.": "✓ {naam} is logged out. Your data is erased as soon as {app} is open there.",
  "Deze code is verlopen of al gebruikt. Maak op het andere apparaat een nieuwe.": "This code has expired or was already used. Make a new one on the other device.",
  "⚠️ De code past niet bij dat apparaat. Er is niets gekoppeld.": "⚠️ The code doesn't match that device. Nothing was linked.",
  "Niet koppelen": "Don't link",
  "Wil je dit apparaat koppelen?": "Do you want to link this device?",
  "⚠️ Koppel alleen een apparaat dat je nu voor je hebt. Het kan je berichten lezen.": "⚠️ Only link a device that's in front of you right now. It can read your messages.",
  "Voor 12 uur koppelen": "Link for 12 hours", "Mijn eigen apparaat: altijd": "My own device: always",
  "Voor 12 uur: daarna wordt alles daar vanzelf gewist.": "For 12 hours: after that everything there is erased by itself.",
  "Altijd: alleen voor je eigen computer of tablet. Je telefoon werkt hem bij als Stekky op allebei open staat op dezelfde wifi. Wie bij dat apparaat kan, kan ook je Stekky openen.": "Always: only for your own computer or tablet. Your phone keeps it up to date when {app} is open on both on the same Wi-Fi. Anyone who can use that device can also open your {app}.",
  "blijft gekoppeld": "stays linked", "daar uitgelogd": "logged out there",
  "Je hebt al 5 eigen apparaten. Haal er eerst een weg.": "You already have 5 devices of your own. Remove one first.",
  "{naam} loskoppelen? Alles van jou wordt daar gewist zodra Stekky daar open is.": "Unlink {naam}? Everything of yours there is erased as soon as {app} is open there.",
  "Er is niets gekoppeld.": "Nothing was linked.",
  "Typ deze 4 cijfers in op het andere apparaat:": "Type these 4 digits on the other device:",
  "⚠️ Geef deze code aan niemand. Typ hem alleen in op een apparaat dat je nu voor je hebt.": "⚠️ Don't give this code to anyone. Only type it on a device that's in front of you right now.",
  "Nog {n} seconden geldig": "Valid for {n} more seconds",
  "De 4 cijfers zijn verlopen. Begin opnieuw met een nieuwe QR-code.": "The 4 digits have expired. Start again with a new QR code.",
  "Er is niet gekoppeld: de 4 cijfers waren 3 keer fout.": "Not linked: the 4 digits were wrong 3 times.",
  "Je gegevens gaan nu naar {naam}. Houd Stekky open op allebei de apparaten.": "Your data is now going to {naam}. Keep {app} open on both devices.",
  "{n} van {van}": "{n} of {van}",
  "✓ Gekoppeld! {n} onderdelen waren te groot en zijn niet meegegaan.": "✓ Linked! {n} items were too big and didn't come along.",
  "✓ Gekoppeld! Je kunt Stekky nu ook op het andere apparaat gebruiken.": "✓ Linked! You can now use {app} on the other device too.",
  "Nieuwe QR-code": "New QR code",
  "Open Stekky op je telefoon. Ga naar ☰ > Accountinstellingen > 🔗 Apparaat koppelen en scan deze code:": "Open {app} on your phone. Go to ☰ > Account settings > 🔗 Link a device and scan this code:",
  "Scannen lukt niet? Typ dan deze code over op je telefoon:": "Can't scan? Type this code on your phone:",
  "De QR-code is verlopen.": "The QR code has expired.",
  "De 4 cijfers van je telefoon": "The 4 digits from your phone",
  "Typ de 4 cijfers die nu op je telefoon staan:": "Type the 4 digits now shown on your phone:",
  "Er is op je telefoon gestopt. Er is niets gekoppeld.": "It was stopped on your phone. Nothing was linked.",
  "Dat klopt niet. Je kunt het nog 1 keer proberen.": "That's not right. You can try 1 more time.",
  "Dat klopt niet. Je kunt het nog {n} keer proberen.": "That's not right. You can try {n} more times.",
  "3 keer fout. Begin opnieuw met een nieuwe QR-code.": "Wrong 3 times. Start again with a new QR code.",
  "Vervangen en doorgaan": "Replace and continue",
  "Op dit apparaat staan al gegevens van jouw account. Die worden vervangen door die van je telefoon, en gewist als je de koppeling stopt.": "This device already holds data from your account. It will be replaced by the data on your phone, and erased when you stop linking.",
  "Je gegevens komen nu van je telefoon. Houd Stekky open op allebei de apparaten.": "Your data is now coming from your phone. Keep {app} open on both devices.",
  "✓ Gekoppeld! Stekky gaat open…": "✓ Linked! Opening {app}…",
})
const T = (s, v) => (window.T ? window.T(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))
// 30 dec 2026 (Marcel): de hoofdknop was op login.html onzichtbaar. Daar bestaat de kleur --accent2 niet, dus viel de hele
// achtergrond weg en bleven donkere letters op donker over. Hier daarom vaste kleuren (de huisstijl).
function knop(tekst, soort) {
  const k = gewoneKnop(tekst, soort)
  if (soort === 'hoofd') { k.style.background = '#8b3fd1'; k.style.color = '#ffffff' }
  return k
}
const slaap = ms => new Promise(r => setTimeout(r, ms))
const FUNCTIE = 'https://qmgatbphiplrfxrljtbe.supabase.co/functions/v1/apparaat-koppelen'
const SLEUTEL = 'sb_publishable_pyFn83YMR7K2O8K1s7g4YQ_mSJZwGSf'
const MAX_ITEM = 100 * 1048576

const sessieNummer = pas => { try { return JSON.parse(atob(pas.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).session_id || null } catch (e) { return null } }
async function rpc(naam, inhoud) {
  const { data, error } = await supabase.rpc(naam, inhoud)
  if (error) throw error
  return data
}
function foutTekst(e) {
  const t = String((e && (e.message || e.code)) || e)
  if (/PGRST202|Could not find the function/i.test(t + (e?.code || ''))) return T('⚠️ Dit kan nog niet: de server is nog niet bijgewerkt.')
  if (/te-veel/.test(t)) return T('Je hebt al 5 eigen apparaten. Haal er eerst een weg.')
  if (/te-vaak/.test(t)) return T('Te vaak geprobeerd. Wacht even en probeer het later opnieuw.')
  if (/geleend/.test(t)) return T('Dit is zelf een gekoppeld apparaat. Koppelen kan alleen vanaf je telefoon.')
  if (/verbinding/.test(t)) return T('De apparaten konden elkaar niet vinden. Zet ze op dezelfde wifi, houd Stekky open en probeer het opnieuw.')
  if (/plek/.test(t)) return T('Er is te weinig opslagruimte op dit apparaat.')
  if (navigator.onLine === false || /Failed to fetch|Load failed|network/i.test(t)) return T('📴 Geen internet. Probeer het later opnieuw.')
  return T('Dit lukte niet. Probeer het later opnieuw.')
}

// ── De rechtstreekse verbinding: ieder zet één seintje klaar bij de server en wacht op dat van de ander ──
async function maakVerbinding(id, ikBegin, moetDoor) {
  const ice = await import('./ice-config.js?v=149')
  await ice.iceReady
  const pc = new RTCPeerConnection(ice.ICE_SERVERS)
  let lijn = null
  const open = new Promise((ok, nee) => {
    // wat binnenkomt voordat er geluisterd wordt, bewaren we even (luister)
    const klaar = dc => { lijn = dc; dc.binaryType = 'arraybuffer'; dc.wachtrij = []; dc.onmessage = e => dc.wachtrij.push(e.data); if (dc.readyState === 'open') ok(dc); else dc.onopen = () => ok(dc) }
    if (ikBegin) klaar(pc.createDataChannel('koppelen', { ordered: true }))
    else pc.ondatachannel = e => klaar(e.channel)
    // valt het andere apparaat later weg, dan is dat hetzelfde als ophangen (anders wacht je 2 minuten voor niets)
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { nee(new Error('verbinding')); lijn?.onclose?.() } }
  })
  open.catch(() => {})
  const verzameld = () => new Promise(ok => {
    if (pc.iceGatheringState === 'complete') { ok(); return }
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') ok() })
    setTimeout(ok, 4000)
  })
  // Een hapering van het internet is geen reden om te stoppen: even wachten en nog eens
  const sein = async inhoud => {
    for (let keer = 1; ; keer++) try { return await rpc('koppel_sein', { p_id: id, ...inhoud }) } catch (e) { if (keer >= 5) throw e; await slaap(1000) }
  }
  const wachtSein = async () => {
    for (let i = 0; i < 300; i++) { // 5 minuten: op het andere apparaat kan nog een vraag openstaan
      if (moetDoor && !moetDoor()) throw new Error('gestopt')
      const s = await sein()
      if (s) return JSON.parse(s)
      await slaap(1000)
    }
    throw new Error('verbinding')
  }
  try {
    if (ikBegin) {
      await pc.setLocalDescription(await pc.createOffer()); await verzameld()
      await sein({ p_sein: JSON.stringify(pc.localDescription) })
      await pc.setRemoteDescription(await wachtSein())
    } else {
      await pc.setRemoteDescription(await wachtSein())
      await pc.setLocalDescription(await pc.createAnswer()); await verzameld()
      await sein({ p_sein: JSON.stringify(pc.localDescription) })
    }
    const dc = await Promise.race([open, slaap(30000).then(() => { throw new Error('verbinding') })])
    return { pc, dc }
  } catch (e) { pc.close(); throw e }
}
// ── Je telefoon: alles versturen ──
async function verstuur(dc, sleutels, uid, band, opVoortgang) {
  const z = R.maakZender(R.maakStuur(dc), sleutels.heen)
  let klaar, mislukt, gehoord = 0
  const antwoord = new Promise((ok, nee) => { klaar = ok; mislukt = nee })
  antwoord.catch(() => {})
  const neem = R.maakOntvanger(sleutels.terug, m => { gehoord = Date.now(); if (m.s === 'klaar') klaar(m); if (m.s === 'fout') mislukt(new Error(m.waarom)) }, () => {}, mislukt)
  R.luister(dc, neem)
  // 31 dec 2026: opgehangen? Lees eerst wat er al binnen was. Op een trage telefoon was 'klaar' er al, maar nog niet gelezen;
  // dan zei hij 'mislukt', en wiste de pc alles weer.
  dc.onclose = async () => { await neem.af(); mislukt(new Error('verbinding')) }
  // het andere apparaat mag er lang over doen, als het maar van zich laat horen (hartslag)
  const stil = async () => { gehoord = Date.now(); while (Date.now() - gehoord < 120000) await slaap(1000); throw new Error('verbinding') }
  // eerst je sleutel en je Home, de bewaarde chats het laatst
  const beurt = k => (k.startsWith('fibro_privkey_') ? 0 : /widgets|fibro_profiel_|blokstijl|thema/.test(k) ? 1 : /chatlog|cache/.test(k) ? 3 : 2)
  const ls = Object.keys(localStorage).filter(k => R.magMeeLs(k, uid)).sort((a, b) => beurt(a) - beurt(b))
  const db = await openDb()
  try {
    const foto = (await dbSleutels(db)).filter(k => R.magMeeDb(k, uid)).sort((a, b) => Number(b.includes(uid)) - Number(a.includes(uid)))
    let n = 0, over = 0
    await z.bericht({ s: 'begin', aantal: ls.length + foto.length, ...(band ? { band } : {}) })
    for (const k of ls) { await z.item('ls', k, localStorage.getItem(k)); opVoortgang(++n, ls.length + foto.length) }
    for (const k of foto) {
      const r = await new Promise((ok, nee) => { const q = db.transaction('fotos').objectStore('fotos').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => nee(q.error) })
      const maat = r ? Object.values(r).reduce((a, w) => a + (typeof w === 'string' ? w.length : w?.size || w?.byteLength || 0), 0) : 0
      if (!r || maat > MAX_ITEM) over++
      else try { await z.item('db', k, r) } catch (e) { if (e.message !== 'kan niet mee') throw e; over++ }
      opVoortgang(++n, ls.length + foto.length)
    }
    await z.bericht({ s: 'einde' })
    const m = await Promise.race([antwoord, stil()])
    return over + (Number(m.mis) || 0)
  } finally { db.close() }
}

// ── Het andere apparaat: alles ontvangen ──
async function ontvang(dc, sleutels, uid, blijft, blijftDb, opVoortgang, opBand) {
  const terug = R.maakZender(R.maakStuur(dc), sleutels.terug), hart = R.hartslag(terug)
  const db = await openDb(), oudLs = new Set(blijft), oudDb = new Set(blijftDb)
  let n = 0, mis = 0, aantal = 1
  const vingers = {} // de kenmerken: zo weet je eigen pc de volgende keer wat er al is
  try {
    await new Promise((ok, nee) => {
      let stilte
      const leeft = () => { clearTimeout(stilte); stilte = setTimeout(() => nee(new Error('verbinding')), 60000) }
      leeft()
      dc.onclose = () => nee(new Error('verbinding'))
      const neem = R.maakOntvanger(sleutels.heen, m => { if (m.s === 'begin') { aantal = Math.max(1, m.aantal); if (m.band) opBand(m.band, vingers) } if (m.s === 'einde') { clearTimeout(stilte); ok() } }, async (soort, naam, w) => {
        opVoortgang(++n, aantal)
        if (soort === 'ls' && R.magMeeLs(naam, uid) && typeof w === 'string') {
          if (oudLs.has(naam)) return
          try { localStorage.setItem(naam, w); vingers['l:' + naam] = await E.vinger(w) } catch (e) { if (naam.startsWith('fibro_privkey_')) throw new Error('plek'); mis++ }
        } else if (soort === 'db' && R.magMeeDb(naam, uid) && w && w.id === naam) {
          if (oudDb.has(naam)) return
          const gelukt = await new Promise(klaar => {
            const tx = db.transaction('fotos', 'readwrite'); tx.objectStore('fotos').put(w)
            tx.oncomplete = () => klaar(true); tx.onerror = tx.onabort = () => { mis++; klaar(false) }
          })
          if (gelukt) vingers['d:' + naam] = await E.vinger(w)
        }
      }, nee, () => { leeft(); hart.stap() }) // ook verwerken telt: op een trage pc is alles soms allang binnen
      R.luister(dc, b => { leeft(); neem(b) })
    })
    const opgehangen = new Promise(ok => { dc.onclose = ok })
    await terug.bericht({ s: 'klaar', mis })
    // je telefoon hangt op zodra hij 'klaar' heeft gelezen; eerder ophangen kan 'klaar' laten verdwijnen
    if (dc.readyState !== 'closed') await Promise.race([opgehangen, slaap(8000)])
  } catch (e) {
    await Promise.race([terug.bericht({ s: 'fout', waarom: e.message === 'plek' ? 'plek' : 'verbinding' }).catch(() => {}), slaap(1000)])
    throw e
  } finally { hart.stop(); dc.onclose = null; db.close() }
}

const wakker = async () => { try { return await navigator.wakeLock.request('screen') } catch (e) { return null } }
function balk() {
  const p = document.createElement('progress'); p.max = 100; p.value = 0; p.style.cssText = 'display:block;width:100%;height:14px;margin:12px 0;accent-color:#8b3fd1'
  return p
}
const cijferStijl = 'font:700 46px ui-monospace,Menlo,monospace;letter-spacing:.3em;text-indent:.3em;text-align:center;color:#fff;margin:10px 0'
const invoerStijl = 'display:block;width:100%;box-sizing:border-box;min-height:52px;margin:8px 0;border-radius:12px;border:1px solid #c084fc88;background:#ffffff14;color:#fff;padding:8px 12px;font-family:ui-monospace,Menlo,monospace;text-align:center'

// ════════════════ Op je telefoon ════════════════
export function openKoppelen(uid) {
  if (!uid) return
  const v = maakVel('koppelScherm', T('🔗 Apparaat koppelen'))
  const vak = document.createElement('div'); v.kaart.append(vak)
  let stopCamera = null, aanvraag = null
  const actief = () => vak.isConnected
  const cameraUit = () => { if (stopCamera) { stopCamera(); stopCamera = null } }
  const zeg = (t, fout) => { v.status.textContent = t; v.status.style.color = fout ? '#fca5a5' : 'var(--text)' }

  function begin(melding, fout) {
    cameraUit(); v.zetVast(false); aanvraag = null
    const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.hidden = true
    video.style.cssText = 'width:100%;border-radius:12px;background:#000;margin-bottom:8px'
    const scan = knop(T('📷 QR-code scannen'), 'hoofd'); scan.id = 'koppelScan'
    const veld = document.createElement('input'); veld.id = 'koppelTyp'; veld.style.cssText = invoerStijl + ';font-size:17px'
    veld.placeholder = 'XXXX-XXXX-XXXX-XXXX'; veld.maxLength = 24; veld.autocomplete = 'off'; veld.spellcheck = false
    veld.setAttribute('autocapitalize', 'characters'); veld.setAttribute('aria-label', T('Lange code van het andere apparaat'))
    const verder = knop(T('Verder')); verder.id = 'koppelTypVerder'
    const typ = document.createElement('details'), kop = document.createElement('summary')
    kop.textContent = T('Lukt scannen niet? Typ de lange code over'); kop.style.cssText = 'cursor:pointer;padding:12px 0;font-size:14px;color:var(--text)'
    typ.append(kop, veld, verder)
    const lijst = document.createElement('div'); lijst.id = 'koppelLijst'
    vak.replaceChildren(alinea(T('Open stekky.online op het andere apparaat en tik daar op Koppelen met je telefoon. Scan dan hier de QR-code.')), video, scan, typ, lijst)
    zeg(melding || '', fout)
    scan.onclick = async () => {
      if (stopCamera) { cameraUit(); video.hidden = true; scan.textContent = T('📷 QR-code scannen'); return }
      video.hidden = false; zeg(T('Richt de camera op de QR-code.')); zetAan(scan, false)
      try {
        const stop = await startScan(video, t => { const c = R.leesCode(t); if (!c) { zeg(T('Dit is geen code om te koppelen.'), true); return false } stopCamera = null; bekijk(c); return true })
        if (!actief()) { stop(); return }
        stopCamera = stop; scan.textContent = T('Stoppen met scannen')
      } catch (e) {
        video.hidden = true; typ.open = true
        zeg(e.message === 'camera' ? T('Stekky mag de camera niet gebruiken. Typ dan de lange code over.') : T('Scannen lukt hier niet. Typ dan de lange code over.'), true)
      }
      zetAan(scan, true)
    }
    verder.onclick = () => { const c = R.leesCode(veld.value); if (c) bekijk(c); else zeg(T('De code klopt niet: het zijn 16 letters en cijfers.'), true) }
    veld.onkeydown = e => { if (e.key === 'Enter') verder.click() }
    toonLijst(lijst)
  }

  async function toonLijst(lijst) {
    let rijen
    try { rijen = await rpc('koppel_lijst') } catch (e) { if (!v.status.textContent) zeg(foutTekst(e), true); return }
    if (Array.isArray(rijen)) E.ruimToestellenOp(localStorage, uid, rijen.filter(r => r.blijvend).map(r => r.id))
    if (!Array.isArray(rijen) || !rijen.length) { lijst.replaceChildren(); return }
    const kop = document.createElement('h3'); kop.textContent = T('Nu gekoppeld'); kop.style.cssText = 'font-size:15px;margin:14px 0 4px;color:var(--text)'
    lijst.replaceChildren(kop, ...rijen.map(r => {
      const rij = document.createElement('div'); rij.className = 'koppel-rij'; rij.style.cssText = 'display:flex;gap:10px;align-items:center;justify-content:space-between'
      const t = document.createElement('span'); t.style.cssText = 'font-size:14px;line-height:1.4;color:var(--text)'
      t.textContent = r.naam + ' · ' + (r.blijvend ? (r.ingelogd ? T('blijft gekoppeld') : T('daar uitgelogd')) : T('tot {tijd}', { tijd: new Date(r.tot).toLocaleTimeString(window.T?.locale || 'nl-NL', { hour: '2-digit', minute: '2-digit' }) }))
      const k = knop(T('Uitloggen')); k.style.width = 'auto'; k.style.marginTop = '4px'
      k.onclick = async () => {
        if (r.blijvend && !confirm(T('{naam} loskoppelen? Alles van jou wordt daar gewist zodra Stekky daar open is.', { naam: r.naam }))) return
        zetAan(k, false)
        try { await rpc('koppel_stop', { p_id: r.id }); E.haalToestelWeg(localStorage, uid, r.id); zeg(T('✓ {naam} is uitgelogd. Zodra Stekky daar open is, worden je gegevens gewist.', { naam: r.naam })) } catch (e) { zeg(foutTekst(e), true) }
        toonLijst(lijst)
      }
      rij.append(t, k); return rij
    }))
  }

  async function bekijk(code) {
    zeg(T('Even kijken…'))
    try {
      const a = await rpc('koppel_bekijk', { p_kort: code.kort })
      if (!actief()) return
      if (!a) { begin(T('Deze code is verlopen of al gebruikt. Maak op het andere apparaat een nieuwe.'), true); return }
      // Klopt de sleutel met wat er op dat scherm staat? Zo niet, dan zit er iemand tussen.
      if (!(await R.pastBij(code, a.publiek))) { begin(T('⚠️ De code past niet bij dat apparaat. Er is niets gekoppeld.'), true); return }
      const naam = document.createElement('div'); naam.id = 'koppelNaam'; naam.textContent = a.naam; naam.style.cssText = 'font-size:20px;font-weight:700;margin:4px 0 12px;color:#fff'
      const ja = knop(T('Voor 12 uur koppelen'), 'hoofd'), eigen = knop(T('Mijn eigen apparaat: altijd')), nee = knop(T('Niet koppelen')); ja.id = 'koppelJa'; eigen.id = 'koppelEigen'
      vak.replaceChildren(alinea(T('Wil je dit apparaat koppelen?')), naam,
        alinea(T('⚠️ Koppel alleen een apparaat dat je nu voor je hebt. Het kan je berichten lezen.')),
        alinea(T('Voor 12 uur: daarna wordt alles daar vanzelf gewist.')), ja,
        Object.assign(alinea(T('Altijd: alleen voor je eigen computer of tablet. Je telefoon werkt hem bij als Stekky op allebei open staat op dezelfde wifi. Wie bij dat apparaat kan, kan ook je Stekky openen.')), { id: 'koppelAltijd' }), eigen, nee)
      document.getElementById('koppelAltijd').style.marginTop = '18px'
      zeg('')
      nee.onclick = () => begin(T('Er is niets gekoppeld.'))
      ja.onclick = () => { zetAan(ja, false); zetAan(eigen, false); akkoord(a, false) }
      eigen.onclick = () => { zetAan(ja, false); zetAan(eigen, false); akkoord(a, true) }
    } catch (e) { if (actief()) begin(foutTekst(e), true) }
  }

  async function akkoord(a, blijvend) {
    try {
      const paar = await R.maakPaar()
      const r = await rpc('koppel_akkoord', { p_id: a.id, p_publiek: paar.publiek, ...(blijvend ? { p_blijvend: true } : {}) })
      if (!actief()) return
      if (!r) { begin(T('Deze code is verlopen of al gebruikt. Maak op het andere apparaat een nieuwe.'), true); return }
      aanvraag = a.id
      const c = document.createElement('div'); c.id = 'koppelCode'; c.textContent = r.code; c.style.cssText = cijferStijl
      const nee = knop(T('Stoppen'))
      vak.replaceChildren(alinea(T('Typ deze 4 cijfers in op het andere apparaat:')), c,
        alinea(T('⚠️ Geef deze code aan niemand. Typ hem alleen in op een apparaat dat je nu voor je hebt.')), nee)
      v.zetVast(true)
      let gestopt = false
      nee.onclick = () => { gestopt = true; rpc('koppel_afbreken', { p_id: a.id }).catch(() => {}); begin(T('Er is niets gekoppeld.')) }
      const tot = Date.now() + r.seconden * 1000
      let stand = 'code', volgende = 0
      while (!gestopt && (stand === 'code' || stand === 'bezig')) {
        if (stand === 'code') zeg(T('Nog {n} seconden geldig', { n: Math.max(0, Math.ceil((tot - Date.now()) / 1000)) }))
        if (Date.now() >= volgende) { volgende = Date.now() + 1500; try { stand = (await rpc('koppel_voortgang', { p_id: a.id })).status } catch (e) {} }
        if (Date.now() > tot + 30000) stand = 'verlopen'
        await slaap(300)
      }
      if (gestopt) return
      if (stand !== 'klaar') { begin(stand === 'verlopen' ? T('De 4 cijfers zijn verlopen. Begin opnieuw met een nieuwe QR-code.') : T('Er is niet gekoppeld: de 4 cijfers waren 3 keer fout.'), true); return }
      await stuurAlles(a, paar, blijvend ? E.maakBand() : null)
    } catch (e) { if (actief()) begin(foutTekst(e), true) }
  }

  async function stuurAlles(a, paar, band) {
    const p = balk(), slot = await wakker()
    vak.replaceChildren(alinea(T('Je gegevens gaan nu naar {naam}. Houd Stekky open op allebei de apparaten.', { naam: a.naam })), p)
    zeg(T('Verbinden… Kijk ook op het andere apparaat: misschien moet je daar nog op een knop tikken.'))
    let lijn = null
    try {
      const sleutels = await R.maakSleutels(paar.prive, a.publiek, a.id)
      lijn = await maakVerbinding(a.id, false)
      const over = await verstuur(lijn.dc, sleutels, uid, band, (n, van) => { p.value = n / van * 100; zeg(T('{n} van {van}', { n, van })) })
      if (band) { E.bewaarToestel(localStorage, uid, a.id, { naam: a.naam, band }); import('./eigentoestel.js?v=1').then(m => m.startTelefoon()).catch(() => {}) }
      begin(over ? T('✓ Gekoppeld! {n} onderdelen waren te groot en zijn niet meegegaan.', { n: over }) : T('✓ Gekoppeld! Je kunt Stekky nu ook op het andere apparaat gebruiken.'))
    } catch (e) {
      console.warn('[koppel]', e)
      await rpc('koppel_stop', { p_id: a.id }).catch(() => {}) // half gekoppeld bestaat niet
      begin(foutTekst(e), true)
    } finally { if (lijn) lijn.pc.close(); if (slot) slot.release().catch(() => {}) }
  }

  begin()
  v.toon()
  // het vel dicht: camera uit en een openstaande code meteen ongeldig
  new MutationObserver((_, o) => { if (!actief()) { o.disconnect(); cameraUit(); if (aanvraag) rpc('koppel_afbreken', { p_id: aanvraag }).catch(() => {}) } }).observe(document.body, { childList: true })
}

// ════════════════ Op het andere apparaat (login.html, nog niet ingelogd) ════════════════
export function koppelDitApparaat() {
  if (R.isGeleend() && !R.isEigen()) { stopHier(); return } // je eigen pc die is uitgelogd: opnieuw koppelen mag gewoon
  const v = maakVel('koppelDit', T('🔗 Koppelen met je telefoon'))
  const vak = document.createElement('div'); vak.style.textAlign = 'center'; v.kaart.append(vak); v.toon()
  const actief = () => vak.isConnected
  const zeg = (t, fout) => { v.status.textContent = t; v.status.style.color = fout ? '#fca5a5' : 'var(--text)' }
  let ronde = 0

  function mislukt(tekst) {
    if (!actief()) return
    v.zetVast(false)
    const k = knop(T('Nieuwe QR-code'), 'hoofd'); k.id = 'koppelNieuw'; k.onclick = begin
    vak.replaceChildren(k); zeg(tekst, true)
  }

  async function begin() {
    const mijn = ++ronde
    vak.replaceChildren(); zeg(T('Even geduld...'))
    try {
      const paar = await R.maakPaar()
      const a = await rpc('koppel_nieuw', { p_publiek: paar.publiek, p_naam: R.apparaatNaam() })
      const afdruk = await R.vingerafdruk(paar.publiek)
      await laadScript('qrcode.min.js?v=1')
      if (!actief()) return
      const qr = document.createElement('div'); qr.id = 'koppelQr'; qr.style.cssText = 'display:inline-block;padding:14px;border-radius:14px;background:#fff;line-height:0;margin:4px 0 10px'
      const tekst = R.qrTekst(a.kort, afdruk.heel); qr.dataset.tekst = tekst
      new window.QRCode(qr, { text: tekst, width: 220, height: 220, correctLevel: window.QRCode.CorrectLevel.M })
      const lang = document.createElement('div'); lang.id = 'koppelLang'; lang.textContent = R.typCode(a.kort, afdruk.kort); lang.style.cssText = 'font:600 17px ui-monospace,Menlo,monospace;margin:0 0 6px;color:#fff'
      vak.replaceChildren(alinea(T('Open Stekky op je telefoon. Ga naar ☰ > Accountinstellingen > 🔗 Apparaat koppelen en scan deze code:')), qr, alinea(T('Scannen lukt niet? Typ dan deze code over op je telefoon:')), lang)
      const tot = Date.now() + a.seconden * 1000
      let stand = 'wacht', volgende = 0
      while (actief() && mijn === ronde && stand === 'wacht') {
        zeg(T('Nog {n} seconden geldig', { n: Math.max(0, Math.ceil((tot - Date.now()) / 1000)) }))
        if (Date.now() >= volgende) { volgende = Date.now() + 1500; try { stand = (await rpc('koppel_stand', { p_id: a.id, p_geheim: a.geheim })).status } catch (e) {} }
        if (Date.now() > tot + 5000) stand = 'verlopen'
        await slaap(300)
      }
      if (!actief() || mijn !== ronde) return
      if (stand === 'code') vraagCijfers(a, paar)
      else mislukt(T('De QR-code is verlopen.'))
    } catch (e) { console.warn('[koppel]', e); mislukt(foutTekst(e)) }
  }

  function vraagCijfers(a, paar) {
    const veld = document.createElement('input'); veld.id = 'koppelCijfers'; veld.inputMode = 'numeric'; veld.maxLength = 4; veld.autocomplete = 'one-time-code'
    veld.style.cssText = invoerStijl + ';font-size:34px;letter-spacing:.3em;text-indent:.3em'; veld.setAttribute('aria-label', T('De 4 cijfers van je telefoon'))
    vak.replaceChildren(alinea(T('Typ de 4 cijfers die nu op je telefoon staan:')), veld); zeg(''); veld.focus()
    let klaar = false
    const einde = tekst => { if (!klaar) { klaar = true; mislukt(tekst) } }
    // op je telefoon gestopt, of de minuut is voorbij
    ;(async () => {
      while (!klaar && actief()) {
        await slaap(2000)
        if (klaar || veld.disabled) continue
        try {
          const s = (await rpc('koppel_stand', { p_id: a.id, p_geheim: a.geheim })).status
          if (veld.disabled) continue
          if (s === 'verlopen') einde(T('De 4 cijfers zijn verlopen. Begin opnieuw met een nieuwe QR-code.'))
          if (s === 'dicht') einde(T('Er is op je telefoon gestopt. Er is niets gekoppeld.'))
        } catch (e) {}
      }
    })()
    veld.oninput = async () => {
      veld.value = veld.value.replace(/\D/g, '')
      if (veld.value.length !== 4 || klaar) return
      veld.disabled = true; zeg(T('Even kijken…'))
      let r
      try {
        const antwoord = await fetch(FUNCTIE, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SLEUTEL }, body: JSON.stringify({ id: a.id, geheim: a.geheim, code: veld.value }) })
        r = await antwoord.json()
      } catch (e) { einde(foutTekst(e)); return }
      if (r.uitslag === 'goed') { klaar = true; haalAlles(a, paar, r); return }
      if (r.uitslag === 'fout') {
        veld.disabled = false; veld.value = ''; veld.focus()
        zeg(r.over === 1 ? T('Dat klopt niet. Je kunt het nog 1 keer proberen.') : T('Dat klopt niet. Je kunt het nog {n} keer proberen.', { n: r.over }), true)
      } else einde(r.uitslag === 'op' ? T('3 keer fout. Begin opnieuw met een nieuwe QR-code.') : r.uitslag === 'verlopen' ? T('De 4 cijfers zijn verlopen. Begin opnieuw met een nieuwe QR-code.') : T('Dit lukte niet. Probeer het later opnieuw.'))
    }
  }

  // Stond er al iets van JOUW account op dit apparaat? Dat wordt vervangen, dus eerst vragen.
  function vraagVervangen() {
    return new Promise(ok => {
      const ja = knop(T('Vervangen en doorgaan'), 'hoofd'), nee = knop(T('Stoppen')); ja.id = 'koppelVervang'
      vak.replaceChildren(alinea(T('Op dit apparaat staan al gegevens van jouw account. Die worden vervangen door die van je telefoon, en gewist als je de koppeling stopt.')), ja, nee)
      zeg(''); ja.onclick = () => ok(true); nee.onclick = () => ok(false)
    })
  }

  async function haalAlles(a, paar, r) {
    v.zetVast(true)
    let lijn = null, vlag = null, eigen = null
    const slot = await wakker()
    try {
      const { data, error } = await supabase.auth.setSession(r.pas)
      if (error || !data.session) throw error || new Error('sessie')
      const uid = data.session.user.id
      const db = await openDb(), fotos = await dbSleutels(db); db.close()
      const lsNu = Object.keys(localStorage).filter(k => !k.startsWith('sb-'))
      if ((lsNu.some(k => k.includes(uid)) || fotos.some(k => String(k).includes(uid))) && !(await vraagVervangen())) {
        await rpc('koppel_stop', { p_id: a.id }).catch(() => {})
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
        mislukt(T('Er is niets gekoppeld.')); return
      }
      // Was dit al je eigen pc? Dan onthouden wat er toen al van een ander stond; de rest is van jou
      const oud = R.leesVlag(), was = oud && oud.uid === uid ? oud : null
      vlag = { id: a.id, uid, tot: new Date(r.tot).getTime(), bezig: true, blijftDbs: was?.blijftDbs || await andereDbs(), blijft: was?.blijft || lsNu.filter(k => !k.includes(uid)), blijftDb: was?.blijftDb || fotos.filter(k => !String(k).includes(uid)) }
      localStorage.setItem(R.VLAG, JSON.stringify(vlag))
      const p = balk()
      vak.replaceChildren(alinea(T('Je gegevens komen nu van je telefoon. Houd Stekky open op allebei de apparaten.')), p); zeg(T('Verbinden…'))
      const sleutels = await R.maakSleutels(paar.prive, r.telefoon, a.id)
      lijn = await maakVerbinding(a.id, true)
      await ontvang(lijn.dc, sleutels, uid, vlag.blijft, vlag.blijftDb, (n, van) => { p.value = n / van * 100; zeg(T('{n} van {van}', { n, van })) }, (band, vingers) => { eigen = { band, vingers } })
      haalMerkjeWeg(localStorage, uid) // hier staat nu je hele Home (tweedetoestel.js)
      if (eigen) await bewaarStaat(uid, { vingers: eigen.vingers, tijd: Date.now() })
      localStorage.setItem(R.VLAG, JSON.stringify({ ...vlag, bezig: false, ...(eigen ? { blijvend: true, band: eigen.band, sessie: sessieNummer(r.pas.access_token) } : {}) }))
      lijn.pc.close()
      zeg(T('✓ Gekoppeld! Stekky gaat open…'))
      location.replace('index.html')
    } catch (e) {
      console.warn('[koppel]', e)
      if (lijn) lijn.pc.close()
      await Promise.race([rpc('koppel_stop', { p_id: a.id }).catch(() => {}), slaap(4000)])
      await Promise.race([supabase.auth.signOut({ scope: 'local' }).catch(() => {}), slaap(4000)])
      if (vlag) await wisGeleend(vlag)
      mislukt(foutTekst(e))
    } finally { if (slot) slot.release().catch(() => {}) }
  }
  begin()
}
