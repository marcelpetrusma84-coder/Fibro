// spriteanimatie.js - bewegende plaatjes uit een sprite-blad (25 dec 2026, Marcel; uit OpenDuelyst). Een sprite-blad is
// één plaatje met alle stapjes van een animatie naast elkaar, en elke animatie (ademen, lopen, aanvallen) op een eigen rij.
//
//   meta = { w, h, a: { <naam>: [rij, aantal, ms per plaatje] } }
//     w en h = de maat van één plaatje. Zo maakt tests/gen/duelyst_plaatjes.py het (uit de bladen van OpenDuelyst);
//     voor een ander spel: hetzelfde blad-formaat, of een eigen klein script dat dit lijstje maakt.
//   frameNu(meta, anim, ms)           welk plaatje nu (de animatie herhaalt zich: voor ademen en lopen)
//   frameEenmaal(meta, anim, ms)      welk plaatje nu, en daarna blijft hij op het laatste staan (aanvallen, doodgaan)
//   animDuur(meta, anim)              hoe lang de animatie één keer duurt (ms)
//   tekenFrame(g, img, meta, anim, nr, x, y, schaal, { spiegel, anker, alfa })
//     anker 'voet' = de onderkant op (x, y) (een poppetje op een vak), 'midden' = het midden op (x, y) (een spreuk)
//   wachtOpPlaatjes(plaatjes) → Promise: klaar als ze geladen zijn (of niet konden laden)
const kiesAnim = (meta, anim) => meta && meta.a ? (meta.a[anim] || meta.a.breathing || meta.a.idle || Object.values(meta.a)[0]) : null
export function frameNu(meta, anim, ms) { const a = kiesAnim(meta, anim); return a ? Math.floor(Math.max(0, ms) / a[2]) % a[1] : 0 }
export function frameEenmaal(meta, anim, ms) { const a = kiesAnim(meta, anim); return a ? Math.min(a[1] - 1, Math.floor(Math.max(0, ms) / a[2])) : 0 }
export function animDuur(meta, anim) { const a = meta && meta.a && meta.a[anim]; return a ? a[1] * a[2] : 0 }
export function tekenFrame(g, img, meta, anim, nr, x, y, schaal = 1, { spiegel = false, anker = 'voet', alfa = 1 } = {}) {
  if (!meta || !img || !img.complete || !img.naturalWidth) return false
  const a = kiesAnim(meta, anim); if (!a) return false
  const f = Math.max(0, Math.min(a[1] - 1, nr))
  const w = meta.w * schaal, h = meta.h * schaal
  g.save(); g.globalAlpha = alfa
  g.translate(x, y); if (spiegel) g.scale(-1, 1)
  g.drawImage(img, f * meta.w, a[0] * meta.h, meta.w, meta.h, -w / 2, anker === 'voet' ? -h : -h / 2, w, h)
  g.restore()
  return true
}
export function wachtOpPlaatjes(plaatjes) {
  return Promise.all([...plaatjes].map(im => im.complete ? null : new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }) })))
}
