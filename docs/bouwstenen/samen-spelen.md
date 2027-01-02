# Samen spelen, computerspelers en scores

*Hoort bij het pakhuis: [BOUWSTENEN.md](../../BOUWSTENEN.md).*

### Samen spelen (het spelkanaal)
| Bouwsteen | Wat het doet |
|---|---|
| `vastestap.js` | **Overal even snel** (31 dec 2026): `maakVasteStap({ hz })` zegt per beeldje hoeveel stappen je spel moet doen, dus op een scherm van 120 Hz gaat het niet twee keer zo snel. Voor spellen die per stap rekenen (Neo Paddle, Flapper, Space Invaders). Rekent jouw spel met verstreken tijd (`dt`), dan heb je hem niet nodig. Tests: `tests/ui/test-vastestap.mjs`, `proef546`. |
| `groepspel.js` | **2 tot 6 spelers** over één kanaal: de gastheer heeft de stand, de anderen sturen acties, de computer speelt lege zetels en wie weggaat. Geef alleen je regels mee (`doeStap`, `computerStap`, `geldigeStand`, `aanZet`, `volgendeRonde`). Ook tegen de computer. **Geheime kaarten** (31 dec 2026): met `regels.geheim` (`geheimeHanden()` uit `kaarten-motor.js`) krijgt elke speler alleen zijn eigen kaarten; altijd meegeven bij een kaartspel (`tests/kaart/test-geheime-kaarten.mjs` let erop). De telefoon van de gastheer deelt en kent wel alle kaarten. |
| `delerkanaal.js` | **Kaartspel met z'n tweeën zonder dat iemand de kaarten van de ander krijgt** (31 dec 2026), voor spellen die zelf hun zetten sturen (Pesten, Toepen, Black Jack, OpenDuelyst, Tanks of Freedom): `maakDelerKanaal(spelKanaal, { ik, regels, onNieuw, onOudeVersie, bewaar, haalOp, onKwijt })`. Speler 1 deelt en heeft de echte stand; speler 2 stuurt alleen wat hij wil doen en krijgt een stand met dichte kaarten plus zijn eigen kaarten (`geheimeHanden`, `kaarten-motor.js`). Raakt een bericht kwijt, dan vraagt hij het nog eens. Met `bewaar` en `haalOp` (`maakBewaarplek('fibro_<spel>_vriend')`) gaat een potje verder als speler 1 het spel sluit en weer opent. `stil(staat)`: er veranderde iets waar speler 2 niets van mag merken. Je kunt `beurtnet.js` erbovenop zetten (zie `duelyst-ui.js`). Een nieuw kaartspel gebruikt liever `groepspel.js`. Tests: `tests/kaart/test-delerkanaal.mjs`, `proef548.py`. |
| `groepkaartspel.js` | Een spel starten in de groepschat: uitnodiging, wachtkamer, 🤖 erbij, pushmelding. Kaartspellen én arcadespellen met `max` > 2 en `met.vriend` (`metGroep`, sinds 25 dec 2026: HexGL). Het spel krijgt `start({ spelKanaal, spelers, mijnZetel, groepId })`. |
| `spelverbinding.js` | Het spelkanaal in de chat (Supabase Realtime) dat een verbroken verbinding overleeft. |
| `veiligbericht.js` | **Maakt elk spelbericht van een ander schoon** (30 dec 2026): `veiligBericht(bericht)` maakt van elke `<` een `‹`, dus er kan geen HTML of script mee. Zit al in `spelverbinding.js`, `groepkaartspel.js` en `spelnet.js`; een spel hoeft er niets voor te doen. Komt er een nieuwe ingang voor spelberichten, gebruik hem daar ook. **Zet in een spel toch nooit iets van de ander zonder `esc()` in `innerHTML`.** Tests: `tests/spelbouwstenen/test-veiligbericht.mjs` en `proef534.py` |
| `spelnet.js` | **Snelle** berichten rechtstreeks tussen telefoons (WebRTC) voor actiespellen; Supabase alleen om te verbinden. |
| `p2pkanaal.js` | **Eerst rechtstreeks (p2p), als reserve via de server**, voor beurtspellen (27 dec 2026, eerst voor Tanks of Freedom). `maakP2pKanaal(spelKanaal, { host, naam, levend })` doet zich voor als een spelkanaal (`on`, `send`), dus geef het zo aan `beurtnet.js`. Gebruikt `spelnet.js`; elk bericht wordt bevestigd en gaat anders alsnog via de server; `modus()` = 'direct', 'turn' of 'server'; `stop()`. |
| `beurtnet.js` | **Een beurtspel online met een vriend** (25 dec 2026, uit OpenDuelyst): het protocol van BLAUWDRUK-BEURTSPEL.md ('zet', 'vraag-stand', 'stand', 'opnieuw') als bouwsteen. `maakBeurtNet(spelKanaal, { ontvang, huidig, pakIn, sleutel, wachtIk, levend, opnieuw })` → `stuurZet(staat, gebeurd, extra)`, `begin(staat)`, `opnieuw()`, `vraagStand()`, `stuur`/`on` voor eigen berichten, `mis(n)` voor een test. Bij elke zet de hele stand plus wat er gebeurde (animaties); berichten één voor één, oude standen weg; wacht je, dan elke 3 s de stand opvragen. Het beurtspel-sjabloon gebruikt hem, en OpenDuelyst en Tanks of Freedom. Is er iets geheim (kaarten, mist), zet dan `delerkanaal.js` ertussen, zoals die twee. |
| `beurtspel-hulp.js` | Ruimte voor de webcamrondjes en "geslagen" melden (rode rand, geluid). Sinds 18 dec 2026 kun je de rondjes in de chat inklappen (▴, `#spelCamInklap`, onthouden in `fibro_cam_ingeklapt`); dan geeft `webcamRuimte()` 0. Bij platformspellen (`cam-vrij`) zweven de rondjes over het level en schuif je ze met je vinger (`--cam-x`/`--cam-y`, onthouden in `fibro_cam_plek`). |
| `spelcamera.js` | **Camera alleen in een rustig level** (18 dec 2026, Marcel): `maakCameraMelder()` → `zet(mag)` / `uit()` meldt `fibro-spel-camera` aan chat.html. Bij platformspellen samen (Sprongbot, Runner & Gunner, `RUSTIGE_CAMERA` in chat.html) zijn de webcamrondjes en 📹 in ☰ er alleen in een level met `camera: true` (📹 in de builder); weer druk = rondjes weg en je camera uit. Een spel zegt dat het kan met `export const EDITOR_CAMERA = true`. |
| `controller.js` | Een spelcomputer-controller (Steam Deck, Xbox, PlayStation) wordt gewoon toetsenbord: elk spel met toetsen werkt meteen. |
| `mollenmeppen.js` | Mini-game voor in een wachtkamer, terwijl je op vrienden wacht. |
| `wachtspellen.js` | **Snel een gokje terwijl je wacht** (casinospellen): Hoger of lager en de Fruitautomaat in een wachtkamer (`wachtspelKnoppen`) of als knop op een tafel die doorloopt (`wachtspelKnop`, Poker als je eruit ligt). Tokens als je zelf 18+ bent. Zonder tokens is Hoger of lager een reeks: hoeveel goed achter elkaar? (30 dec 2026) |

