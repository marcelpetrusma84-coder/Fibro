// v267 (25 nov 2026): ook de inhoud van kant-en-klare widgets uit Stekky Studio ('klein:mix', layouts.js)
// v254 (4 november 2026): event 'fibro-sync-item' bij elk binnengekomen onderdeel van een vriend (itemBinnen)
// v266 (19 nov 2026): ook de weer-widget (weer_<uid>, weer.js)
// 25 nov 2026: de weer-widget is weg, het weer gaat niet meer mee
// v264 (19 nov 2026): ook de Mastodon-widget (mastodon_<uid> en zijn fotootjes widgetbg_mastodon_<uid>, mastodon.js)
// v263 (19 nov 2026): de fotootjes van de RSS-widget (widgetbg_rss_<uid>, één plaatje) gaan mee als achtergrond
// v262 (19 nov 2026): ook de RSS-widget (rss_<uid>, rsswidget.js)
// v261 (18 nov 2026): ook de radio (radio_<uid>, radio.js)
// v260 (18 nov 2026): de miniatuur (PeerTube) en albumhoes (muziek) gaan mee als achtergrond (widgetbg_peertube/_muziekwidget)
// v259 (18 nov 2026): ook de muziek-widget (muziekwidget_<uid>, muziekwidget.js)
// v258 (18 nov 2026): ook de PeerTube-widget (peertube_<uid>) gaat mee naar vrienden (peertube.js)
// v253 (4 november 2026): ook de quiz-widget (quiz_<uid>, widgetbg_quiz) gaat mee naar vrienden (quiz.js)
// sync.js — P2P widget-sync via WebRTC DataChannel (v146: vraag over muziek via relay ook in het Engels)
// v155: ook je eigen stickers (eigenstickers.js) gaan mee, en de vriend van de open chat gaat voor (syncMetVriend).
// v162: het pakketje van een sticker heeft ook zijn versie (t = tijd van bewaren); weggooien laat bij de vriend een
// grafsteen achter; Fibro onthoudt welke versie een vriend al heeft (fibro_stickerbij_<ik>_<vriend>) en een sticker
// die via de server meeging (de vriend was offline, fibro_serversticker_<ik>_<vriend>) telt weer af zodra jullie
// rechtstreeks verbonden zijn (zie chat.html).
// Stap A: presence ✓ | Stap B: DataChannel ping-pong
// Zelfde signaling-patroon als bellen.js: gedeeld kanaal met gesorteerde IDs
// v247: om de beurt met alle online vrienden (syncbeurt.js): eerst vragen ('syncbeurt' via paren.js), dan verbinden;
// klaar met een vriend (alles binnen, aan beide kanten), dan door naar de volgende.
import { zorgEigenaar } from './toesteleigenaar.js?v=1'
import { supabase } from './supabase.js?v=95'
import { ICE_SERVERS, iceReady } from './ice-config.js?v=149'
import { startParen, opOnline, opNieuwePagina, onlineVrienden, vrienden as parenVrienden, opBericht, stuurNaar, zetKenmerk, heeftKenmerk } from './paren.js?v=2'
import * as SB from './syncbeurt.js?v=1'
import * as Postbus from './postbus.js?v=1' // v251: kleine profielupdates ook als je niet tegelijk online bent
import { versleutel, ontsleutelBericht, haalPrivateKeyOp, sleutelVingerafdruk, isZelfdeSleutel } from './crypto.js?v=183'
import { eigenHandtekening, bewaarVriendHandtekening } from './profielbundel.js?v=2' // 17 nov 2026: profiel via vrienden, stap 3
import { isGeleend } from './koppelregels.js?v=1'
import { deeltHome, zetMerkje } from './tweedetoestel.js?v=1' // 31 dec 2026: een leeg tweede toestel stuurt niets van Home
import * as Doorgeven from './doorgeven.js?v=11' // 17 nov 2026: stap 4, een profiel via een gezamenlijke vriend

let huidigeUserId = null
let onlineGebruikers = new Set()
let onOnlineChangeCallback = null
let vrienden = new Set()

let syncKanaal = null
let peerConnection = null
let dataChannel = null
let syncPartnerId = null
let isInitiator = false
let p2pStatus = ''
let iceBuffer = []
let offerRetryCount = 0
let offerRetryTimer = null
let syncTimeout = null
let isRelayConnection = false // TURN/relay detectie
let relayCheck = null        // belofte: relay-detectie klaar (v106)
let eigenKlaar = false       // ik heb alles van de vriend (v106)
let anderKlaar = false       // de vriend heeft alles van mij (v106)
// v112: de video van een vriend wordt pas opgehaald als iemand hem wil zien
let videoVraag = null        // { vriendId, opVoortgang, resolve, reject, timer }
let voorkeurVriend = null    // met deze vriend eerst verbinden (voor een videovraag)
let chatVriend = null        // v155: de vriend van de open chat gaat voor (syncMetVriend)
let manifestVan = null       // van welke vriend het laatste manifest binnenkwam
let laatsteVideoHash = null  // video volgens dat manifest (null = geen video)

// ── Rust na relay-sync (v106): via TURN kost elke sync tegoed. Is alles aan beide
// kanten up-to-date, dan wordt de relay-verbinding gesloten en start sync met die
// vriend een kwartier niet opnieuw. Directe verbindingen merken hier niets van.
const RELAY_RUST_MS = 15 * 60 * 1000
function rustSleutel(id) { return 'fibro_relay_rust_' + huidigeUserId + '_' + id }
function inRust(id) {
  try { return Date.now() - Number(localStorage.getItem(rustSleutel(id)) || 0) < RELAY_RUST_MS }
  catch (e) { return false }
}
// -- Herstel na mislukte verbinding (v107): mislukt een sync-verbinding, dan stopt
// sync netjes en probeert het later opnieuw, met een pauze die steeds langer wordt
// (30 s, 1, 2, 4, max 5 min; v116). Bewaard per account en vriend, zodat een
// paginawissel de pauze niet opheft. Een gelukte verbinding wist de pauze.
// v116: komt de app weer in beeld of het netwerk terug, dan vervalt de pauze (zie wekSync).
function pauzeSleutel(id) { return 'fibro_sync_pauze_' + huidigeUserId + '_' + id }
function leesPauze(id) {
  try { const p = JSON.parse(localStorage.getItem(pauzeSleutel(id)) || 'null'); return p && typeof p === 'object' ? p : null }
  catch (e) { return null }
}
function inPauze(id) { const p = leesPauze(id); return !!p && Date.now() < Number(p.tot || 0) }
function wisPauze(id) { try { localStorage.removeItem(pauzeSleutel(id)) } catch (e) {} }
let pauzeTimer = null
function mislukking(id, reden) {
  if (!id) return
  const n = Math.min(10, (Number((leesPauze(id) || {}).n) || 0) + 1)
  const ms = Math.min(5 * 60 * 1000, 30000 * Math.pow(2, n - 1))
  try { localStorage.setItem(pauzeSleutel(id), JSON.stringify({ n, tot: Date.now() + ms })) } catch (e) {}
  console.log('[sync] ' + reden + ' - nieuwe poging met deze vriend over ' + Math.round(ms / 1000) + ' s')
  planPauze()
}
// Wekker voor het einde van de eerstvolgende pauze van een online vriend (ook na een paginawissel)
function planPauze() {
  clearTimeout(pauzeTimer)
  pauzeTimer = null
  let eerst = Infinity
  for (const id of onlineGebruikers) {
    if (!vrienden.has(id) || inRust(id) || !inPauze(id)) continue
    eerst = Math.min(eerst, Number(leesPauze(id).tot))
  }
  if (eerst === Infinity) return
  pauzeTimer = setTimeout(() => { pauzeTimer = null; checkSyncStart() }, Math.max(0, eerst - Date.now()) + 100)
}

// -- Wekken (v116): komt de app weer in beeld (na minstens 10 s weg) of komt het
// netwerk terug, dan meteen opnieuw proberen in plaats van de pauze uit te zitten.
// Het aantal mislukkingen blijft staan: mislukt het weer, dan loopt de pauze verder op.
const WEK_NA_VERBORGEN_MS = 10000
let verborgenSinds = 0
function wekSync(reden) {
  if (!heeftSlot || !huidigeUserId) return
  let opgeheven = 0
  for (const id of vrienden) {
    const p = leesPauze(id)
    if (!p || Date.now() >= Number(p.tot || 0)) continue
    try { localStorage.setItem(pauzeSleutel(id), JSON.stringify({ n: Number(p.n) || 0, tot: 0 })) } catch (e) {}
    opgeheven++
  }
  console.log('[sync] ' + reden + (opgeheven ? ' - pauze opgeheven voor ' + opgeheven + ' vriend(en)' : ''))
  const pc = peerConnection
  if (pc && pc._wasVerbonden && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')) verbindingHapert(pc)
  checkSyncStart()
}
function luisterNaarWekkers() {
  window.addEventListener('online', () => wekSync('Netwerk terug'))
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { verborgenSinds = Date.now(); return }
    const weg = verborgenSinds ? Date.now() - verborgenSinds : 0
    verborgenSinds = 0
    if (weg >= WEK_NA_VERBORGEN_MS) wekSync('App weer in beeld')
  })
}

// -- Herstel van een weggevallen verbinding (v116): eerst een ICE-restart op dezelfde
// verbinding (het datakanaal blijft bestaan, een video-overdracht loopt door). Alleen de
// initiatiefnemer start die; de ander vraagt erom met 'herstart-vraag'. Lukt het niet
// binnen 15 s (of heeft de vriend nog een oude sync.js), dan helemaal opnieuw zoals voorheen.
const HERSTART_MS = 15000
let herstartTimer = null
let herstartPogingen = 0
function verbindingHapert(pc) {
  if (pc !== peerConnection || !pc._wasVerbonden || herstartTimer) return
  if (herstartPogingen >= 2) { volledigOpnieuw('Herstel lukt niet'); return }
  herstartPogingen++
  console.log('[sync] Verbinding hapert - ICE-restart (poging ' + herstartPogingen + ')')
  zetP2pStatus('herstellen...')
  herstartTimer = setTimeout(() => {
    herstartTimer = null
    if (pc !== peerConnection || pc.connectionState === 'connected') return
    volledigOpnieuw('ICE-restart lukte niet binnen ' + (HERSTART_MS / 1000) + ' s')
  }, HERSTART_MS)
  if (isInitiator) doeIceRestart(pc)
  else stuurSignaal('herstart-vraag').catch(() => {})
}
function volledigOpnieuw(reden) {
  console.log('[sync] ' + reden + ' - sync opnieuw')
  stopSync()
  setTimeout(checkSyncStart, 1000)
}
async function doeIceRestart(pc) {
  try {
    if (pc !== peerConnection || pc.signalingState === 'closed') return
    if (pc.signalingState === 'have-local-offer' && pc.localDescription) {
      // vorige restart nog niet beantwoord: hetzelfde offer nog eens sturen
      await stuurSignaal('herstart', pc.localDescription)
      return
    }
    if (pc.signalingState !== 'stable') return
    const offer = await pc.createOffer({ iceRestart: true })
    if (pc !== peerConnection) return
    await pc.setLocalDescription(offer)
    await stuurSignaal('herstart', pc.localDescription)
  } catch (e) { console.log('[sync] ICE-restart fout:', e && e.message) }
}
function dtlsVingerafdruk(sdp) {
  const m = /a=fingerprint:(\S+ \S+)/.exec(typeof sdp === 'string' ? sdp : '')
  return m ? m[1].toLowerCase() : null
}

function controleerRust() {
  if (!eigenKlaar || !anderKlaar || !isRelayConnection || !syncPartnerId) return
  const partner = syncPartnerId
  try { localStorage.setItem(rustSleutel(partner), String(Date.now())) } catch (e) {}
  console.log('[sync] Relay-sync compleet - verbinding dicht, 15 min rust met', partner)
  setTimeout(() => { if (syncPartnerId === partner) stopSync() }, 2000)
}

// ── Tabblad-slot: maar één tabblad mag de sync draaien ──
const SLOT_SLEUTEL = 'fibro_sync_slot'
const SLOT_ID = Math.random().toString(36).slice(2)
let slotTimer = null
let heeftSlot = false

function slotProberen() {
  try {
    const nu = Date.now()
    const ruw = localStorage.getItem(SLOT_SLEUTEL)
    const huidig = ruw ? JSON.parse(ruw) : null
    if (!huidig || huidig.id === SLOT_ID || nu - huidig.tijd > 8000) {
      localStorage.setItem(SLOT_SLEUTEL, JSON.stringify({ id: SLOT_ID, tijd: nu }))
      return true
    }
    return false
  } catch (e) { return true }
}

function slotVrijgeven() {
  try {
    const ruw = localStorage.getItem(SLOT_SLEUTEL)
    if (ruw && JSON.parse(ruw).id === SLOT_ID) localStorage.removeItem(SLOT_SLEUTEL)
  } catch (e) {}
}

// ICE_SERVERS komt uit ice-config.js (import staat bovenaan)

export function initSync(userId, callbacks = {}) {
  huidigeUserId = userId
  onOnlineChangeCallback = callbacks.onOnlineChange || null
  // 30 dec 2026: op een gekoppeld apparaat (koppelen.js) staat maar een geleende kopie van je profiel: die gaat niet naar
  // je vrienden. Dat blijft je telefoon doen.
  if (isGeleend()) { console.log('[sync] Gekoppeld apparaat - geen sync'); return }
  // 31 dec 2026: geen sleutel en geen Home hier? Dan is dit niet je eerste toestel (tweedetoestel.js)
  if (!haalPrivateKeyOp(userId)) zetMerkje(localStorage, userId)
  window.addEventListener('pagehide', slotVrijgeven)
  luisterNaarWekkers()
  slotTimer = setInterval(() => {
    const nu = slotProberen()
    if (nu && !heeftSlot) {
      heeftSlot = true
      console.log('[sync] Slot verkregen - sync actief in dit tabblad (v122)')
      laadVrienden().then(() => startPresence())
      startProfielVersie()
    } else if (!nu && heeftSlot) {
      heeftSlot = false
      console.log('[sync] Slot verloren - sync gestopt')
      // 31 dec 2026: dan ook echt ophouden (eerst liepen de verbinding en de klokjes door, naast die van het andere tabblad)
      wachtOp = null; clearTimeout(wachtTimer); clearTimeout(beurtTimer); beurtTimer = null
      if (syncPartnerId) stopSync()
    }
  }, 3000)
  if (slotProberen()) {
    heeftSlot = true
    console.log('[sync] Slot verkregen - sync actief in dit tabblad (v122)')
    laadVrienden().then(() => startPresence())
    startProfielVersie()
  } else {
    console.log('[sync] Ander tabblad heeft de sync - dit tabblad wacht')
  }
}

// v121 (stap B deel 4): wie er online is, komt uit paren.js: per vriend een afgeschermd
// kanaal (paar_<a>_<b>, private), gedeeld met p2pfoto.js en meldingen.js. Het oude
// openbare kanaal fibro-online is weg: alleen vrienden zien nog dat je online bent.
let presenceBezig = false
function startPresence() {
  if (presenceBezig) { console.log('[sync] Presence al bezig - dubbele start genegeerd'); onlineVeranderd(); return }
  presenceBezig = true
  opOnline(onlineVeranderd)
  opNieuwePagina(vriendNieuwePagina)
  opBericht('syncbeurt', beurtBericht)   // v247
  zetKenmerk('syncbeurt', true)          // v247: vrienden zien dat deze pagina om de beurt synct
  onlineVeranderd()
}

