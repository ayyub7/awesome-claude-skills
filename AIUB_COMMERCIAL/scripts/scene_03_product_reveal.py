"""SCENE 03 — THE PRODUCT REVEAL (8–13s, 120 frames).
Real AIUB catalog products on porcelain plinths, soft studio light, slow arcing camera,
floating water droplets drifting through frame. Text is composited later at 4K."""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aiub_lib import *

args = parse_args()
F = 120
sc = new_scene("03_Product_Reveal", F, samples=24)
world_color(BRAND["petal"], 0.18)

# --- set
back = mat_principled("Backdrop", BRAND["petal"], rough=0.55, sheen=0.3)
cyclorama("Cyc", back, width=20, depth=10, height=8, radius=2.2, y_back=2.6)
floor = add_mesh("plane", "Floor", loc=(0, 0, 0.0005), size=20)
fm = mat_principled("FloorGloss", BRAND["milk"], rough=0.12, coat=0.6, spec=0.6)
# blend floor toward petal with distance
assign(floor, fm)
stone = mat_principled("Porcelain", hex_rgb("#f4ecef"), rough=0.42, coat=0.25, sheen=0.2)
stone2 = mat_principled("PorcelainRose", hex_rgb("#efd9e1"), rough=0.45, coat=0.25)

# plinths (radius, height, x, y)
pl = [
    (0.075, 0.12, 0.00, 0.04, stone),    # centre — hero
    (0.065, 0.07, -0.16, 0.00, stone2),
    (0.06, 0.04, 0.155, -0.03, stone2),
    (0.075, 0.022, -0.10, -0.10, stone),  # low front disc
    (0.06, 0.09, 0.27, 0.12, stone),
    (0.055, 0.055, -0.29, 0.13, stone),
]
for i, (r, h, x, y, m) in enumerate(pl):
    plinth(f"Plinth{i}", r, h, (x, y, 0), m, bev=0.006)

cam, tgt = camera(loc=(0, -1.05, 0.30), target=(0, 0.02, 0.16), lens=60, fstop=4.0)

# products (key, height m, plinth index, dx, dy)
prods = [
    ("wellage_blue_ampoule", 0.150, 0, 0.0, 0.0),
    ("dalba_truffle_serum", 0.190, 1, 0.0, 0.0),
    ("dermafactory_niacinamide", 0.115, 2, 0.0, 0.0),
    ("illiyoon_hyaluronic_cream", 0.075, 3, -0.02, 0.0),
    ("aestura_atobarrier365", 0.175, 4, 0.0, 0.0),
    ("ahc_golden_collagen", 0.150, 5, 0.0, 0.0),
]
for k, h, pi, dx, dy in prods:
    r, ph, x, y, _ = pl[pi]
    product_card(k, h, loc=(x + dx, y + dy, ph + 0.0005), track=cam, emit=0.22, rough=0.35)

# --- floating droplets (deterministic)
random.seed(7)
water = mat_water()
for i in range(16):
    x = random.uniform(-0.38, 0.38); y = random.uniform(-0.55, 0.25); z = random.uniform(0.05, 0.34)
    r = random.uniform(0.003, 0.008) * (2.2 if y < -0.35 else 1.0)
    d = droplet(f"Drop{i}", (x, y, z), r=r, mat=water)
    rise = random.uniform(0.02, 0.06)
    anim(d, "location", [(1, (x, y, z)), (F, (x + random.uniform(-0.02, 0.02), y, z + rise))], interp="LINEAR")

# --- light
area_light("Key", (-1.3, -1.2, 1.4), (0, 0, 0.15), size=1.6, energy=60, color=(1.0, 0.96, 0.93))
area_light("Fill", (1.4, -1.0, 0.6), (0, 0, 0.15), size=1.2, energy=18, color=(0.95, 0.96, 1.0))
area_light("RimL", (-0.9, 0.9, 0.7), (0, 0, 0.15), size=0.6, energy=30, color=BRAND["petal"][:3])
area_light("RimR", (0.9, 0.9, 0.7), (0, 0, 0.15), size=0.6, energy=35, color=BRAND["dew"][:3])
area_light("Top", (0, 0, 2.2), (0, 0, 0), size=1.4, energy=30)
sweep = area_light("Sweep", (-1.6, 0.6, 0.5), (0, 0, 0.2), size=0.15, size_y=1.2, energy=45)
anim(sweep, "location", [(10, (-1.6, 0.55, 0.5)), (110, (1.6, 0.55, 0.5))])

# --- camera move: gentle arc + push in
def arc(a_deg, dist, z):
    a = math.radians(a_deg)
    return (math.sin(a) * dist, -math.cos(a) * dist, z)
anim(cam, "location", [(1, arc(-13, 1.10, 0.33)), (F, arc(8, 0.92, 0.27))])
anim(tgt, "location", [(1, (0, 0.02, 0.15)), (F, (0, 0.02, 0.13))])
anim(cam.data, "lens", [(1, 58), (F, 62)])

finish(sc, args, "03_Product_Reveal")
