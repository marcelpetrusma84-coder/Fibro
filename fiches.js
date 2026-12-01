// fiches.js (1 dec 2026, Marcel): de casinofiches van Stekky (Marcels pokerchips: 5 grijs, 10 bruin, 25 groen,
// 50 rood, 100 zwart). Eén plek voor elk casinospel: het inzetscherm (casino.js: Black Jack, Poker), Video Poker,
// Hoger of lager en de Fruitautomaat. De plaatjes staan in fiches/<waarde>.webp (192 x 192, rond, doorzichtig).
//
//   import { ficheCss } from './fiches.js?v=1'
//   ficheCss('.vp-fiche', 46)   de css voor <button class="vp-fiche" data-inzet="25" aria-label="..."> (46 px rond;
//                               zonder maat: zo breed als het vakje). Met class "gekozen" krijgt hij een gouden ring.
// Het getal staat op het plaatje; de knop houdt zijn tekst en aria-label voor schermlezers (de tekst is onzichtbaar).
export const FICHE_WAARDEN = [5, 10, 25, 50, 100]
export const ficheSrc = n => new URL('./fiches/' + n + '.webp?v=1', import.meta.url).href

export function ficheCss(sel, maat) {
  const m = maat ? 'width:' + maat + 'px;height:' + maat + 'px;' : ''
  return sel + '{' + m + 'aspect-ratio:1;padding:0;border:0;border-radius:50%;background:#8b3fd1 center/100% 100% no-repeat;color:transparent;font-size:0;cursor:pointer;box-shadow:0 3px 0 #0007,0 6px 12px #0006;transition:transform .12s,opacity .15s}\n'
    + FICHE_WAARDEN.map(n => sel + "[data-inzet='" + n + "']{background-color:transparent;background-image:url('" + ficheSrc(n) + "')}").join('') + '\n'
    + sel + '.gekozen{outline:3px solid #f5c542;outline-offset:3px;box-shadow:0 0 14px #f5c542aa,0 6px 12px #0006}\n'
    + sel + ':disabled{opacity:.3;filter:grayscale(.5);cursor:not-allowed}\n'
    + sel + ':active:not(:disabled){transform:translateY(2px)}'
}
