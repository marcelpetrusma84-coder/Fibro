// Akkoordronde voor een besloten groep. De database beslist over rechten en unanimiteit.
export function maakBeslotenGroep({ rpc, context, naamVan, meld, wijziging, beschikbaar = () => {}, T = s => s, root = document }) {
  const $ = id => root.getElementById(id)
  let staat = null, groepId = null, later = '', bezig = false, timer = null, volgnummer = 0
  function rad(id, lijst, akkoord) {
    const vak = $(id); vak.replaceChildren()
    const ns = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 240 240')
    lijst.forEach((lid, i) => {
      const start = i * Math.PI * 2 / lijst.length - Math.PI / 2
      const eind = (i + 1) * Math.PI * 2 / lijst.length - Math.PI / 2
      const x = a => 120 + 108 * Math.cos(a), y = a => 120 + 108 * Math.sin(a)
      const pad = document.createElementNS(ns, 'path')
      pad.setAttribute('d', lijst.length === 1 ? 'M120 12a108 108 0 1 1 0 216a108 108 0 1 1 0-216' : `M120 120L${x(start)} ${y(start)}A108 108 0 ${eind-start > Math.PI ? 1 : 0} 1 ${x(eind)} ${y(eind)}Z`)
      pad.setAttribute('class', 'besloten-deel' + (akkoord.has(lid.id) ? ' akkoord' : ''))
      const title = document.createElementNS(ns,'title'); title.textContent = naamVan(lid) + ' · ' + T(akkoord.has(lid.id) ? 'Akkoord' : 'Nog geen akkoord'); pad.append(title)
      if (lid.id === context().ik && staat?.actief) {
        pad.setAttribute('role','button'); pad.setAttribute('tabindex','0'); pad.setAttribute('aria-label', T('Akkoord geven'))
        pad.style.cursor = 'pointer'; pad.addEventListener('click', () => actie('stem',true))
        pad.addEventListener('keydown', e => { if (['Enter',' '].includes(e.key)) { e.preventDefault(); actie('stem',true) } })
      }
      svg.append(pad)
      const label = document.createElementNS(ns,'text')
      const middenhoek = (start + eind) / 2
      label.setAttribute('x',String(120 + 78 * Math.cos(middenhoek))); label.setAttribute('y',String(124 + 78 * Math.sin(middenhoek)))
      label.setAttribute('text-anchor','middle'); label.setAttribute('fill','#fff'); label.setAttribute('font-size','12'); label.setAttribute('font-weight','700')
      label.style.pointerEvents = 'none'; label.style.paintOrder = 'stroke'; label.setAttribute('stroke','#153025'); label.setAttribute('stroke-width','2')
      label.textContent = lid.id === context().ik ? T('Jij') : naamVan(lid).slice(0,2).toUpperCase()
      svg.append(label)
    })
    const midden = document.createElementNS(ns,'circle'); midden.setAttribute('cx','120'); midden.setAttribute('cy','120'); midden.setAttribute('r','48'); midden.setAttribute('class','besloten-midden'); svg.append(midden)
    const tekst = document.createElementNS(ns,'text'); tekst.setAttribute('x','120'); tekst.setAttribute('y','126'); tekst.setAttribute('text-anchor','middle'); tekst.setAttribute('class','besloten-midden-tekst'); tekst.textContent = akkoord.size + '/' + lijst.length; svg.append(tekst)
    vak.append(svg)
  }
  function teken() {
    const ctx = context(), lijst = ctx.leden, owner = ctx.owner
    const akkoord = new Set((staat?.stemmen || []).filter(s => s.akkoord && lijst.some(l => l.id === s.user_id)).map(s => s.user_id))
    const actief = !!staat?.actief, besloten = !!staat?.besloten
    $('beslotenStatus').textContent = T(besloten ? 'Deze groep is definitief besloten.' : actief ? '{n} van {totaal} deelnemers akkoord.' : 'Er loopt nog geen akkoordronde.', { n: akkoord.size, totaal: lijst.length })
    $('beslotenStart').hidden = !owner || actief || besloten
    $('beslotenStart').disabled = bezig || !staat
    $('beslotenFinalize').hidden = !owner || !actief || besloten
    $('beslotenFinalize').disabled = bezig || akkoord.size !== lijst.length || !lijst.length
    for (const id of ['beslotenAkkoord','beslotenWeiger']) { $(id).hidden = !actief; $(id).disabled = bezig }
    $('beslotenAkkoord').textContent = T(akkoord.has(ctx.ik) ? 'Je bent akkoord' : 'Akkoord geven')
    $('beslotenAkkoord').disabled = bezig || akkoord.has(ctx.ik)
    $('beslotenPromptAkkoord').disabled = bezig || akkoord.has(ctx.ik)
    $('beslotenPromptWeiger').disabled = bezig
    $('beslotenRad').hidden = !actief && !besloten
    $('beslotenLeden').hidden = !actief && !besloten
    if (actief || besloten) {
      for (const id of ['beslotenRad','beslotenPromptRad']) rad(id,lijst,akkoord)
      for (const id of ['beslotenLeden','beslotenPromptLeden']) {
        const vak = $(id); vak.replaceChildren()
        for (const lid of lijst) {
          const rij = document.createElement('div'); rij.className = 'besloten-lid'
          const naam = document.createElement('span'); naam.textContent = naamVan(lid)
          const status = document.createElement('span'); status.className = akkoord.has(lid.id) ? 'ja' : 'wacht'; status.textContent = T(akkoord.has(lid.id) ? '✓ Akkoord' : 'Nog geen akkoord')
          rij.append(naam,status); vak.append(rij)
        }
      }
    }
    $('beslotenPrompt').hidden = !actief || akkoord.has(ctx.ik) || later === staat?.gestart_op
    root.body.classList.toggle('groep-besloten',besloten)
    $('beslotenFrame').hidden = !besloten
  }
  async function laad() {
    const id = context().groepId
    if (!id || bezig) return
    const volg = ++volgnummer
    const { data, error } = await rpc('groep_besloten_status',{p_groep:id})
    if (volg !== volgnummer || id !== context().groepId) return
    if (error) {
      beschikbaar(false)
      staat = null; $('beslotenFout').hidden = false
      $('beslotenFout').textContent = T('De groepsfunctie is nog niet beschikbaar op de server. Probeer het later opnieuw.')
      teken(); return
    }
    $('beslotenFout').hidden = true; beschikbaar(!!data); staat = data; teken()
  }
  async function actie(naam, akkoord) {
    if (bezig || !context().groepId) return
    if (naam !== 'stem' && !context().owner) return
    const id = context().groepId
    ++volgnummer
    bezig = true; teken()
    try {
      const args = {p_groep:id}; if (naam === 'stem') args.p_akkoord = akkoord
      const { data, error } = await rpc('groep_besloten_' + naam,args)
      if (id !== context().groepId) return
      if (error) { meld(T('Opslaan lukte niet. Probeer het opnieuw.')); return }
      staat = data
      if (naam === 'stem') later = data?.gestart_op || ''
      wijziging(); teken()
    } catch (e) {
      meld(T('Opslaan lukte niet. Probeer het opnieuw.'))
    } finally { bezig = false; teken() }
  }
  $('beslotenStart').addEventListener('click', () => actie('start'))
  $('beslotenFinalize').addEventListener('click', () => actie('finaliseer'))
  for (const id of ['beslotenAkkoord','beslotenPromptAkkoord']) $(id).addEventListener('click', () => actie('stem',true))
  for (const id of ['beslotenWeiger','beslotenPromptWeiger']) $(id).addEventListener('click', () => actie('stem',false))
  $('beslotenPromptDicht').addEventListener('click', () => { later = staat?.gestart_op || ''; teken() })
  return {
    laad,
    start() { clearInterval(timer); groepId = context().groepId; staat = null; later = ''; laad(); timer = setInterval(() => { if (!root.hidden && groepId === context().groepId) laad() },15000) },
    stop() { clearInterval(timer); timer = null; ++volgnummer; staat = null; $('beslotenPrompt').hidden = true },
  }
}
