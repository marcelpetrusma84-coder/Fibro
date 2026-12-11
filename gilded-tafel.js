// gilded-tafel.js (1 dec 2026, Marcel) - de Gilded Age-tafel voor de casinospellen (Gilded Age Poker, Gilded Age Black Jack):
// groen vilt met gouden lijsten, art-deco-hoeken, een rode driehoek boven en ruiten opzij (getekend, dus scherp op elke
// telefoon en elk scherm); bordeauxrode knoppen met een gouden rand, gouden rondjes en keuzevensters.
//
//   import { maakGilded, gildedOpties } from './gilded-tafel.js?v=3'
//   const tafel = maakKaartTafel(el, { ...andereOpties, ...gildedOpties('blackjack') })   // de achtergrond kiezen in 🎴:
//                                       Gilded Age (standaard), groen casino of hout; bewaard per spel (fibro_kaartondergrond_<naam>)
//   maakGilded(tafel)                   de stijl (pk-stijl: knoppen, rondjes, keuzevensters) en de versiering (bij Gilded Age)
//   Elk ander kaartspel: Gilded Age is ook gewoon een achtergrond in 🎴 (kaartspel-hulp.js, ONDERGRONDEN.gilded); dan
//   krijgt dat spel de hele look (vilt, versiering én gouden knoppen) zolang die achtergrond gekozen is.
//   <span class="gd-pil">…</span>      een gouden pilletje (de standen boven de stapel, zoals bij Black Jack)
// De class-namen beginnen (nog) met pk- omdat ze bij Poker begonnen: pk-stijl altijd, pk-gilded = de ondergrond Gilded Age.
const GOUD = '#c9a24a', ROOD = '#6e1a20'
const HOEK = '<svg class="pk-hoek CLS" viewBox="0 0 54 54" aria-hidden="true"><path d="M2 52V16L16 2h36" fill="none" stroke="' + GOUD + '" stroke-width="1.6"/>'
  + '<path d="M8 52V19L19 8h33" fill="none" stroke="' + GOUD + '" stroke-width=".9" opacity=".75"/><path d="M14 30V22l8-8h8" fill="none" stroke="' + GOUD + '" stroke-width="1.1"/>'
  + '<path d="M14 14l5 5M10 14l9 9M14 10l9 9" stroke="' + GOUD + '" stroke-width=".7" opacity=".8"/><path d="M14 14l3-3 3 3-3 3z" fill="' + GOUD + '"/></svg>'
const DECOR = '<div class="pk-decor" aria-hidden="true"><div class="pk-l1"></div><div class="pk-l2"></div>'
  + ['lb', 'rb', 'lo', 'ro'].map(c => HOEK.replace('CLS', c)).join('')
  + '<svg class="pk-top" viewBox="0 0 200 52"><path d="M0 1L100 51 200 1" fill="none" stroke="' + GOUD + '" stroke-width="1.2"/>'
  + '<path d="M26 1h148L100 39z" fill="' + ROOD + '" stroke="' + GOUD + '" stroke-width="1.6" stroke-linejoin="round"/>'
  + '<path d="M50 4h100L100 29z" fill="none" stroke="' + GOUD + '" stroke-width=".9" opacity=".8"/><path d="M74 4h52L100 18z" fill="none" stroke="' + GOUD + '" stroke-width=".8" opacity=".7"/></svg>'
  + ['l', 'r'].map(k => '<svg class="pk-zij ' + k + '" viewBox="0 0 22 84"><path d="M0 2L20 42 0 82z" fill="' + ROOD + '" stroke="' + GOUD + '" stroke-width="1.5" stroke-linejoin="round"/>'
    + '<path d="M0 16l12 26-12 26" fill="none" stroke="' + GOUD + '" stroke-width=".8" opacity=".8"/></svg>').join('')
  + '</div>'

