# weer_verwachting.py (12 dec 2026, Marcel: "ik wil ook een overzicht van de rest van de week van de weer widget";
# gekozen: alleen het KNMI, dus vandaag, morgen en overmorgen) - maakt de weerverwachting voor de weer-widget.
#
# In gewone woorden: het KNMI rekent elk uur het weermodel HARMONIE-AROME door, 60 uur vooruit, voor heel Nederland in
# vakjes van ongeveer 2,5 km (dataset harmonie_arome_cy43_p1, licentie CC BY 4.0). Dat zijn per keer 61 GRIB-bestanden,
# samen bijna 1 GB: veel te groot voor een telefoon of de Stekky-server. Dit script maakt er één klein lijstje van:
# om de 0,1 graad (ongeveer 7 x 11 km) een punt, met per dag (Nederlandse tijd) de laagste en hoogste temperatuur,
# hoeveel regen en sneeuw, de hardste wind en windstoot, hoe bewolkt het overdag is, hoeveel uur mist, en een woord
# voor het soort weer (zoals de widget ze kent: Zonnig, Half bewolkt, Bewolkt, Mist, Motregen, Buien, Regen, Sneeuw,
# Hard waaien, Storm).
#
# Draait in de GitHub Action .github/workflows/weer-verwachting.yml (vier keer per dag). Het lijstje komt op de branch
# weer-data (verwachting.json); de server (edge function weer-ophalen) haalt het daar op en geeft elk weerstation zijn
# verwachting mee. Zo gaat je locatie nergens heen: de telefoon kiest zelf het station.
#
#   python3 tests/gen/weer_verwachting.py <map met de GRIB-bestanden> <uit.json>
#   python3 tests/gen/weer_verwachting.py --zelftest        (rekent een verzonnen dag na, zonder GRIB)
#
# 12 dec 2026 (Marcel: "als er geen regen is een andere grafiek die interessant is voor de dag"): per punt ook de
# temperatuur en de regen per uur voor de eerste UREN uur van de modelrun ('uren': { start, t, r }; t in hele graden,
# r in tienden van mm), voor de grafiek "Temperatuur komende 24 uur" in de weer-widget.
#
# De codes van het KNMI (GRIB 1, tabel 253, zie knmidata.nl/open-data/harmonie):
#   11 op 2 m = temperatuur (K); 61 = neerslag sinds het begin (kg/m2 = mm); 184 = sneeuw sinds het begin (mm water);
#   201 = hagel/korrelsneeuw sinds het begin; 33/34 op 10 m = wind (m/s, u en v); 162/163 op 10 m = windstoot in het
#   afgelopen uur (u en v); 71 = bewolking (0..1); 20 = zicht (m).
import glob
import json
import math
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

NL = ZoneInfo('Europe/Amsterdam')
# de punten: Nederland (met de Waddeneilanden en Zeeland), om de 0,1 graad
LAT0, LAT1, LON0, LON1, STAP = 50.7, 53.6, 3.3, 7.3, 0.1
MIN_UREN = 6                         # een dag met minder uren uit het model laten we weg
MIDDAG = 15                          # een latere dag moet tot minstens 15:00 doorlopen (anders klopt de hoogste temperatuur niet)
MAX_DAGEN = 3
UREN = 36                            # zo veel uren per punt (de run is hoogstens ~9 uur oud, dus altijd 24 uur vooruit)
SOORTEN = ['Zonnig', 'Half bewolkt', 'Bewolkt', 'Mist', 'Motregen', 'Buien', 'Regen', 'Sneeuw', 'Hard waaien', 'Storm']


