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
#   python3 tests/gen/geomon_gebieden.py netherlands-latest.osm.pbf assets/geomon
# Om te testen met een klein stukje: --vak zuid,west,noord,oost (graden). Gegevens: © OpenStreetMap-bijdragers (ODbL).
import sys, os, gzip, json, struct, math, argparse
import numpy as np
from PIL import Image, ImageDraw
import osmium

NL = (50.70, 3.30, 53.60, 7.25)          # zuid, west, noord, oost
DLAT = 0.0009                            # ~100 m
DLON = 0.00146                           # ~100 m op 52 graden noord
FIJN = 5                                 # 5 x 5 stukjes van ~20 m per vakje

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


def maak(pbf, uitmap, vak=NL):
    zuid, west, noord, oost = vak
    rijen = int(math.ceil((noord - zuid) / DLAT)); kolommen = int(math.ceil((oost - west) / DLON))
    H, W = rijen * FIJN, kolommen * FIJN
    print('raster %d x %d vakjes (%d x %d stukjes)' % (rijen, kolommen, H, W), flush=True)
    lagen = {k: Image.new('1', (W, H), 0) for k in (WATER, STAD, GROEN, LAND)}
    pen = {k: ImageDraw.Draw(v) for k, v in lagen.items()}
    xy = lambda lon, lat: ((lon - west) / DLON * FIJN, (noord - lat) / DLAT * FIJN)
    winkels = {'supermarkt': [], 'drogist': [], 'tankstation': [], 'restaurant': [], 'winkelcentrum': [], 'kerkhof': []}
    tel = {'vlakken': 0, 'lijnen': 0}

    def binnen(lat, lon): return zuid <= lat <= noord and west <= lon <= oost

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
        return a.reshape(rijen, FIJN, kolommen, FIJN).sum(axis=(1, 3))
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


# Bestandsvorm (.bin, daarna gzip): 'GMG1', rijen, kolommen (u16), zuid, west, noord (int32, x 1e6), dlat, dlon (int32, x 1e9),
# dan rij na rij (van noord naar zuid) stukken van [code (u8), lengte (varint)].
def schrijf(kaart, meta, winkels, uitmap):
    zuid, west, noord, oost, rijen, kolommen = meta
    uit = bytearray(b'GMG1')
    uit += struct.pack('<HHiiiii', rijen, kolommen, round(zuid * 1e6), round(west * 1e6), round(noord * 1e6), round(DLAT * 1e9), round(DLON * 1e9))
    plat = kaart.reshape(-1)
    grens = np.flatnonzero(np.diff(plat)) + 1
    starts = np.concatenate([[0], grens]); lengtes = np.diff(np.concatenate([starts, [plat.size]]))
    for s, l in zip(starts.tolist(), lengtes.tolist()):
        uit.append(int(plat[s]))
        while True:
            b = l & 0x7f; l >>= 7
            if l: uit.append(b | 0x80)
            else: uit.append(b); break
    os.makedirs(uitmap, exist_ok=True)
    with gzip.open(os.path.join(uitmap, 'nl-gebieden.bin.gz'), 'wb', compresslevel=9) as f: f.write(bytes(uit))
    for k in winkels: winkels[k] = sorted({tuple(p) for p in winkels[k]})
    with open(os.path.join(uitmap, 'nl-winkels.json'), 'w') as f:
        json.dump({'bron': '© OpenStreetMap-bijdragers (ODbL)', 'schaal': 1e5, **{k: [list(p) for p in v] for k, v in winkels.items()}}, f, separators=(',', ':'))
    tel = {NAMEN[c]: int((kaart == c).sum()) for c in NAMEN}
    print('vakjes:', tel, '|', ', '.join('%s: %d' % (k, len(v)) for k, v in winkels.items()))
    print('nl-gebieden.bin.gz: %.1f kB (%d stukken)' % (os.path.getsize(os.path.join(uitmap, 'nl-gebieden.bin.gz')) / 1024, len(starts)))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('pbf'); ap.add_argument('uitmap')
    ap.add_argument('--vak', help='zuid,west,noord,oost (om te testen)')
    a = ap.parse_args()
    vak = tuple(float(x) for x in a.vak.split(',')) if a.vak else NL
    kaart, meta, winkels = maak(a.pbf, a.uitmap, vak)
    schrijf(kaart, meta, winkels, a.uitmap)
