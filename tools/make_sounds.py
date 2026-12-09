"""Makes every sound effect and background loop for the game from scratch.

Usage (from the game folder):   python3 tools/make_sounds.py
Needs: python3, numpy, scipy and ffmpeg.

Short effects are written as .mp3 and the background loops as .wav (an .mp3
adds a tiny gap that would be heard every time a loop repeats).
Everything is made from maths, so there are no copyright worries. To change a
sound, edit its function below and run the script again, or just replace the
file in sounds/ with a recording of your own using the same name.

The three original sounds (equipSound, deathSplatSoundEffect and
returnByDeathSound) are never touched.
"""
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np
from scipy import signal

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sounds")
SR = 44100
rng = np.random.default_rng(42)


# ---------------------------------------------------------------- building blocks
def tt(d):
    return np.arange(int(d * SR)) / SR


def glide(f, d):
    """A number is a steady pitch; (a, b) glides from a to b."""
    t = tt(d)
    if np.isscalar(f):
        return np.full(len(t), float(f))
    a, b = f
    return a * (b / a) ** (t / d)


def phase(f, d):
    return 2 * np.pi * np.cumsum(glide(f, d)) / SR


def sine(f, d):
    return np.sin(phase(f, d))


def saw(f, d):
    return signal.sawtooth(phase(f, d))


def square(f, d):
    return signal.square(phase(f, d))


def noise(d):
    return rng.standard_normal(int(d * SR))


def decay(d, tau):
    return np.exp(-tt(d) / tau)


def attack_decay(d, attack, tau):
    return (1 - np.exp(-tt(d) / attack)) * np.exp(-tt(d) / tau)


def hann(d):
    return np.hanning(int(d * SR))


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def sweep_bp(x, f0, f1, q=3.0):
    """A resonant band-pass filter whose centre slides from f0 to f1 (whooshes, creaks, voices)."""
    n = len(x)
    f = np.geomspace(f0, f1, n)
    g = np.tan(np.pi * f / SR)
    k = 1.0 / q
    a1 = 1 / (1 + g * (g + k))
    a2 = g * a1
    a3 = g * a2
    ic1 = ic2 = 0.0
    out = np.empty(n)
    for i in range(n):
        v3 = x[i] - ic2
        v1 = a1[i] * ic1 + a2[i] * v3
        v2 = ic2 + a2[i] * ic1 + a3[i] * v3
        ic1 = 2 * v1 - ic1
        ic2 = 2 * v2 - ic2
        out[i] = v1
    return out * k * 2


def silence(d):
    return np.zeros(int(d * SR))


def put(buf, x, at, gain=1.0):
    """Mix x into buf starting `at` seconds in (cut off if it runs past the end)."""
    i = int(at * SR)
    if i >= len(buf):
        return
    n = min(len(x), len(buf) - i)
    buf[i:i + n] += x[:n] * gain


def reverb(x, tail=0.9, wet=0.35):
    t = np.arange(int(tail * SR)) / SR
    ir = rng.standard_normal(len(t)) * np.exp(-t / (tail / 4))
    ir = lp(ir, 3500)
    wetsig = signal.fftconvolve(x, ir)[: len(x)]
    wetsig *= np.max(np.abs(x)) / (np.max(np.abs(wetsig)) + 1e-9)
    return x * (1 - wet) + wetsig * wet


def clip(x, amount=2.5):
    return np.tanh(x * amount) / np.tanh(amount)


def fade(x, a=0.004, r=0.01):
    x = x.copy()
    na, nr = int(a * SR), int(r * SR)
    if na:
        x[:na] *= np.linspace(0, 1, na)
    if nr:
        x[-nr:] *= np.linspace(1, 0, nr)
    return x


def flicker(d, rate=40):
    """Rough random amplitude, like crackling electricity."""
    n = int(d * rate) + 2
    steps = rng.random(n)
    return np.interp(tt(d), np.arange(n) / rate, steps)


# ---------------------------------------------------------------- writing files
def to_wav(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


def save(name, x, level=0.16, loop=False):
    """Loops are scaled so their peak is `level`; effects so that their loudest moment has that loudness."""
    x = x - np.mean(x) if loop else x

    if loop:
        x = x / (np.max(np.abs(x)) + 1e-9) * level
    else:
        w = min(len(x), int(0.1 * SR))
        rms = np.sqrt(np.max(np.convolve(x ** 2, np.ones(w) / w, "valid")))
        x = x * level / (rms + 1e-9)
        x = x / max(1.0, np.max(np.abs(x)) / 0.95)
        x = fade(x)

    os.makedirs(OUT, exist_ok=True)

    if loop:
        to_wav(os.path.join(OUT, name + ".wav"), x)
    else:
        with tempfile.TemporaryDirectory() as tmp:
            wav_path = os.path.join(tmp, name + ".wav")
            to_wav(wav_path, x)
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", wav_path, "-codec:a", "libmp3lame",
                 "-q:a", "4", os.path.join(OUT, name + ".mp3")],
                check=True,
            )

    print(("loop  " if loop else "sound ") + name)


# ---------------------------------------------------------------- room 1: fuse boxes and doors








# ---------------------------------------------------------------- room 3: computer and printer






# ---------------------------------------------------------------- room 2: the robot


# ---------------------------------------------------------------- ending


def victory():
    d = 1.7
    x = silence(d)
    for at, f in ((0.0, 523.25), (0.16, 659.25), (0.32, 783.99), (0.5, 1046.5)):
        tone = (sine(f, 1.1) + 0.3 * sine(f * 2, 1.1) + 0.15 * saw(f, 1.1)) * attack_decay(1.1, 0.01, 0.5)
        put(x, tone, at, 0.5)
    return x


