#!/usr/bin/env python3
"""
AI: THE LAST COMMAND — original score + sound design + dialogue mix.

Everything here is synthesized from scratch (numpy/scipy), except the three
dialogue lines, which were generated with ElevenLabs text-to-speech and are
stored in audio/voice/. All timing comes from src/timeline.js, the same file
the picture uses, so sound and picture cannot drift apart.

Outputs
  audio/master.wav             48 kHz / 24-bit stereo master (git-ignored)
  audio/master.m4a             AAC 256 kb/s for the preview player + MP4
  src/generated/voice_env.js   dialogue amplitude envelope (drives lip-sync
                               of the hologram and the on-screen waveforms)

usage:  python3 audio/build_audio.py
"""
import json, os, re, subprocess, sys
import numpy as np
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000

# ---------------------------------------------------------------- timeline
src = open(os.path.join(ROOT, 'src', 'timeline.js'), encoding='utf-8').read()
TL = json.loads(re.search(r'/\*JSON-BEGIN\*/(.*)/\*JSON-END\*/', src, re.S).group(1))
DUR = TL['duration']
C = TL['cues']
N = int(DUR * SR)
rng = np.random.default_rng(2049)

mix_music = np.zeros((N, 2))
mix_sfx = np.zeros((N, 2))
mix_voice = np.zeros((N, 2))


# ---------------------------------------------------------------- helpers
def tt(d):
    return np.arange(int(d * SR)) / SR

def add(bus, start, sig, gain=1.0, pan=0.0):
    """mono or stereo signal into a bus at time `start` (seconds)."""
    i = int(start * SR)
    if i >= N or len(sig) == 0:
        return
    if sig.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * l * 1.414, sig * r * 1.414], axis=1)
    j = min(N, i + len(sig))
    if i < 0:
        sig = sig[-i:]; i = 0
    bus[i:j] += sig[: j - i] * gain

def sos(kind, f, order=2):
    return signal.butter(order, f, btype=kind, fs=SR, output='sos')

def lp(x, f, o=2): return signal.sosfilt(sos('low', f, o), x, axis=0)
def hp(x, f, o=2): return signal.sosfilt(sos('high', f, o), x, axis=0)
def bp(x, lo, hi, o=2): return signal.sosfilt(sos('band', [lo, hi], o), x, axis=0)

def osc(freq, d, kind='sin', phase=0.0):
    n = int(d * SR)
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,)) if np.ndim(freq) == 0 else np.asarray(freq)[:n]
    ph = 2 * np.pi * np.cumsum(f) / SR + phase
    if kind == 'sin': return np.sin(ph)
    if kind == 'saw': return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if kind == 'sqr': return np.sign(np.sin(ph))
    if kind == 'tri': return 2 * np.abs(2 * ((ph / (2 * np.pi)) % 1) - 1) - 1

def env(d, a=0.01, r=0.3, curve=3.0):
    t = tt(d)
    e = np.minimum(1, t / max(a, 1e-4))
    rel = np.clip((d - t) / max(r, 1e-4), 0, 1) ** (1 / curve) if r > 0 else 1
    return e * rel

def decay(d, k):
    return np.exp(-tt(d) * k)

def noise(d):
    return rng.standard_normal(int(d * SR))

def mtof(m): return 440 * 2 ** ((m - 69) / 12)

def reverb_ir(d=2.5, k=2.2, bright=6000, seed=1):
    r = np.random.default_rng(seed)
    n = int(d * SR)
    ir = np.stack([r.standard_normal(n), r.standard_normal(n)], 1) * np.exp(-np.arange(n) / SR * k)[:, None]
    ir = lp(ir, bright)
    ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))[:, None]
    return ir / np.sqrt(np.sum(ir ** 2) / 2)

def reverb(x, ir, wet=0.3):
    if x.ndim == 1: x = np.stack([x, x], 1)
    y = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)
    return x * (1 - wet) + y * wet * 0.35

