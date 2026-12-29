# hexgp_reclame.py (29 dec 2026): knipt Marcels vellen met reclameborden (2 breed, 4 hoog, gemaakt met Gemini) in één plaatje per
# baan voor HexGP: vendor/hexgl/textures.banen/reclame-<baan>.webp, 1024 bij 1024, elk bord precies 512 bij 256, zonder witte randen.
# De merken zijn verzonnen. Welke borden we niet gebruiken (de naam bestaat echt) staat in hexgl-reclame.js.
# python3 hexgp_reclame.py <map met stad.jpg, station.jpg, strand.jpg, woestijn.jpg, mars.jpg, maan.jpg>
import os, sys
from PIL import Image
UIT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../vendor/hexgl/textures.banen/')
# per vel hoeveel rand er links, rechts, boven en onder van elk bord af gaat (in punten van 1024)
RAND={'stad':(2,2,2,2),'strand':(2,2,2,2),'station':(5,6,6,6),'maan':(5,6,6,6),'woestijn':(14,14,14,14),'mars':(15,15,15,15)}
for baan,(l,r,b,o) in RAND.items():
    im=Image.open(os.path.join(sys.argv[1],baan+'.jpg')).convert('RGB').resize((1024,1024),Image.LANCZOS); uit=Image.new('RGB',(1024,1024))
    for i in range(8):
        x,y=i%2*512,i//2*256; uit.paste(im.crop((x+l,y+b,x+512-r,y+256-o)).resize((512,256),Image.LANCZOS),(x,y))
    uit.save(UIT+'reclame-'+baan+'.webp',quality=82,method=6)
