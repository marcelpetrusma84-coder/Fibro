// eigentoestel.js (31 dec 2026, Marcel): 💻 je telefoon werkt je eigen pc vanzelf bij, als Stekky op allebei open staat op
// dezelfde wifi. De regels staan in eigenregels.js, het koppelen zelf in koppelen.js, stoppen in koppelwacht.js.
//
// Hoe het gaat: allebei zitten op het kanaal toestellen-<jouw account> (alleen jij kunt erin). De pc zegt 'hoi', de telefoon
// 'hier'. De pc doet een bod voor een rechtstreekse lijn. Is die er, dan stuurt de telefoon een lijst met kenmerken; de pc
// vraagt wat nieuw of anders is, en gooit weg wat op de telefoon ook weg is. Alles over die lijn is versleuteld met de band.
// Er loopt niets via de server of de tussenserver: lukt het niet rechtstreeks, dan gebeurt er niets.
//   startTelefoon()      op je telefoon (koppelwacht.js, op Home, chat en profiel): luisteren of je pc er is
//   toonPc(plek, boven)  op je pc, op Home: een regel onderaan en een kaartje als er iets nieuws is
//   leesStaat / bewaarStaat(uid)   op je pc: { vingers, tijd } = wat er al is, en van wanneer
import * as R from './koppelregels.js?v=1'
import * as E from './eigenregels.js?v=1'
import { openDb, dbSleutels } from './koppelwacht.js?v=1'
import { haalPrivateKeyOp } from './crypto.js?v=183'
import { isHomeSleutel } from './homekopie.js?v=1'

Object.assign(globalThis.window ? window.FIBRO_EN ||= {} : {}, {
  "💻 {naam} wordt bijgewerkt. Laat Stekky even open.": "💻 Updating {naam}. Keep {app} open for a moment.",
  "💻 Je eigen apparaat, gekoppeld met je telefoon. Veranderen doe je op je telefoon.": "💻 Your own device, linked with your phone. Make changes on your phone.",
  "Laatst bijgewerkt: {tijd}.": "Last updated: {tijd}.", "Nu bijwerken": "Update now",
  "Bijwerken…": "Updating…", "Bijwerken… {n} van {van}": "Updating… {n} of {van}", "✓ Alles is bijgewerkt.": "✓ Everything is up to date.",
  "Je telefoon is niet gevonden. Open Stekky daar ook, op dezelfde wifi.": "Your phone wasn't found. Open {app} there too, on the same Wi-Fi.",
  "Bijwerken lukte niet. Zitten ze op dezelfde wifi? Laat Stekky op allebei open staan.": "Updating didn't work. Are they on the same Wi-Fi? Keep {app} open on both.",
  "Er is iets nieuws van je telefoon.": "There's something new from your phone.", "Laat zien": "Show it",
})
const T = (s, v) => (globalThis.T ? globalThis.T(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))
const slaap = ms => new Promise(r => setTimeout(r, ms))
const opTijd = (p, ms, fout) => Promise.race([p, slaap(ms).then(() => { throw new Error(fout) })])
const MAX_ITEM = 100 * 1048576, VAAK = 10 * 60000

// ── De opslag ──
const doeDb = (db, soort, fn) => new Promise((ok, nee) => { const tx = db.transaction('fotos', soort), q = fn(tx.objectStore('fotos')); tx.oncomplete = () => ok(q?.result); tx.onerror = tx.onabort = () => nee(tx.error) })
export async function leesStaat(uid) {
  try { const db = await openDb(); try { return (await doeDb(db, 'readonly', s => s.get('eigentoestel_' + uid))) || { vingers: {}, tijd: 0 } } finally { db.close() } } catch (e) { return { vingers: {}, tijd: 0 } }
}
export async function bewaarStaat(uid, staat) {
  const db = await openDb()
  try { await doeDb(db, 'readwrite', s => s.put({ ...staat, id: 'eigentoestel_' + uid })) } finally { db.close() }
}

