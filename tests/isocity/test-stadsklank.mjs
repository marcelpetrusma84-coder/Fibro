// test-stadsklank.mjs (28 dec 2026): wat hoor je in Stekstad? Zonder geluid: alleen het rekenwerk en de bestanden.
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { mengKlank, klokToon, MUZIEK, LUSSEN, LOS } from '../../stadsklank.js'
import { TIJDEN } from '../../stadstijd.js'
import { SOORTEN } from '../../stadsweer.js'
let n = 0
const ok = (w, wat) => { assert.ok(w, wat); n++; console.log('OK   ' + wat) }
const pad = x => new URL('../../assets/stekstad/' + x + '.mp3', import.meta.url)

ok(Object.keys(TIJDEN).every(t => MUZIEK[t] && existsSync(pad('muziek_' + t))), 'elk tijdperk heeft een eigen muziekje')
ok([...Object.keys(LUSSEN), ...LOS].every(x => existsSync(pad(x))), 'elk geluid heeft een bestand')
// 96 en 56 kbit per seconde: de lengte volgt uit de grootte. Het bestand is een halve seconde langer dan het rondje.
const lang = (x, kbps) => statSync(pad(x)).size * 8 / kbps / 1000
ok(Object.entries(MUZIEK).every(([t, s]) => Math.abs(lang('muziek_' + t, 96) - s - 0.5) < 0.15) && Object.entries(LUSSEN).every(([x, s]) => Math.abs(lang(x, 56) - s - 0.5) < 0.15), 'de lengte van elk rondje klopt met het bestand (anders hoor je een hik)')

const stad = { tijd: 'n', uur: 12, weer: 'zon', zoom: 1, inw: 2000, stil: false, n: 100, tel: { woon: 25, winkel: 10, weg: 20, boom: 10, fabriek: 8, dienst: 1, spoor: 4 } }
const m = mengKlank(stad)
ok(m.lus.verkeer > 0.5 && m.lus.fabriek && !m.lus.stoom && !m.lus.vuur && m.los.claxon && !m.los.hoef, 'modern: verkeer en claxons, geen paarden')
const mid = mengKlank({ ...stad, tijd: 'm' }); ok(!mid.lus.verkeer && mid.los.hoef && mid.los.hamer && mid.los.klok && !mid.los.trein, 'middeleeuwen: paard en wagen, een smid en een klok')
const stoom = mengKlank({ ...stad, tijd: 's' }); ok(stoom.lus.stoom && stoom.los.stoomfluit && stoom.los.trein, 'de tijd van stoom: machines, een fluit en treinen')
const oer = mengKlank({ ...stad, tijd: 'o' }); ok(oer.lus.vuur && oer.los.steen && !oer.los.klok && !oer.los.hamer, 'steentijd: een vuur en stenen, geen klok of smid')
const nacht = mengKlank({ ...stad, uur: 23, tel: { ...stad.tel, groen: 30 } }); ok(nacht.lus.krekels && nacht.los.uil && !nacht.los.vogel1 && nacht.lus.verkeer < m.lus.verkeer, "'s nachts krekels en een uil, en minder verkeer")
const meer = mengKlank({ ...stad, tel: { water: 80 } }); ok(meer.lus.water > 0.7 && meer.los.meeuw && !meer.lus.verkeer && !meer.lus.stemmen, 'bij een meer hoor je water en meeuwen, geen verkeer')
ok(!mengKlank({ ...stad, weer: 'regen' }).los.vogel1, 'bij regen zijn de vogels stil')
const pauze = mengKlank({ ...stad, stil: true }); ok(!pauze.lus.verkeer && !pauze.lus.stemmen && pauze.los.vogel1, 'op pauze hoor je alleen de natuur')
ok(!mengKlank({ ...stad, inw: 0 }).lus.verkeer, 'zonder inwoners geen verkeer')
ok(mengKlank({ ...stad, zoom: 0.3 }).lus.verkeer < m.lus.verkeer, 'van ver af klinkt het zachter')
let goed = true
for (const tijd of 'omsn') for (const weer of [...SOORTEN, null]) for (let uur = 0; uur < 24; uur++) {
  const k = mengKlank({ ...stad, tijd, weer, uur, tel: { ...stad.tel, water: 30, groen: 20, boer: 3, bouw: 2 }, vlieg: true })
  if (!Object.entries(k.lus).every(([x, v]) => x in LUSSEN && v > 0 && v <= 1) || !Object.entries(k.los).every(([x, v]) => LOS.includes(x) && v > 0 && v <= 10)) goed = false
}
ok(goed && Object.keys(mengKlank(null).lus).length === 0, 'altijd bestaande geluiden en nooit te hard')
const namen = ['Stekstad', 'Amersfoort', 'Tijnstad', 'Marcelstad', 'Oerdorp', 'Nieuwhaven', 'Bos'].map(klokToon)
ok(klokToon('Stekstad') === klokToon('Stekstad') && new Set(namen).size > 3 && namen.every(x => x > 0.7 && x < 1.4), 'elke stad heeft een eigen klok')
console.log('\nALLES GOED (' + n + ')')
