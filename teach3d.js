// Persoonlijke oefenwidget, opgezet zoals sjabloon-widget.js en geopend in een schermvullend dialoogvenster.
import { leesVragen, MAX_LIJST, STANDAARD_LIJST, STANDAARD_LIJST_2 } from './teach3d-data.js?v=1'

// 16 dec 2026: de Engelse teksten van 3Dteach staan hier (taal-en.js zit aan zijn grens van 260 KB, test-groottes)
if (globalThis.window) window.FIBRO_EN = Object.assign(window.FIBRO_EN || {}, {
  "Studie modus": "Study mode",
  "Wil je je kennislevel aanduiden?": "Would you like to indicate your knowledge level?",
  "Had ik geweten": "I would have known",
  "Had ik niet geweten": "I would not have known",
  "Studie afgerond": "Study completed",
  "{bekend} had ik geweten · {onbekend} had ik niet geweten": "{bekend} I would have known · {onbekend} I would not have known",
  "Naam van de lijst": "List name",
  "Naam opslaan": "Save name",
  "Tekst weergave": "Text display",
  "Tekstgrootte knoppen": "Button text size",
  "Tekstgrootte vraag": "Question text size",
  "Schaduwsterkte": "Shadow strength",
  "Schaduwrichting": "Shadow direction",
  "Schaduwafstand": "Shadow distance",
  "3D-effect vraagtekst": "Question text 3D effect",
  "3D-effect antwoordtekst": "Answer text 3D effect",
  "Kennisbeoordeling uitzetten": "Turn off knowledge rating",
  "Kennisbeoordeling aanzetten": "Turn on knowledge rating",
  "Studie-instellingen": "Study settings",
  "Wil je het antwoord in 1x tonen?": "Show the answer in one go?",
  "Toon antwoord": "Show answer",
  "Start studeren": "Start studying",
  "Gefasseerd": "Fascinated",
  "Vorige vraag": "Previous question",
  "Volgende vraag": "Next question",
  "Antwoordgeluid uitzetten": "Turn off answer sound",
  "Antwoordgeluid aanzetten": "Turn on answer sound",
  "Gefasseerd aanzetten": "Turn on fascinated mode",
  "Antwoord in 1x aanzetten": "Turn on one-step answer",
  "Alleen de fouten": "Incorrect answers only",
  "Volume": "Volume",
  "Vraagkolom vastzetten": "Freeze question column",
  "Vraagkolom losmaken": "Unfreeze question column",
  "Zoals lijst nu staat": "Use current list order",
  "Timer": "Timer",
  "Count-down": "Countdown",
  "Klok tonen": "Show clock",
  "Klok verbergen": "Hide clock",
  "Logo tonen": "Show logo",
  "Logo verbergen": "Hide logo",
  "Super fast": "Super fast",
  "Overhoormodus": "Practice mode",
  "Antwoordtijd": "Answer time",
  "Gemist": "Missed",
  "gemist : {n}": "missed : {n}",
  "{goed} goed · {fout} fout · {gemist} gemist": "{goed} correct · {fout} incorrect · {gemist} missed",
  "Minuten": "Minutes",
  "Tijd is om": "Time is up",
  "{goed} goed · {fout} fout": "{goed} correct · {fout} incorrect",
  "Geen vragen in deze selectie": "No questions in this selection",
  "Oorspronkelijke lijst": "Original list",
  "Woordverdeling volgt via Split up.": "Word breakdown will be added through Split up.",
  "Volgt later": "Coming later",
  "Je hebt nog geen fouten om te oefenen.": "You have no incorrect answers to practise yet.",
  "Statistieken per vraag": "Question stats",
  "Alle dagen": "All days",
  "Deze sessie": "This session",
  "Bereik tellingen": "Count period",
  "Vraag verwijderen": "Remove question",
  "Vraag uit lijst verwijderen": "Remove from list",
  "Alle vragen": "All",
  "Met fouten": "With errors",
  "Goed beantwoord": "Answered right",
  "Nog niet beantwoord": "Unanswered",
  "Meer fout dan goed": "More wrong",
  "Meer goed dan fout": "More right",
  "Filter vragen": "Filter",
  "Vaakst fout": "Most wrong",
  "Vaakst goed": "Most right",
  "Meest beantwoord": "Most tried",
  "Best percentage": "Best %",
  "Vraag (alfabetisch)": "Question A-Z",
  "Sorteren op": "Sort",
  "Volgorde": "Order",
  "Aflopend": "Desc",
  "Oplopend": "Asc",
  "Zoek vraag of antwoord": "Search",
  "Tellingen wissen": "Clear counts",
  "Weet je zeker dat je alle tellingen wilt wissen?": "Clear all counts?",
  "Goed": "Right",
  "Fout": "Wrong",
  "Totaal": "Total",
  "Percentage": "%",
  "Juist: {antwoord}": "Right: {antwoord}",
})

const STANDAARD_VRAGEN = leesVragen(STANDAARD_LIJST).vragen
const STANDAARD_2_VRAGEN = leesVragen(STANDAARD_LIJST_2).vragen
const STANDAARD = {
  1: { tekst: STANDAARD_LIJST, vragen: STANDAARD_VRAGEN, naam: 'Tagalog → Nederlands' },
  2: { tekst: STANDAARD_LIJST_2, vragen: STANDAARD_2_VRAGEN, naam: 'Tagalog → Nederlands 2' },
}
const vul = (zin, waarden = {}) => zin.replace(/\{(\w+)\}/g, (match, naam) => waarden[naam] ?? match)

function maakElement(tag, klasse, tekst) {
  const element = document.createElement(tag)
  if (klasse) element.className = klasse
  if (tekst !== undefined) element.textContent = tekst
  return element
}

function maakKnop(klasse, tekst, actie) {
  const knop = maakElement('button', klasse, tekst)
  knop.type = 'button'
  knop.addEventListener('click', actie)
  return knop
}

export function tekenTeach3dPlusLogo(doel) {
  const logo = maakElement('img', 'teach3d-logo')
  logo.src = new URL('./assets/teach3d/logo-plus.webp?v=1', import.meta.url).href
  logo.alt = '3Dteach plus'
  logo.width = 132
  logo.height = 51
  // De naam ook als tekst bewaren voor de bestaande Home-kop en zijn toegankelijke uitleg.
  const naam = maakElement('span', 'teach3d-logo-tekst', '3Dteach plus')
  naam.setAttribute('aria-hidden', 'true')
  doel.classList.add('teach3d-logo-houder')
  doel.replaceChildren(logo, naam)
}

// Ook twee tikken op een telefoon herkennen, zonder dubbelklik-zoom.
function bijDubbelklik(element, actie) {
  let vorigeKlik = 0, uitgevoerd = 0, vorigDoel
  const uitvoeren = e => {
    if (Date.now() - uitgevoerd < 400) return
    uitgevoerd = Date.now()
    e.preventDefault()
    actie(e)
  }
  element.addEventListener('click', e => {
    const nu = Date.now()
    if (vorigeKlik && e.target === vorigDoel && nu - vorigeKlik < 360) { vorigeKlik = 0; uitvoeren(e) }
    else vorigeKlik = nu
    vorigDoel = e.target
  })
  element.addEventListener('dblclick', uitvoeren)
}

function laadStijl() {
  if (document.getElementById('teach3d-css')) return
  const link = maakElement('link')
  link.id = 'teach3d-css'
  link.rel = 'stylesheet'
  link.href = new URL('./teach3d.css?v=1', import.meta.url).href
  document.head.append(link)
}

const keyVraagGlobaal = (q) => q.vraag + '\0' + q.goed + '\0' + q.antwoorden.join('\0')
// Terug naar de tekstvorm van een lijst, zodat een verwijderde vraag ook echt uit de opslag verdwijnt.
const vragenNaarTekst = (vragen) => vragen.map(q =>
  q.vraag + ' = ' + q.antwoorden.map((a, i) => '(' + a.replace(/\*/g, '\\*') + (i === q.goed ? '*' : '') + ')').join('')
).join('\n')
// Tellingen van deze pagina-bezoek (sessie) blijven in het geheugen; die van alle dagen staan in localStorage.
const SESSIE_STATS = new Map()

export function superFastDuur(vraag, seconden = 1.5, relatief = false) {
  const n = Number(seconden)
  const basis = Math.round((Number.isFinite(n) ? Math.min(2.5, Math.max(1, n)) : 1.5) * 1000)
  if (!relatief) return basis
  const tekst = [vraag?.vraag || '', ...(vraag?.antwoorden || [])].join(' ')
  const leesEenheden = Math.max((tekst.match(/\S+/gu) || []).length, Math.ceil(Array.from(tekst).length / 7))
  // Korte vragen houden hun basistijd; langere teksten krijgen maximaal drie seconden extra.
  return basis + Math.min(3000, Math.max(0, leesEenheden - 10) * 110)
}

const homeWidgetInklappers = new WeakMap()
globalThis.window?.addEventListener?.('pageshow', event => {
  if (!event.persisted) return
  // Ook bij terugnavigeren vanuit de browsercache moet je de Home-widget zelf openen.
  document.querySelectorAll('.teach3d-kop-uitklap').forEach(kop => homeWidgetInklappers.get(kop)?.())
})

