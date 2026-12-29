# hexgp_huiden.py (29 dec 2026): maakt de huiden van de banen van HexGP (vendor/hexgl/textures.banen/) uit Marcels ontwerpen.
# Een huid is een naadloos plaatje, bij elkaar gezocht uit een stukje van zijn eigen plaatje (rots, ijs, tempel, lava, ...).
# De maat is altijd een macht van twee (512): een iPhone herhaalt een ander formaat niet.
# python3 hexgp_huiden.py <map met stad.jpg, woestijn.jpg, ijs.jpg, jungle.jpg, vulkaan.jpg, strand.jpg (1344 x 756)>
import os, sys
import numpy as np
from PIL import Image, ImageFilter
B=['stad','woestijn','ijs','jungle','vulkaan','strand','maan','mars','station']
def im(k): return Image.open(os.path.join(sys.argv[1],k+'.jpg')).convert('RGB')
def snij(cost):
    h,w=cost.shape; c=cost.copy()
    for i in range(1,h):
        l=np.r_[np.inf,c[i-1,:-1]]; r=np.r_[c[i-1,1:],np.inf]; c[i]+=np.minimum(np.minimum(l,c[i-1]),r)
    m=np.zeros((h,w)); j=int(c[-1].argmin())
    for i in range(h-1,-1,-1):
        m[i,j+1:]=1; m[i,j]=.5
        if i: k=range(max(0,j-1),min(w,j+2)); j=min(k,key=lambda q:c[i-1,q])
    return m
