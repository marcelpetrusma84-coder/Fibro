# geomon_gebieden.py (1 dec 2026, Marcel) - maakt de gebiedskaart van Geomon uit OpenStreetMap.
#
# In gewone woorden: Nederland wordt verdeeld in vakjes van ongeveer 100 bij 100 meter. Elk vakje krijgt één code:
#   0 = onbekend (zee, buitenland, niets ingetekend), 1 = water, 2 = stad, 3 = bos of park, 4 = platteland.
# De app zoekt zelf op in welk vakje je staat (geomongebied.js), dus je locatie gaat nergens naartoe.
# Daarnaast een lijst met supermarkten, drogisterijen, tankstations, restaurants en winkelcentra (voor de automaten) en kerkhoven (1 dec 2026: daar zweven de geesten
# van overleden geomon) en (6 dec 2026) gebedshuizen en spirituele plekken (daar kom je Yogi vaker tegen).
#
# Hoe: elk vakje wordt eerst in 5 x 5 stukjes van 20 meter getekend. Water telt al bij 4 van de 25 stukjes (dan ben je
# "bij het water"; een strand telt ook); verder wint bos/park, stad of platteland als het minstens 40% is (een park in de
# stad is park), anders wat het meeste is. Sloten en vijvertjes tellen niet mee (anders is heel Nederland water),
# rivieren, kanalen en meren wel.
#
# 3 dec 2026 (Marcel): veilige plekken. Een wilde automaat (geomonwinkels.js) mag niet op of vlak bij een drukke weg, het
# spoor, groot water of op een industrieterrein, kazerne, vliegveld of bouwplaats staan. Daarvoor tekenen we ook een laag
# "gevaar" in stukjes van 20 m, met een straal van VEILIG_STRAAL (30 m) eromheen. Een vakje van 100 m waarin ook maar één
# stukje gevaar zit, heet onveilig. Per tegel staat in de .json onder "onveilig" welke vakjes dat zijn (zie schrijf).
#
# 4 dec 2026 (Marcel): wegen en paden voor de radar (geomonradarscherm.js). Elke weg wordt een lijntje met een soort:
#   1 = drukke weg (snelweg, provinciale weg), 2 = straat, 3 = pad (voetpad, fietspad, zandpad, trap), 4 = spoor.
# Tunnels tellen niet. De lijntjes worden eerst vereenvoudigd (punten die minder dan VEREENVOUDIG m van de lijn liggen,
# vallen weg) en per wegtegel van WEGTEGEL x WEGTEGEL vakjes (~5 x 5 km) bewaard in kaart/wegen/<rij>_<kolom>_<a>_<b>.bin.gz,
# zodat de telefoon alleen het stukje rond je ophaalt. Zie wegen_bytes voor de bestandsvorm.
#
# 4 dec 2026 (Marcel, later die dag): parken en gebouwen. Een park (leisure=park of garden) komt als vlak (soort 10) in de
# wegtegels: in elke wegtegel die het park raakt. Gebouwen worden simpele rechthoekjes (midden, breedte, lengte, draaiing),
# zonder schuurtjes kleiner dan KLEIN_GEBOUW m2, in gebouwtegels van GEBOUWTEGEL x GEBOUWTEGEL vakjes (~2 x 2 km):
# kaart/gebouwen/<rij>_<kolom>_<a>_<b>.bin.gz. Zie gebouwen_bytes voor de bestandsvorm.
#
# Draait in de GitHub Action .github/workflows/geomon-gebieden.yml (de kaart van Nederland is ruim 1 GB):
#   python3 tests/gen/geomon_gebieden.py netherlands-latest.osm.pbf belgium-latest.osm.pbf luxembourg-latest.osm.pbf assets/geomon
# Uitkomst (2 dec 2026): tegels in assets/geomon/kaart/ (zie schrijf) voor de hele Benelux.
# Om te testen met een klein stukje: --vak zuid,west,noord,oost (graden). Gegevens: © OpenStreetMap-bijdragers (ODbL).
import sys, os, gzip, json, struct, math, argparse, hashlib
import numpy as np
from PIL import Image, ImageDraw
import osmium

