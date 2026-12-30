// herstel-herinnering.js (v1, 6 nov 2026, v270): een vriendelijke herinnering op Home voor wie HERSTEL nog niet aan heeft.
//
// Zonder herstel (Face ID-herstel of een herstelcode) ben je je berichten kwijt als je een nieuwe telefoon krijgt.
// Na het registreren vraagt Stekky het meteen (een korte stap). Wie dat overslaat, krijgt na een paar dagen op Home
// een klein kaartje: "Zet herstel aan". Niet meteen (eerst de app leren kennen), niet als er al een ander kaartje
// staat (meldingen), en na wegtikken een week niet. Een tik op Aanzetten:
//  - kan dit toestel Face ID / vingerafdruk gebruiken: Face ID-herstel aanzetten (passkey-kluis.js);
//  - anders: een herstelcode maken, in de kluis zetten (sleutel_kluis, versleuteld) en hem een keer laten zien.
// De server ziet nooit je sleutel: alleen een dichte doos / een versleutelde kluis (zoals bij het registreren).
//
// v3 (3 dec 2026): ☰ > Accountinstellingen > 🔐 Nieuwe herstelcode (openNieuweHerstelcode). Herstelcode kwijt? Zolang je
// sleutel op dit toestel staat, maakt Stekky er een nieuwe mee; de oude werkt daarna niet meer. Eerst controleren dat de
// sleutel op dit toestel bij je account hoort (sleutelPastBij), anders nooit de kluis overschrijven. Nodig vóór de
// verhuizing naar stekky.online: Face ID-herstel hoort bij het oude adres, een herstelcode werkt overal.

import { passkeyStatus, lijstDozen, maakDoos, sleutelPastBij } from './passkey-kluis.js?v=3'
import { haalPrivateKeyOp, versleutelPrivateKey, maakHerstelSleutel } from './crypto.js?v=183'

export const NA_DAGEN = 3        // pas een paar dagen na het aanmaken van je account
export const RUST_DAGEN = 7      // weggetikt: een week niet
const DAG = 86400000
const WEG = uid => 'fibro_herstelkaart_weg_' + uid

// Moet het kaartje komen? (los te testen)
export function moetHerinneren({ nu, aangemaakt, heeftHerstel, heeftSleutel, wegSinds, anderKaartje }) {
  if (heeftHerstel || !heeftSleutel || anderKaartje) return false
  const t = Date.parse(aangemaakt || '')
  if (!Number.isFinite(t) || nu - t < NA_DAGEN * DAG) return false
  if (wegSinds && nu - wegSinds < RUST_DAGEN * DAG) return false
  return true
}

const t = (zin, w) => (typeof window !== 'undefined' && typeof window.T === 'function' ? window.T(zin, w) : zin)

export async function heeftHerstelAan(supabase, uid) {
  let dozen = []
  try { dozen = await lijstDozen(supabase, uid) } catch (e) { return true } // twijfel: niet zeuren
  if (dozen.length) return true
  try {
    const { data, error } = await supabase.from('sleutel_kluis').select('user_id').eq('user_id', uid).limit(1)
    if (error) return true
    return !!(data && data.length)
  } catch (e) { return true }
}

async function kanFaceId() {
  try { const s = await passkeyStatus(); return !!(s.passkeys && s.prf !== false) } catch (e) { return false }
}

function knop(tekst, hoofd) {
  const k = document.createElement('button')
  k.type = 'button'
  k.textContent = tekst
  k.style.cssText = hoofd
    ? 'flex-shrink:0;min-height:40px;padding:8px 16px;border-radius:20px;border:none;background:var(--knop,#8b3fd1);color:#ffffff;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit'
    : 'flex-shrink:0;width:32px;height:32px;border-radius:50%;border:none;background:rgba(255,255,255,0.1);color:var(--text,#fff);font-size:18px;cursor:pointer'
  return k
}

