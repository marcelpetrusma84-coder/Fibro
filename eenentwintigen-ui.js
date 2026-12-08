// eenentwintigen-ui.js - Eenentwintigen, het derde kaartspel op de BLAUWDRUK voor kaartspellen (v1, 11 nov 2026).
//
// In gewone woorden: de regels staan in eenentwintigen.js, de tafel in kaartspel-hulp.js. Tik of veeg op de stapel
// voor een kaart, tik op "Ik blijf" als je genoeg hebt. Aan het eind draait de ander zijn kaarten om (ze vliegen
// open op tafel). Over het spelkanaal precies zoals Pesten: 'zet', 'vraag-stand'/'stand', 'opnieuw', 'kaartreactie'.
// 27 nov 2026 (Marcel): tegen de computer zet je tokens in (casino.js). spel.html zet window.fibroCasino klaar;
// in de chat (tegen een vriend) bestaat het niet en speel je zonder inzet.
import * as P from './eenentwintigen.js?v=1'
import { maakKaartTafel, REACTIES } from './kaartspel-hulp.js?v=33'
import { meldGeslagen } from './beurtspel-hulp.js?v=1'
import { verschil, uitbetaling } from './casino.js?v=7'
import { maakGilded, gildedOpties } from './gilded-tafel.js?v=2'
import { kiesSalonSpelers, salonPlaatje } from './salonspelers.js?v=1'   // 1 dec 2026 (Marcel): de Gilded Age-tafel, zoals Poker
import { benIkVolwassen } from './leeftijd.js?v=1'
import { maakBlackjackLounge } from './blackjack-lounge.js?v=1'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
const BEURT_SECONDEN = 30
const UITSLAG_PAUZE = 850
const BLIJF_INDRUKTIJD = 280
const wacht = ms => new Promise(k => setTimeout(k, ms))
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

function scoreCijfer(totaal) {
  const cijfer = document.createElement(totaal >= P.DOEL ? 'strong' : 'span')
  cijfer.className = 'bj-score'
  cijfer.textContent = totaal
  if (totaal > P.DOEL) cijfer.classList.add('bj-score-bust')
  if (totaal === P.DOEL) {
    cijfer.classList.add('bj-score-perfect')
    const icoon = document.createElement('span')
    icoon.setAttribute('aria-hidden', 'true')
    icoon.textContent = '✦'
    cijfer.append(icoon)
  }
  return cijfer
}