def ending():
    d = 8.0
    x = silence(d)

    for at, dur, amp in ((0.0, 3.2, 0.7), (4.8, 3.2, 0.55)):
        gust = sweep_bp(noise(dur), 250, 900, q=1.5) * hann(dur)
        put(x, gust, at, amp)

    for k in range(7):
        at = 0.4 + k * 0.5
        step = silence(0.18)
        for _ in range(14):
            i = rng.uniform(0, 0.12)
            put(step, hp(noise(0.012), 2500) * decay(0.012, 0.003), i, rng.uniform(0.2, 0.6))
        put(step, lp(noise(0.1), 700) * decay(0.1, 0.03), 0, 0.5)
        put(x, step, at, 0.8)

    slam = sine((90, 35), 0.8) * decay(0.8, 0.18)
    put(slam, lp(noise(0.6), 900) * decay(0.6, 0.06), 0, 0.9)
    put(x, reverb(slam, 1.0, 0.3), 4.1, 1.3)

    x *= np.clip((d - tt(d)) / 2.5, 0, 1)
    return x


# ---------------------------------------------------------------- small interface sounds




def step():
    d = 0.17
    x = lp(noise(d), 1500) * decay(d, 0.028) * 0.9
    x += sine((150, 70), d) * decay(d, 0.04) * 0.8
    x += hp(noise(d), 3500) * decay(d, 0.006) * 0.25
    return x












def part_drop():
    d = 0.22
    return sine((175, 70), d) * decay(d, 0.06) + lp(noise(d), 900) * decay(d, 0.02) * 0.7




def mop():
    d = 0.65
    t = tt(d)
    squelch = sweep_bp(noise(d), 1100, 320, q=4) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t))
    x = squelch * hann(d) * 1.2
    x += sine((260, 110), d) * hann(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t)) * 0.35
    for at in (0.12, 0.31, 0.47):
        put(x, bp(noise(0.05), 400, 1500) * decay(0.05, 0.012), at, 0.7)
    return x




















# ---------------------------------------------------------------- background loops
# These are built so the last sample flows straight into the first one:
# tones use whole numbers of cycles and noise is built from a repeating spectrum.
def loop_sr(sr):
    global SR
    SR = sr


def psine(f, d, ph=0.0):
    f = max(1, round(f * d)) / d
    return np.sin(2 * np.pi * f * tt(d) + ph)


def pnoise(d, lo, hi, slope=0.0):
    n = int(d * SR)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    mag = np.zeros(len(freqs))
    band = (freqs >= lo) & (freqs <= hi)
    mag[band] = (freqs[band] + 1e-9) ** (-slope)
    spec = mag * np.exp(1j * rng.uniform(0, 2 * np.pi, len(freqs)))
    x = np.fft.irfft(spec, n)
    return x / np.max(np.abs(x))


def cadd(buf, x, at, gain=1.0):
    """Add x into a loop, wrapping around so the end of the sound continues at the start."""
    n = len(buf)
    idx = (np.arange(len(x)) + int(at * SR)) % n
    np.add.at(buf, idx, x * gain)
























# ---------------------------------------------------------------- realism toolkit
# Real objects ring at a few fixed pitches that fade away at their own speed (a "mode"),
# and everything echoes off the walls of the room. These helpers model both.
def modes(freqs, taus, amps, d, jitter=0.0):
    """A struck object: a handful of fading resonances. Metal rings long, wood and plastic die fast."""
    t = tt(d)
    x = np.zeros(len(t))
    for f, tau, a in zip(freqs, taus, amps):
        f = f * (1 + rng.uniform(-jitter, jitter))
        x += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.283)) * np.exp(-t / tau)
    return x


def impact(freqs, taus, amps, d, click=0.5, click_tau=0.002, click_band=(1500, 6000), jitter=0.02):
    """A hit: the sharp contact click plus the object ringing afterwards."""
    x = modes(freqs, taus, amps, d, jitter)
    x += click * bp(noise(d), *click_band) * decay(d, click_tau)
    return x


def thump(d, f0=110, f1=45, tau=0.08, gain=1.0):
    return sine((f0, f1), d) * decay(d, tau) * gain


def speaker(x, lo=250, hi=4500):
    """Electronics heard through a small cheap speaker."""
    return bp(x, lo, hi, 2)


def piezo(f, d):
    """The flat, buzzy beep of a small electronic buzzer."""
    return bp(square(f, d), 1500, 7000) * fade(np.ones(int(d * SR)), 0.003, 0.006)


def crinkle(d, density, lo=2000, hi=8000):
    """Lots of tiny random crackles: paper, plastic, cloth."""
    x = silence(d)

    for at in rng.uniform(0, d, int(d * density)):
        put(x, bp(noise(0.006), lo, hi) * decay(0.006, 0.0012), at, rng.uniform(0.1, 1.0))

    return x


def squeal(d, f0, f1):
    """Metal or wood rubbing and sticking: a wobbling pitch that cuts in and out."""
    t = tt(d)
    w = lp(noise(d), 12)
    w /= np.std(w) + 1e-9
    f = np.geomspace(f0, f1, len(t)) * (1 + 0.05 * w)
    src = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) + 0.3 * noise(d)
    gate = lp(np.abs(noise(d)), 15)
    gate = np.clip(gate / (np.max(gate) + 1e-9) * 1.6 - 0.35, 0, 1)
    return sweep_bp(src, f0, f1, q=6) * gate


def motor(d, f0, f1):
    """A small servo: whining tone, buzzing gears, and a clunk where it stops."""
    t = tt(d)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
    tone = lp(saw((f0, f1), d), 3500) * 0.5 + sine((f0 * 2, f1 * 2), d) * 0.2
    gear = bp(noise(d), 1200, 3500) * (0.6 + 0.4 * square((f0 / 8, f1 / 8), d)) * 0.25
    out = lp(tone + gear, 5000) * env
    put(out, impact([700, 1900], [0.02, 0.01], [1, 0.5], 0.05, click=0.4), d - 0.03, 0.5)
    return out


