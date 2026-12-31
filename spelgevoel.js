// spelgevoel.js (31 dec 2026, Marcel: "kijk per project welke effecten ik nodig heb en voeg ze zelf toe") - een spel dat
// lekker aanvoelt: schudden bij een klap, heel even stilstaan bij een rake klap, stof en vonkjes, en een figuur die
// plet en uitrekt. Welk effect bij welk soort spel hoort: BLAUWDRUK-EFFECTEN.md. De deeltjes lopen via effecten.js.
//
//   const fx = maakSpelgevoel()          rustig: () => boolean (standaard "minder beweging", ook lichtestand.js)
//   fx.stap(dt)                          elk beeld, dt in seconden (echte tijd)
//   fx.schud(k)                          schudden; k in de eenheid van je spel (platform: tegels). fx.schok() = { x, y } van nu
//   fx.sta(ms)                           even stilstaan (hoogstens 120 ms). fx.stil() = sla de stap van het spel nu over.
//                                        Nooit gebruiken als je samen met een vriend speelt: dan loopt de een achter.
//   fx.plet(k)                           pletten (k > 0) of uitrekken (k < 0). fx.maat() = { x, y }: schaal vanaf de voeten
//   fx.spat(x, y, { n, kleur, kracht, zwaar, grootte, duur, richting, wijd })   deeltjes, in de eenheid van je spel
//   fx.teken(g, { sx, sy, P })           de deeltjes tekenen (sx, sy: spel naar scherm; P: zoveel pixels is 1 eenheid)
//   fx.bezig(), fx.leeg()
//   fx.nagloei(teken)                    na game over nog even doortekenen tot alles klaar is
//   platformGebeurtenis(fx, g, w, voor, { samen })   de gewone gebeurtenissen van platformmotor.js; voor = { x, y, vy }
//                                        van de speler vóór de stap
//   schudElement(el, px, ms)             een heel vak op de pagina kort schudden (een spel met een eigen motor)
// Rustig: niet schudden, niet stilstaan, niet pletten en een derde van de deeltjes. Nergens flitsen.
import { maakEffecten } from './effecten.js?v=1'

export const MAX_DEELTJES = 90
export const isRustig = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false } }

export function maakSpelgevoel({ rustig = isRustig, toeval = Math.random } = {}) {
  let t = 0, schokK = 0, schokT = 0, stilTot = 0, pletK = 0, pletT = 0
  const deeltjes = maakEffecten({ nu: () => t * 1000 })
  const fx = {
    stap(dt) { t += Math.max(0, Math.min(0.1, Number(dt) || 0)) },
    schud(k) { if (!rustig() && k > fx.kracht()) { schokK = k; schokT = t } },
    kracht: () => schokK * Math.max(0, 1 - (t - schokT) / 0.3),
    schok() { const k = fx.kracht(), a = t - schokT; return k > 0 ? { x: Math.sin(a * 95) * k, y: Math.cos(a * 78) * k * 0.7 } : { x: 0, y: 0 } },
    sta(ms) { if (!rustig()) stilTot = Math.max(stilTot, t + Math.min(120, ms) / 1000) },
    stil: () => t < stilTot,
    plet(k) { if (!rustig()) { pletK = Math.max(-0.3, Math.min(0.3, k)); pletT = t } },
    maat() { const a = t - pletT, p = a < 0.45 ? pletK * Math.exp(-a * 9) * Math.cos(a * 20) : 0; return { x: 1 + p, y: 1 - p } },
    spat(x, y, { n = 8, kleur = '#fff', kracht = 3, zwaar = 9, grootte = 0.09, duur = 450, richting = 0, wijd = Math.PI * 2 } = {}) {
      const plek = MAX_DEELTJES - deeltjes.lijst.length, aantal = Math.min(plek, rustig() ? Math.ceil(n / 3) : n)
      for (let i = 0; i < aantal; i++) {
        const h = richting + (toeval() - 0.5) * wijd, v = kracht * (0.4 + toeval() * 0.6)
        deeltjes.voeg({ soort: 'deel', x, y, vx: Math.cos(h) * v, vy: Math.sin(h) * v, zwaar, kleur: Array.isArray(kleur) ? kleur[i % kleur.length] : kleur, g: grootte * (0.6 + toeval() * 0.8), duur: duur * (0.6 + toeval() * 0.4) })
      }
    },
    teken(g, { sx = x => x, sy = y => y, P = 1 } = {}) {
      g.save()
      deeltjes.teken(g, { deel: (c, e, fase) => {
        const a = fase * e.duur / 1000, r = Math.max(0.5, e.g * P * (1 - fase * 0.6))
        c.globalAlpha = 1 - fase * fase; c.fillStyle = e.kleur
        c.beginPath(); c.arc(sx(e.x + e.vx * a), sy(e.y + e.vy * a + e.zwaar * a * a / 2), r, 0, Math.PI * 2); c.fill()
      } })
      g.restore()
    },
    aantal: () => deeltjes.lijst.length,
    bezig: () => deeltjes.lijst.some(e => t * 1000 < e.eind) || fx.kracht() > 0,
    leeg() { deeltjes.leeg(); schokK = 0; stilTot = 0; pletK = 0 },
    nagloei(teken) {
      let vorige = 0
      const lus = nu => { if (teken(vorige ? (nu - vorige) / 1000 : 0) === false) return; vorige = nu; if (fx.bezig()) requestAnimationFrame(lus) }
      requestAnimationFrame(lus)
    },
  }
  return fx
}

