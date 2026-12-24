// duelyst-kaarten.js - de kaarten van OpenDuelyst ⚔️ (24 dec 2026, Marcel). De kaarten, hun waarden en hun werking
// komen uit OpenDuelyst (https://github.com/open-duelyst/duelyst, CC0 1.0: vrij te gebruiken, ook de plaatjes).
// Stap 1: de zes generaals, hun bloedspreuk en alle kaarten uit de zes startdecks.
//
// Een kaart: { id, naam, leger (0 = neutraal, 1-6), soort: 'eenheid' | 'spreuk' | 'artefact', mana, atk, hp, tekst: [nl, en] }
// Sleutelwoorden van een eenheid (true of een getal): provoceer, vliegen, snel (Rush), afstand (Ranged), dubbel (Celerity),
// luchtlanding (Airdrop), knal (Blast), rugsteek (Backstab: extra schade), ijver ({atk} naast je generaal), infiltreer
// ({atk} op de helft van de ander), groei ({atk,hp} aan het begin van je beurt), dodenwacht ({atk,hp} als er een minion
// doodgaat), laatsteWens ('trek'), openingszet ('wraithling'), dubbelTegenGeneraal, ras.
// Een spreuk heeft `doel` (wat je aantikt) en `werking` (de naam van de werking in duelyst.js).
// Een artefact geeft je generaal `atk` erbij of een `werking` ('bloedmasker', 'hoorn'); het gaat 3 klappen mee.

export const LEGERS = [
  { id: 0, naam: 'Neutraal', en: 'Neutral', kleur: '#b9b9c8' },
  { id: 1, naam: 'Lyonar', en: 'Lyonar', kleur: '#f5c542', uitleg: ['Ridders van het licht: sterk samen rond de generaal.', 'Knights of light: strong together around their General.'] },
  { id: 2, naam: 'Songhai', en: 'Songhai', kleur: '#ff5a6e', uitleg: ['Snelle sluipers: rugsteek en vuurspreuken.', 'Swift assassins: backstab and fire spells.'] },
  { id: 3, naam: 'Vetruvian', en: 'Vetruvian', kleur: '#f0a050', uitleg: ['Woestijnvolk: knal over een hele rij en ijzeren dervisjen.', 'Desert empire: blast down a whole line and iron dervishes.'] },
  { id: 4, naam: 'Abyssian', en: 'Abyssian', kleur: '#a46cff', uitleg: ['Schaduwen: veel kleine wraithlings.', 'Shadows: swarms of little Wraithlings.'] },
  { id: 5, naam: 'Magmar', en: 'Magmar', kleur: '#59d17a', uitleg: ['Oerbeesten: groeien en een sterke generaal.', 'Primal beasts: they grow, and a strong General.'] },
  { id: 6, naam: 'Vanar', en: 'Vanar', kleur: '#6fd0ff', uitleg: ['IJsvolk: bevriezen en sluipen naar de overkant.', 'Ice clans: freeze foes and infiltrate.'] },
]

const K = []
const eenheid = (id, naam, leger, mana, atk, hp, tekst, extra = {}) => K.push({ id, naam, leger, soort: 'eenheid', mana, atk, hp, tekst, ...extra })
const spreuk = (id, naam, leger, mana, doel, werking, tekst, extra = {}) => K.push({ id, naam, leger, soort: 'spreuk', mana, doel, werking, tekst, ...extra })
const artefact = (id, naam, leger, mana, tekst, extra = {}) => K.push({ id, naam, leger, soort: 'artefact', mana, tekst, ...extra })

