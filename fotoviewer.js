// fotoviewer.js — Fibro  (v2; v5 11-10-2026: ook in het Engels; v6 16-10-2026: stickers niet; v7 4-11-2026: likes; v8: chat; v9: een keer zien; v10: geomon niet)
//
// Klik op een foto in een widget en hij opent groot over de pagina heen.
// Staan er meer foto's in dezelfde widget, dan kun je doorbladeren met de
// pijltjes, de pijltjestoetsen of een veegbeweging.
// v4: naar beneden vegen sluit de foto (de foto zakt mee met je vinger).
// v6: een sticker als widget (stickerwidget.js, .sw-blok) is geen foto: tikken speelt hem af.
//
// Werkt op elke pagina met widgets, zonder dat de fotowidgets zelf iets
// hoeven te weten: de klik wordt opgevangen op documentniveau. Ook foto's
// die pas later verschijnen doen dus mee.
//
// De klik wordt in de vangfase opgepakt, dus vóór de fotocel eronder.
// Anders zou op je eigen pagina tegelijk de bestandskiezer opengaan.
// Een foto vervangen gaat daar met het kruisje wissen en dan de plus.
//
// v7: onder de grote foto een balkje (#fv-balk). De pagina vult het via window.FibroFotoBalk(img, balk) met likes en
// 'Reageer' (profielreacties.js); zonder die functie blijft het leeg.
//
// v8 (v259, 4-11-2026): ook buiten widgets. Een plaatje met data-fv-groep="naam" opent ook groot; je veegt dan
// langs alle plaatjes met dezelfde groep (in de chat: alle foto's van het gesprek). Met data-fv-tekst komt die tekst
// onder de foto (bijvoorbeeld een reactie op een profielfoto), met data-fv-kop een klein regeltje erboven. Alleen
// textContent, er wordt niets als html gelezen.
//
// v9 (v262): window.FibroFotoViewer.open(img) opent een plaatje van buitenaf (een foto die je maar een keer mag zien,
// chat.html). Bij sluiten komt het seintje 'fibro-fotoviewer-dicht' (detail.fotos). Een plaatje met data-fv-beschermd:
// lang drukken om te bewaren werkt niet (een schermafbeelding maken kan altijd).
//
// Inhaken:  <script src="./fotoviewer.js?v=9"></script>  vlak voor </body>

