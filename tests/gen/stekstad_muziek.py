"""stekstad_muziek.py (28 dec 2026, Marcel: "elk tijdperk zijn eigen achtergrondmuziek") - de muziek van Stekstad.

  muziek_o  steentijd: trommels, stenen, een botfluit en zacht zoemende stemmen (re mineur, vijf tonen)
  muziek_m  middeleeuwen: een dansje met luit, blokfluit, draailier en tamboerijn (dorisch, 6/8)
  muziek_s  de tijd van stoom: een vrolijke piano met tuba, accordeon, klokjes en tikkende machientjes (2/4)
  muziek_n  modern: rustig en jazzy, met elektrische piano, bas en zachte drums
Eigen melodieën, helemaal met code gemaakt. Ze lopen precies rond.
Opnieuw maken: python3 tests/gen/stekstad_muziek.py [o m s n]
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stekstad_klank import *

ROND = 0.25   # zie bewaar(); hetzelfde getal staat in stadsklank.js


def lees(s):
    """'D5:2 r:1' -> [(noot of None, tellen)]"""
    return [(None if n == 'r' else n, float(d)) for n, d in (w.split(':') for w in s.replace('|', ' ').split())]


# ---------- instrumenten ----------
def snaar(f, d, rng, helder=0.5, dof=0.996):
    n = int(d * SR); P = SR / f - 0.5; N = int(P); a = P - N
    x = np.zeros(n); b = filt(rng.standard_normal(N + 1), 900 + 7000 * helder); x[:min(n, N + 1)] = b[:min(n, N + 1)]
    x[:min(n, N + 1)] -= x[:min(n, N + 1)].mean()
    # een snaar: het geluid loopt rond en wordt steeds een beetje doffer
    noem = np.zeros(N + 3); noem[0] = 1; g = dof ** (440 / max(f, 60) * 0.7)
    noem[N] -= g * 0.5 * (1 - a); noem[N + 1] -= g * 0.5; noem[N + 2] -= g * 0.5 * a
    y = lfilter([1], noem, x); return randen(y / (np.max(np.abs(y)) + 1e-9), 0.001, min(0.12, d / 3))


def fluit(f, d, rng, adem=0.05, tril=5.2, diep=0.006, glij=0.0, aan=0.05, boven=(1, .32, .12, .05)):
    t = tijd(d + 0.08); v = 1 + diep * np.sin(2 * np.pi * tril * t + rng.random() * 6) * np.clip((t - 0.25) * 3, 0, 1)
    v = v * (1 - glij * np.exp(-t * 22)); ph = 2 * np.pi * np.cumsum(f * v) / SR
    y = sum(k * np.sin(ph * (i + 1)) for i, k in enumerate(boven))
    lucht = filt(rng.standard_normal(len(t)), [f * 0.9, f * 2.6], 'band', 1)
    y = y * (1 + 0.05 * np.sin(2 * np.pi * tril * t)) + lucht * adem * (1 + 5 * np.exp(-t * 28))
    e = np.clip(t / aan, 0, 1) * np.clip((d + 0.08 - t) / 0.09, 0, 1); return y * e


def trom(f, d, rng, vel=0.3, zak=0.6):
    t = tijd(d); ph = 2 * np.pi * np.cumsum(f * (1 + zak * np.exp(-t * 34))) / SR
    y = np.sin(ph) * np.exp(-t * 5 / d) + 0.35 * np.sin(ph * 1.59) * np.exp(-t * 13 / d) + 0.2 * np.sin(ph * 2.14) * np.exp(-t * 20 / d)
    return randen(y + vel * filt(rng.standard_normal(len(t)), 1800) * np.exp(-t * 60), 0.0015)


def ratel(d, rng, laag=5000, hoog=11000, val=30, aan=0.004):
    t = tijd(d); return randen(filt(rng.standard_normal(len(t)), [laag, hoog], 'band') * np.exp(-t * val), aan)


def steen(f, rng):
    t = tijd(0.12); return sum(k * np.sin(2 * np.pi * f * r * t) * np.exp(-t * v) for k, r, v in ((1, 1, 60), (.6, 2.31, 90), (.4, 3.87, 130)))


def bel(f, d, stel=((1, 1, 1), (.45, 2.76, 2.2), (.22, 5.4, 4), (.1, 8.9, 7))):
    t = tijd(d); return randen(sum(k * np.sin(2 * np.pi * f * r * t) * np.exp(-t * v * 4 / d) for k, r, v in stel), 0.002)


def piano(f, d, kracht=0.7):
    t = tijd(d + 0.25); y = np.zeros(len(t))
    for i in range(1, 13):
        fi = f * i * np.sqrt(1 + 0.0004 * i * i)
        if fi > 9000: break
        k = (1 / i ** (1.7 - 0.7 * kracht)) * abs(np.sin(np.pi * i / 7.3))
        y += k * (np.sin(2 * np.pi * fi * t) + 0.6 * np.sin(2 * np.pi * fi * 1.0015 * t)) * np.exp(-t * (1.2 + 0.55 * i) * (f / 440) ** 0.35)
    return randen(y * np.where(t < d, 1, np.exp(-(t - d) * 22)), 0.002)


def toeter(f, d):   # tuba
    t = tijd(d); e = np.clip(t / 0.03, 0, 1) * np.exp(-t * 1.8 / d); y = sum(np.sin(2 * np.pi * f * i * t) * (0.62 ** (i - 1)) * np.exp(-t * i * 0.8) for i in range(1, 8)); return randen(y * e, 0.01, 0.05)


def tongetje(f, d, zweef=0.004, open_=2600):   # accordeon, draailier
    t = tijd(d); y = sum(2 * ((f * (1 + z) * t + z * 90) % 1) - 1 for z in (-zweef, 0, zweef)); return randen(filt(filt(y, open_), 160, 'high'), 0.05, 0.07)


def rhodes(f, d, kracht=0.6):
    t = tijd(d + 0.3); y = np.sin(2 * np.pi * f * t + 0.9 * kracht * np.exp(-t * 3.2) * np.sin(2 * np.pi * f * t)) * np.exp(-t * 1.1) + 0.12 * kracht * np.sin(2 * np.pi * f * 7.02 * t) * np.exp(-t * 13)
    return randen(y * np.where(t < d, 1, np.exp(-(t - d) * 12)), 0.004)


def koor(f, d, rng):   # zoemende stemmen: 'oo'
    t = tijd(d); y = np.zeros(len(t))
    for s in range(4):
        v = 1 + 0.004 * np.sin(2 * np.pi * (4.2 + s * .35) * t + s * 2) + 0.003 * (s - 1.5); ph = np.cumsum(f * v) / SR + rng.random(); y += 2 * (ph % 1) - 1
    y = filt(y, [250, 480], 'band') + 0.25 * filt(y, [700, 950], 'band'); return randen(y, 0.8, 0.9)


# ---------- steentijd ----------
def muziek_o():
    tel = 60 / 80; L = Lus(20 * 4 * tel, 3); r = L.rng
    for m in range(20):
        t0 = m * 4 * tel; vol = m >= 2
        for b, k in ((0, 1), (1.5, .55), (2, .8), (3.5, .5)): L.leg(t0 + b * tel, trom(62, 0.75, r), .62 * k, -.1, .3)
        if vol:
            for b, f, k in ((1, 118, .5), (2.5, 142, .4), (2.75, 118, .35), (3, 142, .5)): L.leg(t0 + b * tel, trom(f, 0.35, r, .4), .4 * k, .35, .3)
        for b in range(8): L.leg(t0 + b * tel / 2 + r.normal(0, .004), ratel(.16, r, 3500, 9000, 34, .02), (.075 if b % 2 else .045) * (1 if vol else .6), -.45, .2)
        if m % 2: L.leg(t0 + 3.25 * tel, steen(900, r), .1, .55, .5); L.leg(t0 + 3.5 * tel, steen(1180, r), .1, .55, .5)
        elif m > 3: L.leg(t0 + 1.25 * tel, steen(1180, r), .07, .6, .5)
        if m % 4 == 0:
            for f, k in (('D3', .3), ('A3', .17)): L.leg(t0, koor(hz(f), 4 * 4 * tel, r), k, 0, .5)
    P1 = 'A4:3 C5:1 D5:2 C5:1 A4:1 G4:2 A4:2 r:4'
    P2 = 'D5:2 F5:1 D5:1 C5:1 A4:1 C5:2 A4:1 G4:1 F4:1 G4:1 D4:3 r:1'
    P3 = 'F5:3 G5:1 F5:1 D5:1 C5:2 D5:4 r:4'
    for i, p in enumerate((P1, P2, P3, P2)):
        t = (4 + i * 4) * 4 * tel
        for n, d in lees(p):
            if n: L.leg(t + r.normal(0, .012), fluit(hz(n), d * tel * .96, r, .16, 4.6, .009, .05, .07, (1, .18, .1, .02)), .2, .2, .75)
            t += d * tel
    bewaar('muziek_o', L.klaar(2.6, 3600), 96, rms=.13, rond=ROND)


# ---------- middeleeuwen ----------
def muziek_m():
    acht = 60 / 92 / 3; maat = 6 * acht; L = Lus(48 * maat, 5); r = L.rng
    A = 'D5:2 E5:1 F5:2 E5:1 D5:1 C5:1 A4:1 C5:3 D5:2 E5:1 F5:1 G5:1 A5:1 G5:3 E5:3 A5:2 G5:1 F5:2 E5:1 F5:1 E5:1 D5:1 C5:2 A4:1 B4:1 C5:1 D5:1 E5:2 C5:1 D5:4 r:2'
    B = 'A5:3 A5:1 B5:1 C6:1 B5:2 A5:1 G5:3 A5:2 G5:1 F5:1 E5:1 D5:1 E5:3 C5:3 F5:2 G5:1 A5:2 F5:1 G5:1 F5:1 E5:1 D5:2 C5:1 A4:1 C5:1 D5:1 E5:1 D5:1 C5:1 D5:6'
    AK = {'D': ('D3', 'A3', 'D4', 'F4'), 'A': ('A2', 'E3', 'A3', 'C4'), 'C': ('C3', 'G3', 'C4', 'E4'), 'F': ('F2', 'C3', 'A3', 'C4'), 'G': ('G2', 'D3', 'G3', 'B3')}
    ca, cb = 'DADCFAGD', 'AGDCFCAD'
    vorm = [('A', 0), ('A', 1), ('B', 1), ('A', 2), ('B', 3), ('A', 2)]   # 0 = alleen luit, 1 = blokfluit, 2 = alles, 3 = luit speelt de wijs
    for i, (wat, hoe) in enumerate(vorm):
        t0 = i * 8 * maat
        for m, c in enumerate(ca if wat == 'A' else cb):
            a = [hz(x) for x in AK[c]]; tm = t0 + m * maat
            for k, (b, s, v) in enumerate(((0, 0, 1), (1, 2, .5), (2, 3, .6), (3, 1, .8), (4, 2, .5), (5, 3, .6))): L.leg(tm + b * acht + r.normal(0, .004), snaar(a[s], 1.1, r, .35), .17 * v, -.35, .3)
            if hoe:
                L.leg(tm, trom(88, .4, r, .25), .3, 0, .25); L.leg(tm + 3 * acht, trom(88, .3, r, .25), .17, 0, .25); L.leg(tm + 5 * acht, trom(135, .22, r, .3), .12, .1, .25)
                for b, v in ((0, 1), (2, .5), (3, .85), (5, .55)): L.leg(tm + b * acht, ratel(.14, r, 6000, 13000, 26), .055 * v, .5, .25)
            if hoe >= 2:
                for f, v in (('D3', .035), ('A3', .025)): L.leg(tm, tongetje(hz(f), maat * 1.02, .002, 1500), v, .1, .3)
        t = t0
        for n, d in lees(A if wat == 'A' else B):
            if n:
                f = hz(n); s = d * acht
                if hoe in (1, 2): L.leg(t + r.normal(0, .005), fluit(f, s * .9, r, .05, 5.4, .005, .015, .025), .115, .22, .45)
                if hoe in (0, 2, 3): L.leg(t + r.normal(0, .005), snaar(f, max(.5, s * 1.6), r, .7), .2 if hoe != 2 else .1, -.15, .35)
                if hoe == 2 and d >= 2: L.leg(t, fluit(f / 2, s * .9, r, .04, 5, .004, .01, .04), .06, -.3, .45)
            t += d * acht
    bewaar('muziek_m', L.klaar(1.8), 96, rms=.12, rond=ROND)


# ---------- de tijd van stoom ----------
def muziek_s():
    tel = 60 / 104; maat = 2 * tel; L = Lus(48 * maat, 7); r = L.rng
    A = 'C5:.5 F5:.5 A5:.75 G5:.25 F5:.5 A5:.5 C6:1 D6:.5 C6:.5 A5:.5 F5:.5 G5:1.5 r:.5 C5:.5 E5:.5 G5:.75 F5:.25 E5:.5 G5:.5 Bb5:1 A5:.5 G5:.5 F5:.5 E5:.5 F5:1.5 r:.5'
    B = 'A5:.5 D6:.5 D6:.75 E6:.25 F6:.5 E6:.5 D6:1 C6:.5 F5:.5 A5:.5 C6:.5 Bb5:1 A5:.5 G5:.5 G5:.5 Bb5:.5 D6:.75 C6:.25 A5:.5 C6:.5 F6:1 E6:.5 D6:.5 C6:.5 Bb5:.5 A5:.5 G5:.5 F5:.5 r:.5'
    G = 'r:1 C6:.5 A5:.5 F5:1 r:1 r:1 D6:.5 Bb5:.5 G5:1 r:1 r:1 C6:.5 G5:.5 E5:1 r:1 C6:.5 Bb5:.5 G5:.5 E5:.5 F5:1 r:1'
    AK = {'F': (('F2', 'C2'), ('A3', 'C4', 'F4')), 'C': (('C2', 'G2'), ('Bb3', 'C4', 'E4')), 'Bb': (('Bb1', 'F2'), ('Bb3', 'D4', 'F4')), 'Dm': (('D2', 'A2'), ('A3', 'D4', 'F4')), 'Gm': (('G2', 'D2'), ('Bb3', 'D4', 'G4'))}
    ca, cb = ['F', 'F', 'Bb', 'C', 'C', 'C', 'C', 'F'], ['Dm', 'Dm', 'F', 'Gm', 'Gm', 'F', 'C', 'F']
    vorm = [(A, ca, 1), (A, ca, 2), (B, cb, 1), (A, ca, 2), (G, ca, 0), (B, cb, 2)]
    for i, (wijs, ak, hoe) in enumerate(vorm):
        t0 = i * 8 * maat
        for m, c in enumerate(ak):
            bas, hand = AK[c]; tm = t0 + m * maat
            for b in (0, 1):
                L.leg(tm + b * tel, toeter(hz(bas[b]) * (2 if hz(bas[b]) < 60 else 1), tel * .7), .2, -.2, .2)
                for n in hand: L.leg(tm + (b + .5) * tel, piano(hz(n), tel * .22, .4), .075, -.3, .25)
            if hoe == 2:
                for n in hand: L.leg(tm, tongetje(hz(n), maat * .96, .005), .02, .4, .35)
            for k in range(8): L.leg(tm + k * tel / 4, steen(2300 if k % 2 else 1750, r)[:2200], (.028, .012, .02, .012)[k % 4], .5, .15)   # tandwieltjes
            L.leg(tm + 1.5 * tel, ratel(.2, r, 2500, 7500, 20, .03), .05, -.5, .3)                                                                     # een pufje stoom
            if m % 2: L.leg(tm + tel, bel(1400, .3, ((1, 1, 1), (.7, 1.5, 1.6), (.5, 2.7, 2.4))), .035, .6, .5)                                         # een hamertje
            if hoe: L.leg(tm, trom(75, .22, r, .2), .16, 0, .1); L.leg(tm + tel, ratel(.12, r, 1800, 6500, 38), .06, .05, .2)
        t = t0
        for n, d in lees(wijs):
            if n:
                f = hz(n); s = d * tel
                if hoe: L.leg(t + r.normal(0, .003), piano(f, s * .85, .75), .23, .12, .3); L.leg(t, piano(f / 2, s * .8, .5), .08, .05, .3)
                if hoe != 1: L.leg(t, bel(f * (2 if hoe else 1), .9), .05 if hoe else .13, .35, .5)
            t += d * tel
    bewaar('muziek_s', L.klaar(1.1), 96, rms=.12, rond=ROND)


# ---------- modern ----------
def muziek_n():
    tel = 60 / 84; maat = 4 * tel; L = Lus(24 * maat, 9); r = L.rng
    AK = [('F2', ('E3', 'A3', 'C4', 'G4')), ('E2', ('D3', 'G3', 'B3', 'E4')), ('D2', ('F3', 'A3', 'C4', 'E4')), ('G2', ('F3', 'B3', 'D4', 'E4')),
          ('C2', ('E3', 'G3', 'B3', 'D4')), ('A2', ('E3', 'G3', 'C4', 'E4')), ('D2', ('F3', 'A3', 'C4', 'E4')), ('G2', ('F3', 'A3', 'C4', 'D4'))]
    M1 = 'A5:1 G5:.5 E5:1.5 r:1 D5:.5 E5:.5 G5:2 r:1 F5:1 E5:.5 D5:.5 C5:1 A4:1 B4:1.5 D5:.5 E5:2 G5:1 E5:.5 G5:.5 B5:2 C6:1 B5:.5 G5:.5 E5:2 F5:.5 A5:.5 G5:.5 F5:.5 E5:1 D5:1 D5:3 r:1'
    M2 = 'E5:.5 G5:.5 A5:3 G5:.5 B5:.5 D6:2 r:1 C6:1 A5:1 F5:2 E5:1 D5:1 B4:2 E5:.5 G5:.5 C6:1 B5:1 G5:1 A5:3 r:1 F5:1 E5:1 D5:1 C5:1 D5:2 r:2'
    schuif = .16   # de achtsten slepen een beetje
    for m in range(24):
        b, ak = AK[m % 8]; t0 = m * maat; deel = m // 8
        for beat, d, v in ((0, 1.6, 1), (1.5 + schuif / 2, .5, .55), (2.5 + schuif / 2, 1.3, .75)):
            for k, n in enumerate(ak): L.leg(t0 + beat * tel + k * .008, rhodes(hz(n), d * tel, .55), .1 * v, -.25 + .17 * k, .35)
        f = hz(b)
        for beat, x, d, v in ((0, 1, 1.3, 1), (1.5 + schuif / 2, 1, .4, .6), (2, 1.5, .8, .8), (3.5 + schuif / 2, 2, .4, .55)):
            t = tijd(d * tel); L.leg(t0 + beat * tel, randen((np.sin(2 * np.pi * f * x * t) + .35 * np.sin(4 * np.pi * f * x * t) + .12 * np.sin(6 * np.pi * f * x * t)) * np.exp(-t * 1.6), .008, .05), .27 * v, 0, .03)
        if m >= 4:
            for beat, v in ((0, 1), (2.5 + schuif / 2, .7)): L.leg(t0 + beat * tel, trom(50, .3, r, .12, 1.6), .42 * v, 0, .04)
            for beat in (1, 3): L.leg(t0 + beat * tel + .008, ratel(.2, r, 1300, 7000, 24), .11, .08, .3); L.leg(t0 + beat * tel + .008, trom(185, .1, r, .1, .3), .07, .08, .2)
            for k in range(8): L.leg(t0 + (k // 2 + (.5 + schuif / 2 if k % 2 else 0)) * tel, ratel(.06, r, 7500, 14000, 75), .03 if k % 2 else .045, .4, .1)
    for i, w in enumerate((M1, M2)):
        t = (8 + i * 8) * maat
        for n, d in lees(w):
            if n: L.leg(t + .01 + abs(r.normal(0, .008)), bel(hz(n), 1.1 + d * .3, ((1, 1, 1), (.22, 4.0, 3.2), (.05, 10, 7))), .15, .2, .6)
            t += d * tel
    bewaar('muziek_n', L.klaar(2.0, 5000), 96, rms=.12, rond=ROND)


if __name__ == '__main__':
    for n in sys.argv[1:] or 'omsn': globals()['muziek_' + n]()