BENELUX = (49.44, 2.50, 53.60, 7.25)     # zuid, west, noord, oost (Nederland, België en Luxemburg)
NL = BENELUX                             # (oude naam)
DLAT = 0.0009                            # ~100 m
DLON = 0.00146                           # ~100 m op 52 graden noord
FIJN = 5                                 # 5 x 5 stukjes van ~20 m per vakje
# Tegels (2 dec 2026, Marcel): de kaart wordt in stukken van 200 x 200 vakjes (~20 x 20 km) bewaard, zodat de telefoon
# alleen de tegel ophaalt waar je bent. Het raster ligt vast vanaf ZUID0/WEST0, dus een tegel houdt altijd zijn naam
# (rij_kolom), ook als er later landen bij komen. Zie geomonwereld.js.
TEGEL = 200
ZUID0, WEST0 = 49.0, 2.0
TLAT, TLON = TEGEL * DLAT, TEGEL * DLON
def tegel_van(lat, lon): return int(math.floor((lat - ZUID0) / TLAT)), int(math.floor((lon - WEST0) / TLON))

# ---- wegen (4 dec 2026) ----
WEGTEGEL = 50                            # een wegtegel is 50 x 50 vakjes (~5 x 5 km): 4 x 4 per tegel
WLAT, WLON = WEGTEGEL * DLAT, WEGTEGEL * DLON
VEREENVOUDIG = 3.0                       # meter
GROOT, STRAAT, PAD, RAILS = 1, 2, 3, 4
PARK = 10                                # een vlak in de wegtegels (de laatste punt = de eerste)
GEBOUWTEGEL = 20                         # een gebouwtegel is 20 x 20 vakjes (~2 x 2 km): 10 x 10 per tegel
GLAT, GLON = GEBOUWTEGEL * DLAT, GEBOUWTEGEL * DLON
KLEIN_GEBOUW = 25                        # m2: kleinere schuurtjes en garageboxen tellen niet
def gebouwtegel_van(lat, lon): return int(math.floor((lat - ZUID0) / GLAT)), int(math.floor((lon - WEST0) / GLON))
def is_park(tags): return tags.get('leisure') in ('park', 'garden') and tags.get('access') not in ('private', 'no')
STRATEN = ('tertiary', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'road', 'busway')
PADEN = ('footway', 'path', 'cycleway', 'pedestrian', 'track', 'steps', 'bridleway')
def wegtegel_van(lat, lon): return int(math.floor((lat - ZUID0) / WLAT)), int(math.floor((lon - WEST0) / WLON))


def weg_soort(tags):
    """Wat voor lijntje: 1 drukke weg, 2 straat, 3 pad, 4 spoor; 0 = niet tekenen."""
    g = tags.get
    if g('tunnel') not in (None, 'no') or g('area') == 'yes': return 0
    h = g('highway')
    if h in DRUKKE_WEGEN: return GROOT
    if h in STRATEN:
        return 0 if h == 'service' and g('service') in ('parking_aisle', 'driveway', 'drive-through') else STRAAT
    if h in PADEN: return PAD
    if g('railway') in SPOOR: return RAILS
    return 0


