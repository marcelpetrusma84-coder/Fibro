# Maakt van het blad met zes vlakken (hout-bron.jpg) de strook vendor/timbertopple/textuur/hout.jpg voor het spel.
# Per vlak: uitknippen, naadloos maken, licht gelijk trekken. Opgeslagen als verhouding tot de gemiddelde kleur (128 = precies gemiddeld).
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter
h=os.path.dirname(os.path.abspath(__file__)); b=Image.open(h+'/hout-bron.jpg').convert('RGB'); W,H=b.size; t=W//3; N=512
def naadloos(a,w,as_):
    a=np.moveaxis(a,as_,0); n=len(a); k=np.linspace(0,1,w)[:,None,None]; k=k*k*(3-2*k); u=a[:n-w].copy(); u[:w]=a[:w]*k+a[n-w:]*(1-k); return np.moveaxis(u,0,as_)
uit=[]
for i,(sterk) in enumerate([1.6,1.1,1.6,2.4,1.8,1.8]):
    x,y=i%3*t,i//3*(H//2); m=12; a=np.asarray(b.crop((x+m,y+m,x+t-m,y+H//2-m)),float)/255; a=np.where(a<.04045,a/12.92,((a+.055)/1.055)**2.4)
    l=a.mean(2); glad=gaussian_filter(l,60,mode='reflect')/l.mean(); a=a/glad[...,None]**.8
    if i!=2: a=naadloos(naadloos(a,70,0),70,1)
    a=a/a.mean((0,1)); a=np.clip(1+(a-1)*sterk,0.05,2)
    g=Image.fromarray((np.clip(a*.5,0,1)*255).astype('uint8')).resize((N,N),Image.LANCZOS); uit.append(np.asarray(g)); print(i+1,'gemiddelde kleur',np.asarray(b.crop((x+m,y+m,x+t-m,y+H//2-m))).mean((0,1)).astype(int))
Image.fromarray(np.vstack(uit)).save(h+'/../../../vendor/timbertopple/textuur/hout.jpg',quality=92,subsampling=0); print(os.path.getsize(h+'/../../../vendor/timbertopple/textuur/hout.jpg')//1024,'kB')