function onlineVeranderd() {
  vrienden = new Set(parenVrienden())
  const nu = new Set(onlineVrienden())
  const anders = nu.size !== onlineGebruikers.size || [...nu].some((id) => !onlineGebruikers.has(id))
  onlineGebruikers = nu
  if (anders) {
    console.log('[sync] Online vrienden:', [...onlineGebruikers])
    if (onOnlineChangeCallback) onOnlineChangeCallback([...onlineGebruikers])
    toonDebugBadge()
  }
  if (syncPartnerId && !onlineGebruikers.has(syncPartnerId)) stopSync()
  if (!heeftSlot) return   // 31 dec 2026: het andere tabblad doet de sync
  if (wachtOp && !onlineGebruikers.has(wachtOp)) { wachtOp = null; clearTimeout(wachtTimer) }
  if (naarChatVriend(false)) return
  if (syncPartnerId) { probeerVolgende(); return } // v247
  checkSyncStart()
}

// v107: de vriend opende een nieuwe pagina terwijl wij nog aan zijn oude pagina hingen
// (zelfde naam, dus geen 'weg'-melding). Opnieuw beginnen; de online-melding die hierna
// komt (paren.js), start de sync weer.
function vriendNieuwePagina(id) {
  if (id && id === syncPartnerId && !(dataChannel && dataChannel.readyState === 'open')) {
    console.log('[sync] Vriend opnieuw online - sync opnieuw')
    stopSync()
  }
}

async function laadVrienden() {
  await zorgEigenaar(huidigeUserId) // 31 dec 2026: nooit de muziek of stijl van een ander account op dit toestel delen
  vrienden = new Set(await startParen(huidigeUserId))
  console.log('[sync] Vrienden geladen:', vrienden.size)
}

// ── Om de beurt (v247, syncbeurt.js) ──
// klaarOp: wanneer het met elke vriend voor het laatst helemaal klaar was (ook over paginawissels heen).
// bezigTot: tot wanneer een vriend 'nee' zei. wachtOp: wie ik net gevraagd heb.
let wachtOp = null, wachtNr = 0, wachtTimer = null, beurtTimer = null
const bezigTot = {}
function klaarSleutel() { return 'fibro_sync_klaar_' + huidigeUserId }
function leesKlaarOp() {
  try { const k = JSON.parse(localStorage.getItem(klaarSleutel()) || '{}'); return k && typeof k === 'object' ? k : {} }
  catch (e) { return {} }
}
function zetKlaarOp(id, tijd) {
  const k = leesKlaarOp()
  k[id] = tijd
  for (const x of Object.keys(k)) if (!vrienden.has(x) && x !== id) delete k[x]
  try { localStorage.setItem(klaarSleutel(), JSON.stringify(k)) } catch (e) {}
}
// Vrienden die volgens de server (profiel_versie, bewaard door de pagina Vrienden) iets nieuws hebben
function vriendenMetNieuws() {
  const uit = new Set()
  try {
    const l = JSON.parse(localStorage.getItem('fibro_vriendenpagina_' + huidigeUserId) || 'null')
    for (const f of (l && Array.isArray(l.data) ? l.data : [])) {
      const p = f && f.profiles
      if (!p || typeof p.id !== 'string' || typeof p.profiel_versie !== 'string' || !p.profiel_versie.startsWith('p2-')) continue
      let bij = null
      try { bij = JSON.parse(localStorage.getItem('fibro_syncbij_' + huidigeUserId + '_' + p.id) || 'null') } catch (e) {}
      const bekend = bij && typeof bij === 'object' ? [bij.v].concat(Array.isArray(bij.oud) ? bij.oud : []) : []
      if (!bekend.includes(p.profiel_versie)) uit.add(p.id)
    }
  } catch (e) {}
  return uit
}
const magNu = (id) => vrienden.has(id) && onlineGebruikers.has(id) && !inRust(id) && !inPauze(id)
const beschermd = (id) => !!id && (id === chatVriend || id === voorkeurVriend || !!(videoVraag && videoVraag.vriendId === id))
function beurtGegevens(behalve) {
  const kandidaten = [...onlineGebruikers].filter(magNu)
  return { kandidaten, voorkeur: [voorkeurVriend, chatVriend].filter(Boolean), klaarOp: leesKlaarOp(), bezigTot,
    nieuw: vriendenMetNieuws(), achteraan: new Set(kandidaten.filter((id) => !heeftKenmerk(id, 'syncbeurt'))), nu: Date.now(), behalve }
}
function planBeurt(g) {
  clearTimeout(beurtTimer)
  beurtTimer = null
  const m = SB.volgendeMoment(g)
  if (m === Infinity) return
  beurtTimer = setTimeout(() => { beurtTimer = null; if (syncPartnerId) probeerVolgende(); else checkSyncStart() }, Math.max(0, m - Date.now()) + 200)
}

function checkSyncStart() {
  if (!heeftSlot || syncPartnerId || wachtOp) return
  const g = beurtGegevens(null)
  const ander = SB.kiesVolgende(g)
  if (!ander) { planPauze(); planBeurt(g); return }
  vraagBeurt(ander)
}

// Eerst vragen of de vriend wil (en kan). Een vriend met een oudere Fibro kent de vraag niet (geen kenmerk
// 'syncbeurt'): dan meteen verbinden, zoals vroeger.
async function vraagBeurt(id) {
  if (!heeftKenmerk(id, 'syncbeurt')) { beginMet(id); return }
  wachtOp = id
  const nr = ++wachtNr
  clearTimeout(wachtTimer)
  wachtTimer = setTimeout(() => {
    if (wachtOp !== id || wachtNr !== nr) return
    console.log('[sync] Geen antwoord van', id, '- later opnieuw')
    wachtOp = null
    bezigTot[id] = Date.now() + 20000
    checkSyncStart()
  }, SB.VRAAG_MS)
  console.log('[sync] Vraag om te syncen:', id)
  const r = await stuurNaar(id, 'syncbeurt', { type: 'vraag' }).catch(() => 'fout')
  if (r !== 'ok' && wachtOp === id && wachtNr === nr) { clearTimeout(wachtTimer); wachtOp = null; beginMet(id) }
}

function beginMet(ander) {
  if (wachtOp === ander) { wachtOp = null; clearTimeout(wachtTimer) }
  if (syncPartnerId) return
  syncPartnerId = ander
  isInitiator = huidigeUserId < ander
  console.log('[sync] Start sync met', ander, '- initiator:', isInitiator)
  zetP2pStatus('verbinden...')
  openSyncKanaal(ander).catch((e) => console.log('[sync] Synckanaal openen mislukt:', e && e.message))
}

// Een vriend vraagt, of antwoordt (alleen het tabblad met de sync doet mee)
function beurtBericht(data, van) {
  if (!heeftSlot || !data || typeof data.type !== 'string' || !van || van === huidigeUserId || !vrienden.has(van)) return
  if (data.type === 'vraag') {
    const b = SB.beslisVraag({ van, partner: syncPartnerId, klaar: !!(syncPartnerId && eigenKlaar && anderKlaar),
      beschermd: beschermd(syncPartnerId), wachtOp, inRust: inRust(van) })
    stuurNaar(van, 'syncbeurt', { type: b.antwoord, reden: b.reden || null }).catch(() => {})
    console.log('[sync] Vraag van', van, '->', b.antwoord, b.reden || '')
    if (b.antwoord !== 'ja') return
    if (b.stopEerst && syncPartnerId) stopSync()
    if (wachtOp) { wachtOp = null; clearTimeout(wachtTimer) }
    wisPauze(van)
    beginMet(van)
  } else if (data.type === 'ja') {
    if (wachtOp === van) beginMet(van)
  } else if (data.type === 'nee') {
    if (wachtOp !== van) return
    wachtOp = null
    clearTimeout(wachtTimer)
    const reden = ['bezig', 'wacht', 'rust'].includes(data.reden) ? data.reden : 'bezig'
    bezigTot[van] = Date.now() + SB.wachtNaNee(reden)
    setTimeout(checkSyncStart, 300)
  }
}

// Klaar met deze vriend (alles binnen, aan beide kanten)? Dan onthouden en door naar de volgende.
function naKlaar() {
  if (syncPartnerId && eigenKlaar && !anderKlaar) wachtOpOudeVriend()
  if (!syncPartnerId || !eigenKlaar || !anderKlaar) return
  zetKlaarOp(syncPartnerId, Date.now())
  setTimeout(() => { if (syncPartnerId) probeerVolgende(); else checkSyncStart() }, 2500)
}
// Een vriend met een oudere Fibro (geen kenmerk 'syncbeurt') stuurt na het ophalen geen 'klaar'. Ben ik klaar en
// vraagt hij 15 s niets meer, dan is hij het ook.
let laatsteGeef = 0, oudKlaarTimer = null
function wachtOpOudeVriend() {
  clearTimeout(oudKlaarTimer)
  const partner = syncPartnerId
  if (!partner || !eigenKlaar || anderKlaar || heeftKenmerk(partner, 'syncbeurt')) return
  oudKlaarTimer = setTimeout(() => {
    if (syncPartnerId !== partner || !eigenKlaar || anderKlaar) return
    if (Date.now() - laatsteGeef < 15000) { wachtOpOudeVriend(); return }
    console.log('[sync] Vriend met een oudere Stekky is stil - klaar')
    anderKlaar = true
    controleerRust()
    naKlaar()
  }, 15000)
}
function probeerVolgende() {
  if (!heeftSlot || !syncPartnerId || !eigenKlaar || !anderKlaar || wachtOp || beschermd(syncPartnerId)) return
  const g = beurtGegevens(syncPartnerId)
  const volgende = SB.kiesVolgende(g)
  if (!volgende) { planBeurt(g); return }
  console.log('[sync] Klaar met', syncPartnerId, '- door naar', volgende)
  stopSync()
  vraagBeurt(volgende)
}

// Wat ik bij de vriend heb opgevraagd: zodra alles binnen is, ben ik klaar. Komt er iets niet (de vriend kon het
// niet vinden, of het mag niet via relay), dan na een poos zonder nieuwe stukjes toch klaar.
let wachtItems = null, itemKlok = null
function verwachtItems(nodig) {
  eigenKlaar = false
  wachtItems = new Set(nodig.filter((n) => n !== 'video' && !(isRelayConnection && n.startsWith('muziek:'))))
  zetItemKlok(15000)
  if (!wachtItems.size) itemsBinnen()
}
function zetItemKlok(ms) {
  clearTimeout(itemKlok)
  itemKlok = setTimeout(() => { if (wachtItems) { console.log('[sync] Niet alles kwam binnen - toch klaar:', [...wachtItems].join(', ')); itemsBinnen() } }, ms)
}
function itemBinnen(naam) {
  // v254: een pagina die wacht op iets van deze vriend (bijv. de quiz op vriend-profiel.html) kan het meteen tonen
  try { window.dispatchEvent(new CustomEvent('fibro-sync-item', { detail: { vriendId: syncPartnerId, item: naam } })) } catch (e) {}
  if (!wachtItems) return
  wachtItems.delete(naam)
  if (!wachtItems.size) itemsBinnen()
  else zetItemKlok(10000)
}
function itemsBinnen() {
  clearTimeout(itemKlok)
  itemKlok = null
  wachtItems = null
  if (eigenKlaar || !dataChannel || dataChannel.readyState !== 'open') return
  zetP2pStatus('alles binnen')
  eigenKlaar = true
  try { dataChannel.send(JSON.stringify({ type: 'klaar' })) } catch (e) {}
  controleerRust()
  naKlaar()
}

// v121: het synckanaal is afgeschermd (private): alleen jij en die vriend kunnen erin.
// Een kanaal met dezelfde naam dat nog aan het sluiten is, eerst helemaal laten sluiten:
// anders geeft supabase.channel() dat sluitende kanaal terug en gaat het nooit open
// (zelfde les als bellen.js). Is het kanaal na 15 s niet open (bijv. geweigerd), dan
// stopt deze poging en volgt later een nieuwe.
const KANAAL_OPEN_MS = 15000
let kanaalPoging = 0
let kanaalTimer = null
async function openSyncKanaal(anderId) {
  const poging = ++kanaalPoging
  const ids = [huidigeUserId, anderId].sort()
  const naam = 'syncdata_' + ids[0] + '_' + ids[1]
  for (const k of supabase.getChannels()) {
    if (k.topic === 'realtime:' + naam) await Promise.race([supabase.removeChannel(k), new Promise((r) => setTimeout(r, 3000))])
  }
  if (poging !== kanaalPoging || syncPartnerId !== anderId) return
  clearTimeout(kanaalTimer)
  kanaalTimer = setTimeout(() => {
    if (poging !== kanaalPoging || syncPartnerId !== anderId) return
    stopSync()
    mislukking(anderId, 'Synckanaal niet open binnen ' + (KANAAL_OPEN_MS / 1000) + ' s')
  }, KANAAL_OPEN_MS)
  const kanaal = supabase
    .channel(naam, { config: { broadcast: { self: false }, private: true } })
    .on('broadcast', { event: 'signaal' }, (msg) => {
      verwerkSignaal(msg.payload.type, msg.payload.data)
    })
    .subscribe((status, fout) => {
      console.log('[sync] Synckanaal status:', status)
      if (poging !== kanaalPoging) return
      if (status === 'CHANNEL_ERROR' && /unauthori[sz]ed|permission/i.test(String((fout && fout.message) || fout || ''))) {
        // geweigerd (bijv. geen vrienden meer): niet blijven proberen, later opnieuw
        stopSync()
        mislukking(anderId, 'Synckanaal geweigerd')
        return
      }
      if (status === 'CLOSED' && syncKanaal === kanaal) {
        // door de server gesloten (bijv. inlogpas verlopen); komt nooit vanzelf terug
        syncKanaal = null
        if (dataChannel && dataChannel.readyState === 'open') return // verbinding werkt al
        const partner = syncPartnerId
        stopSync()
        mislukking(partner, 'Synckanaal gesloten')
        return
      }
      if (status === 'SUBSCRIBED') clearTimeout(kanaalTimer)
      // v247: ook de kant die op het offer wacht, wacht niet eeuwig (kwam de vriend niet, dan hing de sync hier vast)
      if (status === 'SUBSCRIBED' && !isInitiator) {
        clearTimeout(syncTimeout)
        syncTimeout = setTimeout(() => {
          if (dataChannel && dataChannel.readyState === 'open') return
          console.log('[sync] Sync timeout — geen offer na 35 sec')
          const partner = syncPartnerId
          stopSync()
          mislukking(partner, 'Geen offer')
          setTimeout(checkSyncStart, 500)
        }, 35000)
      }
      if (status === 'SUBSCRIBED' && isInitiator) {
        offerRetryCount = 0
        startOfferRetry()
        syncTimeout = setTimeout(() => {
          console.log('[sync] Sync timeout — geen answer na 30 sec')
          const partner = syncPartnerId
          stopSync()
          mislukking(partner, 'Geen antwoord')
        }, 30000)
      }
    })
  syncKanaal = kanaal
}

