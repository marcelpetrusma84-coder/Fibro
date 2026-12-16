// speltijdwidget.js (2 dec 2026, Marcel): aftellen naar een afgesproken speltijd, bovenaan Home.
//
// Hoort bij spelafspraak.js (speltijd afspreken in de chat) en sql/spel-afspraken.sql.
//  - Verschijnt vanzelf 15 minuten voor een bevestigde afspraak (geen Store nodig) en telt af: "🎮 Draughts met Bram, 14:32".
//  - Op de tijd wordt het een knop 🎮 Nu spelen: naar de chat met je vriend, die nodigt meteen uit (chat.html?speelNu=).
//  - Nodigde je vriend je net uit (de laatste 3 minuten)? Dan is het 👋 Meedoen: je komt in zijn spel, en jullie starten
//    niet allebei een eigen spel.
//  - Een kwartier na de tijd verdwijnt de widget weer.
// Alleen jij en je vriend zien hem (spel_afspraken: lezen mag alleen wie meedoet).
// 16 dec 2026 (Marcel): ook voor een beltijd (spel 'bellen' of 'videobellen', na een gemiste oproep): "📞 Bellen met Bram",
// en op de tijd 📞 Nu bellen (naar het belscherm, belAdres). Geen 👋 Meedoen: wie het eerst belt, belt de ander op.
const T = (s, v) => (globalThis.window?.T ? window.T(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))

// 16 dec 2026: de Engelse teksten voor een beltijd staan hier (taal-en.js zit aan zijn grens van 260 KB, test-groottes)
if (globalThis.window) window.FIBRO_EN = Object.assign(window.FIBRO_EN || {}, {
  'Videobellen': 'Video call',
  '📞 Nu bellen': '📞 Call now',
  '📹 Nu bellen': '📹 Call now',
  '📞 Bellen met {naam}': '📞 Call with {naam}',
  '📹 Videobellen met {naam}': '📹 Video call with {naam}',
  'Jullie beltijd begint zo': 'Your call starts soon',
})

export const VOOR_MS = 15 * 60 * 1000          // zo lang van tevoren verschijnt hij
export const NA_MS = 15 * 60 * 1000            // zo lang na de tijd blijft de knop
export const UITNODIGING_VERS_MS = 3 * 60 * 1000 // een uitnodiging van je vriend: zo lang kun je nog meedoen
const SPEL = /^[a-z][a-z0-9]{1,39}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SESSIE = /^[A-Za-z0-9_-]{1,64}$/

// Wat de widget laat zien: 'aftellen', 'spelen', 'meedoen' of null (niets)
export function widgetStaat(afspraak, nu, uitnodiging = null) {
  if (!afspraak || afspraak.status !== 'bevestigd') return null
  const tijd = new Date(afspraak.tijd).getTime()
  if (!Number.isFinite(tijd)) return null
  if (nu < tijd - VOOR_MS || nu >= tijd + NA_MS) return null
  if (uitnodiging && nu - uitnodiging.t < UITNODIGING_VERS_MS) return 'meedoen'
  return nu < tijd ? 'aftellen' : 'spelen'
}

// 14:32, of 1:02:03 vanaf een uur (nooit onder 0:00)
export function aftelTekst(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const u = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0')
  return u ? u + ':' + String(m).padStart(2, '0') + ':' + r : m + ':' + r
}

// 'spelinvite:<spel>:<van>:<sessie>' -> { spel, van, sessie } of null
export function leesUitnodiging(inhoud) {
  if (typeof inhoud !== 'string' || !inhoud.startsWith('spelinvite:')) return null
  const [, spel, van, sessie] = inhoud.split(':')
  return SPEL.test(spel || '') && UUID.test(van || '') && SESSIE.test(sessie || '') ? { spel, van, sessie } : null
}

const isBel = spel => spel === 'bellen' || spel === 'videobellen'
export const belAdres = (vriend, naam) => 'bellen.html?' + new URLSearchParams({ vriend, naam: naam || '' }).toString()
export const nuSpelenAdres = (vriend, spel) => 'chat.html?' + new URLSearchParams({ vriend, speelNu: spel }).toString()
export const meedoenAdres = (vriend, u) => 'chat.html?' + new URLSearchParams({ spelVriend: vriend, spelType: u.spel, sessieId: u.sessie, starterId: vriend }).toString()