def fade(x, fi=0.01, fo=0.05):
    n = len(x); a, b = int(fi * SR), int(fo * SR)
    g = np.ones(n)
    if a: g[:a] = np.linspace(0, 1, a)
    if b: g[-b:] = np.minimum(g[-b:], np.linspace(1, 0, b))
    return x * (g[:, None] if x.ndim == 2 else g)

def pad_chord(notes, d, bright=1200, det=0.25, seed=0):
    out = np.zeros((int(d * SR), 2))
    for i, m in enumerate(notes):
        for k, dt in enumerate([-det, 0, det]):
            f = mtof(m + dt * 0.1)
            s = osc(f, d, 'saw', phase=seed + i * 1.3 + k)
            out[:, k % 2] += s
            out[:, (k + 1) % 2] += s * 0.4
    return lp(out, bright) / (len(notes) * 3)

# ---------------------------------------------------------------- SFX palette
def whoosh(d, f0=300, f1=3000, gain=1.0):
    n = noise(d)
    e = np.sin(np.linspace(0, np.pi, len(n))) ** 2
    f = np.geomspace(f0, f1, 8)
    out = np.zeros_like(n)
    seg = len(n) // 8
    for i in range(8):
        out[i * seg:(i + 1) * seg] = bp(n, f[i] * 0.6, f[i] * 1.4)[i * seg:(i + 1) * seg]
    return out * e * gain

def boom(d=2.5, f0=70, f1=28, noise_amt=0.5, lp_f=900):
    f = np.geomspace(f0, f1, int(d * SR))
    s = osc(f, d) * decay(d, 2.2)
    n = lp(noise(d), lp_f) * decay(d, 5) * noise_amt
    return np.tanh((s + n) * 1.6)

def impact_metal(d=1.2, base=180, seed=0):
    r = np.random.default_rng(seed)
    out = np.zeros(int(d * SR))
    for k in range(7):
        f = base * (1 + k * 1.37 + r.random() * 0.3)
        out += osc(f, d) * decay(d, 6 + k * 3) / (k + 1)
    out += hp(noise(d), 2000) * decay(d, 40) * 0.6
    return out

def click(d=0.03):
    return hp(noise(d), 1500) * decay(d, 120)

def static_burst(d=0.25):
    n = noise(d)
    gate = (np.random.default_rng(int(d * 1e4)).random(int(d * 200)) > 0.3).repeat(int(SR / 200) + 1)[: len(n)]
    return bp(n, 800, 7000) * gate * env(d, 0.002, 0.05)

def glitch(d=0.35, seed=0):
    r = np.random.default_rng(seed)
    out = np.zeros(int(d * SR)); i = 0
    while i < len(out):
        L = int(r.uniform(0.008, 0.05) * SR)
        kind = r.integers(4)
        if kind == 0: chunk = osc(r.uniform(200, 4000), L / SR, 'sqr') * 0.5
        elif kind == 1: chunk = noise(L / SR) * 0.4
        elif kind == 2: chunk = np.zeros(L)
        else: chunk = osc(np.geomspace(r.uniform(2000, 6000), 100, L), L / SR, 'saw') * 0.4
        m = min(len(chunk), len(out) - i); out[i:i + m] = chunk[:m]; i += L
    return np.round(out * 6) / 6 * env(d, 0.002, 0.05)

def heartbeat(d=0.5):
    def thump(f, a):
        dd = 0.22
        return osc(np.geomspace(f, f * 0.55, int(dd * SR)), dd) * decay(dd, 22) * a
    out = np.zeros(int(d * SR))
    a = thump(62, 1.0); out[: len(a)] += a
    b = thump(54, 0.7); s = int(0.17 * SR); out[s:s + len(b)] += b[: len(out) - s]
    return lp(out, 160)

def footstep(seed):
    d = 0.9
    th = osc(np.geomspace(90, 30, int(d * SR)), d) * decay(d, 9)
    cl = impact_metal(0.5, 140 + seed % 3 * 20, seed) * 0.35
    out = th.copy(); out[: len(cl)] += cl
    out += lp(noise(d), 400) * decay(d, 14) * 0.5
    return np.tanh(out * 1.5)