// ── Elkaar vinden ──
async function openKanaal(uid, opBericht, opOpen) {
  const { supabase } = await import('./supabase.js?v=95')
  const k = supabase.channel('toestellen-' + uid, { config: { broadcast: { self: false }, private: true } })
    .on('broadcast', { event: 't' }, m => { Promise.resolve(opBericht(m.payload || {})).catch(e => console.warn('[eigen]', e)) })
    .subscribe((status, fout) => {
      if (status === 'SUBSCRIBED') opOpen()
      // geweigerd (de server is nog niet bijgewerkt): niet blijven proberen
      else if (status === 'CHANNEL_ERROR' && /unauthori[sz]ed|permission/i.test(String(fout?.message || fout || ''))) supabase.removeChannel(k)
    })
  return p => k.send({ type: 'broadcast', event: 't', payload: p })
}

// ── De rechtstreekse lijn: alleen STUN, dus nooit via de tussenserver ──
async function maakPc() {
  const ice = await import('./ice-config.js?v=149')
  const pc = new RTCPeerConnection({ iceServers: ice.ICE_SERVERS.iceServers.filter(s => [].concat(s.urls).every(u => String(u).startsWith('stun:'))) })
  pc.lijn = new Promise((ok, nee) => {
    pc.neemLijn = dc => { dc.binaryType = 'arraybuffer'; dc.wachtrij = []; dc.onmessage = e => dc.wachtrij.push(e.data); if (dc.readyState === 'open') ok(dc); else dc.onopen = () => ok(dc) }
    pc.ondatachannel = e => pc.neemLijn(e.channel)
    pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed') nee(new Error('wifi')) })
  })
  pc.lijn.catch(() => {})
  return pc
}
const verzameld = pc => new Promise(ok => {
  if (pc.iceGatheringState === 'complete') { ok(); return }
  pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') ok() })
  setTimeout(ok, 2500)
})
// Zelfde wifi: alle adressen. Anders alleen die binnen huis, zodat er nooit mobiele data aan op gaat.
async function probeer(pc, sdp) {
  const zelfde = E.zelfdeNet(pc.localDescription.sdp, sdp)
  for (const c of E.bruikbaar(sdp, zelfde)) await pc.addIceCandidate({ candidate: c, sdpMLineIndex: 0 }).catch(() => {})
}

