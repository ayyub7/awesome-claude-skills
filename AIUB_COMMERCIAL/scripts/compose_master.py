#!/usr/bin/env python3
"""AIUB 40s commercial - final conform.

Reads the Blender scene renders, the AI live-action plates and the 2D route
map, then in ONE pass per frame:
  * scales each source to the master raster (Lanczos + light unsharp),
  * applies a per-shot grade, vignette and fine grain,
  * builds the transitions (milk flash, aiub ink-bloom matte, whip, dissolve),
  * sets all typography natively at output resolution (Prata / Onest),
  * animates the AIUB wordmark end card,
and pipes two masters to ffmpeg: 16:9 3840x2160 and 9:16 1080x1920 (24 fps).
Audio is muxed afterwards by mix_audio.py.

    python3 compose_master.py                       # full 4K + vertical
    python3 compose_master.py --scale 0.25 --frames 180:260 --stills  # previews
"""
import argparse
import math
import os
import subprocess
import sys
from functools import lru_cache
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aiub_2d as A  # noqa: E402

BUILD = os.environ.get("AIUB_BUILD", "/home/user/aiub_build")
RENDERS = os.path.join(BUILD, "renders")
PLATES = os.path.join(BUILD, "plates")
TOTAL = 960

# ------------------------------------------------------------------ edit decision list
# t0/t1: timeline frames [t0, t1). src0: first source frame (0-based).
# zoom: (start, end) scale for a slow push. vcx: (start, end) centre of the 9:16 crop.
SHOTS = [
    dict(id="S01_Seoul", kind="plate", dir="seoul", t0=0, t1=96, src0=10, zoom=(1.0, 1.06), vcx=(.60, .58), grade="night"),
    dict(id="S02_Lab", kind="render", dir="02_Skincare_Laboratory", t0=96, t1=192, vcx=(.57, .57), grade="render"),
    dict(id="S03_Reveal", kind="render", dir="03_Product_Reveal", t0=192, t1=312, vcx=(.40, .60), grade="render"),
    dict(id="S04_Packing", kind="render", dir="04_Global_Delivery", t0=312, t1=372, vcx=(.50, .50), grade="render"),
    dict(id="S04_Route", kind="graphic", dir="04b_Route_Map", vdir="04b_Route_Map_vertical", t0=372, t1=432, src0=0, grade="none"),
    dict(id="S05_Insert", kind="render", dir="05_Skincare_Lifestyle", t0=432, t1=480, vcx=(.50, .50), grade="render"),
    dict(id="S05_Ritual", kind="plate", dir="lifestyle", t0=480, t1=600, src0=0, zoom=(1.0, 1.04), vcx=(.57, .57), grade="day"),
    dict(id="S06_Digital", kind="render", dir="06_Website_Showcase", t0=600, t1=720, vcx=(.64, .61), grade="render"),
    dict(id="S07_Doorstep", kind="plate", dir="doorstep", t0=720, t1=792, src0=49, zoom=(1.02, 1.06), vcx=(.52, .56), grade="day"),
    dict(id="S07_Unbox", kind="render", dir="07_Unboxing", t0=792, t1=840, vcx=(.46, .48), grade="render"),
    dict(id="S08_Finale", kind="render", dir="08_Brand_Ending", t0=840, t1=960, vcx=(.50, .50), grade="render"),
]
# boundary frame -> (type, duration)
TRANS = {
    96: ("flash", 12), 192: ("ink", 16), 312: ("whip", 8), 372: ("flash", 10),
    432: ("dissolve", 10), 480: ("dissolve", 8), 600: ("ink", 14), 720: ("flash", 8),
    792: ("dissolve", 8), 840: ("ink", 16),
}

GRADES = {
    # lift, contrast, saturation, midtone tint (rgb), tint amount, vignette
    "render": dict(lift=0.006, con=1.03, sat=1.03, tint=A.PETAL, tamt=0.035, vig=0.12),
    "night": dict(lift=0.010, con=1.06, sat=0.94, tint=A.ROSE, tamt=0.05, vig=0.26),
    "day": dict(lift=0.012, con=1.0, sat=0.92, tint=A.PETAL, tamt=0.07, vig=0.16),
    "none": dict(lift=0.0, con=1.0, sat=1.0, tint=A.MILK, tamt=0.0, vig=0.05),
}

