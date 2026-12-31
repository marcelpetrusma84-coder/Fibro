// muziekklein.js (31 dec 2026) - een muziekbestand klein maken: elk geluid dat de browser kent wordt een mp3 van 128 kbit,
// mono. Eerst stond dit twee keer in Stekky (index.html en profiel.html) en ging alleen het linkerkanaal mee: wat alleen
// rechts te horen was, viel weg (lijst van dusty van Tweakers). Nu worden links en rechts samen één.
//   comprimeerMuziek(file, voortgang) -> 'data:audio/mp3;base64,...'   voortgang(0..1)
//   naarMono(buffer) -> Int16Array                                     (buffer: zoals een AudioBuffer)

// v129: de mp3-maker (lame.min.js, 156 KB) pas laden als er echt muziek wordt omgezet
function laadLame() {
  if (window.lamejs) return Promise.resolve()
  if (!window._lameLaden) window._lameLaden = new Promise((klaar, fout) => {
    const s = document.createElement('script')
    s.src = 'lame.min.js?v=95'
    s.onload = () => klaar()
    s.onerror = () => { window._lameLaden = null; s.remove(); fout(new Error('lame.min.js laden mislukt')) }
    document.head.appendChild(s)
  })
  return window._lameLaden
}

export function naarMono(buffer) {
  const n = Math.max(1, buffer.numberOfChannels || 1), kanalen = Array.from({ length: n }, (_, k) => buffer.getChannelData(k))
  const uit = new Int16Array(kanalen[0].length)
  for (let i = 0; i < uit.length; i++) {
    let som = 0
    for (let k = 0; k < n; k++) som += kanalen[k][i]
    const s = Math.max(-1, Math.min(1, som / n))
    uit[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
  }
  return uit
}

export async function comprimeerMuziek(file, voortgang) {
  await laadLame()
  const arrayBuf = await file.arrayBuffer()
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  let buffer
  try { buffer = await ctx.decodeAudioData(arrayBuf) } finally { ctx.close() }
  const samples = naarMono(buffer)
  const encoder = new window.lamejs.Mp3Encoder(1, buffer.sampleRate, 128)
  const delen = [], blok = 1152
  let tel = 0
  for (let i = 0; i < samples.length; i += blok) {
    const mp3 = encoder.encodeBuffer(samples.subarray(i, i + blok))
    if (mp3.length > 0) delen.push(mp3)
    if (++tel % 50 === 0) {
      if (voortgang) voortgang(i / samples.length)
      await new Promise(r => setTimeout(r, 0))
    }
  }
  if (voortgang) voortgang(1)
  const rest = encoder.flush()
  if (rest.length > 0) delen.push(rest)
  const blob = new Blob(delen, { type: 'audio/mp3' })
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = e => resolve(e.target.result)
    r.onerror = () => reject(r.error || new Error('lezen mislukt'))
    r.readAsDataURL(blob)
  })
}