def stepper(d, f0, f1):
    """The whine of a stepper motor: a fast train of pulses ringing the printer's frame."""
    t = tt(d)
    f = glide((f0, f1), d)
    pulse = ((np.cumsum(f) / SR) % 1.0 < 0.18) * 2.0 - 1.0
    out = bp(pulse, 250, 500) + 0.8 * bp(pulse, 800, 1400) + 0.5 * bp(pulse, 1800, 2800)
    return out * np.clip(t / 0.02, 0, 1) * np.clip((d - t) / 0.02, 0, 1)


_IRS = {}
ROOMS = {  # reverb time, brightness, number of early echoes
    "small": (0.35, 5000, 6),   # a cupboard or a closed box
    "room": (0.8, 4500, 10),    # a normal room
    "tile": (1.1, 7000, 12),    # a hard tiled hospital room
    "hall": (2.0, 2800, 14),    # a big hall, or far away down a corridor
}


def space(x, kind="room", wet=0.3):
    """Put a sound inside a room: a few early echoes off the walls, then a long fading wash."""
    rt, bright, early = ROOMS[kind]
    key = (kind, SR)

    if key not in _IRS:
        r = np.random.default_rng(int(rt * 1000) + early)
        n = int(rt * SR) + int(0.06 * SR)
        t = np.arange(n) / SR
        tail = lp(r.standard_normal(n), bright) * np.exp(-6.9 * t / rt)

        if bright > 4000:
            tail += 0.6 * hp(r.standard_normal(n), 2500) * np.exp(-6.9 * t / (rt * 0.35))

        ir = tail * np.clip((t - 0.012) / 0.02, 0, 1) * 0.5

        for _ in range(early):
            at = r.uniform(0.003, 0.045)
            ir[int(at * SR)] += r.choice([-1, 1]) * r.uniform(0.4, 1.0) * np.exp(-at / 0.03)

        _IRS[key] = ir / np.sqrt(np.sum(ir ** 2))

    pad = np.concatenate([x, np.zeros(int(rt * SR * 0.8))])
    w = signal.fftconvolve(pad, _IRS[key])[: len(pad)]
    w *= np.sqrt(np.sum(x ** 2) / (np.sum(w ** 2) + 1e-12))
    return pad * (1 - wet) + w * wet


# ---------------------------------------------------------------- room 1: fuse boxes and doors
def wire_correct():
    x = silence(0.5)
    put(x, impact([2300, 3600, 5200], [0.012, 0.008, 0.006], [1, 0.6, 0.3], 0.1, click=0.8, click_band=(2500, 8000)), 0, 0.9)
    put(x, impact([4200, 6100], [0.04, 0.03], [0.4, 0.25], 0.15, click=0.3), 0.025, 0.5)
    zap = hp(noise(0.18), 1800) * (flicker(0.18, 300) > 0.5) * np.exp(-tt(0.18) / 0.08)
    put(x, zap, 0.05, 0.25)
    put(x, thump(0.08, 200, 120, 0.02), 0, 0.35)
    return space(x, "small", 0.25)


def wire_wrong():
    d = 0.6
    t = tt(d)
    x = silence(d)
    put(x, hp(noise(0.05), 800) * decay(0.05, 0.004), 0, 1.2)
    gate = (flicker(d, 70) > 0.45) * np.exp(-t / 0.22)
    x += lp(clip(saw(100, d) + 0.6 * saw(300, d), 3), 6000) * gate * 0.5

    for at in rng.uniform(0.02, 0.35, 9):
        put(x, hp(noise(0.012), 2500) * decay(0.012, 0.002), at, rng.uniform(0.3, 0.9))

    x += hp(noise(d), 4000) * np.exp(-t / 0.12) * 0.15
    put(x, thump(0.12, 260, 90, 0.03), 0.01, 0.6)
    return space(x, "small", 0.3)


def tube(d=0.9):
    """A fluorescent tube warming up: it stutters on and off, then settles into a buzz."""
    t = tt(d)
    times = np.sort(rng.uniform(0.05, 0.5, 5))
    edges = [0.0] + list(times)
    state = np.zeros(len(t))

    for i in range(len(edges)):
        a = int(edges[i] * SR)
        b = int((edges[i + 1] if i + 1 < len(edges) else d) * SR)
        state[a:b] = 1.0 if i % 2 == 1 else 0.0

    state[int(times[-1] * SR):] = 1.0
    buzz = sum(sine(120 * k, d) / k for k in (1, 2, 3, 4, 6, 8))
    x = clip(buzz, 1.5) * state * 0.3

    for e in edges[1:]:
        put(x, modes([3200, 5100], [0.02, 0.012], [1, 0.5], 0.08), e, 0.5)

    return x


def power_on():
    d = 2.4
    t = tt(d)
    x = silence(d)
    put(x, impact([140, 330, 900], [0.15, 0.1, 0.05], [1, 0.6, 0.3], 0.5, click=0.8), 0.0, 0.9)
    put(x, thump(0.3, 90, 40, 0.09), 0.0, 1.2)

    for at in (0.28, 0.34):
        put(x, impact([700, 1500, 2900], [0.03, 0.02, 0.01], [1, 0.6, 0.3], 0.1, click=0.7), at, 0.7)

    hum = sum(sine(f, d) * g for f, g in ((120, 0.5), (240, 0.3), (360, 0.18), (600, 0.08)))
    x += hum * np.clip((t - 0.3) / 0.8, 0, 1) * np.clip((d - t) / 0.4, 0, 1) * 0.28

    for at, g in ((0.8, 0.5), (1.1, 0.45), (1.45, 0.4), (1.8, 0.35)):
        put(x, tube(), at, g)

    return space(x, "tile", 0.25)


