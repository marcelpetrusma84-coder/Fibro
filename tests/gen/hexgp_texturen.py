# hexgp_texturen.py (29 dec 2026): knipt Marcels negen vellen met texturen (2 bij 2, gemaakt met Gemini) in de huiden van HexGP
# (vendor/hexgl/textures.banen/). Ze worden naadloos gemaakt, en waar nodig lichter: in het spel gaat er nog schaduw overheen.
# De maat is altijd een macht van twee (512): een iPhone herhaalt een ander formaat niet.
# python3 hexgp_texturen.py <map met stad.jpg, woestijn.jpg, ijs.jpg, jungle.jpg, vulkaan.jpg, strand.jpg, maan.jpg, mars.jpg, station.jpg>
import os, sys
import numpy as np
from PIL import Image, ImageFilter
UIT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../vendor/hexgl/textures.banen/')
# per vel: linksboven, rechtsboven, linksonder, rechtsonder = (naam, hoeveel lichter, hoe vlak het licht wordt 0-1)
V={'stad':[('weg-stad',1.15,.5),('gebouw',1.35,0),('stadmetaal',1.5,.3),('stadsdak',1.2,.4)],
 'woestijn':[('weg-woestijn',1,.5),('zand',1.12,.8),('rots',1.25,.6),('metaal',1.55,.4)],
 'ijs':[('weg-ijs',1,.4),('sneeuw',1.08,.8),('ijs',1.25,.5),('schip',1.3,.5)],
 'jungle':[('weg-jungle',1,.5),('gras',1.45,.7),('tempel',1.35,.5),('schors',1.5,.5)],
 'vulkaan':[('weg-vulkaan',1.15,.5),('vuurrots',1.5,.5),('basalt',2,.5),('lava',1.25,.4)],
 'strand':[('weg-strand',.8,.6),('zee',(.5,1.02,1.14),1),('koraal',1.2,.3),('strandzand',1.04,.8)],
 'maan':[('weg-maan',.95,.5),('maangrond',1.05,.8),('maanrots',1.3,.6),('maanwand',1,.3)],
 'mars':[('weg-mars',1,.5),('marsgrond',1.2,.8),('marsrots',1.35,.6),('marswand',1.15,.4)],
 'station':[('weg-station',1.05,.5),('dok',1.75,.4),('plafond',1.7,0),('publiek',1.7,0)]}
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

def naadloos(a,vlak):
    # 1. grote licht- en donkervlekken weg (anders zie je de herhaling), rondom gerekend
    n=a.shape[0]; g=np.asarray(Image.fromarray(np.tile(a,(3,3,1)).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(70)))[n:2*n,n:2*n].astype(float); a=a-(g-g.mean((0,1)))*vlak
    # 2. het laatste verschil tussen de twee randen in 40 punten laten uitvloeien
    for _ in range(2):
        d=a[0]-a[-1]; k=np.ones(9)/9; d=np.stack([np.convolve(np.pad(d[:,c],4,'wrap'),k,'valid') for c in range(3)],1); w=np.clip(1-np.arange(n)/40,0,1)**2/2
        a=a-w[:,None,None]*d[None]+w[::-1][:,None,None]*d[None]; a=a.transpose(1,0,2)
    return a
for b,delen in V.items():
    im=Image.open(os.path.join(sys.argv[1],b+'.jpg')).convert('RGB'); M=im.size[0]//2
    for i,(naam,f,vlak) in enumerate(delen):
        x,y=i%2*M,i//2*M; q=im.crop((x+2,y+2,x+M-2,y+M-2)).resize((512,512),Image.LANCZOS)
        if naam=='zee': q=quilt(q.crop((0,250,512,512)),512,190,62,vlak=45)   # de bovenkant is schuin getekend: alleen het onderste stuk
        a=naadloos(np.asarray(q).astype(float),vlak)*np.array(f)
        Image.fromarray(a.clip(0,255).astype('uint8')).save(UIT+naam+'.webp',quality=80)
