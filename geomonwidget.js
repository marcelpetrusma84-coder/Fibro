// geomonwidget.js (v13, 4 dec 2026, Marcel) - de widget 🥚 Geomon op Home: je geomon woont hier.
// 15 dec 2026 (Marcel): de widget inklappen (knop ▴ in de kop), en je hoort je geomon alleen op Home: niet tijdens een
// spel, niet ingeklapt en niet net nadat je een andere widget gebruikte (speeltSpel, magVanzelfGeluid).
// 14 dec 2026 (Marcel): moe = hij slaapt: zijn rug, stil, Z's en gesnurk (geomongeluid.js 'snurk').
// 14 dec 2026 (Marcel): 😴 het balkje Moe, en tekeningetjes bij zijn hoofd die laten zien hoe hij zich voelt (geomonsymbool.js).
// 14 dec 2026 (Marcel): Dr. Geo leest zijn tips voor met een passende stem (voorlezer.js, openTips).
// 14 dec 2026 (Marcel): onder 🎾 Spelen ook ⚔️ Oefengevecht (oefenGevecht('park'), overal te kiezen).
// 14 dec 2026 (Marcel): 🎾 Spelen = penalty's schieten in de woonkamer of de achtertuin (geomonpenalty.js, speelPenalty).
// 13 dec 2026 (Marcel): de radarknop is Marcels ronde radar (assets/geomon/radarknop.webp); aan = hij gloeit cyaan.
// v59 (11 dec 2026, Marcel): ⚔️ Oefenen via de radar (oefenGevecht): in een park of de stad twee van je eigen geomon tegen
// elkaar, zonder ervaring en zonder schade; wel blijer, hongeriger en viezer (G.naOefenen).
// v58 (11 dec 2026, Marcel): sta je in een park (bos, stad of platteland, binnen een parkvlak uit de kaart), dan vecht je op
// Marcels stadspark (veldGebied, geomonveld.js 'park'). Daarvoor halen we de wegtegel hier ook op zonder radarscherm.
// v54 (11 dec 2026, Marcel): 2 tegen 2 - elke geomon springt bij een aanval naar zijn doelwit toe (dubbelSprong; eerst
// won het ademen het van de aanval, dus bewoog niemand), en wie verslagen of uitgeput is, verdwijnt en komt niet terug
// in beeld (.gmd-mijn.op vervaagt, .uit = meteen weg; ook in de Arena).
// v53 (10 dec 2026, Marcel): de knoppen Voeren/Borstelen/Spelen/Tas onder de widget zijn weg: alles via het wolkje (met 🎒 Tas erbij).
// v52 (10 dec 2026, Marcel): één radarknop (tik = aan en meteen het radarscherm; ⏻ daar = uit), vliegjes om een heel vieze
// geomon (met gezoem), wassen met water en bubbels bij schoonmaken, een knorrende maag bij heel erge honger (geomongeluid.js v2).
// v51 (10 dec 2026, Marcel): het statusbord (gmw-status): naam, level en hoe hij zich voelt, en vier balken met een naam:
// Blij (groen), Buik (rood), Schoon (blauw), Leven (geel).
// v50 (10 dec 2026, Marcel): tik op je geomon = zijn dierengeluidje (geomongeluid.js) en het wolkje "Wat wil je doen?"
// (verzorgMenu: ❤️ Liefde, 💩 Opruimen, 🍗 Voeren, 🎾 Spelen; in het verblijf laat hij je geomon eerst vrij). Een wilde
// geomon maakt zijn geluid, lager (wild).
// v49 (10 dec 2026, Marcel): 👥 samen lopen met een vriend (geomonsamen.js): staat 👥 aan en is een vriend die ook Geomon speelt
// bij je (± 25 m, zonder je plek te delen), dan zien jullie dezelfde signalen (die van de baas) en vechten jullie samen: ieder
// zijn eigen geomon (dubbelGevecht met samen; de baas rekent uit, de gast stuurt zijn keuze). Wie vangt, krijgt hem.
// v50 (12 dec 2026, Marcel): vangen = een kartonnen doos valt op de geomon (geomondoos.js: plof, stofwolk; gelukt = de doos
// blijft dicht, geen digitaliseren meer; te sterk = hij gooit de doos weg); de opslag is Marcels verhuisdoos met een briefje; na de opslag de pagina van Dr. Geo (zijn foto) met
// 📖 Geopedia (G.pediaVan: gevangen, gezien, onbekend), 💡 Handige tips (DR_GEO_TIPS) en 👥 Samen spelen (samen lopen, Arena).
// v48 (10 dec 2026, Marcel): je team van 6 (geomon.js teamVan): alleen die bladeren, vechten en verzorg je. Het zevende vakje
// 📦 is de opslag (tekenOpslagPagina, openOpslag): de rest slaapt, met ⇄ wissel je er een met je team. In een gevecht wissel
// je ook door over je geomon te vegen (veegInGevecht; kost je beurt, ook bij 2 tegen 2).
// v46 (10 dec 2026, Marcel): 2 tegen 2 (geomondubbel.js, dubbelGevecht): met meer dan één fitte geomon de helft van de
// keren twee wilde tegelijk, of een wilde met een kist (links). Tik op een tegenstander om te kiezen tegen wie; per geomon
// een aanval of verdedigen; vangen en vluchten kosten de hele beurt; uitgeput = een ander uit je team erin. Testknoppen 👥 en 👥🧰.
// v45 (10 dec 2026, Marcel): het gevechtsveld (geomonveld.js): Marcels achtergrond per omgeving en weer (ook bij de
// ontmoeting en het kerkhof), diepte (gmv-diepte: de tegenstander achteraan en kleiner, jij groot vooraan, schaduwen op de
// grond; de kist links achteraan) en liggend spelen (het veld links, de knoppen rechts).
// v44 (9 dec 2026, Marcel): evolueren (speelEvoluties): haalt je geomon in een gevecht het level van zijn evolutie, dan zie
// je hem na Klaar veranderen (de schildpad: Schildvuist op level 16, Schildridder op 32). Een wilde op een hoog level is al
// de sterkere vorm (G.vormOpLevel).
// v43 (9 dec 2026, Marcel): staan er meer automaten bij elkaar (automatenHier), dan heet de knop "Automaten (n)" en kies je
// er een uit een lijstje (kiesAutomaat). Kopen kan ook vanaf de radar (de automaat komt over de radar: .gmo.boven). Een
// zorgkoffer in de stad (kofferGevonden): Marcels rode koffer, de geneesmiddelen gaan in je tas. De rode melding (honger)
// laat de kaartknop 🗺️ vrij (.met-radar), de knop Automaten staat links boven het signalenbalkje (.met-automaat).
//
// In gewone woorden:
//   - Nog geen geomon? Dan kies je één van drie eieren; daar komt je eerste geomon uit.
//   - 🏠 Verblijf: je geomon woont in zijn hokje en rust (zijn meters zakken half zo snel).
//   - 🌿 Vrij: je laat hem eruit, dan is hij in tamagotchi-modus: voeren, borstelen en spelen.
//   - 📡 Radar aan/uit: met de radar aan telt de app hoeveel je loopt (geomonradar.js); elke 100 meter kom je een wilde
//     geomon tegen uit het gebied waar je bent (geomongebied.js). Vangen = 3 pogingen; een gevangen geomon wordt
//     (12 dec 2026: met een kartonnen doos gevangen, geomondoos.js) en woont daarna in je verblijf. Radar uit = de GPS blijft helemaal uit.
//   - ⚔️ Vechten (fase 3, geomongevecht.js): je actieve geomon vecht beurt om beurt tegen de wilde; winnen geeft
//     ervaring en levels. Een verzwakte wilde geomon is makkelijker te vangen. Vierde meter ❤️ Leven: na een gevecht
//     komt het langzaam terug (in het verblijf het snelst); onder 20% kan hij niet vechten.
//   - 🪙 Munten en 🎒 tas (fase 4): munten verdien je met lopen, winnen en vangen. Sta je met de radar aan bij een
//     supermarkt of drogist (geomonwinkels.js), dan verschijnt de automaat: eten of zorgspullen kopen. Voeren gaat met eten
//     uit je tas. In de testmodus staan er ook knoppen 🛒 en 💊 om een automaat te openen.
//     v12 (2 dec 2026, Marcel): zes automaten in Marcels eigen plaatjes (UITERLIJK, assets/geomon/automaat-*.webp): zorg bij
//     de drogist, eten bij de supermarkt, gewoon of snack bij tankstations, restaurants en winkelcentra, een begroeide die
//     zomaar in bos of natuur staat en een roestige in de stad (goedkoper, maar soms zit hij vast). Staat er een
//     begroeide of roestige binnen 300 m, dan zie je "🏧 automaat ± 120 m". Testknop 🏧: de andere vier om de beurt.
//   - Overlijden (1 dec 2026, Marcel): is de buik van je actieve geomon leeg, dan zie je een waarschuwing; na een week zonder
//     eten is hij overleden (geomon.js) en staat er een leeg hok met een grafje. Vang een nieuwe met de radar, of kies een
//     andere uit je verzameling. Bij een kerkhof (geomonwinkels.js) zweeft de geest van een overleden geomon: doorzichtig,
//     met een stralenkrans. Testmodus: knop 👻.
//   - Een wilde geomon (2 dec 2026, Marcel): het beeld knippert (wit, wit, wit) en sluit als twee zwarte balken, dan
//     verschijnt hij; met Vechten nog een korte flits naar het gevechtsscherm. Er speelt een eigen gevechtsdeuntje
//     ('geomon' in titelmuziek.js) tot je het scherm sluit. Muziek uit (de titelmuziek-knop) = stil. Op de iPhone begint
//     het geluid pas na een tik als je de app een tijd niet hebt aangeraakt (zo werken browsers).
//   - Meer dan één geomon: met ◀ ▶ of door te vegen (links/rechts) kies je wie er in de widget woont (10 dec 2026: alleen je
//     team van 6; het zevende vakje 📦 is de opslag met de rest, die slapen). In een gevecht
//     kun je met 🔄 Wissel een andere geomon erin sturen; is de jouwe uitgeput, dan kies je de volgende.
//   - 🛡️ Verdedigen (2 dec 2026, Marcel): je gaat eerst, er komt maar de helft van de schade door en je laadt op (⚡,
//     hoogstens 3). Je volgende aanval die raakt is per ⚡ 25% sterker. De levensbalken zijn die van Koningsjacht
//     (levensbalk.js): groen met een schadestreep die even blijft staan.
//   - Meer uit Koningsjacht (2 dec 2026, Marcel): de blauwe schildbalk (hoeveel je schild opvangt), types met
//     immuniteit (geomongevecht.js: 🌾 💧 🌲, "Super effectief!"), duidelijke meldingen, 🐢 rustige zetten (bewaard op dit
//     toestel), de stoere geluiden van Koningsjacht (koningsjacht-geluid.js), een teller 🏆 hoeveel je ving en versloeg
//     (geomon.js, tel) en een scorebord met je vrienden (spelscores.js, spel 'geomon': per gevangen of verslagen
//     geomon een "gewonnen" potje, met het niveau 'gevangen' of 'verslagen').
//   - 🧰 Kisten (4 dec 2026, Marcel, geomonkist.js): soms (1 op 25) kom je geen geomon tegen maar een kist (natuur, roestig,
//     zorg of reis, Marcels plaatjes). Met ⚔️ Openbreken sla je hem met je geomon open: hij heeft een eigen levensbalk en
//     slaat niet terug, maar na 6 beurten zakt hij weg. Open = munten, spullen, soms iets zeldzaams of een geomon-ei. Een ei
//     broed je uit in je 🎒 tas. Testmodus: knop 🧰.
//     Soms (1 op 10) ligt er een kist NAAST een wilde geomon: tik op de kist of de geomon om te kiezen wie je aanvalt (🎯).
//     De wilde valt jou aan, de kist telt af. Open = de buit meteen in je tas. Testmodus: knop ⚔️🧰.
//   - Het gevecht vult het hele scherm (4 dec 2026, Marcel).
//   - Geomon is gemaakt met behulp van OpenStreetMap (ODbL): dat staat op de radar, bij een ontmoeting, in de Store en op
//     over.html (#kaart), steeds met een link naar openstreetmap.org/copyright.
//   - 📡 Signalen (4 dec 2026, Marcel, geomonsignalen.js): met de radar aan liggen er 2 tot 4 signalen om je heen (60-100 m;
//     een zwak signaal, iets zeldzaams, tot 200 m): een wilde geomon, een kist of (zelden) een nest met een ei. Loop erheen:
//     binnen 40 m begint de ontmoeting. Dit vervangt "elke 100 meter een geomon". Met 🗺️ open je het radarscherm
//     (geomonradarscherm.js): een getekende spelwereld met wegen, Marcels markers, en Volgen (piept warmer als je dichterbij
//     komt). Een zwak signaal is een sterkere geomon (+3 levels). Je loopt nog steeds munten bij elkaar.
//     De radar draait met je mee (kompas, of anders de richting waarin je loopt: looprichting).
//   - Een kist open je met eigen acties (4 dec 2026, Marcel, geomongevecht.js v9): 👊 Slaan, 🤾 Gooien, 💫 Schudden,
//     🪢 Trekken, elk met zijn eigen schade. Zit de balk in het gele stuk, dan kun je op 🔓 Openen tikken. Helemaal leeg =
//     de kist is kapot en je krijgt niks.
//   - Testmodus (binnen "lopen"): open Home met ?geomontest=1 (uit: ?geomontest=0); dan staat er een knop 🚶 +100 m.
// Hij beweegt met een eenvoudige animatie (ademen en wiebelen); met honger, vies of verdrietig beweegt hij trager.
// Alles staat op dit toestel (geomon.js); persoonlijk, dus alleen op je eigen Home.
import { isGeleend } from './koppelregels.js?v=1'
import * as G from './geomon.js?v=27'
import * as V from './geomongevecht.js?v=13'
import * as D from './geomondubbel.js?v=4'
import * as K from './geomonkist.js?v=24'
import { maakLevensbalk, maakSchildbalk } from './levensbalk.js?v=3'
import { BRON } from './geomongebied.js?v=3'
import { maakWereld } from './geomonwereld.js?v=6'
import { laatDoosVallen } from './geomondoos.js?v=2'
import { speelOvergang } from './overgang.js?v=1'
import { maakPlaatje, vlak } from './plaatjevlakken.js?v=1'
import { maakTeller, startRadar } from './geomonradar.js?v=1'
import * as SG from './geomonsignalen.js?v=4'
import { openRadarScherm } from './geomonradarscherm.js?v=21'
import { wildeAutomaat, WILD_BINNEN, BINNEN } from './geomonwinkels.js?v=6'
import { mediteer } from './geomonmediteer.js?v=1'
import { kleedAan, zetProefWeer, WEERTYPES, VELD_CSS } from './geomonveld.js?v=7'
import { maakVoorlezer, KARAKTERS } from './voorlezer.js?v=1'
import { symboolVoor, zetSymbool, SYMBOOL_CSS } from './geomonsymbool.js?v=2'

const vul = (s, w) => String(s).replace(/\{(\w+)\}/g, (m, k) => (w && k in w ? w[k] : m))
const STEM_WOORD = { blij: 'Blij', honger: 'Honger', vies: 'Vies', verdrietig: 'Verdrietig', moe: 'Moe' }   // 10 dec 2026: het statusbord
const ACTIE_ICOON = { voeren: '\u{1F34E}', borstelen: '\u{1FAA5}', spelen: '⚽' }
const GEBIED_ICOON = { water: '\u{1F30A}', stad: '\u{1F3D9}\uFE0F', bos: '\u{1F333}', platteland: '\u{1F33E}', onbekend: '\u{1F9ED}' }
// 12 dec 2026 (Marcel): de opslag als kartonnen doos en Dr. Geo (zijn plaatjes)
const OPSLAG_DOOS = new URL('./assets/geomon/opslag-doos.webp?v=1', import.meta.url).href
const DR_GEO = new URL('./assets/geomon/dr-geo.webp?v=1', import.meta.url).href
// 17 dec 2026 (Marcel): de kamer waar het verblijf in staat (🏠 Verblijf), zijn eigen plaatje
const KAMER = new URL('./assets/geomon/kamer.webp?v=1', import.meta.url).href
// Handige tips van Dr. Geo (alleen over wat er echt in het spel zit)
export const DR_GEO_TIPS = [
  ['\u{1F4E1}', 'Zet je radar aan en loop naar een pootafdruk: pas als je erbij staat, kom je de wilde geomon tegen.'],
  ['\u{1F4E6}', 'Vangen gaat met een doos. Hoe zwakker de wilde geomon, hoe groter de kans dat hij de doos niet wegduwt. Vecht dus eerst een beetje.'],
  ['\u{1F6E1}\uFE0F', 'Verdedig een paar keer: dan laad je op en wordt je volgende aanval sterker.'],
  ['\u{1F33E}', 'Let op de types: veld wint van bos, bos van psyche, psyche van water en water van veld. Een aanval van zijn eigen type doet niets.'],
  ['\u{1F34E}', 'Houd je geomon gevoed, blij en schoon. Eten koop je bij de automaat van een supermarkt, verzorging bij de drogist.'],
  ['\u{1F33F}', 'Geneeskrachtige kruiden vind je in het bos, in een park en op het platteland. Ze geven je geomon weer leven.'],
  ['\u{1F9F0}', 'Een kist open je met slaan, gooien, schudden en trekken. Is de balk bijna leeg, maak hem dan open: te hard en hij is kapot.'],
  ['\u{1F4E6}', 'Je hebt een team van 6. De rest slaapt in de opslag: daar hoef je niet voor te zorgen.'],
  ['\u{1F465}', 'Loop je met een vriend die ook Geomon speelt? Zet Samen lopen aan: dan vechten jullie samen.'],
  ['\u{1F6A6}', 'Kijk op van je telefoon in het verkeer. Automaten staan nooit op de weg of op een gevaarlijke plek.'],
]
const GEBIED_TEKST = { water: 'Bij het water', stad: 'In de stad', bos: 'In het bos of park', platteland: 'Op het platteland', onbekend: 'Ergens onderweg' }
const ZWEEF = { voeren: '\u{1F34E}', borstelen: '✨', spelen: '\u{1F49C}', aai: '\u{1F49C}' }

// 15 dec 2026 (Marcel): speel je een spel (het spelvenster of het titelscherm staat open, titelscherm.js meldt dat met
// 'fibro-spel-open' en 'fibro-spel-dicht'), dan is je geomon stil. Tik je op een andere widget op Home (bijvoorbeeld
// Lucky Spin), dan hoor je hem 45 seconden niet vanzelf.
let spelBezig = false, andereWidgetTot = 0
export function speeltSpel() {
  try { return spelBezig || Boolean(document.querySelector('.fibro-spelvenster')) } catch (e) { return false }
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('fibro-spel-open', () => { spelBezig = true })
  window.addEventListener('fibro-spel-dicht', () => { spelBezig = false })
  document.addEventListener('pointerdown', e => {
    const blok = e.target?.closest?.('.widget-blok')
    if (blok && !blok.querySelector('.gmw, .gmw-kort')) andereWidgetTot = Date.now() + 45000
  }, true)
}

// Ook voor Geomon Arena (geomonarena-ui.js): dezelfde stijl voor het gevecht
export function geomonStijl() { zetStijl() }

// 2 tegen 2: de aanvaller springt een stukje naar zijn doelwit toe (ook in de Arena); daarna ademt hij weer
export function dubbelSprong(ikEl, doelEl) {
  if (!ikEl) return
  const a = ikEl.getBoundingClientRect(), b = doelEl?.getBoundingClientRect()
  let dx = 0, dy = -24
  if (b && b.width) {
    dx = (b.left + b.width / 2) - (a.left + a.width / 2); dy = (b.top + b.height / 2) - (a.top + a.height / 2)
    const l = Math.hypot(dx, dy) || 1, s = Math.min(0.4, 70 / l)   // hooguit 40% van de weg, en niet meer dan 70 px
    dx *= s; dy *= s
  }
  ikEl.style.setProperty('--gmd-dx', Math.round(dx) + 'px'); ikEl.style.setProperty('--gmd-dy', Math.round(dy) + 'px')
  dubbelAnim(ikEl, 'gmd-sprong')
}
// een korte beweging die vanzelf weer stopt (anders blijft het ademen uit)
export function dubbelAnim(e, k) {
  if (!e) return
  e.classList.remove('gmd-sprong', 'gmd-raak'); void e.offsetWidth; e.classList.add(k)
  e.addEventListener('animationend', function af(ev) { if (ev.animationName.startsWith(k === 'gmd-raak' ? 'gmg-geraakt' : k)) { e.classList.remove(k); e.removeEventListener('animationend', af) } })
}

