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
  const beschikbaar = Boolean(synthese && typeof Uiting === 'function')
  function stop() {
    if (!actief) return
    const vorige = actief
    actief = null
    vorige.klaar()
    try { synthese.cancel() } catch {}
  }
  async function spreek(wie, punten) {
    const keuze = instelling()
    if (!beschikbaar || !keuze.aan || !magSpreken() ||
      (keuze.wie !== 'beide' && keuze.wie !== wie) || !Number.isInteger(punten)) return
    stop()
    return new Promise(resolve => {
      let timer
      const klaar = () => { clearTimeout(timer); resolve() }
      try {
        const engels = keuze.taal === 'en'
        const onderwerp = wie === 'ik' ? (engels ? 'You' : 'Jij') : (engels ? 'Dealer' : 'Bank')
        const uiting = new Uiting(onderwerp + ', ' + punten)
        uiting.lang = engels ? 'en-GB' : 'nl-NL'
        const stemmen = synthese.getVoices()
        const stem = stemmen.find(s => s.lang === uiting.lang) ||
          stemmen.find(s => s.lang?.toLowerCase().startsWith(keuze.taal + '-'))
        if (stem) uiting.voice = stem
        uiting.rate = 1.05
        uiting.volume = .85
        const beurt = { klaar }
        actief = beurt
        // De tekst volgt de echte spraakstart. Een ontbrekende stem blokkeert het spel nooit.
        timer = setTimeout(klaar, 600)
        uiting.onstart = () => {
          if (actief !== beurt) return
          clearTimeout(timer)
          timer = setTimeout(klaar, 160)
        }
        uiting.onend = uiting.onerror = () => {
          if (actief === beurt) actief = null
          klaar()
        }
        synthese.speak(uiting)
      } catch { actief = null; klaar() }
    })
  }
  return { beschikbaar, spreek, stop }
}
