// Groepschat: herkenbare, eigen rangtekens zonder wapens. 0 betekent geen badge.
export const RANGEN = Object.freeze([
  'Geen rang', 'Soldaat', 'Korporaal', 'Sergeant', 'Sergeant-majoor',
  'Adjudant', 'Luitenant', 'Kapitein', 'Majoor', 'Luitenant-kolonel',
  'Kolonel', 'Brigadegeneraal', 'Generaal-majoor', 'Luitenant-generaal', 'Generaal',
])

export function geldigeRang(waarde) {
  return Number.isInteger(Number(waarde)) && Number(waarde) >= 0 && Number(waarde) <= 14
}

export function rangNaam(waarde) {
  return RANGEN[geldigeRang(waarde) ? Number(waarde) : 0]
}

export function rangNummer(waarde) {
  return geldigeRang(waarde) && Number(waarde) > 0 ? 15 - Number(waarde) : 0
}

export function rangLabel(waarde, vertaal = x => x) {
  return `${rangNummer(waarde)} · ${vertaal(rangNaam(waarde))}`
}

function ster(x, y, maat = 4) {
  const punten = []
  for (let i = 0; i < 10; i++) {
    const hoek = -Math.PI / 2 + i * Math.PI / 5
    const straal = i % 2 ? maat * .45 : maat
    punten.push(`${(x + Math.cos(hoek) * straal).toFixed(2)},${(y + Math.sin(hoek) * straal).toFixed(2)}`)
  }
  return `<polygon points="${punten.join(' ')}"/>`
}

function chevron(y, kleur) {
  return `<path d="M4 ${y} 12 ${y + 5} 20 ${y}" fill="none" stroke="${kleur}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
}

export function rangSvg(waarde) {
  const rang = Number(waarde)
  if (!geldigeRang(rang) || rang === 0) return ''
  const top = rang >= 11
  const goud = top ? '#ffe29a' : '#f5cb69'
  let teken = ''
  if (rang === 1) teken = '<circle cx="12" cy="21" r="3"/>'
  else if (rang <= 5) {
    const aantal = rang === 2 ? 1 : rang === 3 ? 2 : 3
    for (let i = 0; i < aantal; i++) teken += chevron(22 - i * 5, goud)
    if (rang === 5) teken += ster(12, 5, 3.2)
  } else {
    const aantal = rang <= 8 ? rang - 5 : rang <= 10 ? rang - 8 : rang - 10
    const ys = aantal === 1 ? [15] : aantal === 2 ? [11, 20] : aantal === 3 ? [7, 15, 23] : [6, 12, 18, 24]
    teken = ys.map(y => ster(12, y, aantal === 4 ? 3.1 : 3.7)).join('')
    if (rang >= 9) teken += '<path d="M5 26Q1 18 5 10M19 26Q23 18 19 10" fill="none" stroke="' + goud + '" stroke-width="1.5"/>'
  }
  return `<svg viewBox="0 0 24 31" width="21" height="28" aria-hidden="true" focusable="false"><rect x=".5" y=".5" width="23" height="30" rx="4" fill="${top ? '#28402e' : '#263b29'}" stroke="${goud}" stroke-opacity=".75"/><g fill="${goud}">${teken}</g></svg>`
}

export function maakRangBadge(waarde, naam, vertaal = x => x) {
  if (!geldigeRang(waarde) || Number(waarde) === 0) return null
  const badge = document.createElement('span')
  badge.className = 'groep-rang'
  badge.innerHTML = rangSvg(waarde)
  badge.title = `${rangLabel(waarde, vertaal)} · ${naam}`
  badge.dataset.label = badge.title
  badge.tabIndex = 0
  badge.setAttribute('role', 'img')
  badge.setAttribute('aria-label', badge.title)
  return badge
}
