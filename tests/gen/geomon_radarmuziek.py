"""geomon_radarmuziek.py (9 dec 2026, Marcel) - de avontuurlijke muziek van de Geomon-radar.

In gewone woorden: de muziek wordt hier helemaal met code gemaakt (geen samples, dus vrij te gebruiken, ook commercieel).
D-mineur, 112 slagen per minuut, 32 maten (69 s) die naadloos in een lus doorlopen: galopperende bas, taiko-trommels,
getokkelde loopjes, strijkers, een hoorn/fluit-melodie en koperstoten in het B-deel.
Opnieuw maken:  python3 tests/gen/geomon_radarmuziek.py
  -> radar_loop.wav, daarna:  ffmpeg -i radar_loop.wav -c:a libmp3lame -b:a 112k assets/geomon/radar-avontuur.mp3
Vervang je de mp3, zet dan in geomonradarscherm.js het ?v= van radar-avontuur.mp3 een hoger.
"""
import numpy as np
from scipy.signal import butter, lfilter, sosfilt
from scipy.io import wavfile

SR = 44100
BPM = 112
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)

def note(n):  # midi -> hz
    return 440.0 * 2 ** ((n - 69) / 12)

# D minor adventure: A (i-VI-III-VII) x2, B (iv-i-VI-V) x2
A = [("Dm", [50, 53, 57]), ("Bb", [46, 50, 53]), ("F", [41, 45, 48]), ("C", [48, 52, 55])]
B = [("Gm", [43, 46, 50]), ("Dm", [50, 53, 57]), ("Bb", [46, 50, 53]), ("A", [45, 49, 52])]
SECTIONS = [A, A, B, B, A, A, B, B]           # 32 bars
CHORDS = [c for sec in SECTIONS for c in sec]
NBARS = len(CHORDS)
LOOP = int(NBARS * BAR * SR)
TAIL = int(4 * SR)
out = {k: np.zeros(LOOP + TAIL) for k in ["pad", "bass", "arp", "lead", "drums", "brass"]}

def put(track, t, sig):
    i = int(t * SR)
    j = min(i + len(sig), len(out[track]))
    out[track][i:j] += sig[: j - i]

def env_adsr(n, a, d, s, r, sr=SR):
    a, d, r = int(a * sr), int(d * sr), int(r * sr)
    e = np.ones(n) * s
    e[:a] = np.linspace(0, 1, a) if a else e[:a]
    e[a:a + d] = np.linspace(1, s, len(e[a:a + d]))
    if r:
        e[-r:] *= np.linspace(1, 0, r)
    return e

def saw(f, n, detune=0.0):
    t = np.arange(n) / SR
    ph = (f * (1 + detune)) * t + rng.random()
    return 2 * (ph % 1) - 1

def lp(sig, fc, order=2):
    sos = butter(order, min(fc, SR / 2 - 100) / (SR / 2), "low", output="sos")
    return sosfilt(sos, sig)

# ---------- strings pad ----------
for b, (_, ch) in enumerate(CHORDS):
    n = int(BAR * SR * 1.15)
    sig = np.zeros(n)
    for m in ch + [ch[0] + 12]:
        for dt in (-0.004, 0.0, 0.005):
            sig += saw(note(m), n, dt)
    sig = lp(sig, 1400) * env_adsr(n, 0.35, 0.2, 0.85, 0.5)
    put("pad", b * BAR, sig * 0.05)