// ——— generaals (25 leven, 2 aanval) met hun bloedspreuk ———
eenheid('faction1_general', 'Argeon Highmayne', 1, 0, 2, 25, ['Bloedspreuk: een minion van jou naast je generaal krijgt +2 aanval.', 'Bloodbound Spell: Give a friendly minion nearby your General +2 Attack.'], { generaal: true, bloed: 'spell_roar' })
eenheid('faction2_general', 'Kaleos Xaan', 2, 0, 2, 25, ['Bloedspreuk: verplaats een minion van jou tot 2 vakjes.', 'Bloodbound Spell: Teleport a friendly minion up to 2 spaces.'], { generaal: true, bloed: 'spell_blink' })
eenheid('faction3_general', 'Zirix Starstrider', 3, 0, 2, 25, ['Bloedspreuk: een Iron Dervish (2/2) op een vakje naast je generaal.', 'Bloodbound Spell: Summon a 2/2 Iron Dervish on a random space nearby your General.'], { generaal: true, bloed: 'spell_windshroud' })
eenheid('faction4_general', 'Lilithe Blightchaser', 4, 0, 2, 25, ['Bloedspreuk: 2 Wraithlings naast je generaal.', 'Bloodbound Spell: Summon 2 Wraithlings nearby your General.'], { generaal: true, bloed: 'spell_shadowspawn' })
eenheid('faction5_general', 'Vaath the Immortal', 5, 0, 2, 25, ['Bloedspreuk: je generaal krijgt +1 aanval.', 'Bloodbound Spell: Give your General +1 Attack.'], { generaal: true, bloed: 'spell_overload' })
eenheid('faction6_general', 'Faie Bloodwing', 6, 0, 2, 25, ['Bloedspreuk: 2 schade aan alle vijanden in de kolom van de vijandelijke generaal.', 'Bloodbound Spell: Deal 2 damage to all enemies in the enemy General\'s Column.'], { generaal: true, bloed: 'spell_warbird' })

spreuk('spell_roar', 'Roar', 1, 1, 'vriendMinionNaastGeneraal', 'roar', ['Een minion van jou naast je generaal krijgt +2 aanval.', 'Give a friendly minion nearby your General +2 Attack.'], { bloedspreuk: true })
spreuk('spell_blink', 'Blink', 2, 1, 'vriendMinion', 'blink', ['Verplaats een minion van jou tot 2 vakjes.', 'Teleport a friendly minion up to 2 spaces.'], { bloedspreuk: true, tweedeDoel: 'blinkVak' })
spreuk('spell_windshroud', 'Iron Shroud', 3, 1, null, 'dervish', ['Een Iron Dervish (2/2) op een vakje naast je generaal.', 'Summon a 2/2 Iron Dervish on a random space nearby your General.'], { bloedspreuk: true })
spreuk('spell_shadowspawn', 'Shadowspawn', 4, 1, null, 'schaduwkroost', ['2 Wraithlings naast je generaal.', 'Summon 2 Wraithlings nearby your General.'], { bloedspreuk: true })
spreuk('spell_overload', 'Overload', 5, 1, null, 'overload', ['Je generaal krijgt +1 aanval.', 'Give your General +1 Attack.'], { bloedspreuk: true })
spreuk('spell_warbird', 'Warbird', 6, 1, null, 'warbird', ['2 schade aan alle vijanden in de kolom van de vijandelijke generaal.', 'Deal 2 damage to all enemies in the enemy General\'s Column.'], { bloedspreuk: true })

// ——— Lyonar ———
eenheid('faction1_windbladeadept', 'Windblade Adept', 1, 2, 2, 3, ['IJver: +1 aanval (als hij naast je generaal staat).', 'Zeal: Gains +1 Attack.'], { ijver: { atk: 1 } })
eenheid('faction1_lysianbrawler', 'Lysian Brawler', 1, 4, 4, 4, ['Dubbel: mag twee keer lopen en aanvallen.', 'Celerity'], { dubbel: true })
spreuk('spell_truestrike', 'True Strike', 1, 1, 'minion', 'schade', ['2 schade aan een minion.', 'Deal 2 damage to a minion.'], { schade: 2 })
spreuk('spell_warsurge', 'War Surge', 1, 2, null, 'oorlogsgolf', ['Al je minions krijgen +1/+1.', 'Give all friendly minions +1/+1.'])
artefact('artifact_sunstonebracers', 'Sunstone Bracers', 1, 0, ['Je generaal krijgt +1 aanval.', 'Your General gains +1 Attack.'], { atk: 1 })

