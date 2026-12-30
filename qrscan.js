// qrscan.js (30 dec 2026): een QR-code scannen met de camera (jsQR, pas geladen bij het scannen). Het beeld gaat nergens heen.
// Eerst zat dit in sleutelcontrole.js; nu ook voor 🔗 Apparaat koppelen (koppelen.js).
//   const stop = await startScan(video, tekst => klaar?)   gooit 'camera' of 'laden'; geef true terug = gevonden, stoppen
export function laadScript(src) {
  return new Promise((ok, fout) => {
    if (document.querySelector('script[data-bron="' + src + '"]')) { ok(); return }
    const s = document.createElement('script'); s.src = src; s.dataset.bron = src
    s.onload = () => ok(); s.onerror = () => { s.remove(); fout(new Error('laden mislukt: ' + src)) }
    document.head.appendChild(s)
  })
}
export async function startScan(video, opTekst) {
  let stroom, timer = null
  try { stroom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }) } catch (e) { throw new Error('camera') }
  const stop = () => { clearTimeout(timer); if (stroom) { stroom.getTracks().forEach(t => t.stop()); stroom = null } video.srcObject = null }
  video.srcObject = stroom
  try { await video.play() } catch (e) {}
  try { await laadScript('vendor/jsqr/jsQR.js?v=1') } catch (e) { stop(); throw new Error('laden') }
  const doek = document.createElement('canvas'), ctx = doek.getContext('2d', { willReadFrequently: true })
  const kijk = () => {
    if (!stroom) return
    if (!video.isConnected) { stop(); return }
    if (video.readyState >= 2 && video.videoWidth) {
      const schaal = Math.min(1, 640 / video.videoWidth)
      doek.width = Math.round(video.videoWidth * schaal); doek.height = Math.round(video.videoHeight * schaal)
      ctx.drawImage(video, 0, 0, doek.width, doek.height)
      const beeld = ctx.getImageData(0, 0, doek.width, doek.height)
      const code = window.jsQR && window.jsQR(beeld.data, doek.width, doek.height, { inversionAttempts: 'dontInvert' })
      if (code && code.data && opTekst(code.data)) { stop(); return }
    }
    timer = setTimeout(kijk, 200)
  }
  kijk()
  return stop
}
