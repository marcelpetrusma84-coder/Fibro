// spelafspraak.js (2 dec 2026, Marcel): een speltijd afspreken na een gemiste spel-uitnodiging.
//
// Twee soorten kaarten in de chat (gewone berichten in messages, niet versleuteld: er staat alleen een spel of een id in):
//  - 'spelgemist:<spel>:<van>'  zet stuur-push erin als de uitnodiger stopt met wachten (spel-gemist).
//    Bij de ontvanger: "Je hebt een spel-uitnodiging gemist!" met 👤 Invite (meteen terug uitnodigen) en
//    ⏰ Tijd instellen. Bij de uitnodiger zelf alleen een regel.
//  - 'spelafspraak:<id>'        zetten spel_tijd_voorstellen() en spel_tijd_bevestigen() erin (sql/spel-afspraken.sql).
//    De kaart leest de afspraak zelf (tabel spel_afspraken) en laat zien wat er nu geldt: een voorstel om te
//    bevestigen (✅ Bevestigen / ⏰ Andere tijd), wachten op de ander, of afgesproken (🎮 Nu spelen rond de tijd).
//    Alleen de nieuwste kaart van een afspraak heeft knoppen; oudere worden een korte regel.
// De pushmeldingen (voorstel, afgesproken, het is tijd) komen van de server (stuur-push), niet van hier.
const T = (s, v) => (globalThis.window?.T ? window.T(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v) ? v[k] : m))

const SPEL = /^[a-z][a-z0-9]{1,39}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const NU_SPELEN_VOOR_MS = 5 * 60 * 1000     // 🎮 Nu spelen: vanaf 5 minuten voor de tijd
export const NU_SPELEN_NA_MS = 60 * 60 * 1000      // ... tot een uur erna

// 'spelgemist:dammen:<uuid>' -> { soort: 'gemist', spel, van }; 'spelafspraak:<uuid>' -> { soort: 'afspraak', id }
export function leesSpelKaart(inhoud) {
  if (typeof inhoud !== 'string') return null
  if (inhoud.startsWith('spelgemist:')) {
    const [, spel, van] = inhoud.split(':')
    return SPEL.test(spel || '') && UUID.test(van || '') ? { soort: 'gemist', spel, van } : null
  }
  if (inhoud.startsWith('spelafspraak:')) {
    const id = inhoud.slice(13)
    return UUID.test(id) ? { soort: 'afspraak', id } : null
  }
  return null
}
export const isSpelKaart = inhoud => !!leesSpelKaart(inhoud)

// Korte tekst voor het overzicht van chats (index.html) en meldingen
export function spelKaartKort(inhoud) {
  const k = leesSpelKaart(inhoud)
  if (!k) return null
  return k.soort === 'gemist' ? T('🎮 Gemiste spel-uitnodiging') : T('🕒 Speltijd')
}

// "vandaag om 20:00", "morgen om 19:30", "wo 9 dec om 20:00" (in de tijd van dit toestel)
function dagSleutel(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() }
export function speltijdTekst(tijd, nu = new Date(), locale = globalThis.window?.T?.locale || 'nl-NL') {
  const d = new Date(tijd)
  if (isNaN(d)) return ''
  const uur = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false })
  const morgen = new Date(nu); morgen.setDate(morgen.getDate() + 1)
  if (dagSleutel(d) === dagSleutel(nu)) return T('vandaag om {uur}', { uur })
  if (dagSleutel(d) === dagSleutel(morgen)) return T('morgen om {uur}', { uur })
  const datum = d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')
  return T('{datum} om {uur}', { datum, uur })
}

// Snelle keuzes in de tijdkiezer: over een half uur en een uur (op 5 minuten afgerond), vanavond 20:00 (als dat
// nog minstens een half uur weg is), morgen 19:00 en morgen 20:00.
export function snelleTijden(nu = new Date()) {
  const rond = ms => { const d = new Date(ms); d.setSeconds(0, 0); d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5); return d }
  const om = (dagen, uur) => { const d = new Date(nu); d.setDate(d.getDate() + dagen); d.setHours(uur, 0, 0, 0); return d }
  const lijst = [
    { label: T('Over 30 min'), tijd: rond(nu.getTime() + 30 * 60 * 1000) },
    { label: T('Over 1 uur'), tijd: rond(nu.getTime() + 60 * 60 * 1000) },
  ]
  const vanavond = om(0, 20)
  if (vanavond.getTime() - nu.getTime() >= 30 * 60 * 1000) lijst.push({ label: T('Vanavond 20:00'), tijd: vanavond })
  lijst.push({ label: T('Morgen 19:00'), tijd: om(1, 19) }, { label: T('Morgen 20:00'), tijd: om(1, 20) })
  return lijst
}

