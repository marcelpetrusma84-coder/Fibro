# Chat afschermen en screenshotprivacyverzoek

Naast Buzz staan twee knoppen, in Modern en Nostalgia.

## Oog: vier actieve standen

De volgorde is uit → 1 → 2 → 3 → 4 → uit. De keuze blijft per gesprek in het geheugen van deze pagina en wordt niet naar de ander gestuurd.

1. Alle bestaande en nieuwe berichten vervagen. Het nieuwste bericht heeft rechts een oog voor leesbaar/vervaagd. Een volgend bericht vervaagt het vorige weer.
2. Daarbij komt een vaste glaslaag vanaf de naam tot het laatste bestaande bericht. Nieuwe ontvangen berichten vallen buiten de glasplaat, zijn aanvankelijk vervaagd en kunnen afzonderlijk worden onthuld.
3. Dezelfde glaslaag, maar alleen het nieuwste bericht is automatisch leesbaar. Het vorige vervaagt bij een volgend bericht.
4. Ballonnen en hun schaduwen blijven scherp; zichtbare letters worden gehusseld en vervaagd. Het nieuwste bericht heeft hetzelfde oog als stand 1. Onthullen of uitschakelen herstelt de oorspronkelijke tekst exact. De berichtgegevens, versleuteling en opslag worden niet gewijzigd.

De eerste tik op een verborgen bericht onthult het alleen, zonder meteen een link, foto of andere berichtactie te openen. Tijdens het laden van een ander gesprek blijft oude tekst verborgen.

## Screenshoticoon: verzoek, geen blokkade

De schakelaar vraagt de andere deelnemer om geen screenshots te maken. Dit staat op beide schermen uitdrukkelijk als privacyverzoek, zonder technische blokkade. De oude ongekoppelde dialoog die een blokkade suggereerde is vervangen.

De instelling wordt alleen voor de geladen chatsessie onthouden. Het bestaande private vriendenpaarkanaal uit `paren.js` deelt de stand; er gaat geen chatinhoud mee. De andere app bevestigt uitsluitend ontvangst. Bij een oude app of verbroken verbinding blijft de wijziging onbevestigd. Herverbinden/opnieuw openen deelt de stand opnieuw. Ieders eigen schakelaar blijft onafhankelijk.

Geen SQL of nieuwe serverfunctie nodig. Een browser/PWA/Trusted Web Activity kan screenshots via het besturingssysteem niet afdwingbaar blokkeren.

## Controleren

- `node tests/ui/test-chat-privacy.mjs`
- `node tests/ui/test-chat-screenshot-verzoek.mjs`
- `node tests/ui/test-icoonthema.mjs`
- `python -I tests/tools/proef363.py .` en `python -I tests/tools/proef364.py .`
- Voorbeeld: `tests/fixtures/chat-privacy-preview.html?stand=4` met verzonnen berichten en een lokale fictieve gesprekspartner.

De browserproeven testen breedtes 360 en 1280, touch/muis, de vaste glasgrens, onthullen/hervervagen, herstel van gehusselde tekst, beide icoonthema's, ontvangst/intrekken van het verzoek en wisselen van gesprek.
