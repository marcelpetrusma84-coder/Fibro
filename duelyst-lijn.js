// duelyst-lijn.js (31 dec 2026, dusty van Tweakers) - OpenDuelyst met een vriend: wie mag wat zien, en wat mag de ander doen.
//
// In gewone woorden: OpenDuelyst stuurde na elke zet de hele stand naar de ander, dus ook je hand, allebei de decks op
// volgorde en het zaadje van het toeval. Nu houdt speler 1 de echte stand bij (delerkanaal.js). De ander krijgt een stand met
// dichte kaarten ('?') plus zijn eigen hand, en stuurt alleen wat hij wil doen (een stap). Alles hier is zonder scherm.
//
//   geheim.verberg(spel)            wat over de lijn mag: handen en decks dicht, geen zaadje, geen getrokken kaarten
//   geheim.eigen(spel, wie)         wat alleen speler `wie` (1 of 2) krijgt: zijn hand, en zijn deck op alfabet (niet op volgorde)
//   geheim.met(spel, wie, eigen)    bij die speler zelf: zijn eigen kaarten er weer in
//   doeStap(spel, wie, stap)        voert een stap uit op een kopie en geeft die terug (gebeurd = wat er gebeurde), of null als
//                                   het niet mag. Een stap: een zet uit duelyst.js ({ soort: 'speel' | 'aanval' | 'loop' |
//                                   'vervang', ... }), { soort: 'omruilen', weg: [0, 2] } of { soort: 'einde' }
//   geldigeStand(spel, wie)         kan dit een stand zijn voor speler `wie`? (alleen echte kaarten en getallen)
//   aanZet(spel)                    1 of 2 (ook bij het omruilen: eerst speler 1), of 0 als het klaar is
//   maakBewaarplek()                speler 1 bewaart de echte stand op zijn eigen toestel: opent hij het spel opnieuw, dan
//                                   gaat het potje verder. bewaar({ staat, nr, spelId }) en haalOp(spelId); de laatste 3.
import * as S from './duelyst.js?v=1'
import { KAARTEN } from './duelyst-kaarten.js?v=1'
import { DICHT } from './kaarten-motor.js?v=1'
import { maakPotje } from './potje.js?v=1'

const kopie = x => JSON.parse(JSON.stringify(x))
const dicht = lijst => lijst.map(() => DICHT)
const STIL = ['trek', 'verbrand', 'vervang']   // welke kaart het was, gaat de ander niets aan

export const geheim = {
  verberg(s) {
    const k = kopie(s)
    k.zaad = 0
    for (const p of k.spelers) { p.hand = dicht(p.hand); p.deck = dicht(p.deck); p.vast = [] }
    k.gebeurd = (k.gebeurd || []).map(g => (STIL.includes(g.soort) ? { soort: g.soort, speler: g.speler } : g))
    return k
  },
  eigen(s, wie) { const p = s.spelers[wie - 1]; return { hand: p.hand.slice(), vast: p.vast.slice(), deck: p.deck.slice().sort() } },
  met(s, wie, eigen) {
    if (!s || !Array.isArray(s.spelers) || !eigen || ![eigen.hand, eigen.vast, eigen.deck].every(Array.isArray)) return s
    return { ...s, spelers: s.spelers.map((p, i) => (i === wie - 1 ? { ...p, hand: eigen.hand.slice(), vast: eigen.vast.slice(), deck: eigen.deck.slice() } : p)) }
  },
}

export function aanZet(s) {
  if (!s || s.winnaar !== null) return 0
  if (s.fase === 'omruilen') return !s.omgeruild[0] ? 1 : !s.omgeruild[1] ? 2 : 0
  return s.aan + 1
}

const heel = v => v === undefined || Number.isInteger(v)
export function doeStap(s, wie, stap) {
  if (!stap || typeof stap !== 'object' || aanZet(s) !== wie) return null
  const p = wie - 1, k = kopie(s); k.gebeurd = []
  let goed = false
  if (stap.soort === 'omruilen') goed = k.fase === 'omruilen' && Array.isArray(stap.weg) && stap.weg.length <= 2 && stap.weg.every(Number.isInteger) && S.omruilen(k, p, stap.weg)
  else if (k.fase !== 'spel') return null
  else if (stap.soort === 'einde') goed = S.eindeBeurt(k)
  else if (['speel', 'aanval', 'loop', 'vervang'].includes(stap.soort)) {
    const { soort, index, id, x, y, x2, y2, x3, y3 } = stap
    const mag = soort === 'speel' ? index === 'bloed' || Number.isInteger(index) : soort === 'vervang' ? Number.isInteger(index) : Number.isInteger(id)
    goed = mag && [id, x, y, x2, y2, x3, y3].every(heel) && S.doeZet(k, p, { soort, index, id, x, y, x2, y2, x3, y3 })
  }
  return goed ? k : null
}

const kaart = id => typeof id === 'string' && Object.hasOwn(KAARTEN, id)
const getal = Number.isFinite, wieIs = p => p === 0 || p === 1
export function geldigeStand(s, wie) {
  if (!s || typeof s !== 'object' || !['omruilen', 'spel'].includes(s.fase) || !wieIs(s.aan) || !getal(s.beurt) || !(s.winnaar === null || wieIs(s.winnaar))) return false
  if (![s.spelers, s.eenheden, s.bronnen, s.kruip, s.omgeruild, s.stats, s.doden, s.tijdelijk, s.gebeurd].every(Array.isArray) || s.spelers.length !== 2 || s.stats.length !== 2) return false
  const mag = i => (i === wie - 1 ? kaart : id => id === DICHT)
  return s.spelers.every((p, i) => p && S.GENERAALS[p.leger] && kaart(p.generaal) && KAARTEN[p.generaal].generaal && [p.mana, p.maxMana, p.eigenBeurten, p.vervangen].every(getal)
      && [p.hand, p.deck, p.vast, p.mods, p.spreuken, p.artefacten].every(Array.isArray) && p.hand.length <= 6 && p.hand.every(mag(i)) && p.deck.every(mag(i)) && p.vast.every(kaart)
      && p.artefacten.every(a => a && kaart(a.id) && getal(a.duur)))
    && s.eenheden.every(e => e && getal(e.id) && kaart(e.kaart) && wieIs(e.speler) && [e.x, e.y].every(Number.isInteger) && S.opVeld(e.x, e.y) && Array.isArray(e.mods) && getal(e.schade))
    && s.gebeurd.every(g => g && typeof g.soort === 'string' && (g.kaart === undefined || kaart(g.kaart)))
}

export function maakBewaarplek(sleutel = 'fibro_duelyst_vriend') {
  const kast = maakPotje(sleutel, { geldig: l => Array.isArray(l) && l.every(p => p && p.staat && getal(p.nr) && getal(p.spelId)) })
  return {
    bewaar: ({ staat, nr, spelId }) => kast.bewaar([{ staat, nr, spelId }, ...(kast.lees() || []).filter(p => p.spelId !== spelId)].slice(0, 3)),
    haalOp: spelId => (kast.lees() || []).find(p => p.spelId === spelId) || null,
  }
}