def bolt():
    x = impact([260, 610, 1250, 2400], [0.09, 0.06, 0.04, 0.02], [1, 0.7, 0.4, 0.2], 0.3, click=0.7)
    put(x, thump(0.12, 120, 60, 0.04), 0, 0.8)
    return x


def doors_open():
    d = 3.0
    t = tt(d)
    x = silence(d)

    for at in (0.0, 0.16, 0.3):
        put(x, bolt(), at, 0.9)

    env = np.clip((t - 0.55) / 0.4, 0, 1) * np.clip((2.55 - t) / 0.4, 0, 1)
    x += lp(saw((55, 85), d), 400) * env * 0.5
    x += bp(noise(d), 70, 500) * (0.55 + 0.45 * np.sin(2 * np.pi * 7 * t)) * env * 1.1
    x += lp(noise(d), 150) * env * 0.9
    x += squeal(d, 500, 900) * env * 0.5
    x += hp(noise(d), 3000) * env * 0.04
    put(x, bolt(), 2.65, 1.0)
    put(x, impact([95, 210, 480], [0.25, 0.15, 0.08], [1, 0.6, 0.3], 0.6, click=0.5), 2.7, 0.9)
    put(x, thump(0.5, 80, 35, 0.15), 2.7, 1.2)
    return space(x, "tile", 0.3)


# ---------------------------------------------------------------- room 3: computer and printer
def printer():
    d = 3.6
    t = tt(d)
    x = silence(d)
    put(x, bp(noise(3.0), 800, 5000) * hann(3.0) * 0.14, 0.15)
    put(x, sine(185, 3.0) * hann(3.0) * 0.04, 0.15)

    for at in (0.12, 0.2):
        put(x, impact([1400, 2800], [0.01, 0.006], [1, 0.5], 0.05, click=0.6), at, 0.5)

    at = 0.35

    while at < 2.45:
        seg = rng.uniform(0.12, 0.35)
        a = rng.uniform(300, 1100)
        put(x, stepper(seg, a, rng.uniform(300, 1100)), at, 0.6)
        at += seg + rng.uniform(0.02, 0.08)

    for k in np.arange(0.5, 2.4, 0.11):
        put(x, lp(noise(0.02), 900) * decay(0.02, 0.006), k, 0.18)

    put(x, piezo(2800, 0.09), 2.6, 0.2)
    put(x, piezo(2800, 0.09), 2.75, 0.2)
    put(x, impact([900, 1700, 2900], [0.02, 0.015, 0.01], [1, 0.5, 0.3], 0.1, click=0.6), 2.98, 0.9)
    put(x, thump(0.1, 160, 90, 0.025), 2.98, 0.6)
    return space(x, "room", 0.2)


def error_beep():
    x = silence(0.5)

    for at in (0.0, 0.2):
        b = lp(saw(230, 0.15) + 0.5 * square(345, 0.15), 3000) * (0.8 + 0.2 * sine(50, 0.15))
        put(x, b * fade(np.ones(len(b)), 0.004, 0.01), at)

    return space(speaker(x), "small", 0.2)


def success_chime():
    x = silence(0.7)
    put(x, piezo(1900, 0.09), 0.0, 0.5)
    put(x, piezo(2550, 0.12), 0.12, 0.5)
    put(x, impact([700, 1500, 3100], [0.03, 0.02, 0.01], [1, 0.5, 0.3], 0.1, click=0.6), 0.3, 0.5)
    put(x, thump(0.1, 140, 70, 0.03), 0.3, 0.5)
    return space(x, "small", 0.2)


# ---------------------------------------------------------------- room 2: the robot
def robot_complete():
    d = 4.4
    t = tt(d)
    x = silence(d)
    ch = 1.6
    rise = (t[: int(ch * SR)] / ch) ** 2
    whine = sine((300, 3200), ch) + 0.3 * sine((600, 6400), ch)
    x[: len(rise)] += speaker(whine, 200, 7000) * rise * 0.35
    x[: len(rise)] += hp(noise(ch), 3000) * (flicker(ch, 60) > (1 - rise * 0.8)) * 0.15

    for at in (1.65, 1.72):
        put(x, impact([700, 1500, 2900], [0.03, 0.02, 0.01], [1, 0.6, 0.3], 0.1, click=0.7), at, 0.6)

    put(x, impact([150, 420], [0.2, 0.1], [1, 0.5], 0.4, click=0.5), 1.7, 0.8)
    put(x, thump(0.4, 110, 45, 0.12), 1.7, 1.0)

    for at, f in ((1.95, 880), (2.1, 1175), (2.25, 1760)):
        put(x, piezo(f, 0.1), at, 0.25)

    for at, dur, a, b in ((2.5, 0.3, 260, 520), (2.9, 0.22, 520, 340), (3.25, 0.35, 340, 640), (3.7, 0.2, 400, 300)):
        put(x, motor(dur, a, b), at, 0.5)

    idle = (sine(110, 1.6) + 0.4 * sine(220, 1.6)) * np.clip(tt(1.6) / 0.4, 0, 1) * 0.25
    put(x, idle, 2.8)
    put(x, impact([1568, 3136, 4700], [0.4, 0.25, 0.15], [1, 0.4, 0.2], 0.8, click=0.1), 3.9, 0.2)
    return space(x, "tile", 0.2)


