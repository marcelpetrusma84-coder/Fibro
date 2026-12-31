// SharedNotes, gebaseerd op sjabloon-widget.js. Registratie in widgets.js zet hem op Home en in Store.
import { maakSharedNotesClient, SHAREDNOTES_THEMAS } from './sharednotes-data.js?v=2'


function node(tag, klasse, tekst) {
  const element = document.createElement(tag)
  if (klasse) element.className = klasse
  if (tekst !== undefined) element.textContent = tekst
  return element
}
function stijl() {
  if (!document.getElementById('sharednotes-css')) {
    const link = node('link'); link.id = 'sharednotes-css'; link.rel = 'stylesheet'
    link.href = new URL('./sharednotes.css?v=6', import.meta.url).href
    document.head.append(link)
  }
}
// Spraak zoals in Softable: de browser stem, bij voorkeur een natuurlijke Engelse stem.
const SN_GEEN_BEHEERDER = 'Sorry, you are not the master of this note.'
const SN_TOEGESTAAN = 'Permission granted'
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, { 'De beheerder zei net nee. Je kunt het over een uur nog eens vragen.': 'The owner just said no. You can ask again in an hour.' })
const SN_GEWEIGERD = 'Permission denied'
let snSpraak = null

const SN_TEKST = 'sn_tekst_'
const SN_FONT = { standaard: 'standaard', handschrift: 'handschrift' }
const SN_GROOTTE = { klein: 'klein', normaal: 'normaal', groot: 'groot' }
const SN_GEZIEN = 'sn_gezien_'
let snHuidigeUid = 'anon'
function snLeesInstelling(naam, waarden, standaard) {
  try {
    const waarde = localStorage.getItem(SN_TEKST + naam)
    return waarden[waarde] ? waarde : standaard
  } catch { return standaard }
}
function snBewaarInstelling(naam, waarde) {
  try { localStorage.setItem(SN_TEKST + naam, waarde) } catch {}
}
function snLeesTekstInstellingen() {
  return {
    font: snLeesInstelling('font', SN_FONT, 'handschrift'),
    grootte: snLeesInstelling('grootte', SN_GROOTTE, 'normaal'),
  }
}
function pasSnTekstToe(root, instellingen = snLeesTekstInstellingen()) {
  root.dataset.snFont = instellingen.font
  root.dataset.snGrootte = instellingen.grootte
}
function snLeesGezien() {
  try { return JSON.parse(localStorage.getItem(SN_GEZIEN + snHuidigeUid) || '{}') || {} } catch { return {} }
}
function snBewaarGezien(map) {
  try { localStorage.setItem(SN_GEZIEN + snHuidigeUid, JSON.stringify(map)) } catch {}
}

function kiesEngelseStem(stemmen = []) {
  const engels = stemmen.filter(stem => /^en\b/i.test(stem.lang || ''))
  if (!engels.length) return null
  const graag = ['guy', 'ryan', 'christopher', 'eric', 'roger', 'steffan', 'david', 'mark', 'george', 'daniel', 'male']
  const score = stem => {
    const naam = String(stem.name || '').toLowerCase()
    let waarde = stem.default ? 10 : 0
    graag.forEach((woord, i) => { if (naam.includes(woord)) waarde += 260 - i * 15 })
    if (/natural|online|neural/.test(naam)) waarde += 170
    if (/male/.test(naam)) waarde += 120
    if (/female|aria|jenny|libby|zira|hazel|sonia|ava|emma/.test(naam)) waarde -= 240
    if (stem.lang === 'en-GB') waarde += 35
    if (stem.lang === 'en-US') waarde += 25
    return waarde
  }
  return engels.slice().sort((a, b) => score(b) - score(a))[0] || null
}
function spreek(tekst) {
  const synthese = globalThis.speechSynthesis
  if (!synthese || typeof globalThis.SpeechSynthesisUtterance !== 'function') return
  try {
    synthese.cancel()
    const stem = kiesEngelseStem(synthese.getVoices?.() || [])
    const uiting = new SpeechSynthesisUtterance(tekst)
    const natuurlijk = Boolean(stem && /natural|online|neural/i.test(stem.name || ''))
    uiting.lang = stem?.lang || 'en-GB'
    uiting.rate = natuurlijk ? 1.16 : 1.07
    uiting.pitch = natuurlijk ? 0.72 : 0.58
    uiting.volume = 1
    if (stem) uiting.voice = stem
    snSpraak = uiting
    uiting.onend = uiting.onerror = () => { if (snSpraak === uiting) snSpraak = null }
    synthese.speak(uiting)
  } catch { /* geen stem op dit toestel: de tekst staat er gewoon */ }
}

