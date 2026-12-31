// groepspel.js (v1, 25 nov 2026) - een beurtspel of kaartspel met 2 tot 6 spelers over één spelkanaal.
//
// In gewone woorden: één speler is de GASTHEER (wie het spel startte, zetel 1). Hij heeft de echte stand. De anderen
// sturen alleen wat ze willen doen ('actie'); de gastheer kijkt of het mag (de spelregels), maakt de nieuwe stand en
// stuurt die naar iedereen ('stand'). Zo krijgt iedereen precies hetzelfde te zien en kan niemand iets doen wat niet mag.
//  - Lege zetels en spelers die weg zijn speelt de computer (op de gastheer). Laat iemand zijn beurt verlopen
//    (beurtMs, plus wat speling), dan doet de computer een zet voor hem: zo wacht niemand eindeloos.
//  - Wie achterloopt (een bericht miste), vraagt elke 3 seconden de stand op ('vraag-stand').
//  - Tegen de computer (spel.html, kanaal.isSolo) ben jij de gastheer en zijn alle andere zetels de computer.
// De spelregels geef je mee (regels): { doeStap(s, zetel, stap), computerStap(s, zetel, niveau), geldigeStand(s),
//   aanZet(s) -> zetel die nu iets moet doen (of 0), volgendeRonde?(s) -> nieuwe ronde (of null) }.
//
// 31 dec 2026 (dusty van Tweakers): in een groep staat bij elk bericht van wie het echt is (msg.van, groepstempel.js). De stand komt
// alleen van zetel 1, en een zet alleen van wie op die stoel zit. Met z'n tweeën (geen msg.van) is er maar één ander.
// 31 dec 2026, geheime kaarten: geef je regels.geheim mee (geheimeHanden() uit kaarten-motor.js), dan gaan de kaarten van een
// ander en de stapel niet meer over de lijn. De gastheer stuurt een stand met dichte kaarten ('?'), en elke speler krijgt
// zijn eigen kaarten apart: in de groep op slot (kanaal.prive, groepkaartspel.js), met z'n tweeën gewoon erbij (p.eigen).
// De telefoon van de gastheer deelt en kent dus wel alle kaarten. onOudeVersie(zetel): die speler heeft nog een Stekky
// van voor deze datum en kan zo'n stand niet lezen.
//   regels.geheim = { verberg(s) -> stand voor iedereen, eigen(s, zetel) -> alleen voor hem, met(s, zetel, eigen) -> samen }
//   regels.geldigeStand(s, zetel) moet dan dichte kaarten goedvinden (kaartenKloppen), maar niet in je eigen hand
//   const g = maakGroepSpel({ kanaal, zetel, spelers, regels, niveau, beurtMs, rondePauze, denkMs, onStand })
//   g.start(staat)      gastheer: begin met deze stand          g.doe(stap)   jouw zet (gastheer of niet)
//   g.staat()           de stand nu                              g.stop()      opruimen
//   spelers = [{ zetel: 1, naam, id?, computer? }, ...]
//   onStand(oud, nieuw, { wie, auto }) wordt aangeroepen bij elke nieuwe stand (ook je eigen zet)

const VERSIE = 3   // gaat mee met 'vraag-stand' (31 dec 2026: dichte kaarten)