function startOfferRetry() {
  if (offerRetryCount >= 5) {
    console.log('[sync] Offer retries uitgeput')
    const partner = syncPartnerId
    stopSync()
    mislukking(partner, 'Geen antwoord')
    return
  }
  offerRetryCount++
  console.log('[sync] Offer poging', offerRetryCount, '/ 5')
  if (offerRetryCount === 1 || !peerConnection) {
    // Eerste poging: maak connectie + offer
    maakEnStuurOffer()
  } else if (peerConnection.localDescription) {
    // RACE-FIX (bug #3): bij retry NIET een nieuwe RTCPeerConnection maken,
    // maar hetzelfde offer opnieuw sturen. Nieuwe connecties per retry
    // veroorzaakten lekkende connecties, stale ICE-candidates en een
    // ontvanger die zijn (soms al werkende) verbinding weggooide.
    stuurSignaal('offer', peerConnection.localDescription)
  }
  offerRetryTimer = setTimeout(startOfferRetry, 5000)
}

async function stuurSignaal(type, data = {}) {
  if (!syncKanaal) return
  await syncKanaal.send({ type: 'broadcast', event: 'signaal', payload: { type, data } })
}

function maakPeerConnection() {
  // Oude connectie netjes sluiten — voorkomt lekken en stale ICE-events (bug #3)
  if (peerConnection) {
    peerConnection.onicecandidate = null
    peerConnection.ondatachannel = null
    peerConnection.onconnectionstatechange = null
    peerConnection.oniceconnectionstatechange = null
    peerConnection.onicecandidateerror = null
    peerConnection.close()
    peerConnection = null
    dataChannel = null
  }
  peerConnection = new RTCPeerConnection(ICE_SERVERS)
  iceBuffer = []
  const pc = peerConnection
  pc.onicecandidate = (event) => {
    // Alleen candidates van de HUIDIGE connectie doorsturen
    if (pc !== peerConnection) return
    if (event.candidate) stuurSignaal('ice', event.candidate)
  }
  pc.ondatachannel = (event) => {
    if (pc !== peerConnection) return
    koppelDataChannel(event.channel)
  }
  pc.onconnectionstatechange = () => {
    if (pc !== peerConnection) return
    console.log('[sync] Verbinding:', pc.connectionState)
    if (pc.connectionState === 'connected') {
      if (pc._wasVerbonden && herstartTimer) console.log('[sync] Verbinding hersteld (ICE-restart)')
      pc._wasVerbonden = true
      clearTimeout(herstartTimer)
      herstartTimer = null
      herstartPogingen = 0
      if (syncPartnerId) wisPauze(syncPartnerId)
    }
    if (pc.connectionState === 'disconnected' && pc._wasVerbonden) {
      // v116: 'disconnected' herstelt zich vaak vanzelf; pas na 3 s ingrijpen
      setTimeout(() => { if (pc === peerConnection && pc.connectionState === 'disconnected') verbindingHapert(pc) }, 3000)
    }
    if (pc.connectionState === 'failed') {
      zetP2pStatus('P2P mislukt')
      // v107: niet blijven hangen aan een mislukte verbinding
      const partner = syncPartnerId
      if (pc._wasVerbonden) {
        // werkte eerst wel: v116 eerst herstellen (ICE-restart), anders opnieuw zonder pauze
        verbindingHapert(pc)
        return
      }
      logKandidaten(pc).finally(() => {
        if (pc !== peerConnection) return
        stopSync()
        mislukking(partner, 'Verbinding mislukt')
      })
    }
  }
  const iceFouten = new Set()
  pc.onicecandidateerror = (e) => {
    if (pc !== peerConnection) return
    const sleutel = (e.url || '?') + ' ' + e.errorCode
    if (iceFouten.has(sleutel)) return
    iceFouten.add(sleutel)
    console.log('[sync] ICE-serverfout:', e.url || '?', e.errorCode, e.errorText || '')
  }
  pc.oniceconnectionstatechange = () => {
    if (pc !== peerConnection) return
    console.log('[sync] ICE-status:', pc.iceConnectionState)
  }
}

let p2pRij = Promise.resolve() // stap 4: volgorde van manifest en dg-berichten
function koppelDataChannel(kanaal) {
  dataChannel = kanaal
  p2pRij = Promise.resolve()
  dataChannel.onopen = async () => {
    console.log('[sync] DataChannel OPEN')
    clearTimeout(syncTimeout) // v247 (wachtende kant)
    zetP2pStatus('P2P open')
    // Detecteer TURN/relay verbinding
    eigenKlaar = false
    anderKlaar = false
    relayCheck = detecteerRelayConnection()
    await relayCheck
    // v107: verbinding kan tussendoor wegvallen; dan geen rode fout in de console
    stuurOverzicht().catch(e => console.log('[sync] Manifest afgebroken (verbinding weg):', e && e.message))
  }
  dataChannel.onmessage = (event) => {
    // VALIDATIE (bug #5): nooit blind parsen/vertrouwen wat de peer stuurt
    if (typeof event.data !== 'string' || event.data.length > 256 * 1024) {
      console.warn('[sync] P2P bericht geweigerd: geen string of te groot')
      return
    }
    let bericht
    try { bericht = JSON.parse(event.data) }
    catch(e) { console.warn('[sync] P2P bericht geweigerd: ongeldige JSON'); return }
    if (!bericht || typeof bericht !== 'object' || typeof bericht.type !== 'string') return
    if (!['manifest', 'leeg', 'geef', 'chunk', 'item', 'klaar', 'dg-lijst', 'dg-geef', 'dg-chunk'].includes(bericht.type)) { // dg-: stap 4 (doorgeven.js)
      console.warn('[sync] P2P bericht geweigerd: onbekend type', bericht.type)
      return
    }
    console.log('[sync] P2P bericht:', bericht.type)
    // Stap 4: het manifest en de dg-berichten één voor één, zodat een aangeboden profiel pas verwerkt wordt als het
    // manifest (met wat er aangeboden wordt) klaar is. De rest (gewone chunks) gaat zoals altijd meteen.
    if (bericht.type === 'manifest' || bericht.type.startsWith('dg-')) {
      p2pRij = p2pRij.then(() => verwerkP2pBericht(bericht)).catch(e => console.log('[sync] Verwerken afgebroken (verbinding weg):', e && e.message))
      return
    }
    verwerkP2pBericht(bericht).catch(e => console.log('[sync] Verwerken afgebroken (verbinding weg):', e && e.message))
  }
  dataChannel.onclose = () => {
    zetP2pStatus('')
    // v107: de andere kant sloot de verbinding (bijv. paginawissel): opnieuw beginnen
    if (dataChannel !== kanaal || !syncPartnerId) return
    console.log('[sync] DataChannel dicht - sync opnieuw')
    stopSync()
    setTimeout(checkSyncStart, 1000)
  }
}

// v107: bij een mislukte verbinding laten zien welke soorten adressen geprobeerd zijn
// (zonder de adressen zelf)
function soortAdres(a) {
  if (!a) return 'verborgen'
  if (/\.local$/i.test(a)) return 'mdns'
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|127\.)/.test(a)) return 'prive'
  if (/^(fe80:|f[cd][0-9a-f]{2}:)/i.test(a)) return 'prive6'
  if (a.includes(':')) return 'openbaar6'
  return 'openbaar'
}

async function logKandidaten(pc) {
  try {
    const stats = await pc.getStats()
    const lokaal = {}, remote = {}, paren = {}
    stats.forEach(r => {
      if (r.type === 'local-candidate' || r.type === 'remote-candidate') {
        const k = (r.candidateType || '?') + '/' + soortAdres(r.address || r.ip) + '/' + (r.relayProtocol || r.protocol || '?')
        const doel = r.type === 'local-candidate' ? lokaal : remote
        doel[k] = (doel[k] || 0) + 1
      } else if (r.type === 'candidate-pair') {
        const st = r.state || '?'
        paren[st] = (paren[st] || 0) + 1
      }
    })
    const tekst = o => Object.entries(o).map(([k, n]) => k + ' x' + n).join(', ') || 'geen'
    const servers = (ICE_SERVERS.iceServers || []).map(s => [].concat(s.urls).join(' ')).join(', ')
    console.log('[sync] ICE-servers: ' + servers)
    console.log('[sync] Kandidaten lokaal: ' + tekst(lokaal))
    console.log('[sync] Kandidaten remote: ' + tekst(remote))
    console.log('[sync] Paren: ' + tekst(paren))
  } catch (e) { console.warn('[sync] Kandidaten-log fout:', e) }
}

async function detecteerRelayConnection() {
  if (!peerConnection) return
  try {
    const stats = await peerConnection.getStats()
    let relayGebruikt = false
    let selectedPairId = null
    // Stap 1: vind het GESELECTEERDE candidate-pair (via transport)
    stats.forEach(report => {
      if (report.type === 'transport' && report.selectedCandidatePairId) {
        selectedPairId = report.selectedCandidatePairId
      }
    })
    // Fallback (Firefox): pair met selected=true of nominated+succeeded
    stats.forEach(report => {
      if (report.type === 'candidate-pair') {
        if (report.selected === true) selectedPairId = report.id
        else if (!selectedPairId && report.nominated && report.state === 'succeeded') selectedPairId = report.id
      }
    })
    // Stap 2: check ALLEEN dat pair op relay
    if (selectedPairId) {
      const pair = stats.get(selectedPairId)
      if (pair) {
        const localCandidate = stats.get(pair.localCandidateId)
        const remoteCandidate = stats.get(pair.remoteCandidateId)
        if (localCandidate?.candidateType === 'relay' || remoteCandidate?.candidateType === 'relay') {
          relayGebruikt = true
          console.log('[sync] RELAY VERBINDING GEDETECTEERD — muziek en video worden overgeslagen')
        } else {
          console.log('[sync] Directe P2P-verbinding (' + (localCandidate?.candidateType || '?') + ') — muziek toegestaan')
        }
      }
    } else {
      console.log('[sync] Geen geselecteerd pair gevonden — muziek toegestaan (voordeel van de twijfel)')
    }
    // Via relay (TURN) nooit muziek of video, ook niet met Fibro+ (v106): dat kost te veel TURN-tegoed
    isRelayConnection = relayGebruikt
    if (isRelayConnection) {
      console.log('[sync] STATUS: relay -> geen muziek en video')
      zetP2pStatus('⚠️ relay-verbinding (muziek en video overgeslagen)')
    }
    else {
      console.log('[sync] STATUS: directe verbinding -> geen beperking')
    }
  } catch(e) {
    console.warn('[sync] TURN-detectie fout:', e)
  }
}

function hashString(s) {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0
  return h.toString(16)
}

// v155: eigen stickers (eigenstickers.js, 'eigensticker_<uid>_<code>'). Wat meegaat is een klein pakketje:
// het plaatje (WebP/PNG), de beweging, het geluid en de naam. De vingerafdruk is die van het pakketje, dus
// een andere beweging of naam komt ook mee. Hoogstens 2 x 12 stickers.
const STICKER_CODE = /^e[12]-(0[1-9]|1[0-2])$/
const STICKER_DATA = /^data:image\/(webp|png);base64,/
const MAX_STICKER_CHUNKS = 40 // 480 kB; een sticker is meestal 10-60 kB
function stickerPakket(rec) { // v162: met t (de versie); precies zo in eigenstickers.js
  return JSON.stringify({ d: rec.data, b: String(rec.b || 'geen'), g: String(rec.g || 'geen'), n: String(rec.naam || '').slice(0, 30), t: Number(rec.tijd) || 0 })
}
// v162: welke versie van een eigen sticker een vriend al heeft (rechtstreeks gestuurd of via de server)
function zetStickerBij(vriendId, code, tijd) {
  try {
    const k = 'fibro_stickerbij_' + huidigeUserId + '_' + vriendId
    const m = JSON.parse(localStorage.getItem(k) || '{}') || {}
    m[code] = Number(tijd) || 0
    localStorage.setItem(k, JSON.stringify(m))
  } catch (e) {}
}
async function verzamelEigenStickers() {
  const uit = {}
  const pre = 'eigensticker_' + huidigeUserId + '_'
  for (const key of await dbListKeys(pre)) {
    const code = key.slice(pre.length)
    if (!STICKER_CODE.test(code)) continue
    const rec = await dbGet(key)
    if (rec && typeof rec.data === 'string' && STICKER_DATA.test(rec.data)) uit[code] = hashString(stickerPakket(rec))
  }
  return uit
}

async function verzamelEigenFotos() {
  // Foto's van de home-widgets staan in localStorage als pfoto_<stijl>_<idx>_<uid>
  // itemId = key ZONDER uid-suffix, zodat de ontvanger apparaat-onafhankelijke ids cachet
  const fotos = {}
  const suffix = '_' + huidigeUserId
  const keys = await dbListKeys('pfoto_')
  for (const key of keys) {
    if (!key.endsWith(suffix) || key.includes('_fit_')) continue
    const rec = await dbGet(key)
    const data = rec && rec.data
    if (data && typeof data === 'string' && data.startsWith('data:image')) {
      const itemId = key.slice(0, -suffix.length)
      fotos[itemId] = { hash: hashString(data) }
    }
  }
  return fotos
}

async function verzamelEigenMuziek() {
  // Muziek: twee systemen
  // Systeem 1 (profiel.html): muziek_track + muziek_titel (los item, geen uid-suffix)
  // Systeem 2 (index.html): muziek_tracks_<uid> (playlist als JSON-array in IndexedDB)
  const muziek = {}

  // ── Systeem 1: profiel-muziek (losstaande track) ──
  try {
    const track1 = localStorage.getItem('muziek_track') || (await dbGet('muziek_track'))?.data
    if (track1 && track1.startsWith('data:audio')) {
      muziek['profiel'] = { hash: hashString(track1) }
      console.log('[sync] Systeem 1 (profiel-muziek) gevonden')
    }
  } catch(e) { console.warn('[sync] Systeem 1 muziek-ophalen fout:', e) }

  // ── Systeem 2: playlist (index.html widget) ──
  try {
    const idxKey = 'muziek_index_' + huidigeUserId
    const idxRes = await dbGet(idxKey)
    if (idxRes?.data) {
      muziek['index'] = { hash: hashString(idxRes.data) }
      let lijst = []
      try { lijst = JSON.parse(idxRes.data) || [] } catch(e) {}
      for (let i = 0; i < lijst.length; i++) {
        const tr = await dbGet('muziek_nr_' + huidigeUserId + '_' + i)
        if (tr?.data) muziek['nr' + i] = { hash: hashString(tr.data) }
      }
      console.log('[sync] Muziek gevonden:', lijst.length, 'nummers (los)')
    }
  } catch(e) { console.warn('[sync] Systeem 2 muziek-ophalen fout:', e) }

  return muziek
}

// v265: de kleine tekstwidgets die meegaan; een quiz (tot 50 vragen) mag groter zijn dan een quote of poll
const KLEIN_WIDGETS = ['quote', 'aftel', 'optel', 'poll', 'quiz', 'peertube', 'muziekwidget', 'radio', 'rss', 'mastodon', 'mix'] // 18 nov 2026: peertube.js, muziekwidget.js, radio.js; 19 nov: rsswidget.js, mastodon.js, weer.js
const kleinMax = sl => sl === 'mix' ? 120000 : sl === 'quiz' ? 40000 : 20000 // 25 nov 2026: mix = kant-en-klare widgets (layouts.js)
const WBG_WIDGETS = ['poll', 'quote', 'aftel', 'optel', 'quiz', 'peertube', 'muziekwidget', 'rss', 'mastodon'] // v265: quiz; v260: miniatuur/hoes van PeerTube en muziek; v263: de fotootjes van de RSS-widget; v264: en van Mastodon
        const wbgPosWacht = {}