function zetStijl() {
  if (document.getElementById('gmw-css')) return
  const s = document.createElement('style'); s.id = 'gmw-css'
  s.textContent = `.gmw{display:flex;flex-direction:column;gap:7px;width:100%;height:100%;min-height:0;font-size:12px;text-align:left}
.gmw-veld{position:relative;flex:1;min-height:110px;border-radius:14px;overflow:hidden;display:flex;align-items:flex-end;justify-content:center;
  background:radial-gradient(ellipse at 50% 115%,#4c8f3a 0 38%,transparent 39%),linear-gradient(#7cc7ef,#bfe6f7 70%)}
.gmw-veld.hok{background:linear-gradient(#3b2414,#2a170c);box-shadow:inset 0 0 0 6px #6b4022,inset 0 -18px 0 6px #5a351c}
.gmw-sprong{position:relative;z-index:1;height:88%;aspect-ratio:1;display:flex;align-items:flex-end;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.gmw-mon{width:100%;height:100%;object-fit:contain;transform-origin:50% 100%;animation:gmw-adem 2.2s ease-in-out infinite;pointer-events:none;user-select:none}
.gmw-mon.blij{animation-duration:1.5s}
.gmw-mon.honger,.gmw-mon.vies,.gmw-mon.verdrietig{animation-duration:3.6s;filter:saturate(.7)}
.gmw-mon.moe,.gmw-mon.slaapt{animation:none;filter:brightness(.85) saturate(.8)}   /* 14 dec 2026: hij slaapt: stil */
.gmw-veld.hok .gmw-mon{animation-duration:3.2s}
.gmw-sprong.hop{animation:gmw-hop .55s ease-out}
.gmw-tralies{position:absolute;inset:6px 6px 24px;z-index:2;pointer-events:none;
  background:repeating-linear-gradient(90deg,transparent 0 30px,#4a2a14 30px 37px,#8a5a32 37px 38px,transparent 38px 44px)}
.gmw-bak{position:absolute;left:12px;bottom:8px;z-index:3;font-size:20px}
/* 16 dec 2026 (Marcel): soorten verblijf (G.VERBLIJVEN). Een vierkant (.gmw-thuis) met het lege verblijf, je geomon en
   het voorstukje erover. In het verblijf zit hij erin; vrij zit hij ervoor (het verblijf kleiner erachter). */
/* 17 dec 2026 (Marcel): de kamer, ook bij Vrij (dan zit je geomon vóór zijn verblijf in de kamer) */
.gmw-veld.met-verblijf,.gmw-veld.hok.met-verblijf{background:#d8c8ad url(${KAMER}) center bottom/cover no-repeat;box-shadow:none}
/* 17 dec 2026: een zachte schaduw op de vloer onder het verblijf (--voet = waar het verblijf de grond raakt) */
.gmw-thuis::before{content:'';position:absolute;left:50%;bottom:calc(var(--voet,8%) - 3%);width:var(--breed,72%);height:7%;
  transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,#0006,#0000)}
.gmw-thuis{position:absolute;left:50%;bottom:0;height:100%;aspect-ratio:1;transform:translateX(-50%);pointer-events:none}
.gmw-thuis>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none}
.gmw .gmw-thuis>img,.gmw .gmw-maat>img{pointer-events:none!important}   /* fotoviewer.js zet widgetplaatjes op auto */
.gmw-thuis>.gmw-voorstuk{z-index:2}
.gmw-maat{height:88%;aspect-ratio:1;visibility:hidden;pointer-events:none}
.gmw-maat>img{width:100%;height:100%;object-fit:contain}
.gmw-thuis>.gmw-sprong{position:absolute;left:50%;transform:translateX(-50%);pointer-events:auto;z-index:1}
.gmw-thuis>.gmw-sprong.hop{animation:gmw-hopthuis .55s ease-out}
@keyframes gmw-hopthuis{0%,100%{transform:translateX(-50%)}40%{transform:translateX(-50%) translateY(-9%)}}
.gmw-veld.met-verblijf:not(.hok)>.gmw-sprong{height:50%}
.gmw-verblijfkeuze{position:absolute;inset:8px;z-index:6;border-radius:12px;background:rgba(26,10,46,.92);color:#fff;
  display:flex;flex-direction:column;gap:6px;padding:8px;overflow:auto}
.gmw-verblijfkeuze h4{margin:0;font-size:13px;text-align:center}
.gmw-verblijfkeuze .rij{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}
.gmw-verblijfkeuze .rij button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;border-radius:10px;
  border:2px solid transparent;background:#2c1a47;color:#fff;font:inherit;font-size:12px;cursor:pointer;min-height:44px}
.gmw-verblijfkeuze .rij button.aan{border-color:#c084fc;background:#8b3fd1}
.gmw-verblijfkeuze .rij img{width:100%;aspect-ratio:1;object-fit:contain;background:linear-gradient(#7cc7ef,#bfe6f7);border-radius:8px}
.gmw-verblijfkeuze .dicht{align-self:center;padding:6px 16px;border-radius:10px;border:0;background:#8b3fd1;color:#fff;font:inherit;min-height:36px}
/* 14 dec 2026 (Marcel): het tekeningetje bij zijn hoofd (geomonsymbool.js) */
.gmw-stem{position:absolute;left:63%;top:9%;z-index:3;width:min(30%,84px);pointer-events:none}
.gmw-stem[data-symbool=blij]{left:62%;top:6%}
.gmw-zweef{position:absolute;z-index:4;left:50%;bottom:55%;font-size:24px;pointer-events:none;animation:gmw-zweef 1s ease-out forwards}
.gmw-meters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
/* 10 dec 2026 (Marcel): het statusbord, met een naam bij elke balk */
.gmw-meters.gmw-status{grid-template-columns:1fr;gap:3px;padding:0 8px 6px;border-radius:12px;background:linear-gradient(#2a1f45,#1c1430);box-shadow:inset 0 0 0 1px #ffffff26}
.gmw-statuskop{display:flex;align-items:center;gap:8px;margin:0 -8px 2px;padding:3px 10px;border-radius:12px 12px 0 0;background:#00000040;font-weight:900;font-size:12px;letter-spacing:.3px}
.gmw-statusnaam{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gmw-statuslv{text-transform:uppercase;opacity:.9}
.gmw-statusstem{color:#fde047;text-transform:uppercase}
.gmw-statusstem[data-stem=blij]{color:#86efac}
.gmw-status .gmw-meter{gap:8px}
.gmw-meternaam{width:58px;flex:none;text-align:right;font-weight:800;font-size:11.5px;text-shadow:0 1px 1px #000}
.gmw-status .gmw-balk{height:9px;border-radius:6px;background:#0b0816;box-shadow:inset 0 0 0 1px #ffffff40}
.gmw-status .gmw-vul{border-radius:6px}
.gmw-status [data-meter=blij] .gmw-vul{background:linear-gradient(#4ade80,#16a34a)}
.gmw-status [data-meter=buik] .gmw-vul{background:linear-gradient(#f87171,#dc2626)}
.gmw-status [data-meter=schoon] .gmw-vul{background:linear-gradient(#60a5fa,#2563eb)}
.gmw-status [data-meter=leven] .gmw-vul{background:linear-gradient(#fcd34d,#d97706)}
.gmw-status [data-meter=moe] .gmw-vul{background:linear-gradient(#c4b5fd,#7c3aed)}   /* 14 dec 2026: vol = moe */
.gmw-status .gmw-vul.laag{animation:gmw-laag 1.2s ease-in-out infinite}
@keyframes gmw-laag{50%{filter:brightness(1.5)}}
.gmw-meter{display:flex;align-items:center;gap:4px;min-width:0}
.gmw-balk{flex:1;height:8px;border-radius:5px;background:#ffffff1f;overflow:hidden}
.gmw-vul{height:100%;border-radius:5px;background:#c084fc;transition:width .4s}
.gmw-vul.laag{background:#ff8fa3}
.gmw-acties{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.gmw-knop{min-height:36px;padding:6px 4px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gmw-knop:active{transform:scale(.96)}
.gmw-onder{display:flex;gap:6px;align-items:center}
.gmw-wissel{flex:1;display:grid;grid-template-columns:1fr 1fr;padding:3px;border-radius:14px;background:#ffffff14}
.gmw-wissel button{min-height:32px;border:0;border-radius:11px;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer;opacity:.75}
.gmw-wissel button.aan{background:#8b3fd1;color:#fff;opacity:1}
.gmw-radar{flex:0 0 auto;width:42px;height:42px;min-height:0;padding:0;margin:0 2px 0 0;border:0;border-radius:50%;background:none;cursor:pointer;
  position:relative;box-shadow:0 2px 8px #0009;transition:transform .12s,box-shadow .2s}
.gmw-radar:active{transform:scale(.92)}
.gmw-radarrond{display:block;width:100%;height:100%;border-radius:50%;filter:saturate(.55) brightness(.8)}
.gmw-verborgen{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.gmw-radarkaart{position:absolute;right:8px;bottom:34px;z-index:3;width:46px;height:46px;border:0;border-radius:50%;background:#22153a;
  font-size:22px;cursor:pointer;box-shadow:0 0 0 2px #b88a3d,0 4px 10px #0008}
.gmw-radar.aan{box-shadow:0 0 0 2px #22d3ee,0 0 14px #22d3eeaa;animation:gmw-radargloed 2.4s ease-in-out infinite}
.gmw-radar.aan .gmw-radarrond{filter:none}
@keyframes gmw-radargloed{50%{box-shadow:0 0 0 2px #67e8f9,0 0 22px #22d3eecc}}
@media (prefers-reduced-motion:reduce){.gmw-radar.aan{animation:none}}
/* 15 dec 2026 (Marcel): het begin. Dr. Geo vraagt je een geomon-ei te zoeken (leegHok) */
.gmw-veld.begin{min-height:170px}
.gmw-veld.begin .gmw-graf{left:auto;right:10px;transform:none;font-size:44px}
.gmw-begin-wolk{position:relative;margin:10px 6px 0;padding:10px 12px;border-radius:14px;background:#fff;color:#2b1748;
  font-size:12.5px;font-weight:700;line-height:1.45;white-space:pre-line;box-shadow:0 3px 10px #0006}
.gmw-begin-wolk::before{content:'';position:absolute;left:46%;top:-9px;border:9px solid transparent;border-bottom-color:#fff;border-top:0}
.gmw-begin-knoppen{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:8px}
.gmw-begin-knoppen button{min-height:42px;padding:8px 14px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font-weight:800;font-size:13px}
.gmw-begin-knoppen button.licht{background:#ffffff1f}
/* het ei: een balkje hoe ver je nog moet lopen; tik = hij wiebelt */
.gmw-eibalk .gmw-vul{background:linear-gradient(90deg,#fde68a,#f59e0b)}
.gmw-status .gmw-eibalk .gmw-meternaam{width:auto;white-space:nowrap}
.gmw-mon.ei{box-sizing:border-box;padding:20% 24% 3%}   /* het ei is kleiner dan een geomon */
.gmw-sprong.wiebel{animation:gmw-wiebel .7s ease-in-out 2;transform-origin:50% 90%}
.gmo-ei{width:46%;max-width:180px;margin:auto;filter:drop-shadow(0 8px 10px #0009);animation:gmw-wiebel 2.4s ease-in-out infinite;transform-origin:50% 90%}
.gmw-uitleg{font-size:11px;opacity:.75;line-height:1.4}
.gmw-info{position:absolute;right:8px;bottom:8px;z-index:3;padding:3px 8px;border-radius:10px;background:#0e7490e6;color:#fff;font-size:11px;font-weight:700}
.gmw-veld.veegbaar{touch-action:pan-y;user-select:none;-webkit-user-select:none}
.gmw-sprong.van-rechts{animation:gmw-vanrechts .3s ease-out}
.gmw-sprong.van-links{animation:gmw-vanlinks .3s ease-out}
@keyframes gmw-vanrechts{from{transform:translateX(60%);opacity:0}}
@keyframes gmw-vanlinks{from{transform:translateX(-60%);opacity:0}}
.gmw-pijlen{position:absolute;left:8px;top:8px;z-index:3;display:flex;align-items:center;gap:4px;padding:2px;border-radius:12px;background:#0007;color:#fff;font-size:11px;font-weight:700}
.gmw-pijlen button{width:28px;height:28px;border:0;border-radius:10px;background:#ffffff22;color:#fff;font:inherit;cursor:pointer}
.gmw-test{padding:5px 10px;border:2px dashed #fde68a;border-radius:12px;background:#000a;color:#fde68a;font:inherit;font-weight:800;cursor:pointer}
.gmw-melding{position:absolute;left:8px;right:8px;top:42px;z-index:5;padding:8px 10px;border-radius:12px;background:#7f1d1df0;color:#fff;font-size:12px;line-height:1.35}
.gmo{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:#05010ccc;backdrop-filter:blur(3px);animation:gmo-in .25s ease-out}
.gmo-kaart{width:min(360px,92vw);padding:16px;border-radius:22px;background:#1a0a2e;border:2px solid #c084fc;box-shadow:0 0 30px #8b3fd188;color:#fff;text-align:center;font-family:inherit}
.gmo-titel{font-size:19px;font-weight:900}
.gmo-gebied{margin-top:2px;font-size:13px;opacity:.8}
.gmo-veld{position:relative;height:220px;margin:12px 0 10px;border-radius:16px;overflow:hidden;display:flex;align-items:flex-end;justify-content:center}
.gmo-veld[data-gebied=water]{background:linear-gradient(#7dd3fc,#0ea5e9 62%,#0369a1)}
.gmo-veld[data-gebied=stad]{background:linear-gradient(#c7d2fe,#94a3b8 62%,#475569)}
.gmo-veld[data-gebied=bos]{background:linear-gradient(#bbf7d0,#4ade80 55%,#166534)}
.gmo-veld[data-gebied=platteland]{background:linear-gradient(#bae6fd,#fef08a 58%,#65a30d 60%,#3f6212)}
.gmo-veld[data-gebied=onbekend]{background:linear-gradient(#e9d5ff,#a78bfa 60%,#5b21b6)}
.gmo-mon{height:88%;max-width:90%;object-fit:contain;transform-origin:50% 100%;animation:gmw-adem 1.8s ease-in-out infinite}
.gmo-mon.wild{filter:contrast(1.12) saturate(1.2) drop-shadow(0 6px 6px #0006)}
.gmo-mon.schud{animation:gmo-schud .5s ease-in-out}
.gmo-mon.weg{animation:gmo-weg .8s ease-in forwards}
.gmo-scan{position:absolute;inset:0;pointer-events:none;opacity:0;background:repeating-linear-gradient(0deg,#22d3ee55 0 2px,transparent 2px 6px)}
.gmo-veld.digi .gmo-scan{animation:gmo-scan 1.4s steps(14) forwards}
.gmo-veld.digi .gmo-mon{animation:gmo-digi 1.4s steps(10) forwards}
.gmo-tekst{min-height:20px;font-size:14px;font-weight:700;color:#e9d5ff;white-space:pre-line}
.gmo-knoppen{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.gmo-knoppen.een{grid-template-columns:1fr}
.gmo-knop{min-height:46px;border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.gmo-knop.rustig{background:#ffffff1a}
.gmo-knop:disabled{opacity:.5}
.gmo-bron{display:block;margin-top:10px;font-size:10px;opacity:.6;color:inherit}
.gmo-knoppen.drie{grid-template-columns:1fr 1fr 1fr}
.gmo-knoppen.drie .gmo-knop{font-size:13px;padding:0 4px}
.gmw-lv{position:absolute;right:8px;top:40px;z-index:3;padding:2px 7px;border-radius:9px;background:#000a;color:#fde68a;font-size:11px;font-weight:800}
.gmg{display:flex;flex-direction:column;gap:6px;text-align:left}
.gmg-balk{position:relative;padding:6px 9px 8px;border-radius:12px;background:#ffffff12}
.gmg-kop{font-weight:800;font-size:13px;margin-bottom:4px;padding-right:96px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gmg-lading{position:absolute;right:9px;top:5px;font-size:13px;letter-spacing:1px;white-space:nowrap}
.gmg-lading i{font-style:normal;opacity:.22;filter:grayscale(1)}
.gmg-lading i.aan{opacity:1;filter:none;text-shadow:0 0 6px #fde047}
.gmg-aanvallen.vier{grid-template-columns:repeat(2,minmax(0,1fr))}
.gmg-knop.schild{background:#1f6f8f}
.gmg-mijn.opgeladen:not(.op){filter:drop-shadow(0 0 6px #fde047) drop-shadow(0 0 12px #facc15)}
.gmg-mijn.verdedigt:not(.op){filter:drop-shadow(0 0 6px #7dd3fc) drop-shadow(0 0 14px #38bdf8)}
.gmg-zweef.blauw{color:#7dd3fc}
.gmg-immuun{position:absolute;right:9px;top:6px;display:flex;gap:4px;align-items:center;font-size:10px;font-weight:700;opacity:.85}
.gmg-immuun b{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#071116;box-shadow:inset 0 0 0 1px #7dd3fc88;font-size:12px}
.gmg-knop[data-icoon]::before{content:attr(data-icoon) " "}
.gmg-knop[data-effect=super]::after{content:" \\2B06\\FE0F";font-size:11px}
.gmg-knop[data-effect=zwak]::after{content:" \\2B07\\FE0F";font-size:11px}
.gmg-knop[data-effect=immuun]{opacity:.55}
.gmg-knop[data-effect=immuun]::after{content:" \\1F6AB";font-size:11px}
.gmg-rustig{position:absolute;left:6px;top:6px;z-index:5;width:34px;height:34px;border:0;border-radius:50%;background:#0008;color:#fff;font-size:17px;cursor:pointer;opacity:.6}
.gmg-rustig[aria-pressed=true]{opacity:1;box-shadow:0 0 0 2px #fde68a}
.gmw-teller{position:absolute;left:8px;top:44px;z-index:3;padding:2px 8px;border:0;border-radius:9px;background:#000a;color:#fde68a;font:inherit;font-size:11px;font-weight:800;cursor:pointer;font-variant-numeric:tabular-nums}
.gmg-zweef.geel{color:#fde047}
.gmg-arena{display:block;height:190px;margin:0}
.gmg-ballon{position:absolute;inset:0;pointer-events:none}
.gmg-ballon>img{pointer-events:auto}
.gmg-ballon.zweeft.wild{transform-origin:78% 30%;animation:gmb-zweef 3.4s ease-in-out infinite}
.gmg-ballon.zweeft.mijn{transform-origin:22% 70%;animation:gmb-zweef 3.8s ease-in-out infinite reverse}
.gmw-ballon{display:flex;align-items:flex-end;justify-content:center;width:100%;height:100%}
.gmw-ballon.zweeft{animation:gmb-zweef 3.4s ease-in-out infinite}
@keyframes gmb-zweef{0%,100%{transform:translate(0,0) rotate(0)}25%{transform:translate(3%,-4%) rotate(3deg)}50%{transform:translate(0,-7%) rotate(0)}75%{transform:translate(-3%,-4%) rotate(-3deg)}}
.gmg-wild.verdedigt:not(.weg){filter:drop-shadow(0 0 6px #7dd3fc) drop-shadow(0 0 14px #38bdf8)}
.gmg-wild.poef{animation:gmg-poef .45s ease-in forwards}
@keyframes gmg-poef{to{transform:scale(1.25);opacity:0;filter:blur(6px) brightness(2)}}
.gmg-wolk{position:absolute;right:12%;top:14%;width:34%;aspect-ratio:1;pointer-events:none;z-index:3}
.gmg-wolk i{position:absolute;left:50%;top:50%;width:38%;aspect-ratio:1;margin:-19% 0 0 -19%;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#e9d5ff 55%,#c084fc00 72%);
  animation:gmg-wolk .8s ease-out forwards}
@keyframes gmg-wolk{0%{transform:translate(0,0) scale(.3);opacity:1}100%{transform:translate(var(--x),var(--y)) scale(1.5);opacity:0}}
.gmg-arena .gmg-ballon .gmg-wild.vlees{height:30%;top:22%;right:12%;filter:drop-shadow(0 6px 6px #0008);animation:gmv-pop .6s cubic-bezier(.3,1.6,.5,1) backwards}
@media (prefers-reduced-motion:reduce){.gmg-ballon.zweeft,.gmw-ballon.zweeft{animation:none}}
.gmg-wild{position:absolute;right:5%;top:5%;height:50%;transform-origin:50% 100%;animation:gmw-adem 1.8s ease-in-out infinite}
.gmg-mijn{position:absolute;left:5%;bottom:3%;height:58%;transform-origin:50% 100%;animation:gmw-adem 2.2s ease-in-out infinite}
.gmg-wild.wild{filter:contrast(1.12) saturate(1.2) drop-shadow(0 6px 6px #0006)}
.gmg-mijn.zwak{filter:saturate(.6)}
.gmg-mijn.val-mijn{animation:gmg-valmijn .45s ease-out}
.gmg-wild.val-wild{animation:gmg-valwild .45s ease-out}
.gmg-wild.geraakt,.gmg-mijn.geraakt{animation:gmg-geraakt .45s ease-out}
.gmg-wild.opgetild,.gmg-mijn.opgetild{animation:gmg-optillen .75s ease-in-out}
@keyframes gmg-optillen{0%,100%{transform:none;filter:none}40%{transform:translateY(-28%) rotate(-7deg);filter:drop-shadow(0 0 10px #a855f7) drop-shadow(0 0 20px #7c3aed)}65%{transform:translateY(-26%) rotate(6deg);filter:drop-shadow(0 0 10px #a855f7)}85%{transform:translateY(2%)}}
.gmg-wild.schud{animation:gmo-schud .5s ease-in-out}
.gmg-wild.weg{animation:gmo-weg .8s ease-in forwards}
.gmo-mon.kist,.gmg-wild.kist{animation:none;filter:drop-shadow(0 8px 8px #0008)}
.gmg-wild.kist{height:auto;width:54%;max-height:44%;object-fit:contain;top:6%;right:5%}
.gmo-mon.kist{height:70%;animation:gmk-glim 2.4s ease-in-out infinite}
.gmg-wild.kist.zak{animation:gmk-zak .5s ease-out forwards}
.gmg-wild.kist.weg{animation:gmk-weg 1.2s ease-in forwards}
.gmg-wild.kist.open{animation:gmk-open .9s ease-out forwards}
.gmt-kraak{animation:gmo-schud .5s ease-in-out}
/* 4 dec 2026: kist-acties, het gele stuk en kapot */
.gmk-zonebalk{position:relative}
.gmk-zone{position:absolute;left:0;top:0;bottom:0;z-index:1;pointer-events:none;border-radius:inherit;border-right:2px solid #fde047;
  background:repeating-linear-gradient(135deg,#fde04740 0 6px,#fde04718 6px 12px)}
.gmg-knop.gmk-actie{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.15}
.gmg-knop.gmk-actie small{font-size:11px;font-weight:700;opacity:.8}
.gmg-knop.gmk-open{grid-column:1/-1;background:#3b2a12;color:#fde68a;box-shadow:inset 0 0 0 1px #fde04766}
.gmg-knop.gmk-open.klaar{background:linear-gradient(135deg,#eab308,#f59e0b);color:#1a0a2e;box-shadow:0 0 14px #fde04799;animation:gmk-roep 1.2s ease-in-out infinite}
@keyframes gmk-roep{50%{transform:scale(1.03)}}
.gmg-wild.kist.kist-slaan,.gmg-kist2.kist-slaan{animation:gmg-geraakt .45s ease-out}
.gmg-wild.kist.kist-gooien,.gmg-kist2.kist-gooien{animation:gmk-gooi .7s cubic-bezier(.3,.7,.4,1)}
.gmg-wild.kist.kist-schudden,.gmg-kist2.kist-schudden{animation:gmk-schud .6s ease-in-out}
.gmg-wild.kist.kist-trekken,.gmg-kist2.kist-trekken{animation:gmk-trek .6s ease-in-out}
.gmg-wild.kist.kapot,.gmg-kist2.kapot{animation:gmk-kapot 1s ease-in forwards}
@keyframes gmk-gooi{0%{transform:none}35%{transform:translateY(-28%) rotate(-12deg)}70%{transform:translateY(4%) rotate(4deg) scaleY(.9)}100%{transform:none}}
@keyframes gmk-schud{0%,100%{transform:none}20%{transform:rotate(-7deg)}40%{transform:rotate(7deg)}60%{transform:rotate(-5deg)}80%{transform:rotate(4deg)}}
@keyframes gmk-trek{0%,100%{transform:none}45%{transform:translateX(-8%) scaleX(1.08)}}
@keyframes gmk-kapot{0%{transform:none;filter:none}25%{transform:scale(1.1) rotate(-6deg);filter:brightness(1.5)}100%{transform:translateY(25%) scale(.7) rotate(14deg);filter:grayscale(1) brightness(.5);opacity:0}}
.gmi-plaatje{width:1.35em;height:1.35em;object-fit:contain;vertical-align:middle;filter:drop-shadow(0 2px 2px #0006)}
.gmv-vlees{display:flex;align-items:center;justify-content:center;gap:10px;margin:4px 0 2px;font-weight:800;font-size:15px}
.gmv-plaatje{font-size:56px;line-height:1;animation:gmv-pop .6s cubic-bezier(.3,1.6,.5,1) backwards .2s}
@keyframes gmv-pop{from{transform:scale(.2) rotate(-25deg);opacity:0}}
/* 4 dec 2026: een kist naast de wilde geomon; tik op wie je aanvalt */
.gmo-naast{position:absolute;left:6%;bottom:4%;height:34%;max-width:40%;object-fit:contain;filter:drop-shadow(0 6px 6px #0008);animation:gmk-glim 2.4s ease-in-out infinite}
.gmg-kistvak{position:absolute;right:3%;bottom:3%;width:36%;height:36%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;padding:0;border:0;border-radius:14px;background:none;color:#fff;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.gmg-kistvak:disabled{cursor:default}
.gmg-kistkop{display:flex;align-items:center;gap:4px;width:100%}
.gmg-kistlb{flex:1;min-width:0;font-size:10px}
.gmg-kist2{flex:1;min-height:0;max-width:100%;object-fit:contain;transform-origin:50% 100%;filter:drop-shadow(0 6px 6px #0008)}
.gmg-kist2.zak{animation:gmk-zak .5s ease-out forwards}
.gmg-kist2.open{animation:gmk-open .9s ease-out forwards}
.gmg-kist2.weg{animation:gmk-weg 1.2s ease-in forwards}
.gmg-kist2.geraakt{animation:gmg-geraakt .45s ease-out}
.gmg-arena.twee .gmg-wild{cursor:pointer;-webkit-tap-highlight-color:transparent}
.gmg-wild.doelwit,.gmg-kistvak.doelwit .gmg-kist2{filter:drop-shadow(0 0 6px #fde047) drop-shadow(0 0 14px #facc15)}
.gmg-arena.twee .gmg-wild{height:44%;top:3%;right:4%}
.gmg-kistvak[data-open] .gmg-kistkop{visibility:hidden}
.gmg-doelpijl{position:absolute;z-index:4;font-size:22px;pointer-events:none;animation:gmg-wip .9s ease-in-out infinite;filter:drop-shadow(0 2px 2px #000a)}
.gmg-doelpijl[data-op=wild]{right:5%;top:2%}
.gmg-doelpijl[data-op=kist]{right:4%;bottom:40%}
@keyframes gmg-wip{50%{transform:translateY(-6px)}}
.gmg-zweef.kist{right:12%;bottom:30%}
/* 10 dec 2026 (Marcel): het gevechtsveld met diepte (geomonveld.js). De horizon ligt op 40% van boven. De tegenstander
   staat achteraan op de grond (kleiner), jij vooraan (groot, van achteren); elk met een schaduw op de grond. */
.gmg-arena.gmv-diepte .gmg-ballon.wild{z-index:1}
.gmg-arena.gmv-diepte .gmg-ballon.mijn{z-index:3}
.gmg-arena.gmv-diepte .gmg-ballon.mijn img{pointer-events:none}
.gmg-arena.gmv-diepte .gmg-ballon::before{content:"";position:absolute;width:22%;height:5%;left:70%;bottom:35.5%;translate:-50% 0;border-radius:50%;
  background:radial-gradient(closest-side,#000a,#0000);pointer-events:none}
.gmg-arena.gmv-diepte .gmg-ballon.mijn::before{left:30%;bottom:-1%;width:40%;height:8%}
.gmg-arena.gmv-diepte .gmg-ballon.wild:has(.weg,.poef,.vlees,.kist)::before,.gmg-arena.gmv-diepte .gmg-ballon.mijn:has(.op)::before{opacity:0}
.gmg-arena.gmv-diepte .gmg-wild{top:auto;right:auto;left:70%;bottom:37%;height:30%;max-width:46%;object-fit:contain;object-position:50% 100%;translate:-50% 0}
.gmg-arena.gmv-diepte .gmg-mijn{left:30%;bottom:-6%;height:58%;max-width:62%;object-fit:contain;object-position:50% 100%;translate:-50% 0}
.gmg-arena.gmv-diepte.twee .gmg-wild{top:auto;right:auto;height:30%}
.gmg-arena.gmv-diepte .gmg-wild.kist{top:auto;right:auto;left:66%;bottom:35%;width:46%;height:auto;max-height:42%}
.gmg-arena.gmv-diepte .gmg-ballon .gmg-wild.vlees{top:auto;right:auto;left:70%;bottom:40%;height:16%}
.gmg-arena.gmv-diepte .gmg-kistvak{z-index:2;right:auto;left:6%;bottom:34%;width:34%;height:38%}
.gmg-arena.gmv-diepte .gmg-doelpijl[data-op=wild]{right:auto;left:66%;top:auto;bottom:69%}
.gmg-arena.gmv-diepte .gmg-doelpijl[data-op=kist]{right:auto;left:20%;bottom:73%}
.gmg-arena.gmv-diepte .gmg-zweef.wild{right:auto;left:62%;top:22%}
.gmg-arena.gmv-diepte .gmg-zweef.kist{right:auto;left:18%;bottom:auto;top:20%}
.gmg-arena.gmv-diepte .gmg-wolk{right:auto;left:53%;top:38%;width:30%}
/* 10 dec 2026 (Marcel): 2 tegen 2. Twee tegenstanders achteraan (tik = kies tegen wie), jouw twee groot vooraan. */
.gmd-rij{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.gmd-balk{padding:5px 8px 6px;transition:opacity .3s,box-shadow .3s}
.gmd-balk .gmg-kop{padding-right:30px;font-size:12px}
.gmd-balk .gmg-lading{font-size:11px;top:5px;right:7px}
.gmd-balk.klaar{opacity:.4}
.gmd-balk.aan{box-shadow:inset 0 0 0 2px #fde047}
.gmd-tegen{position:absolute;bottom:36%;height:30%;width:36%;padding:0;border:0;background:none;cursor:pointer;z-index:1;-webkit-tap-highlight-color:transparent}
.gmd-tegen[data-i="0"]{left:12%}
.gmd-tegen[data-i="1"]{left:54%}
.gmd-tegen::after{content:"";position:absolute;left:20%;right:20%;bottom:-4%;height:14%;border-radius:50%;background:radial-gradient(closest-side,#000a,#0000);z-index:-1}
.gmd-tegen.klaar::after{opacity:0}
.gmd-tegen:disabled{cursor:default}
.gmd-plaatje{width:100%;height:100%;object-fit:contain;object-position:50% 100%;transform-origin:50% 100%;pointer-events:none}
.gmd-tegen .gmd-plaatje.wild{filter:contrast(1.12) saturate(1.2);animation:gmw-adem 1.9s ease-in-out infinite}
.gmd-tegen .gmd-plaatje.kist{height:78%;margin-top:22%;filter:drop-shadow(0 6px 6px #0008)}
.gmd-tegen.doelwit .gmd-plaatje{filter:drop-shadow(0 0 6px #fde047) drop-shadow(0 0 14px #facc15)}
.gmd-tegen .gmd-plaatje.vlees{height:50%;margin-top:50%;animation:none}
.gmd-tegen .gmd-plaatje.poef{animation:gmg-poef .45s ease-in forwards}
.gmd-tegen .gmd-plaatje.weg{animation:gmo-weg .8s ease-in forwards}
.gmd-tegen .gmd-plaatje.zak{animation:gmk-zak .5s ease-out forwards}
.gmd-tegen .gmd-plaatje.open{animation:gmk-open .9s ease-out forwards}
.gmd-tegen .gmd-plaatje.kapot{animation:gmk-kapot 1s ease-in forwards}
.gmd-tegen.digi .gmd-plaatje{animation:gmo-digi 1.2s steps(10) forwards}
.gmd-plaatje.geraakt{animation:gmg-geraakt .45s ease-out}
.gmd-plaatje.val-mijn{animation:gmg-valmijn .45s ease-out}
.gmd-plaatje.val-wild{animation:gmg-valwild .45s ease-out}
.gmd-plaatje.schud{animation:gmo-schud .5s ease-in-out}
.gmd-plaatje.kist-slaan{animation:gmg-geraakt .45s ease-out}
.gmd-plaatje.kist-gooien{animation:gmk-gooi .7s cubic-bezier(.3,.7,.4,1)}
.gmd-plaatje.kist-schudden{animation:gmk-schud .6s ease-in-out}
.gmd-plaatje.kist-trekken{animation:gmk-trek .6s ease-in-out}
.gmd-plaatje.verdedigt{filter:drop-shadow(0 0 6px #7dd3fc) drop-shadow(0 0 14px #38bdf8)}
.gmd-plaatje.opgeladen:not(.verdedigt){filter:drop-shadow(0 0 6px #fde047)}
.gmd-mijn{position:absolute;bottom:-6%;height:50%;width:46%;z-index:3;pointer-events:none;transition:filter .3s}
.gmd-mijn[data-i="0"]{left:0}
.gmd-mijn[data-i="1"]{left:54%}
.gmd-mijn::before{content:"";position:absolute;left:18%;right:18%;bottom:6%;height:14%;border-radius:50%;background:radial-gradient(closest-side,#000a,#0000);z-index:-1}
.gmd-mijn .gmd-plaatje{animation:gmw-adem 2.2s ease-in-out infinite}
.gmd-veld .gmd-plaatje.gmd-sprong{animation:gmd-sprong .5s cubic-bezier(.3,.7,.4,1)}
.gmd-veld .gmd-plaatje.gmd-raak{animation:gmg-geraakt .45s ease-out}
.gmd-mijn.op{animation:gmd-uit .6s ease-in forwards;pointer-events:none}
.gmd-tegen.uit,.gmd-mijn.uit{visibility:hidden}
@keyframes gmd-sprong{40%{transform:translate(var(--gmd-dx,20px),var(--gmd-dy,-20px)) scale(1.08)}}
@keyframes gmd-uit{to{opacity:0;transform:translateY(12%) rotate(-10deg)}}
.gmd-mijn.aan .gmd-plaatje{filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 12px #c084fc)}
.gmd-mijn.op .gmd-plaatje{filter:grayscale(1) brightness(.6);animation:none}
.gmd-pijl[data-op="0"]{left:27%;bottom:67%;right:auto;top:auto}
.gmd-pijl[data-op="1"]{left:69%;bottom:67%;right:auto;top:auto}
.gmo-veld.twee .gmo-mon{max-width:46%}
.gmo-veld.gmv-veld.twee:not(.gmg-arena) .gmo-mon{height:54%}
@media (orientation:landscape) and (max-height:600px){.gmd-balk{padding:3px 7px 4px}.gmd-balk .gmg-kop{font-size:11px;margin-bottom:2px}}
/* 10 dec 2026: het verzorg-wolkje als je op je geomon tikt (Marcels ontwerp) */
.gmw-menu{position:fixed;left:0;top:0;z-index:9500;width:min(250px,80vw);transform-origin:var(--punt,50%) 100%;padding:9px 10px 10px;border-radius:18px;
  background:#eef2ff;color:#1e1b4b;box-shadow:0 8px 22px #0007;animation:gmw-menuin .22s cubic-bezier(.3,1.5,.5,1)}
.gmw-menu::after{content:"";position:absolute;left:var(--punt,50%);translate:-50% 0;bottom:-9px;border:10px solid transparent;border-bottom:0;border-top-color:#eef2ff}

.gmw-menuvraag{text-align:center;font-weight:900;font-size:14px;margin-bottom:6px}
.gmw-menurij{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px}
.gmw-menuknop[data-actie=tas]{grid-column:1/-1;justify-content:center}
.gmw-menuknop{display:flex;align-items:center;gap:7px;min-height:38px;padding:4px 6px;border:0;border-radius:12px;background:transparent;color:#1e1b4b;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.gmw-menuknop:active,.gmw-menuknop:hover{background:#c7d2fe}
.gmw-menuicoon{font-size:22px;line-height:1}
@keyframes gmw-menuin{from{transform:scale(.6);opacity:0}}
/* 10 dec 2026: vliegjes (heel vies) en wassen (schoonmaken) */
.gmw-vliegjes{position:absolute;left:50%;bottom:40%;width:0;height:0;z-index:3;pointer-events:none}
.gmw-vlieg{position:absolute;font-size:19px;animation:gmw-vlieg calc(1.6s + var(--i) * .45s) linear infinite;animation-delay:calc(var(--i) * -.6s);filter:drop-shadow(0 1px 1px #0008)}
@keyframes gmw-vlieg{0%{transform:rotate(0deg) translateX(64px) rotate(0deg) scale(1)}25%{transform:rotate(90deg) translateX(40px) translateY(-14px) rotate(-90deg) scale(.8)}
  50%{transform:rotate(180deg) translateX(70px) rotate(-180deg) scale(1.1)}75%{transform:rotate(270deg) translateX(46px) translateY(10px) rotate(-270deg) scale(.85)}
  100%{transform:rotate(360deg) translateX(64px) rotate(-360deg) scale(1)}}
.gmw-was{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden;border-radius:inherit}
.gmw-was::before{content:"";position:absolute;left:0;right:0;top:-60%;height:60%;
  background:repeating-linear-gradient(100deg,#7dd3fc00 0 10px,#7dd3fccc 10px 13px,#7dd3fc00 13px 26px);animation:gmw-plens 1s ease-in forwards}
.gmw-bel{position:absolute;left:var(--x);bottom:-30px;width:var(--s);height:var(--s);border-radius:50%;
  background:radial-gradient(circle at 30% 30%,#fff 0 18%,#bfe8ffaa 30%,#7dd3fc33 70%);box-shadow:inset 0 0 0 1.5px #e0f2fecc;animation:gmw-bel 1.6s ease-out var(--d) forwards}
@keyframes gmw-plens{to{top:120%}}
@keyframes gmw-bel{0%{transform:translateY(0) scale(.6);opacity:0}15%{opacity:1}100%{transform:translateY(-230px) translateX(14px) scale(1.15);opacity:0}}
@media (prefers-reduced-motion:reduce){.gmw-vlieg{animation-duration:6s}.gmw-bel,.gmw-was::before{animation-duration:.01s}}
/* 10 dec 2026: samen lopen */
.gmw-samenknop{position:absolute;right:8px;bottom:36px;z-index:3;width:40px;height:40px;border:0;border-radius:50%;background:#22153a;color:#fff;font-size:18px;cursor:pointer;opacity:.75;box-shadow:inset 0 0 0 1px #ffffff33}
.gmw-samenknop.aan{opacity:1;background:#8b3fd1;box-shadow:0 0 0 2px #fde68a}
.gmw-samenbij{position:absolute;left:50%;top:8px;translate:-50% 0;z-index:3;padding:3px 10px;border-radius:12px;background:#16a34ae6;color:#fff;font-size:11px;font-weight:800;white-space:nowrap}
/* 10 dec 2026: het zevende vakje, de opslag */
.gmw-opslagknop{position:relative;z-index:1;flex:1;align-self:stretch;display:flex;align-items:center;justify-content:center;
  border:0;background:none;color:#1f2a44;font:inherit;cursor:pointer;padding:6px 6px 28px;container-type:size;min-height:0}
/* 12 dec 2026 (Marcel): de opslag als kartonnen verhuisdoos met een briefje (de tekst staat er live op, NL en EN) */
.gmw-veld.gmw-opslag{background:radial-gradient(ellipse at 50% 60%,#3a2a4f,#1a0a2e)}
.gmw-doosvak{position:relative;width:min(100cqw,calc(100cqh * 1.316));aspect-ratio:779/592;container-type:inline-size;filter:drop-shadow(0 6px 12px #0009);transition:transform .15s}
.gmw-opslagknop:active .gmw-doosvak{transform:scale(.97) rotate(-1deg)}
.gmw-doosplaatje{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:6px}
.gmw-briefje{position:absolute;left:35.5%;width:29.5%;top:47%;height:19.5%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6cqw;text-align:center;line-height:1.05}
.gmw-opslagtekst{font-weight:900;font-size:4.1cqw;text-transform:uppercase;letter-spacing:.02em;color:#1f2a44}
.gmw-opslagklein{font-size:2.3cqw;font-weight:600;text-transform:uppercase;color:#334155;line-height:1.2}
/* 12 dec 2026 (Marcel): Dr. Geo, na de opslag */
.gmw-veld.gmw-drgeo{background:#1d2b1a;overflow:hidden;container-type:inline-size}
.gmw-drgeo-foto{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:46% 25%;z-index:0}
.gmw-drgeo-bord{position:absolute;z-index:2;top:8px;left:50%;transform:translateX(-50%);padding:5px 20px;border-radius:0 0 14px 14px;
  background:linear-gradient(#f6ecd4,#e8d9b5);border:2px solid #b08a4a;border-top:0;color:#5a3412;font-weight:900;letter-spacing:.06em;font-size:15px;box-shadow:0 3px 10px #0006}
.gmw-drgeo-knoppen{position:absolute;z-index:2;left:6px;right:6px;bottom:32px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.gmw-drgeo-knop{display:flex;align-items:center;gap:6px;min-height:46px;padding:6px 7px;border-radius:12px;border:2px solid #c9a35a;cursor:pointer;
  background:linear-gradient(#2f8f9a,#1f6b75);color:#fff;font:inherit;text-align:left;box-shadow:0 3px 8px #0007,inset 0 1px 0 #ffffff40}
.gmw-drgeo-knop.oranje{background:linear-gradient(#ea8a3a,#c8621f)}
.gmw-drgeo-knop:active{transform:translateY(1px)}
.gmw-drgeo-icoon{font-size:22px;line-height:1;flex-shrink:0}
.gmw-drgeo-woord{display:flex;flex-direction:column;min-width:0}
.gmw-drgeo-woord b{font-size:12.5px;font-weight:900;line-height:1.1;text-transform:uppercase}
.gmw-drgeo-woord small{font-size:10.5px;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@container (max-width:340px){.gmw-drgeo-woord small{display:none}.gmw-drgeo-icoon{font-size:19px}.gmw-drgeo-woord b{font-size:11px}}
.gmo-drgeo-kop{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.gmo-drgeo-kop img{width:54px;height:54px;border-radius:50%;object-fit:cover;object-position:46% 18%;border:2px solid #c9a35a;flex-shrink:0;transform:scale(1);background:#1d2b1a}
.gmo-drgeo-kop .gmo-titel{margin:0;text-align:left}
/* 14 dec 2026: Dr. Geo leest voor */
.gmo-tips-voorlezen{width:100%;margin:0 0 8px;background:#166534}
.gmo-tips-voorlezen[data-stand=leest]{background:#b91c1c}
.gmo-tip-stem{flex-shrink:0;margin-left:auto;width:36px;height:36px;border:0;border-radius:50%;background:#ffffff1a;color:#fff;font-size:16px;cursor:pointer}
.gmo-tips-lijst li.leest,.gmo-tips-intro.leest{background:#c9a35a33;border-radius:10px;outline:2px solid #c9a35a}
.gmo-drgeo-kop.praat img{animation:gmo-praat .5s ease-in-out infinite alternate}
@keyframes gmo-praat{to{transform:scale(1.06) rotate(-2deg)}}
@media (prefers-reduced-motion:reduce){.gmo-drgeo-kop.praat img{animation:none}}
.gmo-pedia-tel{font-size:13px;font-weight:700;opacity:.85;margin-bottom:8px}
.gmo-pedia-lijst{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;max-height:56vh;overflow:auto;padding:2px}
.gmo-pedia-kaart{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 8px 8px;border-radius:14px;background:#ffffff14;border:1px solid #ffffff22;text-align:center}
.gmo-pedia-kaart img{width:74px;height:74px;object-fit:contain}
.gmo-pedia-kaart[data-stand=onbekend] img{filter:brightness(0) opacity(.45)}
.gmo-pedia-kaart[data-stand=gezien] img{filter:grayscale(1) brightness(.75)}
.gmo-pedia-kaart b{font-size:14px}.gmo-pedia-kaart small{font-size:11.5px;opacity:.85;white-space:pre-line;line-height:1.35}
.gmo-pedia-nr{position:absolute;top:6px;left:8px;font-size:10.5px;opacity:.6;font-weight:700}
.gmo-pedia-badge{font-size:11px;font-weight:800;color:#fde68a}
.gmo-pedia-kaart[data-stand=gevangen]{border-color:#fde68a66;background:linear-gradient(#ffffff1c,#ffffff0c)}
.gmo-tips-intro{margin:0 0 8px;font-size:14px;line-height:1.4}
.gmo-tips-lijst{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;max-height:54vh;overflow:auto}
.gmo-tips-lijst li{display:flex;gap:10px;align-items:flex-start;background:#ffffff12;border-radius:12px;padding:8px 10px;font-size:13.5px;line-height:1.35}
.gmo-tips-lijst li span:first-child{font-size:20px;line-height:1.1;flex-shrink:0}
.gmo-samen-keuze{display:flex;gap:12px;align-items:center;width:100%;text-align:left;margin:6px 0;padding:12px;border-radius:14px;border:2px solid #ffffff2a;background:#ffffff12;color:#fff;font:inherit;cursor:pointer}
.gmo-samen-keuze span:last-child{display:flex;flex-direction:column;gap:3px}.gmo-samen-keuze b{font-size:15px}.gmo-samen-keuze small{font-size:12.5px;opacity:.85;line-height:1.35}
.gmo-samen-keuze.aan{border-color:#fde68a;background:#8b3fd133}
.gmo-samen-icoon{font-size:28px}
.gmw-opslaglijst{max-height:52vh;overflow:auto;margin:10px 0}
/* de ontmoeting: de wilde geomon staat op de grond van het plaatje */
.gmo-veld.gmv-veld:not(.gmg-arena){padding-bottom:7%;box-sizing:border-box}
.gmo-veld.gmv-veld:not(.gmg-arena) .gmo-mon{height:66%;position:relative;z-index:1}
.gmo-veld.gmv-veld:not(.gmg-arena) .gmo-naast{bottom:9%;z-index:1}
/* liggend: het veld links, de knoppen rechts */
@media (orientation:landscape) and (max-height:600px){
  .gmo[data-modus=gevecht] .gmg{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(290px,1fr);grid-auto-rows:min-content;align-content:start;
    max-width:none;column-gap:12px;row-gap:6px}
  .gmo[data-modus=gevecht] .gmg>*{grid-column:2}
  .gmo[data-modus=gevecht] .gmg>.gmg-arena{grid-column:1;grid-row:1/span 7;min-height:0;height:calc(100dvh - 24px);align-self:stretch}
  .gmo[data-modus=gevecht] .gmg-knop{min-height:38px;font-size:13px;padding-top:4px;padding-bottom:4px}
  .gmo[data-modus=gevecht] .gmg-tekst{min-height:0;font-size:13px}
  .gmo[data-modus=gevecht] .gmg-balk{padding:4px 8px 5px}
  .gmo[data-modus=gevecht] .gmg-aanvallen,.gmo[data-modus=gevecht] .gmg-onder{gap:5px}
}
/* 4 dec 2026: het gevecht vult het hele scherm */
.gmo[data-modus=gevecht]{background:#1a0a2e;backdrop-filter:none}
.gmo[data-modus=gevecht] .gmo-kaart{width:100vw;max-width:none;height:100vh;height:100dvh;box-sizing:border-box;display:flex;flex-direction:column;
  padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));
  border:0;border-radius:0;box-shadow:none;overflow-y:auto}
.gmo[data-modus=gevecht] .gmg{flex:1;min-height:0;width:100%;max-width:640px;margin:0 auto;gap:8px}
.gmo[data-modus=gevecht] .gmg-arena{flex:1;min-height:220px;height:auto;border-radius:18px}
.gmo[data-modus=gevecht] .gmg-knop{min-height:52px;font-size:15px}
.gmo[data-modus=gevecht] .gmg-tekst{min-height:44px;font-size:15px}
.gmo[data-modus=gevecht] .gmg-kop{font-size:14px}
.gmg-over{font-size:11px;font-weight:800;padding:2px 7px;border-radius:9px;background:#071116;box-shadow:inset 0 0 0 1px #fcd34d88;color:#fde68a}
.gmg-over.bijna{color:#fca5a5;box-shadow:inset 0 0 0 1px #f87171aa}
.gmk-buit{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0 2px}
.gmk-buit span{display:flex;align-items:center;gap:4px;padding:5px 9px;border-radius:12px;background:#ffffff14;font-weight:700;font-size:13px;animation:gmk-uit .5s ease-out backwards}
.gmk-buit span.zeldzaam{background:linear-gradient(135deg,#8b3fd1,#c084fc);color:#fff;box-shadow:0 0 10px #c084fc88}
@keyframes gmk-glim{0%,100%{filter:drop-shadow(0 8px 8px #0008)}50%{filter:drop-shadow(0 8px 8px #0008) drop-shadow(0 0 10px #fde68a99)}}
@keyframes gmk-zak{from{transform:translateY(var(--zak0,0))}to{transform:translateY(var(--zak,0))}}
@keyframes gmk-weg{from{transform:translateY(var(--zak,0));opacity:1}to{transform:translateY(60%) scaleY(.4);opacity:0}}
@keyframes gmk-open{0%{transform:none}20%{transform:rotate(-6deg) scale(1.05)}40%{transform:rotate(6deg) scale(1.08)}60%{transform:rotate(-3deg) scale(1.1);filter:brightness(1.6) drop-shadow(0 0 18px #fde68a)}100%{transform:scale(1.12);filter:brightness(1.3) drop-shadow(0 0 22px #fde68a)}}
@keyframes gmk-uit{from{transform:translateY(10px) scale(.6);opacity:0}}
.gmg-mijn.op{filter:grayscale(1) brightness(.6);animation:none;transform:rotate(-8deg)}
.gmg-arena.digi .gmo-scan{animation:gmo-scan 1.4s steps(14) forwards}
.gmg-arena.digi .gmg-wild{animation:gmo-digi 1.4s steps(10) forwards}
.gmg-zweef{position:absolute;z-index:4;font-size:24px;font-weight:900;color:#fff;text-shadow:0 2px 4px #000;pointer-events:none;animation:gmg-op .9s ease-out forwards}
.gmg-zweef.wild{right:22%;top:14%}
.gmg-zweef.mijn{left:22%;bottom:40%}
.gmg-zweef.groen{color:#86efac}
.gmg-tekst{min-height:38px;font-size:14px;font-weight:700;color:#e9d5ff;text-align:center;white-space:pre-line}
.gmg-aanvallen{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.gmg-onder{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.gmg-kies{display:grid;gap:6px}
.gmg-kandidaat{display:grid;grid-template-columns:44px 1fr auto;align-items:center;gap:8px;min-height:52px;padding:4px 10px 4px 4px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-size:13px;text-align:left;cursor:pointer}
.gmg-kandidaat img{width:44px;height:44px;object-fit:contain}
.gmg-kandidaat span{font-weight:700;white-space:nowrap}
.gmg-mijn.gmg-eruit,.gmd-plaatje.gmg-eruit{animation:gmg-eruit .33s ease-in forwards}
.gmg-mijn.gmg-erin,.gmd-plaatje.gmg-erin{animation:gmg-erin .45s ease-out}
.gmg-knop{min-height:44px;padding:0 4px;border:0;border-radius:12px;background:#8b3fd1;color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.gmg-knop.rustig{background:#ffffff1a}
.gmg-knop:disabled{opacity:.45}
@keyframes gmg-eruit{to{transform:translateX(-120%) scale(.6);opacity:0}}
@keyframes gmg-erin{from{transform:translateX(-120%) scale(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes gmg-valmijn{40%{transform:translate(26px,-18px) scale(1.06)}}
@keyframes gmg-valwild{40%{transform:translate(-26px,18px) scale(1.06)}}
@keyframes gmg-geraakt{0%,100%{transform:none;filter:none}20%{transform:translateX(-8px);filter:brightness(2) sepia(1) saturate(5) hue-rotate(-40deg)}50%{transform:translateX(7px)}75%{transform:translateX(-4px)}}
@keyframes gmg-op{from{transform:translateY(0);opacity:1}to{transform:translateY(-40px);opacity:0}}
.gmw-acties.vier{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.gmw-acties.vier .gmw-knop{font-size:11px;padding:6px 2px}
.gmw-munt{min-height:38px;padding:0 9px;border:0;border-radius:14px;background:#ffffff14;color:#fde68a;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
.gmw-testrij{position:absolute;right:8px;top:8px;z-index:3;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;max-width:calc(100% - 118px)}
.gmw-testrij .gmw-test{padding:4px 7px}
.gmw-automaat{position:absolute;left:8px;bottom:34px;z-index:4;padding:8px 14px;border:2px solid #fde68a;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:900;cursor:pointer;white-space:nowrap;animation:gmw-gloei 1.4s ease-in-out infinite}
@keyframes gmw-gloei{0%,100%{box-shadow:0 0 6px #fde68a88}50%{box-shadow:0 0 18px #fde68a}}
.gma-kast{color:#1a0a2e;font-family:inherit;filter:drop-shadow(0 10px 30px #000a)}
.gma-kast.vast{animation:gma-vast .5s}
.gma-kop{display:none}
.gma-kop.dek{display:flex;align-items:center;justify-content:center;border-radius:10px;background:#e8f6f8;border:2px solid #b9a6d8;color:#1a0a2e;font-size:clamp(14px,4.6vw,19px);font-weight:900;white-space:nowrap;overflow:hidden}
.gma-tegoed{display:flex;align-items:center;justify-content:center;border-radius:4px;background:#14121c;font:700 clamp(11px,3.7vw,15px)/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-shadow:0 0 6px currentColor}
.gma-vakken{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:4%}
.gma-kast .gma-vak{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0;min-height:0;padding:3px;border-radius:10px;background:#fffffff2;border:1px solid #c4b5fd;box-shadow:0 2px 6px #0005;text-align:center;overflow:hidden}
.gma-icoon{font-size:30px;line-height:1.1}
.gma-kast .gma-icoon{position:relative;font-size:clamp(20px,7vw,28px)}
.gma-icoon.val{animation:gma-val .6s ease-in}
.gma-naam{font-size:12px;font-weight:800}
.gma-kast .gma-naam{font-size:clamp(10px,3.1vw,12px);line-height:1.15;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gma-doet{font-size:11px;opacity:.75}
.gma-kast .gma-doet{font-size:clamp(9px,2.7vw,10.5px);line-height:1.15}
.gma-tas{position:absolute;right:-14px;top:-2px;padding:0 4px;border-radius:8px;background:#8b3fd1;color:#fff;font:800 10px/15px system-ui,sans-serif}
.gma-koop{margin-top:2px;min-height:28px;width:100%;border:0;border-radius:8px;background:#8b3fd1;color:#fff;font:inherit;font-size:13px;font-weight:900;cursor:pointer}
.gma-koop.korting{background:#b45309}
.gma-koop:disabled{background:#9ca3af;cursor:default}
.gma-tekst{left:6%;right:6%;display:none;padding:6px 10px;border-radius:12px;background:#1a0a2ee6;color:#fff;font-size:13px;font-weight:800;text-align:center;z-index:2}
.gma-tekst.aan{display:block}
.gma-sluit{border:0;border-radius:12px;background:transparent;color:transparent;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
.gma-sluit.dek{background:var(--sk);color:var(--sl)}
.gma-sluit:focus-visible{outline:3px solid #c084fc}
@keyframes gma-vast{0%,100%{transform:none}20%{transform:translateX(-6px) rotate(-1deg)}40%{transform:translateX(6px) rotate(1deg)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes gma-val{0%{transform:none}40%{transform:translateY(-6px) scale(1.15)}100%{transform:translateY(40px) scale(.6);opacity:0}}
.gmt-lijst{display:flex;flex-direction:column;gap:6px;margin:10px 0}
.gmt-item{display:grid;grid-template-columns:36px 1fr auto;align-items:center;gap:8px;min-height:48px;padding:6px 10px;border:0;border-radius:14px;background:#ffffff14;color:#fff;font:inherit;text-align:left;cursor:pointer}
.gmt-item .gma-icoon{font-size:26px}
.gmt-aantal{font-weight:900;color:#fde68a}
.gmt-leeg{margin:14px 0;line-height:1.5;opacity:.85}
.gmw-gevaar{position:absolute;left:8px;right:8px;bottom:34px;z-index:5;padding:6px 9px;border-radius:12px;background:#b91c1cee;color:#fff;font-size:11px;font-weight:800;line-height:1.3}
.gmw-veld.met-radar .gmw-gevaar{right:62px}
.gmw-veld.met-automaat .gmw-gevaar{bottom:84px}
.gmk-koffer{display:block;width:72%;max-width:240px;margin:10px auto 4px;filter:drop-shadow(0 8px 10px #0009);animation:gmk-glim 2.4s ease-in-out infinite}
.gmo.boven{z-index:2147483100}
.gmo-oefenkies{margin:6px 0}
.gmo-oefenmoe{display:block;color:#fca5a5;font-size:12px;text-align:center}
.gme-veld{position:relative;width:220px;height:220px;margin:12px auto 6px}
.gme-mon{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.gme-straal{position:absolute;inset:-20px;border-radius:50%;background:radial-gradient(circle,#fff8 0,#c084fc55 40%,transparent 70%);opacity:0;transition:opacity .4s}
.gme-flits{position:absolute;inset:-30px;border-radius:50%;background:#fff;opacity:0;pointer-events:none}
.gme.bezig .gme-straal{opacity:1;animation:gme-draai 2.6s linear}
.gme.bezig .gme-mon.oud{animation:gme-oud 2.6s ease-in forwards}
.gme.bezig .gme-mon.nieuw{animation:gme-nieuw 2.6s ease-in forwards}
.gme.klaar .gme-mon.oud{opacity:0}
.gme.klaar .gme-mon.nieuw{opacity:1;animation:gme-hup .6s ease-out}
.gme.klaar .gme-flits{animation:gme-flits .7s ease-out}
.gme.klaar .gme-straal{opacity:.7}
@keyframes gme-draai{to{transform:rotate(360deg) scale(1.15)}}
@keyframes gme-oud{0%{opacity:1;filter:brightness(1)}20%{opacity:1;filter:brightness(2.2)}30%{opacity:0}40%{opacity:1}52%{opacity:0}60%{opacity:1}70%{opacity:0}76%{opacity:1}82%{opacity:0}86%{opacity:1}90%,100%{opacity:0;filter:brightness(3)}}
@keyframes gme-nieuw{0%,29%{opacity:0;filter:brightness(3)}30%{opacity:1}40%{opacity:0}52%{opacity:1}60%{opacity:0}70%{opacity:1}76%{opacity:0}82%{opacity:1}86%{opacity:0}90%,100%{opacity:1;filter:brightness(3)}}
@keyframes gme-hup{0%{transform:scale(.85)}60%{transform:scale(1.08)}100%{transform:scale(1)}}
@keyframes gme-flits{0%{opacity:.95}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.gme.bezig .gme-mon,.gme.bezig .gme-straal{animation:none}}
.gmw-automaatlijst{display:flex;flex-direction:column;gap:8px;margin:12px 0 4px}
.gmw-automaatlijst button{width:100%;display:flex;align-items:center;gap:10px;min-height:58px;padding:6px 12px;border:0;border-radius:14px;background:#ffffff14;color:#fff;font:inherit;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 1.5px #c084fc55}
.gmw-automaatlijst button:active{background:#8b3fd1}
.gmw-automaatlijst img{width:30px;height:46px;object-fit:contain;flex:none}
.gmw-automaatlijst b{display:block;font-size:15px}
.gmw-automaatlijst small{display:block;font-size:12px;opacity:.75}
.gmw-veld.leeg{min-height:150px}
.gmw-graf{position:absolute;left:50%;bottom:10px;z-index:1;transform:translateX(-50%);font-size:60px;filter:grayscale(.2) drop-shadow(0 3px 3px #0008)}
.gmw-leegtekst{text-align:center;font-size:12px;font-weight:700;line-height:1.45;white-space:pre-line;color:#e9d5ff}
.gmo-veld[data-gebied=geest]{background:radial-gradient(ellipse at 50% 110%,#475569 0 30%,transparent 31%),radial-gradient(circle at 50% 35%,#334155,#0f172a 75%)}
.gmo-geest{position:relative;height:84%;display:flex;align-items:flex-end;justify-content:center;animation:gmo-zweven 3.2s ease-in-out infinite}
.gmo-geestmon{height:100%;max-width:90%;object-fit:contain;opacity:.5;filter:grayscale(.45) brightness(1.5) drop-shadow(0 0 14px #a5f3fc)}
.gmo-halo{position:absolute;top:-3%;left:50%;z-index:2;width:44%;height:11%;transform:translateX(-50%);border:5px solid #fde68a;border-radius:50%;box-shadow:0 0 14px #fde68a,inset 0 0 8px #fde68a}
.gmo-geest.weg{animation:gmo-verdwijn 1.6s ease-in forwards}
@keyframes gmo-zweven{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes gmo-verdwijn{to{transform:translateY(-70px);opacity:0}}
@keyframes gmo-in{from{opacity:0}to{opacity:1}}
.gmo.wacht{visibility:hidden}
@keyframes gmo-schud{0%,100%{transform:rotate(0)}25%{transform:rotate(-9deg) scale(.95)}50%{transform:rotate(9deg) scale(.95)}75%{transform:rotate(-5deg)}}
@keyframes gmo-weg{to{transform:translateX(140%) rotate(18deg);opacity:0}}
@keyframes gmo-scan{0%{opacity:1;transform:translateY(-100%)}60%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(0)}}
@keyframes gmo-digi{0%{filter:none;transform:none}20%{filter:hue-rotate(90deg) contrast(2);transform:translateX(-6px) skewX(8deg)}40%{filter:hue-rotate(180deg) brightness(1.6);transform:translateX(5px) scaleY(.9)}60%{filter:hue-rotate(270deg) contrast(1.8);transform:translateX(-3px) skewX(-6deg)}80%{filter:brightness(2.2);transform:scale(1.05)}100%{filter:none;transform:none}}
@keyframes gmw-adem{0%,100%{transform:translateY(0) scale(1,1)}50%{transform:translateY(-4px) scale(1.03,.97)}}
@keyframes gmw-hop{0%{transform:translateY(0)}35%{transform:translateY(-24%)}65%{transform:translateY(0) scaleY(.92)}100%{transform:none}}
@keyframes gmw-zweef{from{transform:translate(-50%,0);opacity:1}to{transform:translate(-50%,-60px);opacity:0}}
@keyframes gmw-wiebel{0%,70%,100%{transform:rotate(0)}78%{transform:rotate(-8deg)}86%{transform:rotate(8deg)}94%{transform:rotate(-4deg)}}
@keyframes gmw-kraak{0%{transform:rotate(0)}20%{transform:rotate(-14deg)}40%{transform:rotate(14deg)}60%{transform:rotate(-10deg) scale(1.08)}100%{transform:scale(1.4);opacity:0}}
@media (prefers-reduced-motion:reduce){.gmw-mon,.gmw-ei,.gmw-sprong.hop,.gmo-mon,.gmo-veld.digi .gmo-mon{animation:none}}
.gmw-klap{position:absolute;top:50%;right:6px;transform:translateY(-50%);width:34px;height:30px;border:0;border-radius:9px;background:rgba(139,63,209,.35);color:#fff;font-size:15px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;touch-action:manipulation}
.gmw-klap.los{top:4px;transform:none;z-index:6}
.gmw-klap:focus-visible,.gmw-kort:focus-visible{outline:3px solid #c084fc;outline-offset:2px}
.gmw-kort{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:6px 10px;border:0;border-radius:12px;background:rgba(139,63,209,.18);color:#fff;font:inherit;font-size:14px;text-align:left;cursor:pointer;touch-action:manipulation}
.gmw-kort[hidden],.gmw[hidden]{display:none}
.gmw-kort img{width:42px;height:42px;object-fit:contain;flex:none}
.gmw-kort .gmw-kortnaam{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
.gmw-kort .gmw-kortstem{color:#c084fc;font-size:12px;font-weight:600;white-space:nowrap}` + VELD_CSS + SYMBOOL_CSS
  document.head.append(s)
}

