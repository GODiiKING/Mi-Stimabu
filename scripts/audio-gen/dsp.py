"""Small DSP toolkit used by generate_audio.py (numpy + scipy only).

Everything is procedural: noise, filters, damped resonators and synthetic
reverbs. Each asset re-seeds the random generator, so the output is
reproducible.
"""
import numpy as np
import scipy.signal as ss

SR = 44100
rng = np.random.default_rng(1)


def seed(name):
    global rng
    rng = np.random.default_rng(abs(hash_str(name)) % (2**32))


def hash_str(s):
    h = 2166136261
    for ch in s.encode():
        h = ((h ^ ch) * 16777619) & 0xFFFFFFFF
    return h


def n_(sec):
    return int(round(sec * SR))


def tvec(n):
    return np.arange(n) / SR


# ---------------- noise ----------------
def white(n):
    return rng.standard_normal(n)


def colored(n, power):
    """power 1 = pink, 2 = brown."""
    X = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = f[1]
    X /= f ** (power / 2)
    y = np.fft.irfft(X, n)
    return y / (np.std(y) + 1e-12)


def pink(n):
    return colored(n, 1)


def brown(n):
    return colored(n, 2)


# ---------------- filters ----------------
def _sos(kind, f, order):
    nyq = SR / 2
    if kind == 'band':
        lo, hi = f
        lo = max(lo, 15)
        hi = min(hi, nyq * 0.97)
        return ss.butter(order, [lo / nyq, hi / nyq], btype='band', output='sos')
    f = min(max(f, 10), nyq * 0.97)
    return ss.butter(order, f / nyq, btype=kind, output='sos')


def lp(x, f, order=2):
    return ss.sosfilt(_sos('low', f, order), x, axis=-1)


def hp(x, f, order=2):
    return ss.sosfilt(_sos('high', f, order), x, axis=-1)


def bp(x, lo, hi, order=2):
    return ss.sosfilt(_sos('band', (lo, hi), order), x, axis=-1)


def reson(x, f, q):
    b, a = ss.iirpeak(min(f, SR / 2 * 0.95), q, fs=SR)
    return ss.lfilter(b, a, x)


def smooth_rand(n, rate_hz, lo=0.0, hi=1.0):
    """Slowly wandering random curve between lo and hi."""
    k = max(4, int(n / SR * rate_hz) + 4)
    pts = rng.uniform(lo, hi, k)
    x = np.linspace(0, k - 3, n)
    i = np.floor(x).astype(int)
    fr = x - i
    fr = fr * fr * (3 - 2 * fr)  # smoothstep between points
    return pts[i] * (1 - fr) + pts[i + 1] * fr


# ---------------- envelopes ----------------
def env_exp(n, tau, attack=0.0005):
    t = tvec(n)
    e = np.exp(-t / tau)
    a = n_(attack)
    if a > 1:
        e[:a] *= np.linspace(0, 1, a)
    return e


def env_ar(n, attack, release, curve=2.0):
    e = np.ones(n)
    a, r = min(n_(attack), n), min(n_(release), n)
    if a > 0:
        e[:a] = np.linspace(0, 1, a) ** curve
    if r > 0:
        e[n - r:] *= np.linspace(1, 0, r) ** curve
    return e


def fade(x, fin=0.005, fout=0.005):
    n = x.shape[-1]
    e = np.ones(n)
    a, b = min(n_(fin), n // 2), min(n_(fout), n // 2)
    if a:
        e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if b:
        e[n - b:] = np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x * e


# ---------------- sources ----------------
def burst(dur, tau, lo=200, hi=8000, order=2):
    n = n_(dur)
    return bp(white(n), lo, hi, order) * env_exp(n, tau)


def modal(freqs, decays, amps, dur, jitter=0.0, attack=0.0004):
    n = n_(dur)
    t = tvec(n)
    y = np.zeros(n)
    for f, d, a in zip(freqs, decays, amps):
        f = f * (1 + rng.uniform(-jitter, jitter))
        if f >= SR / 2 * 0.95:
            continue
        y += a * np.exp(-t / d) * np.sin(2 * np.pi * f * t + rng.uniform(0, 2 * np.pi))
    a = n_(attack)
    if a > 1:
        y[:a] *= np.linspace(0, 1, a)
    return y


def sine_sweep(f0, f1, dur, tau=None):
    n = n_(dur)
    f = np.geomspace(f0, f1, n)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR)
    if tau:
        y *= env_exp(n, tau)
    return y


