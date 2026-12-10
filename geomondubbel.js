// geomondubbel.js (v3, 10 dec 2026, Marcel) - de regels van een gevecht 2 tegen 2 (beurt om beurt).
//
// In gewone woorden:
//   - Heb je meer dan één geomon die kan vechten, dan vecht je soms met twee tegelijk tegen twee wilde geomon, of tegen
//     een wilde geomon met een kist ernaast (Marcels tekening). Met één geomon is het altijd 1 tegen 1.
//   - Elke beurt kies je voor elk van je twee geomon wat hij doet en tegen wie (tik op de tegenstander): een aanval of
//     verdedigen; tegen een kist de kist-acties (Slaan, Gooien, Schudden, Trekken) of Openen.
//   - Vangen en vluchten kosten de hele beurt (allebei je geomon). Vangen gaat op de wilde geomon die je kiest.
//   - Wie sneller is, gaat eerst. Verdedigen gaat altijd eerst. Elke wilde valt een van jouw twee aan (willekeurig).
//   - Een kist slaat niet terug maar zakt elke beurt een stukje weg (net als in 1 tegen 1).
//   - Alle tegenstanders klaar (verslagen, gevangen, kist open, weg of kapot) = gewonnen. Jouw twee uitgeput en er komt
//     niemand meer in = verloren. Is er één uitgeput, dan kun je een andere uit je team erin sturen (vervang).
// Dezelfde regels als 1 tegen 1 (geomongevecht.js: schade, types, verdedigen, opladen); geen DOM, te testen in Node
// (tests/ui/test-geomon-dubbel.mjs).
//
//   nieuwDubbel([mijn1, mijn2], [wild1, wild2 of kistVechter])     mijn = { soort, level, leven (procent), zwak }
//   speelDubbel(gv, [keuze1, keuze2], rnd) -> { gv, gebeurd }
//       keuze = { soort: 'aanval', id, doel } | { soort: 'verdedig' } | { soort: 'kist', actie, doel } | { soort: 'openen', doel }
//             | { soort: 'wissel', vechter } (v2, 10 dec 2026: een ander uit je team erin; dat kost de beurt van die geomon)
//       of voor de hele beurt: [{ soort: 'vang', doel }] of [{ soort: 'vlucht' }]   (doel = 0 of 1: welke tegenstander)
//       gebeurd: zoals in 1 tegen 1, met wie ('mijn' of 'tegen'), i (wie van de twee) en doel (tegen wie)
//   speelDubbel(gv, keuzes, rnd, { samen: true })   v3: samen met een vriend (vangen per geomon; t.vanger = wie ving)
//   vervang(gv, i, vechter)   een uitgeputte geomon vervangen door een uit je team
//   actief(v), tegenActief(gv), mijnActief(gv), ervaringDubbel(gv), dubbelNu(aantalFit, rnd)

import { vechter, doeAanval, computerKeuze, computerVerdedigt, vangKans, kistSchade, kanOpenen, KIST_ACTIES, MAX_LADING } from './geomongevecht.js?v=13'

export const DUBBEL_KANS = 0.5               // "afwisselend": de helft van de gevechten 2 tegen 2 (met 2 of meer fitte geomon)
export const dubbelNu = (aantalFit, rnd = Math.random) => aantalFit >= 2 && rnd() < DUBBEL_KANS

// Doet deze nog mee? Een wilde: niet verslagen of gevangen. Een kist: niet open, weg of kapot. Jouw geomon: leven over.
export const actief = v => Boolean(v && v.leven > 0 && !v.klaar && !v.open && !v.weg && !v.kapot)
export const tegenActief = gv => gv.tegen.map((v, i) => (actief(v) ? i : -1)).filter(i => i >= 0)
export const mijnActief = gv => gv.mijn.map((v, i) => (actief(v) ? i : -1)).filter(i => i >= 0)

const kopieV = v => (v ? { ...v, trede: { ...v.trede } } : v)
const kopie = gv => ({ ...gv, mijn: gv.mijn.map(kopieV), tegen: gv.tegen.map(kopieV) })
const fris = v => ({ ...v, trede: { aanval: 0, verdediging: 0 }, lading: 0, verdedigt: false })

export function nieuwDubbel(mijn, tegen) {
  return {
    mijn: mijn.map(m => (m?.max ? fris(m) : vechter(m.soort, m.level, m.leven ?? 100, m.zwak))),
    tegen: tegen.map(t => (t?.kist ? { ...t, trede: { ...t.trede } } : vechter(t.soort, t.level, t.leven ?? 100))),
    beurt: 0, klaar: null,
  }
}