### Computerspelers
| Bouwsteen | Wat het doet |
|---|---|
| `computerStap` in een regelbestand + `groepspel.js` | De gewone manier: de computer kiest een stap met dezelfde regels als de mens. |
| `solo.js` (`kaartspelBot`, `stilBot`) | Een computerspeler aan de andere kant van het nagemaakte kanaal (spellen met z'n tweeën). |
| `dammen-worker.js`, `schaak-worker.js`, `solo-bord.js` | Zwaar rekenen in een worker, zodat het scherm soepel blijft. |
| `schaak-ultra-engine.js` | Stockfish (schaken) aansturen. |
| `computerzoek.js` | **Een computerspeler voor een beurtspel met veel zetten per beurt** (25 dec 2026, uit OpenDuelyst): `besteZet(stand, speler, { zetten, doe, waarde, kopie, gewonnen, bonus, toeval, niveau, nogAanZet })` probeert elke zet op een kopie en kiest wat het best uitkomt volgens jouw `waarde`. Makkelijk kiest met meer toeval, moeilijk speelt voor de 4 beste zetten de rest van de beurt uit. `heleBeurt` speelt tot er niets meer is. Je schrijft alleen de regels en hoe goed een stand is. |

### Scores en scoreborden
| Bouwsteen | Wat het doet |
|---|---|
| `vriendnaam.js` | `gekozenNaam(vriendId, ikId, opslag)`: de naam die een vriend zelf koos, of leeg (31 dec 2026). |
| `spelscores.js` + `sql/spel-scores.sql` | **Scores voor elk spel**: eerst op het toestel, dan naar de server; punten (top 10) of keer gewonnen per niveau, met je vrienden. |
| `scorespellen.js`, `scoreborden.js` | Welk spel welk soort scorebord heeft, en de stijl uit Studio. |
| `neon-raiders-scoreboard.js` | Het scorebordscherm (`maakNeonScorebord`) dat alle spellen gebruiken. |
| `scorebordwidget.js` | De widget 🏆 Scorebord op Home. |

| `blood-ai.js` | Afgebakende Blood/WASM-keuze voor Duelyst, Tanks, schaken en dammen. Kern in blood/ai, browserkoppeling in blood/wasm; per spel uit te schakelen in blood/ai/config.js. Tests: `tests/blood/test-blood.mjs` en `proef555.py`. Zie [Blood AI](../blood-ai.md) voor bouwen, eigenschappen, beperkingen en terugdraaien. |
