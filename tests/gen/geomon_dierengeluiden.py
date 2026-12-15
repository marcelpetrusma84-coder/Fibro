"""geomon_dierengeluiden.py (10 dec 2026, Marcel) - de dierengeluidjes van de geomon.

In gewone woorden: korte, vrolijke tekenfilm-geluidjes, helemaal met code gemaakt (geen opnames: vrij te gebruiken, ook
commercieel). Ze spelen als je op je geomon tikt, en (iets lager en harder) als je een wilde geomon tegenkomt.
  haan       kukeleku: vier "lettergrepen" met een stem die omhoog en weer omlaag glijdt
  kikker     kwaak-kwaak: twee korte, knorrende pulsjes
  beer       grom: een lage brom met ruis, die aanzwelt en wegzakt
  schildpad  een zacht "hmpf" met een snuifje (ook voor Schildvuist en Schildridder)
  yogi       "ommm": een warme, zoemende toon met boventonen
En drie effecten (10 dec 2026):
  vliegjes   gezoem van een paar vliegjes (je geomon is heel vies)
  maag       een knorrende maag (je geomon heeft heel erge honger)
  water      een plens water met bubbeltjes (schoonmaken)
  snurk      (14 dec 2026) een cartoon-snurk: "krrrr" bij inademen, een zacht fluitend "pfffiew" bij uitademen (je geomon is moe)
Opnieuw maken:  python3 tests/gen/geomon_dierengeluiden.py [naam ...]   (zonder naam: alles; schrijft assets/geomon/geluid/<naam>.mp3, ffmpeg nodig)
Vervang je een geluid, zet dan in geomongeluid.js GELUID_VERSIE een hoger.
"""
import os, subprocess, tempfile
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(7)
UIT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'geomon', 'geluid')