// Tegen wie? Het gekozen doel als die nog meedoet, anders de andere.
function kiesDoel(gv, doel, liefst = null) {
  const lijst = tegenActief(gv)
  if (lijst.includes(doel)) return doel
  if (liefst === 'kist') return lijst.find(i => gv.tegen[i].kist) ?? lijst[0] ?? -1
  if (liefst === 'wild') return lijst.find(i => !gv.tegen[i].kist) ?? lijst[0] ?? -1
  return lijst[0] ?? -1
}

export function speelDubbel(oud, keuzes = [], rnd = Math.random, { samen = false } = {}) {
  if (oud.klaar) return { gv: oud, gebeurd: [] }
  const gv = kopie(oud); gv.beurt++
  const gebeurd = []
  // v3 (samen met een vriend): ieder bestuurt zijn eigen geomon; vangen is dan de actie van die ene geomon, en vluchten
  // door een van de twee = jullie vluchten allebei
  const vluchter = keuzes.findIndex(k => k?.soort === 'vlucht')
  if (samen && vluchter >= 0) { gv.klaar = 'gevlucht'; gebeurd.push({ wie: 'mijn', i: vluchter, vlucht: true }); return { gv, gebeurd } }
  const heel = !samen && keuzes[0] && ['vang', 'vlucht'].includes(keuzes[0].soort) ? keuzes[0] : null
  if (heel?.soort === 'vlucht') { gv.klaar = 'gevlucht'; gebeurd.push({ wie: 'mijn', i: 0, vlucht: true }); return { gv, gebeurd } }

  // 1. de wilde geomon verdedigen soms (eerst); ben jij opgeladen (⚡), dan vaker
  const opgeladen = gv.mijn.reduce((m, v) => (actief(v) && (v.lading || 0) > (m?.lading || 0) ? v : m), null) || gv.mijn.find(actief)
  for (const i of tegenActief(gv)) {
    const t = gv.tegen[i]
    if (t.kist) continue
    const schild = heel?.soort !== 'vang' && computerVerdedigt({ wild: t, mijn: opgeladen || {} }, 'wild', rnd)
    t.vorigeVerdedig = schild
    if (schild) { t.lading = Math.min(MAX_LADING, (t.lading || 0) + 1); t.verdedigt = true; gebeurd.push({ wie: 'tegen', i, verdedig: true, lading: t.lading }) }
  }
  // 2. jouw geomon die verdedigen (ook eerst)
  const acties = []
  if (!heel) {
    for (const i of mijnActief(gv)) {
      const k = keuzes[i] || { soort: 'aanval' }, v = gv.mijn[i]
      if (k.soort === 'verdedig') {
        v.lading = Math.min(MAX_LADING, (v.lading || 0) + 1); v.verdedigt = true
        gebeurd.push({ wie: 'mijn', i, verdedig: true, lading: v.lading })
      } else if (samen && k.soort === 'vang') {                  // v3: samen: vangen is de actie van deze geomon
        const d = kiesDoel(gv, k.doel, 'wild'), t = gv.tegen[d]
        if (t && !t.kist && actief(t)) {
          const kans = vangKans({ wild: t }), gelukt = rnd() < kans
          gebeurd.push({ wie: 'mijn', i, vang: true, doel: d, gelukt, kans })
          if (gelukt) { t.klaar = 'gevangen'; t.verdedigt = false; t.vanger = i }
        }
      } else if (k.soort === 'wissel' && k.vechter?.leven > 0) {   // v2: wisselen (vegen) kost de beurt van die geomon
        gv.mijn[i] = fris(k.vechter)
        gebeurd.push({ wie: 'mijn', i, wissel: true, soort: gv.mijn[i].soort })
      } else acties.push({ wie: 'mijn', i, k, snel: v.snelheid })
    }
  } else {                                           // 3. vangen: de hele beurt
    const d = kiesDoel(gv, heel.doel, 'wild')
    const t = gv.tegen[d]
    if (t && !t.kist) {
      const kans = vangKans({ wild: t }), gelukt = rnd() < kans
      gebeurd.push({ wie: 'mijn', i: 0, vang: true, doel: d, gelukt, kans })
      if (gelukt) { t.klaar = 'gevangen'; t.verdedigt = false }
    }
  }
  // 4. de wilde geomon vallen aan (niet als ze verdedigen); een kist zakt aan het eind een stukje weg
  for (const i of tegenActief(gv)) {
    const t = gv.tegen[i]
    if (!t.kist && !t.verdedigt) acties.push({ wie: 'tegen', i, snel: t.snelheid })
  }
  // 5. de snelste eerst (bij gelijk: jij eerst)
  acties.sort((a, b) => b.snel - a.snel || (a.wie === 'mijn' ? -1 : 1))
  for (const a of acties) {
    if (gv.klaar) break
    if (a.wie === 'mijn') doeMijn(gv, a.i, a.k, rnd, gebeurd)
    else doeTegen(gv, a.i, rnd, gebeurd)
    stand(gv)
  }
  // 6. de kisten zakken weg; schilden weer omlaag
  for (const i of tegenActief(gv)) {
    const t = gv.tegen[i]
    if (!t.kist) continue
    t.over = Math.max(0, (t.over ?? 1) - 1)
    gebeurd.push({ wie: 'tegen', i, kist: true, over: t.over })
    if (t.over <= 0) { t.weg = true; gebeurd.push({ wie: 'tegen', i, weg: true }) }
  }
  for (const v of [...gv.mijn, ...gv.tegen]) if (v) v.verdedigt = false
  stand(gv)
  return { gv, gebeurd }
}