const CSS = `.kt-tafel.pk-gilded.pk-gilded{background:radial-gradient(ellipse at 50% 44%,#ffffff12 0%,#0000 38%,#00000052 78%,#000000a8 100%),repeating-linear-gradient(45deg,#ffffff04 0 2px,#0000 2px 5px),repeating-linear-gradient(-45deg,#00000009 0 2px,#0000 2px 6px),radial-gradient(ellipse at 50% 44%,#2b6a44 0%,#1d5033 50%,#113520 100%) #1d5033}
.pk-stijl{--kt-klokkleur:#f5d27a}
.gd-pil{padding:3px 10px;border-radius:999px;background:#0b170fe6;border:1.5px solid #c9a24a;font-weight:800;font-size:15px;color:#f6e7bf;box-shadow:0 2px 6px #0007}
.pk-decor{position:absolute;inset:0;z-index:-1;pointer-events:none;display:none}
.pk-gilded>.pk-decor{display:block}
.pk-stijl .kt-stijlkeuze[aria-pressed=true]{border-color:#f0cd6e;box-shadow:0 0 0 1px #f0cd6e,0 0 14px #f5c54266}
.kt-tafelvoorbeeld.pk-gilded{box-shadow:inset 0 0 0 2px #c9a24a,inset 0 0 0 4px #0b170f,inset 0 0 0 5px #c9a24a80,0 2px 6px #0008}   /* de versiering alleen bij de ondergrond Gilded Age */
.pk-decor .pk-l1{position:absolute;inset:max(6px,env(safe-area-inset-top,0px)) 6px 6px;border:1.5px solid #c9a24a;border-radius:3px}
.pk-decor .pk-l2{position:absolute;inset:calc(max(6px,env(safe-area-inset-top,0px)) + 5px) 11px 11px;border:1px solid #c9a24a80;border-radius:2px}
.pk-decor svg{position:absolute;display:block;overflow:visible}
.pk-decor .pk-hoek{width:54px;height:54px}
.pk-decor .lb{top:max(3px,calc(env(safe-area-inset-top,0px) - 3px));left:3px}.pk-decor .rb{top:max(3px,calc(env(safe-area-inset-top,0px) - 3px));right:3px;transform:scaleX(-1)}
.pk-decor .lo{bottom:3px;left:3px;transform:scaleY(-1)}.pk-decor .ro{bottom:3px;right:3px;transform:scale(-1)}
.pk-decor .pk-top{top:max(6px,env(safe-area-inset-top,0px));left:50%;width:min(46vw,200px);height:auto;transform:translateX(-50%)}
.pk-decor .pk-zij{top:50%;width:22px;height:84px;margin-top:-42px}.pk-decor .pk-zij.l{left:6px}.pk-decor .pk-zij.r{right:6px;transform:scaleX(-1)}
.pk-gilded .kt-ander{padding-top:calc(14px + min(4vw,18px))}
.pk-gilded .kt-onder{padding-bottom:14px}
.pk-stijl .kt-knop{background:linear-gradient(180deg,#86252b,#4c1015);border:1.5px solid #c9a24a;color:#f6e7bf;border-radius:10px;box-shadow:inset 0 0 0 1px #0000004d,0 3px 8px #0009;text-shadow:0 1px 1px #0008}
.pk-stijl .kt-knop.kt-nadruk{background:linear-gradient(180deg,#9b2b31,#5a131a);border-color:#f0cd6e;box-shadow:inset 0 0 0 1px #0000004d,0 0 12px #f5c54255,0 3px 8px #0009}
.pk-stijl .kt-knop:disabled{opacity:.45}
.pk-stijl .kt-knoppen .kt-knop{min-height:48px;padding:10px 16px;font-size:16px}   /* 1 dec 2026: groter en beter leesbaar */
.pk-stijl .kt-zetel{background:radial-gradient(circle at 50% 35%,#8a262c,#4c1015);border:2px solid #c9a24a;box-shadow:0 0 0 2px #0000008c,0 0 0 3.5px #c9a24a66,0 3px 8px #0009;color:#f6e7bf}
.pk-stijl .kt-zetel.kt-foto{background-color:#1d5033;background-size:cover;background-position:center;background-repeat:no-repeat}
.pk-stijl .kt-tz .kt-zetel{width:clamp(44px,13vw,60px);height:clamp(44px,13vw,60px)}
.pk-stijl .kt-tz.kt-beurt .kt-zetel{box-shadow:0 0 0 2px #0000008c,0 0 0 4px #f5d27a,0 0 18px #f5c542cc}
.pk-stijl .kt-tz-naam{white-space:normal;line-height:1.12;font-size:11px;color:#f6e7bf;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-shadow:0 1px 2px #000}
.pk-stijl .kt-tz-info{color:#e9d9ae}
/* 1 dec 2026: de keuzevensters (hoeveel computers, Raise) in Gilded Age-stijl, met grote leesbare knoppen */
.pk-stijl .kt-keuzekaart{background:linear-gradient(180deg,#183a26,#0e2618);border:2px solid #c9a24a;box-shadow:0 0 0 1px #000,0 0 0 5px #0b170f,0 0 0 6px #c9a24a80,0 12px 40px #000c;color:#f6e7bf;border-radius:14px}
.pk-stijl .kt-keuze-vraag{color:#ffd77a;font-size:19px!important;letter-spacing:.3px;text-shadow:0 1px 2px #000}
.pk-stijl .kt-keuzerij button{background:linear-gradient(180deg,#86252b,#4c1015);border:1.5px solid #c9a24a;color:#f6e7bf;font-family:inherit;font-weight:800;font-size:26px;box-shadow:inset 0 0 0 1px #0000004d,0 3px 8px #0009;-webkit-appearance:none;appearance:none}
.pk-stijl .kt-keuzerij button:active{transform:translateY(2px)}`

export function gildedOpties(naam) {
  return { ondergronden: { gilded: { naam: 'Gilded Age', klasse: 'pk-gilded' } }, ondergrondSleutel: 'fibro_kaartondergrond_' + naam, standaardOndergrond: 'gilded' }
}

export function maakGilded(tafel) {
  zorgGilded(tafel.element)
  tafel.element.classList.add('pk-stijl')
  tafel.element.dataset.gildedVast = '1'   // dit spel is altijd in Gilded Age-stijl (ook op groen casino of hout)
}

// 1 dec 2026: de css en de versiering klaarzetten op een tafel (kaartspel-hulp.js doet dit vanzelf als je bij een
// kaartspel in 🎴 de achtergrond Gilded Age kiest)
export function zorgGilded(el) {
  if (typeof document === 'undefined') return
  if (!document.getElementById('gd-css')) { const s = document.createElement('style'); s.id = 'gd-css'; s.textContent = CSS; document.head.append(s) }
  if (el && !el.querySelector(':scope > .pk-decor')) el.insertAdjacentHTML('afterbegin', DECOR)
}
