// hexgl-lak.js (25 dec 2026, Marcel) - je schip in HexGL 🏁 een eigen kleur (lak) en sticker geven, uit de garage.
// We nemen de echte textuur van de Feisar en kleuren die pixel voor pixel opnieuw: de lichtblauwe delen krijgen de
// hoofdkleur, de donkere de tweede kleur en de oranje strepen het accent (hexgl.js: lakDeel). De schaduw blijft, want
// we houden de helderheid van het origineel. De sticker komt op de plek van het HTML5-logo (neus en zijkanten).
//
//   zetLak(hexGL, lak, sticker)   je eigen schip (de computerschepen en het spook houden het origineel)
import * as H from './hexgl.js?v=1'

const klaar = new Map()   // per lak+sticker het doek (één keer rekenen)
function hexNaar(h) { const n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }

export function lakDoek(img, lak, sticker) {
  const sleutel = (img.width || 0) + ':' + lak.id + ':' + sticker.id
  if (klaar.has(sleutel)) return klaar.get(sleutel)
  const doek = document.createElement('canvas'); doek.width = img.width; doek.height = img.height
  const g = doek.getContext('2d'); g.drawImage(img, 0, 0)
  if (lak.hoofd) {
    const d = g.getImageData(0, 0, doek.width, doek.height), p = d.data
    const kl = { hoofd: hexNaar(lak.hoofd), tweede: hexNaar(lak.tweede), accent: hexNaar(lak.accent) }
    for (let i = 0; i < p.length; i += 4) {
      const deel = H.lakDeel(p[i], p[i + 1], p[i + 2]); if (!deel) continue
      const f = Math.max(p[i], p[i + 1], p[i + 2]) / 255 / H.LAK_HELDER[deel], k = kl[deel]
      p[i] = Math.min(255, k[0] * f); p[i + 1] = Math.min(255, k[1] * f); p[i + 2] = Math.min(255, k[2] * f)
    }
    g.putImageData(d, 0, 0)
  }
  if (sticker.teken) {
    const w = doek.width
    for (const [x, y, maat, gedraaid] of H.STICKER_PLEKKEN) {
      g.save(); g.translate(x * w, y * w); if (gedraaid) g.rotate(Math.PI)
      const m = maat * w
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, m * 0.55, 0, Math.PI * 2); g.fill()
      g.font = Math.round(m * 0.78) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sticker.teken, 0, m * 0.04)
      g.restore()
    }
  }
  klaar.set(sleutel, doek)
  return doek
}

// je eigen schip: de textuur van zijn materiaal vervangen (bij hoge kwaliteit een shader met tDiffuse)
export function zetLak(hexGL, lak, sticker) {
  try {
    const c = hexGL.components && hexGL.components.shipControls, mesh = c && c.mesh; if (!mesh) return false
    const orig = hexGL.track.lib.get('textures', 'ship.feisar.diffuse'), mat = mesh.material
    let tex = orig
    if (lak.hoofd || sticker.teken) {
      const doek = lakDoek(orig.image, lak, sticker)
      tex = doek.__tex || (doek.__tex = new THREE.Texture(doek))
      tex.needsUpdate = true
    }
    if (mat.uniforms && mat.uniforms.tDiffuse) mat.uniforms.tDiffuse.texture = tex
    else { mat.map = tex; mat.needsUpdate = true }
    return true
  } catch (e) { return false }
}