# ---------- bass ostinato (8ths, gallop) ----------
for b, (_, ch) in enumerate(CHORDS):
    root = ch[0] - 12 if ch[0] > 44 else ch[0]
    root -= 12
    pattern = [0, 0, 12, 0, 0, 0, 7, 0]
    for k, iv in enumerate(pattern):
        n = int(BEAT / 2 * SR * 0.95)
        f = note(root + iv)
        t = np.arange(n) / SR
        s = saw(f, n) + 0.6 * np.sin(2 * np.pi * f / 2 * t)
        fenv = 300 + 1200 * np.exp(-t * 18)
        # simple time-varying lowpass via short blocks
        y = np.zeros(n)
        blk = 256
        zi = None
        for s0 in range(0, n, blk):
            bb, aa = butter(2, fenv[s0] / (SR / 2))
            if zi is None:
                zi = np.zeros(2)
            y[s0:s0 + blk], zi = lfilter(bb, aa, s[s0:s0 + blk], zi=zi)
        y *= env_adsr(n, 0.004, 0.1, 0.6, 0.03)
        acc = 1.0 if k in (0, 3, 6) else 0.7
        put("bass", b * BAR + k * BEAT / 2, y * 0.22 * acc)

# ---------- plucked arpeggio (Karplus-Strong) ----------
def pluck(f, dur, bright=0.5):
    n = int(dur * SR)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    buf = lp(buf, 2000 + 6000 * bright, 1)
    y = np.zeros(n)
    for i in range(n):
        y[i] = buf[i % p]
        buf[i % p] = 0.497 * (buf[i % p] + buf[(i + 1) % p])
    return y

arp_cache = {}
ARP = [0, 1, 2, 3, 2, 1, 0, 2, 1, 2, 3, 2, 1, 3, 2, 1]
for b, (_, ch) in enumerate(CHORDS):
    if b < 4:  # intro: no arp for the first 4 bars
        continue
    tones = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24]
    for k, idx in enumerate(ARP):
        m = tones[idx]
        if m not in arp_cache:
            arp_cache[m] = pluck(note(m), 0.6)
        vel = 1.0 if k % 4 == 0 else 0.65
        put("arp", b * BAR + k * BEAT / 4, arp_cache[m] * 0.16 * vel)

# ---------- lead melody (horn/flute hybrid) ----------
# (midi, beats) per bar group; None = rest. Two phrases for A, one for B.
MEL_A = [
    [(62, 1.5), (65, 0.5), (69, 2)],
    [(70, 1.5), (69, 0.5), (65, 2)],
    [(67, 1), (69, 1), (72, 1.5), (70, 0.5)],
    [(69, 3), (None, 1)],
]
MEL_A2 = [
    [(62, 1.5), (65, 0.5), (69, 1.5), (74, 0.5)],
    [(72, 1.5), (70, 0.5), (69, 1), (65, 1)],
    [(67, 1), (65, 0.5), (64, 0.5), (65, 1), (67, 1)],
    [(64, 3), (None, 1)],
]
MEL_B = [
    [(67, 1.5), (70, 0.5), (74, 2)],
    [(74, 1), (72, 1), (69, 2)],
    [(70, 1), (72, 1), (74, 1.5), (77, 0.5)],
    [(76, 2), (73, 2)],
]
MEL_B2 = [
    [(74, 1.5), (72, 0.5), (70, 1), (74, 1)],
    [(77, 2), (74, 1), (72, 1)],
    [(70, 1.5), (69, 0.5), (67, 1), (70, 1)],
    [(69, 4)],
]
LEAD_PLAN = [None, MEL_A2, MEL_B, MEL_B2, MEL_A, MEL_A2, MEL_B, MEL_B2]  # per 4-bar section

def lead_tone(f, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.25) * 3, 0, 1)
    ph = np.cumsum(f * vib) / SR
    s = (2 * (ph % 1) - 1) * 0.5 + np.sin(2 * np.pi * ph) * 0.8 + 0.25 * np.sin(4 * np.pi * ph)
    s += rng.normal(0, 0.015, n)  # breath
    s = lp(s, 2600)
    return s * env_adsr(n, 0.05, 0.15, 0.8, min(0.12, dur * 0.4))

