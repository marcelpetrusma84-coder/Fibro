/* stekky-koppeling.js - MIT-licentie. Zet dit bestand in je spel; je spel mag je eigen licentie houden.
   Het spel draait in een afgesloten venster en praat alleen via deze berichten met Stekky. */
(() => {
  const luister = {}, wacht = {}; let nr = 0
  const zend = (soort, data) => parent.postMessage({ stekky: 1, soort, data }, '*')
  const vraag = (soort, data) => new Promise(klaar => { const id = ++nr; wacht[id] = klaar; parent.postMessage({ stekky: 1, soort, id, data }, '*') })
  addEventListener('message', e => {
    if (e.source !== parent || !e.data || e.data.stekky !== 1) return
    const { soort, id, data } = e.data
    if (soort === 'antwoord') { if (wacht[id]) { wacht[id](data); delete wacht[id] } return }
    for (const f of luister[soort] || []) f(data)
  })
  window.Stekky = {
    klaar: () => zend('klaar'),                    // het spel is geladen
    op: (soort, f) => { (luister[soort] ||= []).push(f) },   // 'start', 'pauze', 'verder', 'geluid', 'bericht', 'vriendWeg'
    score: punten => zend('score', punten),        // punten voor het scorebord
    einde: uitslag => zend('einde', uitslag),      // 'gewonnen', 'verloren', 'gelijk' of 'klaar'
    bewaar: data => vraag('bewaar', data),         // je voortgang (hoogstens 100 kB)
    laad: () => vraag('laad'),                     // je voortgang terug, of null
    stuur: bericht => zend('bericht', bericht)     // naar je medespeler (hoogstens 10 per seconde, 4 kB per keer)
  }
})()
