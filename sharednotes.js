// SharedNotes, gebaseerd op sjabloon-widget.js. Registratie in widgets.js zet hem op Home en in Store.
import { maakSharedNotesClient, SHAREDNOTES_THEMAS } from './sharednotes-data.js?v=1'


function node(tag, klasse, tekst) {
  const element = document.createElement(tag)
  if (klasse) element.className = klasse
  if (tekst !== undefined) element.textContent = tekst
  return element
}
function stijl() {
  if (!document.getElementById('sharednotes-css')) {
    const link = node('link'); link.id = 'sharednotes-css'; link.rel = 'stylesheet'
    link.href = new URL('./sharednotes.css?v=2', import.meta.url).href
    document.head.append(link)
  }
}

export function tekenSharedNotesWidget(c, { supabase, uid, T = globalThis.T, client } = {}) {
  stijl()
  const t = (tekst, waarden = {}) => {
    const vertaald = typeof T === 'function' ? T(tekst, waarden) : tekst
    return String(vertaald).replace(/\{(\w+)\}/g, (m, naam) => waarden[naam] ?? m)
  }
  const root = node('section', 'sn'); root.setAttribute('aria-label', 'SharedNotes')
  root.addEventListener('click', e => e.stopPropagation())
  c.replaceChildren(root)
  if (!uid) { root.append(node('p', 'sn-status', t('Aanmelden is nodig voor SharedNotes.'))); return }
  const api = client || maakSharedNotesClient(supabase, uid)
  let lijsten = [], gekozen = '', bezig = false, gestopt = false, laadNr = 0, dialog = null, naHerhaling = null
  let concept = '', metVakje = true, melding = '', fout = false, eerstGeladen = false
  let toonVerborgen = false
  const lijst = () => lijsten.find(l => l.id === gekozen) || null

  function knop(tekst, actie, klasse = 'sn-knop') {
    const button = node('button', klasse, tekst); button.type = 'button'
    button.addEventListener('click', actie)
    return button
  }
  function sluitDialog() { if (dialog) { dialog.close(); dialog.remove(); dialog = null } }
  function venster(titel) {
    sluitDialog()
    const d = node('dialog', 'sn-dialog')
    const kop = node('header', 'sn-dialog-kop')
    const h = node('h2', '', titel); h.id = 'sn-dialog-titel-' + crypto.randomUUID()
    d.setAttribute('aria-labelledby', h.id)
    const sluit = knop('×', sluitDialog, 'sn-sluit'); sluit.setAttribute('aria-label', t('Sluiten'))
    kop.append(h, sluit)
    const inhoud = node('div', 'sn-dialog-inhoud'), bericht = node('p', 'sn-dialog-status')
    bericht.setAttribute('role', 'status')
    d.append(kop, inhoud, bericht); document.body.append(d)
    d.addEventListener('close', () => { d.remove(); if (dialog === d) dialog = null })
    d.addEventListener('click', e => { if (e.target === d) sluitDialog() })
    dialog = d; d.showModal()
    return { d, inhoud, bericht }
  }
  function foutTekst(e) {
    if (e.code === '40001') return t('De lijst is intussen gewijzigd. De nieuwste versie is opgehaald. Controleer je wijziging en probeer opnieuw.')
    if (e.code === '42501') return t('Je hebt geen toegang meer tot deze lijst.')
    if (e.code === '54000') return t('De limiet voor deze lijst is bereikt.')
    if (['PGRST202', '42883', '42P01'].includes(e.code)) return t('SharedNotes moet nog geactiveerd worden op de server.')
    if (api.heeftOnzekereWijziging()) return t('Opslaan is niet bevestigd. Probeer dezelfde wijziging opnieuw.')
    return t('Dat lukte niet. Controleer je verbinding en probeer opnieuw.')
  }
  async function laad(stil = false) {
    const nr = ++laadNr
    try {
      const data = await api.laad()
      if (gestopt || nr !== laadNr || bezig) return
      const veranderd = JSON.stringify(data) !== JSON.stringify(lijsten)
      lijsten = data || []; eerstGeladen = true
      if (!lijst()) gekozen = lijsten[0]?.id || ''
      if (!stil || veranderd) teken()
    } catch (e) {
      if (gestopt || nr !== laadNr) return
      if (!stil) { melding = foutTekst(e); fout = true; teken() }
    }
  }
  async function bewaar(actie, naOpslaan, bericht) {
    if (bezig || (api.heeftOnzekereWijziging() && actie !== 'opnieuw')) return false
    bezig = true; laadNr++; melding = t('Opslaan…'); fout = false; teken()
    if (bericht) bericht.textContent = melding
    try {
      const nieuw = await (actie === 'opnieuw' ? api.opnieuw() : actie())
      if (gestopt) return false
      if (nieuw) {
        lijsten = [nieuw, ...lijsten.filter(l => l.id !== nieuw.id)]
        gekozen = nieuw.id
      }
      melding = t('Opgeslagen')
      const callback = actie === 'opnieuw' ? naHerhaling : naOpslaan
      naHerhaling = null; callback?.(); return true
    } catch (e) {
      melding = foutTekst(e); fout = true
      if (bericht) bericht.textContent = melding
      if (api.heeftOnzekereWijziging()) {
        if (actie !== 'opnieuw') naHerhaling = naOpslaan
        if (bericht) bericht.append(knop(t('Opnieuw proberen'), () => bewaar('opnieuw', null, bericht)))
      }
      if (e.code === '40001' || e.code === '42501') {
        // De afgewezen wijziging wordt nooit automatisch op andermans nieuwere tekst toegepast.
        bezig = false; await laad(true)
        if (e.code === '42501') sluitDialog()
      }
      return false
    } finally { bezig = false; teken() }
  }
  function themaSelect(waarde) {
    const select = node('select', 'sn-select'); select.setAttribute('aria-label', t('Thema'))
    for (const id of SHAREDNOTES_THEMAS) {
      const optie = node('option', '', t(id === 'supermarkt' ? 'Supermarkt' : 'Scrumboard'))
      optie.value = id; select.append(optie)
    }
    select.value = waarde
    return select
  }
  function nieuweLijst() {
    const { inhoud, bericht } = venster(t('Nieuwe lijst'))
    const label = node('label', 'sn-label', t('Lijstnaam'))
    const naam = node('input', 'sn-invoer'); naam.maxLength = 80; naam.required = true
    naam.value = t('Nieuwe lijst'); label.append(naam)
    const thema = themaSelect('supermarkt')
    const form = node('form', 'sn-form')
    const maak = node('button', 'sn-knop sn-primair', t('Maak lijst')); maak.type = 'submit'
    form.append(label, thema, node('p', 'sn-thema-uitleg', t('Het thema staat vast na het aanmaken.')), maak); inhoud.append(form)
    form.onsubmit = async e => {
      e.preventDefault(); if (!naam.value.trim()) { naam.focus(); return }
      maak.disabled = true
      await bewaar(() => api.maak(naam.value.trim(), thema.value), sluitDialog, bericht)
      maak.disabled = false
    }
    naam.focus(); naam.select()
  }
  function openRegel(regel, nummer, vastgelegdeLijst) {
    if (regel.verwijderd_op) {
      if (vastgelegdeLijst.eigenaar !== uid) return
      const { inhoud, bericht } = venster(t('Verwijderde regel'))
      const tekst = node('p', 'sn-verwijderde-tekst', regel.tekst)
      const acties = node('div', 'sn-acties')
      acties.append(knop(t('Terugzetten'), () => bewaar(() => api.wijzig(vastgelegdeLijst,
        { soort: 'herstellen', id: regel.id }), sluitDialog, bericht), 'sn-knop sn-primair'))
      if (!regel.beheerder_verborgen) acties.append(knop(t('Voor mij verbergen'), () => bewaar(() => api.wijzig(vastgelegdeLijst,
        { soort: 'verbergen', id: regel.id, waarde: true }), sluitDialog, bericht)))
      inhoud.append(node('p', 'sn-verwijderd-label', t('Verwijderd door {naam}', {
        naam: regel.verwijderd_naam || t('Vertrokken deelnemer'),
      })), tekst, node('p', '', t('Alleen jij als beheerder ziet verwijderde regels.')), acties)
      return
    }
    const { inhoud, bericht } = venster(t('Regel {n}', { n: nummer }))
    const tekst = node('textarea', 'sn-volledig'); tekst.value = regel.tekst; tekst.maxLength = 4000
    tekst.rows = 7; tekst.setAttribute('aria-label', t('Regel {n}', { n: nummer }))
    const acties = node('div', 'sn-acties')
    const opslaan = knop(t('Opslaan'), async () => {
      if (!tekst.value.trim()) { bericht.textContent = t('Vul tekst in (maximaal 4000 tekens).'); return }
      opslaan.disabled = true
      const ok = await bewaar(() => api.wijzig(vastgelegdeLijst, { soort: 'tekst', id: regel.id, tekst: tekst.value.trim() }), sluitDialog, bericht)
      const nieuwste = lijst()
      if (!ok && nieuwste && nieuwste.id === vastgelegdeLijst.id && nieuwste.versie !== vastgelegdeLijst.versie) {
        const regelNu = nieuwste.regels.find(r => r.id === regel.id)
        if (regelNu) {
          const vergelijk = node('div', 'sn-verwijdervraag')
          vergelijk.append(node('p', '', t('Nieuwste tekst') + ': ' + regelNu.tekst),
            knop(t('Neem de nieuwste versie over'), () => {
              tekst.value = regelNu.tekst; vastgelegdeLijst = nieuwste; regel = regelNu
              vergelijk.remove(); bericht.textContent = ''; tekst.focus()
            }))
          inhoud.append(vergelijk)
        }
      }
      opslaan.disabled = false
    }, 'sn-knop sn-primair')
    const doorstrepen = knop(t(regel.vervallen ? 'Doorstrepen opheffen' : 'Doorstrepen'), () =>
      bewaar(() => api.wijzig(vastgelegdeLijst, { soort: 'vervallen', id: regel.id, waarde: !regel.vervallen }), sluitDialog, bericht))
    const vakLabel = node('label', 'sn-vaklabel', t('Afvinkvakje'))
    const vak = node('input'); vak.type = 'checkbox'; vak.checked = regel.afvinkbaar
    vakLabel.prepend(vak)
    vak.onchange = () => bewaar(() => api.wijzig(vastgelegdeLijst, { soort: 'afvinkbaar', id: regel.id, waarde: vak.checked }), sluitDialog, bericht)
    const verwijder = knop(t('Verwijderen'), () => {
      verwijder.disabled = true
      const vraag = node('div', 'sn-verwijdervraag', t('Deze regel verwijderen?'))
      vraag.append(knop(t('Ja, verwijderen'), () => bewaar(() => api.wijzig(vastgelegdeLijst,
        { soort: 'verwijderen', id: regel.id }), sluitDialog, bericht), 'sn-knop sn-gevaar'),
      knop(t('Annuleren'), () => { vraag.remove(); verwijder.disabled = false }))
      inhoud.append(vraag)
    }, 'sn-knop sn-gevaar')
    acties.append(opslaan, doorstrepen, verwijder)
    inhoud.append(tekst, vakLabel, acties)
  }
  async function delen() {
    const vast = lijst()
    if (!vast) return
    const { inhoud, bericht } = venster(t('Samen bewerken'))
    const eigenaar = vast.eigenaar === uid
    inhoud.append(node('p', 'sn-beheerder', t('Beheerder: {naam}', {
      naam: vast.deelnemers.find(p => p.id === vast.eigenaar)?.naam || '',
    })))
    if (!eigenaar) {
      inhoud.append(node('p', '', t('Alleen de eigenaar kan deelnemers wijzigen.')))
      for (const persoon of vast.deelnemers) inhoud.append(node('p', '', persoon.naam))
      return
    }
    inhoud.append(node('p', '', t('Kies de vrienden die deze lijst mogen lezen en bewerken.')))
    bericht.textContent = t('Laden…')
    try {
      const vrienden = await api.vrienden()
      if (!dialog?.contains(inhoud)) return
      bericht.textContent = ''
      const vinkjes = []
      if (!vrienden.length) inhoud.append(node('p', '', t('Je hebt nog geen vrienden om mee te delen.')))
      for (const vriend of vrienden) {
        const label = node('label', 'sn-vriend')
        const vak = node('input'); vak.type = 'checkbox'; vak.value = vriend.id
        vak.checked = vast.deelnemers.some(p => p.id === vriend.id)
        const avatar = node('span', 'sn-avatar', vriend.naam.slice(0, 1).toUpperCase())
        label.append(vak, avatar, node('span', '', vriend.naam)); inhoud.append(label); vinkjes.push(vak)
      }
      inhoud.append(knop(t('Opslaan'), () => bewaar(() => api.wijzig(vast, {
        soort: 'delen', vrienden: vinkjes.filter(v => v.checked).map(v => v.value),
      }), sluitDialog, bericht), 'sn-knop sn-primair'))
    } catch (e) { bericht.textContent = foutTekst(e) }
  }
  function tekenRegel(regel, nummer, vast) {
    if (regel.verwijderd_op) {
      const rij = node('li', 'sn-regel sn-verwijderd'); rij.dataset.item = regel.id
      const tekst = knop(regel.tekst, () => openRegel(regel, nummer, vast), 'sn-regeltekst')
      tekst.title = regel.tekst
      const label = node('span', 'sn-verwijderd-label', t('Verwijderd door {naam}', {
        naam: regel.verwijderd_naam || t('Vertrokken deelnemer'),
      }))
      rij.append(node('span', 'sn-verwijderd-icoon', '↶'), tekst, label)
      return rij
    }
    const rij = node('li', 'sn-regel' + (regel.klaar ? ' sn-klaar' : '') + (regel.vervallen ? ' sn-vervallen' : ''))
    rij.dataset.item = regel.id
    const pijlen = node('div', 'sn-pijlen')
    for (const [symbool, richting, titel, uit] of [
      ['↑', 'omhoog', 'Omhoog', nummer === 1], ['↓', 'omlaag', 'Omlaag', nummer === vast.regels.filter(r => !r.verwijderd_op).length],
    ]) {
      const pijl = knop(symbool, () => bewaar(() => api.wijzig(vast, { soort: 'verplaatsen', id: regel.id, richting })), 'sn-pijl')
      pijl.setAttribute('aria-label', t(titel)); pijl.disabled = uit; pijlen.append(pijl)
    }
    const n = node('span', 'sn-nummer', String(nummer).padStart(2, '0'))
    const vak = node('span', 'sn-checkbox-plek')
    if (regel.afvinkbaar) {
      const check = node('input'); check.type = 'checkbox'; check.checked = regel.klaar
      check.setAttribute('aria-label', t('Regel {n} afvinken', { n: nummer }))
      check.onchange = () => bewaar(() => api.wijzig(vast, { soort: 'klaar', id: regel.id, waarde: check.checked }))
      vak.append(check)
    }
    const tekst = knop(regel.tekst, () => openRegel(regel, nummer, vast), 'sn-regeltekst')
    tekst.setAttribute('aria-label', t('Regel {n} openen', { n: nummer }) + ': ' + regel.tekst)
    tekst.title = regel.tekst
    rij.append(pijlen, n, vak, tekst)
    return rij
  }
  function teken() {
    if (gestopt) return
    const focus = root.contains(document.activeElement) ? document.activeElement?.dataset.snFocus : null
    const selectie = focus ? document.activeElement.selectionStart : null
    root.replaceChildren()
    const huidig = lijst()
    root.dataset.thema = huidig?.thema || 'supermarkt'
    const kop = node('header', 'sn-kop')
    kop.append(node('span', 'sn-merk', 'SharedNotes'))
    const nieuwe = knop('+', nieuweLijst, 'sn-rond'); nieuwe.setAttribute('aria-label', t('Nieuwe lijst'))
    const herlaad = knop('↻', () => laad(), 'sn-rond'); herlaad.setAttribute('aria-label', t('Vernieuwen'))
    kop.append(herlaad, nieuwe); root.append(kop)
    if (huidig) {
      const balk = node('div', 'sn-balk')
      const kies = node('select', 'sn-select sn-lijstkeuze'); kies.setAttribute('aria-label', t('Lijstnaam'))
      for (const l of lijsten) { const optie = node('option', '', l.titel); optie.value = l.id; kies.append(optie) }
      kies.value = gekozen; kies.onchange = () => { gekozen = kies.value; toonVerborgen = false; teken() }
      const thema = node('span', 'sn-thema-label', t(huidig.thema === 'supermarkt' ? 'Supermarkt' : 'Scrumboard'))
      const deel = knop('♧ ' + t(huidig.eigenaar === uid ? 'Delen' : 'Deelnemers'), delen, 'sn-knop sn-deel')
      const beheerder = huidig.deelnemers.find(p => p.id === huidig.eigenaar)
      thema.title = t('Beheerder: {naam}', { naam: beheerder?.naam || '' })
      balk.append(kies, thema, deel); root.append(balk)
      const papier = node('div', 'sn-papier')
      const titellijntje = node('div', 'sn-papierkop')
      const titel = node('h3', 'sn-titel', huidig.titel)
      const namen = node('div', 'sn-samen')
      for (const p of huidig.deelnemers.slice(0, 4)) {
        const a = node('span', 'sn-avatar', p.naam.slice(0, 1).toUpperCase()); a.title = p.naam; namen.append(a)
      }
      const beschrijving = huidig.deelnemers.length > 1 ? t('{n} deelnemers', { n: huidig.deelnemers.length }) : t('Alleen jij')
      namen.setAttribute('aria-label', beschrijving); namen.title = beschrijving
      titellijntje.append(titel, namen); papier.append(titellijntje)
      const scroll = node('div', 'sn-regels')
      const actief = huidig.regels.filter(r => !r.verwijderd_op)
      const verwijderd = huidig.eigenaar === uid ? huidig.regels.filter(r => r.verwijderd_op) : []
      const zichtbaarVerwijderd = verwijderd.filter(r => !r.beheerder_verborgen || toonVerborgen)
      if (huidig.thema === 'scrumboard') {
        for (const [kolom, naam] of [['open', 'Open'], ['klaar', 'Afgerond'], ['vervallen', 'Vervallen']]) {
          const sectie = node('section', 'sn-kolom sn-kolom-' + kolom)
          sectie.append(node('h4', '', t(naam)))
          const items = node('ol', 'sn-lijst')
          actief.forEach((r, i) => {
            if ((r.vervallen ? 'vervallen' : r.klaar ? 'klaar' : 'open') === kolom) items.append(tekenRegel(r, i + 1, huidig))
          })
          sectie.append(items); scroll.append(sectie)
        }
        if (zichtbaarVerwijderd.length) {
          const sectie = node('section', 'sn-kolom sn-kolom-verwijderd')
          sectie.append(node('h4', '', t('Verwijderde regel')))
          const items = node('ol', 'sn-lijst')
          zichtbaarVerwijderd.forEach(r => items.append(tekenRegel(r, null, huidig)))
          sectie.append(items); scroll.append(sectie)
        }
      } else {
        const items = node('ol', 'sn-lijst')
        let nummer = 0
        huidig.regels.forEach(r => {
          if (!r.verwijderd_op) items.append(tekenRegel(r, ++nummer, huidig))
          else if (zichtbaarVerwijderd.includes(r)) items.append(tekenRegel(r, null, huidig))
        })
        scroll.append(items)
      }
      if (!actief.length && !zichtbaarVerwijderd.length) scroll.append(node('p', 'sn-leeg', t('Nog geen regels. Wat wil je onthouden?')))
      papier.append(scroll)
      if (verwijderd.length) {
        const archief = knop(t(toonVerborgen ? 'Verborgen regels weer verbergen' : 'Verwijderde regels ({n})', { n: verwijderd.length }),
          () => { toonVerborgen = !toonVerborgen; teken() }, 'sn-archief')
        archief.setAttribute('aria-expanded', String(toonVerborgen)); papier.append(archief)
      }
      const voettekst = node('div', 'sn-teller', t('{n} van {t} afgerond', {
        n: actief.filter(r => r.klaar).length, t: actief.length,
      }))
      papier.append(voettekst); root.append(papier)
      const form = node('form', 'sn-toevoegen')
      const invoer = node('input', 'sn-invoer'); invoer.placeholder = t('Regel toevoegen')
      invoer.setAttribute('aria-label', t('Regel toevoegen')); invoer.maxLength = 4000
      invoer.value = concept; invoer.dataset.snFocus = 'concept'; invoer.oninput = () => { concept = invoer.value }
      const label = node('label', 'sn-vaklabel'); label.title = t('Afvinkvakje')
      const vak = node('input'); vak.type = 'checkbox'; vak.checked = metVakje
      vak.setAttribute('aria-label', t('Afvinkvakje')); vak.onchange = () => { metVakje = vak.checked }
      label.append(vak)
      const voeg = node('button', 'sn-knop sn-primair', '+'); voeg.type = 'submit'; voeg.setAttribute('aria-label', t('Toevoegen'))
      form.append(label, invoer, voeg)
      form.onsubmit = e => {
        e.preventDefault()
        if (!concept.trim()) { invoer.focus(); return }
        bewaar(() => api.wijzig(huidig, { soort: 'toevoegen', id: crypto.randomUUID(), tekst: concept.trim(), afvinkbaar: metVakje }), () => { concept = '' })
      }
      root.append(form)
    } else {
      const leeg = node('div', 'sn-eerste')
      leeg.append(node('div', 'sn-notitie-icoon', '✎'), knop(t('Maak je eerste lijst'), nieuweLijst, 'sn-knop sn-primair'),
        node('p', '', t('Gedeelde lijsten verschijnen hier ook als een vriend je uitnodigt.')))
      root.append(leeg)
    }
    const status = node('div', 'sn-status' + (fout ? ' sn-fout' : ''), melding || t(eerstGeladen ? 'Opgeslagen' : 'Laden…'))
    status.setAttribute('role', 'status')
    if (api.heeftOnzekereWijziging()) status.append(knop(t('Opnieuw proberen'), () => bewaar('opnieuw'), 'sn-knop sn-opnieuw'))
    root.append(status)
    if (bezig || api.heeftOnzekereWijziging()) {
      root.querySelectorAll('button,input,select').forEach(e => { if (!e.classList.contains('sn-opnieuw')) e.disabled = true })
    }
    if (focus) {
      const veld = root.querySelector('[data-sn-focus="concept"]')
      veld?.focus(); if (veld && selectie !== null) veld.setSelectionRange(selectie, selectie)
    }
  }
  teken(); laad()
  const timer = setInterval(() => {
    if (!bezig && !gestopt && !api.heeftOnzekereWijziging() && document.visibilityState === 'visible' && root.isConnected) laad(true)
  }, 5000)
  const zichtbaar = () => { if (!bezig && !gestopt && document.visibilityState === 'visible') laad(true) }
  document.addEventListener('visibilitychange', zichtbaar)
  const observer = new MutationObserver(() => { if (!root.isConnected) stop() })
  observer.observe(document.body, { childList: true, subtree: true })
  function stop() {
    gestopt = true; laadNr++; clearInterval(timer); observer.disconnect()
    document.removeEventListener('visibilitychange', zichtbaar); sluitDialog()
  }
  return { stop, vernieuw: laad }
}