def servo(d=0.6, f0=300, f1=900):
    f = np.geomspace(f0, f1, int(d * SR))
    return (osc(f, d, 'saw') * 0.4 + osc(f * 2.01, d) * 0.3) * env(d, 0.05, 0.15) * 0.5

def drip():
    d = 0.12
    return osc(np.geomspace(1800, 900, int(d * SR)), d) * decay(d, 45)

# ================================================================ MUSIC
IR_BIG = reverb_ir(4.0, 1.3, 5000, seed=3)
IR_MED = reverb_ir(2.2, 2.4, 7000, seed=5)
IR_ROOM = reverb_ir(0.9, 6.0, 6000, seed=7)

# --- Act 1 (0–9): wonder. D major add9 pad, shimmer, gentle plucks
d = 9.6
pad = pad_chord([50, 57, 62, 64, 66, 69], d, bright=1600)
pad *= (np.minimum(1, tt(d) / 1.6) * np.clip((9.25 - tt(d)) / 0.25, 0, 1))[:, None]
add(mix_music, 0.0, pad, 0.55)
sh = (osc(mtof(86), 6.5) + osc(mtof(81) * 1.003, 6.5) * 0.7 + osc(mtof(90), 6.5) * 0.4) * 0.08
sh *= np.minimum(1, tt(6.5) / 0.4) * np.clip((6.5 - tt(6.5)) / 1.0, 0, 1) * (0.6 + 0.4 * np.sin(tt(6.5) * 9))
add(mix_music, C['coreIgnite'] - 0.4, reverb(sh, IR_BIG, 0.6), 0.6)
# plucked arpeggio in the perfect world (D major pentatonic)
notes = [74, 78, 81, 83, 86, 83, 81, 78, 74, 76, 81, 86]
for i, m in enumerate(notes):
    p = (osc(mtof(m), 1.2, 'tri') * 0.6 + osc(mtof(m) * 2, 1.2) * 0.2) * decay(1.2, 5)
    add(mix_music, 6.0 + i * 0.25, reverb(p, IR_MED, 0.5), 0.10, pan=np.sin(i))

# --- Act 2 (12–24): threat. Ostinato in D minor, 120 bpm 8ths, sub pulses
bpm8 = 0.25
seq = [38, 38, 50, 38, 41, 38, 50, 45]
t0, t1 = 12.0, 24.0
k = 0
while t0 + k * bpm8 < t1:
    tk = t0 + k * bpm8
    prog = (tk - t0) / (t1 - t0)
    m = seq[k % len(seq)] + (0 if tk < 18 else -2 if tk < 21 else 1)
    dn = 0.24
    s = osc(mtof(m), dn, 'saw') + osc(mtof(m) * 1.005, dn, 'saw')
    s = lp(s, 300 + 2600 * prog) * env(dn, 0.004, 0.12)
    add(mix_music, tk, s, 0.10 + 0.10 * prog, pan=0.25 * np.sin(k))
    if k % 4 == 0:
        sub = osc(mtof(m - 12), 0.45) * decay(0.45, 6)
        add(mix_music, tk, sub, 0.35 + 0.25 * prog)
    if tk >= 15 and k % 2 == 1:
        add(mix_sfx, tk, hp(noise(0.05), 6000) * decay(0.05, 80), 0.05 + 0.06 * prog, pan=0.4)
    k += 1
# dark pad under act 2
dk = pad_chord([38, 45, 50, 53, 56], 12.5, bright=700, seed=9)
dk *= (np.minimum(1, tt(12.5) / 2.5) * np.clip((12.5 - tt(12.5)) / 0.4, 0, 1))[:, None]
add(mix_music, 11.8, dk, 0.45)
# BRAAMs: revolution + message
def braam(d, m=26, open_t=0.6):
    s = pad_chord([m, m + 12, m + 19, m + 24], d, bright=200)
    cutoff = np.minimum(1, tt(d) / open_t)
    out = np.zeros_like(s)
    for c in range(2):
        out[:, c] = signal.sosfilt(sos('low', 2200), s[:, c] * (0.3 + 0.7 * cutoff))
    return np.tanh(out * 4) * env(d, 0.08, d * 0.6, 1.5)[:, None]
