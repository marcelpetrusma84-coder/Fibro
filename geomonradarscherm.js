// v20 (17 dec 2026, Marcel: "zet de melding automaten in het groene scherm; de knop oefenen is overbodig"): staat er een
// automaat waar je bent (automatenHier), dan zegt het schermpje "🏧 Automaat hier" (of "2 automaten hier") met de knop 🛒 Kopen ernaast
// (zolang je geen signaal hebt gekozen). ⚔️ Oefenen is van de radar af; oefenen kan thuis via 🎾 Spelen.
// v19 (17 dec 2026, Marcel: "maak de knoppen die je kan gebruiken duidelijker, zodat je ziet wat ze doen"): elke knop die iets
// doet heeft nu een eigen knopkop met een symbool (KNOP_ICOON: ✕ sluiten, ⏻ uit, 🔊/🔇 muziek, kompas noord boven of
// meedraaien) en een goudkleurig naamplaatje eronder; bij het openen lichten ze twee keer op. Wat geen kop en plaatje heeft,
// is versiering. Volgen en Kopen op het schermpje zijn groene schermknoppen (aan = helemaal groen).
// v18 (17 dec 2026, Marcel: "de radar is een apparaat, het omhulsel moet er als een echt apparaat uitzien"): het radarscherm
// zit nu in Marcels eigen apparaat (assets/geomon/radar-toestel.webp, met Gemini gemaakt; de twee schermen zijn doorzichtig).
// De kaart zit achter het ronde glas, de informatie (status, gekozen signaal, Volgen/Kopen) op het groene schermpje onderin.
// De knoppen zijn echte knoppen op het apparaat: grote oranje knop linksboven = 🧭 kompas, schuifje = ⏻ radar uit,
// blauwe knop rechtsboven = ✕ sluiten, grote blauwe knop linksonder = 🔊 muziek. De meter onderin wijst van koud naar warm
// en de drie lampjes ernaast gaan aan bij zwak, middel en sterk signaal; de lampjes bovenin: groen = actief, blauw = GPS.
// Alle plekken staan in pixels van het plaatje (TOESTEL_B x TOESTEL_H), zodat het op elke telefoon meeschaalt.
// v17 (16 dec 2026, Marcel: "geomon kan zwaar zijn voor sommige telefoons, zoals de radar"): lichter, zonder dat het er
// anders uitziet. De wereld wordt alleen opnieuw getekend als je echt verder bent (OPNIEUW_M meter), als er meer van de
// kaart binnen is of als het scherm een andere maat krijgt; de GPS geeft elke seconde een plek, ook als je stilstaat (en
// op een marker tikken tekende ook alles opnieuw). Het kompas draait de wereld hooguit één keer per beeld. Duurt het
// tekenen van de wereld lang (een zwakke telefoon, TRAAG_MS), dan schakelt de radar naar de lichte stand en onthoudt dat
// op dit toestel (fibro_geomon_radar_licht): de wereld op gewone scherpte (niet 2x), de bewegende laag zuiniger en de
// markers zonder schaduw. Een telefoon met weinig geheugen (navigator.deviceMemory 2 GB of minder) begint meteen licht.
// v16 (11 dec 2026, Marcel; weer weg in v20): ⚔️ Oefenen: mag het hier (toestand.oefenen: in een park of de stad, met minstens twee geomon
// die willen), dan staat onder de radar een knop die opOefen() roept (twee van je eigen geomon tegen elkaar, geomonwidget.js).
// v15 (11 dec 2026, Marcel): regen en sneeuw vallen altijd van boven naar beneden over het scherm, ook als de wereld met
// je meedraait (het weer staat op een eigen doek dat niet meedraait, zie geomonsfeer.js v3).
// v14 (9 dec 2026, Marcel): een marker voor de zorgkoffer (rode speld, marker-koffer.webp) en kopen vanaf de radar: tik op
// een automaat waar je voor staat (automaten[].hier) en dan op 🛒 Kopen; sta je bij een of meer automaten
// (automatenHier: hoeveel), dan staat onder de radar een knop 🏧 Automaat(en). Beide roepen opAutomaat(automaat of null).
// v13 (9 dec 2026, Marcel): avontuurlijke muziek op de radar (assets/geomon/radar-avontuur.mp3, een naadloze lus van 69 s,
// zonder internet de noten als reserve). Knop 🔊/🔇 in de kop (bewaard op dit toestel: fibro_geomon_radar_muziek). Begint er
// een gevecht (het gevechtsdeuntje), dan gaat de radarmuziek daarna vanzelf verder. Muziek uit via de titelmuziek-knop = stil,
// tot je hier op 🔊 tikt. De demo op de startpagina speelt geen muziek (openRadarScherm({ muziek: false })).
// v12 (8 dec 2026): openRadarScherm({ vastNoord: true }) = altijd noord boven, zonder het te bewaren (de demo op de startpagina).
// geomonradarscherm.js (v7, 5 dec 2026, Marcel) - het radarscherm van Geomon: een kleine spelwereld rond jou.
//
// In gewone woorden: een rond scherm met jou in het midden (noord is boven). De wereld wordt getekend uit de kaarttegels
// (geomonwereld.js): gras, bos met bomen, water met golfjes, stad met huisjes, en de wegen en paden (drukke wegen met een
// rode rand: gevaar). Er is geen echte kaart: alles is getekend, net een spelwereld. Dezelfde plek ziet er altijd hetzelfde
// uit (de bomen en huisjes staan vast op de wereld, niet op het scherm).
// v2 (4 dec 2026): echte gebouwen uit de kaart (rechthoekjes met een dak; zolang ze er niet zijn: zelfgetekende huisjes)
// en parken als grasveld met losse bomen in plaats van een dicht bos.
// v3 (4 dec 2026): de wereld draait met je mee (boven = waar je heen kijkt). Met het kompas van de telefoon (op een iPhone
// eerst toestemming, gevraagd bij het openen); zonder kompas: de richting waarin je loopt (toestand.richting). De markers
// blijven rechtop, de N draait mee langs de rand. Knop 🧭: terug naar "noord boven" (bewaard op dit toestel).
// v7 (5 dec 2026): karakter (geomonsfeer.js): vogeltjes, eendjes, vlinders en wolkenschaduwen; dag en nacht naar de echte
// tijd (oranje gloed, 's nachts verlichte ramen en lantaarnpalen); het echte weer (v20: van het KNMI, eerst Open-Meteo): zon, bewolkt, mist, regen,
// sneeuw, onweer. tekenWereld geeft daarvoor plekken (water, groen, lampen, huizen).
// v6 (5 dec 2026): een echte spelwereld: gras, bos, water (met een stenen kade) en stoeptegels als structuur uit Marcels
// tegelset, schilddaken met pannen in elke maat, platte daken op grote gebouwen, asfalt met een witte streep, stoepen in
// de stad, bomen en struiken van bovenaf (laadTegels, tegelsKlaar). Zonder de plaatjes: zoals v5.
// v5 (5 dec 2026): een marker voor geneeskrachtige kruiden (Marcels groene speld), en je kunt op een automaat tikken: onderin
// zie je welke automaat het is, bij welke plek, hoe ver en welke kant (zonder Volgen en zonder de koud-warm-balk).
// v4 (5 dec 2026): de wegen bovenop de gebouwen en beter te zien (wit met een donkere rand). Golfjes niet op een straat of gebouw.
// Daaroverheen: ringen op 50 en 100 m, een draaiende zwaai, en Marcels markers voor de signalen (geomonsignalen.js):
// pootafdruk (geomon; grijs = zwak signaal), kist, nest (ei) en automaat. Tik op een marker: onderin zie je de hint, hoe
// ver en welke kant, en een balk van koud naar warm. Met Volgen piept en trilt de radar steeds sneller als je dichterbij
// komt (dat doet geomonwidget.js).
//
//   const r = openRadarScherm({ tt, wereld, opSluit, opVolgen })
//   r.werkBij({ pos, gebied, signalen, automaten, gevolgd })   na elke nieuwe plek
//     automaten: [{ soort (de plek: supermarkt, drogist, ... of wild), lat, lon, afstand, sleutel, automaat, naam, icoon }]
//   r.sluit()
// Gegevens: © OpenStreetMap-bijdragers (ODbL).

import { afstandTot, richtingTot, windstreek, warmte, hint, MAX, ZWAK_MAX } from './geomonsignalen.js?v=4'
import { maakSfeer, haalWeer, WEER_BRON, WEER_LINK } from './geomonsfeer.js?v=5'
import { DEUNTJES, loopje, speelTitelMuziek, stopTitelMuziek, speeltNu, muziekAan, zetMuziek } from './titelmuziek.js?v=13'

// ---- muziek (v13) ----
// Het deuntje 'geomonradar' voor titelmuziek.js: het muziekbestand in een lus; de noten zijn de reserve zonder internet.
export const RADAR_DEUNTJE = 'geomonradar'
export const MUZIEK_SLEUTEL = 'fibro_geomon_radar_muziek'
DEUNTJES[RADAR_DEUNTJE] ||= { bestand: './assets/geomon/radar-avontuur.mp3?v=1', bpm: 112, stemmen: [
  { klank: 'synth', vol: 0.13, stap: 2, noten: 'D4 - - F4 A4 - - D5 | C5 - - Bb4 A4 - F4 - | G4 - F4 E4 F4 - G4 - | E4 - - - - - . . | G4 - - Bb4 D5 - - - | D5 - C5 - A4 - - - | Bb4 - C5 - D5 - - F5 | E5 - - - C#5 - - -' },
  { klank: 'arp', vol: 0.055, stap: 4, noten: [['D4', 'F4', 'A4', 'D5'], ['Bb3', 'D4', 'F4', 'Bb4'], ['F3', 'A3', 'C4', 'F4'], ['C4', 'E4', 'G4', 'C5'], ['G3', 'Bb3', 'D4', 'G4'], ['D4', 'F4', 'A4', 'D5'], ['Bb3', 'D4', 'F4', 'Bb4'], ['A3', 'C#4', 'E4', 'A4']].map(a => loopje(a, 16)).join(' ') },
  { klank: 'zaagbas', vol: 0.15, stap: 2, noten: 'D2 D2 D3 D2 D2 D2 A2 D2 | Bb1 Bb1 Bb2 Bb1 Bb1 Bb1 F2 Bb1 | F2 F2 F3 F2 F2 F2 C3 F2 | C2 C2 C3 C2 C2 C2 G2 C2 | G1 G1 G2 G1 G1 G1 D2 G1 | D2 D2 D3 D2 D2 D2 A2 D2 | Bb1 Bb1 Bb2 Bb1 Bb1 Bb1 F2 Bb1 | A1 A1 A2 A1 A1 A1 E2 A1' },
  { slag: true, vol: 0.16, stap: 2, noten: 'k . h k s . h . | k . h k s . h h' }
] }
export function radarMuziekAan() {
  if (!muziekAan()) return false
  try { return localStorage.getItem(MUZIEK_SLEUTEL) !== 'uit' } catch (e) { return true }
}

// Een automaat kiezen op de radar: zijn eigen id (de signalen hebben een getal, automaten een tekst)
const automaatId = a => 'a:' + (a.sleutel || a.soort + ':' + Number(a.lat).toFixed(5) + ',' + Number(a.lon).toFixed(5))

