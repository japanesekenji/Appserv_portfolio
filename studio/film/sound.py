"""
The soundtrack. Nothing is sampled: every gong, bamboo tube, string, coin, can and shutter is worked out here.

    node film/cues.mjs > cues.json
    python film/sound.py cues.json sound.wav

The cue times come from timeline.js, the file that also moves the picture, so sound and picture cannot drift apart.
The band: kulintang (a row of small gongs), agung (a big one), tongatong (bamboo tubes stamped on the floor), a rondalla
string, bass and air. D major, 100 beats a minute.
"""
import json
import sys
import wave

import numpy as np

SR = 48000
Q = json.load(open(sys.argv[1]))
BEAT, END = Q['BEAT'], Q['end']
N = round(END * SR)
TAIL = 4 * SR
TAU = 2 * np.pi
R = np.random.default_rng(28)


def b(n):
    return n * BEAT


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def axis(d):
    return np.arange(int(d * SR)) / SR


# ---- raw material ----

def band(x, lo=None, hi=None, steep=4):
    """Keeps what lies between lo and hi, with soft edges."""
    m = 2 ** int(np.ceil(np.log2(x.shape[-1] + 4096)))
    f = np.maximum(np.fft.rfftfreq(m, 1 / SR), 1e-3)
    h = np.ones_like(f)
    if lo:
        h /= np.sqrt(1 + (lo / f) ** (2 * steep))
    if hi:
        h /= np.sqrt(1 + (f / hi) ** (2 * steep))
    return np.fft.irfft(np.fft.rfft(x, m) * h, m)[..., :x.shape[-1]]


def hiss(d, lo, hi, steep=3):
    """Noise between two pitches, at an even level whatever its width."""
    x = band(R.standard_normal(int(d * SR) + 1024), lo, hi, steep)[512:512 + int(d * SR)]
    return x / (np.sqrt(np.mean(x * x)) + 1e-9) * 0.3


def modes(parts, d, attack=0.0006):
    """A struck thing: each part is (pitch, strength, seconds to die away)."""
    t = axis(d)
    y = np.zeros_like(t)
    for f, a, tau in parts:
        if f < SR * 0.45:
            y += a * np.sin(TAU * f * t + R.uniform(0, 0.6)) * np.exp(-t / tau)
    return y * (1 - np.exp(-t / attack)) * tidy(len(t))


def tidy(n, out=0.006):
    """A short fade at the end, so nothing clicks."""
    w = np.ones(n)
    k = min(n, int(out * SR))
    w[n - k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return w


def about(parts, k=0.04, pitch=1.0):
    """The same thing struck a little differently."""
    return [(f * pitch * R.uniform(1 - k / 4, 1 + k / 4), a * R.uniform(1 - k * 3, 1 + k * 3), t * R.uniform(1 - k, 1 + k)) for f, a, t in parts]


def rush(d, path, width=0.8, flutter=0.0, rate=26):
    """Moving air or paper: noise whose pitch and level follow `path`, a list of (share of the time, pitch, level)."""
    n = int(d * SR)
    W, H = 1024, 256
    x = np.pad(R.standard_normal(n + W), (W, W))
    win = np.sqrt(np.hanning(W + 1)[:W])
    k = np.arange(0, len(x) - W, H)
    F = np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x, W)[k] * win, axis=1)
    s = np.clip((k + W / 2 - W) / n, 0, 1)
    p = np.array(path, float)
    centre, level = np.exp(np.interp(s, p[:, 0], np.log(p[:, 1]))), np.interp(s, p[:, 0], p[:, 2])
    f = np.maximum(np.fft.rfftfreq(W, 1 / SR), 20)
    shape = np.exp(-0.5 * (np.log2(f[None, :] / centre[:, None]) / width) ** 2)
    shape /= np.sqrt(np.sum(shape ** 2, axis=1, keepdims=True)) / 12
    y = np.zeros(len(x))
    for i, row in zip(k, np.fft.irfft(F * shape * level[:, None], W, axis=1) * win):
        y[i:i + W] += row
    y = y[W:W + n]
    if flutter:
        slow = np.interp(np.arange(n) / SR * rate, np.arange(int(d * rate) + 3), R.uniform(1 - flutter, 1, int(d * rate) + 3))
        y *= slow
    return y * tidy(n, 0.02) * np.minimum(1, np.arange(n) / (0.004 * SR)) * 0.25


# ---- the band ----

def gong(m, v=0.7):
    """One gong of the kulintang, struck on its boss with a soft wooden stick."""
    f = hz(m)
    t = axis(2.4)
    y = np.zeros_like(t)
    size = (330 / f) ** 0.4
    for r, a, tau in [(1, 1, 0.8), (2.003, 0.30, 0.42), (2.72, 0.13, 0.26), (3.01, 0.07, 0.22), (4.17, 0.06, 0.14), (5.42, 0.035, 0.09)]:
        a *= (0.4 + 0.6 * v) ** (r - 1) * 0.5  # a harder stroke is a brighter one
        k = 1 + 0.0013 * R.uniform(0.6, 1.4)  # no gong is perfectly round, so it beats against itself
        y += a * (np.sin(TAU * f * r * t) + np.sin(TAU * f * r * k * t + 0.9)) * np.exp(-t / (tau * size))
    y *= 1 - np.exp(-t / 0.0011)
    k = hiss(0.014, 350, 2400) * np.exp(-axis(0.014) / 0.003)
    y[:len(k)] += k * 0.5
    return y * v * tidy(len(t), 0.1)


def agung(m, v=0.8, d=5.0):
    """The big gong: the first stroke of each part."""
    f = hz(m)
    t = axis(d)
    y = np.zeros_like(t)
    bend = f * (t + 0.012 * 0.06 * (1 - np.exp(-t / 0.06)))
    for r, a, tau in [(1, 0.5, 1.5), (1.502, 0.16, 0.8), (1.995, 0.62, 1.4), (2.51, 0.18, 0.8), (2.99, 0.34, 0.9), (4.02, 0.2, 0.6), (5.3, 0.1, 0.35), (6.7, 0.05, 0.2)]:
        y += a * 0.5 * (np.sin(TAU * r * bend) + np.sin(TAU * r * bend * (1 + 0.004 / r) + 0.5)) * np.exp(-t / tau)
    y *= 1 - np.exp(-t / 0.004)
    return y * v * tidy(len(t), 0.4)