add(mix_music, 18.0, braam(3.0, 26, 2.5), 0.22)
add(mix_music, 21.0, braam(3.0, 26, 0.3), 0.42)
add(mix_music, 26.85, reverb(braam(4.3, 24, 2.2), IR_BIG, 0.4), 0.38)

# --- Act 3 (31–35): tension riser into hard silence
d = 4.0
rise = np.zeros(int(d * SR))
for i, base in enumerate([74, 75, 79, 80]):
    rise += osc(mtof(base) * np.geomspace(1, 1.12, int(d * SR)), d, 'saw') * 0.25
rise = lp(rise, 2500) * (tt(d) / d) ** 2.2
rise = fade(rise, 0.3, 0.004)
add(mix_music, 31.0, reverb(rise, IR_MED, 0.3), 0.20)

# --- Act 4 (35.7–): eye opens, final impact, silence
d = 1.6
eye = osc(np.geomspace(60, 120, int(d * SR)), d, 'saw') * 0.3 + osc(np.geomspace(2000, 5200, int(d * SR)), d) * 0.04
eye = lp(eye, 1400) * env(d, 0.8, 0.3)
add(mix_music, C['eyeOpen'], reverb(eye, IR_BIG, 0.5), 0.5)
fin = boom(4.0, 75, 22, 0.8, 1500)
fin_st = reverb(fin, IR_BIG, 0.55)
fin_st *= np.clip((tt(4.0) - 0) / 0.001, 0, 1)[:, None]
fin_st = fade(fin_st, 0.001, 1.2)
add(mix_music, C['finalImpact'], fin_st, 1.0)
add(mix_music, C['finalImpact'], reverb(impact_metal(2.0, 95, 77), IR_BIG, 0.6), 0.35)

# ================================================================ SFX
# S1 — orbit, ships, cloud punch, city
add(mix_sfx, 0.0, lp(noise(3.2), 250) * env(3.2, 1.0, 0.5), 0.18)
for st, pan in [(0.35, -0.6), (0.75, 0.6)]:
    w = whoosh(0.9, 400, 1800) * 0.6
    add(mix_sfx, st, w, 0.25, pan)
add(mix_sfx, C['earthWhoosh'] - 0.45, whoosh(1.2, 200, 6000), 0.55)
city = bp(noise(2.0), 200, 3000) * env(2.0, 0.4, 0.4) * 0.3
add(mix_sfx, 1.6, city, 0.35)
for i in range(4):
    add(mix_sfx, 1.8 + i * 0.32, whoosh(0.5, 800, 3000), 0.12, pan=(-1) ** i * 0.7)

# S2 — core ignition
add(mix_sfx, 3.0, servo(0.6, 80, 400) * 0.6, 0.4)
riser = osc(np.geomspace(60, 600, int(0.6 * SR)), 0.6, 'saw')
add(mix_sfx, 3.0, lp(riser, 1500) * env(0.6, 0.5, 0.05), 0.18)
add(mix_sfx, C['coreIgnite'], reverb(boom(2.5, 90, 35, 0.3, 2500), IR_BIG, 0.5), 0.75)
hum = (osc(60, 3.0) + osc(120, 3.0) * 0.5 + osc(180, 3.0) * 0.25) * env(3.0, 0.3, 0.4)
add(mix_sfx, C['coreIgnite'], hum, 0.10)
for i in range(10):
    add(mix_sfx, 3.7 + i * 0.22, reverb(osc(mtof(96 + (i * 5) % 12), 0.12) * decay(0.12, 30), IR_MED, 0.6), 0.05, pan=np.sin(i * 2))