// ——— Songhai ———
eenheid('faction2_kaidoassassin', 'Kaido Assassin', 2, 2, 2, 3, ['Rugsteek (1): +1 schade van achteren, en dan slaat de ander niet terug.', 'Backstab: (1).'], { rugsteek: 1 })
eenheid('faction2_widowmaker', 'Widowmaker', 2, 3, 2, 3, ['Afstand: kan alles op het veld aanvallen.', 'Ranged'], { afstand: true })
spreuk('spell_phoenixfire', 'Phoenix Fire', 2, 2, 'alles', 'schade', ['3 schade aan wat je maar wilt.', 'Deal 3 damage to anything.'], { schade: 3 })
spreuk('spell_killingedge', 'Killing Edge', 2, 3, 'vriendMinion', 'killingEdge', ['Een minion van jou krijgt +4/+2. Heeft hij Rugsteek, dan trek je aan het eind van je beurt een kaart.', 'Give a friendly minion +4/+2. If that minion has Backstab, draw a card at end of turn.'])
artefact('artifact_maskofbloodleech', 'Bloodrage Mask', 2, 2, ['Elke spreuk die je speelt: 1 schade aan de vijandelijke generaal.', 'Whenever you cast a spell, deal 1 damage to the enemy General.'], { werking: 'bloedmasker' })

// ——— Vetruvian ———
eenheid('faction3_pyromancer', 'Pyromancer', 3, 2, 2, 1, ['Knal: valt een hele rij of kolom aan, alle vijanden in die richting.', 'Blast'], { knal: true })
eenheid('faction3_windshrike', 'Wind Shrike', 3, 4, 4, 3, ['Vliegen. Laatste wens: trek een kaart.', 'Flying. Dying Wish: Draw a card.'], { vliegen: true, laatsteWens: 'trek' })
eenheid('faction3_irondervish', 'Iron Dervish', 3, 1, 2, 2, ['Een ijzeren dervisj.', 'An iron dervish.'], { token: true })
spreuk('spell_scionsfirstwish', 'Scion\'s First Wish', 3, 1, 'vriendMinion', 'wens', ['Een minion van jou krijgt +1/+1. Trek een kaart.', 'Give a friendly minion +1/+1. Draw a card.'])
spreuk('spell_entropicdecay', 'Entropic Decay', 3, 4, 'vijandMinionNaastGeneraal', 'vernietig', ['Vernietig een vijandelijke minion naast je generaal.', 'Destroy an enemy minion nearby your General.'])
artefact('artifact_staffofykir', 'Staff of Y\'Kir', 3, 2, ['Je generaal krijgt +2 aanval.', 'Your General gains +2 Attack.'], { atk: 2 })

// ——— Abyssian ———
eenheid('faction4_gloomchaser', 'Gloomchaser', 4, 2, 2, 2, ['Openingszet: een Wraithling (1/1) op een vakje ernaast.', 'Opening Gambit: Summon a 1/1 Wraithling in a random nearby space.'], { openingszet: 'wraithling' })
eenheid('faction4_shadowwatcher', 'Shadow Watcher', 4, 3, 2, 2, ['Dodenwacht: +1/+1 als er een minion doodgaat.', 'Deathwatch: Gains +1/+1.'], { dodenwacht: { atk: 1, hp: 1 } })
eenheid('faction4_wraithling', 'Wraithling', 4, 1, 1, 1, ['Een kleine schaduw.', 'A little shadow.'], { token: true })
spreuk('spell_wraithlingswarm', 'Wraithling Swarm', 4, 3, 'leegVak', 'zwerm', ['3 Wraithlings (1/1) naast elkaar.', 'Summon three 1/1 Wraithlings nearby each other.'])
spreuk('spell_darktransformation', 'Dark Transformation', 4, 5, 'vijandMinion', 'duistereVerandering', ['Vernietig een vijandelijke minion; er komt een Wraithling van jou voor in de plaats.', 'Destroy an enemy minion and summon a 1/1 Wraithling on that space.'])
artefact('artifact_hornoftheforsaken', 'Horn of the Forsaken', 4, 1, ['Als je generaal schade doet: een Wraithling naast je generaal.', 'Whenever your General deals damage, summon a 1/1 Wraithling nearby your General.'], { werking: 'hoorn' })