def thump(f0=90, f1=55, dur=0.15, tau=0.035):
    return sine_sweep(f0, f1, dur, tau)


def click(dur=0.004, lo=1500, hi=9000):
    return burst(dur, dur / 3, lo, hi)


def stick_slip(dur, rate0, rate1, jitter=0.3):
    """Impulse train with drifting rate; the basis for scrapes, creaks and chalk."""
    n = n_(dur)
    rate = np.linspace(rate0, rate1, n) * (1 + jitter * (smooth_rand(n, 12, -1, 1)))
    phase = np.cumsum(rate / SR)
    imp = np.zeros(n)
    idx = np.nonzero(np.diff(np.floor(phase)) > 0)[0]
    imp[idx] = rng.uniform(0.3, 1.0, len(idx))
    return imp


# ---------------- space ----------------
def pan(m, p):
    p = float(np.clip(p, -1, 1))
    a = (p + 1) * np.pi / 4
    return np.vstack([m * np.cos(a), m * np.sin(a)])


def stereo(m):
    return np.vstack([m, m]) * 0.7071


def reverb_ir(rt60, predelay=0.012, dark=3500, early=6, width=1.0):
    """Synthetic stereo impulse response: early reflections + decaying, darkening noise tail."""
    n = n_(rt60 * 1.15 + predelay + 0.05)
    t = tvec(n)
    ir = np.zeros((2, n))
    pd = n_(predelay)
    for ch in range(2):
        tail_b = white(n) * np.exp(-6.91 * t / (rt60 * 0.45))
        tail_d = lp(white(n), dark, 2) * np.exp(-6.91 * t / rt60)
        tail = 0.35 * tail_b + tail_d
        tail[:pd] = 0
        ramp = n_(0.008)
        tail[pd:pd + ramp] *= np.linspace(0, 1, ramp)
        ir[ch] = tail
    if width < 1:
        mid = ir.mean(axis=0)
        ir = mid + (ir - mid) * width
    for _ in range(early):
        d = n_(rng.uniform(0.004, predelay + 0.03))
        g = rng.uniform(0.15, 0.45)
        ir[rng.integers(0, 2), d] += g
    ir /= np.sqrt((ir ** 2).sum() / 2) + 1e-12
    return ir


def apply_ir(x, ir, wet=0.3, dry=1.0, circular=False):
    """x: (2, n) or mono. Returns (2, n[+tail]). circular=True keeps a loop seamless."""
    if x.ndim == 1:
        x = stereo(x)
    n = x.shape[1]
    out = []
    for ch in range(2):
        src = x[ch]
        if circular:
            L = n
            h = np.zeros(L)
            m = min(L, ir.shape[1])
            h[:m] = ir[ch][:m]
            y = np.fft.irfft(np.fft.rfft(src) * np.fft.rfft(h), L)
        else:
            y = ss.fftconvolve(src, ir[ch])
            src = np.concatenate([src, np.zeros(len(y) - n)])
        out.append(dry * src + wet * y)
    return np.vstack(out)


# ---------------- mixing helpers ----------------
class Bus:
    """A stereo buffer. Events are placed at times; wrap=True places loop events modulo the length."""

    def __init__(self, dur, wrap=False):
        self.n = n_(dur)
        self.buf = np.zeros((2, self.n))
        self.wrap = wrap

    def add(self, sig, at, gain=1.0, p=0.0):
        if sig.ndim == 1:
            sig = pan(sig, p)
        s = n_(at)
        m = sig.shape[1]
        if self.wrap:
            idx = (np.arange(m) + s) % self.n
            np.add.at(self.buf[0], idx, sig[0] * gain)
            np.add.at(self.buf[1], idx, sig[1] * gain)
        else:
            if s >= self.n:
                return
            e = min(self.n, s + m)
            self.buf[:, s:e] += sig[:, :e - s] * gain


def loopify(x, L, xf):
    """x has length >= L + xf samples (in seconds L, xf). Crossfade the tail into the head so it loops."""
    Ln, X = n_(L), n_(xf)
    out = x[..., :Ln].copy()
    th = np.linspace(0, np.pi / 2, X)
    # equal-power crossfade (head and tail are uncorrelated noise-like material)
    out[..., :X] = x[..., :X] * np.sin(th) + x[..., Ln:Ln + X] * np.cos(th)
    return out


def db(v):
    return 10 ** (v / 20)
