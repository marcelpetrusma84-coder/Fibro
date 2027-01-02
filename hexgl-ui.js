// hexgl-ui.js - het scherm van HexGP 🏁 in Stekky (25 dec 2026, Marcel; tot 26 dec heette het HexGL, het id blijft 'hexgl' voor de bewaarde scores). De race zelf is HexGL van Thibaut Despoulain
// (MIT), in de opgeknapte versie van Marat Arguinbaev (github.com/marginsystems/HexGL, MIT): bijna ongewijzigd in
// vendor/hexgl/ (wat er voor Stekky veranderde, staat in vendor/hexgl/LEESMIJ.txt). De rekenregels: hexgl.js.
//
// Wat dit bestand doet: het start-, regels-, instellingen- en eindscherm (spellaag.js), de scripts van HexGL laden terwijl
// je het startscherm ziet (dan begint de race meteen), duimbesturing op de telefoon (bkcore.touch), pauze via ☰ (de
// klok van de race loopt op echte tijd, dus die zetten we zelf stil), trillen bij een botsing, de woorden in beeld in
// het Nederlands of Engels, en de punten naar je record en het scorebord (solo.nieuweScore).
// Toetsen: W of ↑ gas, A/D of ←/→ sturen, Q/E luchtrem, S of ↓ remmen, Esc of P pauze, R opnieuw, Enter = start.
//
// Samen met een vriend (25 dec 2026, vanuit de chat: start({ spelKanaal, benIkSpeler1, vriendNaam }) zonder solo):
// snelle berichten met spelnet.js (rechtstreeks tussen de telefoons). Wie uitnodigde (speler 1) kiest de race; als
// allebei de baan geladen hebben, beginnen ze tegelijk. Elke telefoon rekent zijn eigen schip; het andere schip volgt
// wat de vriend stuurt (hexgl-race.js). Berichten (zeker): hallo { klaar }, race { id, rondes, klasse }, klaar { id },
// go { id }, binnen { ms }, kapot, opnieuw, en de power-ups (raak, storing, mijn). Snel: 's' = de plek van je schip.
// De banen (28 dec 2026): kies in 🗺️ een baan (hexgl-banen.js): Neonstad of een van de brede banen in een ander landschap
// (hexgl-biomen.js). Spookschepen en records van de spelsoorten bewaren we per baan; punten, medailles en Tegen de klok
// rekenen we eerlijk om met tempoFactor. Samen gaat de baan mee in het bericht race { baan }.
// Pauze kan samen niet (de klok van de ander loopt door); je eigen klok loopt dan ook door.
//
// Met de groep (25 dec 2026, vanuit de groepschat: start({ spelKanaal, spelers, mijnZetel }), groepkaartspel.js):
// 2 tot 6 schepen. Alles gaat over het groepskanaal (event 'hxg', { z: mijn zetel, m: bericht }), want spelnet.js is
// voor twee. Zetel 1 (wie de wachtkamer opende) kiest de race, wacht tot iedereen de baan geladen heeft (hoogstens 25
// seconden) en rijdt ook de computerschepen op de lege plekken: hun plek gaat mee in zijn bericht ('cs'). Je plek
// stuur je 4 keer per seconde (het groepskanaal is langzamer dan spelnet). Elk schip begint op een eigen strook.
import * as H from './hexgl.js?v=1'
import { maakSpelLaag, kiesTegenstander } from './spellaag.js?v=1'
import { maakPotje } from './potje.js?v=1'
import { volgMaat } from './canvasmaat.js?v=1'
import { tril } from './kaartspel-hulp.js?v=42'
import { maakRace } from './hexgl-race.js?v=1'
import { maakOpnemer, maakSpookSchip } from './hexgl-spook.js?v=1'
import { zetLak } from './hexgl-lak.js?v=1'
import { maakHerstart } from './hexgl-herstart.js?v=1'
import { LIJN, BANEN, baanVan, leesBaan, zetBaan, tempoFactor } from './hexgl-banen.js?v=1'
import { maakBiomBaan, maakStad, huidPad } from './hexgl-biomen.js?v=1'
import { metAfdruk } from './hexgl-bestanden.js?v=1'
import { maakKantel } from './kantelsturen.js?v=1'
import { maakHangar } from './hexgl-hangar.js?v=1'
import { versierStad, TOREN } from './hexgl-blikvangers.js?v=1'
import { laadModel, zetEigenModel, TEGEN_MODELLEN } from './hexgl-schepen.js?v=1'
import { maakSoepel, maakWaakhond, SCHERPTE, LAADTIJD } from './hexgl-soepel.js?v=1'
import { maakVeerEffect } from './hexgl-veer.js?v=1'
import { maakFeest } from './feestje.js?v=1'
import { maakEindbeeld, maakWeglicht, puntjes } from './hexgl-beeld.js?v=1'   // het eindbeeld: scherp, gloed en kleur (31 dec 2026)
import { kleurNeon, maakNeonEffecten, laadNeonPlaatjes } from './hexgl-neon.js?v=1'

