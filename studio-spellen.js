// studio-spellen.js (v1, 25 nov 2026) - de spellen uit Stekky Studio (spelmaker.js). Dit bestand schrijft
// tests/tools/studio-spel-installeer.mjs; met de hand aanpassen hoeft niet.
//
// In gewone woorden: elk spel hier staat vanzelf overal waar een spel moet staan: de Store, het spelmenu in de chat,
// tegen de computer (spel.html), Home, Profiel > Widgets, uitnodigingen, het spelicoon en het titelscherm. Wat erin
// zit (chatbalk, webcam, spraak) staat bij 'met' en 'spraak'. Het spel zelf staat in <id>-ui.js (het scherm) en
// <id>.js (de computerspeler, export bot).
//   { id, soort: 'beurt'|'kaart', naam: [nl, en], icoon, uitleg: [nl, en], v, met: { vriend, computer, chatbalk, webcam },
//     spraak: 'knop'|'vanzelf'|'uit', titel: '' | id van een spel waarvan het titelscherm en de muziek gebruikt worden,
//     max: hoeveel spelers hoogstens (25 nov 2026; meer dan 2 = ook met de groep, groepkaartspel.js),
//     zonderKanaal: true = je speelt alleen, zonder niveau en zonder computerspeler (27 nov 2026, Video Poker),
//     platform: true = een platformspel met zijn levels in <id>-levels.js (16 dec 2026: de 🧱 Leveleditor in Studio) }

