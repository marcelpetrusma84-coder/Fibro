// geomongeluid.js (v3, 14 dec 2026, Marcel) - de dierengeluidjes van de geomon.
//
// In gewone woorden: tik je op je geomon, dan maakt hij zijn eigen geluidje (de haan kraait, de kikker kwaakt, de beer
// bromt, de schildpad snuift, Yogi zegt "ommm"). Kom je een wilde geomon tegen, dan klinkt hetzelfde geluid iets lager en
// harder: hij is wild. De geluidjes zijn helemaal met code gemaakt (tests/gen/geomon_dierengeluiden.py, geen opnames,
// vrij te gebruiken, ook commercieel) en staan in assets/geomon/geluid/<naam>.mp3. Ze gaan door de gedeelde
// geluidskaart van de pagina (geluidmaker.js), zodat het op de iPhone na een tik ook werkt.
//   speelDier(soort, { wild })   geluidVan(soort) -> naam van het geluid (een evolutie klinkt als zijn familie)
//   speelEffect(naam, { luid })  v2 (10 dec 2026): 'vliegjes' (heel vies), 'maag' (heel erge honger), 'water' (schoonmaken)
//                                v3 (14 dec 2026): 'snurk' (je geomon is moe en slaapt)
import { audio } from './geluidmaker.js?v=2'

export const GELUID_VERSIE = 1
export const GELUIDEN = ['haan', 'kikker', 'beer', 'schildpad', 'yogi', 'draak', 'stekelwasbeer', 'kusvis']   // 15 dec 2026: + 3
const FAMILIE = { schildvuist: 'schildpad', schildridder: 'schildpad' }
export const geluidVan = soort => (GELUIDEN.includes(soort) ? soort : FAMILIE[soort] || null)
export const geluidAdres = naam => new URL('./assets/geomon/geluid/' + naam + '.mp3?v=' + GELUID_VERSIE, import.meta.url).href

const buffers = new Map()      // naam -> Promise<AudioBuffer | null>
function laad(a, naam) {
  if (!buffers.has(naam)) {
    buffers.set(naam, fetch(geluidAdres(naam)).then(r => (r.ok ? r.arrayBuffer() : null))
      .then(b => (b ? new Promise((ok, nee) => { const p = a.decodeAudioData(b, ok, nee); if (p?.then) p.then(ok, nee) }) : null))
      .catch(() => { buffers.delete(naam); return null }))
  }
  return buffers.get(naam)
}

export const EFFECTEN = ['vliegjes', 'maag', 'water', 'snurk']

export let laatste = null      // voor de tests: { naam, wild }
export async function speelDier(soort, { wild = false } = {}) {
  const naam = geluidVan(soort)
  if (!naam) return false
  laatste = { naam, wild }
  try { globalThis.__geomonGeluid = laatste } catch (e) {}
  const a = audio()
  if (!a) return false
  const buf = await laad(a, naam)
  if (!buf) return false
  try {
    const bron = a.createBufferSource(), luid = a.createGain()
    bron.buffer = buf
    bron.playbackRate.value = wild ? 0.86 : 1 + (Math.random() - 0.5) * 0.08    // wild: lager; tam: elke keer net anders
    luid.gain.value = wild ? 0.9 : 0.6
    bron.connect(luid); luid.connect(a.destination); bron.start()
    return true
  } catch (e) { return false }
}

export async function speelEffect(naam, { luid = 0.6 } = {}) {
  if (!EFFECTEN.includes(naam)) return false
  laatste = { naam, wild: false }
  try { globalThis.__geomonGeluid = laatste; (globalThis.__geomonEffecten ||= []).push(naam) } catch (e) {}
  const a = audio()
  if (!a) return false
  const buf = await laad(a, naam)
  if (!buf) return false
  try {
    const bron = a.createBufferSource(), g = a.createGain()
    bron.buffer = buf; g.gain.value = luid
    bron.connect(g); g.connect(a.destination); bron.start()
    return true
  } catch (e) { return false }
}