// Een tijd is goed als hij minstens een minuut weg is en hoogstens 30 dagen (zoals de server)
export function geldigeTijd(tijd, nu = new Date()) {
  const ms = new Date(tijd).getTime() - nu.getTime()
  return Number.isFinite(ms) && ms >= 60 * 1000 && ms <= 30 * 24 * 60 * 60 * 1000
}

// Wat een afspraak-kaart laat zien. a = rij uit spel_afspraken (of null), ik = mijn id.
export function kaartStaat(a, ik, nu = new Date()) {
  if (!a) return 'weg'
  const tijd = new Date(a.tijd).getTime(), n = nu.getTime()
  if (a.status === 'bevestigd') {
    if (n - tijd > NU_SPELEN_NA_MS) return 'voorbij'
    return n >= tijd - NU_SPELEN_VOOR_MS ? 'nu' : 'afgesproken'
  }
  if (tijd < n) return 'voorbij'
  return a.voorgesteld_door === ik ? 'wacht' : 'bevestigen'
}

// ─── Uiterlijk ───
function zetStijl() {
  if (document.getElementById('spelafspraakStijl')) return
  const s = document.createElement('style')
  s.id = 'spelafspraakStijl'
  s.textContent = `
  .spelkaart-rij{display:flex;justify-content:center;margin:14px 0}
  .spelkaart{position:relative;width:min(300px,86vw);padding:30px 16px 16px;border-radius:26px;text-align:center;color:#fff;
    background:linear-gradient(#241634f2,#1a0a2ef2) padding-box,linear-gradient(135deg,#5b8cff,#8b3fd1 50%,#ff8a3d) border-box;
    border:1.5px solid transparent;box-shadow:0 10px 30px #0008}
  .spelkaart-bel{position:absolute;top:-20px;left:50%;transform:translateX(-50%);width:40px;height:40px;border-radius:50%;
    background:#2a1840;border:1.5px solid #c084fc66;display:flex;align-items:center;justify-content:center;font-size:20px}
  .spelkaart-bel b{position:absolute;top:-4px;right:-6px;width:18px;height:18px;border-radius:50%;background:#ff7a1a;
    color:#fff;font-size:12px;line-height:18px}
  .spelkaart-titel{font-family:Georgia,'Times New Roman',serif;font-size:21px;line-height:1.2;color:#eadcff;margin:2px 0 8px}
  .spelkaart-spel{display:inline-block;background:#ffffff14;border:1px solid #ffffff22;border-radius:10px;padding:4px 12px;
    font-size:16px;color:#e9d5ff;margin-bottom:4px}
  .spelkaart-spel strong{color:#c084fc}
  .spelkaart-sub{font-size:12px;color:#d8c8f0;opacity:.85;margin:4px 0 2px}
  .spelkaart-icoon{font-size:58px;line-height:1;margin:10px 0 12px;filter:drop-shadow(0 4px 10px #c084fc55)}
  .spelkaart-tijd{font-size:22px;font-weight:800;color:#fff;margin:8px 0 4px}
  .spelkaart-knoppen{display:flex;gap:10px;margin-top:12px}
  .spelkaart-knoppen button{flex:1;min-height:50px;border:0;border-radius:14px;color:#fff;font-weight:800;font-size:15px;
    cursor:pointer;letter-spacing:.3px;transition:transform .1s}
  .spelkaart-knoppen button:active{transform:scale(.96)}
  .spelkaart-knoppen button:disabled{opacity:.5}
  .spelkaart-blauw{background:linear-gradient(180deg,#3d9bff,#1f6fe0);box-shadow:0 0 16px #3d9bff77}
  .spelkaart-oranje{background:linear-gradient(180deg,#ff9a3d,#f06a12);box-shadow:0 0 16px #ff8a3d77}
  .spelkaart-tijdstip{font-size:11px;color:#bba6d8;margin-top:10px}
  .spelkaart-regel{text-align:center;font-size:13px;color:#d8c8f0;margin:8px auto;padding:6px 12px;border-radius:12px;
    background:#ffffff0d;max-width:86vw;width:fit-content}
  .speltijd-kiezer{position:fixed;inset:0;z-index:9999;background:#000a;display:flex;align-items:flex-end;justify-content:center}
  .speltijd-vel{width:100%;max-width:440px;background:#1a0a2e;border:1px solid #c084fc55;border-bottom:0;border-radius:22px 22px 0 0;
    padding:18px 16px calc(18px + env(safe-area-inset-bottom));color:#fff}
  .speltijd-vel h3{margin:0 0 4px;font-size:19px}
  .speltijd-vel p{margin:0 0 12px;font-size:13px;color:#d8c8f0}
  .speltijd-snel{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
  .speltijd-snel button{background:#ffffff12;border:1px solid #c084fc55;border-radius:999px;color:#fff;padding:9px 14px;font-size:14px;cursor:pointer}
  .speltijd-snel button.gekozen{background:#8b3fd1;border-color:#c084fc}
  .speltijd-vel input{width:100%;box-sizing:border-box;font-size:17px;padding:12px;border-radius:12px;border:1px solid #c084fc66;
    background:#2a1840;color:#fff;color-scheme:dark}
  .speltijd-fout{color:#ff9a9a;font-size:13px;min-height:18px;margin:6px 0 0}
  .speltijd-knoppen{display:flex;gap:10px;margin-top:10px}
  .speltijd-knoppen button{flex:1;min-height:50px;border-radius:14px;font-weight:800;font-size:16px;cursor:pointer;color:#fff}
  .speltijd-annuleer{background:#ffffff14;border:1px solid #ffffff33}
  .speltijd-ok{background:linear-gradient(180deg,#ff9a3d,#f06a12);border:0}`
  document.head.appendChild(s)
}

