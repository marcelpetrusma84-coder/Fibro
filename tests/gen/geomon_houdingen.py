# geomon_houdingen.py (4 dec 2026, Marcel) - maakt van Marcels plaatje met vier houdingen (achterkant, voorkant,
# verdedigen, gewond; in vakjes met een zwarte rand) de plaatjes voor Geomon:
#   <id>.webp (voorkant, stilstaand), <id>-voor.webp en <id>-achter.webp (bewegend: de vleugels flapperen),
#   <id>-verdedig.webp en <id>-gewond.webp. Alles 360 x 360, doorzichtige achtergrond, voeten op dezelfde plek.
# De witte achtergrond gaat weg met een vulling vanaf de rand plus GrabCut (OpenCV); de schaduw op de grond ook.
# Vleugels: per kant de omtrek van de vleugel en het scharnier in VLEUGELS, in pixels van het losgeknipte vakje.
# Gebruik: python3 tests/gen/geomon_houdingen.py <plaatje.jpg> <id> [uitmap]     (eerst gebruikt voor de haan)
# 5 dec 2026 (de beer): de vier vakjes worden zelf gevonden (zoekVakken), dus het plaatje mag elke maat hebben. Alleen een
# soort met een regel in VLEUGELS flappert; de rest (de beer) krijgt een stilstaand voor- en achterplaatje.
import os, sys, math
from PIL import Image
import numpy as np, cv2
from scipy import ndimage as nd

# Per kant: de omtrek van alleen de vleugel (punten x, y) en het scharnier bij de schouder. Het lichaam blijft staan;
# alleen wat binnen de omtrek valt, flappert mee (5 dec 2026: eerst flapperde de zijkant van het lichaam ook mee).
VLEUGELS = {'haan': {'voor': {'L': ([(0, 150), (98, 160), (100, 200), (86, 212), (78, 250), (0, 250)], (98, 185)),
                     'R': ([(394, 150), (296, 160), (296, 200), (310, 212), (318, 250), (394, 250)], (296, 185))},
            'achter': {'L': ([(0, 150), (112, 160), (110, 198), (90, 212), (74, 250), (0, 250)], (108, 182)),
                       'R': ([(393, 150), (283, 160), (285, 198), (304, 212), (318, 250), (393, 250)], (288, 182))}}}

# de vier vakjes in Marcels plaatje van 864 x 1152 (binnenkant van de zwarte randen)
VAKKEN = {'achter': (21, 103, 420, 564), 'voor': (443, 103, 843, 564), 'verdedig': (21, 671, 420, 1132), 'gewond': (443, 671, 843, 1132)}


# 5 dec 2026: alleen bij een harige geomon worden half witte randjes doorzichtig gemaakt (haalWitWeg). Bij een gladde
# (de kikker) zou dat ook het wit van zijn grote ogen en de glimmers op zijn huid wegpoetsen.
HARIG = {'beer', 'stekelwasbeer'}
# 6 dec 2026: een geomon met witte kleren (Yogi): de achtergrond van buitenaf inkleuren (snijVullen)
VULLEN = {'yogi'}
# 9 dec 2026: de schildpad en zijn evoluties staan op een grijze of beige achtergrond met een verloop (geen wit): de
# achtergrond van buitenaf wegvullen met een meelopende kleur (snijKleur)
# 15 dec 2026 (de draak): kleinere en iets andere stukjes achtergrond tussen vleugel en arm ook weg: (verschil, grootte)
GAT = {'draak': (20, 30)}
KLEUR = {'schildpad', 'schildvuist', 'schildridder', 'draak', 'stekelwasbeer'}   # 15 dec 2026: ook de draak en de stekelwasbeer