# ------------------------------------------------------------------ typography events
# sizes in px at 4K (16:9) and at 1080x1920 (9:16)
TEXT = [
    dict(t_in=18, t_out=92, lines=["IT STARTS IN SOUTH KOREA."], vlines=["IT STARTS IN", "SOUTH KOREA."],
         size=112, vsize=66, color=A.MILK, y=.815, vy=.74, halo="dark", scrim=("dark", .56, 1.0, .55), vscrim=("dark", .55, 1.0, .6)),
    dict(t_in=214, t_out=308, lines=["AUTHENTIC KOREAN BEAUTY."], vlines=["AUTHENTIC", "KOREAN BEAUTY."],
         size=108, vsize=66, color=A.PLUM, y=.135, vy=.13, halo="light",
         sub="BOUGHT IN SEOUL  ·  ORIGINAL PACKAGING", vsub="BOUGHT IN SEOUL · ORIGINAL PACKAGING", subcolor=A.ROSE_INK),
    dict(t_in=380, t_out=436, lines=["FROM SEOUL TO YOUR DOORSTEP."], vlines=["FROM SEOUL TO", "YOUR DOORSTEP."],
         size=104, vsize=64, color=A.PLUM, y=.855, vy=.78, halo="light", stagger=.5,
         sub="WITH A TRACKING NUMBER  ·  10–15 DAYS", vsub="TRACKING NUMBER · 10–15 DAYS", subcolor=A.ROSE_INK,
         vscrim=("light", .66, 1.0, .7)),
    dict(t_in=618, t_out=716, lines=["YOUR FAVORITE", "KOREAN BEAUTY,", "JUST A FEW CLICKS AWAY."],
         vlines=["YOUR FAVORITE", "KOREAN BEAUTY,", "JUST A FEW CLICKS AWAY."],
         size=88, vsize=54, color=A.PLUM, align="left", x=.072, y=.40, vy=.75, halo="light", stagger=.45,
         vscrim=("light", .62, 1.0, .82)),
]
# stand-ins used only by --preview builds while a scene is still rendering
PREVIEW_STILLS = {}
PREVIEW_STILLS_AVAILABLE = {
    "S02_Lab": ["s02/still_0020.png", "s02/still_0072.png"],
    "S04_Packing": ["s04_global_delivery/still_0044.png", "s04_global_delivery/still_0058.png"],
    "S05_Insert": ["s05_skincare_lifestyle/still_0024.png"],
    "S06_Digital": ["s06/still_0012.png", "s06/still_0100.png"],
    "S07_Unbox": ["s07_unboxing/still_0030.png", "s07_unboxing/still_0044.png"],
    "S08_Finale": ["s08_brand_ending/still_0096.png"],
}
END = dict(t_def=862, t_logo=872, t_tag=902, t_url=914)   # end-card timing


# ------------------------------------------------------------------ helpers
def src_path(shot, i, vertical=False):
    d = shot.get("vdir") if vertical else shot["dir"]
    if shot["kind"] == "plate":
        return os.path.join(PLATES, d, f"f_{i:04d}.png")
    return os.path.join(RENDERS, d, f"f_{i + 1:04d}.png")


def src_len(shot, vertical=False):
    d = shot.get("vdir") if vertical else shot["dir"]
    base = os.path.join(PLATES if shot["kind"] == "plate" else RENDERS, d)
    if not os.path.isdir(base):
        return 0
    n = len([f for f in os.listdir(base) if f.endswith(".png") and os.path.getsize(os.path.join(base, f)) > 0])
    return n


@lru_cache(maxsize=None)
def cached_len(shot_id, vertical):
    shot = next(s for s in SHOTS if s["id"] == shot_id)
    return src_len(shot, vertical)


