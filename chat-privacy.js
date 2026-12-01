// Lokale kijkstand per gesprek: uit → vervagen → glas → glas met nieuwste → subtiel → uit.
// De glasgrens is een momentopname; nieuwe berichten vallen erbuiten maar blijven vervaagd.
export function maakChatPrivacy({ knop, berichten, kop, naam, avatar, status, invoer,
  doc = knop?.ownerDocument || globalThis.document, T = (s => s) } = {}) {
  if (!knop || !berichten || !kop || !naam || !doc) throw new TypeError('Chat privacy needs its chat elements')
  const win = doc.defaultView || globalThis
  const gesprekken = new Map(), nodeIds = new WeakMap(), cleanup = []
  const origineelInert = new Map(), onthulKnoppen = new Map(), beheerdeRijen = new Set()
  const verhuldeTekst = new Map()
  let gesprek = null, huidig = null, laden = false, gestopt = false, frame = null, teller = 0
  const raf = fn => win.requestAnimationFrame ? win.requestAnimationFrame(fn) : win.setTimeout(fn, 0)
  const cancel = id => win.cancelAnimationFrame ? win.cancelAnimationFrame(id) : win.clearTimeout(id)
  const glas = doc.createElement('div')
  glas.className = 'chat-privacy-glass'; glas.hidden = true; glas.setAttribute('aria-hidden', 'true')
  doc.body.appendChild(glas)
  const badge = knop.querySelector('[data-privacy-stap]')
  const kopdelen = [naam, avatar, status].filter(Boolean)
  const mode = () => huidig?.mode || 0
  function sleutel(node) {
    if (node.dataset?.mid) return 'bericht:' + node.dataset.mid
    if (!nodeIds.has(node)) nodeIds.set(node, ++teller)
    return 'node:' + nodeIds.get(node)
  }
  function plan() {
    if (!gestopt && frame === null) frame = raf(() => { frame = null; tekenBerichten(); tekenGlas() })
  }
  const isBericht = node => Boolean(node.dataset?.mid || node.matches?.('.msg-row,.belregel'))
  const nieuwste = () => [...berichten.children].filter(isBericht).at(-1)
  function zetInert(node, waarde) {
    if (!origineelInert.has(node)) origineelInert.set(node, node.inert === true)
    node.inert = waarde
  }
  function herstelInert(node) {
    if (origineelInert.has(node)) { node.inert = origineelInert.get(node); origineelInert.delete(node) }
  }
  function verwijderKnop(rij) { onthulKnoppen.get(rij)?.remove(); onthulKnoppen.delete(rij) }
  function herstelTekst(node, oud) {
    if (node.nodeValue === oud.masker) node.nodeValue = oud.tekst
    verhuldeTekst.delete(node)
  }
  function tekenTekst() {
    const gebruikt = new Set(), letters = 'abcdefghijklmnopqrstuvwxyz'
    function bezoek(node) {
      if (node.classList?.contains('chat-privacy-onthul')) return
      if (node.nodeType === 3 && node.nodeValue.trim()) {
        gebruikt.add(node)
        let oud = verhuldeTekst.get(node)
        if (!oud || (node.nodeValue !== oud.masker && node.nodeValue !== oud.tekst)) {
          const tekst = node.nodeValue
          // Alleen de weergave: geen woorden bewaren in attributen of de berichtgegevens wijzigen.
          let i = 0
          const masker = tekst.replace(/[\p{L}\p{N}]/gu, c => {
            const n = (c.codePointAt(0) + ++i * 17 + 11) % 26
            const v = letters[n] === c.toLowerCase() ? letters[(n + 1) % 26] : letters[n]
            return c === c.toUpperCase() && c !== c.toLowerCase() ? v.toUpperCase() : v
          })
          oud = { tekst, masker }; verhuldeTekst.set(node, oud)
        }
        if (node.nodeValue !== oud.masker) node.nodeValue = oud.masker
      } else for (const kind of node.childNodes || []) bezoek(kind)
    }
    if (mode() === 4 && !laden) {
      for (const deel of kopdelen) bezoek(deel)
      for (const rij of berichten.children) if (!Object.hasOwn(rij.dataset, 'chatPrivacyOnthuld')) bezoek(rij)
    }
    for (const [node, oud] of verhuldeTekst) if (!gebruikt.has(node)) herstelTekst(node, oud)
  }
  function tekenBerichten() {
    const rijen = new Set([...berichten.children]), stand = mode(), laatste = nieuwste()
    const laatsteKey = laatste ? sleutel(laatste) : null
    // In de handmatige laatste-berichtstanden vervaagt het vorige bij ieder volgend bericht.
    if (huidig && !laden) {
      if ([1,4].includes(stand) && huidig.laatste !== laatsteKey) huidig.onthuld.clear()
      huidig.laatste = laatsteKey
    }
    for (const rij of beheerdeRijen) if (!rijen.has(rij)) {
      verwijderKnop(rij); delete rij.dataset.chatPrivacyKlikbaar; delete rij.dataset.chatPrivacyOnthuld; delete rij.dataset.chatPrivacyOog; beheerdeRijen.delete(rij)
    }
    for (const rij of rijen) {
      beheerdeRijen.add(rij)
      const key = sleutel(rij), onthuld = stand === 3 ? rij === laatste : stand !== 0 && huidig?.onthuld.has(key)
      const nieuwInkomend = stand !== 0 && !laden && isBericht(rij) && !rij.classList?.contains('out') && !huidig.bestaand.has(key)
      const aanklikbaar = !laden && ([1,4].includes(stand) ? rij === laatste : stand === 2 && nieuwInkomend)
      delete rij.dataset.chatPrivacyKlikbaar; delete rij.dataset.chatPrivacyOnthuld
      if (onthuld) rij.dataset.chatPrivacyOnthuld = ''
      const schakelOog = [1,4].includes(stand) && rij === laatste && !laden
      if (aanklikbaar && (!onthuld || schakelOog)) {
        if (!onthuld) rij.dataset.chatPrivacyKlikbaar = ''
        zetInert(rij, false)
        for (const kind of rij.children) if (kind !== onthulKnoppen.get(rij)) {
          if (onthuld) herstelInert(kind); else zetInert(kind, true)
        }
        if (!onthulKnoppen.has(rij)) {
          const knop = doc.createElement('button')
          knop.type = 'button'; knop.className = 'chat-privacy-onthul'
          knop.addEventListener('click', event => {
            event.preventDefault(); event.stopPropagation()
            if (!huidig || !mode() || laden) return
            if (huidig.onthuld.has(key)) huidig.onthuld.delete(key); else huidig.onthuld.add(key)
            teken()
          })
          onthulKnoppen.set(rij, knop); rij.appendChild(knop)
        }
        const oog = onthulKnoppen.get(rij), tekst = onthuld ? T('Bericht vervagen') : T('Nieuw bericht tonen')
        oog.setAttribute('aria-label', tekst); oog.title = tekst; oog.setAttribute('aria-pressed', String(onthuld))
        if (schakelOog) rij.dataset.chatPrivacyOog = ''; else delete rij.dataset.chatPrivacyOog
        if (onthuld) oog.dataset.onthuld = ''; else delete oog.dataset.onthuld
      } else {
        delete rij.dataset.chatPrivacyOog
        verwijderKnop(rij)
        for (const kind of rij.children) herstelInert(kind)
        if (stand && !onthuld) zetInert(rij, true); else herstelInert(rij)
      }
    }
    for (const node of [...origineelInert.keys()]) if (!berichten.contains(node)) herstelInert(node)
    tekenTekst()
  }
  function tekenGlas() {
    if (gestopt || laden || ![2,3].includes(mode())) { glas.hidden = true; return }
    const m = berichten.getBoundingClientRect(), k = kop.getBoundingClientRect(), n = naam.getBoundingClientRect()
    if (!m.width || !m.height || !n.width || !k.height) { glas.hidden = true; return }
    const inputTop = invoer?.getBoundingClientRect().top
    const ondergrens = Math.min(m.bottom, win.innerHeight || m.bottom, inputTop > m.top ? inputTop : m.bottom)
    let laatste = k.bottom
    for (const kind of berichten.children) {
      if (!huidig.grens.has(sleutel(kind))) continue
      const r = kind.getBoundingClientRect()
      if (r.height && r.bottom > m.top) laatste = Math.max(laatste, Math.min(ondergrens, r.bottom))
    }
    if (mode() === 3) {
      const laatsteRij = nieuwste()?.getBoundingClientRect()
      if (laatsteRij?.height) laatste = Math.min(laatste, laatsteRij.top)
    }
    const top = Math.max(k.top, n.top - 5, 0), bottom = Math.max(k.bottom, Math.min(ondergrens, laatste))
    const hoogte = Math.max(0, bottom - top), knik = Math.max(0, Math.min(hoogte, k.bottom - top))
    const links = Math.max(0, Math.min(m.width, n.left - m.left - 5))
    const rechts = Math.max(links, Math.min(m.width, n.right - m.left + 5))
    glas.style.left = m.left + 'px'; glas.style.top = top + 'px'; glas.style.width = m.width + 'px'; glas.style.height = hoogte + 'px'
    // Bovenaan ligt alleen de naam onder het glas; Terug/Bellen blijven helder en bereikbaar.
    glas.style.clipPath = `polygon(${links}px 0,${rechts}px 0,${rechts}px ${knik}px,100% ${knik}px,100% 100%,0 100%,0 ${knik}px,${links}px ${knik}px)`
    glas.hidden = false
  }
  function teken() {
    const stand = mode()
    if (stand) berichten.dataset.chatPrivacy = String(stand); else delete berichten.dataset.chatPrivacy
    if (laden) berichten.dataset.chatPrivacyLaden = ''; else delete berichten.dataset.chatPrivacyLaden
    berichten.inert = laden
    for (const deel of kopdelen) {
      if (stand >= 2) deel.dataset.chatPrivacyKop = String(stand); else delete deel.dataset.chatPrivacyKop
    }
    knop.disabled = !gesprek || laden
    knop.dataset.privacyMode = String(stand)
    knop.setAttribute('aria-pressed', String(stand !== 0))
    knop.setAttribute('aria-controls', berichten.id)
    const tekst = stand === 4 ? T('Subtiel vervaagd. Vervaging uitschakelen')
      : stand === 3 ? T('Nieuwste bericht zichtbaar. Subtiele vervaging inschakelen')
      : stand === 2 ? T('Berichten en naam afgeschermd. Nieuwste bericht automatisch tonen')
      : stand === 1 ? T('Berichten vervaagd. Glaslaag inschakelen') : T('Chat vervagen')
    knop.setAttribute('aria-label', tekst); knop.title = tekst
    if (badge) { badge.textContent = stand ? String(stand) : ''; badge.hidden = stand === 0 }
    if (![2,3].includes(stand) || laden) glas.hidden = true
    tekenBerichten()
    plan()
  }
  function wissel() {
    if (gestopt || !gesprek || laden) return
    huidig.mode = (huidig.mode + 1) % 5
    if ([1,2,4].includes(huidig.mode)) {
      huidig.bestaand = new Set([...berichten.children].map(sleutel)); huidig.onthuld.clear()
      if (huidig.mode === 2) huidig.grens = new Set(huidig.bestaand)
    }
    teken()
  }
  function kiesGesprek(id) {
    if (gestopt) return
    gesprek = id == null ? null : String(id)
    if (gesprek && !gesprekken.has(gesprek)) gesprekken.set(gesprek, { mode:0, grens:new Set(), bestaand:new Set(), onthuld:new Set() })
    huidig = gesprek ? gesprekken.get(gesprek) : null
    // Verberg de oude DOM tijdens asynchroon wisselen, zodat privétekst niet kort oplicht.
    laden = Boolean(gesprek)
    teken()
  }
  function gesprekGereed(id) {
    if (gestopt || String(id) !== gesprek) return
    laden = false; teken()
  }
  function on(target, event, fn, options) {
    target?.addEventListener?.(event, fn, options)
    cleanup.push(() => target?.removeEventListener?.(event, fn, options))
  }
  on(knop, 'click', wissel)
  on(berichten, 'scroll', plan, { passive:true })
  on(berichten, 'load', plan, true)
  on(win, 'resize', plan, { passive:true })
  on(win.visualViewport, 'resize', plan, { passive:true })
  on(win.visualViewport, 'scroll', plan, { passive:true })
  if (win.MutationObserver) {
    const observer = new win.MutationObserver(plan)
    observer.observe(berichten, { childList:true, subtree:true, characterData:true })
    cleanup.push(() => observer.disconnect())
  }
  if (win.ResizeObserver) {
    const observer = new win.ResizeObserver(plan)
    for (const el of [berichten, kop, invoer].filter(Boolean)) observer.observe(el)
    cleanup.push(() => observer.disconnect())
  }
  teken()
  return { kiesGesprek, gesprekGereed, wissel, stand:mode, glas, ververs:plan,
    stop() {
      gestopt = true; cleanup.forEach(fn => fn()); if (frame !== null) cancel(frame)
      delete berichten.dataset.chatPrivacy; delete berichten.dataset.chatPrivacyLaden; berichten.inert = false
      for (const node of [...origineelInert.keys()]) herstelInert(node)
      for (const [node, oud] of verhuldeTekst) herstelTekst(node, oud)
      for (const rij of beheerdeRijen) { verwijderKnop(rij); delete rij.dataset.chatPrivacyKlikbaar; delete rij.dataset.chatPrivacyOnthuld; delete rij.dataset.chatPrivacyOog }
      beheerdeRijen.clear()
      for (const deel of kopdelen) delete deel.dataset.chatPrivacyKop
      knop.setAttribute('aria-pressed', 'false'); knop.dataset.privacyMode = '0'; knop.disabled = true
      if (badge) { badge.hidden = true; badge.textContent = '' }
      glas.remove(); gesprekken.clear()
    } }
}
