"""Reel #9 (scenario 4, «آمار پیجم رو دادم به کلاد») — cut two shoots into one.

Inputs (public/video9/raw, not in git):
* p1.MOV / p2.MOV – iPhone HLG takes (part 1: 60 fps, part 2: 30 fps),
  colour-corrected by the presenter; only the HLG/BT.2020 → SDR/BT.709
  colorspace conversion is applied, no grading.
* p1_voice.m4a / p2_voice.m4a – separate voice recordings
* p*_cam16.wav / p*_mic16.wav – 16 kHz mono copies used for sync

Each line is the best complete take with eyes on the lens (large-v3
transcript, per-window re-transcription and face contact sheets). Pauses
longer than GAP_MAX inside a line are shortened to GAP_KEEP, picture and
sound together. Every piece is decoded from its own seeked input so the
4K/60 HEVC source never has to be converted whole.

Outputs: public/video9/edit.mp4, voice.wav, edit.json (segments + words).
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve

ROOT = Path(__file__).resolve().parent.parent
V9 = ROOT / "public" / "video9"
RAW = V9 / "raw"
CONVERT = "colorspace=iall=bt2020:itrc=bt709:all=bt709:format=yuv420p,scale=1080:1920:flags=lanczos"
# mic clock = camera clock + SYNC (refined per line below)
SYNC = {"p1": 0.112, "p2": -5.230}
GAP_MAX, GAP_KEEP = 0.24, 0.10

# phone voice memo: roomy low end, a little dull
VOICE = (
    "highpass=f=80,"
    "afftdn=nr=10:nf=-60:tn=1,"
    "equalizer=f=200:t=q:w=1.0:g=-2.5,"
    "equalizer=f=450:t=q:w=1.4:g=-1.0,"
    "equalizer=f=3000:t=q:w=1.2:g=3,"
    "equalizer=f=10000:t=h:w=0.7:g=2,"
    "deesser=i=0.3:m=0.5:f=0.5,"
    "acompressor=threshold=-22dB:ratio=3:attack=8:release=160:makeup=4,"
    "loudnorm=I=-16:TP=-1.5:LRA=6"
)

# (name, part, mic-clock range of the chosen take)
#   hook     p1 – complete, eyes on the lens
#   connect  p1 – the restart after the aborted «…به کِ…» (146.5–148.3 dropped)
#   ten      p1 – the take he approved («این برداش اوکیه», 238.7)
#   repost   p1 – «دومین چیزی که بررسی کردیم…»; the 261 s take looks away
#   contrast p2 – re-recorded in part 2 («ایوه درست گفتم» after it)
#   built/cta p2 – the last complete take («خوبه… همین اوکیه»), tail held on the lens
EDL = [
    ("hook", "p1", (45.38, 51.00)),
    ("connect", "p1", (149.20, 154.47)),
    ("ten", "p1", (230.17, 237.05)),
    ("repost", "p1", (280.38, 285.72)),
    ("contrast", "p2", (21.82, 30.25)),
    ("built", "p2", (96.12, 98.33)),
    ("cta", "p2", (98.50, 103.95)),
]

# corrected subtitles, (word, start[, end]) on the mic clock
WORDS = {
    "hook": [("بهترین", 45.45), ("ویدیوی", 45.84), ("پیجم", 46.10), ("پنج", 46.40), ("هزار", 46.52), ("تا", 46.66), ("ویو", 47.06), ("خورد،", 47.20, 47.50),
             ("ولی", 47.58), ("بدترینش", 47.74), ("هزار", 48.20), ("و", 48.52), ("پونصد", 48.58), ("تا", 48.92), ("خورد.", 49.10, 49.40),
             ("از", 49.44), ("کلاد", 49.72), ("پرسیدم", 49.96), ("چرا.", 50.32, 50.85)],
    "connect": [("آمار", 149.28), ("اینستاگرامم", 149.53), ("رو", 150.07), ("به", 150.23), ("کلاد", 150.29), ("وصل", 150.59), ("کردم،", 150.75, 151.00),
                ("گفتم", 151.03), ("دوازده", 151.27), ("تا", 151.77), ("ریلز", 151.95), ("آخرم", 152.19), ("رو", 152.57), ("بررسی", 152.71), ("کن،", 152.99, 153.15),
                ("ببینم", 153.15), ("کجا", 153.37), ("اشتباه", 153.67), ("کردم.", 153.99, 154.38)],
    "ten": [("اولین", 230.25), ("چیزی", 230.70), ("که", 230.96), ("بررسی", 231.14), ("کرد", 231.48), ("این", 231.78), ("بود", 231.88), ("که", 231.98),
            ("مردم", 232.14), ("فقط", 232.42), ("ده", 232.66), ("ثانیه", 232.90), ("از", 233.24), ("ریلزم", 233.38), ("رو", 233.74), ("می‌بینن.", 233.94, 234.22),
            ("پس", 234.30), ("هرچی", 234.76), ("که", 235.08), ("مهمه", 235.24), ("باید", 235.52), ("تا", 235.68), ("ثانیه‌ی", 235.82), ("ده", 236.08),
            ("گفته", 236.34), ("بشه.", 236.70, 236.98)],
    "repost": [("دومین", 280.45), ("چیزی", 280.80), ("که", 281.02), ("بررسی", 281.12), ("کردیم", 281.44), ("این", 281.80), ("بود", 281.86), ("که", 281.94),
               ("یه", 282.04), ("ویدیو", 282.20), ("رو", 282.44), ("سه", 282.62), ("بار", 282.88), ("پست", 283.00), ("کردم.", 283.20, 283.55),
               ("از", 283.60), ("پنج", 283.78), ("هزار", 284.10), ("به", 284.44), ("هزار", 284.58), ("و", 284.88), ("هفتصد", 284.92), ("رسید.", 285.30, 285.65)],
    "contrast": [("ولی", 21.88), ("سومی", 22.04), ("از", 22.50), ("همه", 22.66), ("مهم‌تره.", 22.92, 23.42),
                 ("ویدیویی", 23.48), ("که", 23.86), ("دوتا", 24.04), ("چیز", 24.26), ("رو", 24.50), ("کنار", 24.66), ("هم", 24.98), ("گذاشت،", 25.16, 25.52),
                 ("کمترین", 25.56), ("ریزش", 26.12), ("رو", 26.48), ("داشت.", 26.70, 26.96),
                 ("بقیه‌ی", 27.10), ("ویدیوها", 27.60), ("نصف", 28.12), ("مخاطبشون", 28.50), ("رو", 29.10), ("همون", 29.24), ("اول", 29.40), ("دست", 29.62), ("دادن.", 29.90, 30.18)],
    "built": [("همین", 96.17), ("ویدیو", 96.38), ("رو", 96.68), ("هم", 96.86), ("با", 96.96), ("همین", 97.10), ("سه‌تا", 97.28), ("نکته", 97.56), ("ساختم.", 97.84, 98.24)],
    "cta": [("می‌خوای", 98.55), ("پیج", 98.76), ("خودت", 99.00), ("رو", 99.24), ("تحلیل", 99.42), ("کنی؟", 99.76, 100.00),
            ("کلمه‌ی", 100.00), ("«تحلیل»", 100.36), ("رو", 100.80), ("برام", 100.92), ("کامنت", 101.12), ("کن", 101.42),
            ("تا", 101.62), ("پرامپتش", 101.74), ("رو", 102.08), ("برات", 102.26), ("بفرستم.", 102.40, 102.92)],
}


def run(cmd):
    subprocess.run(cmd, check=True)


def local_sync(cam, mic, part, a, b, sr=16000):
    """camera offset for the mic range [a, b] (± 60 ms around SYNC)"""
    va = mic[int(a * sr):int(b * sr)]
    ca = a - SYNC[part]
    pad = int(0.06 * sr)
    ref = cam[int(ca * sr) - pad:int(ca * sr) + len(va) + pad]
    c = fftconvolve(ref, va[::-1], mode="valid")
    return SYNC[part] - (np.argmax(c) - pad) / sr


def keep_ranges(mic, a, b, sr=16000, floor=-45):
    """split [a, b] at pauses longer than GAP_MAX (frame RMS < floor dBFS)"""
    hop = int(0.01 * sr)
    x = mic[int(a * sr):int(b * sr)]
    n = len(x) // hop
    db = 20 * np.log10(np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    quiet = db < floor
    out, s, i = [], 0.0, 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            g0, g1 = i * 0.01, j * 0.01
            if g1 - g0 > GAP_MAX and g0 > 0.05 and j < n:
                half = GAP_KEEP / 2
                out.append((a + s, a + g0 + half))
                s = g1 - half
            i = j
        else:
            i += 1
    out.append((a + s, b))
    return [(round(p, 3), round(q, 3)) for p, q in out if q - p > 0.05]


def main():
    audio = {p: (sf.read(RAW / f"{p}_cam16.wav")[0], sf.read(RAW / f"{p}_mic16.wav")[0]) for p in ("p1", "p2")}
    vparts, apieces, labels, segments, words, inputs = [], [], [], [], [], []
    t, k = 0.0, 0
    for name, part, (a, b) in EDL:
        cam, mic = audio[part]
        off = local_sync(cam, mic, part, a, b)
        seg_start = t
        mapped = []
        for p, q in keep_ranges(mic, a, b):
            d = q - p
            src = RAW / f"{part}.MOV"
            inputs += ["-ss", f"{p - off - 1:.3f}", "-t", f"{d + 2:.3f}", "-i", str(src)]
            vparts.append(f"[{k}:v]{CONVERT},fps=30,trim=1.000:{1 + d:.3f},setpts=PTS-STARTPTS[v{k}]")
            apieces.append((part, p, q, d))
            labels.append(f"[v{k}][a{k}]")
            mapped.append((p, q, t))
            t += d
            k += 1
        for i, w in enumerate(WORDS[name]):
            s = w[1]
            e = w[2] if len(w) > 2 else WORDS[name][i + 1][1]
            for p, q, o in mapped:
                if s < p:
                    s = p
                if p <= s <= q:
                    words.append({"word": w[0], "start": round(o + s - p, 3), "end": round(o + min(e, q) - p, 3), "seg": name})
                    break
        segments.append({"name": name, "part": part, "start": round(seg_start, 3), "end": round(t, 3), "sync": round(float(off), 4), "cuts": [round(o, 3) for _, _, o in mapped[1:]]})
    vin = {"p1": k, "p2": k + 1}
    inputs += ["-i", str(RAW / "p1_voice.m4a"), "-i", str(RAW / "p2_voice.m4a")]
    aparts = [
        f"[{vin[part]}:a]atrim={p:.3f}:{q:.3f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,afade=t=in:d=0.012,afade=t=out:st={d - 0.015:.3f}:d=0.015[a{i}]"
        for i, (part, p, q, d) in enumerate(apieces)
    ]
    graph = ";".join(vparts + aparts) + f";{''.join(labels)}concat=n={k}:v=1:a=1[v][a];[a]{VOICE}[voice]"
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", graph,
         "-map", "[v]", "-c:v", "libx264", "-preset", "medium", "-threads", "3", "-crf", "14",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-an", str(V9 / "edit.mp4"),
         "-map", "[voice]", "-ar", "48000", "-ac", "1", str(V9 / "voice.wav")])
    (V9 / "edit.json").write_text(json.dumps({"duration": round(t, 3), "segments": segments, "words": words}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"edit: {t:.2f}s")
    for s in segments:
        print(s)


if __name__ == "__main__":
    main()
