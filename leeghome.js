// leeghome.js - wat je op Home ziet als je Home op een ander toestel staat (31 dec 2026, Marcel: 'mijn home op mijn pc is
// helemaal leeg'). Hoort bij tweedetoestel.js. Eerst stond hier 'Geen widgets actief', en dan leek alles weg.
//   toonLeegHome(plek, { uitloggen, supabase, uid })   uitleg, en de manieren om je Home hier te krijgen:
//       uit je reservekopie (blijft staan, zonder foto's; reservekopie-ui.js) of met de QR-code (alles, voor 12 uur of altijd)
//       uitloggen({ koppelen: true }) = naar de inlogpagina, meteen met de QR-code
//   toonMeekijken(onder, boven, supabase, uid)         dit toestel kijkt mee: een regel onder je Home, en een kaartje met
//       'Laat zien' als er een nieuwere Home in de reservekopie zat
Object.assign(window.FIBRO_EN ||= {}, {
  'Je Home staat op je andere toestel': 'Your Home is on your other device',
  'Er is niets weg. Je widgets en foto\'s staan op het toestel waar je ze maakte. Daarom is het hier leeg.': 'Nothing is lost. Your widgets and photos are on the device where you made them. That is why it is empty here.',
  '💾 Home uit je reservekopie halen': '💾 Get Home from your backup',
  'Je Home blijft dan hier staan. Foto\'s, muziek en video gaan niet mee.': 'Your Home then stays here. Photos, music and video are not included.',
  '🔐 Eerst je sleutel terugzetten': '🔐 Restore your key first',
  'Wil je je Home hier altijd zien? Zet dan je sleutel terug met Face ID of je herstelcode. Daarna kun je je Home uit je reservekopie halen.': 'Do you want to see your Home here all the time? Then restore your key with Face ID or your recovery code. After that you can get your Home from your backup.',
  'Wil je je Home hier altijd zien? Open Stekky dan eerst op je andere toestel. Daar gaat je Home mee in je 💾 reservekopie. Daarna staat hier een knop om hem op te halen.': 'Do you want to see your Home here all the time? Then open {app} on your other device first. There your Home goes into your 💾 backup. After that there will be a button here to get it.',
  '🔗 Home van je telefoon laten zien': '🔗 Show the Home from your phone',
  'Met een QR-code, met foto\'s en al. Voor 12 uur, of altijd als dit je eigen computer is. Je logt hier eerst even uit.': 'With a QR code, photos included. For 12 hours, or always if this is your own computer. You are logged out here first.',
  'Of maak hier een nieuwe Home': 'Or make a new Home here',
  '📱 Dit is een kopie van de Home van je andere toestel. Veranderen doe je daar. Meestal zie je het hier binnen een dag. Foto\'s, muziek en video staan alleen daar.': '📱 This is a copy of the Home on your other device. Change it there. You usually see it here within a day. Photos, music and video are only there.',
  'Je Home is veranderd op je andere toestel.': 'Your Home has changed on your other device.', 'Laat zien': 'Show it',
})
const T = (s, v) => (window.T ? window.T(s, v) : s)
const maak = (soort, klas, tekst) => { const e = document.createElement(soort); e.className = klas; e.textContent = tekst; return e }
function maakKnop(id, tekst, doe) {
  const k = maak('button', 'leeg-staat-btn', tekst); k.type = 'button'; k.id = id; k.style.minHeight = '44px'; k.onclick = () => doe(k)
  return k
}

