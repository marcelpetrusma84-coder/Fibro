# hexgp_huiden.py (29 dec 2026): maakt de losse plaatjes van de banen van HexGP (vendor/hexgl/textures.banen/) uit Marcels
# ontwerpen: vuur, de tempelpoort, de zee onder water, de aarde en het menu. De texturen (weg, rots, ijs, ...): hexgp_texturen.py.
# De maat is altijd een macht van twee (512): een iPhone herhaalt een ander formaat niet.
# python3 hexgp_huiden.py <map met stad.jpg, woestijn.jpg, ijs.jpg, jungle.jpg, vulkaan.jpg, strand.jpg (1344 x 756)>
import os, sys
import numpy as np
from PIL import Image, ImageFilter
B=['stad','woestijn','ijs','jungle','vulkaan','strand','maan','mars','station']
def im(k): return Image.open(os.path.join(sys.argv[1],k+'.jpg')).convert('RGB')
UIT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../vendor/hexgl/textures.banen/'); os.makedirs(UIT,exist_ok=True)
def norm(q,doel=190,kr=1.0):
    a=np.asarray(q).astype(float); m=a.mean((0,1)); return Image.fromarray((((a/m)-1)*kr*doel+doel).clip(0,255).astype('uint8'))
def plak(*a): pass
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
