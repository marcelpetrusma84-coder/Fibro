# Blood-computerspelers: afgebakende proef

Branch: `codex/blood-ai-four-games`, vanaf `origin/main` (9375c3bf).
Eigen werkmap: `D:\Documenten\ChatGPT\Stekky\blood-ai`.
Dit is een omzetting van de keuze- en zoekalgoritmen, met de bestaande JavaScript-spelregels als gezaghebbende bron.
Geen wijziging aan schermen, opslagformaten, multiplayerberichten of spelregels. Stockfish/Ultra blijft bestaan.

| Spel | In Blood | In de bestaande JavaScript-code |
|---|---|---|
| Duelyst | Kandidaten kiezen, stabiel rangschikken, passen, vier beste kandidaten uitspelen op moeilijk | Legale acties, kopiëren, standwaardering, kaartwerking en tactische bonus |
| Tanks | Aanval/tegenaanval waarderen, beweging en rekrutering scoren, uiteindelijke zet kiezen | Padzoeken, zicht/mist, acties genereren en uitvoeren, innemen en blokkades vrijmaken |
| Schaken | Iteratief verdiepen, negamax, alfa-bèta, tijdslimiet en standgeheugen | Zetgeneratie, rokade, en passant, promotie, schaak/pat en standwaardering; Ultra/Stockfish |
| Dammen | Dezelfde zoekkern, standgeheugen en doorzoeken van verplichte slagen | Maximale slagketens, promotie en standwaardering; makkelijke willekeurige keuze |

## Grenzen en terugdraaien

`blood-ai.js` is de gedeelde ingang. In `blood/ai/config.js` kan ieder spel afzonderlijk op `false`.
Voor Node-vergelijkingen: `STEKKY_AI=javascript`. Als WASM niet laadt, gebruiken de spellen expliciet de behouden
JavaScript-tegenstanders. `bloodStatus()` meldt versie en laadfout; tests eisen dat de echte Blood-engine geladen is.
Een fout die uit WASM ontsnapt maakt de instantie onbruikbaar: de koppeling maakt dan een nieuwe instantie.

De spelbestanden hebben ieder een klein aansluitpunt. Hun oude algoritmen blijven als terugval en vergelijkingsbasis.
Een Git-revert van het aansluitcommit van één spel schakelt alleen dat spel terug. De gedeelde kern kan blijven staan.
De workers installeren hun berichtenontvanger voordat de asynchrone Blood-module klaar is: zo verdwijnt een eerste zet
niet tijdens het laden. Het bestaande annuleren van oude antwoorden blijft in de bots.

Blood 0.0.30 is vastgepind. De downloadchecksum is gecontroleerd. De browser gebruikt een meegecompileerde WASM;
gebruikers hoeven Blood niet te installeren. De sitebouw geeft het bestand een inhoudsvingerafdruk via `?v=1`.

## Bouwen en testen

Zet `BLOOD_BIN`, `BLOOD_CC` (Clang met wasm32-backend) en `BLOOD_WASM_LD` indien ze niet op PATH staan.
Voer vanaf de hoofdmap uit:

```text
node tests/tools/blood-ai.mjs --shrink --build
node tests/blood/test-blood.mjs
python -I tests/tools/proef555.py .
node tests/tools/klaar.mjs
```

De gewone Windows LLVM-installer 19.1.7 bevat geen wasm32-backend. Lokaal is daarom de officiële WASI SDK 25 gebruikt.
Voor native Blood-tests ontbreken hier MSVC-runtimebibliotheken; de eigenschappen draaien in Bloods VM.
De nieuwe CI bouwt op Linux opnieuw vanuit Blood en test ook dat opnieuw gebouwde WASM.
`build.json` legt compiler, bouwvlaggen en hashes van bronbestanden en WASM vast.

## Wat de tests werkelijk aantonen

* De compiler controleert onder meer types, eigendom en benodigde services. Dit vervangt geen speltests.
* Gegenereerde eigenschappen: hoogste score en eerste gelijke kandidaat; alfa-bèta tegenover volledig minimax;
  aanval/tegenaanval; alle 81 kleine spelbomen met drie mogelijke bladwaardes en verlopen tijdslimiet.
* Node test de echte WASM met 1000 scorelijsten en 400 gegenereerde spelbomen, lege keuzes, tijdslimiet, herstel na
  een hostfout, aanvalsscores en identieke beslissingen/eindstanden voor gezaaide Duelyst- en Tanks-scenario's.
* Browserproef 555 laadt WASM, controleert legale zetten voor de vier spellen, onveranderde bordstanden,
  de schaakworker en expliciete JavaScript-terugval als het WASM-bestand niet beschikbaar is.
* De bestaande dam- en schaaktests controleren ook legale zetten, verplichte slagen, stop/herstart en antwoordtijden.

### Verkleinen van een fout: daadwerkelijk uitgevoerd

`tests/fixtures/blood-shrink` bevat bewust een verkeerd kandidaatindex-algoritme, uitsluitend als demonstratie.
Bij seed 0 verkleinde Blood de gegenereerde invoer van tape-keuze 15 (16 kandidaten) tot keuze 0 (één kandidaat).
De fout werd `assertion_failed: 1 >= 1`: index 1 bestaat niet in een lijst met één kandidaat.
Dit duurde 2 van maximaal 192 verkleinproeven. De gerapporteerde replay-opdracht reproduceert het geval.
Het bouwscript verwacht exitcode 1 voor deze demonstratie en controleert zowel het verkleinen als de replay.
Dit is geen gevonden productiefout en geen bewijs dat Blood voor ieder probleem het absoluut kortste geval vindt.

## Wat nog geen bewezen voordeel is

Er is geen bewezen snelheidswinst of hogere speelsterkte. Regelberekeningen lopen nog door de JavaScript/WASM-grens.
De schaakzoeker krijgt standgeheugen; bij dammen verschillen geheugengrens en zetvolgorde van de oude engine.
Tijdbegrensd zoeken kan daardoor een andere legale zet opleveren. Pas benchmarks op echte telefoons kunnen uitwijzen
of de omzetting gunstig is. De testbaarheid en expliciete grens tussen zoeken en regels zijn nu de concrete opbrengst.

Bronnen: [Blood](https://github.com/anomalyco/blood), [FFI en WASM](https://github.com/anomalyco/blood/blob/dev/docs/guide/ffi.md).