export function start({ spelKanaal, benIkSpeler1, vriendNaam }) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '♠️ ' + T('Gilded Age Black Jack')   // 1 dec 2026 (Marcel): de nieuwe naam
  const ik = benIkSpeler1 ? 1 : 2, hij = ik === 1 ? 2 : 1
  const solo = Boolean(spelKanaal && spelKanaal.isSolo)
  // 1 dec 2026 (Marcel): tegen de computer is de dealer een Salonspeler (salonspelers.js), met portret en naam
  const dealer = solo ? kiesSalonSpelers(1)[0] : null
  const naam = solo ? dealer.volledig : (vriendNaam || T('vriend'))
  const naamHtml = esc(naam)   // in de pilletjes (html): de naam van je vriend veilig

  let staat = null, spelId = -1, nr = 0
  let bezig = 0
  let rij = Promise.resolve()
  const score = { [ik]: 0, [hij]: 0 }
  let nettoTokens = 0
  let zonderInzetOnthouden = false
  const geteld = new Set()
  const casino = solo && window.fibroCasino && window.fibroCasino.spel === 'eenentwintigen' ? window.fibroCasino : null
  const lounge = casino?.blackjackLounge && benIkVolwassen() === true ? maakBlackjackLounge(T) : null
  const niveau = spelKanaal?.niveau || 'normaal'
  let uitdaging = null, loungeRonde = null
  let pot = { inzet: 0 }       // de inzet van dit potje: { inzet, runId, saldo } (saldo = na het inzetten)
  let kiest = false            // het inzetscherm staat open
  let klokVoor = ''

  const stuur = (event, payload) => { try { spelKanaal.send({ type: 'broadcast', event, payload }) } catch (e) {} }
  const nieuwer = (id, n) => id > spelId || (id === spelId && n > nr)
  const inRij = fn => { rij = rij.then(async () => { bezig++; try { await fn() } finally { bezig-- } }).catch(e => console.error('[eenentwintigen]', e)); return rij }

  const tafel = maakKaartTafel(inhoud, {
    solo, naamAnder: naam, plaatjeAnder: dealer ? salonPlaatje(dealer.id) : '',
    magSpelen: () => false,                          // je speelt geen kaarten uit je hand
    onSpeel() {},
    onPak: pakKaart,
    onHandActie: kant => {
      if (kant === 'links') pakKaart({ manier: 'tik' })
      else {
        const knop = tafel.element.querySelector('.kt-knop[data-naam="blijf"]')
        if (knop && !knop.disabled) blijf(knop)
      }
    },
    onReactie: emoji => { if (!solo) stuur('kaartreactie', { emoji }) },
    vulInstellingen: lounge?.vulInstellingen,
    ...gildedOpties('blackjack'),   // de achtergrond kiezen in 🎴: Gilded Age (standaard), groen casino of hout
  })
  maakGilded(tafel)

  // ── Wat de tafel laat zien ──
  function statusTekst(s) {
    if (!s) return T('De kaarten worden geschud...')
    if (s.klaar) return ''
    const mijn = P.totaal(s.handen[ik])
    if (s.aanZet === ik && !s.gestopt[ik]) return T('Je hebt {n}. Tik op de stapel voor een kaart, of op Ik blijf', { n: mijn })
    if (s.gestopt[ik]) return T('Jij blijft op {n}. Nu is {naam}...', { n: mijn, naam })
    return solo ? T('{naam} is aan de beurt...', { naam }) : T('Wachten op {naam}...', { naam })   // 1 dec 2026: de dealer bij naam
  }
  function beeld(s, extra = {}) {
    return { hand: s.handen[ik], anderAantal: s.handen[hij].length, stapelAantal: s.stapel.length, afleg: s.klaar ? s.handen[hij] : [],
      mijnBeurt: P.magPakken(s, ik), speelbaar: [], status: statusTekst(s), ...extra }
  }
  function teken() {
    if (!staat) { tafel.status(statusTekst(null)); return }
    tafel.toon(beeld(staat))
    tafel.knoppen(P.magBlijven(staat, ik) ? [{ naam: 'blijf', tekst: T('✋ Ik blijf'), nadruk: true, opKlik: blijf }] : [])
    tekenInfo(staat)
    const klok = staat.klaar ? '' : spelId + ':' + staat.aanZet
    if (klok !== klokVoor) { klokVoor = klok; tafel.beurtKlok(staat.klaar ? null : (staat.aanZet === ik ? 'ik' : 'ander'), BEURT_SECONDEN) }
  }
  // De pilletjes boven de stapel: jouw totaal (meteen bij het pakken bijgewerkt, niet pas na de animatie)
  function tekenInfo(staat) {
    const pil = (t, k) => '<span class="gd-pil"' + (k ? ' style="color:' + k + '"' : '') + '>' + t + '</span>'   // 1 dec 2026: gouden pilletjes (gilded-tafel.js)
    const mijn = P.totaal(staat.handen[ik])
    let info = pil(T('Jij: {n}', { n: scoreCijfer(mijn).outerHTML }))
    if (staat.gestopt[hij] && !staat.klaar) info += pil(T('{naam} blijft', { naam: naamHtml }))
    if (staat.klaar) info += pil(naamHtml + ': ' + scoreCijfer(P.totaal(staat.handen[hij])).outerHTML)
    if (pot.inzet) info += pil('🪙 ' + pot.inzet, '#fde68a')
    if (staat.lounge) info += pil(T('Lounge: {n}/{doel}', { n: staat.lounge.gewonnen, doel: uitdaging.doel }), '#f9b985')
    tafel.info(info)
  }

  // Einde: de ander draait zijn kaarten om, dan de uitslag
  async function omdraaien(s) {
    tafel.toon(beeld(s, { anderAantal: 0, mijnBeurt: false, status: '' }))
    await tafel.anderSpeeltAnimatie(s.handen[hij], { leesbaar: solo })
    await wacht(solo ? UITSLAG_PAUZE : 400)
    if (s.lounge && s.winnaar === ik) await lounge.toonVoorwerp(tafel.element, s.lounge.gewonnen - 1)
  }
  function controleerEinde() {
    if (!staat || !staat.klaar) return
    const gewonnen = staat.winnaar === ik
    if (!geteld.has(spelId)) {
      geteld.add(spelId); if (staat.winnaar) score[staat.winnaar]++; if (staat.winnaar === hij) meldGeslagen('ik', 1, { geluid: false })
      nettoTokens += staat.lounge?.bonus || 0
      // De inzet: de uitslag naar de server (één keer per potje)
      if (casino && pot.inzet && pot.runId && !pot.uitslag) {
        pot.uitslag = gewonnen ? 'winst' : staat.winnaar ? 'verlies' : 'gelijk'
        nettoTokens += verschil(pot.inzet, pot.uitslag)
        casino.uitslag(pot.runId, pot.uitslag).catch(() => {})
      }
    }
    const a = P.totaal(staat.handen[ik]), b = P.totaal(staat.handen[hij])
    let tokens = ''
    if (pot.inzet && pot.uitslag) {
      const v = verschil(pot.inzet, pot.uitslag)
      tokens = '  ·  ' + (v > 0 ? T('+{n} tokens', { n: v }) : v < 0 ? T('−{n} tokens', { n: -v }) : T('Inzet terug')) +
        '  ·  ' + T('Saldo: 🪙 {n}', { n: pot.saldo + uitbetaling(pot.inzet, pot.uitslag) + (staat.lounge?.bonus || 0) })
    }
    const regels = [T('Gewonnen: {n}', { n: score[ik] }), T('Verloren: {n}', { n: score[hij] })]
    if (casino) {
      const n = nettoTokens > 0 ? '+' + nettoTokens : nettoTokens < 0 ? '−' + Math.abs(nettoTokens) : '0'
      regels.push(T('Netto deze sessie: {n} tokens', { n }))
    }
    if (staat.lounge?.bonus) regels.push(T('Middernachtbonus: +{n} tokens', { n: staat.lounge.bonus }))
    const sub = document.createDocumentFragment()
    const delen = { '{a}': scoreCijfer(a), '{b}': scoreCijfer(b), '{naam}': naam }
    for (const deel of T('Jij {a} · {naam} {b}').split(/(\{a\}|\{b\}|\{naam\})/)) {
      sub.append(delen[deel] ?? deel)
    }
    sub.append(tokens)
    tafel.einde({ gewonnen, regels, tikOpnieuw: true,
      titel: gewonnen ? T('🎉 Jij wint!') : staat.winnaar ? T('😢 {naam} wint!', { naam }) : T('🤝 Gelijkspel!'),
      sub,
      opnieuw: nieuwSpelStarten })
  }
  function naZet(oud, verwerkt) {
    if (staat !== verwerkt || !tafel.element.isConnected) return
    teken()
    if (staat.klaar) controleerEinde()
    else if (staat.aanZet === ik && (!oud || oud.aanZet !== ik)) { tafel.geluid.beurt(); tafel.tril(15) }
  }
  function zet(nieuw, animatie, ingedrukteKnop = null) {
    const oud = staat
    staat = nieuw; nr++
    stuur('zet', { staat, nr, spelId })
    if (!ingedrukteKnop) tafel.knoppen([])
    inRij(async () => {
      if (ingedrukteKnop) {
        await drukBlijf(ingedrukteKnop)
        tafel.knoppen([])
      }
      if (animatie) await animatie()
      naZet(oud, nieuw)
    })
  }
  async function drukBlijf(knop) {
    knop.setAttribute('aria-disabled', 'true')
    knop.style.filter = 'brightness(.78)'
    knop.style.boxShadow = 'inset 0 2px 6px #000b'
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) knop.style.transform = 'translateY(3px) scale(.96)'
    await wacht(BLIJF_INDRUKTIJD)
  }

  // ── Jij pakt een kaart (tik of veeg op de stapel) ──
  async function toonPak(nieuw, manier) {
    const l = nieuw.laatste
    tafel.toon(beeld(nieuw, { afleg: [], mijnBeurt: false }))
    await tafel.pakAnimatie(l.kaarten, { manier })
    tekenInfo({ ...nieuw, klaar: false })
    if (l.soort === 'dood') { tafel.effect(T('{n}: te veel!', { n: l.totaal })); tafel.tril([40, 60, 40]); await wacht(900) }
    else if (l.eenentwintig) { tafel.effect('21!'); await wacht(700) }
    if (nieuw.klaar) await omdraaien(nieuw)
  }
  function pakKaart({ manier }) {
    if (bezig || !P.magPakken(staat, ik)) return
    if (staat.lounge) { zetLounge('pak', manier); return }
    const nieuw = P.pak(staat, ik)
    if (nieuw) zet(nieuw, () => toonPak(nieuw, manier))
  }
  function blijf(ingedrukteKnop = null) {
    if (bezig || !P.magBlijven(staat, ik)) return
    if (staat.lounge) { zetLounge('blijf', null, ingedrukteKnop); return }
    const n = P.stop(staat, ik)
    if (n) zet(n, async () => { if (n.klaar) await omdraaien(n) }, ingedrukteKnop)
  }
  async function vraagLounge(actie, versie, ronde = loungeRonde) {
    const r = await casino.blackjackLounge({ ...uitdaging, ronde, actie, versie, niveau })
    const klaar = r.winnaar !== null
    return { aanZet: ik, begint: ik, klaar, winnaar: r.winnaar, gestopt: { [ik]: klaar, [hij]: klaar },
      handen: { [ik]: r.hand, [hij]: r.ander || Array(r.anderAantal).fill(null) },
      stapel: Array(r.stapelAantal).fill(null), laatste: r.laatste, lounge: { ...r, ronde } }
  }
  function zetLounge(actie, manier, knop = null) {
    const oud = staat
    inRij(async () => {
      if (staat !== oud || !tafel.element.isConnected) return
      if (knop) await drukBlijf(knop)
      tafel.knoppen([])
      let nieuw
      try { nieuw = await vraagLounge(actie, oud.lounge.versie, oud.lounge.ronde) }
      catch {
        teken()
        tafel.status(T('Verbinding met de lounge weg. Probeer je zet opnieuw.'))
        return
      }
      staat = nieuw
      if (nieuw.laatste.soort === 'pak' || nieuw.laatste.soort === 'dood') await toonPak(nieuw, manier || 'tik')
      else if (nieuw.klaar) await omdraaien(nieuw)
      naZet(oud, nieuw)
    })
  }

  // ── Een stand van de ander ──
  async function verwerk(oud, nieuw) {
    const l = nieuw.laatste || {}
    if (l.soort === 'deel' || !oud) {
      tafel.sluitEinde()
      tafel.info('')
      tafel.toon(beeld(nieuw, { mijnBeurt: false, afleg: [] }))
      await tafel.deelAnimatie({ mijnKaarten: nieuw.handen[ik], anderAantal: nieuw.handen[hij].length, open: null })
      if (P.totaal(nieuw.handen[ik]) === 21) { tafel.effect('21!'); await wacht(600) }
      if (nieuw.klaar) await omdraaien(nieuw)
    } else if ((l.soort === 'pak' || l.soort === 'dood') && l.wie === hij) {
      tafel.toon(beeld(nieuw, { afleg: [], mijnBeurt: false }))
      await tafel.anderPaktAnimatie(1)
      if (l.soort === 'dood') { tafel.effect(T('{naam}: te veel!', { naam })); meldGeslagen('ander', 1, { geluid: false }); await wacht(800) }
      if (nieuw.klaar) await omdraaien(nieuw)
    } else if (l.soort === 'stop' && l.wie === hij) {
      tafel.effect(T('{naam} blijft', { naam }), { gloed: false, geluid: false })
      await wacht(500)
      if (nieuw.klaar) await omdraaien(nieuw)
    }
  }
  function ontvang(p, alsNieuwSpel) {
    if (staat?.lounge) return
    if (!p || !P.geldigeStand(p.staat)) return
    const id = p.spelId ?? spelId, n = p.nr ?? 0
    if (!(alsNieuwSpel ? id > spelId : nieuwer(id, n))) return
    const oud = id === spelId ? staat : null
    spelId = id; nr = n; staat = p.staat
    inRij(async () => { await verwerk(oud, p.staat); naZet(oud, p.staat) })
  }

  spelKanaal.on('broadcast', { event: 'zet' }, msg => ontvang(msg.payload, false))
  spelKanaal.on('broadcast', { event: 'stand' }, msg => ontvang(msg.payload, false))
  spelKanaal.on('broadcast', { event: 'opnieuw' }, msg => ontvang(msg.payload, true))
  spelKanaal.on('broadcast', { event: 'vraag-stand' }, msg => {
    const p = msg.payload || {}
    if (staat && (spelId > (p.spelId ?? -1) || (spelId === (p.spelId ?? -1) && nr > (p.nr ?? 0)))) stuur('stand', { staat, nr, spelId })
  })
  spelKanaal.on('broadcast', { event: 'kaartreactie' }, msg => {
    const e = msg.payload && msg.payload.emoji
    if (REACTIES.includes(e)) tafel.reactie(e, 'ander')
  })

  async function nieuwSpelStarten() {
    if (kiest) return
    kiest = true
    pot = { inzet: 0 }
    tafel.sluitEinde()
    let nieuw = null, loungeFout = false
    try {
      if (casino && !zonderInzetOnthouden) {
        try {
          pot = await casino.kiesInzet(tafel.element, { T, onthoudZonderInzet: true })
          zonderInzetOnthouden = pot.zonderInzetOnthouden === true
        } catch { pot = { inzet: 0 } }
      }
      if (!tafel.element.isConnected) return
      const doel = lounge?.doel()
      if (doel) {
        if (uitdaging?.doel !== doel || staat?.lounge?.gewonnen === doel) {
          uitdaging = { sessie: crypto.randomUUID(), doel }
          loungeRonde = null
        }
        loungeRonde ||= crypto.randomUUID()
        try {
          nieuw = await vraagLounge('deel', 0)
          loungeRonde = null
        } catch { loungeFout = true }
      } else {
        uitdaging = null; loungeRonde = null
      }
    } finally { kiest = false }
    if (!tafel.element.isConnected) return
    const begint = staat ? (staat.begint === 1 ? 2 : 1) : 1
    const id = Math.max(Date.now(), spelId + 1)
    nieuw ||= P.nieuwSpel({ begint })
    spelId = id; nr = 0; staat = nieuw
    if (!nieuw.lounge) stuur('opnieuw', { staat, nr, spelId })
    inRij(async () => {
      await verwerk(null, nieuw); naZet(null, nieuw)
      if (loungeFout) tafel.effect(T('Lounge niet beschikbaar. Je speelt een gewoon potje.'), { gloed: false, geluid: false })
    })
  }

  const timer = setInterval(() => {
    if (!tafel.element.isConnected) { clearInterval(timer); return }
    if (!staat?.lounge && (!staat || (!staat.klaar && staat.aanZet !== ik))) stuur('vraag-stand', { spelId, nr })
  }, 3000)

  teken()
  if (ik === 1) nieuwSpelStarten()
  else stuur('vraag-stand', { spelId, nr })
}