// ——— Magmar ———
eenheid('faction5_earthwalker', 'Earth Walker', 5, 3, 3, 3, ['Groei: +1/+1 aan het begin van je beurt.', 'Grow: +1/+1.'], { groei: { atk: 1, hp: 1 } })
eenheid('faction5_phalanxar', 'Phalanxar', 5, 2, 6, 1, ['Hard slaan, snel kapot.', 'Hits hard, breaks fast.'])
spreuk('spell_greaterfortitude', 'Greater Fortitude', 5, 1, 'vriendMinion', 'buff', ['Een minion van jou krijgt +2/+2.', 'Give a friendly minion +2/+2.'], { buff: { atk: 2, hp: 2 } })
spreuk('spell_naturalselection', 'Natural Selection', 5, 2, 'zwaksteMinion', 'vernietig', ['Vernietig een minion met de laagste aanval (of gelijk aan de laagste).', 'Destroy ANY minion with the lowest Attack or tied for the lowest Attack.'])
artefact('artifact_adamantineclaws', 'Adamantite Claws', 5, 4, ['Je generaal krijgt +4 aanval.', 'Your General gains +4 Attack.'], { atk: 4 })

// ——— Vanar ———
eenheid('faction6_crystalcloaker', 'Crystal Cloaker', 6, 2, 2, 3, ['Infiltreer: +2 aanval op de helft van de ander.', 'Infiltrate: Gain +2 Attack.'], { infiltreer: { atk: 2 }, ras: 'vespyr' })
eenheid('faction6_arcticdisplacer', 'Arctic Displacer', 6, 5, 10, 4, ['Luchtlanding: mag overal op het veld komen.', 'Airdrop'], { luchtlanding: true, ras: 'vespyr' })
spreuk('spell_flashfreeze', 'Flash Freeze', 6, 0, 'minion', 'bevries', ['1 schade aan een minion, en hij is een beurt verdoofd.', 'Deal 1 damage to a minion and Stun it.'])
spreuk('spell_permafrostshield', 'Frostfire', 6, 2, 'vriendMinion', 'frostfire', ['Een minion van jou krijgt +3 aanval. Is het een Vespyr, dan ook +3 leven.', 'Give a friendly minion +3 Attack. If it is Vespyr, also give it +3 Health.'])
artefact('artifact_snowpiercer', 'Snowpiercer', 6, 3, ['Je generaal krijgt +3 aanval.', 'Your General gains +3 Attack.'], { atk: 3 })

// ——— neutraal ———
eenheid('neutral_putridmindflayer', 'Putrid Dreadflayer', 0, 3, 2, 4, ['Vliegen: mag overal heen.', 'Flying'], { vliegen: true })
eenheid('neutral_bloodshardgolem', 'Bloodshard Golem', 0, 3, 4, 3, ['', ''])
eenheid('neutral_saberspinetiger', 'Saberspine Tiger', 0, 4, 3, 2, ['Snel: mag meteen lopen en aanvallen.', 'Rush'], { snel: true })
eenheid('neutral_primusshieldmaster', 'Primus Shieldmaster', 0, 4, 3, 6, ['Provoceer: vijanden naast hem kunnen niet weg en moeten hem aanvallen.', 'Provoke'], { provoceer: true })
eenheid('neutral_flamewing', 'Young Flamewing', 0, 4, 5, 4, ['Vliegen: mag overal heen.', 'Flying'], { vliegen: true })
eenheid('neutral_hailstonegolem', 'Hailstone Golem', 0, 4, 4, 6, ['', ''])
eenheid('neutral_thornneedler', 'Thorn Needler', 0, 4, 6, 4, ['', ''])
eenheid('neutral_brightmossgolem', 'Brightmoss Golem', 0, 5, 4, 9, ['', ''])
eenheid('neutral_necroseer', 'Necroseer', 0, 5, 5, 4, ['Laatste wens: trek een kaart.', 'Dying Wish: Draw a card.'], { laatsteWens: 'trek' })
eenheid('neutral_stormmetalgolem', 'Stormmetal Golem', 0, 6, 8, 8, ['', ''])
eenheid('neutral_bloodletter', 'Facestriker', 0, 6, 4, 6, ['Doet dubbele schade aan generaals.', 'Deals double damage to Generals.'], { dubbelTegenGeneraal: true })
eenheid('neutral_dragonebonegolem', 'Drybone Golem', 0, 7, 10, 10, ['', ''])

