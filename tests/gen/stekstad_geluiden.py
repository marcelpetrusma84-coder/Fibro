"""stekstad_geluiden.py (28 dec 2026, Marcel: "elke stad zijn eigen geluiden") - de geluiden van Stekstad.

Doorlopend (loopt rond, het spel mengt ze naar wat er in beeld is):
  water, verkeer, stemmen, fabriek (motoren), smederij-stoom (stoommachine), vuur, krekels
Losse geluidjes (af en toe):
  vogel1, vogel2, meeuw, uil, koe, schaap, hoef (paard en wagen), hamer (smid), hout (hakken), steen (steen op steen),
  klok (kerkklok), stoomfluit, trein, claxon, fietsbel, vliegtuig, bouw
Helemaal met code gemaakt, geen opnames. Opnieuw maken: python3 tests/gen/stekstad_geluiden.py [naam ...]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stekstad_klank import *

r = np.random.default_rng(28)
ruis = lambda d: r.standard_normal(int(d * SR))


def plak(y, t, x, k=1.0, rond=False):
    i = int(t * SR) + np.arange(len(x))
    if rond: i %= len(y)
    else: x = x[i < len(y)]; i = i[i < len(y)]
    np.add.at(y, i, x * k)


def lusruis(d, f, soort='low', orde=2):   # gefilterde ruis die precies rond loopt
    x = ruis(d); return filt(np.concatenate([x, x]), f, soort, orde)[len(x):]


def golf(d, keer, fase=0.0): return 0.5 + 0.5 * np.sin(2 * np.pi * keer * tijd(d) / d + fase)
def toonglij(f0, f1, d, tril=0, diep=0):
    t = tijd(d); return np.sin(2 * np.pi * np.cumsum((f0 + (f1 - f0) * t / d) * (1 + diep * np.sin(2 * np.pi * tril * t))) / SR)


# ---------- doorlopend ----------
def water():
    d = 9; y = lusruis(d, 700) * (.5 + .5 * golf(d, 2)) + .5 * lusruis(d, [900, 3200], 'band') * golf(d, 3, 1) ** 2
    for _ in range(45):
        f = r.uniform(380, 1100); b = r.uniform(.03, .09); plak(y, r.uniform(0, d), randen(toonglij(f, f * 1.7, b) * np.exp(-tijd(b) * 25), .004), .28, True)
    return y


def verkeer():
    d = 12; y = lusruis(d, 160) * 2.2 + .5 * lusruis(d, [200, 700], 'band')
    for i in range(6):   # auto's die langsrijden
        L = r.uniform(2.2, 3.6); t = tijd(L) - L / 2; e = 1 / (1 + (t / .5) ** 2)
        x = filt(ruis(L), [250, 1500], 'band') * e + .5 * filt(ruis(L), 220) * e + .16 * sum(np.sin(2 * np.pi * np.cumsum((62 + i * 7) * k * (1 - .06 * np.tanh(t * 2))) / SR) / k for k in range(1, 6)) * e
        plak(y, i * 2 + r.uniform(0, .8), randen(x, .2, .2), .9, True)
    return y


def stemmen():   # een plein vol mensen, je verstaat niets
    d = 11; y = np.zeros(int(d * SR))
    for s in range(16):
        f0 = r.choice([105, 125, 190, 215, 235]) * r.uniform(.93, 1.07); t = r.uniform(0, d); eind = t + d * r.uniform(.5, .8)
        while t < eind:
            b = r.uniform(.09, .24); f = f0 * r.uniform(.85, 1.25); n = tijd(b); ph = np.cumsum(f * (1 + .12 * np.sin(np.pi * n / b))) / SR
            br = 2 * (ph % 1) - 1; F1, F2 = r.choice([(320, 900), (550, 1100), (700, 1300), (400, 1900), (300, 2200)])
            x = filt(br, [F1 * .85, F1 * 1.15], 'band', 1) + .6 * filt(br, [F2 * .9, F2 * 1.1], 'band', 1)
            if r.random() < .3: x += .12 * filt(ruis(b), [2500, 6000], 'band')
            plak(y, t % d, x * np.sin(np.pi * n / b) ** .8, r.uniform(.4, 1), True); t += b + (r.uniform(.3, 1.2) if r.random() < .16 else r.uniform(0, .05))
    return filt(np.concatenate([y, y]), 2600)[len(y):]


def fabriek():
    d = 8; t = tijd(d); y = .5 * sum(np.sin(2 * np.pi * 50 * k * t + k) / k ** 1.2 for k in (1, 2, 3, 4, 6)) * (.8 + .2 * golf(d, 8)) + .8 * lusruis(d, [120, 600], 'band')
    for i in range(16): plak(y, i * .5, filt(ruis(.18), [300, 1400], 'band') * np.exp(-tijd(.18) * 28), 1.1 if i % 2 else .7, True)
    for i in range(4): plak(y, i * 2 + 1.25, filt(ruis(.5), [2500, 7000], 'band') * np.exp(-tijd(.5) * 7), .3, True)
    return y


def stoom():
    d = 8; y = .7 * lusruis(d, 240)
    for i in range(16):   # tsjoeke-tsjoek
        L = .34; e = np.clip(tijd(L) / .02, 0, 1) * np.exp(-tijd(L) * 11); plak(y, i * .5, filt(ruis(L), [350, 2600], 'band') * e, 1.5 if i % 2 == 0 else .9, True)
        plak(y, i * .5 + .25, sum(np.sin(2 * np.pi * f * tijd(.15)) * np.exp(-tijd(.15) * 45) for f in (410, 1130, 1870)), .13, True)
    return y


def vuur():
    d = 7; y = lusruis(d, 300) * (.6 + .4 * golf(d, 5)) * .9 + .1 * lusruis(d, [1000, 4000], 'band')
    for _ in range(95):
        b = r.uniform(.003, .02); plak(y, r.uniform(0, d), randen(filt(ruis(b + .01), r.uniform(1800, 6500)) * np.exp(-tijd(b + .01) * 260), .0005), r.exponential(1.1) + .3, True)
    return y


def krekels():
    d = 8; y = np.zeros(int(d * SR))
    for f, p, k in ((4300, .8, 1), (4750, 1.0, .6), (3900, 1.6, .5)):
        for t0 in np.arange(0, d - .01, p):
            for j in range(3): b = .035; plak(y, t0 + j * .055, np.sin(2 * np.pi * f * tijd(b)) * np.sin(np.pi * tijd(b) / b) ** 2, k, True)
    return y + .01 * lusruis(d, 3000)


# ---------- losse geluidjes ----------
def vogel1():
    y = np.zeros(int(1.7 * SR))
    for t, a, b, d in ((0, 3100, 4200, .09), (.14, 4300, 3300, .1), (.3, 3100, 4200, .09), (.44, 4300, 3300, .1), (.75, 3600, 4900, .07), (.85, 3600, 4900, .07), (.95, 3600, 4900, .07), (1.07, 4600, 2900, .28)): plak(y, t, toonglij(a, b, d) * np.sin(np.pi * tijd(d) / d))
    return y


def vogel2():
    y = np.zeros(int(1.5 * SR))
    for t, a, b, d in ((0, 2350, 2300, .22), (.3, 1880, 1850, .3), (.8, 2350, 2300, .16), (1.0, 1880, 1850, .36)): plak(y, t, (toonglij(a, b, d) + .1 * toonglij(a * 2, b * 2, d)) * np.sin(np.pi * tijd(d) / d) ** .7)
    return y


def meeuw():
    y = np.zeros(int(2.2 * SR))
    for t, d, f in ((0, .5, 1150), (.6, .32, 1250), (.98, .3, 1230), (1.34, .45, 1180)):
        n = tijd(d); v = f * (1 + .28 * np.exp(-((n / d - .25) / .2) ** 2)) * (1 + .02 * np.sin(2 * np.pi * 38 * n)); ph = np.cumsum(v) / SR
        plak(y, t, filt(sum(np.sin(2 * np.pi * ph * k) / k ** .7 for k in (1, 2, 3, 4)) + .15 * ruis(d)[:len(n)], [900, 5000], 'band') * np.sin(np.pi * n / d) ** .6)
    return y


def uil():
    y = np.zeros(int(2.2 * SR))
    for t, d in ((0, .4), (.75, .16), (.98, .16), (1.2, .7)): n = tijd(d); plak(y, t, np.sin(2 * np.pi * np.cumsum(395 * (1 + .03 * np.sin(np.pi * n / d)) * (1 + .008 * np.sin(2 * np.pi * 11 * n))) / SR) * np.sin(np.pi * n / d) ** .6)
    return y + .02 * filt(ruis(2.2), [300, 600], 'band')


def keel(f, d, formant, schud=0, diep=0):
    n = tijd(d); ph = np.cumsum(f * (1 + diep * np.sin(2 * np.pi * schud * n))) / SR; b = 2 * (ph % 1) - 1 + .08 * ruis(d)[:len(n)]
    return sum(k * filt(b, [F * .86, F * 1.14], 'band', 1) for F, k in formant)


def koe():
    d = 1.7; n = tijd(d) / d; return keel(135 + 45 * np.sin(np.pi * n) ** .7, d, ((300, 1), (650, .7 ), (1100, .3))) * np.sin(np.pi * n) ** .5
def schaap():
    d = .95; n = tijd(d) / d; return keel(330 - 40 * n, d, ((750, 1), (1500, .7), (2600, .35)), 9, .05) * (1 + .5 * np.sin(2 * np.pi * 9 * tijd(d))) * np.sin(np.pi * n) ** .5


def hoef():
    d = 3.4; y = .16 * filt(ruis(d), [150, 700], 'band') * (1 + .5 * np.sin(2 * np.pi * 2.6 * tijd(d)))
    for i in range(14):
        f = (820, 640, 760, 600)[i % 4]; n = tijd(.09); plak(y, .05 + i * .225 + (.035 if i % 2 else 0), (np.sin(2 * np.pi * f * n) + .6 * np.sin(2 * np.pi * f * 1.9 * n)) * np.exp(-n * 75) + .5 * filt(ruis(.09), 2500) * np.exp(-n * 120), .9 if i % 2 == 0 else .7)
    return y * np.clip(np.sin(np.pi * tijd(d) / d) * 1.7, 0, 1)


def hamer():
    y = np.zeros(int(2.6 * SR))
    for t, k in ((0, 1), (.42, .45), (.62, .9), (1.04, .4), (1.24, 1)):
        n = tijd(1.0); plak(y, t, sum(a * np.sin(2 * np.pi * f * n) * np.exp(-n * v) for f, a, v in ((1730, 1, 7), (2890, .7, 9), (4410, .45, 13), (6120, .3, 18))) + filt(ruis(1.0), 5000) * np.exp(-n * 150), k)
    return y


def hout():
    y = np.zeros(int(2.6 * SR))
    for t in (0, .85, 1.7): n = tijd(.3); plak(y, t, filt(ruis(.3), [250, 1900], 'band') * np.exp(-n * 38) * 2 + np.sin(2 * np.pi * 210 * n) * np.exp(-n * 30) + .5 * np.sin(2 * np.pi * 540 * n) * np.exp(-n * 45))
    return y


def steen():
    y = np.zeros(int(1.7 * SR))
    for t, k in ((0, 1), (.28, .7), (.56, .9), (1.0, .6), (1.22, 1)): n = tijd(.1); plak(y, t, sum(a * np.sin(2 * np.pi * f * n) * np.exp(-n * 85) for f, a in ((1650, 1), (2750, .7), (4100, .5))) + .6 * filt(ruis(.1), [1500, 7000], 'band') * np.exp(-n * 110), k)
    return y


def klok():
    y = np.zeros(int(6 * SR))
    for t in (0, 1.7, 3.4): n = tijd(6 - t); plak(y, t, sum(a * np.sin(2 * np.pi * 262 * f * n) * np.exp(-n * v) for f, a, v in ((.5, .5, .8), (1, 1, 1.1), (1.2, .7, 1.4), (1.5, .4, 1.8), (2, .6, 2.1), (2.67, .3, 3.2), (4.1, .15, 5))) * np.clip(n / .003, 0, 1))
    return randen(y, 0, 1.2)


def stoomfluit():
    d = 2.4; n = tijd(d); e = np.clip(n / .12, 0, 1) * np.clip((d - n) / .4, 0, 1) * np.where((n > .62) & (n < .8), .12, 1); v = 1 - .05 * np.exp(-n * 9)
    return filt(sum(np.sin(2 * np.pi * np.cumsum(f * v) / SR) for f in (622, 740, 932)) + .5 * filt(ruis(d), [600, 3500], 'band'), 4000) * filt(e, 30)


def trein():
    d = 4.2; y = .35 * filt(ruis(d), 260)
    for i in range(7):
        for o, k in ((0, 1), (.13, .75)): n = tijd(.12); plak(y, .2 + i * .55 + o, filt(ruis(.12), [250, 2200], 'band') * np.exp(-n * 45) + .4 * np.sin(2 * np.pi * 95 * n) * np.exp(-n * 25), k)
    return y * np.sin(np.pi * tijd(d) / d)


def claxon():
    y = np.zeros(int(.75 * SR))
    for t, d in ((0, .13), (.22, .3)): n = tijd(d); plak(y, t, randen(filt(sum(2 * ((f * n) % 1) - 1 for f in (415, 523)), [350, 2600], 'band'), .008, .03))
    return y


def fietsbel():
    y = np.zeros(int(1.5 * SR))
    for t in (0, .09, .18, .27, .55, .64, .73, .82): n = tijd(.6); plak(y, t, sum(a * np.sin(2 * np.pi * f * n) * np.exp(-n * v) for f, a, v in ((2480, 1, 9), (2510, .8, 9), (5300, .4, 16))) * np.clip(n / .001, 0, 1))
    return y


def vliegtuig():
    d = 7; n = tijd(d); e = np.sin(np.pi * n / d) ** 2; laag, hoog = filt(ruis(d), 330), filt(ruis(d), [400, 1600], 'band')
    return (laag * 1.6 + hoog * .8 * np.exp(-((n / d - .42) / .2) ** 2) + .05 * np.sin(2 * np.pi * np.cumsum(1250 * (1 - .2 * n / d)) / SR)) * e


def bouw():   # timmeren en een boor
    y = np.zeros(int(3.1 * SR))
    for t in (0, .24, .48, .72): n = tijd(.12); plak(y, t, filt(ruis(.12), [600, 3500], 'band') * np.exp(-n * 60) * 1.6 + np.sin(2 * np.pi * 380 * n) * np.exp(-n * 45))
    d = 1.5; n = tijd(d); f = 190 * (1 - .7 * np.exp(-n * 7)) * np.where(n > 1.2, 1 - (n - 1.2) * 1.8, 1); ph = np.cumsum(f) / SR
    plak(y, 1.4, randen(filt(2 * (ph % 1) - 1 + .5 * (2 * ((ph * 6.02) % 1) - 1), [300, 3800], 'band'), .03, .1), .5); return y


LUSSEN = {'water': .1, 'verkeer': .1, 'stemmen': .1, 'fabriek': .1, 'stoom': .1, 'vuur': .08, 'krekels': .07}
LOS = 'vogel1 vogel2 meeuw uil koe schaap hoef hamer hout steen klok stoomfluit trein claxon fietsbel vliegtuig bouw'.split()
if __name__ == '__main__':
    for n in sys.argv[1:] or [*LUSSEN, *LOS]:
        x = globals()[n]()
        if n in LUSSEN: bewaar(n, x, 56, rms=LUSSEN[n], rond=.25)
        else: bewaar(n, randen(x, .003, .04), 56, piek=.7)