export const STUDIO_SPELLEN = [
  {"id":"eenendertigen","soort":"kaart","naam":["Eenendertigen","Thirty-One"],"icoon":"🎲","uitleg":["Ruil kaarten met de tafel en kom zo dicht mogelijk bij 31 in één kleur. Klop als je denkt dat je genoeg hebt!","Swap cards with the table and get as close to 31 as you can in one suit. Knock when you think you have enough!"],"v":19,"max":6,"met":{"vriend":true,"computer":true,"chatbalk":true,"webcam":true},"spraak":"vanzelf","titel":"pesten"},
  {"id":"pokertexasholdem","soort":"kaart","naam":["Gilded Age Poker","Gilded Age Poker"],"icoon":"🎲","uitleg":["Texas Hold'em tegen de computer, een vriend of je groep: twee eigen kaarten, vijf op tafel, en bluffen maar. Speel met speelfiches, of zet je casino-tokens in.","Texas Hold'em against the computer, a friend or your group: two cards of your own, five on the table, and bluff away. Play with chips, or bet your casino tokens."],"v":22,"met":{"vriend":true,"computer":true,"chatbalk":true,"webcam":true},"spraak":"vanzelf","titel":"pesten","max":6},
  {"id":"videopoker","soort":"kaart","naam":["Video Poker","Video Poker"],"icoon":"🎰","uitleg":["Jacks or Better tegen de automaat: 5 kaarten, houd wat je wilt en ruil de rest één keer. Een paar boeren of beter betaalt uit, een royal flush 250×. Met of zonder casino-tokens.","Jacks or Better against the machine: 5 cards, hold what you like and swap the rest once. A pair of jacks or better pays, a royal flush 250×. With or without casino tokens."],"v":19,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"pesten","zonderKanaal":true},
  {"id":"hogerlager","soort":"kaart","naam":["Hoger of lager","Higher or lower"],"icoon":"🃏","uitleg":["Je ziet een kaart: is de volgende hoger of lager? Snel, simpel en spannend. Ook als wachtspelletje bij Poker en Black Jack. Met of zonder casino-tokens (18+).","You see a card: is the next one higher or lower? Quick, simple and exciting. Also a waiting game at Poker and Black Jack. With or without casino tokens (18+)."],"v":15,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"pesten","zonderKanaal":true},
  {"id":"fruitautomaat","soort":"kaart","naam":["Fruitautomaat","Fruit machine"],"icoon":"🍒","uitleg":["Een klassieke fruitautomaat met drie rollen: kersen, citroenen, bellen en de 7. Drie dezelfde wint, drie zevens 200×. Met of zonder casino-tokens (18+).","A classic fruit machine with three reels: cherries, lemons, bells and the 7. Three of a kind wins, three sevens 200×. With or without casino tokens (18+)."],"v":17,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"pesten","zonderKanaal":true},
  {"id":"geomonarena","soort":"beurt","naam":["Geomon Arena","Geomon Arena"],"icoon":"⚔️","uitleg":["Laat je geomon vechten tegen die van een vriend, of ruil geomon met elkaar. Ook om te oefenen tegen de computer.","Let your geomon fight a friend's, or trade geomon with each other. Also to practise against the computer."],"v":73,"met":{"vriend":true,"computer":true,"chatbalk":true,"webcam":true},"spraak":"knop","titel":""},
  {"id":"sprongbot","soort":"arcade","naam":["Sprongbot","Jumpbot"],"icoon":"🤖","uitleg":["Een platformspel: spring als kleine robot door een fabriek vol stekels, munten en vijanden. Alleen of samen met een vriend. Schuif om te lopen, tik om te springen (2x = dubbel) en bouw blokken.","A platformer: jump as a little robot through a factory full of spikes, coins and enemies. Alone or together with a friend. Slide to walk, tap to jump (twice = double) and build blocks."],"v":1,"met":{"vriend":true,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"platform":true},
  {"id":"tegels2048","soort":"arcade","naam":["2048","2048"],"icoon":"🔢","uitleg":["Het bekende puzzelspel: veeg de tegels en tel ze op tot 2048. Twee dezelfde getallen worden er één. Simpel, maar je blijft spelen. Ook goed als wachtspelletje.","The famous puzzle game: swipe the tiles and add them up to 2048. Two equal numbers become one. Simple, but you keep playing. Also great as a waiting game."],"v":1,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"bron":{"spel":"2048","maker":"Gabriele Cirulli","licentie":"MIT","url":"https://github.com/gabrielecirulli/2048"}},
  {"id":"parity","soort":"arcade","naam":["Parity","Parity"],"icoon":"🟰","uitleg":["Een slimme getallenpuzzel met 100 levels: verschuif je keuze over het bord en maak alle negen getallen gelijk. Elke stap telt er één bij. Makkelijk om te leren, lastig om te winnen.","A clever number puzzle with 100 levels: move your selection across the board and make all nine numbers equal. Every step adds one. Easy to learn, hard to beat."],"v":1,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"bron":{"spel":"Parity","maker":"Abe Fehr","licentie":"MIT","url":"https://github.com/abejfehr/parity"}},
  {"id":"sudoku","soort":"arcade","naam":["Sudoku","Sudoku"],"icoon":"🧩","uitleg":["De klassieke cijferpuzzel: vul het bord zo dat elk cijfer in elke rij, kolom en elk blok één keer staat. Vier niveaus, van makkelijk tot heel moeilijk, en altijd een nieuwe puzzel.","The classic number puzzle: fill the board so every digit appears once in every row, column and box. Four levels, from easy to very hard, and always a new puzzle."],"v":1,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"bron":{"spel":"sudoku-js","maker":"Thomas Baruchel","licentie":"MIT","url":"https://github.com/baruchel/sudoku-js"}},
  {"id":"torenbouw","soort":"arcade","naam":["Torenbouw","Tower Building"],"icoon":"🏗️","uitleg":["Bouw de hoogste toren: tik op het goede moment en laat de verdieping van de kraan vallen. Precies in het midden is perfect en geeft extra punten. Drie keer mis en het is voorbij.","Build the tallest tower: tap at the right moment and drop the floor from the crane. Right in the middle is perfect and gives extra points. Miss three times and it's over."],"v":1,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"bron":{"spel":"Tower Building","maker":"BMQB","licentie":"MIT","url":"https://github.com/iamkun/tower_game"}},
  {"id":"edelmijn","soort":"arcade","naam":["Edelmijn","Gem Mine"],"icoon":"⛏️","uitleg":["Drie op een rij in een mijn: wissel edelstenen, maak boren, TNT en nucleair, sla rotsen kapot en laat mijnkarretjes zakken. 30 levels, van de Bovenmijn tot de Kristalgrot.","Match three in a mine: swap gems, make drills, TNT and nuclear, smash rocks and lower mine carts. 30 levels, from the Upper Mine to the Crystal Cave."],"v":1,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"bron":{"spel":"match3","maker":"remarkablegames","licentie":"MIT","url":"https://github.com/remarkablegames/match3"}},
  {"id":"elematter","soort":"arcade","naam":["Elematter","Elematter"],"icoon":"🔮","uitleg":["De wezens van de vier elementen willen het Hartkristal stelen! Bouw torens van aarde, water, lucht en vuur langs de oude weg en hou 20 golven tegen. Elk element is sterk tegen een ander, en elke 5 golven komt er een baas.","The creatures of the four elements want to steal the Heart Crystal! Build towers of earth, water, air and fire along the old road and hold off 20 waves. Each element is strong against another, and every 5 waves a boss comes."],"v":1,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"bron":{"spel":"Elematter","maker":"Jack Rugile","licentie":"MIT","url":"https://github.com/js13kGames/elematter"}},
  {"id":"patience","soort":"arcade","naam":["Patience","Solitaire"],"icoon":"🃏","uitleg":["Het bekende kaartspel voor één: leg alle kaarten per kleur van aas tot heer op de vier stapels. Sleep de kaarten, met ongedaan maken, een hint en automatisch afmaken. Makkelijk (1 kaart trekken), normaal (3) of moeilijk.","The classic card game for one: put all cards by suit from ace to king on the four piles. Drag the cards, with undo, a hint and auto-finish. Easy (draw 1), normal (draw 3) or hard."],"v":1,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"bron":{"spel":"js-solitaire","maker":"Radovan Janjic","licentie":"MIT","url":"https://github.com/rjanjic/js-solitaire"}},
  {"id":"tanks","soort":"arcade","naam":["Tanks of Freedom","Tanks of Freedom"],"icoon":"🪖","uitleg":["Strategie in pixelart: twee legers met soldaten, tanks en helikopters vechten om de kaart. Neem gebouwen in, maak eenheden en verover het hoofdkwartier van de ander. 11 kaarten, tegen de computer of samen op één telefoon.","Pixel-art strategy: two armies of soldiers, tanks and helicopters fight over the map. Capture buildings, build units and take the other side's headquarters. 11 maps, against the computer or together on one phone."],"v":1,"met":{"vriend":false,"computer":true,"chatbalk":false,"webcam":false},"spraak":"uit","titel":"","arcade":true,"scoresoort":"winst","bron":{"spel":"Tanks of Freedom","maker":"P1X","licentie":"MIT","url":"https://github.com/w84death/Tanks-of-Freedom"}},
  {"id":"duelyst","soort":"arcade","naam":["OpenDuelyst","OpenDuelyst"],"icoon":"⚔️","uitleg":["Tactisch kaartspel op een veld van 9 bij 5: zes legers, elk met een generaal, minions, spreuken en artefacten. Speel kaarten, loop en val aan, en versla de generaal van de ander. Met de echte animaties van Duelyst en alle 299 kaarten van de basisset: bouw je eigen decks. Tegen de computer, samen op één telefoon of online met een vriend.","Tactical card game on a 9 by 5 battlefield: six factions, each with a General, minions, spells and artifacts. Play cards, move and attack, and defeat the enemy General. With the original Duelyst animations and all 299 cards of the core set: build your own decks. Against the computer, together on one phone or online with a friend."],"v":1,"met":{"vriend":true,"computer":true,"chatbalk":true,"webcam":false},"spraak":"uit","titel":"","arcade":true,"scoresoort":"winst","bron":{"spel":"OpenDuelyst","maker":"Counterplay Games","licentie":"CC0","url":"https://github.com/open-duelyst/duelyst"}},
]

// Engels: de naam en de uitleg (de Nederlandse tekst is de sleutel, zoals in taal-en.js)
if (typeof window !== 'undefined') {
  const en = window.FIBRO_EN ||= {}
  for (const s of STUDIO_SPELLEN) { en[s.naam[0]] ??= s.naam[1]; en[s.uitleg[0]] ??= s.uitleg[1] }
}

export const studioSpel = id => STUDIO_SPELLEN.find(s => s.id === id) || null
export const spelBestand = s => './' + s.id + '-ui.js?v=' + s.v
export const regelBestand = s => './' + s.id + '.js?v=' + s.v
export const levelBestand = s => './' + s.id + '-levels.js?v=' + s.v   // alleen bij platform: true
export const spelIcoon = s => 'spelicoon/' + s.id + '.webp?v=' + s.v

// De computerspeler pas ophalen als je tegen de computer speelt. maakSoloKanaal (solo.js) wil meteen een bot; tot het
// bestand er is, wachten de berichten even.
export function luieBot(s) {
  return opties => {
    let echt = null, wacht = [], gestopt = false
    import(regelBestand(s)).then(m => {
      if (gestopt) return
      echt = m.bot(opties)
      for (const [e, p] of wacht) echt.ontvang(e, p)
      wacht = null
    }).catch(e => console.warn('[studio-spel]', s.id, e))
    return {
      ontvang(e, p) { if (echt) echt.ontvang(e, p); else if (wacht) wacht.push([e, p]) },
      stop() { gestopt = true; if (echt && echt.stop) echt.stop() },
    }
  }
}

// Profiel > Widgets: de widget van een Studio-spel (spel_<id>), net als Pesten (2 x 1)
export function studioWidgetDef(n) {
  const s = typeof n === 'string' && n.startsWith('spel_') ? studioSpel(n.slice(5)) : null
  return s ? { id: 'spel_' + s.id, icon: s.icoon, titel: s.naam[0], w: 2, h: 1 } : null
}
