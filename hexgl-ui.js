// hexgl-ui.js - het scherm van HexGL 🏁 in Stekky (25 dec 2026, Marcel). De race zelf is HexGL van Thibaut Despoulain
// (MIT), in de opgeknapte versie van Marat Arguinbaev (github.com/marginsystems/HexGL, MIT): bijna ongewijzigd in
// vendor/hexgl/ (wat er voor Stekky veranderde, staat in vendor/hexgl/LEESMIJ.txt). De rekenregels: hexgl.js.
//
// Wat dit bestand doet: het start-, regels-, instellingen- en eindscherm (spellaag.js), de scripts van HexGL laden terwijl
// je het startscherm ziet (dan begint de race meteen), duimbesturing op de telefoon (bkcore.touch), pauze via ☰ (de
// klok van de race loopt op echte tijd, dus die zetten we zelf stil), trillen bij een botsing, de woorden in beeld in
// het Nederlands of Engels, en de punten naar je record en het scorebord (solo.nieuweScore).
// Toetsen: W of ↑ gas, A/D of ←/→ sturen, Q/E luchtrem, S of ↓ remmen, Esc of P pauze, R opnieuw, Enter = start.
import * as H from './hexgl.js?v=1'
import { maakSpelLaag } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'

const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Race met je zwevende schip door de stad. Haal de finish zo snel als je kunt.': 'Race your hovering ship through the city. Reach the finish as fast as you can.',
  'Sprint · 1 ronde': 'Sprint · 1 lap', 'Grand Prix · 3 rondes': 'Grand Prix · 3 laps', 'Ongeveer een minuut': 'About a minute',
  'Drie keer rond de stad': 'Three times around the city', 'Instellingen': 'Settings', 'Spelregels': 'How to play',
  'Record {n}': 'Best {n}', 'Laden… {n}%': 'Loading… {n}%', 'De baan wordt klaargezet.': 'Getting the track ready.',
  'Opnieuw proberen': 'Try again', 'Terug': 'Back', 'Klasse: {k}': 'Class: {k}', 'Kwaliteit: {k}': 'Quality: {k}',
  'Meters: {k}': 'Dials: {k}', 'aan': 'on', 'uit': 'off', 'Rustig': 'Casual', 'Snel': 'Pro', 'Laag': 'Low', 'Middel': 'Mid',
  'Hoog': 'High', 'Ultra': 'Ultra', 'Snel is harder en moeilijker. Een lagere kwaliteit is soepeler op een oudere telefoon.':
    'Pro is faster and harder. A lower quality runs smoother on an older phone.',
  'Gefinisht!': 'Finished!', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!', 'Tijd {t} · {n} punten': 'Time {t} · {n} points',
  'Ronde {r}: {t}': 'Lap {r}: {t}', 'Nog een keer': 'Race again', 'Probeer de Grand Prix': 'Try the Grand Prix',
  'Probeer de sprint': 'Try the sprint', 'Menu': 'Menu', 'Schip kapot': 'Ship destroyed',
  'Elke keer dat je de rand raakt, kost dat schild. Rem in scherpe bochten met Q of E, of trek je linkerduim verder opzij.':
    'Every wall you touch costs shield. In tight corners, air brake with Q or E, or pull your left thumb further out.',
  'Pauze': 'Paused', 'Verder': 'Resume', 'Opnieuw': 'Restart', 'Sturen': 'Steer', 'Gas': 'Thrust',
  'Je toestel kan geen 3D tonen (WebGL), dus HexGL werkt hier niet.': 'Your device cannot show 3D (WebGL), so HexGL does not work here.',
  'Race met je zwevende schip over de baan door de stad. Haal de finish zo snel als je kunt.': 'Race your hovering ship along the track through the city. Reach the finish as fast as you can.',
  'Telefoon: houd rechts op het scherm je duim neer voor gas. Sturen doe je met je linkerduim: schuif hem opzij. Schuif verder voor de luchtrem in een scherpe bocht.':
    'Phone: hold your thumb on the right of the screen to thrust. Steer with your left thumb: slide it sideways. Slide further out to air brake in a tight corner.',
  'Toetsen: W of ↑ gas, A en D of ← en → sturen, Q en E luchtrem, S of ↓ remmen, Esc pauze, R opnieuw. Een controller werkt ook.':
    'Keys: W or ↑ thrust, A and D or ← and → steer, Q and E air brake, S or ↓ brake, Esc pause, R restart. A gamepad works too.',
  'Elke keer dat je de rand raakt, kost dat schild. Is het schild op, dan is je schip kapot. Over de versnellingsstroken op de baan ga je sneller.':
    'Every wall you touch costs shield. When the shield is gone, your ship is destroyed. The speed pads on the track make you faster.',
  'Sprint is 1 ronde, de Grand Prix 3. Hoe sneller je bent, hoe meer punten (1 ronde in 50 seconden is 10.000 punten). In de klasse Snel ga je harder.':
    'The sprint is 1 lap, the Grand Prix 3. The faster you are, the more points (1 lap in 50 seconds is 10,000 points). In the Pro class you go faster.',
  'Gebaseerd op HexGL van Thibaut Despoulain, opgeknapt door Marat Arguinbaev (MIT-licentie). Het schip: Charnel. De baan: Nobiax. Geluid: mu6k, qubodup, kangaroovindaloo, beman87, IFartInUrGeneralDirection en Licson.':
    'Based on HexGL by Thibaut Despoulain, restored by Marat Arguinbaev (MIT licence). The ship: Charnel. The track: Nobiax. Sound: mu6k, qubodup, kangaroovindaloo, beman87, IFartInUrGeneralDirection and Licson.',
  // de woorden die HexGL zelf in beeld zet (bkcore.tekst)
  'Klaar?': 'Get ready', 'Ronde {n}': 'Lap {n}', 'Laatste ronde': 'Final lap', 'Finish': 'Finish', 'Kapot': 'Destroyed', 'Go!': 'Go!',
})
const HUD_WOORD = { 'Get ready': 'Klaar?', 'Lap {n}': 'Ronde {n}', 'Final lap': 'Laatste ronde', 'Finish': 'Finish', 'Destroyed': 'Kapot', 'Go!': 'Go!' }
const KWALITEIT_NAAM = ['Laag', 'Middel', 'Hoog', 'Ultra'], KLASSE_NAAM = ['Rustig', 'Snel']
const instellingenOpslag = maakPotje('fibro_hexgl_instellingen')

function heeftWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')) } catch (e) { return false }
}
// De scripts van HexGL: gewone scripts (geen modules), één voor één, en maar één keer per pagina.
let scriptsKlaar = null
function laadScripts() {
  if (window.bkcore && window.bkcore.hexgl && window.bkcore.hexgl.HexGL) return Promise.resolve()
  if (scriptsKlaar) return scriptsKlaar
  scriptsKlaar = H.SCRIPTS.reduce((vorige, pad) => vorige.then(() => new Promise((klaar, mis) => {
    const s = document.createElement('script')
    s.src = new URL(pad, import.meta.url).href
    s.async = false
    s.onload = () => klaar(); s.onerror = () => mis(new Error('HexGL: ' + pad))
    document.head.appendChild(s)
  })), Promise.resolve()).catch(e => { scriptsKlaar = null; throw e })
  return scriptsKlaar
}

export function start({ solo } = {}) {
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🏁 ' + 'HexGL' // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)
  if (!document.getElementById('hexgl-letter')) {   // Audiowide (lettertypen/, OFL) voor de meters in beeld
    const l = document.createElement('link'); l.id = 'hexgl-letter'; l.rel = 'stylesheet'; l.href = new URL('./lettertypen/audiowide.css?v=1', import.meta.url).href
    document.head.appendChild(l)
  }

  inhoud.innerHTML = `<style>
    .hx{position:absolute;inset:0;background:#000;color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none;font-family:inherit}
    .hx-buhne{position:absolute;inset:0;touch-action:none}
    .hx-main,.hx-overlay{position:absolute;inset:0}
    .hx-main canvas{display:block}
    .hx-overlay{z-index:5;pointer-events:none}
    .hx-overlay canvas{position:absolute;inset:0}
    .hx-pad{position:absolute;bottom:calc(var(--dials,80px) + 18px);z-index:6;width:104px;height:92px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;
      clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:rgba(26,10,46,.45);color:rgba(255,255,255,.9);font-size:15px;font-weight:800;letter-spacing:.06em;line-height:1;
      pointer-events:none;opacity:0;transition:opacity 260ms ease,background-color 140ms ease,transform 220ms cubic-bezier(.3,1.5,.5,1)}
    .hx-buhne.touch.race .hx-pad{opacity:1}
    .hx-pad.on{background-color:rgba(139,63,209,.7);transform:scale(1.06)}
    .hx-pad.air{background-color:rgba(192,132,252,.85)}
    .hx-pad svg{width:46px;height:20px;fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
    .hx-stuur{left:16px}.hx-gas{right:16px}
    .hx-knop{display:block;transition:transform 90ms ease-out}
    @media (max-height:420px){.hx-pad{width:84px;height:74px;font-size:13px}}
    .hx-laag{position:absolute;inset:0;z-index:20;background:rgba(26,10,46,.88);display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:64px 16px 16px;text-align:center;box-sizing:border-box;overflow:auto}
    .hx-laag h2{margin:0;font-size:26px}
    .hx-laag p{margin:0;opacity:.92;max-width:520px;line-height:1.45;white-space:pre-line}
    .hx-laag .rij{display:grid;grid-template-columns:1fr;gap:8px;width:min(340px,100%)}
    .hx-knop2{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:17px;min-height:52px;padding:6px 14px}
    .hx-knop2 small{display:block;font-weight:600;font-size:12px;opacity:.85;margin-top:2px}
    .hx-knop2.licht{background:#3a1d66}
    .hx-balk{position:absolute;left:0;right:0;bottom:0;height:4px;z-index:21;background:#ffffff14;pointer-events:none;transition:opacity .4s}
    .hx-balk i{display:block;height:100%;width:100%;background:#c084fc;transform-origin:left;transform:scaleX(0);transition:transform .2s}
    .hx-balk.klaar{opacity:0}
  </style>
  <div class="hx">
    <div class="hx-buhne">
      <div class="hx-main"></div><div class="hx-overlay"></div>
      <div class="hx-pad hx-stuur"><svg class="hx-knop" viewBox="0 0 46 20" aria-hidden="true"><path d="M10 3 3 10l7 7M36 3l7 7-7 7"/></svg><span></span></div>
      <div class="hx-pad hx-gas"><svg viewBox="0 0 46 20" aria-hidden="true"><path d="m14 12 9-8 9 8M14 18l9-8 9 8"/></svg><span></span></div>
    </div>
    <div class="hx-laag"><h2></h2><p></p><div class="rij"></div></div>
    <div class="hx-balk"><i></i></div>
  </div>`
  const doos = inhoud.querySelector('.hx'), buhne = doos.querySelector('.hx-buhne'), balk = doos.querySelector('.hx-balk')
  doos.querySelector('.hx-stuur span').textContent = T('Sturen')
  doos.querySelector('.hx-gas span').textContent = T('Gas')
  const spellaag = maakSpelLaag(doos.querySelector('.hx-laag'), { knopKlasse: 'hx-knop2', opKnop: () => { if (window.bkcore && bkcore.Audio) { bkcore.Audio.unlock(); bkcore.Audio.playClick() } } })

  let instellingen = H.leesInstellingen(instellingenOpslag.lees(), H.beginInstellingen({ aanraak: window.matchMedia('(hover: none) and (pointer: coarse)').matches }))
  let hexGL = null, klaar = false, wil = null, rondes = 1, toestand = 'titel', eigenPauze = false, menuPauze = false
  let losTouch = null, opnieuwTimer = 0, vastTimer = 0, laadDeel = 0, dicht = false
  const maat = () => { const r = doos.getBoundingClientRect(); return [Math.max(100, Math.round(r.width)), Math.max(100, Math.round(r.height))] }
  const zetToestand = t => { toestand = t; buhne.classList.toggle('race', t === 'race') }

  // ——— laden (achter het startscherm) ———
  function voortgang(deel) {
    laadDeel = deel
    balk.querySelector('i').style.transform = 'scaleX(' + deel + ')'
    balk.classList.toggle('klaar', deel >= 1)
    if (toestand === 'laden') doos.querySelector('.hx-laag p').textContent = T('De baan wordt klaargezet.') + '\n' + T('Laden… {n}%', { n: Math.round(deel * 100) })
    clearTimeout(vastTimer)
    if (deel < 1) vastTimer = setTimeout(() => { if (toestand === 'laden') toonLaden(true) }, 20000)
  }
  function maakKlaar(vast) {
    clearTimeout(opnieuwTimer); opnieuwTimer = 0
    klaar = false
    if (hexGL) { try { hexGL.dispose() } catch (e) { } }
    doos.querySelector('.hx-main').innerHTML = ''; doos.querySelector('.hx-overlay').innerHTML = ''
    voortgang(0)
    const [b, h] = maat()
    const mijn = hexGL = new bkcore.hexgl.HexGL({
      document, width: b, height: h, container: doos.querySelector('.hx-main'), overlay: doos.querySelector('.hx-overlay'),
      gameover: null, quality: instellingen.kwaliteit, difficulty: instellingen.klasse, hud: instellingen.meters,
      controlType: 0, godmode: false, maxLaps: rondes, track: 'Cityscape', onRaceEnd,
    })
    hexGL.load({
      stuck: vast,
      onLoad() {
        if (mijn !== hexGL || dicht) return   // de kwaliteit is intussen veranderd, of het spel is dicht
        hexGL.init(); hexGL.warm()
        klaar = true; voortgang(1)
        hexGL.track.loadSounds()
        if (wil) race(wil)
      },
      onError(s) { console.warn('HexGL: kon niet laden: ' + s) },
      onProgress(p) { if (mijn === hexGL) voortgang(p.total ? p.loaded / p.total : 0) },
    })
  }
  function begin() {
    if (!heeftWebGL()) { spellaag.toon('🏁 HexGL', T('Je toestel kan geen 3D tonen (WebGL), dus HexGL werkt hier niet.'), []); return }
    laadScripts().then(() => {
      if (dicht) return
      bkcore.BASIS = new URL('./vendor/hexgl/', import.meta.url).href
      bkcore.LETTER = 'Audiowide'
      bkcore.HUD_RECHTS = document.getElementById('spelMenuKnop') ? 52 : 0   // de rondeteller niet onder het ☰-menu
      bkcore.tekst = w => T(HUD_WOORD[w] || w)
      // trillen bij een botsing en als je schip kapot gaat
      if (!bkcore.Audio.__stekky) {
        const speel = bkcore.Audio.play
        bkcore.Audio.play = function (id) { if (id === 'crash') tril(30); else if (id === 'destroyed') tril([60, 40, 90]); return speel.apply(this, arguments) }
        bkcore.Audio.__stekky = true
      }
      losTouch = bkcore.touch.koppel(buhne, doos.querySelector('.hx-stuur'), doos.querySelector('.hx-knop'), doos.querySelector('.hx-gas'))
      maakKlaar()
    }).catch(e => { console.warn(e); if (toestand === 'laden') toonLaden(true) })
  }

  // ——— de schermen ———
  function titelScherm() {
    zetToestand('titel'); wil = null
    spellaag.toon('🏁 HexGL', T('Race met je zwevende schip door de stad. Haal de finish zo snel als je kunt.') + (record() ? '\n' + T('Record {n}', { n: record() }) : ''), [
      ['▶ ' + T('Sprint · 1 ronde'), () => kies(1), T('Ongeveer een minuut'), 'sprint'],
      ['🏆 ' + T('Grand Prix · 3 rondes'), () => kies(3), T('Drie keer rond de stad'), 'grandprix'],
      ['⚙️ ' + T('Instellingen'), instellingenScherm, true, 'instellingen'],
      ['❓ ' + T('Spelregels'), () => regels(titelScherm), true, 'regels'],
    ], { lijst: true })
  }
  function toonLaden(vast) {
    zetToestand('laden')
    spellaag.toon('🏁 HexGL', T('De baan wordt klaargezet.') + '\n' + T('Laden… {n}%', { n: Math.round(laadDeel * 100) }),
      vast ? [[T('Opnieuw proberen'), () => { toonLaden(false); if (window.bkcore && bkcore.hexgl && hexGL) maakKlaar(hexGL.track.lib && hexGL.track.lib.states); else begin() }, undefined, 'opnieuw'], [T('Terug'), titelScherm, true, 'terug']]
        : [[T('Terug'), titelScherm, true, 'terug']], { lijst: true })
  }
  function kies(n) {
    rondes = n
    if (klaar) race(n)
    else { wil = n; toonLaden(false) }
  }
  function instellingenScherm() {
    const aanUit = b => T(b ? 'aan' : 'uit')
    spellaag.toon('⚙️ ' + T('Instellingen'), T('Snel is harder en moeilijker. Een lagere kwaliteit is soepeler op een oudere telefoon.'), [
      [T('Klasse: {k}', { k: T(KLASSE_NAAM[instellingen.klasse]) }), () => { instellingen.klasse = 1 - instellingen.klasse; bewaarInstellingen(); instellingenScherm() }, undefined, 'klasse'],
      [T('Kwaliteit: {k}', { k: T(KWALITEIT_NAAM[instellingen.kwaliteit]) }), () => {
        instellingen.kwaliteit = (instellingen.kwaliteit + 1) % H.KWALITEIT.length; bewaarInstellingen(); instellingenScherm()
        klaar = false; clearTimeout(opnieuwTimer)
        if (window.bkcore && bkcore.hexgl && bkcore.hexgl.HexGL) opnieuwTimer = setTimeout(() => maakKlaar(), 700)   // als je klaar bent met kiezen
      }, undefined, 'kwaliteit'],
      [T('Meters: {k}', { k: aanUit(instellingen.meters) }), () => { instellingen.meters = !instellingen.meters; bewaarInstellingen(); instellingenScherm() }, undefined, 'meters'],
      [T('Terug'), titelScherm, true, 'terug'],
    ], { lijst: true })
  }
  function bewaarInstellingen() {
    instellingenOpslag.bewaar(instellingen)
    if (hexGL) { hexGL.displayHUD = instellingen.meters; if (hexGL.hud) hexGL.hud.visible = instellingen.meters }
  }
  function regels(terug) {
    spellaag.toon('❓ ' + T('Spelregels'), [
      T('Race met je zwevende schip over de baan door de stad. Haal de finish zo snel als je kunt.'),
      T('Telefoon: houd rechts op het scherm je duim neer voor gas. Sturen doe je met je linkerduim: schuif hem opzij. Schuif verder voor de luchtrem in een scherpe bocht.'),
      T('Toetsen: W of ↑ gas, A en D of ← en → sturen, Q en E luchtrem, S of ↓ remmen, Esc pauze, R opnieuw. Een controller werkt ook.'),
      T('Elke keer dat je de rand raakt, kost dat schild. Is het schild op, dan is je schip kapot. Over de versnellingsstroken op de baan ga je sneller.'),
      T('Sprint is 1 ronde, de Grand Prix 3. Hoe sneller je bent, hoe meer punten (1 ronde in 50 seconden is 10.000 punten). In de klasse Snel ga je harder.'),
      T('Gebaseerd op HexGL van Thibaut Despoulain, opgeknapt door Marat Arguinbaev (MIT-licentie). Het schip: Charnel. De baan: Nobiax. Geluid: mu6k, qubodup, kangaroovindaloo, beman87, IFartInUrGeneralDirection en Licson.'),
    ].join('\n\n'), [[T('Terug'), terug, undefined, 'terug']], { lijst: true })
  }

  // ——— de race ———
  function race(n) {
    wil = null; rondes = n
    spellaag.sluit()
    bkcore.touch.release()
    hexGL.difficulty = instellingen.klasse
    hexGL.tweakShipControls()
    hexGL.displayHUD = instellingen.meters
    const [b, h] = maat(); hexGL.resize(b, h)
    zetToestand('race'); eigenPauze = false
    if (hexGL.gameplay) hexGL.reset(rondes)
    else { hexGL.maxLaps = rondes; hexGL.start() }
    if (document.hidden || menuPauze) pauzeer(menuPauze ? 'menu' : 'eigen')
  }
  function opnieuw() {
    if (!hexGL || !klaar) return
    spellaag.sluit(); bkcore.touch.release()
    zetToestand('race'); eigenPauze = false
    hexGL.reset(rondes)
  }
  function pauzeer(waarom) {
    if (toestand !== 'race' || !hexGL) return
    if (waarom === 'menu') menuPauze = true; else eigenPauze = true
    hexGL.setPaused(true); bkcore.touch.release()
    if (eigenPauze) spellaag.toon(T('Pauze'), rondes === 1 ? T('Sprint · 1 ronde') : T('Grand Prix · 3 rondes'), [
      ['▶ ' + T('Verder'), () => verder('eigen'), undefined, 'verder'],
      ['↻ ' + T('Opnieuw'), opnieuw, undefined, 'opnieuw'],
      [T('Menu'), naarMenu, true, 'menu'],
    ], { lijst: true })
  }
  function verder(waarom) {
    if (waarom === 'menu') menuPauze = false; else { eigenPauze = false; spellaag.sluit() }
    if (toestand === 'race' && hexGL && !eigenPauze && !menuPauze) hexGL.setPaused(false)
  }
  function naarMenu() {
    if (hexGL) {
      hexGL.setPaused(true); hexGL.active = false
      bkcore.Audio.stop('bg'); bkcore.Audio.stop('wind'); bkcore.Audio.setDuck(false)
    }
    eigenPauze = false
    titelScherm()
  }
  function onRaceEnd(resultaat, ms, rondeTijden, aantal) {
    zetToestand('einde'); eigenPauze = false
    if (window.bkcore && bkcore.touch) bkcore.touch.release()
    const gefinisht = resultaat === 1 && ms > 0   // Gameplay.results.FINISH
    const wissel = aantal === 1 ? [T('Probeer de Grand Prix'), () => kiesNa(3), true, 'wissel'] : [T('Probeer de sprint'), () => kiesNa(1), true, 'wissel']
    const knoppen = [['↻ ' + T('Nog een keer'), opnieuw, undefined, 'nogeens'], wissel, [T('Menu'), naarMenu, true, 'menu']]
    if (!gefinisht) {
      spellaag.toon('💥 ' + T('Schip kapot'), T('Elke keer dat je de rand raakt, kost dat schild. Rem in scherpe bochten met Q of E, of trek je linkerduim verder opzij.'), knoppen, { lijst: true })
      return
    }
    const pt = H.punten(ms, aantal), oud = record()
    const nieuw = solo && typeof solo.nieuweScore === 'function' ? solo.nieuweScore(pt) : false   // ook naar het scorebord
    if (nieuw) { try { bkcore.Audio.playPB() } catch (e) { } }
    tril(nieuw ? [30, 40, 30, 40, 80] : [30, 40, 30])
    const regelsTekst = [T('Tijd {t} · {n} punten', { t: H.tijdTekst(ms), n: pt.toLocaleString(document.documentElement.lang === 'en' ? 'en' : 'nl') })]
    if (rondeTijden && rondeTijden.length > 1) regelsTekst.push(rondeTijden.map((t, i) => T('Ronde {r}: {t}', { r: i + 1, t: H.tijdTekst(t) })).join('\n'))
    if (Math.max(oud, pt)) regelsTekst.push(T('Record {n}', { n: Math.max(oud, pt) }))
    spellaag.toon(nieuw ? T('🏆 Nieuw record: {n}!', { n: pt }) : '🏁 ' + T('Gefinisht!'), regelsTekst.join('\n'), knoppen, { lijst: true })
  }
  function kiesNa(n) { rondes = n; opnieuw() }

  // ——— pauze, toetsen, maat ———
  const opPauze = e => { if (e.detail && e.detail.aan) pauzeer('menu'); else verder('menu') }
  window.addEventListener('fibro-spel-pauze', opPauze)
  const opZicht = () => { if (document.hidden) pauzeer('eigen') }
  document.addEventListener('visibilitychange', opZicht)
  const toets = e => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (toestand === 'race' && !eigenPauze) { pauzeer('eigen'); e.preventDefault() }
      else if (toestand === 'race' && eigenPauze) { verder('eigen'); e.preventDefault() }
      return
    }
    if (e.code === 'KeyR' && (toestand === 'race' || toestand === 'einde')) { e.preventDefault(); opnieuw(); return }
    if (e.code === 'Enter' && !e.repeat && toestand === 'titel' && (!document.activeElement || document.activeElement === document.body)) { e.preventDefault(); kies(1) }
  }
  window.addEventListener('keydown', toets)
  const volger = volgMaat(doos, m => { if (hexGL && klaar) hexGL.resize(Math.max(100, Math.round(m.breed)), Math.max(100, Math.round(m.hoog))) })
  // opruimen als het spel dichtgaat
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); dicht = true; clearTimeout(opnieuwTimer); clearTimeout(vastTimer)
    try { if (hexGL) hexGL.dispose(); bkcore.Audio.stop('bg'); bkcore.Audio.stop('wind') } catch (e) { }
    if (losTouch) losTouch()
    volger.stop()
    window.removeEventListener('fibro-spel-pauze', opPauze); document.removeEventListener('visibilitychange', opZicht); window.removeEventListener('keydown', toets)
  }, 1000)

  titelScherm()
  begin()

  // voor de browsertest
  window.__hexgl = {
    H, toestand: () => toestand, klaar: () => klaar, hexGL: () => hexGL, rondes: () => rondes, instellingen: () => ({ ...instellingen }),
    pauze: () => ({ eigen: eigenPauze, menu: menuPauze, hexgl: !!(hexGL && hexGL.paused) }),
    einde: (ms, gefinisht = true, aantal = rondes) => { if (hexGL) { hexGL.active = false } onRaceEnd(gefinisht ? 1 : 2, ms, [ms], aantal) },
  }
}
