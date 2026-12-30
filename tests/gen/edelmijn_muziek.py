"""edelmijn_muziek.py (30 dec 2026, Marcel: "ik wil de muziek doen in Edelmijn") - de muziek van Edelmijn.

  boven   level 1-30: vrolijk de mijn in, met marimba, contrabas, fluit en een tikkend houweel (C groot)
  diep    level 31-60: spannend en stil, met getokkelde snaren, zoemende stemmen en vallende druppels (a klein)
  hart    level 61-90: groot en stoer, met trommels, hoorns en snelle marimba (a klein naar C groot)
  goud    de goudkoorts: trommels, rinkelende munten en een tamboerijn, die eroverheen spelen (4 maten)
Alles in dezelfde maat (100 tellen per minuut), en de wijsjes gebruiken de vijf tonen van de popgeluiden in het spel
(C D E G A, zie ladder in edelmijn-ui.js): zo klinkt een match nooit vals bij de muziek.
Eigen melodieen, helemaal met code gemaakt. De instrumenten komen uit stekstad_muziek.py.
Opnieuw maken: python3 tests/gen/edelmijn_muziek.py [boven diep hart goud]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stekstad_klank as K
from stekstad_muziek import *

K.UIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'edelmijn')
TEL, MATEN = 0.6, 24
MAAT = 4 * TEL
AK = {'C': ('C2', 'E3', 'G3', 'C4', 'E4'), 'Am': ('A1', 'E3', 'A3', 'C4', 'E4'), 'F': ('F2', 'F3', 'A3', 'C4', 'F4'), 'G': ('G1', 'D3', 'G3', 'B3', 'D4'),
      'Em': ('E2', 'E3', 'G3', 'B3', 'E4'), 'Dm': ('D2', 'D3', 'A3', 'D4', 'F4')}


def marimba(f, d=0.7, hard=0.5):
    t = tijd(d); y = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + 0.28 * hard * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 26) + 0.1 * hard * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 60)
    return randen(y, 0.002)


def bas(f, d):
    t = tijd(d); return randen((np.sin(2 * np.pi * f * t) + .45 * np.sin(4 * np.pi * f * t) + .2 * np.sin(6 * np.pi * f * t) + .08 * np.sin(8 * np.pi * f * t)) * np.exp(-t * 2.4), .006, .05)


def houweel(r, f=1900):   # ijzer op steen
    t = tijd(.5); y = sum(k * np.sin(2 * np.pi * f * v * t) * np.exp(-t * u) for k, v, u in ((1, 1, 16), (.6, 1.51, 22), (.45, 2.63, 34)))
    return randen(.5 * y + filt(r.standard_normal(len(t)), [1500, 6000], 'band') * np.exp(-t * 90), .001)


def druppel(r):
    f = r.uniform(900, 1600); t = tijd(.18); return randen(np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * (1 - np.exp(-t * 40)))) / SR) * np.exp(-t * 28), .002)


def munt(r):
    f = r.uniform(2600, 3600); t = tijd(.45); return randen(np.sin(2 * np.pi * f * t) * np.exp(-t * 11) + .6 * np.sin(2 * np.pi * f * 1.47 * t) * np.exp(-t * 15), .001)


def hoorn(f, d):
    t = tijd(d + .1); h = 1 - np.exp(-t * 16); y = sum(np.sin(2 * np.pi * f * i * t + .15 * np.sin(2 * np.pi * 5 * t)) / i ** 1.25 * (h ** (i * .7)) for i in range(1, 9))
    return y * np.clip(t / .04, 0, 1) * np.clip((d + .1 - t) / .12, 0, 1)


def wijs(L, t, s, speel):
    for n, d in lees(s):
        if n: speel(t, hz(n), d * TEL)
        t += d * TEL


def boven():
    L = Lus(MATEN * MAAT, 21); r = L.rng; gang = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G']
    A = 'E5:1 G5:.5 A5:1.5 G5:1 E5:1 D5:.5 C5:1.5 r:1 A4:1 C5:.5 D5:1.5 C5:1 D5:3 r:1 E5:1 G5:.5 A5:1.5 C6:1 A5:1 G5:.5 E5:1.5 r:1 C5:1 D5:.5 E5:1.5 C5:1 D5:1 C5:1 A4:1 G4:1'
    B = 'C6:1.5 A5:.5 G5:1 E5:1 G5:1.5 E5:.5 D5:1 C5:1 A4:.5 C5:.5 D5:1 E5:1 G5:1 D5:3 r:1 C6:1.5 D6:.5 C6:1 A5:1 G5:1 A5:.5 G5:.5 E5:2 C5:.5 D5:.5 E5:1 G5:1 A5:1 G5:2 D5:1 r:1'
    for m in range(MATEN):
        c = AK[gang[m % 8]]; t0 = m * MAAT; b = hz(c[0]); b *= 2 if b < 50 else 1; vol = m >= 4
        for k, (s, v) in enumerate(((1, 1), (3, .6), (2, .75), (4, .7), (3, .85), (2, .55), (4, .75), (3, .6))): L.leg(t0 + k * TEL / 2 + r.normal(0, .003), marimba(hz(c[s]), .6), .17 * v, -.35 + .1 * s, .3)
        for beat, x, v in ((0, 1, 1), (1.5, 1, .5), (2, 1.5, .8), (3.5, 1.5, .45)): L.leg(t0 + beat * TEL, bas(b * x, .55), .19 * v, 0, .04)
        if vol:
            for k in range(8): L.leg(t0 + k * TEL / 2, ratel(.08, r, 5000, 12000, 55), .13 if k % 2 else .07, .45, .15)
            L.leg(t0, trom(68, .25, r, .15), .22, 0, .08); L.leg(t0 + 2 * TEL, trom(68, .22, r, .15), .16, 0, .08)
            for beat in (1, 3): L.leg(t0 + beat * TEL, houweel(r, 1900 if beat == 1 else 2150), .08, .5 if beat == 1 else -.5, .7)
    fl = lambda t, f, d: L.leg(t + r.normal(0, .006), fluit(f, d * .9, r, .05, 5.2, .005, .02, .03), .13, .2, .5)
    ma = lambda t, f, d: (L.leg(t, marimba(f, 1, .8), .22, .15, .4), L.leg(t, bel(f * 2, .8), .035, .3, .5))
    wijs(L, 0, A, ma); wijs(L, 8 * MAAT, B, fl); wijs(L, 16 * MAAT, A, fl); wijs(L, 16 * MAAT, A, lambda t, f, d: L.leg(t, marimba(f / 2, .8, .6), .13, -.2, .3))
    bewaar('boven', L.klaar(1.4), 96, rms=.12, rond=ROND)


def diep():
    L = Lus(MATEN * MAAT, 22); r = L.rng; gang = ['Am', 'Am', 'F', 'G', 'Am', 'C', 'Dm', 'Em']
    A = 'A4:3 C5:1 D5:2 E5:2 C5:3 A4:1 G4:4 A4:2 C5:1 D5:1 E5:3 G5:1 D5:4 r:4'
    B = 'E5:3 G5:1 A5:2 G5:1 E5:1 C5:2 D5:1 C5:1 D5:4 E5:2 A5:2 G5:3 E5:1 D5:2 C5:1 A4:1 E5:3 r:1'
    for m in range(MATEN):
        c = AK[gang[m % 8]]; t0 = m * MAAT; b = hz(c[0]); b *= 2 if b < 50 else 1
        for k, s in enumerate((1, 2, 3, 4, 3, 2, 3, 2)): L.leg(t0 + k * TEL / 2 + r.normal(0, .005), snaar(hz(c[s]), 1.4, r, .3), .15 * (1 if k in (0, 4) else .65), -.4 + .25 * s, .5)
        L.leg(t0, bas(b, 1.6), .3, 0, .1); L.leg(t0 + 2.5 * TEL, bas(b, .6), .15, 0, .1)
        if m % 2 == 0:
            for n, v in ((c[1], .16), (c[2], .11)): L.leg(t0, koor(hz(n), 2 * MAAT, r), v, .1, .6)
        L.leg(t0, trom(58, .7, r, .1), .3, -.1, .35); L.leg(t0 + 2.75 * TEL, trom(84, .4, r, .12), .13, .3, .35)
        if m >= 8:
            for k in range(8): L.leg(t0 + k * TEL / 2, ratel(.1, r, 3000, 8000, 45, .012), .1 if k % 4 == 2 else .05, -.5, .25)
        for _ in range(r.integers(1, 4)): L.leg(t0 + r.integers(0, 16) * TEL / 4, druppel(r), r.uniform(.03, .07), r.uniform(-.8, .8), 1.4)
        if m % 4 == 3: L.leg(t0 + 3 * TEL, houweel(r, 1250), .035, .6, 1.5)
    fl = lambda t, f, d: L.leg(t + r.normal(0, .01), fluit(f, d * .95, r, .12, 4.7, .008, .03, .06, (1, .2, .1, .03)), .13, .15, .9)
    wijs(L, 8 * MAAT, A, fl); wijs(L, 16 * MAAT, B, fl); wijs(L, 16 * MAAT, B, lambda t, f, d: L.leg(t, bel(f, 1.6), .06, -.3, .9))
    bewaar('diep', L.klaar(2.8, 3800), 96, rms=.115, rond=ROND)


def hart():
    L = Lus(MATEN * MAAT, 23); r = L.rng; gang = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G']
    A = 'A4:1.5 C5:.5 E5:2 D5:1.5 C5:.5 A4:2 G4:1 C5:1 E5:1.5 D5:.5 D5:3 r:1 A4:1.5 C5:.5 E5:1 G5:1 A5:2 G5:1 E5:1 G5:1.5 E5:.5 C5:1 E5:1 D5:3 r:1'
    B = 'E5:1 A5:2 G5:.5 E5:.5 C5:1 D5:1 E5:2 G5:1.5 A5:.5 G5:1 E5:1 D5:2 G4:1 D5:1 E5:1 A5:2 C6:1 A5:1.5 G5:.5 E5:2 G5:1 E5:1 C5:1 D5:1 D5:2 E5:1 G5:1'
    for m in range(MATEN):
        c = AK[gang[m % 8]]; t0 = m * MAAT; b = hz(c[0]); b *= 2 if b < 50 else 1; vol = m >= 4
        for k in range(16): s = (1, 2, 3, 4, 3, 2, 3, 4)[k % 8]; L.leg(t0 + k * TEL / 4, marimba(hz(c[s]), .4), .1 * (1 if k % 4 == 0 else .55), .45 if k % 2 else -.45, .2)
        for k in range(8): L.leg(t0 + k * TEL / 2, bas(b * (2 if k % 4 == 3 else 1), .3), .16 * (1 if k % 2 == 0 else .55), 0, .03)
        for n, v in ((c[1], .035), (c[2], .035), (c[3], .028)): L.leg(t0, tongetje(hz(n), MAAT * 1.03, .006, 1700), v, -.2, .5)
        for beat, f, v in ((0, 60, 1), (1.5, 60, .55), (2, 60, .8)) + (((3, 95, .5), (3.5, 120, .5)) if m % 2 else ()): L.leg(t0 + beat * TEL, trom(f, .45, r, .25), .28 * v * (1 if vol else .6), 0, .2)
        if vol:
            for beat in (1, 3): L.leg(t0 + beat * TEL, ratel(.22, r, 1000, 6500, 20), .24, .05, .35); L.leg(t0 + beat * TEL, houweel(r, 1600), .04, .4, .5)
            for k in range(8): L.leg(t0 + k * TEL / 2, ratel(.06, r, 7000, 14000, 65), .12 if k % 2 else .07, .4, .1)
    ho = lambda t, f, d: (L.leg(t, hoorn(f / 2, d * .92), .14, -.15, .45), L.leg(t, hoorn(f, d * .92), .07, .2, .5))
    wijs(L, 0, A, lambda t, f, d: L.leg(t, hoorn(f / 2, d * .92), .08, 0, .5)); wijs(L, 8 * MAAT, B, ho); wijs(L, 16 * MAAT, A, ho); wijs(L, 16 * MAAT, A, lambda t, f, d: L.leg(t, bel(f * 2, .9), .035, .4, .6))
    bewaar('hart', L.klaar(1.8), 96, rms=.12, rond=ROND)


def goud():
    L = Lus(4 * MAAT, 24); r = L.rng
    for k in range(64):
        t = k * TEL / 4; L.leg(t, ratel(.09, r, 6000, 14000, 40), (.3, .1, .2, .1)[k % 4], .4, .15)
        if k % 16 in (0, 3, 6, 8, 11, 14): L.leg(t, trom(130 if k % 16 in (3, 11) else 92, .28, r, .3), .19, -.2, .15)
        if k % 4 == 2 or r.random() < .22: L.leg(t, munt(r), r.uniform(.07, .14), r.uniform(-.7, .7), .4)
        if k % 8 == 4: L.leg(t, ratel(.16, r, 1200, 6500, 26), .26, 0, .2)
    for i, n in enumerate(('C5', 'E5', 'G5', 'A5', 'C6', 'A5', 'G5', 'E5') * 4): L.leg(i * TEL / 2, bel(hz(n), .5), .06, .3 if i % 2 else -.3, .4)
    bewaar('goud', L.klaar(.8), 96, rms=.1, rond=ROND)


if __name__ == '__main__':
    for n in sys.argv[1:] or ('boven', 'diep', 'hart', 'goud'): globals()[n]()