// De afspraak die nu (of het eerst) aan de beurt is: bevestigd, tijd vanaf een kwartier geleden tot morgen
export async function volgendeAfspraak(supabase, nu = Date.now()) {
  const { data, error } = await supabase.from('spel_afspraken')
    .select('id, spel, speler_a, speler_b, tijd, status')
    .eq('status', 'bevestigd')
    .gte('tijd', new Date(nu - NA_MS).toISOString())
    .lte('tijd', new Date(nu + 24 * 60 * 60 * 1000).toISOString())
    .order('tijd', { ascending: true }).limit(1)
  if (error) throw error
  return (data && data[0]) || null
}

// De nieuwste uitnodiging van mijn vriend voor dit spel, sinds 'sinds' (ms). { spel, sessie, t } of null
export async function verseUitnodiging(supabase, ik, vriend, spel, sinds) {
  const { data, error } = await supabase.from('messages').select('content, created_at')
    .eq('sender_id', vriend).eq('receiver_id', ik).like('content', 'spelinvite:' + spel + ':%')
    .gte('created_at', new Date(sinds).toISOString())
    .order('created_at', { ascending: false }).limit(1)
  if (error || !data || !data[0]) return null
  const u = leesUitnodiging(data[0].content)
  return u && u.van === vriend && u.spel === spel ? { spel, sessie: u.sessie, t: new Date(data[0].created_at).getTime() } : null
}

// Is er nu een afgesproken speltijd met deze vriend voor dit spel? (voor chat.html?speelNu=)
export async function afspraakNu(supabase, ik, vriend, spel, nu = Date.now()) {
  if (!UUID.test(String(vriend)) || !SPEL.test(String(spel))) return null
  const { data, error } = await supabase.from('spel_afspraken').select('id, spel, speler_a, speler_b, tijd, status')
    .eq('status', 'bevestigd').eq('spel', spel)
    .or(`and(speler_a.eq.${ik},speler_b.eq.${vriend}),and(speler_a.eq.${vriend},speler_b.eq.${ik})`)
    .gte('tijd', new Date(nu - NA_MS).toISOString()).lte('tijd', new Date(nu + VOOR_MS).toISOString()).limit(1)
  if (error) return null
  return (data && data[0]) || null
}

// ─── De widget op Home ───
function zetStijl() {
  if (document.getElementById('speltijdStijl')) return
  const s = document.createElement('style')
  s.id = 'speltijdStijl'
  s.textContent = `
  .speltijd-widget{margin:10px 14px 4px;padding:14px 16px;border-radius:20px;color:#fff;display:flex;align-items:center;gap:14px;
    background:linear-gradient(135deg,#8b3fd1,#6a2bab 60%,#1a0a2e);border:1px solid #c084fc88;box-shadow:0 8px 24px #0007,0 0 18px #8b3fd155}
  .speltijd-icoon{font-size:38px;line-height:1;flex-shrink:0}
  .speltijd-midden{flex:1;min-width:0}
  .speltijd-titel{font-weight:800;font-size:15px;line-height:1.25;overflow-wrap:anywhere}
  .speltijd-sub{font-size:12px;color:#ead8ff;margin-top:2px}
  .speltijd-klok{font-size:30px;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:.5px}
  .speltijd-knop{flex-shrink:0;min-height:48px;padding:0 18px;border-radius:14px;border:1px solid #c084fc;background:#8b3fd1;color:#fff;
    font-weight:800;font-size:15px;cursor:pointer;box-shadow:0 0 16px #c084fc66;animation:speltijdPuls 1.6s ease-in-out infinite}
  @keyframes speltijdPuls{50%{box-shadow:0 0 26px #c084fcaa;transform:scale(1.03)}}
  @media (prefers-reduced-motion:reduce){.speltijd-knop{animation:none}}`
  document.head.appendChild(s)
}

function el(tag, klasse, tekst) {
  const e = document.createElement(tag)
  if (klasse) e.className = klasse
  if (tekst != null) e.textContent = tekst
  return e
}