export function maakGroepSpel({ kanaal, zetel, spelers, regels, niveau = 'normaal', beurtMs = 30000, speling = 6000, rondePauze = 3500, denkMs = () => 900 + Math.floor(Math.random() * 700), onStand = () => {}, onGastheerWeg = () => {}, onOudeVersie = () => {} }) {
  const gastheer = zetel === 1
  let staat = null, spelId = -1, nr = 0, gestopt = false
  let botTimer = null, wachtTimer = null, rondeTimer = null
  const weg = new Set()                       // zetels waarvan de speler weg is (de computer speelt)
  const oud = new Set()                       // zetels met een oude versie van Stekky (al gezegd)
  const computer = z => spelers.some(sp => sp.zetel === z && sp.computer) || weg.has(z)
  const echt = (msg, z) => { if (msg.van === undefined) return true; const sp = spelers.find(x => x.zetel === z); return Boolean(sp && sp.id === msg.van) }
  const stuur = (event, payload, extra) => { try { kanaal.send({ type: 'broadcast', event, payload, ...extra }) } catch (e) {} }
  // Gastheer: de stand naar iedereen, met ieders eigen kaarten alleen voor hemzelf
  function stuurStand(event) {
    const p = { staat, nr, spelId, spelers: spelers.map(s => ({ zetel: s.zetel, naam: s.naam, computer: Boolean(s.computer) })) }
    const geheim = regels.geheim, mensen = spelers.filter(s => s.zetel !== zetel && !s.computer).map(s => s.zetel)
    if (!geheim) return stuur(event, p)
    p.staat = geheim.verberg(staat)
    if (kanaal.prive) return stuur(event, p, { prive: Object.fromEntries(mensen.map(z => [z, geheim.eigen(staat, z)])) })
    if (mensen.length === 1) p.eigen = geheim.eigen(staat, mensen[0])
    else if (mensen.length) console.error('[groepspel] dit kanaal kan niets geheims sturen')
    stuur(event, p)
  }

  function zet(nieuw, info = {}) {
    const oud = staat
    staat = nieuw; nr++
    if (gastheer) stuurStand('stand')
    try { onStand(oud, nieuw, info) } catch (e) { console.error('[groepspel]', e) }
    if (gastheer) plan()
  }

  // ── Gastheer: wie is er aan de beurt, en moet de computer iets doen? ──
  function plan() {
    clearTimeout(botTimer); clearTimeout(wachtTimer); clearTimeout(rondeTimer)
    if (gestopt || !staat) return
    const z = regels.aanZet(staat)
    if (!z) {
      // ronde klaar: na een pauze de volgende ronde
      if (regels.volgendeRonde) rondeTimer = setTimeout(() => {
        if (gestopt || !staat || regels.aanZet(staat)) return
        const n = regels.volgendeRonde(staat)
        if (n) zet(n, { wie: 0, ronde: true })
      }, rondePauze)
      return
    }
    if (computer(z)) {
      botTimer = setTimeout(() => speelVoor(z, false), denkMs())   // even 'nadenken', anders voelt het niet als een speler
    } else if (z !== zetel) {
      // een mens: wacht op zijn zet; komt die niet, dan zet de computer voor hem
      wachtTimer = setTimeout(() => speelVoor(z, true), beurtMs + speling)
    }
  }
  function speelVoor(z, auto) {
    if (gestopt || !staat || regels.aanZet(staat) !== z) return
    const nieuw = regels.doeStap(staat, z, regels.computerStap(staat, z, auto ? 'normaal' : niveau))
    if (nieuw) zet(nieuw, { wie: z, computer: true, auto })
  }
  // Een actie van een andere speler (alleen de gastheer luistert)
  function actie(p) {
    if (!gastheer || !p || p.spelId !== spelId || !staat) return
    const z = Number(p.zetel)
    if (!spelers.some(sp => sp.zetel === z && !sp.computer) || regels.aanZet(staat) !== z) return
    weg.delete(z)
    const nieuw = regels.doeStap(staat, z, p.stap)
    if (nieuw) zet(nieuw, { wie: z })
  }

  // ── Niet-gastheer: de stand van de gastheer overnemen ──
  function neem(p, nieuwSpel, prive) {
    if (gastheer || !p) return
    const nieuw = regels.geheim ? regels.geheim.met(p.staat, zetel, prive ?? p.eigen) : p.staat   // mijn eigen kaarten erbij
    if (!regels.geldigeStand(nieuw, zetel)) return
    const id = p.spelId ?? spelId, n = p.nr ?? 0
    if (nieuwSpel ? id <= spelId : (id < spelId || (id === spelId && n <= nr))) return
    const oud = id === spelId ? staat : null
    spelId = id; nr = n; staat = nieuw
    try { onStand(oud, staat, { wie: (nieuw.laatste && nieuw.laatste.wie) || 0, nieuw: !oud }) } catch (e) { console.error('[groepspel]', e) }
  }

  kanaal.on('broadcast', { event: 'actie' }, msg => { if (echt(msg, Number(msg.payload?.zetel))) actie(msg.payload) })
  kanaal.on('broadcast', { event: 'stand' }, msg => { if (echt(msg, 1)) neem(msg.payload, false, msg.prive) })
  kanaal.on('broadcast', { event: 'opnieuw' }, msg => { if (echt(msg, 1)) neem(msg.payload, true, msg.prive) })
  kanaal.on('broadcast', { event: 'vraag-stand' }, msg => {
    const p = msg.payload || {}
    if (gastheer && staat && (spelId > (p.spelId ?? -1) || (spelId === (p.spelId ?? -1) && nr > (p.nr ?? 0))))
      stuurStand('stand')
    // Een oude versie van Stekky kan een stand met dichte kaarten niet lezen: één keer zeggen
    if (gastheer && staat && regels.geheim && !(p.v >= VERSIE)) {
      const z = (msg.van === undefined ? spelers.find(s => s.zetel !== zetel && !s.computer) : spelers.find(s => s.id === msg.van))?.zetel
      if (z && !oud.has(z)) { oud.add(z); try { onOudeVersie(z) } catch (e) {} }
    }
  })
  // iemand gaat weg (het spel sluit bij hem): de computer neemt zijn zetel over
  kanaal.on('broadcast', { event: 'weg' }, msg => {
    const z = Number(msg.payload && msg.payload.zetel)
    if (!echt(msg, z)) return
    if (gastheer && z && z !== zetel) { weg.add(z); plan() }
    else if (!gastheer && z === 1 && !gestopt) { try { onGastheerWeg() } catch (e) {} }   // v2: de gastheer is weg: het spel stopt
  })

  const timer = setInterval(() => {
    if (gestopt) return clearInterval(timer)
    if (!gastheer && (!staat || regels.aanZet(staat) !== zetel)) stuur('vraag-stand', { spelId, nr, v: VERSIE })
  }, 3000)

  return {
    gastheer, zetel,
    staat: () => staat,
    computer,
    // gastheer: een nieuw spel (ook "opnieuw spelen")
    start(nieuw) {
      if (!gastheer) return
      spelId = Math.max(Date.now(), spelId + 1); nr = 0
      const oud = staat; staat = nieuw
      stuurStand('opnieuw')
      try { onStand(oud, nieuw, { wie: 0, nieuw: true }) } catch (e) { console.error('[groepspel]', e) }
      plan()
    },
    // jouw zet: de gastheer voert hem meteen uit, de anderen sturen hem naar de gastheer (en wachten op de stand)
    doe(stap) {
      if (!staat || regels.aanZet(staat) !== zetel) return false
      if (gastheer) { const n = regels.doeStap(staat, zetel, stap); if (!n) return false; zet(n, { wie: zetel }); return true }
      let mag = true
      try { mag = Boolean(regels.doeStap(staat, zetel, stap)) } catch (e) {}   // met dichte kaarten rekent een spel soms niet alles uit: de gastheer beslist
      if (!mag) return false
      stuur('actie', { spelId, nr, zetel, stap })
      return true
    },
    stop() {
      if (gestopt) return
      gestopt = true; clearInterval(timer); clearTimeout(botTimer); clearTimeout(wachtTimer); clearTimeout(rondeTimer)
      stuur('weg', { zetel })   // een gast: de computer neemt over; de gastheer: het spel stopt bij de anderen
    },
  }
}