def bamboo(f, v=0.7, tau=0.06):
    """A bamboo tube: a hollow note that is gone at once."""
    t = axis(max(0.12, tau * 5))
    y = sum(a * np.sin(TAU * f * r * (t + 0.03 * 0.02 * (1 - np.exp(-t / 0.02)))) * np.exp(-t / (tau * q)) for r, a, q in [(1, 1, 1), (2.42, 0.28, 0.5), (4.1, 0.1, 0.3)])
    y *= 1 - np.exp(-t / 0.0008)
    k = hiss(0.02, f * 2, min(7000, f * 9)) * np.exp(-axis(0.02) / 0.0045)
    y[:len(k)] += k * 0.7
    return y * v * tidy(len(t), 0.02)


def pluck(m, v=0.6, d=1.4, bright=0.5):
    """A course of two steel strings, plucked, as on a banduria."""
    f = hz(m)
    t = axis(d)
    y = np.zeros_like(t)
    for n in range(1, 22):
        fn = f * n * np.sqrt(1 + 1.6e-4 * n * n)
        if fn > 9000:
            break
        a = np.sin(n * np.pi * 0.19) / n * np.exp(-n * (1 - bright) * 0.16)
        tau = 0.75 * (330 / f) ** 0.5 / (1 + 0.09 * n ** 1.35)
        y += a * (np.sin(TAU * fn * t) + 0.8 * np.sin(TAU * fn * 1.0011 * t + n)) * np.exp(-t / tau)
    y *= 1 - np.exp(-t / 0.0007)
    k = hiss(0.008, 1500, 6000) * np.exp(-axis(0.008) / 0.0018)
    y[:len(k)] += k * 0.35
    return y * v * 0.6 * tidy(len(t), 0.05)


def tremolo(m, d, v=0.6):
    """A long note on a banduria: the pick runs back and forth, and the note swells and settles."""
    strokes = [pluck(m, 1, 0.5, br) for br in (0.55, 0.42, 0.5, 0.38)]
    n = max(1, round(d * 13.6))
    y = np.zeros(int((d + 0.6) * SR))
    for i in range(n):
        x = strokes[i % 4] * v * (1.0 if i % 2 == 0 else 0.8) * (0.62 + 0.38 * np.sin(np.pi * (i + 0.5) / n)) * R.uniform(0.92, 1.06)
        k = max(0, int((i / 13.6 + R.normal(0, 0.0022)) * SR))
        x = x[:len(y) - k]
        y[k:k + len(x)] += x
    return y * tidy(len(y), 0.05)


def bass(m, d, v=0.7):
    f = hz(m)
    t = axis(d + 0.12)
    y = 0.8 * np.sin(TAU * f * t) + 0.6 * np.sin(TAU * 2 * f * t + 0.3) * np.exp(-t / 0.6) + 0.34 * np.sin(TAU * 3 * f * t) * np.exp(-t / 0.3) + 0.16 * np.sin(TAU * 4 * f * t) * np.exp(-t / 0.18)
    env = (1 - np.exp(-t / 0.006)) * (0.55 + 0.45 * np.exp(-t / 0.28)) * np.clip((d + 0.1 - t) / 0.1, 0, 1)
    return np.tanh(y * 0.9) * env * v


def kick(v=0.8):
    t = axis(0.42)
    y = np.sin(TAU * (54 * t + 96 * 0.024 * (1 - np.exp(-t / 0.024)))) * np.exp(-t / 0.10) * (1 - np.exp(-t / 0.001))
    k = hiss(0.01, 400, 3200) * np.exp(-axis(0.01) / 0.002)
    y[:len(k)] += k * 0.6
    return np.tanh(y * 1.25) * v * tidy(len(t), 0.05)


def shaker(v=0.5):
    t = axis(0.09)
    return hiss(0.09, 5200, 11500) * (1 - np.exp(-t / 0.007)) * np.exp(-t / 0.02) * v * tidy(len(t))


SAW = {}


def saw(f, t, top):
    """A soft-edged saw wave with nothing above `top`."""
    n = max(1, int(top * 1.6 / f))
    if (n, round(f)) not in SAW:
        x = np.arange(4097) / 4096
        SAW[(n, round(f))] = sum(np.sin(TAU * k * x) / k / (1 + (k * f / top) ** 4) for k in range(1, n + 1))
    return np.interp((f * t + R.uniform()) % 1, np.arange(4097) / 4096, SAW[(n, round(f))])


def pad(notes, d, top=900, rise=0.8, fall=0.9):
    """Air: many quiet voices, each a little out of tune, spread from left to right."""
    t = axis(d + fall)
    y = np.zeros((2, len(t)))
    for m in notes:
        for k, side in [(-0.0032, 0.15), (0.0009, 0.5), (0.0029, 0.85), (-0.0011, 0.35), (0.0016, 0.65)]:
            s = saw(hz(m) * (1 + k), t, top) * (330 / hz(m)) ** 0.25
            y[0] += s * np.cos(side * np.pi / 2)
            y[1] += s * np.sin(side * np.pi / 2)
    env = np.sin(np.clip(t / rise, 0, 1) * np.pi / 2) ** 2 * np.cos(np.clip((t - d) / fall, 0, 1) * np.pi / 2) ** 2
    return y * env / len(notes) / 5


# ---- the desk ----

dry = {k: np.zeros((2, N + TAIL)) for k in ('band', 'air', 'low', 'things')}
room, hall = np.zeros((2, N + TAIL)), np.zeros((2, N + TAIL))


def put(bus, x, t, g=1.0, pan=0.0, close=0.0, far=0.0):
    """Places a sound at time t. `close` and `far` say how much of it reaches the room and the hall."""
    i = round(t * SR)
    if x.ndim == 1:
        a = (np.clip(pan, -1, 1) + 1) * np.pi / 4
        x = np.stack([x * np.cos(a), x * np.sin(a)]) * 1.2
    if i < 0:
        x, i = x[:, -i:], 0
    n = min(x.shape[1], N + TAIL - i)
    if n <= 0:
        return
    dry[bus][:, i:i + n] += x[:, :n] * g
    if close:
        room[:, i:i + n] += x[:, :n] * g * close
    if far:
        hall[:, i:i + n] += x[:, :n] * g * far


def space(x, length, bright, early):
    """An echo: noise that dies away, the high part first."""
    n = int(length * 1.3 * SR)
    t = np.arange(n) / SR
    out = np.zeros_like(x)
    m = 2 ** int(np.ceil(np.log2(x.shape[1] + n)))
    for c in (0, 1):
        ir = np.zeros(n)
        for lo, hi, k in [(150, 700, 1.0), (700, 2400, 0.85), (2400, bright, 0.5)]:
            ir += band(R.standard_normal(n), lo, hi, 3) * np.exp(-t * 6.9 / (length * k))
        ir *= 1 - np.exp(-t / early)
        ir = np.concatenate([np.zeros(int(early * SR)), ir])[:n]
        ir /= np.sqrt(np.sum(ir ** 2))
        out[c] = np.fft.irfft(np.fft.rfft(x[c], m) * np.fft.rfft(ir, m), m)[:x.shape[1]]
    return out