# S3 — peaceful ambience: soft crowd/air, servo steps, birds
add(mix_sfx, 6.0, lp(noise(3.1), 1800) * env(3.1, 0.5, 0.15), 0.08)
for i in range(6):
    add(mix_sfx, 6.2 + i * 0.5, impact_metal(0.2, 600, i) * 0.3, 0.05, pan=-0.2)
for i in range(5):
    d = 0.18
    b = osc(np.linspace(3200, 4200 + 300 * i, int(d * SR)) + 300 * np.sin(tt(d) * 60), d) * env(d, 0.01, 0.1)
    add(mix_sfx, 6.4 + i * 0.47, b, 0.03, pan=0.6)

# S4 — the freeze: everything drops to near-silence, servo stops, tinnitus, red eye
add(mix_sfx, C['robotFreeze'], servo(0.25, 900, 120), 0.35)
add(mix_sfx, C['robotFreeze'], click(), 0.4)
tin = osc(7200, 2.9) * env(2.9, 1.0, 0.4) * 0.02
add(mix_sfx, C['robotFreeze'] + 0.1, tin, 1.0)
add(mix_sfx, 10.05, glitch(0.5, 4), 0.12)
add(mix_sfx, C['eyeTurnRed'], reverb(boom(1.6, 110, 40, 0.2, 1200), IR_MED, 0.4), 0.55)
add(mix_sfx, C['eyeTurnRed'], glitch(0.25, 5), 0.25)

# S5 — monitors
for i, c in enumerate(C['monitorCuts']):
    add(mix_sfx, c, static_burst(0.22), 0.35, pan=(-1) ** i * 0.3)
    add(mix_sfx, c, click(), 0.5)
    add(mix_sfx, c, glitch(0.18, 10 + i), 0.18)
for i in range(22):
    add(mix_sfx, 12.1 + i * 0.13, osc(mtof(84 + (i * 7) % 15), 0.04, 'sqr') * 0.3 * decay(0.04, 30), 0.05, pan=np.sin(i))

# S6 — blackout
d = 2.8
down = osc(np.geomspace(420, 28, int(d * SR)), d, 'saw') * 0.5 + osc(np.geomspace(60, 20, int(d * SR)), d) * 0.6
add(mix_sfx, 15.15, lp(down, 900) * env(d, 0.05, 0.6), 0.32)
for i, c in enumerate(C['blackoutWaves']):
    add(mix_sfx, c, boom(1.0, 70, 30, 0.6, 700), 0.45 - i * 0.04)
    add(mix_sfx, c, hp(noise(0.15), 2500) * decay(0.15, 30), 0.18, pan=(-1) ** i * 0.5)

# S7 — awakening clanks in waves
for i, c in enumerate(C['awakenWaves']):
    add(mix_sfx, c, reverb(impact_metal(1.6, 120 + i * 15, 30 + i), IR_BIG, 0.5), 0.45)
    add(mix_sfx, c, boom(1.2, 60, 30, 0.2, 400), 0.4)
    add(mix_sfx, c + 0.05, servo(0.7, 200 + i * 40, 1200), 0.12, pan=(-1) ** i * 0.6)

# S8 — march, drones, explosions
n = 0
while True:
    tk = C['marchStart'] + 0.25 + n * C['marchPeriod']
    if tk > 24.0: break
    add(mix_sfx, tk, footstep(n), 0.55, pan=(-1) ** n * 0.2)
    add(mix_sfx, tk + 0.03, footstep(n + 5), 0.25, pan=-(-1) ** n * 0.5)
    n += 1
for c in C['explosions']:
    add(mix_sfx, c, reverb(boom(2.2, 80, 25, 1.0, 2500), IR_BIG, 0.4), 0.8)
