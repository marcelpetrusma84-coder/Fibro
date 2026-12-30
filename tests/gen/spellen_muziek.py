"""spellen_muziek.py (30 dec 2026, Marcel: "geef die spellen muziek") - de muziek van vier spellen uit de Store.

  sprongbot  fabriek   vrolijke robotmuziek (125 tellen per minuut), + drums  zolang je speelt (tijdens het bouwen niet)
  elematter  kristal   klokjes en harp rond het Hartkristal (96), + golf  trommels als er wezens lopen, + baas  bij een baas
  tanks      mars      een mars met kopblazers en trommel (120), + vijand  spannende tikken als de ander aan zet is
  duelyst    arena     groot en heldhaftig met koor en hoorns (100), + spanning  als een generaal bijna verslagen is
De lagen (4 maten) spelen in dezelfde maat over het stuk heen (lusmuziek.js). Eigen melodieen, helemaal met code gemaakt; de
instrumenten komen uit stekstad_muziek.py en edelmijn_muziek.py.
Opnieuw maken: python3 tests/gen/spellen_muziek.py [sprongbot elematter tanks duelyst]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edelmijn_muziek import *

ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')


def naar(spel): K.UIT = os.path.join(ASSETS, spel)


def zing(L, t, s, tel, speel):
    ns = lees(s); assert abs(sum(d for _, d in ns) - 32) < 1e-6, (s, sum(d for _, d in ns))   # elk wijsje is 8 maten
    for n, d in ns:
        if n: speel(t, hz(n), d * tel)
        t += d * tel


def blok(f, d, breed=.5, open_=3800):   # een oud spelcomputergeluid, met de scherpe randjes eraf
    t = tijd(d); y = np.where((f * t) % 1 < breed, 1., -1.); y -= y.mean(); return randen(filt(y, open_) * np.exp(-t * 1.6 / max(d, .2)), .004, .03)


def snaredrum(r, d=.16): return ratel(d, r, 1400, 8000, 24) + .5 * np.pad(trom(190, .1, r, .1, .3), (0, max(0, int(d * SR) - int(.1 * SR))))[:int(d * SR)]


def strijk(f, d, hel=2200):   # korte strijkers
    t = tijd(d); y = sum(2 * ((f * (1 + z) * t + z * 77) % 1) - 1 for z in (-.005, 0, .005)); return randen(filt(y, hel) * np.exp(-t * 3 / d), .012, .05)


def sprongbot():
    naar('sprongbot'); T_, M_ = .48, 24; B = 4 * T_; L = Lus(M_ * B, 31); r = L.rng
    AK = {'C': ('C2', 'C4', 'E4', 'G4'), 'G': ('G1', 'B3', 'D4', 'G4'), 'Am': ('A1', 'C4', 'E4', 'A4'), 'F': ('F1', 'C4', 'F4', 'A4')}; gang = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G']
    W1 = 'E5:.5 G5:.5 r:.5 G5:.5 A5:1 G5:1 D5:.5 G5:.5 r:.5 D5:.5 E5:1 D5:1 C5:.5 E5:.5 r:.5 A5:.5 G5:1 E5:1 F5:1 E5:.5 D5:.5 C5:2 E5:.5 G5:.5 r:.5 G5:.5 C6:1 A5:1 G5:.5 B5:.5 r:.5 A5:.5 G5:1 D5:1 A5:1 G5:.5 F5:.5 E5:1 C5:1 D5:1.5 E5:.5 D5:1 r:1'
    W2 = 'C6:1.5 G5:.5 E5:1 G5:1 B5:1.5 G5:.5 D5:1 G5:1 A5:1 C6:1 B5:.5 A5:.5 E5:1 A5:2 F5:1 A5:1 C6:1.5 D6:.5 C6:1 G5:1 B5:1 A5:.5 G5:.5 D5:2 F5:.5 A5:.5 C6:1 A5:1 F5:1 G5:1 A5:.5 B5:.5 G5:1 r:1'
    for m in range(M_):
        c = AK[gang[m % 8]]; t0 = m * B; b = hz(c[0]) * 2
        for k in range(8): L.leg(t0 + k * T_ / 2, bas(b * (2 if k % 2 else 1), .2), .17 * (1 if k % 2 == 0 else .7), 0, .02)
        for k in range(16): L.leg(t0 + k * T_ / 4, blok(hz(c[1 + (0, 1, 2, 1)[k % 4]]), .1, .25, 3000), .035 * (1 if k % 4 == 0 else .7), -.45 if k % 2 else .45, .15)
        L.leg(t0 + 1.5 * T_, steen(1500, r), .06, .5, .4); L.leg(t0 + 3.5 * T_, bel(1250, .25, ((1, 1, 1), (.6, 1.5, 1.6), (.4, 2.7, 2.4))), .05, -.5, .4)   # de fabriek
        if m % 4 == 3: L.leg(t0 + 3 * T_, ratel(.35, r, 2500, 8000, 9, .05), .07, .3, .4)
    lied = lambda t, f, d: (L.leg(t, blok(f, d * .85, .5), .09, .1, .25), L.leg(t, marimba(f, .5, .8), .1, -.1, .25))
    klok = lambda t, f, d: (L.leg(t, bel(f, .8), .12, .25, .4), L.leg(t, marimba(f / 2, .6), .12, -.2, .3))
    zing(L, 0, W1, T_, klok); zing(L, 8 * B, W1, T_, lied); zing(L, 16 * B, W2, T_, lied)
    bewaar('fabriek', L.klaar(.9), 96, rms=.11, rond=ROND)
    L = Lus(4 * B, 32); r = L.rng
    for k in range(64):
        t = k * T_ / 4
        if k % 4 == 0: L.leg(t, trom(82, .2, r, .25, 1.4), .3, 0, .04)
        if k % 8 == 4: L.leg(t, snaredrum(r), .24, .05, .15)
        if k % 4 == 2: L.leg(t, ratel(.09, r, 7000, 14000, 40), .2, .35, .08)
        elif k % 2: L.leg(t, ratel(.04, r, 8000, 14000, 80), .1, -.35, .05)
        if k >= 60: L.leg(t, snaredrum(r, .1), .12 + .03 * (k - 60), 0, .1)
    bewaar('drums', L.klaar(.5), 96, rms=.09, rond=ROND)


def elematter():
    naar('elematter'); T_, M_ = .625, 24; B = 4 * T_; L = Lus(M_ * B, 33); r = L.rng
    AK = {'Em': ('E2', 'E3', 'B3', 'E4', 'G4'), 'C': ('C2', 'G3', 'C4', 'E4', 'G4'), 'G': ('G2', 'G3', 'B3', 'D4', 'G4'), 'D': ('D2', 'F#3', 'A3', 'D4', 'F#4'), 'Am': ('A2', 'E3', 'A3', 'C4', 'E4'), 'Bm': ('B1', 'F#3', 'B3', 'D4', 'F#4')}
    gang = ['Em', 'C', 'G', 'D', 'Em', 'Am', 'C', 'D']
    W1 = 'B4:1.5 E5:.5 G5:2 E5:1.5 D5:.5 C5:2 B4:1 D5:1 G5:1.5 B5:.5 A5:3 r:1 G5:1.5 E5:.5 B5:2 A5:1 G5:.5 E5:.5 C5:2 E5:1 G5:1 E5:1 D5:1 D5:3 r:1'
    W2 = 'E5:.5 G5:.5 B5:2 A5:.5 G5:.5 E5:2 C5:1 E5:1 D5:.5 G5:.5 B5:2 D6:1 A5:2 F#5:1 D5:1 B5:1.5 A5:.5 G5:1 E5:1 A5:1.5 G5:.5 E5:1 C5:1 G5:1 E5:1 C5:1 E5:1 F#5:1 A5:1 D5:1 r:1'
    for m in range(M_):
        c = AK[gang[m % 8]]; t0 = m * B
        for k, s in enumerate((1, 2, 3, 4, 3, 4, 2, 3)): L.leg(t0 + k * T_ / 2 + r.normal(0, .004), snaar(hz(c[s]) * (2 if m % 2 and k > 3 else 1), 1.3, r, .55), .13 * (1 if k in (0, 4) else .7), -.5 + .28 * s, .6)
        L.leg(t0, bas(hz(c[0]), 1.8), .16, 0, .1); L.leg(t0 + 2.5 * T_, bas(hz(c[0]) * 1.5, .7), .08, 0, .1)
        for n, v in ((c[1], .1), (c[2], .08)): L.leg(t0, koor(hz(n), B * 1.1, r), v, .1 if n == c[1] else -.2, .6)
        for _ in range(2): L.leg(t0 + r.integers(0, 16) * T_ / 4, bel(hz(c[int(r.integers(1, 5))]) * 4, 1.4), .02, r.uniform(-.8, .8), 1.4)   # glinsterend kristal
        if m % 2: L.leg(t0 + 2 * T_, ratel(.9, r, 3000, 9000, 3, .4), .025, -.4, .6)   # wind
    klok = lambda t, f, d: (L.leg(t, bel(f, 1.6), .16, .15, .8), L.leg(t, bel(f * 2, .9), .03, -.3, .8))
    fl = lambda t, f, d: L.leg(t, fluit(f, d * .92, r, .08, 5, .006, .02, .04), .12, .15, .7)
    zing(L, 0, W1, T_, klok); zing(L, 8 * B, W2, T_, fl); zing(L, 16 * B, W1, T_, lambda t, f, d: (klok(t, f, d), fl(t, f, d)))
    bewaar('kristal', L.klaar(2.4), 96, rms=.11, rond=ROND)
    for naam, zwaar in (('golf', 0), ('baas', 1)):
        L = Lus(4 * B, 34 + zwaar); r = L.rng
        for k in range(64):
            t = k * T_ / 4; p = k % 16
            if p in (0, 6, 8, 14): L.leg(t, trom(112 if zwaar else 130, .35, r, .45), .3 if zwaar else .2, -.1, .2)
            if p in ((3, 4, 11, 12, 13) if zwaar else (4, 12)): L.leg(t, trom(190, .25, r, .45), .2 if zwaar else .14, .3, .2)
            L.leg(t, ratel(.07, r, 4500, 12000, 50), (.16, .06, .1, .06)[k % 4], -.4, .15)
            if zwaar:
                if p % 8 == 4: L.leg(t, snaredrum(r, .22), .2, 0, .35)
                if k % 2 == 0: L.leg(t, strijk(hz('E3') * (1.5 if p in (6, 14) else 1), .2, 1500), .09, .2, .2)
        bewaar(naam, L.klaar(1.2), 96, rms=.1 if zwaar else .08, rond=ROND)


def tanks():
    naar('tanks'); T_, M_ = .5, 24; B = 4 * T_; L = Lus(M_ * B, 36); r = L.rng
    AK = {'Cm': (('C2', 'G2'), ('Eb4', 'G4', 'C5')), 'Ab': (('Ab1', 'Eb2'), ('Eb4', 'Ab4', 'C5')), 'Bb': (('Bb1', 'F2'), ('D4', 'F4', 'Bb4')), 'Eb': (('Eb2', 'Bb1'), ('Eb4', 'G4', 'Bb4')), 'Gm': (('G2', 'D2'), ('D4', 'G4', 'Bb4')), 'Fm': (('F2', 'C2'), ('F4', 'Ab4', 'C5'))}
    gang = ['Cm', 'Cm', 'Ab', 'Bb', 'Eb', 'Gm', 'Fm', 'Gm']
    W1 = 'C5:1 C5:.5 D5:.5 Eb5:1 G5:1 F5:.5 Eb5:.5 D5:.5 Eb5:.5 C5:2 Ab5:1 G5:.5 F5:.5 Eb5:1 C5:1 D5:1 F5:1 Bb4:2 G5:1 G5:.5 F5:.5 Eb5:1 Bb4:1 D5:1 Eb5:.5 D5:.5 Bb4:2 C5:1 F5:1 Ab5:1 G5:.5 F5:.5 G5:1 D5:1 G4:1 r:1'
    W2 = 'G5:1.5 Ab5:.5 G5:1 Eb5:1 C6:2 G5:2 Ab5:1.5 G5:.5 F5:1 Eb5:1 F5:1 G5:1 D5:2 Bb5:1.5 Ab5:.5 G5:1 Eb5:1 D5:1 G5:1 Bb5:2 Ab5:1 F5:1 C5:1 F5:1 Eb5:.5 D5:.5 C5:.5 D5:.5 G5:1 r:1'
    for m in range(M_):
        bs, hand = AK[gang[m % 8]]; t0 = m * B
        for b in range(4):
            f = hz(bs[b % 2]); L.leg(t0 + b * T_, toeter(f * (2 if f < 62 else 1), T_ * .7), .16, -.2, .2)
            for n in hand: L.leg(t0 + (b + .5) * T_, blok(hz(n) / 2, .1, .5, 1800), .03, .3, .2)
        for p, v in ((0, 1), (4, .8), (6, .45), (7, .45), (8, 1), (10, .45), (12, .8), (14, .5), (15, .5)): L.leg(t0 + p * T_ / 4, snaredrum(r, .12), .17 * v, .1, .15)
        for b in (0, 2): L.leg(t0 + b * T_, trom(78, .25, r, .2), .2, 0, .08)
        if m % 8 == 7:
            for k in range(8): L.leg(t0 + 3 * T_ + k * T_ / 8, snaredrum(r, .06), .06 + .012 * k, 0, .1)
    ho = lambda t, f, d: (L.leg(t, hoorn(f, d * .8), .1, .1, .3), L.leg(t, hoorn(f / 2, d * .8), .08, -.15, .3))
    pic = lambda t, f, d: L.leg(t, fluit(f * 2, d * .8, r, .03, 6, .004, .01, .015), .06, .4, .4)
    zing(L, 0, W1, T_, pic); zing(L, 0, W1, T_, lambda t, f, d: L.leg(t, blok(f, d * .7, .25, 3000), .05, 0, .2)); zing(L, 8 * B, W1, T_, ho); zing(L, 16 * B, W2, T_, lambda t, f, d: (ho(t, f, d), pic(t, f / 2, d)))
    bewaar('mars', L.klaar(1.0), 96, rms=.11, rond=ROND)
    L = Lus(4 * B, 37); r = L.rng
    for k in range(64):
        t = k * T_ / 4; p = k % 16
        L.leg(t, strijk(hz('C4') * (1, 1, 1.189, 1)[(k // 4) % 4], .11, 2000), .14 * (1 if k % 4 == 0 else .55), -.2, .15)
        L.leg(t, ratel(.05, r, 6000, 12000, 70), .12 if k % 4 == 2 else .06, .4, .08)
        if p in (0, 3, 6, 10): L.leg(t, trom(120, .3, r, .4), .2, 0, .25)
        if p == 14: L.leg(t, trom(180, .25, r, .4), .16, .3, .25)
    bewaar('vijand', L.klaar(1.0), 96, rms=.085, rond=ROND)


def duelyst():
    naar('duelyst'); T_, M_ = .6, 24; B = 4 * T_; L = Lus(M_ * B, 38); r = L.rng
    AK = {'Dm': ('D2', 'D3', 'F3', 'A3', 'D4'), 'Bb': ('Bb1', 'D3', 'F3', 'Bb3', 'D4'), 'F': ('F2', 'C3', 'F3', 'A3', 'C4'), 'C': ('C2', 'C3', 'E3', 'G3', 'C4'), 'Gm': ('G2', 'D3', 'G3', 'Bb3', 'D4'), 'A': ('A1', 'C#3', 'E3', 'A3', 'C#4')}
    gang = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Gm', 'Bb', 'A']
    W1 = 'D5:2 A4:1 D5:1 F5:2 E5:1 D5:1 C5:2 F5:1 A5:1 G5:3 r:1 A5:2 F5:1 D5:1 G5:1.5 F5:.5 D5:2 F5:1 E5:1 D5:1 F5:1 E5:3 r:1'
    W2 = 'F5:1.5 G5:.5 A5:2 Bb5:1 A5:1 F5:2 A5:1.5 G5:.5 F5:1 C5:1 E5:2 G5:2 D6:2 A5:1 F5:1 Bb5:1.5 A5:.5 G5:2 F5:1 G5:1 A5:1 Bb5:1 A5:3 r:1'
    for m in range(M_):
        c = AK[gang[m % 8]]; t0 = m * B; vol = m >= 4
        for k in range(8): L.leg(t0 + k * T_ / 2, strijk(hz(c[(1, 3, 2, 3, 4, 3, 2, 3)[k]]), .3), .075 * (1 if k in (0, 4) else .65), -.35, .35)
        L.leg(t0, bas(hz(c[0]) * (2 if hz(c[0]) < 62 else 1), 1.9), .17, 0, .1); L.leg(t0 + 2 * T_, bas(hz(c[0]) * (2 if hz(c[0]) < 62 else 1), 1), .1, 0, .1)
        for n, v in ((c[2], .13), (c[3], .12), (c[4], .08)): L.leg(t0, koor(hz(n), B * 1.08, r), v, .3 if n == c[4] else -.1, .6)
        for b, f, v in ((0, 66, 1), (1.5, 66, .5), (2, 80, .8), (3, 100, .5), (3.5, 100, .5)): L.leg(t0 + b * T_, trom(f, .6, r, .25), .26 * v * (1 if vol else .5), -.1 if f < 90 else .3, .35)
        if m % 8 == 0: L.leg(t0, ratel(2.4, r, 3000, 11000, 2.2, .004), .1, .2, .6)
    ho = lambda t, f, d: (L.leg(t, hoorn(f / 2, d * .94), .13, -.1, .5), L.leg(t, hoorn(f, d * .94), .1, .2, .5))
    zing(L, 0, W1, T_, lambda t, f, d: L.leg(t, fluit(f, d * .94, r, .08, 4.8, .007, .02, .05), .11, .15, .8)); zing(L, 8 * B, W1, T_, ho); zing(L, 16 * B, W2, T_, ho); zing(L, 16 * B, W2, T_, lambda t, f, d: L.leg(t, bel(f * 2, 1), .025, .4, .7))
    bewaar('arena', L.klaar(2.2), 96, rms=.115, rond=ROND)
    L = Lus(4 * B, 39); r = L.rng
    for k in range(64):
        t = k * T_ / 4; p = k % 16
        L.leg(t, strijk(hz('D4') * (1, 1, 1, 1.189, 1, 1, 1.122, 1)[k % 8], .12, 2600), .09 * (1 if k % 4 == 0 else .6), .3, .2)
        if p in (0, 3, 6, 8, 11, 12, 14): L.leg(t, trom(84 if p in (0, 8) else 165, .35, r, .45), .22, -.2, .25)
        if p == 4 or p == 12: L.leg(t, snaredrum(r, .2), .15, .1, .3)
        L.leg(t, ratel(.06, r, 6000, 13000, 60), .1 if k % 4 == 0 else .05, -.4, .1)
    bewaar('spanning', L.klaar(1.4), 96, rms=.09, rond=ROND)


if __name__ == '__main__':
    for n in sys.argv[1:] or ('sprongbot', 'elematter', 'tanks', 'duelyst'): globals()[n]()