// v18: het apparaat (Marcels plaatje, bovenkant van de achtergrond eraf; maat in pixels van het origineel)
export const TOESTEL = './assets/geomon/radar-toestel.webp?v=1'
export const TOESTEL_B = 672, TOESTEL_H = 1291
// v19: de symbolen op de knopkoppen (wit, 24 x 24)
const SVG = (binnen) => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + binnen + '</svg>') + '")'
export const KNOP_ICOON = {
  sluit: SVG('<path d="M6 6l12 12M18 6L6 18"/>'),
  uit: SVG('<path d="M12 3.5v8"/><path d="M6.6 6.8a7.6 7.6 0 1 0 10.8 0"/>'),
  muziekAan: SVG('<path d="M3.5 9.5h3.8L12 5.5v13l-4.7-4H3.5z" fill="white"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.4 6.4a8 8 0 0 1 0 11.2"/>'),
  muziekUit: SVG('<path d="M3.5 9.5h3.8L12 5.5v13l-4.7-4H3.5z" fill="white"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>'),
  // noord boven: de naald recht omhoog met een N; meedraaien: de naald schuin met een draaipijl
  noord: SVG('<path d="M12 4.5l3.2 8h-6.4z" fill="#f87171" stroke="none"/><path d="M12 20.5l-3.2-8h6.4z" fill="white" stroke="none"/><circle cx="12" cy="12.5" r="9.5" stroke-width="1.6"/>'),
  mee: SVG('<g transform="rotate(35 12 12)"><path d="M12 5l3 7.5H9z" fill="#f87171" stroke="none"/><path d="M12 19.5L9 12h6z" fill="white" stroke="none"/></g><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" stroke-width="1.8"/><path d="M18.6 2.6l-.6 3.4-3.4-.5" stroke-width="1.8"/>'),
}
export const OSM_LINK = 'https://www.openstreetmap.org/copyright'
export const BEREIK = 125                      // meter van het midden tot de rand van het scherm
export const OPNIEUW_M = 4                     // v17: pas na zoveel meter de wereld opnieuw tekenen (de GPS trilt wat)
export const TRAAG_MS = 150                    // v17: duurt de wereld langer dan dit (twee keer), dan de lichte stand
export const LICHT_SLEUTEL = 'fibro_geomon_radar_licht'
// v17: begint de radar in de lichte stand? (eerder te traag gebleken op dit toestel, of weinig geheugen)
export function begintLicht(opslag = globalThis.localStorage, nav = globalThis.navigator) {
  try { if (opslag?.getItem(LICHT_SLEUTEL) === '1') return true } catch (e) {}
  if (globalThis.stekkyLicht?.aan) return true                      // 17 dec 2026: de lichte stand van de app (lichtestand.js)
  const geheugen = Number(nav?.deviceMemory)
  return Number.isFinite(geheugen) && geheugen > 0 && geheugen <= 2
}
// v17: moet de wereld opnieuw getekend worden? Niet als je nog (bijna) op dezelfde plek staat en verder niets veranderd is.
export function moetOpnieuw(vorige, nu) {
  if (!vorige || !nu.pos) return true
  if (vorige.sleutel !== nu.sleutel) return true
  return afstandTot(vorige.pos, nu.pos) >= OPNIEUW_M
}
const PARK = 10
const GROOT_GEBOUW = 2500                       // m2: groter = doorzichtig (het rechthoekje is dan vaak veel groter dan het gebouw)
const MARKER = { geomon: 'geomon', kist: 'kist', nest: 'nest', automaat: 'automaat', kruiden: 'kruiden', koffer: 'koffer' }
export const markerAdres = soort => './assets/geomon/marker-' + (MARKER[soort] || 'geomon') + '.webp?v=1'
// Bij welke plek een automaat staat (de tekst onderin als je erop tikt)
const PLEK_TEKST = { supermarkt: 'Bij de supermarkt', drogist: 'Bij de drogist', tankstation: 'Bij het tankstation',
  restaurant: 'Bij een restaurant', winkelcentrum: 'Bij het winkelcentrum', wild: 'Zomaar ergens buiten' }

const KLEUR = {
  platteland: '#8fc45a', bos: '#4f8f3a', water: '#3f8fd0', stad: '#cbbfa9', onbekend: '#2b2240',
}
// v6 (met tegels): een straat is asfalt met een lichte stoeprand en een witte streep (net als in Marcels tegelset)
const STRAAT_ASFALT = { 2: [10, 7, '#e3ddcf', '#5d636b'] }
const WEGSTIJL = {                              // [breedte rand m, breedte m, rand, vulling]
  3: [4.4, 2.8, '#7a5a2e', '#e8c17a'],        // pad: zand
  2: [9.5, 7, '#5f5a52', '#fbf8f1'],         // straat: wit met een donkere rand (5 dec 2026: beter te zien)
  4: [6, 3, '#5d5a55', '#9d9890'],            // spoor
  1: [17, 12, '#e24b4acc', '#4a4e57'],        // drukke weg: donker asfalt met een rode rand (gevaar)
}