// v112: controlegetal van de eigen video onthouden bij dat van de video-info, zodat de
// hele video niet bij elke verbinding opnieuw ingelezen en doorgerekend hoeft te worden
async function eigenVideoHash(metaHash) {
  const sl = 'fibro_videohash_' + huidigeUserId
  try {
    const c = JSON.parse(localStorage.getItem(sl) || 'null')
    if (c && c.meta === metaHash && typeof c.data === 'string') return c.data
  } catch (e) {}
  const vd = await dbGet('video_data_' + huidigeUserId)
  if (!vd?.data) return null
  const h = hashString(vd.data)
  try { localStorage.setItem(sl, JSON.stringify({ meta: metaHash, data: h })) } catch (e) {}
  return h
}

// v246: het overzicht van je eigen profiel (wat er via sync meegaat), los van het versturen, zodat er ook een
// vingerafdruk van gemaakt kan worden (publiceerProfielVersie).
// 31 dec 2026: staat je Home niet op dit toestel, dan alleen 'leeg' (en je naam, als je die hier invulde). Je vriend houdt
// dan alles wat hij van je heeft; een leeg overzicht wiste daar je widgets, stickers en video.
async function stuurLeeg() {
  let naam = ''
  try { naam = String(JSON.parse(localStorage.getItem('fibro_profiel_' + huidigeUserId) || '{}').naam || '').slice(0, 40) } catch (e) {}
  // profielen van gezamenlijke vrienden doorgeven kan nog wel (stap 4, net als in stuurManifest)
  const partner = syncPartnerId
  let aanbod = []
  try { aanbod = await Doorgeven.aanbodVoor(doorgeefDepsTussen(), partner) } catch (e) { console.warn('[sync] aanbod maken mislukt', e) }
  if (!dataChannel || dataChannel.readyState !== 'open' || syncPartnerId !== partner) return
  mijnAanbod = new Map(aanbod.map(a => [a.eigenaar, a.lijst]))
  dataChannel.send(JSON.stringify({ type: 'leeg', naam, doorgeven: aanbod.map(a => a.eigenaar) }))
  for (const a of aanbod) dataChannel.send(JSON.stringify({ type: 'dg-lijst', eigenaar: a.eigenaar, lijst: a.lijst }))
  if (!aanbod.length) { anderKlaar = true; naKlaar() } // de vriend hoeft niets van mij op te halen
  zetP2pStatus('leeg toestel: niets van Home gestuurd')
}
const stuurOverzicht = () => deeltHome(localStorage, huidigeUserId) ? stuurManifest() : stuurLeeg()
async function stuurManifest() {
  const manifest = await maakManifest()
  // 17 nov 2026 (profiel via vrienden, stap 3): een ondertekend lijstje van de onderdelen gaat mee (profielbundel.js).
  // Lukt dat niet, dan gewoon zonder: het synchroniseren zelf verandert niet.
  let handtekening = null
  try { handtekening = await eigenHandtekening({ eigenId: huidigeUserId, privateKey: haalPrivateKeyOp(huidigeUserId), onderdelen: await eigenOnderdelen(), ls: localStorage }) }
  catch (e) { console.warn('[sync] handtekening maken mislukt', e) }
  // Stap 4: profielen van gezamenlijke vrienden die ik deze vriend mag aanbieden (de server bevestigt per vriend)
  const partner = syncPartnerId
  let aanbod = []
  try { aanbod = await Doorgeven.aanbodVoor(doorgeefDepsTussen(), partner) } catch (e) { console.warn('[sync] aanbod maken mislukt', e) }
  if (!dataChannel || dataChannel.readyState !== 'open' || syncPartnerId !== partner) return
  mijnAanbod = new Map(aanbod.map(a => [a.eigenaar, a.lijst]))
  const bericht = { type: 'manifest', data: manifest }
  if (handtekening) bericht.handtekening = handtekening
  if (aanbod.length) bericht.doorgeven = aanbod.map(a => a.eigenaar)
  dataChannel.send(JSON.stringify(bericht))
  for (const a of aanbod) dataChannel.send(JSON.stringify({ type: 'dg-lijst', eigenaar: a.eigenaar, lijst: a.lijst }))
  zetP2pStatus('manifest gestuurd')
}

// ── Stap 4 (17 nov 2026): een profiel via een gezamenlijke vriend (doorgeven.js) ──
let mijnAanbod = new Map()   // wat ik deze vriend aanbood: eigenaar -> ondertekend lijstje
let dgVerwacht = new Set()   // wat deze vriend mij aanbiedt (uit zijn manifest)
let dgBezig = new Map()      // eigenaar -> { lijst, wacht: Set(namen), mislukt }
const dgBuffers = {}
function doorgeefDepsTussen() {
  return { eigenId: huidigeUserId, vrienden, nu: Date.now(), db: { get: dbGet, sleutels: dbListKeys },
    deeltVriend: async (eigenaar, ander) => { const { data, error } = await supabase.rpc('deelt_vriend', { eigenaar, ander }); if (error) throw error; return data === true } }
}
function doorgeefDepsOntvanger() {
  return { eigenId: huidigeUserId, vrienden, ls: localStorage, haalSleutel: haalVriendSleutel, crypto: { sleutelVingerafdruk, isZelfdeSleutel },
    db: { get: dbGet, put: dbPut }, snel: hashString, relay: isRelayConnection,
    laatstRechtstreeks: id => { try { const b = JSON.parse(localStorage.getItem('fibro_syncbij_' + huidigeUserId + '_' + id) || 'null'); return Number(b && typeof b === 'object' ? b.t : b) || 0 } catch (e) { return 0 } } }
}
async function dgKlaarMet(eigenaar) {
  const b = dgBezig.get(eigenaar)
  if (!b || b.wacht.size) return
  dgBezig.delete(eigenaar)
  if (!b.mislukt) {
    await Doorgeven.bewaarLijst(doorgeefDepsOntvanger(), eigenaar, b.lijst)
    console.log('[sync] Profiel van een gezamenlijke vriend bijgewerkt via', syncPartnerId)
    try { window.dispatchEvent(new CustomEvent('fibro-sync-bijgewerkt', { detail: { vriendId: eigenaar, tijd: Date.now(), nieuw: true, viaVriend: true } })) } catch (e) {}
  }
}
async function verwerkDoorgeven(bericht) {
  if (bericht.type === 'dg-lijst') {
    const id = bericht.eigenaar
    if (typeof id !== 'string' || !dgVerwacht.has(id)) return
    dgVerwacht.delete(id)
    let r = { ok: false }
    try { r = await Doorgeven.beoordeelLijst(doorgeefDepsOntvanger(), syncPartnerId, id, bericht.lijst) } catch (e) {}
    if (r.ok && r.nodig.length && dataChannel && dataChannel.readyState === 'open') {
      dgBezig.set(id, { lijst: bericht.lijst, wacht: new Set(r.nodig), mislukt: false })
      if (wachtItems) for (const n of r.nodig) wachtItems.add('dg:' + id + ':' + n)
      dataChannel.send(JSON.stringify({ type: 'dg-geef', eigenaar: id, items: r.nodig }))
      console.log('[sync] Via deze vriend: ' + r.nodig.length + ' onderdeel/onderdelen van een gezamenlijke vriend')
    } else if (r.ok) {
      await Doorgeven.bewaarLijst(doorgeefDepsOntvanger(), id, bericht.lijst) // ik had alles al
    }
    itemBinnen('dg:' + id)
    return
  }
  if (bericht.type === 'dg-geef') {
    laatsteGeef = Date.now()
    const id = bericht.eigenaar, lijst = mijnAanbod.get(id)
    if (!lijst || !Array.isArray(bericht.items) || bericht.items.length > 500) return
    for (const naam of bericht.items) {
      if (!dataChannel || dataChannel.readyState !== 'open') return
      if (typeof naam !== 'string' || !Doorgeven.isDoorgeefNaam(naam)) continue
      if (isRelayConnection && Doorgeven.muziekNaam(naam)) { dataChannel.send(JSON.stringify({ type: 'dg-chunk', eigenaar: id, naam, mis: true })); continue }
      let inhoud = null
      try { inhoud = await Doorgeven.inhoudVoor(doorgeefDepsTussen(), syncPartnerId, id, naam, lijst) } catch (e) {}
      const totaal = inhoud ? Math.ceil(inhoud.length / CHUNK_TEKST) : 0
      if (!inhoud || totaal > MAX_CHUNKS_PER_ITEM) { dataChannel.send(JSON.stringify({ type: 'dg-chunk', eigenaar: id, naam, mis: true })); continue }
      for (let i = 0; i < totaal; i++) {
        while (dataChannel && dataChannel.bufferedAmount > 512 * 1024) await new Promise(r => setTimeout(r, 20))
        if (!dataChannel || dataChannel.readyState !== 'open') return
        dataChannel.send(JSON.stringify({ type: 'dg-chunk', eigenaar: id, naam, volgnr: i, totaal, data: inhoud.slice(i * CHUNK_TEKST, (i + 1) * CHUNK_TEKST) }))
      }
    }
    return
  }
  if (bericht.type === 'dg-chunk') {
    const id = bericht.eigenaar, naam = bericht.naam, b = dgBezig.get(id)
    if (!b || typeof naam !== 'string' || !b.wacht.has(naam)) return
    const klaarMet = async (gelukt) => {
      delete dgBuffers[id + '|' + naam]
      if (!gelukt) b.mislukt = true
      b.wacht.delete(naam)
      itemBinnen('dg:' + id + ':' + naam)
      await dgKlaarMet(id)
    }
    if (bericht.mis === true) { await klaarMet(false); return }
    const { volgnr, totaal, data } = bericht
    if (!Number.isInteger(totaal) || totaal < 1 || totaal > MAX_CHUNKS_PER_ITEM || !Number.isInteger(volgnr) || volgnr < 0 || volgnr >= totaal
      || typeof data !== 'string' || data.length > CHUNK_TEKST * 2) return
    const k = id + '|' + naam
    let buf = dgBuffers[k]
    if (!buf) {
      if (Object.keys(dgBuffers).length >= MAX_CHUNK_BUFFERS) return
      buf = dgBuffers[k] = { delen: new Array(totaal), ontvangen: 0, totaal }
    }
    if (buf.totaal !== totaal || buf.delen[volgnr] !== undefined) return
    buf.delen[volgnr] = data
    buf.ontvangen++
    if (buf.ontvangen % 20 === 0) zetItemKlok(15000) // grote onderdelen: blijven wachten zolang er iets binnenkomt
    if (buf.ontvangen < buf.totaal) return
    let ok = false
    try { ok = await Doorgeven.bewaarOnderdeel(doorgeefDepsOntvanger(), id, naam, buf.delen.join(''), b.lijst) } catch (e) {}
    if (!ok) console.warn('[sync] Onderdeel via een vriend klopt niet met de handtekening, weggegooid:', naam)
    await klaarMet(ok)
  }
}

// 17 nov 2026: de eigen profielonderdelen precies zoals een vriend ze bewaart (vriend_<ik>_<naam>), voor de
// handtekening. Dezelfde bronnen als maakManifest en de stuur...-functies hieronder. Geen video.
async function eigenOnderdelen() {
  const uit = {}
  const zet = (naam, data) => { if (typeof data === 'string' && data) uit[naam] = { data, snel: hashString(data) } }
  zet('layout', localStorage.getItem('fibro_widgets_profiel_' + huidigeUserId) || '[]')
  const suffix = '_' + huidigeUserId
  for (const key of await dbListKeys('pfoto_')) {
    if (!key.endsWith(suffix) || key.includes('_fit_')) continue
    const d = (await dbGet(key))?.data
    if (typeof d === 'string' && d.startsWith('data:image')) zet('foto_' + key.slice(0, -suffix.length), d)
  }
  try {
    const t1 = localStorage.getItem('muziek_track') || (await dbGet('muziek_track'))?.data
    if (typeof t1 === 'string' && t1.startsWith('data:audio')) zet('muziek_profiel', t1)
    const idx = (await dbGet('muziek_index_' + huidigeUserId))?.data
    if (idx) {
      zet('muziek_index', idx)
      let lijst = []
      try { lijst = JSON.parse(idx) || [] } catch (e) {}
      for (let i = 0; i < lijst.length; i++) zet('muziek_nr' + i, (await dbGet('muziek_nr_' + huidigeUserId + '_' + i))?.data)
    }
  } catch (e) {}
  for (const sl of KLEIN_WIDGETS) {
    const w = localStorage.getItem(sl + '_' + huidigeUserId)
    if (w && w.length < kleinMax(sl)) zet(sl, w)
  }
  for (const sl of WBG_WIDGETS) {
    const d = (await dbGet('widgetbg_' + sl + '_' + huidigeUserId))?.data
    if (typeof d === 'string' && d.startsWith('data:image')) zet('wbg_' + sl, d)
  }
  try {
    const pre = 'eigensticker_' + huidigeUserId + '_'
    for (const key of await dbListKeys(pre)) {
      const code = key.slice(pre.length), rec = await dbGet(key)
      if (STICKER_CODE.test(code) && rec && typeof rec.data === 'string' && STICKER_DATA.test(rec.data)) zet('sticker_' + code, stickerPakket(rec))
    }
  } catch (e) {}
  const vm = (await dbGet('video_meta_' + huidigeUserId))?.data
  if (typeof vm === 'string') zet('video_meta', vm)
  return uit
}