// ════════════════ Op je telefoon ════════════════
let telefoon = null
export async function startTelefoon() {
  if (telefoon) { telefoon(); return }
  const { supabase } = await import('./supabase.js?v=95')
  const uid = (await supabase.auth.getSession()).data?.session?.user?.id
  const mijn = () => E.leesToestellen(localStorage, uid)
  if (!uid || telefoon || R.isGeleend() || !haalPrivateKeyOp(uid) || !Object.keys(mijn()).length) return
  let bezig = false, kanaal = null
  const stuur = async (id, o) => { const t = mijn()[id]; if (t && kanaal) await kanaal({ id, v: await E.dicht(t.band, id, { van: 'tel', ...o }) }) }
  const meld = () => { for (const id of Object.keys(mijn())) stuur(id, { s: 'hier' }).catch(() => {}) }
  telefoon = meld
  kanaal = await openKanaal(uid, async p => {
    const t = mijn()[p.id]
    const o = t && await E.open(t.band, p.id, p.v)
    if (!o || o.van !== 'pc' || bezig) return
    if (o.s === 'hoi') await stuur(p.id, { s: 'hier' })
    if (o.s !== 'bod') return
    bezig = true
    const pil = maakPil(T('💻 {naam} wordt bijgewerkt. Laat Stekky even open.', { naam: t.naam }))
    let pc = null
    try {
      pc = await maakPc()
      await pc.setRemoteDescription({ type: 'offer', sdp: E.zonderKandidaten(o.sdp) })
      await pc.setLocalDescription(await pc.createAnswer()); await verzameld(pc)
      const n = E.willekeurig()
      await stuur(p.id, { s: 'antwoord', ronde: o.ronde, n, sdp: pc.localDescription.sdp })
      await probeer(pc, o.sdp)
      await bedien(await opTijd(pc.lijn, 20000, 'wifi'), await E.lijnSleutels(t.band, p.id, o.n, n), uid, pil)
    } catch (e) { console.log('[eigen] niet bijgewerkt:', e?.message) } finally { pc?.close(); pil.weg(); bezig = false }
  }, meld)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') meld() })
}
function maakPil(tekst) {
  let el = null, timer = null
  return {
    toon() { timer ??= setTimeout(() => { el = document.createElement('div'); el.id = 'eigenPil'; el.setAttribute('role', 'status'); el.textContent = tekst
      el.style.cssText = 'position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9000;max-width:min(92vw,420px);box-sizing:border-box;padding:10px 16px;border-radius:14px;background:#2a1740;border:1px solid rgba(192,132,252,0.55);color:#f3e8ff;font-size:14px;line-height:1.4;text-align:center;pointer-events:none'
      document.body.append(el) }, 1500) },
    weg() { clearTimeout(timer); el?.remove() }
  }
}
const haal = (db, k) => doeDb(db, 'readonly', s => s.get(k))
const maat = r => Object.values(r).reduce((a, w) => a + (typeof w === 'string' ? w.length : w?.size || w?.byteLength || 0), 0)
// De kenmerken van alles wat mee mag. Kan de databank met foto's niet open, dan stopt het (dan lijkt niets 'weg').
export async function maakLijst(uid, db, opStap) {
  const uit = {}
  for (const k of Object.keys(localStorage)) if (R.magMeeLs(k, uid)) uit['l:' + k] = await E.vinger(localStorage.getItem(k))
  for (const k of await dbSleutels(db)) {
    if (!R.magMeeDb(k, uid)) continue
    opStap?.()
    const r = await haal(db, k)
    if (r && maat(r) <= MAX_ITEM) uit['d:' + k] = await E.vinger(r)
  }
  return uit
}
async function bedien(dc, sleutels, uid, pil) {
  const db = await openDb(), z = R.maakZender(R.maakStuur(dc), sleutels.heen)
  const hart = R.hartslag(z) // veel foto's op een trage telefoon: de lijst maken duurt soms langer dan je pc wil wachten
  try {
    await new Promise((ok, nee) => {
      dc.onclose = () => nee(new Error('dicht'))
      const verstuur = async namen => {
        if (namen.length) pil.toon()
        for (const k of namen) {
          if (typeof k !== 'string' || !E.magMee(k, uid)) continue
          const naam = k.slice(2), w = k[0] === 'l' ? localStorage.getItem(naam) : await haal(db, naam)
          if (w == null) continue
          try { await z.item(k[0] === 'l' ? 'ls' : 'db', naam, w) } catch (e) { if (e.message !== 'kan niet mee') throw e }
        }
        await z.bericht({ s: 'einde' })
      }
      R.luister(dc, R.maakOntvanger(sleutels.terug, async m => {
        if (m.s === 'vraag') await z.item('lijst', '', await maakLijst(uid, db, hart.stap))
        if (m.s === 'klaar') ok()
      }, (soort, naam, w) => { if (soort === 'geef' && Array.isArray(w)) verstuur(w).catch(nee) }, nee))
    })
  } finally { hart.stop(); dc.onclose = null; db.close() }
}