def zoekVakken(src):
    """De vier vakjes zelf vinden: de binnenkant van de lange zwarte lijnen. Linksboven = achter, rechtsboven = voor,
    linksonder = verdedig, rechtsonder = gewond. Niet precies vier gevonden: None (dan VAKKEN)."""
    g = cv2.cvtColor(src, cv2.COLOR_BGR2GRAY); H, W = g.shape
    d = (g < 140).astype(np.uint8)
    hl = cv2.morphologyEx(d, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (W // 6, 1)))
    vl = cv2.morphologyEx(d, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, H // 6)))
    lijnen = cv2.dilate(hl | vl, np.ones((3, 3), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(1 - lijnen, connectivity=4)
    vak = [(int(x), int(y), int(x + w), int(y + h)) for x, y, w, h, a in st[1:]
           if a > 0.05 * H * W and x > 0 and y > 0 and x + w < W and y + h < H]
    if len(vak) != 4: return None
    vak.sort(key=lambda v: (v[1] > H / 2, v[0] > W / 2))
    return dict(zip(('achter', 'voor', 'verdedig', 'gewond'), vak))

def haalWitWeg(rgb, a, band=12, T=140.0, onderHetHoofd=True):
    """5 dec 2026 (de beer): de randjes van een harige geomon zijn half wit (de achtergrond schijnt tussen de haren door).
    Vlak bij de rand (binnen 'band' px): hoe witter een pixel, hoe doorzichtiger; en de kleur zonder het wit erin
    (kleur = a * echt + (1 - a) * wit, dus echt = (kleur - (1 - a) * 255) / a)."""
    a = a.astype(np.float32) / 255
    buiten = a < 0.5
    rand = nd.distance_transform_edt(~buiten) <= band
    # onder het hoofd (ogen en tanden zitten in het bovenste stuk) mag het overal: ook een ingesloten spleetje bij een hand
    if onderHetHoofd: rand[int(0.42 * rand.shape[0]):] = True
    mn = rgb.min(2); sat = rgb.max(2) - mn
    if not np.isscalar(T): T = np.where(np.arange(rgb.shape[0])[:, None] > 0.45 * rgb.shape[0], T[1], T[0])   # (hoofd, lijf)
    wit = np.clip((mn - T) / (255 - T), 0, 1) * np.clip(1 - sat / 90, 0, 1)
    a2 = np.where(rand, np.minimum(a, 1 - wit), a)
    k = np.maximum(a2, 0.15)[..., None]
    echt = (rgb - (1 - k) * 255) / k
    rgb = np.where((rand & (wit > 0))[..., None], echt, rgb)
    a2 = cv2.GaussianBlur(a2, (3, 3), 0)
    return rgb, (np.clip(a2, 0, 1) * 255).astype(np.uint8)


def snij(src, boxes, map_, ontwit=False):
    for naam,b in boxes.items():
        c=src[b[1]+3:b[3]-3, b[0]+3:b[2]-3].copy()
        h,w=c.shape[:2]
        mn=c.min(2).astype(int); mx=c.max(2).astype(int)
        bgish=(mn>=249)
        lab,_=nd.label(bgish)
        rand=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
        bg=np.isin(lab,list(rand))
        obj=~bg
        obj=nd.binary_closing(obj,structure=np.ones((3,3)),iterations=4)
        obj=nd.binary_fill_holes(obj)
        # biggest component only (plus nearby)
        lab2,n=nd.label(obj); 
        if n>1:
            sizes=nd.sum(obj,lab2,range(1,n+1)); obj=np.isin(lab2,[i+1 for i,s in enumerate(sizes) if s>300])
        # grabcut refine
        m=np.where(obj,cv2.GC_PR_FGD,cv2.GC_BGD).astype(np.uint8)
        er=nd.binary_erosion(obj,iterations=12); m[er]=cv2.GC_FGD
        near=nd.binary_dilation(obj,iterations=3)&~obj; m[near]=cv2.GC_PR_BGD
        bgd=np.zeros((1,65),np.float64); fgd=np.zeros((1,65),np.float64)
        cv2.grabCut(c,m,None,bgd,fgd,4,cv2.GC_INIT_WITH_MASK)
        fg=(m==cv2.GC_FGD)|(m==cv2.GC_PR_FGD)
        fg=nd.binary_fill_holes(nd.binary_closing(fg,iterations=2))
        # shadow on ground: greyish low-saturation pixels below feet -> handled by saturation+brightness
        yy=np.arange(h)[:,None]*np.ones((1,w))
        g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(np.float32)
        m1=cv2.blur(g,(9,9)); m2=cv2.blur(g*g,(9,9)); sd=np.sqrt(np.maximum(m2-m1*m1,0))
        # (5 dec 2026) bij een gladde geomon strenger: de schaduw is grijs, zijn tenen en zwemvliezen zijn wat gekleurd
        s1,s2,s3=40,45,50
        if not ontwit: s1,s2,s3=22,26,26
        kandidaat=(yy>0.70*h)&((mx-mn)<s1)&(mn>110)&(sd<7)
        labk,nk=nd.label(kandidaat)
        # alleen stukken die tot onder in het vak reiken (de schaduw op de grond)
        onder=set(np.unique(labk[int(0.9*h):,:]))-{0}
        schaduw=np.isin(labk,list(onder))
        schaduw=nd.binary_dilation(schaduw,iterations=4)&((mx-mn)<s2)
        schaduw|=(yy>0.86*h)&((mx-mn)<s3)&(mn>80)
        fg=fg&~schaduw
        fg=nd.binary_opening(fg,iterations=1)
        # 5 dec 2026 (de beer): wit dat helemaal ingesloten ligt (tussen arm en lijf) is ook achtergrond, als het een flink stuk is
        wit=fg&(mn>=222)&((mx-mn)<22)&ontwit       # (alleen bij een harige geomon: een kikker heeft grote witte ogen)
        labw,nw=nd.label(wit)
        if nw:
            grootte=nd.sum(wit,labw,range(1,nw+1))
            gat=np.isin(labw,[i+1 for i,s_ in enumerate(grootte) if s_>=40])
            fg=fg&~nd.binary_dilation(gat,iterations=2)
        # ingesloten witte gaten (onder een vin, tussen arm en lijf, tussen de benen): achtergrond. Maar niet het wit van een
        # oog: daar ligt een zwarte pupil naast (5 dec 2026, de kikker).
        if not ontwit:
            wit=fg&(mn>=205)&((mx-mn)<22)
            labw,nw=nd.label(wit)
            # pupillen: flinke, ronde zwarte vlekken (een donker plooitje in de huid telt niet)
            zw=nd.binary_opening(mx<45,iterations=3)
            labz,nz=nd.label(zw)
            pupil=[]
            for i,sl in enumerate(nd.find_objects(labz) if nz else []):
                if sl is None: continue
                n_=(labz[sl]==i+1).sum(); hh,ww=sl[0].stop-sl[0].start,sl[1].stop-sl[1].start
                if n_>=80 and 0.6<hh/ww<1.6 and n_/(hh*ww)>0.6: pupil.append(i+1)   # rond en vol (geen mondhoek of plooi)
            donker=np.isin(labz,pupil)
            weg=[]
            for i_,sl in enumerate(nd.find_objects(labw)):
                if sl is None: continue
                stuk=labw[sl]==i_+1
                if stuk.sum()<(6 if sl[0].start>0.45*h else 25): continue   # onder het hoofd (tussen de vingers): ook kleine
                y0,y1=max(0,sl[0].start-24),sl[0].stop+24; x0,x1=max(0,sl[1].start-24),sl[1].stop+24
                rond=nd.binary_dilation(labw[y0:y1,x0:x1]==i_+1,iterations=22)
                if (rond&donker[y0:y1,x0:x1]).sum()>30: continue          # een pupil ernaast: een oog
                weg.append(i_+1)
            if weg: fg=fg&~nd.binary_dilation(np.isin(labw,weg),iterations=2)
        # smalle witte spleetjes vlak bij de achtergrond (tussen hand en been): ook als ze klein zijn. Ver van de rand
        # (het wit van de ogen, de tanden) blijft staan.
        if ontwit:
            wit=fg&(mn>=195)&((mx-mn)<32)
            bijRand=nd.distance_transform_edt(fg)<=12
            labw,nw=nd.label(wit)
            if nw:
                raak=set(np.unique(labw[wit&bijRand]))-{0}
                fg=fg&~nd.binary_dilation(np.isin(labw,list(raak)),iterations=1)
        # en een wit randje langs de buitenkant (twee keer)
        for _ in range(2 if ontwit else 0): fg=fg&~((fg&~nd.binary_erosion(fg,iterations=2))&(mn>=205)&((mx-mn)<28))
        lab3,n3=nd.label(fg)
        if n3>1:
            sizes=nd.sum(fg,lab3,range(1,n3+1)); fg=np.isin(lab3,[i+1 for i,s in enumerate(sizes) if s>150])
        a=(fg*255).astype(np.uint8)
        a=cv2.GaussianBlur(cv2.erode(a,np.ones((2,2),np.uint8)),(3,3),0)
        rgb=cv2.cvtColor(c,cv2.COLOR_BGR2RGB).astype(np.float32)
        # harig: overal onder het hoofd; glad (de kikker): alleen een smal randje, anders verdwijnen de glimmers op zijn huid
        rgb,a=haalWitWeg(rgb,a) if ontwit else haalWitWeg(rgb,a,band=6,T=(170.0,145.0),onderHetHoofd=False)
        rgba=np.dstack([np.clip(rgb,0,255).astype(np.uint8),a])
        Image.fromarray(rgba).save(os.path.join(map_, f'{naam}.png'))


def snijKleur(src, boxes, map_, stap=3, gatGrens=(12, 150)):
    """9 dec 2026 (de schildpad): de achtergrond is niet wit maar grijs/beige met een verloop. Vanaf de rand vullen met
    een meelopende kleur (elke buurpixel mag 'stap' verschillen): dat volgt het verloop en stopt bij de lijn van de geomon.
    Ingesloten stukken achtergrond (tussen arm en lijf) zijn stukken met de kleur van de achtergrond. De schaduw op de
    grond (grijzer en donkerder) gaat ook weg."""
    for naam, b in boxes.items():
        c = src[b[1] + 4:b[3] - 4, b[0] + 4:b[2] - 4].copy()
        h, w = c.shape[:2]
        zacht = cv2.GaussianBlur(c, (3, 3), 0)
        m = np.zeros((h + 2, w + 2), np.uint8)
        zaden = [(x, 0) for x in range(0, w, 8)] + [(x, h - 1) for x in range(0, w, 8)] + [(0, y) for y in range(0, h, 8)] + [(w - 1, y) for y in range(0, h, 8)]
        for x, y in zaden:
            if not m[y + 1, x + 1]:
                cv2.floodFill(zacht, m, (x, y), (0, 0, 0), (stap,) * 3, (stap,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
        bg = m[1:-1, 1:-1] > 0
        kleur = np.median(c[bg], axis=0) if bg.any() else np.array([235, 235, 235])
        ver = np.abs(c.astype(int) - kleur).max(2)
        mn = c.min(2).astype(int); mx = c.max(2).astype(int)
        # de schaduw op de grond: onderaan, grijs (weinig kleur), aan de achtergrond vast
        yy = np.arange(h)[:, None] * np.ones((1, w))
        schaduw = (yy > 0.72 * h) & ((mx - mn) < 26) & (mn > 95)
        lab, _ = nd.label(schaduw | bg)
        bg |= np.isin(lab, list(set(np.unique(lab[bg])) - {0})) & schaduw
        fg = ~bg
        fg = nd.binary_opening(fg, iterations=1)
        # ingesloten achtergrond: een flink stuk met (bijna) de kleur van de achtergrond
        gatVer, gatMin = gatGrens
        gat = fg & (ver < gatVer) & ((mx - mn) < 20)
        labg, ng = nd.label(gat)
        if ng:
            grootte = nd.sum(gat, labg, range(1, ng + 1))
            fg &= ~nd.binary_dilation(np.isin(labg, [i + 1 for i, g in enumerate(grootte) if g >= gatMin]), iterations=1)
        # onderin (tussen de pootjes, onder het schild): ook kleine lichte grijze stukjes zijn achtergrond in de schaduw
        onder = fg & (yy > 0.68 * h) & (mn > 150) & ((mx - mn) < 18)
        labo, no = nd.label(onder)
        if no:
            grootte = nd.sum(onder, labo, range(1, no + 1))
            fg &= ~nd.binary_dilation(np.isin(labo, [i + 1 for i, g in enumerate(grootte) if g >= 8]), iterations=1)
        lab3, n3 = nd.label(fg)
        if n3 > 1:
            grootte = nd.sum(fg, lab3, range(1, n3 + 1)); fg = lab3 == (int(np.argmax(grootte)) + 1)
        a = (fg * 255).astype(np.uint8)
        a = cv2.GaussianBlur(cv2.erode(a, np.ones((2, 2), np.uint8)), (3, 3), 0)
        rgb = cv2.cvtColor(c, cv2.COLOR_BGR2RGB).astype(np.float32)
        rgb, a = haalWitWeg(rgb, a, band=4, T=(190.0, 190.0), onderHetHoofd=False)
        rgba = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), a])
        Image.fromarray(rgba).save(os.path.join(map_, f'{naam}.png'))


def snijVullen(src, boxes, map_):
    """6 dec 2026 (Yogi, met een witte broek): de achtergrond van buitenaf inkleuren (floodFill vanaf de rand, kleine
    stapjes), zodat wit dat bij de geomon hoort (een witte broek) blijft staan. Werkt met elke effen achtergrond (wit of
    lichtgroen): de kleur van de achtergrond wordt aan de rand gemeten. Daarna: ingesloten stukjes achtergrond (tussen arm
    en lijf) weg, grijze rookwolkjes onderaan weg, en een zacht randje zonder de achtergrondkleur erin."""
    for naam, b in boxes.items():
        c = src[b[1] + 3:b[3] - 3, b[0] + 3:b[2] - 3].copy(); h, w = c.shape[:2]
        randpx = np.concatenate([c[0], c[-1], c[:, 0], c[:, -1]]).astype(float)
        bgk = np.median(randpx, 0)                                       # de kleur van de achtergrond (BGR)
        m = np.zeros((h + 2, w + 2), np.uint8)
        flags = 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8)
        rand = [(x, 0) for x in range(0, w, 4)] + [(x, h - 1) for x in range(0, w, 4)] + [(0, y) for y in range(0, h, 4)] + [(w - 1, y) for y in range(0, h, 4)]
        for x, y in rand:
            if m[y + 1, x + 1] == 0 and np.abs(c[y, x].astype(float) - bgk).max() < 30: cv2.floodFill(c, m, (x, y), 0, (2, 2, 2), (2, 2, 2), flags)   # stapjes van 2: anders loopt hij een lichte broek in
        bg = m[1:-1, 1:-1] > 0
        cf = c.astype(float); afst = np.abs(cf - bgk).max(2)
        mn = c.min(2).astype(int); mx = c.max(2).astype(int); sat = mx - mn
        yy = np.arange(h)[:, None] * np.ones((1, w))
        # rook en schaduw onderaan: grijs, licht, vast aan de achtergrond
        rook = (yy > 0.62 * h) & (sat < 10) & (mn > 200) & ~bg
        lab, n = nd.label(rook)
        if n:
            raak = set(np.unique(lab[nd.binary_dilation(bg, iterations=2) & rook])) - {0}
            bg |= np.isin(lab, list(raak))
        # de schaduw op de grond: dezelfde tint als de achtergrond, alleen donkerder, onderaan en vast aan de achtergrond
        lum = cf.mean(2) + 1e-3; tint = cf / lum[..., None]; bgt = bgk / bgk.mean()
        schaduw = (yy > 0.86 * h) & ~bg & (np.abs(tint - bgt).max(2) < 0.05) & (lum < bgk.mean() - 2) & (lum > 80)
        lab, n = nd.label(schaduw)
        if n:
            raak = set(np.unique(lab[nd.binary_dilation(bg, iterations=2) & schaduw])) - {0}
            bg |= np.isin(lab, list(raak))
        # ingesloten stukjes achtergrond: (bijna) precies de achtergrondkleur en egaal
        zelfde = ~bg & (afst < 9)
        lab, n = nd.label(zelfde)
        if n:
            groot = [i + 1 for i, s_ in enumerate(nd.sum(zelfde, lab, range(1, n + 1))) if s_ >= 40]
            bg |= np.isin(lab, groot)
        fg = ~bg
        lab3, n3 = nd.label(fg)
        if n3 > 1:
            sizes = nd.sum(fg, lab3, range(1, n3 + 1)); fg = np.isin(lab3, [int(np.argmax(sizes)) + 1])
        a = cv2.GaussianBlur((fg * 255).astype(np.uint8), (3, 3), 0).astype(np.float32) / 255
        rgb = cv2.cvtColor(c, cv2.COLOR_BGR2RGB).astype(np.float32); bgr = bgk[::-1]
        # het randje: hoe meer het op de achtergrond lijkt, hoe doorzichtiger; en de kleur zonder de achtergrond erin
        rand_ = nd.distance_transform_edt(a >= 0.5) <= 3
        lijkt = np.clip(1 - (np.abs(rgb - bgr).max(2) - 6) / 40, 0, 1)
        a = np.where(rand_, np.minimum(a, 1 - lijkt), a)
        k = np.maximum(a, 0.15)[..., None]
        rgb = np.where(rand_[..., None], (rgb - (1 - k) * bgr) / k, rgb)
        a = cv2.GaussianBlur(a, (3, 3), 0)
        Image.fromarray(np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), (np.clip(a, 0, 1) * 255).astype(np.uint8)])).save(os.path.join(map_, f'{naam}.png'))


