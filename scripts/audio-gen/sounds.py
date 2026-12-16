"""Procedural sound sources for Mi Stimabu (events, crowd beds, nature)."""
import glob
import numpy as np
import scipy.signal as ss
from scipy.ndimage import uniform_filter1d

import dsp
from dsp import (SR, n_, tvec, white, pink, brown, lp, hp, bp, reson, smooth_rand, env_exp, env_ar, fade,
                 burst, modal, sine_sweep, thump, click, stick_slip, pan, db)


def r():
    return dsp.rng


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-12
    return x / m * peak


def gauss_env(n, center, width):
    t = tvec(n)
    return np.exp(-((t - center) ** 2) / (2 * width ** 2))


def place(dst, sig, at, gain=1.0):
    s = n_(at)
    if s >= len(dst):
        return
    e = min(len(dst), s + len(sig))
    dst[s:e] += sig[:e - s] * gain


# ======================= footsteps =======================
def footstep(surface='tile', run=False):
    n = n_(0.35)
    y = np.zeros(n)
    top = {'tile': 5500, 'concrete': 3800, 'wood': 3000, 'carpet': 1100, 'gym': 2800}[surface]
    heel = burst(0.06, 0.005 if run else 0.007, 110, top) * (1.25 if run else 1.0)
    place(y, heel, 0)
    tau = 0.045 if surface in ('wood', 'gym') else 0.025
    place(y, thump(r().uniform(80, 125), 50, 0.14, tau), 0, 0.95 if run else 0.6)
    if surface in ('wood', 'gym'):
        place(y, modal([r().uniform(160, 200), r().uniform(330, 380)], [0.05, 0.03], [0.35, 0.15], 0.15), 0)
    toe_at = r().uniform(0.03, 0.05) if run else r().uniform(0.045, 0.085)
    place(y, burst(0.04, 0.004, 700, min(top * 1.7, 12000)), toe_at, r().uniform(0.3, 0.55))
    if surface == 'concrete':
        for _ in range(r().integers(3, 8)):
            place(y, click(0.002, 3000, 12000), r().uniform(0, 0.09), r().uniform(0.05, 0.14))
    if surface == 'carpet':
        y = lp(y, 1400)
    return y


def walk(dur, surface, interval=0.52, run=False, start=0.0):
    n = n_(dur)
    y = np.zeros(n)
    t = start
    while t < dur - 0.05:
        place(y, footstep(surface, run), t, r().uniform(0.75, 1.0))
        t += interval * r().uniform(0.93, 1.07)
    return y