// 17 nov 2026: de publieke sleutel van een vriend (voor het controleren van zijn handtekening), eens per sessie
const vriendSleutels = new Map()
async function haalVriendSleutel(id) {
  if (vriendSleutels.has(id)) return vriendSleutels.get(id)
  const { data, error } = await supabase.from('profiles').select('public_key').eq('id', id).maybeSingle()
  if (error) return null
  const k = data && typeof data.public_key === 'string' ? data.public_key : null
  vriendSleutels.set(id, k)
  return k
}

        async function maakManifest() {
  const layoutJson = localStorage.getItem('fibro_widgets_profiel_' + huidigeUserId) || '[]'
  const fotos = await verzamelEigenFotos()
  const muziek = await verzamelEigenMuziek()
  let stickers = {}
  try { stickers = await verzamelEigenStickers() } catch (e) { console.warn('[sync] stickers verzamelen mislukt', e) }
  // Weergavenaam reist mee over P2P: hij staat bewust niet op de server.
  let eigenNaam = ''
  try { eigenNaam = String(JSON.parse(localStorage.getItem('fibro_profiel_' + huidigeUserId) || '{}').naam || '').slice(0, 40) } catch(e) {}
  let videoMetaHash = null
  try {
    const vm = await dbGet('video_meta_' + huidigeUserId)
    if (vm?.data) videoMetaHash = hashString(vm.data)
  } catch(e) {}
  let videoHash = null
  try { if (videoMetaHash) videoHash = await eigenVideoHash(videoMetaHash) } catch(e) {}
  // Kleine tekstwidgets: quote, afteltimer, opteltimer
  const klein = {}
  for (const [sl, key] of [['quote','quote_'],['aftel','aftel_'],['optel','optel_'],['poll','poll_'],['quiz','quiz_'],['peertube','peertube_'],['muziekwidget','muziekwidget_'],['radio','radio_'],['rss','rss_'],['mastodon','mastodon_'],['mix','mix_']]) {
    try {
      const w = localStorage.getItem(key + huidigeUserId)
      if (w) klein[sl] = hashString(w)
    } catch(e) {}
  }
  // Achtergrondfoto's achter tekstwidgets (v79)
                    // Blokstijl: kleur, doorzichtigheid en hoeken (v80). Kantelen blijft lokaal.
          let eigenBlokstijl = null
          try {
              const r = JSON.parse(localStorage.getItem('fibro_blokstijl') || '{}') || {}
              const kleur = /^#[0-9a-fA-F]{6}$/.test(r.kleur) ? r.kleur : '#ffffff'
              const d = Number(r.doorzicht), h = Number(r.hoek)
              const doorzicht = r.doorzicht != null && r.doorzicht !== '' && Number.isFinite(d) ? d : 12
              const hoek = r.hoek != null && r.hoek !== '' && Number.isFinite(h) ? h : 14
              eigenBlokstijl = { kleur, doorzicht, hoek }
          } catch (e) {}
          const wbg = {}
                    for (const sl of WBG_WIDGETS) {
                        try {
                            const rec = await dbGet('widgetbg_' + sl + '_' + huidigeUserId)
                            const d = rec && rec.data
                            if (typeof d === 'string' && d.startsWith('data:image')) {
                                const pos = (localStorage.getItem('widgetbgpos_widgetbg_' + sl + '_' + huidigeUserId) || '').slice(0, 200)
                                wbg[sl] = { hash: hashString(d), pos }
                            }
                        } catch (e) {}
                    }
                    const manifest = {
    layout: { hash: hashString(layoutJson) },
    fotos,
    muziek,
    videoMetaHash,
    videoHash,
    klein,
    wbg,
                                blokstijl: eigenBlokstijl,
          naam: eigenNaam,
    stickers
  }
  return manifest
}

// v246: vingerafdruk van een profiel-overzicht. Afzender en ontvanger rekenen hem op dezelfde manier uit (na JSON
// heen en terug, sleutels gesorteerd), zodat de code die een vriend op de server zet (profiles.profiel_versie)
// gelijk is aan die van het overzicht dat jij van hem kreeg. Alleen codes, geen inhoud.
export function vingerafdrukVan(manifest) {
  const sorteer = x => Array.isArray(x) ? x.map(sorteer)
    : (x && typeof x === 'object') ? Object.keys(x).sort().reduce((o, k) => { o[k] = sorteer(x[k]); return o }, {})
    : x
  const tekst = JSON.stringify(sorteer(JSON.parse(JSON.stringify(manifest || {}))))
  return 'p1-' + hashString(tekst) + hashString(tekst.length + ':' + [...tekst].reverse().join(''))
}

// v249b: alleen wat Marcel 'belangrijk' noemt telt als een update van je profiel: foto's, een video, muziek en
// achtergrondfoto's. Widgets verschuiven (layout), de blokstijl, teksten in kleine widgets, de naam en stickers niet.
// (Profielfoto en mood staan op de server en gaan hier niet mee.) De profielachtergrond zelf (kleur of foto) staat ook
// op de server; die volgt vrienden.html.
export function belangrijkDeel(manifest) {
  const m = manifest && typeof manifest === 'object' ? manifest : {}
  const alleenHash = o => {
    const uit = {}
    if (o && typeof o === 'object') for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object' && o[k].hash != null) uit[k] = String(o[k].hash)
    return uit
  }
  const muziek = alleenHash(m.muziek)
  delete muziek.index // de volgorde van de afspeellijst: geen update
  return { fotos: alleenHash(m.fotos), video: m.videoHash == null ? null : String(m.videoHash), muziek, wbg: alleenHash(m.wbg) }
}
// De vingerafdruk die op de server komt en die vrienden vergelijken: alleen van het belangrijke deel. 'p2-' zodat een
// vriend met een oudere Fibro ('p1-', van het hele overzicht) geen valse melding geeft.
export function belangrijkeVingerafdruk(manifest) {
  return 'p2-' + vingerafdrukVan(belangrijkDeel(manifest)).slice(3)
}

// v249: de kenmerken van een profiel-overzicht: per onderdeel (een foto, een widget, de naam, ...) een korte code van
// 'waar=wat'. Een vriend heeft alleen iets nieuws als er een kenmerk binnenkomt dat je nog NOOIT van hem zag. Zo geeft
// het geen valse "Profiel geüpdatet" als je vriend op een ander toestel (of na opnieuw inloggen) een ouder of leger
// profiel heeft: daar zit niets nieuws in. Iets weghalen telt niet als nieuw.
export function profielKenmerken(manifest) {
  const uit = []
  const loop = (x, pad) => {
    if (x === null || x === undefined) return
    if (typeof x === 'object') { for (const k of Object.keys(x)) loop(x[k], pad ? pad + '.' + k : k); return }
    uit.push(hashString(pad + '=' + String(x)))
  }
  loop(JSON.parse(JSON.stringify(belangrijkDeel(manifest))), '')
  return [...new Set(uit)]
}
const KENMERKEN_MAX = 400 // per vriend (een code is hoogstens 8 tekens)
const VINGERAFDRUKKEN_MAX = 20 // per vriend: ook die van zijn andere toestellen

// v263: dezelfde kenmerken, maar per soort (foto, video, muziek, achtergrond), voor de strook "Nieuw bij je vrienden"
// op Home (nieuwbij.js): zo weet je WAT er nieuw is. Dezelfde rekensom als profielKenmerken.
const SOORT_VAN = { fotos: 'foto', video: 'video', muziek: 'muziek', wbg: 'achtergrond' }
export function kenmerkenPerSoort(manifest) {
  const deel = JSON.parse(JSON.stringify(belangrijkDeel(manifest)))
  const uit = {}
  for (const [top, soort] of Object.entries(SOORT_VAN)) {
    const lijst = []
    const loop = (x, pad) => {
      if (x === null || x === undefined) return
      if (typeof x === 'object') { for (const k of Object.keys(x)) loop(x[k], pad + '.' + k); return }
      lijst.push(hashString(pad + '=' + String(x)))
    }
    loop(deel[top], top)
    uit[soort] = [...new Set(lijst)]
  }
  return uit
}

// De nieuwe stand per vriend na een binnengekomen overzicht (fibro_syncbij_<ik>_<vriend>, zonder de tijd t).
// vorig: de bewaarde stand (of null). nieuw = er zit een kenmerk in dat ik nog nooit van deze vriend zag. Zonder eerdere
// kenmerken (de eerste keer, of een bewaarde stand van voor v249) is dit het beginpunt: niets nieuws.
export function nieuweSyncStand(vorig, manifest) {
  if (!vorig || typeof vorig !== 'object') vorig = null
  const v = belangrijkeVingerafdruk(manifest)
  const anders = !!(vorig && typeof vorig.v === 'string' && vorig.v !== v)
  const oud = vorig && typeof vorig.v === 'string' && anders
    ? [vorig.v].concat(Array.isArray(vorig.oud) ? vorig.oud : []).filter(x => typeof x === 'string' && x !== v).slice(0, VINGERAFDRUKKEN_MAX)
    : (vorig && Array.isArray(vorig.oud) ? vorig.oud.filter(x => x !== v).slice(0, VINGERAFDRUKKEN_MAX) : [])
  const kenmerken = profielKenmerken(manifest)
  const gezien = vorig && Array.isArray(vorig.k) ? vorig.k.filter(x => typeof x === 'string') : null
  const eerder = new Set(gezien || [])
  const echtNieuw = !!gezien && kenmerken.some(x => !eerder.has(x))
  const nieuw = echtNieuw || !!(gezien && vorig.nieuw)
  const k = kenmerken.concat((gezien || []).filter(x => !kenmerken.includes(x))).slice(0, KENMERKEN_MAX)
  // v263: wat er nieuw is (w), opgeteld zolang het nog niet bekeken is; erbij = er kwam nu iets nieuws bij
  const w = new Set(nieuw && vorig && vorig.nieuw && Array.isArray(vorig.w) ? vorig.w.filter(x => Object.values(SOORT_VAN).includes(x)) : [])
  if (echtNieuw) for (const [soort, lijst] of Object.entries(kenmerkenPerSoort(manifest))) if (lijst.some(x => !eerder.has(x))) w.add(soort)
  return { v, oud, nieuw, k, w: [...w], erbij: echtNieuw }
}

// v246: je eigen vingerafdruk op de server zetten (profiles.profiel_versie, sql/profiel-versie.sql), zodat vrienden
// op de pagina Vrienden zien dat je iets nieuws hebt, ook als jullie nog niet tegelijk online waren. Alleen als hij
// anders is dan de vorige keer, en hoogstens eens per 90 seconden uitrekenen (ook over paginawissels heen).
let profielVersieKolom = true
let profielVersieBezig = false
async function publiceerProfielVersie() {
  if (!deeltHome(localStorage, huidigeUserId)) return // 31 dec 2026: niet de versie van een lege Home
  if (!huidigeUserId || !profielVersieKolom || !heeftSlot || profielVersieBezig) return
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return
  const uid = huidigeUserId
  const klok = 'fibro_profielversie_klok_' + uid, sl = 'fibro_profielversie_' + uid
  try {
    if (Date.now() - Number(localStorage.getItem(klok) || 0) < 90000) return
    localStorage.setItem(klok, String(Date.now()))
  } catch (e) {}
  profielVersieBezig = true
  try {
    const v = belangrijkeVingerafdruk(await maakManifest()) // v249b: alleen het belangrijke deel
    let vorige = null
    try { vorige = localStorage.getItem(sl) } catch (e) {}
    if (v === vorige || uid !== huidigeUserId) return
    const { data, error } = await supabase.from('profiles').update({ profiel_versie: v }).eq('id', uid).select('id')
    if (error) {
      // Kolom bestaat nog niet (SQL nog niet uitgevoerd): deze keer niet meer proberen
      if (error.code === '42703' || error.code === 'PGRST204' || /profiel_versie/.test(error.message || '')) profielVersieKolom = false
      console.log('[sync] profielversie niet gezet:', error.code || '', error.message || '')
      return
    }
    if (Array.isArray(data) && data.length) {
      try { localStorage.setItem(sl, v) } catch (e) {}
      console.log('[sync] profielversie gezet')
    }
  } catch (e) {
    console.log('[sync] profielversie mislukt:', e && e.message)
  } finally {
    profielVersieBezig = false
  }
}
let profielVersieTimer = null
function startProfielVersie() {
  if (profielVersieTimer) return
  setTimeout(publiceerProfielVersie, 5000)
  profielVersieTimer = setInterval(publiceerProfielVersie, 3 * 60 * 1000)
  // v251: de postbus (postbus.js) op dezelfde klok, en als Fibro weer in beeld komt
  setTimeout(postbusRonde, 3000)
  setInterval(postbusRonde, 3 * 60 * 1000)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) postbusRonde() })
}

// v251 (3 nov 2026): kleine profielupdates via de postbus (postbus.js, sql/profiel-post.sql). Eerst ophalen wat
// vrienden voor mij klaarzetten, dan mijn eigen stand klaarzetten voor vrienden die hem nog niet hebben.
function postbusDeps() {
  return {
    supabase, eigenId: huidigeUserId, privateKey: haalPrivateKeyOp(huidigeUserId), ls: localStorage,
    crypto: { versleutel, ontsleutelBericht, sleutelVingerafdruk, isZelfdeSleutel },
    db: { get: dbGet, put: dbPut, del: dbDelete }, log: (...a) => console.log(...a),
  }
}
let postbusBezig = false
async function postbusRonde() {
  if (!huidigeUserId || !heeftSlot || postbusBezig) return
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return
  const klok = 'fibro_postbus_klok_' + huidigeUserId
  try {
    if (Date.now() - Number(localStorage.getItem(klok) || 0) < 45000) return // hoogstens eens per 45 s (ook over pagina's heen)
    localStorage.setItem(klok, String(Date.now()))
  } catch (e) {}
  postbusBezig = true
  try {
    const deps = postbusDeps()
    if (!deps.privateKey) return
    const sindsRechtstreeks = id => {
      try { const b = JSON.parse(localStorage.getItem('fibro_syncbij_' + huidigeUserId + '_' + id) || 'null'); return Number(b && typeof b === 'object' ? b.t : b) || 0 } catch (e) { return 0 }
    }
    const binnen = await Postbus.haalOp(deps, sindsRechtstreeks)
    if (binnen.length) console.log('[postbus] binnen van', binnen.length, 'vriend(en)')
    if (!deeltHome(localStorage, huidigeUserId)) return // 31 dec 2026: wel ophalen, niets van een lege Home klaarzetten
    const ids = [...vrienden].filter(id => typeof id === 'string')
    if (!ids.length) return
    const { data } = await supabase.from('profiles').select('id, public_key').in('id', ids)
    const gezet = await Postbus.verstuur(deps, data || [])
    if (gezet) console.log('[postbus] klaargezet voor', gezet, 'vriend(en)')
  } catch (e) {
    console.log('[postbus] mislukt:', e && e.message)
  } finally {
    postbusBezig = false
  }
}

// wat deze vriend mij van gezamenlijke vrienden aanbiedt (stap 4): alleen echte vrienden, niet hijzelf of ik
const geldigAanbod = lijst => new Set(Array.isArray(lijst) ? lijst.filter(id => typeof id === 'string'
  && vrienden.has(id) && id !== syncPartnerId && id !== huidigeUserId).slice(0, Doorgeven.MAX_AANBOD) : [])