export const KAARTEN = Object.fromEntries(K.map(k => [k.id, k]))

// De startdecks uit OpenDuelyst (factionFactory.coffee): de generaal + 27 kaarten.
const reeks = (...paren) => paren.flatMap(([id, n]) => Array(n).fill(id))
export const STARTDECKS = {}
STARTDECKS[1] = reeks(['artifact_sunstonebracers', 3], ['spell_truestrike', 3], ['spell_warsurge', 3], ['faction1_windbladeadept', 3], ['neutral_bloodshardgolem', 1], ['neutral_putridmindflayer', 1], ['neutral_saberspinetiger', 1], ['neutral_primusshieldmaster', 2], ['faction1_lysianbrawler', 3], ['neutral_necroseer', 3], ['neutral_stormmetalgolem', 1], ['neutral_bloodletter', 1], ['neutral_dragonebonegolem', 2])
STARTDECKS[2] = reeks(['artifact_maskofbloodleech', 3], ['spell_killingedge', 3], ['faction2_kaidoassassin', 3], ['spell_phoenixfire', 3], ['neutral_saberspinetiger', 1], ['neutral_primusshieldmaster', 1], ['faction2_widowmaker', 3], ['neutral_hailstonegolem', 2], ['neutral_thornneedler', 1], ['neutral_necroseer', 2], ['neutral_bloodletter', 3], ['neutral_dragonebonegolem', 2])
STARTDECKS[3] = reeks(['spell_scionsfirstwish', 3], ['faction3_pyromancer', 3], ['artifact_staffofykir', 3], ['neutral_bloodshardgolem', 1], ['neutral_saberspinetiger', 1], ['neutral_putridmindflayer', 1], ['spell_entropicdecay', 3], ['faction3_windshrike', 3], ['neutral_hailstonegolem', 1], ['neutral_primusshieldmaster', 2], ['neutral_stormmetalgolem', 2], ['neutral_necroseer', 2], ['neutral_dragonebonegolem', 2])
STARTDECKS[4] = reeks(['artifact_hornoftheforsaken', 3], ['faction4_gloomchaser', 3], ['faction4_shadowwatcher', 3], ['spell_wraithlingswarm', 3], ['neutral_putridmindflayer', 1], ['neutral_hailstonegolem', 2], ['neutral_thornneedler', 2], ['spell_darktransformation', 3], ['neutral_necroseer', 3], ['neutral_stormmetalgolem', 2], ['neutral_dragonebonegolem', 2])
STARTDECKS[5] = reeks(['spell_greaterfortitude', 3], ['spell_naturalselection', 3], ['faction5_phalanxar', 3], ['neutral_bloodshardgolem', 1], ['neutral_putridmindflayer', 1], ['faction5_earthwalker', 3], ['neutral_saberspinetiger', 1], ['artifact_adamantineclaws', 3], ['neutral_necroseer', 3], ['neutral_brightmossgolem', 1], ['neutral_stormmetalgolem', 2], ['neutral_bloodletter', 1], ['neutral_dragonebonegolem', 2])
STARTDECKS[6] = reeks(['spell_flashfreeze', 3], ['faction6_crystalcloaker', 3], ['spell_permafrostshield', 3], ['artifact_snowpiercer', 3], ['neutral_putridmindflayer', 1], ['neutral_flamewing', 2], ['neutral_hailstonegolem', 1], ['neutral_primusshieldmaster', 1], ['neutral_necroseer', 2], ['faction6_arcticdisplacer', 3], ['neutral_stormmetalgolem', 2], ['neutral_bloodletter', 1], ['neutral_dragonebonegolem', 2])
export const GENERAAL = { 1: 'faction1_general', 2: 'faction2_general', 3: 'faction3_general', 4: 'faction4_general', 5: 'faction5_general', 6: 'faction6_general' }