d = 1.4
fdr = np.geomspace(260, 140, int(d * SR))
dr = (osc(fdr, d, 'saw') * 0.5 + osc(fdr * 2.02, d, 'saw') * 0.3) * np.sin(np.linspace(0, np.pi, int(d * SR))) ** 2
pan_l = np.stack([dr * np.linspace(1, 0.1, len(dr)), dr * np.linspace(0.1, 1, len(dr))], 1)
add(mix_sfx, C['dronePass'] - 0.5, lp(pan_l, 3000), 0.22)
add(mix_sfx, 21.0, lp(noise(3.0), 600) * env(3.0, 0.1, 0.3), 0.25)   # fire roar bed

# S9 — the station: silence, drips, distant thuds, heartbeat, phone buzz
add(mix_sfx, 24.0, lp(noise(3.0), 300) * env(3.0, 0.3, 0.3), 0.06)
for c in [24.45, 25.85]:
    add(mix_sfx, c, reverb(boom(1.5, 55, 28, 0.4, 300), IR_ROOM, 0.5), 0.5)
    add(mix_sfx, c + 0.15, hp(noise(0.8), 3000) * decay(0.8, 5) * 0.2, 0.2)       # dust trickle
for c, p in [(24.3, 0.6), (25.4, -0.4), (26.3, 0.5)]:
    add(mix_sfx, c, reverb(drip(), IR_ROOM, 0.6), 0.10, pan=p)
hb_t = C['heartbeatStart']
period = 0.66
while hb_t < 35.0:
    add(mix_sfx, hb_t, heartbeat(0.5), 0.65 if hb_t < 31 else 0.75)
    hb_t += period
    if hb_t > 31.0: period = max(0.38, period * 0.94)
for i in range(2):
    bz = osc(175, 0.22, 'sqr') * 0.3 * env(0.22, 0.01, 0.02)
    add(mix_sfx, C['phoneLight'] + i * 0.32, lp(bz, 1200), 0.35, pan=0.3)
add(mix_sfx, C['phoneLight'] + 0.05, reverb(osc(mtof(88), 0.25) * decay(0.25, 12) * 0.5, IR_ROOM, 0.4), 0.12, pan=0.3)

# S10 — hologram presence
hh = (osc(55, 4.2) * 0.5 + osc(110.3, 4.2) * 0.3 + bp(noise(4.2), 2000, 6000) * 0.1) * env(4.2, 0.6, 0.6)
add(mix_sfx, 26.9, hh, 0.12)
for c in [27.9, 29.6, 30.4]:
    add(mix_sfx, c, glitch(0.12, int(c * 10)), 0.08)

# S11 — twist glitches
add(mix_sfx, C['redReflection'], reverb(glitch(0.3, 81), IR_MED, 0.3), 0.3)
add(mix_sfx, C['redReflection'], reverb(boom(1.0, 120, 50, 0.1, 800), IR_MED, 0.5), 0.35)
add(mix_sfx, C['irisFlicker'], glitch(0.35, 82), 0.32)
add(mix_sfx, C['irisFlicker'], click(), 0.5)

# S12 — digital eye
for i in range(6):
    add(mix_sfx, C['eyeOpen'] + 0.2 + i * 0.18, osc(mtof(100 - i * 3), 0.05, 'sqr') * 0.2 * decay(0.05, 40), 0.06)

# ================================================================ DIALOGUE
def load_voice(path, pitch, tempo):
    af = f"asetrate={44100 * pitch:.1f},aresample={SR},atempo={tempo / pitch:.5f}"
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, path), '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)

def process_ai(x):
    x = hp(x, 90)
    ring = x * (0.8 + 0.2 * np.sin(2 * np.pi * 47 * np.arange(len(x)) / SR))
    crushed = np.round(ring * 48) / 48
    y = 0.85 * ring + 0.15 * crushed
    y = y + lp(y, 250) * 0.6                                  # chest weight
    return y

def process_phone(x):
    y = bp(x, 320, 3600, 4)
    y = np.tanh(y * 3.0) / 1.2
    return y

