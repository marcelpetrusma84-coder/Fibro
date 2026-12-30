// torenbouw.js - Torenbouw 🏗️ (24 dec 2026, Marcel). Het spel zelf is Tower Building van BMQB (MIT) met de spelmotor
// cooljs van iamkun (ISC); dat staat in vendor/torenbouw/ (zie BIBLIOTHEKEN.txt). Het scherm in Stekky: torenbouw-ui.js.
// Hier alleen wat Stekky zelf nodig heeft, zonder scherm (te testen in Node).

// Het spel is voorbij na zoveel missers (zoals in het origineel: 3 hartjes).
export const LEVENS = 3

// Wat er onder het spel staat als het voorbij is.
export function uitslag({ punten = 0, verdiepingen = 0, record = 0 } = {}) {
  const p = Math.max(0, Math.floor(Number(punten) || 0)), v = Math.max(0, Math.floor(Number(verdiepingen) || 0))
  return { punten: p, verdiepingen: v, nieuwRecord: p > 0 && p > (Number(record) || 0) }
}

// Het canvas: zo groot als past, maar nooit breder dan 2 : 3 (zoals in het origineel: hoogte / breedte >= 1,5).
export function canvasMaat(breed, hoog) {
  const h = Math.max(1, Math.floor(hoog))
  const b = Math.max(1, Math.min(Math.floor(breed), Math.ceil(h / 1.5)))
  return { breed: b, hoog: h }
}

// De strepen van je vrienden (30 dec 2026): waar staat een toren van `doel` verdiepingen op het scherm? top = de y van jouw
// bovenkant, blok = hoe hoog een verdieping is. Buiten beeld: null.
export function streepY({ doel, verdiepingen, top, blok, hoog }) {
  const y = top - (doel - verdiepingen) * blok
  return y > hoog * 0.02 && y < hoog ? y : null
}
// Wie is de eerste die je nog moet inhalen? (de laagste die hoger is dan jij)
export const volgende = (lijst, verdiepingen) => lijst.filter(r => r.score > verdiepingen).sort((a, b) => a.score - b.score)[0] || null

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