// ════════════════ Op je pc ════════════════
// opStand({ s, n, van, nieuw }): s = 'bezig', 'klaar' (nieuw = er is iets aan je Home veranderd), 'mislukt' of 'geen'
export async function startPc(vlag, opStand) {
  const { uid, id, band } = vlag, staat = await leesStaat(uid)
  let bezig = false, wacht = null, meteen = false, kanaal = null, mis = 0, nietVoor = 0
  const stuur = async o => kanaal && kanaal({ id, v: await E.dicht(band, id, { van: 'pc', ...o }) })
  const hoi = () => stuur({ s: 'hoi' }).catch(() => {})
  const mag = () => !bezig && document.visibilityState === 'visible' && (meteen || (Date.now() - staat.tijd > VAAK && Date.now() > nietVoor))

  async function werkBij() {
    bezig = true; meteen = false
    let pc = null
    const uit = { nieuw: false } // ook na een half gelukte keer is er al iets te zien
    try {
      opStand({ s: 'bezig' })
      pc = await maakPc()
      pc.neemLijn(pc.createDataChannel('eigen', { ordered: true }))
      await pc.setLocalDescription(await pc.createOffer()); await verzameld(pc)
      const n = E.willekeurig(), ronde = E.willekeurig()
      const antwoord = new Promise(ok => { wacht = { ronde, ok } })
      await stuur({ s: 'bod', ronde, n, sdp: pc.localDescription.sdp })
      const a = await opTijd(antwoord, 12000, 'antwoord')
      await pc.setRemoteDescription({ type: 'answer', sdp: E.zonderKandidaten(a.sdp) })
      await probeer(pc, a.sdp)
      await neem(await opTijd(pc.lijn, 20000, 'wifi'), await E.lijnSleutels(band, id, n, a.n), vlag, staat, opStand, uit)
      staat.tijd = Date.now(); mis = 0
      opStand({ s: 'klaar', ...uit })
    } catch (e) { console.log('[eigen] niet bijgewerkt:', e?.message); nietVoor = Date.now() + 5 * 60000 * 2 ** Math.min(mis++, 3); /* niet elke minuut opnieuw */ opStand({ s: 'mislukt', ...uit }) } finally {
      wacht = null; pc?.close()
      await bewaarStaat(uid, staat).catch(e => console.warn('[eigen]', e)) // ook na een half gelukte keer: dan gaat de volgende daar verder
      bezig = false
    }
  }
  kanaal = await openKanaal(uid, async p => {
    if (p.id !== id) return
    const o = await E.open(band, id, p.v)
    if (!o || o.van !== 'tel') return
    if (o.s === 'hier' && mag()) werkBij()
    if (o.s === 'antwoord' && wacht && o.ronde === wacht.ronde) wacht.ok(o)
  }, hoi)
  setInterval(() => { if (mag()) hoi() }, 60000)
  document.addEventListener('visibilitychange', () => { if (mag()) hoi() })
  return {
    tijd: () => staat.tijd,
    async nu() { if (bezig) return; meteen = true; opStand({ s: 'bezig' }); hoi(); await slaap(6000); if (meteen && !bezig) { meteen = false; opStand({ s: 'geen' }) } }
  }
}
// Hoort dit bij wat je op Home ziet? Dan is het de moeite om de pagina opnieuw te laten zien.
const isHome = (k, uid) => (k[0] === 'l' ? isHomeSleutel(k.slice(2), uid) : k.includes(uid) && !/^d:(chatfoto|groep)_/.test(k))

async function neem(dc, sleutels, vlag, staat, opStand, uit) {
  const { uid } = vlag, db = await openDb(), z = R.maakZender(R.maakStuur(dc), sleutels.terug)
  let lijst = null, n = 0, van = 0
  try {
    await new Promise((ok, nee) => {
      let stil
      const leeft = () => { clearTimeout(stil); stil = setTimeout(() => nee(new Error('stil')), 60000) }
      leeft(); dc.onclose = () => { clearTimeout(stil); nee(new Error('dicht')) }
      // eerst onclose eraf: na 'klaar' hangt je telefoon meteen op, en dat is dan geen fout
      const klaar = async () => { dc.onclose = null; clearTimeout(stil); await z.bericht({ s: 'klaar' }).catch(() => {}); await slaap(200); ok() }
      const opItem = async (soort, naam, w) => {
        if (soort === 'lijst') {
          lijst = w
          const d = E.verschil({ lijst, mijn: staat.vingers, uid, blijft: vlag.blijft, blijftDb: vlag.blijftDb, heeft: k => localStorage.getItem(k.slice(2)) !== null })
          for (const k of d.weg) {
            if (k[0] === 'l') localStorage.removeItem(k.slice(2)); else await doeDb(db, 'readwrite', s => s.delete(k.slice(2)))
            delete staat.vingers[k]; if (isHome(k, uid)) uit.nieuw = true
          }
          van = d.geef.length
          if (van) await z.item('geef', '', d.geef); else await klaar()
          return
        }
        const k = (soort === 'ls' ? 'l:' : 'd:') + naam
        if (!lijst || !(k in lijst) || !E.magMee(k, uid) || (soort === 'ls' ? vlag.blijft : vlag.blijftDb)?.includes(naam)) return
        opStand({ s: 'bezig', n: ++n, van })
        try {
          if (soort === 'ls') { if (typeof w !== 'string') return; localStorage.setItem(naam, w) } else { if (!w || w.id !== naam) return; await doeDb(db, 'readwrite', s => s.put(w)) }
        } catch (e) { console.warn('[eigen] past niet:', naam); return } // geen plek: volgende keer opnieuw
        staat.vingers[k] = lijst[k]; if (isHome(k, uid)) uit.nieuw = true
      }
      const neemIn = R.maakOntvanger(sleutels.heen, async m => { if (m.s === 'einde') await klaar() }, opItem, nee, leeft)
      R.luister(dc, b => { leeft(); neemIn(b) })
      z.bericht({ s: 'vraag' }).catch(nee)
    })
  } finally { dc.onclose = null; db.close() }
}

