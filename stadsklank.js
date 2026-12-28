// stadsklank.js - de muziek en de geluiden van Stekstad 🏙️ (28 dec 2026, Marcel: "elk tijdperk zijn eigen achtergrondmuziek"
// en "elke stad zijn eigen geluiden").
//
// In gewone woorden: elk tijdperk heeft een eigen muziekje, dat rond en rond speelt en overgaat in het volgende als je stad
// naar een nieuwe tijd gaat. Daaronder hoor je de stad zelf: wat er in beeld is, dat hoor je. Water bij een meer, verkeer op
// drukke wegen, een hamer bij de smid, vogels bij bomen en krekels in de nacht. De kerkklok klinkt in elke stad anders.
//
//   mengKlank(m)       het rekenwerk, zonder geluid: { lus: { water: 0..1, … }, los: { vogel1: keer per minuut, … } }
//     m = { tijd, uur, weer, zoom, inw, stil (het spel staat op pauze), n (vakjes in beeld), tel: { woon, winkel, … }, vlieg }
//   klokToon(naam)     hoe hoog de klok van deze stad klinkt (steeds hetzelfde voor dezelfde naam)
//   maakStadsklank()   de speler: { zet({ muziek, geluid, aan }), tijdperk(t), meting(m), staat(), stop() }
//     muziek, geluid = de twee schakelaars; aan = speelt het spel nu (niet in het menu of op de achtergrond)
// Alles gaat via de gedeelde geluidskaart (geluidmaker.js): geluid uit in het ☰-menu zet dit dus ook stil. De bestanden
// (assets/stekstad/, gemaakt met tests/gen/stekstad_muziek.py en stekstad_geluiden.py) laden pas als ze nodig zijn.
import { audio } from './geluidmaker.js?v=1'

const ROND = 0.25                                          // zie bewaar() in stekstad_klank.py
export const MUZIEK = { o: 60, m: 48 * 6 * 60 / 92 / 3, s: 96 * 60 / 104, n: 96 * 60 / 84 }                          // hoe lang één rondje duurt (s)
export const LUSSEN = { water: 9, verkeer: 12, stemmen: 11, fabriek: 8, stoom: 8, vuur: 7, krekels: 8 }
export const LOS = ['vogel1', 'vogel2', 'meeuw', 'uil', 'koe', 'schaap', 'hoef', 'hamer', 'hout', 'steen', 'klok', 'stoomfluit', 'trein', 'claxon', 'fietsbel', 'vliegtuig', 'bouw']
const LUID = { muziek: 0.34, lus: 0.42, los: 0.2 }
const ZACHTER = { claxon: 0.35, fietsbel: 0.35, krekels: 0.45, klok: 0.7, vogel1: 0.5, vogel2: 0.4, meeuw: 0.5, hamer: 0.6, stoomfluit: 0.5, stemmen: 0.7 }