let stijlGezet = false
function stijl() {
  if (stijlGezet || typeof document === 'undefined') return
  stijlGezet = true
  const s = document.createElement('style')
  s.textContent = `
.gmr{position:fixed;inset:0;z-index:2147483000;background:#140a24;color:#f3e8ff;display:flex;flex-direction:column;align-items:center;
  font-family:inherit;padding:max(10px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));box-sizing:border-box;overflow-y:auto}
.gmr *{box-sizing:border-box}
.gmr-kop{width:100%;max-width:480px;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;
  background:#22153a;box-shadow:inset 0 0 0 1.5px #b88a3d}
.gmr-titel{flex:1;min-width:0;font-weight:800;font-size:19px;color:#f5d38a;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:400px){.gmr-kop{gap:6px;padding:8px}.gmr-titel{font-size:16px}.gmr-bereik{padding:5px 7px;font-size:12px}}
.gmr-bereik{font-size:13px;font-weight:700;padding:5px 10px;border-radius:12px;background:#1a0f2e;box-shadow:inset 0 0 0 1px #c084fc55}
.gmr-dicht{width:40px;height:40px;border-radius:50%;border:0;background:#1a0f2e;color:#f5d38a;font-size:20px;cursor:pointer;box-shadow:inset 0 0 0 1.5px #b88a3d}
.gmr-status{margin:8px 0 10px;font-size:13px;padding:6px 12px;border-radius:12px;background:#1d1131;color:#d8c4f5;display:flex;gap:8px;align-items:center}
.gmr-status b{color:#86efac;font-weight:700}
.gmr-rond{position:relative;width:min(92vw,440px,calc(100dvh - 330px));min-width:240px;aspect-ratio:1;border-radius:50%;
  box-shadow:0 0 0 5px #b88a3d,0 0 0 8px #3b2a12,0 10px 40px #000a;overflow:hidden;background:#2b2240;flex:none;touch-action:manipulation}
.gmr-rond canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.gmr-weer{pointer-events:none}
.gmr-zwaai{position:absolute;inset:0;border-radius:50%;pointer-events:none;
  background:conic-gradient(from 0deg,#7dd3fc00 0deg,#7dd3fc00 300deg,#7dd3fc33 352deg,#e0f2fe66 360deg);animation:gmr-draai 4s linear infinite}
@keyframes gmr-draai{to{transform:rotate(360deg)}}
.gmr-wereld{position:absolute;inset:0;transition:transform .3s linear;will-change:transform}
.gmr-draai{width:40px;height:40px;border-radius:50%;border:0;background:#1a0f2e;color:#f5d38a;font-size:19px;cursor:pointer;box-shadow:inset 0 0 0 1.5px #b88a3d}
.gmr-muziek{width:40px;height:40px;border-radius:50%;border:0;background:#1a0f2e;color:#f5d38a;font-size:18px;cursor:pointer;box-shadow:inset 0 0 0 1.5px #b88a3d}
.gmr-draai[aria-pressed=true]{background:#3b2a12;box-shadow:inset 0 0 0 1.5px #fbbf24,0 0 10px #fbbf2466}
.gmr-ik.kijkt::before{content:"";position:absolute;left:50%;bottom:100%;margin-left:-10px;width:20px;height:16px;
  background:linear-gradient(#c084fc00,#c084fc);clip-path:polygon(50% 0,100% 100%,0 100%);opacity:.9}
.gmr-pijl{display:inline-block;transition:transform .3s linear}
.gmr-ik{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#8b3fd1;
  box-shadow:0 0 0 3px #fff,0 0 0 6px #8b3fd166;pointer-events:none}
.gmr-ik::after{content:"";position:absolute;inset:-14px;border-radius:50%;border:2px solid #c084fc;animation:gmr-puls 2s ease-out infinite}
@keyframes gmr-puls{from{transform:scale(.4);opacity:1}to{transform:scale(1.6);opacity:0}}
.gmr-n{position:absolute;left:50%;top:6px;transform:translateX(-50%) rotate(var(--tegen,0deg));font-weight:800;font-size:13px;color:#f5d38a;text-shadow:0 1px 3px #000;pointer-events:none}
.gmr-ring{position:absolute;font-size:11px;font-weight:700;color:#e0f2fe;text-shadow:0 1px 2px #000c;pointer-events:none;transform:translate(-50%,-100%)}
.gmr-marker{position:absolute;width:15%;max-width:62px;aspect-ratio:160/183;transform:translate(-50%,-92%) rotate(var(--tegen,0deg));transform-origin:50% 92%;border:0;padding:0;background:none;cursor:pointer;
  -webkit-tap-highlight-color:transparent;filter:drop-shadow(0 3px 4px #000a);transition:transform .2s}
.gmr-marker img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}
.gmr.licht .gmr-marker{filter:none}
.gmr-marker.zwak img{filter:grayscale(1) brightness(1.2);animation:gmr-knipper 1.6s ease-in-out infinite}
.gmr-marker.rand{opacity:.75}
.gmr-marker.gekozen{transform:translate(-50%,-92%) rotate(var(--tegen,0deg)) scale(1.25);z-index:2}
.gmr-marker.gekozen::after{content:attr(data-label);position:absolute;left:50%;bottom:104%;transform:translateX(-50%);white-space:nowrap;
  font-size:11px;font-weight:800;padding:3px 8px;border-radius:10px;background:#14532d;color:#dcfce7;box-shadow:0 0 0 1.5px #4ade80}
.gmr-marker.gekozen.onder::after{bottom:auto;top:104%}
.gmr-marker.automaat{width:12%}
@keyframes gmr-knipper{50%{opacity:.45}}
.gmr-legenda{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 12px;margin:14px 0 8px;font-size:12px;color:#d8c4f5;
  padding:6px 12px;border-radius:14px;background:#1d1131}
.gmr-legenda i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:4px;vertical-align:-1px}
.gmr-legenda i.lijn{width:14px;height:3px;border-radius:2px;vertical-align:2px}
.gmr-paneel{width:100%;max-width:480px;padding:12px 14px;border-radius:16px;background:#22153a;box-shadow:inset 0 0 0 1.5px #b88a3d}
.gmr-rij{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.gmr-p-titel{font-weight:800;font-size:16px}
.gmr-afstand{font-weight:800;font-size:26px;color:#fbbf24}
.gmr-hint{color:#f5d38a;font-size:14px;margin:2px 0 10px}
.gmr-richting{font-size:13px;color:#d8c4f5}
.gmr-onder{display:flex;gap:12px;align-items:center}
.gmr-volg{min-height:48px;padding:0 18px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:16px;cursor:pointer}
.gmr-volg[aria-pressed=true]{background:#16a34a}
.gmr-koop{width:100%;margin-top:4px}
.gmr-knoppen{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.gmr-automaat{margin:12px 0 0;min-height:48px;padding:0 20px;border:2px solid #fde68a;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:900;font-size:16px;cursor:pointer;animation:gmr-gloei 1.4s ease-in-out infinite}
.gmr-automaat[hidden]{display:none}
@keyframes gmr-gloei{0%,100%{box-shadow:0 0 6px #fde68a88}50%{box-shadow:0 0 18px #fde68a}}
.gmr-volg:disabled{opacity:.45}
.gmr-warm{flex:1;font-size:12px;color:#d8c4f5}
.gmr-warm-rij{display:flex;justify-content:space-between}
.gmr-balk{position:relative;height:10px;border-radius:6px;background:linear-gradient(90deg,#38bdf8,#4ade80,#facc15,#f97316);margin:3px 0}
.gmr-balk b{position:absolute;top:-4px;width:6px;height:18px;margin-left:-3px;border-radius:3px;background:#fff;box-shadow:0 0 8px #fff}
.gmr-leeg{color:#d8c4f5;font-size:14px;text-align:center;padding:6px 0}
.gmr-bron{font-size:11px;color:#c4b5fd;margin-top:8px;text-align:center;text-decoration:underline;text-underline-offset:2px}
/* v18: het apparaat. Plekken in pixels van het plaatje (672 x 1291), als percentage; letters in cqw (1% van de breedte) */
.gmr{background:#1b0b2f;justify-content:center;overflow:hidden;padding:max(6px,env(safe-area-inset-top)) 6px max(6px,env(safe-area-inset-bottom));container-type:size}
.gmr-toestel{position:relative;flex:none;width:min(100cqw,calc(100cqh * 672 / 1291),540px);aspect-ratio:672/1291;container-type:inline-size}
.gmr-kast{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;user-select:none;-webkit-user-drag:none}
.gmr-toestel .gmr-rond{position:absolute;z-index:1;left:calc(100% * 43 / 672);top:calc(100% * 218 / 1291);width:calc(100% * 585 / 672);min-width:0;box-shadow:none;background:#14301f}
.gmr-lcd{position:absolute;z-index:1;left:calc(100% * 119 / 672);top:calc(100% * 886 / 1291);width:calc(100% * 433 / 672);height:calc(100% * 138 / 1291);
  display:flex;flex-direction:column;gap:.5cqw;overflow:hidden;padding:1.5cqw 2.2cqw 1.3cqw 2.6cqw;color:#a7f3d0;
  background:repeating-linear-gradient(0deg,#0000 0 2px,#0000001f 2px 3px),radial-gradient(ellipse at 50% 35%,#134a40,#071a17 80%);box-shadow:inset 0 0 3cqw #000c}
.gmr-lcd .gmr-status{margin:0;padding:0;background:none;border-radius:0;display:block;font-size:2.6cqw;color:#6ee7b7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none}
.gmr-lcd .gmr-paneel{flex:1;min-height:0;max-width:none;padding:0;background:none;box-shadow:none;border-radius:0;
  display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:2cqw;row-gap:.4cqw;align-content:center}
.gmr-lcd .gmr-paneel>:nth-child(1){grid-column:1;grid-row:1}
.gmr-lcd .gmr-paneel>:nth-child(2){grid-column:1;grid-row:2}
.gmr-lcd .gmr-paneel>:nth-child(3){grid-column:2;grid-row:1 / 3;align-self:center}
.gmr-lcd .gmr-paneel>.gmr-leeg:only-child{grid-column:1 / -1;grid-row:1 / -1}
.gmr-lcd .gmr-paneel>.gmr-leeg:nth-child(3){max-width:24cqw;font-size:2.5cqw;text-align:right}
.gmr-lcd .gmr-rij{min-width:0;align-items:center}
.gmr-lcd .gmr-p-titel{font-size:2.9cqw;color:#a7f3d0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gmr-lcd .gmr-afstand{font-size:5.4cqw;line-height:1;color:#fcd34d;white-space:nowrap;text-shadow:0 0 1.5cqw #fbbf2499}
/* een signaal: het getal zegt genoeg, "Gekozen signaal" past niet op het schermpje (bij een automaat staat de naam er wel) */
.gmr-lcd .gmr-paneel:not([data-automaat]) .gmr-p-titel{display:none}
.gmr-lcd .gmr-hint{font-size:2.8cqw;margin:0;color:#d9f99d;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gmr-lcd .gmr-richting{font-size:2.8cqw;color:#a7f3d0;white-space:nowrap}
.gmr-lcd .gmr-onder{display:block}
.gmr-lcd .gmr-warm{display:none}
.gmr-lcd .gmr-volg{min-height:0;height:12cqw;padding:0 3cqw;font-size:3.5cqw;font-weight:800;border-radius:2cqw;color:#bbf7d0;background:#0a2e26;
  border:.45cqw solid #4ade80;box-shadow:0 0 1.6cqw #4ade8088,inset 0 0 1.6cqw #4ade8044;text-shadow:0 0 1cqw #4ade80}
.gmr-lcd .gmr-volg[aria-pressed=true]{color:#052e16;background:#4ade80;text-shadow:none;box-shadow:0 0 2.4cqw #4ade80cc}
.gmr-lcd .gmr-volg:active{filter:brightness(1.3)}
.gmr-lcd .gmr-koop{width:auto;margin:0}
.gmr-lcd .gmr-leeg{font-size:3cqw;color:#a7f3d0;padding:0;text-align:center;align-self:center}
.gmr-toestel .gmr-kop{position:absolute;inset:0;z-index:3;max-width:none;width:auto;padding:0;gap:0;display:block;background:none;box-shadow:none;border-radius:0;pointer-events:none}
.gmr-toestel .gmr-kop>*{position:absolute;pointer-events:auto}
.gmr-toestel .gmr-titel,.gmr-toestel .gmr-bereik,.gmr-toestel .gmr-legenda{display:none}
.gmr-toestel .gmr-kop button{border:0;padding:0;border-radius:50%;background:none;box-shadow:none;aspect-ratio:1;height:auto;cursor:pointer;
  font-size:0;color:transparent;text-shadow:none;-webkit-tap-highlight-color:transparent;overflow:visible}
/* v19: een knop die iets doet heeft een knopkop met een symbool (--icoon) en een naamplaatje eronder (data-label);
   alles wat geschilderd is zonder kop en plaatje, is versiering */
.gmr-toestel .gmr-kop button::before{content:'';position:absolute;left:50%;top:50%;width:var(--kop-maat,66%);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
  background:var(--icoon) center/58% no-repeat,radial-gradient(circle at 35% 28%,var(--kap-licht,#4b5563),var(--kap,#111827) 72%);
  border:.55cqw solid #d6a84c;box-shadow:0 .5cqw 1cqw #000a,inset 0 -.5cqw .8cqw #0007,inset 0 .4cqw .5cqw #ffffff2e;transition:transform .1s,filter .2s}
.gmr-toestel .gmr-kop button:active::before{transform:translate(-50%,-46%) scale(.92);filter:brightness(1.25)}
.gmr-toestel .gmr-kop button::after{content:attr(data-label);position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:.2cqw;
  font:800 2.25cqw/1.25 system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;white-space:nowrap;color:#3a2808;
  padding:.15cqw 1.2cqw;border-radius:.8cqw;background:linear-gradient(#f6dd92,#c99a3f);border:.25cqw solid #8a6526;box-shadow:0 .25cqw .5cqw #0007}
.gmr-toestel .gmr-kop .gmr-dicht{left:calc(100% * 500 / 672);top:calc(100% * 93 / 1291);width:calc(100% * 68 / 672);--kap:#7f1d1d;--kap-licht:#dc2626;--kop-maat:78%}
.gmr-toestel .gmr-draai{left:calc(100% * 103 / 672);top:calc(100% * 90 / 1291);width:calc(100% * 84 / 672);--kap:#0c2a4a;--kap-licht:#2563eb}
.gmr-toestel .gmr-muziek:not(.gmr-uit){left:calc(100% * 106 / 672);top:calc(100% * 1080 / 1291);width:calc(100% * 104 / 672);--kap:#053b3a;--kap-licht:#0d9488}
.gmr-toestel .gmr-muziek[aria-pressed=false]:not(.gmr-uit){--kap:#1f2937;--kap-licht:#6b7280}
.gmr-toestel .gmr-kop .gmr-uit{left:calc(100% * 216 / 672);top:calc(100% * 98 / 1291);width:calc(100% * 68 / 672);--kap:#7c2d12;--kap-licht:#ea580c;--kop-maat:80%}
/* bij het openen lichten de knoppen die je kunt gebruiken twee keer op */
.gmr-toestel .gmr-kop button::before{animation:gmr-wijs 1.1s ease-in-out .4s 2}
@keyframes gmr-wijs{50%{box-shadow:0 0 0 .8cqw #fde68acc,0 0 3cqw #fde68a,inset 0 -.5cqw .8cqw #0007}}
@media (prefers-reduced-motion:reduce){.gmr-toestel .gmr-kop button::before{animation:none}}
.gmr-led{position:absolute;z-index:3;width:calc(100% * 30 / 672);aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;
  background:radial-gradient(circle,#000000a0 0 36%,#0000 52%);transition:background .3s}
.gmr-led.groen{--gloed:#4ade80}.gmr-led.blauw{--gloed:#60a5fa}.gmr-led.geel{--gloed:#facc15}
.gmr-toestel[data-actief="1"] .gmr-led.actief,.gmr-toestel[data-actief="1"] .gmr-led.gps,
.gmr-toestel[data-sterk="1"] .gmr-led.s1,.gmr-toestel[data-sterk="2"] .gmr-led.s1,.gmr-toestel[data-sterk="2"] .gmr-led.s2,
.gmr-toestel[data-sterk="3"] .gmr-led.s1,.gmr-toestel[data-sterk="3"] .gmr-led.s2,.gmr-toestel[data-sterk="3"] .gmr-led.s3{
  background:radial-gradient(circle,#fff 0 14%,var(--gloed) 34%,#0000 70%)}
.gmr-toestel[data-actief="1"] .gmr-led.actief{animation:gmr-knipper 1.4s ease-in-out infinite}
.gmr-naald{position:absolute;z-index:3;left:calc(100% * 409 / 672);top:calc(100% * 1124 / 1291);width:.55cqw;height:3.9cqw;border-radius:.3cqw;background:#222;pointer-events:none;
  transform-origin:50% 100%;transform:translate(-50%,-100%) rotate(var(--wijzer,-55deg));transition:transform .7s cubic-bezier(.3,1.5,.5,1)}
.gmr-lcd .gmr-hier{font-size:3.1cqw;font-weight:800;color:#fcd34d;text-shadow:0 0 1.2cqw #fbbf2488;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.gmr-lcd .gmr-automaat{margin:0;animation:gmr-scherm 1.4s ease-in-out infinite}
@keyframes gmr-scherm{50%{box-shadow:0 0 2.6cqw #4ade80cc,inset 0 0 1.6cqw #4ade8066}}
.gmr-voet{position:absolute;z-index:3;left:calc(100% * 236 / 672);top:calc(100% * 1219 / 1291);width:calc(100% * 330 / 672);height:calc(100% * 56 / 1291);
  display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:.3cqw}
.gmr-voet .gmr-bron{margin:0;font-size:1.85cqw;line-height:1.15;color:#ecfeff;text-align:left;text-shadow:0 0 .5cqw #000,0 0 .5cqw #000}
`
  document.head.append(s)
}

