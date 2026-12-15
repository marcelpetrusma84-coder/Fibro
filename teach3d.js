// Persoonlijke oefenwidget, opgezet zoals sjabloon-widget.js en geopend in een schermvullend dialoogvenster.
import { leesVragen, MAX_LIJST, STANDAARD_LIJST } from './teach3d-data.js?v=1'

const STANDAARD_VRAGEN = leesVragen(STANDAARD_LIJST).vragen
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

function laadStijl() {
  if (document.getElementById('teach3d-css')) return
  const link = maakElement('link')
  link.id = 'teach3d-css'
  link.rel = 'stylesheet'
  link.href = new URL('./teach3d.css?v=1', import.meta.url).href
  document.head.append(link)
}

export function tekenTeach3dWidget(c, { uid = '', T = globalThis.T || vul } = {}) {
  laadStijl()
  const baseSleutel = 'fibro_teach3d_lijst_' + (uid || 'lokaal')
  const metaSleutel = 'fibro_teach3d_meta_' + (uid || 'lokaal')
  const MAX_TABS = 10
  const lees = (k) => { try { return localStorage.getItem(k) || '' } catch { return '' } }
  const schrijf = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch {} }

  function laadMeta() {
    try {
      const m = JSON.parse(localStorage.getItem(metaSleutel) || 'null')
      if (m && Array.isArray(m.tabs) && m.tabs.length) return m
    } catch {}
    // migratie: oude enkele lijst -> tab 1
    const oud = lees(baseSleutel)
    const m = { active: 0, tabs: [{ id: 1 }] }
    if (oud) schrijf(baseSleutel + '_t_1', oud)
    schrijf(metaSleutel, JSON.stringify(m))
    return m
  }
  let meta = laadMeta()
  let actief = Math.min(meta.active || 0, meta.tabs.length - 1)
  function tabId(i) { return meta.tabs[i].id }
  function tekstKey(id) { return id === 1 ? baseSleutel + '_t_1' : baseSleutel + '_t_' + id }
  function leesTekst(id) {
    const t = lees(tekstKey(id))
    if (t) return t
    if (id === 1) return lees(baseSleutel) // oude sleutel
    return ''
  }
  function bewaarMeta() { meta.active = actief; schrijf(metaSleutel, JSON.stringify(meta)) }

  let eigenTekst = ''
  let eigenVragen = null
  function laadActief() {
    eigenTekst = leesTekst(tabId(actief))
    eigenVragen = leesVragen(eigenTekst).vragen
    if (!eigenVragen) eigenTekst = ''
  }
  laadActief()

  const widget = maakElement('div', 'teach3d-widget')
  const tabs = maakElement('div', 'teach3d-tabs')
  tabs.setAttribute('role', 'tablist')
  tabs.setAttribute('aria-label', T('Vragenlijsten'))
  const kaart = maakElement('div', 'teach3d-kaart')
  const naam = maakElement('p', 'teach3d-naam')
  const aantal = maakElement('p', 'teach3d-aantal')
  const acties = maakElement('div', 'teach3d-widget-acties')
  function tekenKaart() {
    naam.textContent = T(eigenVragen ? 'Eigen vragenlijst' : 'Tagalog → Nederlands')
    aantal.textContent = T('{n} vragen', { n: (eigenVragen || STANDAARD_VRAGEN).length })
  }
  function tekenTabs() {
    tabs.replaceChildren()
    meta.tabs.forEach((tab, i) => {
      const b = maakElement('button', 'teach3d-tab' + (i === actief ? ' is-actief' : ''))
      b.type = 'button'
      b.setAttribute('role', 'tab')
      b.setAttribute('aria-selected', i === actief ? 'true' : 'false')
      b.textContent = T('Lijst {n}', { n: i + 1 })
      b.addEventListener('click', e => { e.stopPropagation(); actief = i; laadActief(); bewaarMeta(); tekenTabs(); tekenKaart() })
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
    })
    plus.title = T('Nieuwe lijst')
    plus.setAttribute('aria-label', T('Nieuwe lijst'))
    plus.disabled = meta.tabs.length >= MAX_TABS
    tabs.append(plus)
  }
  acties.append(
    maakKnop('teach3d-actie', T('Start oefenen'), e => { e.stopPropagation(); openQuiz(false) }),
    maakKnop('teach3d-link', T('Lijst importeren'), e => { e.stopPropagation(); openQuiz(true) }),
  )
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
  ].forEach(([val, label]) => {
    const o = maakElement('option', '', label)
    o.value = val
    herhaal.append(o)
  })
  const herhaalKey = baseSleutel + '_herhaal'
  try { const v = localStorage.getItem(herhaalKey); if (v) herhaal.value = v } catch {}
  if (!herhaal.value) herhaal.value = 'geen'
  herhaal.addEventListener('change', () => { try { localStorage.setItem(herhaalKey, herhaal.value) } catch {} })
  herhaalRij.append(herhaalNaam, herhaal)

  const groepA = maakElement('div', 'teach3d-groep teach3d-groep-a')
  const rijA = maakElement('div', 'teach3d-opties-rij')
  rijA.append(randomOpt.rij, herhaalRij)
  groepA.append(rijA)

  const groepB = maakElement('div', 'teach3d-groep teach3d-groep-b')
  const rijB1 = maakElement('div', 'teach3d-opties-rij')
  rijB1.append(toonGoedOpt.rij, geluidOpt.rij)
  const rijB2 = maakElement('div', 'teach3d-opties-rij')
  rijB2.append(duurRij, relatiefOpt.rij)
  groepB.append(rijB1, rijB2)

  opties.append(groepA, groepB)
  widget.append(tabs, kaart, acties, opties)
  c.replaceChildren(widget)
  tekenTabs()
  tekenKaart()

  function openQuiz(meteenImporteren) {
    if (document.querySelector('.teach3d-scherm[open]')) return
    let vraagStart = 0, vraagPauze = 0, pauzeVanaf = 0
    let positie = 0, goed = 0, fout = 0, timer, bezig = false, lezing = 0, gepauzeerd = false
    let ronde
    let herhaalPlan = new Map()
    const keyVraag = (q) => q.vraag + '\0' + q.goed + '\0' + q.antwoorden.join('\0')
    const scherm = maakElement('dialog', 'teach3d-scherm')
    scherm.setAttribute('aria-label', '3Dteach')
    const balk = maakElement('header', 'teach3d-balk')
    const merk = maakElement('strong', 'teach3d-merk', '3Dteach')
    const voortgang = maakElement('span', 'teach3d-voortgang')
    const score = maakElement('span', 'teach3d-score')
    const scoreFout = maakElement('span', 'teach3d-score-fout')
    const scoreGoed = maakElement('span', 'teach3d-score-goed')
    score.append(scoreFout, document.createTextNode('    '), scoreGoed)
    const importeer = maakKnop('teach3d-link', T('Lijst importeren'), toonImport)
    const pauzeKnop = maakKnop('teach3d-sluit teach3d-pauze', '⏸', () => {})
    pauzeKnop.setAttribute('aria-label', T('Pauze'))
    pauzeKnop.setAttribute('aria-pressed', 'false')
    const sluit = maakKnop('teach3d-sluit', '×', () => scherm.close())
    sluit.setAttribute('aria-label', T('Sluiten'))
    balk.append(merk, voortgang, score, importeer, pauzeKnop, sluit)

    const instelPaneel = maakElement('div', 'teach3d-instel')
    instelPaneel.hidden = true
    const instelTitel = maakElement('p', 'teach3d-instel-titel', T('Opties'))
    const instelSluit = maakKnop('teach3d-link teach3d-instel-sluit', T('Gereed'), () => sluitInstel())
    const instelKop = maakElement('div', 'teach3d-instel-kop')
    instelKop.append(instelTitel, instelSluit)
    instelPaneel.append(instelKop)
    function openInstel() {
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
    balk.title = T('Dubbelklik voor opties')

    const quiz = maakElement('section', 'teach3d-quiz')
    const vraagvak = maakElement('div', 'teach3d-vraagvak')
    const vraag = maakElement('h2', 'teach3d-vraag')
    vraag.tabIndex = -1
    const feedback = maakElement('p', 'teach3d-feedback')
    feedback.setAttribute('role', 'status')
    vraagvak.append(vraag, feedback)
    const antwoorden = maakElement('div', 'teach3d-antwoorden')
    quiz.append(vraagvak, antwoorden)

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
    }

    function startOpnieuw(importOpen = false) {
      clearTimeout(timer)
      bezig = false
      wachtActie = null
      if (gepauzeerd) zetPauze(false)
      pauzeKnop.disabled = false
      ronde = [...(eigenVragen || STANDAARD_VRAGEN)]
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
      if (importOpen) toonImport()
      else toonVraag()
    }

    function toonVraag() {
      lezing++
      bezig = false
      wachtActie = null
      quiz.hidden = false
      importeer.hidden = false
      pauzeKnop.hidden = false
      importeer.disabled = gepauzeerd
      voortgang.hidden = false
      formulier.hidden = true
      feedback.textContent = gepauzeerd ? T('Gepauzeerd') : ''
      antwoorden.classList.toggle('teach3d-klaar', positie >= ronde.length)
      antwoorden.replaceChildren()
      if (positie >= ronde.length) {
        voortgang.textContent = ''
        vraag.textContent = T('Ronde klaar')
        feedback.textContent = T('{goed} van {totaal} goed', { goed, totaal: ronde.length })
        antwoorden.append(maakKnop('teach3d-antwoord', T('Opnieuw oefenen'), () => startOpnieuw()))
        pauzeKnop.disabled = true
      } else {
        pauzeKnop.disabled = false
        vraagStart = Date.now()
        vraagPauze = 0
        const huidige = ronde[positie]
        voortgang.textContent = T('Vraag {n} van {totaal}', { n: positie + 1, totaal: ronde.length })
        vraag.textContent = huidige.vraag
        huidige.antwoorden.forEach((antwoord, i) => {
          antwoorden.append(maakKnop('teach3d-antwoord', antwoord, e => geefAntwoord(e.currentTarget, i === huidige.goed)))
        })
      }
      vraag.focus({ preventScroll: true })
      quiz.scrollTop = 0
    }

    let audioCtx
    function speelGeluid(juist) {
      if (!geluid.checked) return
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext
        if (!Ctx) return
        audioCtx = audioCtx || new Ctx()
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
        const now = audioCtx.currentTime
        const master = audioCtx.createGain()
        master.connect(audioCtx.destination)
        master.gain.setValueAtTime(0.0001, now)
        master.gain.exponentialRampToValueAtTime(0.18, now + 0.015)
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
      pauzeKnop.textContent = aan ? '▶' : '⏸'
      pauzeKnop.setAttribute('aria-label', T(aan ? 'Hervatten' : 'Pauze'))
      pauzeKnop.setAttribute('aria-pressed', aan ? 'true' : 'false')
      scherm.classList.toggle('teach3d-gepauzeerd', aan)
      if (aan) {
        pauzeVanaf = Date.now()
        clearTimeout(timer)
      } else {
        if (pauzeVanaf) { vraagPauze += Date.now() - pauzeVanaf; pauzeVanaf = 0 }
        if (wachtActie) {
          const fn = wachtActie
          wachtActie = null
          fn()
        }
      }
    }
    pauzeKnop.addEventListener('click', () => {
      // niet pauzeren op import/afrondingsscherm zonder actieve vraagflow
      if (positie >= (ronde ? ronde.length : 0) && !bezig) return
      if (formulier && !formulier.hidden) return
      zetPauze(!gepauzeerd)
    })

    function geefAntwoord(knop, juist) {
      if (bezig || gepauzeerd) return
      bezig = true
      importeer.disabled = true
      for (const antwoord of antwoorden.children) antwoord.setAttribute('aria-disabled', 'true')
      knop.dataset.uitslag = juist ? 'goed' : 'fout'
      if (juist) goed++
      else fout++
      tekenScore()
      speelGeluid(juist)

      // herhaling plannen
      const huidige = ronde[positie]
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
      } else {
        feedback.textContent = T(juist ? 'Goed!' : 'Niet juist')
      }
      let wacht
      if (!juist && toonGoed.checked) {
        wacht = 1500
      } else if (juist) {
        if (relatief.checked) {
          const antwoordTijd = (Date.now() - vraagStart - vraagPauze) / 1000
          wacht = Math.round(Math.min(10, Math.max(1, antwoordTijd)) * 1000)
        } else {
          wacht = Math.round(goedDuur * 1000)
        }
      } else {
        wacht = 850
      }
      const verder = () => { positie++; toonVraag() }
      if (gepauzeerd) { wachtActie = verder }
      else { timer = setTimeout(verder, wacht) }
    }

    scherm.addEventListener('close', () => {
      lezing++
      clearTimeout(timer)
      sluitInstel()
      scherm.remove()
    }, { once: true })
    scherm.append(balk, instelPaneel, quiz, formulier)
    document.body.append(scherm)
    scherm.showModal()
    startOpnieuw(meteenImporteren)
  }
}
