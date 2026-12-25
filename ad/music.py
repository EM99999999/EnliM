"""The music and every sound of the film, made from nothing but maths: python3 ad/music.py out.wav
128.57 beats a minute, so one beat is exactly 14 frames of the picture. b = time in beats, frame / 14."""
import sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter, resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR, BEAT = 48000, 14 / 30
LEN = int(28 * SR); PAD = 4 * SR; N = LEN + PAD
rng = np.random.default_rng(7)
at = lambda b: int(round(b * BEAT * SR))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda n: np.arange(n) / SR
sec = lambda s: int(s * SR)

def filt(x, f, kind='low', order=2):
    return sosfilt(butter(order, np.array(f) / (SR / 2), kind, output='sos'), x, axis=-1)

class Bus:
    def __init__(s): s.b = np.zeros((2, N))
    def add(s, b, x, g=1.0, pan=0.0, start=None):
        """b in beats; x mono or stereo; pan -1 left .. 1 right"""
        i = at(b) if start is None else start
        if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)]) * 1.2
        j = max(0, -i); i = max(0, i); n = min(x.shape[1] - j, N - i)
        if n > 0: s.b[:, i:i + n] += x[:, j:j + n] * g

dry, duck, room, hall, door = Bus(), Bus(), Bus(), Bus(), Bus() # duck = pushed down by the kick, door = heard through the closed door

# ---------------------------------------------------------------- waves
def saw(f, n, ph=0.0):
    f = np.broadcast_to(np.asarray(f, float), (n,)); d = f / SR; p = (np.cumsum(d) + ph) % 1.0; y = 2 * p - 1
    a = p < d; q = p[a] / d[a]; y[a] -= 2 * q - q * q - 1
    a = p > 1 - d; q = (p[a] - 1) / d[a]; y[a] -= q * q + 2 * q + 1
    return y
def pulse(f, n, w=.5): return (saw(f, n) - saw(f, n, w)) * .5
def sine(f, n, ph=0.0): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(np.asarray(f, float), (n,))) / SR + ph)
def adsr(n, a=.004, d=.2, s=0.0, r=.02):
    t = T(n); e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / d)); k = min(n, sec(r)); e[-k:] *= np.linspace(1, 0, k); return e
def noise(n): return rng.standard_normal(n)
def wide(f, n, voices=7, spread=.012):
    """Seven saws a hair out of tune, spread from left to right"""
    y = np.zeros((2, n))
    for i in range(voices):
        k = (i - (voices - 1) / 2) / max(1, (voices - 1) / 2); v = saw(f * (1 + spread * k), n, rng.random()); y += np.stack([v * (1 - .7 * k), v * (1 + .7 * k)])
    return y / voices
def sweep(x, lo, hi, curve, order=2, steps=14):
    """A filter that opens and closes: curve 0..1 moves between lo and hi on a log scale"""
    F = np.geomspace(lo, hi, steps); pos = np.clip(curve, 0, 1) * (steps - 1); y = np.zeros_like(x)
    for i, f in enumerate(F):
        w = np.clip(1 - np.abs(pos - i), 0, 1)
        if w.max() > 0: y += filt(x, min(f, SR * .46), 'low', order) * w
    return y

# ---------------------------------------------------------------- drums
def kick(g=1.0):
    n = sec(.42); t = T(n); f = 50 + 130 * np.exp(-t / .024) + 420 * np.exp(-t / .0035); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .125)
    y += filt(noise(n), 3000, 'high') * np.exp(-t / .0025) * .35; return np.tanh(y * 2.1) * .85 * g
def clap():
    n = sec(.34); t = T(n); e = np.exp(-np.maximum(0, t - .026) / .075) * (t > .026)
    for d in (0, .011, .019): e += np.where(t >= d, np.exp(-(t - d) / .0035), 0) * .8
    x = np.stack([filt(noise(n), [900, 5200], 'band'), filt(noise(n), [900, 5200], 'band')]); return x * e * .66
def hat(d=.035, f=8000):
    n = sec(d * 6); return filt(noise(n), f, 'high') * np.exp(-T(n) / d) * .78
def snare(p=1.0):
    n = sec(.22); t = T(n); return (filt(noise(n), 1400, 'high') * np.exp(-t / .055) * .6 + np.sin(2 * np.pi * np.cumsum(190 * p + 90 * np.exp(-t / .01)) / SR) * np.exp(-t / .05) * .6) * .86
def crash(d=1.1, lo=3500):
    n = sec(d * 3); t = T(n); return np.stack([filt(noise(n), lo, 'high') for _ in range(2)]) * (np.exp(-t / d) * .5 + np.exp(-t / .05) * .36)
def boom(d=.7, f0=52):
    n = sec(d * 3); t = T(n); y = np.sin(2 * np.pi * np.cumsum(f0 + 110 * np.exp(-t / .03)) / SR) * np.exp(-t / d); y += filt(noise(n), 700, 'low') * np.exp(-t / .09) * 1.4; return np.tanh(y * 1.6)
def conga(f, slap=.3):
    n = sec(.3); t = T(n); return np.sin(2 * np.pi * np.cumsum(f * (1 + .28 * np.exp(-t / .012))) / SR) * np.exp(-t / .085) + filt(noise(n), [900, 3600], 'band') * np.exp(-t / .008) * slap

