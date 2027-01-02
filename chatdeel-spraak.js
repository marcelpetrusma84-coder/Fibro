// chatdeel-spraak.js (2 jan 2027, Marcel: chat.html opknippen): spraakberichtjes in de chat (opnemen en afspelen zelf zit in
// spraak.js). Alleen verhuisd uit chat.html, niets veranderd aan hoe het werkt.
//
//   const { toonSpraakInChat } = maakSpraak(chat)   zet ook de microfoonknop (#spraakBtn) klaar
//     toonSpraakInChat(url, isMijn, wanneer, extra)  een spraakberichtje in het gesprek zetten
//
// `chat` komt uit chat.html (zie chatdeel-fotos.js); chat.kiesFotoSoort is het keuzescherm uit chatdeel-fotos.js.
import { isVriendOnline, stuurFotoP2P } from './p2pfoto.js?v=149'
import { bewaarChatFoto, markeerBekeken } from './chatfotos.js?v=2'
import { kanOpnemen, neemOp, maakSpeler, tijdTekst, MAX_BYTES as SPRAAK_MAX } from './spraak.js?v=2'
import { werkVinkjesBij } from './chatstatus.js?v=1'

const T = window.T, esc = window.esc   // taal.js en het begin van chat.html, die zijn er altijd al

export function maakSpraak(chat) {
  // Een rij in de chat met het afspeelbalkje. extra: { eenmalig, bekeken, id, duur }
  function toonSpraakInChat(url, isMijn, wanneer, extra = {}) {
    const container = document.getElementById('messages')
    const bewaard = Number.isFinite(wanneer)
    const moment = bewaard ? new Date(wanneer) : new Date()
    const tijd = moment.toLocaleTimeString(T.locale, { hour: '2-digit', minute: '2-digit' })
    const avatar = isMijn ? (chat.huidigProfiel?.avatar_url || '👤') : chat.geselecteerdeVriend.avatar
    const row = document.createElement('div')
    row.className = 'msg-row spraak-rij' + (isMijn ? ' out' : '')
    row.dataset.ts = moment.toISOString()
    if (isMijn) row.dataset.ct = moment.toISOString()
    row.innerHTML = `<div class="msg-av-sm">${esc(avatar)}</div><div class="bubble ${isMijn ? 'out' : 'in'}"><div class="spraak-plek"></div><span class="bubble-time"></span></div>`
    const plek = row.querySelector('.spraak-plek')
    const tijdEl = row.querySelector('.bubble-time')
    tijdEl.textContent = (extra.eenmalig && isMijn ? T('\u{1F442} 1 keer') + ' · ' : '') + tijd
    if (isMijn) tijdEl.appendChild(chat.maakVink())
    const beluisterd = () => {
      plek.replaceChildren()
      const t = document.createElement('div')
      t.className = 'spraak-beluisterd'
      t.style.cssText = 'font-size:14px;opacity:0.7;padding:6px 2px'
      t.textContent = T('\u{1F442} Spraakbericht beluisterd')
      plek.appendChild(t)
    }
    if (!url || (extra.eenmalig && extra.bekeken && !isMijn)) beluisterd()
    else if (extra.eenmalig && !isMijn) {
      plek.appendChild(maakSpeler(url, extra.duur, { eenmalig: true, van: chat.geselecteerdeVriend?.naam || '', hoes: avatar, opBegin: () => { if (extra.id) markeerBekeken(extra.id) }, opKlaar: () => { // 31 dec 2026: telt al bij het begin
        setTimeout(() => { try { URL.revokeObjectURL(url) } catch (e) {} ; beluisterd() }, 400)
      } }))
    } else plek.appendChild(maakSpeler(url, extra.duur, { mijn: isMijn, van: chat.geselecteerdeVriend?.naam || '', hoes: avatar }))
    if (bewaard) {
      const na = [...container.children].find(el => el.dataset && el.dataset.ts && Date.parse(el.dataset.ts) > wanneer)
      container.insertBefore(row, na || null)
    } else {
      container.appendChild(row)
      chat.scrollNaarOnder(true)
    }
    if (isMijn) werkVinkjesBij(row, chat.gelezenTot)
  }

  // De 🎤-knop: ingedrukt houden = opnemen, loslaten = versturen, naar links schuiven = annuleren
  ;(function spraakKnop() {
    const knop = document.getElementById('spraakBtn')
    const balk = document.getElementById('spraakBalk')
    if (!knop) return
    if (!kanOpnemen()) { knop.hidden = true; return }
    let opname = null, startX = 0, bezig = false, losgelaten = false, weg = false
    const toonBalk = (aan) => {
      balk.hidden = !aan
      document.querySelector('.input-area')?.style.setProperty('display', aan ? 'none' : '')
      knop.classList.toggle('neemt-op', aan)
      balk.classList.remove('weg')
      document.getElementById('spraakHint').textContent = T('← schuif om te annuleren')
      document.getElementById('spraakTijd').textContent = '0:00'
    }
    const kort = (tekst) => {
      const st = document.getElementById('fotoStatus')
      st.textContent = tekst; st.style.display = 'block'
      clearTimeout(kort._t); kort._t = setTimeout(() => { st.style.display = 'none' }, 2500)
    }
    async function begin(x) {
      if (bezig || !chat.geselecteerdeVriend) return
      const vriendId = chat.geselecteerdeVriend.id
      if (!isVriendOnline(vriendId)) { chat.voegSysBericht(T('Vriend is offline — spraakbericht kan niet verstuurd worden')); return }
      bezig = true; losgelaten = false; weg = false; startX = x
      try {
        opname = await neemOp({
          opTik: d => { document.getElementById('spraakTijd').textContent = tijdTekst(d) },
          opVol: () => klaar(),
        })
      } catch (e) {
        bezig = false; opname = null
        console.warn('[spraak] microfoon', e)
        kort(e && e.name === 'NotAllowedError' ? T('🎤 Stekky mag de microfoon niet gebruiken. Zet het aan in de instellingen van je telefoon.') : T('🎤 Opnemen lukt niet op dit toestel.'))
        return
      }
      if (losgelaten) { // de vraag om de microfoon kwam ertussen: nog niet opnemen
        opname.annuleer(); opname = null; bezig = false
        kort(T('🎤 Houd de knop ingedrukt om in te spreken'))
        return
      }
      if (navigator.vibrate) navigator.vibrate(30)
      toonBalk(true)
    }
    async function klaar() {
      losgelaten = true
      if (!opname) return
      const o = opname; opname = null
      toonBalk(false)
      if (weg) { o.annuleer(); bezig = false; return }
      const r = await o.stop()
      bezig = false
      if (!r || r.duur < 0.8 || !r.blob.size) { kort(T('🎤 Houd de knop ingedrukt om in te spreken')); return }
      if (r.blob.size > SPRAAK_MAX) { kort(T('🎤 Dit spraakbericht is te lang.')); return }
      const vriendId = chat.geselecteerdeVriend?.id
      if (!vriendId) return
      const soort = await chat.kiesFotoSoort(1, 'spraak')
      if (!soort || chat.geselecteerdeVriend?.id !== vriendId) return
      const eenmalig = soort === 'eenmalig'
      try {
        await stuurFotoP2P(vriendId, r.blob, Object.assign({ wat: 'spraak', duur: Math.round(r.duur * 10) / 10 }, eenmalig ? { eenmalig: true } : {}))
        bewaarChatFoto(chat.huidigeUser.id, vriendId, r.blob, { mijn: true, eenmalig, soort: 'spraak', duur: r.duur })
        toonSpraakInChat(URL.createObjectURL(r.blob), true, undefined, { eenmalig, duur: r.duur })
      } catch (e) {
        console.error('[spraak] versturen mislukt', e)
        chat.voegSysBericht(T('Spraakbericht versturen mislukt — vriend niet bereikbaar'))
      }
    }
    function schuif(x) {
      if (!opname) return
      const nuWeg = startX - x > 80
      if (nuWeg !== weg) {
        weg = nuWeg
        balk.classList.toggle('weg', weg)
        document.getElementById('spraakHint').textContent = weg ? T('Loslaten = weggooien') : T('← schuif om te annuleren')
      }
    }
    knop.addEventListener('pointerdown', e => { e.preventDefault(); try { knop.setPointerCapture(e.pointerId) } catch (er) {} ; begin(e.clientX) })
    knop.addEventListener('pointermove', e => schuif(e.clientX))
    knop.addEventListener('pointerup', () => klaar())
    knop.addEventListener('pointercancel', () => { weg = true; klaar() })
    knop.addEventListener('contextmenu', e => e.preventDefault())
    // Toetsenbord: spatie of Enter ingedrukt houden
    knop.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(0) } })
    knop.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); klaar() } })
  })()

  return { toonSpraakInChat }
}
