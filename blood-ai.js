// Shared, reversible AI boundary for exactly four games. UI and game rules stay authoritative.
import { BLOOD_AI } from './blood/ai/config.js?v=1'
let engine = null
let loadError = null
if (Object.values(BLOOD_AI).some(Boolean)) {
  try { engine = await import('./blood/ai/bridge.js?v=1') }
  catch (error) { loadError = error; console.warn('Blood AI kon niet laden; bestaande computerspelers blijven actief.', error) }
}
export const bloodBeschikbaar = spel => Boolean(BLOOD_AI[spel] && engine)
export const bloodStatus = () => ({ versie: engine?.BLOOD_VERSION ?? null, spellen: { ...BLOOD_AI }, fout: loadError?.message ?? null })
export const zoekBlood = opties => engine.search(opties)
export const besteZetBlood = (stand, speler, opties) => engine.turn(stand, speler, opties)
export const rangschikBlood = (scores, grens, strikt) => engine.rank(scores, grens, strikt)
export const aanvalBlood = (...args) => engine.attack(...args)
export const bewegingBlood = (...args) => engine.movement(...args)
export const wervingBlood = (...args) => engine.recruitment(...args)