export function tekenTeach3dWidget(c, { uid = '', T = globalThis.T || vul, teach3dPlus = false } = {}) {
  laadStijl()
  const blok = c.closest('.widget-blok')
  const kop = blok?.querySelector(':scope > .widget-header')
  const kopTitel = kop?.querySelector('.widget-titel')
  if (teach3dPlus && kopTitel && !blok.classList.contains('teach3d-dicht')) tekenTeach3dPlusLogo(kopTitel)
  if (blok && kop && !blok.dataset.teach3dUitklapKlaar) {
    blok.dataset.teach3dUitklapKlaar = '1'
    const rijHoogte = blok.style.gridRow
    const zetDicht = dicht => {
      blok.classList.toggle('teach3d-dicht', dicht)
      blok.style.gridRow = dicht ? 'span 1' : rijHoogte
      c.style.display = dicht ? 'none' : ''
      kop.setAttribute('aria-expanded', String(!dicht))
      if (teach3dPlus && kopTitel) {
        if (dicht) { kopTitel.classList.remove('teach3d-logo-houder'); kopTitel.textContent = '3Dteach plus' }
        else tekenTeach3dPlusLogo(kopTitel)
      }
    }
    kop.classList.add('teach3d-kop-uitklap')
    kop.setAttribute('role', 'button')
    kop.tabIndex = 0
    homeWidgetInklappers.set(kop, () => zetDicht(true))
    zetDicht(true)
    kop.addEventListener('click', e => {
      if (e.detail > 1 || e.target.closest('button, a, input')) return
      zetDicht(!blok.classList.contains('teach3d-dicht'))
    })
    kop.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      zetDicht(!blok.classList.contains('teach3d-dicht'))
    })
  }
  const baseSleutel = 'fibro_teach3d_lijst_' + (uid || 'lokaal')
  const metaSleutel = 'fibro_teach3d_meta_' + (uid || 'lokaal')
  const statsSleutelBasis = 'fibro_teach3d_stats_' + (uid || 'lokaal')
  // Iedere vragenlijst (tab) heeft eigen tellingen; vroegere tellingen zonder lijstnummer gaan naar lijst 1.
  function statsSleutel() { return statsSleutelBasis + '_' + tabId(actief) }
  const MAX_TABS = 10
  const lees = (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }
  const schrijf = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch {} }
  function tekstKey(id) { return id === 1 ? baseSleutel + '_t_1' : baseSleutel + '_t_' + id }
  // Oude tellingen (zonder lijstnummer) horen bij de eerste lijst.
  ;(() => {
    const oud = lees(statsSleutelBasis)
    if (!oud) return
    const doel = statsSleutelBasis + '_1'
    if (!lees(doel)) schrijf(doel, oud)
    try { localStorage.removeItem(statsSleutelBasis) } catch {}
  })()

  function laadMeta() {
    let m
    try { m = JSON.parse(localStorage.getItem(metaSleutel) || 'null') } catch {}
    if (!m || !Array.isArray(m.tabs) || !m.tabs.length) {
      // migratie: oude enkele lijst -> tab 1; nieuwe gebruikers krijgen meteen tab 2
      const oud = lees(baseSleutel)
      m = { active: 0, tabs: [{ id: 1, standaard: 1 }, { id: 2, standaard: 2 }] }
      if (oud) schrijf(baseSleutel + '_t_1', oud)
    } else if (m.tabs.length < MAX_TABS && !m.tabs.some(t =>
      t.standaard === 2 || (t.id === 2 && !lees(tekstKey(t.id))) || lees(tekstKey(t.id)) === STANDAARD_LIJST_2)) {
      // bestaande gebruikers krijgen de tweede standaardlijst erbij, zonder eigen lijsten te overschrijven
      const id = Math.max(0, ...m.tabs.map(t => t.id)) + 1
      m.tabs.push({ id, standaard: 2 })
    }
    schrijf(metaSleutel, JSON.stringify(m))
    return m
  }
  let meta = laadMeta()
  let actief = Math.min(meta.active || 0, meta.tabs.length - 1)
  function tabId(i) { return meta.tabs[i].id }
  function standaardNr(i = actief) { return meta.tabs[i]?.standaard || (tabId(i) === 1 ? 1 : 0) }
  function standaardVragen() { return STANDAARD[standaardNr()]?.vragen || STANDAARD_VRAGEN }
  function leesTekst(i) {
    const id = tabId(i)
    const t = lees(tekstKey(id))
    if (t) return t
    if (id === 1) {
      const oud = lees(baseSleutel) // oude sleutel
      if (oud) return oud
    }
    return STANDAARD[standaardNr(i)]?.tekst || ''
  }
  function bewaarMeta() { meta.active = actief; schrijf(metaSleutel, JSON.stringify(meta)) }

  function leesStats() {
    try {
      const s = JSON.parse(localStorage.getItem(statsSleutel()) || '{}')
      return s && typeof s === 'object' && !Array.isArray(s) ? s : {}
    } catch { return {} }
  }
  function leesSessieStats() { return SESSIE_STATS.get(statsSleutel()) || {} }
  function telBij(q, juist) {
    const sleutel = statsSleutel()
    const alles = leesStats()
    const sessie = leesSessieStats()
    const k = keyVraagGlobaal(q)
    const vorig = alles[k] || {}
    const nieuw = {
      ...vorig,
      goed: (vorig.goed || 0) + (juist === true ? 1 : 0),
      fout: (vorig.fout || 0) + (juist === false ? 1 : 0),
      gemist: (vorig.gemist || 0) + (juist === null ? 1 : 0),
    }
    alles[k] = nieuw
    const vorigSessie = sessie[k] || {}
    sessie[k] = {
      ...vorigSessie,
      goed: (vorigSessie.goed || 0) + (juist === true ? 1 : 0),
      fout: (vorigSessie.fout || 0) + (juist === false ? 1 : 0),
      gemist: (vorigSessie.gemist || 0) + (juist === null ? 1 : 0),
    }
    SESSIE_STATS.set(sleutel, sessie)
    schrijf(sleutel, JSON.stringify(alles))
    return nieuw
  }
  function wisStats() {
    SESSIE_STATS.delete(statsSleutel())
    schrijf(statsSleutel() + '_studie', '')
    try { localStorage.removeItem(statsSleutel()) } catch {}
  }

  let eigenTekst = ''
  let eigenVragen = null
  let herstartNaWijziging = () => {}
  function laadActief() {
    eigenTekst = leesTekst(actief)
    eigenVragen = leesVragen(eigenTekst).vragen
    if (!eigenVragen) eigenTekst = ''
  }
  laadActief()

  const widget = maakElement('div', 'teach3d-widget')
  widget.classList.toggle('teach3d-plus-widget', teach3dPlus)
  const tekstKnopPxSleutel = baseSleutel + '_studieKnopPx'
  const tekstVraagPxSleutel = baseSleutel + '_studieVraagPx'
  const tekstInstelling = (sleutel, standaard, min, max) => {
    const opgeslagen = lees(sleutel)
    const waarde = Number(opgeslagen)
    return opgeslagen !== '' && Number.isFinite(waarde) && waarde >= min ? Math.min(max, waarde) : standaard
  }
  const pasTekstgroottesToe = doel => {
    if (!doel) return
    doel.style.setProperty('--teach3d-studie-knopgrootte', tekstInstelling(tekstKnopPxSleutel, 22, 14, 64) + 'px')
    doel.style.setProperty('--teach3d-studie-vraaggrootte', tekstInstelling(tekstVraagPxSleutel, 32, 18, 136) + 'px')
    const sterkte = tekstInstelling(baseSleutel + '_tekstSchaduw', 30, 0, 100)
    const hoek = tekstInstelling(baseSleutel + '_tekstSchaduwRichting', 180, 0, 360) * Math.PI / 180
    const afstand = tekstInstelling(baseSleutel + '_tekstSchaduwAfstand', 2, 0, 24)
    const x = Math.round(Math.sin(hoek) * afstand * 10) / 10
    const y = Math.round(-Math.cos(hoek) * afstand * 10) / 10
    const schaduw = dekking => sterkte === 0 ? '' : `${x}px ${y}px ${Math.round((1 + sterkte * 0.12) * 10) / 10}px rgba(3, 18, 43, ${dekking})`
    const diepte = (waarde, kleur) => {
      const lagen = Math.round(waarde / 12.5)
      return Array.from({ length: lagen }, (_, i) => {
        const stap = (i + 1) * (0.45 + waarde * 0.006)
        const dx = Math.round(Math.sin(hoek) * stap * 10) / 10
        const dy = Math.round(-Math.cos(hoek) * stap * 10) / 10
        return `${dx}px ${dy}px 0 ${kleur}`
      }).join(', ')
    }
    const combineren = (...delen) => delen.filter(Boolean).join(', ') || 'none'
    doel.style.setProperty('--teach3d-vraag-schaduw', combineren(diepte(tekstInstelling(baseSleutel + '_tekst3dVraag', 0, 0, 100), 'rgba(42, 70, 105, .78)'), schaduw(Math.round((0.15 + sterkte * 0.0055) * 100) / 100)))
    doel.style.setProperty('--teach3d-knop-schaduw', combineren(diepte(tekstInstelling(baseSleutel + '_tekst3dAntwoord', 0, 0, 100), 'rgba(5, 25, 62, .85)'), schaduw(Math.round((0.25 + sterkte * 0.0065) * 100) / 100)))
  }
  pasTekstgroottesToe(widget)
  widget.setAttribute('data-geen-swipe', '')
  const tabs = maakElement('div', 'teach3d-tabs')
  tabs.setAttribute('role', 'tablist')
  tabs.setAttribute('aria-label', T('Vragenlijsten'))
  const kaart = maakElement('div', 'teach3d-kaart')
  const naam = maakElement('p', 'teach3d-naam')
  const aantal = maakElement('p', 'teach3d-aantal')
  const acties = maakElement('div', 'teach3d-widget-acties')
  const lijstNaam = (i = actief) => meta.tabs[i].naam || T('Lijst {n}', { n: i + 1 })
  function tekenKaart() {
    const nr = standaardNr()
    const aangepast = !!lees(tekstKey(tabId(actief))) || (tabId(actief) === 1 && !!lees(baseSleutel))
    naam.textContent = T(STANDAARD[nr] && !aangepast ? STANDAARD[nr].naam : 'Eigen vragenlijst')
    aantal.textContent = T('{n} vragen', { n: (eigenVragen || standaardVragen()).length })
  }
  function tekenTabs() {
    tabs.replaceChildren()
    meta.tabs.forEach((tab, i) => {
      const b = maakElement('button', 'teach3d-tab' + (i === actief ? ' is-actief' : ''))
      b.type = 'button'
      b.setAttribute('role', 'tab')
      b.setAttribute('aria-selected', i === actief ? 'true' : 'false')
      b.textContent = lijstNaam(i)
      b.addEventListener('click', e => {
        e.stopPropagation()
        actief = i
        laadActief()
        bewaarMeta()
        // Dezelfde knoppen bewaren zodat de tweede klik/tik hetzelfde element raakt.
        for (const [j, knop] of [...tabs.querySelectorAll('[role=tab]')].entries()) {
          knop.classList.toggle('is-actief', j === i)
          knop.setAttribute('aria-selected', String(j === i))
        }
        tekenKaart()
        tekenStatistieken()
      })
      bijDubbelklik(b, () => toonBron(i))
      tabs.append(b)
    })
    const plus = maakKnop('teach3d-tab teach3d-tab-add', '+', e => {
      e.stopPropagation()
      if (meta.tabs.length >= MAX_TABS) return
      const id = Math.max(0, ...meta.tabs.map(t => t.id)) + 1
      meta.tabs.push({ id })
      actief = meta.tabs.length - 1
      laadActief()
      bewaarMeta()
      tekenTabs()
      tekenKaart()
      tekenStatistieken()
    })
    plus.title = T('Nieuwe lijst')
    plus.setAttribute('aria-label', T('Nieuwe lijst'))
    plus.disabled = meta.tabs.length >= MAX_TABS
    tabs.append(plus)
  }
  const oefenKnop = maakKnop('teach3d-actie teach3d-oefen-start', T('Start oefenen'), e => { e.stopPropagation(); speelStudieGeluid('oefen'); openQuiz(false) })
  const oefenIcoon = maakElement('span', 'teach3d-actie-icoon', '🎯')
  oefenIcoon.setAttribute('aria-hidden', 'true')
  oefenKnop.prepend(oefenIcoon)
  oefenKnop.setAttribute('aria-label', T('Start oefenen'))
  acties.append(
    oefenKnop,
    maakKnop('teach3d-link', T('Lijst importeren'), e => { e.stopPropagation(); openQuiz(true) }),
  )
  const studieKnop = maakKnop('teach3d-link teach3d-studie-start', T('Studie modus'), e => {
    e.stopPropagation()
    openStudie()
  })
  widget.addEventListener('keydown', e => {
    if (e.key !== 'F2' || e.repeat || !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
        e.target.closest('input, textarea, select, [contenteditable=true]') || document.querySelector('.teach3d-scherm[open]')) return
    e.preventDefault()
    e.stopPropagation()
    const dialoog = maakElement('dialog', 'teach3d-naam-dialoog')
    const form = maakElement('form')
    const label = maakElement('label', '', T('Naam van de lijst'))
    const invoer = maakElement('input')
    invoer.value = lijstNaam()
    invoer.maxLength = 60
    invoer.required = true
    label.append(invoer)
    const opslaan = maakElement('button', 'teach3d-actie', T('Naam opslaan'))
    opslaan.type = 'submit'
    form.append(label, opslaan, maakKnop('teach3d-link', T('Annuleren'), () => dialoog.close()))
    form.addEventListener('submit', ev => {
      ev.preventDefault()
      const waarde = invoer.value.trim()
      if (!waarde) { invoer.focus(); return }
      meta.tabs[actief].naam = waarde
      bewaarMeta()
      tekenTabs()
      dialoog.close()
    })
    dialoog.append(form)
    dialoog.addEventListener('close', () => { dialoog.remove(); tabs.querySelector('[aria-selected=true]')?.focus() }, { once: true })
    document.body.append(dialoog)
    dialoog.showModal()
    invoer.select()
  })
  kaart.append(naam, aantal)
  const opties = maakElement('div', 'teach3d-opties')
  function schakelaar(id, titel) {
    const rij = maakElement('label')
    const keuze = maakElement('input')
    keuze.type = 'checkbox'
    keuze.setAttribute('role', 'switch')
    const key = baseSleutel + '_' + id
    try { keuze.checked = localStorage.getItem(key) === '1' } catch {}
    keuze.addEventListener('change', () => {
      try { localStorage.setItem(key, keuze.checked ? '1' : '0') } catch {}
    })
    rij.append(keuze, titel)
    return { rij, keuze }
  }
  opties.addEventListener('click', e => e.stopPropagation())
  const randomOpt = schakelaar('random', T('Random'))
  const random = randomOpt.keuze
  const lijstVolgordeOpt = schakelaar('lijstVolgorde', T('Zoals lijst nu staat'))
  const lijstVolgorde = lijstVolgordeOpt.keuze
  function heeftStatistiektabel() {
    return lees(statsSleutel() + '_opgebouwd') === '1' || Object.values(leesStats()).some(
      telling => (telling?.goed || 0) > 0 || (telling?.fout || 0) > 0 || (telling?.gemist || 0) > 0,
    )
  }
  const toonLijstVolgorde = () => {
    lijstVolgordeOpt.rij.hidden = random.checked || !heeftStatistiektabel()
  }
  random.addEventListener('change', toonLijstVolgorde)
  toonLijstVolgorde()
  const alleenFoutenOpt = schakelaar('alleenFouten', T('Alleen de fouten'))
  const alleenFouten = alleenFoutenOpt.keuze
  alleenFouten.addEventListener('change', () => herstartNaWijziging())
  const duurRij = maakElement('label', 'teach3d-duur')
  const duurNaam = maakElement('span', '', T('Antwoord zichtbaar'))
  const duur = maakElement('input')
  duur.type = 'range'
  duur.min = '0'
  duur.max = '5'
  duur.step = '0.001'
  const duurKey = baseSleutel + '_goedDuur'
  let goedDuur = 0.65
  try { const v = parseFloat(localStorage.getItem(duurKey)); if (Number.isFinite(v)) goedDuur = Math.min(5, Math.max(0, v)) } catch {}
  duur.value = String(goedDuur)
  const duurWaarde = maakElement('span', 'teach3d-duur-waarde')
  const tekenDuur = () => { duurWaarde.textContent = Number(duur.value).toFixed(3) + ' s' }
  tekenDuur()
  duur.addEventListener('input', () => { goedDuur = parseFloat(duur.value); tekenDuur(); try { localStorage.setItem(duurKey, String(goedDuur)) } catch {} })
  duurRij.append(duurNaam, duur, duurWaarde)
  const relatiefOpt = schakelaar('relatief', T('Relatief'))
  const relatief = relatiefOpt.keuze
  function tekenRelatief() {
    const aan = relatief.checked
    duur.disabled = aan
    duurRij.classList.toggle('teach3d-uit', aan)
  }
  relatief.addEventListener('change', tekenRelatief)
  const toonGoedOpt = schakelaar('toonGoed', T('Goede antwoord tonen na afloop'))
  const toonGoed = toonGoedOpt.keuze
  const geluidOpt = schakelaar('geluid', T('Geluid'))
  const geluid = geluidOpt.keuze
  const volumeRij = maakElement('label', 'teach3d-duur teach3d-volume')
  const volumeNaam = maakElement('span', '', T('Volume'))
  const volume = maakElement('input')
  volume.type = 'range'
  volume.min = '0'
  volume.max = '200'
  volume.step = '5'
  const volumeKey = baseSleutel + '_volume'
  const opgeslagenVolume = parseFloat(lees(volumeKey))
  volume.value = String(Number.isFinite(opgeslagenVolume) ? Math.min(200, Math.max(0, opgeslagenVolume)) : 100)
  const volumeWaarde = maakElement('span', 'teach3d-duur-waarde')
  function tekenVolume() {
    volumeWaarde.textContent = volume.value + '%'
    volume.disabled = !geluid.checked
    volumeRij.classList.toggle('teach3d-uit', !geluid.checked)
  }
  volume.addEventListener('input', () => {
    schrijf(volumeKey, volume.value)
    tekenVolume()
  })
  geluid.addEventListener('change', tekenVolume)
  tekenVolume()
  volumeRij.append(volumeNaam, volume, volumeWaarde)
  const timerOpt = schakelaar('timer', T('Timer'))
  const countdownOpt = schakelaar('countdown', T('Count-down'))
  // Een enkele modus bewaren voorkomt dat beide klokken tegelijk actief zijn.
  const klokKey = baseSleutel + '_klok'
  timerOpt.keuze.checked = lees(klokKey) === 'timer'
  countdownOpt.keuze.checked = lees(klokKey) === 'countdown'
  const minutenRij = maakElement('label', 'teach3d-minuten')
  const minuten = maakElement('input')
  minuten.type = 'number'
  minuten.min = '1'
  minuten.max = '90'
  minuten.step = '1'
  minuten.inputMode = 'numeric'
  const minutenKey = baseSleutel + '_minuten'
  const bewaarMinuten = () => {
    const n = Number(minuten.value)
    minuten.value = String(Number.isFinite(n) ? Math.min(90, Math.max(1, Math.round(n))) : 15)
    schrijf(minutenKey, minuten.value)
  }
  minuten.value = lees(minutenKey) || '15'
  bewaarMinuten()
  minutenRij.append(T('Minuten'), minuten)
  const klokOpties = maakElement('div', 'teach3d-opties-rij')
  klokOpties.append(timerOpt.rij, countdownOpt.rij, minutenRij)
  let vernieuwKlok = () => {}
  function kiesKlok(gekozen, andere, modus) {
    if (gekozen.checked) andere.checked = false
    schrijf(klokKey, gekozen.checked ? modus : '')
    minutenRij.hidden = !countdownOpt.keuze.checked
    vernieuwKlok()
  }
  timerOpt.keuze.addEventListener('change', () => kiesKlok(timerOpt.keuze, countdownOpt.keuze, 'timer'))
  countdownOpt.keuze.addEventListener('change', () => kiesKlok(countdownOpt.keuze, timerOpt.keuze, 'countdown'))
  minuten.addEventListener('change', () => { bewaarMinuten(); vernieuwKlok() })
  minutenRij.hidden = !countdownOpt.keuze.checked
  function tekenAntwoordOpties() {
    const aan = toonGoed.checked
    duurRij.hidden = !aan
    relatiefOpt.rij.hidden = !aan
  }
  toonGoed.addEventListener('change', tekenAntwoordOpties)
  tekenRelatief()
  tekenAntwoordOpties()

  const herhaalRij = maakElement('label', 'teach3d-duur teach3d-herhaal')
  const herhaalNaam = maakElement('span', '', T('Herhaling'))
  const herhaal = maakElement('select', 'teach3d-select')
  ;[
    ['geen', T('Geen herhaling')],
    ['interval', T('Intervaltraining')],
    ['fouten', T('Herhaal fouten')],
    ['1x', T('Herhaal 1x')],
    ['superfast', T('Super fast')],
  ].forEach(([val, label]) => {
    const o = maakElement('option', '', label)
    o.value = val
    herhaal.append(o)
  })
  const herhaalKey = baseSleutel + '_herhaal'
  try { const v = localStorage.getItem(herhaalKey); if (v) herhaal.value = v } catch {}
  if (!herhaal.value) herhaal.value = 'geen'
  herhaal.setAttribute('aria-label', T('Overhoormodus'))
  let vernieuwSnelleVraag = () => {}
  const snelRij = maakElement('label', 'teach3d-duur teach3d-snelheid')
  const snelOpties = maakElement('div', 'teach3d-opties-rij teach3d-snel-opties')
  const snelRelatief = schakelaar('superfastRelatief', T('Relatief'))
  const snelTijd = maakElement('input')
  snelTijd.type = 'range'
  snelTijd.min = '1'
  snelTijd.max = '2.5'
  snelTijd.step = '0.1'
  const snelKey = baseSleutel + '_superfastTijd'
  const opgeslagenSnel = parseFloat(lees(snelKey))
  snelTijd.value = String(Number.isFinite(opgeslagenSnel) ? Math.min(2.5, Math.max(1, opgeslagenSnel)) : 1.5)
  const snelWaarde = maakElement('span', 'teach3d-duur-waarde')
  const tekenSnelheid = () => {
    snelOpties.hidden = herhaal.value !== 'superfast'
    snelWaarde.textContent = snelTijd.value + ' s'
  }
  snelRij.append(maakElement('span', '', T('Antwoordtijd')), snelTijd, snelWaarde)
  snelOpties.append(snelRij, snelRelatief.rij)
  snelRelatief.keuze.addEventListener('change', () => vernieuwSnelleVraag())
  snelTijd.addEventListener('input', () => {
    schrijf(snelKey, snelTijd.value)
    tekenSnelheid()
    vernieuwSnelleVraag()
  })
  herhaal.addEventListener('change', () => {
    schrijf(herhaalKey, herhaal.value)
    tekenSnelheid()
    vernieuwSnelleVraag()
  })
  tekenSnelheid()
  herhaalRij.append(herhaalNaam, herhaal)

  const stats = maakElement('details', 'teach3d-stats')
  const statsSamenvatting = maakElement('summary', '', T('Statistieken per vraag'))
  const statsKop = maakElement('div', 'teach3d-stats-kop')
  const statsBereik = maakElement('select', 'teach3d-select teach3d-stats-select teach3d-stats-bereik')
  ;[['alles', T('Alle dagen')], ['sessie', T('Deze sessie')]].forEach(([waarde, label]) => {
    const o = maakElement('option', '', label)
    o.value = waarde
    statsBereik.append(o)
  })
  statsBereik.setAttribute('aria-label', T('Bereik tellingen'))
  const statsFilter = maakElement('select', 'teach3d-select teach3d-stats-select teach3d-stats-filter')
  ;[
    ['alles', T('Alle vragen')],
    ['fouten', T('Met fouten')],
    ['goed', T('Goed beantwoord')],
    ['open', T('Nog niet beantwoord')],
    ['meer-fout', T('Meer fout dan goed')],
    ['meer-goed', T('Meer goed dan fout')],
  ].forEach(([waarde, label]) => {
    const o = maakElement('option', '', label)
    o.value = waarde
    statsFilter.append(o)
  })
  statsFilter.setAttribute('aria-label', T('Filter vragen'))
  const statsSorteer = maakElement('select', 'teach3d-select teach3d-stats-select teach3d-stats-sorteer')
  ;[
    ['fout', T('Vaakst fout')],
    ['goed', T('Vaakst goed')],
    ['totaal', T('Meest beantwoord')],
    ['percentage', T('Best percentage')],
    ['vraag', T('Vraag (alfabetisch)')],
    ['bekend', T('Had ik geweten')],
    ['onbekend', T('Had ik niet geweten')],
  ].forEach(([waarde, label]) => {
    const o = maakElement('option', '', label)
    o.value = waarde
    statsSorteer.append(o)
  })
  statsSorteer.setAttribute('aria-label', T('Sorteren op'))
  const statsRichting = maakElement('select', 'teach3d-select teach3d-stats-select teach3d-stats-richting')
  ;[['desc', T('Aflopend')], ['asc', T('Oplopend')]].forEach(([waarde, label]) => {
    const o = maakElement('option', '', label)
    o.value = waarde
    statsRichting.append(o)
  })
  statsRichting.setAttribute('aria-label', T('Volgorde'))
  const statsZoek = maakElement('input', 'teach3d-stats-zoek')
  statsZoek.type = 'search'
  statsZoek.placeholder = T('Zoek vraag of antwoord')
  statsZoek.setAttribute('aria-label', T('Zoek vraag of antwoord'))
  const statsWis = maakKnop('teach3d-link teach3d-stats-wis', T('Tellingen wissen'), () => {
    if (window.confirm(T('Weet je zeker dat je alle tellingen wilt wissen?'))) {
      wisStats()
      tekenStatistieken()
    }
  })
  const statsAantal = maakElement('span', 'teach3d-stats-aantal')
  statsKop.append(statsBereik, statsFilter, statsSorteer, statsRichting, statsZoek, statsWis, statsAantal)

  const statsTabel = maakElement('table', 'teach3d-stats-tabel')
  const statsKopRij = maakElement('tr')
  ;[T('Vraag'), T('Goed'), T('Fout'), T('Gemist'), T('Totaal'), T('Percentage')].forEach(tekst => {
    const th = maakElement('th', '', tekst)
    th.scope = 'col'
    statsKopRij.append(th)
  })
  const vastKey = baseSleutel + '_vraagVast'
  const studieKoppen = [['Had ik geweten', 'bekend'], ['Had ik niet geweten', 'onbekend']].map(([tekst, veld]) => {
    const th = maakElement('th', 'teach3d-stats-kennis')
    th.scope = 'col'
    th.dataset.veld = veld
    th.dataset.label = tekst
    const knop = maakKnop('teach3d-stats-sorteerknop', T(tekst), () => {
      if (statsSorteer.value === veld) statsRichting.value = statsRichting.value === 'asc' ? 'desc' : 'asc'
      else { statsSorteer.value = veld; statsRichting.value = 'desc' }
      tekenStatistieken()
    })
    knop.setAttribute('aria-label', T(tekst) + ' — ' + T('Sorteren op'))
    knop.title = knop.getAttribute('aria-label')
    knop.append(maakElement('span', 'teach3d-stats-sorteerpijl'))
    th.append(knop)
    statsKopRij.append(th)
    return th
  })
  let vraagVast = lees(vastKey) === '1'
  const vraagSlot = maakKnop('teach3d-vraag-slot', '', () => {
    vraagVast = !vraagVast
    schrijf(vastKey, vraagVast ? '1' : '0')
    tekenSlot()
  })
  function tekenSlot() {
    statsTabel.classList.toggle('teach3d-vraag-vast', vraagVast)
    vraagSlot.textContent = vraagVast ? '🔒' : '🔓'
    vraagSlot.setAttribute('aria-pressed', String(vraagVast))
    vraagSlot.setAttribute('aria-label', T(vraagVast ? 'Vraagkolom losmaken' : 'Vraagkolom vastzetten'))
    vraagSlot.title = T(vraagVast ? 'Vraagkolom losmaken' : 'Vraagkolom vastzetten')
  }
  statsKopRij.firstElementChild.append(vraagSlot)
  tekenSlot()
  const statsVerwijderKop = maakElement('th')
  statsVerwijderKop.scope = 'col'
  statsVerwijderKop.setAttribute('aria-label', T('Vraag verwijderen'))
  statsKopRij.append(statsVerwijderKop)
  const statsThead = maakElement('thead')
  statsThead.append(statsKopRij)
  const statsBody = maakElement('tbody')
  const mobieleTabel = window.matchMedia('(max-width: 600px)')
  statsTabel.append(statsThead, statsBody)
  const statsLijst = maakElement('div', 'teach3d-stats-lijst')
  statsLijst.append(statsTabel)
  stats.append(statsSamenvatting, statsKop, statsLijst)

  let geselecteerdeIndex = -1
  function verwijderVraag(index) {
    const bron = eigenVragen || STANDAARD_VRAGEN
    if (bron.length <= 1 || !bron[index]) return
    eigenVragen = bron.filter((_, i) => i !== index)
    eigenTekst = vragenNaarTekst(eigenVragen)
    schrijf(tekstKey(tabId(actief)), eigenTekst)
    geselecteerdeIndex = -1
    tekenKaart()
    tekenStatistieken()
    herstartNaWijziging()
  }
  statsBody.addEventListener('click', e => {
    const knop = e.target.closest('.teach3d-stats-verwijderknop')
    if (knop) {
      e.stopPropagation()
      verwijderVraag(Number(knop.closest('tr').dataset.index))
      return
    }
    const tr = e.target.closest('tr')
    if (!tr) return
    statsBody.querySelectorAll('tr.is-geselecteerd').forEach(r => r.classList.remove('is-geselecteerd'))
    tr.classList.add('is-geselecteerd')
    geselecteerdeIndex = Number(tr.dataset.index)
  })
  const maakRegelNormaal = e => {
    if (e.target.closest('.teach3d-stats-verwijderknop')) return
    const tr = e.target.closest('tr.is-geselecteerd')
    if (!tr) return
    tr.classList.remove('is-geselecteerd')
    geselecteerdeIndex = -1
  }
  statsBody.addEventListener('dblclick', maakRegelNormaal)
  let vorigeRijTik = null, vorigeRijTijd = 0
  statsBody.addEventListener('click', e => {
    if (e.pointerType !== 'touch' || e.target.closest('.teach3d-stats-verwijderknop')) return
    const tr = e.target.closest('tr')
    const nu = Date.now()
    if (tr && vorigeRijTik === tr && nu - vorigeRijTijd < 360) {
      e.preventDefault()
      maakRegelNormaal(e)
      vorigeRijTik = null
      vorigeRijTijd = 0
    } else {
      vorigeRijTik = tr
      vorigeRijTijd = nu
    }
  })

  function statistiekRijen() {
    const tellingen = statsBereik.value === 'sessie' ? leesSessieStats() : leesStats()
    const vragen = eigenVragen || STANDAARD_VRAGEN
    const zoek = statsZoek.value.trim().toLocaleLowerCase('nl')
    const rijen = vragen.map((q, i) => {
      const t = tellingen[keyVraagGlobaal(q)] || {}
      const goedAantal = t.goed || 0
      const foutAantal = t.fout || 0
      const gemistAantal = t.gemist || 0
      const totaal = goedAantal + foutAantal + gemistAantal
      return {
        q, i, goed: goedAantal, fout: foutAantal, gemist: gemistAantal, totaal,
        bekend: t.bekend || 0, onbekend: t.onbekend || 0,
        percentage: totaal ? Math.round(goedAantal / totaal * 100) : -1,
      }
    }).filter(r => {
      const filter = statsFilter.value
      if (filter === 'fouten' && !r.fout) return false
      if (filter === 'goed' && !r.goed) return false
      if (filter === 'open' && r.totaal) return false
      if (filter === 'meer-fout' && r.fout <= r.goed) return false
      if (filter === 'meer-goed' && r.goed <= r.fout) return false
      if (!zoek) return true
      return [r.q.vraag, r.q.goed, ...r.q.antwoorden].join(' ').toLocaleLowerCase('nl').includes(zoek)
    })
    const veld = statsSorteer.value
    const richting = statsRichting.value === 'asc' ? 1 : -1
    rijen.sort((a, b) => {
      const verschil = veld === 'vraag'
        ? a.q.vraag.localeCompare(b.q.vraag, 'nl')
        : a[veld] - b[veld]
      return verschil ? verschil * richting : a.i - b.i
    })
    return rijen
  }
  function tekenStatistieken() {
    const heeftStudie = lees(statsSleutel() + '_studie') === '1' || Object.values(leesStats()).some(t => t.bekend || t.onbekend)
    studieKoppen.forEach(th => {
      const veld = th.dataset.veld
      th.hidden = !heeftStudie
      const actief = statsSorteer.value === veld
      th.setAttribute('aria-sort', actief ? (statsRichting.value === 'asc' ? 'ascending' : 'descending') : 'none')
      const knop = th.querySelector('.teach3d-stats-sorteerknop')
      knop.setAttribute('aria-pressed', String(actief))
    })
    for (const o of statsSorteer.options) if (['bekend', 'onbekend'].includes(o.value)) o.hidden = !heeftStudie
    if (!heeftStudie && ['bekend', 'onbekend'].includes(statsSorteer.value)) statsSorteer.value = 'fout'
    if (teach3dPlus && stats.open) schrijf(statsSleutel() + '_opgebouwd', '1')
    toonLijstVolgorde()
    const vragen = eigenVragen || STANDAARD_VRAGEN
    const rijen = statistiekRijen()
    statsBody.replaceChildren()
    for (const r of rijen) {
      const tr = maakElement('tr')
      tr.dataset.index = String(r.i)
      if (r.i === geselecteerdeIndex) tr.classList.add('is-geselecteerd')
      const vraagCel = maakElement('td', 'teach3d-stats-vraag')
      const vraagTekst = maakElement('span', 'teach3d-stats-vraagtekst', r.q.vraag)
      const antwoord = maakElement('small', 'teach3d-stats-antwoord', T('Juist: {antwoord}', { antwoord: r.q.antwoorden[r.q.goed] }))
      vraagCel.append(vraagTekst, antwoord)
      tr.append(
        vraagCel,
        maakElement('td', 'teach3d-stats-goed', String(r.goed)),
        maakElement('td', 'teach3d-stats-fout', String(r.fout)),
        maakElement('td', 'teach3d-stats-gemist', String(r.gemist)),
        maakElement('td', '', String(r.totaal)),
        maakElement('td', '', r.percentage < 0 ? 'n/a' : r.percentage + '%'),
      )
      for (const veld of heeftStudie ? ['bekend', 'onbekend'] : []) {
        const cel = maakElement('td', 'teach3d-stats-kennis', String(r[veld]))
        cel.hidden = !heeftStudie
        tr.append(cel)
      }
      const verwijderCel = maakElement('td', 'teach3d-stats-verwijder')
      if (vragen.length > 1) {
        const knop = maakElement('button', 'teach3d-stats-verwijderknop', '×')
        knop.type = 'button'
        knop.setAttribute('aria-label', T('Vraag uit lijst verwijderen'))
        if (mobieleTabel.matches) vraagTekst.append(knop)
        else verwijderCel.append(knop)
      }
      tr.append(verwijderCel)
      statsBody.append(tr)
    }
    statsAantal.textContent = T('{n} vragen', { n: rijen.length })
  }
  stats.addEventListener('toggle', () => {
    if (teach3dPlus && stats.open) schrijf(statsSleutel() + '_opgebouwd', '1')
    toonLijstVolgorde()
  })
  ;[statsBereik, statsFilter, statsSorteer, statsRichting].forEach(s => s.addEventListener('change', tekenStatistieken))
  statsZoek.addEventListener('input', tekenStatistieken)
  const tekenNaDraaien = () => {
    if (widget.isConnected) tekenStatistieken()
    else mobieleTabel.removeEventListener('change', tekenNaDraaien)
  }
  mobieleTabel.addEventListener('change', tekenNaDraaien)
  tekenStatistieken()

  const groepA = maakElement('div', 'teach3d-groep teach3d-groep-a')
  const rijA = maakElement('div', 'teach3d-opties-rij')
  rijA.append(randomOpt.rij, lijstVolgordeOpt.rij, alleenFoutenOpt.rij, herhaalRij)
  groepA.append(rijA, snelOpties)

  const groepB = maakElement('div', 'teach3d-groep teach3d-groep-b')
  const rijB1 = maakElement('div', 'teach3d-opties-rij')
  rijB1.append(toonGoedOpt.rij, geluidOpt.rij, volumeRij)
  const rijB2 = maakElement('div', 'teach3d-opties-rij')
  rijB2.append(duurRij, relatiefOpt.rij)
  groepB.append(rijB1, rijB2, klokOpties)

  const groepC = maakElement('section', 'teach3d-groep teach3d-groep-c')
  const tekstKop = maakElement('h3', 'teach3d-studieweergave-kop')
  const tekstToggle = maakKnop('teach3d-tekstweergave-toggle', T('Tekst weergave'), e => {
    if (e.detail > 1) return
    zetTekstweergaveDicht(!tekstInhoud.hidden)
  })
  // Keep the accessible name stable even when the visual heading is uppercased
  // and includes the open/closed chevron.
  tekstToggle.setAttribute('aria-label', T('Tekst weergave'))
  tekstToggle.setAttribute('aria-expanded', 'true')
  tekstKop.append(tekstToggle)
  const tekstInhoud = maakElement('div', 'teach3d-tekstweergave-inhoud')
  groepC.append(tekstKop, tekstInhoud)
  function zetTekstweergaveDicht(dicht) {
    tekstInhoud.hidden = dicht
    groepC.classList.toggle('is-dicht', dicht)
    tekstToggle.setAttribute('aria-expanded', String(!dicht))
  }
  bijDubbelklik(groepC, e => {
    if (e.target.closest('input, button, select, textarea')) return
    zetTekstweergaveDicht(!tekstInhoud.hidden)
  })
  const studieSlider = (id, label, min, max, begin, suffix) => {
    const rij = maakElement('label', 'teach3d-duur teach3d-studieweergave-rij')
    const tekst = maakElement('span', '', T(label))
    const input = maakElement('input')
    input.type = 'range'; input.min = String(min); input.max = String(max); input.step = '1'
    const sleutel = baseSleutel + '_' + id
    const bewaard = lees(sleutel)
    const opgeslagen = Number(bewaard)
    input.value = String(bewaard !== '' && Number.isFinite(opgeslagen) && opgeslagen >= min ? Math.min(max, opgeslagen) : begin)
    const waarde = maakElement('output', 'teach3d-duur-waarde')
    const teken = () => { waarde.value = input.value + (typeof suffix === 'function' ? suffix(Number(input.value)) : suffix); waarde.textContent = waarde.value }
    input.addEventListener('input', () => {
      schrijf(sleutel, input.value)
      teken()
      pasTekstgroottesToe(widget)
      pasTekstgroottesToe(document.querySelector('.teach3d-scherm[open]'))
    })
    teken()
    rij.append(tekst, input, waarde)
    return rij
  }
  tekstInhoud.append(
    studieSlider('studieKnopPx', 'Tekstgrootte knoppen', 14, 64, 22, ' px'),
    studieSlider('studieVraagPx', 'Tekstgrootte vraag', 18, 136, 32, ' px'),
    studieSlider('tekstSchaduw', 'Schaduwsterkte', 0, 100, 30, '%'),
    studieSlider('tekstSchaduwRichting', 'Schaduwrichting', 0, 360, 180, hoek => '° ' + ['↑','↗','→','↘','↓','↙','←','↖'][Math.round(hoek / 45) % 8]),
    studieSlider('tekstSchaduwAfstand', 'Schaduwafstand', 0, 24, 2, ' px'),
    studieSlider('tekst3dVraag', '3D-effect vraagtekst', 0, 100, 0, '%'),
    studieSlider('tekst3dAntwoord', '3D-effect antwoordtekst', 0, 100, 0, '%'),
  )

  opties.append(stats, groepA, groepB, ...(teach3dPlus ? [groepC] : []))
  if (!teach3dPlus) {
    opties.hidden = true
    random.checked = false
    lijstVolgorde.checked = false
    alleenFouten.checked = false
    toonGoed.checked = false
    relatief.checked = false
    geluid.checked = false
    timerOpt.keuze.checked = false
    countdownOpt.keuze.checked = false
    herhaal.value = 'geen'
    goedDuur = 0.65
  }
  widget.append(tabs, kaart, ...(teach3dPlus ? [studieKnop] : []), acties, opties)
  c.replaceChildren(widget)
  tekenTabs()
  tekenKaart()

  let studieAudioCtx
  function speelStudieGeluid(soort) {
    if (!geluid.checked || Number(volume.value) === 0) return
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return
      studieAudioCtx = studieAudioCtx || new Ctx()
      if (studieAudioCtx.state === 'suspended') studieAudioCtx.resume().catch(() => {})
      const ctx = studieAudioCtx
      const now = ctx.currentTime + 0.01
      const niveau = 0.16 * Number(volume.value) / 100
      const noot = (freq, start, duur, type, sterkte, totFreq = freq) => {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = type
        o.frequency.setValueAtTime(freq, now + start)
        if (totFreq !== freq) o.frequency.exponentialRampToValueAtTime(totFreq, now + start + duur)
        g.gain.setValueAtTime(0.0001, now + start)
        g.gain.exponentialRampToValueAtTime(Math.max(0.0001, niveau * sterkte), now + start + 0.015)
        g.gain.exponentialRampToValueAtTime(0.0001, now + start + duur)
        o.connect(g); g.connect(ctx.destination)
        o.start(now + start); o.stop(now + start + duur + 0.02)
      }
      if (soort === 'start') {
        // Korte triomffanfare: C - E - G - hoog C met een glinsterende noot erover.
        noot(523.25, 0, 0.17, 'triangle', 1)
        noot(659.25, 0.11, 0.17, 'triangle', 1)
        noot(783.99, 0.22, 0.19, 'triangle', 1)
        noot(1046.5, 0.33, 0.5, 'triangle', 1)
        noot(1567.98, 0.36, 0.55, 'sine', 0.42)
      } else if (soort === 'oefen') {
        // Korte, lichte triomf voor het oefenen: G - C - E met een glinster erover.
        noot(392, 0, 0.12, 'triangle', 0.85)
        noot(523.25, 0.09, 0.14, 'triangle', 0.95)
        noot(659.25, 0.18, 0.26, 'triangle', 1)
        noot(1318.5, 0.22, 0.34, 'sine', 0.3)
      } else if (soort === 'antwoord') {
        // Speelse opwaartse plip met een klein sterretje erboven.
        noot(523.25, 0, 0.12, 'sine', 0.36, 830.61)
        noot(1046.5, 0.08, 0.2, 'sine', 0.26)
      } else {
        // Warme "vastgeklikt"-bevestiging, zonder scherpe klik.
        noot(392, 0, 0.09, 'sine', 0.32)
        noot(523.25, 0.06, 0.16, 'sine', 0.45)
      }
    } catch {}
  }

  function openStudie() {
    if (document.querySelector('.teach3d-scherm[open]')) return
    // Leg de huidige tabelvolgorde vast; beoordelingen veranderen deze ronde niet.
    const vragen = !random.checked && lijstVolgorde.checked && heeftStatistiektabel()
      ? statistiekRijen().map(r => r.q) : [...(eigenVragen || standaardVragen())]
    if (random.checked) for (let i = vragen.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[vragen[i], vragen[j]] = [vragen[j], vragen[i]]
    }
    let index = 0, maxIndex = 0, beoordelen = false, bekend = 0, onbekend = 0, beoordeeld = false, eenKeer = false
    const beantwoord = new Set()
    const kennisUit = lees(statsSleutel() + '_studieBeoordelen') === '0'
    const eenKeerUit = lees(statsSleutel() + '_studieEenKeer') !== '1'
    let antwoordGeluidAan = lees(statsSleutel() + '_studieAntwoordGeluid') !== '0'
    const scherm = maakElement('dialog', 'teach3d-scherm teach3d-studie teach3d-studie-instellingen')
    scherm.classList.add('teach3d-plus')
    pasTekstgroottesToe(scherm)
    scherm.setAttribute('aria-label', T('Studie modus'))
    scherm.setAttribute('data-geen-swipe', '')
    const balk = maakElement('header', 'teach3d-balk')
    const voortgang = maakElement('span', 'teach3d-voortgang')
    const score = maakElement('span', 'teach3d-studie-score')
    const sluit = maakKnop('teach3d-sluit', '×', () => scherm.close())
    sluit.setAttribute('aria-label', T('Sluiten'))
    const beoordelingUit = maakKnop('teach3d-sluit teach3d-studie-beoordeling-uit', beoordelen ? '⊘' : '⊕', () => {
      beoordelen = !beoordelen
      beoordelingUit.textContent = beoordelen ? '⊘' : '⊕'
      beoordelingUit.title = T(beoordelen ? 'Kennisbeoordeling uitzetten' : 'Kennisbeoordeling aanzetten')
      beoordelingUit.setAttribute('aria-label', beoordelingUit.title)
      beoordelingUit.setAttribute('aria-pressed', String(beoordelen))
      score.textContent = ''
      schrijf(statsSleutel() + '_studieBeoordelen', beoordelen ? '1' : '0')
      schrijf(statsSleutel() + '_studie', '1')
      if (!beoordelen && antwoorden.classList.contains('teach3d-studie-beoordelen')) { beantwoord.add(index); gaNaar(index + 1) }
    })
    beoordelingUit.type = 'button'
    beoordelingUit.title = T(beoordelen ? 'Kennisbeoordeling uitzetten' : 'Kennisbeoordeling aanzetten')
    beoordelingUit.setAttribute('aria-label', beoordelingUit.title)
    beoordelingUit.setAttribute('aria-pressed', String(beoordelen))
    const geluidUit = maakKnop('teach3d-sluit teach3d-studie-geluid-uit', antwoordGeluidAan ? '🔊' : '🔇', () => {
      antwoordGeluidAan = !antwoordGeluidAan
      geluidUit.textContent = antwoordGeluidAan ? '🔊' : '🔇'
      geluidUit.title = T(antwoordGeluidAan ? 'Antwoordgeluid uitzetten' : 'Antwoordgeluid aanzetten')
      geluidUit.setAttribute('aria-label', geluidUit.title)
      geluidUit.setAttribute('aria-pressed', String(antwoordGeluidAan))
      schrijf(statsSleutel() + '_studieAntwoordGeluid', antwoordGeluidAan ? '1' : '0')
    })
    geluidUit.type = 'button'
    geluidUit.title = T(antwoordGeluidAan ? 'Antwoordgeluid uitzetten' : 'Antwoordgeluid aanzetten')
    geluidUit.setAttribute('aria-label', geluidUit.title)
    geluidUit.setAttribute('aria-pressed', String(antwoordGeluidAan))
    const eenKeerKnop = maakKnop('teach3d-sluit teach3d-studie-eenkeer-uit', eenKeer ? '⚡' : '🪜', () => {
      eenKeer = !eenKeer
      eenKeerKnop.textContent = eenKeer ? '⚡' : '🪜'
      eenKeerKnop.title = T(eenKeer ? 'Gefasseerd aanzetten' : 'Antwoord in 1x aanzetten')
      eenKeerKnop.setAttribute('aria-label', eenKeerKnop.title)
      eenKeerKnop.setAttribute('aria-pressed', String(eenKeer))
      schrijf(statsSleutel() + '_studieEenKeer', eenKeer ? '1' : '0')
      toon()
    })
    eenKeerKnop.type = 'button'
    eenKeerKnop.title = T(eenKeer ? 'Gefasseerd aanzetten' : 'Antwoord in 1x aanzetten')
    eenKeerKnop.setAttribute('aria-label', eenKeerKnop.title)
    eenKeerKnop.setAttribute('aria-pressed', String(eenKeer))
    balk.append(maakElement('strong', '', T('Studie modus')), voortgang, score, sluit, beoordelingUit, geluidUit, eenKeerKnop)
    const quiz = maakElement('section', 'teach3d-quiz')
    const vak = maakElement('div', 'teach3d-vraagvak')
    const vraag = maakElement('h2', 'teach3d-vraag')
    vraag.tabIndex = -1
    vak.append(vraag)
    const antwoorden = maakElement('div', 'teach3d-antwoorden teach3d-studie-antwoorden')
    quiz.append(vak, antwoorden)
    scherm.append(balk, quiz)
    const navigatie = maakElement('div', 'teach3d-studie-navigatie')
    const vorige = maakKnop('teach3d-studie-navknop', '←', () => gaNaar(index - 1))
    vorige.setAttribute('aria-label', T('Vorige vraag'))
    const volgende = maakKnop('teach3d-studie-navknop', '→', () => gaNaar(index + 1))
    volgende.setAttribute('aria-label', T('Volgende vraag'))
    navigatie.append(vorige, volgende)
    function gaNaar(nieuweIndex) {
      index = nieuweIndex
      if (index > maxIndex) maxIndex = index
      toon()
    }
    function toon() {
      scherm.classList.remove('teach3d-studie-instellingen')
      beoordeeld = false
      antwoorden.classList.remove('teach3d-studie-beoordelen')
      antwoorden.replaceChildren()
      voortgang.textContent = index < vragen.length ? T('Vraag {n} van {totaal}', { n: index + 1, totaal: vragen.length }) : ''
      beoordelingUit.textContent = beoordelen ? '⊘' : '⊕'
      beoordelingUit.title = T(beoordelen ? 'Kennisbeoordeling uitzetten' : 'Kennisbeoordeling aanzetten')
      beoordelingUit.setAttribute('aria-label', beoordelingUit.title)
      beoordelingUit.setAttribute('aria-pressed', String(beoordelen))
      score.textContent = beoordelen ? T('{bekend} had ik geweten · {onbekend} had ik niet geweten', { bekend, onbekend }) : ''
      vorige.disabled = index <= 0
      volgende.disabled = index >= maxIndex
      if (index >= vragen.length) {
        vraag.textContent = T(vragen.length ? 'Studie afgerond' : 'Geen vragen in deze selectie')
        antwoorden.append(maakKnop('teach3d-antwoord', T('Sluiten'), () => scherm.close()))
      } else {
        const huidig = index
        const q = vragen[huidig]
        vraag.textContent = q.vraag
        if (beantwoord.has(huidig)) {
          const antwoord = maakKnop('teach3d-antwoord teach3d-studie-onthuld', q.antwoorden[q.goed], () => { if (antwoordGeluidAan) speelStudieGeluid('antwoord'); gaNaar(huidig + 1) })
          antwoorden.append(antwoord)
        } else {
          let onthuld = eenKeer
          const antwoord = maakKnop('teach3d-antwoord', eenKeer ? q.antwoorden[q.goed] : T('Toon antwoord'), () => {
            beantwoord.add(huidig)
            if (antwoordGeluidAan) speelStudieGeluid('antwoord')
            if (!eenKeer && !onthuld) {
              onthuld = true
              antwoord.textContent = q.antwoorden[q.goed]
              antwoord.classList.remove('teach3d-studie-verborgen')
              antwoord.classList.add('teach3d-studie-onthuld')
              if (!beoordelen) return
            } else if (eenKeer || !beoordelen) {
              gaNaar(huidig + 1)
              return
            }
            antwoord.disabled = true
            antwoorden.classList.add('teach3d-studie-beoordelen')
            const keuzes = maakElement('div', 'teach3d-studie-keuzes')
            const registreer = veld => {
              if (beoordeeld) return
              beoordeeld = true
              const key = keyVraagGlobaal(q)
              const alles = leesStats(), sessie = leesSessieStats()
              for (const telling of [alles, sessie]) {
                telling[key] = { ...telling[key], [veld]: (telling[key]?.[veld] || 0) + 1 }
              }
              schrijf(statsSleutel(), JSON.stringify(alles))
              SESSIE_STATS.set(statsSleutel(), sessie)
              if (veld === 'bekend') bekend++; else onbekend++
              tekenStatistieken()
              gaNaar(huidig + 1)
            }
            keuzes.append(
              maakKnop('teach3d-antwoord', T('Had ik geweten'), () => registreer('bekend')),
              maakKnop('teach3d-antwoord', T('Had ik niet geweten'), () => registreer('onbekend')),
            )
            antwoorden.insertBefore(keuzes, navigatie)
            keuzes.firstElementChild.focus({ preventScroll: true })
          })
          if (!eenKeer) {
            antwoord.classList.add('teach3d-studie-verborgen')
            antwoord.replaceChildren(maakElement('span', 'teach3d-studie-toon-tekst', T('Toon antwoord')))
          }
          antwoorden.append(antwoord)
        }
      }
      antwoorden.append(navigatie)
      vraag.focus({ preventScroll: true })
      quiz.scrollTop = 0
    }
    {
      vraag.textContent = T('Studie-instellingen')
      const startWrap = maakElement('div', 'teach3d-studie-startvragen')
      let kiesBeoordelen = !kennisUit
      let kiesEenKeer = !eenKeerUit
      const maakRij = (tekst, beginWaarde, zet, neeTekst = 'Nee') => {
        const sectie = maakElement('div', 'teach3d-studie-startvraag')
        sectie.append(maakElement('p', 'teach3d-studie-startvraag-tekst', T(tekst)))
        const keuzes = maakElement('div', 'teach3d-studie-keuzes')
        const ja = maakKnop('teach3d-antwoord', T('Ja'), () => { zet(true); markeer(ja, nee); speelStudieGeluid('keuze') })
        const nee = maakKnop('teach3d-antwoord', T(neeTekst), () => { zet(false); markeer(nee, ja); speelStudieGeluid('keuze') })
        const markeer = (aan, uit) => {
          aan.dataset.kies = '1'; aan.setAttribute('aria-pressed', 'true')
          uit.dataset.kies = '0'; uit.setAttribute('aria-pressed', 'false')
        }
        markeer(beginWaarde ? ja : nee, beginWaarde ? nee : ja)
        keuzes.append(ja, nee)
        sectie.append(keuzes)
        return sectie
      }
      startWrap.append(
        maakRij('Wil je je kennislevel aanduiden?', kiesBeoordelen, v => { kiesBeoordelen = v }),
        maakRij('Wil je het antwoord in 1x tonen?', kiesEenKeer, v => { kiesEenKeer = v }, 'Gefasseerd'),
      )
      const start = maakKnop('teach3d-antwoord teach3d-studie-startknop', '\u{1F3C1} ' + T('Start studeren'), () => {
        start.setAttribute('aria-label', T('Start studeren'))
        speelStudieGeluid('start')
        beoordelen = kiesBeoordelen
        eenKeer = kiesEenKeer
        schrijf(statsSleutel() + '_studieBeoordelen', beoordelen ? '1' : '0')
        schrijf(statsSleutel() + '_studieEenKeer', eenKeer ? '1' : '0')
        schrijf(statsSleutel() + '_studie', '1')
        tekenStatistieken()
        toon()
      })
      start.setAttribute('aria-label', T('Start studeren'))
      startWrap.append(start)
      antwoorden.append(startWrap)
    }
    scherm.addEventListener('close', () => { scherm.remove(); tekenStatistieken(); studieKnop.focus() }, { once: true })
    document.body.append(scherm)
    scherm.showModal()
  }

  function toonBron(i) {
    if (document.querySelector('.teach3d-scherm[open]')) return
    const bron = maakElement('dialog', 'teach3d-scherm teach3d-bron')
    bron.setAttribute('aria-label', T('Oorspronkelijke lijst'))
    bron.setAttribute('data-geen-swipe', '')
    const kop = maakElement('header', 'teach3d-bron-balk')
    const titel = maakElement('strong', '', lijstNaam(i))
    const split = maakKnop('teach3d-link', 'Split up', () => {})
    split.disabled = true
    split.title = T('Volgt later')
    const sluit = maakKnop('teach3d-sluit', '×', () => bron.close())
    sluit.setAttribute('aria-label', T('Sluiten'))
    kop.append(titel, split, sluit)
    const invoer = maakElement('textarea', 'teach3d-brontekst')
    invoer.readOnly = true
    invoer.spellcheck = false
    invoer.setAttribute('aria-label', T('Oorspronkelijke lijst'))
    invoer.value = leesTekst(i)
    bron.append(kop, invoer)
    bron.addEventListener('close', () => bron.remove(), { once: true })
    document.body.append(bron)
    bron.showModal()
  }

  function openQuiz(meteenImporteren) {
    if (document.querySelector('.teach3d-scherm[open]')) return
    let vraagStart = 0, vraagPauze = 0, pauzeVanaf = 0
    let positie = 0, goed = 0, fout = 0, gemist = 0, timer, bezig = false, lezing = 0, gepauzeerd = false
    let vraagTimer, vraagDeadline = 0, vraagResterend = 0
    vernieuwSnelleVraag = () => { planSnelleVraag(); tekenScore() }
    let ronde
    let klokInterval, klokStart = 0, klokPauzes = 0, klokPauzeVanaf = null, klokActief = false, tijdOp = false
    let herhaalPlan = new Map()
    herstartNaWijziging = () => startOpnieuw(false)
    const keyVraag = keyVraagGlobaal
    const scherm = maakElement('dialog', 'teach3d-scherm')
    scherm.classList.toggle('teach3d-plus', teach3dPlus)
    pasTekstgroottesToe(scherm)
    scherm.setAttribute('data-geen-swipe', '')
    scherm.setAttribute('aria-label', teach3dPlus ? '3Dteach plus' : '3Dteach')
    const balk = maakElement('header', 'teach3d-balk')
    const merk = maakElement(teach3dPlus ? 'button' : 'strong', 'teach3d-merk', teach3dPlus ? '3Dteach plus' : '3Dteach')
    if (teach3dPlus) {
      tekenTeach3dPlusLogo(merk)
      merk.type = 'button'
      merk.setAttribute('aria-label', T('Logo verbergen'))
      merk.setAttribute('aria-pressed', 'true')
      merk.addEventListener('click', () => {
        const verborgen = merk.classList.toggle('teach3d-logo-verborgen')
        merk.setAttribute('aria-label', T(verborgen ? 'Logo tonen' : 'Logo verbergen'))
        merk.setAttribute('aria-pressed', String(!verborgen))
        merk.querySelector('img').setAttribute('aria-hidden', String(verborgen))
      })
    }
    const voortgang = maakElement('span', 'teach3d-voortgang')
    const score = maakElement('span', 'teach3d-score')
    const scoreFout = maakElement('span', 'teach3d-score-fout')
    const scoreGoed = maakElement('span', 'teach3d-score-goed')
    const scoreGemist = maakElement('span', 'teach3d-score-gemist')
    score.append(scoreFout, document.createTextNode('    '), scoreGoed, scoreGemist)
    const importeer = maakKnop('teach3d-link', T('Lijst importeren'), toonImport)
    const pauzeKnop = maakKnop('teach3d-sluit teach3d-pauze', '⏸', () => {})
    pauzeKnop.setAttribute('aria-label', T('Pauze'))
    pauzeKnop.setAttribute('aria-pressed', 'false')
    const sluit = maakKnop('teach3d-sluit', '×', () => scherm.close())
    let klokVerborgen = false
    const tijd = maakKnop('teach3d-tijd', '', () => {
      klokVerborgen = !klokVerborgen
      tekenKlok()
    })
    const tijdWaarde = maakElement('span', 'teach3d-tijd-waarde')
    tijdWaarde.setAttribute('aria-hidden', 'true')
    tijd.append(tijdWaarde)
    tijd.hidden = true
    sluit.setAttribute('aria-label', T('Sluiten'))
    balk.append(merk, voortgang, score, importeer, pauzeKnop, tijd, sluit)

    const instelPaneel = maakElement('div', 'teach3d-instel')
    instelPaneel.hidden = true
    const instelTitel = maakElement('p', 'teach3d-instel-titel', T('Opties'))
    const instelSluit = maakKnop('teach3d-link teach3d-instel-sluit', T('Gereed'), () => sluitInstel())
    const instelKop = maakElement('div', 'teach3d-instel-kop')
    instelKop.append(instelTitel, instelSluit)
    instelPaneel.append(instelKop)
    function openInstel() {
      if (!teach3dPlus) return
      instelPaneel.hidden = false
      instelPaneel.insertBefore(opties, instelPaneel.firstChild.nextSibling)
      opties.classList.add('teach3d-opties-open')
    }
    function sluitInstel() {
      instelPaneel.hidden = true
      opties.classList.remove('teach3d-opties-open')
      widget.append(opties)
    }
    balk.addEventListener('dblclick', (e) => {
      if (e.target.closest('button, a, input, label')) return
      if (instelPaneel.hidden) openInstel(); else sluitInstel()
    })
    if (teach3dPlus) balk.title = T('Dubbelklik voor opties')

    const quiz = maakElement('section', 'teach3d-quiz')
    const vraagvak = maakElement('div', 'teach3d-vraagvak')
    const vraag = maakElement('h2', 'teach3d-vraag')
    vraag.tabIndex = -1
    const feedback = maakElement('p', 'teach3d-feedback')
    const woordVerdeling = maakElement('p', 'teach3d-woordverdeling')
    woordVerdeling.hidden = true
    feedback.setAttribute('role', 'status')
    vraagvak.append(vraag, woordVerdeling, feedback)
    const antwoorden = maakElement('div', 'teach3d-antwoorden')
    quiz.append(vraagvak, antwoorden)
    bijDubbelklik(quiz, () => {
      if (!bezig || !antwoorden.querySelector('.teach3d-pijl')) return
      zetPauze(true)
      woordVerdeling.textContent = T('Woordverdeling volgt via Split up.')
      woordVerdeling.hidden = false
    })

    const formulier = maakElement('form', 'teach3d-import')
    const titel = maakElement('h2', '', T('Lijst importeren'))
    const uitleg = maakElement('p', '', T('Zet één vraag per regel, met vier antwoorden tussen haakjes. Zet een ster achter het juiste antwoord.'))
    const voorbeeld = maakElement('code', '', 'Oo = (Nee)(Ja*)(Misschien)(Natuurlijk)')
    const tekstLabel = maakElement('label', '', T('Plak je vragenlijst'))
    const tekst = maakElement('textarea')
    tekst.maxLength = MAX_LIJST
    tekst.spellcheck = false
    tekstLabel.append(tekst)
    const bestand = maakElement('input')
    bestand.type = 'file'
    bestand.accept = '.txt,text/plain'
    bestand.hidden = true
    const status = maakElement('p', 'teach3d-import-status')
    status.setAttribute('role', 'status')
    const importActies = maakElement('div', 'teach3d-form-acties')
    const laden = maakElement('button', 'teach3d-actie', T('Lijst gebruiken'))
    laden.type = 'submit'
    importActies.append(
      laden,
      maakKnop('teach3d-link', T('Tekstbestand openen'), () => bestand.click()),
      maakKnop('teach3d-link', T('Standaardlijst gebruiken'), () => gebruikLijst('', undefined)),
    )
    const terug = maakKnop('teach3d-link', T('Terug naar oefenen'), () => {
      lezing++
      toonVraag()
    })
    formulier.append(titel, uitleg, voorbeeld, tekstLabel, bestand, status, importActies, terug)

    function gebruikLijst(invoer, nieuweVragen) {
      eigenTekst = invoer
      eigenVragen = nieuweVragen
      schrijf(tekstKey(tabId(actief)), invoer)
      tekenKaart()
      tekenTabs()
      tekenStatistieken()
      startOpnieuw(false)
    }

    function importeerTekst(invoer) {
      const resultaat = leesVragen(invoer)
      if (resultaat.fout) {
        const fouten = {
          leeg: 'Plak eerst een vragenlijst of open een tekstbestand.',
          groot: 'De vragenlijst is te groot. Gebruik maximaal 250.000 tekens.',
          regel: 'Regel {regel} klopt niet. Gebruik vier antwoorden en precies één ster.',
        }
        status.textContent = T(fouten[resultaat.fout], resultaat)
        return
      }
      gebruikLijst(invoer, resultaat.vragen)
    }

    formulier.addEventListener('submit', e => {
      e.preventDefault()
      lezing++
      importeerTekst(tekst.value)
    })
    bestand.addEventListener('change', async () => {
      const file = bestand.files[0]
      bestand.value = ''
      if (!file) return
      const nummer = ++lezing
      if (file.size > MAX_LIJST * 4) {
        status.textContent = T('De vragenlijst is te groot. Gebruik maximaal 250.000 tekens.')
        return
      }
      try {
        const inhoud = await file.text()
        if (nummer !== lezing || formulier.hidden || !scherm.open) return
        tekst.value = inhoud
        importeerTekst(inhoud)
      } catch {
        if (nummer === lezing) status.textContent = T('Het tekstbestand kon niet worden gelezen.')
      }
    })

    function toonImport() {
      if (bezig) return
      clearTimeout(vraagTimer)
      pauzeerKlok(true)
      if (gepauzeerd) zetPauze(false)
      clearTimeout(timer)
      wachtActie = null
      bezig = false
      quiz.hidden = true
      importeer.hidden = true
      pauzeKnop.hidden = true
      voortgang.hidden = true
      formulier.hidden = false
      tekst.value = eigenTekst
      status.textContent = ''
      terug.focus()
    }

    function tekenScore() {
      scoreFout.textContent = T('fout : {n}', { n: fout })
      scoreGoed.textContent = T('goed : {n}', { n: goed })
      scoreGemist.textContent = T('gemist : {n}', { n: gemist })
      scoreGemist.hidden = herhaal.value !== 'superfast' && gemist === 0
    }

    function startOpnieuw(importOpen = false) {
      clearTimeout(vraagTimer)
      gemist = 0
      clearInterval(klokInterval)
      klokActief = false
      tijdOp = false
      clearTimeout(timer)
      bezig = false
      wachtActie = null
      if (gepauzeerd) zetPauze(false)
      pauzeKnop.disabled = false
      // De zichtbare sorteervolgorde bij de start vastleggen. Nieuwe tellingen tijdens
      // het oefenen mogen de resterende vragen niet stilletjes herschikken.
      const bronvragen = !random.checked && lijstVolgorde.checked && heeftStatistiektabel()
        ? statistiekRijen().map(r => r.q)
        : eigenVragen || STANDAARD_VRAGEN
      const tellings = leesStats()
      ronde = alleenFouten.checked
        ? bronvragen.filter(q => (tellings[keyVraagGlobaal(q)]?.fout || 0) > 0)
        : [...bronvragen]
      if (!ronde.length) {
        feedback.textContent = T(alleenFouten.checked ? 'Je hebt nog geen fouten om te oefenen.' : 'Geen vragen in deze selectie')
        positie = 0
        goed = 0
        fout = 0
        tekenScore()
        quiz.hidden = false
        formulier.hidden = true
        antwoorden.replaceChildren()
        voortgang.textContent = ''
        vraag.textContent = T(alleenFouten.checked ? 'Alleen de fouten' : 'Zoals lijst nu staat')
        return
      }
      if (random.checked) {
        for (let i = ronde.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[ronde[i], ronde[j]] = [ronde[j], ronde[i]]
        }
      }
      herhaalPlan = new Map()
      const mode = herhaal.value
      if (mode === '1x') ronde.forEach(q => herhaalPlan.set(keyVraag(q), [0]))
      else if (mode === 'interval') ronde.forEach((q, i) => {
        const gaps = [2, 5, 10, 22].map(g => g + (i % 2))
        herhaalPlan.set(keyVraag(q), gaps)
      })
      // 'fouten' en 'geen' starten leeg
      positie = 0
      goed = 0
      fout = 0
      tekenScore()
      tekenStatistieken()
      klokStart = Date.now()
      klokPauzes = 0
      klokPauzeVanaf = null
      klokActief = !importOpen
      vernieuwKlok = tekenKlok
      tekenKlok()
      klokInterval = setInterval(tekenKlok, 200)
      if (importOpen) toonImport()
      else toonVraag()
    }

    function pauzeerKlok(aan) {
      if (!klokActief) return
      if (aan && klokPauzeVanaf === null) klokPauzeVanaf = Date.now()
      else if (!aan && klokPauzeVanaf !== null) {
        klokPauzes += Date.now() - klokPauzeVanaf
        klokPauzeVanaf = null
      }
    }

    function tekenKlok() {
      const aftellen = countdownOpt.keuze.checked
      tijd.hidden = !timerOpt.keuze.checked && !aftellen
      scherm.classList.toggle('teach3d-met-klok', !tijd.hidden)
      // Alleen de cijfers verbergen: de aanraakplek en de lopende klok blijven bestaan.
      tijd.classList.toggle('teach3d-tijd-verborgen', klokVerborgen)
      tijd.setAttribute('aria-pressed', String(!klokVerborgen))
      const benoemKlok = () => tijd.setAttribute('aria-label', klokVerborgen
        ? T('Klok tonen')
        : T(aftellen ? 'Count-down' : 'Timer') + ' ' + tijdWaarde.textContent + ' · ' + T('Klok verbergen'))
      benoemKlok()
      if (!klokActief) return
      const verstreken = Math.max(0, (klokPauzeVanaf ?? Date.now()) - klokStart - klokPauzes)
      const totaal = aftellen ? Math.max(0, Number(minuten.value) * 60000 - verstreken) : verstreken
      const seconden = aftellen ? Math.ceil(totaal / 1000) : Math.floor(totaal / 1000)
      tijdWaarde.textContent = String(Math.floor(seconden / 60)).padStart(2, '0') + ':' + String(seconden % 60).padStart(2, '0')
      benoemKlok()
      if (aftellen && totaal === 0 && !tijdOp) {
        tijdOp = true
        clearTimeout(timer)
        clearTimeout(vraagTimer)
        clearInterval(klokInterval)
        wachtActie = null
        toonVraag()
      }
    }

    function toonVraag() {
      clearTimeout(vraagTimer)
      woordVerdeling.hidden = true
      woordVerdeling.textContent = ''
      lezing++
      bezig = false
      wachtActie = null
      quiz.hidden = false
      importeer.hidden = true
      pauzeKnop.hidden = false
      importeer.disabled = gepauzeerd
      voortgang.hidden = false
      formulier.hidden = true
      feedback.textContent = gepauzeerd ? T('Gepauzeerd') : ''
      antwoorden.classList.toggle('teach3d-klaar', positie >= ronde.length)
      antwoorden.replaceChildren()
      if (tijdOp || positie >= ronde.length) {
        klokActief = false
        clearInterval(klokInterval)
        voortgang.textContent = ''
        vraag.textContent = T(tijdOp ? 'Tijd is om' : 'Ronde klaar')
        feedback.textContent = tijdOp
          ? T('{goed} goed · {fout} fout', { goed, fout })
          : T('{goed} van {totaal} goed', { goed, totaal: ronde.length })
        if (herhaal.value === 'superfast' || gemist > 0) {
          feedback.textContent = T('{goed} goed · {fout} fout · {gemist} gemist', { goed, fout, gemist })
        }
        antwoorden.append(maakKnop('teach3d-antwoord', T('Opnieuw oefenen'), () => startOpnieuw()))
        pauzeKnop.disabled = true
      } else {
        pauzeerKlok(gepauzeerd)
        pauzeKnop.disabled = false
        vraagStart = Date.now()
        vraagPauze = 0
        const huidige = ronde[positie]
        const vraagNummer = positie
        voortgang.textContent = T('Vraag {n} van {totaal}', { n: positie + 1, totaal: ronde.length })
        vraag.textContent = huidige.vraag
        huidige.antwoorden.forEach((antwoord, i) => {
          antwoorden.append(maakKnop('teach3d-antwoord', antwoord, e => {
            if (positie === vraagNummer) geefAntwoord(e.currentTarget, i === huidige.goed)
          }))
        })
      }
      vraag.focus({ preventScroll: true })
      quiz.scrollTop = 0
      planSnelleVraag()
    }

    function planSnelleVraag(ms = superFastDuur(ronde?.[positie], snelTijd.value, snelRelatief.keuze.checked)) {
      clearTimeout(vraagTimer)
      vraagResterend = ms
      if (herhaal.value !== 'superfast' || bezig || gepauzeerd || tijdOp || !ronde || positie >= ronde.length || !formulier.hidden) return
      vraagDeadline = Date.now() + ms
      vraagTimer = setTimeout(misVraag, ms)
    }

    function misVraag() {
      if (bezig || gepauzeerd || tijdOp || !scherm.open || positie >= ronde.length) return
      clearTimeout(vraagTimer)
      telBij(ronde[positie], null)
      gemist++
      tekenScore()
      tekenStatistieken()
      positie++
      toonVraag()
    }

    let audioCtx
    function speelGeluid(juist) {
      if (!geluid.checked || Number(volume.value) === 0) return
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext
        if (!Ctx) return
        audioCtx = audioCtx || new Ctx()
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
        const now = audioCtx.currentTime
        const master = audioCtx.createGain()
        master.connect(audioCtx.destination)
        master.gain.setValueAtTime(0.0001, now)
        master.gain.exponentialRampToValueAtTime(0.18 * Number(volume.value) / 100, now + 0.015)
        master.gain.exponentialRampToValueAtTime(0.0001, now + (juist ? 0.38 : 0.46))
        const notes = juist ? [659.25, 880, 1318.5] : [220, 174.61, 130.81]
        notes.forEach((freq, i) => {
          const o = audioCtx.createOscillator()
          const g = audioCtx.createGain()
          const f = audioCtx.createBiquadFilter()
          o.type = juist ? 'sine' : 'triangle'
          const t = now + i * (juist ? 0.055 : 0.09)
          o.frequency.setValueAtTime(freq, t)
          if (!juist) o.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.42)
          f.type = 'lowpass'
          f.frequency.setValueAtTime(juist ? 6000 : 700, t)
          f.Q.setValueAtTime(juist ? 2 : 5, t)
          g.gain.setValueAtTime(0.0001, t)
          g.gain.exponentialRampToValueAtTime(1, t + 0.012)
          g.gain.exponentialRampToValueAtTime(0.0001, t + (juist ? 0.22 : 0.28))
          o.connect(f); f.connect(g); g.connect(master)
          o.start(t)
          o.stop(t + (juist ? 0.24 : 0.3))
        })
      } catch {}
    }

    let wachtActie = null
    function zetPauze(aan) {
      if (aan === gepauzeerd) return
      gepauzeerd = aan
      pauzeerKlok(aan)
      pauzeKnop.textContent = aan ? '▶' : '⏸'
      pauzeKnop.setAttribute('aria-label', T(aan ? 'Hervatten' : 'Pauze'))
      pauzeKnop.setAttribute('aria-pressed', aan ? 'true' : 'false')
      scherm.classList.toggle('teach3d-gepauzeerd', aan)
      if (aan) {
        vraagResterend = Math.max(0, vraagDeadline - Date.now())
        clearTimeout(vraagTimer)
        pauzeVanaf = Date.now()
        clearTimeout(timer)
      } else {
        if (pauzeVanaf) { vraagPauze += Date.now() - pauzeVanaf; pauzeVanaf = 0 }
        if (wachtActie) {
          const fn = wachtActie
          wachtActie = null
          fn()
        } else planSnelleVraag(vraagResterend)
      }
    }
    pauzeKnop.addEventListener('click', () => {
      // niet pauzeren op import/afrondingsscherm zonder actieve vraagflow
      if (positie >= (ronde ? ronde.length : 0) && !bezig) return
      if (formulier && !formulier.hidden) return
      zetPauze(!gepauzeerd)
    })

    function geefAntwoord(knop, juist) {
      if (bezig || gepauzeerd || tijdOp) return
      if (herhaal.value === 'superfast' && Date.now() >= vraagDeadline) { misVraag(); return }
      clearTimeout(vraagTimer)
      bezig = true
      importeer.disabled = true
      for (const antwoord of antwoorden.children) antwoord.setAttribute('aria-disabled', 'true')
      knop.dataset.uitslag = juist ? 'goed' : 'fout'
      const huidige = ronde[positie]
      telBij(huidige, juist)
      tekenStatistieken()
      if (juist) goed++
      else fout++
      tekenScore()
      speelGeluid(juist)

      // herhaling plannen
      const hk = keyVraag(huidige)
      const mode = herhaal.value
      if (mode === 'fouten') {
        if (!juist) {
          const plek = Math.min(ronde.length, positie + 1 + 2 + Math.floor(Math.random() * 2))
          ronde.splice(plek, 0, huidige)
        }
      } else if (mode === '1x') {
        const rest = herhaalPlan.get(hk)
        if (rest && rest.length) {
          rest.shift()
          const plek = Math.min(ronde.length, positie + 1 + 3 + Math.floor(Math.random() * 3))
          ronde.splice(plek, 0, huidige)
          if (!rest.length) herhaalPlan.delete(hk)
        }
      } else if (mode === 'interval') {
        const rest = herhaalPlan.get(hk)
        if (!juist) {
          // fout: snel terug, behoud verdere planning
          const plek = Math.min(ronde.length, positie + 1 + 2)
          ronde.splice(plek, 0, huidige)
        } else if (rest && rest.length) {
          const gap = rest.shift()
          const plek = Math.min(ronde.length, positie + 1 + gap)
          ronde.splice(plek, 0, huidige)
          if (!rest.length) herhaalPlan.delete(hk)
        }
      }

      if (!juist && toonGoed.checked) {
        const correct = antwoorden.children[ronde[positie].goed]
        feedback.textContent = T('Juiste antwoord was: {antwoord}', { antwoord: correct.textContent })
        const pijl = maakElement('span', 'teach3d-pijl', '➜')
        pijl.setAttribute('aria-hidden', 'true')
        correct.prepend(pijl)
      } else {
        feedback.textContent = T(juist ? 'Goed!' : 'Niet juist')
      }
      let wacht
      if (!juist && toonGoed.checked) {
        wacht = 1500
      } else if (juist) {
        if (relatief.checked) {
          const antwoordTijd = (Date.now() - vraagStart - vraagPauze) / 1000
          wacht = Math.round(Math.min(4, Math.max(1, antwoordTijd)) * 1000)
        } else {
          wacht = Math.round(goedDuur * 1000)
        }
      } else {
        wacht = 850
      }
      if (mode === 'superfast') wacht = 220
      const verder = () => { wachtActie = null; positie++; toonVraag() }
      wachtActie = verder
      if (!gepauzeerd) timer = setTimeout(verder, wacht)
    }

    scherm.addEventListener('close', () => {
      lezing++
      clearTimeout(vraagTimer)
      vernieuwSnelleVraag = () => {}
      clearTimeout(timer)
      clearInterval(klokInterval)
      vernieuwKlok = () => {}
      sluitInstel()
      stats.open = true // de tellingen zijn meteen zichtbaar na sluiten
      herstartNaWijziging = () => {}
      scherm.remove()
    }, { once: true })
    scherm.append(balk, instelPaneel, quiz, formulier)
    document.body.append(scherm)
    scherm.showModal()
    startOpnieuw(meteenImporteren)
  }
}
