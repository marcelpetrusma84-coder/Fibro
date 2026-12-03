// flappy-geluid.js - geluidseffecten voor Flappy Friends.
// Alles wordt gemaakt met Web Audio, dus er zijn geen geluidsbestanden nodig.

// 3 dec 2026: de geluidskaart, de tonen en de ruis komen uit geluidmaker.js. Aan/uit blijft van Flappy zelf.
import { toon as maakToon, ruis as maakRuis } from './geluidmaker.js?v=1'

const OPSLAG = 'fibro_flappy_geluid'

export function maakGeluid() {
    let aan = true
    try { aan = localStorage.getItem(OPSLAG) !== 'uit' } catch (e) {}

    // Eén toon die van freq naar eind glijdt
    function toon({ freq, eind = freq, duur = 0.15, type = 'sine', volume = 0.2, vertraging = 0 }) {
        if (!aan) return
        maakToon(freq, duur, { naar: eind, type, luid: volume, wacht: vertraging, start: 0, aan: 0.01, uitloop: 0.05 })
    }

    // Ruis, voor vleugels, klappen en gerommel
    function ruis({ duur = 0.2, volume = 0.3, filter = 1000, filterEind = filter, soort = 'lowpass', vertraging = 0 }) {
        if (!aan) return
        maakRuis(duur, { van: filter, naar: filterEind, luid: volume, q: 1, soort, afnemend: false, wacht: vertraging, start: 0 })
    }

    return {
        get aan() {
            return aan
        },
        wissel() {
            aan = !aan
            try { localStorage.setItem(OPSLAG, aan ? 'aan' : 'uit') } catch (e) {}
            if (aan) toon({ freq: 660, duur: 0.1, volume: 0.15 })
                return aan
        },
        flap() {
            ruis({ duur: 0.12, volume: 0.35, filter: 1800, filterEind: 400, soort: 'bandpass' })
        },
        punt() {
            toon({ freq: 880, duur: 0.08, type: 'square', volume: 0.08 })
            toon({ freq: 1320, duur: 0.12, type: 'square', volume: 0.08, vertraging: 0.07 })
        },
        af(geraakt) {
            if (geraakt) {
                ruis({ duur: 0.35, volume: 0.5, filter: 2500, filterEind: 200 })
                toon({ freq: 300, eind: 60, duur: 0.4, type: 'sawtooth', volume: 0.15 })
            } else {
                toon({ freq: 500, eind: 120, duur: 0.5, type: 'triangle', volume: 0.2 })
            }
        },
        munt() {
      toon({ freq: 988, duur: 0.07, type: 'square', volume: 0.07 })
      toon({ freq: 1319, duur: 0.18, type: 'square', volume: 0.07, vertraging: 0.06 })
    },
    hartje() {
      toon({ freq: 523, duur: 0.1, type: 'triangle', volume: 0.15 })
      toon({ freq: 659, duur: 0.1, type: 'triangle', volume: 0.15, vertraging: 0.08 })
      toon({ freq: 1047, duur: 0.25, type: 'triangle', volume: 0.15, vertraging: 0.16 })
    },
    au() {
      ruis({ duur: 0.2, volume: 0.4, filter: 1500, filterEind: 300 })
      toon({ freq: 440, eind: 220, duur: 0.25, type: 'square', volume: 0.1 })
    },
    vriendAf() {
            toon({ freq: 400, eind: 200, duur: 0.25, type: 'triangle', volume: 0.1 })
        },
        waarschuwing() {
            toon({ freq: 740, duur: 0.12, type: 'square', volume: 0.07 })
            toon({ freq: 740, duur: 0.12, type: 'square', volume: 0.07, vertraging: 0.18 })
        },
        vallen() {
            ruis({ duur: 0.5, volume: 0.3, filter: 300, filterEind: 80 })
        },
        tel() {
            toon({ freq: 520, duur: 0.1, type: 'square', volume: 0.08 })
        },
        start() {
            toon({ freq: 1040, duur: 0.2, type: 'square', volume: 0.1 })
        },
        einde(uitslag) {
            const noten = uitslag > 0 ? [523, 659, 784, 1047] : uitslag < 0 ? [392, 330, 262] : [523, 523]
            noten.forEach((f, i) => toon({ freq: f, duur: 0.18, type: 'triangle', volume: 0.15, vertraging: i * 0.15 }))
        }
    }
}
