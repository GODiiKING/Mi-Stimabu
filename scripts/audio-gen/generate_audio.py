#!/usr/bin/env python3
"""Builds every ambience loop and sound effect for Mi Stimabu from scratch.

All sounds are procedural (noise, filters, resonators, synthetic reverb).
Crowd murmur is built from the game's own voice recordings, reversed,
re-pitched, cut into fragments, overlapped and low-passed, so no words can be
understood. Nothing is downloaded and nothing third-party is used.

Usage (from the project folder):
    pip install numpy scipy librosa soundfile pyloudnorm   # once
    python scripts/audio-gen/generate_audio.py              # all assets
    python scripts/audio-gen/generate_audio.py --only gym_ambience,school_bell

Needs ffmpeg on PATH (MP3 encoding). Output goes to src/assets/ambience and
src/assets/sfx/<group>/, overwriting files of the same name.
"""
import argparse
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf
import pyloudnorm as pyln

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)

import dsp  # noqa: E402
import sounds as S  # noqa: E402
from dsp import SR, n_, db, pan, stereo, lp, hp, bp, white, reverb_ir, apply_ir, loopify, Bus, smooth_rand  # noqa: E402

AMB_DIR = os.path.join(ROOT, 'src', 'assets', 'ambience')
SFX_DIR = os.path.join(ROOT, 'src', 'assets', 'sfx')
VOICE_DIR = os.path.join(ROOT, 'src', 'assets', 'voice')

LOOP = 40.0   # seconds per ambience loop
XF = 3.0      # seam crossfade for continuous beds
meter = pyln.Meter(SR)


def r():
    return dsp.rng


