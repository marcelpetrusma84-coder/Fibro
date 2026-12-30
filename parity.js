// parity.js - de spelregels van Parity (24 dec 2026, Marcel). Hoort bij parity-ui.js (het scherm) en parity-levels.js.
//
// Overgenomen uit "Parity" van Abe Fehr (https://github.com/abejfehr/parity, scripts/modules/Board.js, MIT-licentie;
// de volledige licentietekst staat in de kop van parity-levels.js): een bord van 3 x 3 getallen, één vakje is gekozen;
// verplaats je de keuze, dan krijgt het vakje waar je naartoe gaat er 1 bij (een zwart vakje: 1 eraf). Alle negen
// gelijk = level gehaald. Omgezet naar een module zonder scherm, zodat het in Node te testen is.
//
//   level(n)                 het spel aan het begin van level n (1 tot en met 100)
//   stap(spel, richting)     'links', 'rechts', 'boven' of 'onder'; geeft een nieuw spel terug (of hetzelfde als je
//                            tegen de rand loopt), met spel.laatste = { x, y, waarde }
//   naar(spel, x, y)         hetzelfde, maar dan door op een vakje ernaast te tikken (anders: hetzelfde spel)
//   gehaald(spel)            zijn alle negen gelijk?
//   oplossing(spel)          de kortste weg vanaf hier (voor de hint); null = zo lukt het niet meer
//   sterren(hulp)            3, 2 of 1 ster (hulp = hoe vaak je opnieuw begon of een hint vroeg)
//   speelOplossing(n)        speelt de oplossing van het origineel na (voor de test); null als er geen is
import { LEVELS } from './parity-levels.js?v=1'

export const AANTAL = LEVELS.length
export const MAAT = 3
export const ZWART_VANAF = LEVELS.findIndex(l => l[1]) + 1     // het eerste level met zwarte vakjes (51)
export const RICHTINGEN = { links: { x: -1, y: 0 }, rechts: { x: 1, y: 0 }, boven: { x: 0, y: -1 }, onder: { x: 0, y: 1 } }
const LETTER = { l: 'links', r: 'rechts', u: 'boven', d: 'onder' }

export function level(n) {
  const l = LEVELS[n - 1]
  if (!l) return null
  const [getallen, kleuren, x, y] = l
  return { nummer: n, getallen: getallen.slice(), zwart: [...Array(9)].map((_, i) => kleuren[i] === 'b'), x, y, stappen: 0, laatste: null }
}

export const waarde = (spel, x, y) => spel.getallen[y * MAAT + x]
export const isZwart = (spel, x, y) => spel.zwart[y * MAAT + x]
export const gehaald = (spel) => spel.getallen.every(g => g === spel.getallen[0])

export function stap(spel, richting) {
  const v = RICHTINGEN[richting]
  if (!v || gehaald(spel)) return spel
  const x = spel.x + v.x, y = spel.y + v.y
  if (x < 0 || x >= MAAT || y < 0 || y >= MAAT) return spel
  const i = y * MAAT + x
  const getallen = spel.getallen.slice()
  getallen[i] += spel.zwart[i] ? -1 : 1
  return { ...spel, getallen, x, y, stappen: spel.stappen + 1, laatste: { x, y, waarde: getallen[i] } }
}

// Tikken op een vakje direct naast de keuze (niet schuin) = daarheen stappen.
export function naar(spel, x, y) {
  const dx = x - spel.x, dy = y - spel.y
  if (Math.abs(dx) + Math.abs(dy) !== 1) return spel
  return stap(spel, dx === 1 ? 'rechts' : dx === -1 ? 'links' : dy === 1 ? 'onder' : 'boven')
}

export function speelOplossing(n) {
  const l = LEVELS[n - 1]
  if (!l || !l[4]) return null
  let s = level(n)
  for (const c of l[4]) s = stap(s, LETTER[c])
  return s
}

