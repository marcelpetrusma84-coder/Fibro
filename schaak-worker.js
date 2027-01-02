// Keep the search off the UI thread so gestures and animations stay responsive.
import * as Schaak from './schaak.js?v=95'
const engine = import('./solo-bord.js?v=4')

self.onmessage = async ({ data: { staat, niveau } }) => {
  const { schaakKies } = await engine
  self.postMessage(schaakKies(Schaak, staat, niveau))
}
