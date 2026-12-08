"""SCENE 07b — UNBOXING (≈33–35s, 48 frames). Warm late-afternoon sun rakes across the parcel
at home; the lid lifts away and the real AIUB products are revealed nestled in petal tissue."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aiub_lib import *

args = parse_args()
F = 48
sc = new_scene("07_Unboxing", F, samples=20, res_y=900)
world_color(hex_rgb("#f2e2d6"), 0.04)

floor = add_mesh("plane", "Floor", size=4)
wood = mat_principled("Oak", hex_rgb("#c9a98a"), rough=0.45, coat=0.3)
nt = wood.node_tree; p = nt.nodes["Principled BSDF"]
wv = nt.nodes.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = 6; wv.inputs["Distortion"].default_value = 6
rm = nt.nodes.new("ShaderNodeValToRGB"); rm.color_ramp.elements[0].color = hex_rgb("#b88f6c"); rm.color_ramp.elements[1].color = hex_rgb("#d9bc9e")
nt.links.new(wv.outputs["Fac"], rm.inputs["Fac"]); nt.links.new(rm.outputs["Color"], p.inputs["Base Color"])
assign(floor, wood)

base, lid_root, kraft = aiub_parcel()
tissue("TissueA", 0.36, 0.27, 0.07, hex_rgb("#f3cfdc"), seed=1)
tissue("TissueB", 0.30, 0.22, 0.078, hex_rgb("#f7dde6"), seed=2)
items = [("wellage_blue_ampoule", 0.150, (-0.085, 0.005, 0.088), math.radians(8)),
         ("dalba_truffle_serum", 0.190, (0.01, 0.0, 0.09), math.radians(-4)),
         ("illiyoon_hyaluronic_cream", 0.080, (0.092, 0.045, 0.09), math.radians(10)),
         ("dermafactory_niacinamide", 0.110, (0.105, -0.065, 0.09), math.radians(-10))]
for k, L, loc, rz in items:
    flat_product(k, L, loc, rz, emit=0.1)

# lid lifts up and drifts out of frame
anim(lid_root, "location", [(1, (0, 0, 0.11)), (6, (0, 0, 0.11)), (16, (0.0, 0.0, 0.20)), (34, (0.32, 0.12, 0.55))])
anim(lid_root, "rotation_euler", [(6, (0, 0, 0)), (34, (math.radians(-14), math.radians(20), math.radians(10)))])

# warm low sun through a window (raking light + window-frame shadow)
sun = bpy.data.lights.new("Sun", "SUN"); sun.energy = 2.6; sun.angle = math.radians(1.2); sun.color = (1.0, 0.82, 0.62)
so = bpy.data.objects.new("Sun", sun); bpy.context.collection.objects.link(so)
so.rotation_euler = (math.radians(58), 0, math.radians(-62))
for k in range(3):
    fr = add_mesh("cube", f"Mullion{k}", loc=(-0.9 + k * 0.0, 0.25 * (k - 1) + 0.05, 1.2), scale=(0.02, 0.02, 0.8),
                  rot=(0, 0, 0))
    fr.visible_camera = False
area_light("Fill", (0.6, -0.8, 1.0), (0, 0, 0), size=1.5, energy=8, color=(0.92, 0.94, 1.0))

cam, tgt = camera(loc=(0.0, -0.33, 0.72), target=(0.0, 0.0, 0.07), lens=50, fstop=4.0)
anim(cam, "location", [(1, (0.03, -0.36, 0.76)), (F, (0.0, -0.22, 0.58))])
anim(tgt, "location", [(1, (0.0, 0.0, 0.09)), (F, (0.01, 0.0, 0.08))])

finish(sc, args, "07_Unboxing")