function stand(gv) {
  if (gv.klaar) return
  if (!tegenActief(gv).length) gv.klaar = 'gewonnen'
  else if (!mijnActief(gv).length) gv.klaar = 'verloren'
}

function doeMijn(gv, i, k, rnd, gebeurd) {
  const v = gv.mijn[i]
  if (!actief(v)) return
  const wilKist = k.soort === 'kist' || k.soort === 'openen'
  const d = kiesDoel(gv, k.doel, wilKist ? 'kist' : 'wild')
  if (d < 0) return
  const t = gv.tegen[d]
  if (t.kist) {                                      // tegen een kist: een kist-actie (een gewone aanval telt als Slaan)
    if (k.soort === 'openen') {
      const gelukt = kanOpenen(t)
      gebeurd.push({ wie: 'mijn', i, openen: true, doel: d, gelukt })
      if (gelukt) { t.open = true; gebeurd.push({ wie: 'tegen', i: d, open: true }) }
      return
    }
    const actie = KIST_ACTIES[k.actie] ? k.actie : 'slaan'
    const schade = Math.min(t.leven, kistSchade(actie, rnd))
    t.leven -= schade
    gebeurd.push({ wie: 'mijn', i, kistActie: actie, schade, doel: d })
    if (t.leven <= 0) { t.leven = 0; t.kapot = true; gebeurd.push({ wie: 'tegen', i: d, kapot: true }) }
    return
  }
  const id = v.aanvallen.includes(k.id) ? k.id : v.aanvallen[0]
  const g = doeAanval('mijn', { mijn: v, wild: t }, id, rnd)
  gebeurd.push({ ...g, i, doel: d })
  if (t.leven <= 0) { t.leven = 0; t.klaar = 'verslagen'; gebeurd.push({ wie: 'tegen', i: d, verslagen: true }) }
}

function doeTegen(gv, i, rnd, gebeurd) {
  const t = gv.tegen[i]
  if (!actief(t)) return
  const lijst = mijnActief(gv)
  if (!lijst.length) return
  const d = lijst[Math.floor(rnd() * lijst.length) % lijst.length]
  const v = gv.mijn[d], blik = { mijn: v, wild: t }
  const g = doeAanval('wild', blik, computerKeuze(blik, 'wild', rnd), rnd)
  gebeurd.push({ ...g, wie: 'tegen', i, doel: d })
  if (v.leven <= 0) { v.leven = 0; gebeurd.push({ wie: 'mijn', i: d, uitgeput: true }) }
}

// Een uitgeputte geomon vervangen door een andere uit je team (de wilde krijgen geen extra beurt)
export function vervang(oud, i, nieuw) {
  if (!(nieuw?.leven > 0) || actief(oud.mijn[i])) return oud
  const gv = kopie(oud)
  gv.mijn[i] = fris(nieuw)
  if (gv.klaar === 'verloren') gv.klaar = null
  return gv
}

