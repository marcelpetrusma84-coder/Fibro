// hexgl-soepel.js (30 dec 2026, Marcel) - merken dat een telefoon moeite heeft met HexGP 🏁, en dan het beeld lager zetten.
//
//   maakSoepel({ trede, zet, opMinimum })   kijkt tijdens het rijden hoe lang elk beeld duurt
//     .beeld(nu)    bij elk getekend beeld (nu in milliseconden)
//     .rust(nu)     even niet meten (begin van een race, na een pauze)
//   Loopt het een paar tellen achter elkaar onder ongeveer 36 beelden per tel, dan gaat het beeld een trede minder scherp: meteen,
//   zonder dat de race stopt. Helpt dat niet (een telefoon in de spaarstand tekent nooit meer dan 30 beelden per tel, wat je ook
//   doet), dan komt de scherpte terug en laat hij het zo. Is het op de laagste trede nog te traag, dan roept hij opMinimum aan:
//   het spel kiest dan voor de volgende keer een lagere kwaliteit.
//
//   maakWaakhond(potje, nu)   onthoudt dat het spel bezig is; is dat er bij de volgende start nog, dan is de pagina vastgelopen
//     .aan() .uit()           bezig met laden of rijden, en netjes klaar (of de app is even weg)
//     .vastgelopen()          true = de vorige keer ging het mis (een keer; daarna is het vergeten)
export const SCHERPTE = [1, 0.75, 0.55]   // hoeveel puntjes breed en hoog, per trede
export const TRAAG_MS = 28                // langer dan dit per beeld is te traag
export const VENSTER = 2000               // zo lang kijken we per keer
export const LAADTIJD = 25000             // duurt het laden langer en is het nog niet op 60%, dan verder met de kleine plaatjes

export function maakSoepel({ trede = 0, zet = () => {}, opMinimum = () => {} } = {}) {
  let vorige = null, som = 0, aantal = 0, groot = 0, traag = 0, stilTot = 0, proef = null, klaar = false, gemeld = false
  const leeg = () => { som = 0; aantal = 0 }
  function naar(t, nu) { trede = t; zet(t); leeg(); traag = 0; vorige = null; stilTot = nu + 1200 }
  function venster(ms, nu) {   // ms = hoe lang een beeld in dit venster gemiddeld duurde
    if (proef) {   // hielp de vorige trede?
      const { voor, van } = proef; proef = null
      if (ms > voor * 0.88) { klaar = true; naar(van, nu); return }
    }
    traag = ms > TRAAG_MS ? traag + 1 : 0
    if (traag < 2) return
    if (trede < SCHERPTE.length - 1) { proef = { voor: ms, van: trede }; naar(trede + 1, nu) }
    else if (!gemeld) { gemeld = true; opMinimum() }
  }
  return {
    trede: () => trede,
    rust(nu) { vorige = null; leeg(); traag = 0; stilTot = nu + 1500 },
    beeld(nu) {
      if (klaar) return
      const d = vorige === null ? null : nu - vorige; vorige = nu
      if (d === null || nu < stilTot) return
      if (d > 700) { if (++groot < 4) { leeg(); return } } else groot = 0   // een losse hapering (een melding, een pauze) telt niet
      som += d; aantal++
      if (som < VENSTER) return
      const ms = som / aantal; leeg(); venster(ms, nu)
    },
  }
}

export function maakWaakhond(potje, nu = () => Date.now()) {
  return {
    aan() { potje.bewaar(nu()) },
    uit() { potje.wis() },
    vastgelopen() { const t = Number(potje.lees()); potje.wis(); return t > 0 && nu() - t < 15 * 60000 },
  }
}