def env(n, a, r):
    e = np.ones(n)
    a, r = int(a * SR), int(r * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if r: e[-r:] *= np.linspace(1, 0, r)
    return e


def bp(x, lo, hi, orde=2):
    return sosfilt(butter(orde, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'), x)


def stem(f, n, harm=8, helder=0.6):
    """een stem met boventonen; f = een reeks frequenties (per sample)"""
    ph = np.cumsum(f) / SR
    s = np.zeros(n)
    for k in range(1, harm + 1):
        s += np.sin(2 * np.pi * k * ph) * helder ** (k - 1)
    return s


def formant(x, centra):
    return sum(bp(x, c * 0.8, c * 1.25) * g for c, g in centra)


def haan():
    delen = [(0.13, 520, 600), (0.11, 600, 680), (0.12, 700, 760), (0.55, 760, 560)]
    uit = []
    for duur, f0, f1 in delen:
        n = int(duur * SR)
        f = np.linspace(f0, f1, n) * (1 + 0.012 * np.sin(2 * np.pi * 11 * np.arange(n) / SR))
        s = stem(f, n, 10, 0.7)
        s = formant(s, [(900, 1.0), (1700, 0.7), (2800, 0.4)]) + 0.15 * bp(rng.normal(0, 1, n), 2000, 5000)
        uit.append(s * env(n, 0.01, min(0.06, duur * 0.4)))
        uit.append(np.zeros(int(0.02 * SR)))
    return np.concatenate(uit)


def kikker():
    uit = []
    for duur, f0 in [(0.16, 210), (0.22, 190)]:
        n = int(duur * SR)
        t = np.arange(n) / SR
        puls = (np.sin(2 * np.pi * 34 * t) > 0.3).astype(float)          # het ratelen van een kwaak
        s = stem(np.full(n, f0) * (1 - 0.15 * t / duur), n, 12, 0.75) * (0.35 + 0.65 * puls)
        s = formant(s, [(450, 1.0), (1100, 0.6)])
        uit.append(s * env(n, 0.008, 0.05)); uit.append(np.zeros(int(0.07 * SR)))
    return np.concatenate(uit)


def beer():
    n = int(0.85 * SR); t = np.arange(n) / SR
    f = 85 + 25 * np.sin(np.pi * t / 0.85) + 4 * np.sin(2 * np.pi * 7 * t)
    s = stem(f, n, 14, 0.8) + 0.8 * bp(rng.normal(0, 1, n), 120, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * 21 * t))
    s = formant(s, [(300, 1.0), (700, 0.5)])
    return s * np.sin(np.pi * t / 0.85) ** 0.7


def schildpad():
    n = int(0.32 * SR); t = np.arange(n) / SR
    s = stem(150 - 40 * t / 0.32, n, 8, 0.6)
    s = formant(s, [(400, 1.0), (900, 0.4)]) * env(n, 0.01, 0.12)
    m = int(0.25 * SR)
    snuf = bp(rng.normal(0, 1, m), 1500, 5000) * env(m, 0.03, 0.15) * 0.35
    return np.concatenate([s, np.zeros(int(0.05 * SR)), snuf])


def yogi():
    n = int(1.1 * SR); t = np.arange(n) / SR
    s = stem(np.full(n, 136.1) * (1 + 0.004 * np.sin(2 * np.pi * 5 * t)), n, 10, 0.55)
    s = formant(s, [(400, 1.0), (800, 0.5), (2600, 0.15)])     # "o" en dan "m"
    s *= 1 - 0.5 * np.clip((t - 0.6) / 0.3, 0, 1)
    return s * env(n, 0.08, 0.3)


def draak():
    """15 dec 2026: een klein brulletje dat omhoog gaat, met een sissend vuurtje erachter"""
    n = int(0.7 * SR); t = np.arange(n) / SR
    f = 120 + 90 * np.sin(np.pi * t / 0.7) + 6 * np.sin(2 * np.pi * 9 * t)
    s = stem(f, n, 14, 0.78) + 0.5 * bp(rng.normal(0, 1, n), 200, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 25 * t))
    s = formant(s, [(450, 1.0), (1100, 0.6), (2400, 0.2)]) * np.sin(np.pi * t / 0.7) ** 0.6
    m = int(0.45 * SR)
    vuur = bp(rng.normal(0, 1, m), 2500, 8000) * env(m, 0.04, 0.3) * 0.35
    return np.concatenate([s, vuur])


def stekelwasbeer():
    """15 dec 2026: snel kwetteren en snuffelen, met een ritselend stekelgeluidje"""
    uit = []
    for f0 in [900, 1050, 820]:
        n = int(0.07 * SR); t = np.arange(n) / SR
        s = formant(stem(np.linspace(f0, f0 * 1.25, n), n, 6, 0.5), [(1800, 1.0), (3200, 0.4)])
        uit.append(s * env(n, 0.005, 0.03)); uit.append(np.zeros(int(0.04 * SR)))
    m = int(0.3 * SR); t = np.arange(m) / SR
    ritsel = bp(rng.normal(0, 1, m), 3000, 9000) * (np.sin(2 * np.pi * 30 * t) > 0.6) * env(m, 0.01, 0.1) * 0.5
    return np.concatenate(uit + [ritsel])


def kusvis():
    """15 dec 2026: een kusje (smak) en twee bubbeltjes"""
    n = int(0.09 * SR); t = np.arange(n) / SR
    smak = bp(rng.normal(0, 1, n), 600, 3000) * np.exp(-t * 60) + 0.6 * np.sin(2 * np.pi * 300 * t) * np.exp(-t * 40)
    uit = [smak, np.zeros(int(0.08 * SR))]
    for f0, f1 in [(500, 1400), (650, 1700)]:
        m = int(0.08 * SR); u = np.arange(m) / SR
        b = np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, m)) / SR) * env(m, 0.005, 0.05)
        uit += [b, np.zeros(int(0.06 * SR))]
    return np.concatenate(uit)