// Een nieuwe herstelcode maken met de sleutel op dit toestel en in de kluis zetten. Geeft de code terug.
// Fouten: e.code 'geen-sleutel' (niet op dit toestel), 'past-niet' (hoort niet bij je account), 'geen-controle'.
export async function maakNieuweHerstelcode(supabase, uid) {
  const fout = code => Object.assign(new Error(code), { code })
  const lokaal = haalPrivateKeyOp(uid)
  if (!lokaal) throw fout('geen-sleutel')
  let publiek = null
  try {
    const { data, error } = await supabase.from('profiles').select('public_key').eq('id', uid).single()
    if (error) throw error
    publiek = data && data.public_key
  } catch (e) { throw fout('geen-controle') }
  if (!publiek) throw fout('geen-controle')
  if (!(await sleutelPastBij(lokaal, publiek))) throw fout('past-niet')
  const code = maakHerstelSleutel()
  const blob = await versleutelPrivateKey(lokaal, code)
  const { error } = await supabase.from('sleutel_kluis').upsert({ user_id: uid, blob })
  if (error) throw error
  return code
}

// De code laten zien met Kopiëren en "Ik heb hem opgeschreven" (klaar() na die tik)
export function codeVak(code, klaar) {
  const vak = document.createElement('div')
  const kop = document.createElement('div'); kop.innerHTML = t('\u{1F510} <b>Je herstelcode</b>')
  const uitleg = document.createElement('div'); uitleg.style.cssText = 'font-size:13px;opacity:.85;margin:4px 0 8px'
  uitleg.textContent = t('Schrijf hem op: zonder deze code ben je je berichten kwijt op een nieuwe telefoon.')
  const c = document.createElement('div')
  c.className = 'herstelcode'
  c.style.cssText = "font-family:'DM Mono',monospace;overflow-wrap:anywhere;font-size:17px;letter-spacing:1px;padding:10px;border-radius:10px;border:1.5px solid var(--accent,#c084fc);text-align:center;user-select:all;-webkit-user-select:all"
  c.textContent = code
  const rij = document.createElement('div'); rij.style.cssText = 'display:flex;gap:8px;margin-top:8px;flex-wrap:wrap'
  const kopie = knop(t('\u{1F4CB} Kopiëren'), true)
  kopie.onclick = async () => { try { await navigator.clipboard.writeText(code); kopie.textContent = t('✅ Gekopieerd') } catch (e) { kopie.textContent = t('Kopiëren lukte niet. Schrijf hem over.') } }
  const op = knop(t('Ik heb hem opgeschreven'), true)
  op.style.background = 'rgba(255,255,255,0.15)'; op.style.color = 'var(--text,#fff)'
  op.onclick = () => klaar && klaar()
  rij.append(kopie, op)
  vak.append(kop, uitleg, c, rij)
  return vak
}

// ☰ > Accountinstellingen > 🔐 Nieuwe herstelcode: een vel met uitleg, een knop, en daarna de code
export function openNieuweHerstelcode(supabase, uid) {
  if (!uid || document.getElementById('nieuweHerstelcode')) return null
  const achter = document.createElement('div')
  achter.id = 'nieuweHerstelcode'
  achter.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,0.6);display:flex;align-items:flex-end;justify-content:center'
  const vel = document.createElement('div')
  vel.setAttribute('role', 'dialog'); vel.setAttribute('aria-modal', 'true')
  vel.style.cssText = 'width:100%;max-width:480px;box-sizing:border-box;background:var(--bg,#1a0a2e);color:var(--text,#fff);border-radius:20px 20px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));font-size:15px;line-height:1.45'
  const sluit = () => achter.remove()
  achter.onclick = e => { if (e.target === achter) sluit() }
  const toon = (...delen) => { vel.textContent = ''; vel.append(...delen) }
  const zin = (html, stijl) => { const d = document.createElement('div'); d.innerHTML = html; if (stijl) d.style.cssText = stijl; return d }
  const rij = (...k) => { const r = document.createElement('div'); r.style.cssText = 'display:flex;gap:8px;margin-top:14px;flex-wrap:wrap'; r.append(...k); return r }
  const terug = knop(t('Annuleren'), true); terug.style.background = 'rgba(255,255,255,0.15)'; terug.style.color = 'var(--text,#fff)'; terug.onclick = sluit
  const maak = knop(t('Nieuwe herstelcode maken'), true)
  maak.id = 'maakHerstelcode'
  maak.onclick = async () => {
    maak.disabled = true; maak.textContent = t('Herstelcode maken...')
    try {
      const code = await maakNieuweHerstelcode(supabase, uid)
      toon(codeVak(code, sluit))
    } catch (e) {
      const c = e && e.code
      const ok = knop(t('Sluiten'), true); ok.onclick = sluit
      toon(zin(c === 'geen-sleutel' ? t('Je sleutel staat niet op dit toestel. Maak de nieuwe herstelcode op de telefoon waarop je je berichten wel kunt lezen.')
        : c === 'past-niet' ? t('De sleutel op dit toestel hoort niet bij je account. Je herstelcode is niet veranderd.')
        : t('Dat lukte niet. Probeer het later nog eens.')), rij(ok))
    }
  }
  toon(
    zin(t('\u{1F510} <b>Nieuwe herstelcode</b>'), 'font-size:18px;margin-bottom:8px'),
    zin(t('Met je herstelcode krijg je je berichten terug op een nieuwe telefoon of op een nieuw adres van Stekky. Je wachtwoord alleen is daar niet genoeg voor.')),
    zin(t('Kwijt? Maak hier een nieuwe. Je oude herstelcode werkt daarna niet meer.'), 'margin-top:8px;opacity:.85'),
    rij(maak, terug))
  achter.append(vel)
  document.body.append(achter)
  maak.focus()
  return achter
}

