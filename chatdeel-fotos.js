// chatdeel-fotos.js (2 jan 2027, Marcel: chat.html opknippen): foto's in de chat. Alleen verhuisd uit chat.html, niets
// veranderd aan hoe het werkt.
//
//   const { startFotos, toonFotoInChat, toonBewaardeFotos, kiesFotoSoort } = maakFotos(chat)
//     startFotos()            foto's (en spraakberichtjes) van vrienden gaan ontvangen (p2pfoto.js); een keer, na het inloggen
//     toonFotoInChat(...)     een foto in het gesprek zetten (foto's van dezelfde keer samen in een rijtje)
//     toonBewaardeFotos(id)   de foto's en spraakberichtjes die op dit toestel bewaard zijn (chatfotos.js) tussen de berichten
//     kiesFotoSoort(n, wat)   het keuzescherm: bewaren of een keer laten zien ('bewaren', 'eenmalig' of null)
//   Zet ook window.openFotoPicker en window.fotoGekozen klaar (de fotoknop) en window.FibroFotoBalk (Opslaan, fotoviewer.js).
//
// `chat` komt uit chat.html: de stand van nu (chat.geselecteerdeVriend, chat.huidigeUser, ...) en een paar functies.
// Lees de stand altijd via chat.<naam> en bewaar hem niet: je kunt intussen een andere chat openen.
import { initP2pFoto, stuurFotoP2P, isVriendOnline } from './p2pfoto.js?v=149'
import { bewaarChatFoto, haalChatFotos, markeerBekeken } from './chatfotos.js?v=2'
import { MAX_BYTES as SPRAAK_MAX, GELDIG_TYPE as SPRAAK_TYPE } from './spraak.js?v=2'
import { werkVinkjesBij } from './chatstatus.js?v=1'

const T = window.T, esc = window.esc   // taal.js en het begin van chat.html, die zijn er altijd al

