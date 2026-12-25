// hexgl.js - de rekenregels van HexGL 🏁 in Stekky (25 dec 2026, Marcel), zonder scherm (zodat een Node-test ze kan
// nalopen). Het spel zelf (de 3D-race) is HexGL van Thibaut Despoulain (MIT), in de opgeknapte versie van Marat
// Arguinbaev (github.com/marginsystems/HexGL, MIT); dat staat bijna ongewijzigd in vendor/hexgl/ (zie BIBLIOTHEKEN.txt).
// Het scherm eromheen (start, regels, menu, eind, scorebord) is hexgl-ui.js.
//
//   punten(ms, rondes)   een gefinishte race in punten: hoe sneller, hoe meer. 1 ronde in 50 seconden = 10.000 punten,
//                        3 rondes in 150 seconden ook (zo passen de sprint en de Grand Prix op één scorebord).
//   tijdTekst(ms)        0:52,31
//   RACES                sprint (1 ronde) en grandprix (3 rondes)
//   KLASSEN              rustig (Casual: trager, het schild gaat minder snel stuk) en snel (Pro)
//   KWALITEIT            laag, middel, hoog, ultra (de 3D-beelden); beginInstellingen() kiest middel op een telefoon
//   leesInstellingen(o)  een bewaarde instelling nakijken (onbekend = de standaard)
//   SCRIPTS              de bestanden van HexGL, in de volgorde waarin ze geladen moeten worden
export const RACES = { sprint: 1, grandprix: 3 }
export const KLASSEN = ['rustig', 'snel']
export const KWALITEIT = ['laag', 'middel', 'hoog', 'ultra']
export const MAX_TIJD = 30 * 60 * 1000   // langer dan een half uur over een race telt niet

export function punten(ms, rondes = 1) {
  ms = Number(ms); rondes = Number(rondes)
  if (!(ms > 0) || ms > MAX_TIJD || !(rondes >= 1)) return 0
  return Math.round(5e8 * rondes / ms)
}

export function tijdTekst(ms) {
  const t = Math.max(0, Math.round(Number(ms) || 0))
  const m = Math.floor(t / 60000), s = Math.floor((t % 60000) / 1000), c = Math.floor((t % 1000) / 10)
  return m + ':' + String(s).padStart(2, '0') + ',' + String(c).padStart(2, '0')
}

export function beginInstellingen({ aanraak = false } = {}) {
  return { kwaliteit: aanraak ? 1 : 3, klasse: 0, meters: true }
}

export function leesInstellingen(o, standaard = beginInstellingen()) {
  const s = { ...standaard }
  if (o && typeof o === 'object') {
    if (Number.isInteger(o.kwaliteit) && o.kwaliteit >= 0 && o.kwaliteit < KWALITEIT.length) s.kwaliteit = o.kwaliteit
    if (o.klasse === 0 || o.klasse === 1) s.klasse = o.klasse
    if (typeof o.meters === 'boolean') s.meters = o.meters
  }
  return s
}

// Vanaf deze map (hexgl.js staat in de hoofdmap). De ?v=1 wordt bij het online zetten een vingerafdruk (bouw-site.mjs).
export const SCRIPTS = [
  './vendor/hexgl/libs/Three.dev.js?v=1',
  './vendor/hexgl/libs/ShaderExtras.js?v=1',
  './vendor/hexgl/libs/postprocessing/EffectComposer.js?v=1',
  './vendor/hexgl/libs/postprocessing/RenderPass.js?v=1',
  './vendor/hexgl/libs/postprocessing/BloomPass.js?v=1',
  './vendor/hexgl/libs/postprocessing/ShaderPass.js?v=1',
  './vendor/hexgl/libs/postprocessing/MaskPass.js?v=1',
  './vendor/hexgl/bkcore.coffee/controllers/OrientationController.js?v=1',
  './vendor/hexgl/bkcore.coffee/controllers/GamepadController.js?v=1',
  './vendor/hexgl/bkcore.coffee/Timer.js?v=1',
  './vendor/hexgl/bkcore.coffee/ImageData.js?v=1',
  './vendor/hexgl/bkcore.coffee/Utils.js?v=1',
  './vendor/hexgl/bkcore/threejs/RenderManager.js?v=1',
  './vendor/hexgl/bkcore/threejs/Shaders.js?v=1',
  './vendor/hexgl/bkcore/threejs/Particles.js?v=1',
  './vendor/hexgl/bkcore/threejs/Loader.js?v=1',
  './vendor/hexgl/bkcore/Audio.js?v=1',
  './vendor/hexgl/bkcore/Touch.js?v=1',
  './vendor/hexgl/bkcore/hexgl/HUD.js?v=1',
  './vendor/hexgl/bkcore/hexgl/RaceData.js?v=1',
  './vendor/hexgl/bkcore/hexgl/ShipControls.js?v=1',
  './vendor/hexgl/bkcore/hexgl/ShipEffects.js?v=1',
  './vendor/hexgl/bkcore/hexgl/CameraChase.js?v=1',
  './vendor/hexgl/bkcore/hexgl/Gameplay.js?v=1',
  './vendor/hexgl/bkcore/hexgl/tracks/Cityscape.js?v=1',
  './vendor/hexgl/bkcore/hexgl/HexGL.js?v=1',
]

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