function el(tag, klasse, tekst) {
  const e = document.createElement(tag)
  if (klasse) e.className = klasse
  if (tekst != null) e.textContent = tekst
  return e
}
// "2026-12-02T20:00" voor <input type="datetime-local"> (in de tijd van dit toestel)
function lokaal(d) {
  const p = n => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes())
}

// ─── De tijdkiezer (een vel onderin). Geeft een Date terug, of null bij Annuleren. ───
export function kiesSpeltijd({ spelNaam = '', naam = '', begin = null } = {}) {
  zetStijl()
  document.getElementById('speltijdKiezer')?.remove()
  return new Promise(klaar => {
    const nu = new Date()
    const achter = el('div', 'speltijd-kiezer'); achter.id = 'speltijdKiezer'
    const vel = el('div', 'speltijd-vel')
    vel.setAttribute('role', 'dialog')
    vel.append(el('h3', null, T('⏰ Wanneer kun je?')),
      el('p', null, naam ? T('{naam} krijgt een melding en kan de tijd bevestigen of aanpassen.', { naam }) : spelNaam))
    const snel = el('div', 'speltijd-snel')
    const invoer = el('input'); invoer.type = 'datetime-local'; invoer.className = 'speltijd-invoer'
    invoer.min = lokaal(new Date(nu.getTime() + 60 * 1000))
    invoer.max = lokaal(new Date(nu.getTime() + 30 * 24 * 60 * 60 * 1000))
    const eerst = begin && geldigeTijd(begin, nu) ? new Date(begin) : snelleTijden(nu)[1].tijd
    invoer.value = lokaal(eerst)
    for (const k of snelleTijden(nu)) {
      const b = el('button', null, k.label); b.type = 'button'
      b.onclick = () => { invoer.value = lokaal(k.tijd); snel.querySelectorAll('button').forEach(x => x.classList.toggle('gekozen', x === b)) }
      snel.append(b)
    }
    const fout = el('div', 'speltijd-fout')
    const knoppen = el('div', 'speltijd-knoppen')
    const nee = el('button', 'speltijd-annuleer', T('Annuleren')); nee.type = 'button'
    const ja = el('button', 'speltijd-ok', T('⏰ Voorstellen')); ja.type = 'button'
    knoppen.append(nee, ja)
    vel.append(snel, invoer, fout, knoppen)
    achter.append(vel)
    const sluit = uit => { achter.remove(); klaar(uit) }
    invoer.oninput = () => { fout.textContent = ''; snel.querySelectorAll('button').forEach(x => x.classList.remove('gekozen')) }
    nee.onclick = () => sluit(null)
    achter.onclick = e => { if (e.target === achter) sluit(null) }
    ja.onclick = () => {
      const d = new Date(invoer.value) // datetime-local zonder zone = tijd van dit toestel
      if (!invoer.value || isNaN(d)) { fout.textContent = T('Kies een dag en tijd.'); return }
      if (!geldigeTijd(d)) { fout.textContent = T('Kies een tijd in de komende 30 dagen.'); return }
      sluit(d)
    }
    document.body.append(achter)
  })
}

