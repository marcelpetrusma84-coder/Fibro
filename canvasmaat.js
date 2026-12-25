// canvasmaat.js - een speelveld dat meegroeit met het scherm (25 dec 2026, Marcel). Samengevoegd uit de negen spellen
// van 24 dec 2026, met de reparatie voor de iPhone uit pull request #475 (Torenbouw/Elematter): daar is het vak bij het
// starten soms nog geen echte maat (een paar pixels hoog). Dan nemen we de maat van het venster.
//
//   const volger = volgMaat(vak, maat => { ... }, { minBreed = 100, minHoog = 200, boven = 0 })
//     roept je functie aan bij het begin, als het vak van maat verandert (ResizeObserver), en bij draaien of venster
//     groter/kleiner. maat = { breed, hoog, dpr } (dpr = devicePixelRatio, hoogstens 2).
//   volger.nu()   de maat nu;   volger.stop()   niet meer volgen (als het spel dichtgaat)
//   schermMaat(vak, opties)    alleen de maat, met dezelfde iPhone-reparatie
//   zetCanvas(canvas, breed, hoog, dpr) → de context, scherp en in CSS-pixels (setTransform)
export function schermMaat(vak, { minBreed = 100, minHoog = 200, boven = 0 } = {}) {
  const r = vak.getBoundingClientRect()
  const vw = typeof window !== 'undefined' ? window.innerWidth : r.width, vh = typeof window !== 'undefined' ? window.innerHeight : r.height
  const breed = r.width >= minBreed ? r.width : Math.max(r.width, vw)
  const hoog = r.height >= minHoog ? r.height : Math.max(r.height, vh - Math.max(0, r.top) - boven)
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)
  return { breed, hoog, dpr }
}
export function zetCanvas(canvas, breed, hoog, dpr = 1) {
  canvas.width = Math.max(1, Math.round(breed * dpr)); canvas.height = Math.max(1, Math.round(hoog * dpr))
  const g = canvas.getContext('2d'); if (g) g.setTransform(dpr, 0, 0, dpr, 0, 0)
  return g
}
export function volgMaat(vak, opMaat, opties = {}) {
  let laatste = '', gestopt = false
  const meet = (forceer = false) => {
    if (gestopt) return
    const m = schermMaat(vak, opties)
    const sleutel = Math.round(m.breed) + 'x' + Math.round(m.hoog) + '@' + m.dpr
    if (!forceer && sleutel === laatste) return
    laatste = sleutel
    opMaat(m)
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => meet()) : null
  if (ro) ro.observe(vak)
  const opVenster = () => meet()
  if (typeof window !== 'undefined') { window.addEventListener('resize', opVenster); window.addEventListener('orientationchange', opVenster) }
  // nog een keer kort na het begin: op een telefoon staat de maat dan pas goed
  const t1 = setTimeout(() => meet(), 60), t2 = setTimeout(() => meet(), 400)
  meet(true)
  return {
    nu: () => schermMaat(vak, opties),
    meet: () => meet(true),
    stop() { gestopt = true; if (ro) ro.disconnect(); clearTimeout(t1); clearTimeout(t2); if (typeof window !== 'undefined') { window.removeEventListener('resize', opVenster); window.removeEventListener('orientationchange', opVenster) } },
  }
}