def soort_weer(d):
    """het woord voor een dag (index in SOORTEN), de belangrijkste eerst: storm, sneeuw, regen, mist, wolken"""
    if d['stoot'] >= 24.5 or d['wind'] >= 17.2:          # windstoten van 9-10 Bft, of gemiddeld 8 Bft
        return SOORTEN.index('Storm')
    if d['sneeuw'] >= 1:
        return SOORTEN.index('Sneeuw')
    if d['regen'] >= 4:
        return SOORTEN.index('Regen')
    if d['regen'] >= 1:
        return SOORTEN.index('Buien')
    if d['regen'] >= 0.3:
        return SOORTEN.index('Motregen')
    if d['wind'] >= 13.9:                                 # gemiddeld 7 Bft
        return SOORTEN.index('Hard waaien')
    if d['mist'] >= 4:
        return SOORTEN.index('Mist')
    if d['wolken'] >= 0.75:
        return SOORTEN.index('Bewolkt')
    if d['wolken'] >= 0.35:
        return SOORTEN.index('Half bewolkt')
    return SOORTEN.index('Zonnig')


def dagen_van(uren):
    """uren = [{ tijd (UTC), t (C), regen (mm in dat uur), sneeuw, wind, stoot (m/s), wolken (0..1), zicht (m) }]
    -> [{ datum, uren, min, max, regen, sneeuw, wind, stoot, wolken, mist, soort }] per Nederlandse dag"""
    per = {}
    for u in uren:
        lok = u['tijd'].astimezone(NL)
        per.setdefault(lok.date().isoformat(), []).append((lok.hour, u))
    uit = []
    for datum in sorted(per):
        lijst = per[datum]
        if len(lijst) < MIN_UREN or (uit and max(h for h, u in lijst) < MIDDAG):
            continue
        overdag = [u for h, u in lijst if 8 <= h <= 18] or [u for h, u in lijst]
        d = {
            'datum': datum, 'uren': len(lijst),
            'min': min(u['t'] for h, u in lijst), 'max': max(u['t'] for h, u in lijst),
            'regen': sum(u['regen'] for h, u in lijst), 'sneeuw': sum(u['sneeuw'] for h, u in lijst),
            'wind': max(u['wind'] for h, u in lijst), 'stoot': max(u['stoot'] for h, u in lijst),
            'wolken': sum(u['wolken'] for u in overdag) / len(overdag),
            'mist': sum(1 for h, u in lijst if u['zicht'] < 1000),
        }
        d['soort'] = soort_weer(d)
        uit.append(d)
    return uit[:MAX_DAGEN]


def kort(d):
    """een dag als een kort rijtje getallen (zo blijft het bestand klein)"""
    return [round(d['min'], 1), round(d['max'], 1), round(d['regen'], 1), round(d['sneeuw'], 1),
            round(d['wind'], 1), round(d['stoot'], 1), round(d['wolken'] * 100), d['mist'], d['soort']]


def uren_kort(uren):
    """de eerste UREN uren als twee rijtjes: temperatuur (hele graden) en regen (tienden van mm)"""
    eerst = [u for u in uren if not math.isnan(u['t'])][:UREN]
    return [round(u['t']) for u in eerst], [round((u['regen'] + u['sneeuw']) * 10) for u in eerst]


def punten():
    n_lat = round((LAT1 - LAT0) / STAP) + 1
    n_lon = round((LON1 - LON0) / STAP) + 1
    return n_lat, n_lon, [(round(LAT0 + i * STAP, 3), round(LON0 + j * STAP, 3)) for i in range(n_lat) for j in range(n_lon)]


