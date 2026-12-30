"""rustige_muziek.py (30 dec 2026, Marcel: "laten we alles maken") - rustige muziek voor vier kleine spellen.

  torenbouw   kraan     gezellig bouwmuziekje met marimba en fluitje (104 tellen per minuut)
  parity      denken    heel rustig: losse klokjes en zachte akkoorden (72)
  patience    kaarten   zachte piano en bas, als in een stil cafe (84)
  videopoker  lounge    loungejazz met rhodes, wandelende bas en veegborstels (108)
Eigen melodieen, helemaal met code gemaakt; de instrumenten komen uit stekstad_muziek.py en edelmijn_muziek.py.
Opnieuw maken: python3 tests/gen/rustige_muziek.py [torenbouw parity patience videopoker]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spellen_muziek import *


def torenbouw():
    naar('torenbouw'); T_, M_ = 60 / 104, 16; B = 4 * T_; L = Lus(M_ * B, 41); r = L.rng
    AK = {'F': ('F2', 'F3', 'A3', 'C4'), 'Bb': ('Bb1', 'F3', 'Bb3', 'D4'), 'C': ('C2', 'G3', 'C4', 'E4'), 'Dm': ('D2', 'F3', 'A3', 'D4'), 'Gm': ('G2', 'G3', 'Bb3', 'D4')}
    gang = ['F', 'Dm', 'Bb', 'C', 'F', 'Gm', 'C', 'F']
    W1 = 'C5:1 F5:1 A5:1.5 G5:.5 F5:1 D5:1 F5:2 D5:1 F5:.5 G5:.5 Bb5:1 A5:1 G5:3 r:1 A5:1 F5:1 C5:1.5 D5:.5 Bb4:1 D5:1 G5:2 E5:1 G5:.5 E5:.5 D5:1 C5:1 F5:3 r:1'
    for m in range(M_):
        c = AK[gang[m % 8]]; t0 = m * B
        for b in range(4): L.leg(t0 + b * T_, bas(hz(c[0]) * (2 if hz(c[0]) < 70 else 1) * (1.5 if b == 2 else 1), .4), .13 * (1 if b % 2 == 0 else .6), 0, .05)
        for k, s in enumerate((1, 2, 3, 2, 1, 3, 2, 3)): L.leg(t0 + k * T_ / 2, marimba(hz(c[s]), .4), .075, -.4 + .2 * s, .25)
        for b in (1, 3): L.leg(t0 + b * T_, steen(900, r), .05, .4, .2); L.leg(t0 + (b + .5) * T_, ratel(.05, r, 6000, 12000, 60), .05, -.4, .1)
    zing(L, 0, W1, T_, lambda t, f, d: L.leg(t, fluit(f, d * .9, r, .06, 5, .006, .02, .04), .11, .1, .4))
    zing(L, 8 * B, W1, T_, lambda t, f, d: (L.leg(t, bel(f, .9), .09, .2, .5), L.leg(t, marimba(f, .6), .09, -.1, .3)))
    bewaar('kraan', L.klaar(1.2), 80, rms=.1, rond=ROND)


def parity():
    naar('parity'); T_, M_ = 60 / 72, 16; B = 4 * T_; L = Lus(M_ * B, 42); r = L.rng
    AK = [('A2', 'E3', 'A3', 'C#4'), ('F#2', 'E3', 'A3', 'C#4'), ('D2', 'D3', 'F#3', 'A3'), ('E2', 'E3', 'G#3', 'B3')]; toonladder = [hz(n) for n in ('A4', 'B4', 'C#5', 'E5', 'F#5', 'A5', 'B5')]
    i = 3
    for m in range(M_):
        c = AK[m % 4]; t0 = m * B
        for n, v in ((c[1], .12), (c[2], .11), (c[3], .08)): L.leg(t0, koor(hz(n), B * 1.15, r), v, r.uniform(-.4, .4), .9)
        L.leg(t0, bas(hz(c[0]) * (2 if hz(c[0]) < 80 else 1), 2.4), .09, 0, .1)
        for k in range(8):
            if r.random() < (.75 if k % 4 == 0 else .3): i = int(np.clip(i + r.integers(-2, 3), 0, 6)); L.leg(t0 + k * T_ / 2, bel(toonladder[i], 2.2), .09, r.uniform(-.6, .6), 1.3)
    bewaar('denken', L.klaar(3), 72, rms=.085, rond=ROND)


def patience():
    naar('patience'); T_, M_ = 60 / 84, 16; B = 4 * T_; L = Lus(M_ * B, 43); r = L.rng
    AK = {'Cmaj': ('C2', 'E3', 'G3', 'B3', 'D4'), 'Am': ('A1', 'C3', 'E3', 'G3', 'B3'), 'Dm': ('D2', 'F3', 'A3', 'C4', 'E4'), 'G': ('G1', 'F3', 'A3', 'B3', 'E4'), 'F': ('F2', 'E3', 'A3', 'C4', 'G4'), 'Em': ('E2', 'D3', 'G3', 'B3', 'F#4')}
    gang = ['Cmaj', 'Am', 'Dm', 'G', 'Em', 'Am', 'F', 'G']
    W1 = 'E5:1.5 D5:.5 B4:2 C5:1 E5:1 A4:2 F5:1.5 E5:.5 C5:1 A4:1 B4:3 r:1 G5:1.5 F#5:.5 D5:2 E5:1 C5:1 B4:2 A4:1 C5:1 E5:1 G5:1 D5:3 r:1'
    for m in range(M_):
        c = AK[gang[m % 8]]; t0 = m * B
        for b, q in ((0, 1), (2, 1.5)): L.leg(t0 + b * T_, bas(hz(c[0]) * 2 * q, 1), .12, 0, .08)
        for b, v in ((1, .8), (2.5, .5)):
            for j, n in enumerate(c[1:]): L.leg(t0 + b * T_ + j * .012, piano(hz(n), 1.1), .055 * v, -.3 + .15 * j, .4)
        for b in (1, 3): L.leg(t0 + b * T_, ratel(.22, r, 2500, 8000, 9, .05), .03, .3, .25)
    zing(L, 0, W1, T_, lambda t, f, d: L.leg(t + r.normal(0, .006), piano(f, max(.8, d * .9)), .13, .1, .5))
    zing(L, 8 * B, W1, T_, lambda t, f, d: (L.leg(t, rhodes(f, max(.8, d * .9)), .13, .15, .5), L.leg(t, piano(f / 2, .8), .04, -.2, .4)))
    bewaar('kaarten', L.klaar(1.8), 72, rms=.09, rond=ROND)


def videopoker():
    naar('videopoker'); T_, M_ = 60 / 108, 16; B = 4 * T_; L = Lus(M_ * B, 44); r = L.rng; sw = lambda k: (k // 2 + (.64 if k % 2 else 0)) * T_   # swing
    AK = {'Dm': ('D2 F2 A2 C3', ('F3', 'A3', 'C4', 'E4')), 'G': ('G2 B2 D3 F2', ('F3', 'B3', 'E4')), 'C': ('C2 E2 G2 B2', ('E3', 'G3', 'B3', 'D4')), 'A': ('A2 C#3 E2 G2', ('G3', 'C#4', 'F4')), 'F': ('F2 A2 C3 E2', ('A3', 'C4', 'E4')), 'E': ('E2 G#2 B2 D3', ('G#3', 'D4', 'G4'))}
    gang = ['Dm', 'G', 'C', 'A', 'F', 'E', 'Dm', 'G']
    W1 = [(0, 'A4', 1), (3, 'C5', 1), (4, 'E5', 2), (7, 'D5', 3), (11, 'B4', 1), (12, 'D5', 2), (15, 'E5', 5), (21, 'G5', 1), (22, 'E5', 2), (24, 'C#5', 2), (27, 'E5', 3), (32, 'A5', 2), (35, 'G5', 1), (36, 'E5', 2), (39, 'G#5', 3), (43, 'E5', 1), (45, 'D5', 1), (47, 'F5', 3), (51, 'E5', 1), (52, 'C5', 2), (55, 'A4', 1), (56, 'B4', 4)]
    for m in range(M_):
        loop, ak = AK[gang[m % 8]]; t0 = m * B
        for b, n in enumerate(loop.split()): L.leg(t0 + b * T_, bas(hz(n) * (2 if hz(n) < 75 else 1), .42), .16, 0, .06)
        for k, v in ((1, .8), (4, .6)) if m % 2 else ((0, .8), (3, .7)):
            for j, n in enumerate(ak): L.leg(t0 + sw(k), rhodes(hz(n), .5), .06 * v, -.3 + .2 * j, .3)
        for b in range(4): L.leg(t0 + b * T_, ratel(.1, r, 6500, 13000, 30), .07, .35, .1)
        for k in (3, 7): L.leg(t0 + sw(k), ratel(.05, r, 6500, 13000, 60), .06, .35, .1)
        for b in (1, 3): L.leg(t0 + b * T_, ratel(.16, r, 2000, 7000, 14, .03), .06, -.2, .2)
    for h, stem in ((0, lambda t, f, d: L.leg(t, rhodes(f, max(.35, d)), .15, .1, .4)), (8, lambda t, f, d: (L.leg(t, bel(f, .8), .06, .2, .4), L.leg(t, piano(f, max(.35, d)), .12, 0, .4)))):
        for k, n, d in W1: stem(h * B + sw(k), hz(n), d * T_ / 2)
    bewaar('lounge', L.klaar(1.2), 80, rms=.1, rond=ROND)


if __name__ == '__main__':
    for n in sys.argv[1:] or ('torenbouw', 'parity', 'patience', 'videopoker'): globals()[n]()