export function tekenGeomonWidget(c, { uid = '', T = globalThis.T || vul, storage = globalThis.localStorage, nu = () => Date.now(), supabase = null } = {}) {
  zetStijl()
  const tt = (s, w) => { try { return T(s, w) } catch (e) { return vul(s, w) } }
  const isEn = () => { try { return localStorage.getItem('fibro_taal') === 'en' } catch (e) { return false } }
  const soortNaam = s => (isEn() ? s.naamEn : s.naam)
  // 30 dec 2026: op een gekoppeld apparaat (koppelen.js) blijft Geomon op je telefoon, anders raak je iets kwijt of dubbel
  if (isGeleend(storage)) {
    if (globalThis.window) Object.assign(window.FIBRO_EN = window.FIBRO_EN || {}, { "🥚 Je geomon wonen op je telefoon. Speel daar verder.": "🥚 Your geomon live on your phone. Keep playing there." })
    const p = document.createElement('div'); p.className = 'gmw-geleend'; p.textContent = tt('🥚 Je geomon wonen op je telefoon. Speel daar verder.')
    p.style.cssText = 'display:flex;align-items:center;justify-content:center;height:100%;padding:16px;text-align:center;font-size:15px;line-height:1.5'
    c.replaceChildren(p); return
  }
  let st = G.laad(storage, uid, nu())
  const doos = document.createElement('div'); doos.className = 'gmw'
  c.replaceChildren(doos)
  // 15 dec 2026 (Marcel): de widget inklappen (de knop ▴ rechts in de kop). Ingeklapt zie je alleen een smal balkje met
  // je geomon, zijn naam en hoe hij zich voelt; tik erop (of op ▾) en hij klapt weer open. Dat wordt onthouden.
  // Ingeklapt hoor je hem niet vanzelf (gesnurk, vliegjes, maag). De radar werkt gewoon door.
  const DICHT_SLEUTEL = 'fibro_geomon_dicht_' + uid
  let dicht = false
  try { dicht = storage?.getItem(DICHT_SLEUTEL) === '1' } catch (e) {}
  let kortEl = null, klapEl = null
  const blokEl = c.closest?.('.widget-blok') || null
  const blokRijen = blokEl?.style.gridRow || ''
  const bewaar = () => G.bewaar(storage, uid, st)
  const testmodus = (() => {
    try {
      const q = new URLSearchParams(location.search).get('geomontest')
      if (q === '1') localStorage.setItem('fibro_geomon_test', '1')
      if (q === '0') localStorage.removeItem('fibro_geomon_test')
      return localStorage.getItem('fibro_geomon_test') === '1'
    } catch (e) { return false }
  })()

  // ---- de radar: alleen met de radar aan, alleen zolang de widget op het scherm staat ----
  let gebied = 'onbekend', stopGps = null, infoEl = null, winkelHier = null
  const geestGezien = new Set()
  let wereld = null
  const teller = maakTeller()
  let testRond = 0, testWeer = -1, testPark = false   // v58: testknop 🌳 = altijd in het park
  // testknop 🏧: welke automaat is de volgende
  let wildInBuurt = 0      // meter tot een automaat die zomaar ergens staat (0 = geen in de buurt)
  let automatenHier = []   // 9 dec 2026: alle automaten waar je nu staat (de dichtstbijzijnde eerst); winkelHier = de eerste
  // De automaten binnen bereik van p: bij winkels, tankstations, ... (binnen, standaard 40 m) en een wilde (wildBinnen).
  // Van elke soort automaat alleen de dichtstbijzijnde (in een centrum staat bij elk restaurant dezelfde snackautomaat).
  function automatenBij(p, binnen = BINNEN, wildBinnen = WILD_BINNEN) {
    if (!wereld || !p || !wereld.klaar(p.lat, p.lon)) return []
    const uit = []
    const erbij = a => { const b = uit.find(x => x.automaat === a.automaat); if (!b) uit.push(a); else if (a.afstand < b.afstand) uit.splice(uit.indexOf(b), 1, a) }
    for (const w of wereld.plekkenBij(p.lat, p.lon, binnen)) erbij({ ...w, automaat: G.automaatBij(w.soort, w.sleutel) })
    const wa = wildeAutomaat(p.lat, p.lon, (a, b) => wereld.gebied(a, b), wildBinnen, (a, b) => wereld.veilig(a, b))
    if (wa) erbij({ soort: 'wild', automaat: wa.soort, sleutel: wa.sleutel, afstand: wa.afstand, lat: wa.lat, lon: wa.lon })
    return uit.sort((a, b) => a.afstand - b.afstand)
  }
  // De signalen op de radar (geomonsignalen.js) en het radarscherm (geomonradarscherm.js)
  let signalen = SG.nieuweSignalen(), laatstePos = null, gevolgd = null, radarScherm = null, laatsteWarm = -1
  // v58: het gevechtsveld bij dit gebied; in een park (een parkvlak uit de kaart) Marcels stadspark. Water blijft water.
  const veldGebied = waar => {
    if (waar === 'park') return 'park'                   // v59: het oefengevecht geeft 'park' al door
    const g = GEBIED_ICOON[waar] ? waar : 'onbekend'
    if (testPark && g !== 'water') return 'park'
    if (!['bos', 'stad', 'platteland'].includes(g) || !laatstePos) return g
    try { return wereld?.inPark?.(laatstePos.lat, laatstePos.lon) ? 'park' : g } catch (e) { return g }
  }
  let looprichting = null, loopVan = null          // de richting waarin je loopt (als de telefoon geen kompas heeft)
  const dichtsteSignaal = () => {
    if (!laatstePos) return null
    let beste = null
    for (const x of signalen.lijst) { const m = SG.afstandTot(laatstePos, x); if (!beste || m < beste.m) beste = { s: x, m } }
    return beste
  }
  const werkInfoBij = () => {
    if (!infoEl) return
    const d = dichtsteSignaal(), n = signalen.lijst.length
    infoEl.textContent = (GEBIED_ICOON[gebied] || '') + ' ' + (n ? tt('{n} signalen · dichtstbij {m} m', { n, m: Math.round(d.m) }) : tt('De radar zoekt...'))
      + (wildInBuurt ? '  \u00B7  \u{1F3E7} ' + tt('automaat ± {m} m', { m: wildInBuurt }) : '')
    // voor de browsertests: het dichtstbijzijnde signaal (lat,lon,soort,gebied)
    if (d) infoEl.dataset.signaal = [d.s.lat.toFixed(6), d.s.lon.toFixed(6), d.s.soort, d.s.gebied].join(','); else delete infoEl.dataset.signaal
    infoEl.dataset.aantal = String(n)
  }
  function werkRadarBij() {
    if (!radarScherm) return
    let automaten = []
    if (laatstePos && wereld) {
      // hooguit 3 automaten, niet vlak naast elkaar (in een stadscentrum telt elk restaurant)
      for (const a of wereld.plekkenBij(laatstePos.lat, laatstePos.lon, 150)) {
        if (automaten.length >= 3 || automaten.some(b => SG.afstandTot(a, b) < 40)) continue
        const au = G.automaatBij(a.soort, a.sleutel)
        automaten.push({ soort: a.soort, lat: a.lat, lon: a.lon, afstand: a.afstand, sleutel: a.sleutel, automaat: au, naam: UITERLIJK[au]?.naam, icoon: automaatIcoon(au) })
      }
      const wa = wildeAutomaat(laatstePos.lat, laatstePos.lon, (a, b) => wereld.gebied(a, b), 150, (a, b) => wereld.veilig(a, b))
      if (wa && Number.isFinite(wa.lat) && automaten.length < 4) automaten.push({ soort: 'wild', lat: wa.lat, lon: wa.lon, afstand: wa.afstand,
        sleutel: wa.sleutel, automaat: wa.soort, naam: UITERLIJK[wa.soort]?.naam, icoon: automaatIcoon(wa.soort) })
      // 9 dec 2026: de automaten waar je nu bent staan er altijd bij, en bij een automaat die dichtbij genoeg is kun je kopen
      for (const a of automatenHier) if (Number.isFinite(a.lat) && !automaten.some(b => b.sleutel === a.sleutel))
        automaten.push({ ...a, naam: UITERLIJK[a.automaat]?.naam, icoon: automaatIcoon(a.automaat) })
      for (const a of automaten) a.hier = automatenHier.some(h => h.sleutel === a.sleutel)
        || SG.afstandTot(laatstePos, a) <= (a.soort === 'wild' ? WILD_BINNEN : BINNEN)
    }
    radarScherm.werkBij({ pos: laatstePos, gebied, gebiedIcoon: GEBIED_ICOON[gebied], signalen: signalen.lijst, automaten, gevolgd,
      automatenHier: automatenHier.length, richting: looprichting ?? undefined })
  }
  function openRadar() {
    if (radarScherm) return
    wereld ||= maakWereld()
    radarScherm = openRadarScherm({
      tt, wereld,
      opSluit: () => { radarScherm = null },
      opUit: () => { st = G.zetRadar(st, false); bewaar(); teken() },     // 10 dec 2026: ⏻ de radar uit
      opVolgen: id => { gevolgd = id; laatsteWarm = -1; if (id) { klank('tik'); trilNu(30) } werkRadarBij() },
      // 9 dec 2026: kopen vanaf de radar (de automaat komt over de radar heen; daarna zie je de radar weer)
      opAutomaat: a => { klank('tik'); if (a) openAutomaat(a.soort, a.automaat, { boven: true }); else kiesAutomaat({ boven: true }) },
      gebiedTekst: g => GEBIED_TEKST[g] || GEBIED_TEKST.onbekend,
      bron: tt('Geomon is gemaakt met behulp van OpenStreetMap') + ' · ' + tt(BRON) + ' (ODbL)',
    })
    if (laatstePos) Promise.all([wereld.bijWegen(laatstePos.lat, laatstePos.lon, 160), wereld.bijGebouwen(laatstePos.lat, laatstePos.lon, 160)]).then(werkRadarBij)
    werkRadarBij()
  }
  // Volgen: piepen en trillen, steeds meer naarmate je warmer wordt
  function volgPiep() {
    const s = gevolgd && signalen.lijst.find(x => x.id === gevolgd)
    if (!s || !laatstePos) return
    const stap = Math.floor(SG.warmte(s, laatstePos) * 4)
    if (stap > laatsteWarm) { klank('tik'); trilNu(stap >= 3 ? [40, 30, 40, 30, 40] : stap >= 2 ? [40, 40, 40] : 40) }
    laatsteWarm = stap
  }
  // Je bent bij een signaal
  function signaalRaak(x) {
    if (gevolgd === x.id) gevolgd = null
    if (open && open.isConnected) return
    if (radarScherm) radarScherm.sluit()
    if (x.beginEi) eiOntmoeting(x.gebied)              // 15 dec 2026: het nest met je (nieuwe) geomon-ei
    else if (x.soort === 'kist') kistOntmoeting(x.gebied, K.kiesKist(x.gebied))
    else if (x.soort === 'nest') {
      const r = G.stopInTas(st, 'ei'); st = r.st; bewaar(); klank('speciaal'); trilNu([40, 40, 90])
      meld(r.erbij ? '\u{1F95A} ' + tt('Je vond een nest met een geomon-ei! Broed het uit in je tas.') : tt('Je vond een nest, maar je tas zit vol.'))
    } else if (x.soort === 'kruiden') {             // geneeskrachtige kruiden: in je tas (5 dec 2026)
      const r = G.stopInTas(st, 'kruiden'); st = r.st; bewaar(); klank(r.erbij ? 'speciaal' : 'nee'); trilNu(r.erbij ? [40, 40, 90] : 60)
      meld(r.erbij ? '\u{1F33F} ' + tt('Je plukte geneeskrachtige kruiden! Geef ze aan je geomon om zijn levensbalk aan te vullen.') : tt('Hier groeien kruiden, maar je tas zit vol.'))
    } else if (x.soort === 'koffer') kofferGevonden()   // een zorgkoffer bij een gebouw (9 dec 2026)
    else if (samen?.metgezel() && samen.ikBaas(samen.metgezel())) samenOntmoeting(x)   // 👥 samen met je vriend
    else ontmoeting(x.gebied, { geenKist: true, extraLevel: x.zwak ? 3 : 0 })
  }
  // Een zorgkoffer (9 dec 2026, Marcel): Marcels rode koffer, hij gaat vanzelf open, de geneesmiddelen gaan in je tas
  function kofferGevonden() {
    if (open && open.isConnected) return
    const b = K.kofferBuit(), r = K.pakBuit(st, b)
    st = r.st; bewaar()
    const laag = el('div', 'gmo'); laag.dataset.geluidAfspelen = '1'; laag.dataset.scherm = 'koffer'
    const kaart = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = '\u{1F9F0} ' + tt('Je vond een zorgkoffer!')
    const sub = el('div', 'gmo-gebied'); sub.textContent = tt('Er zitten geneesmiddelen in voor je geomon.')
    const img = el('img', 'gmk-koffer'); img.src = K.KOFFER.plaatje; img.alt = tt(K.KOFFER.naam); img.draggable = false
    const buitEl = el('div', 'gmk-buit')
    for (const [id, n] of Object.entries(r.gekregen)) {
      const x = el('span', G.ITEMS[id].zeldzaam || G.ITEMS[id].koffer ? 'zeldzaam' : '')
      x.textContent = G.ITEMS[id].icoon + ' ' + itemNaam(id) + (n > 1 ? ' ×' + n : '')
      x.style.animationDelay = (0.4 + buitEl.children.length * 0.15) + 's'; x.dataset.item = id; buitEl.append(x)
    }
    const tekst = el('div', 'gmo-tekst')
    tekst.textContent = !Object.keys(r.gekregen).length ? tt('Je tas zit vol: de koffer blijft liggen.')
      : r.vol ? tt('Je tas zat vol: een deel bleef liggen.') : tt('Geef ze aan je geomon via de tas.')
    const knoppen = el('div', 'gmo-knoppen een')
    const ok = knopEl('gmo-knop', tt('In je tas'), 'ok')
    const sluit = () => { laag.remove(); open = null; teken() }
    ok.onclick = sluit
    knoppen.append(ok)
    kaart.append(titel, sub, img, buitEl, tekst, knoppen)
    laag.append(kaart); laag.onclick = e => { if (e.target === laag) sluit() }
    document.body.append(laag); open = laag
    klank(Object.keys(r.gekregen).length ? 'speciaal' : 'nee'); trilNu([40, 40, 90])
  }
  const stopRadar = () => {
    if (stopGps) { stopGps(); stopGps = null }
    winkelHier = null; automatenHier = []
    if (radarScherm) radarScherm.sluit()
    signalen = SG.nieuweSignalen(); gevolgd = null; laatstePos = null; looprichting = null; loopVan = null
  }
  function meld(tekst) {
    const veld = doos.querySelector('.gmw-veld'); if (!veld) return
    const m = document.createElement('div'); m.className = 'gmw-melding'; m.textContent = tekst
    veld.append(m); setTimeout(() => m.remove(), 7000)
  }
  function zorgRadar() {
    zorgSamen()
    if (!st.radar || !doos.isConnected) { stopRadar(); return }
    if (stopGps) return
    wereld ||= maakWereld()     // de kaart in tegels: alleen wat je nodig hebt (geomonwereld.js)
    // Waar ben ik: gebied, kerkhof, automaat. Opnieuw zodra de tegel hier binnen is (de eerste keer duurt dat even).
    const kijkRond = p => {
      if (!doos.isConnected || !st.radar) return
      gebied = wereld.gebied(p.lat, p.lon)
      const kh = st.overleden?.length ? wereld.kerkhofBij(p.lat, p.lon) : null
      if (kh && !geestGezien.has(kh.sleutel) && geest(G.geestVan(st))) geestGezien.add(kh.sleutel)   // één keer per kerkhof (pas als hij echt verscheen)
      // Een automaat bij een winkel, tankstation, restaurant of winkelcentrum; anders misschien een die zomaar ergens staat
      // (begroeid in het bos, roestig in de stad). Iets ruimer als je er al bent: niet steeds aan/uit op de grens.
      // Wilde automaten alleen op een veilige plek: niet op of vlak bij een drukke weg, spoor, water of industrie (3 dec 2026)
      const gebiedVan = (a, b) => wereld.gebied(a, b), veiligOp = (a, b) => wereld.veilig(a, b), kaartHier = wereld.klaar(p.lat, p.lon)
      // 9 dec 2026 (Marcel): ALLE automaten waar je nu bent (bij elkaar in een lijstje); van elke soort de dichtstbijzijnde
      const lijst = automatenBij(p, automatenHier.length ? 60 : undefined, automatenHier.some(a => a.soort === 'wild') ? 70 : WILD_BINNEN)
      const w = lijst[0] || null
      const vlakbij = !lijst.some(a => a.soort === 'wild') && kaartHier ? wildeAutomaat(p.lat, p.lon, gebiedVan, 300, veiligOp) : null   // "warm": hij staat in de buurt
      wildInBuurt = vlakbij && !w ? Math.max(WILD_BINNEN, Math.round(vlakbij.afstand / 10) * 10) : 0
      const sleutels = l => l.map(a => a.sleutel).join('|')
      if (sleutels(lijst) !== sleutels(automatenHier)) {
        const meer = lijst.length > automatenHier.length
        automatenHier = lijst; winkelHier = w
        if (meer) trilNu([60, 40, 60])
        teken(); werkRadarBij()
      }
      werkInfoBij()
    }
    stopGps = startRadar(p => {
      if (!doos.isConnected || !st.radar) { stopRadar(); return }
      const wasKlaar = wereld.klaar(p.lat, p.lon)
      wereld.bij(p.lat, p.lon).then(() => { if (!wasKlaar && wereld.klaar(p.lat, p.lon)) kijkRond(p) })   // haalt de tegel hier op (de eerste keer)
      kijkRond(p)
      laatstePos = { lat: p.lat, lon: p.lon }
      if (!loopVan) loopVan = laatstePos
      else if (SG.afstandTot(loopVan, laatstePos) >= 8) { looprichting = SG.richtingTot(loopVan, laatstePos); loopVan = laatstePos }
      if (radarScherm) Promise.all([wereld.bijWegen(p.lat, p.lon, 160), wereld.bijGebouwen(p.lat, p.lon, 160)]).then(werkRadarBij)
      else wereld.bijWegen?.(p.lat, p.lon, 40)?.catch?.(() => {})   // v58: de parken hier (voor het gevechtsveld 'park'); één keer per wegtegel
      const n = teller.punt(p)                            // lopen geeft nog steeds munten
      if (n > 0) { st = G.verdien(st, n * G.MUNTEN.lopen); bewaar(); werkMuntBij(); loopEieren(n * 100) }   // 15 dec 2026: een ei komt uit door te lopen
      // de signalen: oude weg, nieuwe erbij, en ben je ergens? (niet tijdens een gevecht of automaat)
      const bezig = open && open.isConnected
      samen?.positie(laatstePos)                         // 👥 samen lopen (10 dec 2026)
      const maat = samen?.metgezel()
      if (maat && !samen.ikBaas(maat) && gastSignalen) {   // de gast: de signalen van de baas
        let raak = null
        for (const s of gastSignalen) if (SG.afstandTot(laatstePos, s) <= SG.raakAfstand(s) && (!raak || SG.afstandTot(laatstePos, s) < SG.afstandTot(laatstePos, raak))) raak = s
        if (raak && !bezig) {
          gastSignalen = gastSignalen.filter(s => s !== raak)
          samen.stuur(maat, 'geomon-raak', { id: raak.id })
          if (raak.soort !== 'geomon') signaalRaak(raak)
        }
        signalen = { lijst: gastSignalen.slice(), teller: signalen.teller }
        volgPiep(); werkInfoBij(); werkRadarBij()
        return
      }
      const r = SG.bijwerken(signalen, laatstePos, wereld, Math.random, nu(), { eiNodig: !st.geomon.length })   // 15 dec 2026: geen geomon: een nest vlakbij
      if (!(bezig && r.raak)) signalen = r.staat
      deelSignalen()
      if (gevolgd && !signalen.lijst.some(x => x.id === gevolgd) && r.raak?.id !== gevolgd) gevolgd = null
      volgPiep()
      werkInfoBij(); werkRadarBij()
      if (r.raak && !bezig) signaalRaak(r.raak)
    }, fout => {
      if (fout !== 'geweigerd' && fout !== 'geen-gps') return     // even geen signaal: gewoon doorgaan
      stopRadar(); st = G.zetRadar(st, false); bewaar(); radarScherm?.sluit(); teken()   // 10 dec 2026: ook het radarscherm dicht
      meld(fout === 'geweigerd' ? tt('Stekky mag je locatie niet gebruiken. Zet het aan in de instellingen van je telefoon of browser.')
        : tt('Deze telefoon kan geen locatie geven.'))
    })
  }

  // ---- een wilde geomon! ----
  let open = null
  const el = (tag, klasse) => { const e = document.createElement(tag); if (klasse) e.className = klasse; return e }
  const knopEl = (klasse, tekst, data) => { const b = el('button', klasse); b.type = 'button'; b.textContent = tekst; if (data) b.dataset.knop = data; return b }
  const aanvalNaam = id => { const a = V.AANVALLEN[id]; return a ? (isEn() ? a.naamEn : a.naam) : id }
  const kistActieNaam = id => { const a = V.KIST_ACTIES[id]; return a ? (isEn() ? a.naamEn : a.naam) : id }
  const KIST_ZIN = {
    slaan: '{naam} slaat op de kist!', gooien: '{naam} gooit de kist tegen de grond!',
    schudden: '{naam} schudt de kist heen en weer.', trekken: '{naam} trekt aan het slot.',
  }
  let geluid = null
  const laadGeluid = () => (geluid ||= import('./kaartspel-hulp.js?v=42').catch(() => null))
  const klank = (naam, ...a) => { laadGeluid().then(m => { try { m?.kaartGeluid?.[naam]?.(...a) } catch (e) {} }) }
  const trilNu = p => { laadGeluid().then(m => { try { m?.tril?.(p) } catch (e) {} }) }
  const wacht = ms => new Promise(r => setTimeout(r, ms))
  // De stoere geluiden van Koningsjacht (zwaard, schild, immuun...). Pas geladen in het eerste gevecht.
  let kjGeluid = null
  const epic = (naam, ...a) => { (kjGeluid ||= import('./koningsjacht-geluid.js?v=5').catch(() => null)).then(m => { try { m?.speel?.(naam, ...a) } catch (e) {} }) }
  // 5 dec 2026 (Marcel: 'het geluid werkt niet altijd op de iPhone'): een iPhone zet het geluid alleen aan tijdens een
  // tik. De geluiden werden pas geladen bij het eerste geluidje (na de tik), en dan bleef het stil. Daarom laden we ze
  // alvast als de widget er staat; bij de volgende tik gaat het geluid dan open (geluidmaker.js en de andere doen dat zelf).
  let geluidKlaar = false
  const laadGeluidAlvast = () => {
    if (geluidKlaar) return
    geluidKlaar = true
    const doe = () => { laadGeluid(); kjGeluid ||= import('./koningsjacht-geluid.js?v=5').catch(() => null); laadMuziek() }
    if (typeof requestIdleCallback === 'function') requestIdleCallback(doe, { timeout: 4000 }); else setTimeout(doe, 1500)
  }
  // 🐢 Rustige zetten (zoals "Slow moves" in Koningsjacht): alles in een gevecht gaat langzamer. Bewaard op dit toestel.
  const RUSTIG = 'fibro_geomon_rustig'
  const rustig = () => { try { return storage?.getItem(RUSTIG) === 'aan' } catch (e) { return false } }
  const zetRustig = aan => { try { aan ? storage?.setItem(RUSTIG, 'aan') : storage?.removeItem(RUSTIG) } catch (e) {} }
  const typeNaam = t => t ? (isEn() ? t.naamEn : tt(t.naam)) : ''
  const typeTekst = soort => { const t = V.TYPES[V.TYPE_VAN[soort]]; return t ? ' ' + t.icoon : '' }
  // Het scorebord met je vrienden (spelscores.js): elke vangst en elk gewonnen gevecht telt
  let scores = null
  const scoreDienst = async () => {
    if (!supabase) return null
    if (!scores) scores = import('./spelscores.js?v=1').then(m => m.maakSpelScoreService({ supabase, spel: 'geomon', soort: 'winst', storage })).catch(() => null)
    return scores
  }
  const tellerTotaal = () => (st.teller?.gevangen || 0) + (st.teller?.verslagen || 0)
  const tellerTekst = () => tt('{g} gevangen · {v} verslagen', { g: st.teller?.gevangen || 0, v: st.teller?.verslagen || 0 })
  let scorebord = null
  async function openScorebord() {
    const d = await scoreDienst()
    if (!d) { const v = doos.querySelector('.gmw-veld'); if (v) zweef(v, '\u{1F3C6}'); return }
    if (!scorebord) {
      const { maakNeonScorebord } = await import('./neon-raiders-scoreboard.js?v=7')
      const NIVEAU = { gevangen: tt('Gevangen'), verslagen: tt('Verslagen') }
      const dienst = { ...d, loadBoards: async () => {
        const b = await d.loadBoards()
        return { ...b, personal: (b.personal || []).map(r => ({ ...r, regel: NIVEAU[r.niveau] || '' })).sort((x, y) => (x.niveau === 'gevangen' ? -1 : 1) - (y.niveau === 'gevangen' ? -1 : 1)) }
      } }
      scorebord = maakNeonScorebord({ host: document.body, service: dienst, T: tt, title: 'Geomon scores', brand: 'GEOMON', stijl: 'groen',
        formatScore: n => String(Math.max(0, Math.floor(Number(n) || 0))) + ' \u{1F3C6}',
        formatDetail: r => r.perNiveau ? (NIVEAU[r.niveau] || '') : tt('gevangen en verslagen'),
        kolommen: { personal: [tt('Jouw geomon'), tt('Gevangen en verslagen')], friends: [tt('Vrienden top 10'), tt('Wie ving en versloeg de meeste?')] },
        zonderRecord: true, statusOnline: tt('Elke gevangen of verslagen geomon telt. De meeste bovenaan.') })
    }
    scorebord.open()
  }
  const bewaarScore = (niveau, gewonnen) => { scoreDienst().then(d => { try { d?.bewaar({ score: gewonnen ? 1 : 0, gewonnen, niveau }) } catch (e) {} }) }
  const anim = (e, k) => { e.classList.remove(k); void e.offsetWidth; e.classList.add(k) }
  // 12 dec 2026 (Marcel): vangen = een kartonnen doos valt op de geomon (geomondoos.js); te sterk = de doos wordt weggegooid
  const vangDoos = (veld, img, gelukt) => laatDoosVallen(veld, img, { gelukt, klank, tril: trilNu })

  // ---- muziek en overgang (2 dec 2026) ----
  let muziekMod = null
  const laadMuziek = () => (muziekMod ||= import('./titelmuziek.js?v=13').catch(() => null))
  const muziek = aan => { laadMuziek().then(m => { try { if (aan) m?.speelTitelMuziek('geomon'); else if (m?.speeltNu() === 'geomon') m.stopTitelMuziek(0.6) } catch (e) {} }) }
  // De knipper-overgang is een bouwsteen (overgang.js); gmw-flits blijft als klasse voor de tests
  const overgang = (klaar, kort = false) => speelOvergang(klaar, { kort, klasse: 'gmw-flits' })

  // geenKist: via een signaal (de kisten zijn daar eigen signalen); extraLevel: een zwak signaal is een sterkere geomon
  function ontmoeting(waar, { kist = null, naast = null, geenKist = false, extraLevel = 0, dubbel = null } = {}) {
    if (open && open.isConnected) return
    if (kist || (!geenKist && kistNu())) { kistOntmoeting(waar, kist || K.kiesKist(waar)); return }
    // 6 dec 2026: bij een gebedshuis of spirituele plek kom je vaker Yogi tegen
    const spiritueel = Boolean(laatstePos && wereld?.gebedshuisBij?.(laatstePos.lat, laatstePos.lon))
    naast ||= kistNaastNu() ? K.kiesKist(waar) : null     // soms ligt er een kist naast de wilde geomon (4 dec 2026)
    const mijn = G.actieve(st)
    const wl = Math.min(50, V.wildLevel(mijn?.level || 1) + extraLevel)
    // 9 dec 2026: een wilde schildpad op een hoog level is al geëvolueerd (een Schildvuist of Schildridder)
    const k0 = G.kiesOntmoeting(waar, Math.random, { spiritueel }), s = G.soort(G.vormOpLevel(k0.id, wl)) || k0
    // 10 dec 2026 (Marcel): met meer dan één geomon die kan vechten soms 2 tegen 2: twee wilde, of een wilde met een kist
    dubbel ??= dubbelNuHier()
    if (dubbel && fitAantal() < 2) dubbel = false
    let s2 = null, wl2 = wl
    if (dubbel && !naast) {
      wl2 = Math.min(50, V.wildLevel(mijn?.level || 1) + extraLevel)
      const k1 = G.kiesOntmoeting(waar, Math.random, { spiritueel }); s2 = G.soort(G.vormOpLevel(k1.id, wl2)) || k1
    }
    trilNu([90, 50, 90])
    st = G.zag(G.zag(st, s.id), s2?.id); bewaar()          // 12 dec 2026: de Geopedia weet nu dat je hem zag
    dierGeluid(s.id, { wild: true }); if (s2) setTimeout(() => dierGeluid(s2.id, { wild: true }), 700)   // 10 dec 2026: het wilde geluid
    const naam = soortNaam(s)
    const laag = el('div', 'gmo'); laag.dataset.geluidAfspelen = '1'; laag.dataset.soort = s.id; laag.dataset.level = wl
    const kaartEl = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = s2 ? tt('Twee wilde geomon: {a} en {b}!', { a: naam, b: soortNaam(s2) }) : tt('Een wilde {naam}!', { naam })
    const plek = el('div', 'gmo-gebied'); plek.textContent = (GEBIED_ICOON[waar] || '') + ' ' + tt(GEBIED_TEKST[waar] || GEBIED_TEKST.onbekend) + ' · ' + tt('Level {n}', { n: wl })
    const veld = el('div', 'gmo-veld'); veld.dataset.gebied = GEBIED_ICOON[waar] ? waar : 'onbekend'
    kleedAan(veld, veldGebied(waar), { pos: laatstePos })   // 10 dec 2026: Marcels achtergrond en het weer
    const mon = el('img', 'gmo-mon wild'); mon.alt = naam; mon.src = s.wild || G.plaatjeVan(s, 'voor'); mon.draggable = false
    veld.append(mon, el('div', 'gmo-scan'))
    if (dubbel) laag.dataset.dubbel = '1'
    if (s2) {
      const m2 = el('img', 'gmo-mon wild tweede'); m2.alt = soortNaam(s2); m2.src = s2.wild || G.plaatjeVan(s2, 'voor'); m2.draggable = false
      veld.insertBefore(m2, mon.nextSibling); veld.classList.add('twee')
    }
    if (naast) {
      const k = el('img', 'gmo-naast'); k.src = K.plaatje(naast); k.alt = kistNaam(naast); k.draggable = false
      veld.append(k); laag.dataset.naast = naast
    }
    const tekst = el('div', 'gmo-tekst')
    if (naast) tekst.textContent = tt('Er ligt ook een {naam}! Vecht om hem open te breken.', { naam: kistNaam(naast) })
    if (dubbel) tekst.textContent = (tekst.textContent ? tekst.textContent + '\n' : '') + tt('2 tegen 2: je vecht met twee van je geomon tegelijk.')
    const knoppen = el('div', 'gmo-knoppen drie')
    const bron = el('a', 'gmo-bron'); bron.textContent = tt('Kaart: {bron}', { bron: tt(BRON) }) + ' (ODbL)'
    bron.href = 'https://www.openstreetmap.org/copyright'; bron.target = '_blank'; bron.rel = 'noopener'
    const sluit = () => { laag.remove(); open = null; muziek(false); teken() }
    const eenKnop = (label, op) => { const b = knopEl('gmo-knop', label, 'klaar'); b.onclick = op; knoppen.className = 'gmo-knoppen een'; knoppen.replaceChildren(b) }
    let over = G.VANG_POGINGEN
    const vechtKnop = knopEl('gmo-knop', '⚔️ ' + tt('Vechten'), 'vecht')
    const vangKnop = knopEl('gmo-knop rustig', '', 'vang')
    const laatKnop = knopEl('gmo-knop rustig', '\u{1F3C3} ' + tt('Laat gaan'), 'laat'); laatKnop.onclick = sluit
    const zetVangTekst = () => { vangKnop.textContent = '\u{1F3AF} ' + tt('Vangen ({n})', { n: over }) }
    zetVangTekst()
    if (dubbel) vangKnop.hidden = true                  // 2 tegen 2: vangen doe je in het gevecht
    if (!mijn) { vechtKnop.disabled = true; vechtKnop.title = tt('Je hebt geen geomon om mee te vechten') }
    vechtKnop.onclick = () => {
      const ik = G.actieve(st)
      if (!ik) return
      if (ik.leven < V.MIN_LEVEN_OM_TE_VECHTEN) {
        tekst.textContent = tt('{naam} is te moe om te vechten. Laat hem uitrusten in zijn verblijf.', { naam: ik.naam || soortNaam(G.soort(ik.soort)) })
        return
      }
      vechtKnop.disabled = true
      if (dubbel && fitAantal() >= 2) {
        const tegen = s2 ? [{ s, level: wl }, { s: s2, level: wl2 }] : [{ kist: naast, level: wl }, { s, level: wl }]   // de kist links (Marcels tekening)
        overgang(() => dubbelGevecht({ tegen, waar, kaartEl, laag, sluit }), true)
        return
      }
      overgang(() => gevecht({ s, wl, waar, kaartEl, laag, sluit, naast }), true)
    }
    vangKnop.onclick = async () => {
      vechtKnop.disabled = vangKnop.disabled = laatKnop.disabled = true
      tekst.textContent = tt('Vangen...')
      over--
      const gelukt = G.lukt()
      await vangDoos(veld, mon, gelukt)
      {
        if (gelukt) {
          // 12 dec 2026 (Marcel): geen digitaliseren meer: de doos blijft dicht, hij zit erin
          st = G.verdien(G.vang(st, s.id, nu(), Math.random, { level: wl }), G.MUNTEN.vangen); bewaar()
          laag.dataset.uitslag = 'gevangen'; epic('win')
          tekst.textContent = tt('Gevangen! {naam} woont nu in je verblijf.', { naam }) + '\n' + tt('+{n} munten', { n: G.MUNTEN.vangen })
          eenKnop('✔ ' + tt('Mooi!'), sluit)
        } else if (over > 0) {
          tekst.textContent = tt('Te sterk! Hij gooide de doos weg.')
          zetVangTekst(); vechtKnop.disabled = vangKnop.disabled = laatKnop.disabled = false
        } else {
          mon.classList.add('weg')
          laag.dataset.uitslag = 'weg'
          tekst.textContent = tt('{naam} is weggelopen.', { naam })
          eenKnop(tt('Sluiten'), sluit)
        }
      }
    }
    knoppen.append(vechtKnop, vangKnop, laatKnop)
    kaartEl.append(titel, plek, veld, tekst, knoppen, bron)
    laag.append(kaartEl)
    laag.onclick = e => e.stopPropagation()
    laag.classList.add('wacht')                     // eerst de overgang, dan pas de geomon
    document.body.append(laag)
    open = laag
    muziek(true)
    overgang(() => laag.classList.remove('wacht'))
  }

  // ---- ⚔️ Oefenen (v59, 11 dec 2026, Marcel) ----
  // In een park of in de stad kun je via de radar twee van je eigen geomon tegen elkaar laten vechten. Jij speelt met de
  // eerste, de computer met de tweede. Geen ervaring en geen schade (allebei met een volle balk); ze worden er wel blijer
  // van, en hongeriger en viezer (G.naOefenen). Met te veel honger wil een geomon niet (G.kanOefenen).
  const oefenGebied = () => veldGebied(gebied)
  // vast (14 dec 2026): vanuit 🎾 Spelen thuis: dan altijd in het park, waar je ook bent
  function oefenGevecht(vast = null) {
    if (open && open.isConnected) return
    st = G.bijwerken(st, nu())
    const waar = vast || oefenGebied()
    if (!vast && !G.OEFEN_GEBIEDEN.includes(waar)) return
    const laag = el('div', 'gmo boven'); laag.dataset.geluidAfspelen = '1'; laag.dataset.modus = 'oefen-kies'
    const kaartEl = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = '\u2694\uFE0F ' + tt('Oefengevecht')
    const plek = el('div', 'gmo-gebied'); plek.textContent = (waar === 'park' ? '\u{1F333} ' + tt('In het park') : GEBIED_ICOON.stad + ' ' + tt(GEBIED_TEKST.stad))
    const veld = el('div', 'gmo-veld'); veld.dataset.gebied = waar === 'park' ? 'bos' : 'stad'
    kleedAan(veld, waar, { pos: laatstePos })
    const tekst = el('div', 'gmo-tekst')
    tekst.textContent = tt('Laat twee van je eigen geomon tegen elkaar vechten. Ze krijgen er geen ervaring van, maar worden er wel blij van. En ook hongerig en vies.')
    const vraag = el('div', 'gmo-tekst'); vraag.dataset.vraag = '1'
    const keuzes = el('div', 'gmg-kies gmo-oefenkies')
    const bron = el('a', 'gmo-bron'); bron.textContent = tt('Kaart: {bron}', { bron: tt(BRON) }) + ' (ODbL)'
    bron.href = 'https://www.openstreetmap.org/copyright'; bron.target = '_blank'; bron.rel = 'noopener'
    const sluit = () => { laag.remove(); open = null; muziek(false); teken(); werkRadarBij() }
    const terug = knopEl('gmo-knop rustig', tt('Terug'), 'terug'); terug.onclick = sluit
    let eerste = null
    const plaatjeIn = (g, h) => { const im = el('img', 'gmo-mon'); im.src = G.plaatjeVan(G.soort(g.soort), h); im.alt = g.naam || soortNaam(G.soort(g.soort)); im.draggable = false; return im }
    function toon() {
      const kan = G.teamGeomon(st).filter(g => G.kanOefenen(st, g) && g.id !== eerste?.id)
      vraag.textContent = eerste ? tt('Tegen wie vecht {naam}?', { naam: eerste.naam || soortNaam(G.soort(eerste.soort)) }) : tt('Wie vecht er? (Met hem speel jij.)')
      veld.querySelectorAll('.gmo-mon').forEach(x => x.remove())
      if (eerste) { const m = plaatjeIn(eerste, 'achter'); m.classList.add('oefen-ik'); veld.append(m) }
      keuzes.replaceChildren(...kan.map(g => {
        const b = knopEl('gmg-kandidaat', '', 'oefen-kies'); b.dataset.id = g.id
        const pl = el('img'); pl.src = G.soort(g.soort).plaatje; pl.alt = ''; pl.draggable = false
        const nm = el('b'); nm.textContent = (g.naam || soortNaam(G.soort(g.soort))) + ' · Lv ' + (g.level || 1)
        const st2 = el('span'); st2.textContent = '\u{1F356} ' + Math.round(g.buik ?? 100) + '%'
        b.append(pl, nm, st2)
        b.onclick = () => {
          klank('tik')
          if (!eerste) { eerste = g; toon(); return }
          const tegen = g, s = G.soort(tegen.soort)
          dierGeluid(tegen.soort)
          overgang(() => gevecht({ s, wl: tegen.level || 1, waar, kaartEl, laag, sluit, oefen: tegen, ikG: eerste }), true)
        }
        return b
      }))
      const moe = G.teamGeomon(st).filter(g => !G.kanOefenen(st, g) && g.id !== eerste?.id)
      if (moe.length) {
        const m = el('small', 'gmo-oefenmoe')
        m.textContent = tt('Te veel honger om te oefenen: {namen}', { namen: moe.map(g => g.naam || soortNaam(G.soort(g.soort))).join(', ') })
        keuzes.append(m)
      }
    }
    toon()
    kaartEl.append(titel, plek, veld, tekst, vraag, keuzes, terug, bron)
    laag.append(kaartEl)
    laag.onclick = e => e.stopPropagation()
    document.body.append(laag)
    open = laag
    muziek(true)
  }

  // ---- een kist! (geomonkist.js, 4 dec 2026) ----
  // In de testmodus komt er onderweg alleen een kist als localStorage fibro_geomon_kist = 'altijd' (anders nooit), zodat
  // de browsertests met een vast toeval niet ineens een kist krijgen. Echt lopen: zelden (K.isKist).
  const kistNu = () => {
    if (!testmodus) return K.isKist()
    try { return localStorage.getItem('fibro_geomon_kist') === 'altijd' } catch (e) { return false }
  }
  // 2 tegen 2: echt lopen de helft van de keren (met 2 of meer fitte geomon); testmodus alleen met fibro_geomon_dubbel = 'ja'
  const fitAantal = () => G.teamGeomon(st).filter(g => g.leven >= V.MIN_LEVEN_OM_TE_VECHTEN).length
  const dubbelNuHier = () => {
    if (!testmodus) return D.dubbelNu(fitAantal())
    try { return localStorage.getItem('fibro_geomon_dubbel') === 'ja' } catch (e) { return false }
  }
  // Een kist naast een wilde geomon: echt lopen 1 op 10; testmodus alleen met fibro_geomon_kist = 'naast'
  const kistNaastNu = () => {
    if (!testmodus) return K.kistNaast()
    try { return localStorage.getItem('fibro_geomon_kist') === 'naast' } catch (e) { return false }
  }
  const kistNaam = id => (isEn() ? K.KISTEN[id].naamEn : tt(K.KISTEN[id].naam))
  function kistOntmoeting(waar, kist) {
    const mijn = G.actieve(st)
    const wl = V.wildLevel(mijn?.level || 1)
    const naam = kistNaam(kist)
    trilNu([40, 40, 40])
    const laag = el('div', 'gmo'); laag.dataset.geluidAfspelen = '1'; laag.dataset.soort = 'kist'; laag.dataset.kist = kist; laag.dataset.level = wl
    const kaartEl = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = '\u{1F9F0} ' + tt('Een {naam}!', { naam })
    const plek = el('div', 'gmo-gebied'); plek.textContent = (GEBIED_ICOON[waar] || '') + ' ' + tt(GEBIED_TEKST[waar] || GEBIED_TEKST.onbekend) + ' · ' + tt('Level {n}', { n: wl })
    const veld = el('div', 'gmo-veld'); veld.dataset.gebied = GEBIED_ICOON[waar] ? waar : 'onbekend'
    kleedAan(veld, veldGebied(waar), { pos: laatstePos })   // 10 dec 2026: Marcels achtergrond en het weer
    const img = el('img', 'gmo-mon kist'); img.alt = naam; img.src = K.plaatje(kist, false, true); img.draggable = false   // onderweg: van voren
    veld.append(img)
    const tekst = el('div', 'gmo-tekst')
    tekst.textContent = tt('Er ligt een kist! Sla hem open voor hij wegzakt: je hebt {n} beurten.', { n: K.KIST_BEURTEN })
    const knoppen = el('div', 'gmo-knoppen')
    const sluit = () => { laag.remove(); open = null; muziek(false); teken() }
    const breek = knopEl('gmo-knop', '⚔️ ' + tt('Openbreken'), 'vecht')
    const laat = knopEl('gmo-knop rustig', '\u{1F6B6} ' + tt('Laat liggen'), 'laat'); laat.onclick = sluit
    if (!mijn) { breek.disabled = true; breek.title = tt('Je hebt geen geomon om mee te vechten') }
    breek.onclick = () => {
      const ik = G.actieve(st)
      if (!ik) return
      if (ik.leven < V.MIN_LEVEN_OM_TE_VECHTEN) {
        tekst.textContent = tt('{naam} is te moe om te vechten. Laat hem uitrusten in zijn verblijf.', { naam: ik.naam || soortNaam(G.soort(ik.soort)) })
        return
      }
      breek.disabled = true
      const s = { id: 'kist', naam: K.KISTEN[kist].naam, naamEn: K.KISTEN[kist].naamEn, plaatje: K.plaatje(kist, false, true) }
      overgang(() => gevecht({ s, wl, waar, kaartEl, laag, sluit, kist }), true)
    }
    knoppen.append(breek, laat)
    kaartEl.append(titel, plek, veld, tekst, knoppen)
    laag.append(kaartEl)
    laag.onclick = e => e.stopPropagation()
    laag.classList.add('wacht')
    document.body.append(laag)
    open = laag
    muziek(true)
    overgang(() => laag.classList.remove('wacht'))
  }

  // ---- het gevecht (geomongevecht.js) ----
  // Wisselen (2 dec 2026, Marcel): met 🔄 Wissel stuur je een andere geomon erin (dat kost je beurt). Is jouw geomon
  // uitgeput en heb je er nog een die kan vechten, dan kies je wie erin gaat. Iedereen die meedeed houdt zijn leven;
  // de geomon die het gevecht afmaakt krijgt de ervaring.
  // kist (4 dec 2026): de tegenstander is een kist (geomonkist.js): niet vangen, hij telt af en geeft buit.
  // naast (4 dec 2026): er ligt een kist NAAST de wilde. Tik op de kist of de geomon om te kiezen wie je aanvalt.
  // ---- evolueren (9 dec 2026, Marcel) ----
  // Na een gevecht: haalde je geomon het level van zijn evolutie (de schildpad op 16 en 32), dan zie je hem veranderen.
  // Het oude plaatje gloeit en knippert met het nieuwe, dan een flits: daar staat de nieuwe vorm.
  function speelEvoluties(lijst) {
    if (!lijst?.length) return
    const [e, ...rest] = lijst
    const g = st.geomon.find(x => x.id === e.id), van = G.soort(e.van), naar = G.soort(e.naar)
    if (!g || !van || !naar || (open && open.isConnected)) { speelEvoluties(rest); return }
    const laag = el('div', 'gmo gme'); laag.dataset.geluidAfspelen = '1'; laag.dataset.scherm = 'evolutie'; laag.dataset.van = e.van; laag.dataset.naar = e.naar
    const kaart = el('div', 'gmo-kaart')
    const naamOud = g.naam || soortNaam(van)
    const titel = el('div', 'gmo-titel'); titel.textContent = e.uitkomen ? '\u{1F95A} ' + tt('Het ei beweegt... hij komt uit!') : tt('Wat? {naam} verandert!', { naam: naamOud })
    if (e.uitkomen) laag.dataset.uitkomen = '1'
    const veld = el('div', 'gme-veld')
    const oud = el('img', 'gme-mon oud'); oud.src = G.plaatjeVan(van, 'voor'); oud.alt = soortNaam(van); oud.draggable = false
    const nieuw = el('img', 'gme-mon nieuw'); nieuw.src = G.plaatjeVan(naar, 'voor'); nieuw.alt = soortNaam(naar); nieuw.draggable = false
    veld.append(el('div', 'gme-straal'), oud, nieuw, el('div', 'gme-flits'))
    const tekst = el('div', 'gmo-tekst'); tekst.textContent = ''
    const knoppen = el('div', 'gmo-knoppen een')
    const ok = knopEl('gmo-knop', '✨ ' + tt('Geweldig!'), 'ok'); ok.hidden = true
    const sluit = () => { laag.remove(); open = null; teken(); speelEvoluties(rest) }
    ok.onclick = sluit; knoppen.append(ok)
    kaart.append(titel, veld, tekst, knoppen); laag.append(kaart)
    document.body.append(laag); open = laag
    klank('speciaal'); trilNu([40, 60, 40, 60, 120])
    laag.classList.add('bezig')
    setTimeout(() => {
      if (!laag.isConnected) return
      laag.classList.remove('bezig'); laag.classList.add('klaar')
      titel.textContent = e.uitkomen ? '✨ ' + tt('Een {nieuw}!', { nieuw: soortNaam(naar) }) : '✨ ' + tt('{oud} is geëvolueerd!', { oud: naamOud })
      tekst.textContent = e.uitkomen ? tt('Uit je ei kwam een {nieuw}! Zorg goed voor hem.', { nieuw: soortNaam(naar) }) : tt('{oud} is nu een {nieuw}!', { oud: naamOud, nieuw: soortNaam(naar) })
      ok.hidden = false; klank('win'); trilNu([90, 40, 160])
    }, 2600)
  }

  // v59 (11 dec 2026): oefen = je eigen geomon als tegenstander (oefenGevecht); ikG = met wie jij vecht
  function gevecht({ s, wl, waar, kaartEl, laag, sluit, kist = null, naast = null, oefen = null, ikG = null }) {
    const zwakVan = g => ['honger', 'vies', 'verdrietig', 'moe'].includes(G.stemming(g))
    let ik = ikG || G.actieve(st), ms = G.soort(ik.soort), zwak = zwakVan(ik), naamM = ik.naam || soortNaam(ms)
    const mijnStart = { soort: ik.soort, level: ik.level, leven: oefen ? 100 : ik.leven, zwak }   // oefenen: allebei vol
    let gv = kist ? V.kistGevecht(mijnStart, K.kistVechter(kist, wl)) : V.nieuwGevecht(mijnStart, { soort: s.id, level: wl }, naast ? K.kistVechter(naast, wl) : null)
    let doelwit = 'wild', kistBuit = null              // wie val je aan (naast): 'wild' of 'kist'
    const deel = new Map(), uitgeput = new Set()       // wie deed mee (id -> vechter) en wie is op
    const naamW = kist ? kistNaam(kist) : oefen ? (oefen.naam || soortNaam(s)) : soortNaam(s)
    laag.dataset.modus = oefen ? 'oefen' : 'gevecht'
    const doos2 = el('div', 'gmg')
    const balk = (wie, naam, level) => {
      const b = el('div', 'gmg-balk ' + wie); b.dataset.wie = wie
      const kop = el('div', 'gmg-kop'); kop.textContent = naam + ' · Lv ' + level + typeTekst(gv[wie].soort)
      const lb = maakLevensbalk({ vulKlasse: 'gmg-hpvul', tekstKlasse: 'gmg-getal' })
      b.append(kop, lb.el)
      if (wie === 'mijn') {
        const l = el('div', 'gmg-lading'); l.dataset.lading = '0'
        const sb = maakSchildbalk({ label: tt('Jouw schild') }); sb.el.classList.add('gmg-schild'); sb.zet(0, 1, '\u{1F6E1}\uFE0F')
        b.append(l, sb.el)
        return { b, kop, lb, lading: l, sb }
      }
      const im = el('div', 'gmg-immuun'); b.append(im)
      return { b, kop, lb, im }
    }
    const bw = balk('wild', naamW, gv.wild.level), bm = balk('mijn', naamM, gv.mijn.level)
    // Het gele stuk op de balk van een kist: daar kan hij open
    const geelStuk = lbEl => { const z = el('div', 'gmk-zone'); z.style.width = Math.round(V.OPEN_GRENS * 100) + '%'; z.title = tt('Hier kan de kist open'); lbEl.classList.add('gmk-zonebalk'); lbEl.append(z) }
    if (kist) geelStuk(bw.lb.el)
    const wt = V.TYPES[V.TYPE_VAN[s.id]]                 // net als de wachters in Koningsjacht: waar hij immuun voor is
    if (wt) {
      const ic = el('b'); ic.textContent = wt.icoon; ic.setAttribute('role', 'img'); ic.setAttribute('aria-label', typeNaam(wt))
      const sp = el('span'); sp.textContent = tt('Immuun voor')
      bw.im.append(sp, ic); bw.im.title = tt('{naam} is immuun voor {type}', { naam: naamW, type: typeNaam(wt) })
    }
    const zetOver = () => {                              // kist: hoeveel beurten nog voor hij wegzakt
      if (!kist) return
      const n = gv.wild.over ?? 0
      const b = el('span', 'gmg-over' + (n <= 2 ? ' bijna' : '')); b.textContent = '⏳ ' + n
      bw.im.replaceChildren(b); bw.im.title = tt('Nog {n} beurten voor de kist wegzakt', { n })
      imgW.style.setProperty('--zak0', imgW.style.getPropertyValue('--zak') || '0%')
      imgW.style.setProperty('--zak', Math.round((K.KIST_BEURTEN - n) / K.KIST_BEURTEN * 30) + '%')
    }
    const arena = el('div', 'gmo-veld gmg-arena gmv-diepte'); arena.dataset.gebied = GEBIED_ICOON[waar] ? waar : 'onbekend'
    kleedAan(arena, veldGebied(waar), { pos: laatstePos })   // 10 dec 2026: veld met diepte, weer en nacht
    const imgW = el('img', 'gmg-wild ' + (kist ? 'kist' : 'wild')); imgW.src = oefen ? G.plaatjeVan(s, 'voor') : s.wild || G.plaatjeVan(s, 'voor'); imgW.alt = naamW; imgW.draggable = false
    const imgM = el('img', 'gmg-mijn'); imgM.draggable = false
    // 4 dec 2026: jouw geomon zie je van achteren, de tegenstander van voren; een kip zweeft als een ballonnetje
    const ballonW = el('div', 'gmg-ballon wild' + (!kist && G.zweeftIn(s, 'voor') ? ' zweeft' : '')), ballonM = el('div', 'gmg-ballon mijn')
    ballonW.append(imgW); ballonM.append(imgM)
    let houdingW = 'voor'
    const zetHoudingW = h => {                           // voor, verdedig of gewond (bijna leeg = rood)
      if (kist || !V.wildActief(gv) || imgW.classList.contains('vlees') || imgW.classList.contains('poef')) return
      if (!h) h = imgW.classList.contains('verdedigt') ? 'verdedig' : getoond.wild / gv.wild.max < 0.25 ? 'gewond' : 'voor'
      if (h === houdingW) return
      houdingW = h; imgW.src = G.plaatjeVan(s, h); laag.dataset.houding = h
      ballonW.classList.toggle('zweeft', G.zweeftIn(s, h) && h === 'voor')
    }
    if (!kist) mediteer(imgW, ballonW, s, { magNu: () => houdingW === 'voor' && !imgW.classList.contains('vlees') && !imgW.classList.contains('poef') && !imgW.classList.contains('weg') })
    const rustigB = knopEl('gmg-rustig', '\u{1F422}', 'rustig')         // 🐢 rustige zetten, zoals "Slow moves" in Koningsjacht
    const zetRustigKnop = () => { rustigB.setAttribute('aria-pressed', String(rustig())); rustigB.title = tt(rustig() ? 'Rustige zetten: aan' : 'Rustige zetten: uit') }
    rustigB.onclick = () => { zetRustig(!rustig()); zetRustigKnop() }
    zetRustigKnop()
    arena.append(ballonW, ballonM, el('div', 'gmo-scan'), rustigB)
    // De kist naast de wilde: eigen levensbalk en ⏳ erboven; tik om hem aan te vallen
    let kistVak = null, imgK = null, kistLb = null, kistOver = null, doelPijl = null
    const naamK = naast ? kistNaam(naast) : ''
    if (naast) {
      kistVak = el('button', 'gmg-kistvak'); kistVak.type = 'button'; kistVak.dataset.doel = 'kist'
      const kop = el('div', 'gmg-kistkop')
      kistOver = el('span', 'gmg-over')
      kistLb = maakLevensbalk({ vulKlasse: 'gmg-hpvul', tekstKlasse: 'gmg-getal' }); kistLb.el.classList.add('gmg-kistlb'); geelStuk(kistLb.el)
      kop.append(kistLb.el, kistOver)
      imgK = el('img', 'gmg-kist2'); imgK.src = K.plaatje(naast); imgK.alt = naamK; imgK.draggable = false
      kistVak.append(kop, imgK)
      kistVak.setAttribute('aria-label', tt('Val de {naam} aan', { naam: naamK }))
      arena.append(kistVak)
      imgW.dataset.doel = 'wild'; imgW.setAttribute('role', 'button'); imgW.setAttribute('aria-label', tt('Val {naam} aan', { naam: naamW }))
      kistVak.onclick = () => kiesDoel('kist')
      imgW.onclick = () => kiesDoel('wild')
      arena.classList.add('twee')
      doelPijl = el('div', 'gmg-doelpijl'); doelPijl.textContent = '\u{1F3AF}'; arena.append(doelPijl)
    }
    const tekst = el('div', 'gmg-tekst')
    const aanv = el('div', 'gmg-aanvallen')
    let aanvKnoppen = [], bezig = false
    const onder = el('div', 'gmg-onder')
    const verdedigB = knopEl('gmg-knop schild', '\u{1F6E1}\uFE0F ' + tt('Verdedigen'), 'verdedig'); verdedigB.onclick = () => speel({ soort: 'verdedig' })
    // De acties tegen een kist (Slaan, Gooien, Schudden, Trekken) en 🔓 Openen; met de schade erbij
    const kistObj = () => (kist ? gv.wild : gv.kist)
    const kistModus = () => Boolean(kist) || Boolean(naast && doelwit === 'kist' && V.kistActief(gv))
    const kistKnoppen = (kist || naast) ? Object.entries(V.KIST_ACTIES).map(([id, a]) => {
      const b = knopEl('gmg-knop gmk-actie', a.icoon + ' ' + kistActieNaam(id)); b.dataset.kistActie = id
      const sch = el('small'); sch.textContent = a.schade[0] === a.schade[1] ? String(a.schade[0]) : a.schade[0] + '–' + a.schade[1]
      b.append(sch); b.title = tt('Schade: {n}', { n: sch.textContent })
      b.onclick = () => speel({ soort: 'kist', actie: id })
      return b
    }) : []
    const openB = knopEl('gmg-knop gmk-open', '\u{1F513} ' + tt('Openen'), 'openen'); openB.onclick = () => speel({ soort: 'openen' })
    const toonKnoppen = () => aanv.replaceChildren(...(kistModus() ? [...kistKnoppen, openB] : [...aanvKnoppen, verdedigB]))
    const zetOpen = () => {
      const kan = kistModus() && V.kanOpenen(kistObj())
      openB.disabled = bezig || !kan; openB.classList.toggle('klaar', kan)
    }
    verdedigB.title = tt('Je gaat eerst en vangt de helft van de schade op. Je laadt op: je volgende aanval is sterker.')
    const vangB = knopEl('gmg-knop rustig', '', 'vang'); vangB.onclick = () => speel({ soort: 'vang' })
    const wisselB = knopEl('gmg-knop rustig', '\u{1F504} ' + tt('Wissel'), 'wissel'); wisselB.onclick = () => kiesLijst(false)
    const vluchtB = knopEl('gmg-knop rustig', '\u{1F3C3} ' + tt('Vluchten'), 'vlucht'); vluchtB.onclick = () => speel({ soort: 'vlucht' })
    if (kist) { vluchtB.textContent = '\u{1F6B6} ' + tt('Laat liggen'); onder.append(wisselB, vluchtB) }
    else if (oefen) { vluchtB.textContent = '\u{1F3F3}\uFE0F ' + tt('Stoppen'); onder.append(vluchtB) }   // oefenen: niet vangen of wisselen
    else onder.append(vangB, wisselB, vluchtB)
    const lijst = el('div', 'gmg-kies'); lijst.hidden = true
    doos2.append(bw.b, arena, bm.b, tekst, aanv, onder, lijst)
    kaartEl.replaceChildren(doos2)
    const getoond = { wild: gv.wild.leven, mijn: gv.mijn.leven, kist: gv.kist?.leven || 0 }
    // Wie val je aan? Alleen te kiezen als de wilde én de kist er allebei nog zijn.
    const kanKiezen = () => naast && V.kistActief(gv) && V.wildActief(gv)
    const zetDoel = () => {
      if (!naast) return
      if (!V.kistActief(gv)) doelwit = 'wild'
      else if (!V.wildActief(gv)) doelwit = 'kist'
      laag.dataset.doel = doelwit
      imgW.classList.toggle('doelwit', doelwit === 'wild' && kanKiezen())
      kistVak.classList.toggle('doelwit', doelwit === 'kist')
      kistVak.disabled = !V.kistActief(gv)
      kistVak.setAttribute('aria-pressed', String(doelwit === 'kist'))
      doelPijl.dataset.op = doelwit; doelPijl.hidden = !V.kistActief(gv) || Boolean(gv.klaar)
      zetEffect(); toonKnoppen(); zetOpen()
      if (!bezig) vraag()
    }
    function kiesDoel(d) {
      if (bezig || !kanKiezen() || d === doelwit) return
      doelwit = d; klank('tik'); zetDoel()
    }
    const zetKistBalk = () => {
      if (!naast) return
      kistLb.zet(Math.max(0, getoond.kist), gv.kist.max)
      kistLb.el.setAttribute('aria-label', tt('Leven van {naam}', { naam: naamK }))
      const n = gv.kist.over ?? 0
      kistOver.textContent = '⏳ ' + n; kistOver.classList.toggle('bijna', n <= 2)
      kistOver.hidden = !V.kistActief(gv)
      kistVak.title = tt('Nog {n} beurten voor de kist wegzakt', { n })
    }
    // Hoe goed werkt elke aanval tegen wie je nu aanvalt (een kist heeft geen type)
    function zetEffect() {
      for (const b of aanvKnoppen) {
        const a = V.AANVALLEN[b.dataset.aanval], t = V.TYPES[a.type]
        delete b.dataset.effect
        b.title = a.kracht ? tt('Kracht {k}, raakt {r}%', { k: a.kracht, r: Math.round(a.raak * 100) }) : tt(a.effect === 'genezen' ? 'Geneest jezelf' : 'Verzwakt de ander')
        if (!t) continue
        b.dataset.icoon = t.icoon
        const f = doelwit === 'kist' ? 1 : V.typeFactor(a.type, s.id)
        if (f !== 1) b.dataset.effect = f === 0 ? 'immuun' : f > 1 ? 'super' : 'zwak'
        b.title += ' · ' + typeNaam(t) + (f === 0 ? ' · ' + tt('{naam} is immuun', { naam: naamW }) : f > 1 ? ' · ' + tt('Super effectief!') : f < 1 ? ' · ' + tt('Niet zo effectief') : '')
      }
    }

    // Wie kan er nog in? Niet de huidige, niet wie al op is, en wie nog niet meedeed moet genoeg leven hebben.
    const kandidaten = () => oefen ? [] : G.teamGeomon(st).filter(g => g.id !== ik.id && !uitgeput.has(g.id)
      && (deel.has(g.id) ? deel.get(g.id).leven > 0 : g.leven >= V.MIN_LEVEN_OM_TE_VECHTEN))
    const vechterVan = g => deel.get(g.id) || V.vechter(g.soort, g.level, g.leven, zwakVan(g))
    const zetMijn = g => {                               // toon deze geomon als jouw vechter
      ik = g; ms = G.soort(g.soort); zwak = zwakVan(g); naamM = g.naam || soortNaam(ms)
      imgM.src = G.plaatjeVan(ms, 'achter'); imgM.alt = naamM; ballonM.classList.toggle('zweeft', G.zweeftIn(ms, 'achter')); imgM.classList.toggle('zwak', zwak); imgM.classList.remove('op')
      bm.kop.textContent = naamM + ' · Lv ' + (g.level || 1) + typeTekst(g.soort)
      laag.dataset.mijn = g.id
      aanvKnoppen = (V.AANVALLEN_VAN[g.soort] || V.AANVALLEN_VAN.kikker).map(id => {
        const a = V.AANVALLEN[id]
        const b = knopEl('gmg-knop', aanvalNaam(id)); b.dataset.aanval = id; b.disabled = bezig
        b.onclick = () => speel({ soort: 'aanval', id, ...(naast && doelwit === 'kist' ? { doel: 'kist' } : {}) })
        return b
      })
      zetEffect()                                          // het type van de aanval, en hoe goed hij werkt tegen wie je aanvalt
      toonKnoppen(); aanv.classList.add('vier')
    }
    const zetLading = () => {                              // ⚡⚡⚡: hoe vaak je hebt opgeladen
      const n = gv.mijn.lading || 0
      bm.lading.dataset.lading = n
      bm.lading.replaceChildren(...Array.from({ length: V.MAX_LADING }, (_, i) => { const x = el('i', i < n ? 'aan' : ''); x.textContent = '⚡'; return x }))
      bm.lading.title = tt('Opgeladen: {n} van {max}', { n, max: V.MAX_LADING })
      imgM.classList.toggle('opgeladen', n > 0)
    }
    const zetBalken = () => {
      for (const [b, wie] of [[bw, 'wild'], [bm, 'mijn']]) {
        b.lb.zet(getoond[wie], gv[wie].max)
        b.lb.el.setAttribute('aria-label', tt('Leven van {naam}', { naam: wie === 'mijn' ? naamM : naamW }))
      }
      vangB.textContent = '\u{1F3AF} ' + tt('Vangen ({n}%)', { n: Math.round(V.vangKans(gv) * 100) })
      zetKistBalk()
      zetHoudingW()
    }
    const alle = () => [...aanvKnoppen, verdedigB, ...kistKnoppen, openB, vangB, wisselB, vluchtB]
    const zetKnoppen = aan => {
      bezig = !aan; alle().forEach(b => { b.disabled = !aan }); zetOpen()
      if (aan) { wisselB.disabled = !kandidaten().length; vangB.disabled = !V.wildActief(gv) }
      if (kistVak) kistVak.disabled = !aan || !V.kistActief(gv)
    }
    const vraag = () => {
      let t = zwak ? tt('Wat doet {naam}? (Hij voelt zich niet lekker en is wat zwakker.)', { naam: naamM }) : tt('Wat doet {naam}?', { naam: naamM })
      if (kanKiezen()) t += '\n\u{1F3AF} ' + (doelwit === 'kist' ? tt('Je valt de {naam} aan.', { naam: naamK }) : tt('Je valt {naam} aan.', { naam: naamW })) + ' ' + tt('Tik op de kist of de geomon om te kiezen.')
      else if (naast && V.kistActief(gv)) t += '\n\u{1F3AF} ' + tt('Sla de {naam} open!', { naam: naamK })
      if (kistModus()) t += '\n' + (V.kanOpenen(kistObj()) ? '\u{1F513} ' + tt('De kist kan open! Tik op Openen, of waag nog een klap.')
        : tt('Maak de balk bijna leeg (het gele stuk) en tik dan op Openen. Helemaal leeg = kapot!'))
      tekst.textContent = t
    }
    const zweefGetal = (wie, t, klasse = '') => { const z = el('div', 'gmg-zweef ' + wie + ' ' + klasse); z.textContent = t; arena.append(z); setTimeout(() => z.remove(), 900) }
    // Verslagen: de tegenstander verdwijnt in een wolkje en er ligt een stuk vlees (4 dec 2026)
    const poef = async () => {
      if (kist || imgW.classList.contains('vlees')) return
      ballonW.classList.remove('zweeft'); imgW.classList.remove('verdedigt', 'weg')
      imgW.classList.add('poef'); klank('pop'); laag.dataset.poef = '1'
      const wolk = el('div', 'gmg-wolk')
      for (let i = 0; i < 7; i++) {
        const b = el('i'), hk = i / 7 * Math.PI * 2
        b.style.setProperty('--x', Math.round(Math.cos(hk) * 70) + '%'); b.style.setProperty('--y', Math.round(Math.sin(hk) * 60) + '%')
        b.style.animationDelay = (i % 3) * 0.05 + 's'; wolk.append(b)
      }
      arena.append(wolk); setTimeout(() => wolk.remove(), 1000)
      await wacht(380)
      const vl = G.ITEMS[V.vleesVan(s.id)]
      imgW.classList.remove('poef', 'wild')
      if (vl?.plaatje) { imgW.src = vl.plaatje; imgW.alt = itemNaam(V.vleesVan(s.id)); imgW.classList.add('vlees') }
      else imgW.classList.add('weg')
    }
    const toonMenu = keuzes => { aanv.hidden = onder.hidden = keuzes; lijst.hidden = !keuzes }

    // De lijst om te wisselen. verplicht = jouw geomon is uitgeput (dan kun je ook opgeven).
    function kiesLijst(verplicht) {
      const rijen = kandidaten().map(g => {
        const v = deel.get(g.id), pct = v ? V.levenProcent(v) : Math.round(g.leven)
        const b = knopEl('gmg-kandidaat', '', 'kandidaat'); b.dataset.id = g.id
        const pl = el('img'); pl.src = G.soort(g.soort).plaatje; pl.alt = ''; pl.draggable = false
        const nm = el('b'); nm.textContent = (g.naam || soortNaam(G.soort(g.soort))) + ' · Lv ' + (g.level || 1)
        const hp = el('span'); hp.textContent = '❤️ ' + pct + '%'
        b.append(pl, nm, hp)
        b.onclick = () => { toonMenu(false); verplicht ? stuurIn(g) : speel({ soort: 'wissel', g }) }
        return b
      })
      const terug = verplicht
        ? knopEl('gmg-knop rustig', tt('Opgeven'), 'opgeven')
        : knopEl('gmg-knop rustig', tt('Terug'), 'terug')
      terug.onclick = () => { toonMenu(false); if (verplicht) einde(); else vraag() }
      lijst.replaceChildren(...rijen, terug)
      if (!verplicht) tekst.textContent = tt('Wie stuur je erin? Wisselen kost je beurt.')
      toonMenu(true)
    }
    async function wisselAnim(g, v) {
      klank('pop')
      anim(imgM, 'gmg-eruit'); await w(330)
      zetMijn(g); getoond.mijn = v.leven; zetBalken()
      imgM.classList.remove('gmg-eruit'); anim(imgM, 'gmg-erin')
      tekst.textContent = tt('Ga ervoor, {naam}!', { naam: naamM })
      await w(600)
    }
    async function stuurIn(g) {
      zetKnoppen(false)
      const v = vechterVan(g)
      gv = V.stuurIn(gv, v)
      await wisselAnim(g, gv.mijn)
      zetLading()
      vraag(); zetKnoppen(true)
    }

    const w = ms => wacht(rustig() ? Math.round(ms * 1.8) : ms)
    const leegSchild = () => bm.sb.zet(0, 1, '\u{1F6E1}\uFE0F')
    zetMijn(ik); zetBalken(); zetLading(); zetOver(); zetDoel(); vraag(); zetKnoppen(true)
    // 10 dec 2026 (Marcel): wisselen door te vegen over je geomon. Dat kost je beurt (net als 🔄 Wissel).
    wisselB.title = tt('Wissel: of veeg over je geomon')
    veegInGevecht(arena, d => {
      if (bezig || gv.klaar || wisselB.disabled) return
      const k = kandidaten()
      if (!k.length) return
      const volgorde = G.teamVan(st), plek = volgorde.indexOf(ik.id)
      const sorteer = g => (volgorde.indexOf(g.id) - plek + volgorde.length) % volgorde.length
      k.sort((a, b) => sorteer(a) - sorteer(b))
      speel({ soort: 'wissel', g: d > 0 ? k[0] : k[k.length - 1] })
    })
    if (kist) laag.dataset.over = gv.wild.over

    async function speel(keuze) {
      if (gv.klaar) return
      zetKnoppen(false)
      let wisselNaar = null
      if (keuze.soort === 'wissel') {
        wisselNaar = keuze.g
        deel.set(ik.id, gv.mijn)
        keuze = { soort: 'wissel', vechter: vechterVan(wisselNaar) }
      }
      const r = V.speelBeurt(gv, keuze)
      for (const g of r.gebeurd) {
        if (g.wie === 'kist') { await kistGebeurt(g); continue }      // de kist naast de wilde: aftellen, open, weg
        const opKist = g.doel === 'kist'
        const doel = opKist ? 'kist' : g.wie === 'mijn' ? 'wild' : 'mijn'
        const ikImg = g.wie === 'mijn' ? imgM : imgW, doelImg = opKist ? imgK : g.wie === 'mijn' ? imgW : imgM
        const wieNaam = g.wie === 'mijn' ? naamM : naamW, doelNaam = opKist ? naamK : g.wie === 'mijn' ? naamW : naamM
        if (g.wissel) { await wisselAnim(wisselNaar, keuze.vechter); continue }
        if (g.kistActie) {                               // Slaan, Gooien, Schudden of Trekken tegen de kist
          const dk = g.doel === 'kist' ? 'kist' : 'wild', kImg = dk === 'kist' ? imgK : imgW
          tekst.textContent = tt(KIST_ZIN[g.kistActie], { naam: naamM })
          anim(imgM, 'val-mijn'); klank('tik')
          await w(400)
          getoond[dk] -= g.schade; anim(kImg, 'kist-' + g.kistActie); zweefGetal(dk, '-' + g.schade, g.kistActie === 'gooien' ? 'geel' : ''); zetBalken(); trilNu(g.kistActie === 'gooien' ? 60 : 30)
          epic(g.kistActie === 'gooien' ? 'dubbel' : 'zwaard', 0.8)
          const k = kistObj(), grens = V.openGrens(k)
          if (getoond[dk] > 0 && getoond[dk] <= grens) tekst.textContent += '\n\u{1F513} ' + tt('In het gele stuk: de kist kan open!')
          await w(600)
          continue
        }
        if (g.openen) {
          if (!g.gelukt) { tekst.textContent = tt('De kist zit nog te vast. Maak de balk eerst bijna leeg.'); klank('nee'); await w(650) }
          else { tekst.textContent = tt('{naam} maakt de kist open...', { naam: naamM }); klank('pop'); await w(350) }
          continue
        }
        if (g.vlucht) { tekst.textContent = kist ? tt('Je laat de kist liggen.') : oefen ? tt('Jullie stoppen met oefenen.') : tt('Je vlucht weg.'); await w(500); continue }
        if (g.kist) {
          gv = { ...gv, wild: { ...gv.wild, over: g.over } }; zetOver(); laag.dataset.over = g.over
          if (g.over > 0) {
            imgW.classList.remove('zak'); void imgW.offsetWidth; imgW.classList.add('zak'); klank('tik')
            tekst.textContent += '\n' + (g.over === 1 ? tt('De kist zakt weg... nog 1 beurt!') : tt('De kist zakt een stukje weg... nog {n} beurten.', { n: g.over }))
            await w(550)
          }
          continue
        }
        if (g.verdedig && g.wie === 'wild') {             // de wilde verdedigt: hij staat in zijn verdedigingshouding
          tekst.textContent = tt('{naam} verdedigt en laadt op!', { naam: naamW })
          imgW.classList.add('verdedigt'); zetHoudingW('verdedig'); zweefGetal('wild', '\u{1F6E1}\uFE0F', 'blauw'); epic('schild')
          await w(650)
          continue
        }
        if (g.verdedig) {
          tekst.textContent = tt('{naam} verdedigt en laadt op!', { naam: naamM })
          imgM.classList.add('verdedigt'); zweefGetal('mijn', '\u{1F6E1}\uFE0F', 'blauw'); epic('schild')
          bm.sb.zet(1, 2, '\u{1F6E1}\uFE0F ' + tt('de helft'))
          gv = { ...gv, mijn: { ...gv.mijn, lading: g.lading } }; zetLading()
          await w(650)
          continue
        }
        if (g.vang) {
          tekst.textContent = tt('Vangen...'); await vangDoos(arena, imgW, g.gelukt)
          if (!g.gelukt) { tekst.textContent = tt('Te sterk! {naam} gooide de doos weg.', { naam: naamW }); await w(650) }
          continue
        }
        tekst.textContent = g.opgeladen
          ? tt('{naam} gebruikt {aanval}, opgeladen!', { naam: wieNaam, aanval: aanvalNaam(g.aanval) }) + ' ' + '⚡'.repeat(g.opgeladen)
          : tt('{naam} gebruikt {aanval}!', { naam: wieNaam, aanval: aanvalNaam(g.aanval) })
        anim(ikImg, 'val-' + g.wie); if (g.wie === 'wild' && V.AANVALLEN[g.aanval]?.kracht) epic('vijandSlaat', 0.7); else klank(g.opgeladen ? 'speciaal' : 'tik')
        if (g.opgeladen && g.wie === 'mijn') { gv = { ...gv, mijn: { ...gv.mijn, lading: 0 } }; zetLading() }
        await w(450)
        if (g.aanval === 'zweven' && g.raak && g.effectief !== 'immuun' && doelImg) { anim(doelImg, 'opgetild'); await w(700) }   // Yogi tilt hem op (6 dec 2026)
        if (!g.raak) { zweefGetal(doel, tt('Mis!')); tekst.textContent = tt('{naam} mist!', { naam: wieNaam }); klank('nee') }
        else if (g.effectief === 'immuun') {
          zweefGetal(doel, '\u{1F6AB}'); epic('immuun')
          tekst.textContent = tt('{naam} is immuun voor {type}! Het doet niets.', { naam: doelNaam, type: typeNaam(V.TYPES[V.AANVALLEN[g.aanval]?.type]) })
        }
        else if (g.schade) {
          getoond[doel] -= g.schade; anim(doelImg, 'geraakt'); zweefGetal(doel, '-' + g.schade, g.opgeladen ? 'geel' : ''); zetBalken(); trilNu(g.opgeladen ? 60 : 30)
          const regels = []
          if (g.effectief === 'super') regels.push(tt('Super effectief!'))
          else if (g.effectief === 'zwak') regels.push(tt('Niet zo effectief...'))
          if (g.geblokt) {
            zweefGetal(doel, '\u{1F6E1}\uFE0F', 'blauw'); epic('afweren')
            if (doel === 'mijn') bm.sb.zet(g.opgevangen, g.opgevangen + g.schade, '\u{1F6E1}\uFE0F ' + tt('{n} opgevangen', { n: g.opgevangen }))
            regels.push(tt('Het schild van {naam} vangt {n} op, nog {schade} schade.', { naam: doelNaam, n: g.opgevangen, schade: g.schade }))
          } else epic(g.opgeladen ? 'dubbel' : 'zwaard', g.effectief === 'super' ? 1.4 : 1)
          if (regels.length) tekst.textContent += '\n' + regels.join(' ')
        }
        else if (g.genezen) { getoond[g.wie] += g.genezen; zweefGetal(g.wie, '+' + g.genezen, 'groen'); zetBalken(); epic('genezen'); tekst.textContent += '\n' + tt('{naam} krijgt {n} leven terug.', { naam: wieNaam, n: g.genezen }) }
        else if (g.effect === 'aanval-omlaag') { zweefGetal(doel, '⬇'); tekst.textContent = tt('De aanval van {naam} gaat omlaag!', { naam: doelNaam }); klank('straf') }
        else if (g.effect === 'verdediging-omlaag') { zweefGetal(doel, '⬇'); tekst.textContent = tt('De verdediging van {naam} gaat omlaag!', { naam: doelNaam }); klank('straf') }
        else if (g.effect === 'niets') tekst.textContent = kist ? tt('Dat doet niets bij een kist.') : tt('Dat werkt niet meer.')
        else if (g.effect === 'op') tekst.textContent = tt('{naam} kan niet meer genezen.', { naam: wieNaam })
        await w(650)
      }
      const wasWild = V.wildActief(gv)
      gv = r.gv
      if (r.gebeurd.some(g => g.verdedig)) await w(350)   // even laten zien wat het schild opving
      imgM.classList.remove('verdedigt'); leegSchild()
      imgW.classList.remove('verdedigt'); zetHoudingW(null)
      getoond.wild = gv.wild.leven; getoond.mijn = gv.mijn.leven; getoond.kist = gv.kist?.leven || 0; zetBalken(); zetLading()
      if (naast && wasWild && !V.wildActief(gv)) {        // de wilde is verslagen of gevangen, maar de kist ligt er nog
        if (gv.wildKlaar === 'gevangen') { epic('win'); await w(500) }   // de doos staat dicht op de plek van de wilde
        else { await poef(); epic('verslagen') }
        tekst.textContent = (gv.wildKlaar === 'gevangen' ? tt('Gevangen! {naam} woont nu in je verblijf.', { naam: naamW }) : tt('{naam} is verslagen! Poef!', { naam: naamW }))
          + '\n' + tt('De {naam} ligt er nog. Sla hem open!', { naam: naamK })
        await w(1100)
      }
      zetDoel()
      if (gv.klaar === 'verloren') {
        deel.set(ik.id, gv.mijn); uitgeput.add(ik.id)
        if (kandidaten().length) {
          imgM.classList.add('op'); klank('straf')
          tekst.textContent = tt('{naam} is uitgeput! Wie stuur je erin?', { naam: naamM })
          await w(500)
          kiesLijst(true)
          return
        }
      }
      if (!gv.klaar) { vraag(); zetKnoppen(true); return }
      await einde()
    }

    // Wat de kist naast de wilde doet: { over } aftellen, { open } openbreken (buit meteen in je tas), { weg } weggezakt
    async function kistGebeurt(g) {
      if (g.kapot) {
        getoond.kist = 0; zetKistBalk(); kistOver.hidden = true
        imgK.classList.add('kapot'); kistVak.dataset.kapot = '1'; laag.dataset.kistKapot = '1'; epic('verlies'); trilNu([80, 40, 80])
        tekst.textContent = tt('Te hard! De {naam} is kapot. Je krijgt niks.', { naam: naamK })
        await w(1200)
        return
      }
      if (g.open) {
        getoond.kist = 0; zetKistBalk(); kistOver.hidden = true
        anim(imgK, 'open'); epic('win'); trilNu([30, 30, 80])
        await w(450)
        imgK.src = K.plaatje(naast, true); kistVak.dataset.open = '1'
        kistBuit = K.buit(naast, gv.kist.level)
        const p = K.pakBuit(st, kistBuit); st = p.st; kistBuit.gekregen = p.gekregen; kistBuit.vol = p.vol; bewaar()
        laag.dataset.kistOpen = '1'
        const stukjes = ['\u{1FA99} +' + kistBuit.munten, ...Object.entries(p.gekregen).map(([id, n]) => G.ITEMS[id].icoon + (n > 1 ? '\u00D7' + n : ''))]
        stukjes.forEach((t, i) => setTimeout(() => zweefGetal('kist', t, 'geel'), i * 220))
        tekst.textContent = tt('De {naam} is open! Dit zat erin:', { naam: naamK }) + ' ' + stukjes.join(' ')
        if (p.gekregen.ei) tekst.textContent += '\n' + tt('Een geomon-ei! Broed het uit in je tas.')
        await w(1300)
      } else if (g.weg) {
        imgK.classList.add('weg'); kistOver.hidden = true; klank('straf')
        tekst.textContent += '\n' + tt('De kist is weggezakt in de grond. Volgende keer sneller!')
        await w(900)
      } else {
        zetKistBalk()
        const zak = Math.round((K.KIST_BEURTEN - g.over) / K.KIST_BEURTEN * 30) + '%'
        imgK.style.setProperty('--zak0', imgK.style.getPropertyValue('--zak') || '0%'); imgK.style.setProperty('--zak', zak)
        imgK.classList.remove('zak'); void imgK.offsetWidth; imgK.classList.add('zak')
        laag.dataset.over = g.over
        if (g.over > 0 && g.over <= 2) { tekst.textContent += '\n' + (g.over === 1 ? tt('De kist zakt weg... nog 1 beurt!') : tt('De kist zakt een stukje weg... nog {n} beurten.', { n: g.over })); await w(450) }
        else await w(200)
      }
    }

    async function einde() {
      const klaar = gv.klaar || 'verloren'
      muziek(false)
      toonMenu(false)
      deel.set(ik.id, gv.mijn)
      const xp = V.ervaring({ ...gv, klaar }) + (klaar === 'verloren' ? 0 : V.kistErvaring(gv))   // + een geopende kist ernaast
      if (kist) { await kistEinde(klaar, xp); return }
      if (oefen) { oefenEinde(klaar); return }
      // 12 dec 2026 (Marcel): geen digitaliseren meer na het vangen: de doos staat al dicht op de wilde
      const omhoog = [], evoluties = []
      for (const [id, v] of deel) {
        const op = uitgeput.has(id) || (id === ik.id && klaar === 'verloren')
        const res = G.naGevecht(st, id, { leven: V.levenProcent(v), xp: op ? V.ervaring({ klaar: 'verloren' }) : id === ik.id ? xp : 0, verloren: op }, nu())
        st = res.st
        if (res.omhoog) { const g = st.geomon.find(x => x.id === id); omhoog.push('⬆️ ' + tt('{naam} is nu level {n}!', { naam: g.naam || soortNaam(G.soort(res.evolutie?.van || g.soort)), n: g.level })) }
        if (res.evolutie) evoluties.push({ id, ...res.evolutie })      // 9 dec 2026: na Klaar de evolutie
      }
      if (klaar === 'gevangen') { st = G.vang(st, s.id, nu(), Math.random, { level: gv.wild.level, leven: V.levenProcent(gv.wild) }); st = G.tel(st, 'gevangen'); bewaarScore('gevangen', true) }
      if (klaar === 'gewonnen') { st = G.tel(st, 'verslagen'); bewaarScore('verslagen', true) }
      if (klaar === 'verloren') bewaarScore('verslagen', false)
      if ((klaar === 'gewonnen' || klaar === 'gevangen') && G.isEiGeomon(st.geomon.find(x => x.id === ik.id))) {   // 15 dec 2026: het ei won
        const r = G.eiWint(st, ik.id); st = r.st
        evoluties.push(...r.uitgekomen.map(u => ({ ...u, uitkomen: true })))
      }
      const munten = klaar === 'gewonnen' ? G.MUNTEN.winnen(gv.wild.level) : klaar === 'gevangen' ? G.MUNTEN.vangen : 0
      st = G.verdien(st, munten)
      let vlees = null                                   // verslagen: een stuk vlees, per type (4 dec 2026)
      if (klaar === 'gewonnen') { const v = G.stopInTas(st, V.vleesVan(s.id)); st = v.st; vlees = { id: V.vleesVan(s.id), erbij: v.erbij } }
      bewaar()
      laag.dataset.uitslag = klaar
      const regels = []
      if (klaar === 'gewonnen') { regels.push(tt('{naam} is verslagen! Poef!', { naam: naamW })); if (!imgW.classList.contains('vlees')) poef(); epic('verslagen') }
      else if (klaar === 'verloren') { regels.push(tt('{naam} is uitgeput. Laat hem uitrusten in zijn verblijf.', { naam: naamM })); imgM.classList.add('op'); epic('verlies') }
      else if (klaar === 'gevangen') { regels.push(tt('Gevangen! {naam} woont nu in je verblijf.', { naam: naamW })); epic('win') }
      if (klaar === 'gewonnen' || klaar === 'gevangen') regels.push('\u{1F3C6} ' + tellerTekst())
      else regels.push(tt('Je bent gevlucht.'))
      if (xp) regels.push(tt('+{n} ervaring', { n: xp }) + (munten ? '  ·  ' + tt('+{n} munten', { n: munten }) : ''))
      if (omhoog.length) { regels.push(...omhoog); setTimeout(() => klank('speciaal'), 600) }
      tekst.textContent = regels.join('\n')
      if (vlees) {                                       // het stuk vlees, met Marcels plaatje
        const v = el('div', 'gmv-vlees'); v.dataset.vlees = vlees.id
        const im = itemIcoon(vlees.id, 'gmv-plaatje')
        const t = el('span'); t.textContent = G.ITEMS[vlees.id]?.meervoud   // kruiden (van Yogi): zonder 'een' (6 dec 2026)
          ? (vlees.erbij ? tt('Je krijgt {naam}!', { naam: itemNaam(vlees.id).toLowerCase() }) : tt('Je tas zat vol: de {naam} bleven liggen.', { naam: itemNaam(vlees.id).toLowerCase() }))
          : vlees.erbij ? tt('Je krijgt een {naam}!', { naam: itemNaam(vlees.id) }) : tt('Je tas zat vol: de {naam} bleef liggen.', { naam: itemNaam(vlees.id) })
        v.append(im, t); tekst.after(v)
      }
      if (kistBuit) {                                    // de kist naast de wilde was open: wat zat erin
        const buitEl = el('div', 'gmk-buit')
        const stuk = (t, z) => { const x = el('span', z ? 'zeldzaam' : ''); x.textContent = t; x.style.animationDelay = (buitEl.children.length * 0.12) + 's'; buitEl.append(x) }
        stuk('\u{1F9F0} \u{1FA99} +' + kistBuit.munten)
        for (const [id, n] of Object.entries(kistBuit.gekregen || {})) stuk(G.ITEMS[id].icoon + ' ' + itemNaam(id) + (n > 1 ? ' ×' + n : ''), G.ITEMS[id].zeldzaam || G.isEi(id))
        tekst.after(buitEl)
      }
      if (evoluties.length) tekst.textContent += '\n✨ ' + tt('Er gebeurt iets...')      // 9 dec 2026: na Klaar de evolutie
      const klaarB = knopEl('gmg-knop', '✔ ' + tt('Klaar'), 'klaar'); klaarB.onclick = () => { sluit(); speelEvoluties(evoluties) }
      aanv.replaceWith(klaarB); onder.remove(); lijst.remove()
    }

    // v59: het einde van een oefengevecht: geen ervaring, geen munten, geen schade; wel blijer, hongeriger en viezer
    function oefenEinde(klaar) {
      st = G.naOefenen(st, [ik.id, oefen.id], nu()); bewaar()
      laag.dataset.uitslag = 'oefen-' + klaar
      const regels = []
      if (klaar === 'gewonnen') { regels.push(tt('{a} wint het oefengevecht van {b}!', { a: naamM, b: naamW })); imgW.classList.add('op'); epic('win') }
      else if (klaar === 'verloren') { regels.push(tt('{a} wint het oefengevecht van {b}!', { a: naamW, b: naamM })); imgM.classList.add('op'); epic('win') }
      else regels.push(tt('Jullie stoppen met oefenen.'))
      regels.push(tt('Geen ervaring: het was maar oefenen.'))
      regels.push('\u{1F60A} ' + tt('Blijer') + '  ·  \u{1F356} ' + tt('Hongeriger') + '  ·  \u{1F6C1} ' + tt('Viezer'))
      tekst.textContent = regels.join('\n')
      const klaarB = knopEl('gmg-knop', '✔ ' + tt('Klaar'), 'klaar'); klaarB.onclick = sluit
      aanv.replaceWith(klaarB); onder.remove(); lijst.remove()
    }

    // Het einde tegen een kist: open (buit), weggezakt of laten liggen
    async function kistEinde(klaar, xp) {
      const omhoog = [], evoluties = []
      for (const [id, v] of deel) {
        const res = G.naGevecht(st, id, { leven: V.levenProcent(v), xp: id === ik.id ? xp : 0 }, nu())
        st = res.st
        if (res.omhoog) { const g = st.geomon.find(x => x.id === id); omhoog.push('⬆️ ' + tt('{naam} is nu level {n}!', { naam: g.naam || soortNaam(G.soort(res.evolutie?.van || g.soort)), n: g.level })) }
        if (res.evolutie) evoluties.push({ id, ...res.evolutie })      // 9 dec 2026: na Klaar de evolutie
      }
      const regels = []
      const buitEl = el('div', 'gmk-buit')
      if (klaar === 'gewonnen') {
        imgW.classList.remove('zak'); imgW.classList.add('open'); epic('win'); trilNu([30, 30, 80])
        tekst.textContent = tt('De kist gaat open!')
        const openPlaatje = new Image(); openPlaatje.src = K.plaatje(kist, true, true)   // Marcels open kist van voren
        await w(450)
        imgW.src = openPlaatje.src; laag.dataset.open = '1'
        await w(450)
        const b = K.buit(kist, gv.wild.level)
        const r = K.pakBuit(st, b)
        st = r.st
        regels.push(tt('De {naam} is open! Dit zat erin:', { naam: naamW }))
        const stuk = (t, zeldzaam) => { const x = el('span', zeldzaam ? 'zeldzaam' : ''); x.textContent = t; x.style.animationDelay = (buitEl.children.length * 0.12) + 's'; buitEl.append(x) }
        stuk('\u{1FA99} +' + b.munten)
        for (const [id, n] of Object.entries(r.gekregen)) stuk(G.ITEMS[id].icoon + ' ' + itemNaam(id) + (n > 1 ? ' ×' + n : ''), G.ITEMS[id].zeldzaam || G.isEi(id))
        if (r.gekregen.ei) regels.push(tt('Een geomon-ei! Broed het uit in je tas.'))
        if (r.vol) regels.push(tt('Je tas zat vol: een deel bleef liggen.'))
      } else if (klaar === 'kapot') {                    // helemaal leeg: kapot, niks
        imgW.classList.remove('zak'); imgW.classList.add('kapot'); epic('verlies'); trilNu([80, 40, 80])
        regels.push(tt('Te hard! De {naam} is kapot. Je krijgt niks.', { naam: naamW }))
      } else if (klaar === 'weg') {
        imgW.classList.remove('zak'); imgW.classList.add('weg'); klank('straf')
        regels.push(tt('De kist is weggezakt in de grond. Volgende keer sneller!'))
      } else regels.push(tt('Je laat de kist liggen.'))
      if (xp) regels.push(tt('+{n} ervaring', { n: xp }))
      if (omhoog.length) { regels.push(...omhoog); setTimeout(() => klank('speciaal'), 600) }
      bewaar()
      laag.dataset.uitslag = klaar === 'gewonnen' ? 'open' : klaar
      tekst.textContent = regels.join('\n')
      if (evoluties.length) tekst.textContent += '\n✨ ' + tt('Er gebeurt iets...')
      const klaarB = knopEl('gmg-knop', '✔ ' + tt(klaar === 'gewonnen' ? 'Mooi!' : 'Klaar'), 'klaar'); klaarB.onclick = () => { sluit(); speelEvoluties(evoluties) }
      if (buitEl.children.length) tekst.after(buitEl)
      aanv.replaceWith(klaarB); onder.remove(); lijst.remove()
    }
  }

  // ---- 👥 Samen lopen met een vriend (10 dec 2026, Marcel; geomonsamen.js) ----
  // Staat 👥 aan (en je radar), dan merkt Stekky het als een vriend die ook Geomon speelt bij je is (± 25 m), zonder dat
  // je plek ergens heen gaat. Dan zien jullie dezelfde signalen (die van de "baas", het kleinste id) en vechten jullie
  // samen: ieder met zijn eigen geomon, tegen twee wilde of een wilde met een kist.
  let samen = null, samenLaden = null, gastSignalen = null, laatsteSig = ''
  const SAMEN_WACHT = 40000, UITNODIGING_WACHT = 25000
  const vriendNaam = id => { try { return JSON.parse(localStorage.getItem('vriend_cache_' + id) || 'null')?.naam || tt('je vriend') } catch (e) { return tt('je vriend') } }
  const samenVerbinding = async () => {
    if (globalThis.__geomonSamenVerbinding) return globalThis.__geomonSamenVerbinding        // voor de browsertests
    const P = await import('./paren.js?v=2'); await P.startParen(uid)
    return { stuurNaar: P.stuurNaar, opBericht: P.opBericht, onlineVrienden: P.onlineVrienden }
  }
  const geldigSignaal = x => x && Number.isFinite(x.lat) && Number.isFinite(x.lon) && ['geomon', 'kist', 'nest', 'kruiden', 'koffer'].includes(x.soort)
  function zorgSamen() {
    if (!(st.radar && st.samen && uid && doos.isConnected)) { if (samen) { samen.stop(); samen = null } gastSignalen = null; return }
    if (samen || samenLaden) return
    samenLaden = Promise.all([import('./geomonsamen.js?v=1'), samenVerbinding()]).then(([M, verbinding]) => {
      samenLaden = null
      if (!(st.radar && st.samen) || samen) return
      samen = M.maakSamen({ ikId: uid, verbinding, opWijziging: () => { laatsteSig = ''; if (!samen?.metgezel()) gastSignalen = null; else deelSignalen(); teken() } })
      samen.op('geomon-sig', (d, van) => {             // de gast: de signalen van de baas
        if (!samen || van !== samen.metgezel() || samen.ikBaas(van) || !Array.isArray(d?.lijst)) return
        gastSignalen = d.lijst.filter(geldigSignaal).slice(0, 6)
        signalen = { lijst: gastSignalen.slice(), teller: signalen.teller }
        werkInfoBij(); werkRadarBij()
      })
      samen.op('geomon-raak', (d, van) => {            // de baas: de gast is bij een signaal
        if (!samen || !samen.ikBaas(van)) return
        const x = signalen.lijst.find(s => s.id === d?.id)
        if (!x) return
        signalen = { ...signalen, lijst: signalen.lijst.filter(s => s !== x) }
        deelSignalen(true); werkInfoBij(); werkRadarBij()
        if (x.soort === 'geomon') samenOntmoeting(x)
      })
      samen.op('geomon-uitnodiging', (d, van) => gastUitnodiging(d, van))
      if (laatstePos) samen.positie(laatstePos)
    }).catch(() => { samenLaden = null })
  }
  function deelSignalen(altijd = false) {
    const v = samen?.metgezel()
    if (!v || !samen.ikBaas(v)) return
    const t = JSON.stringify(signalen.lijst.map(s => [s.id, s.lat, s.lon]))
    if (!altijd && t === laatsteSig) return
    laatsteSig = t
    samen.stuur(v, 'geomon-sig', { lijst: signalen.lijst.map(s => ({ id: s.id, soort: s.soort, zwak: s.zwak, gebied: s.gebied, lat: s.lat, lon: s.lon, sinds: s.sinds })) })
  }
  const monVoorVriend = g => ({ soort: g.soort, level: g.level || 1, leven: Math.round(g.leven), naam: g.naam || '' })
  const tegenVoorBericht = tegen => tegen.map(t => (t.kist ? { kist: t.kist, level: t.level } : { soort: t.s.id, level: t.level }))
  const tegenUitBericht = l => (Array.isArray(l) && l.length === 2 ? l.map(t => (t?.kist && K.KISTEN[t.kist] ? { kist: t.kist, level: Math.max(1, Math.min(50, t.level | 0)) }
    : G.soort(t?.soort) ? { s: G.soort(t.soort), level: Math.max(1, Math.min(50, t.level | 0)) } : null)) : null)
  const veldMetTegen = (tegen, waar) => {
    const veld = el('div', 'gmo-veld twee'); veld.dataset.gebied = GEBIED_ICOON[waar] ? waar : 'onbekend'
    kleedAan(veld, veldGebied(waar), { pos: laatstePos })
    for (const t of tegen) {
      const m = el('img', 'gmo-mon ' + (t.kist ? 'kist' : 'wild')); m.draggable = false
      m.src = t.kist ? K.plaatje(t.kist, false, true) : t.s.wild || G.plaatjeVan(t.s, 'voor'); m.alt = t.kist ? kistNaam(t.kist) : soortNaam(t.s)
      veld.append(m)
    }
    return veld
  }
  // De baas: een wilde geomon samen bevechten. Hij nodigt zijn vriend uit; zegt die ja, dan begint het gevecht.
  function samenOntmoeting(x) {
    const v = samen?.metgezel(), ik = G.actieve(st)
    if (!v || !ik || ik.leven < V.MIN_LEVEN_OM_TE_VECHTEN || (open && open.isConnected)) { ontmoeting(x.gebied, { geenKist: true, extraLevel: x.zwak ? 3 : 0 }); return }
    const waar = x.gebied, wl = Math.min(50, V.wildLevel(ik.level || 1) + (x.zwak ? 3 : 0))
    const kies = () => { const k = G.kiesOntmoeting(waar); return G.soort(G.vormOpLevel(k.id, wl)) || k }
    const tegen = Math.random() < 0.25 ? [{ kist: K.kiesKist(waar), level: wl }, { s: kies(), level: wl }] : [{ s: kies(), level: wl }, { s: kies(), level: wl }]
    const id = 'gs' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), naam = vriendNaam(v)
    trilNu([90, 50, 90]); muziek(true)
    for (const [i, t] of tegen.entries()) if (t.s) setTimeout(() => dierGeluid(t.s.id, { wild: true }), i * 700)
    const laag = el('div', 'gmo'); laag.dataset.geluidAfspelen = '1'; laag.dataset.samenUitnodiging = 'baas'
    const kaartEl = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = '\u{1F465} ' + tt('Samen vechten met {naam}!', { naam })
    const tekst = el('div', 'gmo-tekst'); tekst.textContent = tt('Wachten tot {naam} meedoet...', { naam })
    const knoppen = el('div', 'gmo-knoppen een')
    const alleen = knopEl('gmo-knop rustig', '⚔️ ' + tt('Alleen vechten'), 'alleen')
    knoppen.append(alleen)
    kaartEl.append(titel, veldMetTegen(tegen, waar), tekst, knoppen)
    laag.append(kaartEl); document.body.append(laag); open = laag
    const weg = []
    const sluit = () => { weg.forEach(a => a?.()); laag.remove(); open = null; muziek(false); teken() }
    const zelf = () => { weg.forEach(a => a?.()); clearTimeout(timer); samen?.stuur(v, 'geomon-afgezegd', { id }); laag.remove(); open = null; ontmoeting(waar, { geenKist: true, extraLevel: x.zwak ? 3 : 0 }) }
    alleen.onclick = zelf
    const timer = setTimeout(() => { if (laag.isConnected && laag.dataset.samenUitnodiging) zelf() }, UITNODIGING_WACHT)
    samen.stuur(v, 'geomon-uitnodiging', { id, tegen: tegenVoorBericht(tegen), waar, mon: monVoorVriend(ik) })
    weg.push(samen.op('geomon-nietmee', d => { if (d?.id === id) zelf() }))
    weg.push(samen.op('geomon-doemee', (d, van) => {
      if (d?.id !== id || van !== v || !G.soort(d.mon?.soort)) return
      clearTimeout(timer); delete laag.dataset.samenUitnodiging; weg.forEach(a => a?.())
      overgang(() => dubbelGevecht({ tegen, waar, kaartEl, laag, sluit,
        samen: { rol: 'baas', vriend: v, naam, id, vriendMon: { ...d.mon, level: Math.max(1, Math.min(50, d.mon.level | 0)), leven: Math.max(1, Math.min(100, d.mon.leven | 0)) },
          stuur: (soort, data) => samen?.stuur(v, soort, data), op: (soort, fn) => samen?.op(soort, fn) } }), true)
    }))
  }
  // De gast: je vriend wil samen vechten
  function gastUitnodiging(d, van) {
    if (!samen || van !== samen.metgezel()) return
    const tegen = tegenUitBericht(d?.tegen), ik = G.actieve(st)
    if (!tegen || tegen.includes(null) || !G.soort(d.mon?.soort)) return
    if ((open && open.isConnected) || !ik || ik.leven < V.MIN_LEVEN_OM_TE_VECHTEN) { samen.stuur(van, 'geomon-nietmee', { id: d.id }); return }
    const naam = vriendNaam(van), waar = GEBIED_ICOON[d.waar] ? d.waar : 'onbekend'
    trilNu([90, 50, 90]); klank('speciaal')
    for (const [i, t] of tegen.entries()) if (t.s) setTimeout(() => dierGeluid(t.s.id, { wild: true }), i * 700)
    const laag = el('div', 'gmo'); laag.dataset.geluidAfspelen = '1'; laag.dataset.samenUitnodiging = 'gast'
    const kaartEl = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = '\u{1F465} ' + tt('{naam} wil samen vechten!', { naam })
    const tekst = el('div', 'gmo-tekst'); tekst.textContent = tt('Jij vecht met {mon}, {naam} met zijn eigen geomon.', { mon: ik.naam || soortNaam(G.soort(ik.soort)), naam })
    const knoppen = el('div', 'gmo-knoppen')
    const ja = knopEl('gmo-knop', '⚔️ ' + tt('Doe mee'), 'doemee'), nee = knopEl('gmo-knop rustig', tt('Nee'), 'nee')
    knoppen.append(ja, nee)
    kaartEl.append(titel, veldMetTegen(tegen, waar), tekst, knoppen)
    laag.append(kaartEl); document.body.append(laag); open = laag
    const weg = []
    const sluit = () => { weg.forEach(a => a?.()); laag.remove(); open = null; muziek(false); teken() }
    nee.onclick = () => { samen?.stuur(van, 'geomon-nietmee', { id: d.id }); sluit() }
    weg.push(samen.op('geomon-afgezegd', x => { if (x?.id === d.id && laag.dataset.samenUitnodiging) { tekst.textContent = tt('{naam} vecht toch alleen.', { naam }); setTimeout(sluit, 1200) } }))
    ja.onclick = () => {
      ja.disabled = nee.disabled = true; muziek(true)
      tekst.textContent = tt('Wachten op {naam}...', { naam })
      samen?.stuur(van, 'geomon-doemee', { id: d.id, mon: monVoorVriend(G.actieve(st)) })
    }
    weg.push(samen.op('geomon-start', (x, v2) => {
      if (x?.id !== d.id || v2 !== van || !x.gv?.mijn || !x.gv?.tegen) return
      delete laag.dataset.samenUitnodiging; weg.forEach(a => a?.())
      overgang(() => dubbelGevecht({ tegen, waar, kaartEl, laag, sluit,
        samen: { rol: 'gast', vriend: van, naam, id: d.id, gv: x.gv, vriendMon: d.mon, stuur: (soort, data) => samen?.stuur(van, soort, data), op: (soort, fn) => samen?.op(soort, fn) } }), true)
    }))
  }

  // ---- 2 tegen 2 (10 dec 2026, Marcel; geomondubbel.js) ----
  // Jouw twee geomon vooraan (groot, van achteren), de twee tegenstanders achteraan (een wilde en nog een wilde, of een
  // kist). Elke beurt kies je voor elk van je twee wat hij doet; tik op een tegenstander om te kiezen tegen wie.
  // Vangen en vluchten kosten de hele beurt. Is een van jouw twee uitgeput, dan stuur je een ander uit je team erin.
  // samen (10 dec 2026): samen met een vriend. samen = { rol: 'baas'|'gast', vriend, naam, vriendMon, gv (gast), id }
  // Plek 0 = de baas, plek 1 = de gast. Ieder kiest alleen voor zijn eigen geomon; de baas rekent uit (speelDubbel met
  // samen: true) en stuurt elke ronde wat er gebeurde ('geomon-ronde'); de gast stuurt zijn keuze ('geomon-keuze').
  function dubbelGevecht({ tegen, waar, kaartEl, laag, sluit, samen: sm = null }) {
    const zwakVan = g => ['honger', 'vies', 'verdrietig', 'moe'].includes(G.stemming(g))
    const fit = g => g.leven >= V.MIN_LEVEN_OM_TE_VECHTEN
    const eerste = G.actieve(st)
    const team = [eerste, ...G.teamGeomon(st).filter(g => g.id !== eerste.id && fit(g))].filter(Boolean)   // alleen je team van 6
    const mijnPlek = sm ? (sm.rol === 'baas' ? 0 : 1) : null
    let ids = sm ? (mijnPlek === 0 ? [eerste.id, 'vriend'] : ['vriend', eerste.id]) : team.slice(0, 2).map(g => g.id)   // wie vechten er nu (plek 0 en 1)
    const deel = new Map(), uitgeput = new Set()
    const vriendG = sm ? { id: 'vriend', buik: 100, blij: 100, schoon: 100, leven: 100, ...sm.vriendMon } : null
    const gMet = id => (id === 'vriend' ? vriendG : st.geomon.find(g => g.id === id))
    let gv = sm?.gv || D.nieuwDubbel(ids.map(id => { const g = gMet(id); return { soort: g.soort, level: g.level, leven: g.leven, zwak: zwakVan(g) } }),
      tegen.map(t => (t.kist ? K.kistVechter(t.kist, t.level) : { soort: t.s.id, level: t.level })))
    const naamT = i => (tegen[i].kist ? kistNaam(tegen[i].kist) : soortNaam(tegen[i].s))
    const naamM = i => { const g = gMet(ids[i]); return g ? (g.naam || soortNaam(G.soort(g.soort))) + (ids[i] === 'vriend' ? ' (' + sm.naam + ')' : '') : '' }
    laag.dataset.modus = 'gevecht'; laag.dataset.dubbel = '1'; if (sm) laag.dataset.samen = sm.rol
    const weg = []                                         // samen: luisteraars die weg moeten als het gevecht klaar is
    if (sm && mijnPlek === 0) sm.stuur('geomon-start', { id: sm.id, gv })
    const doos2 = el('div', 'gmg gmd')
    // de balken: de tegenstanders boven het veld, jouw twee eronder
    const balkVan = (wie, i) => {
      const b = el('div', 'gmg-balk gmd-balk ' + wie); b.dataset.wie = wie; b.dataset.i = i
      const kop = el('div', 'gmg-kop')
      const lb = maakLevensbalk({ vulKlasse: 'gmg-hpvul', tekstKlasse: 'gmg-getal' })
      const extra = el('div', 'gmg-lading')
      b.append(kop, lb.el, extra)
      return { b, kop, lb, extra }
    }
    const bt = [0, 1].map(i => balkVan('tegen', i)), bmn = [0, 1].map(i => balkVan('mijn', i))
    const rijT = el('div', 'gmd-rij'), rijM = el('div', 'gmd-rij'); rijT.append(...bt.map(x => x.b)); rijM.append(...bmn.map(x => x.b))
    tegen.forEach((t, i) => { if (t.kist) { const z = el('div', 'gmk-zone'); z.style.width = Math.round(V.OPEN_GRENS * 100) + '%'; bt[i].lb.el.classList.add('gmk-zonebalk'); bt[i].lb.el.append(z) } })
    const arena = el('div', 'gmo-veld gmg-arena gmv-diepte gmd-veld'); arena.dataset.gebied = GEBIED_ICOON[waar] ? waar : 'onbekend'
    kleedAan(arena, veldGebied(waar), { pos: laatstePos })
    // de tegenstanders: een knop met het plaatje (tik = kies tegen wie)
    const tImg = tegen.map((t, i) => {
      const k = el('button', 'gmd-tegen'); k.type = 'button'; k.dataset.i = i; k.dataset.doel = i
      const im = el('img', 'gmd-plaatje ' + (t.kist ? 'kist' : 'wild')); im.draggable = false; im.alt = naamT(i)
      im.src = t.kist ? K.plaatje(t.kist) : t.s.wild || G.plaatjeVan(t.s, 'voor')
      k.append(im); k.setAttribute('aria-label', tt('Val {naam} aan', { naam: naamT(i) }))
      k.onclick = () => kiesDoel(i)
      arena.append(k)
      return { k, im }
    })
    const mImg = [0, 1].map(i => { const b = el('div', 'gmd-mijn'); b.dataset.i = i; const im = el('img', 'gmd-plaatje'); im.draggable = false; b.append(im); arena.append(b); return { b, im } })
    const doelPijl = el('div', 'gmg-doelpijl gmd-pijl'); doelPijl.textContent = '\u{1F3AF}'; arena.append(doelPijl)
    const rustigB = knopEl('gmg-rustig', '\u{1F422}', 'rustig')
    const zetRustigKnop = () => { rustigB.setAttribute('aria-pressed', String(rustig())); rustigB.title = tt(rustig() ? 'Rustige zetten: aan' : 'Rustige zetten: uit') }
    rustigB.onclick = () => { zetRustig(!rustig()); zetRustigKnop() }
    zetRustigKnop(); arena.append(rustigB)
    const tekst = el('div', 'gmg-tekst')
    const aanv = el('div', 'gmg-aanvallen vier'), onder = el('div', 'gmg-onder'), lijst = el('div', 'gmg-kies'); lijst.hidden = true
    doos2.append(rijT, arena, rijM, tekst, aanv, onder, lijst)
    kaartEl.replaceChildren(doos2)
    muziek(true)

    const w = ms => wacht(rustig() ? Math.round(ms * 1.8) : ms)
    const getoond = { tegen: gv.tegen.map(v => v.leven), mijn: gv.mijn.map(v => v.leven) }
    let keuzes = [], aan = 0, doel = D.tegenActief(gv).find(i => !gv.tegen[i].kist) ?? 0, bezig = false

    const zetMijnPlaatje = i => {
      const g = gMet(ids[i]), m = mImg[i]
      if (!g) { m.b.hidden = true; return }
      const s = G.soort(g.soort); m.b.hidden = false
      m.im.src = G.plaatjeVan(s, 'achter'); m.im.alt = naamM(i); m.im.classList.toggle('zwak', zwakVan(g))
      m.b.dataset.id = g.id
    }
    const zetBalken = () => {
      gv.tegen.forEach((v, i) => {
        bt[i].kop.textContent = naamT(i) + ' · Lv ' + v.level + (v.kist ? '' : typeTekst(v.soort))
        bt[i].lb.zet(Math.max(0, getoond.tegen[i]), v.max)
        bt[i].extra.textContent = v.kist && D.actief(v) ? '⏳ ' + (v.over ?? 0) : (v.lading ? '⚡'.repeat(v.lading) : '')
        bt[i].b.classList.toggle('klaar', !D.actief(v))
        tImg[i].k.disabled = bezig || !D.actief(v)
        tImg[i].k.classList.toggle('klaar', !D.actief(v))
      })
      gv.mijn.forEach((v, i) => {
        bmn[i].kop.textContent = naamM(i) + ' · Lv ' + v.level + typeTekst(v.soort)
        bmn[i].lb.zet(Math.max(0, getoond.mijn[i]), v.max)
        bmn[i].extra.textContent = v.lading ? '⚡'.repeat(v.lading) : ''
        bmn[i].b.classList.toggle('klaar', !D.actief(v))
        bmn[i].b.classList.toggle('aan', !bezig && i === aan && D.actief(v))
        mImg[i].b.classList.toggle('op', !D.actief(v))
        mImg[i].b.classList.toggle('aan', !bezig && i === aan)
        mImg[i].im.classList.toggle('opgeladen', (v.lading || 0) > 0)
      })
    }
    const zetDoel = () => {
      const lijstT = D.tegenActief(gv)
      if (!lijstT.includes(doel)) doel = lijstT[0] ?? 0
      tImg.forEach((t, i) => t.k.classList.toggle('doelwit', i === doel && lijstT.length > 1))
      doelPijl.hidden = lijstT.length < 2
      doelPijl.dataset.op = doel
      laag.dataset.doel = doel
    }
    function kiesDoel(i) {
      if (bezig || !D.actief(gv.tegen[i]) || i === doel) return
      doel = i; klank('tik'); zetDoel(); vraag()
    }
    const zweefBij = (doelEl, t, klasse = '') => {
      const a = arena.getBoundingClientRect(), r = doelEl.getBoundingClientRect()
      const z = el('div', 'gmg-zweef ' + klasse); z.textContent = t
      z.style.left = Math.round(r.left - a.left + r.width / 2 - 20) + 'px'; z.style.top = Math.round(r.top - a.top + r.height * 0.2) + 'px'
      arena.append(z); setTimeout(() => z.remove(), 900)
    }
    // de knoppen voor de geomon die nu kiest
    function vraag() {
      if (sm) {                                            // samen: alleen jouw eigen geomon
        aan = mijnPlek
        if (!D.actief(gv.mijn[aan]) || keuzes[aan]) {
          zetBalken(); zetDoel(); aanv.replaceChildren(); onder.replaceChildren()
          tekst.textContent = D.actief(gv.mijn[aan]) ? tt('Wachten op {naam}...', { naam: sm.naam }) : tt('{naam} is uitgeput. {vriend} vecht verder.', { naam: naamM(aan), vriend: sm.naam })
          return
        }
      }
      zetBalken(); zetDoel()
      const v = gv.mijn[aan], t = gv.tegen[doel]
      const opKist = Boolean(t?.kist)
      let zin = tt('Wat doet {naam}?', { naam: naamM(aan) })
      if (D.tegenActief(gv).length > 1) zin += '\n\u{1F3AF} ' + tt('Je valt {naam} aan.', { naam: naamT(doel) }) + ' ' + tt('Tik op een tegenstander om te kiezen.')
      if (opKist) zin += '\n' + (V.kanOpenen(t) ? '\u{1F513} ' + tt('De kist kan open! Tik op Openen, of waag nog een klap.') : tt('Maak de balk bijna leeg (het gele stuk) en tik dan op Openen. Helemaal leeg = kapot!'))
      tekst.textContent = zin
      const knoppen = opKist
        ? [...Object.entries(V.KIST_ACTIES).map(([id, a]) => {
            const b = knopEl('gmg-knop gmk-actie', a.icoon + ' ' + kistActieNaam(id)); b.dataset.kistActie = id
            const sch = el('small'); sch.textContent = a.schade[0] === a.schade[1] ? String(a.schade[0]) : a.schade[0] + '–' + a.schade[1]; b.append(sch)
            b.onclick = () => kies({ soort: 'kist', actie: id, doel }); return b
          }), (() => { const b = knopEl('gmg-knop gmk-open' + (V.kanOpenen(t) ? ' klaar' : ''), '\u{1F513} ' + tt('Openen'), 'openen'); b.onclick = () => kies({ soort: 'openen', doel }); return b })()]
        : [...v.aanvallen.map(id => {
            const a = V.AANVALLEN[id], ty = V.TYPES[a.type]
            const b = knopEl('gmg-knop', aanvalNaam(id)); b.dataset.aanval = id
            if (ty) { b.dataset.icoon = ty.icoon; const f = V.typeFactor(a.type, t.soort); if (f !== 1) b.dataset.effect = f === 0 ? 'immuun' : f > 1 ? 'super' : 'zwak' }
            b.onclick = () => kies({ soort: 'aanval', id, doel }); return b
          }), (() => { const b = knopEl('gmg-knop schild', '\u{1F6E1}️ ' + tt('Verdedigen'), 'verdedig'); b.onclick = () => kies({ soort: 'verdedig' }); return b })()]
      aanv.replaceChildren(...knoppen)
      const vangB = knopEl('gmg-knop rustig', '', 'vang')
      const wildDoel = D.tegenActief(gv).find(i => i === doel && !gv.tegen[i].kist) ?? D.tegenActief(gv).find(i => !gv.tegen[i].kist)
      vangB.textContent = '\u{1F3AF} ' + (wildDoel === undefined ? tt('Vangen') : tt('Vangen ({n}%)', { n: Math.round(V.vangKans({ wild: gv.tegen[wildDoel] }) * 100) }))
      vangB.disabled = wildDoel === undefined
      vangB.onclick = () => (sm ? kies({ soort: 'vang', doel: wildDoel }) : beurt([{ soort: 'vang', doel: wildDoel }]))
      const vluchtB = knopEl('gmg-knop rustig', '\u{1F3C3} ' + tt('Vluchten'), 'vlucht'); vluchtB.onclick = () => (sm ? kies({ soort: 'vlucht' }) : beurt([{ soort: 'vlucht' }]))
      const terugB = knopEl('gmg-knop rustig', '↩ ' + tt('Terug'), 'terug')
      terugB.disabled = !keuzes.some(Boolean)
      terugB.onclick = () => { const vorige = D.mijnActief(gv).filter(i => i < aan).pop(); if (vorige === undefined) return; keuzes[vorige] = null; aan = vorige; vraag() }
      if (sm) terugB.hidden = true
      onder.replaceChildren(vangB, terugB, vluchtB)
      aanv.hidden = onder.hidden = false; lijst.hidden = true
    }
    function kies(k) {
      klank('tik')
      if (sm) { samenKies(k); return }
      keuzes[aan] = k
      const volgende = D.mijnActief(gv).find(i => i > aan)
      if (volgende !== undefined) { aan = volgende; vraag(); return }
      beurt(keuzes)
    }
    const zetKnoppen = op => { for (const b of [...aanv.children, ...onder.children]) b.disabled = !op }

    let wissels = {}
    async function beurt(k) {
      bezig = true; zetKnoppen(false); zetBalken()
      wissels = {}
      k.forEach((x, i) => { if (x?.soort === 'wissel') { deel.set(ids[i], gv.mijn[i]); wissels[i] = x.g } })
      const r = D.speelDubbel(gv, k, Math.random, { samen: Boolean(sm) })
      if (sm) { sm.stuur('geomon-ronde', { id: sm.id, ronde: gv.beurt, gebeurd: r.gebeurd, gv: r.gv }); await speelAf(r); return }
      for (const g of r.gebeurd) await toon(g, r.gv)
      gv = r.gv
      getoond.tegen = gv.tegen.map(v => v.leven); getoond.mijn = gv.mijn.map(v => v.leven)
      mImg.forEach(m => m.im.classList.remove('verdedigt')); tImg.forEach(t => t.im.classList.remove('verdedigt'))
      bezig = false; keuzes = []
      // een van jouw twee uitgeput: stuur een ander uit je team erin
      for (const i of [0, 1]) {
        if (D.actief(gv.mijn[i]) || gv.klaar === 'gevlucht' || (gv.klaar === 'gewonnen')) continue
        deel.set(ids[i], gv.mijn[i]); uitgeput.add(ids[i])
        const kand = kandidaten()
        if (kand.length) { const g = await kiesInval(i, kand); if (g) { gv = D.vervang(gv, i, V.vechter(g.soort, g.level, g.leven, zwakVan(g))); ids[i] = g.id; getoond.mijn[i] = gv.mijn[i].leven; zetMijnPlaatje(i) } }
      }
      if (gv.klaar) { await einde(); return }
      aan = D.mijnActief(gv)[0] ?? 0
      vraag()
    }
    const kandidaten = () => (sm ? [] : G.teamGeomon(st).filter(g => !ids.includes(g.id) && !uitgeput.has(g.id) && fit(g)))
    // samen: wat er in een ronde gebeurde laten zien (bij de baas en bij de gast hetzelfde)
    async function speelAf(r) {
      bezig = true; zetKnoppen(false); zetBalken()
      for (const g of r.gebeurd) await toon(g, r.gv)
      gv = r.gv
      getoond.tegen = gv.tegen.map(v => v.leven); getoond.mijn = gv.mijn.map(v => v.leven)
      mImg.forEach(m => m.im.classList.remove('verdedigt')); tImg.forEach(t => t.im.classList.remove('verdedigt'))
      bezig = false; keuzes = []
      if (gv.klaar) { await einde(); return }
      vraag(); samenVerder()
    }
    // samen: jouw keuze. De gast stuurt hem naar de baas; de baas wacht tot ze er allebei zijn (of 40 s, dan kiest de
    // computer voor zijn vriend: de verbinding kan weg zijn)
    let wachtTimer = null
    function samenKies(k) {
      keuzes[mijnPlek] = k
      if (mijnPlek === 1) sm.stuur('geomon-keuze', { id: sm.id, ronde: gv.beurt, k })
      vraag(); samenVerder()
    }
    function samenVerder() {
      if (mijnPlek !== 0 || bezig || gv.klaar) return
      const nodig = [0, 1].filter(i => D.actief(gv.mijn[i]))
      clearTimeout(wachtTimer)
      if (nodig.every(i => keuzes[i])) { beurt([0, 1].map(i => keuzes[i] || null)); return }
      if (keuzes[0] || !D.actief(gv.mijn[0])) wachtTimer = setTimeout(() => {
        if (bezig || gv.klaar || keuzes[1] || !laag.isConnected) return
        const ck = D.computerKeuzesDubbel({ ...gv, mijn: gv.tegen, tegen: gv.mijn }, 'tegen')[1]   // de computer kiest voor de stille vriend
        keuzes[1] = ck?.soort === 'aanval' ? { soort: 'aanval', id: ck.id, doel: D.tegenActief(gv)[0] ?? 0 } : { soort: 'verdedig' }
        samenVerder()
      }, SAMEN_WACHT)
    }
    if (sm) {
      weg.push(sm.op('geomon-keuze', (d, van) => {
        if (mijnPlek !== 0 || van !== sm.vriend || d?.id !== sm.id || d.ronde !== gv.beurt) return
        keuzes[1] = d.k; samenVerder()
      }))
      weg.push(sm.op('geomon-ronde', (d, van) => {
        if (mijnPlek !== 1 || van !== sm.vriend || d?.id !== sm.id || !d.gv) return
        speelAf({ gebeurd: d.gebeurd || [], gv: d.gv })
      }))
    }
    function kiesInval(i, kand) {
      return new Promise(klaar => {
        tekst.textContent = tt('{naam} is uitgeput! Wie stuur je erin?', { naam: naamM(i) })
        const rijen = kand.map(g => {
          const b = knopEl('gmg-kandidaat', '', 'kandidaat'); b.dataset.id = g.id
          const pl = el('img'); pl.src = G.soort(g.soort).plaatje; pl.alt = ''; pl.draggable = false
          const nm = el('b'); nm.textContent = (g.naam || soortNaam(G.soort(g.soort))) + ' · Lv ' + (g.level || 1)
          const hp = el('span'); hp.textContent = '❤️ ' + Math.round(g.leven) + '%'
          b.append(pl, nm, hp); b.onclick = () => { lijst.hidden = true; klank('pop'); klaar(g) }
          return b
        })
        const niemand = knopEl('gmg-knop rustig', tt('Verder met één'), 'niemand'); niemand.onclick = () => { lijst.hidden = true; klaar(null) }
        lijst.replaceChildren(...rijen, niemand)
        aanv.hidden = onder.hidden = true; lijst.hidden = false
      })
    }

    // wat er gebeurde, op het scherm
    async function toon(g, eind) {
      const ikEl = g.wie === 'mijn' ? mImg[g.i]?.im : tImg[g.i]?.im
      const doelZijde = g.wie === 'mijn' ? 'tegen' : 'mijn'
      const doelEl = g.doel === undefined ? null : (doelZijde === 'tegen' ? tImg[g.doel]?.im : mImg[g.doel]?.im)
      const wieNaam = g.wie === 'mijn' ? naamM(g.i) : naamT(g.i)
      const doelNaam = g.doel === undefined ? '' : doelZijde === 'tegen' ? naamT(g.doel) : naamM(g.doel)
      if (g.vlucht) { tekst.textContent = tt('Je vlucht weg.'); await w(500); return }
      if (g.wissel && wissels[g.i]) {                    // vegen: een ander uit je team erin
        klank('pop'); anim(mImg[g.i].im, 'gmg-eruit'); await w(330)
        ids[g.i] = wissels[g.i].id; zetMijnPlaatje(g.i); getoond.mijn[g.i] = eind.mijn[g.i].leven
        gv.mijn[g.i] = eind.mijn[g.i]; zetBalken()
        mImg[g.i].im.classList.remove('gmg-eruit'); anim(mImg[g.i].im, 'gmg-erin')
        tekst.textContent = tt('Ga ervoor, {naam}!', { naam: naamM(g.i) }); await w(600); return
      }
      if (g.verdedig) {
        tekst.textContent = tt('{naam} verdedigt en laadt op!', { naam: wieNaam })
        ikEl?.classList.add('verdedigt'); if (ikEl) zweefBij(ikEl, '\u{1F6E1}️', 'blauw'); epic('schild')
        const v = (g.wie === 'mijn' ? gv.mijn : gv.tegen)[g.i]; if (v) v.lading = g.lading
        zetBalken(); await w(600); return
      }
      if (g.vang) {
        tekst.textContent = tt('Vangen...'); await vangDoos(arena, tImg[g.doel].im, g.gelukt)
        if (!g.gelukt) { tekst.textContent = tt('Te sterk! {naam} gooide de doos weg.', { naam: naamT(g.doel) }); await w(650); return }
        tekst.textContent = tt('Gevangen! {naam} woont nu in je verblijf.', { naam: naamT(g.doel) }); epic('win'); await w(800); return
      }
      if (g.wie === 'tegen' && g.kist) {              // de kist zakt weg
        gv.tegen[g.i].over = g.over; zetBalken()
        tImg[g.i].im.style.setProperty('--zak0', tImg[g.i].im.style.getPropertyValue('--zak') || '0%')
        tImg[g.i].im.style.setProperty('--zak', Math.round((K.KIST_BEURTEN - g.over) / K.KIST_BEURTEN * 30) + '%')
        anim(tImg[g.i].im, 'zak')
        if (g.over <= 2 && g.over > 0) { tekst.textContent += '\n' + (g.over === 1 ? tt('De kist zakt weg... nog 1 beurt!') : tt('De kist zakt een stukje weg... nog {n} beurten.', { n: g.over })); await w(450) }
        return
      }
      if (g.wie === 'tegen' && g.weg) { tImg[g.i].im.classList.add('weg'); klank('straf'); tekst.textContent = tt('De kist is weggezakt in de grond. Volgende keer sneller!'); await w(900); return }
      if (g.wie === 'tegen' && g.kapot) { tImg[g.i].im.classList.add('kapot'); epic('verlies'); tekst.textContent = tt('Te hard! De {naam} is kapot. Je krijgt niks.', { naam: naamT(g.i) }); await w(1100); return }
      if (g.wie === 'tegen' && g.open) {
        const t = tegen[g.i]; anim(tImg[g.i].im, 'open'); epic('win'); await w(450)
        tImg[g.i].im.src = K.plaatje(t.kist, true)
        const b = K.buit(t.kist, eind.tegen[g.i].level), p = K.pakBuit(st, b); st = p.st; bewaar()
        buit.push({ munten: b.munten, gekregen: p.gekregen })
        tekst.textContent = tt('De {naam} is open! Dit zat erin:', { naam: naamT(g.i) }) + ' \u{1FA99} +' + b.munten + ' ' + Object.entries(p.gekregen).map(([id, n]) => G.ITEMS[id].icoon + (n > 1 ? '×' + n : '')).join(' ')
        await w(1200); return
      }
      if (g.wie === 'tegen' && g.verslagen) {
        const im = tImg[g.i].im; im.classList.add('poef'); klank('pop'); epic('verslagen'); await w(420)
        const vl = G.ITEMS[V.vleesVan(tegen[g.i].s.id)]
        im.classList.remove('poef', 'wild'); if (vl?.plaatje) { im.src = vl.plaatje; im.classList.add('vlees') } else im.classList.add('weg')
        tekst.textContent = tt('{naam} is verslagen! Poef!', { naam: naamT(g.i) }); await w(700); return
      }
      if (g.wie === 'mijn' && g.uitgeput) { mImg[g.i].b.classList.add('op'); klank('straf'); tekst.textContent = tt('{naam} is uitgeput!', { naam: naamM(g.i) }); await w(700); return }
      if (g.openen) {
        if (!g.gelukt) { tekst.textContent = tt('De kist zit nog te vast. Maak de balk eerst bijna leeg.'); klank('nee'); await w(650) }
        else { tekst.textContent = tt('{naam} maakt de kist open...', { naam: wieNaam }); klank('pop'); await w(350) }
        return
      }
      if (g.kistActie) {
        tekst.textContent = tt(KIST_ZIN[g.kistActie], { naam: wieNaam })
        dubbelSprong(ikEl, doelEl); klank('tik'); await w(380)
        getoond.tegen[g.doel] -= g.schade; anim(doelEl, 'kist-' + g.kistActie); zweefBij(doelEl, '-' + g.schade, g.kistActie === 'gooien' ? 'geel' : '')
        zetBalken(); trilNu(30); epic('zwaard', 0.8); await w(550); return
      }
      if (!g.aanval) return
      tekst.textContent = g.opgeladen ? tt('{naam} gebruikt {aanval}, opgeladen!', { naam: wieNaam, aanval: aanvalNaam(g.aanval) }) + ' ' + '⚡'.repeat(g.opgeladen)
        : tt('{naam} gebruikt {aanval}!', { naam: wieNaam, aanval: aanvalNaam(g.aanval) })
      if (doelNaam && V.AANVALLEN[g.aanval]?.kracht) tekst.textContent += ' → ' + doelNaam
      if (V.AANVALLEN[g.aanval]?.kracht) dubbelSprong(ikEl, doelEl); else dubbelAnim(ikEl, 'gmd-sprong')
      if (g.wie === 'tegen' && V.AANVALLEN[g.aanval]?.kracht) epic('vijandSlaat', 0.7); else klank('tik')
      if (g.opgeladen) { (g.wie === 'mijn' ? gv.mijn : gv.tegen)[g.i].lading = 0; zetBalken() }
      await w(420)
      if (!g.raak) { if (doelEl) zweefBij(doelEl, tt('Mis!')); tekst.textContent = tt('{naam} mist!', { naam: wieNaam }); klank('nee') }
      else if (g.effectief === 'immuun') { if (doelEl) zweefBij(doelEl, '\u{1F6AB}'); epic('immuun'); tekst.textContent = tt('{naam} is immuun voor {type}! Het doet niets.', { naam: doelNaam, type: typeNaam(V.TYPES[V.AANVALLEN[g.aanval]?.type]) }) }
      else if (g.schade) {
        getoond[doelZijde][g.doel] -= g.schade; dubbelAnim(doelEl, 'gmd-raak'); zweefBij(doelEl, '-' + g.schade, g.opgeladen ? 'geel' : ''); zetBalken(); trilNu(30)
        if (g.effectief === 'super') tekst.textContent += '\n' + tt('Super effectief!')
        else if (g.effectief === 'zwak') tekst.textContent += '\n' + tt('Niet zo effectief...')
        if (g.geblokt) { zweefBij(doelEl, '\u{1F6E1}️', 'blauw'); epic('afweren') } else epic('zwaard', g.effectief === 'super' ? 1.4 : 1)
      }
      else if (g.genezen) { getoond[g.wie][g.i] += g.genezen; if (ikEl) zweefBij(ikEl, '+' + g.genezen, 'groen'); zetBalken(); epic('genezen') }
      else if (g.effect === 'aanval-omlaag' || g.effect === 'verdediging-omlaag') { if (doelEl) zweefBij(doelEl, '⬇'); klank('straf') }
      await w(600)
    }

    const buit = []
    async function einde() {
      muziek(false)
      aanv.hidden = onder.hidden = true; lijst.hidden = true
      clearTimeout(wachtTimer); weg.forEach(a => { try { a?.() } catch (e) {} })
      gv.mijn.forEach((v, i) => { if (ids[i] !== 'vriend') deel.set(ids[i], v) })
      const klaar = gv.klaar
      const xp = D.ervaringDubbel(gv)
      const omhoog = [], evoluties = []
      for (const [id, v] of deel) {
        const op = !D.actief(v)
        const res = G.naGevecht(st, id, { leven: V.levenProcent(v), xp: op ? 5 : (klaar === 'gevlucht' ? 0 : xp), verloren: op }, nu())
        st = res.st
        if (res.omhoog) { const g = gMet(id); omhoog.push('⬆️ ' + tt('{naam} is nu level {n}!', { naam: g.naam || soortNaam(G.soort(res.evolutie?.van || g.soort)), n: g.level })) }
        if (res.evolutie) evoluties.push({ id, ...res.evolutie })
      }
      const regels = [], vleesLijst = []
      let munten = 0
      gv.tegen.forEach((t, i) => {
        if (t.kist) return
        const s = tegen[i].s
        if (t.klaar === 'gevangen' && sm && t.vanger !== mijnPlek) { regels.push(tt('{vriend} ving {naam}!', { vriend: sm.naam, naam: naamT(i) })); return }
        if (t.klaar === 'gevangen') { st = G.tel(G.vang(st, s.id, nu(), Math.random, { level: t.level, leven: V.levenProcent(t) }), 'gevangen'); munten += G.MUNTEN.vangen; bewaarScore('gevangen', true); regels.push(tt('Gevangen! {naam} woont nu in je verblijf.', { naam: naamT(i) })) }
        if (t.klaar === 'verslagen') {
          st = G.tel(st, 'verslagen'); munten += G.MUNTEN.winnen(t.level); bewaarScore('verslagen', true)
          const v = G.stopInTas(st, V.vleesVan(s.id)); st = v.st; vleesLijst.push({ id: V.vleesVan(s.id), erbij: v.erbij })
        }
      })
      if (klaar === 'verloren') bewaarScore('verslagen', false)
      st = G.verdien(st, munten)
      bewaar()
      laag.dataset.uitslag = klaar
      if (klaar === 'gewonnen') { regels.unshift(tt('Gewonnen! Allebei de tegenstanders zijn klaar.')); epic('win') }
      else if (klaar === 'verloren') { regels.unshift(tt('Jouw geomon zijn uitgeput. Laat ze uitrusten in hun verblijf.')); epic('verlies') }
      else regels.unshift(tt('Je bent gevlucht.'))
      if (klaar !== 'gevlucht') regels.push('\u{1F3C6} ' + tellerTekst())
      if (xp && klaar !== 'gevlucht') regels.push(tt('+{n} ervaring', { n: xp }) + (munten ? '  ·  ' + tt('+{n} munten', { n: munten }) : ''))
      if (omhoog.length) { regels.push(...omhoog); setTimeout(() => klank('speciaal'), 600) }
      tekst.textContent = regels.join('\n')
      const buitEl = el('div', 'gmk-buit')
      const stuk = (t, z) => { const x = el('span', z ? 'zeldzaam' : ''); x.textContent = t; x.style.animationDelay = (buitEl.children.length * 0.12) + 's'; buitEl.append(x) }
      for (const v of vleesLijst) stuk(G.ITEMS[v.id].icoon + ' ' + itemNaam(v.id) + (v.erbij ? '' : ' (' + tt('tas vol') + ')'))
      for (const b of buit) { stuk('\u{1F9F0} \u{1FA99} +' + b.munten); for (const [id, n] of Object.entries(b.gekregen || {})) stuk(G.ITEMS[id].icoon + ' ' + itemNaam(id) + (n > 1 ? ' ×' + n : ''), G.ITEMS[id].zeldzaam || G.isEi(id)) }
      if (buitEl.children.length) tekst.after(buitEl)
      if (evoluties.length) tekst.textContent += '\n✨ ' + tt('Er gebeurt iets...')
      const klaarB = knopEl('gmg-knop', '✔ ' + tt('Klaar'), 'klaar'); klaarB.onclick = () => { sluit(); speelEvoluties(evoluties) }
      aanv.replaceWith(klaarB); onder.remove(); lijst.remove()
    }

    ;[0, 1].forEach(zetMijnPlaatje)
    aan = D.mijnActief(gv)[0] ?? 0
    // 10 dec 2026: veeg over je geomon om hem te wisselen met een ander uit je team (dat kost zijn beurt)
    if (!sm) veegInGevecht(arena, d => {
      if (bezig || gv.klaar) return
      const k = kandidaten()
      if (!k.length) { tekst.textContent = tt('Er is niemand meer in je team om mee te wisselen.'); return }
      const g = d > 0 ? k[0] : k[k.length - 1]
      kies({ soort: 'wissel', vechter: V.vechter(g.soort, g.level, g.leven, zwakVan(g)), g })
    })
    vraag()
  }

  const knop = (klasse, tekst, op) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = klasse; b.textContent = tekst
    b.onclick = e => { e.stopPropagation(); op(b) }
    return b
  }
  const zweef = (veld, icoon) => {
    const z = document.createElement('div'); z.className = 'gmw-zweef'; z.textContent = icoon
    veld.append(z); setTimeout(() => z.remove(), 1100)
  }
  const hop = sprong => { sprong.classList.remove('hop'); void sprong.offsetWidth; sprong.classList.add('hop') }

  // ---- de tas en de automaten (fase 4) ----
  const itemNaam = id => (isEn() ? G.ITEMS[id].naamEn : G.ITEMS[id].naam)
  // Het icoon van een spul: Marcels plaatje als het er een heeft (vlees), anders de emoji
  const itemIcoon = (id, klasse) => {
    const ic = el('span', klasse), it = G.ITEMS[id]
    if (it.plaatje) { const im = el('img', 'gmi-plaatje'); im.src = it.plaatje; im.alt = ''; im.draggable = false; ic.append(im); ic.setAttribute('role', 'img'); ic.setAttribute('aria-label', itemNaam(id)) }
    else ic.textContent = it.icoon
    return ic
  }
  const METER_ICOON = { leven: '❤️', buik: '\u{1F356}', blij: '\u{1F49C}', schoon: '✨' }
  const doetTekst = id => Object.entries(G.ITEMS[id].doet).map(([k, v]) => (v > 0 ? '+' : '') + v + ' ' + METER_ICOON[k]).join('  ')
  const werkMuntBij = () => { const m = doos.querySelector('.gmw-munt'); if (m) m.textContent = '\u{1FA99} ' + (st.munten || 0) }

  function openTas(alleenEten = false) {
    if (open && open.isConnected) return
    const laag = el('div', 'gmo'); laag.dataset.geluidAfspelen = '1'; laag.dataset.scherm = 'tas'
    const kaartEl = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = alleenEten ? '\u{1F34E} ' + tt('Wat geef je te eten?') : '\u{1F392} ' + tt('Je tas')
    const sub = el('div', 'gmo-gebied'); sub.textContent = '\u{1FA99} ' + tt('{n} munten', { n: st.munten || 0 })
    const lijst = el('div', 'gmt-lijst')
    const sluit = () => { laag.remove(); open = null; if (laag.dataset.uitgebroed) teken() }
    const ids = Object.keys(G.ITEMS).filter(id => (st.tas?.[id] || 0) > 0 && (!alleenEten || G.isEten(id)))
    if (!ids.length) {
      const leeg = el('div', 'gmt-leeg')
      leeg.textContent = alleenEten ? tt('Geen eten in je tas. Loop met de radar aan naar een supermarkt: daar staat een automaat.')
        : tt('Je tas is leeg. Bij een supermarkt koop je eten, bij een drogist spullen om je geomon te verzorgen.')
      lijst.append(leeg)
    }
    for (const id of ids) {
      const b = el('button', 'gmt-item'); b.type = 'button'; b.dataset.item = id
      const ic = itemIcoon(id, 'gma-icoon')
      const t = el('span')
      const n1 = el('div', 'gma-naam'); n1.textContent = itemNaam(id)
      const n2 = el('div', 'gma-doet'); n2.textContent = G.isEi(id) ? tt('Tik: neem het ei mee') : doetTekst(id) + (G.ITEMS[id].zeldzaam ? '  ✨ ' + tt('zeldzaam') : '')
      t.append(n1, n2)
      const aantal = el('span', 'gmt-aantal'); aantal.textContent = '×' + st.tas[id]
      b.append(ic, t, aantal)
      b.disabled = !st.vrij && !G.isEi(id)
      if (G.isEi(id)) b.onclick = () => {           // een geomon-ei uit een kist: uitbroeden (4 dec 2026)
        const r = G.broedUit(st, nu())
        if (!r.gelukt) return
        st = r.st; bewaar(); klank('speciaal'); trilNu([40, 40, 90])
        const s = G.soort(r.soort)
        b.disabled = true; ic.classList.add('gmt-kraak')
        // 15 dec 2026 (Marcel): het ei komt niet meteen uit: het gaat met je mee en komt uit als je ermee loopt
        n1.textContent = tt('Het ei gaat met je mee!'); n2.textContent = tt('Loop {m} m met het ei, dan komt het uit.', { m: st.geomon.at(-1)?.teLopen || G.EI_METERS.nest })
        laag.dataset.uitgebroed = r.soort
        setTimeout(() => { if (laag.isConnected) { ic.textContent = ''; const im = el('img'); im.src = s.plaatje; im.alt = soortNaam(s); im.style.cssText = 'width:34px;height:34px;object-fit:contain'; ic.append(im) } }, 500)
      }
      else b.onclick = () => {
        const r = G.gebruik(st, id, nu())
        if (!r.gelukt) return
        st = r.st; bewaar(); sluit(); teken()
        const sp = doos.querySelector('.gmw-sprong'), vd = doos.querySelector('.gmw-veld')
        if (sp) hop(sp)
        if (vd) zweef(vd, G.ITEMS[id].icoon)
        klank('pop')
      }
      lijst.append(b)
    }
    if (ids.some(id => !G.isEi(id)) && !st.vrij) { const m = el('div', 'gmt-leeg'); m.textContent = tt('Laat je geomon eerst vrij (\u{1F33F} Vrij) om hem iets te geven.'); lijst.append(m) }
    const dicht = knopEl('gmo-knop rustig', tt('Sluiten'), 'sluit'); dicht.onclick = sluit
    kaartEl.append(titel, sub, lijst, dicht)
    laag.append(kaartEl); laag.onclick = e => { e.stopPropagation(); if (e.target === laag) sluit() }
    document.body.append(laag); open = laag
  }

  // De automaten (v9, 2 dec 2026, Marcel): Marcels eigen plaatjes, met de schermpjes en vakjes er precies overheen.
  // Maten in % van het plaatje: [links, boven, breed, hoog]. r = hoogte / breedte.
  // titel: het bordje bovenop (dekken we af in het Engels, of altijd als het plaatje een andere naam draagt).
  const UITERLIJK = {
    zorg: { r: 1.9274, scherm: [20, 18.2, 60, 5.2], vakken: [9.5, 25.5, 72, 37], sluit: [27.5, 83.6, 45, 5.9], sluitKleur: '#595a5e', sluitLetter: '#fff', schermLetter: '#e2e8f0', titel: [7.5, 6.2, 83.5, 7.4], naam: 'Geo-zorg automaat', icoon: '\u{1F48A}' },
    eten: { r: 1.9911, scherm: [20.5, 14.4, 62, 5.1], vakken: [9, 23.5, 73, 41], sluit: [32.5, 74.4, 37.5, 4.7], sluitKleur: '#47555e', sluitLetter: '#fff', schermLetter: '#86efac', titel: [8.75, 0.6, 86.25, 8.8], naam: 'Eten-automaat', icoon: '\u{1F6D2}' },
    gewoon: { v: 2, r: 1.8193, scherm: [20, 13.7, 60.5, 5.3], vakken: [9, 23, 74, 40], sluit: [5.5, 82.6, 89, 6.3], sluitKleur: '#f1eafa', sluitLetter: '#1a0a2e', schermLetter: '#e9d5ff', titel: [7, 0.3, 86, 9.6], altijdTitel: true, naam: 'Automaat', icoon: '\u{1F3E7}' },
    snack: { r: 1.8163, scherm: [20, 13.8, 60.5, 5.2], vakken: [11, 23, 69, 38], sluit: [6, 82.5, 88, 5.5], sluitKleur: '#b08bf5', sluitLetter: '#1a0a2e', schermLetter: '#fde68a', titel: [7.5, 0.3, 85, 9.3], naam: 'Snack-automaat', icoon: '\u{1F36C}' },
    begroeid: { r: 1.5682, scherm: [21, 5.6, 53.5, 5.2], vakken: [11, 15, 70, 43], sluit: [15.5, 80.5, 71.5, 6.5], sluitKleur: '#bfb8b9', sluitLetter: '#1a0a2e', schermLetter: '#bbf7d0', naam: 'Begroeide automaat', icoon: '\u{1F33F}' },
    roestig: { r: 1.6333, scherm: [19.5, 3.8, 60.5, 5.7], vakken: [11, 13, 73, 45], sluit: [5.5, 80.4, 89, 6.9], sluitKleur: '#7b564a', sluitLetter: '#fff', schermLetter: '#fcd34d', naam: 'Roestige automaat', icoon: '\u{1F529}' },
  }
  const automaatIcoon = a => UITERLIJK[a]?.icoon || '\u{1F3E7}'

  // plek: supermarkt, drogist, tankstation, ... of 'wild'; automaat: zorg, eten, gewoon, snack, begroeid, roestig
  // Waar staat hij? (in het kiesmenu)
  const PLEK_TEKST = { supermarkt: 'Bij de supermarkt', drogist: 'Bij de drogist', tankstation: 'Bij het tankstation',
    restaurant: 'Bij een restaurant', winkelcentrum: 'Bij het winkelcentrum', wild: 'Zomaar ergens buiten' }
  // 9 dec 2026 (Marcel): staan er meer automaten bij elkaar, dan kies je er een. Eén automaat: die gaat meteen open.
  // boven: over het radarscherm heen (je kocht iets vanaf de radar; daarna zie je de radar weer).
  function kiesAutomaat({ boven = false, lijst = automatenHier } = {}) {
    if (open && open.isConnected) return
    if (!lijst.length) return
    if (lijst.length === 1) { openAutomaat(lijst[0].soort, lijst[0].automaat, { boven }); return }
    const laag = el('div', 'gmo' + (boven ? ' boven' : '')); laag.dataset.geluidAfspelen = '1'; laag.dataset.scherm = 'automaten'
    const kaart = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = '\u{1F3E7} ' + tt('Automaten')
    const sub = el('div', 'gmo-gebied'); sub.textContent = tt('Hier staan {n} automaten. Welke kies je?', { n: lijst.length })
    const rij = el('div', 'gmw-automaatlijst')
    const sluit = () => { laag.remove(); open = null }
    for (const a of lijst) {
      const u = UITERLIJK[a.automaat]; if (!u) continue
      const b = knopEl('', '', 'automaat'); b.dataset.automaat = a.automaat; b.dataset.winkel = a.soort
      const im = el('img'); im.src = './assets/geomon/automaat-' + a.automaat + '.webp?v=' + (u.v || 1); im.alt = ''
      const t = el('span'); const nm = el('b'); nm.textContent = u.icoon + ' ' + tt(u.naam)
      const waar = el('small'); waar.textContent = tt(PLEK_TEKST[a.soort] || 'Automaat') + (Number.isFinite(a.afstand) ? ' · ' + Math.round(a.afstand) + ' m' : '')
      t.append(nm, waar); b.append(im, t)
      b.onclick = () => { sluit(); klank('tik'); openAutomaat(a.soort, a.automaat, { boven }) }
      rij.append(b)
    }
    const knoppen = el('div', 'gmo-knoppen een')
    const dicht = knopEl('gmo-knop rustig', tt('Sluiten'), 'sluit'); dicht.onclick = sluit
    knoppen.append(dicht)
    kaart.append(titel, sub, rij, knoppen)
    laag.append(kaart); laag.onclick = e => { if (e.target === laag) sluit() }
    document.body.append(laag); open = laag
  }
  function openAutomaat(plek, automaat = G.automaatBij(plek), { boven = false } = {}) {
    if (open && open.isConnected) return
    const u = UITERLIJK[automaat]; if (!u) return
    const A = G.AUTOMATEN[automaat]
    const laag = el('div', 'gmo' + (boven ? ' boven' : '')); laag.dataset.geluidAfspelen = '1'; laag.dataset.scherm = 'automaat'; laag.dataset.winkel = plek; laag.dataset.automaat = automaat
    const kast = maakPlaatje({ plaatje: './assets/geomon/automaat-' + automaat + '.webp?v=' + (u.v || 1), r: u.r, klasse: 'gma-kast' })   // plaatjevlakken.js
    kast.dataset.automaat = automaat
    const kop = el('div', 'gma-kop'); kop.textContent = u.icoon + ' ' + tt(u.naam)
    if (u.titel && (u.altijdTitel || isEn())) { vlak(kop, u.titel); kop.classList.add('dek') }
    const tegoed = vlak(el('div', 'gma-tegoed'), u.scherm); tegoed.style.color = u.schermLetter
    const vakken = vlak(el('div', 'gma-vakken'), u.vakken)
    const tekst = el('div', 'gma-tekst'); tekst.style.top = (u.vakken[1] + u.vakken[3] + 1) + '%'
    const zeg = t => { tekst.textContent = t; tekst.classList.toggle('aan', !!t) }
    const sluit = () => { laag.remove(); open = null; teken() }
    const vakEls = []
    const werkBij = () => {
      tegoed.textContent = tt('Tegoed: {n} munten', { n: st.munten || 0 })
      for (const v of vakEls) {
        const n = st.tas?.[v.id] || 0
        v.koop.disabled = (st.munten || 0) < G.prijsIn(v.id, automaat) || n >= G.MAX_IN_TAS
        v.tas.textContent = '\u00D7' + n; v.tas.hidden = !n
        v.tas.title = tt('In je tas: {n}', { n })
      }
    }
    for (const id of A.items) {
      const it = G.ITEMS[id], prijs = G.prijsIn(id, automaat)
      const vak = el('div', 'gma-vak'); vak.dataset.item = id
      const ic = el('div', 'gma-icoon'); ic.textContent = it.icoon
      const ts = el('span', 'gma-tas'); ic.append(ts)
      const nm = el('div', 'gma-naam'); nm.textContent = itemNaam(id)
      const dt = el('div', 'gma-doet'); dt.textContent = doetTekst(id)
      const kb = knopEl('gma-koop', '\u{1FA99} ' + prijs, 'koop')
      if (prijs < it.prijs) kb.classList.add('korting')
      kb.onclick = () => {
        const r = G.koop(st, id, { automaat })
        if (r.reden === 'vast') {
          st = r.st; bewaar()
          anim(kast, 'vast'); klank('straf'); trilNu([40, 30, 40])
          zeg(tt('Hij zit vast! Er viel niets uit en je munten zijn weg.'))
          werkBij(); return
        }
        if (!r.gelukt) { zeg(r.reden === 'te-duur' ? tt('Niet genoeg munten.') : tt('Je tas zit vol.')); klank('nee'); return }
        st = r.st; bewaar()
        anim(ic, 'val'); klank('pop'); trilNu(20)
        zeg(tt('{naam} zit in je tas.', { naam: itemNaam(id) }))
        werkBij()
      }
      vak.append(ic, nm, dt, kb)
      vakken.append(vak)
      vakEls.push({ id, koop: kb, tas: ts })
    }
    const dicht = vlak(knopEl('gma-sluit', tt('Sluiten'), 'sluit'), u.sluit); dicht.onclick = sluit
    dicht.style.setProperty('--sk', u.sluitKleur); dicht.style.setProperty('--sl', u.sluitLetter)
    if (isEn()) dicht.classList.add('dek')
    kast.append(kop, tegoed, vakken, tekst, dicht)
    laag.append(kast); laag.onclick = e => e.stopPropagation()
    document.body.append(laag); open = laag
    werkBij()
  }

  function radarDelen(veld) {
    infoEl = null
    if (st.radar) {
      infoEl = document.createElement('div'); infoEl.className = 'gmw-info'; veld.append(infoEl)
      werkInfoBij()      // 9 dec 2026: meteen de signalen weer tonen (niet pas bij de volgende GPS-meting)
      // 🗺️ het radarscherm met de signalen (4 dec 2026)
      veld.classList.add('met-radar')      // 9 dec 2026: de rode melding laat de kaartknop vrij
      // 10 dec 2026: geen aparte 🗺️-knop meer: de 📡 Radar-knop opent het radarscherm
      // 👥 samen lopen (10 dec 2026): aan/uit, en wie er bij je is
      const sk = knop('gmw-samenknop' + (st.samen ? ' aan' : ''), '\u{1F465}', () => {
        st = G.zetSamen(st, !st.samen); bewaar(); zorgSamen(); teken()
        meld(st.samen ? '\u{1F465} ' + tt('Samen lopen staat aan. Is een vriend die ook Geomon speelt bij je (± 25 m), dan lopen en vechten jullie samen. Je plek zelf ziet niemand.')
          : tt('Samen lopen staat uit.'))
      })
      sk.dataset.knop = 'samen'; sk.setAttribute('aria-pressed', String(Boolean(st.samen)))
      sk.title = tt('Samen lopen met vrienden'); sk.setAttribute('aria-label', tt('Samen lopen met vrienden')); veld.append(sk)
      const maat = samen?.metgezel()
      if (maat) { const bij = el('div', 'gmw-samenbij'); bij.textContent = '\u{1F465} ' + tt('{naam} is bij je', { naam: vriendNaam(maat) }); bij.dataset.vriend = maat; veld.append(bij) }
      if (testmodus) {
        const rij = document.createElement('div'); rij.className = 'gmw-testrij'
        rij.append(knop('gmw-test', '\u{1F6B6} +100 m', () => {
          const lijst = ['water', 'stad', 'bos', 'platteland']
          const n = teller.loop(100)
          if (n > 0) { st = G.verdien(st, n * G.MUNTEN.lopen); bewaar(); werkMuntBij(); if (loopEieren(n * 100)) return; ontmoeting(gebied !== 'onbekend' ? gebied : lijst[Math.floor(Math.random() * lijst.length)]) }
          werkInfoBij()
        }))
        for (const [w, ic] of [['supermarkt', '\u{1F6D2}'], ['drogist', '\u{1F48A}']]) {
          const t = knop('gmw-test', ic, () => openAutomaat(w)); t.dataset.testAutomaat = w; rij.append(t)
        }
        // 🏧: de andere vier automaten om de beurt (gewoon, snack, begroeid, roestig)
        const rond = ['gewoon', 'snack', 'begroeid', 'roestig']
        const t4 = knop('gmw-test', '\u{1F3E7}', () => { const a = rond[testRond]; testRond = (testRond + 1) % rond.length; openAutomaat(a === 'begroeid' || a === 'roestig' ? 'wild' : 'tankstation', a) })
        t4.dataset.testAutomaat = rond[testRond]; rij.append(t4)
        const tk = knop('gmw-test', '\u{1F9F0}', () => ontmoeting(gebied !== 'onbekend' ? gebied : 'stad', { kist: K.kiesKist(gebied) }))
        tk.dataset.testKist = '1'; rij.append(tk)
        // ⚔️🧰: een wilde geomon met een kist ernaast
        const tn = knop('gmw-test', '\u2694\uFE0F\u{1F9F0}', () => ontmoeting(gebied !== 'onbekend' ? gebied : 'stad', { naast: K.kiesKist(gebied) }))
        tn.dataset.testNaast = '1'; rij.append(tn)
        // 👥: 2 tegen 2 (twee wilde); 👥🧰: 2 tegen een wilde met een kist (10 dec 2026)
        const td = knop('gmw-test', '\u{1F465}', () => ontmoeting(gebied !== 'onbekend' ? gebied : 'stad', { dubbel: true, geenKist: true }))
        td.dataset.testDubbel = '1'; rij.append(td)
        const tdk = knop('gmw-test', '\u{1F465}\u{1F9F0}', () => ontmoeting(gebied !== 'onbekend' ? gebied : 'stad', { dubbel: true, naast: K.kiesKist(gebied) }))
        tdk.dataset.testDubbelKist = '1'; rij.append(tdk)
        // 🌦️: kies het weer in het gevecht (om de beurt; "echt" = het weer van nu), 10 dec 2026
        const weerNaam = () => '\u{1F326}\uFE0F ' + (testWeer < 0 ? 'echt' : WEERTYPES[testWeer])
        const tw = knop('gmw-test', weerNaam(), () => { testWeer = testWeer + 1 >= WEERTYPES.length ? -1 : testWeer + 1; zetProefWeer(WEERTYPES[testWeer] || null); tw.textContent = weerNaam() })
        tw.dataset.testWeer = '1'; rij.append(tw)
        // 🌳: vecht in het park (v58, 11 dec 2026), nog een keer tikken = weer gewoon
        const tp = knop('gmw-test', '\u{1F333} ' + (testPark ? 'park' : 'gewoon'), () => { testPark = !testPark; tp.textContent = '\u{1F333} ' + (testPark ? 'park' : 'gewoon'); tp.dataset.testPark = testPark ? 'aan' : 'uit' })
        tp.dataset.testPark = testPark ? 'aan' : 'uit'; rij.append(tp)
        if (st.overleden?.length) { const t = knop('gmw-test', '\u{1F47B}', () => geest(G.geestVan(st))); t.dataset.testGeest = '1'; rij.append(t) }
        veld.append(rij)
      }
      if (winkelHier) {
        // 9 dec 2026 (Marcel): staan er meer automaten bij elkaar, dan kies je er een uit een lijstje
        const { soort, automaat } = winkelHier, n = automatenHier.length
        const a = knop('gmw-automaat', (n > 1 ? '\u{1F3E7} ' + tt('Automaten ({n})', { n }) : automaatIcoon(automaat) + ' ' + tt('Automaat')), () => kiesAutomaat())
        a.dataset.winkel = soort; a.dataset.automaat = automaat; a.dataset.aantal = String(n)
        veld.append(a); veld.classList.add('met-automaat')
      }
    }
  }
  // 10 dec 2026 (Marcel): één knop voor de radar. Tik = de radar staat aan (de telefoon vraagt meteen om je locatie) en
  // je gaat meteen naar het radarscherm. Uitzetten doe je in het radarscherm (⏻).
  function maakRadarKnop() {
    const radar = knop('gmw-radar' + (st.radar ? ' aan' : ''), '', () => {
      if (!st.radar) { st = G.zetRadar(st, true); bewaar(); teken() }     // teken() start de GPS: de vraag om je locatie komt nu
      openRadar()
    })
    // 13 dec 2026 (Marcel): de knop is zijn eigen ronde radar (een loep met de kaart erin); aan = hij gloeit
    const rond = el('img', 'gmw-radarrond'); rond.src = new URL('assets/geomon/radarknop.webp?v=1', import.meta.url).href
    rond.alt = ''; rond.draggable = false
    const woord = el('span', 'gmw-verborgen'); woord.textContent = tt('Radar')
    radar.append(rond, woord); radar.setAttribute('aria-label', tt('Radar'))
    radar.dataset.knop = 'radarscherm'
    radar.title = st.radar ? tt('Loop naar de signalen op de radar. Kaart: {bron}', { bron: tt(BRON) }) : tt('Tik: de radar gaat aan en je ziet hem meteen')
    return radar
  }

  // ---- het begin, of een leeg hok (15 dec 2026, Marcel) ----
  // Nog geen geomon, of ze zijn allemaal overleden: Dr. Geo vraagt je een geomon-ei te zoeken voor zijn onderzoek. Met de
  // radar aan ligt er een nest vlak bij je (geomonsignalen.js beginNest). Het ei vang je altijd (eiOntmoeting); het komt
  // uit als je ermee loopt (G.loopMetEieren). 🔊 = Dr. Geo leest het voor.
  function leegHok() {
    bewaar()   // het overlijden vastleggen
    const lijst = st.overleden || []
    const laatste = lijst.find(o => o.id === st.laatsteOverleden)
    doos.dataset.modus = lijst.length || st.geomon.length ? 'leeg' : 'begin'
    meterEls = null; eiEl = null
    const veld = el('div', 'gmw-veld begin leeg')
    const foto = el('img', 'gmw-drgeo-foto gmw-begin-foto'); foto.src = DR_GEO; foto.alt = 'Dr. Geo'; foto.draggable = false
    veld.append(foto)
    if (lijst.length) { const graf = el('div', 'gmw-graf'); graf.textContent = '\u{1FAA6}'; veld.append(graf) }
    radarDelen(veld)
    const wolk = el('div', 'gmw-begin-wolk')
    const regels = []
    if (laatste) regels.push(tt('{naam} is overleden. Hij had te lang geen eten.', { naam: laatste.naam || soortNaam(G.soort(laatste.soort)) }))
    if (st.geomon.length) regels.push(tt('Je hebt nog andere geomon. Kies er een, of vang een nieuwe met de radar.'))
    else if (lijst.length) regels.push(tt('Niet opgeven! Vlak bij je ligt een nest met een nieuw geomon-ei. Open de radar en zoek het.'))
    else regels.push(tt('Hallo! Ik ben Dr. Geo. Ik onderzoek geomon, maar ik heb je hulp nodig.'),
      tt('Vlak bij je ligt een nest met een geomon-ei. Open de radar en zoek het. Loop je met het ei, dan komt het uit!'))
    wolk.textContent = regels.join('\n')
    const knoppen = el('div', 'gmw-begin-knoppen')
    const zoek = knop('', '\u{1F5FA}\uFE0F ' + tt('Open de radar'), () => {
      if (!st.radar) { st = G.zetRadar(st, true); bewaar(); teken() }
      openRadar()
    })
    zoek.dataset.actie = 'zoek-ei'
    const lees = knop('licht', '\u{1F50A}', () => { klank('tik'); const stem = stemDrGeo(); stem.stop(); stem.leesLijst(regels) })
    lees.dataset.actie = 'lees-voor'; lees.setAttribute('aria-label', tt('Lees voor'))
    knoppen.append(zoek, lees)
    if (st.geomon.length) {
      const b = knop('licht', tt('Kies een andere geomon'), () => { st = G.zagOverlijden(G.kiesActief(st, st.geomon[0].id, nu())); bewaar(); teken() })
      b.dataset.actie = 'kies-ander'
      knoppen.append(b)
    }
    const onder = el('div', 'gmw-onder')
    const munt = knop('gmw-munt', '\u{1FA99} ' + (st.munten || 0), () => openTas(false))
    onder.append(munt, maakRadarKnop())
    doos.replaceChildren(veld, wolk, knoppen, onder)
    werkInfoBij()
    zorgRadar()
  }

  // Het nest met het geomon-ei (15 dec 2026, Marcel): vangen lukt altijd
  function eiOntmoeting(waar) {
    if (open && open.isConnected) return
    trilNu([60, 40, 60]); klank('speciaal')
    const laag = el('div', 'gmo'); laag.dataset.geluidAfspelen = '1'; laag.dataset.scherm = 'ei'; laag.dataset.soort = 'ei'
    const kaartEl = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = '\u{1F95A} ' + tt('Je vond een geomon-ei!')
    const plek = el('div', 'gmo-gebied'); plek.textContent = tt('In een nest') + ' · ' + tt(GEBIED_TEKST[waar] || GEBIED_TEKST.onbekend)
    const veld = el('div', 'gmo-veld'); veld.dataset.gebied = GEBIED_ICOON[waar] ? waar : 'onbekend'
    kleedAan(veld, veldGebied(waar), { pos: laatstePos })
    const mon = el('img', 'gmo-mon gmo-ei'); mon.src = G.EI.plaatje; mon.alt = tt('Geomon-ei'); mon.draggable = false
    veld.append(mon)
    const tekst = el('div', 'gmo-tekst'); tekst.textContent = tt('Er zit iets in... het wiebelt! Neem het ei mee.')
    const knoppen = el('div', 'gmo-knoppen een')
    const sluit = () => { laag.remove(); open = null; teken() }
    const vang = knopEl('gmo-knop', '\u{1F3AF} ' + tt('Vangen'), 'vang')
    vang.onclick = async () => {
      vang.disabled = true
      await vangDoos(veld, mon, true)
      st = G.vang(st, 'ei', nu()); bewaar()
      const e = st.geomon.at(-1)
      laag.dataset.uitslag = 'gevangen'; epic('win')
      tekst.textContent = tt('Gevangen! Loop {m} m met het ei, dan komt het uit.', { m: e?.teLopen || G.EI_METERS.eerste })
      const ok = knopEl('gmo-knop', '\u2714 ' + tt('Mooi!'), 'klaar'); ok.onclick = sluit
      knoppen.replaceChildren(ok)
    }
    knoppen.append(vang)
    kaartEl.append(titel, plek, veld, tekst, knoppen)
    laag.append(kaartEl); laag.onclick = e => e.stopPropagation()
    document.body.append(laag); open = laag
  }

  // Lopen met een ei (15 dec 2026): de meters gaan eraf; komt er een uit, dan zie je dat meteen. true = er kwam er een uit
  function loopEieren(meters) {
    if (!st.geomon.some(G.isEiGeomon)) return false
    const r = G.loopMetEieren(st, meters)
    st = r.st; bewaar()
    if (r.uitgekomen.length) { teken(); speelEvoluties(r.uitgekomen.map(u => ({ ...u, uitkomen: true }))); return true }
    werkMetersBij()
    return false
  }

  // ---- de geest van een overleden geomon (bij een kerkhof) ----
  function geest(o) {
    if (!o || (open && open.isConnected)) return false
    const s = G.soort(o.soort), naam = o.naam || soortNaam(s)
    trilNu([30, 80, 30])
    const laag = el('div', 'gmo'); laag.dataset.geluidAfspelen = '1'; laag.dataset.scherm = 'geest'; laag.dataset.soort = o.soort
    const kaartEl = el('div', 'gmo-kaart')
    const titel = el('div', 'gmo-titel'); titel.textContent = '\u{1F47B} ' + tt('De geest van {naam}', { naam })
    let datum = ''
    try { datum = new Date(o.overleden).toLocaleDateString(isEn() ? 'en-GB' : 'nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) } catch (e) {}
    const sub = el('div', 'gmo-gebied'); sub.textContent = '\u{1FAA6} ' + tt('Level {n} · overleden op {datum}', { n: o.level, datum })
    const veld = el('div', 'gmo-veld'); veld.dataset.gebied = 'geest'
    kleedAan(veld, 'kerkhof', { pos: laatstePos })
    const zweef = el('div', 'gmo-geest'), halo = el('div', 'gmo-halo'), img = el('img', 'gmo-geestmon')
    img.src = s.plaatje; img.alt = naam; img.draggable = false
    zweef.append(img, halo); veld.append(zweef)
    const tekst = el('div', 'gmo-tekst'); tekst.textContent = tt('{naam} zweeft rustig rond bij het kerkhof.', { naam })
    const knoppen = el('div', 'gmo-knoppen een')
    const sluit = () => { laag.remove(); open = null }
    const zwaai = knopEl('gmo-knop', '\u{1F44B} ' + tt('Zwaaien'), 'zwaai')
    zwaai.onclick = () => {
      zweef.classList.add('weg'); klank('speciaal')
      tekst.textContent = tt('{naam} zwaait terug en verdwijnt.', { naam })
      const b = knopEl('gmo-knop rustig', tt('Sluiten'), 'klaar'); b.onclick = sluit; knoppen.replaceChildren(b)
    }
    knoppen.append(zwaai)
    kaartEl.append(titel, sub, veld, tekst, knoppen)
    laag.append(kaartEl); laag.onclick = e => e.stopPropagation()
    document.body.append(laag); open = laag
    return true
  }

  let meterEls = null, monEl = null, stemEl = null, statusStemEl = null, veegKant = 0, slaapNu = false, eiEl = null
  // 15 dec 2026 (Marcel): slaapt hij (de Z's bij zijn hoofd: moe, of in zijn hok aan het bijslapen), dan zie je zijn rug
  // en staat hij stil
  function slaaptHij(g) { const z = symboolVoor(g, { inHok: !st.vrij }); return z === 'moe' || z === 'slaapt' }
  function werkMetersBij() {
    const g = G.actieve(st)
    if (!g || !meterEls) return
    if (eiEl && G.isEiGeomon(g)) {                     // 15 dec 2026: het ei: hoe ver nog lopen
      const totaal = g.eiTotaal || G.EI_METERS.nest
      eiEl.vul.style.width = Math.round(100 * (1 - (g.teLopen || 0) / totaal)) + '%'
      eiEl.naam.textContent = '\u{1F95A} ' + tt('Nog {m} m lopen', { m: Math.ceil(g.teLopen || 0) })
      eiEl.vak.dataset.teLopen = String(Math.ceil(g.teLopen || 0))
    }
    for (const [k, el] of Object.entries(meterEls)) {
      const w = Math.round(g[k] ?? 0)
      el.style.width = w + '%'
      el.classList.toggle('laag', k === 'moe' ? w >= G.MOE_GRENS : w < 25)   // Moe loopt andersom: vol = moe
      el.parentElement.title = w + '%'
    }
    const stem = G.stemming(g)
    if (slaaptHij(g) !== slaapNu) { teken(); return }        // valt hij in slaap (of wordt hij wakker): opnieuw tekenen
    monEl.className = 'gmw-mon ' + stem + (slaapNu ? ' slaapt' : '') + (G.isEiGeomon(g) ? ' ei' : '')
    zetSymbool(stemEl, symboolVoor(g, { inHok: !st.vrij }))   // 14 dec 2026: een tekeningetje bij zijn hoofd
    zetVliegjes(doos.querySelector('.gmw-veld:not(.gmw-opslag)'), g)
    if (statusStemEl) { statusStemEl.textContent = stem === 'gewoon' ? '' : tt(STEM_WOORD[stem] || ''); statusStemEl.dataset.stem = stem }
    doos.dataset.stemming = stem
  }

  // ---- Bladeren door je team van 6, en het zevende vakje: de opslag (10 dec 2026, Marcel) ----
  // ◀ ▶ of vegen: door je team (hoogstens 6). Heb je er meer, dan is er een zevende vakje 📦: tik erop en je ziet de rest
  // van je geomon als een lijst. Die slapen: ze hoeven niet verzorgd te worden. Met ⇄ wissel je er een met je team.
  // 12 dec 2026 (Marcel): na de opslag nog een pagina: Dr. Geo (tips, Geopedia, samen spelen). extra = null | 'opslag' | 'drgeo'
  let extra = null
  // 17 dec 2026 (Marcel): de widget blijft even groot, ook bij de doos (opslag) en bij Dr. Geo. We meten hoe hoog hij is
  // bij je geomon en houden die hoogte vast op de andere pagina's (het veld rekt dan mee).
  // Hij wordt nooit kleiner (ook niet bij een ei met één balkje); alleen als het scherm een andere maat krijgt (draaien)
  // meten we opnieuw.
  let vasteHoogte = 0, schermBreed = window.innerWidth
  const houdHoogte = () => {
    if (window.innerWidth !== schermBreed) { schermBreed = window.innerWidth; vasteHoogte = 0; doos.style.minHeight = '' }
    if (vasteHoogte) doos.style.minHeight = vasteHoogte + 'px'
  }
  const meetHoogte = () => {
    houdHoogte()
    requestAnimationFrame(() => { const h = Math.round(doos.getBoundingClientRect().height); if (h > vasteHoogte) { vasteHoogte = h; houdHoogte() } })
  }
  // 18 dec 2026: meet ook meteen als je wegbladert van je geomon. Het meten hierboven wacht op het volgende beeldje
  // (requestAnimationFrame), en dat kwam in de nieuwere Chrome op GitHub soms niet op tijd: dan bleef de hoogte 0.
  let toontGeomon = false
  const meetVoorWeg = () => {
    if (!toontGeomon) return
    toontGeomon = false
    if (window.innerWidth !== schermBreed) return            // ander scherm: houdHoogte meet opnieuw
    const h = Math.round(doos.getBoundingClientRect().height)
    if (h > vasteHoogte) vasteHoogte = h
  }
  // Vegen in een gevecht (10 dec 2026): veeg over jouw geomon (de onderste helft van het veld) naar links of rechts
  const veegInGevecht = (veld, op) => {
    veld.setAttribute('data-geen-swipe', ''); veld.classList.add('veegbaar')
    let x0 = null, y0 = 0
    veld.addEventListener('pointerdown', e => { if (e.isPrimary) { x0 = e.clientX; y0 = e.clientY } })
    veld.addEventListener('pointerup', e => {
      if (x0 === null) return
      const dx = e.clientX - x0, dy = e.clientY - y0, r = veld.getBoundingClientRect()
      const y = y0; x0 = null
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2 || y < r.top + r.height * 0.45) return
      op(dx < 0 ? 1 : -1, e)
    })
    veld.addEventListener('pointercancel', () => { x0 = null })
  }
  // de pagina's op een rij: je team, dan de opslag (als er geomon slapen), dan Dr. Geo
  const paginas = () => [...G.teamVan(st), ...(G.opslagVan(st).length ? ['opslag'] : []), 'drgeo']
  function bladeren(veld, plek) {
    const team = G.teamVan(st), lijst = paginas()
    const n = lijst.length
    if (n < 2) return
    const naar = d => {
      const j = (plek + d + n) % n
      if (j >= team.length) extra = lijst[j]
      else { extra = null; st = G.kiesActief(st, team[j], nu()); bewaar() }
      veegKant = d; teken()
    }
    const pijlen = document.createElement('div'); pijlen.className = 'gmw-pijlen'
    const tel = document.createElement('span'); tel.textContent = plek >= team.length ? (lijst[plek] === 'drgeo' ? '\u{1F9D1}\u200D\u{1F52C}' : '\u{1F4E6}') : (plek + 1) + '/' + team.length
    const terug = knop('', '◀', () => naar(-1)); terug.dataset.pijl = 'terug'
    const verder = knop('', '▶', () => naar(1)); verder.dataset.pijl = 'verder'
    pijlen.append(terug, tel, verder)
    veld.append(pijlen)
    // Vegen (2 dec 2026, Marcel): naar links = de volgende geomon, naar rechts = de vorige.
    // data-geen-swipe: dan gaat swipe.js niet naar een andere pagina.
    veld.setAttribute('data-geen-swipe', ''); veld.classList.add('veegbaar')
    let x0 = null, y0 = 0, geveegd = false
    veld.addEventListener('pointerdown', e => { if (e.isPrimary) { x0 = e.clientX; y0 = e.clientY; geveegd = false } })
    veld.addEventListener('pointerup', e => {
      if (x0 === null) return
      const dx = e.clientX - x0, dy = e.clientY - y0
      x0 = null
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return
      geveegd = true
      naar(dx < 0 ? 1 : -1)
    })
    veld.addEventListener('pointercancel', () => { x0 = null })
    veld.addEventListener('click', e => { if (geveegd) { e.stopPropagation(); geveegd = false } }, true)
  }
  function tekenOpslagPagina() {
    const rest = G.opslagVan(st)
    doos.dataset.modus = 'opslag'
    const veld = document.createElement('div'); veld.className = 'gmw-veld hok gmw-opslag'
    // 12 dec 2026 (Marcel): de opslag is een kartonnen verhuisdoos (zijn plaatje), met een briefje erop
    const b = knop('gmw-opslagknop', '', () => openOpslag()); b.dataset.knop = 'opslag'
    const vak = el('div', 'gmw-doosvak')
    const pl = el('img', 'gmw-doosplaatje'); pl.src = OPSLAG_DOOS; pl.alt = ''; pl.draggable = false
    const briefje = el('div', 'gmw-briefje')
    const t = el('div', 'gmw-opslagtekst'); t.textContent = tt('Opslag: {n} geomon', { n: rest.length })
    const t2 = el('div', 'gmw-opslagklein'); t2.textContent = tt('Ze slapen. Tik om ze te bekijken.')
    briefje.append(t, t2)
    vak.append(pl, briefje)
    b.append(vak)
    veld.append(b)
    if (veegKant) { b.classList.add(veegKant > 0 ? 'van-rechts' : 'van-links'); veegKant = 0 }
    bladeren(veld, G.teamVan(st).length)
    const onder = el('div', 'gmw-onder')
    onder.append(knop('gmw-munt', '\u{1FA99} ' + (st.munten || 0), () => openTas(false)), maakRadarKnop())
    doos.replaceChildren(veld, onder)
    werkInfoBij(); zorgRadar()
  }
  function openOpslag() {
    if (open && open.isConnected) return
    const laag = el('div', 'gmo'); laag.dataset.scherm = 'opslag'
    const kaartEl = el('div', 'gmo-kaart')
    const sluit = () => { laag.remove(); open = null; teken() }
    const rij = (g, knopTekst, op, data) => {
      const b = el('button', 'gmg-kandidaat'); b.type = 'button'; b.dataset.id = g.id; if (data) b.dataset.knop = data
      const pl = el('img'); pl.src = G.soort(g.soort).plaatje; pl.alt = ''; pl.draggable = false
      const nm = el('b'); nm.textContent = (g.naam || soortNaam(G.soort(g.soort))) + ' · Lv ' + (g.level || 1)
      const r = el('span'); r.textContent = knopTekst
      b.append(pl, nm, r); b.onclick = op
      return b
    }
    const lijstScherm = () => {
      const titel = el('div', 'gmo-titel'); titel.textContent = '\u{1F4E6} ' + tt('Opslag')
      const sub = el('div', 'gmo-gebied'); sub.textContent = tt('Deze geomon slapen: ze krijgen geen honger. Je team van 6 gaat mee naar buiten.')
      const lijst = el('div', 'gmg-kies gmw-opslaglijst')
      for (const g of G.opslagVan(st)) lijst.append(rij(g, '⇄ ' + tt('In je team'), () => kiesUit(g), 'inteam'))
      const k = knopEl('gmo-knop', tt('Sluiten'), 'sluit'); k.onclick = sluit
      kaartEl.replaceChildren(titel, sub, lijst, k)
    }
    const kiesUit = inG => {
      klank('tik')
      const titel = el('div', 'gmo-titel'); titel.textContent = tt('Wie gaat er naar de opslag?')
      const sub = el('div', 'gmo-gebied'); sub.textContent = tt('{naam} komt in je team.', { naam: inG.naam || soortNaam(G.soort(inG.soort)) })
      const lijst = el('div', 'gmg-kies gmw-opslaglijst')
      for (const g of G.teamGeomon(st)) lijst.append(rij(g, '\u{1F4E6}', () => {
        st = G.wisselTeam(st, g.id, inG.id, nu()); bewaar(); klank('pop'); lijstScherm()
      }, 'uit'))
      const k = knopEl('gmo-knop rustig', tt('Terug'), 'terug'); k.onclick = lijstScherm
      kaartEl.replaceChildren(titel, sub, lijst, k)
    }
    lijstScherm()
    laag.append(kaartEl); laag.onclick = e => { if (e.target === laag) sluit() }
    document.body.append(laag); open = laag
  }

  // Het wolkje met de verzorging (Marcels ontwerp): ❤️ Liefde, 💩 Opruimen, 🍗 Voeren, 🎾 Spelen. Zit je geomon in zijn
  // verblijf, dan laat je hem eerst vrij (verzorgen kan alleen als hij vrij is).
  // 15 dec 2026 (Marcel): je hoort je geomon alleen op Home, niet terwijl je een spel speelt (dan is hij stil)
  const dierGeluid = (soort, opties) => { if (speeltSpel()) return; import('./geomongeluid.js?v=3').then(m => m.speelDier(soort, opties)).catch(() => {}) }
  const effectGeluid = (naam, opties) => { if (speeltSpel()) return; import('./geomongeluid.js?v=3').then(m => m.speelEffect(naam, opties)).catch(() => {}) }
  // De geluidjes die vanzelf komen (gesnurk, vliegjes, maag): alleen als je op Home naar je geomon kijkt. Niet als er een
  // spel (of iets anders) over hem heen staat, niet als hij ingeklapt is en niet net nadat je een andere widget gebruikte.
  const magVanzelfGeluid = () => {
    if (dicht || speeltSpel() || Date.now() < andereWidgetTot) return false
    const pagina = document.body?.dataset?.fibroPage
    if (pagina && pagina !== 'home') return false
    const r = doos.getBoundingClientRect()
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return false
    if (!document.elementFromPoint) return true
    // een paar punten in het stuk van de widget dat op het scherm staat (de menubalk onderaan mag een stukje bedekken)
    const boven = Math.max(r.top, 0), onder = Math.min(r.bottom, innerHeight)
    const links = Math.max(r.left, 0), rechts = Math.min(r.right, innerWidth)
    for (const fy of [0.25, 0.5, 0.75]) for (const fx of [0.3, 0.7]) {
      const e = document.elementFromPoint(links + (rechts - links) * fx, boven + (onder - boven) * fy)
      if (e && (doos.contains(e) || e.closest?.('.gmw-menu'))) return true
    }
    return false
  }
  // 10 dec 2026 (Marcel): heel vies = vliegjes om hem heen (en je hoort ze); heel erge honger = zijn maag knort;
  // schoonmaken = water en bubbels over hem heen
  const HEEL_VIES = 20, HEEL_HONGER = 15
  function zetVliegjes(veld, g) {
    const vies = (g?.schoon ?? 100) < HEEL_VIES
    let zw = veld?.querySelector(':scope > .gmw-vliegjes')
    if (!veld || vies === Boolean(zw)) return
    if (!vies) { zw.remove(); return }
    zw = el('div', 'gmw-vliegjes'); zw.setAttribute('aria-hidden', 'true')
    for (let i = 0; i < 4; i++) { const v = el('span', 'gmw-vlieg'); v.textContent = '\u{1FAB0}'; v.style.setProperty('--i', i); zw.append(v) }
    veld.append(zw)
  }
  function wasAnimatie(veld) {
    if (!veld) return
    veld.querySelector('.gmw-was')?.remove()
    const w = el('div', 'gmw-was'); w.setAttribute('aria-hidden', 'true')
    for (let i = 0; i < 12; i++) {
      const b = el('span', 'gmw-bel')
      b.style.setProperty('--x', (8 + Math.random() * 84).toFixed(0) + '%'); b.style.setProperty('--d', (Math.random() * 0.7).toFixed(2) + 's')
      b.style.setProperty('--s', (10 + Math.random() * 16).toFixed(0) + 'px'); w.append(b)
    }
    veld.append(w); effectGeluid('water'); setTimeout(() => w.remove(), 2200)
  }
  // af en toe (elke 25 s, alleen als de widget te zien is): de vliegjes zoemen of de maag knort
  const geluidKlok = setInterval(() => {
    if (!doos.isConnected) { clearInterval(geluidKlok); return }
    if (document.visibilityState === 'hidden' || (open && open.isConnected) || doos.dataset.modus === 'opslag') return
    if (!magVanzelfGeluid()) return
    const g = G.actieve(st); if (!g) return
    if (g.schoon < HEEL_VIES) effectGeluid('vliegjes', { luid: 0.35 })
    else if (g.buik < HEEL_HONGER) effectGeluid('maag')
  }, 25000)
  // 14 dec 2026 (Marcel): slaapt hij (moe), dan snurkt hij (elke 7 s, alleen als de widget te zien is)
  const snurkKlok = setInterval(() => {
    if (!doos.isConnected) { clearInterval(snurkKlok); return }
    if (!slaapNu || document.visibilityState === 'hidden' || (open && open.isConnected) || extra) return
    if (!magVanzelfGeluid()) return
    effectGeluid('snurk', { luid: 0.45 })
  }, 7000)
  // ---- 🎾 Spelen: penalty's schieten (14 dec 2026, Marcel; geomonpenalty.js) ----
  // Eerst kies je de woonkamer of de achtertuin; dan schiet jij vijf keer en duikt je geomon. Na afloop (of als je stopt
  // na minstens één schot): G.naPenalty (de tuin = blijer, maar viezer).
  function speelPenalty() {
    if (open && open.isConnected) return
    const g = G.actieve(st); if (!g) return
    const s = G.soort(g.soort), naam = g.naam || soortNaam(s)
    laadGeluidAlvast?.()
    import('./geomonpenalty.js?v=2').then(P => {
      const dicht = () => { open = null; teken() }
      // 14 dec 2026 (Marcel): onder Spelen ook ⚔️ Oefengevecht (twee van je eigen geomon, in het park; ze worden er blij van)
      const kunnen = G.teamGeomon(st).filter(x => G.kanOefenen(st, x)).length
      const oefen = { data: 'oefenen', tekst: '\u2694\uFE0F ' + tt('Oefengevecht'), uitleg: tt('Twee van je geomon tegen elkaar, in het park'),
        uit: kunnen >= 2 ? null : tt('Daarvoor heb je twee geomon nodig die geen honger hebben.'),
        op: () => { open = null; oefenGevecht('park') } }
      open = P.kiesPlek({ tt, opDicht: dicht, titel: '\u{1F3BE} ' + tt('Spelen'), extra: [oefen], opKies: plek => {
        klank('tik')
        open = P.openPenalty({ plek, mon: s, naam, tt, klank, tril: trilNu, dierGeluid: () => dierGeluid(g.soort),
          opKlaar: pl => { st = G.naPenalty(st, pl, nu()); bewaar() },
          opDicht: dicht, opNieuw: l => { open = l },
          snel: Boolean(window.__geomonSnel), rnd: () => (window.__geomonPenaltyKeeper || Math.random)() })   // proef435: vaste keuzes
      } })
    }).catch(() => {})
  }
  function verzorgMenu(veld, sprong) {
    const m = el('div', 'gmw-menu'); m.setAttribute('role', 'menu')
    const vraag = el('div', 'gmw-menuvraag'); vraag.textContent = tt('Wat wil je doen?')
    const rij = el('div', 'gmw-menurij')
    for (const [actie, icoon, naam] of [['liefde', '\u2764\uFE0F', 'Liefde'], ['opruimen', '\u{1F4A9}', 'Opruimen'], ['voeren', '\u{1F357}', 'Voeren'],
      ['spelen', '\u{1F3BE}', 'Spelen'], ['tas', '\u{1F392}', 'Tas']]) {
      const b = knop('gmw-menuknop', '', () => {
        m.sluit()
        if (actie === 'tas') { openTas(false); return }         // je tas: kijken wat erin zit (je geomon blijft waar hij is)
        if (!st.vrij) { st = G.zetVrij(st, true, nu()); bewaar(); teken() }
        if (actie === 'voeren') { openTas(true); return }
        if (actie === 'spelen') { speelPenalty(); return }   // 14 dec 2026 (Marcel): 🎾 Spelen = penalty's schieten
        st = G.verzorg(st, actie === 'opruimen' ? 'borstelen' : actie, nu()); bewaar()
        const v = doos.querySelector('.gmw-veld'), sp = doos.querySelector('.gmw-sprong')
        if (sp) hop(sp)
        if (v) zweef(v, actie === 'liefde' ? '\u2764\uFE0F' : ZWEEF[actie === 'opruimen' ? 'borstelen' : actie])
        if (actie === 'opruimen') wasAnimatie(v)
        klank(actie === 'liefde' ? 'pop' : 'tik'); werkMetersBij()
      })
      b.dataset.actie = actie; b.setAttribute('role', 'menuitem')
      const ic = el('span', 'gmw-menuicoon'); ic.textContent = icoon
      const t = el('span'); t.textContent = tt(naam)
      b.append(ic, t); rij.append(b)
    }
    m.append(vraag, rij)
    m.onclick = e => e.stopPropagation()
    // 10 dec 2026 (Marcel): het wolkje staat bóven je geomon (die blijft even groot) en mag boven de widget uitsteken.
    // Het hangt daarom los op de pagina (position: fixed), met de punt naar het hoofd van je geomon.
    let klok = null
    const weg = e => { if (!m.contains(e.target) && !sprong.contains(e.target)) m.sluit() }
    const opScroll = () => m.pas()                         // scrollt de pagina, dan schuift het wolkje mee
    m.sluit = () => {
      clearTimeout(klok); document.removeEventListener('pointerdown', weg, true); window.removeEventListener('scroll', opScroll, true)
      m.remove()
    }
    m.pas = () => {
      if (!m.isConnected) return
      if (!sprong.isConnected) { m.sluit(); return }
      const mon = sprong.querySelector('.gmw-mon') || sprong, r = mon.getBoundingClientRect()
      // waar begint je geomon echt (het plaatje heeft lucht bovenaan): ongeveer 12% van boven
      const kop = r.top + r.height * 0.12, midden = r.left + r.width / 2
      const b = m.offsetWidth, h = m.offsetHeight, rand = 8
      const links = Math.max(rand, Math.min(window.innerWidth - b - rand, midden - b / 2))
      const boven = Math.max(rand, kop - h - 12)
      m.style.left = links + 'px'; m.style.top = boven + 'px'
      m.style.setProperty('--punt', Math.max(18, Math.min(b - 18, midden - links)) + 'px')
    }
    setTimeout(() => { document.addEventListener('pointerdown', weg, true); window.addEventListener('scroll', opScroll, true) }, 0)
    setTimeout(m.pas, 300)
    klok = setTimeout(() => m.sluit(), 8000)
    return m
  }

  // ---- Dr. Geo (12 dec 2026, Marcel): na de opslag. Tips, de Geopedia en samen spelen ----
  function tekenDrGeoPagina() {
    doos.dataset.modus = 'drgeo'
    const veld = el('div', 'gmw-veld gmw-drgeo')
    const foto = el('img', 'gmw-drgeo-foto'); foto.src = DR_GEO; foto.alt = 'Dr. Geo'; foto.draggable = false
    const bord = el('div', 'gmw-drgeo-bord'); bord.textContent = 'DR. GEO'
    const rij = el('div', 'gmw-drgeo-knoppen')
    const grote = (data, icoon, titel, onder, op, kleur = '') => {
      const b = knop('gmw-drgeo-knop' + kleur, '', op); b.dataset.knop = data
      const i = el('span', 'gmw-drgeo-icoon'); i.textContent = icoon
      const w = el('span', 'gmw-drgeo-woord'), t = el('b'), o = el('small')
      t.textContent = titel; o.textContent = onder; w.append(t, o); b.append(i, w)
      return b
    }
    rij.append(
      grote('geopedia', '\u{1F4D6}', tt('Geopedia'), tt('Alle geomon'), () => openGeopedia()),
      grote('tips', '\u{1F4A1}', tt('Handige tips'), tt('Van Dr. Geo'), () => openTips()),
      grote('samen', '\u{1F465}', tt('Samen spelen'), tt('Met vrienden'), () => openSamenSpelen(), ' oranje'))
    veld.append(foto, bord, rij)
    if (veegKant) { veld.classList.add(veegKant > 0 ? 'van-rechts' : 'van-links'); veegKant = 0 }
    bladeren(veld, paginas().indexOf('drgeo'))
    const onder = el('div', 'gmw-onder')
    onder.append(knop('gmw-munt', '\u{1FA99} ' + (st.munten || 0), () => openTas(false)), maakRadarKnop())
    doos.replaceChildren(veld, onder)
    werkInfoBij(); zorgRadar()
  }
  // een venster van Dr. Geo: kop met zijn gezicht, inhoud, en Sluiten
  function drGeoVenster(scherm, titel, inhoud, { opDicht = null } = {}) {
    if (open && open.isConnected) return null
    const laag = el('div', 'gmo gmo-drgeo'); laag.dataset.scherm = scherm
    const kaartEl = el('div', 'gmo-kaart')
    const sluit = () => { opDicht?.(); laag.remove(); open = null }
    const kop = el('div', 'gmo-drgeo-kop')
    const gezicht = el('img'); gezicht.src = DR_GEO; gezicht.alt = ''; gezicht.draggable = false
    const t = el('div', 'gmo-titel'); t.textContent = titel
    kop.append(gezicht, t)
    const k = knopEl('gmo-knop', tt('Sluiten'), 'sluit'); k.onclick = sluit
    const knoppen = el('div', 'gmo-knoppen een'); knoppen.append(k)
    kaartEl.append(kop, inhoud, knoppen)
    laag.append(kaartEl); laag.onclick = e => { if (e.target === laag) sluit() }
    document.body.append(laag); open = laag
    return { laag, sluit }
  }
  function openGeopedia() {
    const { gezien, gevangen } = G.pediaVan(st)
    const inhoud = el('div', 'gmo-pedia')
    const tel = el('div', 'gmo-pedia-tel'); tel.textContent = tt('{g} van de {n} soorten gevangen · {z} gezien', { g: gevangen.size, n: G.SOORTEN.length, z: gezien.size })
    const lijst = el('div', 'gmo-pedia-lijst')
    G.SOORTEN.forEach((so, i) => {
      const kaart = el('div', 'gmo-pedia-kaart'); kaart.dataset.soort = so.id
      const stand = gevangen.has(so.id) ? 'gevangen' : gezien.has(so.id) ? 'gezien' : 'onbekend'
      kaart.dataset.stand = stand
      const nr = el('span', 'gmo-pedia-nr'); nr.textContent = '#' + String(i + 1).padStart(3, '0')
      const pl = el('img'); pl.src = so.plaatje; pl.alt = ''; pl.draggable = false
      const naam = el('b'); naam.textContent = stand === 'onbekend' ? '???' : soortNaam(so)
      const info = el('small')
      const type = V.TYPES[V.TYPE_VAN[so.id]]
      if (stand === 'onbekend') info.textContent = tt('Nog niet gezien')
      else {
        const regels = []
        if (type) regels.push(type.icoon + ' ' + typeNaam(type))
        regels.push((GEBIED_ICOON[so.gebied] || '\u{1F30D}') + ' ' + tt(so.gebied === 'overal' ? 'Overal (zeldzaam)' : GEBIED_TEKST[so.gebied] || GEBIED_TEKST.onbekend))
        const e = so.evolueert && G.soort(so.evolueert.naar)
        if (e && stand === 'gevangen') regels.push('\u2728 ' + tt('Wordt {naam} op level {n}', { naam: gevangen.has(e.id) || gezien.has(e.id) ? soortNaam(e) : '???', n: so.evolueert.level }))
        if (so.van) regels.push('\u{1F501} ' + tt('Uit {naam}', { naam: soortNaam(G.soort(so.van)) }))
        info.textContent = regels.join('\n')
      }
      const badge = el('span', 'gmo-pedia-badge'); badge.textContent = stand === 'gevangen' ? '\u{1F4E6} ' + tt('Gevangen') : stand === 'gezien' ? '\u{1F440} ' + tt('Gezien') : ''
      kaart.append(nr, pl, naam, info, badge)
      lijst.append(kaart)
    })
    inhoud.append(tel, lijst)
    drGeoVenster('geopedia', '\u{1F4D6} ' + tt('Geopedia'), inhoud)
  }
  // 14 dec 2026 (Marcel): Dr. Geo leest zijn tips voor, met een passende stem (voorlezer.js: rustig, wat laag, een man).
  // 🔊 Lees voor = de groet en alle tips na elkaar (de tip die hij voorleest licht op); 🔊 bij een tip = alleen die.
  let drGeoStem = null
  const stemDrGeo = () => (drGeoStem ||= maakVoorlezer({ taal: window.T?.locale || 'nl-NL', karakter: KARAKTERS.drgeo }))
  function openTips() {
    const inhoud = el('div', 'gmo-tips')
    const intro = el('p', 'gmo-tips-intro'); intro.textContent = tt('Hallo, ik ben Dr. Geo! Ik onderzoek geomon al mijn hele leven. Dit zijn mijn beste tips:')
    const lijst = el('ol', 'gmo-tips-lijst')
    const stem = stemDrGeo()
    const regels = [intro]
    const teksten = [intro.textContent]
    let venster = null
    const zetLezen = i => {
      regels.forEach((r, k) => r.classList.toggle('leest', k === i))
      venster?.laag.querySelector('.gmo-drgeo-kop')?.classList.toggle('praat', i >= 0)
      if (i >= 0) { try { regels[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }) } catch (e) {} }
      if (alles) { alles.dataset.stand = i >= 0 ? 'leest' : 'stil'; alles.textContent = i >= 0 ? '\u23F9\uFE0F ' + tt('Stop') : '\u{1F50A} ' + tt('Lees voor') }
    }
    DR_GEO_TIPS.forEach(([icoon, tekst], n) => {
      const li = el('li'); const i = el('span'); i.textContent = icoon; const t = el('span'); t.textContent = tt(tekst); li.append(i, t)
      if (stem.beschikbaar) {
        const k = el('button', 'gmo-tip-stem'); k.type = 'button'; k.dataset.knop = 'tip-voorlezen'; k.textContent = '\u{1F50A}'
        k.setAttribute('aria-label', tt('Lees voor'))
        k.onclick = () => { klank('tik'); stem.stop(); stem.leesLijst([t.textContent], { opRegel: x => zetLezen(x < 0 ? -1 : n + 1) }) }
        li.append(k)
      }
      regels.push(li); teksten.push(t.textContent); lijst.append(li)
    })
    let alles = null
    if (stem.beschikbaar) {
      alles = el('button', 'gmo-knop gmo-tips-voorlezen'); alles.type = 'button'; alles.dataset.knop = 'voorlezen'
      alles.onclick = () => {
        klank('tik')
        if (alles.dataset.stand === 'leest') { stem.stop(); zetLezen(-1); return }
        stem.leesLijst(teksten, { opRegel: zetLezen })
      }
      zetLezen(-1)
      inhoud.append(alles)
    }
    inhoud.append(intro, lijst)
    venster = drGeoVenster('tips', '\u{1F4A1} ' + tt('Handige tips'), inhoud, { opDicht: () => stem.stop() })
  }
  function openSamenSpelen() {
    const inhoud = el('div', 'gmo-samen')
    const intro = el('p', 'gmo-tips-intro'); intro.textContent = tt('Samen is het leuker! Kies hoe je met je vrienden speelt:')
    const keuze = (data, icoon, titel, uitleg, op) => {
      const b = el('button', 'gmo-samen-keuze'); b.type = 'button'; b.dataset.knop = data
      const i = el('span', 'gmo-samen-icoon'); i.textContent = icoon
      const w = el('span'), t = el('b'), u = el('small'); t.textContent = titel; u.textContent = uitleg; w.append(t, u)
      b.append(i, w); b.onclick = op; return b
    }
    let v = null
    const lopen = keuze('samen-lopen', '\u{1F465}', '', '', () => {
      st = G.zetSamen(st, !st.samen); bewaar(); zorgSamen(); zetLopen()
    })
    const zetLopen = () => {
      lopen.querySelector('b').textContent = tt('Samen lopen') + ': ' + (st.samen ? tt('aan') : tt('uit'))
      lopen.querySelector('small').textContent = tt('Is een vriend die ook Geomon speelt bij je (± 25 m), dan zien jullie dezelfde signalen en vechten jullie samen. Je plek zelf ziet niemand.')
      lopen.classList.toggle('aan', Boolean(st.samen)); lopen.setAttribute('aria-pressed', String(Boolean(st.samen)))
    }
    zetLopen()
    const arenaB = keuze('arena', '\u2694\uFE0F', tt('Geomon Arena'), tt('Laat je geomon vechten tegen die van een vriend, of ruil geomon met elkaar.'), () => {
      v?.sluit()
      import('./titelscherm.js?v=109').then(m => m.openSpelMetTitel('geomonarena', 'spel.html?spel=geomonarena')).catch(() => { location.href = 'spel.html?spel=geomonarena' })
    })
    inhoud.append(intro, lopen, arenaB)
    v = drGeoVenster('samen', '\u{1F465} ' + tt('Samen spelen'), inhoud)
  }

  // 16 dec 2026 (Marcel): kies een verblijf voor deze geomon (G.VERBLIJVEN)
  function kiesVerblijf(veld, g) {
    veld.querySelector('.gmw-verblijfkeuze')?.remove()
    const k = el('div', 'gmw-verblijfkeuze'); k.onclick = e => e.stopPropagation()
    const kop = el('h4'); kop.textContent = '\u{1F3E0} ' + tt('Kies een verblijf voor {naam}', { naam: g.naam || soortNaam(G.soort(g.soort)) })
    const rij = el('div', 'rij'), nu = G.verblijfVan(g).id
    for (const v of G.VERBLIJVEN) {
      const b = el('button', v.id === nu ? 'aan' : ''); b.type = 'button'; b.dataset.verblijf = v.id
      const i = el('img'); i.src = G.verblijfPlaatje(v, 'achter'); i.alt = ''
      const n = el('span'); n.textContent = isEn() ? v.naamEn : v.naam
      b.append(i, n)
      b.onclick = e => { e.stopPropagation(); st = G.zetVerblijf(st, g.id, v.id); bewaar(); teken() }
      rij.append(b)
    }
    const dicht = el('button', 'dicht'); dicht.type = 'button'; dicht.textContent = tt('Sluiten'); dicht.onclick = e => { e.stopPropagation(); k.remove() }
    k.append(kop, rij, dicht); veld.append(k)
  }

  function teken(net = false) {
    laadGeluidAlvast()
    meetVoorWeg()
    const g = G.actieve(st)
    if (!g) { houdHoogte(); leegHok(); return }                    // 15 dec 2026: nog geen (of geen levende) geomon: Dr. Geo en het nest
    if (extra === 'opslag' && G.opslagVan(st).length) { houdHoogte(); tekenOpslagPagina(); return }   // 10 dec 2026: het zevende vakje
    if (extra === 'drgeo') { houdHoogte(); tekenDrGeoPagina(); return }                              // 12 dec 2026: Dr. Geo
    extra = null
    const s = G.soort(g.soort)
    doos.dataset.modus = st.vrij ? 'vrij' : 'verblijf'
    const veld = document.createElement('div'); veld.className = 'gmw-veld' + (st.vrij ? '' : ' hok')
    const sprong = document.createElement('div'); sprong.className = 'gmw-sprong'
    // 14 dec 2026 (Marcel): moe = hij slaapt: je ziet zijn rug, hij staat stil (ook de kip zweeft dan niet) en hij snurkt
    slaapNu = slaaptHij(g)
    monEl = document.createElement('img'); monEl.alt = g.naam || soortNaam(s); monEl.src = G.plaatjeVan(s, slaapNu ? 'achter' : 'voor'); monEl.draggable = false
    monEl.dataset.houding = slaapNu ? 'achter' : 'voor'
    if (G.isEiGeomon(g)) monEl.classList.add('ei')
    if (slaapNu) sprong.append(monEl)
    else if (G.zweeftIn(s, 'voor')) { const b = document.createElement('div'); b.className = 'gmw-ballon zweeft'; b.append(monEl); sprong.append(b); mediteer(monEl, b, s) }   // de kip zweeft; Yogi mediteert (6 dec 2026)
    else sprong.append(monEl)
    stemEl = document.createElement('div'); stemEl.className = 'gmw-stem gms-vak'
    const lv = document.createElement('div'); lv.className = 'gmw-lv'; lv.textContent = 'Lv ' + (g.level || 1)
    lv.title = tt('{xp} van {nodig} ervaring naar level {n}', { xp: g.xp || 0, nodig: G.xpNodig(g.level || 1), n: (g.level || 1) + 1 })
    const evo = G.volgendeEvolutie(g.soort)          // 9 dec 2026: wanneer hij evolueert
    if (evo) { lv.title += ' · ' + tt('Evolueert op level {n}', { n: evo.level }); lv.dataset.evolueert = String(evo.level) }
    const teller = knop('gmw-teller', '\u{1F3C6} ' + tellerTotaal(), () => openScorebord()); teller.dataset.knop = 'teller'
    teller.title = tellerTekst(); teller.setAttribute('aria-label', tt('Scorebord') + ': ' + tellerTekst())
    // 16 dec 2026 (Marcel): het verblijf van deze geomon (elke geomon kan in elk verblijf)
    const vb = G.verblijfVan(g)
    veld.classList.add('met-verblijf'); veld.dataset.verblijf = vb.id
    const thuis = el('div', 'gmw-thuis')
    thuis.style.setProperty('--voet', vb.voet.onder + '%'); thuis.style.setProperty('--breed', vb.voet.breed + '%')
    // 17 dec 2026 (Marcel): het verblijf staat midden op de vloer van de kamer, niet tegen de muur: iets kleiner, en zo
    // geschoven dat de onderkant (voet) net boven de onderrand van het veld staat
    // (vrij: kleiner en verder naar achteren, maar nog op de vloer; je geomon staat ervoor)
    const [maat, vloer] = st.vrij ? [62, 20] : [82, 5]
    thuis.style.height = maat + '%'; thuis.style.bottom = (vloer - vb.voet.onder * maat / 100) + '%'
    const achterEl = el('img', 'gmw-achterstuk'); achterEl.src = G.verblijfPlaatje(vb, 'achter'); achterEl.alt = ''; achterEl.draggable = false
    thuis.append(achterEl)
    if (!st.vrij) {
      // de plaatjes van de geomon hebben een randje lucht (~7% boven en onder): daarom iets groter en iets lager
      const h = vb.zit.hoogte / 0.86
      sprong.style.height = h + '%'; sprong.style.bottom = (vb.zit.onder - h * 0.07) + '%'
      const voorEl = el('img', 'gmw-voorstuk'); voorEl.src = G.verblijfPlaatje(vb, 'voor'); voorEl.alt = ''; voorEl.draggable = false
      thuis.append(sprong, voorEl)
      // een onzichtbare kopie op de oude plek, zodat het veld net zo hoog blijft als vrij
      const maat = el('div', 'gmw-maat'); const mi = monEl.cloneNode(); mi.alt = ''; maat.append(mi)
      veld.append(maat, thuis, stemEl, lv, teller)
    } else veld.append(thuis, sprong, stemEl, lv, teller)
    if (veegKant) { sprong.classList.add(veegKant > 0 ? 'van-rechts' : 'van-links'); veegKant = 0 }
    const uren = G.urenTotOverlijden(g, nu())
    if (uren !== null) {
      const w = document.createElement('div'); w.className = 'gmw-gevaar'
      w.textContent = '\u26A0\uFE0F ' + (uren > 48
        ? tt('{naam} heeft honger! Nog {d} dagen om hem eten te geven.', { naam: g.naam || soortNaam(s), d: Math.ceil(uren / 24) })
        : tt('{naam} heeft al lang geen eten gehad! Nog {u} uur om hem te redden.', { naam: g.naam || soortNaam(s), u: Math.max(1, Math.ceil(uren)) }))
      veld.append(w)
    }
    radarDelen(veld)
    bladeren(veld, G.teamVan(st).indexOf(g.id))
    // 10 dec 2026 (Marcel): tik op je geomon = zijn geluidje, en een wolkje "Wat wil je doen?" met de verzorging
    sprong.onclick = e => {
      e.stopPropagation()
      if (G.isEiGeomon(g)) {                                    // 15 dec 2026: het ei wiebelt; geen verzorging nodig
        sprong.classList.remove('wiebel'); void sprong.offsetWidth; sprong.classList.add('wiebel'); trilNu(30)
        meld('\u{1F95A} ' + tt('Loop nog {m} m, dan komt het ei uit!', { m: Math.ceil(g.teLopen || 0) }))
        return
      }
      if (slaapNu) effectGeluid('snurk')                       // hij slaapt: geen sprongetje, wel gesnurk
      else {
        hop(sprong); dierGeluid(g.soort)
        if (g.buik < HEEL_HONGER) setTimeout(() => effectGeluid('maag'), 700)
        else if (g.schoon < HEEL_VIES) setTimeout(() => effectGeluid('vliegjes', { luid: 0.4 }), 600)
      }
      const open = document.querySelector('.gmw-menu')
      if (open) { open.sluit(); return }
      const menu = verzorgMenu(veld, sprong); document.body.append(menu); menu.pas()
    }

    // 10 dec 2026 (Marcel): het statusbord (zoals in een tamagotchi-spel): bovenaan de naam, het level en hoe hij zich
    // voelt; daaronder vier balken met een naam: Blij (groen), Buik (rood), Schoon (blauw), Leven (geel).
    const meters = document.createElement('div'); meters.className = 'gmw-meters gmw-status'
    const kop = el('div', 'gmw-statuskop')
    const kNaam = el('span', 'gmw-statusnaam'); kNaam.textContent = g.naam || soortNaam(s)
    const kLv = el('span', 'gmw-statuslv'); kLv.textContent = tt('Lv') + ' ' + (g.level || 1)
    statusStemEl = el('span', 'gmw-statusstem')
    kop.append(kNaam, kLv, statusStemEl); meters.append(kop)
    meterEls = {}; eiEl = null
    if (G.isEiGeomon(g)) {                             // 15 dec 2026: een ei heeft maar één balkje: hoe ver nog lopen
      const m = el('div', 'gmw-meter gmw-eibalk'); m.dataset.meter = 'ei'
      const i = el('span', 'gmw-meternaam'), balk = el('div', 'gmw-balk'), v = el('div', 'gmw-vul')
      balk.append(v); m.append(i, balk); meters.append(m)
      eiEl = { vak: m, vul: v, naam: i }
    }
    for (const [k, naam] of (G.isEiGeomon(g) ? [] : [['blij', 'Blij'], ['buik', 'Buik'], ['schoon', 'Schoon'], ['moe', 'Moe'], ['leven', 'Leven']])) {   // 14 dec 2026: Moe
      const m = document.createElement('div'); m.className = 'gmw-meter'; m.dataset.meter = k
      const i = document.createElement('span'); i.className = 'gmw-meternaam'; i.textContent = tt(naam)
      const balk = document.createElement('div'); balk.className = 'gmw-balk'
      const v = document.createElement('div'); v.className = 'gmw-vul'
      balk.append(v); m.append(i, balk); meters.append(m)
      meterEls[k] = v
    }

    // 10 dec 2026 (Marcel): geen knoppen Voeren/Borstelen/Spelen/Tas meer onder de widget: alles zit in het wolkje als je
    // op je geomon tikt
    const delen = [veld, meters]

    const onder = document.createElement('div'); onder.className = 'gmw-onder'
    const wissel = document.createElement('div'); wissel.className = 'gmw-wissel'
    const zet = vrij => { if (st.vrij === vrij) return; st = G.zetVrij(st, vrij, nu()); bewaar(); teken() }
    // 16 dec 2026 (Marcel): tik je op Verblijf terwijl hij er al in zit, dan kies je een ander verblijf
    const hokKnop = knop(st.vrij ? '' : 'aan', '\u{1F3E0} ' + tt('Verblijf'), () => (st.vrij ? zet(false) : kiesVerblijf(veld, g)))
    hokKnop.dataset.modus = 'verblijf'; hokKnop.title = tt('Tik nog een keer om een ander verblijf te kiezen')
    const vrijKnop = knop(st.vrij ? 'aan' : '', '\u{1F33F} ' + tt('Vrij'), () => zet(true)); vrijKnop.dataset.modus = 'vrij'
    wissel.append(hokKnop, vrijKnop)
    const radar = maakRadarKnop()
    const munt = knop('gmw-munt', '\u{1FA99} ' + (st.munten || 0), () => openTas(false)); munt.title = tt('Je munten en je tas')
    onder.append(wissel, munt, radar)
    delen.push(onder)
    doos.replaceChildren(...delen)
    werkMetersBij()
    werkInfoBij()
    if (net) { hop(sprong); zweef(veld, '✨') }
    meetHoogte()
    toontGeomon = true
    zorgRadar()
  }

  // ---- inklappen (15 dec 2026, Marcel) ----
  // Het balkje als hij ingeklapt is: je geomon, zijn naam en level, en hoe hij zich voelt
  function werkKortBij() {
    if (!kortEl) return
    const g = G.actieve(st), s = g ? G.soort(g.soort) : null
    const plaatje = el('img'); plaatje.alt = ''; plaatje.draggable = false
    const naam = el('span', 'gmw-kortnaam'), stem = el('span', 'gmw-kortstem')
    if (g && s) {
      const slaapt = slaaptHij(g)
      plaatje.src = G.plaatjeVan(s, slaapt ? 'achter' : 'voor')
      naam.textContent = (g.naam || soortNaam(s)) + ' · ' + tt('Lv') + ' ' + (g.level || 1)
      const w = STEM_WOORD[G.stemming(g)]; stem.textContent = w ? tt(w) : ''
      kortEl.replaceChildren(plaatje, naam, stem)
    } else {
      naam.textContent = '\u{1F95A} Geomon'
      kortEl.replaceChildren(naam)
    }
    if (!blokEl?.querySelector('.widget-header')) {   // zonder kop (en dus zonder knop ▾) een pijltje in het balkje zelf
      const kortIcoon = el('span'); kortIcoon.textContent = '▾'; kortIcoon.setAttribute('aria-hidden', 'true')
      kortEl.append(kortIcoon)
    }
  }
  function zetDicht(nieuw, bewaren = true) {
    dicht = Boolean(nieuw)
    if (bewaren) { try { if (dicht) storage?.setItem(DICHT_SLEUTEL, '1'); else storage?.removeItem(DICHT_SLEUTEL) } catch (e) {} }
    doos.hidden = dicht
    kortEl.hidden = !dicht
    c.dataset.geomonDicht = dicht ? '1' : '0'
    if (blokEl) { blokEl.style.gridRow = dicht ? 'span 1' : blokRijen; blokEl.classList.toggle('gmw-ingeklapt', dicht) }
    if (klapEl) {
      klapEl.textContent = dicht ? '▾' : '▴'
      klapEl.setAttribute('aria-expanded', dicht ? 'false' : 'true')
      const t = dicht ? tt('Uitklappen') : tt('Inklappen'); klapEl.title = t; klapEl.setAttribute('aria-label', 'Geomon: ' + t)
      klapEl.hidden = dicht && !blokEl?.querySelector('.widget-header')   // zonder kop: het balkje zelf klapt open
    }
    if (dicht) { document.querySelector('.gmw-menu')?.sluit?.(); werkKortBij() }
  }
  kortEl = el('button', 'gmw-kort'); kortEl.type = 'button'; kortEl.dataset.knop = 'uitklappen'
  kortEl.setAttribute('aria-label', 'Geomon: ' + tt('Uitklappen'))
  kortEl.onclick = e => { e.stopPropagation(); zetDicht(false) }
  klapEl = el('button', 'gmw-klap'); klapEl.type = 'button'; klapEl.dataset.knop = 'inklappen'
  klapEl.onclick = e => { e.stopPropagation(); zetDicht(!dicht) }
  klapEl.addEventListener('pointerdown', e => e.stopPropagation())
  const kopEl = blokEl?.querySelector('.widget-header')
  if (kopEl) { if (getComputedStyle(kopEl).position === 'static') kopEl.style.position = 'relative'; kopEl.append(klapEl) }
  else { klapEl.classList.add('los'); c.style.position ||= 'relative'; c.append(klapEl) }
  c.append(kortEl)

  teken()
  zetDicht(dicht, false)
  // Eén keer per minuut de meters bijwerken zolang de widget op het scherm staat
  const klok = setInterval(() => {
    if (!doos.isConnected) { clearInterval(klok); stopRadar(); return }
    const had = Boolean(G.actieve(st))
    st = G.bijwerken(st, nu())
    if (had && !G.actieve(st)) { bewaar(); teken() } else werkMetersBij()
    if (dicht) werkKortBij()
  }, 60000)
  return { stand: () => st, ontmoeting }
}