def vereenvoudig(pts, tol=VEREENVOUDIG):
    """Douglas-Peucker op (lat, lon)-punten, met tol in meter."""
    if len(pts) <= 2: return pts
    mx = 111320 * math.cos(math.radians(pts[0][0]))
    xy = [((lo - pts[0][1]) * mx, (la - pts[0][0]) * 111320) for la, lo in pts]
    houd = [False] * len(pts); houd[0] = houd[-1] = True
    stapel = [(0, len(pts) - 1)]
    while stapel:
        a, b = stapel.pop()
        (ax, ay), (bx, by) = xy[a], xy[b]
        dx, dy = bx - ax, by - ay; lang = math.hypot(dx, dy) or 1e-9
        beste, bi = -1.0, -1
        for i in range(a + 1, b):
            px, py = xy[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / lang
            if d > beste: beste, bi = d, i
        if beste > tol:
            houd[bi] = True; stapel += [(a, bi), (bi, b)]
    return [p for p, h in zip(pts, houd) if h]


def varint(uit, n):
    while True:
        b = n & 0x7f; n >>= 7
        if n: uit.append(b | 0x80)
        else: uit.append(b); return


def zigzag(n): return (n << 1) ^ (n >> 63) if n < 0 else n << 1


class Wegen:
    """Verzamelt de lijntjes per wegtegel. Een lijntje dat over een rand gaat, komt in beide wegtegels."""
    def __init__(self): self.per = {}; self.tel = 0

    def voeg(self, soort_, pts):
        pts = vereenvoudig(pts)
        if len(pts) < 2: return
        stuk, wt = [pts[0]], wegtegel_van(*pts[0])
        for p in pts[1:]:
            w2 = wegtegel_van(*p)
            stuk.append(p)
            if w2 != wt:                      # over de rand: dit stuk in beide
                self._bewaar(wt, soort_, stuk); self._bewaar(w2, soort_, stuk[-2:])
                stuk, wt = [p], w2
        if len(stuk) >= 2: self._bewaar(wt, soort_, stuk)
        self.tel += 1

    def vlak(self, soort_, pts):
        """Een park: het hele (vereenvoudigde) vlak in elke wegtegel die het raakt."""
        if len(pts) > 1 and pts[0] == pts[-1]: pts = pts[:-1]
        if len(pts) < 3: return
        # een rondje in twee helften vereenvoudigen (begin = eind gaat anders mis): tot het verste punt, en terug
        far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
        pts = vereenvoudig(pts[:far + 1], 4.0)[:-1] + vereenvoudig(pts[far:] + pts[:1], 4.0)
        if len(pts) < 4: return
        la = [p[0] for p in pts]; lo = [p[1] for p in pts]
        (i0, j0), (i1, j1) = wegtegel_van(min(la), min(lo)), wegtegel_van(max(la), max(lo))
        for i in range(i0, i1 + 1):
            for j in range(j0, j1 + 1): self._bewaar((i, j), soort_, pts)
        self.tel += 1

    def _bewaar(self, wt, soort_, pts):
        if len(pts) < 2: return
        b = self.per.setdefault(wt, bytearray())
        z0, w0 = ZUID0 + wt[0] * WLAT, WEST0 + wt[1] * WLON
        b.append(soort_); varint(b, len(pts))
        vla, vlo = round(z0 * 1e5), round(w0 * 1e5)
        for la, lo in pts:
            a, o = round(la * 1e5), round(lo * 1e5)
            varint(b, zigzag(a - vla)); varint(b, zigzag(o - vlo)); vla, vlo = a, o


class Gebouwen:
    """Gebouwen als rechthoekjes, per gebouwtegel (in de tegel van hun midden)."""
    def __init__(self): self.per = {}; self.tel = 0; self.klein = 0

    def voeg(self, pts):
        if len(pts) < 3: return
        lat0, lon0 = pts[0]
        mx = 111320 * math.cos(math.radians(lat0))
        xy = [((lo - lon0) * mx, (la - lat0) * 111320) for la, lo in pts]
        if abs(oppervlak(xy)) < KLEIN_GEBOUW: self.klein += 1; return
        # de richting van de langste zijde, en daarlangs het kleinste rechthoekje eromheen
        best, hoek = -1, 0.0
        for (x1, y1), (x2, y2) in zip(xy, xy[1:] + xy[:1]):
            d = math.hypot(x2 - x1, y2 - y1)
            if d > best: best, hoek = d, math.atan2(y2 - y1, x2 - x1)
        c, s_ = math.cos(-hoek), math.sin(-hoek)
        rx = [x * c - y * s_ for x, y in xy]; ry = [x * s_ + y * c for x, y in xy]
        b, l = max(rx) - min(rx), max(ry) - min(ry)
        mxr, myr = (max(rx) + min(rx)) / 2, (max(ry) + min(ry)) / 2
        c2, s2 = math.cos(hoek), math.sin(hoek)
        cx, cy = mxr * c2 - myr * s2, mxr * s2 + myr * c2
        lat, lon = lat0 + cy / 111320, lon0 + cx / mx
        gt = gebouwtegel_van(lat, lon)
        buf = self.per.setdefault(gt, [bytearray(), round((ZUID0 + gt[0] * GLAT) * 1e5), round((WEST0 + gt[1] * GLON) * 1e5)])
        a, o = round(lat * 1e5), round(lon * 1e5)
        varint(buf[0], zigzag(a - buf[1])); varint(buf[0], zigzag(o - buf[2])); buf[1], buf[2] = a, o
        varint(buf[0], min(1000, round(b * 2))); varint(buf[0], min(1000, round(l * 2)))
        buf[0].append(round(math.degrees(hoek)) % 180)
        self.tel += 1


# Bestandsvorm van een gebouwtegel (.bin.gz): 'GMB1', zuid, west (int32, x 1e5: de hoek), dan gebouw na gebouw: het midden
# als verschil met het vorige gebouw (het eerste: met de hoek), zigzag-varint in 1e-5 graad (lat, dan lon); breedte en
# lengte in halve meters (varint); draaiing in graden 0-179 (u8, tegen de klok in vanaf oost).
def gebouwen_bytes(gt, buf):
    uit = bytearray(b'GMB1')
    uit += struct.pack('<ii', round((ZUID0 + gt[0] * GLAT) * 1e5), round((WEST0 + gt[1] * GLON) * 1e5))
    uit += buf
    return gzip.compress(bytes(uit), compresslevel=9, mtime=0)


# Bestandsvorm van een wegtegel (.bin.gz): 'GMW1', zuid, west (int32, x 1e5: de hoek van de wegtegel), dan lijntje na
# lijntje: soort (u8), aantal punten (varint), en per punt het verschil met het vorige punt (het eerste: met de hoek) in
# eenheden van 1e-5 graad (~1 m), als zigzag-varint (lat, dan lon).
def wegen_bytes(wt, lijnen):
    uit = bytearray(b'GMW1')
    uit += struct.pack('<ii', round((ZUID0 + wt[0] * WLAT) * 1e5), round((WEST0 + wt[1] * WLON) * 1e5))
    uit += lijnen
    return gzip.compress(bytes(uit), compresslevel=9, mtime=0)

WATER, STAD, GROEN, LAND = 1, 2, 3, 4
NAMEN = {0: 'onbekend', WATER: 'water', STAD: 'stad', GROEN: 'bos/park', LAND: 'platteland'}


GEEN_WATER = ('ditch', 'drain', 'stream', 'wastewater', 'fishpass')   # sloten: anders is heel Nederland water
GROOT_WATER = ('river', 'canal', 'lake', 'reservoir', 'lagoon', 'oxbow')


def soort(tags):
    g = tags.get
    if (g('natural') == 'water' and g('water') not in GEEN_WATER) or g('waterway') == 'riverbank' \
            or g('landuse') in ('reservoir', 'basin') or g('natural') == 'beach' \
            or (g('natural') == 'wetland' and g('wetland') == 'tidalflat'):     # het wad
        return WATER
    if g('landuse') in ('residential', 'commercial', 'retail', 'industrial'):
        return STAD
    if g('landuse') in ('forest', 'recreation_ground') or g('natural') in ('wood', 'heath', 'scrub', 'wetland') or g('leisure') == 'park':
        return GROEN
    if g('landuse') in ('farmland', 'meadow', 'farmyard', 'orchard', 'vineyard', 'greenhouse_horticulture', 'allotments', 'grass') \
            or g('natural') == 'grassland':
        return LAND
    return 0


LIJN_BREED = {'river': 3, 'canal': 2}     # in stukjes van 20 m

# ---- veilige plekken (3 dec 2026) ----
VEILIG_STRAAL = 30                        # meter vrij rondom gevaar
STUK_M = 20                               # een stukje is ~20 m
RAND = 3                                  # rand om een gevaarlijk vlak, in stukjes: 1,5 stukje naar buiten = 30 m
DRUKKE_WEGEN = ('motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link')
WEG_BREED = 4                             # de weg zelf (~20 m) plus 30 m aan elke kant: 4 stukjes (~80 m)
SPOOR = ('rail', 'light_rail', 'narrow_gauge', 'subway')
GEVAAR_GEBIED = ('industrial', 'military', 'quarry', 'construction', 'railway', 'landfill')


def is_gevaar_lijn(tags):
    """Een drukke weg of spoor (niet in een tunnel)."""
    if tags.get('tunnel') not in (None, 'no'): return False
    return tags.get('highway') in DRUKKE_WEGEN or tags.get('railway') in SPOOR


def is_gevaar_vlak(tags):
    """Industrie, kazerne, groeve, bouwplaats, spoorterrein, stortplaats, vliegveld, centrale of hoogspanningsstation."""
    g = tags.get
    return g('landuse') in GEVAAR_GEBIED or g('military') is not None or g('aeroway') == 'aerodrome' \
        or g('power') in ('plant', 'substation')
KLEIN_WATER = 4                           # kleiner dan 4 stukjes (~1600 m2) en geen meer of rivier: telt niet
WATER_NODIG = 4                           # bij het water: minstens 4 van de 25 stukjes (16%)


def oppervlak(pts):
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1])) / 2
WINKEL = {'supermarket': 'supermarkt', 'chemist': 'drogist', 'mall': 'winkelcentrum'}
# 2 dec 2026 (Marcel): ook tankstations, restaurants en snackbars: daar staat de gewone of de snackautomaat
PLEK = {'fuel': 'tankstation', 'restaurant': 'restaurant', 'fast_food': 'restaurant'}
def plek(tags): return WINKEL.get(tags.get('shop')) or PLEK.get(tags.get('amenity'))
def is_kerkhof(tags): return tags.get('landuse') == 'cemetery' or tags.get('amenity') == 'grave_yard'
# 6 dec 2026 (Marcel): gebedshuizen en spirituele plekken (kerk, kapel, moskee, synagoge, tempel, klooster, veldkapel):
# daar kom je Yogi vaker tegen (geomon.js, kiesOntmoeting)
GEBEDSGEBOUW = {'church', 'chapel', 'cathedral', 'mosque', 'synagogue', 'temple', 'shrine', 'monastery'}
def is_gebedshuis(tags):
    return (tags.get('amenity') in ('place_of_worship', 'monastery') or tags.get('historic') in ('wayside_shrine', 'wayside_chapel')
            or tags.get('building') in GEBEDSGEBOUW)


