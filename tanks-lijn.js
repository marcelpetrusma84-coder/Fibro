// tanks-lijn.js (31 dec 2026, dusty van Tweakers) - Tanks of Freedom met een vriend: wie mag wat zien, en wat mag de ander doen.
//
// In gewone woorden: na elke zet ging het hele veld naar de ander, dus ook wat er in de mist stond. Nu houdt speler 1 het
// echte veld bij (delerkanaal.js). De ander krijgt alleen wat zijn eigen eenheden en gebouwen kunnen zien, en stuurt alleen
// wat hij wil doen (een stap). Van wie een gebouw is, ziet iedereen: dat staat ook op het scherm. Alles hier is zonder scherm.
//
//   geheim.verberg(spel)        wat speler 2 mag zien: geen eenheden in de mist, niet de AP van de ander, niet wat hij maakte
//   doeStap(spel, wie, stap)    voert een stap van speler `wie` (1 of 2) uit op een kopie en geeft die terug, of null als het
//                               niet mag. Een stap: S.zetBericht(zet), of { soort: 'einde' }. In `gebeurd` staat dan één
//                               { voor: [blauw, rood] }: wat blauw en wat rood ervan ziet (null = niets). Zo'n blik is
//                               { soort: 'beweeg', wie, u, punten: [{ x, y } | null (in de mist), ...] }, { soort: 'aanval', wie, u, d, uit },
//                               { soort: 'inname', wie, u, gebouw, binnen } of { soort: 'maak', wie, u }
//   blik(spel, p)               de blik van kleur p uit `gebeurd` (bij speler 2 staat zijn eigen blik er al), of null
//   merkt(oud, nieuw)           ziet speler 2 iets van deze stap? Zo niet, dan hoort hij er ook niets van
//   geldigeStand(spel)          kan dit een stand van speler 1 zijn? (alleen echte getallen en soorten)
//   aanZet(spel)                1 of 2, of 0 als het klaar is;  kleurVan(spel, wie): 0 = blauw, 1 = rood
//   pakIn(spel)                 de stand zonder de grond (die staat al in de kaart); S.uitpakken doet hem er weer in
import * as S from './tanks.js?v=1'

const kopie = x => JSON.parse(JSON.stringify(x))
const heel = Number.isInteger, getal = Number.isFinite, isKleur = p => p === 0 || p === 1
export const pakIn = ({ grond, ...rest }) => rest
export const kleurVan = (s, wie) => (s.blauw === wie - 1 ? 0 : 1)
export const aanZet = s => (!s || s.afgelopen ? 0 : (s.speler === 0 ? s.blauw : 1 - s.blauw) + 1)
export const blik = (s, p) => { const g = (s.gebeurd || [])[0]; return (g && (g.voor ? g.voor[p] : g)) || null }

export const geheim = {
  verberg(s) {
    const k = kopie(pakIn(s)), p = kleurVan(s, 2), hij = 1 - p, z = S.zicht(s, p), b = blik(k, p)
    if (k.mist) k.eenheden = k.eenheden.filter(u => u.speler === p || z.has(u.x + ',' + u.y))
    k.ap[hij] = 0; k.stats[hij].gemaakt = 0; k.volgnr = 0
    k.gebeurd = b ? [b] : []
    return k
  },
  eigen: () => 1,      // alles wat hij mag zien, zit al in de stand
  met: s => s,
}
export const merkt = (oud, nieuw) => JSON.stringify(geheim.verberg({ ...oud, gebeurd: [] })) !== JSON.stringify(geheim.verberg(nieuw))

