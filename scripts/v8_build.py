"""Reel #8 (scenario 1, «این ریلز رو هیچ تدوینگری ادیت نکرده») — cut the desk take.

Inputs (public/video8/raw, not in git):
* cam1080.mp4 – IMG_1331.MOV (iPhone HLG, already colour-corrected by the
  presenter) converted to 1080×1920 SDR/BT.709 with the colorspace filter
  only; no grading.
* record009.wav – headset-mic voice (48 kHz mono, started 4.865 s before the camera)
* cam16k.wav / mic16k.wav – 16 kHz mono copies used for sync

Each line is the best complete take with eyes on the lens (large-v3
transcript + per-window re-transcription + face contact sheets). Pauses
longer than GAP_MAX inside a line are shortened to GAP_KEEP, picture and
sound together.

Outputs: public/video8/edit.mp4, voice.wav, edit.json (segments + words).
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve

ROOT = Path(__file__).resolve().parent.parent
V8 = ROOT / "public" / "video8"
RAW = V8 / "raw"
SYNC = 4.865  # mic clock = camera clock + SYNC (no drift over the 6.4 min take)
GAP_MAX, GAP_KEEP = 0.30, 0.14

# headset mic: a little boomy (100–300 Hz) and dull (1–3 kHz)
VOICE = (
    "highpass=f=85,"
    "afftdn=nr=10:nf=-62:tn=1,"
    "equalizer=f=180:t=q:w=1.0:g=-3,"
    "equalizer=f=420:t=q:w=1.4:g=-1.5,"
    "equalizer=f=2800:t=q:w=1.2:g=3.5,"
    "equalizer=f=5200:t=q:w=1.5:g=1.5,"
    "equalizer=f=10000:t=h:w=0.7:g=2,"
    "deesser=i=0.35:m=0.5:f=0.5,"
    "acompressor=threshold=-22dB:ratio=3:attack=8:release=160:makeup=4,"
    "loudnorm=I=-16:TP=-1.5:LRA=6"
)

# (name, mic-clock range of the chosen take) — onsets from the waveform
EDL = [
    ("hook", (77.85, 86.45)),     # این ویدیویی که می‌بینی رو هیچ تدوینگری ادیت نکرده … تمیز کن
    ("listen", (191.30, 196.40)),  # خودش کل فیلم رو گوش داد …
    ("tools", (200.52, 205.15)),   # زیرنویس، موشن، موزیک و حتی کاور … (eyes on the laptop → covered by a full-screen card)
    ("taste", (271.20, 280.95)),   # ولی یه چیزی بهت بگم …
    ("next", (309.85, 315.30)),    # از این به بعد توی آربایت …
    ("cta", (319.15, 324.35)),     # پرامپتی که بهش دادم رو می‌خوای؟ …
]

# corrected subtitle words (mic clock; large-v3 per-window pass + waveform)
WORDS = {
    "hook": [("این", 77.91), ("ویدیویی", 78.02), ("که", 78.28), ("می‌بینی", 78.44), ("رو", 78.74), ("هیچ", 78.88), ("تدوینگری", 78.96), ("ادیت", 79.52),
             ("نکرده.", 79.84, 80.30), ("من", 80.42), ("فقط", 80.76), ("فایل‌ها", 81.12), ("رو", 81.48), ("دادم", 81.54), ("به", 81.70), ("کلاد", 81.82),
             ("و", 82.28), ("گفتم:", 82.32, 82.60), ("بهترین", 82.62), ("برداشت‌ها", 83.02), ("رو", 83.50), ("انتخاب", 83.60), ("کن،", 83.92, 84.14),
             ("موشن", 84.16), ("بساز", 84.76), ("و", 85.28), ("صدا", 85.34), ("رو", 85.62), ("هم", 85.78), ("تمیز", 85.84), ("کن.", 86.14, 86.38)],
    "listen": [("خودش", 191.38), ("کل", 191.58), ("فیلم", 191.84), ("رو", 192.12), ("گوش", 192.26), ("داد.", 192.44, 192.66), ("جمله‌های", 192.68),
               ("ناقص", 193.06), ("رو", 193.38), ("کنار", 193.52), ("گذاشت", 193.82), ("و", 194.14), ("جاهایی", 194.20), ("که", 194.42), ("به", 194.58),
               ("دوربین", 194.62), ("نگاه", 194.90), ("نمی‌کردم", 195.14), ("رو", 195.72), ("هم", 195.88), ("برید.", 195.98, 196.30)],
    "tools": [("زیرنویس،", 200.60), ("موشن،", 201.16), ("موزیک", 201.60), ("و", 202.00), ("حتی", 202.08), ("کاور.", 202.36, 202.74), ("همه‌ی", 202.82),
              ("ریلزهای", 203.26), ("این", 203.64), ("پیج", 203.84), ("همین‌طوری", 204.04), ("ساخته", 204.46), ("شدن.", 204.78, 205.05)],
    "taste": [("ولی", 271.30), ("یه", 271.46), ("چیزی", 271.56), ("بهت", 271.76), ("بگم:", 271.96, 272.38), ("AI", 272.40), ("هیچ‌وقت", 272.76),
              ("نمی‌تونه", 273.12), ("جای", 273.50), ("سلیقه‌ی", 273.64), ("تو", 274.16), ("رو", 274.26), ("بگیره.", 274.40, 274.78), ("من", 274.82),
              ("چند", 275.16), ("بار", 275.62), ("تا", 275.96), ("الان", 276.10), ("بهش", 276.26), ("گفتم", 276.50), ("این", 277.00), ("خوب", 277.24),
              ("نیست،", 277.48, 277.72), ("این", 277.90), ("بده،", 278.10, 278.42), ("و", 278.44), ("تهش", 278.60), ("شده", 279.04), ("این", 279.42),
              ("نتیجه‌ای", 279.72), ("که", 280.18), ("شما", 280.26), ("می‌بینید.", 280.40, 280.86)],
    "next": [("از", 309.91), ("این", 309.98), ("به", 310.14), ("بعد", 310.20), ("توی", 310.32), ("آربایت", 310.48), ("همین", 310.86), ("نکات", 311.04),
             ("ریز", 311.34), ("رو", 311.64), ("آموزش", 311.82), ("می‌دیم؛", 312.14, 312.56), ("بدون", 312.58), ("شلوغی", 313.18), ("و", 313.68),
             ("نتیجه‌ی", 313.78), ("واقعی", 314.24), ("که", 314.66), ("می‌بینید.", 314.86, 315.20)],
    "cta": [("پرامپتی", 319.22), ("که", 319.58), ("بهش", 319.78), ("دادم", 319.96), ("رو", 320.22), ("می‌خوای؟", 320.38, 320.74), ("کلمه‌ی", 320.76),
            ("«پرامپت»", 321.20), ("رو", 321.72), ("برام", 321.88), ("کامنت", 322.06), ("کن", 322.48), ("تا", 322.70), ("پرامپت", 322.94), ("رو", 323.30),
            ("برات", 323.38), ("ارسال", 323.54), ("کنیم.", 323.88, 324.24)],
}


def run(cmd):
    subprocess.run(cmd, check=True)


def local_sync(cam, mic, a, b, sr=16000):
    """camera offset for the mic range [a, b] (± 60 ms around SYNC)"""
    va = mic[int(a * sr):int(b * sr)]
    ca = a - SYNC
    pad = int(0.06 * sr)
    ref = cam[int(ca * sr) - pad:int(ca * sr) + len(va) + pad]
    c = fftconvolve(ref, va[::-1], mode="valid")
    return SYNC - (np.argmax(c) - pad) / sr


def keep_ranges(mic, a, b, sr=16000):
    """split [a, b] at pauses longer than GAP_MAX (frame RMS < -45 dBFS)"""
    hop = int(0.01 * sr)
    x = mic[int(a * sr):int(b * sr)]
    n = len(x) // hop
    db = 20 * np.log10(np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    quiet = db < -45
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
    cam, _ = sf.read(RAW / "cam16.wav")
    mic, _ = sf.read(RAW / "mic16.wav")
    vparts, aparts, labels, segments, words = [], [], [], [], []
    inputs = []
    t, k = 0.0, 0
    for name, (a, b) in EDL:
        off = local_sync(cam, mic, a, b)
        seg_start = t
        mapped = []
        for p, q in keep_ranges(mic, a, b):
            d = q - p
            # one seeked input per piece: a split [0:v] would buffer the whole decoded take
            inputs += ["-ss", f"{p - off - 1:.3f}", "-t", f"{d + 2:.3f}", "-i", str(RAW / "cam1080.mp4")]
            vparts.append(f"[{k}:v]trim=1.000:{1 + d:.3f},setpts=PTS-STARTPTS,fps=30[v{k}]")
            aparts.append(f"[VOICE_IN:a]atrim={p:.3f}:{q:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={d - 0.015:.3f}:d=0.015[a{k}]")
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
        segments.append({"name": name, "start": round(seg_start, 3), "end": round(t, 3), "sync": round(float(off), 4), "cuts": [round(o, 3) for _, _, o in mapped[1:]]})
    aparts = [x.replace("VOICE_IN", str(k)) for x in aparts]
    graph = ";".join(vparts + aparts) + f";{''.join(labels)}concat=n={k}:v=1:a=1[v][a];[a]aformat=channel_layouts=mono,{VOICE}[voice]"
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-i", str(RAW / "record009.wav"), "-filter_complex", graph,
         "-map", "[v]", "-c:v", "libx264", "-preset", "medium", "-threads", "3", "-crf", "14",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-an", str(V8 / "edit.mp4"),
         "-map", "[voice]", "-ar", "48000", "-ac", "1", str(V8 / "voice.wav")])
    (V8 / "edit.json").write_text(json.dumps({"duration": round(t, 3), "segments": segments, "words": words}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"edit: {t:.2f}s")
    for s in segments:
        print(s)


if __name__ == "__main__":
    main()