# ---------------------------------------------------------------- instruments
def stab(notes, dur, bright=7000, dark=900, tau=.12, g=1.0):
    n = sec(dur + .06); y = sum(wide(hz(m), n) for m in notes) / len(notes) ** .7; e = np.exp(-T(n) / tau); a = filt(y, bright); b = filt(y, dark); y = b + (a - b) * e; return y * adsr(n, .003, dur * 1.6, .25, .05) * g * 1.42
def bass(m, dur, g=1.0):
    n = sec(dur + .02); t = T(n); f = hz(m); y = saw(f, n) * .6 + saw(f * 1.006, n, .3) * .5 + pulse(f, n) * .35; a = filt(y, 1900); b = filt(y, 260); y = b + (a - b) * np.exp(-t / .07); return np.tanh((y + np.sin(2 * np.pi * f * t) * .42) * 1.5) * adsr(n, .004, .5, .7, .02) * g * 1.3
def pluck(m, dur=.34, g=1.0):
    n = sec(dur); y = wide(hz(m), n, 5, .007) + .5 * np.stack([saw(hz(m + 12), n)] * 2); e = np.exp(-T(n) / .07); a = filt(y, 9500); b = filt(y, 1100); return (b + (a - b) * e) * adsr(n, .002, .17, .05, .03) * g
def chip(m, dur, w=.25, g=1.0): n = sec(dur); return pulse(hz(m), n, w) * adsr(n, .001, .12, .3, .004) * g
def bell(m, dur=1.2, g=1.0):
    n = sec(dur); t = T(n); f = hz(m); y = np.sin(2 * np.pi * f * t + 2.6 * np.exp(-t / .16) * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t / .42); y += .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .2) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .09); return y * adsr(n, .001, 9, 1, .05) * g
def guitar(m, dur=.16, g=1.0): # a plucked string: a burst of noise going round and round
    n = sec(dur); P = int(SR / hz(m)); x = np.zeros(n); x[:P] = filt(noise(P + 200), 5200)[-P:]; a = np.zeros(P + 2); a[0] = 1; a[P] = -.498; a[P + 1] = -.498; y = lfilter([1], a, x); return filt(y, 260, 'high') * adsr(n, .001, 9, 1, .02) * g
def strings(notes, dur, g=1.0, a=.05, top=5200):
    n = sec(dur + .18); t = T(n); vib = 1 + .0045 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, t / .25); y = np.zeros((2, n))
    for m in notes:
        for i in range(5): k = (i - 2) / 2; v = saw(hz(m) * vib * (1 + .006 * k), n, rng.random()); y += np.stack([v * (1 - .6 * k), v * (1 + .6 * k)])
    return filt(filt(y, top), 220, 'high') / (5 * len(notes) ** .7) * adsr(n, a, 9, 1, .16) * g
def marimba(m, g=1.0): n = sec(.5); t = T(n); f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .13) + .4 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / .035) + .16 * np.sin(2 * np.pi * f * 9.5 * t) * np.exp(-t / .012)) * g
def brass(notes, dur, g=1.0):
    n = sec(dur + .08); t = T(n); y = np.zeros((2, n)); scoop = 1 - .035 * np.exp(-t / .018)
    for m in notes:
        for i in range(4): k = (i - 1.5) / 1.5; v = saw(hz(m) * scoop * (1 + .004 * k), n, rng.random()); y += np.stack([v * (1 - .5 * k), v * (1 + .5 * k)])
    y /= 4 * len(notes) ** .7; a = filt(y, 5200); b = filt(y, 800); e = (1 - np.exp(-t / .02)) * np.exp(-t / .22); return np.tanh((b + (a - b) * e) * 1.6) * adsr(n, .012, .5, .6, .07) * g
def theremin(notes, step, g=1.0): # one gliding voice
    n = sec(step * len(notes) + .3); t = T(n); f = np.interp(t, np.concatenate([[i * step, (i + .55) * step] for i in range(len(notes))]), np.repeat([hz(m) for m in notes], 2)); f = f * (1 + .012 * np.sin(2 * np.pi * 6 * t)); return (sine(f, n) + .22 * sine(f * 2, n) + .1 * sine(f * 3, n)) * adsr(n, .03, 9, 1, .28) * g

