// potje.js - een potje bewaren en "Verder spelen" (25 dec 2026, Marcel). Samengevoegd uit 2048, Parity, Sudoku,
// Edelmijn, Patience, Tanks of Freedom en OpenDuelyst, die elk zelf met localStorage werkten.
//
//   const potje = maakPotje('fibro_<spel>_potje', { inpakken, uitpakken, geldig })
//   potje.bewaar(stand)   bewaar (null of undefined = weggooien); inpakken(stand) maakt er gewone JSON van
//   potje.lees()          het bewaarde potje (uitpakken(json)), of null als er niets (goeds) is; geldig(stand) mag nee zeggen
//   potje.wis()           weggooien
// Ook voor een instelling (bv. het laatste niveau): maakPotje('fibro_<spel>_niveau', { ruw: true }) bewaart gewone tekst.
// vervang en herstel gaan naar JSON.stringify en JSON.parse (bv. om Infinity te bewaren, zoals Patience).
// Gaat het bewaren mis (privémodus, vol), dan gebeurt er niets: het spel speelt gewoon door.
export function maakPotje(sleutel, { inpakken = x => x, uitpakken = x => x, geldig = () => true, vervang, herstel, ruw = false } = {}) {
  const opslag = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null } catch (e) { return null } }
  return {
    sleutel,
    bewaar(stand) {
      const o = opslag(); if (!o) return false
      try {
        if (stand == null) { o.removeItem(sleutel); return true }
        o.setItem(sleutel, ruw ? String(inpakken(stand)) : JSON.stringify(inpakken(stand), vervang))
        return true
      } catch (e) { return false }
    },
    lees() {
      const o = opslag(); if (!o) return null
      try {
        const t = o.getItem(sleutel)
        if (t == null) return null
        const s = uitpakken(ruw ? t : JSON.parse(t, herstel))
        return s != null && geldig(s) ? s : null
      } catch (e) { return null }
    },
    wis() { const o = opslag(); try { if (o) o.removeItem(sleutel) } catch (e) { } },
  }
}