// Ervaring: per verslagen of gevangen wilde en per geopende kist, verdeeld over jouw twee (wie meedeed)
export function ervaringDubbel(gv) {
  if (gv.klaar === 'verloren') return 5
  let xp = 0
  for (const t of gv.tegen) {
    if (t.kist) { if (t.open) xp += 5 + 3 * t.level; continue }
    if (t.klaar === 'verslagen') xp += 15 + 10 * t.level
    if (t.klaar === 'gevangen') xp += 10 + 5 * t.level
  }
  return Math.ceil(xp / 2)
}

// ---- 2 tegen 2 in de Geomon Arena (twee spelers, of tegen de computer) ----
// gv = nieuwDubbel(speler1[2], speler2[2]): 'mijn' = speler 1, 'tegen' = speler 2. Allebei kiezen ze voor elk van hun twee
// geomon een aanval (met een doel: 0 of 1 van de ander) of verdedigen; of ze geven op ([{ soort: 'opgeven' }]).
// Verdedigen gaat eerst, daarna de snelste eerst (bij gelijk het toeval). Een uitgeputte geomon doet niet meer mee; in de
// Arena komt er niemand in zijn plaats. gv.klaar = 'gewonnen' (speler 1 wint) of 'verloren' (speler 2 wint).
const andere = kant => (kant === 'mijn' ? 'tegen' : 'mijn')
const actieveVan = (gv, kant) => gv[kant].map((v, i) => (actief(v) ? i : -1)).filter(i => i >= 0)

export function speelRondeDubbel(oud, keuzes1 = [], keuzes2 = [], rnd = Math.random) {
  if (oud.klaar) return { gv: oud, gebeurd: [] }
  const gv = kopie(oud); gv.beurt++
  const gebeurd = []
  const op1 = keuzes1[0]?.soort === 'opgeven', op2 = keuzes2[0]?.soort === 'opgeven'
  if (op1 || op2) {
    gv.klaar = op1 ? 'verloren' : 'gewonnen'
    gebeurd.push({ wie: op1 ? 'mijn' : 'tegen', i: 0, opgeven: true })
    return { gv, gebeurd }
  }
  const acties = []
  for (const [kant, keuzes] of [['mijn', keuzes1], ['tegen', keuzes2]]) {
    for (const i of actieveVan(gv, kant)) {
      const v = gv[kant][i], k = keuzes[i] || { soort: 'aanval' }
      if (k.soort === 'verdedig') {
        v.lading = Math.min(MAX_LADING, (v.lading || 0) + 1); v.verdedigt = true
        gebeurd.push({ wie: kant, i, verdedig: true, lading: v.lading })
      } else acties.push({ kant, i, k, snel: v.snelheid, lot: rnd() })
    }
  }
  acties.sort((a, b) => b.snel - a.snel || a.lot - b.lot)
  for (const a of acties) {
    if (gv.klaar) break
    const v = gv[a.kant][a.i]
    if (!actief(v)) continue
    const tk = andere(a.kant), lijst = actieveVan(gv, tk)
    if (!lijst.length) break
    const d = lijst.includes(a.k.doel) ? a.k.doel : lijst[0]
    const t = gv[tk][d]
    const id = v.aanvallen.includes(a.k.id) ? a.k.id : v.aanvallen[0]
    const g = doeAanval('mijn', { mijn: v, wild: t }, id, rnd)
    gebeurd.push({ ...g, wie: a.kant, i: a.i, doel: d })
    if (t.leven <= 0) { t.leven = 0; gebeurd.push({ wie: tk, i: d, uitgeput: true }) }
    if (!actieveVan(gv, 'tegen').length) gv.klaar = 'gewonnen'
    else if (!actieveVan(gv, 'mijn').length) gv.klaar = 'verloren'
  }
  for (const v of [...gv.mijn, ...gv.tegen]) if (v) v.verdedigt = false
  return { gv, gebeurd }
}

// De computer in de Arena: per geomon meestal een aanval op een willekeurige tegenstander, soms verdedigen
export function computerKeuzesDubbel(gv, kant = 'tegen', rnd = Math.random) {
  const tk = andere(kant), lijst = actieveVan(gv, tk)
  return gv[kant].map(v => {
    if (!actief(v) || !lijst.length) return null
    const d = lijst[Math.floor(rnd() * lijst.length) % lijst.length]
    const blik = { wild: v, mijn: gv[tk][d] }
    if (computerVerdedigt(blik, 'wild', rnd)) return { soort: 'verdedig' }
    return { soort: 'aanval', id: computerKeuze(blik, 'wild', rnd), doel: d }
  })
}
