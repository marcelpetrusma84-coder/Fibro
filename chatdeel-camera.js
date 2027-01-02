// chatdeel-camera.js (2 jan 2027, Marcel: chat.html opknippen): camera en microfoon tijdens een spel met een vriend (het bellen
// zelf zit in bellen.js). Alleen verhuisd uit chat.html, niets veranderd aan hoe het werkt. Niet te verwarren met
// spelcamera.js: daarmee meldt een spel dat er een rustig level is.
//
//   const { ... } = maakCamera(chat)
//     startSpelBel(doorGebruiker), stopSpelBel()   het spraakgesprek bij een spel beginnen en stoppen
//     syncSpelMedia(status)      de knoppen en webcamrondjes gelijk zetten met wat er echt aan staat
//     isVideoSpel()              kan dit spel (nu) met webcam?
//     zetSpelVideoStatus({ eigen, ander, gezien }), resetSpelVideo(), activeerAangevraagdeSpelCamera()
//     bouwSpelCamKnop(), toonSpelCamTip(tekst)     de webcamknop bovenin, en een korte tip in beeld
//   Zet ook window.FibroChessVideo (webcam aan/uit), window.toggleSpelMic en window.hervatSpelGeluid klaar, en luistert naar
//   'fibro-spel-camera' (rustig level), 'fibro-spel-geslagen' en 'fibro-dam-geslagen' (rode rand).
//
// `chat` komt uit chat.html (zie chatdeel-fotos.js): de stand van nu, ook die van het spel (chat.spelActief, chat.spelKanaal,
// ...). Die mag je hier ook veranderen: chat.spelBelActief = true geldt meteen overal.
import { belOp, hangOp, zetMic, schakelVideo, isVideoActiefLokaal, getMediaStatus, hervatGeluid, activeerMicrofoon, bouwFilterKnop, zetGesprekInfo } from './bellen.js?v=166'
import { schaakT } from './schaak-taal.js?v=15'

const T = window.T   // taal.js, die is er altijd al