def maak(pbfs, uitmap, vak=BENELUX):
    if isinstance(pbfs, str): pbfs = [pbfs]
    # het vak precies op de tegelranden leggen
    ti0, tj0 = tegel_van(vak[0], vak[1]); ti1, tj1 = tegel_van(vak[2], vak[3])
    zuid, west = ZUID0 + ti0 * TLAT, WEST0 + tj0 * TLON
    noord, oost = ZUID0 + (ti1 + 1) * TLAT, WEST0 + (tj1 + 1) * TLON
    rijen, kolommen = (ti1 - ti0 + 1) * TEGEL, (tj1 - tj0 + 1) * TEGEL
    H, W = rijen * FIJN, kolommen * FIJN
    print('raster %d x %d vakjes (%d x %d stukjes)' % (rijen, kolommen, H, W), flush=True)
    lagen = {k: Image.new('1', (W, H), 0) for k in (WATER, STAD, GROEN, LAND)}
    pen = {k: ImageDraw.Draw(v) for k, v in lagen.items()}
    gevaar = Image.new('1', (W, H), 0); gpen = ImageDraw.Draw(gevaar)     # 3 dec 2026: waar geen wilde automaat mag staan

    def gevaar_vlak(pts):
        gpen.polygon(pts, fill=1)
        gpen.line(pts + pts[:1], fill=1, width=RAND, joint='curve')       # de straal eromheen
    xy = lambda lon, lat: ((lon - west) / DLON * FIJN, (noord - lat) / DLAT * FIJN)
    winkels = {'supermarkt': [], 'drogist': [], 'tankstation': [], 'restaurant': [], 'winkelcentrum': [], 'kerkhof': [], 'gebedshuis': []}
    tel = {'vlakken': 0, 'lijnen': 0, 'gevaar': 0}
    wegen = Wegen()
    gebouwen = Gebouwen()

    def binnen(lat, lon): return zuid <= lat <= noord and west <= lon <= oost

    for pbf in pbfs:                                     # Nederland, België, Luxemburg na elkaar
        print('lezen:', pbf, flush=True)
        fp = osmium.FileProcessor(pbf).with_locations()\
            .with_areas(osmium.filter.KeyFilter('landuse', 'natural', 'leisure', 'waterway', 'amenity', 'military', 'aeroway', 'power', 'building'))\
            .with_filter(osmium.filter.KeyFilter('landuse', 'natural', 'leisure', 'waterway', 'shop', 'amenity', 'highway', 'railway', 'military', 'aeroway', 'power', 'building', 'historic'))
        for o in fp:
            if o.is_area():
                b = o.tags.get('building')
                if b and b != 'no':                               # een gebouw: een rechthoekje
                    for buiten in o.outer_rings():
                        ll = [(n.lat, n.lon) for n in buiten if n.location.valid()]
                        if len(ll) > 1 and ll[0] == ll[-1]: ll = ll[:-1]
                        if ll and binnen(*ll[0]): gebouwen.voeg(ll)
                        break
                    # (geen 'continue': een gebouw kan ook een kazerne, centrale of hoogspanningsstation zijn = gevaar)
                if is_park(o.tags):                               # een park: als vlak op de radar
                    for buiten in o.outer_rings():
                        ll = [(n.lat, n.lon) for n in buiten if n.location.valid()]
                        if len(ll) >= 4 and any(binnen(a, c) for a, c in ll): wegen.vlak(PARK, ll)
                if is_kerkhof(o.tags):                            # het midden van het kerkhof
                    for buiten in o.outer_rings():
                        ll = [(n.lat, n.lon) for n in buiten if n.location.valid()]
                        if ll:
                            lat = sum(a for a, _ in ll) / len(ll); lon = sum(b for _, b in ll) / len(ll)
                            # hoe groot: de straal van een rondje met dezelfde oppervlakte (meter), zodat je ook aan de rand
                            # van een groot kerkhof "erbij" bent
                            mx = 111320 * math.cos(math.radians(lat))
                            opp = abs(oppervlak([((b - lon) * mx, (a - lat) * 111320) for a, b in ll]))
                            straal = round(math.sqrt(opp / math.pi))
                            if binnen(lat, lon): winkels['kerkhof'].append([round(lat * 1e5), round(lon * 1e5), straal])
                        break
                if is_gevaar_vlak(o.tags):
                    for buiten in o.outer_rings():
                        pts = [xy(n.lon, n.lat) for n in buiten if n.location.valid()]
                        if len(pts) >= 3: gevaar_vlak(pts)
                    tel['gevaar'] += 1
                k = soort(o.tags)
                if not k: continue
                klein_water = k == WATER and o.tags.get('water') not in GROOT_WATER and o.tags.get('natural') != 'beach'
                for buiten in o.outer_rings():
                    pts = [xy(n.lon, n.lat) for n in buiten if n.location.valid()]
                    if len(pts) < 3: continue
                    if klein_water and abs(oppervlak(pts)) < KLEIN_WATER: continue   # een vijvertje telt niet
                    pen[k].polygon(pts, fill=1)
                    if k == WATER and not klein_water and o.tags.get('natural') != 'beach':
                        gevaar_vlak(pts)                                            # groot water: ook met de straal eromheen
                    for gat in o.inner_rings(buiten):
                        p2 = [xy(n.lon, n.lat) for n in gat if n.location.valid()]
                        if len(p2) >= 3: pen[k].polygon(p2, fill=0)
                tel['vlakken'] += 1
            elif o.is_way():
                ww = o.tags.get('waterway')
                if ww in LIJN_BREED:
                    pts = [xy(n.lon, n.lat) for n in o.nodes if n.location.valid()]
                    if len(pts) >= 2:
                        pen[WATER].line(pts, fill=1, width=LIJN_BREED[ww]); tel['lijnen'] += 1
                        gpen.line(pts, fill=1, width=LIJN_BREED[ww] + RAND - 1, joint='curve')
                if is_gevaar_lijn(o.tags):
                    pts = [xy(n.lon, n.lat) for n in o.nodes if n.location.valid()]
                    if len(pts) >= 2: gpen.line(pts, fill=1, width=WEG_BREED, joint='curve'); tel['gevaar'] += 1
                ws = weg_soort(o.tags)
                if ws:                                            # 4 dec 2026: wegen en paden voor de radar
                    ll = [(n.lat, n.lon) for n in o.nodes if n.location.valid()]
                    if len(ll) >= 2 and any(binnen(a, b) for a, b in ll): wegen.voeg(ws, ll)
                w = plek(o.tags) or ('gebedshuis' if is_gebedshuis(o.tags) else None)
                if w and len(o.nodes) > 1:
                    ll = [(n.lat, n.lon) for n in o.nodes if n.location.valid()]
                    if ll:
                        lat = sum(a for a, _ in ll) / len(ll); lon = sum(b for _, b in ll) / len(ll)
                        if binnen(lat, lon): winkels[w].append([round(lat * 1e5), round(lon * 1e5)])
            elif o.is_node():
                if is_kerkhof(o.tags) and binnen(o.location.lat, o.location.lon):
                    winkels['kerkhof'].append([round(o.location.lat * 1e5), round(o.location.lon * 1e5), 0])
                w = plek(o.tags) or ('gebedshuis' if is_gebedshuis(o.tags) else None)
                if w and binnen(o.location.lat, o.location.lon):
                    winkels[w].append([round(o.location.lat * 1e5), round(o.location.lon * 1e5)])
    print('getekend: %(vlakken)d vlakken, %(lijnen)d rivieren/kanalen, %(gevaar)d wegen/spoor/gevaarlijke plekken' % tel,
          '| %d wegen, paden en parken | %d gebouwen (%d schuurtjes niet)' % (wegen.tel, gebouwen.tel, gebouwen.klein), flush=True)

    # per vakje: hoeveel van de 25 stukjes
    def tel_per_vakje(img):
        a = np.asarray(img, dtype=np.uint8)
        return a.reshape(rijen, FIJN, kolommen, FIJN).sum(axis=(1, 3), dtype=np.uint8)   # hoogstens 25
    n = {k: tel_per_vakje(v) for k, v in lagen.items()}
    onveilig = tel_per_vakje(gevaar) > 0                   # ook maar één stukje gevaar in het vakje
    del lagen, pen, gevaar, gpen
    vol = FIJN * FIJN
    kaart = np.zeros((rijen, kolommen), np.uint8)
    rest = np.stack([n[STAD], n[GROEN], n[LAND]])            # 3 x rijen x kolommen
    beste = np.argmax(rest, axis=0)
    codes = np.array([STAD, GROEN, LAND], np.uint8)
    kaart = np.where(rest.max(axis=0) > 0, codes[beste], 0).astype(np.uint8)
    for k in (LAND, STAD, GROEN):                            # wie minstens 40% heeft, wint (een park in de stad = park)
        kaart[n[k] >= 0.4 * vol] = k
    kaart[n[WATER] >= WATER_NODIG] = WATER
    return kaart, (zuid, west, noord, oost, rijen, kolommen), winkels, onveilig, wegen.per, {k: v[0] for k, v in gebouwen.per.items()}