export async function toonPc(plek, boven) {
  const vlag = R.leesVlag()
  if (!R.isEigen() || !plek || document.getElementById('eigenRegel')) return
  const vak = document.createElement('div'), t = document.createElement('div'), stand = document.createElement('div'), k = document.createElement('button')
  vak.id = 'eigenRegel'; stand.id = 'eigenStand'; stand.setAttribute('role', 'status'); k.id = 'eigenNu'; k.type = 'button'
  vak.style.cssText = 'max-width:600px;margin:0 auto 12px;padding:0 20px;font-size:13px;line-height:1.5;text-align:center;color:var(--text);text-shadow:0 1px 3px rgba(0,0,0,0.85)'
  k.style.cssText = 'min-height:44px;margin-top:8px;padding:0 18px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:700;cursor:pointer'
  t.textContent = T('💻 Je eigen apparaat, gekoppeld met je telefoon. Veranderen doe je op je telefoon.'); k.textContent = T('Nu bijwerken')
  vak.append(t, stand, k); plek.append(vak)
  let pc = null
  const laatst = () => { const w = pc?.tijd(); return w ? T('Laatst bijgewerkt: {tijd}.', { tijd: new Date(w).toLocaleString(globalThis.T?.locale || 'nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) }) : '' }
  const opStand = o => {
    k.disabled = o.s === 'bezig'; k.style.opacity = k.disabled ? '0.6' : '1'
    stand.textContent = o.s === 'bezig' ? (o.van ? T('Bijwerken… {n} van {van}', o) : T('Bijwerken…'))
      : o.s === 'klaar' ? T('✓ Alles is bijgewerkt.')
      : o.s === 'geen' ? T('Je telefoon is niet gevonden. Open Stekky daar ook, op dezelfde wifi.')
      : T('Bijwerken lukte niet. Zitten ze op dezelfde wifi? Laat Stekky op allebei open staan.')
    if (o.nieuw && boven && !document.getElementById('eigenNieuw')) {
      const kaart = document.createElement('div'), wat = document.createElement('span'), toon = document.createElement('button')
      kaart.id = 'eigenNieuw'; kaart.setAttribute('role', 'status'); wat.textContent = T('Er is iets nieuws van je telefoon.')
      kaart.style.cssText = 'margin:8px 0 4px;padding:12px 14px;border-radius:14px;border:1px solid rgba(192,132,252,0.55);background:#2a1740;color:#f3e8ff;font-size:14px;line-height:1.5;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between'
      toon.id = 'eigenToon'; toon.type = 'button'; toon.textContent = T('Laat zien'); toon.style.cssText = k.style.cssText + ';margin-top:0;opacity:1'; toon.onclick = () => location.reload()
      kaart.append(wat, toon); boven.append(kaart)
    }
  }
  k.onclick = () => pc?.nu()
  pc = await startPc(vlag, opStand)
  if (!stand.textContent) stand.textContent = laatst()
}
