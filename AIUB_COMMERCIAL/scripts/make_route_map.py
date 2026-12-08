"""S04b - animated route map Seoul -> Tashkent, rendered natively at 4K.

A dotted-land map (Natural Earth 1:110m land + 1:50m admin-0, public domain)
in the aiub.uz palette. South Korea and Uzbekistan glow in brand rose; a rose
route arcs from Seoul to Tashkent with a travelling light, pins and labels.

    python3 make_route_map.py [--frames 72] [--out DIR] [--scale 1.0] [--still N]
"""
import argparse
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aiub_2d as A  # noqa: E402

BUILD = os.environ.get("AIUB_BUILD", "/home/user/aiub_build")
LAND = os.path.join(BUILD, "land.geojson")
COUNTRIES = os.path.join(BUILD, "countries.geojson")

SEOUL = (126.978, 37.566)
TASHKENT = (69.240, 41.299)

LON0, LAT0 = 98.0, 38.2        # projection centre
COSL = math.cos(math.radians(40))
K = 46.0                       # px per degree latitude at 4K


def proj(lon, lat, W, H, s):
    global LON0, LAT0, K
    return (W / 2 + (lon - LON0) * COSL * K * s, H / 2 - (lat - LAT0) * K * s)


def polygons(geo, pick=None):
    for f in geo["features"]:
        if pick and f["properties"].get("ADMIN") not in pick:
            continue
        g = f["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for p in polys:
            yield p[0]  # outer ring


def raster_mask(rings, W, H, s):
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    for ring in rings:
        pts = [proj(lo, la, W, H, s) for lo, la in ring]
        if len(pts) > 2:
            d.polygon(pts, fill=255)
    return np.asarray(m) > 0


def bezier(p0, p1, p2, t):
    u = 1 - t
    return (u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
            u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1])


