// tijdwidgets.js (v1, 8 dec 2026, Marcel) - drie kleine widgets voor op Home: 🌍 Wereldklok, 📅 Datum en 🔋 Batterij.
//
// In gewone woorden: deze drie stonden al in index.html, maar je kon ze nergens meer aanzetten. Nu staan ze in
// widgets.js (drie regels), dus in de Store, op Home en bij Profiel > Widgets. Ze zijn persoonlijk (jouw klok, jouw
// datum, jouw batterij), dus vrienden zien ze niet op je profiel. Oude indelingen van Home (fibro_widgets_home_<uid>,
// waar ze vroeger stonden) tekenen ze ook met dit bestand (renderHome in index.html).
//
// De wereldklok onthoudt je steden op dit toestel (localStorage 'wereldklok_steden', dezelfde sleutel als vroeger, dus
// wie al steden had gekozen, houdt die). Zonder keuze: Amsterdam, New York en Tokio.
export const STEDEN = [
  { naam: 'Amsterdam', tz: 'Europe/Amsterdam' }, { naam: 'Londen', tz: 'Europe/London' },
  { naam: 'New York', tz: 'America/New_York' }, { naam: 'Los Angeles', tz: 'America/Los_Angeles' },
  { naam: 'Tokio', tz: 'Asia/Tokyo' }, { naam: 'Dubai', tz: 'Asia/Dubai' },
  { naam: 'Sydney', tz: 'Australia/Sydney' }, { naam: 'Parijs', tz: 'Europe/Paris' },
  { naam: 'Berlijn', tz: 'Europe/Berlin' }, { naam: 'Moskou', tz: 'Europe/Moscow' },
  { naam: 'Bangkok', tz: 'Asia/Bangkok' }, { naam: 'Singapore', tz: 'Asia/Singapore' },
  { naam: 'Hong Kong', tz: 'Asia/Hong_Kong' }, { naam: 'Mumbai', tz: 'Asia/Kolkata' },
  { naam: 'São Paulo', tz: 'America/Sao_Paulo' }, { naam: 'Kaapstad', tz: 'Africa/Johannesburg' },
  { naam: 'Mexico-Stad', tz: 'America/Mexico_City' }, { naam: 'Chicago', tz: 'America/Chicago' },
  { naam: 'Seoul', tz: 'Asia/Seoul' }, { naam: 'Istanbul', tz: 'Europe/Istanbul' },
]
export const STANDAARD_STEDEN = ['Amsterdam', 'New York', 'Tokio']
const SLEUTEL = 'wereldklok_steden'
const vul = (s, w) => String(s).replace(/\{(\w+)\}/g, (m, k) => (w && k in w ? w[k] : m))
const vertaler = T => (s, w) => { try { return (T || globalThis.T || vul)(s, w) } catch (e) { return vul(s, w) } }

// ── Zonder scherm (ook voor de tests) ───────────────────────────────────────────────────────────────────────────
export function leesSteden(storage = globalThis.localStorage) {
  try {
    const l = JSON.parse(storage?.getItem(SLEUTEL) || 'null')
    if (Array.isArray(l)) { const goed = l.filter(n => STEDEN.some(s => s.naam === n)); if (goed.length || !l.length) return goed }   // 31 dec 2026: alles uit = echt leeg
  } catch (e) {}
  return [...STANDAARD_STEDEN]
}
export function bewaarSteden(namen, storage = globalThis.localStorage) {
  const goed = (namen || []).filter(n => STEDEN.some(s => s.naam === n))
  try { storage?.setItem(SLEUTEL, JSON.stringify(goed)) } catch (e) {}
  return goed
}
// '17:05' in een tijdzone
export const tijdIn = (tz, nu = new Date()) => nu.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: tz, hour12: false })
// '+1' als het daar al morgen is, '-1' als het daar nog gisteren is, anders ''
export function dagVerschil(tz, nu = new Date(), eigenTz) {
  const dag = zone => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(nu)
  const hier = dag(eigenTz || Intl.DateTimeFormat().resolvedOptions().timeZone), daar = dag(tz)
  return daar > hier ? '+1' : daar < hier ? '-1' : ''
}
// kleur van de batterij: rood onder 20%, geel onder 50%, anders groen
export const batterijKleur = p => p < 20 ? '#f87171' : p < 50 ? '#fbbf24' : '#22c55e'