// met de groep: de kleur van elk schip (zetel 1 tot 6) en de strook waarop je begint (opzij van het midden)
const GROEP_KLEUREN = [0xffffff, 0xff5a6e, 0x5ad1ff, 0xffd25a, 0x7dff8a, 0xff9a3c]
const GROEP_STROOK = [-10, 10, -3, 3, -17, 17]
const T = (s, v) => (window.T || ((x, w) => String(x).replace(/\{(\w+)\}/g, (m, k) => (w && k in w) ? w[k] : m)))(s, v)
Object.assign(window.FIBRO_EN ||= {}, {
  'Met Snel racen rijd je meteen, met je laatste voertuig en baan. Bij Meer races kies je eerst een spelsoort, dan je voertuig en dan de baan. Alle voertuigen zijn meteen vrij, en elk voertuig is ergens beter in. In de hangar kies je ook een lak (🎨) en een sticker (⭐); nieuwe speel je vrij met medailles en dagelijkse uitdagingen. De computerschepen rijden altijd als de klasse.': 'Quick race starts right away with your last vehicle and track. Under More races, first pick a mode, then your vehicle and then the track. All vehicles are available right away, and each one is better at something. In the hangar you also pick a paint (🎨) and a sticker (⭐); unlock new ones with medals and daily challenges. Computer ships always drive as the class.',
  'Spelsoorten (🎮): Uitschakelrace (elke ronde valt de laatste af), Overleven (ontploffen is het einde), Tegen de klok (elk checkpoint geeft seconden erbij) en Kampioenschap (4 races, punten per plaats).': 'Game modes (🎮): Elimination (the last one drops out every lap), Survival (blowing up is the end), Time attack (every checkpoint adds seconds) and Championship (4 races, points per place).',
  'Look: Neon nacht (standaard) of Klassiek, in ⚙️ Instellingen. Hapert het, dan zet HexGP het beeld vanzelf wat lager.': 'Look: Neon night (default) or Classic, in ⚙️ Settings. If it stutters, HexGP lowers the picture by itself.',
  'Ronde {r}': 'Lap {r}', 'Look: {k}': 'Look: {k}', 'Neon nacht': 'Neon night', 'Klassiek': 'Classic',
  'Snel racen': 'Quick race', '1 ronde': '1 lap', 'Meer races': 'More races', 'Kies zelf je spelsoort, voertuig en baan': 'Pick your own mode, vehicle and track',
  'Spelsoorten': 'Game modes', 'Uitschakelen, overleven, tegen de klok, kampioenschap': 'Elimination, survival, time attack, championship',
  'Tegen de computer, met power-ups. Ontplof je, dan sta je even later weer op de baan (behalve bij Overleven).': 'Against the computer, with power-ups. If you blow up, you are back on the track a moment later (except in Survival).',
  'Uitschakelrace': 'Elimination', 'Elke ronde valt de laatste af. Gewonnen: {n}×': 'The last one drops out every lap. Won: {n}×',
  'Overleven': 'Survival', 'Ontploffen is het einde. Record: {n} rondes': 'Blowing up is the end. Record: {n} laps',
  'Tegen de klok': 'Time attack', 'Elk checkpoint geeft tijd. Record: {n} checkpoints': 'Every checkpoint gives time. Record: {n} checkpoints',
  'Kampioenschap': 'Championship', '{n} races, punten per plaats. Kampioen: {k}×': '{n} races, points per place. Champion: {k}×',
  'Tegen 5 computerschepen. Heeft de eerste een ronde af, dan valt de laatste af. Ben jij de laatste die over is, dan win je.': 'Against 5 computer ships. When the leader finishes a lap, the last one drops out. Be the last one left to win.',
  'Tegen 5 computerschepen, zonder einde. De rand kost meer schild. Ontplof je, dan is het voorbij. Hoeveel rondes hou je het vol?': 'Against 5 computer ships, without an end. Walls cost more shield. If you blow up, it is over. How many laps can you last?',
  '{n} sprints tegen 5 computerschepen. Per race punten: 10, 8, 6, 4, 2, 1. Wie na de laatste race de meeste punten heeft, is kampioen.': '{n} sprints against 5 computer ships. Points per race: 10, 8, 6, 4, 2, 1. Most points after the last race is champion.',
  'Jij bent eruit!': 'You are out!', '{naam} is eruit': '{naam} is out', 'De tijd is op!': 'Time is up!', 'Opgeblazen!': 'Blown up!',
  '{n} checkpoints': '{n} checkpoints', 'Je reed {t} lang.': 'You drove for {t}.', 'Nieuw record!': 'New record!', 'Record: {n} checkpoints': 'Record: {n} checkpoints',
  '{n} rondes overleefd': '{n} laps survived', 'Je hield het {t} vol.': 'You lasted {t}.', 'Record: {n} rondes': 'Record: {n} laps',
  'Jij bent de laatste die over is!': 'You are the last one left!', 'Eruit: {p}e plaats': 'Out: place {p}', 'Andere spelsoort': 'Other game mode',
  '{n} punten': '{n} points', 'Race {r} van {n}: {p}e': 'Race {r} of {n}: place {p}', 'Race {r} van {n}': 'Race {r} of {n}',
  'Jij bent kampioen!': 'You are the champion!', '{naam} is kampioen': '{naam} is the champion', 'Nieuw kampioenschap': 'New championship',
  'Klein en vlug: snel weg en scherp in de bocht, maar breekbaar.': 'Small and quick: fast off the line and sharp in corners, but fragile.',
  'Een vliegende schotel: rond en stevig, rustig in de bocht.': 'A flying saucer: round and sturdy, calm in corners.', 'Snel weg en stevig, een goede allesrijder.': 'Quick off the line and sturdy, a good all-rounder.',
  'Snel en stabiel, met een sterke boost.': 'Fast and stable, with a strong boost.', 'Heel snel en wendbaar, maar je moet de rand ontwijken.': 'Very fast and agile, but you must avoid the walls.',
  'Het snelste schip, maar lastig in de bocht.': 'The fastest ship, but tricky in corners.',
  'Voertuig': 'Vehicle', 'kies een spelsoort': 'pick a mode', 'Nieuw in de hangar: {namen}': 'New in the hangar: {namen}',
  'Het eerste schip: overal even goed in.': 'The first ship: equally good at everything.', 'Zwaar en stevig: de rand kost veel minder schild.': 'Heavy and sturdy: the walls cost much less shield.',
  'Wendbaar: scherpe bochten zonder remmen.': 'Agile: sharp corners without braking.', 'Een heel hoge topsnelheid, maar zwaar in de bocht.': 'A very high top speed, but heavy in corners.',
  'Snel weg en een sterke boost, maar breekbaar.': 'Quick off the line and a strong boost, but fragile.', 'Van alles een beetje beter.': 'A bit better at everything.',
  'Win een race tegen de computer.': 'Win a race against the computer.', 'Haal {n} medaillepunt.': 'Earn {n} medal point.', 'Haal {n} medaillepunten.': 'Earn {n} medal points.',
  'Haal {n} dagelijkse uitdaging.': 'Complete {n} daily challenge.', 'Haal {n} dagelijkse uitdagingen.': 'Complete {n} daily challenges.',
  'Origineel': 'Original', 'Rood': 'Red', 'Groen': 'Green', 'Geel': 'Yellow', 'Nacht': 'Night', 'IJs': 'Ice', 'Ster': 'Star', 'Vuur': 'Fire', 'Raket': 'Rocket', 'Kroon': 'Crown', 'Draak': 'Dragon', 'Diamant': 'Diamond', 'Eenhoorn': 'Unicorn',
  'Medailles: rij de sprint of Grand Prix snel genoeg voor brons, zilver of goud (per klasse). Tegen de computer: brons voor winnen op makkelijk, zilver op normaal, goud op moeilijk. Elke dag is er een nieuwe uitdaging, voor iedereen dezelfde; haal je hem dagen op rij, dan groeit je reeks 🔥.': 'Medals: drive the sprint or Grand Prix fast enough for bronze, silver or gold (per class). Against the computer: bronze for winning on easy, silver on normal, gold on hard. Every day there is a new challenge, the same for everyone; complete it several days in a row and your streak 🔥 grows.',
  'makkelijk': 'easy', 'normaal': 'normal', 'moeilijk': 'hard', 'Uitdaging en medailles': 'Challenge and medals', 'Vandaag gehaald ✅': 'Done today ✅', 'Elke dag een nieuwe opdracht': 'A new task every day',
  'Vandaag': 'Today', 'Gehaald!': 'Done!', '{n} dag op rij': '{n} day in a row', '{n} dagen op rij': '{n} days in a row',
  'Tegen de computer': 'Against the computer', 'Doe de uitdaging': 'Take the challenge',
  'brons': 'bronze', 'zilver': 'silver', 'goud': 'gold', 'Brons': 'Bronze', 'Zilver': 'Silver', 'Goud': 'Gold',
  'Goud in een sprint op Neonstad: onder {n} (Rustig) of {s} (Snel). Tegen de computer: brons = winnen op makkelijk, zilver op normaal, goud op moeilijk.': 'Gold in a sprint in Neon City: under {n} (Casual) or {s} (Pro). Against the computer: bronze = win on easy, silver on normal, gold on hard.',
  'Uitdaging van vandaag gehaald!': 'Today\'s challenge done!', 'Nieuwe medaille: {m}!': 'New medal: {m}!', 'Voor {m}: onder {t}': 'For {m}: under {t}',
  'Rij een sprint in de klasse {k} sneller dan {t}.': 'Drive a sprint in class {k} faster than {t}.',
  'Rij een Grand Prix uit met nog minstens {p}% schild.': 'Finish a Grand Prix with at least {p}% shield left.',
  'Win tegen {a} computerschepen op {n}.': 'Beat {a} computer ships on {n}.',
  'Gebruik {n} power-ups in één race tegen de computer en eindig bij de eerste drie.': 'Use {n} power-ups in one race against the computer and finish in the top three.',
  'Tegen een spookschip': 'Against a ghost ship', 'Je beste rit, of die van een vriend': 'Your best run, or a friend\'s',
  'Grand Prix': 'Grand Prix', 'Sprint': 'Sprint', 'Je eigen beste': 'Your own best',
  'Race tegen een eerdere rit. Het spook rijdt doorzichtig mee, precies zoals toen.': 'Race an earlier run. The ghost rides along see-through, exactly as it went.',
  'Je hebt nog geen spookschip. Rij een sprint of Grand Prix: je beste rit wordt je spookschip.': 'You have no ghost ship yet. Drive a sprint or Grand Prix: your best run becomes your ghost.',
  'Race je in de chat samen met een vriend, dan krijgen jullie elkaars beste rit.': 'Race a friend in the chat and you swap your best runs.',
  'Je hebt nu het spookschip van {naam}': 'You now have {naam}\'s ghost ship', 'Je nieuwe spookschip: deze rit': 'Your new ghost ship: this run',
  '{t} sneller dan het spook van {naam}!': '{t} faster than {naam}\'s ghost!', '{t} langzamer dan het spook van {naam}': '{t} slower than {naam}\'s ghost',
  'Precies even snel als het spook!': 'Exactly as fast as the ghost!', '{t} sneller dan je eigen spook!': '{t} faster than your own ghost!', '{t} langzamer dan je eigen spook': '{t} slower than your own ghost',
  'Spookschip: je beste sprint en Grand Prix worden bewaard. Kies 👻 en race tegen je eigen beste rit, of tegen die van een vriend. Race je in de chat samen met een vriend, dan krijgen jullie vanzelf elkaars beste rit.': 'Ghost ship: your best sprint and Grand Prix are saved. Pick 👻 and race your own best run, or a friend\'s. Race a friend in the chat and you automatically swap your best runs.',
  'Racen met de groep': 'Racing with the group', 'Kies een race. Iedereen rijdt mee.': 'Pick a race. Everyone joins in.',
  'De computer rijdt mee op de lege plek.': 'The computer drives in the empty spot.', 'De computer rijdt mee op de {n} lege plekken.': 'The computer drives in the {n} empty spots.', 'Wachten op de anderen…': 'Waiting for the others…',
  'Niet iedereen heeft de baan al geladen.': 'Not everyone has loaded the track yet.', 'Nog onderweg: {namen}': 'Still racing: {namen}',
  'de groep': 'the group', 'de gastheer': 'the host', 'Speler {n}': 'Player {n}',
  'Sprint · 1 ronde': 'Sprint · 1 lap', 'Grand Prix · 3 rondes': 'Grand Prix · 3 laps', 'Ongeveer een minuut': 'About a minute',
  'Drie keer de hele baan rond': 'Three times around the track', 'Instellingen': 'Settings', 'Spelregels': 'How to play',
  'Record {n}': 'Best {n}', 'Laden… {n}%': 'Loading… {n}%', 'De baan wordt klaargezet.': 'Getting the track ready.',
  'Opnieuw proberen': 'Try again', 'Terug': 'Back', 'Klasse: {k}': 'Class: {k}', 'Kwaliteit: {k}': 'Quality: {k}',
  'Meters: {k}': 'Dials: {k}', 'aan': 'on', 'uit': 'off', 'Rustig': 'Casual', 'Snel': 'Pro', 'Laag': 'Low', 'Middel': 'Mid',
  'Je telefoon had het zwaar. Het beeld staat nu wat lager, dan loopt het soepeler.': 'Your phone was struggling. The picture is set a bit lower now, so it runs smoother.',
  'Iets minder scherp, dan loopt het soepeler': 'A little less sharp, so it runs smoother', 'minder scherp': 'less sharp', 'Vanzelf lager bij haperen: {k}': 'Lower by itself if it stutters: {k}',
  'Hoog': 'High', 'Ultra': 'Ultra', 'Snel is harder en moeilijker. Een lagere kwaliteit is soepeler op een oudere telefoon.':
    'Pro is faster and harder. A lower quality runs smoother on an older phone.',
  'Gefinisht!': 'Finished!', '🏆 Nieuw record: {n}!': '🏆 New record: {n}!', 'Tijd {t} · {n} punten': 'Time {t} · {n} points',
  'Ronde {r}: {t}': 'Lap {r}: {t}', 'Nog een keer': 'Race again', 'Probeer de Grand Prix': 'Try the Grand Prix',
  'Probeer de sprint': 'Try the sprint', 'Menu': 'Menu', 'Schip kapot': 'Ship destroyed',
  'Elke keer dat je de rand raakt, kost dat schild. Rem in scherpe bochten met Q of E, of trek je linkerduim verder opzij.':
    'Every wall you touch costs shield. In tight corners, air brake with Q or E, or pull your left thumb further out.',
  'Pauze': 'Paused', 'Verder': 'Resume', 'Opnieuw': 'Restart', 'Sturen': 'Steer', 'Gas': 'Thrust',
  'Je toestel kan geen 3D tonen (WebGL), dus HexGP werkt hier niet.': 'Your device cannot show 3D (WebGL), so HexGP does not work here.',
  'Race met je zwevende schip over de baan. Haal de finish zo snel als je kunt.': 'Race your hovering ship along the track. Reach the finish as fast as you can.',
  // de banen (28 dec 2026)
  'Op de maan, met de aarde aan de hemel en een lange sprong over een krater.': 'On the moon, with the earth in the sky and a long jump over a crater.',
  'Over de kloven van Mars, met een smalle weg dwars door een stad onder glas.': 'Over the canyons of Mars, with a narrow road straight through a city under glass.',
  'Binnen in een ruimteschip, met publiek, grote ramen en ringen die je een duw geven.': 'Inside a spaceship, with an audience, big windows and rings that give you a push.',
  'Baan': 'Track', 'Kies een baan': 'Choose a track', 'Negen banen, elk in een ander landschap': 'Nine tracks, each in a different landscape',
  'Alle banen zijn breed. Neonstad is de langste, met de scherpste bochten.': 'All tracks are wide. Neon City is the longest, with the sharpest bends.',
  'Neonstad': 'Neon City', 'Duinenrit': 'Dune Run', 'Poolnacht': 'Polar Night', 'Junglepad': 'Jungle Trail', 'Vuurkrater': 'Fire Crater', 'Koraalbaai': 'Coral Bay', 'Maanbasis': 'Moon Base', 'Marskloof': 'Mars Canyon', 'Ruimtedok': 'Space Dock',
  'De langste baan: hoog tussen de torens, met een magneettunnel.': 'The longest track: high among the towers, with a magnet tunnel.',
  'Woestijn: onder een rotsboog door en langs turbines met zijwind.': 'Desert: under a rock arch and past turbines with crosswind.',
  'Een sprong over een ijskloof, twee routes en een ingevroren ruimteschip.': 'A jump over an ice canyon, two routes and a frozen spaceship.',
  'Oerwoud met twee routes: buitenom, of smal dwars door de tempel.': 'Jungle with two routes: around, or narrow straight through the temple.',
  'Rond een vulkaan, met steile bochten en lavafonteinen die je een duw geven.': 'Around a volcano, with steep bends and lava fountains that give you a push.',
  'Over zee en door een glazen tunnel onder water. De breedste baan, fijn om te beginnen.': 'Over the sea and through a glass tunnel under water. The widest track, great to start with.',
  'Banen (🗺️): negen brede banen, van een neonstad en de jungle tot de maan, Mars en binnen in een ruimteschip. Punten, medailles en de tijd van Tegen de klok zijn per baan eerlijk omgerekend. Spookschepen en records van de spelsoorten bewaart het spel per baan.':
    'Tracks (🗺️): nine wide tracks, from a neon city and the jungle to the moon, Mars and inside a spaceship. Points, medals and the Time attack clock are converted fairly for each track. Ghost ships and game mode records are saved per track.',
  'Trucs op de baan: zijwind bij de windturbines, een sprong over een kloof (je haalt hem altijd), en op drie banen splitst de weg: de smalle weg heeft extra versnelling. Kleurt een ring bij de lava oranje, vlieg er dan doorheen voor een duw. In het ruimteschip geven de grote ringen altijd een duw.':
    'Track tricks: crosswind at the wind turbines, a jump over a canyon (you always make it), and on three tracks the road splits: the narrow road has extra boosts. If a ring by the lava turns orange, fly through it for a push. In the spaceship the big rings always give a push.',
  'Nieuwe stukken baan: loopings, halve pijpen, steile kombochten en buizen waar je helemaal rond kunt, ook over het plafond. Een magneet houdt je vast, dus je hoeft daar niet te remmen. Mik op de gele ringen voor een duw. Over de groene stroken laad je je schild op.':
    'New track sections: loops, half-pipes, steep banked turns and tubes you can ride all the way around, even across the ceiling. A magnet holds you, so there is no need to brake. Aim for the yellow rings for a push. The green strips recharge your shield.',
  'Sturen: {k}': 'Steering: {k}', 'Met je duim': 'With your thumb', 'Kantelen': 'Tilt', 'Gevoelig: {k}': 'Sensitivity: {k}', 'Rem': 'Brake',
  'Kantel je telefoon als een stuur: het bolletje beweegt mee. Rechts op het scherm is gas, links is de rem.': 'Tilt your phone like a steering wheel: the dot moves along. The right of the screen is thrust, the left is the brake.',
  'Je telefoon gaf geen toestemming voor kantelen. Sluit de app helemaal, open hem opnieuw en kies dan Sta toe.': 'Your phone did not allow tilting. Close the app completely, open it again and then choose Allow.',
  'Ik merk geen beweging. Dit toestel heeft geen kantelsensor, of die staat uit.': 'I notice no movement. This device has no tilt sensor, or it is off.',
  'Liever kantelen? Zet in ⚙️ Instellingen Sturen op Kantelen. Dan stuur je door je telefoon als een stuur te draaien: rechts op het scherm is gas, links is de rem.': 'Prefer tilting? In ⚙️ Settings, set Steering to Tilt. Then you steer by turning your phone like a steering wheel: the right of the screen is thrust, the left is the brake.',
  'Telefoon: houd rechts op het scherm je duim neer voor gas. Sturen doe je met je linkerduim: schuif hem opzij. Schuif verder voor de luchtrem in een scherpe bocht.':
    'Phone: hold your thumb on the right of the screen to thrust. Steer with your left thumb: slide it sideways. Slide further out to air brake in a tight corner.',
  'Toetsen: W of ↑ gas, A en D of ← en → sturen, Q en E luchtrem, S of ↓ remmen, Esc pauze, R opnieuw. Een controller werkt ook.':
    'Keys: W or ↑ thrust, A and D or ← and → steer, Q and E air brake, S or ↓ brake, Esc pause, R restart. A gamepad works too.',
  'Elke keer dat je de rand raakt, kost dat schild. Is het schild op (of val je van de baan), dan ploft je schip om en sta je even later weer op de baan; dat kost tijd. Over de versnellingsstroken op de baan ga je sneller.':
    'Every wall you touch costs shield. When the shield is gone (or you fall off the track), your ship blows up and is back on the track a moment later; that costs time. The speed pads on the track make you faster.',
  'Sprint is 1 ronde, de Grand Prix 3. Hoe sneller je bent, hoe meer punten (1 ronde in 50 seconden is 10.000 punten). In de klasse Snel ga je harder.':
    'The sprint is 1 lap, the Grand Prix 3. The faster you are, the more points (1 lap in 50 seconds is 10,000 points). In the Pro class you go faster.',
  'Gebaseerd op HexGL van Thibaut Despoulain, opgeknapt door Marat Arguinbaev (MIT-licentie). Het schip: Charnel. De andere schepen: Quaternius (CC0). De baan: Nobiax. Neon nacht: Marcel. Geluid: mu6k, qubodup, kangaroovindaloo, beman87, IFartInUrGeneralDirection en Licson.':
    'Based on HexGL by Thibaut Despoulain, restored by Marat Arguinbaev (MIT licence). The ship: Charnel. The other ships: Quaternius (CC0). The track: Nobiax. Neon night: Marcel. Sound: mu6k, qubodup, kangaroovindaloo, beman87, IFartInUrGeneralDirection and Licson.',
  'Race tegen de computer': 'Race the computer', 'Met power-ups, 3 rondes': 'With power-ups, 3 laps', 'Tegen hoeveel schepen?': 'Against how many ships?',
  '1 tegenstander': '1 opponent', '{n} tegenstanders': '{n} opponents', 'Gewonnen: {m}× makkelijk, {n}× normaal, {s}× moeilijk': 'Won: {m}× easy, {n}× normal, {s}× hard',
  'Rij door de paarse blokken voor een power-up. Gebruik hem met de knop rechts of de spatiebalk.': 'Drive through the purple blocks for a power-up. Use it with the button on the right or the space bar.',
  '{p}e plaats': 'Place {p}', '🥇 Gewonnen!': '🥇 You won!', 'Jij': 'You', 'Geraakt!': 'Hit!', 'Storing!': 'Jammed!', 'Andere tegenstanders': 'Other opponents',
  'Power-ups (in de race tegen de computer): 🛡️ schild (even onkwetsbaar), 🚀 raket (naar het schip vóór je), ⚡ boost, 💣 mijn (achter je op de baan), 🔧 reparatie (schild weer vol) en 🌀 storing (schepen in de buurt sturen even slecht). De tijdrit is zonder power-ups, zo blijft het scorebord eerlijk.':
    'Power-ups (in the race against the computer): 🛡️ shield (briefly invulnerable), 🚀 rocket (at the ship in front of you), ⚡ boost, 💣 mine (behind you on the track), 🔧 repair (full shield) and 🌀 jammer (nearby ships steer badly for a while). The time trial has no power-ups, so the scoreboard stays fair.',
  '(geschat)': '(estimated)', 'kapot': 'destroyed',
  'Samen racen met {naam}': 'Race with {naam}', 'Kies een race. {naam} rijdt mee.': 'Choose a race. {naam} races along.',
  'Wachten tot {naam} een race kiest…': 'Waiting for {naam} to choose a race…', 'Wachten op {naam}…': 'Waiting for {naam}…',
  '{naam} laadt de baan nog.': '{naam} is still loading the track.', 'Verbinden met {naam}…': 'Connecting to {naam}…',
  '{naam} wint!': '{naam} wins!', 'Jij wint!': 'You win!', '{naam} is nog onderweg.': '{naam} is still racing.', '{naam} wil nog een keer!': '{naam} wants to race again!',
  'Met power-ups, tegen elkaar': 'With power-ups, against each other',
  // de woorden die HexGL zelf in beeld zet (bkcore.tekst)
  // de camera (FPV, 26 dec 2026)
  'Camera: {k}': 'Camera: {k}', 'Achter het schip': 'Behind the ship', 'Cockpit (FPV)': 'Cockpit (FPV)', 'Camera wisselen': 'Switch camera',
  'Camera: achter je schip of in de cockpit (FPV), dan kijk je vanuit je eigen schip. Wissel tijdens de race met de knop 🎥 linksboven of de toets C, of kies het in ⚙️ Instellingen.':
    'Camera: behind your ship or in the cockpit (FPV), so you look out of your own ship. Switch during the race with the 🎥 button top left or the C key, or pick it in ⚙️ Settings.',
  'Klaar?': 'Get ready', 'Ronde {n}': 'Lap {n}', 'Laatste ronde': 'Final lap', 'Finish': 'Finish', 'Kapot': 'Destroyed', 'Go!': 'Go!',
})
const HUD_WOORD = { 'Get ready': 'Klaar?', 'Lap {n}': 'Ronde {n}', 'Final lap': 'Laatste ronde', 'Finish': 'Finish', 'Destroyed': 'Kapot', 'Go!': 'Go!' }
const KWALITEIT_NAAM = ['Laag', 'Middel', 'Hoog', 'Ultra'], KLASSE_NAAM = ['Rustig', 'Snel']
const baanOpslag = maakPotje('fibro_hexgl_baan', { ruw: true })   // de gekozen baan (hexgl-banen.js)
const perBaan = (sleutel, baan) => maakPotje(sleutel + (baan === 'stad' ? '' : '_' + baan))   // Neonstad houdt de oude naam
const instellingenOpslag = maakPotje('fibro_hexgl_instellingen')
const waakOpslag = maakPotje('fibro_hexgl_bezig', { ruw: true })   // staat er alleen tijdens laden en rijden (hexgl-soepel.js)
const spookOpslag = baan => perBaan('fibro_hexgl_spook', baan)   // spookschepen: je beste ritten en die van vrienden (hexgl.js, leesSpoken)
const medailleOpslag = maakPotje('fibro_hexgl_medailles')   // je beste medaille per sprint/Grand Prix en klasse
const modiOpslag = baan => perBaan('fibro_hexgl_modi', baan)   // je records per spelsoort (hexgl.js: leesModi)
const garageOpslag = maakPotje('fibro_hexgl_garage')   // je schip, lak en sticker (hexgl.js: leesGarage)
const dagOpslag = maakPotje('fibro_hexgl_dag')   // de dagelijkse uitdaging: wanneer gehaald, hoe vaak op rij
const winstOpslag = maakPotje('fibro_hexgl_winst')   // overwinningen tegen de computer, per niveau

function heeftWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')) } catch (e) { return false }
}
// De scripts van HexGL: gewone scripts (geen modules), maar één keer per pagina. We vragen ze allemaal tegelijk op (29 dec
// 2026: één voor één kostte op een telefoon ruim een seconde); async = false zorgt dat ze toch in de goede volgorde draaien.
let scriptsKlaar = null
function laadScripts() {
  if (window.bkcore && window.bkcore.hexgl && window.bkcore.hexgl.HexGL) return Promise.resolve()
  if (scriptsKlaar) return scriptsKlaar
  scriptsKlaar = Promise.all(H.SCRIPTS.map(pad => new Promise((klaar, mis) => {
    const s = document.createElement('script')
    s.src = new URL(pad, import.meta.url).href
    s.async = false
    s.onload = () => klaar(); s.onerror = () => mis(new Error('HexGL: ' + pad))
    document.head.appendChild(s)
  }))).catch(e => { scriptsKlaar = null; throw e })
  return scriptsKlaar
}