// ─── De kaarten ───
// ctx: { supabase, ik, vriend: { id, naam }, spelInfo(spel) -> { icon, naam }, startSpel(spel), tijd (HH:MM van het bericht) }
const afspraken = new Map() // id -> rij (of null als hij weg is)

function knop(klasse, tekst, doe) {
  const b = el('button', klasse, tekst); b.type = 'button'
  b.onclick = async () => {
    b.disabled = true
    try { await doe() } catch (e) { console.warn('[spelafspraak]', e); alert(T('Dat lukte niet. Probeer het nog eens.')) }
    b.disabled = false
  }
  return b
}

async function stelTijdVoor(ctx, spel, afspraakId, begin) {
  const info = ctx.spelInfo(spel)
  const d = await kiesSpeltijd({ spelNaam: info.naam, naam: ctx.vriend.naam, begin })
  if (!d) return
  const { error } = await ctx.supabase.rpc('spel_tijd_voorstellen', {
    p_vriend: ctx.vriend.id, p_spel: spel, p_tijd: d.toISOString(), p_afspraak: afspraakId || null,
  })
  if (error) throw error
  // De nieuwe kaart komt vanzelf binnen (realtime, zoals elk bericht)
}

// Gemiste uitnodiging. isMijn = ik nodigde uit (dan alleen een regel).
export function maakGemistKaart(kaart, isMijn, ctx) {
  zetStijl()
  const info = ctx.spelInfo(kaart.spel)
  if (isMijn) {
    const r = el('div', 'spelkaart-regel', T('🎮 {naam} heeft je uitnodiging voor {spel} gemist', { naam: ctx.vriend.naam, spel: info.naam }))
    return r
  }
  const rij = el('div', 'spelkaart-rij')
  const k = el('div', 'spelkaart')
  const bel = el('div', 'spelkaart-bel', '🔔'); bel.append(el('b', null, '!'))
  const spelRegel = el('div', 'spelkaart-spel'); spelRegel.append(T('voor:') + ' ', el('strong', null, info.naam))
  const knoppen = el('div', 'spelkaart-knoppen')
  knoppen.append(
    knop('spelkaart-blauw spelkaart-invite', T('👤 Invite'), async () => { ctx.startSpel(kaart.spel) }),
    knop('spelkaart-oranje spelkaart-tijdknop', T('⏰ Tijd instellen'), () => stelTijdVoor(ctx, kaart.spel, null, null)),
  )
  k.append(bel, el('div', 'spelkaart-titel', T('Je hebt een spel-uitnodiging gemist!')), spelRegel,
    el('div', 'spelkaart-sub', T('Laat weten wanneer je kunt!')), el('div', 'spelkaart-icoon', info.icon || '🎮'), knoppen,
    el('div', 'spelkaart-tijdstip', ctx.tijd || ''))
  rij.append(k)
  return rij
}

// Afspraak: eerst een lege kaart, die vult zichzelf (en alle andere kaarten van dezelfde afspraak)
export function maakAfspraakKaart(kaart, ctx) {
  zetStijl()
  const rij = el('div', 'spelkaart-rij')
  rij.dataset.afspraak = kaart.id
  rij.dataset.tijd = ctx.tijd || ''
  rij.append(el('div', 'spelkaart-regel', T('🕒 Speltijd') + '…'))
  rij._ctx = ctx
  return rij
}

