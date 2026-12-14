// voorlezer.js (v1, 14 dec 2026, Marcel) - een personage laten praten met de stemmen van het toestel zelf
// (gratis, zonder internet en zonder server). Eerst voor Dr. Geo (Geomon): hij leest zijn tips voor.
//
//   const v = maakVoorlezer({ taal: 'nl-NL', karakter: KARAKTERS.drgeo })
//   v.beschikbaar                      kan dit toestel praten?
//   await v.spreek('Hallo!')           één zin; klaar als hij uitgesproken is (of na een veiligheidstijd)
//   await v.leesLijst([...], { opRegel: i => ... })   zinnen na elkaar; opRegel(i) vlak voor elke zin, opRegel(-1) aan het eind
//   v.stop()                           meteen stil (ook een lijst stopt dan)
//
// Het karakter zegt wat voor stem past: man of vrouw, de toonhoogte en het tempo. kiesStem zoekt bij de taal een stem die
// daarbij past (op naam: de bekende mannen- en vrouwenstemmen van iPhone, Android en Windows). Vindt hij geen mannenstem
// voor een man, dan gaat de toon wat verder omlaag, zodat het toch een beetje klopt.
// Nieuw personage? Zet een regel in KARAKTERS.

export const KARAKTERS = {
  // Dr. Geo: een vriendelijke, wat oudere onderzoeker. Rustig en een beetje laag.
  drgeo: { man: true, toon: 0.9, tempo: 0.93 },
}

const MANNEN = /\b(xander|frank|guido|daan|willem|bram|maarten|arthur|daniel|george|ryan|oliver|thomas|james|alex|fred|male|man)\b|nl-nl-x-(bmh|dma)|en-gb-x-(rjs|gbd)/i
const VROUWEN = /\b(claire|ellen|fleur|lotte|colette|serena|kate|martha|susan|hazel|libby|sonia|zira|karen|samantha|moira|tessa|female|vrouw|woman)\b|nl-nl-x-(lfc|tfb|yfr)|en-gb-x-(gba|gbb|gbc|gbg)/i

export function kiesStem(stemmen = [], taal = 'nl-NL', { man = null } = {}) {
  const taalDeel = taal.slice(0, 2).toLowerCase()
  const zelfde = stemmen.filter(s => (s.lang || '').replace('_', '-').toLowerCase() === taal.toLowerCase())
  const familie = stemmen.filter(s => (s.lang || '').toLowerCase().startsWith(taalDeel))
  for (const groep of [zelfde, familie]) {
    if (!groep.length) continue
    if (man === true) {
      const m = groep.find(s => MANNEN.test(s.name || '') && !VROUWEN.test(s.name || ''))
      if (m) return { stem: m, past: true }
      const geenVrouw = groep.find(s => !VROUWEN.test(s.name || ''))
      return { stem: geenVrouw || groep[0], past: false }
    }
    if (man === false) {
      const v = groep.find(s => VROUWEN.test(s.name || ''))
      if (v) return { stem: v, past: true }
      return { stem: groep[0], past: false }
    }
    return { stem: groep.find(s => s.localService) || groep[0], past: true }
  }
  return { stem: null, past: false }
}

// Hoe lang mag een zin ongeveer duren? (een kapotte toestelstem mag niets laten hangen)
export const maxDuur = (tekst, tempo = 1) => 2500 + String(tekst).length * 110 / Math.max(0.5, tempo)

export function maakVoorlezer({ taal = 'nl-NL', karakter = {}, synthese = globalThis.speechSynthesis,
  Uiting = globalThis.SpeechSynthesisUtterance, klok = globalThis } = {}) {
  const beschikbaar = Boolean(synthese && typeof Uiting === 'function')
  let beurt = 0, lijst = 0, actief = null
  // de stemmen komen op sommige toestellen pas later binnen
  try { synthese?.getVoices?.(); synthese?.addEventListener?.('voiceschanged', () => {}) } catch (e) {}

  function stop() {
    beurt++
    const a = actief; actief = null
    a?.()
    try { synthese?.cancel?.() } catch (e) {}
  }

  function spreek(tekst) {
    tekst = String(tekst || '').trim()
    if (!beschikbaar || !tekst) return Promise.resolve(false)
    try { synthese.cancel() } catch (e) {}
    const mijn = ++beurt
    return new Promise(resolve => {
      let klaarGemeld = false, wacht = null
      const klaar = gelukt => {
        if (klaarGemeld) return
        klaarGemeld = true; klok.clearTimeout?.(wacht)
        if (actief === afbreken) actief = null
        resolve(gelukt)
      }
      const afbreken = () => klaar(false)
      actief = afbreken
      try {
        const u = new Uiting(tekst)
        u.lang = taal
        const { stem, past } = kiesStem(synthese.getVoices?.() || [], taal, { man: karakter.man ?? null })
        if (stem) u.voice = stem
        const toon = karakter.toon ?? 1
        // geen passende mannenstem gevonden? dan wat lager, zodat het toch een beetje klopt
        u.pitch = Math.max(0.1, Math.min(2, karakter.man === true && !past ? toon * 0.8 : toon))
        u.rate = karakter.tempo ?? 1
        u.volume = karakter.volume ?? 1
        u.onend = () => klaar(mijn === beurt)
        u.onerror = () => klaar(false)
        wacht = klok.setTimeout(() => klaar(false), maxDuur(tekst, u.rate))
        synthese.speak(u)
      } catch (e) { klaar(false) }
    })
  }

  // Een lijst: zin na zin. stop() (of een nieuwe lijst) breekt hem af.
  async function leesLijst(teksten, { opRegel = () => {} } = {}) {
    const mijn = ++lijst
    for (let i = 0; i < teksten.length && mijn === lijst; i++) {
      opRegel(i)
      await spreek(teksten[i])
    }
    if (mijn === lijst) opRegel(-1)
  }
  function stopAlles() { lijst++; stop() }

  return { beschikbaar, spreek, leesLijst, stop: stopAlles, get bezig() { return Boolean(actief) } }
}
