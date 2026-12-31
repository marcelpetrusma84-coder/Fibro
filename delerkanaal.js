// delerkanaal.js (31 dec 2026, dusty van Tweakers) - een kaartspel met z'n tweeën waarbij niemand de kaarten van de ander krijgt.
//
// In gewone woorden: Pesten, Toepen en Black Jack stuurden na elke zet de hele stand naar de ander, dus ook de stapel en de
// kaarten in je hand. Dit stukje zit nu tussen het spel en de lijn. Speler 1 is de DELER: zijn telefoon heeft de echte stand.
// De ander (de GAST) krijgt een stand met dichte kaarten ('?') en daarbij zijn eigen kaarten. Doet de gast iets, dan stuurt
// hij alleen wat hij wil doen ('actie'); de deler kijkt of het mag, voert het uit en stuurt de nieuwe stand terug.
//  - Bij de deler merkt het spel er niets van: een actie van de gast komt binnen als een gewone 'zet' met de hele stand.
//  - De gast kan een kaart meteen neerleggen (dat kan hij zelf uitrekenen): stuur dan 'zet' met de stap erbij. Komt er iets van
//    de stapel, dan wacht hij op de deler: vraag(stap).
//  - Raakt er iets kwijt, dan vraagt de gast het elke 2 seconden nog eens. Dezelfde actie telt maar één keer (nr).
//  - De deler kent dus wel alle kaarten: iemand moet delen.
//  - Sluit de deler het spel, dan is zijn stand weg (de gast heeft alleen de dichte). Met bewaar en haalOp bewaart hij hem op
//    zijn eigen toestel, en gaat het potje verder als hij het spel weer opent. Is hij toch weg, dan krijgt de gast onKwijt(): begin dan
//    ook in beurtnet.js opnieuw (net.zet(0, 0)), anders kan een nieuw potje te oud lijken als de klok van de deler achterloopt.
// Tegen de computer gebruik je dit niet (dan is er geen ander).
//
//   const lijn = maakDelerKanaal(spelKanaal, { ik, regels, onNieuw, onOudeVersie, bewaar, haalOp, onKwijt })
//   regels = { geheim (geheimeHanden, kaarten-motor.js), doeStap(s, speler, stap), geldigeStand(s, speler), aanZet(s) -> 1, 2 of 0,
//              klaar(s) -> is het potje voorbij? }
//   bewaar({ staat, nr, spelId })   deler (mag weg): na elke zet; haalOp(spelId) geeft die stand terug, of null
//   lijn.on / lijn.send    zoals het spelkanaal (events 'zet', 'stand', 'opnieuw', 'vraag-stand'; de rest gaat er gewoon doorheen)
//   lijn.gast              true = ik ben speler 2
//   lijn.vraag(stap)       gast: Promise met { staat, nr, spelId } van de deler, of null (er is een nieuw potje begonnen)
//   lijn.vraagNieuw()      gast: "nog een keer"; de deler krijgt onNieuw() en deelt
//   lijn.stil(staat)       deler: er is iets veranderd waar de gast niets van mag merken (in de mist): onthouden, niet sturen
//   lijn.stop()            opruimen als het spel dichtgaat
//   lijn.mis(n)            voor een browsertest: de volgende n zetten "raken zoek"; lijn.gemist = hoeveel er zoek raakten
//   Een binnengekomen stand met dwing: true moet het spel altijd overnemen (de deler vond een zet niet goed).
//
//   maakBewaarplek('fibro_<spel>_vriend')   { bewaar, haalOp } voor hierboven: de laatste 3 potjes op dit toestel
import { maakPotje } from './potje.js?v=1'

const VERSIE = 3, NOG_EENS_MS = 2000
const gelijk = (a, b) => a === b || (Boolean(a) && Boolean(b) && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)
  && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => Object.hasOwn(b, k) && gelijk(a[k], b[k])))