# ---------------------------------------------------------------- noises of the club
def crowd(dur, seed, wild=1.0):
    """Many voices shouting: each is a buzzing note that slides, shaped like a vowel"""
    r = np.random.default_rng(seed); n = sec(dur); y = np.zeros((2, n)); t = T(n)
    for i in range(46):
        L = sec(r.uniform(.45, 1.25)); s = int(r.uniform(-.15, max(.05, dur - .5)) * SR); f0 = r.choice([r.uniform(170, 290), r.uniform(330, 620)]); u = np.linspace(0, 1, L); f = f0 * (1 + r.uniform(.15, .5) * np.sin(np.pi * u ** r.uniform(.5, 1.2))) * (1 + .012 * np.sin(2 * np.pi * r.uniform(5, 8) * u * L / SR + r.uniform(0, 6)))
        v = saw(f, L, r.random()) + noise(L) * .35; F = r.choice([[430, 900], [650, 1150], [760, 1400], [500, 1750]]); w = filt(v, [F[0] * .8, F[0] * 1.25], 'band', 1) + .7 * filt(v, [F[1] * .85, F[1] * 1.2], 'band', 1) + .25 * filt(v, [2500, 3600], 'band', 1); w *= np.sin(np.pi * u) ** .7 * r.uniform(.4, 1); p = r.uniform(-1, 1); a, b = max(0, s), min(n, s + L)
        if b > a: q = w[a - s:b - s]; y[0, a:b] += q * np.cos((p + 1) * np.pi / 4); y[1, a:b] += q * np.sin((p + 1) * np.pi / 4)
    air = np.stack([filt(noise(n), [600, 3800], 'band', 1) for _ in range(2)]) * (1 + .35 * np.sin(2 * np.pi * 1.7 * t + 1) * np.sin(2 * np.pi * .9 * t)); y = y * .26 * wild + air * .2; return y * np.minimum(1, t / .09) * np.minimum(1, (dur - t) / (dur * .55))
def whoosh(dur=.34, lo=500, hi=6500, up=True):
    n = sec(dur); c = np.linspace(0, 1, n) if up else np.linspace(1, 0, n); y = np.stack([noise(n), noise(n)]); y = filt(sweep(y, lo, hi, c, 1, 8), 250, 'high'); return y * (np.linspace(0, 1, n) ** 2.4 if up else np.linspace(1, 0, n) ** 2)
def click(f=(2600, 7800), d=.006): n = sec(d * 8); return filt(noise(n), list(f), 'band') * np.exp(-T(n) / d)
def shutter(g=1.0):
    y = np.zeros(sec(.16)); a = click((2200, 7000), .005); b = click((1500, 5200), .008); y[:len(a)] += a; i = sec(.052); y[i:i + len(b)] += b * .8; return y * g
def snap():
    n = sec(.2); t = T(n); return (filt(noise(n), [1500, 3600], 'band', 2) * np.exp(-t / .012) * 2.2 + np.sin(2 * np.pi * 1900 * t) * np.exp(-t / .009) * .5)
def buzz(dur):
    n = sec(dur); t = T(n); y = np.tanh(3 * np.sin(2 * np.pi * 100 * t)) * .5 + saw(200, n) * .35; return filt(y, [380, 4200], 'band', 1) * (1 + .3 * np.sin(2 * np.pi * 50 * t)) + click_track(n) * .4
def click_track(n): x = (rng.random(n) > .9992) * rng.uniform(-1, 1, n); return filt(x, 2500, 'high') * 6
def tube(pattern, g=1.0): # a neon tube that stutters: list of (frame, frames, loudness)
    end = max(f + d for f, d, _ in pattern); n = sec(end / 30); y = buzz(end / 30); e = np.zeros(n)
    for f, d, k in pattern: e[sec(f / 30):sec((f + d) / 30)] = k
    e = uniform_filter1d(e, 90); y *= e
    for f, _, k in pattern:
        if k > .3: c = click((1800, 9000), .004) * 1.6 * k; i = sec(f / 30); m = min(len(c), n - i); y[i:i + m] += c[:m]
    return y * g
def thud(k=1.0, metal=0.0):
    n = sec(.5); t = T(n); y = np.sin(2 * np.pi * np.cumsum(50 + 95 * np.exp(-t / .02)) / SR) * np.exp(-t / .13) * 1.2 + filt(noise(n), 1500, 'low') * np.exp(-t / .028) * 1.7 + filt(noise(n), [2000, 7000], 'band') * np.exp(-t / .05) * .16
    if metal: y += sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t / (.16 / (1 + i * .3))) for i, f in enumerate((523, 811, 1249, 1873, 2711))) * .1 * metal
    return np.tanh(y * 1.4) * k
def pour(dur):
    n = sec(dur); y = filt(noise(n), [900, 5200], 'band', 1) * .22 * (1 + .5 * np.sin(2 * np.pi * 11 * T(n)))
    for _ in range(int(dur * 95)): i = int(rng.random() * (n - 2500)); m = int(rng.uniform(700, 2400)); u = np.linspace(0, 1, m); f = rng.uniform(420, 1500); y[i:i + m] += np.sin(2 * np.pi * np.cumsum(f * (1 + .7 * u)) / SR) * np.sin(np.pi * u) ** 2 * rng.uniform(.1, .5)
    return y * np.minimum(1, T(n) / .02) * np.minimum(1, (dur - T(n)) / .08)
def clink(f=2350, g=1.0): n = sec(1.1); t = T(n); return sum(a * np.sin(2 * np.pi * f * k * t + i) * np.exp(-t / d) for i, (k, a, d) in enumerate(((1, 1, .3), (1.52, .6, .22), (2.31, .5, .15), (3.42, .35, .08), (4.7, .2, .05)))) * .4 * g
def scratch():
    n = sec(BEAT); t = T(n); y = np.zeros(n); moves = [(0, .095, 1), (.105, .09, -1), (.2, .05, 1), (.255, .05, -1), (.312, .13, 1)]
    for a, d, s in moves: i, m = sec(a), sec(d); u = np.linspace(0, 1, m); v = np.sin(np.pi * u) ** .6; f = 260 + 900 * v; q = saw(f, m) * .5 + filt(noise(m), [700, 3200], 'band') * 1.1; q = sweep(q, 500, 5200, v if s > 0 else v * .75, 2, 6); y[i:i + m] += q * v
    return filt(y, 300, 'high')
