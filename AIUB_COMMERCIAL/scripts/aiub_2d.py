"""AIUB commercial - 2D helpers (typography, easing, compositing).

Used by make_route_map.py and compose_master.py. Pure PIL + numpy so it runs
with the system Python (no Blender needed). All brand values come from the
live aiub.uz stylesheet (app.css) - see storyboard/PRODUCTION_PLAN.md.
"""
from __future__ import annotations

import math
import os
from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")
FONT_DISPLAY = os.path.join(ASSETS, "fonts", "Prata-latin.ttf")   # --display
FONT_UI = os.path.join(ASSETS, "fonts", "Onest-latin.ttf")        # body / UI (variable wght)

# aiub.uz design tokens (sRGB)
MILK = (0xF7, 0xF3, 0xF6)
PORCELAIN = (0xEF, 0xE8, 0xF1)
PLUM = (0x2C, 0x23, 0x33)
PLUM2 = (0x54, 0x47, 0x5D)
PETAL = (0xEB, 0xC6, 0xD3)
DEW = (0xCF, 0xE3, 0xEB)
JADE = (0x8F, 0xB3, 0xA0)
ROSE = (0xD2, 0x44, 0x7A)
ROSE_INK = (0xA8, 0x2D, 0x5D)

W4K, H4K = 3840, 2160
FPS = 24


# ----------------------------------------------------------------- easing
def clamp01(x):
    return max(0.0, min(1.0, x))


def ease_out_cubic(t):
    t = clamp01(t)
    return 1 - (1 - t) ** 3


def ease_in_out_cubic(t):
    t = clamp01(t)
    return 4 * t ** 3 if t < .5 else 1 - (-2 * t + 2) ** 3 / 2


def ease_out_expo(t):
    t = clamp01(t)
    return 1.0 if t >= 1 else 1 - 2 ** (-10 * t)


def ramp(f, a, b):
    """0 before frame a, 1 after frame b, linear between."""
    if b <= a:
        return 1.0 if f >= b else 0.0
    return clamp01((f - a) / (b - a))


def fade_window(f, a, b, c, d, ease=ease_in_out_cubic):
    """Opacity envelope: fades in over [a,b], holds, fades out over [c,d]."""
    if f < a or f > d:
        return 0.0
    if f < b:
        return ease(ramp(f, a, b))
    if f > c:
        return 1 - ease(ramp(f, c, d))
    return 1.0


# ----------------------------------------------------------------- fonts
@lru_cache(maxsize=64)
def font(path, size, weight=None):
    f = ImageFont.truetype(path, size)
    if weight is not None:
        try:
            f.set_variation_by_axes([weight])
        except Exception:
            pass
    return f


def ui(size, weight=500):
    return font(FONT_UI, int(size), weight)


def display(size):
    return font(FONT_DISPLAY, int(size))


def text_width(txt, fnt, tracking=0.0):
    """Width with letter-spacing (tracking in em, like CSS letter-spacing)."""
    sp = tracking * fnt.size
    return sum(fnt.getlength(c) for c in txt) + sp * max(0, len(txt) - 1)


def draw_tracked(draw, xy, txt, fnt, fill, tracking=0.0, anchor="ls", per_char_alpha=None):
    """Draw text with tracking. anchor: l/m/r + baseline 's'.
    per_char_alpha: optional list of 0..1 multipliers (for letter reveals)."""
    x, y = xy
    w = text_width(txt, fnt, tracking)
    if anchor[0] == "m":
        x -= w / 2
    elif anchor[0] == "r":
        x -= w
    sp = tracking * fnt.size
    for i, c in enumerate(txt):
        a = 1.0 if per_char_alpha is None else per_char_alpha[i]
        if a > 0.003 and len(fill) == 1:          # single-channel (mask) drawing
            draw.text((x, y), c, font=fnt, fill=int(fill[0] * a), anchor="ls")
        elif a > 0.003:
            col = fill if len(fill) == 3 else fill[:3]
            base_a = 255 if len(fill) == 3 else fill[3]
            draw.text((x, y), c, font=fnt, fill=(*col, int(base_a * a)), anchor="ls")
        x += fnt.getlength(c) + sp
    return w


# ----------------------------------------------------------------- compositing (float32 0..1, RGB)
def to_f(img):
    return np.asarray(img, dtype=np.float32) / 255.0


def to_u8(arr):
    return (np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8)


def over(dst, rgba, opacity=1.0):
    """Alpha-over an RGBA float layer (straight alpha) onto RGB float dst, in place."""
    if opacity <= 0.001:
        return dst
    a = rgba[..., 3:4] * opacity
    dst *= (1 - a)
    dst += rgba[..., :3] * a
    return dst


def layer_from_pil(img):
    return np.asarray(img.convert("RGBA"), dtype=np.float32) / 255.0


def vignette(h, w, strength=0.22, softness=0.55):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx / w - .5) * 2 * (w / h) / 1.6
    ny = (yy / h - .5) * 2
    r = np.sqrt(nx * nx + ny * ny)
    v = 1 - strength * np.clip((r - softness) / (1.45 - softness), 0, 1) ** 1.6
    return v[..., None]


def grain(h, w, seed, amount=0.018):
    rng = np.random.default_rng(seed)
    g = rng.standard_normal((h // 2, w // 2), dtype=np.float32)
    g = np.repeat(np.repeat(g, 2, 0), 2, 1)[:h, :w]
    return g[..., None] * amount


def soft_shadow_text_layer(size, draw_fn, blur=18, shadow=(0, 0, 0), shadow_alpha=0.35):
    """Render text via draw_fn(draw) onto RGBA, plus a blurred under-shadow for legibility."""
    W, H = size
    txt = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(txt))
    a = txt.split()[3]
    sh = Image.new("RGBA", (W, H), (*shadow, 0))
    sh.putalpha(a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * shadow_alpha)))
    return Image.alpha_composite(sh, txt)
