// muziekskins.js (v1, 3 dec 2026, Marcel) - de skins van de muziekspeler (muziekwidget.js), in de vorm van skinmaker.js.
//
// In gewone woorden: een skin is een plaatje van een muziekspeler (een cassettedeck, een platenspeler, ...). Daaroverheen
// legt muziekwidget.js het schermpje met de titel, een werkende ▶-knop, en de delen die draaien als de muziek speelt
// (spoeltjes, een plaat). De Funkwhale-speler zelf komt eronder, pas na een tik op ▶.
// Een skin is alleen een naam in de opslag (muziekwidget_<uid>.skin); de plaatjes zitten in de app, dus bij vrienden
// wordt er niets extra's verstuurd of opgehaald.
//
// Een nieuwe skin maken:
//   1. Een plaatje van ongeveer 640 × 320 (liggend, 2 : 1 past het best in de widget) als muziekskins/<naam>.webp.
//      Op het plaatje: een leeg schermpje of etiket (daar komt de titel), een ▶-knop, en eventueel 1 of 2 ronde delen
//      die mogen draaien (spoeltjes, een plaat). Een voorbeeld van waar alles staat: tests/gen/muziekskins-mal.png.
//   2. Een regel hieronder: naam, b en h (pixels van het plaatje), de kleuren en de plekken in procenten
//      [links, boven, breedte, hoogte]. Een draaiend deel moet vierkant zijn (in pixels), dan draait het mooi rond.
//   3. tests/ui/test-skins.mjs zegt of alles klopt.
// cassette en platen zijn getekend door tests/gen/muziekskins_bouw.py.

export const VAKKEN = {
  scherm: 'vak',                                  // het schermpje of etiket: de titel en "van open.audio"
  speel: 'knop',                                  // ▶ (en ■ als hij speelt)
  draai: { soort: 'vak', min: 0, max: 2, vierkant: true },   // ronde delen die draaien als de muziek speelt (mag ook geen)
}
export const KLEUREN = ['tekst', 'sub', 'accent']
// Voor Stekky Studio (🎨 Skin maken): wat elk vak is, in gewone woorden, en welke kleur waarvoor is
export const WIDGET = { id: 'muziek', naam: 'Muziekspeler', vorm: 'liggend, ongeveer 640 × 320 pixels (2 : 1)' }
export const VAK_UITLEG = {
  scherm: 'Het schermpje of etiket (daar komt de titel)', speel: 'De knop ▶ (luisteren en stoppen)',
  draai: 'Iets ronds dat draait als de muziek speelt (spoeltje, plaat)',
}
export const KLEUR_UITLEG = { tekst: 'De titel', sub: 'De kleine tekst (van open.audio)', accent: 'Gloed van de knop' }

export const SKINS = {
  cassette: { naam: 'Cassette', tekst: '#2a1240', sub: '#6a2bab', accent: '#c084fc', b: 640, h: 320,
    scherm: [7.5, 9.06, 85.0, 20.94], speel: [42.19, 77.5, 15.62, 17.5], draai: [[22.81, 42.19, 13.75, 27.5], [63.44, 42.19, 13.75, 27.5]] },
  platen: { naam: 'Platenspeler', tekst: '#f3d9a4', sub: '#d4af5f', accent: '#ffb347', b: 640, h: 320,
    scherm: [53.12, 21.88, 43.12, 33.12], speel: [65.62, 65.62, 18.12, 25.0], draai: [[5.0, 7.5, 42.5, 85.0]] },
}
export const SKIN_NAMEN = Object.keys(SKINS)
export const skinPlaatje = naam => new URL('./muziekskins/' + naam + '.webp?v=1', import.meta.url).href
