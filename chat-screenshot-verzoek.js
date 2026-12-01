// Privacyverzoek via het bestaande afgeschermde vriendenpaarkanaal.
// Dit is geen screenshotblokkade. Een bevestiging betekent alleen dat de andere app het verzoek ontving.
export const SCREENSHOT_EVENT = 'screenshot-verzoek'
export function maakScreenshotVerzoek({ stuurNaar, opBericht, opOnline, opNieuwePagina,
  gewijzigd = () => {}, maakId = (() => { let n=0; const p=Date.now().toString(36); return () => p+'-'+(++n) })() } = {}) {
  const staten=new Map(), cleanup=[]
  let gesprek=null, gestopt=false
  const staat=id => {
    if (!staten.has(id)) staten.set(id,{ eigen:false, ander:false, ingesteld:false, bezorgd:false, token:null })
    return staten.get(id)
  }
  const info=() => gesprek ? { gesprek,...staat(gesprek) } : { gesprek:null,eigen:false,ander:false,ingesteld:false,bezorgd:false }
  const teken=() => { if (!gestopt) gewijzigd(info()) }
  async function zend(id,data) {
    try { return await stuurNaar?.(id,SCREENSHOT_EVENT,data) === 'ok' } catch { return false }
  }
  function deel(id) {
    if (gestopt || !id) return
    const s=staat(id), token=maakId()
    s.token=token;s.bezorgd=false
    if (id===gesprek) teken()
    void zend(id,{ type:'stand',aan:s.eigen,token })
  }
  function synchroniseer() {
    if (gestopt || !gesprek) return
    deel(gesprek);void zend(gesprek,{type:'haal'})
  }
  function ontvang(data,van) {
    if (gestopt || !van || !data || typeof data!=='object' || Array.isArray(data)) return
    if (data.type==='haal') { deel(van);return }
    if (typeof data.token!=='string' || data.token.length<1 || data.token.length>100) return
    const s=staat(van)
    if (data.type==='stand' && typeof data.aan==='boolean') {
      s.ander=data.aan
      void zend(van,{type:'ontvangen',token:data.token})
    } else if (data.type==='ontvangen' && data.token===s.token) s.bezorgd=true
    else return
    if (van===gesprek) teken()
  }
  const luister=opBericht?.(SCREENSHOT_EVENT,ontvang)
  if (typeof luister==='function') cleanup.push(luister)
  const online=opOnline?.(w => {
    if (w?.online && w.id===gesprek || w?.id===null) synchroniseer()
  })
  if (typeof online==='function') cleanup.push(online)
  const pagina=opNieuwePagina?.(id => { if (id===gesprek) synchroniseer() })
  if (typeof pagina==='function') cleanup.push(pagina)
  return {
    kiesGesprek(id) { gesprek=id==null?null:String(id);teken();synchroniseer() },
    zet(aan) {
      if (gestopt || !gesprek || typeof aan!=='boolean') return
      const s=staat(gesprek);s.eigen=aan;s.ingesteld=true;deel(gesprek)
    },
    synchroniseer, info,
    stop() { if (gestopt)return;gestopt=true;cleanup.forEach(fn=>fn());staten.clear();gesprek=null }
  }
}

export function maakScreenshotVerzoekUI({ knop, melding, dialoog, schakelaar, status, sluiten,
  T = s => s, ...kanaal } = {}) {
  if (!knop || !melding || !dialoog || !schakelaar || !status || !sluiten) throw new TypeError('Screenshot request needs its controls')
  const teken = s => {
    knop.disabled=!s.gesprek;schakelaar.disabled=!s.gesprek;schakelaar.checked=s.eigen
    knop.dataset.screenshotActief=String(s.eigen||s.ander)
    melding.hidden=!s.ander
    if (!s.gesprek && dialoog.open) dialoog.close()
    status.textContent=s.ingesteld && !s.bezorgd ? T('Wijziging nog niet bevestigd door de andere app.')
      : s.eigen && s.bezorgd ? T('Verzoek aangekomen bij je gesprekspartner.')
      : s.ander ? T('Je gesprekspartner vraagt ook om geen screenshots te maken.') : T('Je hebt geen privacyverzoek aan staan.')
  }
  const model=maakScreenshotVerzoek({...kanaal,gewijzigd:teken})
  const open=()=>{if(knop.disabled)return;dialoog.showModal();knop.setAttribute('aria-expanded','true')}
  const sluit=()=>dialoog.close()
  const gesloten=()=>knop.setAttribute('aria-expanded','false')
  const wijzig=()=>model.zet(schakelaar.checked)
  knop.addEventListener('click',open);sluiten.addEventListener('click',sluit)
  dialoog.addEventListener('close',gesloten);schakelaar.addEventListener('change',wijzig)
  teken(model.info())
  return {...model,
    kiesGesprek(id) { if(dialoog.open)dialoog.close();model.kiesGesprek(id) },
    stop() { model.stop();knop.removeEventListener('click',open);sluiten.removeEventListener('click',sluit);dialoog.removeEventListener('close',gesloten);schakelaar.removeEventListener('change',wijzig);dialoog.close();knop.disabled=true;melding.hidden=true }
  }
}