export async function toonHerstelKaart(plek, supabase, uid) {
  if (!plek || !uid || document.getElementById('herstelkaart')) return null
  const lokaal = haalPrivateKeyOp(uid)
  let wegSinds = 0
  try { wegSinds = Number(localStorage.getItem(WEG(uid)) || 0) } catch (e) {}
  let profiel = null
  try { ({ data: profiel } = await supabase.from('profiles').select('username, created_at').eq('id', uid).single()) } catch (e) {}
  const basis = { nu: Date.now(), aangemaakt: profiel && profiel.created_at, heeftSleutel: !!lokaal, wegSinds,
    anderKaartje: !!document.getElementById('meldkaart') }
  if (!moetHerinneren({ ...basis, heeftHerstel: false })) return null   // eerst de goedkope controles
  if (await heeftHerstelAan(supabase, uid)) return null
  if (document.getElementById('meldkaart') || document.getElementById('herstelkaart')) return null

  const kaart = document.createElement('div')
  kaart.id = 'herstelkaart'
  kaart.setAttribute('role', 'note')
  kaart.style.cssText = 'display:flex;align-items:center;gap:10px;margin:8px 0 4px;padding:12px;border-radius:14px;border:1px solid rgba(192,132,252,0.55);background:rgba(192,132,252,0.13);font-size:14px;line-height:1.4'
  const tekst = document.createElement('div')
  tekst.style.cssText = 'flex:1;min-width:0'
  tekst.innerHTML = t('\u{1F510} <b>Zet herstel aan.</b> Krijg je ooit een nieuwe telefoon, dan krijg je zo je berichten terug.')
  const aan = knop(t('Aanzetten'), true)
  const weg = knop('×', false)
  weg.setAttribute('aria-label', t('Nu niet'))
  weg.title = t('Nu niet')
  weg.onclick = () => { try { localStorage.setItem(WEG(uid), String(Date.now())) } catch (e) {}; kaart.remove() }

  const klaar = html => { tekst.innerHTML = html; aan.remove(); setTimeout(() => kaart.remove(), 3000) }
  async function metCode() {
    aan.disabled = true
    try {
      const code = await maakNieuweHerstelcode(supabase, uid)
      tekst.textContent = ''
      tekst.append(codeVak(code, () => kaart.remove()))
      aan.remove(); weg.remove()
    } catch (e) {
      aan.disabled = false
      tekst.textContent = t('Dat lukte niet. Probeer het later nog eens.')
    }
  }
  aan.onclick = async () => {
    if (!(await kanFaceId())) return metCode()
    aan.disabled = true
    try {
      await maakDoos(supabase, { userId: uid, gebruikersnaam: (profiel && profiel.username) || '', privateKeyB64: lokaal })
      klaar(t('✅ <b>Herstel staat aan!</b> Je berichten zijn veilig, ook op een nieuwe telefoon.'))
    } catch (e) {
      aan.disabled = false
      tekst.innerHTML = t('Face ID lukte niet.') + ' '
      const code = document.createElement('button')
      code.type = 'button'; code.textContent = t('Gebruik een herstelcode')
      code.style.cssText = 'background:none;border:none;padding:0;color:inherit;text-decoration:underline;font:inherit;cursor:pointer'
      code.onclick = metCode
      tekst.append(code)
    }
  }
  kaart.append(tekst, aan, weg)
  plek.appendChild(kaart)
  return kaart
}