// ── Op het scherm ───────────────────────────────────────────────────────────────────────────────────────────────
function zetStijl() {
  if (document.getElementById('tdw-css')) return
  const s = document.createElement('style'); s.id = 'tdw-css'
  s.textContent = `.tdw-mid{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;text-align:center}
.tdw-klein{font-size:12px;color:rgba(255,255,255,.8)}
.tdw-groot{font-size:24px;font-weight:700;color:var(--accent,#c084fc);line-height:1.2}
.tdw-batt{font-size:26px;font-weight:700;color:var(--accent,#c084fc);line-height:1.2;font-variant-numeric:tabular-nums}
.tdw-klok{width:100%;align-self:stretch;padding:2px 2px 0}
.tdw-lijst{display:flex;flex-direction:column;gap:2px;max-height:120px;overflow-y:auto}
.tdw-rij{display:flex;justify-content:space-between;align-items:center;padding:4px 0}
.tdw-stad{font-size:13px;color:#fff}
.tdw-tijd{font-size:15px;font-weight:700;color:var(--accent,#c084fc);font-family:monospace}
.tdw-tijd small{font-size:10px;color:rgba(255,255,255,.5);margin-left:3px}
.tdw-leeg{font-size:12px;color:rgba(255,255,255,.5);text-align:center;padding:10px}
.tdw-knop{margin-top:8px;width:100%;background:rgba(192,132,252,.1);border:.5px dashed var(--accent,#c084fc);border-radius:8px;padding:5px;color:var(--accent,#c084fc);font:inherit;font-size:11px;cursor:pointer}
.tdw-knop.klaar{background:var(--knop,#8b3fd1);border:0;color:#fff;font-weight:600;font-size:12px;padding:6px}
.tdw-keuze{display:flex;flex-direction:column;gap:2px;max-height:130px;overflow-y:auto;margin-bottom:8px}
.tdw-keuze label{display:flex;align-items:center;gap:8px;padding:3px 4px;cursor:pointer;font-size:12px;color:#fff}
.tdw-keuze input{accent-color:var(--accent,#c084fc);width:14px;height:14px;flex-shrink:0}`
  document.head.append(s)
}
const maak = (tag, klasse, tekst) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (tekst != null) e.textContent = tekst; return e }
// een timer die vanzelf stopt als de widget van het scherm is
function zolangZichtbaar(c, fn, ms) { const t = setInterval(() => { if (!c.isConnected) clearInterval(t); else fn() }, ms); return t }

export function tekenWereldklok(c, { T, storage = globalThis.localStorage } = {}) {
  zetStijl()
  const tt = vertaler(T)
  let steden = leesSteden(storage), beheren = false
  const doos = maak('div', 'tdw-klok')
  c.replaceChildren(doos)
  const teken = () => {
    doos.replaceChildren()
    if (beheren) {
      doos.append(maak('div', 'tdw-klein', tt('Kies je steden:')))
      const keuze = maak('div', 'tdw-keuze')
      for (const s of STEDEN) {
        const l = maak('label'), vak = maak('input'); vak.type = 'checkbox'; vak.value = s.naam; vak.checked = steden.includes(s.naam)
        l.append(vak, maak('span', '', tt(s.naam))); keuze.append(l)
      }
      const klaar = maak('button', 'tdw-knop klaar', tt('✓ Klaar')); klaar.type = 'button'
      klaar.onclick = e => { e.stopPropagation(); steden = bewaarSteden([...keuze.querySelectorAll('input:checked')].map(v => v.value), storage); beheren = false; teken() }
      doos.append(keuze, klaar)
      return
    }
    const lijst = maak('div', 'tdw-lijst')
    for (const naam of steden) {
      const s = STEDEN.find(x => x.naam === naam); if (!s) continue
      const rij = maak('div', 'tdw-rij'), tijd = maak('span', 'tdw-tijd', tijdIn(s.tz)), v = dagVerschil(s.tz)
      if (v) tijd.append(maak('small', '', v + 'd'))
      rij.append(maak('span', 'tdw-stad', tt(s.naam)), tijd); lijst.append(rij)
    }
    if (!lijst.children.length) lijst.append(maak('div', 'tdw-leeg', tt('Geen steden gekozen')))
    const knop = maak('button', 'tdw-knop', tt('⚙️ Steden beheren')); knop.type = 'button'
    knop.onclick = e => { e.stopPropagation(); beheren = true; teken() }
    doos.append(lijst, knop)
  }
  teken()
  zolangZichtbaar(c, () => { if (!beheren) teken() }, 30000)   // elke 30 seconden (geen seconden nodig)
  return { steden: () => [...steden] }
}

export function tekenDatum(c, { T } = {}) {
  zetStijl()
  const tt = vertaler(T)
  const DAGEN = ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag']
  const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
  const doos = maak('div', 'tdw-mid')
  c.replaceChildren(doos)
  const teken = () => {
    const nu = new Date()
    doos.replaceChildren(maak('div', 'tdw-klein', tt(DAGEN[nu.getDay()])), maak('div', 'tdw-groot', String(nu.getDate())),
      maak('div', 'tdw-klein', tt(MAANDEN[nu.getMonth()]) + ' ' + nu.getFullYear()))
  }
  teken()
  zolangZichtbaar(c, teken, 60000)   // na middernacht de nieuwe dag
}

export function tekenBatterij(c, { T, nav = globalThis.navigator } = {}) {
  zetStijl()
  const tt = vertaler(T)
  const getal = maak('div', 'tdw-batt', '…%')
  const doos = maak('div', 'tdw-mid'); doos.append(getal, maak('div', 'tdw-klein', tt('batterij')))
  c.replaceChildren(doos)
  const zet = b => { const p = Math.round(b.level * 100); getal.textContent = p + '%'; getal.style.color = batterijKleur(p) }
  if (nav && typeof nav.getBattery === 'function') {
    nav.getBattery().then(b => { zet(b); try { b.addEventListener('levelchange', () => { if (c.isConnected) zet(b) }) } catch (e) {} })
      .catch(() => { getal.textContent = 'N/A' })
  } else getal.textContent = 'N/A'   // de iPhone (Safari) vertelt de batterij niet
}
