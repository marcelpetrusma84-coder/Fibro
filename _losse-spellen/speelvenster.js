// speelvenster.js (PROEF, 25 dec 2026, Marcel) - kant van Stekky (AGPL). Laat een los spel draaien in een afgesloten venster.
// Staat nog niet online en wordt nog nergens gebruikt. Uitleg: BLAUWDRUK-MAKERS.md. Test: tests/tools/proef497.py.
export function openLosSpel(vak, adres, { spelId, taal = 'nl', speler = 1, spelers = 1, maxScore = 1e9, opslag = localStorage, opScore, opEinde, opBericht } = {}) {
  const f = document.createElement('iframe')
  f.setAttribute('sandbox', 'allow-scripts')          // geen allow-same-origin: het spel kan nergens bij
  f.setAttribute('allow', 'autoplay; fullscreen'); f.referrerPolicy = 'no-referrer'; f.src = adres
  const zend = (soort, data, id) => f.contentWindow?.postMessage({ stekky: 1, soort, data, id }, '*')
  const sleutel = 'losspel_' + spelId; let tel = 0, sinds = 0
  const hoor = e => {
    if (e.source !== f.contentWindow || !e.data || e.data.stekky !== 1) return      // alleen dit ene venster
    const { soort, id, data } = e.data
    if (soort === 'klaar') return zend('start', { taal, speler, spelers })          // geen naam, foto of accountnummer
    if (soort === 'score') { if (Number.isFinite(data) && data >= 0 && data <= maxScore) opScore?.(Math.floor(data)); return }
    if (soort === 'einde') return opEinde?.(String(data).slice(0, 12))
    if (soort === 'laad') { let d = null; try { d = JSON.parse(opslag.getItem(sleutel)) } catch (x) {} return zend('antwoord', d, id) }
    if (soort === 'bewaar') { const t = JSON.stringify(data ?? null), goed = t.length <= 100000; if (goed) opslag.setItem(sleutel, t); return zend('antwoord', goed, id) }
    if (soort === 'bericht') { const nu = Date.now(); if (nu - sinds > 1000) { sinds = nu; tel = 0 } if (++tel <= 10 && JSON.stringify(data ?? null).length <= 4000) opBericht?.(data) }
  }
  addEventListener('message', hoor); vak.append(f)
  return { venster: f, pauze: () => zend('pauze'), verder: () => zend('verder'), bericht: d => zend('bericht', d), sluit: () => { removeEventListener('message', hoor); f.remove() } }
}
