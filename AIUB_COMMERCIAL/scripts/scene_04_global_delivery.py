"""SCENE 04a — PACKED IN SEOUL (13–15.5s, 60 frames). Top-down flat-lay on the packing table:
real AIUB catalog products are laid into petal-pink tissue inside a kraft parcel, the lid lowers
and the rose AIUB · SEOUL → TASHKENT seal lands in frame. (Route map 04b is 2D motion graphics.)"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aiub_lib import *

args = parse_args()
F = 60
sc = new_scene("04_Global_Delivery", F, samples=20, res_y=900)
world_color(hex_rgb("#efe6ea"), 0.08)

table = add_mesh("plane", "Table", size=4)
assign(table, mat_principled("TableLinen", hex_rgb("#efe7ea"), rough=0.7, sheen=0.4))
base, lid_root, kraft = aiub_parcel()
tissue("TissueA", 0.36, 0.27, 0.07, hex_rgb("#f3cfdc"), seed=1)
tissue("TissueB", 0.30, 0.22, 0.078, hex_rgb("#f7dde6"), seed=2)

items = [("wellage_blue_ampoule", 0.150, (-0.085, 0.005, 0.088), math.radians(8)),
         ("dalba_truffle_serum", 0.190, (0.01, 0.0, 0.09), math.radians(-4)),
         ("illiyoon_hyaluronic_cream", 0.080, (0.092, 0.045, 0.09), math.radians(10)),
         ("dermafactory_niacinamide", 0.110, (0.105, -0.065, 0.09), math.radians(-10))]
for i, (k, L, loc, rz) in enumerate(items):
    ob = flat_product(k, L, loc, rz)
    start = 2 + i * 6
    anim(ob, "location", [(1, (loc[0], loc[1], 0.55)), (start, (loc[0], loc[1], 0.55)),
                          (start + 12, (loc[0], loc[1], loc[2] + 0.008))])

# lid descends and seats
anim(lid_root, "location", [(1, (0, 0, 0.9)), (30, (0, 0, 0.9)), (50, (0, 0, 0.112)), (53, (0, 0, 0.11))])
anim(lid_root, "rotation_euler", [(30, (0, 0, math.radians(6))), (50, (0, 0, 0))])

area_light("Key", (-0.9, -0.5, 1.4), (0, 0, 0), size=0.5, energy=55, color=(1.0, 0.96, 0.92))
area_light("Fill", (0.8, 0.6, 1.2), (0, 0, 0), size=1.5, energy=12, color=(0.95, 0.96, 1.0))
area_light("Top", (0, 0, 2.0), (0, 0, 0), size=2.0, energy=14)

cam, tgt = camera(loc=(0, -0.02, 0.95), target=(0, 0, 0), lens=50, fstop=5.6)
cam.constraints.clear()
cam.rotation_euler = (0, 0, 0)
anim(cam, "location", [(1, (0.0, -0.01, 0.78)), (F, (0.0, 0.0, 0.86))])
anim(cam, "rotation_euler", [(1, (0, 0, math.radians(-7))), (F, (0, 0, math.radians(2)))])
cam.data.dof.focus_distance = 0.75
cam.data.dof.focus_object = None
anim(cam.data, "dof.focus_distance", [(1, 0.69), (40, 0.70), (F, 0.75)])

finish(sc, args, "04_Global_Delivery")
