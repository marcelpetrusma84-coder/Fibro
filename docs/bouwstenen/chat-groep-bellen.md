# Chat, groep, bellen en stickers

*Hoort bij het pakhuis: [BOUWSTENEN.md](../../BOUWSTENEN.md).*

| Bouwsteen | Wat het doet |
|---|---|
| `chatstatus.js`, `reacties.js`, `reply.js`, `smileys.js`, `chatvolgorde.js` | Typen en gelezen-vinkjes, reacties op berichten, antwoorden, smileys naar emoji, volgorde van de chatlijst. |
| `chat-screenshot-verzoek.js` + `chat-screenshot-verzoek.css` | Zichtbaar verzoek om geen screenshots te maken via het afgeschermde vriendenpaarkanaal. Ontvangstbevestiging, opnieuw delen bij verbinden en een schakelaar per gesprek, alleen voor deze geladen chatsessie. Geen technische screenshotblokkade. |
| `chat-privacy.js` + `chat-privacy.css` | Oogknop per chat: vervagen, vaste glaslaag, glas met automatisch het nieuwste bericht, of subtiele vervaging met gehusselde letters (alleen de weergave). In de handmatige laatste-berichtstanden onthult klikken/tikken alleen het nieuwste bericht; het vorige vervaagt zodra er een volgend bericht komt. Nieuwe berichten vallen buiten de vaste glasgrens. Gesprekswissels tonen geen oude privétekst. |
| `chatdeel-fotos.js`, `chatdeel-spraak.js`, `chatdeel-camera.js` (camera en microfoon tijdens een spel) | **De delen van chat.html** (2 jan 2027, Marcel: chat.html opknippen). Elk deel is `maak<Naam>(chat)`; `chat` is de stand van nu uit chat.html (`chat.geselecteerdeVriend`, `chat.huidigeUser`, altijd zo lezen en nooit bewaren; de stand van het spel, zoals `chat.spelActief`, mag een deel ook veranderen) plus een paar functies, en wat een deel kan, komt er weer bij. Iets nieuws in de chat? Zet het in het goede deel of maak een nieuw `chatdeel-<naam>.js` (hoogstens 600 regels), niet in chat.html. Tests: `tests/chat/test-chatdelen.mjs`, en lees de chat met `leesApp` (`tests/tools/chatcode.mjs`). |
| `spraak.js`, `chatfotos.js` | Spraakberichtjes opnemen en afspelen; foto's uit de chat op het toestel bewaren. |
| `groepmedia.js`, `groepmuziek.js`, `groepbord.js`, `groeppiano.js` | In een groep: foto's en spraak, een gedeelde playlist, een tekenbord, een piano. Alles over het live-kanaal, niets in de database. |
| `bellen.js`, `groepbellen.js`, `bel-luisteraar.js`, `beltoon.js`, `belregel.js` | Bellen met één vriend of de groep, inkomende oproepen op elke pagina, beltoon, de regel "gemiste oproep" in de chat. |
| `stickervellen.js`, `stickerkeuze.js`, `eigenstickers.js`, `stickervakken.js`, `stickermaker.js`, `stickerkwast.js`, `onderwerp.js` | Stickervellen, de keuze in de chat, eigen stickers maken (knippen, kwast, onderwerp uitknippen). |
| `spelbericht.js`, `spelchat-crypto.js` | Een wolkje in een spel als je een bericht krijgt; versleutelde chat tijdens een spel. |
| `spelafspraak.js` | Kaarten in de chat na een gemiste spel-uitnodiging: 👤 Invite / ⏰ Tijd instellen, en een speltijd voorstellen, bevestigen of aanpassen (`kiesSpeltijd` is de tijdkiezer, `speltijdTekst` maakt "vandaag om 20:00"). Server: `sql/spel-afspraken.sql`, meldingen via `stuur-push` (`spel-tijd`, `spel-afgesproken`, `spel-nu`). Sinds 16 dec 2026 ook na een gemiste (video)oproep: `maakBelGemistKaart` (📞 Terugbellen / ⏰ Tijd instellen); een beltijd is een afspraak met als spel `bellen` of `videobellen` (`BEL_SPELLEN`, `belInfo`), meldingen `bel-tijd`, `bel-afgesproken`, `bel-nu`. |
| `speltijdwidget.js` | Bovenaan Home, vanzelf 15 minuten voor een afgesproken speltijd: aftellen, dan 🎮 Nu spelen (`chat.html?vriend=&speelNu=`) of 👋 Meedoen als je vriend net uitnodigde; een kwartier na de tijd weg. Ook `verseUitnodiging` en `afspraakNu` (gebruikt door de chat, zodat jullie niet allebei een eigen spel starten). Een beltijd: 📞 Bellen met …, dan 📞 Nu bellen (`belAdres`, naar het belscherm). |

### Groepsinstellingen en besloten groepen

| Bouwsteen | Wat het doet |
|---|---|
| `groep-besloten.js` | Echte akkoordronde in groepschat: alleen eigen stem, gedeeld voortgangsrad, owner-finalisatie na unanimiteit. Hergebruikt het bestaande groepskanaal. |
| `sql/groep-rollen-besloten.sql` | Owner beheert Contributor/Reader, RLS verbiedt Reader-berichten; blijvende akkoordrondes en besloten ledenlijst. Na groepen.sql en groep-rangen.sql uitvoeren. |
