"""Render the current coin-toss sound to a WAV for editing."""
from __future__ import annotations

import math
import random
import struct
import wave
from pathlib import Path

SR = 44100
TOSS = 1.75
SETTLE = 1.45
DURATION = TOSS + SETTLE + 0.45
rnd = random.Random(7)


def jitter(value: float, amount: float) -> float:
    return value * (1 - amount + rnd.random() * amount * 2)


def noise(n: int, brown: bool = False) -> list[float]:
    out = [0.0] * n
    last = 0.0
    for i in range(n):
        w = rnd.uniform(-1.0, 1.0)
        if brown:
            last = (last + 0.018 * w) / 1.018
            out[i] = max(-1.0, min(1.0, last * 3.8))
        else:
            out[i] = w
    return out


def biquad_bandpass(freq: float, q: float) -> tuple[float, float, float, float, float]:
    w0 = 2 * math.pi * freq / SR
    alpha = math.sin(w0) / (2 * q)
    b0 = alpha
    b1 = 0.0
    b2 = -alpha
    a0 = 1 + alpha
    a1 = -2 * math.cos(w0)
    a2 = 1 - alpha
    return b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0


def filter_buf(src: list[float], coeff: tuple[float, float, float, float, float]) -> list[float]:
    b0, b1, b2, a1, a2 = coeff
    out = [0.0] * len(src)
    x1 = x2 = y1 = y2 = 0.0
    for i, x0 in enumerate(src):
        y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        out[i] = y0
        x2, x1 = x1, x0
        y2, y1 = y1, y0
    return out


def env_exp(n: int, peak: float, attack: float, decay: float) -> list[float]:
    a = max(1, int(attack * SR))
    d = max(1, int(decay * SR))
    out = [0.0] * n
    for i in range(n):
        if i < a:
            g = 0.0001 + (peak - 0.0001) * (i / a)
        else:
            t = (i - a) / d
            g = peak * math.exp(-4.5 * t)
        out[i] = g
    return out


def mix_at(dest: list[float], src: list[float], at: float, gain: float = 1.0) -> None:
    start = int(at * SR)
    for i, s in enumerate(src):
        j = start + i
        if 0 <= j < len(dest):
            dest[j] += s * gain


def burst(dest: list[float], hiss: list[float], at: float, freqs: list[float], q: float, level: float, decay: float) -> None:
    n = int((decay + 0.03) * SR)
    start = int((at % (len(hiss) / SR)) * SR)
    chunk = [hiss[(start + i) % len(hiss)] for i in range(n)]
    shaped = [0.0] * n
    for freq in freqs:
        band = filter_buf(chunk, biquad_bandpass(jitter(freq, 0.04), q))
        for i in range(n):
            shaped[i] += band[i]
    e = env_exp(n, level, 0.0012, decay)
    mix_at(dest, [s * g for s, g in zip(shaped, e)], at)


def clink(dest: list[float], hiss: list[float], at: float, level: float, decay: float) -> None:
    burst(dest, hiss, at, [2200, 3700, 5600, 8400], 6.5, 0.2 * level, min(0.06, decay))
    n = int((decay + 0.08) * SR)
    modes = [(1680, 0.2), (2540, 1.0), (3070, 0.58), (4010, 0.3), (5260, 0.16)]
    for freq, amp in modes:
        f = jitter(freq, 0.02)
        peak = 0.2 * level * amp
        for i in range(n):
            t = i / SR
            if t < 0.001:
                g = 0.0001 + (peak - 0.0001) * (t / 0.001)
            else:
                g = peak * math.exp(-t / (decay * (0.55 + amp * 0.5) / 4.5))
            dest[int(at * SR) + i] += math.sin(2 * math.pi * f * t) * g


def render() -> list[float]:
    n = int(DURATION * SR)
    dest = [0.0] * n
    hiss = noise(SR * 2, False)
    body = noise(SR * 2, True)

    burst(dest, hiss, 0.0, [2400, 3900, 6200, 9100], 7, 0.18, 0.07)
    burst(dest, body, 0.0, [180, 420], 2.2, 0.08, 0.05)

    air_n = int((TOSS + 0.06) * SR)
    air = [0.0] * air_n
    for i in range(air_n):
        t = i / SR
        u = min(1.0, t / TOSS)
        if t < TOSS * 0.5:
            freq = 2400 + (1400 - 2400) * (t / (TOSS * 0.5))
            amp = 0.045 if t > 0.05 else 0.045 * (t / 0.05)
            if t > 0.05:
                amp = 0.045 + (0.016 - 0.045) * ((t - 0.05) / (TOSS * 0.5 - 0.05))
        else:
            freq = 1400 + (2200 - 1400) * ((t - TOSS * 0.5) / (TOSS * 0.5))
            amp = 0.016 + (0.04 - 0.016) * ((t - TOSS * 0.5) / (TOSS * 0.5 - 0.1 if TOSS * 0.5 > 0.1 else TOSS * 0.5))
            if t > TOSS - 0.1:
                amp = 0.04 * max(0.0, 1 - (t - (TOSS - 0.1)) / 0.14)
        lfo = 1 + 0.35 * math.sin(2 * math.pi * (14 + (7 - 14) * u) * t)
        air[i] = hiss[i % len(hiss)] * amp * lfo
        # cheap moving bandpass: mix highpassed noise
        air[i] *= min(1.0, freq / 1800)
    mix_at(dest, filter_buf(air, biquad_bandpass(1800, 1.1)), 0.0)

    land = TOSS
    hops = [
        (0.0, 1.0, 0.24),
        (0.1, 0.52, 0.15),
        (0.18, 0.26, 0.1),
        (0.25, 0.12, 0.07),
    ]
    for at, level, decay in hops:
        clink(dest, hiss, land + at, level, decay)
    clink(dest, hiss, land + SETTLE, 0.14, 0.08)
    return dest


def write_wav(path: Path, samples: list[float]) -> None:
    peak = max(1e-9, max(abs(s) for s in samples))
    norm = 0.89 / peak
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "w") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        frames = b"".join(struct.pack("<h", max(-32767, min(32767, int(s * norm * 32767)))) for s in samples)
        wav.writeframes(frames)


if __name__ == "__main__":
    samples = render()
    project = Path(r"C:\Users\Jacques\Desktop\Stone Henge Records\public\audio\coin-toss.wav")
    desktop = Path(r"C:\Users\Jacques\Desktop\coin-toss.wav")
    write_wav(project, samples)
    write_wav(desktop, samples)
    print(project)
    print(desktop)