// ---- de hint (30 dec 2026) ----
// Vanaf waar je nu staat: de kortste weg naar negen gelijke getallen, als rij richtingen. null = zo lukt het niet meer
// (een getal is al te hoog). undefined = niet gevonden binnen de zoektijd (dan weten we het niet).
// Hoe: kies het eindgetal V. Dan staat vast hoe vaak je elk vakje nog moet raken. Je wisselt bij elke stap van "kleur" (als
// op een dambord), dus het aantal stappen op de ene en de andere kleur mag hoogstens 1 schelen. Daardoor blijven er maar een
// paar eindgetallen over. Voor elk daarvan zoeken we de weg, en stoppen vroeg als een vakje niet meer genoeg buren heeft.
const BUREN = [...Array(9)].map((_, i) => Object.entries(RICHTINGEN).map(([r, v]) => ({ r, x: i % MAAT + v.x, y: Math.floor(i / MAAT) + v.y }))
  .filter(b => b.x >= 0 && b.x < MAAT && b.y >= 0 && b.y < MAAT).map(b => ({ r: b.r, i: b.y * MAAT + b.x })))
export function oplossing(spel, maxKnopen = 400000) {
  if (gehaald(spel)) return []
  const g = spel.getallen, zw = spel.zwart, laag = Math.min(...g), hoog = Math.max(...g), hier = spel.y * MAAT + spel.x
  const doelen = []
  for (let V = laag - 40; V <= hoog + 40; V++) {
    const c = g.map((w, i) => (zw[i] ? w - V : V - w))
    if (c.some(n => n < 0)) continue
    let zelfde = 0, ander = 0
    c.forEach((n, i) => { if ((i + hier) % 2 === 0) zelfde += n; else ander += n })
    if (ander - zelfde !== 0 && ander - zelfde !== 1) continue
    doelen.push({ c, som: zelfde + ander })
  }
  doelen.sort((a, b) => a.som - b.som)
  let knopen = 0, op = false
  for (const { c, som } of doelen) {
    const dood = new Set(), weg = []
    const zoek = (i, over) => {
      if (!over) return true
      if (++knopen > maxKnopen) { op = true; return false }
      const k = c.join() + '|' + i
      if (dood.has(k)) return false
      // een vakje kan nooit vaker geraakt worden dan je op zijn buren staat (plus één keer als je er nu naast staat)
      for (let j = 0; j < 9; j++) if (c[j]) { let n = 0; for (const b of BUREN[j]) n += c[b.i] + (b.i === i ? 1 : 0); if (n < c[j]) { dood.add(k); return false } }
      for (const b of BUREN[i].slice().sort((p, q) => c[q.i] - c[p.i])) {
        if (!c[b.i]) continue
        c[b.i]--; weg.push(b.r)
        if (zoek(b.i, over - 1)) return true
        c[b.i]++; weg.pop()
        if (op) return false
      }
      dood.add(k); return false
    }
    if (zoek(hier, som)) return weg
    if (op) return undefined
  }
  return null
}

// Sterren: 3 als je het level in één keer haalt, 2 met één of twee hulpjes (opnieuw beginnen of een hint), anders 1.
export const sterren = hulp => (hulp <= 0 ? 3 : hulp <= 2 ? 2 : 1)

// Hoe ver ben je (bewaard op het toestel): het hoogste level dat je gehaald hebt.
export function leesVoortgang(tekst) {
  try { const o = JSON.parse(tekst || 'null'); const n = Math.floor(Number(o && o.gehaald)); return n >= 0 && n <= AANTAL ? n : 0 } catch (e) { return 0 }
}
// Het level om mee verder te gaan: het eerste dat je nog niet hebt (na level 100 blijf je op 100).
export const volgendLevel = (gehaaldTot) => Math.min(AANTAL, gehaaldTot + 1)

// Een arcadespel speel je alleen: geen computerspeler voor het kanaal nodig.
export function bot() { return { ontvang() {}, stop() {} } }
