#!/usr/bin/env python3
"""AIUB commercial - sound mix + final mux.

Score: ElevenLabs Music (instrumental, generated for this spot, take A).
SFX:  ElevenLabs Sound Effects, one take each. Every cue is placed so its
measured transient (onset) lands on the picture frame it belongs to.
The mix is peak-limited gently, then a single static gain brings it to -14 LUFS
(EBU R128), with true peak verified at or below -1 dBTP.

    python3 mix_audio.py            # writes audio/aiub_mix.wav
    python3 mix_audio.py --mux      # + muxes the masters into final/
"""
import argparse
import json
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUD = os.path.join(ROOT, "audio")
SFX = os.path.join(AUD, "sfx")
BUILD = os.environ.get("AIUB_BUILD", "/home/user/aiub_build")
FPS = 24.0
DUR = 40.0

# name, picture frame of the hit (timeline), transient offset inside the file (s), gain dB
CUES = [
    ("city_night", 0, 0.00, +13),      # S01 ambience under the opening (faded out below)
    ("whoosh", 96, 0.39, -5),          # milk flash S01 -> S02
    ("droplet", 169, 0.13, +11),       # drop hits the dish (S02 frame 74)
    ("reveal_impact", 192, 0.30, -2),  # ink bloom into product reveal
    ("whoosh", 312, 0.39, -7),         # whip into packing
    ("box_close", 364, 1.01, -3),      # lid lands on the parcel
    ("whoosh", 372, 0.39, -11),        # into the route map
    ("phone_tap", 641, 0.13, +3),      # tap: category (from capture meta)
    ("phone_tap", 677, 0.13, +3),      # tap: product
    ("whoosh", 720, 0.39, -10),        # flash into doorstep
    ("unbox", 797, 0.36, +9),          # lid lifted
    ("reveal_impact", 840, 0.30, -9),  # ink bloom into finale
    ("logo_shimmer", 878, 0.10, -3),   # wordmark reveal / light sweep
]


def build_filter():
    inputs = ["-i", os.path.join(AUD, "music_score_takeA.mp3")]
    parts = ["[0:a]aresample=48000,volume=-3dB,atrim=0:%.3f,afade=t=out:st=%.3f:d=1.2[m]" % (DUR, DUR - 1.2)]
    labels = ["[m]"]
    for k, (name, frame, onset, gain) in enumerate(CUES, start=1):
        inputs += ["-i", os.path.join(SFX, name + ".mp3")]
        start = max(0.0, frame / FPS - onset)
        f = f"[{k}:a]aresample=48000,volume={gain}dB"
        if name == "city_night":
            f += ",afade=t=in:st=0:d=0.6,afade=t=out:st=3.7:d=1.0"
        f += f",adelay={int(start * 1000)}|{int(start * 1000)}[s{k}]"
        parts.append(f)
        labels.append(f"[s{k}]")
    parts.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=first,atrim=0:{DUR},"
                 "alimiter=limit=0.56:attack=4:release=60:level=false[mix]")
    return inputs, ";".join(parts)


def run(cmd, **kw):
    print(" ".join(cmd[:6]), "...")
    return subprocess.run(cmd, check=True, **kw)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mux", action="store_true")
    a = ap.parse_args()
    inputs, fc = build_filter()
    premix = os.path.join(BUILD, "audio", "premix.wav")
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[mix]", "-ar", "48000", premix])
    # static gain to -14 LUFS (measured), true peak checked afterwards
    def measure(path):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
        summ = r[r.rfind("Summary:"):]
        i_ = float(summ.split("I:")[1].split("LUFS")[0])
        tp = float(summ.split("Peak:")[1].split("dBFS")[0])
        return i_, tp
    i0, tp0 = measure(premix)
    gain = -14.0 - i0
    out = os.path.join(AUD, "aiub_mix.wav")
    run(["ffmpeg", "-v", "error", "-y", "-i", premix, "-af", f"volume={gain:.2f}dB", "-ar", "48000", "-c:a", "pcm_s24le", out])
    i1, tp1 = measure(out)
    js = dict(premix_I=i0, premix_TP=tp0, gain_dB=round(gain, 2), final_I=i1, final_TP=tp1)
    assert tp1 <= -1.0, f"true peak {tp1} dBTP above -1: lower the limiter"
    print("mix:", out, js)

    if a.mux:
        final = os.path.join(ROOT, "final")
        os.makedirs(final, exist_ok=True)
        for src, dst in (("aiub_16x9_video.mp4", "AIUB_Commercial_40s_4K_16x9.mp4"),
                         ("aiub_9x16_video.mp4", "AIUB_Commercial_40s_1080x1920_9x16.mp4")):
            run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(BUILD, "master", src), "-i", out,
                 "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
                 "-shortest", "-movflags", "+faststart", os.path.join(final, dst)])
            print("wrote", dst)


if __name__ == "__main__":
    main()