export function mengKlank(m) {
  const lus = {}, los = {}
  if (!m || !m.tel || !(m.n > 0)) return { lus, los }
  const { tijd: t, uur = 12, weer } = m, tel = k => Math.max(0, Number(m.tel[k]) || 0) / m.n
  const s = (deel, vol) => Math.min(1, deel / vol)         // zoveel van het beeld = op zijn hardst
  const nacht = uur < 6 || uur >= 20, nat = weer === 'regen' || weer === 'onweer' || weer === 'storm', koud = nat || weer === 'sneeuw'
  const druk = m.stil ? 0 : Math.min(1, (m.inw || 0) / 200), avond = nacht ? 0.35 : 1
  const dorp = tel('woon') + tel('winkel'), weg = s(tel('weg'), 0.15) * druk * avond, werk = m.stil ? 0 : s(tel('fabriek'), 0.08)
  lus.water = 0.8 * s(tel('water'), 0.35)
  if (nacht && !koud) lus.krekels = 0.6 * s(tel('groen') + tel('boom'), 0.5)
  if (!m.stil) lus.stemmen = (t === 'n' ? 0.45 : 0.6) * s(dorp, 0.25) * Math.min(1, (m.inw || 0) / 60) * (nacht ? 0.2 : 1)
  if (t === 'n') { lus.verkeer = 0.9 * weg; lus.fabriek = 0.55 * werk }
  if (t === 's') lus.stoom = 0.7 * werk
  if (t === 'o') lus.vuur = 0.7 * s(dorp, 0.06); else if (t === 'm' && nacht) lus.vuur = 0.35 * s(dorp, 0.1)

  if (!nacht && !koud) { const v = 1 + 7 * s(tel('boom') + tel('park'), 0.12); los.vogel1 = v * 0.6; los.vogel2 = v * 0.4; los.meeuw = 4 * s(Math.max(0, tel('water') - 0.05), 0.35) }
  if (nacht && !nat) los.uil = 1.6 * s(tel('boom'), 0.06)
  if (!nacht) { los.koe = 2 * s(tel('boer'), 0.01); los.schaap = 2 * s(tel('boer'), 0.01) }
  if (!m.stil) {
    if (t === 'm' || t === 's') { los.hoef = 7 * weg; los.hamer = 4 * werk * avond }
    if (t === 'o') { los.steen = 5 * s(dorp + tel('fabriek'), 0.08) * avond; los.hout = 3 * s(dorp, 0.08) * avond }
    if (t === 'm') los.hout = 2 * s(dorp, 0.1) * avond
    if (t !== 'o') los.klok = (t === 'n' ? 0.5 : 1.2) * s(tel('dienst'), 0.01) * (nacht ? 0.3 : 1)
    if (t === 's') los.stoomfluit = 1.2 * Math.max(werk, s(tel('spoor'), 0.03)) * avond
    if (t === 's' || t === 'n') los.trein = 4 * s(tel('spoor'), 0.03) * avond
    if (t === 'n') { los.claxon = 2 * weg; los.fietsbel = nacht ? 0 : 2 * s(dorp, 0.2) * druk; if (m.vlieg && weer !== 'mist') los.vliegtuig = 1.5 }
    if (tel('bouw') > 0) los[t === 'n' || t === 's' ? 'bouw' : 'hout'] = 4 * avond
  }
  // van ver af klinkt alles zachter; één minimum, zodat je de stad altijd nog een beetje hoort
  const dichtbij = 0.45 + 0.55 * Math.max(0, Math.min(1, ((m.zoom || 1) - 0.3) / 0.9))
  for (const k in lus) { lus[k] *= dichtbij; if (!(lus[k] > 0.01)) delete lus[k] }
  for (const k in los) if (!(los[k] > 0.05)) delete los[k]
  return { lus, los, dichtbij }
}

export function klokToon(naam) {
  let h = 7; for (const c of String(naam || '')) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13
  return [0.75, 0.84, 0.89, 1, 1.12, 1.19, 1.33][(h >>> 0) % 7]
}