for si, mel in enumerate(LEAD_PLAN):
    if mel is None:
        continue
    for bi, bar in enumerate(mel):
        t0 = (si * 4 + bi) * BAR
        for m, beats in bar:
            if m is not None:
                put("lead", t0, lead_tone(note(m), beats * BEAT * 0.98) * 0.16)
            t0 += beats * BEAT

# ---------- brass stabs on B sections ----------
for b, (_, ch) in enumerate(CHORDS):
    sec = b // 4
    if SECTIONS[sec] is not B:
        continue
    for beat in (0, 2.5):
        n = int(BEAT * 0.9 * SR)
        sig = np.zeros(n)
        for m in ch:
            for dt in (-0.003, 0.003):
                sig += saw(note(m), n, dt)
        t = np.arange(n) / SR
        y = lp(sig, 2500) * np.exp(-t * 5) * env_adsr(n, 0.02, 0.05, 1, 0.05)
        put("brass", b * BAR + beat * BEAT, y * 0.06)

# ---------- drums: taiko, snare, shaker ----------
def taiko(dur=0.6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 55 + 60 * np.exp(-t * 25)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)
    skin = lp(rng.normal(0, 1, n), 800) * np.exp(-t * 30) * 0.5
    return (body + skin)

def snare(dur=0.25):
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = rng.normal(0, 1, n)
    nz = sosfilt(butter(2, [1500 / (SR / 2), 9000 / (SR / 2)], "band", output="sos"), nz)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30)
    return (nz * np.exp(-t * 18) * 0.8 + tone * 0.5)

def shaker(dur=0.08):
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = sosfilt(butter(2, 6000 / (SR / 2), "high", output="sos"), rng.normal(0, 1, n))
    return nz * np.sin(np.pi * t / dur) ** 2

TK, SN = taiko(), snare()
for b in range(NBARS):
    t0 = b * BAR
    intro = b < 4
    for beat in ([0, 2.5] if intro else [0, 0.75, 2, 2.5, 3.5]):
        put("drums", t0 + beat * BEAT, TK * (0.35 if beat in (0, 2) else 0.22))
    if not intro:
        for beat in (1, 3):
            put("drums", t0 + beat * BEAT, SN * 0.18)
        for k in range(8):
            put("drums", t0 + k * BEAT / 2, shaker() * (0.06 if k % 2 else 0.035))
    # fill at end of every 8 bars
    if b % 8 == 7:
        for k in range(4):
            put("drums", t0 + (3 + k / 4) * BEAT, SN * (0.08 + 0.04 * k))

# ---------- mix + reverb ----------
def reverb(x, decay=2.2, mix=0.25):
    n = int(decay * SR)
    t = np.arange(n) / SR
    ir = rng.normal(0, 1, n) * np.exp(-t * 6.9 / decay)
    ir = lp(ir, 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    from scipy.signal import fftconvolve
    wet = fftconvolve(x, ir)[: len(x)]
    return x * (1 - mix) + wet * mix

def stereo(x, pan):  # pan -1..1
    l = np.cos((pan + 1) * np.pi / 4)
    r = np.sin((pan + 1) * np.pi / 4)
    return np.stack([x * l, x * r], 1)

mix = (
    stereo(reverb(out["pad"], 3.0, 0.4), 0.0)
    + stereo(out["bass"], 0.0)
    + stereo(reverb(out["arp"], 1.8, 0.3), 0.35)
    + stereo(reverb(out["lead"], 2.5, 0.3), -0.1)
    + stereo(reverb(out["brass"], 2.0, 0.3), -0.35)
    + stereo(reverb(out["drums"], 1.2, 0.15), 0.0)
)
# wrap the tail onto the start -> seamless loop
loop = mix[:LOOP].copy()
loop[: mix.shape[0] - LOOP] += mix[LOOP:]
loop /= np.max(np.abs(loop)) / 0.89
loop = np.tanh(loop * 1.1) / np.tanh(1.1)
wavfile.write("radar_loop.wav", SR, (loop * 32767).astype(np.int16))
print("seconds:", LOOP / SR)
