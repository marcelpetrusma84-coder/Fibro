# browsertests.py (27 nov 2026, Marcel: "snellere controles") - draait de browsertests uit browsertests.txt, verdeeld
# over een paar groepjes die op GitHub tegelijk draaien (.github/workflows/tests.yml; sinds 11 dec 2026 16 groepjes).
#
# In gewone woorden:
#  - De proeven worden eerlijk verdeeld: de langste eerst, steeds naar het groepje met de minste tijd tot nu toe.
#  - Met --tegelijk 2 draaien in een groepje twee proeven naast elkaar (2 jan 2027, Marcel: "tests sneller"). Proeven die
#    daar niet tegen kunnen staan in ALLEEN hieronder; die draaien daarna, één voor één.
#  - Mislukt een proef, dan draait hij aan het eind nog één keer, alleen. Lukt het dan wel, dan heet hij "wankel": de controle blijft groen,
#    maar hij staat met een waarschuwing in de samenvatting (zo zien we welke proeven gerepareerd moeten worden).
#    Mislukt hij twee keer, dan is het echt mis en wordt de controle rood.
#  - Op GitHub staat bij elke proef een uitklapbaar blok met zijn uitvoer, en onderaan een samenvatting.
#
#   python3 -I tests/tools/browsertests.py --groep 1 --van 16     groepje 1 van 16
#   ... --tegelijk 2                                               twee proeven naast elkaar (standaard 1)
#   python3 -I tests/tools/browsertests.py --lijst --van 16        alleen laten zien hoe het verdeeld wordt
#   python3 -I tests/tools/browsertests.py --alleen proef352      één proef
import os, sys, subprocess, time
from concurrent.futures import ThreadPoolExecutor, as_completed

HIER = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HIER, '..', '..'))
TIMEOUT = 600   # seconden per proef
# Deze proeven draaien nooit naast een andere. Zet erbij waarom.
ALLEEN = {
    'proef232': 'zet even een eigen pagina in de map van de site',
    'proef271': 'zet even een eigen pagina in de map van de site',
    'proef350': 'kopieert de hele map van de site',
    'proef423': 'meet hoe snel de app opent',
    'proef498': 'zwaar 3D-spel (HexGP): naast een andere proef duurde het aftellen soms te lang',
    'proef554': 'zwaar 3D-spel (TimberTopple): naast een andere proef was het startscherm soms te laat klaar',
}


def lees_lijst():
    proeven = []
    with open(os.path.join(HIER, 'browsertests.txt'), encoding='utf8') as f:
        for regel in f:
            regel = regel.strip()
            if not regel or regel.startswith('#'):
                continue
            delen = [d.strip() for d in regel.split('|', 2)]
            if len(delen) != 3 or not delen[0].startswith('proef') or not delen[1].isdigit():
                sys.exit('browsertests.txt: deze regel klopt niet: ' + regel)
            proeven.append({'proef': delen[0], 'duur': int(delen[1]), 'naam': delen[2]})
    return proeven


def verdeel(proeven, van, tegelijk=1):
    # een proef met een buurman kost het groepje maar een deel van zijn tijd; een ALLEEN-proef alles
    kost = lambda p: p['duur'] if p['proef'] in ALLEEN else p['duur'] / tegelijk
    groepen = [{'tijd': 0, 'proeven': []} for _ in range(van)]
    for p in sorted(proeven, key=lambda x: -kost(x)):
        g = min(groepen, key=lambda x: x['tijd'])
        g['tijd'] += kost(p)
        g['proeven'].append(p)
    # binnen een groepje in de volgorde van de lijst (dan lijkt de uitvoer op die van vroeger)
    volgorde = {p['proef']: i for i, p in enumerate(proeven)}
    for g in groepen:
        g['proeven'].sort(key=lambda p: volgorde[p['proef']])
    return groepen


def draai(p):
    pad = os.path.join('tests', 'tools', p['proef'] + '.py')
    # 14 dec 2026: STEKKY_SITE=_site (op GitHub): test de gebouwde site, met vingerafdrukken (tests/tools/bouw-site.mjs)
    site = os.environ.get('STEKKY_SITE') or '.'
    begin = time.time()
    try:
        r = subprocess.run([sys.executable, '-I', pad, site], cwd=REPO, capture_output=True, text=True, timeout=TIMEOUT)
        uit, ok = (r.stdout or '') + (r.stderr or ''), r.returncode == 0
    except subprocess.TimeoutExpired as e:
        uit, ok = ((e.stdout or b'').decode(errors='replace') if isinstance(e.stdout, bytes) else (e.stdout or '')) + '\nTE LANG: na %d seconden gestopt' % TIMEOUT, False
    return ok, uit, time.time() - begin