def build_static(W, H, s):
    """Background + dotted land, supersampled x2 for clean round dots."""
    ss = 2
    land = raster_mask(polygons(json.load(open(LAND))), W, H, s)
    geo_c = json.load(open(COUNTRIES))
    kor = raster_mask(polygons(geo_c, {"South Korea"}), W, H, s)
    uzb = raster_mask(polygons(geo_c, {"Uzbekistan"}), W, H, s)

    # background: milk with a soft petal bloom behind the route
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, cy = proj(98, 40.5, W, H, s)
    r = np.sqrt(((xx - cx) / (W * .62)) ** 2 + ((yy - cy) / (H * .70)) ** 2)
    milk = np.array(A.MILK, np.float32) / 255
    porc = np.array(A.PORCELAIN, np.float32) / 255
    petal = np.array(A.PETAL, np.float32) / 255
    t = np.clip(r, 0, 1)[..., None]
    bg = milk * (1 - t) + porc * t
    bloom = np.exp(-r * r * 3.2)[..., None] * 0.22
    bg = bg * (1 - bloom) + petal * bloom
    base = Image.fromarray(A.to_u8(bg)).resize((W * ss, H * ss), Image.BILINEAR)

    dots = Image.new("RGBA", (W * ss, H * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(dots)
    step = 21 * s
    rad = 4.4 * s * ss
    dot_list = []
    for gy in np.arange(step / 2, H, step):
        for gx in np.arange(step / 2, W, step):
            ix, iy = int(gx), int(gy)
            if not land[iy, ix]:
                continue
            hl = kor[iy, ix] or uzb[iy, ix]
            dot_list.append((gx, gy, hl))
            if hl:
                col = (*A.ROSE, 235)
            else:
                col = (*A.PLUM2, 70)
            X, Y = gx * ss, gy * ss
            d.ellipse((X - rad, Y - rad, X + rad, Y + rad), fill=col)
    base = base.convert("RGBA")
    base.alpha_composite(dots)
    base = base.resize((W, H), Image.LANCZOS).convert("RGB")
    return base, dot_list


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", type=int, default=72)
    ap.add_argument("--out", default=os.path.join(BUILD, "renders", "04b_Route_Map"))
    ap.add_argument("--scale", type=float, default=1.0, help="1.0 = 3840x2160")
    ap.add_argument("--still", type=int, default=None)
    ap.add_argument("--vertical", action="store_true", help="9:16 framing (2160x3840 at scale 1)")
    a = ap.parse_args()
    s = a.scale
    W, H = int(A.W4K * s), int(A.H4K * s)
    lab_scale = 1.0
    global K, LAT0
    if a.vertical:
        W, H = int(A.H4K * s), int(A.W4K * s)
        K = 32.0
        LAT0 = 36.0
        lab_scale = 1.3
    os.makedirs(a.out, exist_ok=True)

    base, dot_list = build_static(W, H, s)
    dots = np.array([(x, y) for x, y, _ in dot_list], np.float32)

    p0 = proj(*SEOUL, W, H, s)
    p2 = proj(*TASHKENT, W, H, s)
    pc = proj((SEOUL[0] + TASHKENT[0]) / 2, 52.5, W, H, s)   # control point north
    N = 400
    curve = [bezier(p0, pc, p2, i / (N - 1)) for i in range(N)]

    f_lab = ui(46 * s * lab_scale, 640)
    f_sub = ui(30 * s * lab_scale, 460)
    ls = lab_scale

    frames = [a.still] if a.still is not None else range(a.frames)
    for f in frames:
        # timing (frames @24fps)
        draw_t = A.ease_in_out_cubic(A.ramp(f, 8, 50))
        arrive = A.ramp(f, 48, 60)
        img = base.copy().convert("RGBA")

        ss = 2
        ov = Image.new("RGBA", (W * ss, H * ss), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        # faint full route preview (dotted)
        prev_a = int(110 * A.ramp(f, 0, 10))
        for i in range(0, N, 9):
            x, y = curve[i]
            rr = 2.6 * s * ss
            d.ellipse((x * ss - rr, y * ss - rr, x * ss + rr, y * ss + rr), fill=(*A.PLUM2, prev_a))
        # drawn route
        k = max(2, int(draw_t * (N - 1)))
        pts = [(x * ss, y * ss) for x, y in curve[:k]]
        glow = Image.new("RGBA", ov.size, (0, 0, 0, 0))
        if draw_t > 0:
            ImageDraw.Draw(glow).line(pts, fill=(*A.ROSE, 150), width=int(22 * s * ss), joint="curve")
            d.line(pts, fill=(*A.ROSE, 255), width=int(7 * s * ss), joint="curve")
        ov = ov.resize((W, H), Image.LANCZOS)
        glow = glow.resize((W, H), Image.BILINEAR).filter(ImageFilter.GaussianBlur(14 * s))
        img.alpha_composite(glow)
        img.alpha_composite(ov)

        # dots light up around the travelling head
        hx, hy = curve[k - 1]
        hl = Image.new("RGBA", (W * ss, H * ss), (0, 0, 0, 0))
        hd = ImageDraw.Draw(hl)
        if 0 < draw_t < 1:
            dist = np.hypot(dots[:, 0] - hx, dots[:, 1] - hy)
            near = np.where(dist < 230 * s)[0]
            for i in near:
                w8 = (1 - dist[i] / (230 * s)) ** 2
                x, y = dots[i]
                rr = 4.4 * s * ss
                hd.ellipse((x * ss - rr, y * ss - rr, x * ss + rr, y * ss + rr), fill=(*A.ROSE, int(200 * w8)))
        # pins
        def pin(p, appear, pulse_t):
            if appear <= 0:
                return
            x, y = p[0] * ss, p[1] * ss
            # pulse ring
            pr = (16 + 60 * pulse_t) * s * ss
            pa = int(160 * (1 - pulse_t) * appear)
            hd.ellipse((x - pr, y - pr, x + pr, y + pr), outline=(*A.ROSE, pa), width=int(3 * s * ss))
            r1 = 17 * s * ss * A.ease_out_cubic(appear)
            hd.ellipse((x - r1, y - r1, x + r1, y + r1), fill=(*A.MILK, 255))
            r2 = 11 * s * ss * A.ease_out_cubic(appear)
            hd.ellipse((x - r2, y - r2, x + r2, y + r2), fill=(*A.ROSE, 255))
        pin(p0, A.ramp(f, 2, 10), (f % 30) / 30.0)
        pin(p2, arrive, ((f - 48) % 30) / 30.0 if f >= 48 else 0)
        # head light
        if 0 < draw_t < 1:
            x, y = hx * ss, hy * ss
            for rr, al in ((34, 60), (20, 120), (10, 255)):
                r = rr * s * ss
                hd.ellipse((x - r, y - r, x + r, y + r), fill=(*A.MILK, al) if rr == 10 else (*A.ROSE, al))
        hl = hl.resize((W, H), Image.LANCZOS)
        img.alpha_composite(hl)

        # labels
        lab = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ld = ImageDraw.Draw(lab)
        a1 = A.ease_out_cubic(A.ramp(f, 4, 16))
        if a1 > 0:
            x, y = p0[0], p0[1] + 92 * s * ls + 16 * s * (1 - a1)
            A.draw_tracked(ld, (x, y), "SEOUL", f_lab, (*A.PLUM, int(255 * a1)), .2, "ms")
            A.draw_tracked(ld, (x, y + 48 * s * ls), "SOUTH KOREA", f_sub, (*A.PLUM2, int(220 * a1)), .22, "ms")
        a2 = A.ease_out_cubic(A.ramp(f, 50, 62))
        if a2 > 0:
            x, y = p2[0], p2[1] + 92 * s * ls + 16 * s * (1 - a2)
            A.draw_tracked(ld, (x, y), "TASHKENT", f_lab, (*A.PLUM, int(255 * a2)), .2, "ms")
            A.draw_tracked(ld, (x, y + 48 * s * ls), "UZBEKISTAN", f_sub, (*A.PLUM2, int(220 * a2)), .22, "ms")
        la = lab.split()[3]
        halo = la.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(16 * s)).point(lambda v: min(255, int(v * 1.6)))
        hal = Image.new("RGBA", (W, H), (*A.MILK, 0))
        hal.putalpha(halo)
        img.alpha_composite(hal)
        img.alpha_composite(lab)

        # slow push-in + drift toward the destination
        z = 1.0 + 0.06 * A.ease_in_out_cubic(f / max(1, a.frames - 1))
        cw, ch = W / z, H / z
        cx = W / 2 - (W - cw) * (0.0 if a.vertical else 0.15) * A.ease_in_out_cubic(f / max(1, a.frames - 1))
        cy = H / 2
        box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
        out = img.convert("RGB").resize((W, H), Image.LANCZOS, box=box)
        name = f"still_{f:04d}.png" if a.still is not None else f"f_{f + 1:04d}.png"
        out.save(os.path.join(a.out, name), compress_level=1)
        print("frame", f, flush=True)


def ui(size, weight):
    return A.ui(size, weight)


if __name__ == "__main__":
    main()
