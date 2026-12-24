# duelyst_plaatjes.py (25 dec 2026): maakt van de sprite-bladen van OpenDuelyst (CC0) per kaart een klein webp-blad
# (een rij per animatie) en schrijft de maten in plaatjes.json (daarvan komt duelyst-plaatjes.js).
# Gebruik: python3 duelyst_plaatjes.py <open-duelyst-map> <kaarten.json> <uitvoermap> <plaatjes.json>
import json,re,plistlib,os,sys
from PIL import Image
BASIS=sys.argv[1].rstrip('/')+'/app/'
K=json.load(open(sys.argv[2]))
UIT=sys.argv[3]
os.makedirs(UIT,exist_ok=True)
def P(s): return [int(v) for v in re.findall(r'-?\d+',s)]
cache={}
def frames(a):
    pl=a['plist']
    if pl not in cache:
        cache[pl]=(plistlib.load(open(BASIS+pl,'rb'))['frames'],Image.open(BASIS+a['img']).convert('RGBA'))
    fr,img=cache[pl]
    pat=re.compile(re.escape(a['prefix'])+r'(\d+)\.png$')
    namen=sorted([n for n in fr if pat.match(n)],key=lambda n:int(pat.match(n).group(1)))
    uit=[]
    for n in namen:
        f=fr[n]
        x,y,w,h=P(f['frame']); rot=f.get('rotated',False)
        sw,sh=P(f['sourceSize']); cx,cy,cw,ch=P(f['sourceColorRect'])
        stuk=img.crop((x,y,x+(h if rot else w),y+(w if rot else h)))
        if rot: stuk=stuk.rotate(90,expand=True)
        doek=Image.new('RGBA',(sw,sh)); doek.paste(stuk,(cx,cy)); uit.append(doek)
    return uit
VOLG={'Unit':['breathing','walk','attack','damage','death'],}
meta={}
for cid,d in K.items():
    soort='eenheid' if d['klasse']=='Unit' else 'icoon'
    namen=['breathing','walk','attack','damage','death'] if soort=='eenheid' else ['idle','active']
    rijen=[];info={}
    for nm in namen:
        a=d['anims'].get(nm)
        if not a: continue
        fs=frames(a)
        if not fs: continue
        rijen.append((nm,fs,a['delay']))
    w=max(f.width for _,fs,_ in rijen for f in fs); h=max(f.height for _,fs,_ in rijen for f in fs)
    kol=max(len(fs) for _,fs,_ in rijen)
    blad=Image.new('RGBA',(w*kol,h*len(rijen)))
    for r,(nm,fs,dl) in enumerate(rijen):
        for i,f in enumerate(fs): blad.paste(f,(i*w+(w-f.width)//2,r*h+(h-f.height)))
        info[nm]=[r,len(fs),round(dl*1000)]
    naam=cid.replace('Cards.','').replace('.','_').lower()
    blad.save(f'{UIT}/{naam}.webp',lossless=True,quality=100,method=6)
    meta[cid]={'b':naam,'w':w,'h':h,'a':info}
json.dump(meta,open(sys.argv[4],'w'))
print(len(meta), sum(os.path.getsize(f'{UIT}/{m["b"]}.webp') for m in meta.values())//1024,'KB')
