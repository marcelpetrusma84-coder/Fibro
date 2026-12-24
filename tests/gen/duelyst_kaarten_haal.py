# duelyst_kaarten_haal.py (25 dec 2026): haalt de gegevens en animatienamen van kaarten uit een kopie van OpenDuelyst.
# Gebruik: cd <open-duelyst>/app && python3 duelyst_kaarten_haal.py <ids.json> <kaarten.json>
#   ids.json = een lijst met kaart-ids zoals "Cards.Faction1.General"; kaarten.json wordt geschreven (voor duelyst_plaatjes.py).
import sys
import re,json,glob
L=json.load(open('localization/locales/en/cards.json'))
def t(k): return L.get(k.replace('cards.','',1))
blok={}
for f in glob.glob('sdk/cards/factory/*/*.coffee'):
    s=open(f).read()
    for b in re.split(r'\n    if \(identifier == ',s)[1:]:
        blok.setdefault(b.split(')')[0],b)
R=open('data/resources.js').read()
def rsx(naam):
    m=re.search(r"\n  %s: \{(.*?)\}"%naam,R,re.S)
    if not m: return None
    b=m.group(1); g=lambda k: (re.search(k+r": '([^']+)'",b) or [None,None])[1]
    return {'prefix':g('framePrefix'),'delay':float(re.search(r'frameDelay: ([\d.]+)',b).group(1)),'img':g('img'),'plist':g('plist')}
ids=json.load(open(sys.argv[1]))
uit={}
for w in ids:
    b=blok.get(w)
    if not b: print('MIST',w); continue
    d={}
    m=re.search(r'card = new (\w+)',b); d['klasse']=m and m.group(1)
    m=re.search(r'card.name = i18next.t\("([^"]+)"',b); d['naam']=m and t(m.group(1))
    m=re.search(r'setDescription\(i18next.t\("([^"]+)"',b); d['tekst']=m and t(m.group(1))
    for k,pat in [('mana',r'manaCost = (\d+)'),('atk',r'card.atk = (\d+)'),('hp',r'card.maxHP = (\d+)')]:
        m=re.search(pat,b); d[k]=m and int(m.group(1))
    m=re.search(r'rarityId = Rarity.(\w+)',b); d['zeldzaam']=m and m.group(1)
    m=re.search(r'factionId = Factions.(\w+)',b); d['leger']=m and m.group(1)
    m=re.search(r'setBaseAnimResource\((.*?)\n      \)',b,re.S)
    anims={}
    if m:
        for k,v in re.findall(r'(\w+)\s*:\s*RSX\.(\w+)\.name',m.group(1)):
            anims[k]=rsx(v)
    d['anims']=anims
    uit[w]=d
json.dump(uit,open(sys.argv[2],'w'),indent=1)
for w,d in uit.items(): print(w,d['klasse'],d['leger'],d['mana'],d['naam'],list(d['anims']),'|',d['tekst'])