def quilt(src,uit=512,b=72,o=24,zaad=3,vlak=18):
    a=np.asarray(src).astype(float)
    if vlak: g=np.asarray(src.filter(ImageFilter.GaussianBlur(vlak))).astype(float); a=np.clip(a-g+g.mean((0,1)),0,255)
    r=np.random.RandomState(zaad); H,W=a.shape[:2]; st=b-o; n=-(-uit//st); T=n*st; D=np.zeros((T,T,3)); F=np.zeros((T,T),bool)
    for y in range(n):
        for x in range(n):
            ys=(np.arange(b)+y*st)%T; xs=(np.arange(b)+x*st)%T; ix=np.ix_(ys,xs); al=D[ix]; f=F[ix]; best=[]
            for _ in range(260):
                p,q=r.randint(0,H-b+1),r.randint(0,W-b+1); s=a[p:p+b,q:q+b]; e=(((s-al)**2).sum(2)*f).sum() if f.any() else 0; best.append((e,p,q))
            best.sort(); _,p,q=best[r.randint(0,3)] if f.any() else best[0]; s=a[p:p+b,q:q+b]; E=((s-al)**2).sum(2); m=np.ones((b,b))
            if f[b//2,:o].all(): m=np.minimum(m,np.c_[snij(E[:,:o]),np.ones((b,b-o))])
            if f[:o,b//2].all(): m=np.minimum(m,np.r_[snij(E[:o].T).T,np.ones((b-o,b))])
            if f[b//2,-o:].all(): m=np.minimum(m,np.c_[np.ones((b,b-o)),1-snij(E[:,-o:])])
            if f[-o:,b//2].all(): m=np.minimum(m,np.r_[np.ones((b-o,b)),1-snij(E[-o:].T).T])
            m=np.where(f,m,1)[...,None]; D[ix]=al*(1-m)+s*m; F[ix]=True
    return Image.fromarray(D.clip(0,255).astype('uint8')).resize((uit,uit),Image.LANCZOS)
UIT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../vendor/hexgl/textures.banen/'); os.makedirs(UIT,exist_ok=True)
H={'rots':('woestijn',(800,140,975,275),76,1.25,1.0),'zand':('woestijn',(20,20,330,120),84,1.9,1.0),'ijs':('ijs',(690,478,930,572),80,1.35,1.0),'sneeuw':('ijs',(10,398,125,478),64,1.1,.32),'schip':('ijs',(585,120,768,205),70,1.3,1.0),
 'gras':('jungle',(480,335,590,392),50,1.55,1.25),'tempel':('jungle',(940,215,1062,330),80,1.5,1.0),'schors':('jungle',(20,60,100,300),66,1.9,1.0),'vuurrots':('vulkaan',(1200,360,1344,480),84,1.25,1.0),'koraal':('strand',(1162,372,1270,538),84,1.15,1.0),
 'maangrond':('maan',(0,395,160,560),84,1.5,.9),'marsrots':('mars',(845,325,1130,470),84,1.3,1.0),'plafond':('station',(255,5,440,62),54,2.5,.85)}
def norm(q,doel=190,kr=1.0):
    a=np.asarray(q).astype(float); m=a.mean((0,1)); return Image.fromarray((((a/m)-1)*kr*doel+doel).clip(0,255).astype('uint8'))
def plak(*a): pass
for k,(b,r,bl,f,kr) in H.items():
    s=im(b).crop(r); q=quilt(s,512,min(bl,min(s.size)-4),24,vlak=26,zaad=5); a=np.asarray(q).astype(float); m=a.mean((0,1)); q=Image.fromarray((((a-m)*kr+m)*f).clip(0,255).astype('uint8')); q.save(UIT+k+'.webp',quality=78); plak(s,q)
# sprites (optellend: zwart = doorzichtig)
def rand(w,h,fx,fy):
    x=np.minimum(np.arange(w),np.arange(w)[::-1])/(w*fx); y=np.minimum(np.arange(h),np.arange(h)[::-1])/(h*fy); return np.clip(np.minimum(x[None],y[:,None]),0,1)[...,None]
s=im('vulkaan').crop((165,125,372,505)); a=np.asarray(s).astype(float); lum=a[...,0]*.3+a[...,1]*.7; m=(np.clip((lum-70)/70,0,1)*np.clip((a[...,0]-a[...,2]-70)/50,0,1))[...,None]*rand(*s.size,.3,.04); q=Image.fromarray((a*m).astype('uint8')).resize((256,512),Image.LANCZOS); q.save(UIT+'fontein.webp',quality=80); plak(s,q)
s=im('vulkaan').crop((452,168,892,608)); a=np.asarray(s).astype(float); y,x=np.mgrid[:440,:440]; r=np.hypot((x-220)/1.0,(y-221)/.975); lum=a[...,0]*.3+a[...,1]*.7; m=np.clip(1-abs(r-187)/27,0,1)**.5*np.clip((lum-85)/70,0,1)*np.clip((a[...,0]-a[...,2]-40)/40,0,1); w=a*m[...,None]; w=w[1:]; w=np.r_[w[:220],w[:220][::-1,::-1]]; q=Image.fromarray(w.astype('uint8')).resize((512,512),Image.LANCZOS); q.save(UIT+'vuurring.webp',quality=80); plak(s,q)
s=im('jungle').crop((834,232,902,330)); q=s.resize((256,256),Image.LANCZOS); q.save(UIT+'poort.webp',quality=82); plak(s,q)
s=im('strand').crop((112,196,432,428)); q=Image.new('RGB',(640,232)); q.paste(s,(0,0)); q.paste(s.transpose(Image.FLIP_LEFT_RIGHT),(320,0)); q=q.resize((1024,372),Image.LANCZOS).resize((1024,512)); q.save(UIT+'onderwater.webp',quality=78); plak(s,q)
for k in B:
    im(k).resize((960,540),Image.LANCZOS).save(UIT+'kaart-'+k+'.webp',quality=76)
# de aarde (met doorzichtige rand); wat achter de maanbergen zat, vullen we aan met de andere helft
s=im('maan').crop((671,67,935,331)); a=np.asarray(s).astype(float); y,x=np.mgrid[:264,:264]; b=a[::-1,::-1]; m=np.clip((168-y)/16,0,1)[...,None]; a=a*m+b*(1-m)*.3
r=np.hypot(x-132,y-132); al=np.clip((131-r)/3,0,1)*255; q=Image.fromarray(np.dstack([a,al]).clip(0,255).astype('uint8'),'RGBA').resize((512,512),Image.LANCZOS); q.save(UIT+'aarde.webp',quality=82)
# getekend, in de kleuren van zijn ruimteschip: metalen platen, en een tribune vol mensen (een stukje uit het plaatje is te klein)
from PIL import ImageDraw
import random
random.seed(8); M=1024; q=Image.new('RGB',(M,M),(98,104,112)); d=ImageDraw.Draw(q); y=0
for h in [120,64,168,96,56,152,112,72,184]:
    x=0
    while x<M:
        w=min(M-x,random.choice([96,128,160,224,256])); w=M-x if M-x-w<64 else w; g=random.randint(96,146); d.rectangle([x,y,x+w-1,y+h-1],fill=(g,g+5,g+11)); d.line([x+3,y+h-4,x+3,y+3,x+w-4,y+3],fill=(g+48,g+54,g+60),width=4); d.line([x+w-3,y+3,x+w-3,y+h-3,x+3,y+h-3],fill=(46,50,57),width=6)
        t=random.random()
        if t<.2 and h>90:
            for i in range(5): d.rectangle([x+18,y+20+i*(h-40)//5,x+w-20,y+26+i*(h-40)//5],fill=(52,57,64))
        elif t<.34: d.rectangle([x+w//2-26,y+h//2-5,x+w//2+26,y+h//2+5],fill=random.choice([(255,184,84),(150,228,255)]))
        elif t<.6: [d.ellipse([a-4,b-4,a+4,b+4],fill=(64,69,77)) for a in(x+16,x+w-17) for b in(y+16,y+h-17)]
        elif t<.72: d.rectangle([x+14,y+h//2-9,x+w-15,y+h//2+9],fill=(168,140,72)); d.rectangle([x+14,y+h//2+3,x+w-15,y+h//2+9],fill=(112,92,48))
        x+=w
    y+=h
a=np.asarray(q.resize((512,512),Image.LANCZOS)).astype(float); a+=np.random.RandomState(4).normal(0,5,(512,512,1)); Image.fromarray(a.clip(0,255).astype('uint8')).save(UIT+'dok.webp',quality=80)
q=Image.new('RGB',(M,M),(34,36,44)); d=ImageDraw.Draw(q)
for r in range(8):
    y=r*128; d.rectangle([0,y+96,M,y+127],fill=(66,70,80))
    for c in range(20):
        if random.random()<.1: continue
        x=c*51.2+14; k=random.choice([(214,78,78),(80,140,220),(236,190,80),(226,228,232),(140,90,200),(90,180,130),(230,130,60),(70,74,86)]); u=random.random()*14; s0=random.choice([(240,200,170),(200,150,115),(130,90,65)])
        d.rounded_rectangle([x-2,y+56-u,x+32,y+112],9,fill=k); d.ellipse([x+4,y+26-u,x+26,y+50-u],fill=s0); d.pieslice([x+3,y+22-u,x+27,y+48-u],180,360,fill=random.choice([(40,28,22),(90,60,36),(210,180,110),(30,30,36)]))
        if random.random()<.3: d.line([x+2,y+62-u,x-6,y+28-u],fill=s0,width=7)
q.resize((512,512),Image.LANCZOS).save(UIT+'publiek.webp',quality=80)