export function maakBewaarplek(sleutel, hoeveel = 3) {
  const kast = maakPotje(sleutel, { geldig: l => Array.isArray(l) && l.every(p => p && p.staat && Number.isFinite(p.nr) && Number.isFinite(p.spelId)) })
  return {
    bewaar: ({ staat, nr, spelId }) => kast.bewaar([{ staat, nr, spelId }, ...(kast.lees() || []).filter(p => p.spelId !== spelId)].slice(0, hoeveel)),
    haalOp: spelId => (kast.lees() || []).find(p => p.spelId === spelId) || null,
  }
}

export function maakDelerKanaal(kanaal, { ik, regels, onNieuw = () => {}, onOudeVersie = () => {}, bewaar = null, haalOp = null, onKwijt = () => {} }) {
  const gast = ik !== 1, hij = gast ? 1 : 2, luisteraars = {}
  let stand = null                 // de laatste stand: { staat, nr, spelId } (deler: de echte; gast: met zijn eigen kaarten)
  let rij = []                     // gast: [{ stap, nr, spelId, ok?, gok? }] acties waar nog geen antwoord op is, op volgorde
  let nieuw = null                 // gast: het spelId waarna hij een nieuw potje vroeg
  let oudGezegd = false, zoek = 0, gemist = 0
  const stuur = (event, payload) => { try { return kanaal.send({ type: 'broadcast', event, payload }) } catch (e) {} }
  const geef = (event, payload) => { for (const fn of luisteraars[event] || []) { try { fn({ type: 'broadcast', event, payload }) } catch (e) { console.error('[deler]', e) } } }
  const oud = () => { if (!oudGezegd) { oudGezegd = true; try { onOudeVersie() } catch (e) {} } }

  // ── De deler ──
  const onthoud = s => { stand = s; if (bewaar) { try { bewaar(s) } catch (e) {} } }
  // Ik heb het spel opnieuw geopend, en de ander zit nog in een potje: dat haal ik terug
  function terug(p) {
    if (stand || !haalOp || !(p?.spelId > 0)) return
    let b = null; try { b = haalOp(p.spelId) } catch (e) {}
    if (!b || p.nr > b.nr) return void stuur('kwijt', { spelId: p.spelId })
    stand = b
    if (p.nr !== b.nr) stuur('stand', dicht(b))
    geef('stand', { ...b })
  }
  const dicht = (p, extra) => ({ ...p, ...extra, staat: regels.geheim.verberg(p.staat), eigen: regels.geheim.eigen(p.staat, hij) })
  function actie(p) {
    terug(p)
    if (!p || !stand || p.spelId !== stand.spelId) return
    let n = null
    if (p.nr === stand.nr && regels.aanZet(stand.staat) === hij) { try { n = regels.doeStap(stand.staat, hij, p.stap) } catch (e) {} }
    if (!n) return stuur('stand', dicht(stand, { weiger: p.nr === stand.nr }))   // mag niet, of deze had ik al: zo staat het
    onthoud({ staat: n, nr: stand.nr + 1, spelId: stand.spelId })
    stuur('zet', dicht(stand))
    geef('zet', { ...stand })
  }

  // ── De gast ──
  function vanDeler(event, p) {
    if (!p) return
    if (p.eigen === undefined) return oud()                                       // een oude versie stuurt alle kaarten: die kan niet delen
    const staat = regels.geheim.met(p.staat, ik, p.eigen), id = p.spelId, n = p.nr
    if (!Number.isSafeInteger(id) || !Number.isSafeInteger(n) || !regels.geldigeStand(staat, ik)) return
    const nu = { staat, nr: n, spelId: id }, nieuwPotje = !stand || id > stand.spelId
    if (!nieuwPotje && id < stand.spelId) return
    if (nieuwPotje) { stand = nu; nieuw = null; leeg(); return geef(event === 'opnieuw' ? event : 'stand', nu) }
    if (rij.length) {
      while (rij.length && rij[0].nr < n - 1) rij.shift().ok?.(null)             // die zijn al gedaan (het antwoord raakte kwijt)
      const o = rij[0]
      if (o && n === o.nr + 1) {                                                 // mijn zet is gedaan
        rij.shift()
        if (o.ok) { stand = nu; return o.ok(nu) }
        if (gelijk(staat, o.gok)) { if (!rij.length) stand = nu; return }        // precies wat ik zelf al had uitgerekend
        leeg(); stand = nu
        return geef('zet', { ...nu, dwing: true })
      }
      if (o && n <= o.nr) {
        if (p.weiger && n === o.nr) { leeg(); stand = nu; geef('zet', { ...nu, dwing: true }) }
        return
      }
    }
    if (n <= stand.nr) return
    stand = nu; geef(event, nu)
  }
  function leeg() { const l = rij; rij = []; for (const o of l) o.ok?.(null) }
  const vraagActie = o => stuur('actie', { stap: o.stap, nr: o.nr, spelId: o.spelId })
  const timer = gast ? setInterval(() => { if (rij.length) vraagActie(rij[0]); if (nieuw !== null) stuur('nieuw', { spelId: nieuw }) }, NOG_EENS_MS) : null

  const eigenEvents = ['zet', 'stand', 'opnieuw'], mist = () => zoek > 0 && (zoek--, gemist++, true)
  for (const e of eigenEvents) kanaal.on('broadcast', { event: e }, msg => { if (gast && !(e === 'zet' && mist())) vanDeler(e, msg.payload) })   // de deler neemt geen stand van een ander aan
  kanaal.on('broadcast', { event: 'actie' }, msg => { if (!gast && !mist()) actie(msg.payload) })
  if (gast) kanaal.on('broadcast', { event: 'kwijt' }, msg => { if (stand && msg.payload?.spelId === stand.spelId) { leeg(); stand = null; try { onKwijt() } catch (e) {} } })
  kanaal.on('broadcast', { event: 'nieuw' }, msg => { if (!gast && stand && msg.payload?.spelId === stand.spelId && regels.klaar(stand.staat)) onNieuw() })
  kanaal.on('broadcast', { event: 'vraag-stand' }, msg => {
    // de deler opende het spel opnieuw en weet niets meer: zeg in welk potje ik zit
    if (gast) return void (stand && !(msg.payload?.spelId > 0) && stuur('vraag-stand', { spelId: stand.spelId, nr: stand.nr, v: VERSIE }))
    terug(msg.payload)
    if (stand && !(msg.payload?.v >= VERSIE)) oud()
    geef('vraag-stand', msg.payload)
  })

  return {
    gast,
    on(soort, filter, fn) {
      const e = filter?.event
      if (eigenEvents.includes(e) || e === 'vraag-stand') (luisteraars[e] ||= []).push(fn)
      else kanaal.on(soort, filter, fn)
      return this
    },
    send(m) {
      const p = m.payload
      if (m.event === 'vraag-stand') return stuur(m.event, { ...p, v: VERSIE })
      if (!eigenEvents.includes(m.event)) return kanaal.send(m)
      const { stap, ...rest } = p
      if (!gast) {
        // het scherm loopt soms achter (het laat nog een zet van de ander zien): dan geldt wat ik hier al heb
        if (stand && m.event === 'stand' && p.spelId === stand.spelId && p.nr < stand.nr) return stuur('stand', dicht(stand))
        onthoud({ staat: p.staat, nr: p.nr, spelId: p.spelId }); return stuur(m.event, dicht(rest))
      }
      if (m.event !== 'zet' || !stap || !stand) return undefined                  // een gast stuurt nooit een stand
      const o = { stap, nr: stand.nr, spelId: stand.spelId, gok: p.staat }
      rij.push(o)
      stand = { staat: p.staat, nr: p.nr, spelId: p.spelId }
      return vraagActie(o)
    },
    vraag(stap) {
      if (!gast || !stand || rij.some(o => o.ok)) return Promise.resolve(null)
      return new Promise(ok => { const o = { stap, nr: stand.nr, spelId: stand.spelId, ok }; rij.push(o); vraagActie(o) })
    },
    vraagNieuw() { if (gast && stand && nieuw === null) { nieuw = stand.spelId; stuur('nieuw', { spelId: nieuw }) } },
    stil(staat) { if (!gast && stand) onthoud({ ...stand, staat }) },
    mis(n) { zoek = n }, get gemist() { return gemist },
    stop() { clearInterval(timer); nieuw = null; leeg() },
  }
}