export function toonLeegHome(plek, { uitloggen, supabase, uid }) {
  const vak = document.createElement('div'); vak.className = 'leeg-staat'; vak.id = 'leegHome'
  const kopie = document.createElement('div'); kopie.id = 'leegKopie'; kopie.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:14px'
  const koppel = maakKnop('leegKoppelen', T('🔗 Home van je telefoon laten zien'), k => { k.disabled = true; uitloggen({ koppelen: true }) })
  const nieuw = maak('button', '', T('Of maak hier een nieuwe Home')); nieuw.type = 'button'; nieuw.id = 'leegNieuw'
  nieuw.style.cssText = 'background:none;border:none;color:inherit;opacity:0.8;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer;min-height:44px'
  nieuw.onclick = () => { location.href = 'profiel.html#widgets' }
  vak.append(maak('div', 'leeg-staat-icon', '📱'), maak('div', 'leeg-staat-titel', T('Je Home staat op je andere toestel')),
    maak('div', 'leeg-staat-sub', T('Er is niets weg. Je widgets en foto\'s staan op het toestel waar je ze maakte. Daarom is het hier leeg.')),
    kopie, koppel, maak('div', 'leeg-staat-sub', T('Met een QR-code, met foto\'s en al. Voor 12 uur, of altijd als dit je eigen computer is. Je logt hier eerst even uit.')), nieuw)
  plek.replaceChildren(vak)
  if (supabase && uid) uitReservekopie(kopie, supabase, uid).catch(e => console.warn('[leeghome]', e))
  return vak
}

// Zit je Home in je reservekopie? Dan een knop. Anders: wat je eerst moet doen.
async function uitReservekopie(vak, supabase, uid) {
  const K = await import('./reservekopie.js?v=1'), { haalPrivateKeyOp } = await import('./crypto.js?v=183')
  if (!haalPrivateKeyOp(uid)) {
    vak.replaceChildren(maakKnop('leegSleutel', T('🔐 Eerst je sleutel terugzetten'), () => { location.href = 'login.html#herstellen' }),
      maak('div', 'leeg-staat-sub', T('Wil je je Home hier altijd zien? Zet dan je sleutel terug met Face ID of je herstelcode. Daarna kun je je Home uit je reservekopie halen.')))
    return
  }
  const lijst = await K.haalLijst(supabase, uid)
  const nieuwste = lijst.length ? await K.haalKopie(supabase, uid, lijst[0].plek) : null
  if (!nieuwste?.delen.home) {
    vak.replaceChildren(maak('div', 'leeg-staat-sub', T('Wil je je Home hier altijd zien? Open Stekky dan eerst op je andere toestel. Daar gaat je Home mee in je 💾 reservekopie. Daarna staat hier een knop om hem op te halen.')))
    return
  }
  vak.replaceChildren(maakKnop('leegTerug', T('💾 Home uit je reservekopie halen'), () => import('./reservekopie-ui.js?v=1').then(m => m.openReservekopie(supabase, uid, { toonNieuwste: true }))),
    maak('div', 'leeg-staat-sub', T('Je Home blijft dan hier staan. Foto\'s, muziek en video gaan niet mee.')))
}

export async function toonMeekijken(onder, boven, supabase, uid) {
  const regel = maak('div', '', T('📱 Dit is een kopie van de Home van je andere toestel. Veranderen doe je daar. Meestal zie je het hier binnen een dag. Foto\'s, muziek en video staan alleen daar.'))
  regel.id = 'meekijkRegel'; regel.style.cssText = 'max-width:600px;margin:0 auto 12px;padding:0 20px;font-size:13px;line-height:1.5;text-align:center;color:var(--text);opacity:0.85;text-shadow:0 1px 3px rgba(0,0,0,0.85)'
  onder.append(regel)
  const K = await import('./reservekopie.js?v=1')
  if (!(await K.haalNieuweHome(supabase, uid))) return
  const kaart = maak('div', '', ''), t = maak('span', '', T('Je Home is veranderd op je andere toestel.')); kaart.id = 'meekijkNieuw'; kaart.setAttribute('role', 'status')
  kaart.style.cssText = 'margin:8px 0 4px;padding:12px 14px;border-radius:14px;border:1px solid rgba(192,132,252,0.55);background:#2a1740;color:#f3e8ff;font-size:14px;line-height:1.5;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between'
  kaart.append(t, maakKnop('meekijkToon', T('Laat zien'), () => location.reload())); boven.append(kaart)
}