# ---- the things on screen ----

WOOD = [(168, 0.9, 0.05), (356, 0.5, 0.035), (690, 0.22, 0.022), (1240, 0.1, 0.014)]
TIN = [(1130, 0.3, 0.085), (1870, 0.26, 0.07), (2790, 0.2, 0.05), (3840, 0.13, 0.035), (5210, 0.07, 0.025)]
BOX = [(118, 1, 0.055), (241, 0.5, 0.035), (463, 0.22, 0.02)]
STONE = [(74, 1, 0.13), (139, 0.55, 0.08), (262, 0.25, 0.045), (520, 0.12, 0.025)]
COIN = [(3170, 0.8, 0.15), (5490, 0.7, 0.11), (7380, 0.4, 0.08), (9890, 0.25, 0.05), (12400, 0.12, 0.035)]
LATCH = [(236, 0.7, 0.04), (655, 0.5, 0.03), (1480, 0.42, 0.025), (3320, 0.22, 0.016)]
SLAT = [(530, 0.5, 0.012), (1230, 0.5, 0.014), (2370, 0.4, 0.011), (3900, 0.22, 0.008)]


def hit(parts, v=1.0, noise=(400, 4000, 0.006, 0.4), pitch=1.0, d=None):
    """Something lands: its own notes, and the short crack of the contact."""
    d = d or max(0.12, max(p[2] for p in parts) * 6)
    y = modes(about(parts, pitch=pitch), d)
    lo, hi, tau, k = noise
    c = hiss(min(d, tau * 6), lo, hi) * np.exp(-axis(min(d, tau * 6)) / tau)
    y[:len(c)] += c * k * 1.6
    return y * v


def bounces(land, h, g, keep, times, least=0.05):
    """When and how hard a falling thing lands, by the same rule as drop() in ease.js."""
    v = np.sqrt(2 * g * min(h, 1.6)) * keep
    out, t, k = [(land, 1.0)], land, keep
    for _ in range(times):
        t += 2 * v / g
        v *= keep
        out.append((t, k))
        k *= keep
    return [(x, y) for x, y in out if y > least]


