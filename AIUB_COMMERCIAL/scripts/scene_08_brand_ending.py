"""SCENE 08 — THE BRAND FINALE (35–40s, 96 frames rendered; logo animation composited at 4K).
Seven real AIUB catalog products in a tiered porcelain composition on a petal set; the camera
eases back and up, leaving clean space above for the AIUB wordmark and tagline."""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aiub_lib import *

args = parse_args()
F = 96
sc = new_scene("08_Brand_Ending", F, samples=24)
world_color(BRAND["petal"], 0.16)
cyclorama("Cyc", mat_principled("Backdrop", hex_rgb("#ecc9d6"), rough=0.6, sheen=0.3), width=20, depth=10, height=8, radius=2.2, y_back=2.4)
floor = add_mesh("plane", "Floor", loc=(0, 0, 0.0005), size=20)
assign(floor, mat_principled("FloorGloss", hex_rgb("#f3e6ec"), rough=0.1, coat=0.6))
stone = mat_principled("Porcelain", hex_rgb("#f6eff2"), rough=0.4, coat=0.25, sheen=0.2)
stone2 = mat_principled("PorcelainRose", hex_rgb("#efd6df"), rough=0.45, coat=0.25)

# tiered composition (r, h, x, y, mat)
pl = [(0.085, 0.13, 0.0, 0.06, stone), (0.07, 0.075, -0.17, 0.03, stone2), (0.07, 0.075, 0.17, 0.03, stone2),
      (0.06, 0.03, -0.29, 0.0, stone), (0.06, 0.03, 0.29, 0.0, stone), (0.075, 0.012, -0.08, -0.13, stone2),
      (0.075, 0.012, 0.09, -0.13, stone2)]
for i, (r, h, x, y, m) in enumerate(pl):
    plinth(f"Plinth{i}", r, h, (x, y, 0), m, bev=0.006)

cam, tgt = camera(loc=(0, -0.75, 0.20), target=(0, 0.02, 0.13), lens=55, fstop=5.6)
prods = [("dalba_truffle_serum", 0.19, 0), ("wellage_blue_ampoule", 0.15, 1), ("aestura_atobarrier365", 0.17, 2),
         ("ahc_golden_collagen", 0.15, 3), ("centellian24_madeca", 0.15, 4), ("illiyoon_hyaluronic_cream", 0.075, 5),
         ("drg_black_snail", 0.065, 6)]
for k, h, i in prods:
    r, ph, x, y, _ = pl[i]
    product_card(k, h, loc=(x, y, ph + 0.0005), track=cam, emit=0.22, rough=0.35)

water = mat_water(); random.seed(5)
for i in range(12):
    x = random.uniform(-0.45, 0.45); y = random.uniform(-0.3, 0.2); z = random.uniform(0.05, 0.4)
    d = droplet(f"Drop{i}", (x, y, z), r=random.uniform(0.003, 0.007), mat=water)
    anim(d, "location", [(1, (x, y, z)), (F, (x, y, z + random.uniform(0.02, 0.05)))], interp="LINEAR")

area_light("Key", (-1.2, -1.1, 1.3), (0, 0, 0.12), size=1.6, energy=60, color=(1.0, 0.96, 0.93))
area_light("Fill", (1.3, -1.0, 0.6), (0, 0, 0.12), size=1.2, energy=18, color=(0.95, 0.96, 1.0))
area_light("RimL", (-0.9, 0.9, 0.7), (0, 0, 0.12), size=0.6, energy=30, color=BRAND["petal"][:3])
area_light("RimR", (0.9, 0.9, 0.7), (0, 0, 0.12), size=0.6, energy=35, color=BRAND["dew"][:3])
area_light("Top", (0, 0, 2.2), (0, 0, 0), size=1.4, energy=30)
glow = area_light("BackGlow", (0, 1.0, 0.6), (0, 2.4, 0.6), size=2.5, energy=0, color=BRAND["rose"][:3])
anim(glow.data, "energy", [(1, 0), (F, 40)])

# ease back and rise: products settle into the lower half, clean headroom for the logo
anim(cam, "location", [(1, (0.0, -0.66, 0.17)), (F, (0.0, -1.18, 0.30))])
anim(tgt, "location", [(1, (0.0, 0.02, 0.14)), (F, (0.0, 0.02, 0.17))])
anim(cam.data, "lens", [(1, 55), (F, 45)])

finish(sc, args, "08_Brand_Ending")
