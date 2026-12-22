"""Extra sound effects for reel #9 → public/video9/sfx/*.wav (48 kHz mono).

* rewind – tape rewind: falling chirp over band-limited noise, 0.7 s
* print  – receipt printer line: a short burst of motor buzz, 0.16 s
* drop   – soft "plip" for a falling dot, 0.12 s
* thud   – low body hit for the chapter numerals, 0.5 s
"""
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
OUT = Path(__file__).resolve().parent.parent / "public" / "video9" / "sfx"
rng = np.random.default_rng(9)


def env(n, a=0.005, r=0.05):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / r)
    return e


def band(x, lo, hi):
    return sosfilt(butter(4, [lo, hi], btype="band", fs=SR, output="sos"), x)


def save(name, x, peak=0.8):
    x = x / (np.abs(x).max() + 1e-9) * peak
    sf.write(OUT / f"{name}.wav", x.astype(np.float32), SR)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    # rewind: chirp 2.4 kHz → 300 Hz with warble, plus hiss
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    f = 2400 * np.exp(-t * 3.0) + 300
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.04 * np.sin(2 * np.pi * 38 * t))) / SR
    x = 0.6 * np.sin(ph) + 0.5 * band(rng.standard_normal(n), 1500, 7000)
    x *= np.minimum(1, t / 0.03) * np.minimum(1, (0.7 - t) / 0.12)
    save("rewind", x, 0.7)
    # print: 160 ms of stepper-motor buzz (120 Hz pulses through a resonant band)
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    pulses = (np.sin(2 * np.pi * 120 * t) > 0.7).astype(float)
    x = band(pulses + 0.3 * rng.standard_normal(n), 900, 4200)
    x *= np.minimum(1, t / 0.01) * np.minimum(1, (0.16 - t) / 0.03)
    save("print", x, 0.6)
    # drop: tiny pitched plip
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (900 - 2500 * t) * t) * env(n, 0.002, 0.03)
    save("drop", x, 0.6)
    # thud: 55 Hz body + click
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (70 * np.exp(-t * 4) + 40) * t) * env(n, 0.003, 0.16)
    x += 0.4 * band(rng.standard_normal(n), 2000, 8000) * env(n, 0.001, 0.008)
    save("thud", x, 0.9)
    print("sfx →", OUT)


if __name__ == "__main__":
    main()