export function start({ solo, spelKanaal, benIkSpeler1 = true, vriendNaam, spelers, mijnZetel } = {}) {
  const samen = !!spelKanaal && !solo
  const groep = samen && Array.isArray(spelers) && spelers.length > 1 && mijnZetel >= 1 && mijnZetel <= spelers.length
  if (groep) benIkSpeler1 = mijnZetel === 1
  const zid = z => 'z' + z   // het id van een schip met de groep
  const mensZetels = groep ? spelers.map((sp, i) => i + 1).filter(z => !spelers[z - 1].computer && z !== mijnZetel) : []
  const computerZetels = groep ? spelers.map((sp, i) => i + 1).filter(z => spelers[z - 1].computer) : []
  const vriend = groep ? (benIkSpeler1 ? T('de groep') : (spelers[0].naam || T('de gastheer'))) : vriendNaam || T('je vriend')
  const inhoud = document.getElementById('spelInhoud')
  const titel = document.getElementById('spelTitelBar')
  if (titel) titel.textContent = '🏁 ' + 'HexGP' // STUDIO-TITEL
  const record = () => (solo && typeof solo.record === 'function' ? Number(solo.record()) || 0 : 0)
  if (!document.getElementById('hexgl-letter')) {   // Audiowide (lettertypen/, OFL) voor de meters in beeld
    const l = document.createElement('link'); l.id = 'hexgl-letter'; l.rel = 'stylesheet'; l.href = new URL('./lettertypen/audiowide.css?v=1', import.meta.url).href
    document.head.appendChild(l)
  }

  inhoud.innerHTML = `<style>
    .hx{position:absolute;inset:0;background:#000;color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none;font-family:inherit}
    .hx-buhne{position:absolute;inset:0;touch-action:none}
    .hx-main,.hx-overlay{position:absolute;inset:0}
    .hx-main canvas{display:block;width:100%!important;height:100%!important}
    .hx-overlay{z-index:5;pointer-events:none}
    .hx-overlay canvas{position:absolute;inset:0}
    .hx-pad{position:absolute;bottom:calc(var(--dials,80px) + 18px);z-index:6;width:104px;height:92px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;
      clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:rgba(26,10,46,.45);color:rgba(255,255,255,.9);font-size:15px;font-weight:800;letter-spacing:.06em;line-height:1;
      pointer-events:none;opacity:0;transition:opacity 260ms ease,background-color 140ms ease,transform 220ms cubic-bezier(.3,1.5,.5,1)}
    .hx-buhne.touch.race .hx-pad{opacity:1}
    .hx-pad.on{background-color:rgba(139,63,209,.7);transform:scale(1.06)}
    .hx-pad.air{background-color:rgba(192,132,252,.85)}
    .hx-pad svg{width:46px;height:20px;fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
    .hx-stuur{left:16px}.hx-gas{right:16px}
    .hx-knop{display:block;transition:transform 90ms ease-out}
    @media (max-height:420px){.hx-pad{width:84px;height:74px;font-size:13px}}
    .hx-laag{position:absolute;inset:0;z-index:20;background:rgba(26,10,46,.88);display:none;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:64px 16px 16px;text-align:center;box-sizing:border-box;overflow:auto}
    .hx-laag h2{margin:0;font-size:26px}
    .hx-laag.logo{padding-top:20px}
    .hx-laag.logo h2{flex:none;width:min(330px,82vw,58vh);aspect-ratio:800/415;background:var(--logo) center/contain no-repeat;font-size:0;color:transparent}
    .hx-laag p{margin:0;opacity:.92;max-width:520px;line-height:1.45;white-space:pre-line}
    .hx-laag [data-keus^="baan-"]{min-height:118px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:2px;padding:8px 10px;border:2px solid rgba(192,132,252,.55);background-color:#2a1248;background-size:cover;background-position:center;text-shadow:0 1px 3px #000,0 0 8px #000}
    ${BANEN.map(b => `.hx-laag [data-keus="baan-${b.id}"]{background-image:linear-gradient(rgba(16,6,32,0) 25%,rgba(16,6,32,.88)),url(${metAfdruk(new URL('./vendor/hexgl/' + huidPad('kaart-' + b.id), import.meta.url).href)})}`).join('\n    ')}
    .hx-laag .rij{display:grid;grid-template-columns:1fr;gap:8px;width:min(340px,100%)}
    .hx-knop2{border:0;border-radius:14px;background:#8b3fd1;color:#fff;font:inherit;font-weight:800;font-size:17px;min-height:52px;padding:6px 14px}
    .hx-knop2.groot{font-size:23px;min-height:84px;margin-bottom:6px;box-shadow:0 0 0 2px #c084fc,0 6px 22px rgba(139,63,209,.6)}
    .hx-knop2.groot small{font-size:13px}
    .hx-knop2 small{display:block;font-weight:600;font-size:12px;opacity:.85;margin-top:2px}
    .hx-knop2.licht{background:#3a1d66}
    .hx-balk{position:absolute;left:0;right:0;bottom:0;height:4px;z-index:21;background:#ffffff14;pointer-events:none;transition:opacity .4s}
    .hx-balk i{display:block;height:100%;width:100%;background:#c084fc;transform-origin:left;transform:scaleX(0);transition:transform .2s}
    .hx-balk.klaar{opacity:0}
    .hx-neon{position:absolute;inset:0;z-index:6;pointer-events:none;display:none;font-family:Audiowide,sans-serif;color:#fff}
    .hx-buhne.race .hx-neon.aan{display:block}
    .hx-neon .tijd{position:absolute;left:50%;top:8px;transform:translateX(-50%);font-size:22px;letter-spacing:1px;text-shadow:0 0 12px #8b3fd1,0 2px 6px #000}
    .hx-neon .ronde{position:absolute;right:12px;top:58px;font-size:15px;padding:4px 10px;border-radius:999px;background:rgba(26,10,46,.55);border:1px solid rgba(192,132,252,.6)}
    .hx-neon .onder{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:min(320px,70vw);display:flex;align-items:flex-end;gap:10px}
    .hx-neon .snel{min-width:76px;text-align:right;line-height:1}
    .hx-neon .snel b{font-size:34px;font-weight:400;text-shadow:0 0 14px #38e8ff,0 2px 6px #000}
    .hx-neon .snel small{display:block;font-size:10px;opacity:.7;letter-spacing:2px}
    .hx-neon .balken{flex:1;display:flex;flex-direction:column;gap:6px;padding-bottom:4px}
    .hx-neon .balk{height:8px;border-radius:999px;background:rgba(26,10,46,.6);border:1px solid rgba(192,132,252,.35);overflow:hidden}
    .hx-neon .balk i{display:block;height:100%;width:0;border-radius:999px;transition:width .08s linear}
    .hx-neon .balk.s i{background:linear-gradient(90deg,#38e8ff,#8b3fd1)}
    .hx-neon .balk.h i{background:linear-gradient(90deg,#c084fc,#ff3fd1)}
    .hx-neon .balk.h.laag i{background:#ff3b5c;box-shadow:0 0 10px #ff3b5c}
    .hx-neon .balk.s.boost i{background:linear-gradient(90deg,#fff,#38e8ff);box-shadow:0 0 12px #38e8ff}
    .hx-neon .bord{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font-size:44px;letter-spacing:2px;text-shadow:0 0 18px #ff3fd1,0 0 4px #fff;opacity:0;transition:opacity .2s;white-space:nowrap}
    .hx-neon .bord.aan{opacity:1}
    .hx-neon .strepen{position:absolute;inset:0;opacity:0;transition:opacity .25s;background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(255,255,255,0) 0deg 4deg,rgba(192,240,255,.10) 4deg 5deg);-webkit-mask:radial-gradient(circle at 50% 55%,transparent 30%,#000 75%);mask:radial-gradient(circle at 50% 55%,transparent 30%,#000 75%)}
    .hx-neon .strepen.aan{opacity:1}
    .hx-cockpit{position:absolute;z-index:4;display:none;pointer-events:none;user-select:none;left:-3%;top:-2%;width:106%;height:108%;max-width:none;transform-origin:50% 83%;will-change:transform}
    .hx-cockpit.staand{left:-7.5%;width:115%;height:116%;transform-origin:50% 78%}
    .hx-buhne.race.cockpit .hx-cockpit.er{display:block}
    .hx-buhne.cockpit .hx-neon{z-index:auto}
    .hx-buhne.cockpit .hx-neon>*{z-index:6}
    .hx-buhne.cockpit .hx-neon .strepen{z-index:3}
    .hx-buhne.cockpit .hx-cockpit.er~.hx-neon .onder{left:50%;top:89.7%;bottom:auto;width:24%;max-width:360px;align-items:center;gap:6px;transform:translate(-50%,-50%) translate(var(--cx,0px),var(--cy,0px))}
    .hx-buhne.cockpit .hx-cockpit.er.staand~.hx-neon .onder{top:88.4%;width:39%}
    .hx-buhne.cockpit .hx-cockpit.er~.hx-neon .snel{min-width:52px;text-align:center}
    .hx-buhne.cockpit .hx-cockpit.er~.hx-neon .snel b{font-size:clamp(20px,6.4vh,40px)}
    .hx-buhne.cockpit .hx-cockpit.er.staand~.hx-neon .snel b{font-size:26px}
    .hx-buhne.cockpit .hx-cockpit.er~.hx-neon .snel small{font-size:8px;letter-spacing:1px}
    .hx-buhne.cockpit .hx-cockpit.er~.hx-neon .balken{padding:0}
    .hx-plaats{position:absolute;left:12px;top:64px;z-index:7;font:900 30px Audiowide,sans-serif;color:#fff;text-shadow:0 2px 8px #000;display:none;pointer-events:none}
    .hx-plaats small{font-size:16px;opacity:.8}
    .hx-buhne.race.computer .hx-plaats{display:block}
    .hx-cam{position:absolute;left:10px;top:8px;z-index:8;width:48px;height:48px;border-radius:50%;border:2px solid #c084fc;background:rgba(26,10,46,.7);color:#fff;font-size:22px;line-height:1;display:none;align-items:center;justify-content:center;padding:0;touch-action:manipulation}
    .hx-buhne.race .hx-cam{display:flex}
    .hx-cam.aan{background:#8b3fd1}
    .hx-item{position:absolute;right:30px;bottom:calc(var(--dials,80px) + 128px);z-index:8;width:68px;height:68px;border-radius:50%;border:3px solid #c084fc;background:rgba(26,10,46,.7);font-size:34px;line-height:1;display:none;align-items:center;justify-content:center;padding:0;touch-action:manipulation}
    .hx-item.vol{display:flex}
    .hx-kantelmeter{flex:none;position:relative;width:220px;height:28px;border:2px solid #c084fc;border-radius:16px;background:#1a0a2e;box-sizing:border-box}
    .hx-kantelmeter::before{content:'';position:absolute;left:50%;top:4px;bottom:4px;width:2px;margin-left:-1px;background:#ffffff55}
    .hx-kantelmeter i{position:absolute;left:50%;top:2px;width:20px;height:20px;margin-left:-10px;border-radius:50%;background:#c084fc}
    .hx-melding{position:absolute;left:50%;top:30%;transform:translateX(-50%);z-index:9;font:900 28px Audiowide,sans-serif;color:#fff;text-shadow:0 2px 10px #000;pointer-events:none;opacity:0;transition:opacity .25s}
    .hx-melding.aan{opacity:1}
    .hx-klok{position:absolute;left:50%;top:15%;transform:translateX(-50%);z-index:9;font:900 34px Audiowide,sans-serif;color:#fff;text-shadow:0 2px 10px #000;pointer-events:none}
    .hx-klok.krap{color:#ff5a6e}
    @media (max-height:420px){.hx-item{bottom:calc(var(--dials,60px) + 96px);width:56px;height:56px;font-size:28px}}
  </style>
  <div class="hx">
    <div class="hx-buhne">
      <div class="hx-main"></div><div class="hx-overlay"></div><img class="hx-cockpit" alt="" draggable="false">
      <div class="hx-pad hx-stuur"><svg class="hx-knop" viewBox="0 0 46 20" aria-hidden="true"><path d="M10 3 3 10l7 7M36 3l7 7-7 7"/></svg><span></span></div>
      <div class="hx-pad hx-gas"><svg viewBox="0 0 46 20" aria-hidden="true"><path d="m14 12 9-8 9 8M14 18l9-8 9 8"/></svg><span></span></div>
      <button type="button" class="hx-cam">🎥</button><div class="hx-plaats"></div><button type="button" class="hx-item" data-gas aria-label="Power-up"></button><div class="hx-melding"></div><div class="hx-neon"><div class="strepen"></div><div class="tijd"></div><div class="ronde"></div><div class="bord"></div><div class="onder"><div class="snel"><b>0</b><small>${T('KM/U')}</small></div><div class="balken"><div class="balk s"><i></i></div><div class="balk h"><i></i></div></div></div></div><div class="hx-klok" style="display:none"></div>
    </div>
    <div class="hx-laag"><h2></h2><p></p><div class="rij"></div></div>
    <div class="hx-balk"><i></i></div>
  </div>`
  const doos = inhoud.querySelector('.hx'), buhne = doos.querySelector('.hx-buhne'), balk = doos.querySelector('.hx-balk')
  doos.querySelector('.hx-stuur span').textContent = T('Sturen')
  doos.querySelector('.hx-gas span').textContent = T('Gas')
  const spellaag = maakSpelLaag(doos.querySelector('.hx-laag'), { knopKlasse: 'hx-knop2', opKnop: () => { if (instellingen.sturen === 'kantel') kantel.start(); if (window.bkcore && bkcore.Audio) { bkcore.Audio.unlock(); bkcore.Audio.playClick() } } })
  // het logo (26 dec 2026, van Marcel) in plaats van de kop '🏁 HexGP'; laadt het niet, dan blijft de kop gewoon staan
  const LOGO_KOP = '🏁 HexGP'
  spellaag.logo(LOGO_KOP, new URL('./vendor/hexgl/logo-hexgp.webp?v=1', import.meta.url).href)

  let instellingen = H.leesInstellingen(instellingenOpslag.lees(), H.beginInstellingen({ aanraak: window.matchMedia('(hover: none) and (pointer: coarse)').matches, zwak: ['weinig geheugen', 'traag gemeten'].includes(window.stekkyLicht && stekkyLicht.reden) }))
  let baan = zetBaan(baanOpslag.lees()).id   // de baan van nu
  const baanNaam = (id = baan) => { const b = baanVan(id); return b.icoon + ' ' + T(b.naam) }
  let hexGL = null, klaar = false, wil = null, rondes = 1, toestand = 'titel', eigenPauze = false, menuPauze = false
  let losTouch = null, opnieuwTimer = 0, vastTimer = 0, laadDeel = 0, dicht = false
  // spelsoort: null (gewoon) | 'uitschakel' | 'overleven' | 'klok' | 'kampioen'; herstart: omploffen en terug (hexgl-herstart.js)
  let stadExtra = null, neonFx = null, weglicht = null, veerFx = null, herstart = null, spelsoort = null, klokRace = null, kampioen = null, modi = H.leesModi(modiOpslag(baan).lees()), uitUitslag = null
  let race2 = null, computer = null, plaatsTimer = 0, meldTimer = 0   // computer: { niveau, aantal } bij een race tegen de computer
  let winst = H.leesWinst(winstOpslag.lees())
  // spookschip: wat bewaard is, waar je nu tegen rijdt ({ naam, spook }), de opname van je rit, en wat er van een vriend binnenkomt
  let medailles = H.leesMedailles(medailleOpslag.lees()), dag = H.leesDag(dagOpslag.lees()), klasseKeus = null   // klasseKeus: de klasse van de uitdaging
  const vandaag = () => window.__hexglDatum || H.datumTekst()
  const stand = () => ({ medailles, winst, dag })
  let garage = H.leesGarage(garageOpslag.lees(), stand())
  const vrijeIds = () => [...H.SCHEPEN, ...H.LAKKEN, ...H.STICKERS].filter(d => H.isVrij(d, stand())).map(d => d.id)
  let vrijVoor = vrijeIds()   // (de browsertest kan de datum kiezen)
  const uitdaging = () => H.dagUitdaging(vandaag())
  const uitdagingZin = u => { const [zin, w] = H.uitdagingTekst(u); return T(zin, { ...w, k: w.k ? T(w.k) : '', n: typeof w.n === 'string' ? T(w.n) : w.n }) + (u.soort === 'tijd' ? ' (' + T(BANEN[0].naam) + ')' : '') }   // een tijd geldt op Neonstad, voor iedereen dezelfde baan
  let spoken = H.leesSpoken(spookOpslag(baan).lees()), spookKeus = null, opnemer = null, spookSchip = null, spookDelen = {}, spookGestuurd = new Set()   // van welke banen je je ritten al stuurde
  // samen: de verbinding (spelnet.js) en wat we van de vriend weten
  let net = null, vriendKlaar = false, vriendGezien = false, klaarZetels = new Set(), goTimer = 0, raceId = 0, wachtGo = null, laatsteSnel = 0, laatsteHallo = 0, samenTimer = 0, uitslagKlaar = false
  const camKnop = doos.querySelector('.hx-cam')
  camKnop.setAttribute('aria-label', T('Camera wisselen')); camKnop.title = T('Camera wisselen')
  const itemKnop = doos.querySelector('.hx-item'), plaatsEl = doos.querySelector('.hx-plaats'), meldEl = doos.querySelector('.hx-melding'), neonEl = doos.querySelector('.hx-neon'), klokEl = doos.querySelector('.hx-klok')
  function meld(tekst, ms = 1100) { meldEl.textContent = tekst; meldEl.classList.add('aan'); clearTimeout(meldTimer); meldTimer = setTimeout(() => meldEl.classList.remove('aan'), ms) }
  // Een knop in de race (29 dec 2026): hij werkt zodra je vinger hem raakt. Een gewone klik komt niet als er al een andere vinger op
  // het scherm staat, en dat is in een race bijna altijd zo.
  function raceKnop(knop, doe) {
    let al = 0
    knop.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; al = performance.now(); doe() })
    knop.addEventListener('click', e => { e.stopPropagation(); const net2 = performance.now() - al < 700; al = -1e9; if (!net2) doe() })
  }
  raceKnop(camKnop, () => { wisselCamera(); camKnop.blur() })
  raceKnop(itemKnop, () => { if (race2 && toestand === 'race' && !eigenPauze && !menuPauze) race2.gebruik() })
  // sturen door te kantelen (kantelsturen.js): de linkerkant van het scherm is dan de rem
  let kantelMeter = null
  const kantel = maakKantel({ vol: () => H.KANTEL_VOL[instellingen.gevoelig], bij: w => {
    if (window.bkcore && bkcore.touch) bkcore.touch.setTilt(w)
    const aan = w !== null; if (buhne.classList.contains('kantel') !== aan) { buhne.classList.toggle('kantel', aan); doos.querySelector('.hx-stuur span').textContent = T(aan ? 'Rem' : 'Sturen') }
    if (kantelMeter && kantelMeter.isConnected) kantelMeter.firstChild.style.transform = 'translateX(' + (w || 0) * 92 + 'px)'
  } })
  // met kantelen mag het scherm tijdens de race niet meedraaien (lukt alleen als de app het hele scherm heeft)
  function zetSchermVast(vast) { const o = window.screen && screen.orientation; try { if (vast) { const p = o.lock(o.type); if (p && p.catch) p.catch(() => {}) } else o.unlock() } catch (e) { } }
  const maat = () => { const r = doos.getBoundingClientRect(); return [Math.max(100, Math.round(r.width)), Math.max(100, Math.round(r.height))] }
  const zetToestand = t => { if (instellingen.sturen === 'kantel' && (t === 'race') !== (toestand === 'race')) zetSchermVast(t === 'race'); toestand = t; buhne.classList.toggle('race', t === 'race') }

  // ——— laden (achter het startscherm) ———
  function voortgang(deel) {
    laadDeel = deel
    balk.querySelector('i').style.transform = 'scaleX(' + deel + ')'
    balk.classList.toggle('klaar', deel >= 1)
    if (toestand === 'laden') doos.querySelector('.hx-laag p').textContent = T('De baan wordt klaargezet.') + '\n' + T('Laden… {n}%', { n: Math.round(deel * 100) })
    clearTimeout(vastTimer)
    if (deel < 1) vastTimer = setTimeout(() => { if (toestand === 'laden') toonLaden(true) }, 20000)
  }
  // ——— vanzelf een lager beeld als de telefoon moeite heeft (30 dec 2026, hexgl-soepel.js) ———
  // Drie dingen: haperen tijdens het rijden (meteen minder scherp, en zo nodig straks een lagere kwaliteit), heel lang laden, en
  // een pagina die vastliep of zijn 3D-beeld verloor. Niet bij een test-browser: die tekent altijd langzaam.
  const vanzelf = () => instellingen.automatisch && (!navigator.webdriver || !!window.__hexglVanzelf)
  let soepel = null, straksLager = false, vanzelfTekst = '', laadTimer = 0
  const waakhond = maakWaakhond(waakOpslag)
  const waak = aan => { if (aan && vanzelf() && !document.hidden) waakhond.aan(); else waakhond.uit() }
  function lager(naar = instellingen.kwaliteit - 1) {
    straksLager = false
    if (!vanzelf() || instellingen.kwaliteit === 0) return false
    instellingen.kwaliteit = Math.max(0, naar); instellingen.scherp = 0; bewaarInstellingen()
    vanzelfTekst = T('Je telefoon had het zwaar. Het beeld staat nu wat lager, dan loopt het soepeler.')
    return true
  }
  function maakMeter() {
    soepel = vanzelf() ? maakSoepel({
      trede: instellingen.scherp,
      zet: t => { const minder = t > instellingen.scherp; instellingen.scherp = t; bewaarInstellingen(); if (hexGL) hexGL.zetScherpte(SCHERPTE[t]); if (minder) meld(T('Iets minder scherp, dan loopt het soepeler'), 1800) },
      opMinimum: () => { straksLager = true },
    }) : null
    if (soepel) soepel.rust(performance.now())
  }
  function meetBeeld() { if (soepel && toestand === 'race' && hexGL.gameplay && hexGL.gameplay.step === 4 && !hexGL.versnel) soepel.beeld(performance.now()) }
  if (waakhond.vastgelopen()) lager()   // de vorige keer liep de pagina vast

  function maakKlaar(vast) {
    clearTimeout(opnieuwTimer); opnieuwTimer = 0
    clearTimeout(laadTimer); waak(true)
    laadTimer = setTimeout(() => { if (!klaar && !dicht && laadDeel < 0.6 && lager(0)) maakKlaar() }, window.__hexglLaadtijd || LAADTIJD)
    klaar = false
    if (hexGL) { try { hexGL.dispose() } catch (e) { } }
    doos.querySelector('.hx-main').innerHTML = ''; doos.querySelector('.hx-overlay').innerHTML = ''
    voortgang(0)
    zetBaan(baan); opnemer = null
    const eigenBaan = baan === 'stad' ? null : baanVan(baan)
    if (eigenBaan) bkcore.hexgl.tracks[baan] = maakBiomBaan(eigenBaan)
    else maakStad([[TOREN[0], TOREN[1], 200]])
    const [b, h] = maat()
    const mijn = hexGL = new bkcore.hexgl.HexGL({
      document, width: b, height: h, container: doos.querySelector('.hx-main'), overlay: doos.querySelector('.hx-overlay'),
      gameover: null, quality: instellingen.kwaliteit, difficulty: instellingen.klasse, hud: instellingen.meters,
      controlType: 0, godmode: false, maxLaps: rondes, track: eigenBaan ? baan : 'Cityscape', onRaceEnd,
    })
    // hoeveel puntjes, en het eindbeeld (hexgl-beeld.js); Klassiek houdt het beeld van HexGL
    mijn.puntjes = puntjes({ kwaliteit: instellingen.kwaliteit, dpr: window.devicePixelRatio, aanraak: window.matchMedia('(pointer: coarse)').matches, breed: b, hoog: h })
    mijn.eindbeeld = instellingen.look === 'neon' ? maakEindbeeld(baan) : null
    mijn.viewWidth = 0; mijn.resize(b, h)
    // Neon nacht: de eigen plaatjes (textures.neon/) laden we tegelijk met HexGL
    const neonPlaatjes = instellingen.look === 'neon' ? laadNeonPlaatjes(bkcore.BASIS, instellingen.kwaliteit === 0, !!eigenBaan) : Promise.resolve({})
    hexGL.load({
      stuck: vast,
      onLoad() { neonPlaatjes.then(eigen => geladen(eigen)) },
      onError(s) { console.warn('HexGL: kon niet laden: ' + s) },
      onProgress(p) { if (mijn === hexGL) voortgang(p.total ? p.loaded / p.total : 0) },
    })
    // het toestel heeft te weinig geheugen en gooit het 3D-beeld weg: opnieuw, met een lagere kwaliteit
    mijn.canvas.addEventListener('webglcontextlost', e => {
      if (mijn !== hexGL || dicht || samen || !vanzelf()) return
      e.preventDefault(); if (!lager()) return
      klaar = false; if (toestand === 'race' || toestand === 'einde') naarMenu(); maakKlaar()
    })
    setTimeout(() => { if (mijn === hexGL && !dicht) mijn.track.kaartVan('collision') }, 0)   // de kaart van de baan uitrekenen terwijl de bestanden binnenkomen
    function geladen(eigen) {
        if (mijn !== hexGL || dicht) return   // de kwaliteit is intussen veranderd, of het spel is dicht
        if (instellingen.look === 'neon') kleurNeon(hexGL, eigen)   // Neon nacht: de plaatjes, vóór init
        hexGL.init()
        if (!eigenBaan) { try { stadExtra = versierStad(hexGL, LIJN) } catch (e) { console.warn(e) } }   // de magneettunnel en de toren
        hexGL.warm(); zetCamera()
        klaar = true; voortgang(1); clearTimeout(laadTimer); if (toestand !== 'race') waak(false)
        if (race2) { try { race2.stop() } catch (e) { } race2 = null }
        maakOmploffen()
        laadTegenModellen()
        veerFx = maakVeerEffect({ hexGL, opLanding: k => tril(Math.round(Math.min(45, 8 + k * 7))) })   // schaduw en landing (hexgl-veer.js)
        neonFx = instellingen.look === 'neon' ? maakNeonEffecten(hexGL, LIJN) : null
        weglicht = instellingen.look === 'neon' && instellingen.kwaliteit > 0 ? maakWeglicht(hexGL, { sterk: instellingen.kwaliteit === 3 ? 0.35 : 1 }) : null   // Ultra heeft zelf al motorlicht
        zetNeonHud()
        pasLakToe()
        hexGL.track.loadSounds()
        if (samen) {
          if (!benIkSpeler1 && wachtGo && wachtGo.go) { wachtGo = null; startSamen(); return }   // de anderen rijden al
          if (!benIkSpeler1 && wachtGo && net) net.stuurZeker({ t: 'klaar', id: wachtGo.id })
          if (toestand === 'laden') wachtScherm()
          probeerGo()
          return
        }
        if (wil) race(wil)
    }
  }
  function begin() {
    if (!heeftWebGL()) { spellaag.toon(LOGO_KOP, T('Je toestel kan geen 3D tonen (WebGL), dus HexGP werkt hier niet.'), []); return }
    laadScripts().then(() => {
      if (dicht) return
      bkcore.BASIS = new URL('./vendor/hexgl/', import.meta.url).href
      bkcore.AFDRUK = metAfdruk
      bkcore.LETTER = 'Audiowide'
      bkcore.HUD_RECHTS = document.getElementById('spelMenuKnop') ? 52 : 0   // de rondeteller niet onder het ☰-menu
      bkcore.tekst = w => T(HUD_WOORD[w] || w)
      // trillen bij een botsing en als je schip kapot gaat
      if (!bkcore.Audio.__stekky) {
        const speel = bkcore.Audio.play
        bkcore.Audio.play = function (id) { if (id === 'crash') tril(30); else if (id === 'destroyed') tril([60, 40, 90]); return speel.apply(this, arguments) }
        bkcore.Audio.__stekky = true
      }
      losTouch = bkcore.touch.koppel(buhne, doos.querySelector('.hx-stuur'), doos.querySelector('.hx-knop'), doos.querySelector('.hx-gas'))
      maakKlaar()
    }).catch(e => { console.warn(e); if (toestand === 'laden') toonLaden(true) })
  }

  // ——— de schermen ———
  function titelScherm() {
    zetToestand('titel'); wil = null
    if (samen) return samenScherm()
    const u = uitdaging(), gedaan = dag.laatst === vandaag(), extra = vanzelfTekst ? vanzelfTekst + '\n' : ''; vanzelfTekst = ''
    // 29 dec 2026 (Marcel): een rustig startscherm. Snel racen = meteen rijden met je laatste voertuig en baan; de andere
    // manieren om alleen te rijden staan achter Meer
    spellaag.toon(LOGO_KOP, extra + (record() ? T('Record {n}', { n: record() }) + '\n' : '') + '📅 ' + uitdagingZin(u) + (gedaan ? ' ✅' : ''), [
      { tekst: '▶ ' + T('Snel racen'), doe: snelRacen, klein: schipNaam() + ' · ' + baanNaam() + ' · ' + T('1 ronde'), klasse: 'groot', keus: 'snel' },
      ['🤖 ' + T('Race tegen de computer'), computerScherm, T('Met power-ups, 3 rondes'), 'computer'],
      ['🏅 ' + T('Uitdaging en medailles'), dagScherm, gedaan ? T('Vandaag gehaald ✅') : T('Elke dag een nieuwe opdracht'), 'dag'],
      ['🏁 ' + T('Meer races'), meerScherm, T('Kies zelf je spelsoort, voertuig en baan'), 'meer'],
      ['⚙️ ' + T('Instellingen'), () => instellingenScherm(), true, 'instellingen'],
      ['❓ ' + T('Spelregels'), () => regels(titelScherm), true, 'regels'],
    ], { lijst: true })
  }
  const schipNaam = () => (H.SCHEPEN.find(s => s.id === garage.schip) || H.SCHEPEN[0]).naam
  function snelRacen() { plan = { ga: snelRacen, terug: titelScherm, baanVast: false }; rij(1, null, null, null, null) }
  function meerScherm() {
    zetToestand('titel')
    spellaag.toon('🏁 ' + T('Meer races'), T('Stap {n} van 3', { n: 1 }) + ': ' + T('kies een spelsoort'), [
      ['▶ ' + T('Sprint · 1 ronde'), () => kies(1), T('Ongeveer een minuut'), 'sprint'],
      ['🏆 ' + T('Grand Prix · 3 rondes'), () => kies(3), T('Drie keer de hele baan rond'), 'grandprix'],
      ['👻 ' + T('Tegen een spookschip'), spookScherm, T('Je beste rit, of die van een vriend'), 'spook'],
      ['🎮 ' + T('Spelsoorten'), modiScherm, T('Uitschakelen, overleven, tegen de klok, kampioenschap'), 'modi'],
      [T('Terug'), titelScherm, true, 'terug'],
    ], { lijst: true })
  }
  // ——— de banen (28 dec 2026) ———
  // stap 3: de baan. Bij een spookschip kies je hem eerder: een spook hoort bij een baan
  const baanKnop = () => ['🗺️ ' + T('Baan') + ': ' + baanNaam(), () => baanScherm(spookScherm, spookScherm), T('Negen banen, elk in een ander landschap'), 'baan']
  function baanScherm(ga = null, terug = hangarScherm) {
    zetToestand('titel')
    spellaag.toon('🗺️ ' + T('Kies een baan'), (ga ? '' : T('Stap {n} van 3', { n: 3 }) + '\n') + T('Alle banen zijn breed. Neonstad is de langste, met de scherpste bochten.'), [
      ...BANEN.map(b => [baanNaam(b.id) + (b.id === baan ? ' ✓' : ''), () => { baanOpslag.bewaar(b.id); wisselBaan(b.id); tril(20); (ga || plan.ga)() }, T(b.tekst), 'baan-' + b.id]),
      [T('Terug'), () => terug(), true, 'terug'],
    ], { lijst: true })
  }
  // een andere baan: de spookschepen en records van die baan erbij, en hem laden (achter het scherm)
  function wisselBaan(id) {
    id = leesBaan(id); if (id === baan) return
    baan = id; zetBaan(id)
    if (race2) { try { race2.stop() } catch (e) { } race2 = null }
    if (spookSchip) { spookSchip.stop(); spookSchip = null }
    spookKeus = null
    spoken = H.leesSpoken(spookOpslag(baan).lees()); modi = H.leesModi(modiOpslag(baan).lees())
    klaar = false; clearTimeout(opnieuwTimer)
    if (window.bkcore && bkcore.hexgl && bkcore.hexgl.HexGL && losTouch) maakKlaar()   // anders laadt begin() hem zo
  }
  const eerlijk = (ms, klasse) => ms / tempoFactor(baan, klasse)   // deze tijd, omgerekend naar Neonstad
  function toonLaden(vast) {
    zetToestand('laden')
    spellaag.toon(LOGO_KOP, T('De baan wordt klaargezet.') + '\n' + T('Laden… {n}%', { n: Math.round(laadDeel * 100) }),
      vast ? [[T('Opnieuw proberen'), () => { toonLaden(false); if (window.bkcore && bkcore.hexgl && hexGL) maakKlaar(hexGL.track.lib && hexGL.track.lib.states); else begin() }, undefined, 'opnieuw'], [T('Terug'), titelScherm, true, 'terug']]
        : [[T('Terug'), titelScherm, true, 'terug']], { lijst: true })
  }
  // ——— omploffen en de spelsoorten ———
  const ikCtrl = () => hexGL && hexGL.components && hexGL.components.shipControls
  function zetExtra(x) { if (neonFx) neonFx.reset(); hexGL.extra = { update: dt => { meetBeeld(); if (herstart) herstart.update(); if (veerFx) veerFx.update(dt); if (weglicht) weglicht.update(); if (hexGL.eindbeeld) hexGL.eindbeeld.tempo(ikCtrl().getRealSpeedRatio(), ikCtrl().boost > 0); if (neonFx) { neonFx.update(); neonHud() } cockpitBeweeg(dt); x.update(dt) } } }
  // Neon nacht: onze eigen meters (in de stijl van Stekky) in plaats van die van HexGL; de woorden (Get ready, 3, 2, 1,
  // Go!, Ronde 2) komen groot in het midden
  let bordTimer = 0
  function zetNeonHud() {
    const neon = instellingen.look === 'neon'
    neonEl.classList.toggle('aan', neon && instellingen.meters)
    if (!hexGL.hud) return
    hexGL.hud.canvas.style.display = neon ? 'none' : ''
    if (neon && !hexGL.hud.__neon) {
      const hud = hexGL.hud, oud = hud.display
      hud.display = function (msg, duur) {
        oud.call(hud, msg, duur)
        const bord = neonEl.querySelector('.bord'); bord.textContent = msg; bord.classList.add('aan')
        clearTimeout(bordTimer); bordTimer = setTimeout(() => bord.classList.remove('aan'), duur ? duur * 1000 : 1000)
      }
      hud.__neon = true
    }
  }
  function neonHud() {
    const c = ikCtrl(), g = hexGL.gameplay; if (!c || !g || !instellingen.meters) return
    const ms = raceKlokNu()
    neonEl.querySelector('.tijd').textContent = H.tijdTekst(ms)
    neonEl.querySelector('.ronde').textContent = (hexGL.maxLaps >= 99 ? T('Ronde {r}', { r: g.lap }) : T('Ronde {r}', { r: g.lap }) + '/' + hexGL.maxLaps)
    neonEl.querySelector('.snel b').textContent = Math.round(c.getRealSpeed(100))
    const sr = Math.min(1, c.getRealSpeedRatio()), sh = c.getShieldRatio()
    const bs = neonEl.querySelector('.balk.s'), bh = neonEl.querySelector('.balk.h')
    bs.firstChild.style.width = Math.round(sr * 100) + '%'; bs.classList.toggle('boost', c.boost > 0)
    bh.firstChild.style.width = Math.round(sh * 100) + '%'; bh.classList.toggle('laag', sh < 0.25)
    neonEl.querySelector('.strepen').classList.toggle('aan', c.boost > 0 || sr > 0.92)
  }
  function maakOmploffen() {
    herstart = maakHerstart(hexGL, {
      mag: c => !(spelsoort === 'overleven' && c === ikCtrl()),   // overleven: omploffen is het einde
      opBoem: c => {
        if (c !== ikCtrl()) return
        try { bkcore.Audio.play('destroyed') } catch (e) { }
        tril([60, 40, 120]); meld('💥 ' + T('Opgeblazen!'), H.HERSTART_MS)
        if (samen && net) net.stuurZeker({ t: 'boem' })
      },
    })
    herstart.koppel(ikCtrl())
  }
  const ronden = v => (Math.round(v * 10) / 10).toLocaleString(document.documentElement.lang === 'en' ? 'en' : 'nl')
  function modiScherm() {
    zetToestand('titel'); spelsoort = null; kampioen = null
    const kampioenTitels = modi.kampioen.makkelijk + modi.kampioen.normaal + modi.kampioen.moeilijk, uitWinst = modi.uitschakel.makkelijk + modi.uitschakel.normaal + modi.uitschakel.moeilijk
    spellaag.toon('🎮 ' + T('Spelsoorten'), baanNaam() + '\n' + T('Tegen de computer, met power-ups. Ontplof je, dan sta je even later weer op de baan (behalve bij Overleven).'), [
      ['❌ ' + T('Uitschakelrace'), () => kiesNiveau('uitschakel'), T('Elke ronde valt de laatste af. Gewonnen: {n}×', { n: uitWinst }), 'uitschakel'],
      ['💀 ' + T('Overleven'), () => kiesNiveau('overleven'), T('Ontploffen is het einde. Record: {n} rondes', { n: ronden(modi.overleven) }), 'overleven'],
      ['⏱️ ' + T('Tegen de klok'), () => kies(99, null, null, null, 'klok'), T('Elk checkpoint geeft tijd. Record: {n} checkpoints', { n: modi.klok }), 'klok'],
      ['🏆 ' + T('Kampioenschap'), () => kiesNiveau('kampioen'), T('{n} races, punten per plaats. Kampioen: {k}×', { n: H.KAMPIOEN_RACES, k: kampioenTitels }), 'kampioen'],
      [T('Terug'), meerScherm, true, 'terug'],
    ], { lijst: true })
  }
  function kiesNiveau(soort) {
    const kop = { uitschakel: '❌ ' + T('Uitschakelrace'), overleven: '💀 ' + T('Overleven'), kampioen: '🏆 ' + T('Kampioenschap') }[soort]
    const tekst = {
      uitschakel: T('Tegen 5 computerschepen. Heeft de eerste een ronde af, dan valt de laatste af. Ben jij de laatste die over is, dan win je.'),
      overleven: T('Tegen 5 computerschepen, zonder einde. De rand kost meer schild. Ontplof je, dan is het voorbij. Hoeveel rondes hou je het vol?'),
      kampioen: T('{n} sprints tegen 5 computerschepen. Per race punten: 10, 8, 6, 4, 2, 1. Wie na de laatste race de meeste punten heeft, is kampioen.', { n: H.KAMPIOEN_RACES }),
    }[soort]
    kiesTegenstander(spellaag, { kop, samen: false, terug: modiScherm, tekst, kies: niveau => {
      if (soort === 'kampioen') { kampioen = { niveau, race: 1, punten: {}, laatste: [] }; kies(1, { niveau, aantal: 5 }, null, null, 'kampioen') }
      else kies(soort === 'uitschakel' ? 5 : 99, { niveau, aantal: 5 }, null, null, soort)
    } })
  }
  // uitschakelrace: iemand valt af (plaats = hoeveel er nog over waren)
  function uitgeschakeld(weg, plaats) {
    if (toestand !== 'race' || uitUitslag) return
    if (weg.ik) { uitUitslag = { plaats }; meld('❌ ' + T('Jij bent eruit!'), 2000) }
    else if (plaats === 2) uitUitslag = { plaats: 1 }   // alleen jij nog over
    else { meld('❌ ' + T('{naam} is eruit', { naam: weg.naam }), 1600); return }
    try { hexGL.gameplay.end(hexGL.gameplay.results.FINISH) } catch (e) { }
  }
  // tegen de klok: elk checkpoint geeft tijd; is de tijd op, dan is het einde
  function maakKlokRace() {
    const N = LIJN.length, klasse = hexGL.difficulty === 1 ? 1 : 0
    let index = -1, ronde = 0, begin = null, k = 0, bonus = 0, op = false
    const f = tempoFactor(baan, klasse) * 802 / N   // de klok is gemaakt voor Neonstad (802 punten): op elke baan even krap
    const begintijd = Math.round(H.klokStart(klasse) * f), rest = () => begintijd + bonus - raceKlokNu()
    const k2 = {
      update() {
        const c = ikCtrl(), g = hexGL.gameplay; if (!c || !g) return
        const p = c.dummy.position, nieuw = H.dichtstbij(LIJN, p.x, p.z, index)
        if (index >= 0) ronde += H.rondeStap(index, nieuw, N)
        else if (nieuw > N / 2) ronde = -1
        index = nieuw
        const ver = ronde * N + index
        if (begin == null) begin = ver
        if (g.step === 4 && !op) {
          while (ver - begin >= (k + 1) * H.KLOK_STAP) { const b = Math.round(H.klokBonus(k, klasse) * f / 100) * 100; bonus += b; k++; meld('+' + H.verschilTekst(b), 900); tril(15) }
          if (rest() <= 0) { op = true; meld('⏱️ ' + T('De tijd is op!'), 2000); try { g.end(g.results.FINISH) } catch (e) { } }
        }
        const r = Math.max(0, g.step === 4 ? rest() : g.step === 100 ? 0 : begintijd)
        klokEl.textContent = (r / 1000).toFixed(1).replace('.', ',')
        klokEl.classList.toggle('krap', r < 5000)
      },
      checkpoints: () => k, bonus: () => bonus, rest, op: () => op,
    }
    return k2
  }
  function raceKlokNu() { const g = hexGL.gameplay; if (!g) return 0; return g.step === 100 ? (g.finishTime || 0) + g.timer.time.elapsed : g.step === 4 ? g.timer.time.elapsed : 0 }
  function bewaarModi() { modiOpslag(baan).bewaar(modi) }
  // het einde van een race in een spelsoort
  function eindeSpelsoort(gefinisht, ms) {
    klokEl.style.display = 'none'; itemKnop.classList.remove('vol')
    const nogeens = ['↻ ' + T('Nog een keer'), () => herhaal(), undefined, 'nogeens'], menu = [T('Menu'), naarMenu, true, 'menu'], andere = [T('Andere spelsoort'), modiScherm, true, 'wissel']
    if (spelsoort === 'klok') {
      const n = klokRace ? klokRace.checkpoints() : 0, nieuw = n > modi.klok
      if (nieuw) { modi.klok = n; bewaarModi() }
      tril(nieuw ? [30, 40, 30, 40, 80] : [30, 40, 30])
      spellaag.toon('⏱️ ' + T('{n} checkpoints', { n }), T('Je reed {t} lang.', { t: H.tijdTekst(ms) }) + '\n' + (nieuw ? '🏆 ' + T('Nieuw record!') : T('Record: {n} checkpoints', { n: modi.klok })), [nogeens, andere, menu], { lijst: true })
      return
    }
    if (spelsoort === 'overleven') {
      const ik = race2 ? race2.stand().find(r => r.ik) : null, n = Math.max(0, (ik ? ik.afstand : 0) / LIJN.length), nieuw = n > modi.overleven + 0.001
      if (nieuw) { modi.overleven = Math.round(n * 100) / 100; bewaarModi() }
      tril(nieuw ? [30, 40, 30, 40, 80] : [30, 40, 30])
      spellaag.toon('💀 ' + T('{n} rondes overleefd', { n: ronden(n) }), T('Je hield het {t} vol.', { t: H.tijdTekst(ms) }) + '\n' + (nieuw ? '🏆 ' + T('Nieuw record!') : T('Record: {n} rondes', { n: ronden(modi.overleven) })), [nogeens, andere, menu], { lijst: true })
      return
    }
    if (spelsoort === 'uitschakel') {
      const plaats = uitUitslag ? uitUitslag.plaats : 1
      if (plaats === 1) { modi.uitschakel[computer.niveau]++; bewaarModi(); try { bkcore.Audio.playPB() } catch (e) { } }
      tril(plaats === 1 ? [30, 40, 30, 40, 80] : [30, 40, 30])
      const weg = race2 ? race2.schepen.filter(s2 => s2.uit && !s2.ik).sort((a, b) => b.uit - a.uit).map(s2 => s2.uit + '. ' + s2.naam) : []
      spellaag.toon(plaats === 1 ? '🥇 ' + T('Jij bent de laatste die over is!') : '❌ ' + T('Eruit: {p}e plaats', { p: plaats }),
        [T('Gewonnen: {m}× makkelijk, {n}× normaal, {s}× moeilijk', { m: modi.uitschakel.makkelijk, n: modi.uitschakel.normaal, s: modi.uitschakel.moeilijk }), ...weg.reverse()].join('\n'), [nogeens, andere, menu], { lijst: true })
      return
    }
    if (spelsoort === 'kampioen' && kampioen) {
      const lijst = race2.uitslag(ms, !gefinisht), namen = lijst.map(r => r.ik ? T('Jij') : r.naam)
      kampioen.punten = H.kampioenTel(kampioen.punten, namen); kampioen.laatste = namen
      const stand = H.kampioenStand(kampioen.punten, namen), plaats = namen.indexOf(T('Jij')) + 1
      const tabel = stand.map((r, i) => (i + 1) + '. ' + r.naam + '  ' + T('{n} punten', { n: r.punten }))
      const klaarK = kampioen.race >= H.KAMPIOEN_RACES
      tril([30, 40, 30])
      if (!klaarK) {
        const r = kampioen.race
        spellaag.toon('🏆 ' + T('Race {r} van {n}: {p}e', { r, n: H.KAMPIOEN_RACES, p: plaats }), tabel.join('\n'), [
          ['▶ ' + T('Race {r} van {n}', { r: r + 1, n: H.KAMPIOEN_RACES }), () => { kampioen.race++; opnieuw() }, undefined, 'volgende'], menu,
        ], { lijst: true })
        return
      }
      const ikKampioen = stand[0].naam === T('Jij')
      if (ikKampioen) { modi.kampioen[kampioen.niveau]++; bewaarModi(); try { bkcore.Audio.playPB() } catch (e) { } tril([30, 40, 30, 40, 30, 40, 120]) }
      spellaag.toon(ikKampioen ? '🏆 ' + T('Jij bent kampioen!') : '🏆 ' + T('{naam} is kampioen', { naam: stand[0].naam }), tabel.join('\n'), [
        ['↻ ' + T('Nieuw kampioenschap'), () => { kampioen = { niveau: kampioen.niveau, race: 1, punten: {}, laatste: [] }; opnieuw() }, undefined, 'nogeens'], andere, menu,
      ], { lijst: true })
      return
    }
    naarMenu()
  }
  function herhaal() { uitUitslag = null; opnieuw() }

  // ——— de garage: schip, lak, sticker ———
  function bewaarGarage() { garageOpslag.bewaar(garage); pasLakToe() }
  // je schip uit de garage: de Feisar met lak en sticker, of een ander model (hexgl-schepen.js) in de kleur van je lak
  let modelBeurt = 0
  function pasLakToe() {
    if (!hexGL || !klaar) return
    const sch = H.schipVan(garage.schip), lak = H.lakVan(garage.lak), mijn = hexGL, beurt = ++modelBeurt
    const teken = () => { if (toestand !== 'race') try { hexGL.composers.game.render(0) } catch (e) { } }   // buiten de race tekent HexGL niet
    if (!sch.model) { zetEigenModel(hexGL, null); zetLak(hexGL, lak, H.stickerVan(garage.sticker)); teken(); return }
    laadModel(sch.model, bkcore.BASIS, instellingen.kwaliteit === 0).then(m => {
      if (mijn !== hexGL || beurt !== modelBeurt) return   // intussen iets anders gekozen
      zetEigenModel(hexGL, m, lak.hoofd ? parseInt(lak.hoofd.slice(1), 16) : null)
      teken()
    })
  }
  // de modellen van de computerschepen, vooraf (na het laden van de baan)
  let tegenModellen = []
  function laadTegenModellen() {
    const mijn = hexGL
    Promise.all(TEGEN_MODELLEN.map(n => laadModel(n, bkcore.BASIS, true))).then(l => { if (mijn === hexGL) tegenModellen = l.filter(Boolean) })
  }
  function slotTekst(d) { const [zin, w] = H.vrijTekst(d); return '🔒 ' + T(zin, w) }
  // ——— stap 2: het voertuig, in de hangar (hexgl-hangar.js, 29 dec 2026) ———
  // plan = wat er na de spelsoort nog komt: { ga(), terug(), baanVast }
  let plan = null
  const hangar = maakHangar(doos, {
    basis: () => bkcore.BASIS, klein: () => instellingen.kwaliteit === 0, slot: d => H.isVrij(d, stand()) ? '' : slotTekst(d).slice(3),
    feisar: () => { const lib = hexGL && hexGL.track && hexGL.track.lib; if (!lib || !klaar) return null; const geo = lib.get('geometries', 'ship.feisar'), t = lib.get('textures', 'ship.feisar.diffuse'), neon = hexGL.neonSchip || null; return geo && geo.vertices.length && t && t.image ? { geo, beeld: neon || t.image, neon } : null },
    tik: ok => { tril(ok ? 12 : [20, 30, 20]); if (window.bkcore && bkcore.Audio) { bkcore.Audio.unlock(); bkcore.Audio.playClick() } },
  })
  for (const f of ['toon', 'sluit']) { const oud = spellaag[f]; spellaag[f] = (...a) => { hangar.dicht(); samenOpen = false; return oud(...a) } }   // elk ander scherm sluit de hangar
  function hangarScherm() {
    zetToestand('titel'); spellaag.sluit()
    hangar.open({ keuze: garage, stap: samen && !benIkSpeler1 ? 0 : 2,
      opLak: (soort, id) => { garage[soort] = id; bewaarGarage() },
      opKies: id => { garage.schip = id; bewaarGarage(); if (plan.baanVast) plan.ga(); else baanScherm() },
      opTerug: () => plan.terug() })
  }
  // na een race: is er iets nieuws vrij in de hangar? (een regel voor het eindscherm, of '')
  function nieuwVrij() {
    const nu = vrijeIds(), nieuw = nu.filter(id => !vrijVoor.includes(id)); vrijVoor = nu
    if (!nieuw.length) return ''
    const namen = nieuw.map(id => { const d = [...H.SCHEPEN, ...H.LAKKEN, ...H.STICKERS].find(x => x.id === id); return d.teken ? d.teken : H.SCHEPEN.includes(d) ? d.naam : T(d.naam) })
    return '🔓 ' + T('Nieuw in de hangar: {namen}', { namen: namen.join(', ') })
  }

  // ——— de dagelijkse uitdaging en de medailles ———
  function dagScherm() {
    zetToestand('titel')
    const u = uitdaging(), gedaan = dag.laatst === vandaag(), reeks = H.huidigeReeks(dag, vandaag())
    const m = s => medailles[s] ? H.MEDAILLE_ICOON[medailles[s]] + ' ' + T(H.MEDAILLE_NAAM[medailles[s]]) : '—'
    const regels2 = [
      '📅 ' + T('Vandaag') + ': ' + uitdagingZin(u) + (gedaan ? '\n✅ ' + T('Gehaald!') : ''),
      reeks ? '🔥 ' + T(reeks === 1 ? '{n} dag op rij' : '{n} dagen op rij', { n: reeks }) : null,
      '',
      T('Sprint') + ': ' + T('Rustig') + ' ' + m('1-0') + ' · ' + T('Snel') + ' ' + m('1-1'),
      T('Grand Prix') + ': ' + T('Rustig') + ' ' + m('3-0') + ' · ' + T('Snel') + ' ' + m('3-1'),
      T('Tegen de computer') + ': ' + (H.computerMedaille(winst) ? H.MEDAILLE_ICOON[H.computerMedaille(winst)] + ' ' + T(H.MEDAILLE_NAAM[H.computerMedaille(winst)]) : '—'),
      '',
      T('Goud in een sprint op Neonstad: onder {n} (Rustig) of {s} (Snel). Tegen de computer: brons = winnen op makkelijk, zilver op normaal, goud op moeilijk.', { n: H.tijdTekst(H.medailleGrens('goud', 1, 0)), s: H.tijdTekst(H.medailleGrens('goud', 1, 1)) }),
    ].filter(x => x != null)
    spellaag.toon('🏅 ' + T('Uitdaging en medailles'), regels2.join('\n'), [
      ...(gedaan ? [] : [['▶ ' + T('Doe de uitdaging'), () => doeUitdaging(u), undefined, 'doen']]),
      [T('Terug'), titelScherm, true, 'terug'],
    ], { lijst: true })
  }
  function doeUitdaging(u) {
    if (u.soort === 'tijd') { baanOpslag.bewaar('stad'); wisselBaan('stad'); kies(1, null, null, u.klasse, null, true) }
    else if (u.soort === 'schild') kies(3)
    else if (u.soort === 'winnen') kies(3, { niveau: u.niveau, aantal: u.aantal })
    else kies(3, { niveau: 'normaal', aantal: 3 })
    plan.terug = dagScherm
  }
  // na een race: de uitdaging van vandaag gehaald? (een regel voor het eindscherm, of '')
  function kijkUitdaging(x) {
    const nu = vandaag()
    if (dag.laatst === nu || !H.haaltUitdaging(uitdaging(), x) || (uitdaging().soort === 'tijd' && baan !== 'stad')) return ''
    dag = H.dagGehaald(dag, nu); dagOpslag.bewaar(dag)
    tril([30, 40, 30, 40, 30, 40, 120])
    return '📅 ' + T('Uitdaging van vandaag gehaald!') + ' 🔥 ' + T(dag.reeks === 1 ? '{n} dag op rij' : '{n} dagen op rij', { n: dag.reeks })
  }
  function medailleRegels(ms, aantal, klasse) {
    const m = H.medaille(eerlijk(ms, klasse), aantal, klasse), sleutel = H.medailleSleutel(aantal, klasse), uit = []
    if (m && H.beterMedaille(m, medailles[sleutel])) { medailles[sleutel] = m; medailleOpslag.bewaar(medailles); uit.push(H.MEDAILLE_ICOON[m] + ' ' + T('Nieuwe medaille: {m}!', { m: T(H.MEDAILLE_NAAM[m]) })) }
    else if (m) uit.push(H.MEDAILLE_ICOON[m] + ' ' + T(H.MEDAILLE_NAAM[m]))
    const volgende = H.MEDAILLES[H.MEDAILLES.indexOf(m) + 1]
    if (volgende) uit.push(T('Voor {m}: onder {t}', { m: T(volgende), t: H.tijdTekst(H.medailleGrens(volgende, aantal, klasse) * tempoFactor(baan, klasse)) }))
    return uit
  }

  // ——— spookschip ———
  const rondesNaam = r => Number(r) === 3 ? T('Grand Prix') : T('Sprint')
  function spookScherm() {
    zetToestand('titel'); spookKeus = null
    const knoppen = []
    for (const r of ['1', '3']) { const sp = H.leesSpook(spoken.eigen[r]); if (sp) knoppen.push(['👻 ' + T('Je eigen beste') + ' · ' + rondesNaam(r), () => kiesSpook(T('Jij'), sp, true), H.tijdTekst(sp.ms), 'eigen-' + r]) }
    for (const [naam, v] of Object.entries(spoken.vrienden)) for (const r of ['1', '3']) {
      const sp = H.leesSpook(v[r]); if (sp) knoppen.push(['👻 ' + naam + ' · ' + rondesNaam(r), () => kiesSpook(naam, sp), H.tijdTekst(sp.ms), 'vriend-' + r])
    }
    const tekst = knoppen.length ? T('Race tegen een eerdere rit. Het spook rijdt doorzichtig mee, precies zoals toen.')
      : T('Je hebt nog geen spookschip. Rij een sprint of Grand Prix: je beste rit wordt je spookschip.')
    spellaag.toon('👻 ' + T('Tegen een spookschip'), baanNaam() + '\n' + tekst + '\n' + T('Race je in de chat samen met een vriend, dan krijgen jullie elkaars beste rit.'),
      [baanKnop(), ...knoppen.slice(0, 12), [T('Terug'), meerScherm, true, 'terug']], { lijst: true })
  }
  function kiesSpook(naam, sp, eigen = false) { kies(sp.rondes, null, { naam, spook: sp, eigen }) }
  function bewaarSpoken() { spookOpslag(baan).bewaar(spoken) }
  // samen met een vriend: elkaar je beste ritten sturen (in stukjes, spelnet stuurt hooguit 16000 tekens per bericht)
  function stuurSpoken() {
    if (!net || groep || spookGestuurd.has(baan)) return
    spookGestuurd.add(baan)
    for (const r of ['1', '3']) {
      const tekst = spoken.eigen[r]; if (!tekst) continue
      const delen = H.deelTekst(tekst)
      delen.forEach((d, i) => net.stuurZeker({ t: baan === 'stad' ? 'spook' : 'spookbaan', r, i, n: delen.length, d, b: baan }))
    }
  }
  function ontvangSpook(m) {
    const r = m.r === '3' ? '3' : m.r === '1' ? '1' : null, n = Number(m.n), i = Number(m.i)
    if (!r || !Number.isInteger(n) || n < 1 || n > 40 || !Number.isInteger(i) || i < 0 || i >= n || typeof m.d !== 'string') return
    const id = leesBaan(m.b), deel = id + r   // op welke baan de rit was
    const b = spookDelen[deel] && spookDelen[deel].n === n ? spookDelen[deel] : (spookDelen[deel] = { n, d: [] })
    b.d[i] = m.d
    const tekst = H.plakDelen(b.d, n); if (!tekst) return
    delete spookDelen[deel]
    if (!H.leesSpook(tekst)) return
    let alle = id === baan ? spoken : H.leesSpoken(spookOpslag(id).lees())
    alle.vrienden[vriend] = { ...alle.vrienden[vriend], [r]: tekst, wanneer: Date.now() }
    alle = H.leesSpoken(alle); spookOpslag(id).bewaar(alle)
    if (id === baan) spoken = alle
    meld('👻 ' + T('Je hebt nu het spookschip van {naam}', { naam: vriend }), 2200)
  }
  // de tijdrit: je rit opnemen, en eventueel het spook laten meerijden
  function zetTijdrit() {
    if (spookSchip) { spookSchip.stop(); spookSchip = null }
    if (!opnemer) opnemer = maakOpnemer(hexGL)
    opnemer.reset()
    if (spookKeus) spookSchip = maakSpookSchip(hexGL, spookKeus.spook, { naam: spookKeus.naam, kleur: 0xc084fc })
    klokRace = spelsoort === 'klok' ? maakKlokRace() : null
    klokEl.style.display = klokRace ? '' : 'none'
    zetExtra({ update: () => { opnemer.update(); if (spookSchip) spookSchip.update(); if (klokRace) klokRace.update() } })
  }
  // de spelsoort is gekozen: nu het voertuig, dan de baan, en dan rijden. Bij een spook of de uitdaging op tijd staat de baan vast
  function kies(n, tegen = null, spook = null, klasse = null, soort = null, vast = !!spook) {
    plan = { ga: () => rij(n, tegen, spook, klasse, soort), terug: spook ? spookScherm : soort ? modiScherm : tegen ? computerScherm : meerScherm, baanVast: vast }
    hangarScherm()
  }
  function stappenSamen(n) { plan = { ga: () => kiesSamen(n), terug: samenScherm, baanVast: false }; hangarScherm() }
  function rij(n, tegen, spook, klasse, soort) {
    spookKeus = spook; klasseKeus = klasse; spelsoort = soort; uitUitslag = null
    if (soort !== 'kampioen') kampioen = null
    rondes = n; computer = tegen
    if (klaar) race(n)
    else { wil = n; toonLaden(false) }
  }
  // ——— samen met een vriend ———
  function samenKop() { return groep ? '🏁 ' + T('Racen met de groep') : '🏁 ' + T('Samen racen met {naam}', { naam: vriend }) }
  let samenOpen = false   // staat het beginscherm van samen racen er nu?
  function samenScherm() { toonSamen(); samenOpen = true }
  function toonSamen() {
    zetToestand('titel')
    if (!benIkSpeler1) {
      spellaag.toon(samenKop(), (vriendGezien ? T('Wachten tot {naam} een race kiest…', { naam: vriend }) : T('Verbinden met {naam}…', { naam: vriend })) + '\n' + T('Met power-ups, tegen elkaar'),
        [['🚀 ' + T('Voertuig') + ': ' + H.schipVan(garage.schip).naam, () => { plan = { ga: samenScherm, terug: samenScherm, baanVast: true }; hangarScherm() }, undefined, 'voertuig'], ['⚙️ ' + T('Instellingen'), () => instellingenScherm(), true, 'instellingen'], ['❓ ' + T('Spelregels'), () => regels(samenScherm), true, 'regels']], { lijst: true })
      return
    }
    spellaag.toon(samenKop(), (groep ? T('Kies een race. Iedereen rijdt mee.') + (computerZetels.length ? '\n' + (computerZetels.length === 1 ? T('De computer rijdt mee op de lege plek.') : T('De computer rijdt mee op de {n} lege plekken.', { n: computerZetels.length })) : '') : T('Kies een race. {naam} rijdt mee.', { naam: vriend })) + '\n' + T('Met power-ups, tegen elkaar'), [
      ['▶ ' + T('Sprint · 1 ronde'), () => stappenSamen(1), T('Ongeveer een minuut'), 'sprint'],
      ['🏆 ' + T('Grand Prix · 3 rondes'), () => stappenSamen(3), T('Drie keer de hele baan rond'), 'grandprix'],
      ['⚙️ ' + T('Instellingen'), () => instellingenScherm(), true, 'instellingen'],
      ['❓ ' + T('Spelregels'), () => regels(samenScherm), true, 'regels'],
    ], { lijst: true })
  }
  function kiesSamen(n) {   // speler 1: de race kiezen, en wachten tot allebei klaar zijn
    rondes = n; raceId = Date.now() % 1e9; vriendKlaar = false; klaarZetels = new Set()
    wachtGo = { id: raceId, rondes: n, klasse: instellingen.klasse, baan }
    net.stuurZeker({ t: 'race', ...wachtGo })
    stuurSpoken()
    wachtScherm()
    clearTimeout(goTimer)
    if (groep) goTimer = setTimeout(() => probeerGo(true), 25000)   // wie dan nog laadt, begint als hij klaar is
    probeerGo()
  }
  function wachtScherm() {
    zetToestand('laden')
    spellaag.toon('🏁 ' + (groep ? T('Wachten op de anderen…') : T('Wachten op {naam}…', { naam: vriend })), klaar ? (groep ? T('Niet iedereen heeft de baan al geladen.') : T('{naam} laadt de baan nog.', { naam: vriend })) : T('De baan wordt klaargezet.') + '\n' + T('Laden… {n}%', { n: Math.round(laadDeel * 100) }), [[T('Terug'), () => { wachtGo = null; samenScherm() }, true, 'terug']], { lijst: true })
  }
  function probeerGo(toch = false) {
    if (groep) vriendKlaar = mensZetels.every(z => klaarZetels.has(z)) || toch
    if (!benIkSpeler1 || !wachtGo || !klaar || !vriendKlaar) return
    const id = wachtGo.id; wachtGo = null; clearTimeout(goTimer)
    net.stuurZeker({ t: 'go', id })
    startSamen()
  }
  function startSamen() {
    computer = null
    race(rondes)
  }
  function ontvangNet(m, z = 2) {
    if (!m || typeof m !== 'object') return
    if (groep && z !== 1 && (m.t === 'race' || m.t === 'go')) return   // alleen zetel 1 kiest en start
    if (m.t === 'hallo') {
      const nieuw = !vriendGezien && (!groep || benIkSpeler1 || z === 1); if (nieuw) { vriendGezien = true; stuurSpoken() }
      if (m.klaar && wachtGo && benIkSpeler1 && m.id === wachtGo.id) { vriendKlaar = true; klaarZetels.add(z); probeerGo() }
      if (nieuw && toestand === 'titel' && samenOpen) samenScherm()   // alleen verversen; wie al een baan kiest of de regels leest, blijft daar
      return
    }
    if (m.t === 'race' && !benIkSpeler1) {   // speler 2: de vriend koos een race
      rondes = m.rondes === 3 ? 3 : 1; raceId = m.id
      if (m.klasse === 0 || m.klasse === 1) instellingen.klasse = m.klasse   // allebei dezelfde klasse (eerlijk)
      if (race2) { race2.stop(); race2 = null }
      wachtGo = { id: m.id }
      wisselBaan(m.baan)   // dezelfde baan als wie de race koos (een oudere versie stuurt niets: Neonstad)
      stuurSpoken()
      if (klaar) net.stuurZeker({ t: 'klaar', id: m.id })
      wachtScherm()
      return
    }
    if (m.t === 'klaar' && benIkSpeler1 && wachtGo && m.id === wachtGo.id) { vriendKlaar = true; klaarZetels.add(z); probeerGo(); return }
    if (m.t === 'go' && !benIkSpeler1 && wachtGo && m.id === wachtGo.id) {
      if (klaar) { wachtGo = null; startSamen() } else wachtGo.go = true   // met de groep: ik laad nog, ik begin zodra het kan
      return
    }
    if (m.t === 'spook' || m.t === 'spookbaan') { if (!groep) ontvangSpook(m); return }
    if (m.t === 'opnieuw') {
      if (benIkSpeler1 && (toestand === 'einde' || toestand === 'titel')) { meld(T('{naam} wil nog een keer!', { naam: groep ? (spelers[z - 1] && spelers[z - 1].naam) || '' : vriend }), 1800); kiesSamen(rondes) }
      return
    }
    if (race2) {
      if (m.t === 'cs' && Array.isArray(m.l)) { if (groep && z === 1) for (const c of m.l.slice(0, 6)) if (c && computerZetels.includes(Number(String(c.van).slice(1)))) race2.ontvang(c); return }
      race2.ontvang(m)
      if ((m.t === 'binnen' || m.t === 'kapot') && toestand === 'einde') eindeSamen()
    }
  }
  // met de groep: wat binnenkomt over het groepskanaal ({ z, m })
  function ontvangGroep(p) {
    const z = p && Number(p.z), m = p && p.m
    if (!Number.isInteger(z) || z < 1 || z > spelers.length || z === mijnZetel || spelers[z - 1].computer || !m || typeof m !== 'object') return
    if (m.van != null) {   // een bericht over een computerschip: alleen van zetel 1
      const cz = Number(String(m.van).slice(1))
      if (z !== 1 || String(m.van) !== zid(cz) || !computerZetels.includes(cz)) return
    } else if (m.t !== 'cs') m.van = zid(z)
    ontvangNet(m, z)
  }
  async function verbindSamen() {
    if (groep) {
      const stuur = m => { try { spelKanaal.send({ type: 'broadcast', event: 'hxg', payload: { z: mijnZetel, m } }) } catch (e) { } }
      net = { stuurZeker: stuur, stuurSnel: stuur, modus: () => 'groep', sluit() {} }
      spelKanaal.on('broadcast', { event: 'hxg' }, b => { const z = Number(b?.payload?.z); if (b?.van === undefined || spelers[z - 1]?.id === b.van) ontvangGroep(b.payload) }) // 31 dec 2026: alleen op je eigen stoel
    } else {
    const { maakSpelNet } = await import('./spelnet.js?v=1')
    net = maakSpelNet({ spelKanaal, host: !!benIkSpeler1, naam: 'hxg', isActief: () => doos.isConnected, opBericht: ontvangNet })
    if (benIkSpeler1) net.verbind()
    }
    samenTimer = setInterval(() => {
      if (!doos.isConnected) { clearInterval(samenTimer); return }
      const nu = performance.now()
      if (nu - laatsteHallo > 1500) { laatsteHallo = nu; net.stuurZeker({ t: 'hallo', klaar, id: wachtGo && !benIkSpeler1 ? wachtGo.id : null }) }
    }, 500)
  }
  function stuurSnel() {   // elk beeld (in de lus van hexGL): je plek, ongeveer 15 keer per seconde
    if (!net || !race2 || toestand !== 'race') return
    const nu = performance.now()
    if (nu - laatsteSnel > (groep ? 250 : 66)) {
      laatsteSnel = nu; net.stuurSnel(race2.standBericht())
      if (groep && benIkSpeler1 && computerZetels.length) net.stuurSnel({ t: 'cs', l: race2.computerBerichten() })
    }
  }
  function eindeSamen() {
    const lijst = race2.stand(), ik = lijst.find(r => r.ik), anderen = lijst.filter(r => !r.ik)
    const klaarAnder = anderen.length > 0 && anderen.every(r => r.binnen != null || r.kapot)
    const ikWin = lijst[0] && lijst[0].ik && klaarAnder
    const winnaar = lijst[0] && !lijst[0].kapot ? lijst[0].naam : null
    const kop = !klaarAnder ? (groep ? T('Wachten op de anderen…') : T('Wachten op {naam}…', { naam: vriend })) : ikWin ? '🥇 ' + T('Jij wint!') : (!winnaar ? '💥 ' + T('Schip kapot') : '🏁 ' + T('{naam} wint!', { naam: winnaar }))
    const regels2 = lijst.map((r, i) => (i + 1) + '. ' + (r.ik ? T('Jij') : r.naam) + '  ' + (r.kapot ? T('kapot') : r.binnen != null ? H.tijdTekst(r.binnen) : '…'))
    if (!klaarAnder) regels2.push(groep ? T('Nog onderweg: {namen}', { namen: anderen.filter(r => r.binnen == null && !r.kapot).map(r => r.naam).join(', ') }) : T('{naam} is nog onderweg.', { naam: vriend }))
    void ik
    if (klaarAnder && !uitslagKlaar) { uitslagKlaar = true; tril(ikWin ? [30, 40, 30, 40, 80] : [30, 40, 30]); if (ikWin) try { bkcore.Audio.playPB() } catch (e) { } }
    spellaag.toon(kop, regels2.join('\n'), [
      ['↻ ' + T('Nog een keer'), () => { if (benIkSpeler1) kiesSamen(rondes); else { net.stuurZeker({ t: 'opnieuw' }); wachtScherm() } }, undefined, 'nogeens'],
      [T('Menu'), naarMenu, true, 'menu'],
    ], { lijst: true })
  }
  function computerScherm() {
    kiesTegenstander(spellaag, { kop: '🤖 ' + T('Race tegen de computer'), samen: false, terug: titelScherm,
      tekst: T('Gewonnen: {m}× makkelijk, {n}× normaal, {s}× moeilijk', { m: winst.makkelijk, n: winst.normaal, s: winst.moeilijk }) + '\n' + T('Rij door de paarse blokken voor een power-up. Gebruik hem met de knop rechts of de spatiebalk.'),
      kies: niveau => spellaag.toon('🤖 ' + T('Tegen hoeveel schepen?'), '', [
        [T('1 tegenstander'), () => kies(3, { niveau, aantal: 1 }), undefined, 'aantal-1'],
        [T('{n} tegenstanders', { n: 3 }), () => kies(3, { niveau, aantal: 3 }), undefined, 'aantal-3'],
        [T('{n} tegenstanders', { n: 5 }), () => kies(3, { niveau, aantal: 5 }), undefined, 'aantal-5'],
        [T('Terug'), computerScherm, true, 'terug'],
      ], { lijst: true }) })
  }
  // de computerschepen en power-ups (hexgl-race.js): opnieuw maken als het aantal of niveau anders is
  function zetRace() {
    if (samen) {
      if (race2) { race2.stop(); race2 = null }
      const opties = groep ? {
        computers: benIkSpeler1 ? computerZetels.length : 0, computerIds: computerZetels.map(zid), computerNamen: computerZetels.map(z => spelers[z - 1].naam), stuurComputers: benIkSpeler1,
        vrienden: spelers.map((sp, i) => i + 1).filter(z => z !== mijnZetel && (!spelers[z - 1].computer || !benIkSpeler1)).map(z => ({ id: zid(z), naam: spelers[z - 1].naam || T('Speler {n}', { n: z }), kleur: GROEP_KLEUREN[(z - 1) % GROEP_KLEUREN.length] })),
        mijnId: zid(mijnZetel), ikOpzij: GROEP_STROOK[(mijnZetel - 1) % GROEP_STROOK.length],
      } : { computers: 0, vrienden: [{ id: 'vriend', naam: vriend, kleur: 0xff5a6e }] }
      race2 = maakRace(hexGL, { ...opties, powerups: true, herstart,
        opStuur: m => net && net.stuurZeker(m),
        opMelding: t => meld(t), opPowerup: item => { itemKnop.textContent = item ? H.POWERUPS[item].icoon : ''; itemKnop.classList.toggle('vol', !!item) },
        opGeraakt: door => { tril([40, 30, 60]); meld(door === 'storing' ? T('Storing!') : T('Geraakt!')) } })
      race2.instelling = 'samen'; uitslagKlaar = false
      zetExtra({ update: dt => { race2.update(dt); stuurSnel() } })
      buhne.classList.add('computer'); itemKnop.classList.remove('vol'); clearInterval(plaatsTimer)
      const zetPlaats = () => { if (race2 && toestand === 'race') plaatsEl.innerHTML = race2.plaats() + '<small>/' + (groep ? spelers.length : 2) + '</small>' }
      zetPlaats(); plaatsTimer = setInterval(zetPlaats, 250)
      return
    }
    const instelling = computer ? computer.niveau + ':' + computer.aantal + ':' + (spelsoort || '') : ''
    if (race2 && (!computer || race2.instelling !== instelling)) { race2.stop(); race2 = null }
    buhne.classList.toggle('computer', !!computer)
    itemKnop.classList.remove('vol')
    clearInterval(plaatsTimer)
    if (!computer) { zetTijdrit(); return }
    if (spookSchip) { spookSchip.stop(); spookSchip = null }
    if (!race2) {
      race2 = maakRace(hexGL, { computers: computer.aantal, niveau: computer.niveau, powerups: true, herstart, modellen: tegenModellen,
        uitschakel: spelsoort === 'uitschakel', opUit: (weg, plaats) => uitgeschakeld(weg, plaats),
        opMelding: t => meld(t), opPowerup: item => { itemKnop.textContent = item ? H.POWERUPS[item].icoon : ''; itemKnop.classList.toggle('vol', !!item) },
        opGeraakt: door => { tril([40, 30, 60]); meld(door === 'storing' ? T('Storing!') : T('Geraakt!')) } })
      race2.instelling = instelling
    }
    zetExtra(race2)
    race2.reset()
    const zetPlaats = () => { if (race2 && toestand === 'race') plaatsEl.innerHTML = race2.plaats() + '<small>/' + (computer.aantal + 1) + '</small>' }
    zetPlaats(); plaatsTimer = setInterval(zetPlaats, 250)
  }
  function kiesSturen() {
    if (instellingen.sturen === 'kantel') { instellingen.sturen = 'duim'; kantel.stop(); bewaarInstellingen(); instellingenScherm(); return }
    instellingen.sturen = 'kantel'; const p = kantel.start(); instellingenScherm()
    p.then(uit => {
      if (dicht || instellingen.sturen !== 'kantel') return
      if (uit !== 'aan') { instellingen.sturen = 'duim'; kantel.stop() }
      bewaarInstellingen()
      if (doos.querySelector('.hx-laag [data-keus=sturen]')) instellingenScherm(uit === 'aan' ? '' : uit === 'nee' ? T('Je telefoon gaf geen toestemming voor kantelen. Sluit de app helemaal, open hem opnieuw en kies dan Sta toe.') : T('Ik merk geen beweging. Dit toestel heeft geen kantelsensor, of die staat uit.'))
    })
  }
  function instellingenScherm(melding = '') {
    const aanUit = b => T(b ? 'aan' : 'uit'), kantelt = instellingen.sturen === 'kantel'
    kantelMeter = null
    if (kantelt) { kantelMeter = document.createElement('div'); kantelMeter.className = 'hx-kantelmeter'; kantelMeter.innerHTML = '<i></i>' }
    spellaag.toon('⚙️ ' + T('Instellingen'), melding || (kantelt ? T('Kantel je telefoon als een stuur: het bolletje beweegt mee. Rechts op het scherm is gas, links is de rem.') : T('Snel is harder en moeilijker. Een lagere kwaliteit is soepeler op een oudere telefoon.')), [
      [T('Sturen: {k}', { k: T(kantelt ? 'Kantelen' : 'Met je duim') }), kiesSturen, undefined, 'sturen'],
      ...(kantelt ? [[T('Gevoelig: {k}', { k: T(['Laag', 'Normaal', 'Hoog'][instellingen.gevoelig]) }), () => { instellingen.gevoelig = (instellingen.gevoelig + 1) % 3; bewaarInstellingen(); instellingenScherm() }, undefined, 'gevoelig']] : []),
      [T('Klasse: {k}', { k: T(KLASSE_NAAM[instellingen.klasse]) }), () => { instellingen.klasse = 1 - instellingen.klasse; bewaarInstellingen(); instellingenScherm() }, undefined, 'klasse'],
      [T('Kwaliteit: {k}', { k: T(KWALITEIT_NAAM[instellingen.kwaliteit]) + (instellingen.scherp ? ', ' + T('minder scherp') : '') }), () => {
        instellingen.automatisch = false; instellingen.scherp = 0   // zelf gekozen: dan blijven we eraf
        instellingen.kwaliteit = (instellingen.kwaliteit + 1) % H.KWALITEIT.length; bewaarInstellingen(); instellingenScherm()
        klaar = false; clearTimeout(opnieuwTimer)
        if (window.bkcore && bkcore.hexgl && bkcore.hexgl.HexGL) opnieuwTimer = setTimeout(() => maakKlaar(), 700)   // als je klaar bent met kiezen
      }, undefined, 'kwaliteit'],
      [T('Vanzelf lager bij haperen: {k}', { k: aanUit(instellingen.automatisch) }), () => { instellingen.automatisch = !instellingen.automatisch; instellingen.scherp = 0; bewaarInstellingen(); instellingenScherm() }, undefined, 'automatisch'],
      [T('Look: {k}', { k: T(instellingen.look === 'neon' ? 'Neon nacht' : 'Klassiek') }), () => {
        instellingen.look = instellingen.look === 'neon' ? 'klassiek' : 'neon'; bewaarInstellingen(); instellingenScherm()
        klaar = false; clearTimeout(opnieuwTimer)   // de plaatjes moeten opnieuw geladen worden
        if (window.bkcore && bkcore.hexgl && bkcore.hexgl.HexGL) opnieuwTimer = setTimeout(() => maakKlaar(), 700)
      }, undefined, 'look'],
      [T('Meters: {k}', { k: aanUit(instellingen.meters) }), () => { instellingen.meters = !instellingen.meters; bewaarInstellingen(); instellingenScherm() }, undefined, 'meters'],
      [T('Camera: {k}', { k: T(instellingen.camera === 'cockpit' ? 'Cockpit (FPV)' : 'Achter het schip') }), () => { wisselCamera(); instellingenScherm() }, undefined, 'camera'],
      [T('Terug'), titelScherm, true, 'terug'],
    ], { lijst: true, extra: kantelMeter })
  }
  // de camera: achter het schip (zoals HexGL) of in de cockpit (FPV, 26 dec 2026; CameraChase.js, modes.COCKPIT)
  function zetCamera() {
    camKnop.classList.toggle('aan', instellingen.camera === 'cockpit')
    zetCockpit()
    const cc = hexGL && hexGL.components && hexGL.components.cameraChase; if (!cc || !cc.modes) return
    if (cc.mode !== cc.modes.ORBIT) cc.mode = instellingen.camera === 'cockpit' ? cc.modes.COCKPIT : cc.modes.CHASE
  }
  // de binnenkant van je schip (26 dec 2026, plaatjes van Marcel): een liggend en een staand plaatje met een doorzichtig
  // raam, alleen geladen als je de cockpit kiest. De meters van Neon nacht staan dan op het scherm in het dashboard.
  const cockpitEl = doos.querySelector('.hx-cockpit')
  const COCKPIT = {
    liggend: new URL('./vendor/hexgl/cockpit/liggend.webp?v=1', import.meta.url).href,
    staand: new URL('./vendor/hexgl/cockpit/staand.webp?v=1', import.meta.url).href,
  }
  cockpitEl.onload = () => cockpitEl.classList.add('er')
  cockpitEl.onerror = () => cockpitEl.classList.remove('er')   // zonder plaatje: gewoon vrij zicht
  function zetCockpit() {
    const aan = instellingen.camera === 'cockpit'
    buhne.classList.toggle('cockpit', aan)
    if (!aan) return
    const [b, h] = maat(), staand = h > b, src = staand ? COCKPIT.staand : COCKPIT.liggend
    if (cockpitEl.src === src) return
    cockpitEl.classList.remove('er'); cockpitEl.classList.toggle('staand', staand); cockpitEl.src = src
  }
  // meebewegen: in de bocht schuift en helt de cockpit een klein beetje, bij een botsing schudt hij even
  const stil = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let cpX = 0, cpSchok = 0, cpTijd = 0
  function cockpitBeweeg(dt) {
    const c = ikCtrl(); if (!c || stil || instellingen.camera !== 'cockpit') return
    const stap = Math.min(4, dt || 1)
    cpTijd += stap
    if (c.collision.left || c.collision.right || c.collision.front) cpSchok = 1
    else cpSchok = Math.max(0, cpSchok - 0.05 * stap)
    cpX += (Math.max(-1, Math.min(1, c.roll / (c.rollAngle || 0.6))) - cpX) * Math.min(1, 0.12 * stap)
    const tril = (c.boost > 0 ? 0.8 : 0.3) * Math.min(1, c.getRealSpeedRatio())
    const x = cpX * 5 + Math.sin(cpTijd * 1.9) * cpSchok * 5, y = Math.sin(cpTijd * 1.3) * tril + Math.cos(cpTijd * 2.3) * cpSchok * 4
    buhne.style.setProperty('--cx', x.toFixed(2) + 'px'); buhne.style.setProperty('--cy', y.toFixed(2) + 'px')
    cockpitEl.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(' + (cpX * 0.5).toFixed(3) + 'deg)'
  }
  function wisselCamera() {
    instellingen.camera = instellingen.camera === 'cockpit' ? 'achter' : 'cockpit'
    bewaarInstellingen(); zetCamera()
    if (toestand === 'race') meld('🎥 ' + T(instellingen.camera === 'cockpit' ? 'Cockpit (FPV)' : 'Achter het schip'))
  }
  function bewaarInstellingen() {
    instellingenOpslag.bewaar(instellingen)
    if (hexGL) { hexGL.displayHUD = instellingen.meters; if (hexGL.hud) hexGL.hud.visible = instellingen.meters; zetNeonHud() }
  }
  function regels(terug) {
    spellaag.toon('❓ ' + T('Spelregels'), [
      T('Race met je zwevende schip over de baan. Haal de finish zo snel als je kunt.'),
      T('Banen (🗺️): negen brede banen, van een neonstad en de jungle tot de maan, Mars en binnen in een ruimteschip. Punten, medailles en de tijd van Tegen de klok zijn per baan eerlijk omgerekend. Spookschepen en records van de spelsoorten bewaart het spel per baan.'),
      T('Trucs op de baan: zijwind bij de windturbines, een sprong over een kloof (je haalt hem altijd), en op drie banen splitst de weg: de smalle weg heeft extra versnelling. Kleurt een ring bij de lava oranje, vlieg er dan doorheen voor een duw. In het ruimteschip geven de grote ringen altijd een duw.'),
      T('Nieuwe stukken baan: loopings, halve pijpen, steile kombochten en buizen waar je helemaal rond kunt, ook over het plafond. Een magneet houdt je vast, dus je hoeft daar niet te remmen. Mik op de gele ringen voor een duw. Over de groene stroken laad je je schild op.'),
      T('Telefoon: houd rechts op het scherm je duim neer voor gas. Sturen doe je met je linkerduim: schuif hem opzij. Schuif verder voor de luchtrem in een scherpe bocht.'),
      T('Liever kantelen? Zet in ⚙️ Instellingen Sturen op Kantelen. Dan stuur je door je telefoon als een stuur te draaien: rechts op het scherm is gas, links is de rem.'),
      T('Toetsen: W of ↑ gas, A en D of ← en → sturen, Q en E luchtrem, S of ↓ remmen, Esc pauze, R opnieuw. Een controller werkt ook.'),
      T('Elke keer dat je de rand raakt, kost dat schild. Is het schild op (of val je van de baan), dan ploft je schip om en sta je even later weer op de baan; dat kost tijd. Over de versnellingsstroken op de baan ga je sneller.'),
      T('Sprint is 1 ronde, de Grand Prix 3. Hoe sneller je bent, hoe meer punten (1 ronde in 50 seconden is 10.000 punten). In de klasse Snel ga je harder.'),
      T('Power-ups (in de race tegen de computer): 🛡️ schild (even onkwetsbaar), 🚀 raket (naar het schip vóór je), ⚡ boost, 💣 mijn (achter je op de baan), 🔧 reparatie (schild weer vol) en 🌀 storing (schepen in de buurt sturen even slecht). De tijdrit is zonder power-ups, zo blijft het scorebord eerlijk.'),
      T('Look: Neon nacht (standaard) of Klassiek, in ⚙️ Instellingen. Hapert het, dan zet HexGP het beeld vanzelf wat lager.'),
      T('Camera: achter je schip of in de cockpit (FPV), dan kijk je vanuit je eigen schip. Wissel tijdens de race met de knop 🎥 linksboven of de toets C, of kies het in ⚙️ Instellingen.'),
      T('Spelsoorten (🎮): Uitschakelrace (elke ronde valt de laatste af), Overleven (ontploffen is het einde), Tegen de klok (elk checkpoint geeft seconden erbij) en Kampioenschap (4 races, punten per plaats).'),
      T('Met Snel racen rijd je meteen, met je laatste voertuig en baan. Bij Meer races kies je eerst een spelsoort, dan je voertuig en dan de baan. Alle voertuigen zijn meteen vrij, en elk voertuig is ergens beter in. In de hangar kies je ook een lak (🎨) en een sticker (⭐); nieuwe speel je vrij met medailles en dagelijkse uitdagingen. De computerschepen rijden altijd als de klasse.'),
      T('Medailles: rij de sprint of Grand Prix snel genoeg voor brons, zilver of goud (per klasse). Tegen de computer: brons voor winnen op makkelijk, zilver op normaal, goud op moeilijk. Elke dag is er een nieuwe uitdaging, voor iedereen dezelfde; haal je hem dagen op rij, dan groeit je reeks 🔥.'),
      T('Spookschip: je beste sprint en Grand Prix worden bewaard. Kies 👻 en race tegen je eigen beste rit, of tegen die van een vriend. Race je in de chat samen met een vriend, dan krijgen jullie vanzelf elkaars beste rit.'),
      T('Gebaseerd op HexGL van Thibaut Despoulain, opgeknapt door Marat Arguinbaev (MIT-licentie). Het schip: Charnel. De andere schepen: Quaternius (CC0). De baan: Nobiax. Neon nacht: Marcel. Geluid: mu6k, qubodup, kangaroovindaloo, beman87, IFartInUrGeneralDirection en Licson.'),
    ].join('\n\n'), [[T('Terug'), terug, undefined, 'terug']], { lijst: true })
  }

  // ——— de race ———
  function race(n) {
    wil = null; rondes = n
    spellaag.sluit()
    bkcore.touch.release()
    hexGL.difficulty = spookKeus ? spookKeus.spook.klasse : klasseKeus != null ? klasseKeus : instellingen.klasse   // tegen een spook: zijn klasse (eerlijk)
    hexGL.tweakShipControls()
    {   // je schip uit de garage: de eigenschappen van de klasse maal die van het schip (de computer krijgt de klasse)
      const c = hexGL.components.shipControls, basis = {}
      for (const k of H.SCHIP_SLEUTELS) basis[k] = c[k]
      hexGL.basisSchip = basis
      Object.assign(c, H.schipWaarden(basis, H.schipVan(garage.schip)))
      if (spelsoort === 'overleven') c.shieldDamage *= 1.5   // overleven: de rand kost meer schild
    }
    if (herstart) herstart.reset()
    hexGL.displayHUD = instellingen.meters; zetCamera()
    hexGL.zetScherpte(SCHERPTE[instellingen.scherp]); maakMeter(); waak(true)
    const [b, h] = maat(); hexGL.resize(b, h)
    zetToestand('race'); eigenPauze = false
    if (hexGL.gameplay) hexGL.reset(rondes)
    else { hexGL.maxLaps = rondes; hexGL.start() }
    zetRace()
    if (document.hidden || menuPauze) pauzeer(menuPauze ? 'menu' : 'eigen')
  }
  function opnieuw() {
    if (!hexGL || !klaar) return
    if (samen) { if (benIkSpeler1 && toestand === 'einde') kiesSamen(rondes); return }
    spellaag.sluit(); bkcore.touch.release()
    zetToestand('race'); eigenPauze = false
    if (herstart) herstart.reset()
    if (soepel) soepel.rust(performance.now()); waak(true)
    hexGL.reset(rondes)
    zetRace()
  }
  function pauzeer(waarom) {
    if (toestand !== 'race' || !hexGL || samen) return   // samen kan de race niet stil (de klok van de ander loopt door)
    if (waarom === 'menu') menuPauze = true; else eigenPauze = true
    hexGL.setPaused(true); bkcore.touch.release()
    if (eigenPauze) spellaag.toon(T('Pauze'), rondes === 1 ? T('Sprint · 1 ronde') : T('Grand Prix · 3 rondes'), [
      ['▶ ' + T('Verder'), () => verder('eigen'), undefined, 'verder'],
      ['↻ ' + T('Opnieuw'), opnieuw, undefined, 'opnieuw'],
      [T('Menu'), naarMenu, true, 'menu'],
    ], { lijst: true })
  }
  function verder(waarom) {
    if (waarom === 'menu') menuPauze = false; else { eigenPauze = false; spellaag.sluit() }
    if (toestand === 'race' && hexGL && !eigenPauze && !menuPauze) { hexGL.setPaused(false); if (soepel) soepel.rust(performance.now()) }
  }
  function naarMenu() {
    if (spookSchip) { spookSchip.stop(); spookSchip = null }
    spookKeus = null; klasseKeus = null; spelsoort = null; kampioen = null; klokRace = null; uitUitslag = null; klokEl.style.display = 'none'
    if (samen && net && toestand === 'race' && race2) net.stuurZeker({ t: 'kapot' })   // de anderen wachten dan niet op jou
    if (race2) { race2.stop(); race2 = null }
    computer = null; buhne.classList.remove('computer'); itemKnop.classList.remove('vol'); clearInterval(plaatsTimer)
    if (hexGL) {
      hexGL.setPaused(true); hexGL.active = false
      bkcore.Audio.stop('bg'); bkcore.Audio.stop('wind'); bkcore.Audio.setDuck(false)
    }
    eigenPauze = false; waak(false)
    if (straksLager && !samen && lager()) maakKlaar()   // zelfs met weinig puntjes haperde het
    titelScherm()
  }
  function onRaceEnd(resultaat, ms, rondeTijden, aantal) {
    zetToestand('einde'); eigenPauze = false; waak(false)
    if (window.bkcore && bkcore.touch) bkcore.touch.release()
    const gefinisht = resultaat === 1 && ms > 0   // Gameplay.results.FINISH
    itemKnop.classList.remove('vol'); clearInterval(plaatsTimer)
    if (samen && race2) {
      race2.uitslag(ms, !gefinisht)
      if (net) net.stuurZeker(gefinisht ? { t: 'binnen', ms } : { t: 'kapot' })
      return eindeSamen()
    }
    if (spelsoort) return eindeSpelsoort(gefinisht, ms)
    if (computer && race2) return eindeComputer(gefinisht, ms)
    const wissel = aantal === 1 ? [T('Probeer de Grand Prix'), () => kiesNa(3), true, 'wissel'] : [T('Probeer de sprint'), () => kiesNa(1), true, 'wissel']
    const knoppen = [['↻ ' + T('Nog een keer'), opnieuw, undefined, 'nogeens'], wissel, [T('Menu'), naarMenu, true, 'menu']]
    if (!gefinisht) {
      spellaag.toon('💥 ' + T('Schip kapot'), T('Elke keer dat je de rand raakt, kost dat schild. Rem in scherpe bochten met Q of E, of trek je linkerduim verder opzij.'), knoppen, { lijst: true })
      return
    }
    // je rit als spookschip: je beste per sprint en Grand Prix
    const klasseNu = hexGL.difficulty === 1 ? 1 : 0, spookTekst = opnemer && opnemer.aantal() ? opnemer.tekst(ms, aantal, klasseNu) : null
    let spookRegel = ''
    if (spookTekst && H.beterSpook(spoken.eigen[aantal], { ms })) { spoken.eigen[aantal] = spookTekst; bewaarSpoken(); spookRegel = '👻 ' + T('Je nieuwe spookschip: deze rit') }
    const sneller = spookKeus && spookKeus.eigen ? '{t} sneller dan je eigen spook!' : '{t} sneller dan het spook van {naam}!'
    const langzamer = spookKeus && spookKeus.eigen ? '{t} langzamer dan je eigen spook' : '{t} langzamer dan het spook van {naam}'
    if (spookKeus) spookRegel = (ms < spookKeus.spook.ms ? '👻 ' + T(sneller, { t: H.verschilTekst(spookKeus.spook.ms - ms), naam: spookKeus.naam })
      : ms > spookKeus.spook.ms ? '👻 ' + T(langzamer, { t: H.verschilTekst(ms - spookKeus.spook.ms), naam: spookKeus.naam }) : '👻 ' + T('Precies even snel als het spook!')) + (spookRegel ? '\n' + spookRegel : '')
    const pt = H.punten(eerlijk(ms, klasseNu), aantal), oud = record()
    const nieuw = solo && typeof solo.nieuweScore === 'function' ? solo.nieuweScore(pt) : false   // ook naar het scorebord
    if (nieuw) { try { bkcore.Audio.playPB() } catch (e) { } }
    tril(nieuw ? [30, 40, 30, 40, 80] : [30, 40, 30])
    const regelsTekst = [T('Tijd {t} · {n} punten', { t: H.tijdTekst(ms), n: pt.toLocaleString(document.documentElement.lang === 'en' ? 'en' : 'nl') })]
    if (rondeTijden && rondeTijden.length > 1) regelsTekst.push(rondeTijden.map((t, i) => T('Ronde {r}: {t}', { r: i + 1, t: H.tijdTekst(t) })).join('\n'))
    if (Math.max(oud, pt)) regelsTekst.push(T('Record {n}', { n: Math.max(oud, pt) }))
    if (spookRegel) regelsTekst.push(spookRegel)
    regelsTekst.push(...medailleRegels(ms, aantal, klasseNu))
    const dagRegel0 = kijkUitdaging({ modus: 'tijdrit', rondes: aantal, klasse: klasseNu, ms, gefinisht: true, schild: hexGL.components.shipControls.shield })
    if (dagRegel0) regelsTekst.push(dagRegel0)
    const vrijRegel = nieuwVrij(); if (vrijRegel) regelsTekst.push(vrijRegel)
    spellaag.toon(nieuw ? T('🏆 Nieuw record: {n}!', { n: pt }) : '🏁 ' + T('Gefinisht!'), regelsTekst.join('\n'), knoppen, { lijst: true })
    if (nieuw) feest({ n: 60 })
  }
  function kiesNa(n) { rondes = n; spookKeus = null; klasseKeus = null; spelsoort = null; opnieuw() }
  const feest = maakFeest(doos)   // snippers bij een record of een overwinning (feestje.js)
  function eindeComputer(gefinisht, ms) {
    const lijst = race2.uitslag(ms, !gefinisht), plaats = lijst.findIndex(r => r.ik) + 1
    const oudeMedaille = H.computerMedaille(winst)
    if (gefinisht && plaats === 1) { winst[computer.niveau]++; winstOpslag.bewaar(winst); try { bkcore.Audio.playPB() } catch (e) { } }
    tril(plaats === 1 ? [30, 40, 30, 40, 80] : [30, 40, 30])
    const regels2 = lijst.map((r, i) => (i + 1) + '. ' + (r.ik ? T('Jij') : r.naam) + '  ' + (r.kapot ? T('kapot') : H.tijdTekst(r.binnen) + (r.geschat ? ' ' + T('(geschat)') : '')))
    const kop = !gefinisht ? '💥 ' + T('Schip kapot') : plaats === 1 ? T('🥇 Gewonnen!') : T('{p}e plaats', { p: plaats })
    const nieuweMedaille = H.computerMedaille(winst)
    if (nieuweMedaille !== oudeMedaille) regels2.push(H.MEDAILLE_ICOON[nieuweMedaille] + ' ' + T('Nieuwe medaille: {m}!', { m: T(H.MEDAILLE_NAAM[nieuweMedaille]) }))
    const dagRegel = kijkUitdaging({ modus: 'computer', rondes: hexGL.maxLaps === 1 ? 1 : 3, ms, gefinisht, schild: hexGL.components.shipControls.shield, plaats, niveau: computer.niveau, aantal: computer.aantal, powerups: race2.gebruikt() })
    if (dagRegel) regels2.push(dagRegel)
    const vrijRegel = nieuwVrij(); if (vrijRegel) regels2.push(vrijRegel)
    spellaag.toon(kop, regels2.join('\n'), [
      ['↻ ' + T('Nog een keer'), opnieuw, undefined, 'nogeens'],
      [T('Andere tegenstanders'), computerScherm, true, 'wissel'],
      [T('Menu'), naarMenu, true, 'menu'],
    ], { lijst: true })
    if (gefinisht && plaats === 1) feest({ n: 90 })
  }

  // ——— pauze, toetsen, maat ———
  const opPauze = e => { if (e.detail && e.detail.aan) pauzeer('menu'); else verder('menu') }
  window.addEventListener('fibro-spel-pauze', opPauze)
  const opZicht = () => { if (document.hidden) pauzeer('eigen'); waak(toestand === 'race' || !klaar) }   // app weg = geen vastloper
  const opWeg = () => waakhond.uit()
  window.addEventListener('pagehide', opWeg)
  document.addEventListener('visibilitychange', opZicht)
  const toets = e => {
    if (hangar.isOpen()) { if (hangar.toets(e)) e.preventDefault(); return }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (toestand === 'race' && !eigenPauze) { pauzeer('eigen'); e.preventDefault() }
      else if (toestand === 'race' && eigenPauze) { verder('eigen'); e.preventDefault() }
      return
    }
    if (e.code === 'KeyC' && !e.repeat && toestand === 'race' && !eigenPauze) { e.preventDefault(); wisselCamera(); return }
    if (e.code === 'KeyR' && (toestand === 'race' || toestand === 'einde')) { e.preventDefault(); opnieuw(); return }
    if (e.code === 'Space' && toestand === 'race' && race2 && !eigenPauze && !menuPauze) { e.preventDefault(); race2.gebruik(); return }
    if (e.code === 'Enter' && !e.repeat && toestand === 'titel' && (!document.activeElement || document.activeElement === document.body)) { e.preventDefault(); kies(1) }
  }
  window.addEventListener('keydown', toets)
  // ook ☰ werkt met je andere duim nog op het scherm (zie raceKnop)
  let menuAl = 0
  const opMenuVinger = e => { const k = !e.isPrimary && toestand === 'race' && e.target.closest && e.target.closest('#spelMenuKnop'); if (k && performance.now() - menuAl > 700) { menuAl = performance.now(); k.click() } }
  window.addEventListener('pointerdown', opMenuVinger, true)
  const volger = volgMaat(doos, m => { zetCockpit(); if (hexGL && klaar) hexGL.resize(Math.max(100, Math.round(m.breed)), Math.max(100, Math.round(m.hoog))) })
  // opruimen als het spel dichtgaat
  const weg = setInterval(() => {
    if (doos.isConnected) return
    clearInterval(weg); dicht = true; if (groep && net && toestand === 'race') net.stuurZeker({ t: 'kapot' })
    hangar.dicht(); clearTimeout(opnieuwTimer); clearTimeout(vastTimer)
    clearInterval(plaatsTimer); clearInterval(samenTimer); clearTimeout(goTimer); if (net) try { net.sluit() } catch (e) { }
    try { if (race2) race2.stop(); if (hexGL) hexGL.dispose(); bkcore.Audio.stop('bg'); bkcore.Audio.stop('wind') } catch (e) { }
    kantel.stop(); if (losTouch) losTouch()
    window.removeEventListener('pointerdown', opMenuVinger, true); if (instellingen.sturen === 'kantel') zetSchermVast(false)
    volger.stop()
    clearTimeout(laadTimer); waakhond.uit(); window.removeEventListener('pagehide', opWeg)
    window.removeEventListener('fibro-spel-pauze', opPauze); document.removeEventListener('visibilitychange', opZicht); window.removeEventListener('keydown', toets)
  }, 1000)

  titelScherm()
  begin()
  if (samen) verbindSamen()

  // voor de browsertest
  window.__hexgl = {
    H, toestand: () => toestand, klaar: () => klaar, hexGL: () => hexGL, rondes: () => rondes, instellingen: () => ({ ...instellingen }),
    pauze: () => ({ eigen: eigenPauze, menu: menuPauze, hexgl: !!(hexGL && hexGL.paused) }),
    cockpitSchok: () => cpSchok, race: () => race2, baan: () => baan, stadExtra: () => stadExtra, wisselBaan, maakKlaar, meter: () => soepel, straksLager: () => straksLager, eerlijk, computer: () => computer, wisselCamera, cameraModus: () => { const cc = hexGL && hexGL.components && hexGL.components.cameraChase; return cc ? cc.mode : null }, naarMenu, neon: () => neonFx, weglicht: () => weglicht, herstart: () => herstart, spelsoort: () => spelsoort, klokRace: () => klokRace, kampioen: () => kampioen, modi: () => H.leesModi(modi), garage: () => ({ ...garage }), medailles: () => ({ ...medailles }), dag: () => ({ ...dag }), uitdaging, spoken: () => H.leesSpoken(spoken), hangar: () => hangar.stand(), spookKeus: () => spookKeus, spookSchip: () => spookSchip, opnemer: () => opnemer, winst: () => ({ ...winst }), samen: () => ({ samen, groep, mijnZetel: groep ? mijnZetel : 0, vriendGezien, vriendKlaar, klaarZetels: [...klaarZetels], net: net && net.modus() }),
    einde: (ms, gefinisht = true, aantal = rondes) => { if (hexGL) { hexGL.active = false } onRaceEnd(gefinisht ? 1 : 2, ms, [ms], aantal) },
  }
}
