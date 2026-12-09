"""geomon_arenamuziek.py (9 dec 2026, Marcel) - de gevechtsmuziek van de Geomon Arena.

In gewone woorden: de muziek wordt hier helemaal met code gemaakt (geen samples, dus vrij te gebruiken, ook commercieel).
E-mineur, 150 slagen per minuut, 32 maten (51 s) die naadloos in een lus doorlopen: een stampende bas in zestienden,
harde drums (basdrum, snare, bekkens), pauken, koperstoten, strijkers en een felle synth-melodie. Spannender en sneller
dan de radarmuziek (geomon_radarmuziek.py): dit is het moment van het gevecht.
Opnieuw maken:  python3 tests/gen/geomon_arenamuziek.py
  -> arena_loop.wav, daarna:  ffmpeg -i arena_loop.wav -c:a libmp3lame -b:a 112k assets/geomon/arena-gevecht.mp3
Vervang je de mp3, zet dan in geomonarena-ui.js het ?v= van arena-gevecht.mp3 een hoger.
"""
import numpy as np
from scipy.signal import butter, lfilter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 44100
BPM = 150
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(11)

def note(n):
    return 440.0 * 2 ** ((n - 69) / 12)

# E-mineur: A = i-VI-VII-i, B = iv-VI-VII-V (V = B groot, voor de spanning)
EM, C, D, AM, B_, G = [52, 55, 59], [48, 52, 55], [50, 54, 57], [45, 48, 52], [47, 51, 54], [43, 47, 50]
A = [EM, C, D, EM]
B = [AM, C, D, B_]
SECTIONS = ["I", "A", "A", "B", "A", "B", "B", "A"]          # I = intro (A-akkoorden, kaal)
CHORDS = [c for s in SECTIONS for c in (B if s == "B" else A)]
NBARS = len(CHORDS)
LOOP = int(NBARS * BAR * SR)
TAIL = int(3 * SR)
out = {k: np.zeros(LOOP + TAIL) for k in ["pad", "bass", "lead", "drums", "brass", "timp"]}

def put(track, t, sig):
    i = int(t * SR)
    j = min(i + len(sig), len(out[track]))
    out[track][i:j] += sig[: j - i]

def env_adsr(n, a, d, s, r):
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    e = np.ones(n) * s
    if a:
        e[:a] = np.linspace(0, 1, a)
    e[a:a + d] = np.linspace(1, s, len(e[a:a + d]))
    if r:
        e[-r:] *= np.linspace(1, 0, r)
    return e

def saw(f, n, detune=0.0):
    t = np.arange(n) / SR
    ph = (f * (1 + detune)) * t + rng.random()
    return 2 * (ph % 1) - 1

def square(f, n, duty=0.5):
    t = np.arange(n) / SR
    ph = (f * t + rng.random()) % 1
    return np.where(ph < duty, 1.0, -1.0)

def lp(sig, fc, order=2):
    sos = butter(order, min(fc, SR / 2 - 100) / (SR / 2), "low", output="sos")
    return sosfilt(sos, sig)

# ---------- strijkers ----------
for b, ch in enumerate(CHORDS):
    n = int(BAR * SR * 1.1)
    sig = np.zeros(n)
    for m in ch + [ch[0] + 12]:
        for dt in (-0.005, 0.0, 0.004):
            sig += saw(note(m + 12), n, dt)
    sig = lp(sig, 1800) * env_adsr(n, 0.08, 0.2, 0.8, 0.3)
    put("pad", b * BAR, sig * 0.035)