(function () {
  'use strict'
  var vt = function (s, v) { return window.T ? window.T(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && k in v ? v[k] : m }) }

  var MINIMALE_BREEDTE = 60   // kleiner dan dit is een avatar of pictogram
  var overlay = null
  var fotos = []
  var huidig = 0

  function komtInAanmerking(img) {
    if (!img || img.tagName !== 'IMG') return false
    if (img.hasAttribute('data-fv-groep')) return !!img.src // v8: de pagina vraagt er zelf om
    if (!img.closest('.widget-blok')) return false
    // Avatars in het gastenboek en andere kleine plaatjes overslaan.
    if (img.closest('#gbl') || img.closest('#gbwLijst')) return false
    // Stickers (v6): tikken = beweging en geluid, niet groot openen
    if (img.closest('.sw-blok')) return false
    // Geomon (v10, 2 dec 2026): tikken = je geomon laten springen, vegen = een andere geomon. Geen foto.
    if (img.closest('.gmw')) return false
    if (img.getBoundingClientRect().width < MINIMALE_BREEDTE) return false
    if (!img.src) return false
    if (img.src.indexOf('data:image') !== 0 && !/^https?:|^blob:/.test(img.src)) return false
    return true
  }

  function maakOverlay() {
    var el = document.createElement('div')
    el.id = 'fibro-fotoviewer'
    el.setAttribute('role', 'dialog')
    el.setAttribute('aria-label', vt('Foto groot bekijken'))
    // Houdt swipe.js buiten de viewer: anders ga je bij vegen naar een
    // andere pagina in plaats van naar de volgende foto.
    el.setAttribute('data-geen-swipe', '')
    el.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:99999',
      'background:rgba(8,4,16,0.94)',
      'display:flex', 'align-items:center', 'justify-content:center',
      'touch-action:none', 'user-select:none'
    ].join(';')

    el.innerHTML =
      '<img id="fv-foto" alt="" style="max-width:94vw;max-height:88vh;object-fit:contain;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,0.6)">' +
      '<button id="fv-sluit" aria-label="' + vt('Sluiten') + '" style="position:absolute;top:14px;right:16px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,0.12);color:#fff;font-size:22px;line-height:1;cursor:pointer">\u00d7</button>' +
      '<button id="fv-vorige" aria-label="' + vt('Vorige foto') + '" style="position:absolute;left:8px;top:50%;transform:translateY(-50%);width:44px;height:64px;border:0;border-radius:10px;background:rgba(255,255,255,0.10);color:#fff;font-size:26px;line-height:1;cursor:pointer">\u2039</button>' +
      '<button id="fv-volgende" aria-label="' + vt('Volgende foto') + '" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);width:44px;height:64px;border:0;border-radius:10px;background:rgba(255,255,255,0.10);color:#fff;font-size:26px;line-height:1;cursor:pointer">\u203a</button>' +
      '<div id="fv-tekstvak" style="position:absolute;bottom:86px;left:16px;right:16px;display:none;text-align:center;color:#fff;max-height:22vh;overflow-y:auto">' +
        '<div id="fv-kop" style="font-size:12px;opacity:0.7;margin-bottom:4px"></div>' +
        '<div id="fv-tekst" style="display:inline-block;max-width:520px;background:rgba(255,255,255,0.12);border-radius:14px;padding:8px 14px;font-size:16px;line-height:1.4;white-space:pre-wrap;word-break:break-word;text-align:left"></div>' +
      '</div>' +
      '<div id="fv-balk" style="position:absolute;bottom:42px;left:12px;right:12px;display:flex;justify-content:center"></div>' +
      '<div id="fv-teller" style="position:absolute;bottom:16px;left:0;right:0;text-align:center;color:rgba(255,255,255,0.75);font-size:13px"></div>'

    el.addEventListener('click', function (e) {
      if (e.target === el) sluit()
    })
    el.addEventListener('contextmenu', function (e) {
      if (fotos[huidig] && fotos[huidig].hasAttribute('data-fv-beschermd')) e.preventDefault()
    })
    el.querySelector('#fv-sluit').addEventListener('click', sluit)
    el.querySelector('#fv-vorige').addEventListener('click', function (e) {
      e.stopPropagation(); ga(-1)
    })
    el.querySelector('#fv-volgende').addEventListener('click', function (e) {
      e.stopPropagation(); ga(1)
    })

    // Vegen op een telefoon: de foto volgt je vinger.
    var startX = null, startY = null, dx = 0, dy = 0, richting = null
    var ACHTERGROND = 'rgba(8,4,16,0.94)'
    function fotoEl() { return el.querySelector('#fv-foto') }
    function terug() {
      var img = fotoEl()
      img.style.transition = 'transform .2s ease-out, opacity .2s ease-out'
      img.style.transform = ''
      img.style.opacity = ''
      el.style.transition = 'background .2s ease-out'
      el.style.background = ACHTERGROND
    }
    el.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { startX = null; return }
      startX = e.touches[0].clientX
      startY = e.touches[0].clientY
      dx = 0
      dy = 0
      richting = null
      fotoEl().style.transition = 'none'
      el.style.transition = 'none'
    }, { passive: true })
    el.addEventListener('touchmove', function (e) {
      if (startX === null) return
      var x = e.touches[0].clientX - startX
      var y = e.touches[0].clientY - startY
      if (!richting && (Math.abs(x) > 8 || Math.abs(y) > 8)) {
        richting = Math.abs(x) > Math.abs(y) ? 'h' : 'v'
      }
      if (richting === 'v') {
        // naar beneden: de foto zakt mee en de achtergrond wordt lichter; omhoog gaat maar een beetje
        dy = y > 0 ? y : y * 0.25
        var deel = Math.min(1, Math.max(0, dy) / (window.innerHeight * 0.5))
        fotoEl().style.transform = 'translateY(' + dy + 'px) scale(' + (1 - deel * 0.15) + ')'
        el.style.background = 'rgba(8,4,16,' + (0.94 * (1 - deel * 0.8)) + ')'
        return
      }
      if (richting !== 'h' || fotos.length < 2) return
      dx = x
      fotoEl().style.transform = 'translateX(' + dx + 'px)'
    }, { passive: true })
    el.addEventListener('touchend', function () {
      if (startX === null) return
      startX = null
      if (richting === 'v') {
        if (dy < 90) { terug(); return }
        var f = fotoEl()
        f.style.transition = 'transform .18s ease-in, opacity .18s ease-in'
        f.style.transform = 'translateY(' + window.innerHeight + 'px)'
        f.style.opacity = '0'
        el.style.transition = 'background .18s ease-in'
        el.style.background = 'rgba(8,4,16,0)'
        setTimeout(function () {
          sluit()
          f.style.transition = 'none'; f.style.transform = ''; f.style.opacity = ''
          el.style.transition = 'none'; el.style.background = ACHTERGROND
        }, 180)
        return
      }
      if (richting !== 'h' || fotos.length < 2 || Math.abs(dx) < 50) { terug(); return }
      var stap = dx < 0 ? 1 : -1
      var img = fotoEl()
      img.style.transition = 'transform .15s ease-in'
      img.style.transform = 'translateX(' + (-stap * window.innerWidth) + 'px)'
      setTimeout(function () {
        ga(stap)
        img.style.transition = 'none'
        img.style.transform = 'translateX(' + (stap * window.innerWidth * 0.4) + 'px)'
        void img.offsetWidth
        img.style.transition = 'transform .2s ease-out'
        img.style.transform = ''
      }, 150)
    }, { passive: true })
    el.addEventListener('touchcancel', function () {
      startX = null
      terug()
    }, { passive: true })

    document.body.appendChild(el)
    return el
  }

  function toon() {
    var img = overlay.querySelector('#fv-foto')
    img.src = fotos[huidig].src

    var meerdere = fotos.length > 1
    overlay.querySelector('#fv-vorige').style.display = meerdere ? '' : 'none'
    overlay.querySelector('#fv-volgende').style.display = meerdere ? '' : 'none'
    overlay.querySelector('#fv-teller').textContent =
      meerdere ? vt('{n} van {m}', { n: huidig + 1, m: fotos.length }) : ''
    // v7: likes en reageren (profielreacties.js), als de pagina dat aanbiedt
    var balk = overlay.querySelector('#fv-balk')
    balk.innerHTML = ''
    try { if (typeof window.FibroFotoBalk === 'function') window.FibroFotoBalk(fotos[huidig], balk) } catch (e) {}
    // v8: tekst onder de foto (data-fv-tekst); de foto wordt dan wat lager zodat de tekst eronder past
    var tekst = fotos[huidig].getAttribute('data-fv-tekst') || ''
    var vak = overlay.querySelector('#fv-tekstvak')
    overlay.querySelector('#fv-tekst').textContent = tekst
    overlay.querySelector('#fv-kop').textContent = fotos[huidig].getAttribute('data-fv-kop') || ''
    vak.style.display = tekst ? 'block' : 'none'
    img.style.maxHeight = tekst ? '62vh' : '88vh'
    // v9: beschermd = niet lang drukken om te bewaren, en niet slepen
    var beschermd = fotos[huidig].hasAttribute('data-fv-beschermd')
    img.style.webkitTouchCallout = beschermd ? 'none' : ''
    img.style.webkitUserSelect = beschermd ? 'none' : ''
    img.draggable = !beschermd
    img.style.marginBottom = tekst ? '18vh' : ''
  }

  function ga(stap) {
    if (fotos.length < 2) return
    huidig = (huidig + stap + fotos.length) % fotos.length
    toon()
  }

  function open(img) {
    var groep = img.getAttribute('data-fv-groep')
    if (groep !== null) {
      // v8: alle plaatjes van dezelfde groep, in de volgorde van de pagina
      fotos = Array.prototype.slice.call(document.querySelectorAll('img[data-fv-groep]'))
        .filter(function (f) { return f.getAttribute('data-fv-groep') === groep && komtInAanmerking(f) })
    } else {
      var blok = img.closest('.widget-blok')
      fotos = Array.prototype.slice.call(blok.querySelectorAll('img'))
        .filter(komtInAanmerking)
    }
    if (!fotos.length) fotos = [img]
    huidig = Math.max(0, fotos.indexOf(img))

    if (!overlay) overlay = maakOverlay()
    overlay.style.display = 'flex'
    document.documentElement.style.overflow = 'hidden'
    toon()
    overlay.querySelector('#fv-sluit').focus()
  }

  function sluit() {
    if (!overlay || overlay.style.display === 'none') return
    overlay.style.display = 'none'
    document.documentElement.style.overflow = ''
    // v9: wie wil weten dat de foto dicht is (een foto die je maar een keer mag zien)
    try { document.dispatchEvent(new CustomEvent('fibro-fotoviewer-dicht', { detail: { fotos: fotos.slice() } })) } catch (e) {}
    var f = overlay.querySelector('#fv-foto')
    if (f && fotos.some(function (x) { return x.hasAttribute('data-fv-beschermd') })) f.removeAttribute('src')
  }
  window.FibroFotoViewer = { open: function (img) { if (komtInAanmerking(img)) open(img) }, sluit: function () { sluit() } }

  // Vangfase: dit draait vóór de klikafhandeling van de fotocel zelf, zodat
  // op de eigen pagina niet ook de bestandskiezer opengaat.
  document.addEventListener('click', function (e) {
    if (overlay && overlay.contains(e.target)) return
    var img = e.target && e.target.closest ? e.target.closest('img') : null
    if (!komtInAanmerking(img)) return
    e.preventDefault()
    e.stopPropagation()
    open(img)
  }, true)

  document.addEventListener('keydown', function (e) {
    if (!overlay || overlay.style.display === 'none') return
    if (e.key === 'Escape') sluit()
    else if (e.key === 'ArrowLeft') ga(-1)
    else if (e.key === 'ArrowRight') ga(1)
  })

  // De fotocellen zetten pointer-events op none om de klik door te laten
  // vallen naar de cel. Dat zetten we terug, anders bereikt de klik de foto
  // nooit. De knoppen in de hoeken blijven gewoon werken.
  var stijl = document.createElement('style')
  stijl.textContent =
    '.widget-blok img { pointer-events: auto !important; cursor: zoom-in }' +
    '#gbl img, #gbwLijst img { pointer-events: none !important; cursor: default }' +
    '.widget-blok.sw-blok img { pointer-events: none !important; cursor: inherit }' +
    'img[data-fv-groep] { cursor: zoom-in }'
  document.head.appendChild(stijl)
})()