export function tekenSharedNotesWidget(c, { supabase, uid, T = globalThis.T, client } = {}) {
  snHuidigeUid = uid || globalThis._uid || 'anon'
  stijl()
  const t = (tekst, waarden = {}) => {
    const vertaald = typeof T === 'function' ? T(tekst, waarden) : tekst
    return String(vertaald).replace(/\{(\w+)\}/g, (m, naam) => waarden[naam] ?? m)
  }
  const root = node('section', 'sn'); root.setAttribute('aria-label', 'SharedNotes')
  root.addEventListener('click', e => e.stopPropagation())
  c.replaceChildren(root)
  if (!uid) { root.append(node('p', 'sn-status', t('Aanmelden is nodig voor SharedNotes.'))); return }
  // De paarse titelbalk van de widget klapt alles open en dicht. Na Home begint hij dicht,
  // zodat SharedNotes weinig ruimte inneemt tot je hem nodig hebt.
  const blok = c.closest('.widget-blok')
  const kop = blok?.querySelector('.widget-header')
  if (blok && kop && !blok.dataset.snUitklapKlaar) {
    blok.dataset.snUitklapKlaar = '1'
    const rijHoogte = blok.style.gridRow
    const zetWidgetDicht = dicht => {
      blok.classList.toggle('sn-dicht', dicht)
      blok.style.gridRow = dicht ? 'span 1' : rijHoogte
      c.style.display = dicht ? 'none' : ''
      kop.setAttribute('aria-expanded', String(!dicht))
    }
    let laatsteTik = 0
    kop.classList.add('sn-kop-uitklap')
    kop.setAttribute('role', 'button')
    kop.tabIndex = 0
    kop.addEventListener('click', e => {
      // Enter of spatie op het toetsenbord klapt meteen; er is geen dubbelklik nodig.
      const openMetActiviteit = () => {
        const gezien = snLeesGezien()
        let doel = '', oudste = Infinity
        for (const l of lijsten) {
          if (!snIsGedeeld(l)) continue
          const bijgewerkt = snBijgewerkt(l)
          if (bijgewerkt > (gezien[l.id] || 0) && bijgewerkt < oudste) { oudste = bijgewerkt; doel = l.id }
        }
        if (doel) {
          gekozen = doel
          const h = lijst()
          if (h) { gezien[h.id] = Math.max(gezien[h.id] || 0, snBijgewerkt(h)); snBewaarGezien(gezien) }
          teken()
        }
      }
      if (e.detail === 0) {
        e.preventDefault()
        const gingOpen = blok.classList.contains('sn-dicht')
        zetWidgetDicht(!blok.classList.contains('sn-dicht'))
        if (gingOpen) openMetActiviteit()
        return
      }
      const nu = performance.now()
      if (laatsteTik && nu - laatsteTik < 360) {
        laatsteTik = 0
        const gingOpen = blok.classList.contains('sn-dicht')
        zetWidgetDicht(!blok.classList.contains('sn-dicht'))
        if (gingOpen) openMetActiviteit()
      } else laatsteTik = nu
    })
    kop.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); zetWidgetDicht(!blok.classList.contains('sn-dicht'))
      }
    })
    zetWidgetDicht(true)
  }
  const api = client || maakSharedNotesClient(supabase, uid)
  let lijsten = [], gekozen = '', bezig = false, gestopt = false, laadNr = 0, dialog = null, naHerhaling = null
  let concept = '', metVakje = true, melding = '', fout = false, eerstGeladen = false
  let toonVerborgen = false
  let verzoekStand = null
  const gemeld = new Set()
  function meldEenmalig(sleutel, tekst) {
    if (gemeld.has(sleutel)) return
    gemeld.add(sleutel); spreek(tekst)
  }
  const lijst = () => lijsten.find(l => l.id === gekozen) || null

  function knop(tekst, actie, klasse = 'sn-knop') {
    const button = node('button', klasse, tekst); button.type = 'button'
    button.addEventListener('click', actie)
    return button
  }
  function stopTicker(tekst) {
    if (!tekst.dataset.snTicker) return
    delete tekst.dataset.snTicker
    tekst.classList.remove('sn-ticker')
    tekst.textContent = tekst.dataset.snTekst || ''
    tekst.style.removeProperty('--sn-ticker-afstand')
    tekst.style.removeProperty('--sn-ticker-duur')
  }
  // Eén tik: de regel gaat als een journaalticker lopen. Nog een tik: hij stopt weer.
  function startTicker(tekst) {
    if (tekst.dataset.snTicker || tekst.scrollWidth <= tekst.clientWidth) return
    const inhoud = tekst.dataset.snTekst || tekst.textContent
    const spoor = node('span', 'sn-tekst-spoor')
    const eerste = node('span', 'sn-tekst-deel', inhoud)
    const tweede = node('span', 'sn-tekst-deel', inhoud)
    tweede.setAttribute('aria-hidden', 'true')
    spoor.append(eerste, tweede)
    spoor.style.animationPlayState = 'paused'
    tekst.replaceChildren(spoor)
    tekst.classList.add('sn-ticker')
    tekst.dataset.snTicker = '1'
    requestAnimationFrame(() => {
      if (!tekst.dataset.snTicker || !spoor.isConnected) return
      const afstand = eerste.offsetWidth + (parseFloat(getComputedStyle(spoor).gap) || 0)
      tekst.style.setProperty('--sn-ticker-afstand', `-${afstand}px`)
      tekst.style.setProperty('--sn-ticker-duur', `${Math.max(4, afstand / 60)}s`)
      spoor.style.animationPlayState = 'running'
    })
  }
  function regelKlik(tekst, regel, nummer, vast) {
    let laatste = 0
    tekst.addEventListener('click', e => {
      // Enter of spatie op het toetsenbord opent meteen; er is geen dubbelklik nodig.
      if (e.detail === 0) { stopTicker(tekst); openRegel(regel, nummer, vast); return }
      const nu = performance.now()
      if (laatste && nu - laatste < 360) {
        laatste = 0; stopTicker(tekst); openRegel(regel, nummer, vast)
      } else {
        laatste = nu
        if (tekst.dataset.snTicker) stopTicker(tekst); else startTicker(tekst)
      }
    })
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
    if (e.code === '54000' && e.message === 'Asked too soon') return t('De beheerder zei net nee. Je kunt het over een uur nog eens vragen.')   // 31 dec 2026
    if (e.code === '54000') return t('De limiet voor deze lijst is bereikt.')
    if (['PGRST202', '42883', '42P01'].includes(e.code)) return t('SharedNotes moet nog geactiveerd worden op de server.')
    if (api.heeftOnzekereWijziging()) return t('Opslaan is niet bevestigd. Probeer dezelfde wijziging opnieuw.')
    return t('Dat lukte niet. Controleer je verbinding en probeer opnieuw.')
  }
  function snBijgewerkt(l) {
    const t = Date.parse(l?.bijgewerkt || '') || 0
    return t
  }
  function snIsGedeeld(l) {
    return (l?.deelnemers?.length || 0) > 1
  }
  async function laad(stil = false) {
    const nr = ++laadNr
    try {
      const data = await api.laad()
      if (gestopt || nr !== laadNr || bezig) return
      const nieuw = data || []
      const gezien = snLeesGezien()
      // Als iemand anders iets toevoegde aan een gedeelde lijst: open de lijst
      // die het eerst nieuwe activiteit kreeg (oudste ongeziene wijziging).
      let openDoorActiviteit = ''
      if (stil && eerstGeladen) {
        let oudste = Infinity
        for (const l of nieuw) {
          if (!snIsGedeeld(l)) continue
          const bijgewerkt = snBijgewerkt(l)
          const laatst = gezien[l.id] || 0
          if (bijgewerkt > laatst && bijgewerkt < oudste) { oudste = bijgewerkt; openDoorActiviteit = l.id }
        }
      }
      const veranderd = JSON.stringify(nieuw) !== JSON.stringify(lijsten)
      lijsten = nieuw; eerstGeladen = true
      if (!lijst()) gekozen = lijsten[0]?.id || ''
      // 31 dec 2026: niet terwijl je typt (je tekst kwam in de andere lijst terecht). Daarna gebeurt het alsnog.
      if (openDoorActiviteit && openDoorActiviteit !== gekozen && (concept.trim() || dialog || root.querySelector('input[data-sn-focus]:focus'))) openDoorActiviteit = ''
      if (openDoorActiviteit) gekozen = openDoorActiviteit
      // markeer huidige keuze als gezien wanneer gebruiker deze lijst bekijkt
      const huidig = lijst()
      if (huidig) { gezien[huidig.id] = Math.max(gezien[huidig.id] || 0, snBijgewerkt(huidig)); snBewaarGezien(gezien) }
      if (openDoorActiviteit || !stil || veranderd) teken()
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
  const themaNaam = id => t(({ supermarkt: 'Supermarkt', scrumboard: 'Scrumboard', bouwmarkt: 'Bouwmarkt' })[id] || 'Supermarkt')
  const themaKunst = id => {
    const beeld = node('img', 'sn-thema-kunst')
    beeld.src = new URL(`./assets/sharednotes-thema-${id}.svg`, import.meta.url).href
    beeld.alt = ''
    beeld.setAttribute('aria-hidden', 'true')
    return beeld
  }
  function themaKeuze(waarde) {
    const groep = node('fieldset', 'sn-thema-keuze')
    const legenda = node('legend', '', t('Kies een vaste stijl'))
    groep.append(legenda)
    for (const id of SHAREDNOTES_THEMAS) {
      const label = node('label', 'sn-thema-optie sn-thema-' + id)
      const radio = node('input', 'sn-thema-radio')
      radio.type = 'radio'; radio.name = 'sharednotes-thema'; radio.value = id; radio.checked = id === waarde
      radio.setAttribute('aria-label', themaNaam(id))
      const beeld = node('span', 'sn-thema-miniatuur')
      beeld.append(themaKunst(id))
      const tekst = node('span', 'sn-thema-tekst')
      tekst.append(node('strong', '', themaNaam(id)), node('small', '', t(({
        supermarkt: 'Lijntjespapier voor boodschappen en dagelijkse lijstjes.',
        scrumboard: 'Een overzichtelijk bord met Open, Afgerond en Vervallen.',
        bouwmarkt: 'Werkbankblauwdruk, gereedschap en stevige werkplaatskaarten.',
      })[id])))
      label.append(radio, beeld, tekst)
      groep.append(label)
    }
    return groep
  }
  function nieuweLijst() {
    const { inhoud, bericht } = venster(t('Nieuwe lijst'))
    const label = node('label', 'sn-label', t('Lijstnaam'))
    const naam = node('input', 'sn-invoer'); naam.maxLength = 80; naam.required = true
    naam.value = t('Nieuwe lijst'); label.append(naam)
    const thema = themaKeuze('supermarkt')
    const form = node('form', 'sn-form')
    const maak = node('button', 'sn-knop sn-primair', t('Maak lijst')); maak.type = 'submit'
    form.append(label, thema, node('p', 'sn-thema-uitleg', t('Het thema staat vast na het aanmaken.')), maak); inhoud.append(form)
    form.onsubmit = async e => {
      e.preventDefault(); if (!naam.value.trim()) { naam.focus(); return }
      maak.disabled = true
      const gekozenThema = thema.querySelector('input[name="sharednotes-thema"]:checked')?.value || 'supermarkt'
      await bewaar(() => api.maak(naam.value.trim(), gekozenThema), sluitDialog, bericht)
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
    const isEigenaar = () => vastgelegdeLijst.eigenaar === uid
    const mijnVerzoek = () => (vastgelegdeLijst.verzoeken || [])
      .find(v => v.regel === regel.id && v.gebruiker === uid)
    const verwijder = knop(t('Verwijderen'), () => {
      const verzoek = mijnVerzoek()
      // Alleen de beheerder mag meteen verwijderen. Een deelnemer hoort eerst dat hij niet de beheerder is
      // en kan daarna om toestemming vragen.
      if (!isEigenaar() && verzoek?.status !== 'ja') {
        const box = node('div', 'sn-verwijdervraag sn-spraakblok')
        if (verzoek?.status === 'nee') {
          spreek(SN_GEWEIGERD)
          box.append(node('p', 'sn-spraak sn-geweigerd', SN_GEWEIGERD))
        } else {
          spreek(SN_GEEN_BEHEERDER)
          box.append(node('p', 'sn-spraak', SN_GEEN_BEHEERDER))
          if (!verzoek) {
            const vraag = knop('Vraag toestemming', () => {
              vraag.disabled = true
              bewaar(() => api.wijzig(vastgelegdeLijst, {
                soort: 'verzoeken', regel: regel.id, verzoek: crypto.randomUUID(),
              }), sluitDialog, bericht)
            }, 'sn-knop sn-primair')
            box.append(vraag)
          } else {
            box.append(node('p', '', 'Wacht op toestemming van de beheerder…'))
          }
        }
        inhoud.append(box)
        return
      }
      verwijder.disabled = true
      const vraag = node('div', 'sn-verwijdervraag', t('Deze regel verwijderen?'))
      if (!isEigenaar()) {
        spreek(SN_TOEGESTAAN)
        vraag.prepend(node('p', 'sn-spraak sn-gunstig', SN_TOEGESTAAN))
      }
      vraag.append(knop(t('Ja, verwijderen'), () => bewaar(() => api.wijzig(vastgelegdeLijst,
        { soort: 'verwijderen', id: regel.id }), sluitDialog, bericht), 'sn-knop sn-gevaar'),
      knop(t('Annuleren'), () => { vraag.remove(); verwijder.disabled = false }))
      inhoud.append(vraag)
    }, 'sn-knop sn-gevaar')
    acties.append(opslaan, doorstrepen, verwijder)
    inhoud.append(tekst, vakLabel)
    if (!isEigenaar()) {
      const verzoek = mijnVerzoek()
      if (verzoek?.status === 'ja') inhoud.append(node('p', 'sn-spraak sn-gunstig', SN_TOEGESTAAN))
      if (verzoek?.status === 'nee') inhoud.append(node('p', 'sn-spraak sn-geweigerd', SN_GEWEIGERD))
      if (verzoek?.status === 'open') inhoud.append(node('p', 'sn-spraak', 'Wacht op toestemming van de beheerder…'))
    }
    inhoud.append(acties)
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
    const maakPijl = (symbool, richting, titel, uit) => {
      const pijl = knop(symbool, () => bewaar(() => api.wijzig(vast, { soort: 'verplaatsen', id: regel.id, richting })),
        'sn-pijl ' + (richting === 'omhoog' ? 'sn-pijl-op' : 'sn-pijl-neer'))
      pijl.setAttribute('aria-label', t(titel)); pijl.disabled = uit
      return pijl
    }
    // Omhoog blijft links, omlaag staat helemaal rechts zodat je niet snel de verkeerde raakt.
    const omhoog = maakPijl('↑', 'omhoog', 'Omhoog', nummer === 1)
    const omlaag = maakPijl('↓', 'omlaag', 'Omlaag', nummer === vast.regels.filter(r => !r.verwijderd_op).length)
    const n = node('span', 'sn-nummer', String(nummer).padStart(2, '0'))
    const vak = node('span', 'sn-checkbox-plek')
    if (regel.afvinkbaar) {
      const check = node('input'); check.type = 'checkbox'; check.checked = regel.klaar
      check.setAttribute('aria-label', t('Regel {n} afvinken', { n: nummer }))
      check.onchange = () => bewaar(() => api.wijzig(vast, { soort: 'klaar', id: regel.id, waarde: check.checked }))
      vak.append(check)
    }
    const tekst = node('button', 'sn-regeltekst', regel.tekst)
    tekst.type = 'button'
    tekst.dataset.snTekst = regel.tekst
    tekst.setAttribute('aria-label', t('Regel {n} openen', { n: nummer }) + ': ' + regel.tekst)
    tekst.title = regel.tekst
    regelKlik(tekst, regel, nummer, vast)
    rij.append(omhoog, n, vak, tekst, omlaag)
    return rij
  }
  function openInstellingen() {
    const { inhoud } = venster(t('Instellingen'))
    const inst = snLeesTekstInstellingen()
    const form = node('div', 'sn-form sn-instellingen')

    const fontGroep = node('fieldset', 'sn-thema-keuze sn-instel-keuze')
    fontGroep.append(node('legend', '', t('Lettertype')))
    for (const [waarde, naam] of [['standaard', t('Standaard')], ['handschrift', t('Handgeschreven')]]) {
      const label = node('label', 'sn-thema-optie sn-instel-optie')
      const radio = node('input', 'sn-thema-radio')
      radio.type = 'radio'; radio.name = 'sn-font'; radio.value = waarde; radio.checked = inst.font === waarde
      radio.onchange = () => { inst.font = waarde; snBewaarInstelling('font', waarde); pasSnTekstToe(root, inst) }
      const voorbeeld = node('span', 'sn-instel-voorbeeld ' + (waarde === 'handschrift' ? 'sn-voorbeeld-hand' : 'sn-voorbeeld-standaard'), 'Aa Bb 123')
      const tekst = node('span', 'sn-thema-tekst')
      tekst.append(node('strong', '', naam), node('small', '', waarde === 'handschrift' ? t('Los en handgeschreven, zoals nu.') : t('Rustig en recht, zoals de rest van Stekky.')))
      label.append(radio, voorbeeld, tekst); fontGroep.append(label)
    }

    const grootteGroep = node('fieldset', 'sn-thema-keuze sn-instel-keuze')
    grootteGroep.append(node('legend', '', t('Lettergrootte')))
    for (const [waarde, naam, voorbeeld] of [['klein', t('Klein'), 'Aa'], ['normaal', t('Normaal'), 'Aa'], ['groot', t('Groot'), 'Aa']]) {
      const label = node('label', 'sn-thema-optie sn-instel-optie')
      const radio = node('input', 'sn-thema-radio')
      radio.type = 'radio'; radio.name = 'sn-grootte'; radio.value = waarde; radio.checked = inst.grootte === waarde
      radio.onchange = () => { inst.grootte = waarde; snBewaarInstelling('grootte', waarde); pasSnTekstToe(root, inst) }
      const v = node('span', 'sn-instel-voorbeeld sn-voorbeeld-grootte-' + waarde, voorbeeld)
      const tekst = node('span', 'sn-thema-tekst')
      tekst.append(node('strong', '', naam))
      label.append(radio, v, tekst); grootteGroep.append(label)
    }

    const hint = node('p', 'sn-thema-uitleg', t('Dit geldt alleen voor jouw SharedNotes op dit toestel.'))
    form.append(fontGroep, grootteGroep, hint)
    inhoud.append(form)
  }

  function teken() {
    if (gestopt) return
    const focus = root.contains(document.activeElement) ? document.activeElement?.dataset.snFocus : null
    const selectie = focus ? document.activeElement.selectionStart : null
    root.replaceChildren()
    const huidig = lijst()
    root.dataset.thema = huidig?.thema || 'supermarkt'
    pasSnTekstToe(root)
    const kop = node('header', 'sn-kop')
    const gedeeld = Boolean(huidig && (huidig.deelnemers?.length || 0) > 1)
    const deelStatus = node('span', 'sn-delen-status', gedeeld ? '👥' : '🔒')
    deelStatus.title = gedeeld ? t('Gedeeld met anderen') : t('Alleen voor jou')
    deelStatus.setAttribute('aria-label', deelStatus.title)
    const merk = node('div', 'sn-merk-wrap')
    merk.append(node('span', 'sn-merk', 'SharedNotes'), deelStatus)
    kop.append(merk)
    const nieuwe = knop('+', nieuweLijst, 'sn-rond'); nieuwe.setAttribute('aria-label', t('Nieuwe lijst'))
    const herlaad = knop('↻', () => laad(), 'sn-rond'); herlaad.setAttribute('aria-label', t('Vernieuwen'))
    const instellingen = knop('⚙', openInstellingen, 'sn-rond sn-rond-instel'); instellingen.setAttribute('aria-label', t('Instellingen'))
    kop.append(herlaad, instellingen, nieuwe); root.append(kop)
    if (huidig) {
      const balk = node('div', 'sn-balk')
      const kies = node('select', 'sn-select sn-lijstkeuze'); kies.setAttribute('aria-label', t('Lijstnaam'))
      for (const l of lijsten) { const optie = node('option', '', l.titel); optie.value = l.id; kies.append(optie) }
      kies.value = gekozen; kies.onchange = () => {
        gekozen = kies.value; toonVerborgen = false
        const h = lijst(); if (h) { const g = snLeesGezien(); g[h.id] = Math.max(g[h.id] || 0, snBijgewerkt(h)); snBewaarGezien(g) }
        teken()
      }
      const thema = node('span', 'sn-thema-label', themaNaam(huidig.thema))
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
      if (huidig.thema === 'bouwmarkt') {
        const merkbeeld = themaKunst('bouwmarkt'); merkbeeld.classList.add('sn-bouwmarkt-beeld')
        merkbeeld.setAttribute('aria-hidden', 'true'); titellijntje.append(merkbeeld)
      }
      titellijntje.append(titel, namen); papier.append(titellijntje)
      // Verzoeken om een regel te verwijderen: de beheerder beslist, de deelnemer ziet en hoort het antwoord.
      const verzoeken = huidig.verzoeken || []
      if (huidig.eigenaar === uid) {
        const open = verzoeken.filter(v => v.status === 'open')
        if (open.length) {
          const box = node('section', 'sn-verzoeken')
          box.append(node('h4', 'sn-verzoeken-titel', 'Verzoeken om te verwijderen'))
          for (const v of open) {
            const doelregel = huidig.regels.find(r => r.id === v.regel)
            const rij = node('div', 'sn-verzoek')
            rij.append(node('p', 'sn-verzoek-tekst', '{naam} wil deze regel verwijderen:'.replace('{naam}', v.naam || '')),
              node('p', 'sn-verzoek-regel', doelregel?.tekst || ''))
            const knoppen = node('div', 'sn-verzoek-knoppen')
            knoppen.append(
              knop('Toestaan', () => bewaar(() => api.wijzig(huidig,
                { soort: 'beslissen', verzoek: v.id, waarde: true })), 'sn-knop sn-primair'),
              knop('Weigeren', () => bewaar(() => api.wijzig(huidig,
                { soort: 'beslissen', verzoek: v.id, waarde: false }))))
            rij.append(knoppen); box.append(rij)
          }
          papier.append(box)
        }
      } else {
        const mijn = verzoeken.filter(v => v.gebruiker === uid)
        if (mijn.length) {
          const box = node('section', 'sn-verzoeken sn-mijn-verzoeken')
          for (const v of mijn) {
            const doelregel = huidig.regels.find(r => r.id === v.regel)
            const zin = v.status === 'ja' ? SN_TOEGESTAAN : v.status === 'nee' ? SN_GEWEIGERD
              : 'Wacht op toestemming van de beheerder…'
            const rij = node('div', 'sn-verzoek')
            rij.append(node('p', 'sn-verzoek-tekst', zin),
              node('p', 'sn-verzoek-regel', doelregel?.tekst || ''))
            box.append(rij)
          }
          papier.append(box)
        }
        // Zodra de beheerder beslist, hoort en leest de deelnemer het antwoord één keer.
        const stand = new Map(mijn.map(v => [v.id, v.status]))
        if (verzoekStand) {
          for (const [id, status] of stand) {
            const vorige = verzoekStand.get(id)
            if (vorige === 'open' && status === 'ja') meldEenmalig('verzoek-ja-' + id, SN_TOEGESTAAN)
            if (vorige === 'open' && status === 'nee') meldEenmalig('verzoek-nee-' + id, SN_GEWEIGERD)
          }
        }
        verzoekStand = stand
      }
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