def frames(map_, naam, n=8, hoek=24, vleugels=None):
    if not vleugels: n = 1                      # zonder vleugels: één stilstaand plaatje
    im=Image.open(os.path.join(map_, f'{naam}.png')).convert('RGBA'); a=np.array(im)
    h,w=a.shape[:2]; P=30
    out=[]
    lagen={}
    body=a.copy()
    from PIL import ImageDraw, ImageFilter
    for k, (omtrek, piv) in (vleugels or {}).get(naam, {}).items():
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).polygon(omtrek, fill=255)
        wm = np.array(m.filter(ImageFilter.GaussianBlur(1))).astype(float) / 255
        laag = a.copy(); laag[..., 3] = (a[..., 3] * wm).astype(np.uint8)
        # het lichaam houdt een randje van 5 px onder de vleugel, zodat er bij het scharnier geen naad doorschijnt
        weg = np.array(m.filter(ImageFilter.MinFilter(11)).filter(ImageFilter.GaussianBlur(1))).astype(float) / 255
        # opvulling bij het scharnier: dezelfde veren, uitgesmeerd tussen rust en de stand van nu (alleen dicht bij de schouder)
        Y, X = np.mgrid[0:h, 0:w]
        dicht = np.clip((48 - np.hypot(X - piv[0], Y - piv[1])) / 16, 0, 1)
        weg = np.maximum(weg, wm * (1 - dicht))           # verder van de schouder: geen losse randjes laten hangen
        body[..., 3] = (body[..., 3] * (1 - weg)).astype(np.uint8)
        vul = laag.copy(); vul[..., 3] = (laag[..., 3] * dicht).astype(np.uint8)
        lagen[k] = (Image.fromarray(laag), piv, Image.fromarray(vul))
    bodyIm=Image.fromarray(body)
    for i in range(n):
        t=(1-math.cos(2*math.pi*i/n))/2           # 0..1..0
        hk=-6+hoek*t                              # graden omhoog
        c=Image.new('RGBA',(w+2*P,h+2*P),(0,0,0,0))
        for k,(laag,piv,vul) in lagen.items():  # eerst de opvulling, onder het lichaam
            ang= -hk if k=='L' else hk           # PIL draait tegen de klok in
            for j in range(7):
                c.alpha_composite(vul.rotate(ang * j / 6, resample=Image.BICUBIC, center=piv), (P, P))
        c.alpha_composite(bodyIm,(P,P))
        for k,(laag,piv,vul) in lagen.items():
            ang= -hk if k=='L' else hk           # PIL draait tegen de klok in
            r=laag.rotate(ang,resample=Image.BICUBIC,center=piv)
            c.alpha_composite(r,(P,P))
        out.append(c)
    return out

