// p2pkanaal.js - eerst rechtstreeks (p2p), en als reserve via de server (27 dec 2026, Marcel; eerst voor Tanks of Freedom).
// Voor beurtspellen: het doet zich voor als een spelkanaal (on en send), dus je geeft het zo aan beurtnet.js:
//
//   const kanaal = maakP2pKanaal(spelKanaal, { host: benIkSpeler1, naam: 'tk', levend: () => doos.isConnected })
//   const net = maakBeurtNet(kanaal, { ... })
//   kanaal.modus()   'direct' (rechtstreeks), 'turn' (rechtstreeks via de eigen tussenserver) of 'server' (Supabase)
//   kanaal.stop()    als het spel dichtgaat
//
// Je hoeft nergens op te wachten: zolang de rechtstreekse verbinding (spelnet.js) er niet is, gaat alles via het
// spelkanaal. Elk rechtstreeks bericht wordt bevestigd. Valt de verbinding weg, dan gaat wat nog niet bevestigd was
// alsnog via de server; komt een bericht twee keer aan, dan telt het één keer. Daarna probeert de uitnodiger het steeds
// opnieuw (na 20 s, 40 s, ... hooguit elke 5 minuten). Heeft de ander een oudere versie van Stekky, dan blijft het bij de server.
import { maakSpelNet } from './spelnet.js?v=1'

const HARTSLAG = 2000, STIL = 6000, TE_STIL = 12000   // zo vaak een teken van leven; na STIL via de server; na TE_STIL opnieuw verbinden
const MAX = 15000                                    // een groter bericht gaat via de server (spelnet.js stuurt het niet)
const EERST = 20000, HOOGUIT = 300000

export function maakP2pKanaal(spelKanaal, { host, naam, levend = () => true, maakNet = maakSpelNet, elke = 1000, opModus = null } = {}) {
  const HOI = naam + '-hoi', ik = Math.random().toString(36).slice(2, 10)
  const luisteraars = {}, gezien = new Set()
  let nr = 0, onderweg = [], laatst = 0, laatsteSlag = 0, vorigeTik = Date.now(), gestopt = false
  let bezig = false, begonnen = 0, wachttijd = EERST, volgende = Infinity, laatsteModus = 'server'

  const vers = () => !gestopt && net.rechtstreeks() && Date.now() - laatst < STIL
  const modus = () => (vers() ? net.modus() : 'server')
  const viaServer = m => { try { return spelKanaal.send(m) } catch (e) { return Promise.resolve('error') } }

  function lever(event, payload, merk) {
    if (gestopt) return
    if (merk) {
      const k = merk.join(':')
      if (gezien.has(k)) return
      gezien.add(k); if (gezien.size > 500) gezien.delete(gezien.values().next().value)
    }
    for (const fn of luisteraars[event] || []) { try { fn({ type: 'broadcast', event, payload }) } catch (e) { console.warn('[p2pkanaal]', event, e) } }
  }
  // wat nog niet bevestigd is, alsnog via de server
  function alsnog() {
    for (const m of onderweg.splice(0)) viaServer({ type: 'broadcast', event: m.e, payload: { ...m.p, _p2p: [ik, m.n] } })
  }
  function kijkModus() { const m = modus(); if (m !== laatsteModus) { laatsteModus = m; if (opModus) opModus(m) } }

  const net = maakNet({ spelKanaal, host: !!host, naam, isActief: () => !gestopt,
    opBericht: m => {
      laatst = Date.now()
      if (m.a) { onderweg = onderweg.filter(x => x.n > m.a); return }
      if (!m.e || !m.n) return   // een hartslag
      net.stuurZeker({ a: m.n })
      lever(m.e, m.p, [m.w, m.n])
    },
    opModus: m => {
      if (m === 'direct' || m === 'turn') { laatst = Date.now(); wachttijd = EERST; volgende = Infinity }
      else { alsnog(); if (m === 'supabase') plan() }
      kijkModus()
    } })

  // ——— verbinden: de ander zegt hoi als hij er is, de uitnodiger begint ———
  function plan() { volgende = Date.now() + wachttijd; wachttijd = Math.min(HOOGUIT, wachttijd * 2) }
  async function verbind() {
    if (!host || bezig || gestopt) return
    bezig = true; begonnen = Date.now(); volgende = Infinity
    try { await net.verbind({ opnieuw: true }) } catch (e) { console.warn('[p2pkanaal] verbinden', e); plan() } finally { bezig = false }
  }
  spelKanaal.on('broadcast', { event: HOI }, m => {
    if (gestopt) return
    const vanHost = !!(m && m.payload && m.payload.host)
    if (vanHost && !host) viaServer({ type: 'broadcast', event: HOI, payload: { host: false } })
    if (!vanHost && host && Date.now() - begonnen > 1500) { wachttijd = EERST; verbind() }
  })
  viaServer({ type: 'broadcast', event: HOI, payload: { host: !!host } })

  const klok = setInterval(() => {
    if (!levend()) { kanaal.stop(); return }
    const nu = Date.now()
    if (nu - vorigeTik > 3 * elke + 1000) laatst = Math.max(laatst, nu - HARTSLAG)   // het toestel sliep even: eerst luisteren
    vorigeTik = nu
    if (net.rechtstreeks()) {
      if (nu - laatsteSlag >= HARTSLAG) { laatsteSlag = nu; net.stuurZeker({ h: 1 }) }
      if (!vers()) { alsnog(); if (nu - laatst > TE_STIL && nu - begonnen > TE_STIL) verbind() }
    } else if (nu >= volgende) verbind()
    kijkModus()
  }, elke)

  const kanaal = {
    on(type, filter, fn) {
      const event = filter.event
      if (!luisteraars[event]) {
        luisteraars[event] = []
        spelKanaal.on(type, filter, m => {
          const { _p2p, ...payload } = (m && m.payload) || {}
          lever(event, payload, Array.isArray(_p2p) ? _p2p : null)
        })
      }
      luisteraars[event].push(fn)
      return kanaal
    },
    send(m) {
      if (vers()) {
        const b = { n: nr + 1, w: ik, e: m.event, p: m.payload || {} }
        if (JSON.stringify(b).length < MAX) { nr++; onderweg.push(b); net.stuurZeker(b); return Promise.resolve('ok') }
      }
      return viaServer(m)
    },
    modus,
    stop() { if (gestopt) return; if (onderweg.length) alsnog(); gestopt = true; clearInterval(klok); net.sluit() },
  }
  return kanaal
}
