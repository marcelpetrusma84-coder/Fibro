// Akkoordronde voor een besloten groep. De database beslist over rechten en unanimiteit.
import { beleid } from './groep-beleid.js?v=1'
import { groepVerzoek, groepsFout } from './groep-verzoek.js?v=1'
export function maakBeslotenGroep({ rpc, context, naamVan, meld, wijziging, beschikbaar = () => {}, T = s => s, root = document }) {
  const $ = id => root.getElementById(id)
  let staat = null, groepId = null, later = '', bezig = false, timer = null, volgnummer = 0, generatie = 0, vers = false
  const rondeVan = s => s?.ronde_id || s?.gestart_op || ''
  function stemmenVan() {
    const lijst = context().leden
    return new Map((staat?.stemmen || []).filter(s => lijst.some(l => l.id === s.user_id)).map(s => [s.user_id, s.akkoord === true]))
  }
  function rechten() {
    const ctx = context(), ids = [...new Set(ctx.leden.map(l => l.id))].sort()
    const serverIds = staat?.leden_ids && [...new Set(staat.leden_ids)].sort()
    const coherent = !!staat && (serverIds ? JSON.stringify(ids) === JSON.stringify(serverIds) : staat.aantal === ids.length)
    const rol = ctx.leden.find(l => l.id === ctx.ik)?.rol
    return beleid({ rol, gereed: vers && ctx.gereed !== false && !bezig, actief: !!staat?.actief, besloten: !!staat?.besloten,
      totaal: ids.length, akkoord: [...stemmenVan().values()].filter(Boolean).length, coherent })
  }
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
      pad.setAttribute('class', 'besloten-deel' + (akkoord.has(lid.id) ? ' akkoord' : stemmenVan().get(lid.id) === false ? ' weigert' : ''))
      const title = document.createElementNS(ns,'title'); title.textContent = naamVan(lid) + ' · ' + T(akkoord.has(lid.id) ? 'Akkoord' : 'Nog geen akkoord'); pad.append(title)
      if (lid.id === context().ik && (rechten() & 8)) {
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
    const stemmen = stemmenVan(), akkoord = new Set([...stemmen].filter(([,ja]) => ja).map(([id]) => id)), mag = rechten()
    const actief = !!staat?.actief, besloten = !!staat?.besloten
    $('beslotenStatus').textContent = T(besloten ? 'Deze groep is definitief besloten.' : actief ? '{n} van {totaal} deelnemers akkoord.' : 'Er loopt nog geen akkoordronde.', { n: akkoord.size, totaal: lijst.length })
    $('beslotenStart').hidden = !owner || actief || besloten
    $('beslotenStart').disabled = !(mag & 32)
    $('beslotenFinalize').hidden = !owner || !actief || besloten
    $('beslotenFinalize').disabled = !(mag & 16)
    for (const id of ['beslotenAkkoord','beslotenWeiger']) { $(id).hidden = !actief; $(id).disabled = !(mag & 8) }
    $('beslotenAkkoord').textContent = T(akkoord.has(ctx.ik) ? 'Je bent akkoord' : 'Akkoord geven')
    $('beslotenAkkoord').disabled = !(mag & 8) || akkoord.has(ctx.ik)
    $('beslotenPromptAkkoord').disabled = !(mag & 8) || akkoord.has(ctx.ik)
    $('beslotenPromptWeiger').disabled = !(mag & 8)
    $('beslotenRad').hidden = !actief && !besloten
    $('beslotenLeden').hidden = !actief && !besloten
    if (actief || besloten) {
      for (const id of ['beslotenRad','beslotenPromptRad']) rad(id,lijst,akkoord)
      for (const id of ['beslotenLeden','beslotenPromptLeden']) {
        const vak = $(id); vak.replaceChildren()
        for (const lid of lijst) {
          const rij = document.createElement('div'); rij.className = 'besloten-lid'
          const naam = document.createElement('span'); naam.textContent = naamVan(lid)
          const nee = stemmen.get(lid.id) === false
          const status = document.createElement('span'); status.className = akkoord.has(lid.id) ? 'ja' : nee ? 'nee' : 'wacht'; status.textContent = T(akkoord.has(lid.id) ? '✓ Akkoord' : nee ? 'Niet akkoord' : 'Nog geen akkoord')
          rij.append(naam,status); vak.append(rij)
        }
      }
    }
    $('beslotenPrompt').hidden = !vers || !actief || stemmen.has(ctx.ik) || later === rondeVan(staat)
    root.body.classList.toggle('groep-besloten',besloten)
    $('beslotenFrame').hidden = !besloten
  }
  async function laad() {
    const id = context().groepId
    if (!id || bezig) return
    const volg = ++volgnummer, gen = generatie
    const { data, error } = await groepVerzoek(signal => rpc('groep_besloten_status',{p_groep:id},signal), { lezen: true })
    if (gen !== generatie || volg !== volgnummer || id !== context().groepId) return
    const geldig = data && typeof data.actief === 'boolean' && typeof data.besloten === 'boolean' && Array.isArray(data.stemmen) && Array.isArray(data.leden_ids) && Number.isInteger(data.aantal) && (!data.actief || typeof data.ronde_id === 'string')
    if (error || !geldig) {
      beschikbaar(false)
      vers = false; $('beslotenFout').hidden = false
      $('beslotenFout').textContent = groepsFout(error || { code: 'PGRST202' },T)
      teken(); return
    }
    vers = !!data; $('beslotenFout').hidden = !!data; beschikbaar(!!data); staat = data; teken()
  }
  async function actie(naam, akkoord) {
    if (bezig || !context().groepId) return
    const mag = rechten()
    if (!(mag & (naam === 'stem' ? 8 : naam === 'start' ? 32 : 16))) return
    const id = context().groepId, gen = generatie, ronde = rondeVan(staat)
    ++volgnummer
    bezig = true; teken()
    try {
      const args = {p_groep:id}; if (naam === 'stem') args.p_akkoord = akkoord
      if (naam !== 'start') args.p_ronde = ronde
      const endpoint = 'groep_besloten_' + naam + (naam === 'start' ? '' : '_ronde')
      const { data, error } = await groepVerzoek(signal => rpc(endpoint,args,signal))
      if (gen !== generatie || id !== context().groepId) return
      if (error) { vers = false; meld(groepsFout(error,T)); bezig = false; await laad(); return }
      staat = data
      vers = !!data
      if (naam === 'stem') later = rondeVan(data)
      wijziging(); teken()
    } catch (e) {
      if (gen === generatie) { vers = false; meld(groepsFout(e,T)) }
    } finally { if (gen === generatie) { bezig = false; teken() } }
  }
  $('beslotenStart').addEventListener('click', () => actie('start'))
  $('beslotenFinalize').addEventListener('click', () => actie('finaliseer'))
  for (const id of ['beslotenAkkoord','beslotenPromptAkkoord']) $(id).addEventListener('click', () => actie('stem',true))
  for (const id of ['beslotenWeiger','beslotenPromptWeiger']) $(id).addEventListener('click', () => actie('stem',false))
  $('beslotenPromptDicht').addEventListener('click', () => { later = rondeVan(staat); teken() })
  $('beslotenOpnieuw').addEventListener('click', () => laad())
  return {
    laad,
    start() { clearInterval(timer); ++generatie; groepId = context().groepId; staat = null; later = ''; bezig = false; vers = false; laad(); timer = setInterval(() => { if (!root.hidden && groepId === context().groepId) laad() },15000) },
    stop() { clearInterval(timer); timer = null; ++generatie; ++volgnummer; bezig = false; vers = false; staat = null; $('beslotenPrompt').hidden = true; $('beslotenFrame').hidden = true; root.body.classList.toggle('groep-besloten',false) },
  }
}
