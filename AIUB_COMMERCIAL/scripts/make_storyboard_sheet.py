#!/usr/bin/env python3
"""Rendered storyboard: one key frame per shot from the finished 16:9 master,
captioned with timecode, technique and on-screen text. Also writes the 9:16
strip. Output: storyboard/AIUB_storyboard_16x9.jpg, storyboard/AIUB_storyboard_9x16.jpg

    python3 make_storyboard_sheet.py
"""
import os
import subprocess
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aiub_2d as A  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FINAL = os.path.join(ROOT, "final")
OUT = os.path.join(ROOT, "storyboard")
M16 = os.path.join(FINAL, "AIUB_Commercial_40s_4K_16x9.mp4")
M916 = os.path.join(FINAL, "AIUB_Commercial_40s_1080x1920_9x16.mp4")

# (frame, shot, technique, on-screen text)
PANELS = [
    (60, "S01 · Origin", "AI plate · night grade", "IT STARTS IN SOUTH KOREA."),
    (150, "S02 · Beauty lab", "Blender · Cycles macro", "—"),
    (270, "S03 · Product reveal", "Blender · real product photos", "AUTHENTIC KOREAN BEAUTY."),
    (345, "S04a · Packed in Korea", "Blender · top-down", "—"),
    (420, "S04b · The journey", "Native 4K motion graphics", "FROM SEOUL TO YOUR DOORSTEP."),
    (460, "S05a · Ritual insert", "Blender · bathroom counter", "—"),
    (540, "S05b · Beauty experience", "AI plate · day grade", "—"),
    (690, "S06 · Digital", "Blender + live aiub.uz capture", "YOUR FAVORITE KOREAN BEAUTY, JUST A FEW CLICKS AWAY."),
    (760, "S07a · Delivered", "AI plate", "—"),
    (825, "S07b · Unboxing", "Blender · window light", "—"),
    (856, "S08 · Composition", "Blender · hero products", "—"),
    (950, "S08 · End card", "AIUB wordmark · 2D", "KOREAN BEAUTY. DELIVERED TO YOU. · https://aiub.uz"),
]


def grab(video, frame, path):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{frame / 24:.4f}", "-i", video, "-frames:v", "1", path], check=True)
    return Image.open(path).convert("RGB")


def tc(frame):
    return f"0:{frame // 24:02d}.{int(frame % 24 / 24 * 100):02d}"


def main():
    tmp = "/tmp/aiub_sb"
    os.makedirs(tmp, exist_ok=True)
    cols, pw, ph = 3, 1200, 675
    pad, cap = 60, 170
    W = cols * pw + (cols + 1) * pad
    rows = (len(PANELS) + cols - 1) // cols
    H = 300 + rows * (ph + cap + pad) + pad
    sheet = Image.new("RGB", (W, H), A.MILK)
    d = ImageDraw.Draw(sheet)
    A.draw_tracked(d, (pad, 150), "AIUB", A.display(110), A.ROSE_INK, .08, "ls")
    A.draw_tracked(d, (pad + 420, 150), "BEAUTY HAS A HOME. IT STARTS IN KOREA.", A.display(54), A.PLUM, .06, "ls")
    A.draw_tracked(d, (pad + 420, 215), "40 s · 16:9 · 24 fps · storyboard rendered from the final master", A.ui(34, 460), A.PLUM2, .04, "ls")
    for i, (f, shot, tech, txt) in enumerate(PANELS):
        r, c = divmod(i, cols)
        x = pad + c * (pw + pad)
        y = 300 + r * (ph + cap + pad)
        im = grab(M16, f, os.path.join(tmp, f"p{i}.png")).resize((pw, ph), Image.LANCZOS)
        sheet.paste(im, (x, y))
        A.draw_tracked(d, (x, y + ph + 52), shot.upper(), A.ui(34, 640), A.PLUM, .1, "ls")
        A.draw_tracked(d, (x + pw, y + ph + 52), tc(f), A.ui(30, 520), A.ROSE_INK, .06, "rs")
        A.draw_tracked(d, (x, y + ph + 98), tech, A.ui(28, 460), A.PLUM2, .03, "ls")
        t = txt if len(txt) < 58 else txt[:56] + "…"
        A.draw_tracked(d, (x, y + ph + 142), t, A.display(28), A.PLUM, .04, "ls")
    sheet.save(os.path.join(OUT, "AIUB_storyboard_16x9.jpg"), quality=90)

    # 9:16 strip
    vw, vh = 540, 960
    strip = Image.new("RGB", (len(PANELS) * (vw + 30) + 30, vh + 140), A.MILK)
    sd = ImageDraw.Draw(strip)
    for i, (f, shot, _, _) in enumerate(PANELS):
        im = grab(M916, f, os.path.join(tmp, f"v{i}.png")).resize((vw, vh), Image.LANCZOS)
        x = 30 + i * (vw + 30)
        strip.paste(im, (x, 30))
        A.draw_tracked(sd, (x, vh + 90), shot.upper(), A.ui(26, 620), A.PLUM, .08, "ls")
    strip.save(os.path.join(OUT, "AIUB_storyboard_9x16.jpg"), quality=88)
    print("ok")


if __name__ == "__main__":
    main()