def lees_grib(map_):
    """alle uren uit de GRIB-bestanden van één modelrun -> (run, [per punt de lijst uren])"""
    import eccodes as ec
    bestanden = sorted(glob.glob(os.path.join(map_, '*_GB')))
    if not bestanden:
        raise SystemExit('Geen GRIB-bestanden in ' + map_)
    n_lat, n_lon, pt = punten()
    idx = None
    vorig = {61: None, 184: None, 201: None}
    run = None
    per_punt = [[] for _ in pt]
    for b in bestanden:
        m = re.search(r'_(\d{12})_(\d{3})00_GB$', b)
        if not m:
            continue
        run = datetime.strptime(m.group(1), '%Y%m%d%H%M').replace(tzinfo=timezone.utc)
        stap = int(m.group(2))
        velden = {}
        with open(b, 'rb') as f:
            while True:
                g = ec.codes_grib_new_from_file(f)
                if g is None:
                    break
                try:
                    p = ec.codes_get(g, 'indicatorOfParameter')
                    lvl = ec.codes_get(g, 'level')
                    soort = ec.codes_get(g, 'typeOfLevel')
                    tri = ec.codes_get(g, 'timeRangeIndicator')
                    sleutel = None
                    if soort == 'heightAboveGround':
                        if p == 11 and lvl == 2: sleutel = 't'
                        elif p == 33 and lvl == 10: sleutel = 'u'
                        elif p == 34 and lvl == 10: sleutel = 'v'
                        elif p == 162 and lvl == 10: sleutel = 'su'
                        elif p == 163 and lvl == 10: sleutel = 'sv'
                        elif p == 71 and lvl == 0: sleutel = 'wolken'
                        elif p == 20 and lvl == 0: sleutel = 'zicht'
                        elif p in (61, 184, 201) and lvl == 0 and tri == 4: sleutel = p
                    if sleutel is None or sleutel in velden:
                        continue
                    if idx is None:
                        la0 = ec.codes_get(g, 'latitudeOfFirstGridPointInDegrees')
                        lo0 = ec.codes_get(g, 'longitudeOfFirstGridPointInDegrees')
                        la1 = ec.codes_get(g, 'latitudeOfLastGridPointInDegrees')
                        lo1 = ec.codes_get(g, 'longitudeOfLastGridPointInDegrees')
                        ni, nj = ec.codes_get(g, 'Ni'), ec.codes_get(g, 'Nj')
                        dla, dlo = (la1 - la0) / (nj - 1), (lo1 - lo0) / (ni - 1)
                        idx = [min(nj - 1, max(0, round((la - la0) / dla))) * ni + min(ni - 1, max(0, round((lo - lo0) / dlo))) for la, lo in pt]
                    w = ec.codes_get_values(g)
                    velden[sleutel] = [float(w[k]) for k in idx]
                finally:
                    ec.codes_release(g)
        if stap == 0:                                     # het begin: alleen de opgetelde neerslag op nul zetten
            for k in vorig:
                vorig[k] = velden.get(k, [0.0] * len(pt))
            continue
        tijd = run + timedelta(hours=stap)
        nul = [0.0] * len(pt)
        uur = {}
        for k in vorig:                                   # neerslag in dit uur = verschil met het vorige uur
            nu = velden.get(k)
            uur[k] = [max(0.0, a - b) for a, b in zip(nu, vorig[k] or nul)] if nu else nul
            if nu:
                vorig[k] = nu
        wolk = velden.get('wolken', nul)
        schaal = 0.01 if max(wolk) > 1.5 else 1.0         # voor het geval het in procenten is
        for i in range(len(pt)):
            per_punt[i].append({
                'tijd': tijd,
                't': velden['t'][i] - 273.15 if 't' in velden else float('nan'),
                'regen': uur[61][i], 'sneeuw': uur[184][i] + uur[201][i],
                'wind': math.hypot(velden.get('u', nul)[i], velden.get('v', nul)[i]),
                'stoot': math.hypot(velden.get('su', nul)[i], velden.get('sv', nul)[i]),
                'wolken': min(1.0, max(0.0, wolk[i] * schaal)),
                'zicht': velden.get('zicht', [99999.0] * len(pt))[i],
            })
    return run, per_punt


def maak(map_, uit):
    run, per_punt = lees_grib(map_)
    n_lat, n_lon, pt = punten()
    dagen = None
    rijen, temps, regens = [], [], []
    for uren in per_punt:
        t, r = uren_kort(uren)
        temps.append(t); regens.append(r)
        uren = [u for u in uren if not math.isnan(u['t'])]
        d = dagen_van(uren)
        if dagen is None:
            dagen = [x['datum'] for x in d]
        rijen.append([kort(x) for x in d if x['datum'] in dagen])
    data = {
        'bron': 'KNMI HARMONIE-AROME (CC BY 4.0)', 'run': run.strftime('%Y-%m-%dT%H:%MZ'),
        'gemaakt': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ'),
        'lat0': LAT0, 'lon0': LON0, 'stap': STAP, 'nlat': n_lat, 'nlon': n_lon,
        'velden': ['min', 'max', 'regen', 'sneeuw', 'wind', 'stoot', 'wolken', 'mist', 'soort'],
        'soorten': SOORTEN, 'dagen': dagen or [], 'p': rijen,
        'uren': {'start': (run + timedelta(hours=1)).strftime('%Y-%m-%dT%H:%MZ'), 'stap': 60, 't': temps, 'r': regens},
    }
    with open(uit, 'w') as f:
        json.dump(data, f, separators=(',', ':'))
    print('Verwachting van run', data['run'], 'voor', data['dagen'], '-', len(rijen), 'punten,', os.path.getsize(uit), 'bytes')