def foley():
    P = 0.16  # the cabinet stands a little to the right
    # 1. one can
    put('things', rush(0.42, [(0, 2600, 0), (0.7, 900, 0.5), (0.92, 420, 1), (1, 300, 0)], 0.7), Q['land'] - 0.4, 0.5, P, 0.2)
    for t, k in bounces(Q['land'], 3.3, 26, 0.2, 2, 0.03):
        put('things', hit(WOOD, 1, (200, 2500, 0.008, 0.5), 0.92), t, 0.95 * k ** 0.8, P, 0.35, 0.10)
        put('things', hit(TIN, 1, (1500, 7000, 0.004, 0.35)), t + 0.001, 0.62 * k ** 0.6, P, 0.3, 0.12)
    for i in range(7):  # the jar rattles
        put('things', hit([(1950, 0.5, 0.02), (4100, 0.4, 0.015)], 1, (2000, 8000, 0.003, 0.3), R.uniform(0.9, 1.2)), Q['land'] + 0.02 + i * 0.024, 0.07 * 0.75 ** i, -0.2, 0.3)
    # the scan
    put('things', rush(Q['scan'][1] - Q['scan'][0], [(0, 1800, 0), (0.2, 2400, 0.4), (0.8, 3600, 0.5), (1, 4200, 0)], 0.35), Q['scan'][0], 0.10, 0.25, 0.1)
    t = axis(0.11)
    beep = (np.sin(TAU * hz(98) * t) + 0.12 * np.sin(TAU * 2 * hz(98) * t)) * np.clip(t / 0.003, 0, 1) * np.clip((0.105 - t) / 0.006, 0, 1)
    put('things', beep, Q['beep'], 0.17, 0.25, 0.4, 0.12)
    # the printer: twenty lines, four small pushes each
    a, z = Q['print']
    for i in range(Q['steps']):
        at, line = a + (z - a) * i / Q['steps'], np.zeros(int(0.09 * SR))
        for k in range(5):
            y = hit([(1720, 0.5, 0.004), (2950, 0.5, 0.004), (640, 0.4, 0.008)], 1, (1800, 7500, 0.0035, 0.9), R.uniform(0.96, 1.04), 0.024)
            j = int(k * 0.0122 * SR)
            line[j:j + len(y)] += y[:len(line) - j] * (1.0 if k == 0 else 0.72)
        put('things', line, at, 0.30 * (1.18 if i % 4 == 0 else 0.86 if i % 2 == 0 else 0.68), 0.28, 0.3, 0.05)
    # 22.00 change
    for i, c in enumerate(Q['coins']):
        f = R.uniform(0.93, 1.08) * (0.94 if i < 2 else 1.12)
        for t, k in bounces(c, 1.9, 24, 0.3, 3, 0.02):
            put('things', hit(COIN, 1, (3000, 12000, 0.002, 0.35), f), t, 0.26 * k ** 0.7, -0.25 + 0.17 * i, 0.35, 0.10)
            put('things', hit([(880, 0.6, 0.012), (420, 0.5, 0.016)], 1, (600, 3000, 0.003, 0.3)), t, 0.16 * k, -0.25 + 0.17 * i, 0.3)
    # the camera and the paper climb
    for (a, z), g in [(Q['lift1'], 0.34), (Q['lift2'], 0.26)]:
        put('things', rush(z - a, [(0, 500, 0), (0.45, 1500, 1), (0.6, 1300, 0.8), (1, 420, 0)], 0.9, 0.45, 34), a, g, 0.1, 0.1, 0.2)
        put('things', rush(z - a, [(0, 160, 0), (0.5, 330, 1), (1, 150, 0)], 0.6), a, g * 0.9, 0, 0, 0.15)
    # 2. one can fewer
    s = Q['sold']
    put('things', hit(LATCH, 1, pitch=1.25), s - 0.03, 0.34, 0.3, 0.3)
    put('things', hit(BOX, 1, (150, 1600, 0.014, 0.6)), s + 0.44, 0.80, 0.32, 0.35, 0.06)
    put('things', hit(TIN, 1, (1500, 6000, 0.004, 0.3), 1.06), s + 0.445, 0.24, 0.32, 0.3)
    put('things', rush(0.8, [(0, 240, 0), (0.25, 420, 1), (0.6, 380, 0.7), (1, 240, 0)], 0.7, 0.5, 44), s + 0.08, 0.30, 0.1, 0.2)
    for i in range(1, 11):
        put('things', hit([(1510, 0.4, 0.03), (2680, 0.45, 0.034), (4150, 0.25, 0.024), (6050, 0.14, 0.016)], 1, (2000, 7000, 0.002, 0.25), R.uniform(0.94, 1.08)), s + 0.44 + i * 0.042, 0.21 * 0.93 ** i, 0.3 - 0.05 * i, 0.3, 0.05)
    # rows of print
    for (a, z), rows in [(Q['stockInk'], 5), (Q['ledgerInk'], 7), ([Q['form'], Q['form'] + 0.9], 4)]:
        for i in range(rows):
            t = a + (z - a) * i / rows
            for k in range(6):
                put('things', hit([(2100, 0.4, 0.003)], 1, (2400, 8000, 0.0025, 0.8), d=0.02), t + k * 0.0125, 0.062, 0.42, 0.2)
    # 3. three weights on a scale
    for t, m, g, p in [(Q['weights'][0], 50, 0.62, 0.0), (Q['weights'][1], 57, 0.52, 0.36), (Q['weights'][2], 69, 0.44, 0.36)]:
        f = hz(m)
        put('things', hit([(f, 0.8, 0.34), (f * 2, 0.35, 0.22), (f * 3.01, 0.14, 0.14), (1960, 0.12, 0.16), (3240, 0.09, 0.12), (4870, 0.05, 0.08)], 1, (900, 5200, 0.004, 0.35)), t, g, p, 0.3, 0.22)
        put('things', hit(BOX, 1, (150, 1200, 0.008, 0.4)), t, g * 0.55, p, 0.3)
    # the tax form comes up from below
    f = Q['form']
    put('things', rush(0.62, [(0, 380, 0), (0.35, 1100, 1), (0.7, 1900, 0.6), (1, 900, 0)], 0.75, 0.5, 30), f - 0.02, 0.44, 0.12, 0.2, 0.1)
    put('things', hit(BOX, 1, (300, 3000, 0.02, 0.8), 1.3), f + 0.5, 0.30, 0.12, 0.35)
    put('things', rush(Q['push'][1] - Q['push'][0], [(0, 200, 0), (0.6, 520, 1), (1, 300, 0)], 0.7), Q['push'][0], 0.2, 0, 0, 0.1)
    # its digits turn
    n = Q['roll']
    for k in range(9):
        put('things', hit([(2250, 0.5, 0.007), (3900, 0.35, 0.005), (980, 0.4, 0.010)], 1, (2000, 7000, 0.002, 0.5), 1 + 0.018 * k), n + 0.02 + k * 0.062 * (1 + 0.05 * k), 0.23, -0.05 + 0.05 * k, 0.3, 0.04)
    # the shelves close up, and six more rooms slide in
    put('things', rush(Q['pull'][1] - Q['pull'][0], [(0, 700, 0), (0.5, 420, 0.9), (0.8, 220, 1), (1, 160, 0)], 0.8), Q['pull'][0], 0.4, 0, 0, 0.15)
    for t, g in zip(Q['shut'], (0.72, 1.0)):
        put('things', hit(STONE, 1, (150, 1900, 0.012, 0.6), 1.15), t, g, 0.05, 0.4, 0.2)
        put('things', hit(WOOD, 1, (300, 3000, 0.007, 0.5)), t, g * 0.55, 0.05, 0.4, 0.1)
    for i, t in enumerate(Q['dock']):
        p, up = (0.18, 0.52)[i // 3], 1 + 0.055 * i
        put('things', rush(0.5, [(0, 300, 0), (0.75, 900, 0.7), (0.96, 1500, 1), (1, 900, 0)], 0.7), t - 0.49, 0.30, min(1, p + 0.35), 0.1, 0.05)
        put('things', hit(WOOD, 1, (250, 3600, 0.007, 0.6), up), t, 0.62, p, 0.4, 0.12)
        put('things', hit(BOX, 1, (120, 900, 0.01, 0.3), up), t, 0.55, p, 0.3)
    # 4. the paper runs
    a, z = Q['burst'], Q['leave'] + 0.5
    d = z - a
    run = rush(d, [(0, 2300, 0), (0.05, 2600, 1), (0.5, 2500, 0.75), (0.93, 2900, 0.95), (1, 3400, 0)], 0.75, 0.55, 40)
    side = np.interp(np.linspace(0, 1, len(run)), [0, 0.25, 0.62, 0.72, 1], [-0.2, 0.15, 0.2, 0.55, 0.6])
    put('things', np.stack([run * np.cos((side + 1) * np.pi / 4), run * np.sin((side + 1) * np.pi / 4)]), a, 0.20, 0, 0.15, 0.1)
    w = Q['wake']
    # payroll: the card goes in, the clock stamps it
    for t, g, p in [(w[0], 0.62, 0.2), (Q['again'], 0.50, -0.1)]:
        put('things', hit(LATCH, 1, (1500, 6000, 0.004, 0.5), 1.35), t + 0.15, g * 0.45, p, 0.3)
        put('things', hit(LATCH, 1, (300, 4500, 0.007, 0.7), 0.85), t + 0.22, g, p, 0.35, 0.06)
        put('things', hit([(hz(86), 0.6, 0.5), (hz(86) * 2.01, 0.2, 0.3), (hz(86) * 2.76, 0.12, 0.2)], 1, (3000, 9000, 0.002, 0.1)), t + 0.225, g * 0.20, p, 0.3, 0.25)
    # manufacturing: a press on every beat
    k = 0
    while w[1] + (k + 0.72) * BEAT < Q['shutters'][3]:
        t, g = w[1] + (k + 0.72) * BEAT, 0.5 if k < 2 else 0.17
        put('things', hit([(131, 1, 0.05), (262, 0.4, 0.03), (930, 0.2, 0.018)], 1, (300, 2400, 0.007, 0.5)), t, g, 0.18, 0.3)
        put('things', hiss(0.16, 3200, 9000) * np.exp(-axis(0.16) / 0.04), t + 0.03, g * 0.22, 0.18, 0.2)
        k += 1
    # buying: the truck stops, the cartons land
    t = axis(1.0)
    motor = band(np.sign(np.sin(TAU * (74 * t - 16 * t * t))) + 0.5 * R.standard_normal(len(t)), 45, 330, 2) * np.interp(t, [0, 0.3, 0.75, 0.95, 1], [0, 1, 0.6, 0.12, 0])
    put('things', motor, w[2] - 0.32, 0.20, 0.1, 0.2)
    put('things', hiss(0.26, 3500, 9500) * np.exp(-axis(0.26) / 0.07), w[2] + 0.52, 0.17, 0.2, 0.3)
    for land, g in [(w[2] + 0.62, 0.62), (w[2] + 0.92, 0.70), (Q['extra'], 0.62)]:
        for t, k in bounces(land, 2.1, 20, 0.2, 1, 0.1):
            put('things', hit(BOX, 1, (150, 1900, 0.012, 0.7), R.uniform(0.95, 1.1)), t, g * k, 0.24, 0.35, 0.05)
    # assets: the fan comes on and stays on
    a, z = w[3], Q['shutters'][8] + 0.35
    n = int((z - a) * SR)
    t = np.arange(n) / SR
    turn = np.where(t < 1.1, t * t / 2.2, t - 0.55) * 2.3 * 3
    air = band(R.standard_normal(n), 170, 1100, 2) * (0.72 + 0.28 * np.sin(TAU * turn)) * np.clip(t / 1.1, 0, 1) ** 1.5 * np.clip((z - a - t) / 0.12, 0, 1)
    near = np.interp(t + a, [a, Q['look'][1], Q['glide'][0] + 2.6, Q['glide'][1], Q['back'][1]], [0.75, 0.7, 1.7, 2.0, 0.6])
    put('things', air * near, a, 0.030, 0.42, 0.2)
    put('things', hit(LATCH, 1, (1500, 6000, 0.003, 0.4), 1.6), a, 0.26, 0.45, 0.3)
    # projects: the crane sets a floor
    t = axis(1.25)
    winch = band(np.sign(np.sin(TAU * (92 * t + 14 * t * t))), 160, 1200, 2) * np.interp(t, [0, 0.15, 1.05, 1.25], [0, 1, 0.8, 0])
    put('things', winch, w[4] - 0.45, 0.045, 0.5, 0.2)
    put('things', hit(STONE, 1, (120, 900, 0.03, 0.7)), w[4] + 0.79, 0.95, 0.48, 0.4, 0.14)
    # selling: the awning swings up, the sign turns, the shop bell rings
    put('things', rush(0.42, [(0, 500, 0), (0.4, 1500, 1), (1, 700, 0)], 0.7, 0.4, 30), w[5] - 0.06, 0.40, 0.5, 0.2, 0.05)
    put('things', hit(BOX, 1, (400, 4000, 0.014, 0.9), 1.5), w[5] + 0.30, 0.36, 0.5, 0.35)
    for t, m, g in [(w[5] + 0.42, 90, 0.17), (w[5] + 0.58, 93, 0.13)]:
        f = hz(m)
        put('things', hit([(f, 1, 0.55), (f * 2.01, 0.25, 0.3), (f * 2.76, 0.16, 0.22), (f * 5.4, 0.05, 0.06)], 1, (4000, 11000, 0.002, 0.12)), t, g, 0.5, 0.25, 0.35)
    # 5. a closer look
    a, z = Q['look']
    put('things', rush(z - a, [(0, 220, 0), (0.5, 620, 1), (1, 260, 0)], 0.8), a, 0.22, 0.1, 0, 0.15)
    a, z = Q['back']
    put('things', rush(z - a, [(0, 420, 0), (0.5, 300, 1), (1, 160, 0)], 0.8), a, 0.22, 0, 0, 0.15)
    # dusk: crickets, far away
    a, z = 42.6, Q['on'] + 0.35
    for who, (f, p) in enumerate([(4350, -0.75), (4710, 0.8)]):
        t0 = a + 0.31 * who
        while t0 < z:
            t = axis(0.26)
            chirp = np.sin(TAU * f * t) * np.clip(np.sin(TAU * 27 * t), 0, 1) ** 1.5 * np.sin(np.pi * t / 0.26)
            put('things', chirp, t0, 0.020 * np.interp(t0, [a, a + 1.2, Q['on'], z], [0.2, 1, 1, 0.3]), p, 0.2, 0.5)
            t0 += R.uniform(0.52, 0.62)
    # 6. nine shutters come down
    for i, s in enumerate(Q['shutters']):
        p, up = -0.18 + 0.32 * (i % 3), R.uniform(0.94, 1.08)
        for j in range(15):
            u = ((j + 1) / 16) ** (1 / 1.35)
            put('things', hit(SLAT, 1, (900, 6500, 0.004, 0.8), up * R.uniform(0.95, 1.06), 0.05), s + Q['fall'] * u, 0.12 * (0.45 + 0.55 * u), p, 0.35, 0.05)
        put('things', hit([(104, 1, 0.07), (263, 0.55, 0.06), (590, 0.45, 0.07), (1120, 0.3, 0.06), (2080, 0.2, 0.045)], 1, (300, 5000, 0.01, 0.7), up), s + Q['fall'], 0.44 if i < 8 else 0.66, p, 0.4, 0.14)
    # the lights come on
    for i in range(9):
        t = Q['on'] + i * 0.075
        put('things', hit([(3420, 0.5, 0.013), (5230, 0.35, 0.010), (7800, 0.2, 0.007)], 1, (3000, 11000, 0.002, 0.4), R.uniform(0.95, 1.06)), t, 0.17, -0.18 + 0.32 * (i % 3), 0.4, 0.15)
        put('things', hit([(3420, 0.5, 0.009), (5230, 0.3, 0.007)], 1, (3000, 11000, 0.0015, 0.3), R.uniform(0.95, 1.06)), t + 0.055, 0.09, -0.18 + 0.32 * (i % 3), 0.4, 0.1)
    # the red sheet flies past
    a, z = Q['whip']
    put('things', rush(z - a, [(0, 420, 0), (0.22, 1500, 0.8), (0.42, 3000, 1), (0.62, 1500, 0.7), (1, 420, 0)], 0.95, 0.6, 30), a, 1.05, 0.0, 0.1, 0.35)
    put('things', rush(z - a, [(0, 130, 0), (0.4, 300, 1), (1, 120, 0)], 0.6), a, 0.7, 0, 0, 0.2)
    # 7. morning: two birds
    for t0, f, p in [(51.35, 4100, -0.6), (51.56, 4500, -0.6), (52.02, 3800, 0.65), (52.17, 4300, 0.65), (55.9, 4200, -0.7), (56.08, 4550, -0.7)]:
        t = axis(0.085)
        put('things', np.sin(TAU * (f * t + 5200 * t * t)) * np.sin(np.pi * t / 0.085) ** 1.4, t0, 0.028, p, 0.1, 0.9)
    # the star lands on the letter
    s = Q['star']
    put('things', rush(0.36, [(0, 3600, 0), (0.7, 1700, 0.6), (0.95, 900, 1), (1, 700, 0)], 0.6), s - 0.35, 0.18, 0.3, 0.1, 0.1)
    for t, k in bounces(s, 3.4, 26, 0.2, 1, 0.1):
        put('things', hit([(hz(98), 0.6, 0.75), (hz(98) * 1.498, 0.28, 0.6), (hz(98) * 2.76, 0.16, 0.28), (hz(98) * 5.4, 0.05, 0.07)], 1, (4000, 12000, 0.002, 0.2)), t, 0.27 * k ** 0.8, 0.3, 0.25, 0.55)
        put('things', hit(WOOD, 1, (300, 3000, 0.006, 0.4), 1.5), t, 0.34 * k, 0.3, 0.3)
    # every headline rises with a breath of paper
    for k in ('title1', 'title2', 'title3', 'title4', 'title5', 'title6', 'tag'):
        put('things', rush(0.38, [(0, 2200, 0), (0.25, 3600, 1), (1, 5200, 0)], 0.6), Q[k], 0.11, -0.45, 0, 0.15)


# ---- the music ----

D, BM, G, A = 0, 1, 2, 3
ROOT = {D: 38, BM: 35, G: 31, A: 33}
AIR = {D: [50, 57, 64, 66], BM: [47, 54, 62, 69], G: [43, 50, 59, 62, 69], A: [45, 52, 57, 62, 64]}
ROW = [62, 64, 66, 69, 71, 74, 76, 78, 81]  # the gongs, low to high: D major without its 4th and 7th
BARS = [D, D, D, G, D, BM, G, D, BM, A, D, BM, G, A, D, BM, G, A, G, D, A, G, D, D, D]
_ = -1
TUNE = {
    D: [5, _, 3, _, 2, 3, _, 5, _, 6, _, 5, 3, _, 5, _],
    BM: [4, _, 2, _, 4, 5, _, 4, _, 6, _, 5, 4, _, 2, _],
    G: [4, _, 5, _, 7, 5, _, 4, _, 5, _, 7, 6, _, 5, _],
    A: [6, _, 3, _, 4, 6, _, 7, _, 6, _, 4, 3, _, 6, _],
}
STRUM = {D: [62, 69, 76, 69, 66, 69, 74, 69], BM: [59, 66, 74, 66, 69, 66, 73, 66], G: [55, 62, 71, 62, 69, 62, 74, 62], A: [57, 64, 71, 64, 69, 64, 73, 64]}


def human(ms=5):
    return R.normal(0, ms / 1000 * 0.5)


def groove(bar, power, strings=0.0, kicks=(0, 8, 11), clack=True, skip=()):
    t0, c, six = b(4 * bar), BARS[bar], BEAT / 4
    for s in range(16):
        if s in skip:
            continue
        t = t0 + s * six
        if s in kicks:
            put('low', kick(0.95 if s % 8 == 0 else 0.6), t, 0.56 * power)
        if clack and s in (4, 12):
            put('band', bamboo(587, 0.8, 0.032), t, 0.34 * power, -0.22, 0.4, 0.16)
            put('band', bamboo(880, 0.6, 0.02), t + 0.004, 0.2 * power, -0.22, 0.4, 0.16)
        swing = 0.012 if s % 2 else 0
        put('band', shaker(R.uniform(0.75, 1) * (1.0 if s % 4 == 2 else 0.6 if s % 2 == 0 else 0.42)), t + swing + human(3), 0.30 * power, 0.34, 0.12, 0.04)
        if s in (3, 6, 10, 14):
            m = ROOT[c] + (24 if s in (3, 14) else 19 if s == 6 else 12)
            put('band', bamboo(hz(m), 0.9, 0.085), t + human(3), 0.42 * power, 0.12 if s % 4 else -0.1, 0.3, 0.06)
        if s in (0, 6, 8, 14):
            put('low', bass(ROOT[c] + (12 if s == 14 else 0), six * {0: 5, 6: 1.6, 8: 5, 14: 1.7}[s], 0.8), t, 0.27 * power)
        if strings and s % 2 == 0:
            put('band', pluck(STRUM[c][s // 2], 0.7, 1.1, 0.45), t + human(4), strings * (1.0 if s % 4 == 0 else 0.72), 0.45 if (s // 2) % 2 else -0.4, 0.15, 0.22)


def tune(bar, g, pattern=None, every=1):
    six = BEAT / 4
    for s, n in enumerate(pattern or TUNE[BARS[bar]]):
        if n >= 0 and s % every == 0:
            v = 0.85 if s % 8 == 0 else 0.7 if s % 4 == 0 else 0.55
            put('band', gong(ROW[n], v * R.uniform(0.92, 1.05)), b(4 * bar) + s * six + human(4), g, -0.35 + 0.085 * n, 0.12, 0.30)


def music():
    # air under everything, one chord to a bar
    level = [0.5, 0.5, 0.45, 0.6, 0.7, 0.7, 0.85, 0.7, 0.7, 0.95, 1.0, 1.0, 1.0, 1.05, 0.95, 0.95, 1.1, 1.1, 0.8, 1.1, 1.1, 0.55, 0.95, 0.9, 0.5]
    top = [500, 560, 620, 800, 800, 800, 950, 850, 900, 1300, 1500, 1500, 1500, 1700, 1300, 1300, 1400, 1300, 600, 1700, 2100, 700, 1500, 1200, 800]
    for i, c in enumerate(BARS):
        t0, d = b(4 * i), b(4)
        if i == 20:
            d = Q['cut'] - t0 - 0.12  # breath before the red sheet
        if i == 21:
            t0, d = Q['cut'] + 0.35, b(4 * 22) - Q['cut'] - 0.35
        if i == 24:
            continue
        put('air', pad(AIR[c], d if i < 23 else b(6.2), top[i], 0.9 if i else 1.6, 0.8 if i < 23 else 2.2), t0 - (0.12 if i else 0), 0.40 * level[i], far=0.35)

    # bars 1 to 4: nearly nothing, so the can, the beep, the printer and the coins are the band
    put('low', agung(38, 0.8), Q['land'], 0.30, far=0.25)
    for n, g, m in [(4, 0.30, 5), (5, 0.24, 3), (6, 0.28, 4), (7.5, 0.20, 3), (10, 0.26, 5), (11.5, 0.2, 6), (13, 0.26, 4)]:
        put('band', gong(ROW[m], 0.6), b(n), g, -0.35 + 0.085 * m, 0.12, 0.45)
    for n in (9, 10, 11, 12, 13):
        put('low', kick(0.8), b(n), 0.34)
        put('band', bamboo(hz(62), 0.8, 0.07), b(n + 0.75), 0.2, -0.1, 0.3, 0.05)
    for i in range(8):  # a run of bamboo up to the shelf
        put('band', bamboo(hz([50, 57, 62, 62, 66, 69, 74, 74][i]), 0.8, 0.07), b(15 + i / 4), 0.12 + 0.028 * i, -0.3 + 0.08 * i, 0.3, 0.1)

    # bars 5 to 9: a small band in the shop
    put('low', agung(38, 0.9), b(16), 0.34, far=0.3)
    groove(4, 0.62)
    tune(4, 0.25)
    groove(5, 0.66)
    tune(5, 0.25)
    for n in (24, 24.5):
        put('band', gong(ROW[4], 0.6), b(n), 0.22, 0, 0.12, 0.4)
    for s in range(16):  # the scale is the drum in bar 7
        put('band', shaker(0.8 if s % 4 == 2 else 0.45), b(24 + s / 4), 0.17, 0.34, 0.12)
    put('low', bass(31, b(3.6), 0.7), b(24), 0.30)
    groove(7, 0.62)
    tune(7, 0.25)
    groove(8, 0.55, kicks=(0, 8))
    tune(8, 0.22, every=2)

    # bar 10: everything climbs
    for s in range(16):
        k = s / 15
        if s < 15:
            put('band', bamboo(hz([57, 57, 62, 57, 64, 57, 66, 57, 69, 62, 71, 64, 74, 69, 76, 81][s]), 0.9, 0.06), b(36 + s / 4), 0.16 + 0.26 * k, -0.35 + 0.045 * s, 0.35, 0.14)
        put('band', shaker(0.5 + 0.5 * k), b(36 + s / 4), 0.16 + 0.2 * k, 0.34, 0.12, 0.05)
    for n in (36, 37, 38, 38.5, 39, 39.5):
        put('low', kick(0.85), b(n), 0.34 + 0.09 * (n - 36) / 4)
    put('low', bass(33, b(3.8), 0.8), b(36), 0.34)
    put('things', rush(b(3.4), [(0, 500, 0), (0.85, 3600, 0.8), (1, 6500, 1)], 0.8), b(36.6), 0.15, 0, 0, 0.2)

    # bars 11 to 18: the whole band, while the paper runs through nine rooms
    put('low', agung(38, 1.0), b(40), 0.52, far=0.3)
    for i in range(10, 14):
        groove(i, 1.0, 0.085, (0, 7, 8, 11))
        tune(i, 0.33)
    for i, m in enumerate([69, 71, 74, 76]):
        put('band', gong(m, 0.7), b(55 + i / 4), 0.22 + 0.03 * i, -0.1 + 0.1 * i, 0.1, 0.4)
    put('low', agung(38, 1.0), b(56), 0.40, far=0.3)
    groove(14, 0.88, 0.10)
    tune(14, 0.20)
    groove(15, 0.88, 0.10)
    tune(15, 0.18)
    groove(16, 0.80, 0.11, (0, 8))
    tune(16, 0.18)
    groove(17, 0.62, 0.10, (0,), False, skip=(14, 15))
    tune(17, 0.16, every=2)
    # the melody, on two bandurias, while the headline says it
    for at, d, hi, lo in [(56, 1, 69, 66), (57, 1, 74, 69), (58, 2, 78, 74), (60, 1.5, 76, 71), (61.5, 0.5, 74, 71), (62, 2, 71, 66), (64, 1, 74, 71), (65, 1, 76, 71), (66, 1.5, 78, 74), (67.5, 0.5, 76, 71), (68, 3, 76, 69)]:
        put('band', tremolo(hi, b(d) - 0.05, 0.75), b(at) + 0.01, 0.21, -0.22, 0.15, 0.42)
        put('band', tremolo(lo, b(d) - 0.05, 0.7), b(at) + 0.022, 0.13, 0.30, 0.15, 0.42)

    # bar 19: only shutters and evening air. bar 20: the lights, a heartbeat, six bars of the chart growing
    put('low', agung(31, 0.7), b(72), 0.28, far=0.35)
    put('low', agung(38, 0.9), Q['on'], 0.42, far=0.35)
    for i in range(6):
        put('band', pluck([74, 76, 78, 81, 83, 86][i], 0.8, 1.4, 0.6), Q['on'] + 0.5 + 0.135 * i, 0.15 + 0.012 * i, -0.15 + 0.1 * i, 0.1, 0.45)
    for n in (77, 78, 79):
        put('low', kick(0.8), b(n), 0.40)
        put('low', kick(0.6), b(n + 0.25), 0.22)
    for n, m in [(77, 4), (77.75, 5), (78.5, 6), (79.25, 5)]:
        put('band', gong(ROW[m], 0.6), b(n), 0.24, -0.35 + 0.085 * m, 0.12, 0.4)

    # bar 21: into the screen
    for s in range(12):
        k = s / 11
        put('band', bamboo(hz([57, 62, 64, 57, 66, 69, 57, 71, 74, 69, 76, 81][s]), 0.9, 0.055), b(80 + s / 4), 0.14 + 0.24 * k, -0.3 + 0.05 * s, 0.35, 0.14)
        put('band', shaker(0.5 + 0.5 * k), b(80 + s / 4), 0.14 + 0.16 * k, 0.34, 0.12, 0.05)
    for n in (80, 81, 82, 82.5):
        put('low', kick(0.85), b(n), 0.46)
    put('low', bass(33, b(2.9), 0.8), b(80), 0.36)
    put('things', rush(b(3.6), [(0, 400, 0), (0.85, 3000, 0.8), (1, 6200, 1)], 0.8), b(79.6), 0.17, 0, 0, 0.2)
    put('low', agung(38, 0.9), Q['cut'], 0.42, far=0.6)
    put('low', kick(1.0), Q['cut'], 0.55, far=0.3)

    # bars 22 to 25: morning. four notes, one for each point of the star
    for t, m, g in [(b(86), 69, 0.16), (b(87), 71, 0.18)]:
        put('band', gong(m, 0.5), t, g, -0.1, 0.1, 0.6)
    for t, m, g in [(Q['star'], 69, 0.42), (Q['tag'], 74, 0.42), (Q['tag'] + BEAT, 76, 0.42), (Q['mark'], 81, 0.46)]:
        put('band', gong(m, 0.75), t, g, -0.12, 0.12, 0.5)
        put('band', pluck(m - 12, 0.8, 2.2, 0.5), t, 0.16, 0.2, 0.1, 0.5)
        put('band', pluck(m, 0.7, 2.0, 0.5), t + 0.012, 0.10, -0.25, 0.1, 0.5)
    put('low', agung(38, 0.9), Q['star'], 0.40, far=0.35)
    put('low', bass(38, b(3.5), 0.6), Q['star'], 0.24)
    put('low', agung(38, 1.0, 6.0), Q['small'], 0.52, far=0.45)
    for i, m in enumerate([62, 69, 74, 78, 81]):
        put('band', pluck(m, 0.75, 3.0, 0.5), Q['small'] + 0.022 * i, 0.15, -0.35 + 0.17 * i, 0.1, 0.5)


# ---- the mix ----

def level(x):
    """Loudness in LUFS, by the broadcast rule (ITU-R BS.1770, gated)."""
    m = 2 ** int(np.ceil(np.log2(x.shape[1])))
    f = np.maximum(np.fft.rfftfreq(m, 1 / SR), 1e-3)
    s = 1j * f
    shelf = np.abs((1.584864701130855 * s ** 2 + 1.258720930232562 * 1681.974 / 0.7071752 * s + 1681.974 ** 2) / (s ** 2 + s * 1681.974 / 0.7071752 + 1681.974 ** 2))
    cut = np.abs(s ** 2 / (s ** 2 + s * 38.13547 / 0.5003270 + 38.13547 ** 2))
    y = np.fft.irfft(np.fft.rfft(x, m) * shelf * cut, m)[:, :x.shape[1]]
    w, h = int(0.4 * SR), int(0.1 * SR)
    c = np.cumsum(np.pad((y ** 2).sum(0), (1, 0)))
    z = (c[w::h] - c[:-w:h][:len(c[w::h])]) / w
    lu = -0.691 + 10 * np.log10(z + 1e-12)
    k = z[lu > -70]
    gate = -0.691 + 10 * np.log10(k.mean()) - 10
    k = z[lu > max(-70, gate)]
    return -0.691 + 10 * np.log10(k.mean()), lu


def tilt(x, down, up):
    """A little less below 100 Hz, a little more above 2,500 Hz."""
    m = 2 ** int(np.ceil(np.log2(x.shape[1] + 4096)))
    f = np.maximum(np.fft.rfftfreq(m, 1 / SR), 1e-3)
    h = 10 ** ((down / (1 + (f / 100) ** 2) + up / (1 + (2500 / f) ** 2)) / 20)
    return np.fft.irfft(np.fft.rfft(x, m) * h, m)[:, :x.shape[1]]


def limit(x, ceiling):
    """Turns loud peaks down just before they arrive. Looks between the samples too."""
    m = x.shape[1]
    F = np.fft.rfft(x, axis=1)
    over = np.fft.irfft(np.pad(F, ((0, 0), (0, 3 * m // 2 + 1)))[:, :2 * m + 1], 4 * m, axis=1) * 4
    peak = np.abs(over).max(0).reshape(m, 4).max(1)
    need = np.minimum(1, ceiling / np.maximum(peak, 1e-9))
    w = int(0.004 * SR) | 1
    low = np.lib.stride_tricks.sliding_window_view(np.pad(need, w // 2, mode='edge'), w).min(1)
    slow = int(0.05 * SR) | 1
    h = np.hanning(w + 2)[1:-1]
    fast = np.convolve(np.pad(low, w // 2, mode='edge'), h / h.sum(), 'valid')
    h = np.hanning(slow + 2)[1:-1]
    soft = np.convolve(np.pad(np.lib.stride_tricks.sliding_window_view(np.pad(need, slow // 2, mode='edge'), slow).min(1), slow // 2, mode='edge'), h / h.sum(), 'valid')
    return x * np.minimum(fast, 0.5 * fast + 0.5 * soft), 20 * np.log10(np.minimum(fast, 0.5 * fast + 0.5 * soft).min())


def mix():
    t = np.arange(N + TAIL) / SR
    # the air steps back for every kick and bass note
    push = band(np.abs(dry['low']).sum(0), None, 9, 1)
    duck = 1 / (1 + 2.2 * np.maximum(0, push))
    music = dry['band'] * 1.75 + dry['air'] * 1.25 * duck
    # evening closes over the band, and the lights open it again
    dusk = np.interp(t, [Q['sunset'][0] + 2.4, Q['shutters'][0] + 0.3, Q['on'] - 0.02, Q['on'] + 0.12], [0, 1, 1, 0])
    music = music * (1 - dusk) + band(music, None, 780, 2) * dusk * 1.05
    low = band(dry['low'], 30, None, 3)
    wet = space(room, 0.42, 7500, 0.004) * 0.50 + space(hall, 2.3, 6200, 0.018) * 0.42
    x = music + low * 0.92 + band(dry['things'], 48, None, 2) * 1.22 + wet * 1.3
    x = tilt(band(x, 32, 18500, 3), -0.5, 5.0)
    x[:, :] *= np.interp(t, [0, 0.02, END - 1.7, END - 0.05], [0, 1, 1, 0]) ** 1.5
    x = x[:, :N]
    loud, _w = level(x)
    x = x * 10 ** ((-14 - loud) / 20)
    for _i in range(3):  # the limiter takes a little loudness away, so give it back
        y, most = limit(np.tanh(x * 0.55) / 0.55 * 1.0, 10 ** (-1.2 / 20))
        loud, curve = level(y)
        x = x * 10 ** ((-14 - loud) / 20)
    print(f'loudness {loud:.1f} LUFS, peak {20 * np.log10(np.abs(y).max()):.1f} dB, the limiter takes at most {-most:.1f} dB')
    return y


if __name__ == '__main__':
    foley()
    music()
    out = mix()
    data = np.clip(np.round(out.T * (2 ** 23 - 1)), -2 ** 23, 2 ** 23 - 1).astype('<i4')
    with wave.open(sys.argv[2], 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(3)
        f.setframerate(SR)
        f.writeframes(data.reshape(-1, 1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes())
    if len(sys.argv) > 3:  # the parts on their own, for checking
        np.savez(sys.argv[3], **{k: v.astype(np.float32)[:, :N] for k, v in dry.items()}, room=room.astype(np.float32)[:, :N], hall=hall.astype(np.float32)[:, :N])
