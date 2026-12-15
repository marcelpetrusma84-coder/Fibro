// platformatlas.js (v1, 15 dec 2026) - plaatjes voor een platformspel: alles in één atlas, en een achtergrond die
// langzamer meeschuift (diepte). Uit Sprongbot (BLAUWDRUK-PLATFORM.md, "Plaatjes").
//
// In gewone woorden:
//   - Eén plaatje (de atlas) met alle tegels en figuren in vakken van `vak` pixels. `plekken` zegt per naam waar het
//     staat: { naam: [kolom, rij, breed, hoog] } (breed/hoog in vakken; de deur van Sprongbot is 1 breed en 2 hoog).
//     Zo'n atlas maak je met een script zoals tests/gen/sprongbot_tegels.py uit een tegelset van Gemini.
//   - Zolang het plaatje nog laadt (of zonder internet) geeft teken() false: dan tekent het spel het zelf (met vlakken).
//   maakAtlas({ bron, plekken, vak })   -> { klaar(), heeft(naam), teken(ctx, naam, x, y, b, h, spiegel) }
//   maakAchtergrond(bron)               -> { klaar(), teken(ctx, b, h, schuif, { donker }) }: het plaatje zo hoog als het
//                                          doek, herhaald in de breedte, `schuif` pixels opgeschoven (geef bv. camera x
//                                          maal tegelgrootte maal 0,25 voor diepte), met een donker waas erover
//   laadPlaatje(bron)                   -> een Image (bron: een volledig adres, maak het met new URL(..., import.meta.url))
export function laadPlaatje(bron) {
  const i = new Image()
  i.decoding = 'async'
  i.src = bron
  return i
}
export const isGeladen = i => !!(i && i.complete && i.naturalWidth > 0)

export function maakAtlas({ bron, plekken, vak = 128 }) {
  const img = laadPlaatje(bron)
  return {
    img, plekken, vak,
    klaar: () => isGeladen(img),
    heeft: naam => !!plekken[naam],
    teken(ctx, naam, x, y, b, h, spiegel = false) {
      const p = plekken[naam]
      if (!p || !isGeladen(img)) return false
      if (spiegel) {
        ctx.save(); ctx.translate(x + b, y); ctx.scale(-1, 1)
        ctx.drawImage(img, p[0] * vak, p[1] * vak, p[2] * vak, p[3] * vak, 0, 0, b, h)
        ctx.restore()
      } else ctx.drawImage(img, p[0] * vak, p[1] * vak, p[2] * vak, p[3] * vak, x, y, b, h)
      return true
    },
  }
}

export function maakAchtergrond(bron) {
  const img = laadPlaatje(bron)
  return {
    img,
    klaar: () => isGeladen(img),
    teken(ctx, b, h, schuif = 0, { donker = 'rgba(26,10,46,0.28)' } = {}) {
      if (!isGeladen(img)) return false
      const sch = h / img.naturalHeight, bb = img.naturalWidth * sch
      let x0 = -(schuif % bb); if (x0 > 0) x0 -= bb
      for (let x = x0; x < b; x += bb) ctx.drawImage(img, Math.floor(x), 0, Math.ceil(bb) + 1, h)
      if (donker) { ctx.fillStyle = donker; ctx.fillRect(0, 0, b, h) }
      return true
    },
  }
}