export function maakFotos(chat) {
  window.openFotoPicker = function() {
    if (!chat.geselecteerdeVriend) return
    document.getElementById('fotoFileInput').click()
  }

  // v259: meerdere foto's tegelijk (hoogstens 10). Ze gaan een voor een naar je vriend en staan samen in een rijtje;
  // tikken = groot, en vegen gaat langs alle foto's van het gesprek (fotoviewer.js v8, groep 'chat').
  const MAX_FOTOS = 10
  window.fotoGekozen = async function(input) {
    const bestanden = Array.from(input.files || []).filter(f => /^image\//.test(f.type)).slice(0, MAX_FOTOS)
    const teVeel = (input.files || []).length > MAX_FOTOS
    input.value = ''
    if (!bestanden.length || !chat.geselecteerdeVriend) return
    const vriendId = chat.geselecteerdeVriend.id
    if (!isVriendOnline(vriendId)) { chat.voegSysBericht(T('Vriend is offline — foto kan niet verstuurd worden')); return }
    // v262: bewaren in de chat, of een keer laten zien
    const soort = await kiesFotoSoort(bestanden.length)
    if (!soort || chat.geselecteerdeVriend?.id !== vriendId) return
    const eenmalig = soort === 'eenmalig'
    if (teVeel) chat.voegSysBericht(T('Je kunt {n} foto\'s tegelijk sturen. De eerste {n} gaan nu.', { n: MAX_FOTOS }))
    const reeks = eenmalig ? null : Math.random().toString(36).slice(2, 10)
    let mislukt = 0
    for (const file of bestanden) {
      if (chat.geselecteerdeVriend?.id !== vriendId) break // intussen een andere chat geopend
      try {
        const blob = await comprimeerFoto(file)
        await stuurFotoP2P(vriendId, blob, Object.assign({ bestandsnaam: file.name, aantal: bestanden.length }, reeks ? { reeks } : {}, eenmalig ? { eenmalig: true } : {}))
        bewaarChatFoto(chat.huidigeUser.id, vriendId, blob, { mijn: true, reeks, eenmalig }) // v262
        toonFotoInChat(URL.createObjectURL(blob), true, reeks, undefined, { eenmalig })
      } catch(e) {
        console.error('P2P foto mislukt:', e)
        mislukt++
      }
    }
    if (mislukt) chat.voegSysBericht(mislukt === bestanden.length ? T('Foto versturen mislukt — vriend niet bereikbaar') : T('{n} foto\'s zijn niet aangekomen', { n: mislukt }))
  }

  // v262: na het kiezen van de foto's: 💾 Bewaren of 👁️ Een keer laten zien. Geeft 'bewaren', 'eenmalig' of null.
  function kiesFotoSoort(aantal, wat = 'foto') {
    const spraak = wat === 'spraak' // v264: hetzelfde scherm voor een spraakberichtje
    return new Promise(klaar => {
      document.getElementById('fotoSoortScherm')?.remove()
      const achter = document.createElement('div')
      achter.id = 'fotoSoortScherm'
      achter.style.cssText = 'position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,0.6);display:flex;align-items:flex-end;justify-content:center'
      const kaart = document.createElement('div')
      kaart.setAttribute('role', 'dialog'); kaart.setAttribute('aria-modal', 'true'); kaart.setAttribute('aria-labelledby', 'fotoSoortTitel')
      kaart.style.cssText = 'width:100%;max-width:480px;background:#1a0a2e;border:0.5px solid var(--border);border-radius:20px 20px 0 0;padding:20px 16px calc(20px + env(safe-area-inset-bottom));color:var(--text);display:flex;flex-direction:column;gap:10px'
      const titel = document.createElement('h2')
      titel.id = 'fotoSoortTitel'
      titel.textContent = spraak ? T('Spraakbericht versturen') : aantal > 1 ? T('{n} foto\'s versturen', { n: aantal }) : T('Foto versturen')
      titel.style.cssText = 'font-size:18px;margin:0 0 4px;color:var(--accent)'
      kaart.appendChild(titel)
      let gekozen = false
      const dicht = (keuze) => { if (gekozen) return; gekozen = true; achter.remove(); document.removeEventListener('keydown', esc, true); klaar(keuze) }
      const esc = (e) => { if (e.key === 'Escape') dicht(null) }
      document.addEventListener('keydown', esc, true)
      const knop = (soort, kop, uitleg) => {
        const b = document.createElement('button')
        b.className = 'foto-soort'; b.dataset.soort = soort
        b.style.cssText = 'text-align:left;min-height:56px;padding:12px 14px;border-radius:14px;border:0.5px solid var(--border);background:rgba(255,255,255,0.06);color:var(--text);font-family:inherit;cursor:pointer'
        const k = document.createElement('div'); k.textContent = kop; k.style.cssText = 'font-size:16px;font-weight:700'
        const u = document.createElement('div'); u.textContent = uitleg; u.style.cssText = 'font-size:13px;opacity:0.75;margin-top:3px;line-height:1.35'
        b.append(k, u)
        b.onclick = () => dicht(soort)
        kaart.appendChild(b)
      }
      if (spraak) {
        knop('bewaren', T('\u{1F4BE} Bewaren'), T('Blijft in de chat. Je vriend kan het vaker afspelen.'))
        knop('eenmalig', T('\u{1F442} E\u00E9n keer laten horen'), T('Je vriend kan het \u00E9\u00E9n keer afspelen. Daarna is het weg.'))
      } else {
        knop('bewaren', T('\u{1F4BE} Bewaren'), T('Blijft in de chat. Je vriend kan hem op zijn telefoon opslaan.'))
        knop('eenmalig', T('\u{1F441}\uFE0F E\u00E9n keer laten zien'), T('Je vriend kan hem \u00E9\u00E9n keer bekijken. Na het sluiten is hij weg.'))
      }
      const nee = document.createElement('button')
      nee.textContent = T('Annuleren')
      nee.style.cssText = 'min-height:44px;border-radius:12px;border:none;background:none;color:var(--text);opacity:0.8;font-size:15px;cursor:pointer;font-family:inherit'
      nee.onclick = () => dicht(null)
      kaart.appendChild(nee)
      achter.onclick = (e) => { if (e.target === achter) dicht(null) }
      achter.appendChild(kaart)
      document.body.appendChild(achter)
      kaart.querySelector('.foto-soort').focus()
    })
  }

  // v262: in het grote scherm bij een foto uit de chat: 💾 Opslaan op je telefoon (niet bij een foto voor een keer)
  window.FibroFotoBalk = function(img, balk) {
    if (!img || img.getAttribute('data-fv-groep') !== 'chat' || img.hasAttribute('data-fv-beschermd')) return
    const b = document.createElement('button')
    b.id = 'fotoOpslaan'
    b.textContent = T('\u{1F4BE} Opslaan')
    b.style.cssText = 'min-height:36px;padding:6px 16px;border-radius:18px;border:none;background:rgba(255,255,255,0.16);color:#fff;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit'
    b.onclick = async (e) => {
      e.stopPropagation()
      try {
        const blob = await (await fetch(img.src)).blob()
        const ext = /webp/.test(blob.type) ? 'webp' : /png/.test(blob.type) ? 'png' : 'jpg'
        const naam = 'stekky-foto-' + new Date().toISOString().slice(0, 10) + '.' + ext
        const file = new File([blob], naam, { type: blob.type || 'image/jpeg' })
        // iPhone en Android: het deelscherm, met 'Bewaar afbeelding'. Anders gewoon downloaden.
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return }
        const a = document.createElement('a')
        a.href = URL.createObjectURL(file); a.download = naam
        document.body.appendChild(a); a.click(); a.remove()
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      } catch (err) { if (err && err.name !== 'AbortError') console.warn('[chat] foto opslaan mislukt', err) }
    }
    balk.appendChild(b)
  }

  // v138: foto's maken in een formaat dat dit toestel echt kan. Safari (iPhone) kan geen WebP maken en
  // Chromium geen AVIF: dan komt er stilletjes een PNG uit, 5-10x groter. Dus WebP als het kan, anders JPEG
  // (op een witte ondergrond, want JPEG kent geen doorzichtigheid).
  const _kanWebp = (() => { try { const c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').startsWith('data:image/webp') } catch (e) { return false } })()
  function _opWit(canvas) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height
    const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0)
    return c
  }
  function fotoData(canvas, kwaliteit) {
    return _kanWebp ? canvas.toDataURL('image/webp', kwaliteit) : _opWit(canvas).toDataURL('image/jpeg', kwaliteit)
  }
  function fotoBlob(canvas, kwaliteit) {
    return new Promise(r => _kanWebp ? canvas.toBlob(r, 'image/webp', kwaliteit) : _opWit(canvas).toBlob(r, 'image/jpeg', kwaliteit))
  }

  // Probeer AVIF (kleinste), anders WebP of JPEG (fotoBlob). v138: AVIF alleen als er echt AVIF uitkomt;
  // Chromium en Safari geven bij AVIF stilletjes een PNG terug, en dat telde vroeger als "lukt".
  let _avifOndersteund = null
  async function checkAvif() {
    if (_avifOndersteund !== null) return _avifOndersteund
    return new Promise(resolve => {
      const canvas = document.createElement('canvas')
      canvas.width = 1; canvas.height = 1
      canvas.toBlob(blob => {
        _avifOndersteund = !!(blob && blob.size > 0 && blob.type === 'image/avif')
        resolve(_avifOndersteund)
      }, 'image/avif', 0.5)
    })
  }

  async function comprimeerFoto(file) {
    const avifWerkt = await checkAvif()
    return new Promise((resolve) => {
      const img = new Image()
      const reader = new FileReader()
      reader.onload = (e) => {
        img.onload = () => {
          const MAX = 1280
          let w = img.width, h = img.height
          if (w > MAX || h > MAX) {
            const ratio = Math.min(MAX / w, MAX / h)
            w = Math.round(w * ratio); h = Math.round(h * ratio)
          }
          const canvas = document.createElement('canvas')
          canvas.width = w; canvas.height = h
          canvas.getContext('2d').drawImage(img, 0, 0, w, h)

          if (avifWerkt) {
            // AVIF: 30-50% kleiner dan WebP
            canvas.toBlob(blob => {
              if (blob && blob.size > 0 && blob.type === 'image/avif') {
                resolve(blob)
              } else {
                fotoBlob(canvas, 0.82).then(resolve)
              }
            }, 'image/avif', 0.75)
          } else {
            fotoBlob(canvas, 0.82).then(resolve)
          }
        }
        img.src = e.target.result
      }
      reader.readAsDataURL(file)
    })
  }

  // v259: foto's van dezelfde keer (reeks) komen samen in een rijtje. Tikken = groot bekijken (fotoviewer.js v8).
  const GELDIGE_REEKS = /^[a-z0-9]{4,12}$/
  // v262: met 'wanneer' (ms) is het een bewaarde foto: die komt op de goede plek tussen de berichten, zonder te scrollen
  // extra: { eenmalig, bekeken, id } (v262: een foto die je vriend maar een keer mag zien)
  function toonFotoInChat(url, isMijn, reeks, wanneer, extra = {}) {
    const container = document.getElementById('messages')
    const bewaard = Number.isFinite(wanneer)
    const moment = bewaard ? new Date(wanneer) : new Date()
    const tijd = moment.toLocaleTimeString(T.locale, { hour: '2-digit', minute: '2-digit' })
    const eenmalig = !!extra.eenmalig
    if (eenmalig) reeks = null
    let img
    if (eenmalig && !isMijn) {
      img = maakEenmaligVak(url, extra)
    } else {
      img = document.createElement('img')
      img.src = url
      img.alt = ''
      img.setAttribute('data-fv-groep', 'chat')
    }
    const sleutel = reeks && GELDIGE_REEKS.test(reeks) ? (isMijn ? 'm' : 'v') + reeks : null
    const bestaand = sleutel ? container.querySelector('.foto-reeks[data-reeks="' + sleutel + '"]') : null
    if (bestaand) {
      // erbij in het rijtje van dezelfde keer
      const raster = bestaand.querySelector('.foto-raster')
      raster.appendChild(img)
      zetFotoMaten(raster)
      if (!bewaard) chat.scrollNaarOnder(true)
      return
    }
    const avatar = isMijn ? (chat.huidigProfiel?.avatar_url || '👤') : chat.geselecteerdeVriend.avatar
    const row = document.createElement('div')
    row.className = 'msg-row foto-reeks' + (isMijn ? ' out' : '')
    if (sleutel) row.dataset.reeks = sleutel
    row.innerHTML = `
      <div class="msg-av-sm">${esc(avatar)}</div>
      <div style="padding:4px;">
        <div class="foto-raster" style="display:flex;flex-wrap:wrap;gap:4px;max-width:212px;${isMijn ? 'justify-content:flex-end;' : ''}"></div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px;text-align:right;">${eenmalig && isMijn ? esc(T('\u{1F441}\uFE0F 1 keer')) + ' · ' : ''}${tijd}${isMijn ? ' <span class="vink">✓</span>' : ''}</div>
      </div>`
    if (isMijn) row.dataset.ct = moment.toISOString() // v261
    row.dataset.ts = moment.toISOString() // v262
    const raster = row.querySelector('.foto-raster')
    raster.appendChild(img)
    zetFotoMaten(raster)
    if (bewaard) {
      // voor het eerste bericht dat later kwam (anders onderaan)
      const na = [...container.children].find(el => el.dataset && el.dataset.ts && Date.parse(el.dataset.ts) > wanneer)
      container.insertBefore(row, na || null)
    } else {
      container.appendChild(row)
      chat.scrollNaarOnder(true)
    }
  }

  // v262: een foto die je maar een keer mag zien: een vakje zonder de foto erin. Tik = groot (fotoviewer.js v9,
  // beschermd: niet lang drukken om te bewaren, geen Opslaan); na het sluiten is hij weg (markeerBekeken).
  function maakEenmaligVak(url, { bekeken, id }) {
    const vak = document.createElement('button')
    vak.className = 'foto-eenmalig'
    vak.style.cssText = 'width:150px;min-height:96px;border-radius:14px;border:1.5px dashed rgba(192,132,252,0.7);background:rgba(192,132,252,0.12);color:var(--text);font-family:inherit;cursor:pointer;padding:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px'
    const zet = (gezien) => {
      vak.replaceChildren()
      const k = document.createElement('div'); k.style.cssText = 'font-size:26px;line-height:1'; k.textContent = '\u{1F441}\uFE0F'
      const t = document.createElement('div'); t.style.cssText = 'font-size:13px;font-weight:700'
      t.textContent = gezien ? T('Foto bekeken') : T('Foto')
      vak.append(k, t)
      if (!gezien) { const u = document.createElement('div'); u.style.cssText = 'font-size:11px;opacity:0.75'; u.textContent = T('Tik om 1 keer te bekijken'); vak.appendChild(u) }
      vak.disabled = gezien
      vak.style.opacity = gezien ? '0.55' : ''
      vak.style.cursor = gezien ? 'default' : 'pointer'
      vak.dataset.bekeken = gezien ? '1' : ''
    }
    zet(!!bekeken || !url)
    vak.onclick = () => {
      if (vak.dataset.bekeken || !url || !window.FibroFotoViewer) return
      let plek = document.getElementById('eenmaligPlek')
      if (!plek) { plek = document.createElement('div'); plek.id = 'eenmaligPlek'; plek.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:200px;overflow:hidden;opacity:0;pointer-events:none'; document.body.appendChild(plek) }
      const img = document.createElement('img')
      img.src = url
      img.setAttribute('data-fv-groep', 'eenmalig-' + Math.random().toString(36).slice(2, 8))
      img.setAttribute('data-fv-beschermd', '')
      plek.appendChild(img)
      const dicht = (e) => {
        if (!e.detail || !e.detail.fotos || !e.detail.fotos.includes(img)) return
        document.removeEventListener('fibro-fotoviewer-dicht', dicht)
        img.remove()
        try { URL.revokeObjectURL(url) } catch (er) {}
        url = null
        zet(true)
      }
      document.addEventListener('fibro-fotoviewer-dicht', dicht)
      if (id) markeerBekeken(id) // 31 dec 2026: al bij het openen; anders zag je hem na verversen gewoon nog een keer
      window.FibroFotoViewer.open(img)
    }
    return vak
  }

  // v262: de bewaarde foto's van dit gesprek (chatfotos.js) tussen de berichten zetten
  let fotoUrls = []
  async function toonBewaardeFotos(vriendId) {
    for (const u of fotoUrls) { try { URL.revokeObjectURL(u) } catch (e) {} }
    fotoUrls = []
    const fotos = await haalChatFotos(chat.huidigeUser.id, vriendId)
    if (chat.geselecteerdeVriend?.id !== vriendId || !fotos.length) return
    const container = document.getElementById('messages')
    for (const f of fotos) {
      const url = f.blob ? URL.createObjectURL(f.blob) : null
      if (url) fotoUrls.push(url)
      if (f.soort === 'spraak') chat.toonSpraakInChat(url, f.mijn, f.tijd, { eenmalig: f.eenmalig, bekeken: f.bekeken, id: f.id, duur: f.duur }) // v264
      else toonFotoInChat(url, f.mijn, f.reeks, f.tijd, { eenmalig: f.eenmalig, bekeken: f.bekeken, id: f.id })
    }
    // er staat nu iets in de chat: 'Stuur je eerste bericht' en 'Zeg hoi' horen er niet meer bij
    for (const el of container.querySelectorAll('.sys-msg')) if (el.textContent === T('Stuur je eerste bericht! 👋')) el.remove()
    document.getElementById('zegHoi')?.remove()
    werkVinkjesBij(container, chat.gelezenTot)
    chat.scrollNaarOnder(true)
  }
  // Een foto alleen: groot (200); twee of meer: vierkantjes van 104 naast elkaar
  function zetFotoMaten(raster) {
    const imgs = raster.querySelectorAll('img')
    for (const im of imgs) {
      im.style.cssText = imgs.length > 1
        ? 'width:104px;height:104px;object-fit:cover;border-radius:10px;display:block;cursor:zoom-in;'
        : 'max-width:200px;max-height:200px;border-radius:12px;display:block;cursor:zoom-in;object-fit:cover;'
    }
  }

  // Foto's en spraakberichtjes van vrienden ontvangen, ook als hun chat niet open is
  function startFotos() {
    initP2pFoto(chat.huidigeUser.id, {
      onFotoOntvangen: (vanVriendId, blob, meta) => {
        const reeks = typeof meta?.reeks === 'string' ? meta.reeks : null
        const eenmalig = meta?.eenmalig === true // v262: een keer laten zien
        if (meta?.wat === 'spraak') { // v264: een spraakberichtje (niet 'soort': dat gebruikt p2pfoto.js zelf voor 'meta')
          if (!SPRAAK_TYPE.test(blob.type || '') || blob.size > SPRAAK_MAX) return
          const duur = Math.max(0, Math.min(600, Number(meta.duur) || 0))
          bewaarChatFoto(chat.huidigeUser.id, vanVriendId, blob, { mijn: false, eenmalig, soort: 'spraak', duur }).then(id => {
            if (chat.geselecteerdeVriend?.id !== vanVriendId) return
            chat.toonSpraakInChat(URL.createObjectURL(blob), false, undefined, { eenmalig, id, duur })
          })
          return
        }
        if (!/^image\//.test(blob.type || '')) return
        // v262: ook bewaren als deze chat niet open is
        bewaarChatFoto(chat.huidigeUser.id, vanVriendId, blob, { mijn: false, reeks, eenmalig }).then(id => {
          if (chat.geselecteerdeVriend?.id !== vanVriendId) return
          const url = URL.createObjectURL(blob)
          toonFotoInChat(url, false, reeks, undefined, { eenmalig, id }) // v259: in het rijtje van dezelfde keer
        })
      },
      onStatus: (vriendId, status) => {
        if (chat.geselecteerdeVriend?.id !== vriendId) return
        const statusEl = document.getElementById('fotoStatus')
        const labels = {
          verbinden: T('📡 Verbinding maken...'),
          verbonden: T('🔗 Verbonden'),
          klaar: '',
          versturen: T('📤 Foto versturen...'),
          ontvangen: T('📥 Foto ontvangen...'),
          verbroken: ''
        }
        const tekst = labels[status] ?? ''
        statusEl.textContent = tekst
        statusEl.style.display = tekst ? 'block' : 'none'
      }
    })
  }

  return { startFotos, toonFotoInChat, toonBewaardeFotos, kiesFotoSoort }
}
