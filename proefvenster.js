// proefvenster.js (v1, 17 dec 2026, Marcel) - een level uitproberen met het ÉCHTE spel, over alles heen (Stekky Studio,
// 🧱 Leveleditor, ▶ Uitproberen). Een scherm met 🛠️ Verder bouwen (of Esc; 22 dec 2026: eerst ✕ Terug) en een vak waarin het spel zichzelf start.
// Gebruikt door speelLevelProef in sprongbot-ui.js, runner-gunner-ui.js en sjabloon-platform-ui.js (elk nieuw platformspel).
//
//   openProefVenster(houder, { start: (vak, isActief) => {}, opDicht }) -> { dicht(), el, vak }
//     start: start het spel in vak (een leeg element met een maat); isActief() wordt false zodra het venster dicht is,
//     zodat het spel zichzelf opruimt (dat doen de spellen al als hun doos uit de pagina verdwijnt).
const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
if (typeof window !== 'undefined') Object.assign(window.FIBRO_EN ||= {}, { 'Verder bouwen': 'Keep building' })

export function openProefVenster(houder, { start, opDicht = null } = {}) {
  const el = document.createElement('div'); let actief = true
  el.className = 'proefvenster'
  el.style.cssText = 'position:fixed;inset:0;z-index:10050;background:#07051a;display:flex;flex-direction:column'
  el.innerHTML = '<div style="display:flex;justify-content:flex-end;padding:8px;flex:0 0 auto"><button type="button" class="proefvenster-dicht" style="height:44px;padding:0 16px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer"></button></div>'
    + '<div class="proefvenster-vak" style="flex:1;position:relative;min-height:0;overflow:hidden"></div>'
  houder.append(el)
  const vak = el.querySelector('.proefvenster-vak'), knop = el.querySelector('.proefvenster-dicht')
  knop.textContent = '🛠️ ' + T('Verder bouwen')   // meteen terug naar het level dat je maakt
  const toets = e => { if (e.key === 'Escape') dicht() }
  function dicht() { if (!actief) return; actief = false; window.removeEventListener('keydown', toets); el.remove(); if (opDicht) opDicht() }
  knop.addEventListener('click', dicht); window.addEventListener('keydown', toets)
  try { start(vak, () => actief && el.isConnected) } catch (e) { console.warn('[proefvenster]', e) }
  return { dicht, el, vak }
}
