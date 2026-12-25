// effecten.js - korte effecten op een canvas: zwevende getallen (-3, +2), flitsen, ontploffingen (25 dec 2026, Marcel;
// samengevoegd uit Tanks of Freedom, OpenDuelyst, Edelmijn en Elematter, die elk een eigen lijstje bijhielden).
//
//   const fx = maakEffecten({ nu })          nu() = de tijd in ms (standaard performance.now)
//   fx.voeg({ soort, duur, ... })            een effect erbij (begint nu; met wacht: ms later)
//   fx.getal(x, y, tekst, kleur, { duur, hoogte, grootte })   een zwevend getal (gaat omhoog en vervaagt)
//   fx.teken(g, tekenaars)                   teken alles; tekenaars = { <soort>: (g, effect, fase 0..1) => {} }.
//                                            'getal' tekent hij zelf (zwevendGetal); '*' = voor elke andere soort.
//                                            Wat klaar is, gaat weg.
//   fx.bezig()  is er nog iets te zien (dan moet je nog tekenen);  fx.leeg()  alles weg
//   zwevendGetal(g, e, fase)                 los te gebruiken: tekst met een zwarte rand, omhoog en vervagend
export function zwevendGetal(g, e, fase) {
  const grootte = e.grootte || 16, hoogte = e.hoogte ?? grootte * 1.6
  g.save()
  g.font = `900 ${Math.round(grootte)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.lineWidth = Math.max(2, grootte / 5); g.strokeStyle = '#000'; g.lineJoin = 'round'
  g.globalAlpha = 1 - Math.max(0, fase - 0.6) / 0.4
  const y = e.y - fase * hoogte
  g.strokeText(e.tekst, e.x, y); g.fillStyle = e.kleur || '#fff'; g.fillText(e.tekst, e.x, y)
  g.restore()
}
export function maakEffecten({ nu = () => performance.now() } = {}) {
  let lijst = []
  return {
    voeg(e) { const t = nu() + (e.wacht || 0); const f = { duur: 600, ...e, begin: t, eind: t + (e.duur || 600) }; lijst.push(f); return f },
    getal(x, y, tekst, kleur, o = {}) { return this.voeg({ soort: 'getal', x, y, tekst: String(tekst), kleur, duur: 900, ...o }) },
    teken(g, tekenaars = {}) {
      const t = nu()
      lijst = lijst.filter(e => t < e.eind)
      for (const e of lijst) {
        const fase = (t - e.begin) / (e.eind - e.begin)
        if (fase < 0) continue
        const f = tekenaars[e.soort] || (e.soort === 'getal' ? zwevendGetal : tekenaars['*'])
        if (f) f(g, e, fase)
      }
    },
    bezig: () => lijst.length > 0,
    leeg() { lijst = [] },
    get lijst() { return lijst },
  }
}