# ---------------------------------------------------------------- ending
def door_break():
    d = 3.2
    x = silence(d)
    put(x, squeal(1.1, 160, 420), 0.0, 0.7)
    put(x, lp(squeal(1.0, 70, 130), 500), 0.0, 0.9)
    put(x, hp(noise(0.06), 500) * decay(0.06, 0.006), 1.05, 1.3)
    put(x, impact([110, 240, 430, 780, 1250], [0.5, 0.4, 0.3, 0.2, 0.12], [1, 0.8, 0.6, 0.4, 0.3], 1.8, click=0.5), 1.05, 1.0)
    put(x, thump(0.9, 100, 35, 0.28), 1.05, 1.3)
    put(x, lp(noise(1.5), 600) * decay(1.5, 0.5), 1.1, 0.8)

    for at in np.sort(rng.uniform(1.25, 2.4, 10)):
        put(x, impact(rng.uniform(900, 4200, 3), [0.15, 0.1, 0.06], [0.5, 0.3, 0.2], 0.4, click=0.4), at, rng.uniform(0.15, 0.4))

    return space(x, "hall", 0.35)


# ---------------------------------------------------------------- small sounds
def door_locked():
    x = silence(0.55)

    for at, g in ((0.0, 1.0), (0.07, 0.8), (0.15, 0.6)):
        put(x, impact([650, 1400, 2600], [0.05, 0.035, 0.02], [1, 0.6, 0.3], 0.2, click=0.6), at, g * 0.5)

    put(x, impact([95, 180], [0.12, 0.08], [1, 0.5], 0.4, click=0.3, click_band=(300, 900)), 0.0, 0.9)
    put(x, lp(noise(0.1), 700) * decay(0.1, 0.02), 0.0, 0.5)
    return space(x, "room", 0.25)


def tick():
    d = 0.15
    x = impact([1150, 2300, 3900], [0.012, 0.008, 0.005], [1, 0.5, 0.3], d, click=0.7, click_tau=0.001)
    x += thump(d, 200, 120, 0.012, 0.3)
    return space(x, "small", 0.2)


def step_variant(seed):
    """A shoe on a hard floor: heel strike, then the toe slaps down. Every step is a little different."""
    r = np.random.default_rng(seed)
    p = r.uniform(0.85, 1.2)
    x = silence(0.28)
    heel = silence(0.06)
    put(heel, bp(noise(0.03), 1200 * p, 4500) * decay(0.03, 0.004), 0)
    put(heel, sine((170 * p, 80), 0.06) * decay(0.06, 0.018), 0, 0.9)
    put(x, heel, 0.0, 1.0)
    put(x, modes([210 * p, 330 * p, 560 * p], [0.05, 0.04, 0.03], [0.25, 0.2, 0.12], 0.2), 0.0, 0.4)
    toe_at = 0.075 + r.uniform(-0.01, 0.015)
    toe = silence(0.05)
    put(toe, bp(noise(0.025), 900 * p, 3500) * decay(0.025, 0.005), 0)
    put(toe, sine((140 * p, 75), 0.05) * decay(0.05, 0.015), 0, 0.6)
    put(x, toe, toe_at, r.uniform(0.4, 0.7))

    if r.random() < 0.2:
        put(x, squeal(0.06, 2200, 3000) * hann(0.06), 0.02, 0.15)

    return space(x, "tile", 0.3)


def popup_open():
    x = crinkle(0.18, 200) * hann(0.18) * 1.2
    put(x, impact([600, 1400], [0.02, 0.012], [1, 0.4], 0.06, click=0.3), 0.0, 0.5)
    return space(x, "small", 0.15)


def popup_close():
    x = crinkle(0.15, 170, 1200, 5000) * hann(0.15) * 1.2
    put(x, impact([520, 1200], [0.02, 0.012], [1, 0.4], 0.06, click=0.3), 0.11, 0.5)
    return space(x, "small", 0.15)


def zipper(d, rising):
    x = silence(d)
    t = 0.0

    while t < d - 0.03:
        put(x, impact([2600, 4100], [0.004, 0.003], [1, 0.5], 0.02, click=0.6, click_band=(2000, 7000)), t, rng.uniform(0.4, 0.9))
        t += (0.014 - 0.007 * t / d) if rising else (0.007 + 0.007 * t / d)

    return x + bp(noise(d), 600, 3000) * hann(d) * 0.08


def inventory_open():
    x = zipper(0.3, True)
    put(x, thump(0.1, 130, 70, 0.03), 0.0, 0.4)
    put(x, impact([1500, 2800], [0.015, 0.01], [1, 0.5], 0.06, click=0.6), 0.3, 0.6)
    return space(x, "small", 0.2)


def inventory_close():
    x = silence(0.4)
    put(x, impact([1500, 2800], [0.015, 0.01], [1, 0.5], 0.06, click=0.6), 0.0, 0.6)
    put(x, zipper(0.3, False), 0.04)
    put(x, thump(0.1, 130, 70, 0.03), 0.3, 0.4)
    return space(x, "small", 0.2)


def part_drag():
    d = 0.35
    gate = lp(np.abs(noise(d)), 30)
    gate /= np.max(gate)
    return space(bp(noise(d), 600, 3500) * gate * hann(d), "small", 0.15)


def part_drop_variant(seed):
    r = np.random.default_rng(seed)
    f = r.uniform(280, 500)
    x = impact([f, f * 2.3, f * 3.7], [0.08, 0.05, 0.03], [1, 0.5, 0.3], 0.3, click=0.7)
    put(x, thump(0.1, 170, 80, 0.03), 0, 0.7)
    put(x, impact([f * 1.1, f * 2.5], [0.04, 0.02], [1, 0.4], 0.1, click=0.4), 0.07, 0.3)
    return space(x, "room", 0.25)


