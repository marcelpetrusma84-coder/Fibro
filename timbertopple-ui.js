// timbertopple-ui.js (1 jan 2027, Marcel: "alleen in de Stekky Store") - TimberTopple 🪵 in Stekky: bouwen met houten
// blokken in een grote 3D-wereld, met dieren, kastelen en vijanden. Het spel staat in vendor/timbertopple/ (LEESMIJ.txt) en
// heeft zijn eigen startscherm, spelregels en menu. Het draait in een venster (iframe), zoals Citera: dan zitten de stijlen
// elkaar niet in de weg en is al het geheugen van de 3D-wereld meteen vrij als je stopt.
//
// Wat dit bestand doet: laden (en opnieuw proberen), pauze en geluid van het ☰-menu doorgeven, trillen, en je beste avontuur
// naar het scorebord. Berichten van het spel: klaar, begin { modus }, punten { tel }, feest { wat }, tril { k }. Naar het spel: pauze,
// geluid { aan }, record { n }. De werelden bewaart het spel zelf: fibro_timbertopple_stand (Bouwen) en _voortgang (Omvallen).
import { punten } from './timbertopple.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'
import { spelgeluidAan } from './spelmenu.js?v=2'
import { maakFeest } from './feestje.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'TimberTopple': 'TimberTopple', 'Even laden…': 'Loading…', 'Opnieuw proberen': 'Try again',
  'Ontdekt!': 'Discovered!', 'Draak verslagen!': 'Dragon defeated!', 'Reus verslagen!': 'Giant defeated!',
  'Het spel wil niet laden. Kijk of je internet hebt en probeer het opnieuw.': 'The game will not load. Check your internet and try again.',
})

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud'), titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🪵 ' + T('TimberTopple') // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)
  const taal = window.T && window.T.taal === 'en' ? 'en' : 'nl'
  inhoud.innerHTML = `<style>
    .tt{position:absolute;inset:0;background:#b4d5ea;overflow:hidden}
    .tt iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
  </style><div class="tt"></div>`
  const doos = inhoud.querySelector('.tt'), venster = document.createElement('iframe')
  venster.title = T('TimberTopple'); venster.allow = 'fullscreen; autoplay'
  doos.prepend(venster)
  const feest = maakFeest(doos), laag = maakSpelLaag(doos), luister = new AbortController()
  let klaar = false, uit = false, begonnen = false, beste = 0, doorgegeven = record(), geluid = null, laadTimer = 0, pauze = false
  const zeg = b => { try { venster.contentWindow.postMessage(b, location.origin) } catch (e) { } }
  const zegGeluid = () => { const aan = !!spelgeluidAan(); if (klaar && aan !== geluid) { geluid = aan; zeg({ stekky: 'geluid', aan }) } }
  function geefDoor() { if (beste > doorgegeven) { doorgegeven = beste; if (solo && typeof solo.nieuweScore === 'function') solo.nieuweScore(beste) } }

  window.addEventListener('message', e => {
    if (e.source !== venster.contentWindow || e.origin !== location.origin || !e.data) return
    const b = e.data
    if (b.timber === 'klaar') { klaar = true; clearTimeout(laadTimer); laag.sluit(); geluid = null; zegGeluid(); zeg({ stekky: 'record', n: Math.max(record(), beste) }); if (pauze) zeg({ stekky: 'pauze', aan: true }); try { venster.focus() } catch (x) { } }
    else if (b.timber === 'begin') { if (!begonnen) { begonnen = true; try { window.dispatchEvent(new CustomEvent('fibro-spel-begint')) } catch (x) { } } }
    else if (b.timber === 'punten') { const n = punten(b.tel); if (n > beste) { beste = n; if (n >= doorgegeven + 200) geefDoor(); zeg({ stekky: 'record', n: Math.max(record(), beste) }) } }
    else if (b.timber === 'feest') { const baas = { draak: 'Draak verslagen!', reus: 'Reus verslagen!' }[b.wat]; feest(baas ? { n: 140, tekst: T(baas) } : { n: 30, tekst: T('Ontdekt!') }) }
    else if (b.timber === 'tril') tril(b.k)
  }, { signal: luister.signal })
  window.addEventListener('fibro-spel-pauze', e => { pauze = !!(e.detail && e.detail.aan); zeg({ stekky: 'pauze', aan: pauze }); if (pauze) geefDoor(); else try { venster.focus() } catch (x) { } }, { signal: luister.signal })
  document.addEventListener('visibilitychange', () => { if (document.hidden) geefDoor() }, { signal: luister.signal })
  const klok = setInterval(zegGeluid, 500)

  const kijker = new MutationObserver(() => { if (!doos.isConnected) stop() })
  function stop() { if (uit) return; uit = true; kijker.disconnect(); clearInterval(klok); clearTimeout(laadTimer); geefDoor(); luister.abort() }   // het venster bewaart zelf
  kijker.observe(inhoud, { childList: true })

  function laad() {
    laag.sluit(); klaar = false
    venster.src = new URL('vendor/timbertopple/index.html?v=1', import.meta.url).href + '&taal=' + taal
    clearTimeout(laadTimer)
    laadTimer = setTimeout(() => { if (!uit && !klaar) laag.toon('🪵 ' + T('TimberTopple'), T('Het spel wil niet laden. Kijk of je internet hebt en probeer het opnieuw.'), [[T('Opnieuw proberen'), laad, undefined, 'opnieuw']], { lijst: true, midden: true }) }, 60000)
  }
  laad()
  window.__timbertopple = { klaar: () => klaar, beste: () => beste, venster, stop }
}