async function verwerkP2pBericht(bericht) {
  if (relayCheck) await relayCheck // eerst weten of het via relay gaat (v106)
  if (bericht.type.startsWith('dg-')) { await verwerkDoorgeven(bericht); return } // stap 4 (17 nov 2026)
  if (bericht.type === 'leeg') { // 31 dec 2026: hij zit op een toestel waar zijn Home niet staat: houden wat ik al heb
    try {
      const binnen = typeof bericht.naam === 'string' ? bericht.naam.slice(0, 40).trim() : ''
      if (binnen) localStorage.setItem('vriend_naam_' + syncPartnerId + '_' + huidigeUserId, binnen)
    } catch (e) {}
    zetP2pStatus('leeg toestel van vriend: niets veranderd')
    dgVerwacht = geldigAanbod(bericht.doorgeven)
    if (dgVerwacht.size) { verwachtItems([...dgVerwacht].map(id => 'dg:' + id)); return }
    if (eigenKlaar) return
    eigenKlaar = true
    try { dataChannel.send(JSON.stringify({ type: 'klaar' })) } catch (e) {}
    controleerRust()
    naKlaar()
    return
  }
  if (bericht.type === 'klaar') {
    anderKlaar = true
    // (31 dec 2026: stuurde ik niets van Home, dan het klaargezette pakketje van mijn andere toestel laten liggen)
    if (syncPartnerId && deeltHome(localStorage, huidigeUserId)) Postbus.rechtstreeksKlaar(postbusDeps(), syncPartnerId).catch(() => {}) // v251
    controleerRust()
    naKlaar() // v247
    return
  }
  if (bericht.type === 'manifest') {
    let videoNodig = false
    // 17 nov 2026 (stap 3): het ondertekende lijstje van de vriend controleren en bewaren, op de achtergrond
    dgVerwacht = geldigAanbod(bericht.doorgeven)
    if (bericht.handtekening && syncPartnerId) {
      const vriend = syncPartnerId
      bewaarVriendHandtekening({ eigenId: huidigeUserId, ls: localStorage, haalSleutel: haalVriendSleutel,
        crypto: { sleutelVingerafdruk, isZelfdeSleutel }, db: { get: dbGet, put: dbPut } }, vriend, bericht.handtekening)
        .then(r => { if (r !== 'bewaard' && r !== 'oud') console.warn('[sync] handtekening van vriend niet bewaard:', r) })
        .catch(e => console.warn('[sync] handtekening controleren mislukt', e))
    }
    try { localStorage.removeItem('fibro_serversticker_' + huidigeUserId + '_' + syncPartnerId) } catch (e) {} // v162: weer rechtstreeks verbonden
    Postbus.wis(postbusDeps(), syncPartnerId, huidigeUserId).catch(() => {}) // v251: rechtstreeks is nieuwer dan de postbus
    // Naam van de vriend lokaal bewaren; laatste verbinding is leidend.
    try {
      const binnen = String(bericht.data?.naam || '').slice(0, 40).trim()
      const sleutel = 'vriend_naam_' + syncPartnerId + '_' + huidigeUserId
      // Alleen een echte naam overschrijft; een leeg veld laat de
      // bestaande naam met rust.
      if (binnen) localStorage.setItem(sleutel, binnen)
    } catch(e) { console.warn('[sync] naam opslaan mislukt', e) }
    let videoMetaNodig = false
    try {
      if (bericht.data.videoMetaHash) {
        const vm = await dbGet('vriend_' + syncPartnerId + '_video_meta')
        if (!vm || vm.hash !== bericht.data.videoMetaHash) videoMetaNodig = true
      }
    } catch(e) {}
    try {
      if (bericht.data.videoHash) {
        const vCached = await dbGet('vriend_' + syncPartnerId + '_video_data')
        if (!vCached || vCached.hash !== bericht.data.videoHash) videoNodig = true
      }
    } catch(e) {}
    const cached = await dbGet('vriend_' + syncPartnerId + '_layout')
    const nodig = []
    if (!cached || cached.hash !== bericht.data.layout.hash) nodig.push('layout')
    const fotos = bericht.data.fotos || {}
    for (const itemId of Object.keys(fotos)) {
      const fCached = await dbGet('vriend_' + syncPartnerId + '_foto_' + itemId)
      if (!fCached || fCached.hash !== fotos[itemId].hash) nodig.push('foto:' + itemId)
    }
    // v155: eigen stickers van de vriend: alleen wat nieuw of anders is; wat hij weggooide hier ook weg.
    // Een vriend met een oudere Fibro stuurt geen 'stickers' mee: dan niets opruimen.
    const st = bericht.data.stickers
    if (st && typeof st === 'object' && !Array.isArray(st)) {
      const sPre = 'vriend_' + syncPartnerId + '_sticker_'
      const geldig = Object.keys(st).filter((c) => STICKER_CODE.test(c) && typeof st[c] === 'string' && st[c].length <= 16).slice(0, 24)
      for (const code of geldig) {
        const sc = await dbGet(sPre + code)
        if (!sc || sc.hash !== st[code]) nodig.push('sticker:' + code)
      }
      for (const key of await dbListKeys(sPre)) {
        if (!geldig.includes(key.slice(sPre.length))) {
          // v162: een grafsteen met de laatste versie, zodat berichten met die (of een oudere) versie verdwijnen
          const oud = await dbGet(key)
          await dbPut({ id: 'vriend_' + syncPartnerId + '_stickerweg_' + key.slice(sPre.length), tijd: Number(oud && oud.tijd) || 0 })
          await dbDelete(key); console.log('[sync] Sticker weg bij vriend:', key)
        }
      }
    }
    // Achtergrondfoto's achter tekstwidgets (v79)
                                // Blokstijl van de vriend (v80): streng controleren, dan bewaren
    try {
        const bs = bericht.data.blokstijl
        if (bs && typeof bs === 'object') {
            const kleur = typeof bs.kleur === 'string' && /^#[0-9a-fA-F]{6}$/.test(bs.kleur) ? bs.kleur : null
            const d = Number(bs.doorzicht), h = Number(bs.hoek)
            const doorzicht = Number.isFinite(d) ? Math.max(0, Math.min(100, Math.round(d))) : null
            const hoek = Number.isFinite(h) ? Math.max(0, Math.min(50, Math.round(h))) : null
            if (kleur !== null && doorzicht !== null && hoek !== null) {
                const json = JSON.stringify({ kleur, doorzicht, hoek })
                const bKey = 'vriend_' + syncPartnerId + '_blokstijl'
                const bCached = await dbGet(bKey)
                const bHash = hashString(json)
                if (!bCached || bCached.hash !== bHash) {
                    await dbPut({ id: bKey, hash: bHash, data: json, ontvangen: Date.now() })
                    console.log('[sync] Blokstijl van vriend bijgewerkt:', json)
                }
            }
        }
    } catch (e) { console.warn('[sync] blokstijl verwerken mislukt', e) }
    if (bericht.data.wbg && typeof bericht.data.wbg === 'object') {
                                    for (const sl of WBG_WIDGETS) {
                                        const wKey = 'vriend_' + syncPartnerId + '_wbg_' + sl
                                        const binnenW = bericht.data.wbg[sl]
                                        const wCached = await dbGet(wKey)
                                        if (!binnenW || typeof binnenW.hash !== 'string') {
                                            if (wCached) { await dbDelete(wKey); console.log('[sync] Achtergrond verwijderd bij vriend:', sl) }
                                            continue
                                        }
                                        const wPos = typeof binnenW.pos === 'string' ? binnenW.pos.slice(0, 200) : ''
                                        if (!wCached || wCached.hash !== binnenW.hash) {
                                            wbgPosWacht[sl] = wPos
                                            nodig.push('wbg:' + sl)
                                        } else if (wCached.pos !== wPos) {
                                            await dbPut({ ...wCached, pos: wPos })
                                        }
                                    }
                                }
                                const muziek = bericht.data.muziek || {}
    const muziekNodig = []
    for (const itemId of Object.keys(muziek)) {
      const mCached = await dbGet('vriend_' + syncPartnerId + '_muziek_' + itemId)
      if (!mCached || mCached.hash !== muziek[itemId].hash) muziekNodig.push('muziek:' + itemId)
    }
    // v247: onthouden dat de muziek van deze vriend wacht op een rechtstreekse verbinding (vriend-profiel.html zegt het)
    const relaySleutel = 'fibro_muziekrelay_' + huidigeUserId + '_' + syncPartnerId
    if (muziekNodig.length && !isRelayConnection) {
      nodig.push(...muziekNodig)
      try { localStorage.removeItem(relaySleutel) } catch (e) {}
    } else if (muziekNodig.length && isRelayConnection) {
      console.log('[sync] Relay-verbinding - muziek overgeslagen (geen Stekky+)')
      zetP2pStatus('muziek niet opgehaald (relay)')
      window._muziekGeblokkeerdDoorRelay = true
      try { localStorage.setItem(relaySleutel, String(Date.now())) } catch (e) {}
    } else {
      try { localStorage.removeItem(relaySleutel) } catch (e) {}
    }
    // Opruimen foto's: gecachte foto's die niet meer in het manifest staan zijn verwijderd bij de vriend
    const fotoPrefix = 'vriend_' + syncPartnerId + '_foto_'
    const bestaandeKeys = await dbListKeys(fotoPrefix)
    for (const key of bestaandeKeys) {
      const oudItemId = key.slice(fotoPrefix.length)
      if (!fotos[oudItemId]) {
        await dbDelete(key)
        console.log('[sync] Verouderde foto verwijderd:', key)
        zetP2pStatus('oude foto opgeruimd')
      }
    }

    // Opruimen muziek: gecachte muziek-items die niet meer in het manifest staan
    const muziekPrefix = 'vriend_' + syncPartnerId + '_muziek_'
    const muziekKeys = await dbListKeys(muziekPrefix)
    for (const key of muziekKeys) {
      const itemId = key.slice(muziekPrefix.length)
      if (!muziek[itemId]) {
        await dbDelete(key)
        console.log('[sync] Verouderde muziek verwijderd:', key)
        zetP2pStatus('oude muziek opgeruimd')
      }
    }

    // Kleine tekstwidgets
    const klein = bericht.data.klein || {}
    // v129: heeft de vriend een poll/timer/quote niet meer, dan ook hier weggooien
    for (const sl of KLEIN_WIDGETS) {
      if (klein[sl]) continue
      try { if (await dbGet('vriend_' + syncPartnerId + '_' + sl)) await dbDelete('vriend_' + syncPartnerId + '_' + sl) } catch (e) {}
    }
    for (const sl of Object.keys(klein)) {
      if (!KLEIN_WIDGETS.includes(sl)) continue
      const kc = await dbGet('vriend_' + syncPartnerId + '_' + sl)
      if (!kc || kc.hash !== klein[sl]) nodig.push('klein:' + sl)
    }
    if (videoMetaNodig) nodig.push('videometa')
    // v112: de video zelf alleen ophalen als iemand hem wil zien (vraagVriendVideo).
    // Heeft de vriend geen video meer, of een andere, dan de oude hier weggooien.
    manifestVan = syncPartnerId
    laatsteVideoHash = bericht.data.videoHash || null
    try {
      if (!bericht.data.videoMetaHash) await dbDelete('vriend_' + syncPartnerId + '_video_meta')
      if (videoNodig || !bericht.data.videoHash) await dbDelete('vriend_' + syncPartnerId + '_video_data')
    } catch (e) {}
    if (videoVraag && videoVraag.vriendId === syncPartnerId) {
      if (isRelayConnection) videoVraagFout('relay')
      else if (!laatsteVideoHash) videoVraagFout('geen-video')
      else if (videoNodig) nodig.push('video')
      else videoVraagKlaar()
    }
    // v245/v246: wat weet ik van het profiel van deze vriend? fibro_syncbij_<ik>_<vriend> = { t, v, oud, nieuw }:
    // t = wanneer ik zijn overzicht voor het laatst rechtstreeks kreeg (en om het nieuwe vroeg), v = de vingerafdruk
    // daarvan (zie vingerafdrukVan), oud = de vorige paar vingerafdrukken, nieuw = er kwam iets nieuws binnen dat ik
    // nog niet bekeken heb (vriend-profiel.html zet het weer uit). Vrienden en vriend-profiel laten het zien.
    try {
      const nu = Date.now(), sl = 'fibro_syncbij_' + huidigeUserId + '_' + syncPartnerId
      let vorig = null
      try { vorig = JSON.parse(localStorage.getItem(sl) || 'null') } catch (e) {}
      if (typeof vorig === 'number') vorig = { t: vorig }
      if (!vorig || typeof vorig !== 'object') vorig = null
      const { v, oud, nieuw, k, w, erbij } = nieuweSyncStand(vorig, bericht.data)
      // v263: w = wat er nieuw is, nt = wanneer het laatst iets nieuws werd (voor de strook op Home, nieuwbij.js)
      const nt = erbij ? nu : (nieuw && vorig && Number(vorig.nt)) || 0
      localStorage.setItem(sl, JSON.stringify({ t: nu, v, oud, nieuw, k, w, nt }))
      window.dispatchEvent(new CustomEvent('fibro-sync-bijgewerkt', { detail: { vriendId: syncPartnerId, tijd: nu, nieuw } }))
    } catch (e) {}
    // Stap 4: ook wachten op de aangeboden profielen van gezamenlijke vrienden (dg-lijst komt direct na het manifest)
    const wachtOpDg = [...dgVerwacht].map(id => 'dg:' + id)
    if (nodig.length || wachtOpDg.length) {
      if (nodig.length) {
        dataChannel.send(JSON.stringify({ type: 'geef', items: nodig }))
        zetP2pStatus('vraag ' + nodig.length + ' item(s)')
      }
      verwachtItems([...nodig, ...wachtOpDg]) // v247: klaar zodra alles binnen is
    } else {
      zetP2pStatus('alles up-to-date')
      eigenKlaar = true
      try { dataChannel.send(JSON.stringify({ type: 'klaar' })) } catch (e) {}
      controleerRust()
      naKlaar() // v247
    }
  }
  if (bericht.type === 'geef') {
    laatsteGeef = Date.now() // v247
    // VALIDATIE (bug #5): items moet een lijst van bekende, korte strings zijn
    if (!Array.isArray(bericht.items) || bericht.items.length > 300) return
    for (const item of bericht.items) {
      if (typeof item !== 'string' || item.length > 200) continue
      // Ook als verzender: via relay geen muziek of video (v106), wat de ander ook vraagt
      if (isRelayConnection && (item.startsWith('muziek:') || item === 'video')) {
        console.log('[sync] Relay-verbinding - niet verstuurd:', item)
        continue
      }
      if (item === 'layout') {
        const layoutJson = localStorage.getItem('fibro_widgets_profiel_' + huidigeUserId) || '[]'
        dataChannel.send(JSON.stringify({ type: 'item', itemId: 'layout', hash: hashString(layoutJson), data: layoutJson }))
      } else if (item.startsWith('foto:')) {
        const itemId = item.slice(5)
        await stuurFotoInChunks(itemId)
      } else if (item.startsWith('sticker:')) {
        await stuurStickerInChunks(item.slice(8)) // v155 (klein: ook via relay)
                    } else if (item.startsWith('wbg:')) {
                        await stuurWbgInChunks(item.slice(4))
      } else if (item.startsWith('muziek:')) {
        const itemId = item.slice(7)
        await stuurMuziekInChunks(itemId)
      } else if (item.startsWith('klein:')) {
        const sl = item.slice(6)
        if (!KLEIN_WIDGETS.includes(sl)) continue
        const key = sl + '_' + huidigeUserId
        const w = localStorage.getItem(key)
        if (w && w.length < kleinMax(sl)) {
          dataChannel.send(JSON.stringify({ type: 'item', itemId: 'klein_' + sl, hash: hashString(w), data: w }))
        }
      } else if (item === 'video') {
        await stuurVideoInChunks()
      } else if (item === 'videometa') {
        const vm = await dbGet('video_meta_' + huidigeUserId)
        if (vm?.data) {
          let vdHash = null
          try { vdHash = await eigenVideoHash(hashString(vm.data)) } catch(e) {}
          dataChannel.send(JSON.stringify({ type: 'item', itemId: 'videometa', hash: hashString(vm.data), dataHash: vdHash, data: vm.data }))
        }
      }
    }
  }
  if (bericht.type === 'chunk') {
    await verwerkChunk(bericht)
  }
  if (bericht.type === 'item') {
    // VALIDATIE (bug #5): alleen bekende itemIds, met size-cap
    if (typeof bericht.itemId !== 'string' || typeof bericht.data !== 'string') return
    if (typeof bericht.hash !== 'string' || bericht.hash.length > 16) return
    if (bericht.data.length > 5 * 1024 * 1024) { console.warn('[sync] item te groot — geweigerd'); return }
    if (bericht.itemId === 'layout') {
      await dbPut({ id: 'vriend_' + syncPartnerId + '_layout', hash: bericht.hash, data: bericht.data, ontvangen: Date.now() })
      console.log('[sync] Layout van vriend opgeslagen')
      zetP2pStatus('layout ontvangen \u2713')
      itemBinnen('layout')
    } else if (bericht.itemId.startsWith('muziek_')) {
      const muziekItemId = bericht.itemId.slice(7) // 'profiel' of 'playlist'
      await dbPut({ id: 'vriend_' + syncPartnerId + '_muziek_' + muziekItemId, hash: bericht.hash, data: bericht.data, ontvangen: Date.now() })
      console.log('[sync] Muziek van vriend opgeslagen:', muziekItemId)
      zetP2pStatus('muziek ' + muziekItemId + ' ontvangen \u2713')
      itemBinnen('muziek:' + muziekItemId)
    } else if (bericht.itemId.startsWith('klein_')) {
      const sl = bericht.itemId.slice(6)
      if (!KLEIN_WIDGETS.includes(sl)) return
      if (typeof bericht.data !== 'string' || bericht.data.length > kleinMax(sl)) return
      await dbPut({ id: 'vriend_' + syncPartnerId + '_' + sl, hash: bericht.hash, data: bericht.data, ontvangen: Date.now() })
      console.log('[sync] Widget van vriend opgeslagen:', sl)
      zetP2pStatus(sl + ' ontvangen \u2713')
      itemBinnen('klein:' + sl)
    } else if (bericht.itemId === 'videometa') {
      await dbPut({ id: 'vriend_' + syncPartnerId + '_video_meta', hash: bericht.hash, dataHash: bericht.dataHash || null, data: bericht.data, ontvangen: Date.now() })
      console.log('[sync] Video-info van vriend opgeslagen')
      zetP2pStatus('video-info ontvangen \u2713')
      itemBinnen('videometa')
    }
  }
}