// opties: { supabase, uid, slot, spelNaam(spel), spelIcoon(spel), naar(adres), nu() }
export function startSpeltijdWidget(opties) {
  const { supabase, uid, slot } = opties
  const nu = opties.nu || (() => Date.now())
  const naar = opties.naar || (adres => { window.location.href = adres })
  const spelNaam = opties.spelNaam || (s => s)
  const spelIcoonSrc = opties.spelIcoonSrc || (() => null) // het plaatje van het spel (spelicoon.js), anders 🎮
  if (!supabase || !uid || !slot) return () => {}
  zetStijl()
  let afspraak = null, vriend = null, uitnodiging = null, laatsteStaat = undefined, gestopt = false
  const namen = new Map()

  async function vriendNaam(id) {
    if (namen.has(id)) return namen.get(id)
    let naam = T('je vriend')
    try {
      const { data } = await supabase.from('profiles').select('username, display_name').eq('id', id).maybeSingle()
      if (data) naam = String(data.display_name || data.username || naam).slice(0, 30)
    } catch (e) {}
    namen.set(id, naam)
    return naam
  }

  async function haal() {
    try {
      afspraak = await volgendeAfspraak(supabase, nu())
      vriend = afspraak ? (afspraak.speler_a === uid ? afspraak.speler_b : afspraak.speler_a) : null
      if (afspraak) await vriendNaam(vriend)
      await haalUitnodiging()
    } catch (e) { console.warn('[speltijd]', e) }
    teken()
  }
  async function haalUitnodiging() {
    uitnodiging = null
    if (!afspraak || isBel(afspraak.spel)) return
    const tijd = new Date(afspraak.tijd).getTime()
    if (nu() < tijd - VOOR_MS) return
    uitnodiging = await verseUitnodiging(supabase, uid, vriend, afspraak.spel, Math.max(tijd - VOOR_MS, nu() - UITNODIGING_VERS_MS))
  }

  function teken() {
    if (gestopt) return
    const staat = widgetStaat(afspraak, nu(), uitnodiging)
    if (!staat) { if (laatsteStaat !== null) slot.replaceChildren(); laatsteStaat = null; return }
    const tijd = new Date(afspraak.tijd).getTime()
    const naam = namen.get(vriend) || T('je vriend')
    const bel = isBel(afspraak.spel), video = afspraak.spel === 'videobellen'
    const spel = bel ? (video ? T('Videobellen') : T('Bellen')) : spelNaam(afspraak.spel)
    if (staat === laatsteStaat && staat === 'aftellen') {
      const klok = slot.querySelector('.speltijd-klok')
      if (klok) { klok.textContent = aftelTekst(tijd - nu()); return }
    }
    if (staat === laatsteStaat) return
    laatsteStaat = staat
    const w = el('div', 'speltijd-widget')
    w.dataset.staat = staat
    w.setAttribute('role', 'status')
    const icoon = el('div', 'speltijd-icoon', bel ? (video ? '📹' : '📞') : '🎮')
    const src = bel ? null : spelIcoonSrc(afspraak.spel)
    if (src) { const img = el('img'); img.src = src; img.alt = ''; img.width = img.height = 44; img.onerror = () => img.replaceWith('🎮'); icoon.replaceChildren(img) }
    const midden = el('div', 'speltijd-midden')
    midden.append(el('div', 'speltijd-titel', bel ? (video ? T('📹 Videobellen met {naam}', { naam }) : T('📞 Bellen met {naam}', { naam }))
      : T('🎮 {spel} met {naam}', { spel, naam })))
    if (staat === 'aftellen') {
      midden.append(el('div', 'speltijd-klok', aftelTekst(tijd - nu())), el('div', 'speltijd-sub', bel ? T('Jullie beltijd begint zo') : T('Jullie speltijd begint zo')))
      w.append(icoon, midden)
    } else {
      const meedoen = staat === 'meedoen'
      midden.append(el('div', 'speltijd-sub', meedoen ? T('{naam} wacht op je!', { naam }) : T('Het is tijd!')))
      const knop = el('button', 'speltijd-knop', meedoen ? T('👋 Meedoen') : bel ? (video ? T('📹 Nu bellen') : T('📞 Nu bellen')) : T('🎮 Nu spelen'))
      knop.type = 'button'
      knop.onclick = () => naar(meedoen ? meedoenAdres(vriend, uitnodiging) : bel ? belAdres(vriend, naam) : nuSpelenAdres(vriend, afspraak.spel))
      w.append(icoon, midden, knop)
    }
    slot.replaceChildren(w)
  }

  haal()
  const klok = setInterval(teken, 1000)
  // Elke minuut opnieuw kijken (nieuwe afspraak, of verzet); tijdens het spelen elke 10 seconden of je vriend al uitnodigde
  let tel = 0
  const ophalen = setInterval(async () => {
    tel++
    const bezig = laatsteStaat === 'spelen' || laatsteStaat === 'meedoen' || laatsteStaat === 'aftellen'
    if (tel % 6 === 0) await haal()
    else if (bezig) { try { await haalUitnodiging() } catch (e) {} teken() }
  }, 10 * 1000)
  const zichtbaar = () => { if (document.visibilityState === 'visible') haal() }
  document.addEventListener('visibilitychange', zichtbaar)
  return () => { gestopt = true; clearInterval(klok); clearInterval(ophalen); document.removeEventListener('visibilitychange', zichtbaar) }
}
