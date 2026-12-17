# 3Dteach plus: oefenen en statistieken

De basiswidget blijft beperkt tot lijsten, importeren en Start oefenen. De opties hieronder horen bij Plus.

- Super fast staat in de bestaande dropdown. Iedere vraag heeft 1–2,5 seconden antwoordtijd, standaard 1,5. Geen antwoord binnen de tijd telt als gemist, apart van fout; de teller en statistiekkolom zijn oranje. Goed, fout en gemist blijven per lijst bewaard op dit apparaat.
- De toggle Relatief onder Super fast telt de leestekst van de vraag en alle vier antwoorden mee. Korte teksten houden de basistijd; langere krijgen maximaal drie seconden extra. De keuze staat los van de bestaande relatieve terugkijktijd na een antwoord.
- Timer en Count-down zijn optioneel en sluiten elkaar uit. Count-down heeft 1–90 minuten, standaard 15. Pauze bevriest zowel de klok als de Super fast-antwoordtijd. Bij nul eindigt de overhoring met de huidige telling.
- Timer/count-down en het Plus-logo kunnen door aanklikken verdwijnen. Dezelfde plek toont ze weer; de indeling blijft staan en een verborgen klok loopt door.
- Zoals lijst nu staat verschijnt bij Random uit zodra de statistiektabel van die lijst eerder bekeken is of resultaten bevat. De sortering, het filter en de zoektekst worden bij Start oefenen vastgelegd als vraagvolgorde.
- Op mobiel kan het slotje de vraagkolom vastzetten terwijl de cijfers horizontaal schuiven. Het rode verwijderkruis verschijnt direct achter de vraag. Dubbelklikken/tikken op een rode regel maakt de selectie weer normaal.
- Dubbelklikken/tikken op een lijsttab toont de oorspronkelijke lijsttekst. Split up is zichtbaar maar uitgeschakeld: woordverdeling wordt later ingevuld. Dubbelklikken bij een antwoordpijl pauzeert de overhoring en toont die vervolgstap als melding, zonder woorden te verzinnen.
- Lijst importeren verdwijnt zodra de overhoring start. Het blijft beschikbaar vóór het oefenen.

Mobiele fixture: `tests/fixtures/teach3d-mobile.html` houdt een vaste 360 × 740-weergave vast. De gewone fixture kan basis en Plus tonen.

Hergebruikt: de widgetregistratie, quizdialoog, lokale lijstopslag, tellingen, sortering/filtering, taalwoordenboek en bestaande browsertest `proef456`. Geen SQL of servermigratie nodig. Het logo en de bronprompt staan in `assets/teach3d/`.

Produced by AI platform: Codex.