def squeak():
    dur = r().uniform(0.07, 0.18)
    n = n_(dur)
    t = tvec(n)
    f0 = r().uniform(1100, 2300)
    f = f0 * (1 + 0.25 * np.linspace(0, 1, n) * r().choice([-1, 1])) * (1 + 0.04 * np.sin(2 * np.pi * r().uniform(25, 45) * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
    return bp(y * env_ar(n, 0.01, 0.03), 800, 7000)


# ======================= furniture =======================
def chair_scrape(dur=None, bright=1.0):
    dur = dur or r().uniform(0.3, 0.7)
    n = n_(dur)
    imp = stick_slip(dur, r().uniform(45, 70), r().uniform(80, 140), 0.35)
    exc = imp + 0.12 * white(n) * smooth_rand(n, 20, 0.3, 1)
    y = (reson(exc, r().uniform(240, 320) * bright, 6) + 0.7 * reson(exc, r().uniform(650, 800) * bright, 8)
         + 0.4 * reson(exc, r().uniform(1400, 1800) * bright, 10))
    y = bp(y, 120, 6500) * env_ar(n, 0.04, 0.08) * (0.6 + 0.4 * smooth_rand(n, 8))
    return norm(y)


def creak(dur=None):
    dur = dur or r().uniform(0.25, 0.5)
    n = n_(dur)
    imp = stick_slip(dur, r().uniform(18, 28), r().uniform(30, 45), 0.4)
    y = reson(imp, r().uniform(330, 420), 14) + 0.5 * reson(imp, r().uniform(850, 980), 16) + 0.25 * reson(imp, 1900, 20)
    return norm(y * env_ar(n, 0.03, 0.06))


def rustle(dur, lo=300, hi=5000, rate=25):
    n = n_(dur)
    y = bp(white(n), lo, hi) * smooth_rand(n, rate, 0.1, 1) ** 2
    return y * env_ar(n, 0.05, 0.08)


def desk_bump():
    y = thump(r().uniform(120, 160), 70, 0.2, 0.03) * 0.8
    place(y, modal([150, 340, 700], [0.08, 0.05, 0.03], [0.5, 0.3, 0.15], 0.2, jitter=0.1), 0)
    place(y, burst(0.03, 0.004, 300, 4000), 0, 0.5)
    return y


def wood_tap():
    y = thump(r().uniform(240, 300), 180, 0.08, 0.012) * 0.6
    place(y, click(0.003, 1500, 6000), 0, 0.5)
    place(y, modal([r().uniform(480, 560), 1150], [0.03, 0.02], [0.3, 0.15], 0.08), 0)
    return y


def bag_drop():
    y = thump(r().uniform(70, 95), 45, 0.25, 0.06) * 0.9
    place(y, rustle(0.35, 300, 4000, 40), 0, 0.5)
    place(y, burst(0.05, 0.01, 100, 2000), 0, 0.6)
    return y


def pencil_write(dur=None):
    dur = dur or r().uniform(0.4, 0.9)
    n = n_(dur)
    imp = stick_slip(dur, 180, 320, 0.6)
    y = reson(imp, 3200, 4) + 0.6 * reson(imp, 5200, 5)
    y += 0.2 * bp(white(n), 2000, 9000) * smooth_rand(n, 15, 0, 1)
    return norm(y * env_ar(n, 0.02, 0.05) * (smooth_rand(n, 6, 0.2, 1)))


# ======================= paper and books =======================
def page_turn(dur=None):
    dur = dur or r().uniform(0.45, 0.65)
    n = n_(dur)
    t = tvec(n)
    pk = r().uniform(0.3, 0.45)
    e = np.exp(-((t / dur - pk) ** 2) / (2 * 0.13 ** 2))
    y = bp(white(n), 900, 9500) * (0.5 + 0.5 * smooth_rand(n, 40)) * e
    crk = np.zeros(n)
    for p in r().integers(0, n, r().integers(15, 35)):
        place(crk, click(0.0015, 2500, 12000), p / SR, r().uniform(0.2, 0.8))
    y += crk * 0.6 * e
    flap = lp(white(n), 500) * np.exp(-((t / dur - min(pk + 0.28, 0.9)) ** 2) / (2 * 0.05 ** 2))
    return norm(y + flap * 0.5)


def page_flick():
    n = n_(0.12)
    y = bp(white(n), 1200, 10000) * env_exp(n, 0.03, attack=0.01)
    for p in r().integers(0, n // 2, 6):
        place(y, click(0.0012, 3000, 12000), p / SR, 0.4)
    return y


def book_slam():
    y = np.zeros(n_(0.9))
    place(y, lp(white(n_(0.1)), 900) * np.hanning(n_(0.1)), 0, 0.15)  # air as the book drops
    at = 0.09
    place(y, burst(0.08, 0.012, 250, 7000), at, 1.0)
    place(y, thump(140, 55, 0.3, 0.05), at, 1.3)
    place(y, modal([180, 410, 760, 1230], [0.09, 0.07, 0.05, 0.03], [0.5, 0.35, 0.2, 0.1], 0.4, jitter=0.05), at)
    return y


def book_place(soft=0.6):
    y = thump(r().uniform(110, 150), 70, 0.15, 0.025) * soft
    place(y, burst(0.03, 0.005, 300, 5000), 0, 0.35 * soft)
    return y


# ======================= metal, glass, ceramic =======================
def bar_clank(f0=None, strength=1.0):
    f0 = f0 or r().uniform(380, 440)
    ratios = [1, 2.756, 5.404, 8.933]
    y = modal([f0 * k for k in ratios], [1.1, 0.7, 0.4, 0.25], [1, 0.6, 0.35, 0.2], 1.4, jitter=0.01)
    place(y, burst(0.012, 0.002, 1000, 9000), 0, 0.6)
    return y * strength


def glass_clink(f0=None, decay=0.6):
    f0 = f0 or r().uniform(2200, 3400)
    y = modal([f0, f0 * 2.32, f0 * 4.25, f0 * 6.63], [decay, decay * 0.6, decay * 0.4, decay * 0.25], [1, 0.5, 0.3, 0.15], decay * 2.2, jitter=0.02)
    place(y, click(0.002, 3000, 12000), 0, 0.3)
    return y


def ceramic(f0=None, decay=0.25):
    f0 = f0 or r().uniform(1800, 3000)
    y = modal([f0, f0 * 2.1, f0 * 3.7], [decay, decay * 0.6, decay * 0.35], [1, 0.45, 0.2], decay * 2.5, jitter=0.03)
    place(y, click(0.002, 1500, 9000), 0, 0.4)
    return y


def bottle_set():
    y = np.zeros(n_(0.9))
    place(y, book_place(0.5), 0)
    place(y, glass_clink(r().uniform(900, 1300), 0.3), 0, 0.45)
    return y


def plate(f0=None):
    f0 = f0 or r().uniform(900, 1400)
    y = modal([f0, f0 * 2.4, f0 * 4.1, f0 * 6.2], [0.35, 0.2, 0.12, 0.07], [1, 0.5, 0.3, 0.15], 0.8, jitter=0.03)
    place(y, thump(260, 180, 0.08, 0.015), 0, 0.5)
    return y


def cutlery():
    f0 = r().uniform(2500, 4500)
    y = modal([f0, f0 * 2.76, f0 * 5.4], [0.3, 0.2, 0.1], [1, 0.5, 0.25], 0.6, jitter=0.03) * 0.6
    place(y, click(0.0015, 3000, 12000), 0, 0.5)
    if r().random() < 0.6:  # a second touch
        place(y, modal([f0 * 1.05, f0 * 2.9], [0.2, 0.1], [0.6, 0.3], 0.4), r().uniform(0.03, 0.09), 0.6)
    return y


def tray():
    y = np.zeros(n_(0.7))
    place(y, burst(0.06, 0.01, 200, 4000), 0, 0.8)
    place(y, modal([180, 420, 900], [0.05, 0.04, 0.03], [0.6, 0.4, 0.2], 0.25, jitter=0.1), 0)
    for _ in range(r().integers(1, 4)):
        place(y, cutlery(), r().uniform(0.0, 0.08), 0.35)
    return y


def locker():
    y = modal([210, 470, 830, 1450], [0.25, 0.18, 0.12, 0.08], [1, 0.6, 0.4, 0.2], 0.7, jitter=0.08)
    place(y, burst(0.03, 0.006, 300, 6000), 0, 0.7)
    place(y, click(0.003, 2500, 9000), 0.02, 0.5)
    return y


# ======================= balls =======================
def ball_bounce(gain=1.0):
    y = thump(r().uniform(150, 190), 100, 0.15, 0.03)
    place(y, modal([r().uniform(480, 560), 1100, 2200], [0.05, 0.03, 0.015], [0.5, 0.2, 0.08], 0.15), 0)
    place(y, burst(0.02, 0.003, 600, 6000), 0, 0.4)
    place(y, modal([75], [0.08], [0.5], 0.2), 0)
    return y * gain


def dribble(count, interval=0.5):
    y = np.zeros(n_(count * interval + 0.4))
    t = 0
    for _ in range(count):
        place(y, ball_bounce(r().uniform(0.8, 1.0)), t)
        t += interval * r().uniform(0.95, 1.05)
    return y


def ball_smack():
    y = np.zeros(n_(0.5))
    place(y, bp(white(n_(0.12)), 300, 2000) * np.hanning(n_(0.12)), 0, 0.25)  # flying ball
    at = 0.1
    place(y, burst(0.05, 0.006, 400, 8000), at, 1.0)
    place(y, thump(170, 120, 0.12, 0.03), at, 0.8)
    place(y, modal([620, 1340], [0.04, 0.03], [0.2, 0.1], 0.1), at)
    return y


# ======================= nature =======================
def chirp_note(f0, f1, dur, harm=0.15):
    n = n_(dur)
    f = np.linspace(f0, f1, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + harm * np.sin(2 * ph)) * np.hanning(n)


def bird_song():
    kind = r().choice(['tweet', 'trill', 'whistle'])
    y = np.zeros(n_(2.0))
    t = 0
    if kind == 'tweet':
        base = r().uniform(3000, 4500)
        for _ in range(r().integers(3, 7)):
            d = r().uniform(0.05, 0.12)
            place(y, chirp_note(base * r().uniform(0.9, 1.1), base * r().uniform(1.1, 1.5), d), t)
            t += d + r().uniform(0.04, 0.09)
    elif kind == 'trill':
        base = r().uniform(4000, 6000)
        for _ in range(r().integers(10, 20)):
            place(y, chirp_note(base, base * 0.85, 0.025, 0.05), t, 0.7)
            t += 1 / r().uniform(15, 20)
    else:
        base = r().uniform(2000, 3000)
        place(y, chirp_note(base, base * 1.3, 0.25, 0.1), 0)
        place(y, chirp_note(base * 1.3, base * 0.9, 0.3, 0.1), 0.35)
    return y


def dove_coo():
    y = np.zeros(n_(2.2))
    f = r().uniform(500, 600)
    t = 0
    for d, k in [(0.3, 1.05), (0.55, 1.0), (0.3, 0.97), (0.3, 0.95)]:
        n = n_(d)
        note = chirp_note(f * k * 0.97, f * k, d, 0.1) * np.hanning(n) ** 0.5
        note += lp(white(n), 900) * 0.04 * np.hanning(n)
        place(y, note, t)
        t += d + r().uniform(0.08, 0.15)
    return lp(y, 1500)


def crickets(n, count=5, base=4500, through_window=False):
    out = np.zeros((2, n))
    t = tvec(n)
    for _ in range(count):
        f = base * r().uniform(0.9, 1.12)
        carrier = np.sin(2 * np.pi * f * t) * (1 + 0.3 * np.sin(2 * np.pi * f * 2 * t))
        gate = np.zeros(n)
        pulse = np.hanning(n_(0.012))
        period = 1 / r().uniform(1.5, 3.0)
        pulses = r().integers(2, 5)
        prate = r().uniform(25, 40)
        tc = r().uniform(0, period)
        while tc < n / SR:
            for k in range(pulses):
                place(gate, pulse, tc + k / prate)
            tc += period * r().uniform(0.9, 1.1)
        m = carrier * gate * db(r().uniform(-10, 0))
        if through_window:
            m = lp(m, 3000) * 0.3
        out += pan(m, r().uniform(-0.9, 0.9))
    # distant chorus
    chorus = bp(white(n), base * 0.85, base * 1.2) * smooth_rand(n, 3, 0.2, 1) * 0.06
    out += np.vstack([chorus, np.roll(chorus, n_(0.37))])
    return out


def wind(n, strength=1.0):
    out = []
    for _ in range(2):
        m = smooth_rand(n, 0.15, 0.3, 1.0)
        y = hp(lp(brown(n), 600), 40, 2) * m + bp(pink(n), 300, 1500) * 0.18 * m ** 2
        out.append(y * strength)
    return np.vstack(out)


def room_tone(n, hum=50, fan=0.15):
    t = tvec(n)
    out = []
    for _ in range(2):
        y = lp(pink(n), 350) + bp(pink(n), 300, 2000) * fan
        y += 0.03 * (0.3 * np.sin(2 * np.pi * hum * t) + np.sin(2 * np.pi * hum * 2 * t) + 0.5 * np.sin(2 * np.pi * hum * 3 * t))
        out.append(y)
    return np.vstack(out)


def traffic(n):
    t = tvec(n)
    swell = np.zeros(n)
    tc = r().uniform(0, 5)
    while tc < n / SR + 6:
        swell += np.exp(-((t - tc) ** 2) / (2 * r().uniform(1.5, 3.0) ** 2)) * r().uniform(0.4, 1.0)
        tc += r().uniform(5, 12)
    out = [hp(lp(brown(n), 250), 35, 2) * (0.35 + swell) for _ in range(2)]
    return np.vstack(out)


# ======================= machines =======================
def grinder(dur=2.4):
    n = n_(dur)
    t = tvec(n)
    f = 170 * (1 + 0.03 * smooth_rand(n, 4, -1, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(k * ph) / k for k in range(1, 12))
    y = lp(saw, 2500) * 0.3 + bp(white(n), 800, 5000) * smooth_rand(n, 30, 0.3, 1) * 0.6
    return y * env_ar(n, 0.06, 0.25)


def steam(dur=2.8):
    n = n_(dur)
    y = bp(white(n), 1500, 10000) * (0.8 + 0.2 * smooth_rand(n, 5))
    y += bp(white(n), 200, 900) * np.abs(smooth_rand(n, 12, -1, 1)) * 0.5
    return y * env_ar(n, 0.08, 0.4)


# ======================= voices -> crowd beds =======================
VOICES = []
WHISPERS = []


def load_voices(voice_dir):
    import librosa
    for f in sorted(glob.glob(voice_dir + '/*.mp3')):
        y, _ = librosa.load(f, sr=SR, mono=True)
        y, _ = librosa.effects.trim(y, top_db=30)
        if len(y) > SR * 0.4:
            VOICES.append(y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * 0.1)
    for y in VOICES[::3]:
        WHISPERS.append(whisperize(y))


def whisperize(y):
    """Keep the spectral envelope of speech, replace its source with noise: a whisper."""
    kw = dict(fs=SR, nperseg=1024, noverlap=768)
    _, _, Z = ss.stft(y, **kw)
    env = uniform_filter1d(np.abs(Z), size=9, axis=0)
    _, _, N = ss.stft(white(len(y)), **kw)
    _, out = ss.istft(N / (np.abs(N) + 1e-9) * env, **kw)
    out = hp(out[:len(y)], 700)
    return out / (np.sqrt(np.mean(out ** 2)) + 1e-9) * 0.1


def babble_stream(n, pool, gap=(0.15, 1.0), rate=(0.86, 1.14), chunk=(0.6, 2.2), reverse=True):
    out = np.zeros(n)
    pos = int(r().uniform(-1.0, 0.5) * SR)
    while pos < n:
        clip = pool[r().integers(len(pool))]
        if reverse:
            clip = clip[::-1]
        L = n_(r().uniform(*chunk))
        start = r().integers(0, max(1, len(clip) - L))
        seg = clip[start:start + L]
        rt = r().uniform(*rate)
        seg = np.interp(np.arange(0, len(seg) - 1, rt), np.arange(len(seg)), seg)
        seg = fade(seg, 0.03, 0.06) * db(r().uniform(-5, 0))
        a, b = max(pos, 0), min(n, pos + len(seg))
        if b > a:
            out[a:b] += seg[a - pos:b - pos]
        pos += len(seg) + n_(r().uniform(*gap))
    return out


def babble(n, streams, lp_fc=2500, hp_fc=180, spread=0.8, dist=(-12, 0), whisper=False, **kw):
    """Unintelligible crowd: reversed, re-pitched, overlapped fragments, low-passed for distance."""
    pool = WHISPERS if whisper else VOICES
    bus = np.zeros((2, n))
    for _ in range(streams):
        m = babble_stream(n, pool, **kw)
        m = lp(hp(m, hp_fc), r().uniform(lp_fc * 0.7, lp_fc))
        bus += pan(m * db(r().uniform(*dist)), r().uniform(-spread, spread))
    return bus