def locked():
    x = silence(0.55)

    for at in (0.0, 0.22):
        buzz = lp(square(112, 0.16) + 0.5 * saw(224, 0.16), 650)
        put(x, buzz * fade(np.ones(len(buzz)), 0.01, 0.03), at)
        put(x, impact([300, 800], [0.04, 0.02], [1, 0.5], 0.08, click=0.5), at, 0.6)

    return space(speaker(x, 120, 3000), "small", 0.2)


def bubble():
    f0 = rng.uniform(500, 1100)
    return sine((f0, f0 * 2.2), 0.04) * decay(0.04, 0.012)


def mop_variant(seed):
    """A wet mop pushed over a tiled floor."""
    r = np.random.default_rng(seed)
    d = 0.7
    t = tt(d)
    x = sweep_bp(noise(d), 900 * r.uniform(0.8, 1.2), 300, q=1.5) * np.sin(np.pi * t / d) ** 1.5 * 0.9
    x += bp(noise(d), 200, 1500) * lp(np.abs(noise(d)), 40) * 0.8 * hann(d)
    put(x, lp(noise(0.05), 500) * decay(0.05, 0.015), 0.0, 0.6)

    for at in r.uniform(0.05, 0.6, 7):
        put(x, bubble(), at, r.uniform(0.1, 0.35))

    return space(x, "room", 0.2)


def mop_pickup():
    d = 0.7
    x = silence(d)
    put(x, impact([380, 900, 1700], [0.03, 0.02, 0.01], [1, 0.5, 0.3], 0.1, click=0.5), 0.0, 0.8)
    put(x, impact([430, 980, 1700, 2900], [0.2, 0.15, 0.1, 0.06], [1, 0.7, 0.4, 0.2], 0.6, click=0.4), 0.1, 0.6)

    for at in (0.25, 0.33, 0.5):
        put(x, bubble(), at, 0.2)

    return space(x, "room", 0.25)


def room_enter():
    d = 1.5
    x = silence(d)
    put(x, impact([1800, 3200], [0.01, 0.008], [1, 0.5], 0.05, click=0.8), 0.0, 0.6)
    put(x, impact([380, 900], [0.04, 0.03], [1, 0.5], 0.15), 0.03, 0.5)
    put(x, sweep_bp(noise(0.7), 400, 1600, q=1.2) * hann(0.7), 0.08, 0.45)
    put(x, squeal(0.35, 900, 1500) * hann(0.35), 0.15, 0.15)
    put(x, thump(0.3, 110, 50, 0.08), 0.95, 0.8)
    put(x, lp(noise(0.2), 500) * decay(0.2, 0.03), 0.95, 0.5)
    put(x, impact([1600, 2900], [0.01, 0.008], [1, 0.5], 0.05, click=0.8), 1.0, 0.5)
    return space(x, "hall", 0.3)


def paper():
    d = 0.5
    lumps = np.interp(tt(d), np.linspace(0, d, 8), rng.random(8))
    return space(crinkle(d, 260, 2000, 9000) * lumps * hann(d) * 1.3, "small", 0.15)


def cabinet():
    d = 1.0
    x = silence(d)
    put(x, impact([900, 1800, 3300], [0.02, 0.015, 0.01], [1, 0.6, 0.3], 0.1, click=0.6), 0.0, 0.5)
    put(x, squeal(0.4, 1800, 2600) * hann(0.4), 0.05, 0.12)
    put(x, thump(0.15, 100, 60, 0.04), 0.4, 0.7)
    put(x, lp(noise(0.12), 700) * decay(0.12, 0.03), 0.4, 0.35)
    put(x, impact([3100, 4900, 7300], [0.18, 0.12, 0.07], [1, 0.55, 0.3], 0.5, click=0.2), 0.55, 0.3)
    put(x, impact([2800, 4400, 6800], [0.16, 0.1, 0.06], [1, 0.55, 0.3], 0.5, click=0.2), 0.68, 0.22)
    return space(x, "room", 0.25)


def glass():
    d = 0.7
    x = silence(d)
    put(x, impact([3100, 4900, 7300], [0.18, 0.12, 0.07], [1, 0.55, 0.3], 0.6, click=0.3, jitter=0.03), 0.0, 0.8)
    put(x, impact([2700, 4300, 6600], [0.14, 0.1, 0.06], [1, 0.5, 0.3], 0.5, click=0.3, jitter=0.03), 0.09, 0.5)
    return space(x, "small", 0.2)


def start_button():
    d = 1.2
    x = sine((62, 27), d) * decay(d, 0.4) * 1.0
    x += sine(40, d) * decay(d, 0.5) * 0.6
    x += lp(noise(d), 260) * decay(d, 0.09) * 1.0
    x += lp(saw(90, d), 220) * decay(d, 0.2) * 0.4
    x += impact([140, 320, 760], [0.3, 0.2, 0.1], [0.5, 0.3, 0.2], d, click=0.4, click_band=(300, 1200))
    return space(x, "hall", 0.35)


def hint():
    x = silence(0.35)
    put(x, impact([620, 1500], [0.05, 0.03], [1, 0.4], 0.25, click=0.2), 0.0, 0.8)
    put(x, impact([520, 1300], [0.05, 0.03], [1, 0.4], 0.25, click=0.2), 0.14, 0.6)
    return space(x, "small", 0.25)


def distant_scream():
    d = 2.8
    t = tt(d)
    f = np.interp(t, [0, 0.5, 1.4, 2.4], [380, 820, 640, 330]) * (1 + 0.03 * np.sin(2 * np.pi * 6 * t))
    voice = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) + 0.3 * noise(d)
    x = sweep_bp(voice, 900, 1300, q=7) + 0.5 * sweep_bp(voice, 2300, 2700, q=7)
    x *= np.sin(np.pi * np.clip(t / 2.5, 0, 1)) ** 1.5
    return space(lp(x, 1600), "hall", 0.7)