# De onveilige vakjes van één tegel als [begin, lengte, begin, lengte, ...] (rij na rij van noord naar zuid, net als de
# .bin.gz): kort, want onveilige vakjes liggen meestal naast elkaar.
def stukken(masker):
    plat = np.concatenate([[False], masker.reshape(-1), [False]]).astype(np.int8)
    d = np.diff(plat)
    begin, eind = np.flatnonzero(d == 1), np.flatnonzero(d == -1)
    uit = []
    for b, e in zip(begin.tolist(), eind.tolist()): uit += [b, e - b]
    return uit


# Bestandsvorm van een tegel (.bin.gz): 'GMG1', rijen, kolommen (u16), zuid, west, noord (int32, x 1e6), dlat, dlon
# (int32, x 1e9), dan rij na rij (van noord naar zuid) stukken van [code (u8), lengte (varint)]. Hetzelfde als vroeger de
# hele kaart, dus geomongebied.js leest een tegel zonder iets nieuws.
def tegel_bytes(stuk, zuid, west):
    rijen, kolommen = stuk.shape
    uit = bytearray(b'GMG1')
    uit += struct.pack('<HHiiiii', rijen, kolommen, round(zuid * 1e6), round(west * 1e6), round((zuid + rijen * DLAT) * 1e6), round(DLAT * 1e9), round(DLON * 1e9))
    plat = stuk.reshape(-1)
    grens = np.flatnonzero(np.diff(plat)) + 1
    starts = np.concatenate([[0], grens]); lengtes = np.diff(np.concatenate([starts, [plat.size]]))
    for s_, l in zip(starts.tolist(), lengtes.tolist()):
        uit.append(int(plat[s_]))
        while True:
            b = l & 0x7f; l >>= 7
            if l: uit.append(b | 0x80)
            else: uit.append(b); break
    return gzip.compress(bytes(uit), compresslevel=9, mtime=0)   # mtime 0: zelfde kaart = zelfde bestand = zelfde code