voice_only = np.zeros((N, 2))
for v in TL['voice']:
    main = load_voice(v['file'], v['pitch'], v['tempo'])
    shadow = load_voice(v['file'], v['pitch'] * 0.82, v['tempo'])   # sub-octave double
    m = len(main)
    shadow = np.pad(shadow, (0, max(0, m - len(shadow))))[:m]
    if v['fx'] == 'ai':
        x = process_ai(main) + lp(shadow, 900) * 0.28
        x = reverb(x / np.max(np.abs(x)), IR_BIG if v['id'] == 'v2' else IR_MED, 0.32)
    else:
        x = process_phone(main) + process_ai(lp(shadow, 700)) * 0.12
        x = reverb(x / np.max(np.abs(x)), IR_ROOM, 0.25)
    x = x / np.max(np.abs(x)) * 0.9 * v['gain']
    add(mix_voice, v['start'], x, 1.0)
    dry = main / np.max(np.abs(main))
    add(voice_only, v['start'], dry, 1.0)

# ================================================================ MIX + MASTER
# duck music/sfx under dialogue
venv = np.abs(voice_only[:, 0])
venv = signal.sosfilt(sos('low', 6), venv) * 2.2
duck = 1 - 0.45 * np.clip(venv, 0, 1)
mix = mix_music * duck[:, None] * 0.9 + mix_sfx * (0.6 + 0.4 * duck[:, None]) + mix_voice * 1.0

# hard silence windows (storytelling): the cut to black at 35.0 and the tail
def gate(t0, t1, level, ramp=0.01):
    i0, i1 = int(t0 * SR), int(t1 * SR)
    g = np.ones(N)
    g[i0:i1] = level
    r = int(ramp * SR)
    g[max(0, i0 - r):i0] = np.linspace(1, level, len(g[max(0, i0 - r):i0]))
    return g
mix *= gate(35.0, C['eyeOpen'] - 0.05, 0.0, 0.004)[:, None]
tail = np.ones(N); i0 = int(39.2 * SR); tail[i0:] = np.linspace(1, 0, N - i0) ** 2
mix *= tail[:, None]

mix = hp(mix, 22)
peak = np.max(np.abs(mix))
mix = mix / peak * 1.25
mix = np.tanh(mix) / np.tanh(1.25)          # soft limiter
mix *= 10 ** (-1.0 / 20)                    # -1 dBFS ceiling
print(f'mix peak before limit {peak:.2f}, duration {N / SR:.3f}s')

out_wav = os.path.join(ROOT, 'audio', 'master.wav')
pcm = (np.clip(mix, -1, 1) * (2 ** 23 - 1)).astype(np.int32)
import wave
with wave.open(out_wav, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR)
    b = pcm.astype('<i4').tobytes()
    b = np.frombuffer(b, np.uint8).reshape(-1, 4)[:, :3].tobytes()
    w.writeframes(b)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out_wav, '-c:a', 'aac', '-b:a', '256k', '-t', str(DUR), os.path.join(ROOT, 'audio', 'master.m4a')], check=True)

# dialogue envelope for lip-sync / waveforms (100 Hz, normalised)
rate = 100
hop = SR // rate
v = np.abs(voice_only[:, 0])
frames = v[: (len(v) // hop) * hop].reshape(-1, hop)
rms = np.sqrt(np.mean(frames ** 2, axis=1))
rms = np.convolve(rms, np.ones(3) / 3, mode='same')
rms = np.clip(rms / (np.percentile(rms[rms > 0.01], 95) + 1e-9), 0, 1)
os.makedirs(os.path.join(ROOT, 'src', 'generated'), exist_ok=True)
with open(os.path.join(ROOT, 'src', 'generated', 'voice_env.js'), 'w') as f:
    f.write('/* generated by audio/build_audio.py — dialogue amplitude, 100 Hz */\n')
    f.write('window.VOICE_ENV = { rate: %d, data: [%s] };\n' % (rate, ','.join(f'{x:.2f}' for x in rms)))
print('wrote audio/master.wav, audio/master.m4a, src/generated/voice_env.js')