def toon(p, ok, uit, duur, op_github, kop=''):
    """De uitvoer van één proef in één keer, dus nooit door die van een andere heen."""
    print(('::group::' if op_github else '== ') + kop + titel(p))
    print(uit.rstrip())
    print('%s (%d s)' % ('GOED' if ok else 'MIS', duur))
    if op_github: print('::endgroup::')
    sys.stdout.flush()


def titel(p): return '%s: %s' % (p['proef'], p['naam'])


def draai_alles(mijn, tegelijk, op_github=False):
    goed, wankel, mis, opnieuw = [], [], [], []

    def klaar(p, uitslag):
        ok, uit, duur = uitslag
        toon(p, ok, uit, duur, op_github)
        (goed if ok else opnieuw).append(p)
    samen = [p for p in mijn if p['proef'] not in ALLEEN] if tegelijk > 1 else []
    if samen:
        with ThreadPoolExecutor(tegelijk) as pool:   # de langste eerst, dan zijn ze ongeveer tegelijk klaar
            bezig = {pool.submit(draai, p): p for p in sorted(samen, key=lambda x: -x['duur'])}
            for f in as_completed(bezig): klaar(bezig[f], f.result())
    for p in mijn:
        if p not in samen: klaar(p, draai(p))
    for p in opnieuw:
        ok, uit, duur = draai(p)
        toon(p, ok, uit, duur, op_github, 'NOG EEN KEER (alleen): ')
        (wankel if ok else mis).append(p)
        if op_github:
            if ok: print('::warning title=Wankele browsertest::' + titel(p) + ' lukte pas de tweede keer')
            else: print('::error title=Browsertest mislukt::' + titel(p))
    return [[titel(p) for p in lijst] for lijst in (goed, wankel, mis)]


def main():
    a = sys.argv[1:]
    waarde = lambda naam, std=None: a[a.index(naam) + 1] if naam in a else std
    proeven = lees_lijst()
    van = int(waarde('--van', '1'))
    tegelijk = max(1, int(waarde('--tegelijk', '1')))
    if '--lijst' in a:
        for i, g in enumerate(verdeel(proeven, van, tegelijk), 1):
            print('groepje %d: ongeveer %d s, %d proeven: %s' % (i, g['tijd'], len(g['proeven']), ' '.join(p['proef'] for p in g['proeven'])))
        return 0
    if waarde('--alleen'):
        mijn = [p for p in proeven if p['proef'] == waarde('--alleen')]
    else:
        groep = int(waarde('--groep', '1'))
        mijn = verdeel(proeven, van, tegelijk)[groep - 1]['proeven']
    op_github = os.environ.get('GITHUB_ACTIONS') == 'true'
    goed, wankel, mis = draai_alles(mijn, tegelijk, op_github)
    print('\n%d goed, %d wankel (pas de tweede keer goed), %d mis' % (len(goed), len(wankel), len(mis)))
    for t in wankel: print('  WANKEL ' + t)
    for t in mis: print('  MIS    ' + t)
    samenvatting = os.environ.get('GITHUB_STEP_SUMMARY')
    if samenvatting:
        with open(samenvatting, 'a', encoding='utf8') as f:
            f.write('### Browsertests: %d goed, %d wankel, %d mis\n\n' % (len(goed), len(wankel), len(mis)))
            for t in mis: f.write('- ❌ ' + t + '\n')
            for t in wankel: f.write('- ⚠️ ' + t + ' (pas de tweede keer goed)\n')
            if mis:   # 11 dec 2026: uitleg wat je dan doet (Tijns PR's werden telkens rood)
                f.write('\n**Wat nu?** Klik hierboven op het groepje en open de proef: de regels met FOUT zeggen wat er anders is.\n'
                        '- Is het een fout? Repareer de code.\n'
                        '- Heb je het **bewust** veranderd (een andere volgorde, naam of kleur)? Pas dan de test aan '
                        '(`tests/tools/proefNNN.py`) in dezelfde pull request, en schrijf in de PR waarom.\n'
                        '- Zelf proberen: `python3 -I tests/tools/browsertests.py --alleen proefNNN`\n')
    return 1 if mis else 0


if __name__ == '__main__':
    sys.exit(main())