def schrijf(kaart, meta, winkels, uitmap, onveilig=None, wegen=None, gebouwen=None):
    """Schrijft uitmap/kaart/<rij>_<kolom>.bin.gz (gebieden) en .json (plekken) per tegel, en kaart/index.json met per tegel
    een korte code van de inhoud. Verandert een tegel niet, dan blijft zijn code gelijk en haalt niemand hem opnieuw."""
    zuid, west, noord, oost, rijen, kolommen = meta
    ti0, tj0 = tegel_van(zuid + TLAT / 2, west + TLON / 2)
    map_ = os.path.join(uitmap, 'kaart')
    os.makedirs(map_, exist_ok=True)
    for f in os.listdir(map_):                                           # oude tegels weg (een tegel kan leeg worden)
        if os.path.isfile(os.path.join(map_, f)): os.remove(os.path.join(map_, f))
    wmap = os.path.join(map_, 'wegen')
    gmap = os.path.join(map_, 'gebouwen')
    for m in (wmap, gmap):
        if os.path.isdir(m):
            for f in os.listdir(m): os.remove(os.path.join(m, f))
    # gebouwtegels, en per gewone tegel één code voor al zijn gebouwtegels samen (de vierde in index.json)
    gcode = {}
    if gebouwen:
        os.makedirs(gmap, exist_ok=True)
        n = TEGEL // GEBOUWTEGEL
        for gt in sorted(gebouwen):
            b = gebouwen_bytes(gt, gebouwen[gt])
            ti, tj = gt[0] // n, gt[1] // n
            open(os.path.join(gmap, '%d_%d_%d_%d.bin.gz' % (ti, tj, gt[0] % n, gt[1] % n)), 'wb').write(b)
            gcode.setdefault('%d_%d' % (ti, tj), hashlib.sha1()).update(b)
    # 4 dec 2026: de wegtegels, en per gewone tegel één code voor al zijn wegtegels samen (die komt in index.json)
    wcode = {}
    if wegen:
        os.makedirs(wmap, exist_ok=True)
        for wt in sorted(wegen):
            b = wegen_bytes(wt, wegen[wt])
            ti, tj = wt[0] // (TEGEL // WEGTEGEL), wt[1] // (TEGEL // WEGTEGEL)
            a, c = wt[0] % (TEGEL // WEGTEGEL), wt[1] % (TEGEL // WEGTEGEL)
            open(os.path.join(wmap, '%d_%d_%d_%d.bin.gz' % (ti, tj, a, c)), 'wb').write(b)
            wcode.setdefault('%d_%d' % (ti, tj), hashlib.sha1()).update(b)
    per = {}
    for soort_, lijst in winkels.items():
        for p in sorted({tuple(p) for p in lijst}):
            per.setdefault('%d_%d' % tegel_van(p[0] / 1e5, p[1] / 1e5), {}).setdefault(soort_, []).append(list(p))
    index = {}
    for r in range(rijen // TEGEL):
        for k in range(kolommen // TEGEL):
            ti, tj = ti0 + (rijen // TEGEL - 1 - r), tj0 + k                 # rij 0 is het noorden
            naam = '%d_%d' % (ti, tj)
            stuk = kaart[r * TEGEL:(r + 1) * TEGEL, k * TEGEL:(k + 1) * TEGEL]
            plekken = per.get(naam)
            if not stuk.any() and not plekken and naam not in wcode and naam not in gcode: continue
            if onveilig is not None and stuk.any():          # 3 dec 2026: altijd erbij (ook leeg), dan weet de app het zeker
                plekken = {**(plekken or {}), 'onveilig': stukken(onveilig[r * TEGEL:(r + 1) * TEGEL, k * TEGEL:(k + 1) * TEGEL] & (stuk > 0))}                       # zee of buitenland: geen tegel
            codes = ['', '']
            if naam in wcode or naam in gcode:                             # 4 dec 2026: de code van de wegen en van de gebouwen
                codes += [wcode[naam].hexdigest()[:8] if naam in wcode else '', gcode[naam].hexdigest()[:8] if naam in gcode else '']
            if stuk.any():
                b = tegel_bytes(np.ascontiguousarray(stuk), ZUID0 + ti * TLAT, WEST0 + tj * TLON)
                open(os.path.join(map_, naam + '.bin.gz'), 'wb').write(b)
                codes[0] = hashlib.sha1(b).hexdigest()[:8]
            if plekken:
                j = json.dumps({'schaal': 1e5, **plekken}, separators=(',', ':'), sort_keys=True).encode()
                open(os.path.join(map_, naam + '.json'), 'wb').write(j)
                codes[1] = hashlib.sha1(j).hexdigest()[:8]
            index[naam] = codes
    with open(os.path.join(map_, 'index.json'), 'w') as f:
        json.dump({'bron': '© OpenStreetMap-bijdragers (ODbL)', 'zuid': ZUID0, 'west': WEST0, 'dlat': DLAT, 'dlon': DLON,
                   'tegel': TEGEL, 'wegtegel': WEGTEGEL, 'gebouwtegel': GEBOUWTEGEL, 'tegels': index}, f, separators=(',', ':'), sort_keys=True)
    tel = {NAMEN[c]: int((kaart == c).sum()) for c in NAMEN}
    groot = sum(os.path.getsize(os.path.join(map_, f)) for f in os.listdir(map_) if os.path.isfile(os.path.join(map_, f)))
    if os.path.isdir(wmap):
        wgroot = sum(os.path.getsize(os.path.join(wmap, f)) for f in os.listdir(wmap))
        print('%d wegtegels, samen %.0f kB' % (len(os.listdir(wmap)), wgroot / 1024))
    if os.path.isdir(gmap):
        ggroot = sum(os.path.getsize(os.path.join(gmap, f)) for f in os.listdir(gmap))
        print('%d gebouwtegels, samen %.0f kB' % (len(os.listdir(gmap)), ggroot / 1024))
    if onveilig is not None: tel['onveilig'] = int((onveilig & (kaart > 0)).sum())
    print('vakjes:', tel, '|', ', '.join('%s: %d' % (k, len(set(map(tuple, v)))) for k, v in winkels.items()))
    print('%d tegels, samen %.0f kB' % (len(index), groot / 1024))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('bestanden', nargs='+', help='een of meer .osm.pbf/.osm, en als laatste de uitmap')
    ap.add_argument('--vak', help='zuid,west,noord,oost (om te testen)')
    a = ap.parse_args()
    vak = tuple(float(x) for x in a.vak.split(',')) if a.vak else BENELUX
    pbfs, uitmap = a.bestanden[:-1], a.bestanden[-1]
    kaart, meta, winkels, onveilig, wegen, gebouwen = maak(pbfs, uitmap, vak)
    schrijf(kaart, meta, winkels, uitmap, onveilig, wegen, gebouwen)