def vliegjes():
    n = int(1.6 * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for f0, fase in [(205, 0), (240, 1.3), (180, 2.1)]:
        f = f0 * (1 + 0.06 * np.sin(2 * np.pi * (1.7 + fase) * t + fase) + 0.02 * np.sin(2 * np.pi * 9 * t))
        ph = np.cumsum(f) / SR
        zaag = 2 * (ph % 1) - 1
        luid = 0.5 + 0.5 * np.sin(2 * np.pi * (0.9 + fase * 0.3) * t + fase) ** 2      # vliegt dichterbij en weer weg
        x += bp(zaag, 300, 3500) * luid
    return x * env(n, 0.15, 0.35)


def maag():
    n = int(1.3 * SR); t = np.arange(n) / SR
    rommel = bp(rng.normal(0, 1, n), 40, 180, 3) * 2.5
    f = 95 + 50 * np.sin(2 * np.pi * 1.4 * t) + 30 * np.sin(2 * np.pi * 3.3 * t)        # het "grrrrwoooe" glijden
    gorgel = stem(f, n, 6, 0.65) * (0.5 + 0.5 * (np.sin(2 * np.pi * 13 * t) > 0))
    x = rommel + formant(gorgel, [(250, 1.0), (500, 0.4)])
    return x * np.sin(np.pi * t / 1.3) ** 0.8


def water():
    n = int(1.4 * SR); t = np.arange(n) / SR
    plens = bp(rng.normal(0, 1, n), 400, 6000) * np.exp(-t * 5) * 1.2                   # een emmer water
    x = plens
    for k in range(14):                                                                 # bubbeltjes die knappen
        t0 = 0.25 + rng.random() * 1.0; m = int(0.06 * SR); i = int(t0 * SR)
        tt_ = np.arange(m) / SR; f0 = 500 + rng.random() * 900
        bel = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 3 * tt_ / 0.06)) / SR) * np.exp(-tt_ * 55) * 0.5
        x[i:i + m] += bel[: len(x[i:i + m])]
    return x * env(n, 0.005, 0.3)


def snurk():
    r = np.random.default_rng(14)                                                          # eigen ruis: de andere blijven gelijk
    # inademen: "krrrr" - het zachte gehemelte trilt (ongeveer 30 keer per seconde), laag en brommend, zwelt aan
    n1 = int(1.15 * SR); t1 = np.arange(n1) / SR
    trillen = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * (27 + 6 * t1) * t1)) ** 3
    brom = stem(85 + 15 * t1, n1, 6, 0.6) * 0.5
    adem = bp(r.normal(0, 1, n1), 90, 700, 3) * 1.6
    in_ = formant(brom + adem, [(300, 1.0), (650, 0.5)]) * trillen
    in_ *= np.sin(np.pi * np.clip(t1 / 1.15, 0, 1)) ** 0.6 * np.linspace(0.6, 1, n1)
    stil = np.zeros(int(0.22 * SR))
    # uitademen: "pfffiew" - lucht door de lippen, met een heel zacht fluitje dat omlaag glijdt
    n2 = int(0.85 * SR); t2 = np.arange(n2) / SR
    lucht = bp(r.normal(0, 1, n2), 1200, 5200, 2) * 0.55
    fluit = np.sin(2 * np.pi * np.cumsum(1050 - 380 * t2 / 0.85) / SR) * 0.12
    uit = (lucht + fluit) * np.sin(np.pi * t2 / 0.85) ** 1.2
    in_ = in_ / (np.max(np.abs(in_)) + 1e-9)                                              # het snurken hard,
    uit = uit / (np.max(np.abs(uit)) + 1e-9) * 0.3                                        # het uitblazen zacht
    return np.concatenate([in_, stil, uit]) * env(n1 + len(stil) + n2, 0.02, 0.15)


def schrijf(naam, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    x = np.concatenate([np.zeros(int(0.01 * SR)), x, np.zeros(int(0.03 * SR))])
    os.makedirs(UIT, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, naam + '.wav')
        wavfile.write(w, SR, (x * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k',
                        os.path.join(UIT, naam + '.mp3')], check=True)


if __name__ == '__main__':
    import sys
    alleen = sys.argv[1:]
    for naam, f in [('haan', haan), ('kikker', kikker), ('beer', beer), ('schildpad', schildpad), ('yogi', yogi), ('draak', draak), ('stekelwasbeer', stekelwasbeer), ('kusvis', kusvis),
                    ('vliegjes', vliegjes), ('maag', maag), ('water', water), ('snurk', snurk)]:
        if alleen and naam not in alleen: continue
        schrijf(naam, f())
        print('ok', naam)
