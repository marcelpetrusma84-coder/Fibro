# duelyst_kaartdata.py (25 dec 2026): maakt duelyst-kaartdata.js (de vaste gegevens van alle kaarten van de basisset)
# uit een kopie van OpenDuelyst (CC0). Gebruik: cd <open-duelyst>/app && python3 duelyst_kaartdata.py <fibro-map>
# Daarna: de werking en de Nederlandse tekst van een nieuwe kaart in duelyst-kaarten.js (WERK) zetten.
import re, json, glob, sys
L = json.load(open('localization/locales/en/cards.json'))
t = lambda k: L.get(k.replace('cards.', '', 1))
slug = lambda c: c.replace('Cards.', '').replace('.', '_').lower()
kaarten = []
for f in sorted(glob.glob('sdk/cards/factory/core/*.coffee')):
    s = open(f).read()
    for b in re.split(r'\n    if \(identifier == ', s)[1:]:
        d = {'cid': b.split(')')[0]}
        g = lambda pat: (re.search(pat, b) or [None, None])[1]
        d['klasse'] = g(r'card = new (\w+)'); d['naam'] = t(g(r'card.name = i18next.t\("([^"]+)"') or ''); d['tekst'] = t(g(r'setDescription\(i18next.t\("([^"]+)"') or '')
        for k, pat in [('mana', r'manaCost = (\d+)'), ('atk', r'card.atk = (\d+)'), ('hp', r'card.maxHP = (\d+)')]: d[k] = int(g(pat)) if g(pat) else None
        d['zeldzaam'] = g(r'rarityId = Rarity.(\w+)'); d['ras'] = g(r'raceId = Races.(\w+)'); d['leger'] = g(r'factionId = Factions.(\w+)')
        d['verborgen'] = 'setIsHiddenInCollection(true)' in b or d['zeldzaam'] == 'TokenUnit'
        d['generaal'] = 'setIsGeneral(true)' in b; d['bloed'] = g(r'signatureCardData = \{id: (Cards\.[\w.]+)\}')
        kaarten.append(d)
bloeds = {d['bloed'] for d in kaarten if d['bloed']}
rijen = []
for d in kaarten:
    if d['cid'] == 'Cards.Spell.RashasCurseFollowup': continue
    leger = 0 if d['leger'] in (None, 'Neutral') else int(d['leger'].replace('Faction', ''))
    soort = 'eenheid' if d['klasse'] == 'Unit' else 'artefact' if d['klasse'] == 'Artifact' else 'spreuk'
    extra = {}
    if d['generaal']: extra['generaal'] = 1; extra['bloed'] = slug(d['bloed'])
    if d['cid'] in bloeds: extra['bloedspreuk'] = 1
    elif d['verborgen'] and not d['generaal']: extra['token'] = 1
    if d['ras']: extra['ras'] = d['ras'].lower()
    if d['zeldzaam'] and d['zeldzaam'] != 'TokenUnit': extra['zeldzaam'] = d['zeldzaam']
    rijen.append([slug(d['cid']), d['naam'], leger, soort, d['mana'] or 0] + ([d['atk'] or 0, d['hp'] or 0] if soort == 'eenheid' else [None, None]) + [(d['tekst'] or '').replace('\n', ' ').replace('  ', ' ').strip(), extra])
uit = ["// duelyst-kaartdata.js - de vaste gegevens van alle kaarten van de basisset van OpenDuelyst (CC0), 25 dec 2026.",
       "// Gemaakt door tests/gen/duelyst_kaartdata.py uit de kaartbestanden van het origineel (factory/core/*.coffee).",
       "// Per kaart: [id, naam, leger (0 = neutraal), soort, mana, aanval, leven, Engelse tekst, extra].",
       "// De werking en de Nederlandse tekst staan in duelyst-kaarten.js.", "export const RIJEN = ["]
uit += ['  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) + ',' for r in rijen] + [']']
open(sys.argv[1].rstrip('/') + '/duelyst-kaartdata.js', 'w').write('\n'.join(uit) + '\n')
print(len(rijen), 'kaarten')