def zelftest():
    start = datetime(2026, 12, 11, 22, tzinfo=timezone.utc)
    uren = []
    for h in range(1, 61):
        tijd = start + timedelta(hours=h)
        lok = tijd.astimezone(NL)
        dag = (lok.date() - datetime(2026, 12, 12).date()).days
        uren.append({'tijd': tijd, 't': 2 + 4 * math.sin((lok.hour - 8) / 24 * 2 * math.pi) + dag,
                     'regen': 0.6 if dag == 1 and 10 <= lok.hour < 18 else 0.0,
                     'sneeuw': 0.5 if dag == 2 and lok.hour < 4 else 0.0, 'wind': 4 + dag * 3, 'stoot': 8 + dag * 4,
                     'wolken': 0.2 if dag == 0 else 0.9, 'zicht': 400 if dag == 0 and lok.hour < 9 else 20000})
    d = dagen_van(uren)
    assert [x['datum'] for x in d] == ['2026-12-12', '2026-12-13'], d       # 14 dec loopt maar tot 11:00: weg
    d = dagen_van(uren + [dict(u, tijd=u['tijd'] + timedelta(hours=6)) for u in uren[-6:]])
    assert [x['datum'] for x in d] == ['2026-12-12', '2026-12-13', '2026-12-14'], d   # tot 17:00: wel
    assert d[0]['uren'] == 24 and d[1]['uren'] == 24 and d[2]['uren'] == 18, [x['uren'] for x in d]
    assert SOORTEN[d[0]['soort']] == 'Mist', d[0]           # 9 uur mist, verder zonnig
    assert SOORTEN[d[1]['soort']] == 'Regen', d[1]          # 8 uur x 0,6 mm = 4,8 mm
    assert abs(d[1]['regen'] - 4.8) < 1e-6
    assert SOORTEN[d[2]['soort']] == 'Sneeuw', d[2]         # 4 uur x 0,5 mm water
    assert dagen_van(uren[:3]) == [], 'te weinig uren'
    assert d[0]['min'] < d[0]['max']
    assert SOORTEN[soort_weer({'stoot': 26, 'wind': 10, 'sneeuw': 0, 'regen': 0, 'mist': 0, 'wolken': 0})] == 'Storm'
    assert SOORTEN[soort_weer({'stoot': 10, 'wind': 5, 'sneeuw': 0, 'regen': 0.5, 'mist': 0, 'wolken': 0.9})] == 'Motregen'
    assert SOORTEN[soort_weer({'stoot': 10, 'wind': 5, 'sneeuw': 0, 'regen': 0, 'mist': 0, 'wolken': 0.5})] == 'Half bewolkt'
    assert kort(d[1])[2] == 4.8 and kort(d[1])[-1] == SOORTEN.index('Regen')
    t, r = uren_kort(uren)
    assert len(t) == UREN and len(r) == UREN and all(isinstance(x, int) for x in t + r), (t, r)
    assert r[uren.index(next(u for u in uren if u['regen'] > 0))] == 6, 'regen in tienden van mm'
    n_lat, n_lon, pt = punten()
    assert (n_lat, n_lon) == (30, 41) and pt[0] == (50.7, 3.3) and pt[-1] == (53.6, 7.3)
    print('weer_verwachting.py: zelftest goed')


if __name__ == '__main__':
    if sys.argv[1:] == ['--zelftest']:
        zelftest()
    elif len(sys.argv) == 3:
        maak(sys.argv[1], sys.argv[2])
    else:
        print(__doc__ or 'gebruik: weer_verwachting.py <map> <uit.json> | --zelftest')
        sys.exit(1)