# ---------- bas: zestienden, met een filter dat bij elke noot opengaat ----------
for b, ch in enumerate(CHORDS):
    root = ch[0] - 24
    pattern = [0, 0, 0, 0, 0, 0, 12, 0, 0, 0, 0, 0, 7, 0, 10, 12] if SECTIONS[b // 4] != "I" else [0] * 16
    for k, iv in enumerate(pattern):
        n = int(BEAT / 4 * SR * 0.9)
        f = note(root + iv)
        t = np.arange(n) / SR
        s = saw(f, n) + 0.5 * square(f / 2, n)
        fenv = 250 + 1800 * np.exp(-t * 30)
        y = np.zeros(n)
        zi = np.zeros(2)
        for s0 in range(0, n, 256):
            bb, aa = butter(2, fenv[s0] / (SR / 2))
            y[s0:s0 + 256], zi = lfilter(bb, aa, s[s0:s0 + 256], zi=zi)
        y *= env_adsr(n, 0.002, 0.05, 0.7, 0.02)
        acc = 1.0 if k % 4 == 0 else 0.7
        put("bass", b * BAR + k * BEAT / 4, y * 0.2 * acc)

# ---------- melodie (felle synth, twee zaagtanden) ----------
MEL_A = [
    [(64, 0.5), (None, 0.5), (64, 0.5), (67, 0.5), (71, 1), (69, 0.5), (67, 0.5)],
    [(72, 1.5), (71, 0.5), (67, 1), (64, 1)],
    [(74, 0.5), (None, 0.5), (74, 0.5), (72, 0.5), (71, 1), (69, 1)],
    [(71, 3), (None, 1)],
]
MEL_A2 = [
    [(64, 0.5), (None, 0.5), (64, 0.5), (67, 0.5), (71, 1), (76, 1)],
    [(76, 1), (74, 0.5), (72, 0.5), (71, 1), (67, 1)],
    [(69, 0.5), (71, 0.5), (72, 0.5), (74, 0.5), (78, 1), (74, 1)],
    [(76, 3), (None, 1)],
]
MEL_B = [
    [(69, 1), (72, 1), (76, 1.5), (74, 0.5)],
    [(72, 1), (71, 1), (67, 2)],
    [(74, 1), (78, 1), (81, 1.5), (79, 0.5)],
    [(78, 2), (75, 1), (71, 1)],
]
plan_a = [MEL_A, MEL_A2]
LEAD = []
ai = 0
for s in SECTIONS:
    if s == "I":
        LEAD.append(None)
    elif s == "A":
        LEAD.append(plan_a[ai % 2]); ai += 1
    else:
        LEAD.append(MEL_B)

def lead_tone(f, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.005 * np.sin(2 * np.pi * 6 * t) * np.clip((t - 0.2) * 4, 0, 1)
    ph = np.cumsum(f * vib) / SR
    s = (2 * (ph % 1) - 1) + (2 * ((ph * 1.006) % 1) - 1) + 0.4 * np.where((ph * 0.5) % 1 < 0.5, 1, -1)
    s = lp(s, 3200)
    return s * env_adsr(n, 0.01, 0.1, 0.75, min(0.08, dur * 0.3))

for si, mel in enumerate(LEAD):
    if mel is None:
        continue
    for bi, bar in enumerate(mel):
        t0 = (si * 4 + bi) * BAR
        for m, beats in bar:
            if m is not None:
                put("lead", t0, lead_tone(note(m), beats * BEAT * 0.95) * 0.07)
            t0 += beats * BEAT

# ---------- koperstoten ----------
for b, ch in enumerate(CHORDS):
    if SECTIONS[b // 4] == "I":
        continue
    hits = (0, 1.5, 3) if SECTIONS[b // 4] == "B" else (0,)
    for beat in hits:
        n = int(BEAT * 0.7 * SR)
        sig = np.zeros(n)
        for m in ch + [ch[0] + 12]:
            for dt in (-0.004, 0.004):
                sig += saw(note(m), n, dt)
        t = np.arange(n) / SR
        y = lp(sig, 3000) * np.exp(-t * 6) * env_adsr(n, 0.01, 0.05, 1, 0.04)
        put("brass", b * BAR + beat * BEAT, y * 0.045)

# ---------- drums ----------
def kick(dur=0.35):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 35)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + lp(rng.normal(0, 1, n), 3000) * np.exp(-t * 120) * 0.3

def snare(dur=0.22):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = sosfilt(butter(2, [1500 / (SR / 2), 10000 / (SR / 2)], "band", output="sos"), rng.normal(0, 1, n))
    return nz * np.exp(-t * 16) * 0.9 + np.sin(2 * np.pi * 200 * t) * np.exp(-t * 28) * 0.5

def hat(dur=0.05):
    n = int(dur * SR); t = np.arange(n) / SR
    return sosfilt(butter(2, 8000 / (SR / 2), "high", output="sos"), rng.normal(0, 1, n)) * np.exp(-t * 70)

def crash(dur=1.6):
    n = int(dur * SR); t = np.arange(n) / SR
    return sosfilt(butter(2, 5000 / (SR / 2), "high", output="sos"), rng.normal(0, 1, n)) * np.exp(-t * 2.5)

def timp(f, dur=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 1.5 * t)) * np.exp(-t * 4) * (1 - np.exp(-t * 400))

KI, SN, HH, CR = kick(), snare(), hat(), crash()
for b in range(NBARS):
    t0 = b * BAR
    sec = SECTIONS[b // 4]
    if sec == "I":
        # intro: pauken die aanzwellen
        for beat in (0, 1, 2, 3):
            put("timp", t0 + beat * BEAT, timp(note(CHORDS[b][0] - 24)) * (0.15 + 0.05 * (b % 4)))
        if b == 3:
            for k in range(8):
                put("drums", t0 + (2 + k / 4) * BEAT, SN * (0.06 + 0.03 * k))
        continue
    for beat in (0, 1.5, 2, 2.75) if sec == "B" else (0, 1.5, 2):
        put("drums", t0 + beat * BEAT, KI * 0.5)
    for beat in (1, 3):
        put("drums", t0 + beat * BEAT, SN * 0.28)
    for k in range(8):
        put("drums", t0 + k * BEAT / 2, HH * (0.08 if k % 2 else 0.05))
    if b % 4 == 0:
        put("drums", t0, CR * 0.12)
        put("timp", t0, timp(note(CHORDS[b][0] - 24)) * 0.25)
    if b % 4 == 3:
        for k in range(4):
            put("drums", t0 + (3 + k / 4) * BEAT, SN * (0.1 + 0.05 * k))

# ---------- mix ----------
def reverb(x, decay=1.8, mix=0.2):
    n = int(decay * SR); t = np.arange(n) / SR
    ir = lp(rng.normal(0, 1, n) * np.exp(-t * 6.9 / decay), 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    return x * (1 - mix) + fftconvolve(x, ir)[: len(x)] * mix

def stereo(x, pan):
    return np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1)

mix = (
    stereo(reverb(out["pad"], 2.5, 0.35), 0.0)
    + stereo(out["bass"], 0.0)
    + stereo(reverb(out["lead"], 1.8, 0.25), 0.1)
    + stereo(reverb(out["brass"], 1.8, 0.3), -0.3)
    + stereo(reverb(out["timp"], 2.0, 0.3), 0.0)
    + stereo(reverb(out["drums"], 1.0, 0.12), 0.0)
)
loop = mix[:LOOP].copy()
loop[: mix.shape[0] - LOOP] += mix[LOOP:]       # de staart over het begin: een naadloze lus
loop /= np.max(np.abs(loop)) / 0.89
loop = np.tanh(loop * 1.2) / np.tanh(1.2)
wavfile.write("arena_loop.wav", SR, (loop * 32767).astype(np.int16))
print("seconds:", LOOP / SR)