def local_t(shot, t):
    return (t - shot["t0"]) / max(1, shot["t1"] - shot["t0"] - 1)


def load_src(shot, t, size, vertical=False):
    """Return PIL RGB of the shot at timeline frame t, at `size` (handles clamp = freeze)."""
    n = cached_len(shot["id"], vertical)
    pv = PREVIEW_STILLS.get(shot["id"]) if n == 0 else None
    if pv:       # not rendered yet: preview from test stills (slow dissolve + push)
        lt = A.clamp01(local_t(shot, t))
        ims = [Image.open(os.path.join(BUILD, "tests", q)).convert("RGB") for q in pv]
        z = 1.0 + .05 * lt
        def fit(im):
            sw, sh = im.size
            cw, ch = sw / z, sh / z
            return im.resize(size, Image.LANCZOS, box=((sw - cw) / 2, (sh - ch) / 2, (sw + cw) / 2, (sh + ch) / 2))
        if len(ims) == 1:
            return fit(ims[0])
        e = A.ease_in_out_cubic(A.ramp(lt, .35, .65))
        return Image.blend(fit(ims[0]), fit(ims[1]), e)
    if n == 0:   # not rendered yet: neutral placeholder so the edit can be previewed
        ph = Image.new("RGB", size, (200, 190, 205))
        ImageDraw.Draw(ph).text((size[0] * .05, size[1] * .05), shot["id"] + " (pending render)", fill=(80, 70, 90),
                                font=A.ui(size[1] * .04, 500))
        return ph
    i = shot.get("src0", 0) + (t - shot["t0"])
    i = max(0, min(n - 1, i))
    im = Image.open(src_path(shot, i, vertical)).convert("RGB")
    sw, sh = im.size
    z0, z1 = shot.get("zoom", (1.0, 1.0))
    z = z0 + (z1 - z0) * A.ease_in_out_cubic(local_t(shot, t))
    cw, ch = sw / z, sh / z
    box = ((sw - cw) / 2, (sh - ch) / 2, (sw + cw) / 2, (sh + ch) / 2)
    out = im.resize(size, Image.LANCZOS, box=box)
    if size[0] > sw * 1.2:   # upscaled: restore some crispness
        out = out.filter(ImageFilter.UnsharpMask(radius=max(1, size[0] // 1400), percent=55, threshold=2))
    return out


def grade(arr, g):
    if g["tamt"] == 0 and g["con"] == 1 and g["sat"] == 1 and g["lift"] == 0:
        return arr
    L = arr[..., 0:1] * .2126 + arr[..., 1:2] * .7152 + arr[..., 2:3] * .0722
    arr = L + (arr - L) * g["sat"]
    arr = (arr - .5) * g["con"] + .5
    arr = arr + g["lift"] * (1 - arr)
    tint = np.array(g["tint"], np.float32) / 255
    w = (L * (1 - L)) * 4 * g["tamt"]
    arr = arr * (1 - w) + tint * w
    return np.clip(arr, 0, 1)


@lru_cache(maxsize=4)
def vignette_map(w, h, strength):
    return A.vignette(h, w, strength=strength)


def shot_frames(shot, t, S):
    """(16:9 float, 9:16 float) for one shot at timeline t."""
    W, H, VW, VH = S
    g = GRADES[shot.get("grade", "render")]
    im = load_src(shot, t, (W, H))
    a16 = grade(A.to_f(im), g)
    a16 *= vignette_map(W, H, g["vig"])
    if shot.get("vdir"):
        imv = load_src(shot, t, (VW, VH), vertical=True)
        av = grade(A.to_f(imv), g)
    else:
        c0, c1 = shot.get("vcx", (.5, .5))
        cx = c0 + (c1 - c0) * A.ease_in_out_cubic(local_t(shot, t))
        cw = H * 9 / 16
        x0 = min(max(cx * W - cw / 2, 0), W - cw)
        src = Image.fromarray(A.to_u8(a16))
        av = A.to_f(src.resize((VW, VH), Image.LANCZOS, box=(x0, 0, x0 + cw, H)))
    return a16, av


# ------------------------------------------------------------------ transitions
@lru_cache(maxsize=4)
def ink_field(w, h):
    """Organic growth field from the aiub.uz pink-ink footage (densest frame) + radial falloff."""
    ink = Image.open(os.path.join(PLATES, "ink", "ink_late.png")).convert("RGB")
    # scale the plume so it covers the frame
    k = max(w * 1.5 / ink.width, h * 1.3 / ink.height)
    ink = ink.resize((int(ink.width * k), int(ink.height * k)), Image.BILINEAR)
    ox, oy = (ink.width - w) // 2, max(0, (ink.height - h) // 2 + int(h * .08))
    canvas = Image.new("RGB", (w, h), (255, 255, 255))
    canvas.paste(ink.crop((ox, oy, ox + w, oy + h)), (0, 0))
    g = np.asarray(canvas, np.float32)[..., 1] / 255           # green channel: low where ink is dense
    d = np.clip((1 - g) / 0.75, 0, 1)
    d = np.asarray(Image.fromarray((d * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 160)), np.float32) / 255
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2) / math.sqrt(2)
    f = .30 * d + .70 * (1 - r)
    f = (f - f.min()) / (f.max() - f.min())
    return f[..., None]


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def mix(kind, a, b, p):
    h, w = a.shape[:2]
    if kind == "dissolve":
        e = A.ease_in_out_cubic(p)
        return a * (1 - e) + b * e
    if kind == "flash":
        e = smoothstep(.38, .62, np.float32(p))
        out = a * (1 - e) + b * e
        bloom = math.sin(math.pi * p) ** 1.4 * .88
        milk = np.array(A.MILK, np.float32) / 255
        return out * (1 - bloom) + milk * bloom
    if kind == "ink":
        e = A.ease_in_out_cubic(p)
        f = ink_field(w, h)
        thr = 1.06 - 1.18 * e
        m = smoothstep(thr - .035, thr + .035, f)
        out = a * (1 - m) + b * m
        fringe = np.exp(-((f - thr - .03) / .035) ** 2) * (math.sin(math.pi * p) ** .7) * .42
        inkc = (np.array(A.ROSE, np.float32) * .7 + np.array(A.PETAL, np.float32) * .3) / 255
        return out * (1 - fringe) + inkc * fringe
    if kind == "whip":
        e = A.ease_in_out_cubic(p)
        off = int(e * w)
        out = np.empty_like(a)
        out[:, :w - off] = a[:, off:]
        out[:, w - off:] = b[:, :off]
        speed = math.sin(math.pi * p)
        if speed > .05:
            small = Image.fromarray(A.to_u8(out)).resize((w // 4, h // 4), Image.BILINEAR)
            sa = np.asarray(small, np.float32) / 255
            k = max(1, int(speed * w / 4 * .08))
            c = np.cumsum(np.pad(sa, ((0, 0), (k, k), (0, 0)), mode="edge"), axis=1)
            blur = (c[:, 2 * k:] - c[:, :-2 * k]) / (2 * k)
            blur = A.to_f(Image.fromarray(A.to_u8(blur[:, :w // 4])).resize((w, h), Image.BILINEAR))
            out = out * (1 - speed) + blur * speed
        return out
    raise ValueError(kind)


def clean_frames(t, S):
    for b, (kind, d) in TRANS.items():
        if b - d // 2 <= t < b - d // 2 + d:
            sa = next(s for s in SHOTS if s["t1"] == b)
            sb = next(s for s in SHOTS if s["t0"] == b)
            p = (t - (b - d // 2) + .5) / d
            a16, av = shot_frames(sa, t, S)
            b16, bv = shot_frames(sb, t, S)
            return mix(kind, a16, b16, p), mix(kind, av, bv, p)
    shot = next(s for s in SHOTS if s["t0"] <= t < s["t1"])
    return shot_frames(shot, t, S)


# ------------------------------------------------------------------ typography
def scrim(arr, spec, opacity):
    kind, y0, y1, amax = spec          # bottom scrim if it starts below mid-frame, else top scrim
    h = arr.shape[0]
    ys = np.linspace(0, 1, h, dtype=np.float32)
    ramp_ = (ys - y0) if y0 > .5 else (y1 - ys)
    a = np.clip(ramp_ / max(1e-3, (y1 - y0)), 0, 1) ** 1.3 * amax * opacity
    col = np.zeros(3, np.float32) if kind == "dark" else np.array(A.MILK, np.float32) / 255
    a = a[:, None, None]
    return arr * (1 - a) + col * a


def draw_event(arr, ev, t, vertical, scale):
    if not (ev["t_in"] <= t <= ev["t_out"]):
        return arr
    h, w = arr.shape[:2]
    out_p = A.ramp(t, ev["t_out"] - 14, ev["t_out"])
    env_out = 1 - A.ease_in_out_cubic(out_p)
    in_p = A.ramp(t, ev["t_in"], ev["t_in"] + 30)
    lines = ev["vlines"] if vertical else ev["lines"]
    size = (ev["vsize"] if vertical else ev["size"]) * scale
    fnt = A.display(size)
    tr0, tr1 = .20, .11
    track = tr0 + (tr1 - tr0) * A.ease_out_expo(in_p) + .03 * out_p
    rise = 26 * scale * (1 - A.ease_out_cubic(A.ramp(t, ev["t_in"], ev["t_in"] + 22)))
    align = "center" if vertical else ev.get("align", "center")
    x = (.5 if align == "center" else ev.get("x", .5)) * w
    y = (ev["vy"] if vertical else ev["y"]) * h
    lh = size * 1.28
    stg = ev.get("stagger", .7)

    sc = ev.get("vscrim" if vertical else "scrim")
    if sc:
        arr = scrim(arr, sc, A.ease_in_out_cubic(A.ramp(t, ev["t_in"] - 6, ev["t_in"] + 10)) * env_out)

    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    k = 0
    for li, line in enumerate(lines):
        pca = []
        for _ in line:
            a = A.ease_out_cubic(A.ramp(t, ev["t_in"] + k * stg, ev["t_in"] + k * stg + 16))
            pca.append(a * env_out)
            k += 1
        A.draw_tracked(d, (x, y + li * lh + rise), line, fnt, ev["color"], track,
                       "ms" if align == "center" else "ls", pca)
    sub = ev.get("vsub" if vertical else "sub")
    if sub:
        sa = A.ease_out_cubic(A.ramp(t, ev["t_in"] + 16, ev["t_in"] + 34)) * env_out
        fs = A.ui((26 if vertical else 40) * scale, 520)
        sy = y + (len(lines) - 1) * lh + size * (0.95 if vertical else 0.9) + rise * .6
        A.draw_tracked(d, (x, sy), sub, fs, (*ev["subcolor"], int(255 * sa)), .26,
                       "ms" if align == "center" else "ls")
    halo = ev.get("halo")
    alpha = layer.split()[3]
    if halo == "dark":
        sh = alpha.filter(ImageFilter.GaussianBlur(size * .22)).point(lambda v: int(v * .55))
        base = Image.new("RGBA", (w, h), (12, 8, 16, 0))
        base.putalpha(sh)
        layer = Image.alpha_composite(base, layer)
    elif halo == "light":
        sh = alpha.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(size * .2)).point(lambda v: min(255, int(v * 1.1)))
        base = Image.new("RGBA", (w, h), (*A.MILK, 0))
        base.putalpha(sh)
        layer = Image.alpha_composite(base, layer)
    return A.over(arr, A.layer_from_pil(layer))


def defocus(arr, amt):
    """End-card defocus: blur at quarter res, petal-milk scrim."""
    if amt <= 0:
        return arr
    h, w = arr.shape[:2]
    small = Image.fromarray(A.to_u8(arr)).resize((w // 4, h // 4), Image.BILINEAR)
    small = small.filter(ImageFilter.GaussianBlur(max(.5, 7 * amt * w / 3840)))
    blur = A.to_f(small.resize((w, h), Image.BICUBIC))
    arr = arr * (1 - amt) + blur * amt
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w / 2) / (w * .55)) ** 2 + ((yy - h * .45) / (h * .5)) ** 2)
    a = (np.clip(1.15 - r, 0, 1) * .55 + .12) * amt
    milk = np.array(A.MILK, np.float32) / 255
    return arr * (1 - a[..., None]) + milk * a[..., None]


def wordmark(arr, t, vertical, scale):
    """AIUB wordmark as on aiub.uz: Prata, letter-spacing .08em, rose -> rose-ink gradient."""
    if t < END["t_logo"]:
        return arr
    h, w = arr.shape[:2]
    size = (176 if vertical else 300) * scale
    fnt = A.display(size)
    cy = h * (.43 if vertical else .44)
    track = .08 + .10 * (1 - A.ease_out_expo(A.ramp(t, END["t_logo"], END["t_logo"] + 40)))
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    pca = [A.ease_out_cubic(A.ramp(t, END["t_logo"] + i * 4, END["t_logo"] + i * 4 + 20)) for i in range(4)]
    rise = 30 * scale * (1 - A.ease_out_cubic(A.ramp(t, END["t_logo"], END["t_logo"] + 26)))
    # CSS letter-spacing also trails the last glyph; centre the ink, not the trailing space
    A.draw_tracked(d, (w / 2, cy + size * .34 + rise), "AIUB", fnt, (255,), track, "ms", pca)
    grad = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    c0 = np.array(A.ROSE, np.float32) / 255
    c1 = np.array(A.ROSE_INK, np.float32) / 255
    col = c0 * (1 - grad) + c1 * grad
    # subtle light sweep across the letters
    sweep = A.ramp(t, END["t_logo"] + 18, END["t_logo"] + 50)
    if 0 < sweep < 1:
        xx = np.linspace(0, 1, w, dtype=np.float32)[None, :, None]
        band = np.exp(-((xx - (sweep * 1.4 - .2)) / .05) ** 2) * .55
        col = col * (1 - band) + 1.0 * band
    m = np.asarray(mask, np.float32)[..., None] / 255
    arr = arr * (1 - m) + col * m
    # tagline + url
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ta = A.ease_out_cubic(A.ramp(t, END["t_tag"], END["t_tag"] + 18))
    if ta > 0:
        fs = A.ui((25 if vertical else 50) * scale, 520)
        ty = cy + size * .34 + size * (.62 if vertical else .52)
        if vertical:
            A.draw_tracked(ld, (w / 2, ty), "KOREAN BEAUTY.", fs, (*A.PLUM, int(255 * ta)), .3, "ms")
            A.draw_tracked(ld, (w / 2, ty + fs.size * 1.7), "DELIVERED TO YOU.", fs, (*A.PLUM, int(255 * ta)), .3, "ms")
            ty += fs.size * 1.7
        else:
            A.draw_tracked(ld, (w / 2, ty), "KOREAN BEAUTY. DELIVERED TO YOU.", fs, (*A.PLUM, int(255 * ta)), .3, "ms")
        # hairline divider
        ua = A.ease_out_cubic(A.ramp(t, END["t_url"], END["t_url"] + 18))
        if ua > 0:
            lw = (120 if vertical else 200) * scale * ua
            ly = ty + fs.size * 1.25
            ld.line((w / 2 - lw / 2, ly, w / 2 + lw / 2, ly), fill=(*A.ROSE, int(200 * ua)), width=max(1, int(3 * scale)))
            fu = A.ui((28 if vertical else 54) * scale, 600)
            A.draw_tracked(ld, (w / 2, ly + fu.size * 1.55), "https://aiub.uz", fu, (*A.ROSE_INK, int(255 * ua)), .06, "ms")
    return A.over(arr, A.layer_from_pil(layer))


def preview_mark(arr, scale):
    h, w = arr.shape[:2]
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    A.draw_tracked(ImageDraw.Draw(layer), (w - 70 * scale, 90 * scale), "PREVIEW · RENDERS IN PROGRESS",
                   A.ui(34 * scale, 560), (255, 255, 255, 170), .2, "rs")
    sh = layer.split()[3].filter(ImageFilter.GaussianBlur(6 * scale)).point(lambda v: int(v * .5))
    base = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    base.putalpha(sh)
    return A.over(arr, A.layer_from_pil(Image.alpha_composite(base, layer)))


# ------------------------------------------------------------------ frame
def render_frame(args):
    t, S, scale = args
    W, H, VW, VH = S
    a16, av = clean_frames(t, S)
    # end card defocus
    amt = A.ease_in_out_cubic(A.ramp(t, END["t_def"], END["t_def"] + 34))
    a16 = defocus(a16, amt)
    av = defocus(av, amt)
    for ev in TEXT:
        a16 = draw_event(a16, ev, t, False, scale)
        av = draw_event(av, ev, t, True, VW / 1080)
    a16 = wordmark(a16, t, False, scale)
    av = wordmark(av, t, True, VW / 1080)
    # fade from black at the open
    fin = A.ease_in_out_cubic(A.ramp(t, 0, 20))
    a16 *= fin
    av *= fin
    if PREVIEW_STILLS:
        a16 = preview_mark(a16, scale)
        av = preview_mark(av, VW / 1080 * .5)
    a16 += A.grain(H, W, t, .007)
    av += A.grain(VH, VW, t + 7, .008)
    return t, A.to_u8(a16).tobytes(), A.to_u8(av).tobytes()


def ffmpeg_writer(path, w, h, crf, maxrate):
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", "24",
           "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-tune", "film",
           "-maxrate", maxrate, "-bufsize", maxrate.replace("M", "") + "M",
           "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
           "-profile:v", "high", "-movflags", "+faststart", path]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--scale", type=float, default=1.0, help="1.0 = 3840x2160 master")
    ap.add_argument("--frames", default=f"0:{TOTAL}")
    ap.add_argument("--stills", action="store_true", help="write PNG stills instead of video")
    ap.add_argument("--every", type=int, default=1)
    ap.add_argument("--out", default=os.path.join(BUILD, "master"))
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--preview", action="store_true", help="use test stills for scenes still rendering + watermark")
    a = ap.parse_args()
    if a.preview:
        PREVIEW_STILLS.update(PREVIEW_STILLS_AVAILABLE)
    f0, f1 = map(int, a.frames.split(":"))
    W, H = int(3840 * a.scale) // 2 * 2, int(2160 * a.scale) // 2 * 2
    VW, VH = (1080, 1920) if a.scale >= .5 else (int(1080 * a.scale * 2) // 2 * 2, int(1920 * a.scale * 2) // 2 * 2)
    S = (W, H, VW, VH)
    os.makedirs(a.out, exist_ok=True)
    frames = list(range(f0, f1, a.every))
    jobs = [(t, S, a.scale) for t in frames]
    if a.stills:
        with Pool(a.workers) as pool:
            for t, b16, bv in pool.imap(render_frame, jobs):
                Image.frombytes("RGB", (W, H), b16).save(os.path.join(a.out, f"h_{t:04d}.jpg"), quality=92)
                Image.frombytes("RGB", (VW, VH), bv).save(os.path.join(a.out, f"v_{t:04d}.jpg"), quality=92)
                print("still", t, flush=True)
        return
    p16 = ffmpeg_writer(os.path.join(a.out, "aiub_16x9_video.mp4"), W, H, 18, "17M")
    pv = ffmpeg_writer(os.path.join(a.out, "aiub_9x16_video.mp4"), VW, VH, 18, "8M")
    with Pool(a.workers) as pool:
        for t, b16, bv in pool.imap(render_frame, jobs, chunksize=1):
            p16.stdin.write(b16)
            pv.stdin.write(bv)
            if t % 24 == 0:
                print("frame", t, flush=True)
    for p in (p16, pv):
        p.stdin.close()
        p.wait()
    print("done")


if __name__ == "__main__":
    main()
