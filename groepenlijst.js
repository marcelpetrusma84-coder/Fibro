// groepenlijst.js (10 nov 2026, groepschat stap 1): je groepen bovenaan de chatlijst, en de knop '+ Groep'.
// Haalt de groepen op met de functie mijn_groepen() (sql/groepen.sql). Bestaat die nog niet op de server, of is er
// geen internet, dan blijft het lijstje gewoon leeg (de knop '+ Groep' staat er wel).
const T = (s, v) => (window.T ? window.T(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
import { MAX_LEDEN } from './groepsleutel.js?v=2'
import { beleid } from './groep-beleid.js?v=1'
import { groepVerzoek, groepsFout } from './groep-verzoek.js?v=1'
if (globalThis.window) window.FIBRO_EN = Object.assign(window.FIBRO_EN || {}, {
  'Wilt u de groep verwijderen?': 'Do you want to delete the group?',
  'De groep en de groepsberichten worden voor alle leden verwijderd.': 'The group and its messages will be deleted for all members.',
  'Groep verwijderen': 'Delete group',
})
// 18 nov 2026: de groep heeft een paarse balk (zie .groep-item in chat.html) en toont hoeveel leden er zijn en hoeveel er
// maximaal in kunnen (bijvoorbeeld 3/8). Het maximum hangt af van de soort groep (chat, voice of webcam).
const GELDIG_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function groepRijHtml(g) {
  if (!g || !GELDIG_ID.test(String(g.id))) return ''
  return '<a class="vriend-item groep-item" href="groep.html?id=' + esc(g.id) + '" data-gid="' + esc(g.id) + '" style="text-decoration:none;color:inherit">'
    + '<div class="vriend-av" aria-hidden="true">👥</div>'
    + '<div style="flex:1;min-width:0"><div class="vriend-naam" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(g.naam) + '</div>'
    + '<div class="groep-teller">' + esc(T('Groepschat · {n}/{max} leden', { n: Number(g.leden) || 0, max: MAX_LEDEN[g.soort] || MAX_LEDEN.chat })) + '</div></div></a>'
}

export async function toonGroepen(supabase, el) {
  if (!el || !navigator.onLine) return
  try {
    const { data, error } = await supabase.rpc('mijn_groepen')
    if (error || !Array.isArray(data)) return
    el.innerHTML = data.map(groepRijHtml).join('')
    for (const rij of el.querySelectorAll('.groep-item')) koppelGroepVerwijderen(supabase, rij)
  } catch (e) {}
  // de schakelaar 'Groepen met onbekenden' (menu op Home) gelijk zetten met de server (een ander toestel kan hem veranderd hebben)
  try {
    const { data: s } = await supabase.from('chat_instellingen').select('groep_onbekenden').maybeSingle()
    if (s && typeof s.groep_onbekenden === 'boolean') localStorage.setItem('fibro_groep_onbekenden', s.groep_onbekenden ? '1' : '0')
  } catch (e) {}
}

// Pointer events cover mouse, touch and pen. Scrolling, dragging and releasing early cancel the hold.
function koppelGroepVerwijderen(supabase, rij) {
  let timer, pointer = null, x, y, ingehouden = false, vrijgave, bezig = false
  const stop = () => { clearTimeout(timer); timer = null; pointer = null }
  const rpc = (naam, args, lezen = false) => groepVerzoek(signal => supabase.rpc(naam, args).abortSignal(signal), { lezen })
  rij.style.touchAction = 'pan-y'
  rij.style.userSelect = 'none'
  rij.style.webkitTouchCallout = 'none'
  const abort = new AbortController()
  const observer = new MutationObserver(() => {
    if (!rij.isConnected) { stop(); abort.abort(); observer.disconnect() }
  })
  observer.observe(rij.parentNode, { childList: true })
  rij.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || bezig) return
    stop(); clearTimeout(vrijgave); ingehouden = false
    pointer = e.pointerId; x = e.clientX; y = e.clientY
    timer = setTimeout(async () => {
      timer = null; ingehouden = true; bezig = true
      try {
        const { data: sessie, error: loginFout } = await groepVerzoek(() => supabase.auth.getSession(), { lezen: true })
        if (loginFout) throw loginFout
        const ik = sessie?.session?.user?.id
        if (!ik || !rij.isConnected) return
        const { data: leden, error } = await rpc('groep_leden_info', { p_groep: rij.dataset.gid }, true)
        if (error) throw error
        const rol = Array.isArray(leden) ? leden.find(l => l.id === ik)?.rol : null
        if (!rij.isConnected || !(beleid({ rol }) & 2)) return
        await vraagVerwijderen(rij, () => rpc('groep_verwijderen', { p_groep: rij.dataset.gid }))
      } catch (error) {
        if (rij.isConnected) toonGroepslijstFout(rij, groepsFout(error, T))
      } finally { bezig = false }
    }, 3000)
  })
  rij.addEventListener('pointermove', e => {
    if (pointer === e.pointerId && Math.hypot(e.clientX - x, e.clientY - y) > 12) { ingehouden = true; stop() }
  })
  const einde = () => { stop(); vrijgave = setTimeout(() => { ingehouden = false }, 700) }
  window.addEventListener('pointerup', einde, { signal: abort.signal })
  window.addEventListener('pointercancel', einde, { signal: abort.signal })
  window.addEventListener('blur', einde, { signal: abort.signal })
  rij.addEventListener('pointerleave', stop)
  rij.addEventListener('dragstart', e => { e.preventDefault(); stop() })
  rij.addEventListener('contextmenu', e => { e.preventDefault() })
  rij.addEventListener('click', e => { if (ingehouden || bezig) { e.preventDefault(); e.stopImmediatePropagation() } }, true)
}

