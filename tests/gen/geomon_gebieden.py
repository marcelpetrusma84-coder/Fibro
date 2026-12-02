# geomon_gebieden.py (1 dec 2026, Marcel) - maakt de gebiedskaart van Geomon uit OpenStreetMap.
#
# In gewone woorden: Nederland wordt verdeeld in vakjes van ongeveer 100 bij 100 meter. Elk vakje krijgt één code:
#   0 = onbekend (zee, buitenland, niets ingetekend), 1 = water, 2 = stad, 3 = bos of park, 4 = platteland.
# De app zoekt zelf op in welk vakje je staat (geomongebied.js), dus je locatie gaat nergens naartoe.
# Daarnaast een lijst met supermarkten, drogisterijen, tankstations, restaurants en winkelcentra (voor de automaten) en kerkhoven (1 dec 2026: daar zweven de geesten
# van overleden geomon).
#
# Hoe: elk vakje wordt eerst in 5 x 5 stukjes van 20 meter getekend. Water telt al bij 4 van de 25 stukjes (dan ben je
# "bij het water"; een strand telt ook); verder wint bos/park, stad of platteland als het minstens 40% is (een park in de
# stad is park), anders wat het meeste is. Sloten en vijvertjes tellen niet mee (anders is heel Nederland water),
# rivieren, kanalen en meren wel.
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
KLEIN_WATER = 4                           # kleiner dan 4 stukjes (~1600 m2) en geen meer of rivier: telt niet
WATER_NODIG = 4                           # bij het water: minstens 4 van de 25 stukjes (16%)


def oppervlak(pts):
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1])) / 2
WINKEL = {'supermarket': 'supermarkt', 'chemist': 'drogist', 'mall': 'winkelcentrum'}
# 2 dec 2026 (Marcel): ook tankstations, restaurants en snackbars: daar staat de gewone of de snackautomaat
PLEK = {'fuel': 'tankstation', 'restaurant': 'restaurant', 'fast_food': 'restaurant'}
def plek(tags): return WINKEL.get(tags.get('shop')) or PLEK.get(tags.get('amenity'))
def is_kerkhof(tags): return tags.get('landuse') == 'cemetery' or tags.get('amenity') == 'grave_yard'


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
    xy = lambda lon, lat: ((lon - west) / DLON * FIJN, (noord - lat) / DLAT * FIJN)
    winkels = {'supermarkt': [], 'drogist': [], 'tankstation': [], 'restaurant': [], 'winkelcentrum': [], 'kerkhof': []}
    tel = {'vlakken': 0, 'lijnen': 0}

    def binnen(lat, lon): return zuid <= lat <= noord and west <= lon <= oost

    for pbf in pbfs:                                     # Nederland, België, Luxemburg na elkaar
        print('lezen:', pbf, flush=True)
        fp = osmium.FileProcessor(pbf).with_locations().with_areas(osmium.filter.KeyFilter('landuse', 'natural', 'leisure', 'waterway', 'amenity'))\
            .with_filter(osmium.filter.KeyFilter('landuse', 'natural', 'leisure', 'waterway', 'shop', 'amenity'))
        for o in fp:
            if o.is_area():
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
                k = soort(o.tags)
                if not k: continue
                klein_water = k == WATER and o.tags.get('water') not in GROOT_WATER and o.tags.get('natural') != 'beach'
                for buiten in o.outer_rings():
                    pts = [xy(n.lon, n.lat) for n in buiten if n.location.valid()]
                    if len(pts) < 3: continue
                    if klein_water and abs(oppervlak(pts)) < KLEIN_WATER: continue   # een vijvertje telt niet
                    pen[k].polygon(pts, fill=1)
                    for gat in o.inner_rings(buiten):
                        p2 = [xy(n.lon, n.lat) for n in gat if n.location.valid()]
                        if len(p2) >= 3: pen[k].polygon(p2, fill=0)
                tel['vlakken'] += 1
            elif o.is_way():
                ww = o.tags.get('waterway')
                if ww in LIJN_BREED:
                    pts = [xy(n.lon, n.lat) for n in o.nodes if n.location.valid()]
                    if len(pts) >= 2: pen[WATER].line(pts, fill=1, width=LIJN_BREED[ww]); tel['lijnen'] += 1
                w = plek(o.tags)
                if w and len(o.nodes) > 1:
                    ll = [(n.lat, n.lon) for n in o.nodes if n.location.valid()]
                    if ll:
                        lat = sum(a for a, _ in ll) / len(ll); lon = sum(b for _, b in ll) / len(ll)
                        if binnen(lat, lon): winkels[w].append([round(lat * 1e5), round(lon * 1e5)])
            elif o.is_node():
                if is_kerkhof(o.tags) and binnen(o.location.lat, o.location.lon):
                    winkels['kerkhof'].append([round(o.location.lat * 1e5), round(o.location.lon * 1e5), 0])
                w = plek(o.tags)
                if w and binnen(o.location.lat, o.location.lon):
                    winkels[w].append([round(o.location.lat * 1e5), round(o.location.lon * 1e5)])
    print('getekend: %(vlakken)d vlakken, %(lijnen)d rivieren/kanalen' % tel, flush=True)

    # per vakje: hoeveel van de 25 stukjes
    def tel_per_vakje(img):
        a = np.asarray(img, dtype=np.uint8)
        return a.reshape(rijen, FIJN, kolommen, FIJN).sum(axis=(1, 3), dtype=np.uint8)   # hoogstens 25
    n = {k: tel_per_vakje(v) for k, v in lagen.items()}
    del lagen, pen
    vol = FIJN * FIJN
    kaart = np.zeros((rijen, kolommen), np.uint8)
    rest = np.stack([n[STAD], n[GROEN], n[LAND]])            # 3 x rijen x kolommen
    beste = np.argmax(rest, axis=0)
    codes = np.array([STAD, GROEN, LAND], np.uint8)
    kaart = np.where(rest.max(axis=0) > 0, codes[beste], 0).astype(np.uint8)
    for k in (LAND, STAD, GROEN):                            # wie minstens 40% heeft, wint (een park in de stad = park)
        kaart[n[k] >= 0.4 * vol] = k
    kaart[n[WATER] >= WATER_NODIG] = WATER
    return kaart, (zuid, west, noord, oost, rijen, kolommen), winkels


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