export function maakStadsklank() {
  let schakel = { muziek: true, geluid: true, aan: false }, tijd = null, m = null, uit = false, gespeeld = 0
  const kast = new Map(), lussen = new Map()               // geladen bestanden, en de lussen die nu spelen
  let muziek = null, laatstLos = 0
  const adres = naam => new URL('./assets/stekstad/' + naam + '.mp3?v=1', import.meta.url).href
  // een bestand één keer halen en uitpakken; lukt dat niet, dan over een halve minuut opnieuw
  function haal(naam, a) {
    const k = kast.get(naam); if (k) return k.buf || null
    const vak = { buf: null }; kast.set(naam, vak)
    fetch(adres(naam)).then(r => { if (!r.ok) throw new Error(naam + ' ' + r.status); return r.arrayBuffer() })
      .then(b => new Promise((ok, nee) => { const p = a.decodeAudioData(b, ok, nee); if (p && p.then) p.then(ok, nee) }))
      .then(buf => { vak.buf = buf; if (!uit) tik() }).catch(() => setTimeout(() => kast.delete(naam), 30000))
    return null
  }
  function lus(a, buf, lang) {
    const bron = a.createBufferSource(), g = a.createGain()
    bron.buffer = buf; bron.loop = true; bron.loopStart = ROND; bron.loopEnd = Math.min(buf.duration, ROND + lang)
    g.gain.value = 0; bron.connect(g); g.connect(a.destination)
    return { bron, g, luid: 0 }
  }
  const naar = (a, x, luid, traag) => { if (x.luid === luid) return; x.luid = luid; x.g.gain.cancelScheduledValues(a.currentTime); x.g.gain.setTargetAtTime(luid, a.currentTime, traag) }
  const weg = (a, x, traag = 0.5) => { naar(a, x, 0, traag); try { x.bron.stop(a.currentTime + traag * 6) } catch (e) { } setTimeout(() => { try { x.g.disconnect() } catch (e) { } }, traag * 7000) }

  function speelMuziek(a) {
    const wil = schakel.aan && schakel.muziek ? tijd : null
    if (muziek && muziek.tijd !== wil) { weg(a, muziek, wil ? 1.2 : 0.4); muziek = null }
    if (!wil || muziek) return
    for (const t of Object.keys(MUZIEK)) if (t !== wil && kast.get('muziek_' + t)?.buf) kast.delete('muziek_' + t)      // één muziekje tegelijk in het geheugen
    const buf = haal('muziek_' + wil, a); if (!buf) return
    muziek = lus(a, buf, MUZIEK[wil]); muziek.tijd = wil; muziek.bron.start(0, ROND); naar(a, muziek, LUID.muziek, 1.2)
  }
  function speelStad(a) {
    const k = schakel.aan && schakel.geluid ? mengKlank(m) : { lus: {}, los: {} }
    for (const [naam, x] of lussen) if (!k.lus[naam]) { weg(a, x); lussen.delete(naam) }
    for (const [naam, hard] of Object.entries(k.lus)) {
      let x = lussen.get(naam)
      if (!x) { const buf = haal(naam, a); if (!buf) continue; x = lus(a, buf, LUSSEN[naam]); x.bron.start(0, ROND + Math.random() * LUSSEN[naam] * 0.9); lussen.set(naam, x) }
      naar(a, x, Math.round(hard * LUID.lus * (ZACHTER[naam] || 1) * 200) / 200, 0.7)
    }
    // losse geluidjes: af en toe, nooit te veel door elkaar
    const nu = a.currentTime; if (nu - laatstLos < 0.9) return
    for (const [naam, keer] of Object.entries(k.los).sort(() => Math.random() - 0.5)) {
      if (Math.random() > keer / 60 * TEL / 1000) continue
      const buf = haal(naam, a); if (!buf) continue
      speelLos(a, naam, buf, k.dichtbij); laatstLos = nu; return
    }
  }
  function speelLos(a, naam, buf, dichtbij = 1) {
    const bron = a.createBufferSource(), g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null
    bron.buffer = buf; bron.playbackRate.value = naam === 'klok' ? klokToon(m && m.naam) : 0.92 + Math.random() * 0.16
    g.gain.value = LUID.los * dichtbij * (ZACHTER[naam] || 1) * (0.55 + Math.random() * 0.45)
    bron.connect(g); if (p) { p.pan.value = Math.random() * 1.4 - 0.7; g.connect(p); p.connect(a.destination) } else g.connect(a.destination)
    losse.add({ g, bron }); bron.onended = () => { for (const x of losse) if (x.bron === bron) losse.delete(x); try { (p || g).disconnect() } catch (e) { } }
    bron.start(); gespeeld++
  }
  const losse = new Set(), TEL = 500
  function tik() {
    if (uit || (!schakel.aan && !muziek && !lussen.size)) return
    const a = audio(); if (!a || a.state !== 'running') return                                                       // nog niet getikt: straks opnieuw
    try { speelMuziek(a); speelStad(a); if (!(schakel.aan && schakel.geluid)) for (const x of losse) x.g.gain.setTargetAtTime(0, a.currentTime, 0.1) } catch (e) { }
  }
  const klok = setInterval(tik, TEL)
  return {
    zet(s) { schakel = { ...schakel, ...s }; tik() },
    tijdperk(t) { if (MUZIEK[t] && t !== tijd) { tijd = t; tik() } },
    meting(x) { m = x },
    staat: () => ({ ...schakel, tijd, muziek: muziek ? muziek.tijd : null, lussen: [...lussen.keys()].sort(), gespeeld, meting: m }),
    stop() { if (uit) return; uit = true; clearInterval(klok); const a = audio(); if (a) { if (muziek) weg(a, muziek, 0.3); for (const x of lussen.values()) weg(a, x, 0.2); for (const x of losse) try { x.bron.stop() } catch (e) { } } muziek = null; lussen.clear(); kast.clear() },
  }
}