const CHUNK_TEKST = 12 * 1024 // 12KB tekst per chunk (dataURL is string; +JSON-overhead blijft ruim onder 16KB WebRTC-limiet)
const MAX_CHUNKS_PER_ITEM = 12000   // ± 140 MB max per item — ruim boven 75MB-limiet, blokkeert geheugen-bommen
const MAX_CHUNK_BUFFERS = 10        // max aantal items tegelijk in ontvangst
const chunkBuffers = {}             // { itemId: { delen:[], ontvangen:0, totaal:0, hash } }

function isGeldigeChunk(b) {
  // VALIDATIE (bug #5): alle velden checken vóór gebruik.
  // Zonder deze check kon een peer bijv. totaal=1e9 sturen → new Array(1e9) → crash
  if (typeof b.itemId !== 'string' || b.itemId.length > 200) return false
  const isSticker = /^sticker_e[12]-(0[1-9]|1[0-2])$/.test(b.itemId) // v155
  if (!isSticker && !b.itemId.startsWith('pfoto_') && !b.itemId.startsWith('muziek_') && b.itemId !== 'video' && !(b.itemId.startsWith('widgetbg_') && WBG_WIDGETS.includes(b.itemId.slice(9)))) return false // 31 dec 2026: hetzelfde lijstje als bij het versturen (rss en mastodon ontbraken)
  if (isSticker && (!Number.isInteger(b.totaal) || b.totaal > MAX_STICKER_CHUNKS)) return false
  if (typeof b.hash !== 'string' || b.hash.length > 16) return false
  if (!Number.isInteger(b.totaal) || b.totaal < 1 || b.totaal > MAX_CHUNKS_PER_ITEM) return false
  if (!Number.isInteger(b.volgnr) || b.volgnr < 0 || b.volgnr >= b.totaal) return false
  if (typeof b.data !== 'string' || b.data.length > CHUNK_TEKST * 2) return false
  return true
}

async function stuurFotoInChunks(itemId) {
  // VALIDATIE (bug #5): alleen echte foto-keys — anders kon een peer via
  // 'geef' willekeurige localStorage-keys opvragen (bijv. tokens)
  if (typeof itemId !== 'string' || !itemId.startsWith('pfoto_') || itemId.includes('_fit_')) {
    console.warn('[sync] foto-verzoek geweigerd:', itemId)
    return
  }
  const rec = await dbGet(itemId + '_' + huidigeUserId)
  const data = rec && rec.data
  if (!data) { console.warn('[sync] foto niet gevonden:', itemId); return }
  if (!data.startsWith('data:image')) { console.warn('[sync] geen afbeelding — niet verstuurd:', itemId); return }
  const hash = hashString(data)
  const totaal = Math.ceil(data.length / CHUNK_TEKST)
  console.log('[sync] Stuur foto', itemId, 'in', totaal, 'chunks')
  for (let i = 0; i < totaal; i++) {
    // Flow control: wacht als de verzendbuffer vol raakt
    while (dataChannel.bufferedAmount > 512 * 1024) {
      await new Promise((r) => setTimeout(r, 20))
    }
    dataChannel.send(JSON.stringify({
      type: 'chunk', itemId, hash, volgnr: i, totaal,
      data: data.slice(i * CHUNK_TEKST, (i + 1) * CHUNK_TEKST)
    }))
  }
}

async function stuurStickerInChunks(code) {
  // Alleen eigen stickers met een geldige code (bug #5: nooit willekeurige sleutels)
  if (typeof code !== 'string' || !STICKER_CODE.test(code)) { console.warn('[sync] sticker-verzoek geweigerd:', code); return }
  const rec = await dbGet('eigensticker_' + huidigeUserId + '_' + code)
  if (!rec || typeof rec.data !== 'string' || !STICKER_DATA.test(rec.data)) { console.warn('[sync] sticker niet gevonden:', code); return }
  const data = stickerPakket(rec)
  const hash = hashString(data)
  const totaal = Math.ceil(data.length / CHUNK_TEKST)
  if (totaal > MAX_STICKER_CHUNKS) { console.warn('[sync] sticker te groot:', code); return }
  const itemId = 'sticker_' + code
  for (let i = 0; i < totaal; i++) {
    while (dataChannel && dataChannel.bufferedAmount > 512 * 1024) await new Promise((r) => setTimeout(r, 20))
    if (!dataChannel || dataChannel.readyState !== 'open') return
    dataChannel.send(JSON.stringify({ type: 'chunk', itemId, hash, volgnr: i, totaal, data: data.slice(i * CHUNK_TEKST, (i + 1) * CHUNK_TEKST) }))
  }
  zetStickerBij(syncPartnerId, code, rec.tijd) // v162
}

async function stuurWbgInChunks(sl) {
                                    // Alleen de vier bekende widgets, nooit willekeurige keys (bug #5)
                                    if (!WBG_WIDGETS.includes(sl)) { console.warn('[sync] achtergrond-verzoek geweigerd:', sl); return }
                                    const itemId = 'widgetbg_' + sl
                                    const rec = await dbGet(itemId + '_' + huidigeUserId)
                                    const data = rec && rec.data
                                    if (typeof data !== 'string' || !data.startsWith('data:image')) { console.warn('[sync] achtergrond niet gevonden:', sl); return }
                                    const hash = hashString(data)
                                    const totaal = Math.ceil(data.length / CHUNK_TEKST)
                                    if (totaal > MAX_CHUNKS_PER_ITEM) { console.warn('[sync] achtergrond te groot:', sl); return }
                                    console.log('[sync] Stuur achtergrond', sl, 'in', totaal, 'chunks')
                                    for (let i = 0; i < totaal; i++) {
                                        while (dataChannel.bufferedAmount > 512 * 1024) {
                                            await new Promise((r) => setTimeout(r, 20))
                                        }
                                        dataChannel.send(JSON.stringify({
                                            type: 'chunk', itemId, hash, volgnr: i, totaal,
                                            data: data.slice(i * CHUNK_TEKST, (i + 1) * CHUNK_TEKST)
                                        }))
                                    }
                                }

                                async function stuurMuziekInChunks(itemId) {
  // Alleen bekende namen toestaan (bug #5): oude systemen + nieuwe losse nummers
  if (itemId !== 'profiel' && itemId !== 'playlist' && itemId !== 'index' && !/^nr\d{1,4}$/.test(itemId)) {
    console.warn('[sync] muziek-verzoek geweigerd:', itemId)
    return
  }
  let data = null

  if (itemId === 'profiel') {
    // Systeem 1: muziek_track uit localStorage of IndexedDB
    data = localStorage.getItem('muziek_track')
    if (!data) {
      const dbResult = await dbGet('muziek_track')
      data = dbResult?.data
    }
  } else if (itemId === 'index') {
    const r = await dbGet('muziek_index_' + huidigeUserId)
    data = r?.data
  } else if (/^nr\d+$/.test(itemId)) {
    const r = await dbGet('muziek_nr_' + huidigeUserId + '_' + itemId.slice(2))
    data = r?.data
  }

  if (!data) { console.warn('[sync] muziek niet gevonden:', itemId); return }

  const hash = hashString(data)
  const totaal = Math.ceil(data.length / CHUNK_TEKST)
  console.log('[sync] Stuur muziek', itemId, 'in', totaal, 'chunks')

  for (let i = 0; i < totaal; i++) {
    // Flow control: wacht als de verzendbuffer vol raakt
    while (dataChannel.bufferedAmount > 512 * 1024) {
      await new Promise((r) => setTimeout(r, 20))
    }
    dataChannel.send(JSON.stringify({
      type: 'chunk', itemId: 'muziek_' + itemId, hash, volgnr: i, totaal,
      data: data.slice(i * CHUNK_TEKST, (i + 1) * CHUNK_TEKST)
    }))
  }
}

async function stuurVideoInChunks() {
  const r = await dbGet('video_data_' + huidigeUserId)
  const data = r?.data
  if (!data || typeof data !== 'string') { console.warn('[sync] video niet gevonden'); return }
  const hash = hashString(data)
  const totaal = Math.ceil(data.length / CHUNK_TEKST)
  console.log('[sync] Stuur video in', totaal, 'chunks')
  for (let i = 0; i < totaal; i++) {
    while (dataChannel.bufferedAmount > 512 * 1024) {
      await new Promise((r2) => setTimeout(r2, 20))
    }
    if (!dataChannel || dataChannel.readyState !== 'open') { console.warn('[sync] verbinding weg tijdens video'); return }
    dataChannel.send(JSON.stringify({
      type: 'chunk', itemId: 'video', hash, volgnr: i, totaal,
      data: data.slice(i * CHUNK_TEKST, (i + 1) * CHUNK_TEKST)
    }))
  }
}

async function verwerkChunk(bericht) {
  if (!isGeldigeChunk(bericht)) {
    console.warn('[sync] Ongeldige chunk geweigerd')
    return
  }
  const { itemId, hash, volgnr, totaal, data } = bericht
  if (!chunkBuffers[itemId] || chunkBuffers[itemId].hash !== hash) {
    // Cap op aantal gelijktijdige buffers — voorkomt geheugen-uitputting
    if (!chunkBuffers[itemId] && Object.keys(chunkBuffers).length >= MAX_CHUNK_BUFFERS) {
      console.warn('[sync] Te veel gelijktijdige chunk-buffers — chunk geweigerd')
      return
    }
    chunkBuffers[itemId] = { delen: new Array(totaal), ontvangen: 0, totaal, hash }
  }
  const buf = chunkBuffers[itemId]
  if (buf.totaal !== totaal) { console.warn('[sync] totaal-mismatch — chunk geweigerd'); return }
  if (buf.delen[volgnr] === undefined) {
    buf.delen[volgnr] = data
    buf.ontvangen++
  }
  if (wachtItems) zetItemKlok(10000) // v247: er komt nog iets binnen
  if (itemId === 'video' && videoVraag && videoVraag.vriendId === syncPartnerId) {
    zetVideoTimer(30000) // zolang er stukjes binnenkomen, niet opgeven
    try { videoVraag.opVoortgang(buf.ontvangen / buf.totaal) } catch (e) {}
  }

  // Status-message: onderscheid foto vs muziek
  let statusLabel = itemId
  if (itemId.startsWith('pfoto_')) {
    statusLabel = 'foto ' + itemId.replace('pfoto_', '')
  } else if (itemId.startsWith('muziek_')) {
    statusLabel = 'muziek ' + itemId.replace('muziek_', '')
  }
  zetP2pStatus(statusLabel + ': ' + buf.ontvangen + '/' + buf.totaal)

  if (buf.ontvangen === buf.totaal) {
    const compleet = buf.delen.join('')
    if (hashString(compleet) !== hash) {
      console.warn('[sync] hash-mismatch bij', itemId, '— chunk-buffer weggegooid')
      delete chunkBuffers[itemId]
      if (itemId === 'video') videoVraagFout('fout')
      return
    }

    // Opslaan: bepaal de juiste key op basis van itemId
    let dbKey = itemId
    if (itemId.startsWith('pfoto_')) {
      dbKey = 'vriend_' + syncPartnerId + '_foto_' + itemId
    } else if (itemId.startsWith('muziek_')) {
      dbKey = 'vriend_' + syncPartnerId + '_muziek_' + itemId.slice(7)
    } else if (itemId === 'video') {
      dbKey = 'vriend_' + syncPartnerId + '_video_data'
    } else {
      // layout of ander item — dit zou niet via chunks moeten komen
      dbKey = 'vriend_' + syncPartnerId + '_' + itemId
    }

    const opslagRecord = { id: dbKey, hash, data: compleet, ontvangen: Date.now() }
                                            if (itemId.startsWith('widgetbg_')) {
                                                const sl = itemId.slice(9)
                                                if (!compleet.startsWith('data:image')) {
                                                    console.warn('[sync] achtergrond is geen afbeelding, niet opgeslagen:', sl)
                                                    delete chunkBuffers[itemId]
                                                    return
                                                }
                                                opslagRecord.id = 'vriend_' + syncPartnerId + '_wbg_' + sl
                                                opslagRecord.pos = wbgPosWacht[sl] || ''
                                                delete wbgPosWacht[sl]
                                            }
                                            if (itemId.startsWith('sticker_')) {
                                                // v155: pakketje van een eigen sticker van de vriend: streng nakijken, dan bewaren
                                                let s = null
                                                try { s = JSON.parse(compleet) } catch (e) {}
                                                if (!s || typeof s.d !== 'string' || s.d.length > 600000 || !/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(s.d)) {
                                                    console.warn('[sync] sticker van vriend klopt niet, niet opgeslagen:', itemId)
                                                    delete chunkBuffers[itemId]
                                                    return
                                                }
                                                const woord = (w) => (typeof w === 'string' && /^[a-z]{1,20}$/.test(w)) ? w : 'geen'
                                                opslagRecord.id = 'vriend_' + syncPartnerId + '_sticker_' + itemId.slice(8)
                                                opslagRecord.data = s.d
                                                opslagRecord.b = woord(s.b)
                                                opslagRecord.g = woord(s.g)
                                                opslagRecord.naam = typeof s.n === 'string' ? s.n.slice(0, 30) : ''
                                                const t = Number(s.t) // v162: de versie
                                                opslagRecord.tijd = Number.isFinite(t) && t > 0 ? t : 0
                                            }
                                            await dbPut(opslagRecord)
    delete chunkBuffers[itemId]
    console.log('[sync] Item compleet opgeslagen:', itemId)
    // v247: welk opgevraagd ding was dit?
    itemBinnen(itemId.startsWith('pfoto_') ? 'foto:' + itemId : itemId.startsWith('sticker_') ? 'sticker:' + itemId.slice(8)
      : itemId.startsWith('widgetbg_') ? 'wbg:' + itemId.slice(9) : itemId.startsWith('muziek_') ? 'muziek:' + itemId.slice(7) : itemId)
    if (itemId === 'video' && videoVraag && videoVraag.vriendId === syncPartnerId) videoVraagKlaar()
    zetP2pStatus(statusLabel + ' \u2713')
  }
}

function openFibroDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('FibroDB', 2)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains('fotos')) db.createObjectStore('fotos', { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function dbGet(id) {
  const db = await openFibroDB()
  return new Promise((resolve) => {
    const req = db.transaction('fotos').objectStore('fotos').get(id)
    req.onsuccess = () => resolve(req.result || null)
    req.onerror = () => resolve(null)
  })
}

// v129: andere stukken van de pagina (het profiel van een vriend) laten weten dat er
// nieuwe gegevens van een vriend binnen zijn, zodat ze meteen bijwerken
let vriendDataKanaal = null
function meldVriendData(id) {
  if (typeof id !== 'string' || !id.startsWith('vriend_')) return
  try {
    if (!vriendDataKanaal && 'BroadcastChannel' in window) vriendDataKanaal = new BroadcastChannel('fibro-vriend-data')
    if (vriendDataKanaal) vriendDataKanaal.postMessage({ id })
  } catch (e) {}
}

async function dbPut(obj) {
  const db = await openFibroDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('fotos', 'readwrite')
    tx.objectStore('fotos').put(obj)
    tx.oncomplete = () => { resolve(); meldVriendData(obj && obj.id) }
    tx.onerror = () => reject(tx.error)
  })
}

async function dbDelete(id) {
  const db = await openFibroDB()
  return new Promise((resolve) => {
    const tx = db.transaction('fotos', 'readwrite')
    tx.objectStore('fotos').delete(id)
    tx.oncomplete = () => { resolve(); meldVriendData(id) }
    tx.onerror = () => resolve()
  })
}

async function dbListKeys(prefix) {
  const db = await openFibroDB()
  return new Promise((resolve) => {
    const req = db.transaction('fotos').objectStore('fotos').getAllKeys()
    req.onsuccess = () => resolve((req.result || []).filter(k => typeof k === 'string' && k.startsWith(prefix)))
    req.onerror = () => resolve([])
  })
}

async function maakEnStuurOffer() {
  await iceReady // TURN-servers eerst binnen laten komen
  maakPeerConnection()
  koppelDataChannel(peerConnection.createDataChannel('fibro-sync'))
  const offer = await peerConnection.createOffer()
  await peerConnection.setLocalDescription(offer)
  await stuurSignaal('offer', offer)
}

async function verwerkSignaal(type, data) {
  console.log('[sync] Signaal:', type)
  if (type === 'herstart') {
    // v116: ICE-restart van de vriend op de bestaande verbinding
    const pc = peerConnection
    if (isInitiator || !pc || !pc.remoteDescription) return
    if (dtlsVingerafdruk(data && data.sdp) !== dtlsVingerafdruk(pc.remoteDescription.sdp)) return // ander/oud toestel
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(data))
      if (pc !== peerConnection) return
      await leegIceBuffer()
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      await stuurSignaal('answer', answer)
      console.log('[sync] ICE-restart van de vriend beantwoord')
    } catch (e) { console.log('[sync] ICE-restart beantwoorden mislukt:', e && e.message) }
    return
  }
  if (type === 'herstart-vraag') {
    // v116: de vriend merkt dat de verbinding hapert; de initiatiefnemer herstelt
    if (isInitiator && peerConnection && peerConnection._wasVerbonden) verbindingHapert(peerConnection)
    return
  }
  if (type === 'offer') {
    if (isInitiator) return
    const ufrag = iceUfrag(data && data.sdp)
    // RACE-FIX (bug #3): duplicate offer (van een retry) negeren als er al
    // een verbinding loopt of staat — anders wordt een werkende verbinding weggegooid
    if (peerConnection) {
      const staat = peerConnection.connectionState
      const dcOpen = dataChannel && dataChannel.readyState === 'open'
      const oud = iceUfrag(peerConnection.remoteDescription && peerConnection.remoteDescription.sdp)
      // v107: een offer met een andere ice-ufrag komt van een nieuwe verbinding van de vriend
      const nieuw = !!(ufrag && oud && ufrag !== oud)
      if (!nieuw && (dcOpen || staat === 'connected' || staat === 'connecting')) {
        console.log('[sync] Duplicate offer genegeerd (verbinding al actief)')
        return
      }
      if (nieuw) console.log('[sync] Nieuw offer van de vriend - verbinding opnieuw')
    }
    // v107: ice die vóór het offer binnenkwam niet weggooien (kan via REST in andere volgorde aankomen)
    const vroeg = iceBuffer
    await iceReady // TURN-servers eerst binnen laten komen
    maakPeerConnection()
    iceBuffer = vroeg.filter(c => !c || !c.usernameFragment || !ufrag || c.usernameFragment === ufrag)
    await peerConnection.setRemoteDescription(new RTCSessionDescription(data))
    await leegIceBuffer()
    const answer = await peerConnection.createAnswer()
    await peerConnection.setLocalDescription(answer)
    await stuurSignaal('answer', answer)
  }
  if (type === 'answer') {
    if (!isInitiator || !peerConnection) return
    if (peerConnection.signalingState !== 'have-local-offer') return
    clearTimeout(offerRetryTimer)
    clearTimeout(syncTimeout)
    console.log('[sync] Answer ontvangen — retry gestopt')
    await peerConnection.setRemoteDescription(new RTCSessionDescription(data))
    await leegIceBuffer()
  }
  if (type === 'ice') {
    const rd = peerConnection && peerConnection.remoteDescription
    const uf = data && data.usernameFragment, rdUf = rd && iceUfrag(rd.sdp)
    // v116: ook kandidaten van een nieuwere ICE-ronde (restart) even bewaren
    if (!rd || (uf && rdUf && uf !== rdUf)) {
      iceBuffer.push(data)
      if (iceBuffer.length > 60) iceBuffer = iceBuffer.slice(-60)
      return
    }
    try { await peerConnection.addIceCandidate(new RTCIceCandidate(data)) }
    catch (e) { console.warn('[sync] ice fout:', e) }
  }
}

function iceUfrag(sdp) {
  const m = /a=ice-ufrag:(\S+)/.exec(typeof sdp === 'string' ? sdp : '')
  return m ? m[1] : null
}

async function leegIceBuffer() {
  // v116: alleen kandidaten van de huidige ICE-ronde toevoegen; nieuwere bewaren
  const pc = peerConnection
  if (!pc) return
  const uf = iceUfrag(pc.remoteDescription && pc.remoteDescription.sdp)
  const nu = [], later = []
  for (const k of iceBuffer) (k && k.usernameFragment && uf && k.usernameFragment !== uf ? later : nu).push(k)
  iceBuffer = later.slice(-60)
  for (const kandidaat of nu) {
    try { await pc.addIceCandidate(new RTCIceCandidate(kandidaat)) }
    catch (e) { console.warn('[sync] ice-buffer fout:', e) }
  }
}

// ── Relay-vraag: muziek toch versturen via relay? ──
function toonRelayMuziekVraag(muziekItems) {
  // Niet dubbel tonen
  if (document.getElementById('sync-relay-vraag')) return
  const box = document.createElement('div')
  box.id = 'sync-relay-vraag'
  box.style.cssText = 'position:fixed;bottom:110px;right:10px;background:rgba(20,10,40,0.95);color:#fff;padding:12px 14px;border-radius:12px;font-size:13px;z-index:9999;font-family:inherit;max-width:240px;border:1px solid rgba(192,132,252,0.4);box-shadow:0 4px 20px rgba(0,0,0,0.5)'
  const T = window.T || (s => s)
  box.innerHTML = T('🎵 Muziek van je vriend gevonden, maar de verbinding loopt via een relay-server (kost extra data).') + '<div style="display:flex;gap:8px;margin-top:10px;">' +
    '<button id="sync-relay-ja" style="flex:1;background:linear-gradient(135deg,#c084fc,#818cf8);border:none;border-radius:8px;padding:8px;color:#1a0a2e;font-weight:600;cursor:pointer;min-height:40px;">' + T('Toch ophalen') + '</button>' +
    '<button id="sync-relay-nee" style="flex:1;background:rgba(255,255,255,0.1);border:none;border-radius:8px;padding:8px;color:#fff;cursor:pointer;min-height:40px;">' + T('Overslaan') + '</button></div>'
  document.body.appendChild(box)
  document.getElementById('sync-relay-ja').onclick = () => {
    box.remove()
    if (dataChannel && dataChannel.readyState === 'open') {
      dataChannel.send(JSON.stringify({ type: 'geef', items: muziekItems }))
      zetP2pStatus('muziek ophalen via relay...')
    }
  }
  document.getElementById('sync-relay-nee').onclick = () => box.remove()
}

// ── Video van een vriend ophalen als je hem wilt zien (v112) ──
// Belofte: klaar als de video binnen is (opgeslagen als vriend_<id>_video_data).
// Mislukt met een Error waarvan message is: 'offline', 'relay', 'geen-video',
// 'ander-tabblad', 'tijd', 'fout' of 'afgebroken'.
function zetVideoTimer(ms) {
  if (!videoVraag) return
  clearTimeout(videoVraag.timer)
  videoVraag.timer = setTimeout(() => videoVraagFout('tijd'), ms)
}
function videoVraagKlaar() {
  const v = videoVraag
  if (!v) return
  videoVraag = null
  voorkeurVriend = null
  clearTimeout(v.timer)
  console.log('[sync] Video van vriend binnen')
  v.resolve(true)
}
function videoVraagFout(reden) {
  const v = videoVraag
  if (!v) return
  videoVraag = null
  voorkeurVriend = null
  clearTimeout(v.timer)
  console.log('[sync] Video van vriend niet opgehaald:', reden)
  v.reject(new Error(reden))
}
export function vraagVriendVideo(vriendId, opVoortgang) {
  return new Promise((resolve, reject) => {
    if (videoVraag) videoVraagFout('afgebroken')
    if (!heeftSlot) { reject(new Error('ander-tabblad')); return }
    if (!vriendId || !vrienden.has(vriendId) || !onlineGebruikers.has(vriendId)) { reject(new Error('offline')); return }
    if (inRust(vriendId)) { reject(new Error('relay')); return }
    videoVraag = { vriendId, opVoortgang: opVoortgang || (() => {}), resolve, reject, timer: null }
    zetVideoTimer(45000)
    voorkeurVriend = vriendId
    wisPauze(vriendId)
    if (syncPartnerId === vriendId) {
      // Al verbonden en het manifest is binnen: meteen vragen. Anders gebeurt het bij het manifest.
      if (dataChannel && dataChannel.readyState === 'open' && manifestVan === vriendId) {
        (async () => {
          if (relayCheck) await relayCheck
          if (!videoVraag || videoVraag.vriendId !== vriendId) return
          if (isRelayConnection) { videoVraagFout('relay'); return }
          if (!laatsteVideoHash) { videoVraagFout('geen-video'); return }
          try { dataChannel.send(JSON.stringify({ type: 'geef', items: ['video'] })) } catch (e) { videoVraagFout('fout') }
        })()
      }
    } else {
      if (syncPartnerId) stopSync()
      checkSyncStart()
    }
  })
}

// v155: de vriend van de open chat gaat voor. Open je een chat, dan synct Fibro eerst met die vriend
// (stickers, profiel); is hij nog niet online, dan zodra hij online komt. Al verbonden met hem: het lijstje
// opnieuw sturen, zodat een net gemaakte sticker meteen meegaat. null = geen chat meer open.
function naarChatVriend(gebruiker) {
  if (!heeftSlot || !chatVriend || syncPartnerId === chatVriend || videoVraag) return false
  if (!vrienden.has(chatVriend) || !onlineGebruikers.has(chatVriend) || inRust(chatVriend)) return false
  if (gebruiker) wisPauze(chatVriend)
  else if (inPauze(chatVriend)) return false
  console.log('[sync] Eerst de vriend van de chat:', chatVriend)
  if (syncPartnerId) stopSync()
  checkSyncStart()
  return true
}
export function syncMetVriend(vriendId) {
  chatVriend = (typeof vriendId === 'string' && vriendId) ? vriendId : null
  if (!chatVriend || !heeftSlot) return
  if (syncPartnerId === chatVriend) {
    if (dataChannel && dataChannel.readyState === 'open' && manifestVan === chatVriend) {
      stuurOverzicht().catch((e) => console.log('[sync] Manifest afgebroken:', e && e.message))
    }
    return
  }
  naarChatVriend(true)
}

function stopSync() {
  console.log('[sync] Sync gestopt')
  kanaalPoging++
  clearTimeout(kanaalTimer)
  clearTimeout(offerRetryTimer)
  clearTimeout(syncTimeout)
  clearTimeout(herstartTimer)
  herstartTimer = null
  herstartPogingen = 0
  if (dataChannel) { dataChannel.close(); dataChannel = null }
  if (peerConnection) { peerConnection.close(); peerConnection = null }
  if (syncKanaal) { supabase.removeChannel(syncKanaal); syncKanaal = null }
  syncPartnerId = null
  iceBuffer = []
  offerRetryCount = 0
  isRelayConnection = false
  relayCheck = null
  eigenKlaar = false
  anderKlaar = false
  manifestVan = null
  laatsteVideoHash = null
  wachtItems = null // v247
  clearTimeout(itemKlok)
  itemKlok = null
  clearTimeout(oudKlaarTimer)
  mijnAanbod = new Map(); dgVerwacht = new Set(); dgBezig = new Map() // stap 4
  for (const k of Object.keys(dgBuffers)) delete dgBuffers[k]
  laatsteGeef = 0
  zetP2pStatus('')
}

function zetP2pStatus(status) {
  p2pStatus = status
  toonDebugBadge()
}

function toonDebugBadge() {
  return // debug-badge uitgeschakeld: lag over de chatbalk
  let b = document.getElementById('sync-debug-badge')
  if (!b) {
    b = document.createElement('div')
    b.id = 'sync-debug-badge'
    b.style.cssText = 'position:fixed;bottom:70px;right:10px;background:rgba(0,0,0,0.8);color:#0f0;padding:6px 10px;border-radius:8px;font-size:13px;z-index:9999;font-family:monospace'
    document.body.appendChild(b)
  }
  b.textContent = 'sync5: ' + onlineGebruikers.size + ' online' + (p2pStatus ? ' | ' + p2pStatus : '')
}

export function isOnline(userId) {
  return onlineGebruikers.has(userId)
}

export function getOnlineGebruikers() {
  return [...onlineGebruikers]
}


// ── Lokaal opgeslagen weergavenaam van een vriend (via P2P ontvangen) ──
export function lokaleVriendNaam(vriendId, eigenId) {
  try {
    return localStorage.getItem('vriend_naam_' + vriendId + '_' + eigenId) || null
  } catch(e) { return null }
}