// Een vast "toeval" per plek in de wereld: dezelfde boom staat altijd op dezelfde plek
// v6 (5 dec 2026): de spelwereld in tegels en plaatjes (Marcels tegelset, assets/geomon/wereld/): gras, bos, water en
// stoeptegels als naadloze structuur (vast op de wereld, dus ze schuiven mee als je loopt), echte daken op de gebouwen en
// bomen van bovenaf. Zolang de plaatjes er nog niet zijn (of als ze niet laden) tekent de radar zoals eerst.
const TEGEL = { gras: 'gras', bos: 'bos', water: 'water', tuin: 'tuin', plein: 'klinkers' }
// (stad = tuin in een woonwijk (gras met maaibanen), plein in een druk centrum (klinkers): zie dichtheid in tekenWereld)
const TEGEL_M = { gras: 24, bos: 24, water: 30, tuin: 20, klinkers: 6 }      // zoveel meter is één tegel van 256 px
const SPRITE = ['boom1', 'boom2']
const tegels = {}
let tegelsBezig = null
export const tegelsKlaar = () => [...Object.values(TEGEL), ...SPRITE].every(k => tegels[k]?.complete && tegels[k].naturalWidth > 0)
export function laadTegels() {
  if (tegelsBezig) return tegelsBezig
  if (typeof Image === 'undefined') return Promise.resolve(false)
  tegelsBezig = Promise.all([...Object.values(TEGEL), ...SPRITE].map(k => new Promise(ok => {
    const im = new Image(); im.decoding = 'async'
    im.onload = () => ok(true); im.onerror = () => ok(false)
    im.src = new URL('./assets/geomon/wereld/' + k + '.webp?v=1', import.meta.url).href
    tegels[k] = im
  }))).then(r => r.every(Boolean))
  return tegelsBezig
}

// Dakpannen: een klein patroon met rijen pannen (gemaakt in de code, één keer). Rijen liggen langs de dakgoot.
let pannen = null
function pannenPatroon() {
  if (pannen || typeof document === 'undefined') return pannen
  const maak = staand => {
    const c = document.createElement('canvas'); c.width = c.height = 32
    const x = c.getContext('2d')
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 32, 32)
    x.fillStyle = 'rgba(0,0,0,.22)'
    for (let r = 0; r < 4; r++) {                     // 4 rijen pannen, verspringend
      const y = r * 8
      x.fillRect(0, y + 6, 32, 2)                     // schaduw onder de rij
      for (let k = 0; k < 4; k++) x.fillRect((k * 8 + (r % 2) * 4) % 32, y, 1.2, 6)
    }
    x.fillStyle = 'rgba(255,255,255,.35)'
    for (let r = 0; r < 4; r++) x.fillRect(0, r * 8, 32, 1)
    if (!staand) return c
    const d = document.createElement('canvas'); d.width = d.height = 32
    const y = d.getContext('2d'); y.translate(16, 16); y.rotate(Math.PI / 2); y.drawImage(c, -16, -16)
    return d
  }
  pannen = { liggend: maak(false), staand: maak(true) }
  return pannen
}

const hash = (i, j, k = 0) => { const x = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x) }