def maak(plaatje, id_, uit, werk='/tmp/geomon_houdingen'):
    os.makedirs(werk, exist_ok=True)
    src = cv2.imread(plaatje)
    if id_ in VULLEN: snijVullen(src, zoekVakken(src) or VAKKEN, werk)
    elif id_ in KLEUR: snijKleur(src, zoekVakken(src) or VAKKEN, werk, gatGrens=GAT.get(id_, (12, 150)))
    else: snij(src, zoekVakken(src) or VAKKEN, werk, ontwit=id_ in HARIG)
    S, P = 360, 30
    vl = VLEUGELS.get(id_)
    voor, achter = frames(werk, 'voor', vleugels=vl), frames(werk, 'achter', vleugels=vl)
    W = max(voor[0].size)
    def vierkant(im):
        c = Image.new('RGBA', (W, W), (0, 0, 0, 0)); c.alpha_composite(im, ((W - im.width) // 2, W - im.height)); return c.resize((S, S), Image.LANCZOS)
    def pad(im):
        c = Image.new('RGBA', (im.width + 2 * P, im.height + 2 * P), (0, 0, 0, 0)); c.alpha_composite(im, (P, P)); return c
    vf, af = [vierkant(f) for f in voor], [vierkant(f) for f in achter]
    vf[0].save(os.path.join(uit, id_ + '.webp'), quality=86, method=6)
    for naam, f in (('voor', vf), ('achter', af)):
        if len(f) > 1: f[0].save(os.path.join(uit, id_ + '-' + naam + '.webp'), save_all=True, append_images=f[1:], duration=80, loop=0, quality=80, method=6)
        else: f[0].save(os.path.join(uit, id_ + '-' + naam + '.webp'), quality=86, method=6)
    for n in ('verdedig', 'gewond'):
        vierkant(pad(Image.open(os.path.join(werk, n + '.png')).convert('RGBA'))).save(os.path.join(uit, id_ + '-' + n + '.webp'), quality=86, method=6)


if __name__ == '__main__':
    maak(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'assets/geomon')