# ---------------------------------------------------------------- utilities
def loudness(x):
    data = (x if x.ndim == 2 else stereo(x)).T
    if data.shape[0] < SR // 2:
        data = np.vstack([data, np.zeros((SR // 2 - data.shape[0], 2))])
    v = meter.integrated_loudness(data)
    return v if np.isfinite(v) else -70.0


def lvl(x, target):
    """Scale a layer to a loudness (LUFS) so layers can be balanced by number."""
    return x * db(target - loudness(x))


def soft_limit(x, ceiling=0.89, knee=0.6):
    a = np.abs(x)
    over = a > knee
    y = x.copy()
    y[over] = np.sign(x[over]) * (knee + (ceiling - knee) * np.tanh((a[over] - knee) / (ceiling - knee)))
    return y


def write(x, path, lufs, bitrate, loop=False):
    x = x if x.ndim == 2 else stereo(x)
    x = x - x.mean(axis=1, keepdims=True)
    x = lvl(x, lufs)
    x = soft_limit(x)
    if not loop:
        x = dsp.fade(x, 0.002, 0.02)
        # trim trailing silence (reverb tails below -70 dBFS)
        env = np.max(np.abs(x), axis=0)
        idx = np.nonzero(env > db(-70))[0]
        if len(idx):
            x = x[:, :min(x.shape[1], idx[-1] + n_(0.02))]
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        sf.write(tmp.name, x.T, SR, subtype='PCM_16')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-codec:a', 'libmp3lame', '-b:a', bitrate,
                        '-id3v2_version', '3', '-metadata', 'comment=Mi Stimabu procedural audio (scripts/audio-gen)', path],
                       check=True)
    os.unlink(tmp.name)
    print(f'  {os.path.relpath(path, ROOT):55s} {x.shape[1] / SR:5.1f}s  {loudness(x):6.1f} LUFS  peak {20 * np.log10(np.max(np.abs(x)) + 1e-9):5.1f} dBFS')


def bed(fn, *args, **kw):
    """Continuous layer rendered a little long, then crossfaded into a seamless loop."""
    return loopify(fn(n_(LOOP + XF), *args, **kw), LOOP, XF)


def scatter(bus, maker, per_min, gain_db=(-6, 0), spread=0.8, min_gap=0.0):
    count = max(1, int(round(LOOP / 60 * per_min)))
    times = np.sort(r().uniform(0, LOOP, count))
    last = -1e9
    for t in times:
        if t - last < min_gap:
            continue
        last = t
        bus.add(maker(), t, db(r().uniform(*gain_db)), r().uniform(-spread, spread))
    return bus


def pass_by(sig_fn, dur, p0, p1, g0=1.0, g1=1.0):
    """A moving mono source, rendered as stereo with a pan/gain sweep."""
    m = sig_fn()
    n = len(m)
    p = np.linspace(p0, p1, n)
    g = np.linspace(g0, g1, n)
    a = (p + 1) * np.pi / 4
    return np.vstack([m * g * np.cos(a), m * g * np.sin(a)])


def room(rt, wet, predelay=0.012, dark=4000):
    return reverb_ir(rt, predelay, dark), wet


def verb(bus_or_arr, ir_wet, circular=True):
    ir, wet = ir_wet
    x = bus_or_arr.buf if isinstance(bus_or_arr, Bus) else bus_or_arr
    return apply_ir(x, ir, wet=wet, dry=1.0, circular=circular)


# ---------------------------------------------------------------- ambiences
def amb_classroom():
    rv = room(0.6, 0.35)
    crowd = bed(S.babble, 12, lp_fc=1800, dist=(-14, -2))
    ev = Bus(LOOP, wrap=True)
    scatter(ev, S.creak, 6, (-10, -2))
    scatter(ev, S.pencil_write, 5, (-14, -6))
    scatter(ev, S.page_turn, 4, (-12, -6))
    scatter(ev, S.desk_bump, 2, (-12, -6))
    scatter(ev, S.wood_tap, 4, (-14, -8))
    scatter(ev, S.chair_scrape, 3, (-10, -4))
    scatter(ev, lambda: S.rustle(0.5, 300, 4000), 2, (-14, -8))
    return (lvl(bed(S.room_tone), -48) + lvl(verb(crowd, rv), -37) + lvl(verb(ev, rv), -40))


def amb_hallway():
    rv = room(1.3, 0.55, 0.02, 3500)
    crowd = bed(S.babble, 16, lp_fc=2200, dist=(-16, -2))
    ev = Bus(LOOP, wrap=True)
    for _ in range(int(LOOP / 60 * 8)):
        d = r().uniform(3, 6)
        p0 = r().uniform(-1, 1)
        ev.add(pass_by(lambda: S.walk(d, 'tile', r().uniform(0.48, 0.58)), d, p0, -p0, r().uniform(0.4, 1), r().uniform(0.4, 1)),
               r().uniform(0, LOOP), db(r().uniform(-6, 0)))
    scatter(ev, S.locker, 1.5, (-14, -8))
    scatter(ev, S.desk_bump, 1, (-16, -10))
    return (lvl(bed(S.room_tone), -48) + lvl(verb(crowd, rv), -34) + lvl(verb(ev, rv), -38))


def amb_gym():
    rv = room(2.0, 0.6, 0.03, 3000)
    crowd = bed(S.babble, 10, lp_fc=2500, dist=(-14, 0), gap=(0.3, 1.5))
    ev = Bus(LOOP, wrap=True)
    scatter(ev, lambda: S.dribble(int(r().integers(4, 10)), r().uniform(0.45, 0.55)), 6, (-6, 0), min_gap=2.5)
    scatter(ev, S.squeak, 10, (-14, -6))
    scatter(ev, S.ball_smack, 2, (-8, -2))
    for _ in range(int(LOOP / 60 * 4)):
        d = r().uniform(1.5, 3)
        p0 = r().uniform(-1, 1)
        ev.add(pass_by(lambda: S.walk(d, 'gym', 0.3, run=True), d, p0, -p0 * 0.5), r().uniform(0, LOOP), db(r().uniform(-12, -6)))
    return (lvl(bed(S.room_tone, 50, 0.05), -50) + lvl(verb(crowd, rv), -36) + lvl(verb(ev, rv), -35))


def amb_library():
    rv = room(0.9, 0.3, 0.015, 3000)
    ev = Bus(LOOP, wrap=True)
    scatter(ev, S.page_turn, 4, (-8, -2), min_gap=4)
    scatter(ev, S.creak, 1.5, (-10, -4))
    scatter(ev, lambda: S.book_place(0.5), 1.5, (-10, -4))
    scatter(ev, S.pencil_write, 1, (-12, -6))
    for _ in range(2):
        d = r().uniform(3, 5)
        p0 = r().uniform(-1, 1)
        ev.add(pass_by(lambda: S.walk(d, 'carpet', 0.6), d, p0, -p0, 0.6, 0.3), r().uniform(0, LOOP), db(-6))
    whisper = bed(S.babble, 2, whisper=True, lp_fc=5000, hp_fc=600, gap=(2.0, 6.0), chunk=(0.6, 1.4), dist=(-6, 0))
    return (lvl(bed(S.room_tone, 50, 0.25), -44) + lvl(verb(ev, rv), -46) + lvl(verb(whisper, rv), -53))


def amb_cafeteria():
    rv = room(1.0, 0.45, 0.018, 3500)
    crowd = bed(S.babble, 22, lp_fc=3000, dist=(-14, 0), gap=(0.1, 0.7))
    ev = Bus(LOOP, wrap=True)
    scatter(ev, S.tray, 6, (-8, -2))
    scatter(ev, S.plate, 8, (-10, -4))
    scatter(ev, S.cutlery, 20, (-14, -4))
    scatter(ev, S.chair_scrape, 6, (-10, -4))
    scatter(ev, S.creak, 3, (-14, -8))
    return (lvl(bed(S.room_tone), -48) + lvl(verb(crowd, rv), -32) + lvl(verb(ev, rv), -36))


def amb_lab():
    rv = room(0.6, 0.3, 0.01, 4500)
    hood = bed(lambda n: np.vstack([bp(dsp.pink(n), 150, 2500), bp(dsp.pink(n), 150, 2500)]))
    crowd = bed(S.babble, 8, lp_fc=1800, dist=(-14, -4), gap=(0.4, 2.0))
    ev = Bus(LOOP, wrap=True)
    scatter(ev, lambda: S.glass_clink(decay=r().uniform(0.3, 0.7)), 6, (-12, -4))
    scatter(ev, lambda: S.chair_scrape(r().uniform(0.2, 0.4), 1.3), 2, (-12, -6))
    scatter(ev, S.bottle_set, 2, (-10, -4))
    scatter(ev, S.page_turn, 1.5, (-14, -8))
    return (lvl(bed(S.room_tone), -48) + lvl(hood, -45) + lvl(verb(crowd, rv), -40) + lvl(verb(ev, rv), -41))


def amb_cafe():
    rv = room(0.5, 0.3, 0.01, 4000)
    crowd = bed(S.babble, 10, lp_fc=2600, dist=(-14, -2), gap=(0.2, 1.2))
    ev = Bus(LOOP, wrap=True)
    scatter(ev, S.ceramic, 12, (-10, -2))
    scatter(ev, lambda: S.ceramic(r().uniform(1300, 1700), 0.35), 4, (-10, -4))  # cups set on saucers
    for _ in range(2):  # spoon stirring
        y = np.zeros(n_(1.6))
        f0 = r().uniform(2400, 3000)
        for k in range(int(r().integers(6, 10))):
            S.place(y, S.ceramic(f0 * r().uniform(0.98, 1.02), 0.12), k * 0.16 + r().uniform(0, 0.03), 0.5)
        ev.add(y, r().uniform(0, LOOP), db(-8), r().uniform(-0.5, 0.5))
    ev.add(S.grinder(), r().uniform(2, 12), db(-14), 0.6)
    ev.add(S.steam(), r().uniform(20, 32), db(-16), 0.6)
    scatter(ev, S.chair_scrape, 2, (-12, -6))
    return (lvl(bed(S.room_tone), -47) + lvl(verb(crowd, rv), -36) + lvl(verb(ev, rv), -37))


def amb_campus_day():
    out_rv = room(0.6, 0.15, 0.03, 2500)
    far_rv = room(1.0, 0.6, 0.04, 2000)
    crowd = bed(S.babble, 14, lp_fc=900, dist=(-18, -6))
    birds = Bus(LOOP, wrap=True)
    scatter(birds, S.bird_song, 10, (-10, 0), 0.9)
    scatter(birds, S.dove_coo, 1.5, (-6, 0), 0.9)
    steps = Bus(LOOP, wrap=True)
    for _ in range(int(LOOP / 60 * 3)):
        d = r().uniform(3, 5)
        p0 = r().uniform(-1, 1)
        steps.add(pass_by(lambda: lp(S.walk(d, 'concrete', r().uniform(0.5, 0.58)), 2500), d, p0, -p0, 0.3, 0.7), r().uniform(0, LOOP))
    return (lvl(bed(S.wind), -42) + lvl(verb(birds, out_rv), -44) + lvl(verb(crowd, far_rv), -42)
            + lvl(verb(steps, out_rv), -49) + lvl(bed(S.traffic), -53))


def amb_campus_night():
    out_rv = room(0.6, 0.15, 0.03, 2500)
    steps = Bus(LOOP, wrap=True)
    d = 4.0
    steps.add(pass_by(lambda: lp(S.walk(d, 'concrete', 0.6), 2000), d, -0.8, 0.8, 0.2, 0.5), r().uniform(0, LOOP))
    return (lvl(bed(S.crickets, 6, 4500), -42) + lvl(bed(S.wind, 0.6), -47) + lvl(bed(S.traffic), -55)
            + lvl(verb(steps, out_rv), -54))


def _dorm_layers():
    birds = Bus(LOOP, wrap=True)
    scatter(birds, lambda: lp(S.bird_song(), 3500), 8, (-10, 0), 0.6)
    scatter(birds, lambda: lp(S.dove_coo(), 1200), 1, (-4, 0), 0.6)
    return lvl(bed(S.room_tone, 50, 0.1), -46), lvl(birds.buf, -50), lvl(bed(S.traffic), -55)


def amb_dorm_morning():
    a, b, c = _dorm_layers()
    return a + b + c


def radio_hiss(n):
    t = dsp.tvec(n)
    hiss = bp(white(n), 300, 4500) * (0.85 + 0.15 * smooth_rand(n, 3))
    crackle = np.zeros(n)
    for p in r().integers(0, n, int(n / SR * 6)):
        S.place(crackle, dsp.click(0.002, 500, 6000), p / SR, r().uniform(0.5, 2.0))
    hum = 0.08 * (np.sin(2 * np.pi * 50 * t) + 0.5 * np.sin(2 * np.pi * 100 * t))
    m = hiss + crackle * 0.5 + hum
    return np.vstack([m, m * 0.98])  # one small speaker: nearly mono


def amb_dorm_radio():
    a, b, c = _dorm_layers()
    return a + b + c + lvl(bed(radio_hiss), -40.5)


def amb_dorm_night():
    return lvl(bed(S.room_tone, 50, 0.1), -46) + lvl(bed(S.crickets, 4, 4400, True), -51) + lvl(bed(S.traffic), -57)


AMBIENCES = {
    # name: (builder, target LUFS)
    'classroom_ambience': (amb_classroom, -35),
    'hallway_ambience': (amb_hallway, -32),
    'gym_ambience': (amb_gym, -31),
    'library_ambience': (amb_library, -40),
    'cafeteria_ambience': (amb_cafeteria, -30),
    'lab_ambience': (amb_lab, -36),
    'cafe_ambience': (amb_cafe, -33),
    'campus_day_ambience': (amb_campus_day, -35),
    'campus_night_ambience': (amb_campus_night, -38),
    'dorm_morning_ambience': (amb_dorm_morning, -41),
    'dorm_radio_ambience': (amb_dorm_radio, -38),
    'dorm_night_ambience': (amb_dorm_night, -42),
}


# ---------------------------------------------------------------- sound effects
def stereo_bus(dur):
    return Bus(dur)


def sfx_alarm_clock():
    def beep():
        n = n_(0.075)
        t = dsp.tvec(n)
        sq = np.sign(np.sin(2 * np.pi * 2730 * t))
        y = lp(sq, 9000) * 0.5 + dsp.reson(sq, 2730, 8)
        return hp(y, 600) * dsp.env_ar(n, 0.003, 0.004)
    y = np.zeros(n_(4.2))
    for g in range(4):
        for k in range(4):
            S.place(y, beep(), g * 1.0 + k * 0.14)
    return verb(stereo(y), room(0.35, 0.25), circular=False)


def sfx_radio_on():
    total = 2.3
    n = n_(total)
    t = dsp.tvec(n)
    y = np.zeros(n)
    S.place(y, dsp.click(0.003, 2000, 9000), 0, 0.8)
    S.place(y, dsp.thump(320, 200, 0.04, 0.008), 0, 0.4)
    # static while tuning, settling into a faint hiss
    env = np.zeros(n)
    a, b, c = n_(0.08), n_(1.15), n_(2.2)
    env[a:b] = 0.7 * (0.6 + 0.4 * smooth_rand(b - a, 14))
    env[b:c] = 0.7 * np.linspace(1, 0.12, c - b) ** 2
    env = lp(env, 40)
    static = bp(white(n), 400, 5000) * env
    crackle = np.zeros(n)
    for p in r().integers(a, b, 40):
        S.place(crackle, dsp.click(0.002, 500, 6000), p / SR, r().uniform(0.5, 1.5))
    # heterodyne whistle sweeping as the dial turns
    f = 400 + 2200 * smooth_rand(n, 3, 0, 1)
    whistle = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.18 * env * np.clip((smooth_rand(n, 8) - 0.4) * 5, 0, 1)
    hum = 0.05 * np.sin(2 * np.pi * 100 * t) * (t > 0.08) * np.clip(1.6 - t, 0, 1)
    y += static + crackle * 0.5 + lp(whistle, 6000) + hum
    y = np.tanh(bp(y, 250, 6000) * 1.5)
    return verb(stereo(y), room(0.35, 0.2), circular=False)


def sfx_school_bell():
    ring = 2.6
    n = n_(ring + 1.6)
    f0 = 980
    ratios = [1, 2.08, 2.79, 3.95, 5.4]
    ir = dsp.modal([f0 * k for k in ratios], [0.9, 0.6, 0.5, 0.3, 0.2], [1, 0.5, 0.6, 0.3, 0.2], 1.5)
    imp = np.zeros(n)
    tt = 0.0
    while tt < ring:
        imp[n_(tt)] = r().uniform(0.6, 1.0) * min(1, tt / 0.05 + 0.3)
        tt += (1 / 22) * r().uniform(0.94, 1.06)
    y = dsp.ss.fftconvolve(imp, ir)[:n]
    buzz = hp(imp, 2000) * 0.05
    y = np.tanh(1.5 * y / (np.max(np.abs(y)) + 1e-9)) + buzz
    y = lp(y, 7000)
    return verb(pan(y, 0.25), room(1.2, 0.45, 0.02, 3500), circular=False)


def sfx_collision_thud():
    y = np.zeros(n_(0.8))
    S.place(y, bp(white(n_(0.2)), 300, 3000) * np.hanning(n_(0.2)), 0.0, 0.35)  # rushing movement
    at = 0.17
    S.place(y, dsp.thump(85, 45, 0.3, 0.06), at, 1.3)
    S.place(y, lp(dsp.burst(0.08, 0.015, 80, 1500), 800), at, 1.0)
    S.place(y, dsp.burst(0.18, 0.04, 500, 5000), at, 0.3)  # clothes
    return verb(stereo(y), room(0.3, 0.12, 0.02, 3000), circular=False)


def sfx_diorama_crash():
    dur = 2.2
    y = np.zeros(n_(dur))
    # cardboard and plaster crushing
    S.place(y, bp(white(n_(0.6)), 200, 4000) * dsp.env_exp(n_(0.6), 0.09), 0, 0.6)
    S.place(y, dsp.thump(120, 70, 0.2, 0.05), 0, 0.6)
    for _ in range(260):
        tt = r().exponential(0.12)
        if tt < dur:
            lo = r().uniform(300, 2500)
            S.place(y, dsp.burst(0.004, 0.0012, lo, lo * 3), tt, r().uniform(0.2, 1.0) * np.exp(-tt / 0.3))
    # plastic pieces bouncing away
    for _ in range(16):
        tt = r().uniform(0.02, 0.3)
        g = r().uniform(0.3, 0.8)
        f = r().uniform(1800, 5500)
        gap = r().uniform(0.12, 0.22)
        for _b in range(int(r().integers(2, 5))):
            hit = dsp.modal([f, f * r().uniform(1.8, 2.6)], [0.02, 0.012], [1, 0.4], 0.06)
            S.place(hit, dsp.click(0.002, 2000, 10000), 0, 0.3)
            S.place(y, hit, tt, g)
            tt += gap
            gap *= 0.6
            g *= 0.55
    # plaster grit trickling
    for _ in range(300):
        tt = 0.05 + r().exponential(0.35)
        if tt < dur:
            S.place(y, dsp.click(0.0012, 2500, 12000), tt, r().uniform(0.05, 0.2) * np.exp(-tt / 0.6))
    return verb(stereo(y), room(0.35, 0.12, 0.02, 3000), circular=False)


def sfx_chair_sit():
    y = np.zeros(n_(1.6))
    S.place(y, S.chair_scrape(0.4), 0.0, 0.8)
    S.place(y, S.rustle(0.4, 300, 5000, 30), 0.45, 0.35)
    S.place(y, dsp.thump(110, 60, 0.2, 0.04), 0.7, 0.7)
    S.place(y, S.creak(0.35), 0.72, 0.5)
    return verb(stereo(y), room(0.6, 0.3), circular=False)


def sfx_chalk_write():
    dur = 3.4
    y = np.zeros(n_(dur))
    tt = 0.05
    while tt < dur - 0.4:
        d = r().uniform(0.12, 0.35)
        n = n_(d)
        imp = dsp.stick_slip(d, 140, 260, 0.5)
        s = dsp.reson(imp, 2200, 4) + 0.7 * dsp.reson(imp, 4000, 5) + 0.4 * dsp.reson(imp, 6500, 6)
        s += 0.25 * bp(white(n), 1500, 8000) * smooth_rand(n, 30)
        s = S.norm(s * dsp.env_ar(n, 0.01, 0.03))
        S.place(y, dsp.click(0.002, 2000, 8000), tt, 0.5)
        S.place(y, s, tt, r().uniform(0.5, 0.9))
        tt += d + r().uniform(0.03, 0.12)
    return verb(pan(y, 0.35), room(0.6, 0.25), circular=False)


def sfx_book_slam():
    return verb(stereo(S.book_slam()), room(0.9, 0.35, 0.015, 3000), circular=False)


def sfx_page_turn():
    y = np.zeros(n_(2.0))
    tt = 0.0
    for _ in range(3):
        p = S.page_turn()
        S.place(y, p, tt, r().uniform(0.7, 1.0))
        tt += len(p) / SR + r().uniform(0.05, 0.2)
    return verb(stereo(y), room(0.9, 0.3, 0.015, 3000), circular=False)


def sfx_book_tap():
    y = np.zeros(n_(0.6))
    S.place(y, S.wood_tap(), 0.0)
    S.place(y, S.wood_tap(), 0.22, 0.85)
    return verb(stereo(y), room(0.9, 0.3, 0.015, 3000), circular=False)


def sfx_notebook_flip():
    y = np.zeros(n_(0.8))
    for k in range(4):
        S.place(y, S.page_flick(), k * 0.09 + r().uniform(0, 0.02), r().uniform(0.6, 1.0))
    return verb(stereo(y), room(1.6, 0.3, 0.03, 3000), circular=False)


def _debris(dur, n_rustles, n_plastic, tape=True):
    y = np.zeros(n_(dur))
    for _ in range(n_rustles):
        d = r().uniform(0.3, 0.6)
        S.place(y, S.rustle(d, 250, 3500, 25), r().uniform(0, dur - d), r().uniform(0.5, 1.0))
    for _ in range(n_plastic):
        tt = r().uniform(0, dur - 0.2)
        for k in range(int(r().integers(1, 4))):
            f = r().uniform(2500, 5000)
            S.place(y, dsp.modal([f, f * 2.2], [0.02, 0.012], [1, 0.4], 0.06), tt + k * r().uniform(0.03, 0.08), r().uniform(0.2, 0.6))
    if tape:  # the very sticky bits peeling off
        d = 0.25
        imp = dsp.stick_slip(d, 300, 500, 0.5)
        s = dsp.reson(imp, 1800, 3) + 0.5 * dsp.reson(imp, 3000, 4)
        S.place(y, S.norm(s * dsp.env_ar(n_(d), 0.02, 0.05)), r().uniform(0.8, dur - 0.5), 0.35)
    return y


def sfx_debris_pickup():
    return verb(stereo(_debris(2.6, 4, 5)), room(0.35, 0.12, 0.02, 3000), circular=False)


def sfx_diorama_pieces():
    y = _debris(2.4, 3, 4, tape=False)
    for _ in range(3):
        S.place(y, S.book_place(0.35), r().uniform(0.2, 2.0))
    return verb(stereo(y), room(0.9, 0.3, 0.015, 3000), circular=False)


def sfx_glassware():
    y = np.zeros(n_(2.8))
    S.place(y, S.bottle_set(), 0.0)  # bottle set down on the bench
    S.place(y, S.glass_clink(2600, 0.6), 0.45, 0.8)
    S.place(y, S.glass_clink(3100, 0.5), 0.47, 0.6)
    for k in range(5):  # test tubes rattling in their rack
        S.place(y, S.glass_clink(r().uniform(3000, 4500), 0.15), 0.95 + k * 0.03 + r().uniform(0, 0.01), 0.35)
    d = 0.3
    imp = dsp.stick_slip(d, 200, 260, 0.4)
    S.place(y, S.norm(dsp.reson(imp, 2600, 6) * dsp.env_ar(n_(d), 0.03, 0.05)), 1.5, 0.15)
    S.place(y, S.glass_clink(2800, 0.5), 1.95, 0.6)
    return verb(stereo(y), room(0.65, 0.3, 0.01, 4500), circular=False)


def sfx_door_close():
    y = np.zeros(n_(1.6))
    S.place(y, lp(white(n_(0.3)), 700) * np.hanning(n_(0.3)), 0.0, 0.3)
    at = 0.3
    S.place(y, dsp.modal([85, 140, 230, 370], [0.18, 0.12, 0.08, 0.05], [1, 0.7, 0.5, 0.3], 1.2, jitter=0.05), at)
    S.place(y, dsp.burst(0.04, 0.006, 100, 2500), at, 0.7)
    S.place(y, dsp.thump(110, 60, 0.2, 0.05), at, 0.8)
    for dt, g in ((0.004, 0.5), (0.045, 0.35)):  # latch
        S.place(y, dsp.click(0.002, 2500, 10000), at + dt, g)
        S.place(y, dsp.modal([3100, 5200], [0.02, 0.012], [0.3, 0.2], 0.05), at + dt, g)
    return verb(stereo(y), room(0.4, 0.3), circular=False)


def sfx_pullup_bar():
    y = np.zeros(n_(2.6))
    S.place(y, S.bar_clank(strength=1.0), 0.0)
    S.place(y, S.bar_clank(strength=0.35), 0.38)
    S.place(y, S.bar_clank(strength=0.25), 0.46)
    S.place(y, S.creak(0.5), 0.6, 0.35)
    S.place(y, S.creak(0.4), 1.15, 0.3)
    S.place(y, S.bar_clank(strength=0.6), 1.7)
    S.place(y, S.footstep('gym'), 1.95, 0.9)
    S.place(y, S.footstep('gym'), 2.02, 0.7)
    return verb(stereo(y), room(1.8, 0.35, 0.03, 3000), circular=False)


def sfx_ball_hit():
    y = np.zeros(n_(2.2))
    S.place(y, S.ball_smack(), 0.0)
    S.place(y, S.ball_bounce(0.5), 0.45)
    S.place(y, S.ball_bounce(0.3), 0.72)
    S.place(y, S.ball_bounce(0.15), 0.9)
    far = lp(S.ball_smack(), 3000)
    S.place(y, far, 1.15, 0.4)
    return verb(stereo(y), room(2.0, 0.45, 0.03, 3000), circular=False)


def _crowd_move(dur, leaving):
    n = n_(dur)
    out = np.zeros((2, n))
    for k in range(7 if leaving else 5):
        d = r().uniform(2.0, 3.0)
        start = r().uniform(0.8, 2.0) if leaving else r().uniform(0.0, 1.6)
        p0, p1 = (r().uniform(-0.3, 0.6), -1.0) if leaving else (-1.0, r().uniform(-0.4, 0.6))
        g0, g1 = (1.0, 0.3) if leaving else (0.4, 1.0)
        steps = pass_by(lambda: S.walk(d, 'tile', r().uniform(0.45, 0.55)), d, p0, p1, g0, g1)
        s = n_(start)
        e = min(n, s + steps.shape[1])
        out[:, s:e] += steps[:, :e - s] * 0.6
    ev = Bus(dur)
    for _ in range(6 if leaving else 3):
        ev.add(S.chair_scrape(), r().uniform(0.0, 1.4) if leaving else r().uniform(1.5, 3.8), db(r().uniform(-6, 0)), r().uniform(-0.8, 0.8))
    for _ in range(3 if leaving else 2):
        ev.add(S.rustle(0.4) if leaving else S.bag_drop(), r().uniform(0.3, 3.5), db(r().uniform(-8, -2)), r().uniform(-0.8, 0.8))
    mur = S.babble(n, 6, lp_fc=2000, dist=(-12, -2))
    t = dsp.tvec(n)
    shape = np.clip(t / 3.5, 0, 1) if not leaving else np.clip(1 - (t - 1.5) / 2.8, 0, 1)
    shape = shape * dsp.env_ar(n, 0.3, 0.8)
    out = lvl(out + ev.buf, -32) + lvl(mur * shape, -36)
    return verb(out, room(0.6, 0.35), circular=False)


def sfx_students_enter():
    return _crowd_move(4.5, False)


def sfx_students_leave():
    return _crowd_move(4.5, True)


def sfx_students_whisper():
    n = n_(4.2)
    w = S.babble(n, 6, whisper=True, lp_fc=7000, hp_fc=700, gap=(0.1, 0.6), chunk=(0.5, 1.3), dist=(-10, 0), spread=0.9)
    t = dsp.tvec(n)
    shape = np.clip(t / 1.2, 0, 1) * np.clip((4.2 - t) / 1.3, 0, 1)
    return verb(w * shape, room(0.6, 0.3), circular=False)


def sfx_footsteps_walk():
    y = S.walk(2.2, 'concrete', 0.52)
    return verb(pan(y, -0.1), room(0.4, 0.12, 0.02, 3000), circular=False)


def sfx_footsteps_run():
    dur = 2.8
    n = n_(dur)
    t = dsp.tvec(n)
    y = S.walk(dur, 'tile', 0.27, run=True)
    g = np.linspace(1.0, 0.25, n)
    y_far = lp(y, 2500)
    mix_ = y * g * (1 - t / dur) + y_far * g * (t / dur)
    st = np.vstack([mix_ * np.cos((np.linspace(0, 0.8, n) + 1) * np.pi / 4), mix_ * np.sin((np.linspace(0, 0.8, n) + 1) * np.pi / 4)])
    return verb(st, room(1.3, 0.45, 0.02, 3500), circular=False)


SFX = {
    # name: (group folder, builder, target LUFS)
    'alarm_clock': ('events', sfx_alarm_clock, -24),
    'radio_on': ('events', sfx_radio_on, -28),
    'school_bell': ('events', sfx_school_bell, -24),
    'collision_thud': ('events', sfx_collision_thud, -22),
    'diorama_crash': ('events', sfx_diorama_crash, -24),
    'chair_sit': ('interaction', sfx_chair_sit, -30),
    'chalk_write': ('interaction', sfx_chalk_write, -31),
    'book_slam': ('interaction', sfx_book_slam, -24),
    'page_turn': ('interaction', sfx_page_turn, -30),
    'book_tap': ('interaction', sfx_book_tap, -30),
    'notebook_flip': ('interaction', sfx_notebook_flip, -32),
    'debris_pickup': ('interaction', sfx_debris_pickup, -31),
    'diorama_pieces': ('interaction', sfx_diorama_pieces, -34),
    'glassware': ('interaction', sfx_glassware, -30),
    'door_close': ('interaction', sfx_door_close, -28),
    'pullup_bar': ('interaction', sfx_pullup_bar, -29),
    'ball_hit': ('interaction', sfx_ball_hit, -27),
    'students_enter': ('environment', sfx_students_enter, -31),
    'students_leave': ('environment', sfx_students_leave, -30),
    'students_whisper': ('environment', sfx_students_whisper, -32),
    'footsteps_walk': ('environment', sfx_footsteps_walk, -31),
    'footsteps_run': ('environment', sfx_footsteps_run, -29),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='', help='comma-separated asset names')
    ap.add_argument('--out', default='', help='write somewhere else instead of src/assets (for previews)')
    args = ap.parse_args()
    only = {s.strip() for s in args.only.split(',') if s.strip()}
    amb_dir = os.path.join(args.out, 'ambience') if args.out else AMB_DIR
    sfx_dir = os.path.join(args.out, 'sfx') if args.out else SFX_DIR

    print('Loading voice recordings for crowd beds...')
    S.load_voices(VOICE_DIR)
    print(f'  {len(S.VOICES)} clips, {len(S.WHISPERS)} whisper sources')

    print('Ambience loops:')
    for name, (fn, lufs) in AMBIENCES.items():
        if only and name not in only:
            continue
        dsp.seed(name)
        write(fn(), os.path.join(amb_dir, name + '.mp3'), lufs, '96k', loop=True)

    print('Sound effects:')
    for name, (group, fn, lufs) in SFX.items():
        if only and name not in only:
            continue
        dsp.seed(name)
        write(fn(), os.path.join(sfx_dir, group, name + '.mp3'), lufs, '128k')


if __name__ == '__main__':
    main()