// De wereld tekenen op een canvas (vierkant, n x n pixels), met pos in het midden en noord boven.
export function tekenWereld(ctx, n, pos, wereld) {
  const mpp = (2 * BEREIK) / n                                  // meter per pixel
  const mLat = 111320, mLon = 111320 * Math.cos(pos.lat * Math.PI / 180)
  const naarX = lon => n / 2 + (lon - pos.lon) * mLon / mpp
  const naarY = lat => n / 2 - (lat - pos.lat) * mLat / mpp
  const px = m => m / mpp
  ctx.clearRect(0, 0, n, n)
  const laag = document.createElement('canvas'); laag.width = laag.height = n
  const l = laag.getContext('2d', { willReadFrequently: true })
  // de wegen, parken en gebouwen uit de kaart; de wegen en gebouwen eerst als masker: daar komen geen bomen, huisjes of golfjes
  const alles = wereld.wegen ? wereld.wegen(pos.lat, pos.lon, BEREIK * 1.3) : []
  const lijnen = alles.filter(w => w.soort !== PARK), parken = alles.filter(w => w.soort === PARK)
  const echt = Boolean(wereld.gebouwenKlaar?.(pos.lat, pos.lon, BEREIK * 1.3))
  const gebouwen = echt ? wereld.gebouwen(pos.lat, pos.lon, BEREIK * 1.3) : []
  const hoeken = g => {                                  // de vier hoeken van een gebouw op het scherm
    const r = g.hoek * Math.PI / 180, c = Math.cos(r), s_ = Math.sin(r), x0 = naarX(g.lon), y0 = naarY(g.lat)
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
      const dx = a * g.b / 2, dy = b * g.l / 2               // b langs de richting (de langste zijde), l dwars erop
      return [x0 + px(dx * c - dy * s_), y0 - px(dx * s_ + dy * c)]
    })
  }
  const pad = (c, punten) => {
    c.beginPath()
    for (let k = 0; k < punten.length; k += 2) {
      const x = naarX(punten[k + 1]), y = naarY(punten[k])
      if (k) c.lineTo(x, y); else c.moveTo(x, y)
    }
  }
  let vrij = () => true
  if (lijnen.length || gebouwen.length) {
    l.lineCap = 'round'; l.lineJoin = 'round'; l.strokeStyle = '#000'; l.fillStyle = '#000'
    for (const w of lijnen) { l.lineWidth = px(WEGSTIJL[w.soort][0] + 5); pad(l, w.punten); l.stroke() }
    for (const g of gebouwen) { if (g.b * g.l > GROOT_GEBOUW) continue; const h = hoeken(g); l.beginPath(); h.forEach(([x, y], k) => (k ? l.lineTo(x, y) : l.moveTo(x, y))); l.closePath(); l.fill() }
    const data = l.getImageData(0, 0, n, n).data
    vrij = (x, y) => { const xi = Math.round(x), yi = Math.round(y); return xi < 0 || yi < 0 || xi >= n || yi >= n || data[(yi * n + xi) * 4 + 3] === 0 }
  }
  // 1. de gebieden: een raster van 20 m, als zachte vlekken
  const STAP = 20, vakken = []
  const iMid = Math.round(pos.lat * mLat / STAP), jMid = Math.round(pos.lon * mLon / STAP)
  const r = Math.ceil(BEREIK * 1.15 / STAP)
  const vlek = document.createElement('canvas'); vlek.width = vlek.height = n
  const v2 = vlek.getContext('2d')
  v2.fillStyle = KLEUR.platteland; v2.fillRect(0, 0, n, n)
  for (let i = iMid - r; i <= iMid + r; i++) for (let j = jMid - r; j <= jMid + r; j++) {
    const lat = i * STAP / mLat, lon = j * STAP / mLon
    const g = wereld.gebied(lat, lon)
    const veilig = wereld.veilig(lat, lon)
    vakken.push({ lat, lon, g, veilig, i, j })
    v2.fillStyle = KLEUR[g] || KLEUR.onbekend
    v2.beginPath(); v2.arc(naarX(lon), naarY(lat), px(STAP * 0.85), 0, Math.PI * 2); v2.fill()
  }
  ctx.save(); ctx.filter = 'blur(' + Math.max(2, px(7)).toFixed(1) + 'px)'; ctx.drawImage(vlek, 0, 0); ctx.restore()
  // v6: daaroverheen de tegels, per gebied (een zachte rand tussen de gebieden), vast op de wereld
  const T = tegelsKlaar()
  const patroon = (naam, c = ctx) => {
    const pt = c.createPattern(tegels[naam], 'repeat'), tp = px(TEGEL_M[naam]), sch = tp / 256
    const ox = ((n / 2 - pos.lon * mLon / mpp) % tp + tp) % tp, oy = ((n / 2 + pos.lat * mLat / mpp) % tp + tp) % tp
    try { pt.setTransform(new DOMMatrix([sch, 0, 0, sch, ox, oy])) } catch (e) {}
    return pt
  }
  if (T) {
    const m = document.createElement('canvas'); m.width = m.height = n
    const mc = m.getContext('2d')
    // de stad: hoeveel van de grond rond een vakje is gebouw? Veel (een centrum): klinkers; weinig (een woonwijk): tuinen
    const opp = gebouwen.map(gb => ({ x: naarX(gb.lon), y: naarY(gb.lat), m2: Math.min(gb.b * gb.l, 900) }))
    for (const v of vakken) {
      if (v.g === 'platteland') v.t = 'gras'
      else if (v.g !== 'stad') v.t = v.g
      else {
        const x = naarX(v.lon), y = naarY(v.lat), r2 = px(18) ** 2
        let m2 = 0
        for (const o of opp) if ((o.x - x) ** 2 + (o.y - y) ** 2 < r2) m2 += o.m2
        v.t = m2 / (Math.PI * 18 * 18) > 0.42 ? 'plein' : 'tuin'
      }
    }
    for (const [g, naam] of Object.entries(TEGEL)) {
      const deze = vakken.filter(v => v.t === g)
      if (!deze.length) continue
      const vlekjes = (straal, kleur) => {
        mc.globalCompositeOperation = 'source-over'; mc.clearRect(0, 0, n, n); mc.fillStyle = kleur
        mc.filter = 'blur(' + Math.max(1.5, px(g === 'water' ? 2.5 : 5)).toFixed(1) + 'px)'
        for (const v of deze) { mc.beginPath(); mc.arc(naarX(v.lon), naarY(v.lat), px(straal), 0, Math.PI * 2); mc.fill() }
      }
      if (g === 'water') {                              // een stenen kade rond het water
        vlekjes(STAP * 0.85 + 2.2, '#b9b2a6'); mc.filter = 'none'; ctx.drawImage(m, 0, 0)
        vlekjes(STAP * 0.85 + 0.9, '#8c857a'); mc.filter = 'none'; ctx.drawImage(m, 0, 0)
      }
      vlekjes(STAP * 0.85, '#000')
      mc.filter = 'none'; mc.globalCompositeOperation = 'source-in'
      mc.fillStyle = patroon(naam, mc); mc.fillRect(0, 0, n, n)
      ctx.drawImage(m, 0, 0)
    }
  }
  // 1b. de parken: een grasveld met een randje
  const parkVlakken = parken.map(w => { const v = []; for (let k = 0; k < w.punten.length; k += 2) v.push([naarX(w.punten[k + 1]), naarY(w.punten[k])]); return v })
  for (const v of parkVlakken) {
    ctx.beginPath(); v.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath()
    ctx.fillStyle = T ? patroon('gras') : '#a3d672'; ctx.fill()
    ctx.strokeStyle = T ? '#3f7a32' : '#6aa646'; ctx.lineWidth = Math.max(1, px(T ? 2.2 : 1.6)); ctx.stroke()   // v6: een heg
  }
  const inPark = (x, y) => parkVlakken.some(v => {
    let binnen = false
    for (let a = 0, b = v.length - 1; a < v.length; b = a++) {
      if ((v[a][1] > y) !== (v[b][1] > y) && x < (v[b][0] - v[a][0]) * (y - v[a][1]) / (v[b][1] - v[a][1]) + v[a][0]) binnen = !binnen
    }
    return binnen
  })
  // 2. wat er in elk gebied staat: golfjes, grassprietjes, huisjes (bomen pas na de wegen)
  const bomen = []
  for (const v of vakken) {
    for (let k = 0; k < 3; k++) {
      const h1 = hash(v.i, v.j, k), h2 = hash(v.j, v.i, k + 9)
      const x = naarX(v.lon + (h1 - 0.5) * STAP / mLon), y = naarY(v.lat + (h2 - 0.5) * STAP / mLat)
      if (v.g === 'water') {
        if (T || k > 1 || !vrij(x, y)) continue               // v6: het water heeft al golfjes
        ctx.strokeStyle = '#cfe9ff88'; ctx.lineWidth = Math.max(1, px(0.8))
        ctx.beginPath(); ctx.ellipse(x, y, px(3 + 3 * h1), px(1.2 + h2), 0, 0, Math.PI * 2); ctx.stroke()
      } else if (v.g === 'platteland') {
        if (T && k === 1 && h1 > 0.9 && vrij(x, y)) { bomen.push([x, y, h1 * 0.4, h2]); continue }   // v6: hier en daar een struik
        if (T && h2 <= 0.82) continue                        // v6: het gras zit in de tegel, alleen nog de bloemetjes
        ctx.strokeStyle = h1 > 0.5 ? '#6fa944' : '#a6d46d'; ctx.lineWidth = Math.max(1, px(0.7))
        ctx.beginPath(); ctx.moveTo(x - px(1), y); ctx.lineTo(x, y - px(2.5)); ctx.lineTo(x + px(1), y); ctx.stroke()
        if (h2 > 0.82) { ctx.fillStyle = h1 > 0.5 ? '#fde68a' : '#fbcfe8'; ctx.beginPath(); ctx.arc(x + px(2), y - px(1), Math.max(1, px(0.9)), 0, Math.PI * 2); ctx.fill() }
      } else if (v.g === 'stad') {
        if (T && v.t === 'tuin' && k < 2 && h1 > 0.62 && vrij(x, y)) { bomen.push([x, y, h1 * 0.35, h2]); continue }   // v6: tuinstruiken
        if (echt || k > 0 || h2 < 0.35 || !vrij(x, y)) continue      // echte gebouwen: dan geen zelfgetekende huisjes
        const b = px(7 + 5 * h1), hgt = px(6 + 4 * h2)
        ctx.fillStyle = '#00000022'; ctx.fillRect(x - b / 2 + px(1.2), y - hgt / 2 + px(1.2), b, hgt)
        ctx.fillStyle = h1 > 0.6 ? '#b4533a' : h1 > 0.3 ? '#8a7f74' : '#c46a4a'; ctx.fillRect(x - b / 2, y - hgt / 2, b, hgt)
        ctx.fillStyle = '#ffffff22'; ctx.fillRect(x - b / 2, y - hgt / 2, b, hgt / 2)
      } else if (v.g === 'bos' && vrij(x, y)) {
        if (inPark(x, y) && (k > 0 || h2 < 0.55)) continue             // in een park: losse bomen op het gras
        bomen.push([x, y, h1, h2])
      }
      if (v.g !== 'bos' && k === 0 && h1 > 0.8 && inPark(x, y) && vrij(x, y)) bomen.push([x, y, h1, h2])   // ook een boom in een stadspark
    }
  }
  // 4. gevaar: één zacht rood waas waar het niet veilig is (behalve water en gebieden zonder kaart)
  l.clearRect(0, 0, n, n); l.fillStyle = '#ef4444'
  let gevaar = 0
  for (const v of vakken) {
    if (v.veilig || v.g === 'onbekend' || v.g === 'water') continue
    l.beginPath(); l.arc(naarX(v.lon), naarY(v.lat), px(STAP * 0.75), 0, Math.PI * 2); l.fill(); gevaar++
  }
  if (gevaar && T) {                                  // v6: gevaar als rode schuine strepen (zoals een gevarenzone in een spel)
    const z = document.createElement('canvas'); z.width = z.height = n
    const zc = z.getContext('2d')
    zc.filter = 'blur(' + Math.max(3, px(6)).toFixed(1) + 'px)'; zc.drawImage(laag, 0, 0); zc.filter = 'none'
    zc.globalCompositeOperation = 'source-in'
    const st = document.createElement('canvas'); st.width = st.height = 16
    const sc = st.getContext('2d'); sc.strokeStyle = '#ef4444'; sc.lineWidth = 4
    sc.beginPath(); sc.moveTo(-4, 20); sc.lineTo(20, -4); sc.moveTo(-4, 4); sc.lineTo(4, -4); sc.moveTo(12, 20); sc.lineTo(20, 12); sc.stroke()
    const pt = zc.createPattern(st, 'repeat'), sch = Math.max(0.6, px(3) / 16)
    try { pt.setTransform(new DOMMatrix([sch, 0, 0, sch, 0, 0])) } catch (e) {}
    zc.fillStyle = pt; zc.fillRect(0, 0, n, n)
    ctx.save(); ctx.globalAlpha = 0.28; ctx.drawImage(z, 0, 0); ctx.restore()
  } else if (gevaar) { ctx.save(); ctx.globalAlpha = 0.2; ctx.filter = 'blur(' + Math.max(3, px(8)).toFixed(1) + 'px)'; ctx.drawImage(laag, 0, 0); ctx.restore() }
  // v6: een schilddak: vier dakvlakken (de nok langs de lange kant), elk met pannen en een eigen tint (licht van linksboven)
  const DAKKLEUR = [['#d2693f', '#b8532f'], ['#c4553a', '#a5422c'], ['#b8613a', '#9c4d2c'], ['#7d8590', '#646b75']]
  const P = T ? pannenPatroon() : null
  function tekenDak(g, hh) {
    const a = px(g.b) / 2, c = px(g.l) / 2, nk = Math.max(0, a - c)       // nok van -nk tot +nk
    const [kl] = [DAKKLEUR[Math.floor(hh * 3.999) % (hh > 0.9 ? 4 : 3)]]
    const tint = (vlak, licht) => {
      ctx.fillStyle = kl[0]; ctx.fill(vlak)
      if (P) { ctx.save(); ctx.clip(vlak); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = ctx.createPattern(vlak.staand ? P.staand : P.liggend, 'repeat')
        const sch = Math.max(0.35, px(0.9) / 8); try { ctx.fillStyle.setTransform(new DOMMatrix([sch, 0, 0, sch, 0, 0])) } catch (e) {}
        ctx.fill(vlak); ctx.restore() }
      ctx.fillStyle = licht > 0 ? 'rgba(255,240,220,' + (0.16 * licht) + ')' : 'rgba(40,10,0,' + (-0.22 * licht) + ')'; ctx.fill(vlak)
    }
    const v = (...pt) => { const q = new Path2D(); pt.forEach(([x, y], k) => (k ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); return q }
    ctx.save(); ctx.translate(naarX(g.lon), naarY(g.lat)); ctx.rotate(-g.hoek * Math.PI / 180)
    // het licht komt van linksboven op het scherm: welk vlak kijkt die kant op?
    const r = g.hoek * Math.PI / 180, licht = (nx, ny) => { const sx = nx * Math.cos(r) + ny * Math.sin(r), sy = -nx * Math.sin(r) + ny * Math.cos(r); return -(sx * 0.6 + sy * 0.8) }
    const boven = v([-a, -c], [a, -c], [nk, 0], [-nk, 0]), onder = v([-a, c], [a, c], [nk, 0], [-nk, 0])
    const links = v([-a, -c], [-a, c], [-nk, 0]), rechts = v([a, -c], [a, c], [nk, 0])
    links.staand = rechts.staand = true
    tint(boven, licht(0, -1)); tint(onder, licht(0, 1)); tint(links, licht(-1, 0)); tint(rechts, licht(1, 0))
    ctx.strokeStyle = 'rgba(60,20,5,.35)'; ctx.lineWidth = Math.max(0.6, px(0.25))
    for (const q of [boven, onder, links, rechts]) ctx.stroke(q)                         // de graten
    ctx.strokeStyle = 'rgba(255,230,200,.55)'; ctx.lineWidth = Math.max(0.8, px(0.45))
    ctx.beginPath(); ctx.moveTo(-nk, 0); ctx.lineTo(nk, 0); ctx.stroke()                // de nok
    ctx.strokeStyle = '#ead2b0'; ctx.lineWidth = Math.max(0.8, px(0.5)); ctx.strokeRect(-a, -c, 2 * a, 2 * c)   // dakrand
    ctx.restore()
  }
  // 4b. de gebouwen: een schaduw, een dak en een nok
  for (const g of gebouwen) {
    const h = hoeken(g), hh = hash(Math.round(g.lat * 1e5), Math.round(g.lon * 1e5))
    const dak = hh > 0.66 ? '#b4533a' : hh > 0.33 ? '#8a7f74' : '#c46a4a'
    const vorm = (dx = 0, dy = 0) => { ctx.beginPath(); h.forEach(([x, y], k) => (k ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy))); ctx.closePath() }
    if (g.b * g.l > GROOT_GEBOUW && T) {                    // v6: een plat dak (grijs, met een rand en wat kastjes)
      vorm(px(2), px(2)); ctx.fillStyle = '#00000038'; ctx.fill()
      vorm(); ctx.fillStyle = '#9aa0a8e6'; ctx.fill(); ctx.strokeStyle = '#d7dbe0'; ctx.lineWidth = Math.max(1, px(1.2)); ctx.stroke()
      ctx.save(); ctx.translate(naarX(g.lon), naarY(g.lat)); ctx.rotate(-g.hoek * Math.PI / 180)
      for (let k = 0; k < 3; k++) {                         // kastjes op het dak (vaste plek per gebouw)
        const kx = (hash(k, hh * 1000) - 0.5) * px(g.b) * 0.6, ky = (hash(hh * 1000, k) - 0.5) * px(g.l) * 0.6, km = px(3 + 2 * hash(k, k, hh))
        ctx.fillStyle = '#0000002e'; ctx.fillRect(kx - km / 2 + px(0.8), ky - km / 2 + px(0.8), km, km)
        ctx.fillStyle = '#c9cdd3'; ctx.fillRect(kx - km / 2, ky - km / 2, km, km)
      }
      ctx.restore()
      continue
    }
    if (g.b * g.l > GROOT_GEBOUW) {                         // een groot gebouw met een rare vorm (station, winkelcentrum):
      vorm(); ctx.fillStyle = '#8f949b70'; ctx.fill()        // doorzichtig grijs, zodat je de straten erdoor nog ziet
      ctx.strokeStyle = '#00000030'; ctx.lineWidth = Math.max(0.8, px(0.4)); ctx.stroke()
      continue
    }
    vorm(px(T ? 2.2 : 1.4), px(T ? 2.2 : 1.4)); ctx.fillStyle = T ? '#00000040' : '#00000030'; ctx.fill()
    if (T) { tekenDak(g, hh); continue }                   // v6: een schilddak met pannen, in elke maat
    vorm(); ctx.fillStyle = dak; ctx.fill(); ctx.strokeStyle = '#00000040'; ctx.lineWidth = Math.max(0.8, px(0.4)); ctx.stroke()
    const [a, b, c, d] = h                                  // de nok: midden van de korte zijden
    ctx.strokeStyle = '#ffffff40'; ctx.lineWidth = Math.max(0.8, px(0.6))
    ctx.beginPath(); ctx.moveTo((a[0] + d[0]) / 2, (a[1] + d[1]) / 2); ctx.lineTo((b[0] + c[0]) / 2, (b[1] + c[1]) / 2); ctx.stroke()
  }
  // 4c. de wegen en paden, bovenop de gebouwen (5 dec 2026): een gebouw is een rechthoekje om het echte gebouw heen en
  // kan dus net over de straat vallen; zo blijft de straat altijd te zien. Rand eerst, dan de vulling; drukke wegen bovenop.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  for (const soort of [3, 2, 4, 1]) {
    let [br, bv, rand, vul] = T && STRAAT_ASFALT[soort] ? STRAAT_ASFALT[soort] : WEGSTIJL[soort]
    let deze = lijnen.filter(w => w.soort === soort)
    if (T && soort === 3) {                            // v6: een pad in de stad is een stoep van tegels, buiten een zandpad
      const inStad = w => { const k = Math.floor(w.punten.length / 4) * 2; return !['bos', 'platteland'].includes(wereld.gebied(w.punten[k], w.punten[k + 1])) }
      const stoep = deze.filter(inStad)
      if (stoep.length) {
        ctx.strokeStyle = '#9a9387'; ctx.lineWidth = Math.max(2, px(4)); ctx.setLineDash([])
        for (const w of stoep) { pad(ctx, w.punten); ctx.stroke() }
        ctx.strokeStyle = '#dcd6ca'; ctx.lineWidth = Math.max(1.5, px(2.8))
        for (const w of stoep) { pad(ctx, w.punten); ctx.stroke() }
      }
      deze = deze.filter(w => !inStad(w))
    }
    if (!deze.length) continue
    ctx.strokeStyle = rand; ctx.lineWidth = Math.max(2, px(br)); ctx.setLineDash([])
    for (const w of deze) { pad(ctx, w.punten); ctx.stroke() }
    ctx.strokeStyle = vul; ctx.lineWidth = Math.max(1.5, px(bv))
    for (const w of deze) { pad(ctx, w.punten); ctx.stroke() }
    if (soort === 1 || soort === 4 || (soort === 2 && T)) {   // middenstreep of bielzen (v6: ook een streep op de straat)
      ctx.strokeStyle = soort === 4 ? '#4b463f' : '#f8fafc'; ctx.lineWidth = Math.max(1, px(soort === 4 ? 2.4 : soort === 2 ? 0.5 : 0.8))
      ctx.setLineDash(soort === 4 ? [px(0.6), px(1.8)] : soort === 2 ? [px(3), px(3)] : [px(5), px(5)])
      for (const w of deze) { pad(ctx, w.punten); ctx.stroke() }
      ctx.setLineDash([])
    }
  }
  // 5. de bomen (bovenop, zodat het bos echt een bos is)
  for (const [x, y, h1, h2] of bomen.sort((a, b) => a[1] - b[1])) {
    const rr = px(3.2 + 2.2 * h1)
    ctx.fillStyle = '#00000033'; ctx.beginPath(); ctx.ellipse(x + rr * 0.3, y + rr * 0.8, rr, rr * 0.45, 0, 0, Math.PI * 2); ctx.fill()
    if (T) { const d = rr * 2.5; ctx.drawImage(tegels[h2 > 0.5 ? 'boom1' : 'boom2'], x - d / 2, y - d / 2, d, d); continue }   // v6
    ctx.fillStyle = h2 > 0.5 ? '#2f6b2a' : '#3d7d2f'; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = h2 > 0.5 ? '#4f9a3c' : '#5fae45'; ctx.beginPath(); ctx.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.55, 0, Math.PI * 2); ctx.fill()
  }
  // 6. de ringen op 50 en 100 m
  ctx.setLineDash([px(4), px(4)]); ctx.strokeStyle = '#e0f2fecc'; ctx.lineWidth = Math.max(1, n / 300)
  for (const m of [50, 100]) { ctx.beginPath(); ctx.arc(n / 2, n / 2, px(m), 0, Math.PI * 2); ctx.stroke() }
  ctx.setLineDash([])
  // v7: de plekken voor de bewegende laag (geomonsfeer.js): water (eendjes, glinsteringen), groen (vlinders),
  // lantaarnpalen langs de straten en de huizen (verlichte ramen); in pixels op dit doek
  const binnen = (x, y) => x > 0 && y > 0 && x < n && y < n
  const plekken = { water: [], groen: [], lampen: [], huizen: [] }
  for (const v of vakken) {
    const x = naarX(v.lon), y = naarY(v.lat)
    if (!binnen(x, y) || !vrij(x, y)) continue
    if (v.g === 'water') plekken.water.push([x, y])
    else if (v.t === 'tuin' || v.g === 'platteland' || inPark(x, y)) plekken.groen.push([x, y])
  }
  plekken.groen.sort((a, b) => hash(a[0], a[1]) - hash(b[0], b[1])); plekken.groen.length = Math.min(plekken.groen.length, 40)
  plekken.water.sort((a, b) => hash(a[1], a[0]) - hash(b[1], b[0]))
  for (const w of lijnen) {
    if (w.soort !== 2 && w.soort !== 1) continue
    const zij = px(WEGSTIJL[w.soort][0] / 2 + 0.6)
    let rest = 14, kant = 1                                           // elke 28 m een lantaarnpaal, om en om aan een kant
    for (let k = 0; k + 3 < w.punten.length; k += 2) {
      const x1 = naarX(w.punten[k + 1]), y1 = naarY(w.punten[k]), x2 = naarX(w.punten[k + 3]), y2 = naarY(w.punten[k + 2])
      const d = Math.hypot(x2 - x1, y2 - y1); if (!d) continue
      let a = rest * px(1)
      while (a < d) {
        const x = x1 + (x2 - x1) * a / d + (y2 - y1) / d * zij * kant, y = y1 + (y2 - y1) * a / d - (x2 - x1) / d * zij * kant
        if (binnen(x, y)) plekken.lampen.push([x, y])
        kant = -kant; a += px(28)
      }
      rest = (a - d) / px(1)
    }
  }
  for (const g of gebouwen) {
    if (g.b * g.l > GROOT_GEBOUW) continue
    const x = naarX(g.lon), y = naarY(g.lat)
    if (binnen(x, y)) plekken.huizen.push([x, y, px(g.b), px(g.l), hash(Math.round(g.lat * 1e5), Math.round(g.lon * 1e5), 3)])
  }
  return { naarX, naarY, mpp, aantalWegen: lijnen.length, aantalParken: parken.length, aantalGebouwen: gebouwen.length, echteGebouwen: echt, tegels: T, plekken }
}

