// lusmuziek.js (30 dec 2026, Marcel) - achtergrondmuziek die precies rond loopt, voor elk spel. Begonnen voor Edelmijn ⛏️.
//
//   const m = maakLusMuziek({ map: './assets/edelmijn/', stukken: { boven: 57.6, goud: 9.6 }, luid: 0.2 })
//   m.speel('boven')          dit stuk, of null = stil. Speelt er al iets anders, dan gaat het rustig over
//   m.laag('goud')            een extra laag eroverheen in dezelfde maat (trommels bij de goudkoorts), of null = weg
//   m.hard(0.8)               alles zachter of harder (0 tot 1), bijvoorbeeld in een menu
//   m.demp(600)               even zachter, bij een harde klap (ms)
//   m.zet(false) / m.zet(true)  de knop Muziek uit / aan
//   m.staat()                 { aan, speelt, laag, klaar } (voor tests)
//   m.stop()                  weg ermee
//
// stukken = hoe lang één rondje duurt in seconden. De bestanden (mp3) hebben 0,25 s extra aan het begin en het eind, zodat je
// de naad niet hoort: maak ze met bewaar(…, rond=0.25) uit tests/gen/stekstad_klank.py. Ze laden pas als ze nodig zijn.
// Muziek stopt vanzelf bij pauze (☰) en als de pagina niet in beeld is. Geluid uit in het ☰-menu zet hem ook stil.
//
// Voor een heel spel in één keer, met de knop 🎵 in het ☰-menu erbij (onthouden per spel) en opruimen als het spel dichtgaat:
//   const muziek = maakSpelMuziek({ spel: 'tanks', doos, stukken: { mars: 48, vijand: 8 },
//     kies: () => ({ stuk: 'mars', laag: vijandAanZet ? 'vijand' : null, hard: laagOpen() ? 0.6 : 1 }) })
//   kies wordt een paar keer per seconde gevraagd; zonder kies stuur je zelf met speel() en laag(). De mp3's staan in assets/<spel>/.
//   MUZIEKREGEL is de zin voor bij de spelregels.
import { audio, ontgrendel } from './geluidmaker.js?v=1'

export const MUZIEKREGEL = 'Je zet de muziek aan of uit met 🎵 in het ☰-menu.'
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, {
  'Muziek uitzetten': 'Turn music off', 'Muziek aanzetten': 'Turn music on',
  [MUZIEKREGEL]: 'Turn the music on or off with 🎵 in the ☰ menu.',
})
const T = s => (window.T ? window.T(s) : s)

const ROND = 0.25

