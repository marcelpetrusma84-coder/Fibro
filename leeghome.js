// leeghome.js - wat je op Home ziet als je Home op een ander toestel staat (31 dec 2026, Marcel: 'mijn home op mijn pc is
// helemaal leeg'). Hoort bij tweedetoestel.js. Eerst stond hier 'Geen widgets actief', en dan leek alles weg.
//   toonLeegHome(plek, { uitloggen })   uitloggen({ koppelen: true }) = naar de inlogpagina, meteen met de QR-code
Object.assign(window.FIBRO_EN ||= {}, {
  'Je Home staat op je andere toestel': 'Your Home is on your other device',
  'Er is niets weg. Stekky bewaart je widgets en foto\'s op het toestel waar je ze maakte, niet op de server. Daarom is het hier leeg.': 'Nothing is lost. {app} keeps your widgets and photos on the device where you made them, not on the server. That is why it is empty here.',
  '🔗 Home van je telefoon laten zien': '🔗 Show the Home from your phone',
  'Met een QR-code, hoogstens 12 uur. Je logt hier eerst even uit.': 'With a QR code, for 12 hours at most. You are logged out here first.',
  'Of maak hier een nieuwe Home': 'Or make a new Home here',
})
const T = (s, v) => (window.T ? window.T(s, v) : s)

export function toonLeegHome(plek, { uitloggen }) {
  const vak = document.createElement('div'); vak.className = 'leeg-staat'; vak.id = 'leegHome'
  const maak = (soort, klas, tekst) => { const e = document.createElement(soort); e.className = klas; e.textContent = tekst; return e }
  const koppel = maak('button', 'leeg-staat-btn', T('🔗 Home van je telefoon laten zien')); koppel.type = 'button'; koppel.id = 'leegKoppelen'
  koppel.style.minHeight = '44px'
  koppel.onclick = () => { koppel.disabled = true; uitloggen({ koppelen: true }) }
  const nieuw = maak('button', '', T('Of maak hier een nieuwe Home')); nieuw.type = 'button'; nieuw.id = 'leegNieuw'
  nieuw.style.cssText = 'background:none;border:none;color:inherit;opacity:0.8;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer;min-height:44px'
  nieuw.onclick = () => { location.href = 'profiel.html#widgets' }
  vak.append(maak('div', 'leeg-staat-icon', '📱'), maak('div', 'leeg-staat-titel', T('Je Home staat op je andere toestel')),
    maak('div', 'leeg-staat-sub', T('Er is niets weg. Stekky bewaart je widgets en foto\'s op het toestel waar je ze maakte, niet op de server. Daarom is het hier leeg.')),
    koppel, maak('div', 'leeg-staat-sub', T('Met een QR-code, hoogstens 12 uur. Je logt hier eerst even uit.')), nieuw)
  plek.replaceChildren(vak)
  return vak
}