export function doeStap(s, wie, stap) {
  if (!stap || typeof stap !== 'object' || aanZet(s) !== wie) return null
  const k = S.uitpakken(kopie(pakIn(s)))
  if (!k) return null
  if (stap.soort === 'einde') { S.eindeBeurt(k); k.gebeurd = []; return pakIn(k) }
  if (!['beweeg', 'aanval', 'inname', 'maak'].includes(stap.soort) || (stap.soort === 'beweeg' && !(heel(stap.x) && heel(stap.y)))) return null
  const z = S.zetUitBericht(k, stap)
  if (!z) return null
  const ik = k.speler, zicht = [0, 1].map(p => S.zicht(k, p)), ziet = (p, q) => p === ik || !k.mist || zicht[p].has(q.x + ',' + q.y)
  const u = z.eenheid && { ...z.eenheid }, d = z.doel && { ...z.doel }, uit = S.doeZet(k, z)
  if (!uit) return null
  if (stap.soort === 'beweeg') { const [a, b] = [{ x: u.x, y: u.y }, ...uit].slice(-2); z.eenheid.links = !(b.x < a.x || b.y > a.y) }   // waar kijkt hij heen?
  k.gebeurd = [{ voor: [0, 1].map(p => {
    if (stap.soort === 'beweeg') {
      const punten = []
      for (const q of [{ x: u.x, y: u.y }, ...uit]) { const n = ziet(p, q) ? { x: q.x, y: q.y } : null; if (n || (punten.length && punten.at(-1))) punten.push(n) }
      if (punten.length && !punten.at(-1)) punten.pop()
      return punten.length ? { soort: 'beweeg', wie: ik, u: { ...u, ...punten[0], ap: p === ik ? u.ap : 0 }, punten } : null
    }
    if (stap.soort === 'aanval') return ziet(p, u) || ziet(p, d) ? { soort: 'aanval', wie: ik, u, d, uit: { schade: uit.schade, dood: uit.dood, terug: uit.terug, aanvallerDood: uit.aanvallerDood } } : null
    if (stap.soort === 'inname') return ziet(p, z.gebouw) ? { soort: 'inname', wie: ik, u: ziet(p, u) ? u : null, gebouw: z.gebouw.id, binnen: uit.binnen } : null
    return ziet(p, uit) ? { soort: 'maak', wie: ik, u: { ...uit } } : null
  }) }]
  return pakIn(k)
}

const isEenheid = u => !!u && heel(u.id) && S.EENHEID[u.soort] !== undefined && heel(u.soort) && isKleur(u.speler) && heel(u.x) && heel(u.y) && [u.leven, u.ap, u.aanvallen, u.gedood].every(getal)
const isPunt = q => !!q && heel(q.x) && heel(q.y)
const isBlik = g => !!g && isKleur(g.wie) && ({
  beweeg: () => isEenheid(g.u) && Array.isArray(g.punten) && g.punten.length > 0 && isPunt(g.punten[0]) && g.punten.every(q => q === null || isPunt(q)),
  aanval: () => isEenheid(g.u) && isEenheid(g.d) && !!g.uit && getal(g.uit.schade) && getal(g.uit.terug),
  inname: () => (g.u === null || isEenheid(g.u)) && heel(g.gebouw),
  maak: () => isEenheid(g.u),
}[['beweeg', 'aanval', 'inname', 'maak'].includes(g.soort) ? g.soort : ''] || (() => false))()
export function geldigeStand(s) {
  if (!s || typeof s !== 'object' || ![s.eenheden, s.gebouwen, s.stats, s.ap, s.gebeurd].every(Array.isArray)) return false
  const kaart = S.KAARTEN.find(k => k.id === s.kaart)
  return !!kaart && s.w === kaart.w && s.h === kaart.h && [s.blauw, s.speler].every(isKleur) && getal(s.beurt) && typeof s.afgelopen === 'boolean'
    && (s.winnaar === null || isKleur(s.winnaar)) && (s.opgegeven === undefined || isKleur(s.opgegeven)) && s.ap.length === 2 && s.ap.every(getal)
    && s.stats.length === 2 && s.stats.every(t => t && [t.gedood, t.verloren, t.ingenomen, t.gemaakt].every(getal)) && s.eenheden.every(isEenheid)
    && s.gebouwen.every(b => b && heel(b.id) && heel(b.soort) && S.GEBOUW[b.soort] !== undefined && [-1, 0, 1].includes(b.speler) && isPunt(b) && (b.spawn === null || isPunt(b.spawn)))
    && s.gebeurd.length <= 1 && s.gebeurd.every(isBlik)
}
