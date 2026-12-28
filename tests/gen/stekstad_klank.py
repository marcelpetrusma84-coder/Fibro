"""stekstad_klank.py (28 dec 2026, Marcel) - het gereedschap voor de muziek en de geluiden van Stekstad.

Alles wordt met code gemaakt (geen opnames of samples), dus vrij te gebruiken, ook commercieel. De muziek staat in
stekstad_muziek.py en de geluiden van de stad in stekstad_geluiden.py; die gebruiken allebei dit bestand.
"""
import os, subprocess, tempfile, re
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
from scipy.io import wavfile

SR = 44100
UIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'stekstad')
NOOT = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def hz(n):
    """'A4', 'Bb3', 'F#5' of een midi-nummer -> trillingen per seconde"""
    if isinstance(n, str):
        m = re.match(r'([A-G])([#b]?)(-?\d)$', n)
        n = NOOT[m[1]] + (m[2] == '#') - (m[2] == 'b') + 12 * (int(m[3]) + 1)
    return 440.0 * 2 ** ((n - 69) / 12)


def tijd(d): return np.arange(int(d * SR)) / SR


def filt(x, f, soort='low', orde=2):
    f = np.clip(np.asarray(f, float), 20, SR / 2 - 200)
    return sosfilt(butter(orde, f / (SR / 2), soort, output='sos'), x)


def randen(x, aan=0.005, af=0.02):
    x = x.copy(); a, b = min(len(x), int(aan * SR)), min(len(x), int(af * SR))
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b)
    return x


class Lus:
    """Een stuk dat precies rond loopt: wat over het einde heen klinkt, komt vooraan terug."""
    def __init__(self, duur, zaad=1):
        self.n = int(round(duur * SR)); self.droog = np.zeros((self.n, 2)); self.nat = np.zeros((self.n, 2)); self.rng = np.random.default_rng(zaad)

    def leg(self, t, x, luid=1.0, pan=0.0, galm=0.25):
        i = np.arange(len(x)) + int(round(t * SR)); i %= self.n
        lr = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * luid * 1.2
        np.add.at(self.droog, i, lr)
        if galm: np.add.at(self.nat, i, lr * galm)

    def klaar(self, zaal=1.6, helder=4500):
        m = min(self.n, int(zaal * 1.5 * SR)); t = np.arange(m) / SR; uit = self.droog.copy()
        for k in (0, 1):
            ir = np.zeros(self.n); r = filt(self.rng.standard_normal(m), helder); r = filt(r, 180, 'high')
            r *= np.exp(-6.9 * t / zaal); r[:int(0.012 * SR)] = 0; ir[:m] = r / np.sqrt(np.sum(r ** 2))
            uit[:, k] += np.fft.irfft(np.fft.rfft(self.nat[:, k]) * np.fft.rfft(ir), self.n)
        return uit


def bewaar(naam, x, kbps, piek=0.8, rms=None, rond=0.0):
    """rond = zoveel seconden van het einde vooraan en van het begin achteraan: dan hoor je de naad niet (het spel
    speelt van rond tot rond + de lengte), hoe een browser ook met de stilte in een mp3 omgaat."""
    x = x - x.mean(0)
    g = piek / np.max(np.abs(x))
    if rms: g = min(rms / np.sqrt(np.mean(x ** 2)), 4 * g)
    x = np.tanh(x * g) if rms else x * g
    if rond:
        k = int(rond * SR); x = np.concatenate([x[-k:], x, x[:k]])
    os.makedirs(UIT, exist_ok=True); f = os.path.join(UIT, naam + '.mp3')
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'a.wav'); wavfile.write(w, SR, (np.clip(x, -1, 1) * 32000).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', '%dk' % kbps, '-map_metadata', '-1', f], check=True)
    print('%-22s %5.1f s  %4d kB  piek %.2f  gemiddeld %.3f' % (naam, len(x) / SR, os.path.getsize(f) // 1000, np.max(np.abs(x)), np.sqrt(np.mean(x ** 2))))