export function openRadarScherm({ tt = s => s, wereld, opSluit = () => {}, opUit = null, opVolgen = () => {}, opAutomaat = null, gebiedTekst = g => g, bron = '',
  nu = () => new Date(), weerOphalen = haalWeer, vastNoord = null, muziek = true } = {}) {
  stijl()
  const el = (tag, k, t) => { const e = document.createElement(tag); if (k) e.className = k; if (t != null) e.textContent = t; return e }
  const laag = el('div', 'gmr'); laag.dataset.geluidAfspelen = '1'; laag.setAttribute('role', 'dialog'); laag.setAttribute('aria-label', tt('Geomon-radar'))
  const kop = el('div', 'gmr-kop')
  const dicht = el('button', 'gmr-dicht', '✕'); dicht.type = 'button'; dicht.setAttribute('aria-label', tt('Sluiten')); dicht.dataset.knop = 'sluit'
  dicht.dataset.label = tt('Sluiten'); dicht.style.setProperty('--icoon', KNOP_ICOON.sluit)
  const titel = el('div', 'gmr-titel', '\u{1F4E1} ' + tt('Geomon-radar'))
  const bereik = el('div', 'gmr-bereik', '◎ ' + MAX + ' m')
  // 🧭 de wereld draait mee (standaard), of noord boven
  let noordBoven = false
  try { noordBoven = localStorage.getItem('fibro_geomon_radar_noord') === '1' } catch (e) {}
  if (typeof vastNoord === 'boolean') noordBoven = vastNoord      // v12: vast gekozen (de demo op de startpagina), niet bewaard
  const draaiKnop = el('button', 'gmr-draai', '\u{1F9ED}'); draaiKnop.type = 'button'; draaiKnop.dataset.knop = 'draai'; draaiKnop.dataset.label = tt('Kompas')
  // v13: 🔊 muziek aan of uit (bewaard op dit toestel)
  const muziekKnop = el('button', 'gmr-muziek'); muziekKnop.type = 'button'; muziekKnop.dataset.knop = 'muziek'; muziekKnop.dataset.label = tt('Muziek')
  const toonMuziek = () => {
    const aan = radarMuziekAan()
    muziekKnop.textContent = aan ? '\u{1F50A}' : '\u{1F507}'
    muziekKnop.setAttribute('aria-pressed', aan ? 'true' : 'false')
    muziekKnop.style.setProperty('--icoon', aan ? KNOP_ICOON.muziekAan : KNOP_ICOON.muziekUit)
    muziekKnop.setAttribute('aria-label', tt(aan ? 'Muziek uit' : 'Muziek aan'))
  }
  // v17 (10 dec 2026): ⏻ de radar uit (dan gebruikt de app je locatie niet meer); alleen als de widget dat aanbiedt
  const uitKnop = el('button', 'gmr-muziek gmr-uit', '⏻'); uitKnop.type = 'button'; uitKnop.dataset.knop = 'uit'
  uitKnop.title = tt('Radar uit'); uitKnop.setAttribute('aria-label', tt('Radar uit'))
  uitKnop.dataset.label = tt('Uit'); uitKnop.style.setProperty('--icoon', KNOP_ICOON.uit)
  if (muziek) kop.append(dicht, titel, ...(opUit ? [uitKnop] : []), muziekKnop, draaiKnop, bereik)
  else kop.append(dicht, titel, ...(opUit ? [uitKnop] : []), draaiKnop, bereik)
  const status = el('div', 'gmr-status')
  const rond = el('div', 'gmr-rond')
  // De wereld (kaart, markers en de N) draait samen; de zwaai, jij en de ringlabels niet
  const draaiLaag = el('div', 'gmr-wereld')
  const doek = el('canvas')
  const markers = el('div'); markers.style.cssText = 'position:absolute;inset:0'
  const zwaai = el('div', 'gmr-zwaai'), ik = el('div', 'gmr-ik'), noord = el('div', 'gmr-n', 'N')
  const r50 = el('div', 'gmr-ring', '50 m'), r100 = el('div', 'gmr-ring', '100 m')
  // v7: de bewegende laag (geomonsfeer.js): leven, dag en nacht, weer. Hij draait mee met de wereld.
  const sfeerDoek = el('canvas', 'gmr-sfeer'); sfeerDoek.setAttribute('aria-hidden', 'true')
  let beweging = true
  try { beweging = !window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
  // v15: het weer (regen, sneeuw) op een eigen doek dat niet meedraait: neerslag valt altijd van boven naar beneden
  const weerDoek = el('canvas', 'gmr-sfeer gmr-weer'); weerDoek.setAttribute('aria-hidden', 'true')
  let licht = begintLicht()                                         // v17: de lichte stand (zwakke telefoon)
  const sfeer = maakSfeer(sfeerDoek, { nu, beweging, weerDoek, licht })
  let weerTijd = 0
  draaiLaag.append(doek, sfeerDoek, markers, noord)
  rond.append(draaiLaag, weerDoek, zwaai, r50, r100, ik)
  const legenda = el('div', 'gmr-legenda')
  for (const [kleur, naam, lijn] of [[KLEUR.bos, 'bos'], [KLEUR.water, 'water'], [KLEUR.stad, 'stad'], [WEGSTIJL[2][3], 'wegen', 1], ['#ef4444', 'gevaar', 1]]) {
    const s = el('span'); const i = el('i', lijn ? 'lijn' : ''); i.style.background = kleur; s.append(i, document.createTextNode(tt(naam))); legenda.append(s)
  }
  const paneel = el('div', 'gmr-paneel')
  // Geomon is gemaakt met behulp van OpenStreetMap: altijd zichtbaar, met een link naar de licentie (ODbL)
  const bronEl = el('a', 'gmr-bron', bron); bronEl.href = OSM_LINK; bronEl.target = '_blank'; bronEl.rel = 'noopener'
  const weerBron = el('a', 'gmr-bron', tt(WEER_BRON)); weerBron.href = WEER_LINK; weerBron.target = '_blank'; weerBron.rel = 'noopener'
  // v14 (9 dec 2026): sta je bij een of meer automaten, dan zie je hier de knop om iets te kopen (zoals op de widget)
  const automaatKnop = el('button', 'gmr-automaat'); automaatKnop.type = 'button'; automaatKnop.dataset.knop = 'automaten'; automaatKnop.hidden = true
  automaatKnop.onclick = () => opAutomaat?.(null)
  // v16: ⚔️ Oefenen (twee van je eigen geomon tegen elkaar), alleen waar het mag
  // v20: de knop staat op het groene schermpje (in tekenPaneel), niet meer los onder het glas; ⚔️ Oefenen is van de radar af
  automaatKnop.classList.add('gmr-volg')
  let automatenHier = 0
  // v18: alles zit in het apparaat (het plaatje ligt over de kaart en het schermpje; de knoppen liggen erbovenop)
  const toestel = el('div', 'gmr-toestel')
  const kast = el('img', 'gmr-kast'); kast.src = TOESTEL; kast.alt = ''; kast.setAttribute('aria-hidden', 'true'); kast.draggable = false
  const lcd = el('div', 'gmr-lcd'); lcd.append(status, paneel)
  const lamp = (k, x, y) => { const l = el('i', 'gmr-led ' + k); l.style.left = (x / TOESTEL_B * 100) + '%'; l.style.top = (y / TOESTEL_H * 100) + '%'; return l }
  const lampen = [lamp('groen actief', 357, 122), lamp('blauw gps', 394, 122), lamp('groen s1', 260, 1112), lamp('blauw s2', 297, 1112), lamp('geel s3', 335, 1112)]
  const naald = el('i', 'gmr-naald'); naald.setAttribute('aria-hidden', 'true')
  const voet = el('div', 'gmr-voet'); voet.append(bronEl, weerBron)
  toestel.append(rond, lcd, kast, kop, ...lampen, naald, voet, legenda)
  laag.append(toestel)
  document.body.append(laag)
  // de meter (koud = links, warm = rechts) en de lampjes voor de signaalsterkte; null = geen signaal gekozen
  const zetMeter = wm => {
    toestel.style.setProperty('--wijzer', (wm == null ? -55 : -55 + 110 * Math.max(0, Math.min(1, wm))).toFixed(0) + 'deg')
    toestel.dataset.sterk = wm == null ? '0' : wm > 0.66 ? '3' : wm > 0.33 ? '2' : '1'
  }
  zetMeter(null)
  laag.classList.toggle('licht', licht); laag.dataset.licht = licht ? '1' : '0'

  let toestand = {}, gekozen = null, wereldOp = null, n = 0
  let wereldProj = null, traag = 0                                // v17: de laatst getekende wereld, en hoe vaak die traag was
  const gekozenAutomaat = () => (toestand.automaten || []).find(a => automaatId(a) === gekozen) || null

  // ---- meedraaien ----
  let hoek = 0, kompasTijd = 0, pijlEl = null       // hoek: waar je heen kijkt (graden vanaf noord, doorgeteld: geen sprong bij 360)
  function zetDraai() {
    const h = noordBoven ? 0 : hoek
    draaiLaag.style.transform = 'rotate(' + (-h).toFixed(1) + 'deg)'
    sfeer.zet({ hoek: h })
    rond.style.setProperty('--tegen', h.toFixed(1) + 'deg')
    ik.classList.toggle('kijkt', !noordBoven)
    laag.dataset.draai = String(Math.round(((h % 360) + 360) % 360))
    draaiKnop.setAttribute('aria-pressed', String(!noordBoven))
    draaiKnop.style.setProperty('--icoon', noordBoven ? KNOP_ICOON.noord : KNOP_ICOON.mee)
    draaiKnop.title = tt(noordBoven ? 'Noord boven' : 'De wereld draait met je mee')
    draaiKnop.setAttribute('aria-label', draaiKnop.title)
    const s = (toestand.signalen || []).find(x => x.id === gekozen) || gekozenAutomaat()
    if (pijlEl && s && toestand.pos) pijlEl.style.transform = 'rotate(' + (richtingTot(toestand.pos, s) - h).toFixed(0) + 'deg)'
  }
  function richting(nieuw, zacht = 0.35) {           // naar een nieuwe richting, een beetje afgevlakt (het kompas trilt)
    if (!Number.isFinite(nieuw)) return
    const d = ((nieuw - hoek) % 360 + 540) % 360 - 180
    hoek += Math.abs(d) > 120 ? d : d * zacht
    // v17: het kompas meldt zich tientallen keren per seconde: hooguit één keer per beeld draaien
    if (draaiStraks) return
    if (typeof requestAnimationFrame !== 'function') { zetDraai(); return }
    draaiStraks = requestAnimationFrame(() => { draaiStraks = 0; if (laag.isConnected) zetDraai() })
  }
  let draaiStraks = 0
  const scherm = () => { try { return screen.orientation?.angle || window.orientation || 0 } catch (e) { return 0 } }
  const opKompas = e => {
    let h = null
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading             // iPhone
    else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha                     // Android
    if (h == null) return
    kompasTijd = Date.now()
    richting((h + scherm()) % 360)
  }
  const kompasAan = () => {
    window.addEventListener('deviceorientationabsolute', opKompas)
    window.addEventListener('deviceorientation', opKompas)
  }
  const kompasUit = () => {
    window.removeEventListener('deviceorientationabsolute', opKompas)
    window.removeEventListener('deviceorientation', opKompas)
  }
  // Op een iPhone mag het kompas pas na toestemming; dat moet in een tik (het openen van de radar of de knop 🧭)
  const vraagKompas = () => {
    kompasAan()                                       // luisteren mag altijd: zonder toestemming komt er gewoon niets binnen
    try {
      const D = window.DeviceOrientationEvent
      if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => {})
    } catch (e) {}
  }
  if (!noordBoven) vraagKompas()
  draaiKnop.onclick = () => {
    noordBoven = !noordBoven
    if (typeof vastNoord !== 'boolean') try { if (noordBoven) localStorage.setItem('fibro_geomon_radar_noord', '1'); else localStorage.removeItem('fibro_geomon_radar_noord') } catch (e) {}
    if (!noordBoven) vraagKompas()
    zetDraai()
  }
  zetDraai()

  // ---- muziek (v13) ----
  let muziekKlok = null
  const muziekWeer = () => {
    if (!laag.isConnected) { clearInterval(muziekKlok); return }      // de radar is weg (ook zonder sluit)
    if (muziek && radarMuziekAan() && !speeltNu()) speelTitelMuziek(RADAR_DEUNTJE)
  }
  const muziekStop = () => { if (speeltNu() === RADAR_DEUNTJE) stopTitelMuziek(0.6) }
  if (muziek) {
    toonMuziek()
    muziekKnop.onclick = () => {
      const aan = !radarMuziekAan()
      try { if (aan) localStorage.removeItem(MUZIEK_SLEUTEL); else localStorage.setItem(MUZIEK_SLEUTEL, 'uit') } catch (e) {}
      if (aan && !muziekAan()) zetMuziek(true)          // de muziek stond overal uit: jij zet hem hier weer aan
      toonMuziek()
      if (aan) muziekWeer(); else muziekStop()
    }
    muziekWeer()
    // Was er even een ander deuntje (een gevecht), dan gaat de radarmuziek daarna vanzelf verder
    muziekKlok = setInterval(muziekWeer, 1500)
  }

  const sluit = () => { kompasUit(); sfeer.stop(); clearInterval(muziekKlok); if (muziek) muziekStop(); laag.remove(); opSluit() }
  dicht.onclick = sluit
  uitKnop.onclick = () => { sluit(); opUit?.() }

  function maat() {
    const b = rond.getBoundingClientRect().width || 300
    const dpr = Math.min(licht ? 1 : 2, window.devicePixelRatio || 1)     // v17: licht = gewone scherpte
    n = Math.round(b * dpr)
    if (doek.width !== n) { doek.width = doek.height = n; wereldOp = null }
  }

  function tekenPaneel() {
    const t = toestand, s = (t.signalen || []).find(x => x.id === gekozen) || null
    paneel.replaceChildren()
    zetMeter(null)
    toestel.dataset.actief = t.pos ? '1' : '0'
    if (!t.pos) { paneel.append(el('div', 'gmr-leeg', tt('Zoeken naar je plek (GPS)...'))); return }
    const au = s ? null : gekozenAutomaat()
    if (au) {                                         // een automaat (5 dec 2026): welke, waar, hoe ver en welke kant
      const r1 = el('div', 'gmr-rij')
      r1.append(el('div', 'gmr-p-titel', (au.icoon || '\u{1F3E7}') + ' ' + tt(au.naam || 'Automaat')), el('div', 'gmr-afstand', Math.round(afstandTot(t.pos, au)) + ' m'))
      const r2 = el('div', 'gmr-rij')
      const rEl = el('div', 'gmr-richting')
      pijlEl = el('span', 'gmr-pijl', '\u2B06\uFE0F'); pijlEl.setAttribute('aria-hidden', 'true')
      rEl.append(pijlEl, document.createTextNode(' ' + tt(windstreek(richtingTot(t.pos, au)))))
      r2.append(el('div', 'gmr-hint', tt(PLEK_TEKST[au.soort] || 'Automaat')), rEl)
      paneel.dataset.signaal = automaatId(au)
      paneel.dataset.automaat = au.automaat || ''
      if (au.hier && opAutomaat) {                    // v14 (9 dec 2026): je staat ervoor: kopen vanaf de radar
        const koop = el('button', 'gmr-volg gmr-koop', '\u{1F6D2} ' + tt('Kopen')); koop.type = 'button'; koop.dataset.knop = 'kopen'
        koop.onclick = () => opAutomaat(au)
        paneel.append(r1, r2, koop)
      } else paneel.append(r1, r2, el('div', 'gmr-leeg', tt('Loop erheen om iets te kopen.')))
      return
    }
    delete paneel.dataset.automaat
    if (!s) {
      const tip = (t.signalen || []).length ? tt('Tik op een signaal om te zien wat het is.') : tt('Nog geen signalen. Loop een stukje...')
      if (automatenHier) {                           // v20: een automaat hier: de melding en de knop op het schermpje
        const r1 = el('div', 'gmr-rij'), r2 = el('div', 'gmr-rij')
        r1.append(el('div', 'gmr-hier', '\u{1F3E7} ' + (automatenHier > 1 ? tt('{n} automaten hier', { n: automatenHier }) : tt('Automaat hier'))))
        r2.append(el('div', 'gmr-hint', tip))
        paneel.append(r1, r2, automaatKnop)
      } else paneel.append(el('div', 'gmr-leeg', tip))
      return
    }
    const m = Math.round(afstandTot(t.pos, s)), wr = windstreek(richtingTot(t.pos, s)), wm = warmte(s, t.pos)
    zetMeter(wm)
    const r1 = el('div', 'gmr-rij')
    r1.append(el('div', 'gmr-p-titel', '\u{1F4F6} ' + tt('Gekozen signaal')), el('div', 'gmr-afstand', m + ' m'))
    const r2 = el('div', 'gmr-rij')
    const rEl = el('div', 'gmr-richting')
    pijlEl = el('span', 'gmr-pijl', '\u2B06\uFE0F'); pijlEl.setAttribute('aria-hidden', 'true')
    rEl.append(pijlEl, document.createTextNode(' ' + tt(wr)))
    r2.append(el('div', 'gmr-hint', tt(hint(s))), rEl)
    const onder = el('div', 'gmr-onder')
    const volg = el('button', 'gmr-volg', '\u{1F463} ' + tt(t.gevolgd === s.id ? 'Volgen aan' : 'Volgen')); volg.type = 'button'; volg.dataset.knop = 'volg'
    volg.setAttribute('aria-pressed', String(t.gevolgd === s.id))
    volg.onclick = () => opVolgen(t.gevolgd === s.id ? null : s.id)
    const warm = el('div', 'gmr-warm')
    const wr1 = el('div', 'gmr-warm-rij'); wr1.append(el('span', '', tt('Koud')), el('span', '', tt('Warm')))
    const balk = el('div', 'gmr-balk'); const b = el('b'); b.style.left = Math.round(wm * 100) + '%'; balk.append(b)
    balk.setAttribute('role', 'meter'); balk.setAttribute('aria-valuemin', '0'); balk.setAttribute('aria-valuemax', '100'); balk.setAttribute('aria-valuenow', String(Math.round(wm * 100)))
    const sterk = el('div', '', tt('Signaalsterkte: {s}', { s: tt(wm > 0.66 ? 'sterk' : wm > 0.33 ? 'middel' : 'zwak') }))
    warm.append(wr1, balk, sterk)
    onder.append(volg, warm)
    paneel.dataset.signaal = s.id
    paneel.append(r1, r2, onder)
  }

  function tekenMarkers(proj) {
    markers.replaceChildren()
    const t = toestand
    if (!t.pos || !proj) return
    const breed = rond.getBoundingClientRect().width || 300, schaal = breed / n
    const zet = (knop, lat, lon) => {
      let x = proj.naarX(lon) * schaal, y = proj.naarY(lat) * schaal
      const dx = x - breed / 2, dy = y - breed / 2, r = Math.hypot(dx, dy), max = breed / 2 * 0.86
      if (r > max) { x = breed / 2 + dx / r * max; y = breed / 2 + dy / r * max; knop.classList.add('rand') }   // verder weg: aan de rand
      knop.style.left = x + 'px'; knop.style.top = y + 'px'
      if (y < breed * 0.3) knop.classList.add('onder')                 // bovenaan: het labeltje eronder (anders valt het weg)
    }
    for (const a of t.automaten || []) {
      const aid = automaatId(a)
      const k = el('button', 'gmr-marker automaat' + (aid === gekozen ? ' gekozen' : '')); k.type = 'button'; k.dataset.automaat = a.soort
      const im = el('img'); im.src = markerAdres('automaat'); im.alt = tt('Automaat'); k.append(im)
      k.title = tt('Automaat') + ' · ' + a.afstand + ' m'
      k.dataset.label = tt('Automaat') + ' · ' + Math.round(afstandTot(t.pos, a)) + ' m'
      k.setAttribute('aria-label', tt(a.naam || 'Automaat') + ', ' + Math.round(afstandTot(t.pos, a)) + ' m')
      k.onclick = () => { gekozen = aid; tekenMarkers(proj); pijlEl = null; tekenPaneel(); zetDraai() }   // 5 dec 2026: kiezen
      zet(k, a.lat, a.lon); markers.append(k)
    }
    for (const s of t.signalen || []) {
      const k = el('button', 'gmr-marker' + (s.zwak ? ' zwak' : '') + (s.id === gekozen ? ' gekozen' : '')); k.type = 'button'
      k.dataset.signaal = s.id; k.dataset.soort = s.soort
      k.dataset.label = tt('Signaal') + ' · ' + Math.round(afstandTot(t.pos, s)) + ' m'
      const im = el('img'); im.src = markerAdres(s.soort); im.alt = tt(hint(s)); k.append(im)
      k.setAttribute('aria-label', tt(hint(s)) + ', ' + Math.round(afstandTot(t.pos, s)) + ' m')
      k.onclick = () => { gekozen = s.id; tekenMarkers(proj); pijlEl = null; tekenPaneel(); zetDraai() }
      zet(k, s.lat, s.lon); markers.append(k)
    }
  }

  // v17: hoeveel wegen en gebouwen er hier zijn: komt er meer van de kaart binnen, dan de wereld opnieuw tekenen
  function kaartSleutel(p) {
    const w = wereld.wegen ? wereld.wegen(p.lat, p.lon, BEREIK * 1.3).length : 0
    const g = wereld.gebouwenKlaar?.(p.lat, p.lon, BEREIK * 1.3) ? wereld.gebouwen(p.lat, p.lon, BEREIK * 1.3).length : -1
    return w + '|' + g
  }

  function werkBij(nieuw) {
    toestand = { ...toestand, ...nieuw }
    const t = toestand
    // geen kompas (of al even niets gehoord): draai met de richting waarin je loopt
    if (Number.isFinite(nieuw.richting) && Date.now() - kompasTijd > 3000) richting(nieuw.richting, 1)
    if (gekozen && !(t.signalen || []).some(s => s.id === gekozen) && !gekozenAutomaat()) gekozen = null
    if (!gekozen && t.gevolgd && (t.signalen || []).some(s => s.id === t.gevolgd)) gekozen = t.gevolgd
    status.replaceChildren()
    if (t.pos) {
      status.append(document.createTextNode((t.gebiedIcoon || '') + ' ' + tt(gebiedTekst(t.gebied || 'onbekend')) + ' · ' + tt('Omgeving scannen...') + ' '), el('b', '', '\u{1F4E1} ' + tt('Actief')))
    } else status.textContent = tt('Zoeken naar je plek (GPS)...')
    maat()
    let proj = null
    if (t.pos) {
      // v17: alleen opnieuw als je echt verder bent, of als er meer van de kaart is (of een andere maat)
      const sleutel = n + '|' + (wereldOp ? 'ok' : 'nieuw') + '|' + kaartSleutel(t.pos)
      if (!wereldProj || moetOpnieuw(wereldProj, { pos: t.pos, sleutel })) {
        const t0 = performance.now()
        proj = tekenWereld(doek.getContext('2d'), n, t.pos, wereld)
        const duur = performance.now() - t0
        wereldOp = t.pos
        wereldProj = { proj, pos: t.pos, sleutel: n + '|ok|' + kaartSleutel(t.pos) }
        laag.dataset.wereldGetekend = String((Number(laag.dataset.wereldGetekend) || 0) + 1)
        sfeer.zet({ n, plekken: proj.plekken, pos: t.pos })
        if (!licht && duur > TRAAG_MS && ++traag >= 2) {               // twee keer traag: de lichte stand (en onthouden)
          licht = true; laag.classList.add('licht'); laag.dataset.licht = '1'
          try { localStorage.setItem(LICHT_SLEUTEL, '1') } catch (e) {}
          wereldProj = null; setTimeout(() => { if (laag.isConnected) werkBij({}) }, 0)
        }
      } else proj = wereldProj.proj
      if (Date.now() - weerTijd > 30 * 60e3) {                    // het weer: hooguit eens per half uur (en bewaard op dit toestel)
        weerTijd = Date.now()
        Promise.resolve(weerOphalen(t.pos.lat, t.pos.lon)).then(w => { if (w && laag.isConnected) sfeer.zet({ weer: w }) }).catch(() => {})
      }
      const breed = rond.getBoundingClientRect().width || 300
      r50.style.left = r100.style.left = '50%'
      r50.style.top = (breed / 2 - 50 / BEREIK * breed / 2) + 'px'; r100.style.top = (breed / 2 - 100 / BEREIK * breed / 2) + 'px'
      laag.dataset.wegen = String(proj.aantalWegen); laag.dataset.parken = String(proj.aantalParken)
      laag.dataset.gebouwen = proj.echteGebouwen ? String(proj.aantalGebouwen) : 'zelf'
    }
    const nHier = opAutomaat ? Number(t.automatenHier) || 0 : 0
    automatenHier = nHier
    automaatKnop.hidden = !nHier
    automaatKnop.textContent = '\u{1F6D2} ' + tt('Kopen')      // v20: wat en hoeveel staat links op het schermpje
    tekenMarkers(proj)
    pijlEl = null
    tekenPaneel()
    zetDraai()
  }

  // v6: de tegels laden; zodra ze er zijn, de wereld opnieuw tekenen (en de legenda: wegen = asfalt)
  laadTegels().then(ok => {
    if (!ok || !laag.isConnected) return
    const w = [...legenda.querySelectorAll('span')].find(x => x.textContent === tt('wegen'))?.querySelector('i')
    if (w) w.style.background = STRAAT_ASFALT[2][3]
    wereldOp = null; wereldProj = null; werkBij({})
  })
  return { el: laag, werkBij, sluit, kies: id => { gekozen = id; werkBij({}) }, sfeer, muziekWeer }
}

export { ZWAK_MAX }
