// Scores uitspreken met de stemmen van het toestel, kort vóór de zichtbare telling.
export const STEM_SLEUTEL = 'stekky-blackjack-scorestem'

export function leesScorestem(storage) {
  try {
    storage ||= globalThis.localStorage
    const waarde = JSON.parse(storage.getItem(STEM_SLEUTEL) || '{}')
    return { aan: waarde?.aan === true, taal: waarde?.taal === 'en' ? 'en' : 'nl',
      wie: ['ik', 'bank', 'beide'].includes(waarde?.wie) ? waarde.wie : 'beide' }
  } catch { return { aan: false, taal: 'nl', wie: 'beide' } }
}

export function maakScorestem({ instelling, magSpreken = () => true,
  synthese = globalThis.speechSynthesis, Uiting = globalThis.SpeechSynthesisUtterance } = {}) {
  let actief = null
  const genoemd = new Set()
  const beschikbaar = Boolean(synthese && typeof Uiting === 'function')
  function stop() {
    if (!actief) return
    const vorige = actief
    actief = null
    vorige.klaar()
    try { synthese.cancel() } catch {}
  }
  function nieuweRonde() { stop(); genoemd.clear() }
  async function spreek(wie, punten, { toonScore = () => {} } = {}) {
    const keuze = instelling()
    if (!beschikbaar || !keuze.aan || !magSpreken() ||
      (keuze.wie !== 'beide' && keuze.wie !== wie) || !Number.isInteger(punten)) { toonScore(); return }
    stop()
    return new Promise(resolve => {
      let startTimer, scoreTimer, eindTimer, getoond = false
      const toon = () => { if (!getoond) { getoond = true; toonScore() } }
      const klaar = () => {
        clearTimeout(startTimer); clearTimeout(scoreTimer); clearTimeout(eindTimer)
        if (actief === beurt) actief = null
        toon(); resolve()
      }
      const beurt = { klaar }
      try {
        const engels = keuze.taal === 'en'
        const onderwerp = wie === 'ik' ? (engels ? 'You' : 'Jij') : (engels ? 'Dealer' : 'Bank')
        const tekst = punten > 21 ? (engels ? 'Too bad, bust' : 'Jammer, te veel') :
          punten === 21 ? 'Super, 21' :
          (genoemd.has(wie) ? '' : onderwerp + ', ') + punten
        const uiting = new Uiting(tekst)
        uiting.lang = engels ? 'en-GB' : 'nl-NL'
        const stemmen = synthese.getVoices()
        const stem = stemmen.find(s => s.lang === uiting.lang) ||
          stemmen.find(s => s.lang?.toLowerCase().startsWith(keuze.taal + '-'))
        if (stem) uiting.voice = stem
        uiting.rate = 1.05
        uiting.volume = .85
        actief = beurt
        // De score verschijnt kort na de spraakstart. De volgende kaart wacht
        // afzonderlijk op onend; een kapotte toestelstem kan het spel niet vasthouden.
        startTimer = setTimeout(() => { if (actief === beurt) stop() }, 600)
        uiting.onstart = () => {
          if (actief !== beurt) return
          genoemd.add(wie)
          clearTimeout(startTimer)
          scoreTimer = setTimeout(toon, 160)
          eindTimer = setTimeout(() => { if (actief === beurt) stop() }, 8000)
        }
        uiting.onend = uiting.onerror = () => {
          klaar()
        }
        synthese.speak(uiting)
      } catch { klaar() }
    })
  }
  return { beschikbaar, spreek, stop, nieuweRonde }
}