def distant_door():
    x = impact([85, 160, 300], [0.2, 0.15, 0.1], [1, 0.6, 0.3], 1.0, click=0.4, click_band=(200, 900))
    put(x, impact([700, 1500], [0.05, 0.03], [1, 0.5], 0.2, click=0.5), 0.05, 0.3)
    return space(lp(x, 1200), "hall", 0.6)


# ---------------------------------------------------------------- background loops
def drip(vol=1.0):
    """A drop of water: a quick rising bloop, then it echoes in the tiled room."""
    f0 = rng.uniform(1100, 1700)
    out = silence(0.6)
    put(out, sine((f0, f0 * 1.9), 0.05) * decay(0.05, 0.012), 0)
    put(out, hp(noise(0.01), 2500) * decay(0.01, 0.002), 0, 0.5)
    return space(out, "tile", 0.55) * vol


def creak(d=1.0):
    return lp(squeal(d, 220, 150) * np.sin(np.pi * tt(d) / d) ** 2, 1500)


def pipe_knock():
    return space(lp(impact([160, 370, 720], [0.4, 0.25, 0.15], [1, 0.6, 0.3], 1.2, click=0.3, click_band=(200, 900)), 1200), "hall", 0.6)


def lfo(d, cycles, ph=0.0):
    return psine(cycles / d, d, ph)


def hvac(d, lo=70, hi=1400, slope=0.8):
    """Air moving through the building's ducts."""
    return pnoise(d, lo, hi, slope) * (0.8 + 0.2 * lfo(d, 2, rng.uniform(0, 6)))


def mains_buzz(d, level=1.0):
    """The 120 Hz hum of lights and electrics."""
    return sum(psine(120 * k, d, rng.uniform(0, 6)) * (1 / k ** 0.8) for k in (1, 2, 3, 4, 5, 6, 8)) * level * 0.12


def buzz_burst(d=0.4):
    """A failing tube: the buzz stutters."""
    t = tt(d)
    return clip(sum(sine(120 * k, d) / k for k in (1, 2, 3, 4, 6)), 1.5) * (flicker(d, 30) > 0.5) * np.sin(np.pi * t / d)


def moan(d=3.2):
    t = tt(d)
    f = np.interp(t, [0, d * 0.35, d], [120, 185, 105]) * (1 + 0.025 * np.sin(2 * np.pi * 5 * t))
    voice = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) + 0.25 * noise(d)
    x = sweep_bp(voice, 420, 700, q=6) + 0.4 * sweep_bp(voice, 900, 1100, q=6)
    return lp(x, 900) * np.sin(np.pi * t / d) ** 2


def ambience_start():
    d = 16.0
    x = np.zeros(int(d * SR))
    x += hvac(d, 40, 900, 0.9) * 0.6
    x += psine(55, d) * 0.3 + psine(82, d, 1.0) * 0.15
    x += mains_buzz(d, 0.5)

    for at, g in ((3.0, 0.4), (10.5, 0.3)):
        cadd(x, space(moan(), "hall", 0.4), at, g)

    cadd(x, pipe_knock(), 7.2, 0.35)
    cadd(x, drip(), 13.0, 0.1)
    return x


def ambience_room1():
    d = 14.0
    x = np.zeros(int(d * SR))
    x += hvac(d, 50, 1200, 0.9) * 0.55
    x += psine(50, d) * 0.35 + psine(100, d) * 0.25
    x += mains_buzz(d, 0.5)

    for at in (3.1, 9.4):
        cadd(x, buzz_burst() * 0.2, at)

    for at in (4.0, 10.3):
        cadd(x, creak(), at, 0.22)

    for at, g in ((2.2, 0.12), (6.9, 0.09), (12.1, 0.1)):
        cadd(x, drip(), at, g)

    cadd(x, pipe_knock(), 8.0, 0.3)
    return x


def ambience_room1_power():
    d = 10.0
    x = np.zeros(int(d * SR))
    x += mains_buzz(d, 1.6)
    x += hvac(d, 80, 2500, 0.6) * 0.45
    x += psine(120, d) * 0.15 + pnoise(d, 500, 3500, 0) * 0.05

    for _ in range(14):
        cadd(x, impact([1400, 2800], [0.01, 0.006], [1, 0.5], 0.05, click=0.5), rng.uniform(0, d), rng.uniform(0.04, 0.15))

    for at in (2.5, 7.1):
        cadd(x, hp(noise(0.15), 3000) * decay(0.15, 0.03) * (flicker(0.15, 200) > 0.5), at, 0.15)

    return x


def ambience_room2():
    d = 10.0
    x = np.zeros(int(d * SR))

    for k in range(12):
        beep = speaker(sine(1000, 0.1) * fade(np.ones(int(0.1 * SR)), 0.004, 0.02), 300, 4000)
        cadd(x, beep, k * d / 12, 0.14)

    for at in (0.5, 5.5):
        inhale = bp(noise(1.5), 400, 2600) * np.sin(np.pi * tt(1.5) / 1.5) ** 1.5
        exhale = bp(noise(1.7), 250, 1800) * np.sin(np.pi * tt(1.7) / 1.7) ** 1.5 * 0.55
        cadd(x, inhale, at, 0.2)
        cadd(x, exhale, at + 2.1, 0.14)
        cadd(x, impact([1100, 2200], [0.01, 0.006], [1, 0.4], 0.04, click=0.5), at + 1.6, 0.2)

    x += hvac(d, 60, 1500, 0.8) * 0.45
    x += mains_buzz(d, 0.6)
    x += psine(60, d) * 0.12 + psine(120, d) * 0.08
    cadd(x, drip(), 6.6, 0.07)
    return x