function toonGroepslijstFout(rij, tekst) {
  let p = rij.nextElementSibling
  if (!p?.classList.contains('groep-verwijder-fout')) {
    p = document.createElement('p'); p.className = 'groep-verwijder-fout'; p.setAttribute('role', 'alert'); rij.after(p)
  }
  p.textContent = tekst
}
function vraagVerwijderen(rij, verwijder) {
  if (document.querySelector('.groep-verwijder-dialoog')) return Promise.resolve()
  return new Promise(resolve => {
    const dialoog = document.createElement('dialog')
    dialoog.className = 'groep-verwijder-dialoog'
    dialoog.setAttribute('aria-labelledby', 'groepVerwijderTitel')
    dialoog.innerHTML = '<h2 id="groepVerwijderTitel">' + esc(T('Wilt u de groep verwijderen?')) + '</h2><p></p><p>' + esc(T('De groep en de groepsberichten worden voor alle leden verwijderd.')) + '</p><p role="alert" hidden></p><div><button type="button" data-nee autofocus>' + esc(T('Nee')) + '</button><button type="button" data-ja>' + esc(T('Ja')) + '</button></div>'
    dialoog.querySelector('p').textContent = rij.querySelector('.vriend-naam')?.textContent || ''
    const nee = dialoog.querySelector('[data-nee]'), ja = dialoog.querySelector('[data-ja]'), fout = dialoog.querySelector('[role=alert]')
    const sluit = () => { dialoog.close(); dialoog.remove(); rij.focus(); resolve() }
    nee.onclick = sluit
    dialoog.addEventListener('cancel', e => { e.preventDefault(); if (!ja.disabled) sluit() })
    ja.onclick = async () => {
      ja.disabled = nee.disabled = true; fout.hidden = true
      try {
        const { data, error } = await verwijder()
        if (error) throw error
        if (data !== true) throw { code: '22023' }
        if (rij.nextElementSibling?.classList.contains('groep-verwijder-fout')) rij.nextElementSibling.remove()
        rij.remove(); sluit()
      } catch (error) { fout.textContent = groepsFout(error, T); fout.hidden = false }
      finally { ja.disabled = nee.disabled = false }
    }
    document.body.append(dialoog); dialoog.showModal()
  })
}
