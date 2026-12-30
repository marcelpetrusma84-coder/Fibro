// sudoku-worker.js - maakt een nieuwe sudoku los van het scherm (24 dec 2026). Zo blijft het bord soepel reageren,
// ook als een "Heel moeilijk"-puzzel op een trage telefoon een paar seconden rekenwerk is. Zie sudoku.js.
import { maakPuzzel } from './sudoku.js?v=1'
import { rng, seedUit } from './zaadje.js?v=1'

self.onmessage = ({ data }) => {
  const { id, niveau, dag } = data || {}
  let uit = null
  // dag: de Puzzel van de dag, voor iedereen dezelfde
  try { uit = dag ? maakPuzzel(niveau, rng(seedUit(dag))) : maakPuzzel(niveau) } catch (e) { uit = null }
  self.postMessage({ id, uit })
}
