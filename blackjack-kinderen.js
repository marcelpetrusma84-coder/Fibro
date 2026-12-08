// Eenvoudige rekenkaarten: groot cijfer, vier herkenbare kleuren en tien telpunten.
const SUITS = {
  h: { teken: '♥', kleur: '#c42a55', licht: '#ffe6ed' },
  r: { teken: '♦', kleur: '#a65b00', licht: '#fff0c2' },
  k: { teken: '♣', kleur: '#176a43', licht: '#dcf8df' },
  s: { teken: '♠', kleur: '#215aab', licht: '#e1efff' },
}
const esc = waarde => String(waarde).replace(/[&<>"']/g, teken => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[teken]))

export function kinderKaart(id) {
  const suit = SUITS[String(id)[0]] || SUITS.s
  const rang = String(id).slice(1)
  const getal = /^\d+$/.test(rang) ? Math.min(10, Math.max(0, Number(rang))) : rang === 'A' ? 1 : 10
  const punten = Array.from({ length: 10 }, (_, i) => {
    const x = 81 + (i % 2) * 88, y = 133 + Math.floor(i / 2) * 37
    return `<circle cx="${x}" cy="${y}" r="13" fill="${i < getal ? suit.kleur : '#fff'}" stroke="${suit.kleur}" stroke-width="3" opacity="${i < getal ? 1 : .35}"/>`
  }).join('')
  const groot = rang === 'A' ? '1 / 11' : getal
  return `<svg class="kt-svg bj-kinderkaart" viewBox="0 0 250 350" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="3" y="3" width="244" height="344" rx="25" fill="#fffdf5" stroke="${suit.kleur}" stroke-width="6"/>
    <rect x="12" y="12" width="226" height="326" rx="19" fill="${suit.licht}" stroke="#27364c" stroke-opacity=".16" stroke-width="2"/>
    <text x="33" y="61" font-size="42" font-weight="900" font-family="system-ui,sans-serif" fill="${suit.kleur}">${esc(rang)}</text>
    <text x="35" y="95" font-size="31" font-family="system-ui,sans-serif" fill="${suit.kleur}">${suit.teken}</text>
    <rect x="65" y="107" width="120" height="202" rx="18" fill="#fff" stroke="${suit.kleur}" stroke-opacity=".45" stroke-width="3"/>
    ${punten}
    <text x="125" y="100" text-anchor="middle" font-size="${rang === 'A' ? 27 : 36}" font-weight="900" font-family="system-ui,sans-serif" fill="#27364c">${esc(groot)}</text>
    <text x="220" y="316" text-anchor="end" font-size="32" font-weight="900" font-family="system-ui,sans-serif" fill="${suit.kleur}">${esc(rang)}</text>
    <text x="219" y="339" text-anchor="end" font-size="24" font-family="system-ui,sans-serif" fill="${suit.kleur}">${suit.teken}</text>
  </svg>`
}

export function rekenHand(hand) {
  const waarden = hand.map(id => {
    const rang = String(id).slice(1)
    return rang === 'A' ? 11 : /^[BVH]$/.test(rang) ? 10 : Number(rang) || 0
  })
  let totaal = waarden.reduce((a, b) => a + b, 0)
  for (let i = 0; i < hand.length && totaal > 21; i++) {
    if (hand[i].slice(1) === 'A' && waarden[i] === 11) { waarden[i] = 1; totaal -= 10 }
  }
  return { waarden, totaal }
}
