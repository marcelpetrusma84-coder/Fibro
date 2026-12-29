# hexgp_holo.py (29 dec 2026): maakt van Marcels vellen met hologrammen (2 bij 2, op zwart, gemaakt met Gemini) één plaatje per baan
# voor HexGP: vendor/hexgl/textures.banen/holo-<baan>.webp, 1024 bij 1024. In het spel telt licht op bij wat erachter zit, dus zwart
# is doorzichtig. Daarom maken we bijna-zwart echt zwart, en laten we elk vak naar de rand toe uitdoven.
# python3 hexgp_holo.py <map met stad.png, station.png, mars.png, maan.png>
import os, sys
import numpy as np
from PIL import Image
UIT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../vendor/hexgl/textures.banen/')
u=np.minimum(np.arange(512),511-np.arange(512)); r=np.clip((u-3)/22,0,1); vak=np.minimum.outer(r,r); masker=np.tile(vak,(2,2))
for baan in ['stad','station','mars','maan']:
    a=np.asarray(Image.open(os.path.join(sys.argv[1],baan+'.png')).convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(float)
    top=a.max(2); f=np.clip((top-30)/60,0,1); f=f*f*(3-2*f)   # onder 30 = weg, boven 90 = zoals het was
    uit=a*(f*masker)[:,:,None]
    if baan=='mars':   # tegen een lichte lucht: gewone doorzichtigheid (hoe donkerder, hoe doorzichtiger)
        alfa=np.clip(uit.max(2)*1.25,0,255); kleur=np.where(alfa[:,:,None]>2,a*255/np.maximum(top,40)[:,:,None]*np.clip(top/255+.62,0,1)[:,:,None],0)
        Image.fromarray(np.dstack([kleur.clip(0,255),alfa]).astype('uint8'),'RGBA').save(UIT+'holo-mars.webp',quality=82,alpha_quality=55,method=6); continue
    Image.fromarray(uit.clip(0,255).astype('uint8')).save(UIT+'holo-'+baan+'.webp',quality=82,method=6)