def ambience_room3():
    d = 10.0
    x = np.zeros(int(d * SR))
    x += pnoise(d, 500, 4000, 0) * 0.12
    x += psine(210, d) * 0.05
    x += (psine(60, d) * 0.4 + psine(120, d) * 0.3 + psine(180, d) * 0.12) * (0.85 + 0.15 * lfo(d, 4))
    x += mains_buzz(d, 0.8)
    x += hvac(d, 60, 1200, 0.9) * 0.35

    for at in (1.7, 4.4, 6.2, 8.9):
        cadd(x, space(impact([2100, 3300], [0.05, 0.03], [1, 0.5], 0.15, click=0.5), "room", 0.3), at, 0.1)

    for at, g in ((1.5, 0.1), (5.8, 0.08)):
        cadd(x, drip(), at, g)

    return x


def ambience_room4():
    d = 12.0
    x = np.zeros(int(d * SR))
    x += psine(40, d) * 0.5 + psine(41, d, 1.0) * 0.4
    swell = 0.5 + 0.5 * lfo(d, 2)
    x += (psine(233, d) * 0.3 + psine(247, d) * 0.3 + psine(120, d) * 0.25) * swell
    x += hvac(d, 30, 900, 1.0) * (0.45 + 0.2 * lfo(d, 1, 1.0))
    x += mains_buzz(d, 0.7)

    for k in range(14):
        at = k * d / 14
        cadd(x, thump(0.18, 70, 38, 0.05), at, 0.22)
        cadd(x, thump(0.14, 65, 36, 0.04), at + 0.24, 0.15)

    return x


def robot_hum():
    d = 3.0
    x = np.zeros(int(d * SR))
    x += psine(120, d) * 0.5 + psine(240, d) * 0.25 + psine(360, d) * 0.1
    x *= 0.8 + 0.2 * psine(2, d)
    x += pnoise(d, 900, 2200, 0) * (0.5 + 0.5 * psine(8, d)) * 0.05

    for at in (0.4, 1.7):
        cadd(x, motor(0.12, 300, 380), at, 0.12)

    return x


def fuse_crackle():
    d = 8.0
    x = np.zeros(int(d * SR))

    for _ in range(14):
        at = rng.uniform(0, d)
        cadd(x, hp(noise(0.05), 2500) * decay(0.05, rng.uniform(0.003, 0.012)), at, rng.uniform(0.2, 0.9))
        cadd(x, hp(noise(0.15), 4000) * decay(0.15, 0.04), at, 0.08)

    for at in (1.6, 5.1):
        cadd(x, sweep_bp(noise(0.25), 3500, 800, q=4) * decay(0.25, 0.07), at, 0.5)

    for at in (0.8, 3.3, 6.0):
        cadd(x, buzz_burst(0.5) * 0.3, at)

    x += psine(120, d) * 0.04
    return x


# ---------------------------------------------------------------- make everything
EFFECTS = {
    "wire-correct": wire_correct, "wire-wrong": wire_wrong, "power-on": power_on,
    "doors-open": doors_open, "printer": printer, "error": error_beep,
    "success": success_chime, "robot-complete": robot_complete, "door-break": door_break,
    "victory": victory, "ending": ending, "door-locked": door_locked, "tick": tick,
    "popup-open": popup_open, "popup-close": popup_close,
    "inventory-open": inventory_open, "inventory-close": inventory_close,
    "part-drag": part_drag, "locked": locked,
    "mop-pickup": mop_pickup, "room-enter": room_enter, "paper": paper,
    "cabinet": cabinet, "glass": glass, "start-button": start_button, "hint": hint,
    "distant-scream": distant_scream, "distant-door": distant_door,
}

# Sounds that repeat get several versions so they never sound like a machine
for _i in range(1, 7):
    EFFECTS["step-%d" % _i] = (lambda i: lambda: step_variant(100 + i))(_i)

for _i in range(1, 4):
    EFFECTS["mop-%d" % _i] = (lambda i: lambda: mop_variant(200 + i))(_i)
    EFFECTS["part-drop-%d" % _i] = (lambda i: lambda: part_drop_variant(300 + i))(_i)

LOOPS = {
    "ambience-start": ambience_start, "ambience-room1": ambience_room1,
    "ambience-room1-power": ambience_room1_power, "ambience-room2": ambience_room2,
    "ambience-room3": ambience_room3, "ambience-room4": ambience_room4,
    "robot-hum": robot_hum, "fuse-crackle": fuse_crackle,
}

# How loud each effect is, so the code never has to turn one down. 0.16 is about as loud as
# the original equip sound; small touches sit lower and big moments a little higher.
LEVELS = {
    "default": 0.16, "tick": 0.1, "popup-open": 0.07, "popup-close": 0.06, "hint": 0.1,
    "inventory-open": 0.1, "inventory-close": 0.1, "part-drag": 0.1, "part-drop": 0.14,
    "step": 0.075, "mop": 0.12, "paper": 0.12, "error": 0.12, "locked": 0.12,
    "distant-scream": 0.1, "distant-door": 0.12, "wire-correct": 0.14, "glass": 0.12,
    "door-break": 0.22, "ending": 0.2, "start-button": 0.2, "power-on": 0.2, "doors-open": 0.2,
    "robot-complete": 0.2,
}


if __name__ == "__main__":
    only = set(sys.argv[1:])

    for name, make in EFFECTS.items():
        if not only or name in only:
            base = name.rsplit("-", 1)[0] if name.rsplit("-", 1)[-1].isdigit() else name
            save(name, make(), LEVELS.get(base, LEVELS["default"]))

    loop_sr(22050)

    for name, make in LOOPS.items():
        if not only or name in only:
            save(name, make(), 0.8, loop=True)