export function maakLusMuziek({ map, stukken, luid = 0.2, laagLuid = 0.2 }) {
  const kast = new Map()                                   // naam -> { buf }
  let wil = null, wilLaag = null, aan = true, uit = false, pauze = false, hoeHard = 1, nu = null, extra = null, meester = null, dempTot = 0
  const mag = () => aan && !uit && !pauze && !(typeof document !== 'undefined' && document.hidden)
  function haal(naam, a) {
    const k = kast.get(naam); if (k) return k.buf
    const vak = { buf: null }; kast.set(naam, vak)
    fetch(new URL(map + naam + '.mp3?v=1', import.meta.url).href).then(r => { if (!r.ok) throw new Error(naam + ' ' + r.status); return r.arrayBuffer() })
      .then(b => new Promise((ok, nee) => { const p = a.decodeAudioData(b, ok, nee); if (p && p.then) p.then(ok, nee) }))
      .then(buf => { vak.buf = buf; tik() }).catch(() => setTimeout(() => kast.delete(naam), 30000))
    return null
  }
  function begin(a, naam, buf, sterkte, om, vanaf, traag) {
    const bron = a.createBufferSource(), g = a.createGain()
    bron.buffer = buf; bron.loop = true; bron.loopStart = ROND; bron.loopEnd = Math.min(buf.duration, ROND + stukken[naam])
    g.gain.value = 0; bron.connect(g); g.connect(meester); bron.start(om, ROND + vanaf); g.gain.setTargetAtTime(sterkte, om, traag)
    return { naam, bron, g, om: om - vanaf }
  }
  function weg(a, x, traag) {
    x.g.gain.cancelScheduledValues(a.currentTime); x.g.gain.setTargetAtTime(0, a.currentTime, traag)
    try { x.bron.stop(a.currentTime + traag * 6) } catch (e) { }
    x.bron.onended = () => { try { x.g.disconnect() } catch (e) { } }
  }
  function tik() {
    if (uit) return
    const doel = mag() ? wil : null, doelLaag = doel ? wilLaag : null
    if (!doel && !nu && !extra) return
    const a = audio(); if (!a || a.state !== 'running') return   // nog niet getikt: straks opnieuw
    try {
      if (!meester) { meester = a.createGain(); meester.gain.value = hoeHard; meester.connect(a.destination) }
      if (extra && extra.naam !== doelLaag) { weg(a, extra, 0.25); extra = null }
      if (nu && nu.naam !== doel) { weg(a, nu, doel ? 0.8 : 0.2); nu = null }
      if (doel && !nu) { const buf = haal(doel, a); if (buf) { for (const n of kast.keys()) if (n !== doel && n !== wilLaag && kast.get(n).buf && stukken[n] > 20) kast.delete(n); nu = begin(a, doel, buf, luid, a.currentTime + 0.05, 0, 0.6) } }
      if (doelLaag && !extra && nu) {
        const buf = haal(doelLaag, a)
        if (buf) { const om = a.currentTime + 0.05; extra = begin(a, doelLaag, buf, laagLuid, om, (((om - nu.om) % stukken[doelLaag]) + stukken[doelLaag]) % stukken[doelLaag], 0.05) }   // gelijk met de muziek
      }
    } catch (e) { }
  }
  const opPauze = e => { pauze = !!(e.detail && e.detail.aan); tik() }
  window.addEventListener('fibro-spel-pauze', opPauze); document.addEventListener('visibilitychange', tik)
  const klok = setInterval(tik, 400)
  const zetHard = (x, traag) => { const a = audio(); if (meester && a) { meester.gain.cancelScheduledValues(a.currentTime); meester.gain.setTargetAtTime(x, a.currentTime, traag) } }
  return {
    speel(naam) { wil = stukken[naam] ? naam : null; tik() },
    laag(naam) { wilLaag = stukken[naam] ? naam : null; if (wilLaag && mag()) { const a = audio(); if (a) haal(wilLaag, a) } tik() },
    hard(x) { if (x === hoeHard) return; hoeHard = x; zetHard(x, 0.4) },
    demp(ms = 600) {
      const a = audio(); if (!meester || !a || !nu) return
      const t = a.currentTime, tot = t + ms / 1000; if (tot < dempTot) return; dempTot = tot
      meester.gain.cancelScheduledValues(t); meester.gain.setTargetAtTime(hoeHard * 0.3, t, 0.03); meester.gain.setTargetAtTime(hoeHard, tot, 0.35)
    },
    zet(x) { aan = !!x; tik() },
    staat: () => ({ aan, speelt: nu ? nu.naam : null, laag: extra ? extra.naam : null, klaar: [...kast].filter(([, v]) => v.buf).map(([n]) => n) }),
    stop() {
      if (uit) return; uit = true; clearInterval(klok); window.removeEventListener('fibro-spel-pauze', opPauze); document.removeEventListener('visibilitychange', tik)
      const a = audio(); if (a) for (const x of [nu, extra]) if (x) try { weg(a, x, 0.15) } catch (e) { }
      nu = extra = null; kast.clear()
      const g = meester; meester = null; if (g) setTimeout(() => { try { g.disconnect() } catch (e) { } }, 1500)
    },
  }
}

export function maakSpelMuziek({ spel, doos, stukken, kies = null, luid = 0.22, laagLuid = 0.2 }) {
  const muziek = maakLusMuziek({ map: './assets/' + spel + '/', stukken, luid, laagLuid }), sleutel = 'fibro_' + spel + '_muziek'
  let aan = true
  try { aan = (localStorage.getItem(sleutel) || (localStorage.getItem('fibro_titelmuziek') === 'uit' ? 'uit' : 'aan')) !== 'uit' } catch (e) { }
  muziek.zet(aan)
  const vraag = () => { if (!kies) return; try { const k = kies() || {}; muziek.hard(k.hard ?? 1); muziek.speel(k.stuk || null); muziek.laag(k.laag || null) } catch (e) { } }
  const knop = { icoon: '🎵', tekst: () => T(aan ? 'Muziek uitzetten' : 'Muziek aanzetten'), doe() {
    aan = !aan; ontgrendel(); muziek.zet(aan)
    try { localStorage.setItem(sleutel, aan ? 'aan' : 'uit') } catch (e) { }
  } }
  window.fibroSpelItem = knop
  const klok = kies ? setInterval(vraag, 250) : 0
  // het spel dicht: meteen stil, en de knop weg uit het menu
  const kijker = new MutationObserver(() => {
    if (doos.isConnected) return
    kijker.disconnect(); clearInterval(klok); muziek.stop(); if (window.fibroSpelItem === knop) delete window.fibroSpelItem
  })
  kijker.observe(document.body, { childList: true, subtree: true })
  return muziek
}