def register():
    n = sec(1.5); t = T(n); y = np.zeros(n); a = click((900, 4200), .012) * 1.4; y[:len(a)] += a; i = sec(.07); y[i:i + len(a)] += a * .7; i = sec(.13); u = T(n - i)
    for k, (f, d) in enumerate(((2093, .55), (2637, .5), (4186, .3), (5274, .22), (7902, .1))): y[i:] += np.sin(2 * np.pi * f * u + k) * np.exp(-u / d) * (.34 / (1 + k * .5)) * (1 + .3 * np.sin(2 * np.pi * 9 * u))
    return y
def riser(dur, g=1.0):
    n = sec(dur); u = np.linspace(0, 1, n); y = np.stack([noise(n), noise(n)]); y = filt(sweep(y, 400, 12000, u, 1, 12), 300, 'high') * .5; s = saw(110 * 2 ** (u * 3), n) * .22 + saw(110.9 * 2 ** (u * 3), n) * .22; return (y + filt(s, 6000)) * u ** 2.2 * g

# ================================================================ the track
AM, FM, CM, GM = (57, 60, 64, 69), (57, 60, 65, 69), (55, 60, 64, 67), (55, 59, 62, 67)
ROOT = {AM: 33, FM: 29, CM: 36, GM: 31}
CHORD = {8: AM, 12: FM, 16: CM, 20: GM, 24: AM, 28: FM, 32: CM, 36: GM, 40: AM, 44: FM}
HOOK = {AM: [76, 76, 79, 76, 74, 72], FM: [72, 72, 74, 76, 74, 69], CM: [67, 67, 72, 76, 74, 72], GM: [74, 74, 71, 74, 76, 79]}; STEP = (0, 3, 6, 8, 11, 14) # sixteenths in a bar
S16 = .25; kicks = []
def beat_bar(b0, b1, lead=None, chords=1.0, hats=1.0, claps=1.0, kick_g=1.0, low=1.0, to=None):
    """Drums, bass and chords from beat b0 to b1"""
    b = b0
    while b < b1 - 1e-6:
        if kick_g: (to or dry).add(b, kick(kick_g), .80); kicks.append((b, kick_g))
        bar = int(b // 4 * 4); ch = CHORD.get(bar, AM)
        if claps and int(b) % 2 == 1: c = clap(); (to or dry).add(b, c, .52 * claps); room.add(b, c, .16 * claps)
        if hats:
            o = hat(.075, 7000); (to or dry).add(b + .5, o, .19 * hats, .15)
            for q in range(4): (to or dry).add(b + q * S16, hat(.018, 9000), hats * (.085, .045, .065, .05)[q], -.35 + .2 * q)
        b += 1
    for bar in range(int(b0 // 4), int(np.ceil(b1 / 4))):
        ch = CHORD.get(bar * 4, AM); r = ROOT[ch]
        for s in STEP:
            p = bar * 4 + s * S16
            if b0 - 1e-6 <= p < b1 - 1e-6:
                if low: (to or duck).add(p, bass(r + (12 if s in (6, 14) else 0), BEAT * (.62 if s in (0, 3, 8, 11) else .42)), .40 * low)
                if chords: y = stab(ch, BEAT * .55); (to or duck).add(p, y, .66 * chords); hall.add(p, y, .10 * chords)
                if lead: lead(p, HOOK[ch][STEP.index(s)])
def tune(g=1.0, up=0):
    def f(p, m): y = pluck(m + up, .36); duck.add(p, y, .60 * g); hall.add(p, y, .15 * g); [duck.add(p + d, y, .60 * g * k) for d, k in ((.75, .26), (1.5, .1))]
    return f
def hit(b, notes, root, g=1.0, cr=.9):
    dry.add(b, kick(1.0), .80); kicks.append((b, 1)); dry.add(b, boom(.45), .22 * g); y = stab(notes, .7 * BEAT, 9000, 1500, .2); dry.add(b, y, .74 * g); hall.add(b, y, .2 * g); dry.add(b, bass(root, BEAT * .8), .42 * g); c = crash(cr); dry.add(b, c, .14 * g); hall.add(b, c, .05 * g)

# --- 0 to 8: three nights in a small, dull room. The filter opens a little every night.
small = Bus()
for b in range(7): small.add(b, kick(), .66); small.add(b + .5, hat(.06, 6500), .24); [small.add(b + q, stab(AM if b < 4 else FM, BEAT * .4), .44) for q in (0, .75)]; [small.add(b + s * S16, bass(ROOT[AM if b < 4 else FM], BEAT * .3), .36) for s in (2, 3)]
for b in (3, 5): small.add(b, crash(.5), .18)
for b in (3, 5, 5.5, 6, 6.5): small.add(b, clap(), .4)
for i, m in enumerate((76, 76, 79, 76, 74, 72, 72, 72)): small.add(3 + i * .5, pluck(m), .56)
n0 = at(7); t0 = np.arange(N) / SR / BEAT; curve = np.interp(t0, [0, 2.95, 3.05, 4.95, 5.05, 7], [.20, .32, .44, .53, .66, .88]); y = sweep(small.b, 170, 9000, curve, 2); y[:, n0:] = 0; fade = np.ones(N); fade[n0 - sec(.004):n0] = np.linspace(1, 0, sec(.004)); dry.b += y * fade * np.interp(t0, [0, 3, 5, 7], [.80, .62, .52, .56]); room.b += y * fade * .2
dry.add(0, tube([(0, 3, .7), (3, 2, .15), (5, 1, 1), (6, 2, .2), (8, 16, .55), (24, 3, .15), (27, 15, .4)]), .36, -.3)
for f in (42, 70): dry.add(f / 14 - whoosh().shape[1] / SR / BEAT, whoosh(), .3); dry.add(f / 14, boom(.25, 60), .3)
dry.add(5, crowd(.93, 3), .12); r = riser(2 * BEAT, 1); dry.add(5, r, .22)
# the lights go out: one snap, then the breath before the drop
dry.add(7, boom(.3, 44), .34); hall.add(7, clap(), .25); dry.add(107 / 14, snap(), .8, .1); hall.add(107 / 14, snap(), .35); w = whoosh(.16, 900, 11000); dry.add(8 - .16 / BEAT, w, .3)

# --- 8 to 16: night one hundred
beat_bar(8, 12, tune()); dry.add(8, boom(1.0), .40); c = crash(1.5); dry.add(8, c, .22); hall.add(8, c, .07); dry.add(8, crowd(3.4, 11), .25); hall.add(8, crowd(3.4, 12), .08); dry.add(12, crash(1.2), .17); hall.add(12, crash(1.2), .05); dry.add(12, crowd(2.6, 13, 1.3), .24)
for b, k in ((8, 1), (10, .7), (15, 1)): y = whoosh(.9, 1200, 9000, False); dry.add(b, y, .13 * k)           # smoke jets
for i in range(8): dry.add(15 + i * .125, snare(1 + i * .04), .10 + .03 * i)
# "Drop the bass": half a beat of near silence, then a deep dive and a growl that opens and closes 2, 3, 4 and 6 times a beat
dry.add(11, riser(.5 * BEAT), .26); dry.add(11.5, snap(), .5, -.1); hall.add(11.5, snap(), .3)
def dive(dur=1.5):
    n = sec(dur); t = T(n); y = np.sin(2 * np.pi * np.cumsum(34 + 74 * np.exp(-t / .34)) / SR) * np.minimum(1, t / .004) * np.exp(-t / .85); y[-sec(.05):] *= np.linspace(1, 0, sec(.05)); return np.tanh(y * 2.4)
def growl(m, rates, g=1.0):
    """One bass note a beat; rates = how often its filter opens in each beat"""
    n = sec(len(rates) * BEAT); t = T(n) / BEAT; f = np.zeros(n); lfo = np.zeros(n)
    for i, r in enumerate(rates): k = (t >= i) & (t < i + 1); f[k] = hz(m[i]); lfo[k] = .5 - .5 * np.cos(2 * np.pi * r * (t[k] - i))
    body = np.stack([saw(f * (1 + d), n, abs(d) * 40) * .6 + pulse(f * (1 - d), n, .35) * .5 + saw(f * 2 * (1 + d * .7), n, .2) * .35 for d in (-.004, .004)]); y = np.tanh(sweep(body, 130, 4200, lfo, 2, 16) * 2.2) * (.35 + .65 * lfo)
    y = filt(y, 90, 'high') + np.sin(2 * np.pi * np.cumsum(f) / SR) * .6; k = sec(.012); y[:, :k] *= np.linspace(0, 1, k); y[:, -k:] *= np.linspace(1, 0, k); return y * g
dry.add(12, dive(), .62); dry.add(12, boom(1.0, 44), .36); beat_bar(12, 16, tune(.55), .30, .8, 1.0, 1.0, 0)
y = growl((29, 29, 32, 31), (2, 3, 4, 6)); duck.add(12, y, .50); room.add(12, y, .05)

# --- 16 to 24: the club is built, every piece lands with a thump
LAND, HEAVY = [42, 14, 17, 21, 24, 28, 35, 35, 84, 87, 91, 70, 77, 80, 94, 96, 98, 49, 52, 55, 73, 63, 66, 60], {0: 1, 5: 1, 11: 1, 8: .9, 1: .7, 4: .7}
B0 = 16
for i, f in enumerate(LAND):
    if f == 98: continue
    k = HEAVY.get(i, .42); y = thud(k, 1 if i % 3 == 0 else .4 if i % 3 == 1 else 0); dry.add(B0 + f / 14, y, .62, (.5 if i % 2 else -.5) * (1 - k)); room.add(B0 + f / 14, y, .22); dry.add(B0 + f / 14 - .2 / BEAT, whoosh(.2, 400, 3600), .12 * (k + .3))
for b in range(16, 23): dry.add(b, kick(.8), .62); kicks.append((b, .7)); duck.add(b + .5, hat(.06, 7000), .2)
for bar, ch in ((16, CM), (20, GM)): # chords stand still and open up slowly
    n = 4 if bar == 16 else 3; y = strings([m + 12 for m in ch] + [ROOT[ch] + 24], n * BEAT, 1, .03, 9000); u = np.linspace(.12 if bar == 16 else .5, .5 if bar == 16 else 1, y.shape[1]); y = sweep(y, 350, 9000, u, 2, 10); duck.add(bar, y, .55); hall.add(bar, y, .12)
    for s in range(0, n * 4, 2): duck.add(bar + s * S16, bass(ROOT[ch], BEAT * .4), .30)
    for i, s in enumerate(STEP):
        if s * S16 < n: y = pluck(HOOK[ch][i], .3); duck.add(bar + s * S16, sweep(y, 700, 9000, np.full(y.shape[1], .3 if bar == 16 else .75), 2, 6), .34); hall.add(bar + s * S16, y, .1)
b = 20.0
while b < 23 - 1e-6: st = .5 if b < 21 else .25 if b < 22 else .125; u = (b - 20) / 3; dry.add(b, snare(1 + u * .5), .10 + .24 * u, .1); b += st
dry.add(20, clap(), .3); dry.add(19, riser(4 * BEAT), .34); dry.add(20, crash(.7), .16)
dry.add(20 - .3 / BEAT, whoosh(.3), .3)                                     # frame 56: new walls
hit(23, (62, 67, 71, 74), 31, 1, 1.2); dry.add(23, crowd(2.0, 21), .25); dry.add(23, whoosh(.8, 1200, 9000, False), .14); [dry.add(23.5 + i * .125, snare(1 + i * .1), .2 + i * .05) for i in range(4)]

# --- 24 to 32: six clubs. The tune goes on, but every club plays it on its own instrument.
def p_neon(p, m):
    for i, k in enumerate((0, 7, 12, 7, 0, 12)): duck.add(p + i * .125, chip(m + k, .058, .25), .17, -.4 + .16 * i)
    hall.add(p, chip(m, .1), .06)
def p_ice(p, m): y = bell(m + 12, 1.3); dry.add(p, y, .10, .2); hall.add(p, y, .10); dry.add(p + .25, bell(m + 19, .8), .045, -.4)
def p_disco(p, m):
    y = strings([m, m + 12], .3 * BEAT, 1, .015, 7000); dry.add(p, y, .30); hall.add(p, y, .1)
def p_jungle(p, m): y = marimba(m); dry.add(p, y, .19, -.2); room.add(p, y, .09); dry.add(p + .125, marimba(m + 12), .07, .4)
def p_gold(p, m): y = brass([m - 12, m - 5, m], .42 * BEAT); dry.add(p, y, .32); hall.add(p, y, .1)
beat_bar(24, 32, None, .62)
for b0, b1, play in ((24, 26, p_neon), (26, 27, p_ice), (27, 28, p_disco), (28, 29, p_jungle), (29, 30, None)):
    for i, s in enumerate(STEP):
        p = b0 // 4 * 4 + s * S16
        if play and b0 - 1e-6 <= p < b1 - 1e-6: play(p, HOOK[CHORD[b0 // 4 * 4]][i])
    dry.add(b0, crash(.35, 5000), .16)
    if b0 > 24: dry.add(b0 - .2 / BEAT, whoosh(.2, 700, 8000), .24)
for i in range(4): p_ice(26 + i * .25, (76, 79, 83, 88)[i] - 12)
for i, s in enumerate((0, 1, 2, 3)): [dry.add(27 + s * S16 + j * .004, guitar(m, .09 if s % 2 else .15), .12, .35) for j, m in enumerate((64, 69, 72, 76))]
for s, f in ((0, 210), (1, 300), (1.5, 300), (2, 210), (2.5, 330), (3, 250), (3.5, 300)): dry.add(28 + s * S16, conga(f), .30, .3 if f > 260 else -.3)
for i, m in enumerate((69, 76, 72, 81)): p_jungle(28 + i * .25, m)
p_gold(29, 81); p_gold(29.5, 84)
th = theremin([76, 81, 88, 84, 83, 76], BEAT / 3); dry.add(30, th, .10); hall.add(30, th, .13); y = strings([69, 72, 76, 83], 2 * BEAT, 1, .2, 3800); duck.add(30, y, .34); hall.add(30, y, .16); dry.add(30, crash(.8, 5000), .16); dry.add(30 - .2 / BEAT, whoosh(.2, 700, 8000), .24)
for i in range(8): n = sec(.13); u = np.linspace(0, 1, n); dry.add(30 + i * .25, np.sin(2 * np.pi * np.cumsum(300 + 3400 * np.exp(-u * 6)) / SR) * np.exp(-u * 4), .07, (-1) ** i * .7) # lasers

# --- 32 to 36: eight looks, eight steps up, a snap on each
beat_bar(32, 36, None, 0, .7, 1.0, 1.0, 0)
UP = [(60, 64, 67), (60, 64, 67), (62, 65, 69), (62, 65, 69), (64, 67, 72), (64, 67, 72), (65, 69, 74), (67, 71, 76)]; LOW = [36, 36, 38, 38, 40, 40, 41, 43]
for i in range(8): p = 32 + i * .5; y = stab(UP[i] + (UP[i][0] + 12,), BEAT * .34, 8500, 1400, .13); dry.add(p, y, .74); hall.add(p, y, .13); dry.add(p, snap(), .42, (-1) ** i * .35); room.add(p, snap(), .22); duck.add(p, bass(LOW[i], BEAT * .36), .46); dry.add(p, shutter(), .26, (-1) ** i * -.4)
dry.add(32, crash(.8), .2); dry.add(32 - .25 / BEAT, whoosh(.25), .24)

# --- 36 to 40: pour, play, get paid. The band steps back so the three sounds can be heard.
hit(36, GM, 31, .8, .5); dry.add(36, pour(1.0 * BEAT), .55); dry.add(36.02, clink(2350), .26, .4); dry.add(36.5, clink(2790), .18, -.4); hall.add(36, clink(2350), .1)
hit(37, GM, 31, .6, .4); dry.add(37, scratch(), .44); room.add(37, scratch(), .1)
hit(38, (62, 67, 71, 74), 31, .9, .8); y = register(); dry.add(38, y, .55); hall.add(38, y, .12); dry.add(38, crowd(1.7, 31), .24)
for b in (38.5, 39, 39.5): duck.add(b, stab(GM, BEAT * .35), .5); duck.add(b, bass(31, BEAT * .4), .42)
dry.add(39, kick(), .9); kicks.append((39, 1)); dry.add(39, clap(), .45)
for i in range(26): dry.add(38.2 + rng.random() * 1.6, clink(rng.uniform(3000, 6200), .4), .10, rng.uniform(-.9, .9))                 # coins
for i in range(8): dry.add(39 + i * .125, snare(1 + i * .05), .08 + .035 * i)

# --- 40 to 44: the star arrives
beat_bar(40, 44, tune(.9), .9); dry.add(40, boom(.8), .28); dry.add(40, crash(1.3), .18); y = strings([81, 84, 88], 4 * BEAT, 1, .06, 7500); duck.add(40, y, .26); hall.add(40, y, .12); dry.add(40, crowd(2.0, 41, 1.4), .32); hall.add(40, crowd(2.0, 42, 1.4), .12)
for i in range(22): dry.add(40 + rng.random() * 3.8, shutter(rng.uniform(.5, 1)), .42, rng.uniform(-.9, .9))

# --- 44 to 50: city after city, one step higher every time
for i, (ch, r) in enumerate((((60, 65, 69, 72), 29), ((62, 67, 71, 74), 31), ((64, 69, 72, 76), 33), ((67, 72, 76, 79), 36))):
    hit(44 + i, ch, r, .95, .5); dry.add(44 + i - .16 / BEAT, whoosh(.16, 700, 8000), .24); dry.add(44 + i, thud(.8, 1), .3); [dry.add(44 + i + q * .25, snare(1 + i * .12 + q * .03), .10 + .05 * i, .2) for q in range(1, 4)]; y = pluck((77, 79, 81, 84)[i], .4); dry.add(44 + i, y, .4); hall.add(44 + i, y, .16); [duck.add(44 + i + q, bass(r, BEAT * .2), .38) for q in (.5, .75)]
CHORD[48] = AM; hit(48, (62, 65, 69, 74), 38, 1, 1.4); dry.add(48, crowd(1.05, 51, 1.3), .32); dry.add(48, boom(.6), .26); hit(49, (62, 67, 71, 79), 31, .9, .6)
for b, m in ((48, 86), (48.5, 86), (48.75, 84), (49, 86), (49.5, 88), (49.75, 91)): y = pluck(m - 12, .4); dry.add(b, y, .44); hall.add(b, y, .16)
for b, ch, r in ((48.5, (62, 65, 69, 74), 38), (48.75, (62, 65, 69, 74), 38), (49.5, (62, 67, 71, 79), 31), (49.75, (62, 67, 71, 79), 31)): dry.add(b, stab(ch, BEAT * .3), .46); dry.add(b, bass(r, BEAT * .3), .4); dry.add(b, clap(), .3)
dry.add(48.5, hat(.08, 7000), .3); dry.add(49.5, hat(.08, 7000), .3)

# --- 50 to 60: outside. The party goes on behind a closed door, the sign lights up, the door opens.
CHORD.update({52: AM, 56: FM}); prog = {50: (AM, 33), 52: (FM, 29), 54: (CM, 36), 56: (GM, 31)}
for b in range(50, 58):
    ch, r = prog[b // 2 * 2]; door.add(b, kick(), .95)
    if b % 2: door.add(b, clap(), .5)
    door.add(b + .5, hat(.075, 7000), .3); [door.add(b + q * S16, hat(.018, 9000), .1) for q in range(4)]
    for s in (0, 1.5, 3): door.add(b + s * S16, stab(ch, BEAT * .4), .56); door.add(b + s * S16, bass(r, BEAT * .34), .42)
for i, (s, m) in enumerate(list(zip(STEP, HOOK[AM])) + [(s + 16, m) for s, m in zip(STEP, (79, 79, 76, 74, 76, 79))]): door.add(50 + s * S16, pluck(m, .36), .4)
c = np.interp(t0, [50, 53.6, 57, 60], [.20, .28, 1, 1]); y = sweep(door.b, 130, 15000, c, 2, 18); e = np.interp(t0, [49.99, 50, 54, 57, 57.98, 58], [0, .50, .52, .92, .92, 0]); dry.b += y * e; room.b += y * e * .3
dry.add(50, boom(.5, 40), .3); dry.add(50, whoosh(.5, 300, 5000, False), .18)
dry.add(51, tube([(0, 1, .9), (1, 2, .15), (3, 2, 1), (5, 1, .3), (6, 1, 1), (7, 7, .6), (14, 14, .35), (28, 70, .2)]), .44, -.25); dry.add(51.5, tube([(0, 1, .9), (1, 2, .15), (3, 2, 1), (5, 1, .3), (6, 1, 1), (7, 7, .5), (14, 40, .2)]), .44, .25)
dry.add(51, thud(.6), .34); hall.add(51, thud(.6), .2); dry.add(51.5, thud(.5), .28); hall.add(51.5, clap(), .08)
dry.add(53, tube([(0, 1, .9), (1, 2, .15), (3, 2, 1), (5, 1, .3), (6, 1, 1), (7, 20, .3)]), .32); dry.add(53, boom(.8, 50), .34); y = bell(81, 1.6); dry.add(53, y, .06); hall.add(53, y, .11); hall.add(53, bell(76, 1.6), .08)
for b in (54, 54.5): dry.add(b, tube([(0, 1, .8), (1, 2, .15), (3, 2, .9), (5, 1, .3), (6, 8, .4)]), .20, -.5 if b == 54 else .5)
dry.add(54, crowd(1.9, 61, 1.2), .2); hall.add(54, crowd(1.9, 62), .08); dry.add(54, riser(4 * BEAT), .16)
hit(58, (57, 60, 64, 69, 76), 33, 1.05, 1.5); hall.add(58, stab((69, 72, 76, 81), BEAT), .3); dry.add(58, crowd(.95, 71, 1.2), .3); y = pluck(81, .5); dry.add(58, y, .4); hall.add(58, y, .3)

# ================================================================ mixing desk
g = np.ones(N) # the kick pushes everything on the duck bus down for a moment
for b, k in kicks:
    i = at(b); n = sec(.24); u = np.linspace(0, 1, n); c = 1 - .82 * k * (1 - u) ** 1.6; m = min(n, N - i); g[i:i + m] = np.minimum(g[i:i + m], c[:m])
def space(x, rt, lo, hi, pre):
    n = sec(rt * 1.3); t = T(n); ir = np.stack([noise(n), noise(n)]) * np.exp(-6.9 * t / rt); ir = filt(filt(ir, hi), lo, 'high'); ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True)); y = np.stack([fftconvolve(x[c], ir[c])[:N] for c in (0, 1)]); return np.concatenate([np.zeros((2, pre)), y[:, :-pre]], axis=1)
mix = dry.b + duck.b * g + space(room.b, .55, 250, 6500, sec(.008)) * 1.0 + space(hall.b, 2.3, 300, 7500, sec(.022)) * 1.15 * (.45 + .55 * g)
gap = np.ones(N); gap[at(7.02):at(7.55)] = .5; gap[at(8) - sec(.012):at(8)] = 0; gap[at(11.5):at(12)] = .16; gap[at(12) - sec(.012):at(12)] = 0; mix *= uniform_filter1d(gap, sec(.004)) # nearly silent before the drop
mix = filt(mix, 30, 'high'); mix = mix - .30 * filt(mix, 70, 'low', 1) + .14 * filt(mix, [700, 3400], 'band', 1) - .22 * filt(mix, 7500, 'high', 1); lowmono = filt(mix, 130).mean(axis=0); mix = mix - filt(mix, 130) + lowmono # the lowest notes sit in the middle
mix = mix[:, :LEN]; end = np.ones(LEN); k = sec(.75); end[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 1.5; mix *= end

def comp(x, thr=.32, ratio=2.2, a=.012, r=.12): # a slow hand on the fader
    lv = np.sqrt(uniform_filter1d((x ** 2).mean(axis=0), sec(.03))); want = np.where(lv > thr, (lv / thr) ** (1 / ratio - 1), 1.0); return x * uniform_filter1d(want, sec(.05))
def limit(x, top): # looks a little ahead, so no peak ever gets through
    up = np.abs(resample_poly(x, 4, 1, axis=1)).max(axis=0).reshape(-1, 4).max(axis=1); w = sec(.004); need = np.minimum(1, top / np.maximum(1e-9, maximum_filter1d(up, 2 * w + 1))); return x * uniform_filter1d(need, w)
mix = comp(mix / np.abs(mix).max() * 1.6); GAIN = float(sys.argv[2]) if len(sys.argv) > 2 else .68; mix = np.tanh(mix * GAIN * .9) / .9; mix = limit(mix, 10 ** (-1.3 / 20))
if len(sys.argv) > 1:
    d = (np.clip(mix.T, -1, 1) * 8388607).astype('<i4'); raw = d.reshape(-1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(sys.argv[1], 'wb') as f: f.setnchannels(2); f.setsampwidth(3); f.setframerate(SR); f.writeframes(raw)
    print('peak %.2f dB, %d samples, %.3f s' % (20 * np.log10(np.abs(mix).max()), mix.shape[1], mix.shape[1] / SR))