export function maakCamera(chat) {
  const { BEURTSPELLEN, RUSTIGE_CAMERA, SPEL_INFO, spelT } = chat   // vaste lijsten en een functie, die veranderen niet
  let spelGeluidControle = null // v224: na 20 s kijken of er geluid is (zie startSpelBel)
  let spelVideoAanvragen = false, spelVideoBezig = false

  // Camera labels follow actual tracks, including changes made during call setup.
  // A signaling message is an intention, not proof that a picture has arrived.
  function syncSpelMedia(status = getMediaStatus()) {
    const actief = Boolean(chat.spelActief)
    const audioKnop = document.getElementById('spelAudioStartBtn')
    if (audioKnop) {
      audioKnop.hidden = !actief || !status.audioBlocked
      audioKnop.textContent = ['schaken','schakendrie'].includes(chat.spelActief) ? schaakT('🔊 Spraakgeluid inschakelen') : '🔊 Enable voice sound'
    }
    if (chat.fibroChessTest?.active) {
      const micKnop = document.getElementById('spelMuteBtn')
      if (micKnop) micKnop.style.display = 'none'
      if (audioKnop) audioKnop.hidden = true
      return
    }
    const micKnop = document.getElementById('spelMuteBtn')
    if (micKnop && actief) {
      micKnop.textContent = status.localAudio ? '🎤' : '🔇'
      micKnop.title = status.localAudioAvailable ? (status.localAudio ? spelT('Microfoon dempen') : spelT('Microfoon aanzetten')) : spelT('Microfoon inschakelen')
      micKnop.setAttribute('aria-label', micKnop.title)
      micKnop.setAttribute('aria-pressed', String(Boolean(status.localAudio)))
    }
    if (!isVideoSpel()) return
    if (!status.localVideo || !status.connected) chat.spelMijnVideoGezien = false
    zetSpelVideoStatus({ eigen:status.localVideo, ander:status.remoteVideo })
  }

  window.hervatSpelGeluid = async function () {
    await hervatGeluid()
    syncSpelMedia()
  }

  // Retry playback on a real gesture; browsers may block the automatic call audio.
  document.getElementById('spelOverlay').addEventListener('pointerdown', () => {
    if (getMediaStatus().audioBlocked) hervatGeluid()
  }, { passive:true })
  document.getElementById('spelOverlay').addEventListener('keydown', event => {
    if (['Enter', ' '].includes(event.key) && getMediaStatus().audioBlocked) hervatGeluid()
  })
  for (const id of ['lokaalMedia', 'remoteMedia']) {
    const video = document.getElementById(id)
    for (const type of ['loadeddata', 'playing', 'emptied']) video?.addEventListener(type, () => syncSpelMedia())
  }

  // Spellen met webcambeelden: schaken (vakken) en dammen (rondjes bovenin)
  // v3 nov: webcamrondjes bovenin. 'groot' bij de beurtspellen, 'klein' bij de snelle spellen tegen elkaar.
  // Alle beurtspellen (behalve schaken, dat heeft eigen vakken) krijgen grote rondjes; een paar snelle spellen kleine.
  const CAMERA_RONDJES = {
    ...Object.fromEntries(BEURTSPELLEN.map(spel => [spel, 'groot'])), // v265: schaken ook (op verzoek van Marcel, zoals dammen)
    pong:'klein', breakout:'klein',
    ...Object.fromEntries(RUSTIGE_CAMERA.map(spel => [spel, 'klein'])),
  }
  function isVideoSpel() {
    if (typeof RUSTIGE_CAMERA === 'object' && RUSTIGE_CAMERA.includes(chat.spelActief) && !chat.spelCameraMag) return false   // 18 dec 2026: alleen in een rustig level
    return chat.spelActief === 'schaken' || (typeof CAMERA_RONDJES === 'object' && Boolean(CAMERA_RONDJES[chat.spelActief]))
  }

  // Wie praat, krijgt bij dammen een gouden rand om zijn webcamrondje. We luisteren alleen naar het volume
  // (een AnalyserNode, niet aangesloten op de luidspreker, dus niets dubbel te horen). Microfoon op stil = geen rand.
  const spreekMeter = (() => {
    let ac = null, timer = null
    const bronnen = new Map()
    const VAKKEN = { spelVideoEigen: 'lokaalMedia', spelVideoAnder: 'remoteAudio' }
    function wek() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext
        if (!ac && AC) ac = new AC()
        if (ac && ac.state === 'suspended') ac.resume().catch(() => {})
      } catch (e) {}
    }
    function koppel(vakId, stream) {
      const track = stream?.getAudioTracks?.().find(t => t.readyState === 'live') || null
      const oud = bronnen.get(vakId)
      if (oud && oud.track === track) return
      if (oud) { try { oud.bron.disconnect() } catch (e) {} bronnen.delete(vakId) }
      if (!track || !ac) return
      try {
        const bron = ac.createMediaStreamSource(new MediaStream([track]))
        const analyser = ac.createAnalyser()
        analyser.fftSize = 512
        bron.connect(analyser)
        bronnen.set(vakId, { track, bron, analyser, data: new Uint8Array(analyser.fftSize), tot: 0 })
      } catch (e) {}
    }
    function stap() {
      if (!CAMERA_RONDJES[chat.spelActief]) { volg(false); return }
      wek()
      const nu = performance.now()
      for (const [vakId, mediaId] of Object.entries(VAKKEN)) {
        koppel(vakId, document.getElementById(mediaId)?.srcObject)
        const b = bronnen.get(vakId)
        let praat = false
        if (b && b.track.enabled && b.track.readyState === 'live') {
          b.analyser.getByteTimeDomainData(b.data)
          let som = 0
          for (let i = 0; i < b.data.length; i++) { const x = (b.data[i] - 128) / 128; som += x * x }
          if (Math.sqrt(som / b.data.length) > 0.035) b.tot = nu + 350   // even blijven staan tussen woorden
          praat = nu < b.tot
        }
        document.getElementById(vakId)?.classList.toggle('praat', praat)
      }
    }
    function volg(aan) {
      if (aan) { wek(); if (!timer) timer = setInterval(stap, 100); return }
      clearInterval(timer); timer = null
      for (const b of bronnen.values()) { try { b.bron.disconnect() } catch (e) {} }
      bronnen.clear()
      for (const vakId of Object.keys(VAKKEN)) document.getElementById(vakId)?.classList.remove('praat')
    }
    return { volg, wek }
  })()
  window.fibroSpreekMeter = spreekMeter
  // Word je geslagen (of verlies je iets), dan kleurt je rondje anderhalve seconde rood (wie: 'ik' of 'ander').
  // Dammen stuurt 'fibro-dam-geslagen'; nieuwe beurtspellen sturen 'fibro-spel-geslagen' via beurtspel-hulp.js.
  let damGeslagenTimers = {}
  function kleurRondjeRood(event) {
    if (!CAMERA_RONDJES[chat.spelActief]) return
    const vakId = event.detail?.wie === 'ik' ? 'spelVideoEigen' : 'spelVideoAnder'
    const vak = document.getElementById(vakId)
    if (!vak) return
    vak.classList.remove('geslagen'); void vak.offsetWidth; vak.classList.add('geslagen')
    clearTimeout(damGeslagenTimers[vakId])
    damGeslagenTimers[vakId] = setTimeout(() => vak.classList.remove('geslagen'), 1500)
  }
  window.addEventListener('fibro-dam-geslagen', kleurRondjeRood)
  window.addEventListener('fibro-spel-geslagen', kleurRondjeRood)

  document.getElementById('spelOverlay').addEventListener('pointerdown', () => { if (CAMERA_RONDJES[chat.spelActief]) spreekMeter.wek() }, { passive:true })

  // Een webcamknop bovenin (naast de microfoon) voor de spellen met rondjes die zelf geen webcamknop hebben.
  // Dammen heeft zijn eigen knop onder het bord.
  function bouwSpelCamKnop() {
    document.getElementById('spelCamKnop')?.remove()
    if (!CAMERA_RONDJES[chat.spelActief] || chat.spelActief === 'dammen' || chat.spelActief === 'schaken') return   // v270: schaken heeft (net als dammen) een eigen webcamknop
    const overlay = document.getElementById('spelOverlay')
    if (!overlay) return
    const knop = document.createElement('button')
    knop.id = 'spelCamKnop'
    knop.type = 'button'
    knop.className = 'spel-cam-knop'
    knop.textContent = '📹'
    knop.setAttribute('aria-pressed', 'false')
    knop.setAttribute('aria-label', 'Webcam')
    knop.title = 'Webcam'
    let bezig = false
    knop.addEventListener('click', async () => {
      if (bezig) return
      bezig = true; knop.disabled = true
      let antwoord = null
      try { antwoord = await window.FibroChessVideo() } catch (e) {}
      bezig = false; knop.disabled = false
      if (!antwoord || !antwoord.ok) {
        toonSpelCamTip(antwoord && antwoord.reason === 'connecting'
          ? T('De verbinding met je vriend wordt nog opgebouwd. Probeer het zo nog eens.')
          : T('Je camera kon niet worden gestart. Controleer de cameratoestemming en probeer het opnieuw.'))
        return
      }
      knop.setAttribute('aria-pressed', String(Boolean(antwoord.eigen)))
    })
    overlay.appendChild(knop)
  }
  window.addEventListener('fibro-chess-video-state', event => {
    const knop = document.getElementById('spelCamKnop')
    if (knop && !knop.disabled) knop.setAttribute('aria-pressed', String(Boolean(event.detail?.eigen)))
  })
  function toonSpelCamTip(tekst) {
    const overlay = document.getElementById('spelOverlay')
    if (!overlay) return
    document.getElementById('spelCamTip')?.remove()
    const tip = document.createElement('div')
    tip.id = 'spelCamTip'
    tip.setAttribute('role', 'status')
    tip.textContent = tekst
    tip.style.cssText = 'position:absolute;top:56px;left:50%;transform:translateX(-50%);z-index:60;max-width:min(90vw,360px);padding:10px 14px;border-radius:12px;background:rgba(20,10,40,0.95);border:1px solid #ffffff33;color:#fff;font-size:13px;line-height:1.4;text-align:center;box-shadow:0 6px 20px #0008;'
    overlay.appendChild(tip)
    setTimeout(() => tip.remove(), 6000)
  }

  function zetSpelVideoVoortgang(sleutel, bezig = true, waarden = {}) {
    const tekst = spelT(sleutel, waarden)
    window.dispatchEvent(new CustomEvent('fibro-chess-video-progress', { detail: { tekst, sleutel, waarden, bezig } }))
  }

  function zetSpelVideoStatus({ eigen, ander, gezien } = {}) {
    if (typeof eigen === 'boolean') chat.spelEigenVideo = eigen
    if (typeof ander === 'boolean') chat.spelAnderVideo = ander
    if (typeof gezien === 'boolean') {
      const media = getMediaStatus()
      chat.spelMijnVideoGezien = gezien && media.connected && media.localVideo
    }
    const overlay = document.getElementById('spelOverlay')
    const eigenWacht = document.getElementById('spelVideoEigenWachten')
    const anderWacht = document.getElementById('spelVideoAnderWachten')
    const eigenVideo = document.getElementById('lokaalMedia')
    const anderVideo = document.getElementById('remoteMedia')
    const eigenVak = document.getElementById('spelVideoEigen')
    if (!overlay) return
    const toon = isVideoSpel() && (chat.spelEigenVideo || chat.spelAnderVideo)
    // v3 nov: bij dammen staan de webcams als twee rondjes bovenin (dam-video-modus), bij schaken als vakken
    // v265: schaken heeft nu ook de rondjes; de vakken (sch-video-modus) alleen nog bij de schaaktest voor één persoon
    overlay.classList.toggle('sch-video-modus', toon && chat.spelActief === 'schaken' && overlay.classList.contains('fibro-test-mode'))
    const rondjesVanSpel = typeof CAMERA_RONDJES === 'object' ? CAMERA_RONDJES[chat.spelActief] : null
    const rondjes = overlay.classList.contains('sch-video-modus') ? null : rondjesVanSpel
    overlay.classList.toggle('dam-video-modus', toon && rondjes === 'groot')
    overlay.classList.toggle('klein-video-modus', toon && rondjes === 'klein')
    overlay.classList.toggle('cam-vrij', toon && rondjes === 'klein' && RUSTIGE_CAMERA.includes(chat.spelActief))   // 18 dec 2026: verschuifbaar
    window.fibroSpreekMeter?.volg(toon && Boolean(rondjes))
    chat.spelCameraLayout?.sync()
    if (eigenWacht) {
      eigenWacht.hidden = chat.spelEigenVideo
      eigenWacht.textContent = chat.spelEigenVideo ? '' : schaakT('Je camera staat uit')
    }
    if (anderWacht) {
      anderWacht.hidden = chat.spelAnderVideo
      anderWacht.textContent = chat.spelAnderVideo ? '' : (chat.spelAnderCameraGewenst
        ? schaakT('Wachten op het camerabeeld van je vriend…')
        : schaakT('Je vriend kan de camera aanzetten zodra die klaar is.'))
    }
    if (eigenVideo) eigenVideo.style.display = chat.spelEigenVideo ? 'block' : 'none'
    if (anderVideo) anderVideo.style.display = chat.spelAnderVideo ? 'block' : 'none'
    if (eigenVak) eigenVak.classList.toggle('is-seen', chat.spelEigenVideo && chat.spelMijnVideoGezien)
    window.dispatchEvent(new CustomEvent('fibro-chess-video-state', { detail: { eigen:chat.spelEigenVideo, ander:chat.spelAnderVideo } }))
    if (chat.spelEigenVideo) {
      const tekst = chat.spelMijnVideoGezien
        ? 'Je vriend kan je zien.'
        : (chat.spelAnderVideo ? 'Je camera staat aan.' : 'Je camera staat aan · je vriend kan aansluiten zodra die klaar is.')
      zetSpelVideoVoortgang(tekst, false)
    }
  }

  // 18 dec 2026 (Marcel): rustig level (spelcamera.js) -> camera mag; weer druk -> rondjes weg en je camera uit
  window.addEventListener('fibro-spel-camera', async event => {
    const mag = Boolean(event.detail?.mag)
    if (!RUSTIGE_CAMERA.includes(chat.spelActief) || mag === chat.spelCameraMag) { chat.spelCameraMag = mag; return }
    chat.spelCameraMag = mag
    if (!mag && isVideoActiefLokaal()) { try { await schakelVideo(false) } catch (e) {} }
    zetSpelVideoStatus({})
    chat.spelMenu?.werkBij()
    if (mag) toonSpelCamTip(T('📹 Rustig level: zet je camera aan via ☰ om elkaar te zien.'))
  })
  // 18 dec 2026 (Marcel): de webcamrondjes inklappen en uitklappen (onthouden op dit toestel)
  Object.assign(window.FIBRO_EN ||= {}, { '📹 Rustig level: zet je camera aan via ☰ om elkaar te zien.': '📹 Calm level: turn on your camera via ☰ to see each other.',
    'Camera inklappen': 'Collapse camera', 'Camera uitklappen': 'Expand camera' })
  ;(() => {
    const overlay = document.getElementById('spelOverlay'), knop = document.getElementById('spelCamInklap')
    if (!overlay || !knop) return
    const zet = dicht => {
      overlay.classList.toggle('cam-ingeklapt', dicht)
      knop.textContent = dicht ? '📹 ▾' : '▴'
      knop.setAttribute('aria-expanded', String(!dicht))
      knop.setAttribute('aria-label', dicht ? T('Camera uitklappen') : T('Camera inklappen'))
    }
    let dicht = false
    try { dicht = localStorage.getItem('fibro_cam_ingeklapt') === '1' } catch (e) {}
    zet(dicht)
    knop.addEventListener('click', e => {
      e.stopPropagation()
      dicht = !overlay.classList.contains('cam-ingeklapt')
      zet(dicht)
      try { localStorage.setItem('fibro_cam_ingeklapt', dicht ? '1' : '0') } catch (er) {}
      window.dispatchEvent(new CustomEvent('fibro-chess-video-state', { detail: { eigen:chat.spelEigenVideo, ander:chat.spelAnderVideo } }))   // het spel schaalt opnieuw
    })
  })()

  // 18 dec 2026 (Marcel): bij platformspellen schuif je de twee webcamrondjes samen met je vinger over het level, zodat ze
  // nooit in de weg zitten. De plek (in delen van het scherm) wordt op dit toestel onthouden.
  ;(() => {
    const overlay = document.getElementById('spelOverlay')
    if (!overlay) return
    const zetPlek = (fx, fy) => {
      const r = overlay.getBoundingClientRect()
      const x = Math.min(r.width - 112, Math.max(72, fx * r.width)), y = Math.min(r.height - 70, Math.max(4, fy * r.height))
      overlay.style.setProperty('--cam-x', x + 'px'); overlay.style.setProperty('--cam-y', y + 'px')
      return [x / Math.max(1, r.width), y / Math.max(1, r.height)]
    }
    let plek = null
    try { const p = JSON.parse(localStorage.getItem('fibro_cam_plek') || 'null'); if (Array.isArray(p) && p.length === 2 && p.every(n => typeof n === 'number' && n >= 0 && n <= 1)) plek = p } catch (e) {}
    const herstel = () => { if (plek && overlay.classList.contains('cam-vrij')) zetPlek(plek[0], plek[1]) }
    new MutationObserver(herstel).observe(overlay, { attributes: true, attributeFilter: ['class'] })
    window.addEventListener('resize', herstel)
    let sleep = null
    for (const id of ['spelVideoAnder', 'spelVideoEigen']) {
      const vak = document.getElementById(id); if (!vak) continue
      vak.addEventListener('pointerdown', e => {
        if (!overlay.classList.contains('cam-vrij') || e.target.closest('button')) return
        e.preventDefault(); e.stopPropagation()
        const r = overlay.getBoundingClientRect(), stijl = getComputedStyle(overlay)
        const x0 = parseFloat(stijl.getPropertyValue('--cam-x')) || r.width / 2, y0 = parseFloat(stijl.getPropertyValue('--cam-y')) || 6
        sleep = { id: e.pointerId, dx: e.clientX - x0, dy: e.clientY - y0 }
        try { vak.setPointerCapture(e.pointerId) } catch (er) {}
        overlay.classList.add('cam-sleept')
      })
      vak.addEventListener('pointermove', e => {
        if (!sleep || e.pointerId !== sleep.id) return
        e.preventDefault(); e.stopPropagation()
        const r = overlay.getBoundingClientRect()
        plek = zetPlek((e.clientX - sleep.dx) / r.width, (e.clientY - sleep.dy) / r.height)
      })
      const los = e => {
        if (!sleep || e.pointerId !== sleep.id) return
        sleep = null; overlay.classList.remove('cam-sleept')
        try { if (plek) localStorage.setItem('fibro_cam_plek', JSON.stringify(plek)) } catch (er) {}
      }
      vak.addEventListener('pointerup', los); vak.addEventListener('pointercancel', los)
    }
  })()

  function resetSpelVideo() {
    chat.spelEigenVideo = false; chat.spelAnderVideo = false; chat.spelMijnVideoGezien = false; spelVideoAanvragen = false; spelVideoBezig = false
    chat.spelAnderCameraGewenst = false
    const audioKnop = document.getElementById('spelAudioStartBtn')
    if (audioKnop) audioKnop.hidden = true
    const overlay = document.getElementById('spelOverlay')
    if (overlay) overlay.classList.remove('sch-video-modus', 'dam-video-modus', 'klein-video-modus'), overlay.classList.remove('cam-vrij')
    window.fibroSpreekMeter?.volg(false)
    const eigenVideo = document.getElementById('lokaalMedia')
    const anderVideo = document.getElementById('remoteMedia')
    const eigenVak = document.getElementById('spelVideoEigen')
    if (eigenVideo) eigenVideo.style.display = 'none'
    if (anderVideo) anderVideo.style.display = 'none'
    if (eigenVak) eigenVak.classList.remove('is-seen')
    chat.spelCameraLayout?.resetCameras()
  }

  async function activeerAangevraagdeSpelCamera() {
    if (!spelVideoAanvragen || spelVideoBezig || !isVideoSpel()) return false
    spelVideoBezig = true
    zetSpelVideoVoortgang('Toestemming voor je camera aanvragen…')
    const ok = await schakelVideo(true)
    try { bouwFilterKnop(document.getElementById('spelVideoEigen')) } catch (e) {}   // v157: camerafilter-knop op je eigen beeld
    spelVideoBezig = false
    if (ok || getMediaStatus().localVideo) {
      spelVideoAanvragen = false
      syncSpelMedia()
      return true
    }
    return false
  }

  // Called only by the chess board's camera icon. A tap may happen before the
  // automatic game call has finished its WebRTC handshake, so remember it and
  // switch the camera on as soon as `onVerbonden` fires.
  window.FibroChessVideo = async function () {
    if (chat.fibroChessTest?.active && chat.fibroChessTest.stage === 'two') {
      const wasAan = chat.fibroChessTest.stream?.getVideoTracks?.().some(track => track.readyState === 'live')
      return chat.setFibroTestCamera(!wasAan)
    }
    if (!isVideoSpel()) return { ok:false, reason:'connecting' }
    if (CAMERA_RONDJES[chat.spelActief]) spreekMeter.wek()   // in de tik zelf, anders mag het geluid op de iPhone niet
    hervatGeluid()
    const wasAan = isVideoActiefLokaal()
    if (wasAan) {
      const ok = await schakelVideo(false)
      syncSpelMedia()
      return { ok, eigen:false }
    }
    spelVideoAanvragen = true
    zetSpelVideoVoortgang('Je camera openen…')
    const lokaalOk = await activeerAangevraagdeSpelCamera()
    if (!lokaalOk) return { ok:false, reason:'camera' }
    // De lokale preview staat nu al aan. De verbinding mag rustig op de
    // achtergrond volgen en bepaalt alleen wanneer de groene rand verschijnt.
    startSpelBel(true).catch(()=>{})
    return { ok:true, eigen:true }
  }

  // Speler 2 belt zelf niet. Zonder dit verzoek gebeurde er bij dammen, vier op een rij enzovoort niets als speler 2
  // op 📹 of 🎤 tikte: geen verbinding, dus geen geluid (foutmelding 3 nov 2026, iPhone, dammen, verbonden=nee).
  function vraagSpelBelAan() {
    const partij = chat.spelKanaal
    const stuur = () => {
      if (chat.spelKanaal !== partij || !chat.spelActief || getMediaStatus().connected) return
      try { Promise.resolve(partij?.send({ type:'broadcast', event:'bel-verzoek', payload:{} })).catch(()=>{}) } catch (e) {}
    }
    stuur()
    setTimeout(stuur, 6000) // nog een keer, voor als het eerste verzoek net te vroeg kwam
  }

  async function startSpelBel(doorGebruiker = false) {
    if (!chat.spelTegenstander?.id || !chat.spelActief) return
    if (doorGebruiker && !chat.benIkSpeler1 && !getMediaStatus().connected) vraagSpelBelAan()
    if (chat.spelBelActief) return
    if (!doorGebruiker && Date.now() < chat.spelBelProbeerNa) return
    const tegenstanderId = chat.spelTegenstander.id
    const partij = chat.spelKanaal
    chat.spelBelActief = true
    // 19 nov 2026: op het vergrendelscherm "Spelgesprek met Bram", met het spel erbij (vergrendelscherm.js)
    try {
      const vriend = chat.geselecteerdeVriend && chat.geselecteerdeVriend.id === tegenstanderId ? chat.geselecteerdeVriend : null
      zetGesprekInfo({ id: tegenstanderId, naam: (vriend && vriend.naam) || chat.spelTegenstander.username || '', hoes: (vriend && vriend.avatar) || '',
        album: (SPEL_INFO[chat.spelActief] && SPEL_INFO[chat.spelActief].naam) || 'Stekky' })
    } catch (e) {}
    // v224: spraak tijdens spellen werkte nog nooit (geen prompt, geen geluid). Staat er na 20 seconden geen goed
    // geluid, dan gaat de stand naar de foutmelder (Moderatie > Fouten): verbonden, eigen microfoon, geluid van de ander.
    clearTimeout(spelGeluidControle)
    spelGeluidControle = setTimeout(() => {
      if (!chat.spelBelActief || chat.spelKanaal !== partij) return
      const st = getMediaStatus()
      if (st.connected && st.localAudio && st.remoteAudio && !st.audioBlocked) return
      // 17 nov 2026: heeft dit toestel geen microfoon (er is er geen, of hij is niet toegestaan), dan is de oorzaak al
      // bekend: de speler kreeg een tip en de microfoonfout zelf ging al naar de foutmelder (bellen.js meldMediaFout).
      // Zo kwam 'Spelgesprek: na 20 s nog geen goed geluid' er dubbel bij (foutmeldingen 7 nov, Android en Windows).
      if (!st.localAudioAvailable) return
      // 19 nov 2026: en heeft de ander geen microfoon aan (niet toegestaan, geen microfoon, of gedempt), dan komt er
      // ook geen geluid; dat is geen fout (foutmeldingen 18 nov: de ander op Android had 'Niet toestaan' gekozen).
      if (st.remoteMic === 'uit') return
      const ja = b => b ? 'ja' : 'nee'
      window.__fibroFoutmelder?.meld('belofte', 'Spelgesprek: na 20 s nog geen goed geluid',
        'chat.html startSpelBel · verbonden=' + ja(st.connected) + ' · eigen mic=' + (st.localAudio ? 'ja' : st.localAudioAvailable ? 'gedempt' : 'nee') +
        ' · mic onderbroken=' + ja(st.localAudioMuted) +
        ' · mic beschikbaar=' + ja(st.localAudioAvailable) + ' · geluid ander=' + ja(st.remoteAudio) + ' · mic ander=' + st.remoteMic +
        ' · afspelen geblokkeerd=' + ja(st.audioBlocked) + ' · speler1=' + ja(chat.benIkSpeler1) + ' · ' + chat.spelActief)
    }, 20000)
    document.getElementById('spelMuteBtn').style.display = 'flex'
    document.getElementById('spelMuteBtn').style.alignItems = 'center'
    document.getElementById('spelMuteBtn').style.justifyContent = 'center'

    // Initiator (speler 1) belt, ontvanger neemt automatisch op
    if (chat.benIkSpeler1) {
      let ok = false
      try { ok = await belOp(tegenstanderId, false, true) } catch (error) { console.warn('[chess] Voice setup:', error) }
      if (chat.spelKanaal !== partij || chat.spelTegenstander?.id !== tegenstanderId) return
      if (!ok) {
        chat.spelBelActief = false
        // Wait for a camera/microphone gesture after a denied permission.
        chat.spelBelProbeerNa = Infinity
      }
    }
    syncSpelMedia()
    // Ontvanger accepteert automatisch als hij een bel uitnodiging krijgt tijdens spel
  }

  function stopSpelBel() {
    clearTimeout(spelGeluidControle)
    chat.spelBelActief = false
    chat.spelBelProbeerNa = 0
    document.getElementById('spelMuteBtn').style.display = 'none'
    resetSpelVideo()
    hangOp().catch(() => {})
  }

  // v256: lukt de microfoon in een spel niet, dan een tip bovenin het spel (7 seconden). Had je 'Niet toestaan'
  // gekozen, dan moet je dat in de browser terugdraaien; anders is nog een keer op 🎤 tikken genoeg.
  // (T in plaats van spelT: dan staat de Engelse tekst in taal-en.js, ook bij schaken)
  async function toonMicrofoonTip() {
    let stand = 'onbekend'
    try { stand = (await navigator.permissions.query({ name: 'microphone' })).state } catch (e) {}
    const tekst = stand === 'denied'
      ? T('Stekky mag je microfoon niet gebruiken. Tik op het slotje naast het adres (of op aA in Safari), zet Microfoon op Toestaan en tik dan nog eens op 🎤.')
      : T('Stekky kon je microfoon niet openen. Tik nog eens op 🎤 en kies Toestaan.')
    const inhoud = document.getElementById('spelOverlay')
    if (!inhoud) return
    document.getElementById('spelMicTip')?.remove()
    const tip = document.createElement('div')
    tip.id = 'spelMicTip'
    tip.setAttribute('role', 'status')
    tip.textContent = tekst
    tip.style.cssText = 'position:absolute;top:56px;left:50%;transform:translateX(-50%);z-index:60;max-width:min(90vw,360px);padding:10px 14px;border-radius:12px;background:rgba(20,10,40,0.95);border:1px solid #ffffff33;color:#fff;font-size:13px;line-height:1.4;text-align:center;box-shadow:0 6px 20px #0008;'
    inhoud.appendChild(tip)
    setTimeout(() => tip.remove(), 7000)
  }

  window.toggleSpelMic = async function() {
    hervatGeluid()
    if (!getMediaStatus().localAudioAvailable) {
      const knop = document.getElementById('spelMuteBtn')
      const partij = chat.spelKanaal
      knop.disabled = true
      try {
        const ok = await activeerMicrofoon()
        if (chat.spelKanaal !== partij || !chat.spelActief) return
        if (ok) startSpelBel(true).catch(()=>{})
        if (!ok) zetSpelVideoVoortgang('De microfoon staat uit. Je kunt verder spelen.', false)
        if (!ok) toonMicrofoonTip() // v256: zeggen hoe je de microfoon toestaat (foutmelding 3 nov 2026)
      } finally { knop.disabled = false; syncSpelMedia() }
      return
    }
    // v3 nov (foutmelding iPhone, schaken: 'eigen mic' stond uit terwijl hij er was). De knop zet de microfoon nu in
    // de stand die erop staat: bij 🔇 aan, bij 🎤 uit. Omdraaien kon hem uitzetten als hij net tijdens de tik aanging.
    const knop = document.getElementById('spelMuteBtn')
    const aan = zetMic(knop.getAttribute('aria-pressed') !== 'true')
    if (!aan) zetSpelVideoVoortgang('Je microfoon staat uit. Tik op 🔇 om hem weer aan te zetten.', false)
    knop.textContent = aan ? '🎤' : '🔇'
    syncSpelMedia()
    // ook bij speler 2: is er nog geen verbinding, dan alsnog vragen of je vriend belt
    if (aan) startSpelBel(true).catch(()=>{})
  }

  return { startSpelBel, stopSpelBel, syncSpelMedia, isVideoSpel, zetSpelVideoStatus, resetSpelVideo, activeerAangevraagdeSpelCamera,
    bouwSpelCamKnop, toonSpelCamTip }
}