const STOF = ['#ffffff', '#e9d5ff', '#c4b5d6'], GOUD = ['#fde68a', '#fbbf24', '#ffffff'], ROOD = ['#ff5c7a', '#fda4af', '#ffffff']
export function platformGebeurtenis(fx, g, w, voor, { samen = false } = {}) {
  const s = w.speler, omhoog = -Math.PI / 2
  if (g === 'spring') { fx.plet(-0.16); fx.spat(voor.x, voor.y, { n: 5, kleur: STOF, kracht: 1.8, zwaar: 2, richting: omhoog, wijd: 2.6, duur: 320 }) }
  else if (g === 'dubbel') { fx.plet(-0.2); fx.spat(voor.x, voor.y, { n: 8, kleur: STOF, kracht: 2.4, zwaar: 3, duur: 340 }) }
  else if (g === 'land') {
    const hard = Math.min(1, Math.max(0, voor.vy || 0) / 16)   // een stoepje af = niets, een hoge val = een plof
    if (hard < 0.25) return
    fx.plet(0.28 * hard); fx.spat(s.x, s.y, { n: Math.round(4 + 8 * hard), kleur: STOF, kracht: 1.5 + 2 * hard, zwaar: 3, richting: omhoog, wijd: 2.9, duur: 380 })
  }
  else if (g === 'munt') fx.spat(s.x, s.y - 0.5, { n: 9, kleur: GOUD, kracht: 3, zwaar: 6, grootte: 0.08, duur: 420 })
  else if (g === 'stomp' || g === 'raak') {
    const v = g === 'raak' && w.vijanden.find(v => v.dood && v.t < 0.06), x = v ? v.x : voor.x, y = v ? v.y - 0.4 : s.y
    if (!samen) fx.sta(60)
    fx.schud(0.1); fx.spat(x, y, { n: 14, kleur: ROOD, kracht: 4.5, zwaar: 10, duur: 480 })
  }
  else if (g === 'veer') { fx.plet(-0.28); fx.spat(voor.x, voor.y, { n: 10, kleur: GOUD, kracht: 3.5, zwaar: 5, richting: omhoog, wijd: 1.8 }) }
  else if (g === 'dash') fx.spat(voor.x, voor.y - 0.4, { n: 8, kleur: STOF, kracht: 2.5, zwaar: 1, duur: 300 })
  else if (g === 'ster' || g === 'hart' || g === 'checkpoint' || g === 'open') fx.spat(s.x, s.y - 0.5, { n: 18, kleur: g === 'hart' ? ROOD : GOUD, kracht: 4, zwaar: 5, duur: 650 })
  else if (g === 'deur') fx.spat(s.x, s.y - 0.6, { n: 26, kleur: ['#fde68a', '#5eead4', '#c084fc', '#ffffff'], kracht: 5.5, zwaar: 7, duur: 850 })
  else if (g === 'begin') fx.leeg()
  else if (g === 'dood') { fx.schud(0.22); fx.spat(voor.x, voor.y - 0.4, { n: 22, kleur: ROOD, kracht: 5.5, zwaar: 11, duur: 700 }) }
}

export function schudElement(el, px = 6, ms = 260) {
  if (!el || typeof el.animate !== 'function' || isRustig()) return null
  const n = 7, beeld = []
  for (let i = 0; i <= n; i++) { const k = px * (1 - i / n); beeld.push({ transform: `translate(${(i % 2 ? 1 : -1) * k}px, ${(i % 4 < 2 ? 1 : -1) * k * 0.5}px)` }) }
  return el.animate(beeld, { duration: ms, easing: 'linear' })
}