export async function werkAfspraakBij(id, container, { opnieuw = true } = {}) {
  const kaarten = [...container.querySelectorAll('.spelkaart-rij[data-afspraak="' + id + '"]')]
  if (!kaarten.length) return
  const ctx = kaarten[kaarten.length - 1]._ctx
  if (opnieuw || !afspraken.has(id)) {
    const { data, error } = await ctx.supabase.from('spel_afspraken')
      .select('id, spel, speler_a, speler_b, tijd, voorgesteld_door, status').eq('id', id).maybeSingle()
    if (error) { console.warn('[spelafspraak]', error); return }
    afspraken.set(id, data || null)
  }
  const a = afspraken.get(id)
  kaarten.forEach((rij, i) => tekenAfspraak(rij, a, i === kaarten.length - 1))
}

function tekenAfspraak(rij, a, nieuwste) {
  const ctx = rij._ctx
  const staat = kaartStaat(a, ctx.ik)
  rij.replaceChildren()
  if (!a || !nieuwste || staat === 'voorbij') {
    const tekst = !a || staat === 'voorbij' ? T('🕒 Deze speltijd is voorbij')
      : T('🕒 Speltijd voorgesteld (aangepast)')
    rij.append(el('div', 'spelkaart-regel', tekst))
    return
  }
  const info = ctx.spelInfo(a.spel)
  const k = el('div', 'spelkaart')
  const bel = el('div', 'spelkaart-bel', staat === 'afgesproken' || staat === 'nu' ? '📅' : '🕒')
  const tijd = speltijdTekst(a.tijd)
  const titel = {
    bevestigen: T('{naam} wil {spel} spelen', { naam: ctx.vriend.naam, spel: info.naam }),
    wacht: T('Jij stelde een tijd voor'),
    afgesproken: T('Afgesproken!'),
    nu: T('Het is tijd!'),
  }[staat]
  const sub = {
    bevestigen: T('Kun je dan?'),
    wacht: T('Wacht op {naam}…', { naam: ctx.vriend.naam }),
    afgesproken: T('Jullie krijgen allebei een melding als het tijd is.'),
    nu: T('Start het spel en nodig {naam} uit', { naam: ctx.vriend.naam }),
  }[staat]
  const spelRegel = el('div', 'spelkaart-spel'); spelRegel.append(el('strong', null, (info.icon ? info.icon + ' ' : '') + info.naam))
  const knoppen = el('div', 'spelkaart-knoppen')
  const andere = () => knop('spelkaart-oranje spelkaart-andere', T('⏰ Andere tijd'), () => stelTijdVoor(ctx, a.spel, a.id, a.tijd))
  if (staat === 'bevestigen') {
    knoppen.append(knop('spelkaart-blauw spelkaart-bevestig', T('✅ Bevestigen'), async () => {
      const { error } = await ctx.supabase.rpc('spel_tijd_bevestigen', { p_afspraak: a.id })
      if (error) throw error
    }), andere())
  } else if (staat === 'nu') {
    knoppen.append(knop('spelkaart-blauw spelkaart-nu', T('🎮 Nu spelen'), async () => { ctx.startSpel(a.spel) }))
  } else {
    knoppen.append(andere())
  }
  k.append(bel, el('div', 'spelkaart-titel', titel), spelRegel, el('div', 'spelkaart-tijd', tijd), el('div', 'spelkaart-sub', sub),
    knoppen, el('div', 'spelkaart-tijdstip', rij.dataset.tijd || ''))
  rij.append(k)
}

// Tussendoor (elke minuut) de knoppen goed houden: 'afgesproken' wordt 'nu', 'nu' wordt 'voorbij'
let klok = null
export function startKaartKlok(container) {
  clearInterval(klok)
  klok = setInterval(() => {
    const ids = new Set([...container.querySelectorAll('.spelkaart-rij[data-afspraak]')].map(r => r.dataset.afspraak))
    for (const id of ids) werkAfspraakBij(id, container, { opnieuw: false }).catch(() => {})
  }, 60 * 1000)
}