def schrijf(kaart, meta, winkels, uitmap):
    """Schrijft uitmap/kaart/<rij>_<kolom>.bin.gz (gebieden) en .json (plekken) per tegel, en kaart/index.json met per tegel
    een korte code van de inhoud. Verandert een tegel niet, dan blijft zijn code gelijk en haalt niemand hem opnieuw."""
    zuid, west, noord, oost, rijen, kolommen = meta
    ti0, tj0 = tegel_van(zuid + TLAT / 2, west + TLON / 2)
    map_ = os.path.join(uitmap, 'kaart')
    os.makedirs(map_, exist_ok=True)
    for f in os.listdir(map_): os.remove(os.path.join(map_, f))          # oude tegels weg (een tegel kan leeg worden)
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
            if not stuk.any() and not plekken: continue                       # zee of buitenland: geen tegel
            codes = ['', '']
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
                   'tegel': TEGEL, 'tegels': index}, f, separators=(',', ':'), sort_keys=True)
    tel = {NAMEN[c]: int((kaart == c).sum()) for c in NAMEN}
    groot = sum(os.path.getsize(os.path.join(map_, f)) for f in os.listdir(map_))
    print('vakjes:', tel, '|', ', '.join('%s: %d' % (k, len(set(map(tuple, v)))) for k, v in winkels.items()))
    print('%d tegels, samen %.0f kB' % (len(index), groot / 1024))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('bestanden', nargs='+', help='een of meer .osm.pbf/.osm, en als laatste de uitmap')
    ap.add_argument('--vak', help='zuid,west,noord,oost (om te testen)')
    a = ap.parse_args()
    vak = tuple(float(x) for x in a.vak.split(',')) if a.vak else BENELUX
    pbfs, uitmap = a.bestanden[:-1], a.bestanden[-1]
    kaart, meta, winkels = maak(pbfs, uitmap, vak)
    schrijf(kaart, meta, winkels, uitmap)
