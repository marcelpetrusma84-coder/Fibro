// timbertopple.js (1 jan 2027, Marcel) - TimberTopple 🪵: de punten, zonder scherm.
// Het spel zelf staat in vendor/timbertopple/ (eigen spel van Marcel, geen overgenomen spel). Het telt in Omvallen wat je
// ontdekte en versloeg; dit rekent het om naar punten voor het scorebord. Elk avontuur (wereld) telt apart.
export const PUNTEN = { plek: 50, worm: 5, skelet: 10, skeletridder: 15, ridder: 15, draak: 200, reus: 200 }
export const punten = tel => Object.entries(PUNTEN).reduce((s, [k, p]) => { const n = Math.floor(Number(tel && tel[k])); return s + (n > 0 && Number.isFinite(n) ? n * p : 0) }, 0)
// Alleen spelen: er is geen computerspeler (studio-spellen.js vraagt erom).
export const bot = () => ({ ontvang() { }, stop() { } })
