"""SCENE 05a — MORNING RITUAL INSERT (18–20s, 48 frames). The real Wellage Real Hyaluronic Blue
Ampoule (AIUB catalog) on a white-marble bathroom counter in soft morning daylight, water beads on
the stone, a slow push-in. Followed in the edit by the live-action skincare moment (05b)."""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aiub_lib import *

args = parse_args()
F = 48
sc = new_scene("05_Skincare_Lifestyle", F, samples=20, res_y=900)
world_color(hex_rgb("#eef1f4"), 0.12)

# white marble counter (procedural veining)
counter = add_mesh("plane", "Counter", size=3)
mm = bpy.data.materials.new("Marble"); mm.use_nodes = True; nt = mm.node_tree; p = nt.nodes["Principled BSDF"]
n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.0; n.inputs["Detail"].default_value = 12; n.inputs["Distortion"].default_value = 4
wv = nt.nodes.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = 2.2; wv.inputs["Distortion"].default_value = 14; wv.inputs["Detail"].default_value = 6
nt.links.new(n.outputs["Color"], wv.inputs["Vector"])
rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position = 0.0; rp.color_ramp.elements[0].color = hex_rgb("#c9c4cc")
rp.color_ramp.elements[1].position = 0.12; rp.color_ramp.elements[1].color = hex_rgb("#f5f3f4")
nt.links.new(wv.outputs["Fac"], rp.inputs["Fac"]); nt.links.new(rp.outputs["Color"], p.inputs["Base Color"])
p.inputs["Roughness"].default_value = 0.12; p.inputs["Coat Weight"].default_value = 0.4
assign(counter, mm)
wall = add_mesh("plane", "Tiles", loc=(0, 0.35, 0.5), rot=(math.radians(90), 0, 0), size=3)
assign(wall, mat_principled("TileWhite", hex_rgb("#f3f1f2"), rough=0.25, coat=0.3))

cam, tgt = camera(loc=(0.05, -0.62, 0.13), target=(0.0, 0.0, 0.075), lens=70, fstop=2.4)
hero = product_card("wellage_blue_ampoule", 0.15, loc=(0.0, 0.0, 0.0), track=cam, emit=0.2)
side = product_card("illiyoon_hyaluronic_cream", 0.075, loc=(0.16, 0.12, 0.0), track=cam, emit=0.2)

# rolled white towel and a small glass dish
towel = add_mesh("cyl", "Towel", loc=(-0.2, 0.14, 0.05), rot=(0, math.radians(90), math.radians(18)), vertices=64, radius=0.05, depth=0.26)
smooth(towel); bevel(towel, 0.015, 4)
assign(towel, mat_principled("Terry", hex_rgb("#fbfafa"), rough=0.95, sheen=1.0))
glass = mat_glass("Glass", rough=0.02)
dish = lathe("Dish", [(0, 0), (0.035, 0), (0.042, 0.012), (0.04, 0.0125)], 64); dish.location = (0.11, -0.12, 0)
dish.modifiers.new("S", "SOLIDIFY").thickness = 0.002; assign(dish, glass)

water = mat_water()
random.seed(11)
for i in range(26):
    x = random.uniform(-0.22, 0.25); y = random.uniform(-0.25, 0.05)
    if abs(x) < 0.03 and abs(y) < 0.03: continue
    r = random.uniform(0.002, 0.006)
    d = droplet(f"Bead{i}", (x, y, r * 0.35), r=r, mat=water, squash=0.45)

# morning window light from the left, cool sky fill, soft back glow on tiles
sun = bpy.data.lights.new("Sun", "SUN"); sun.energy = 2.5; sun.angle = math.radians(3); sun.color = (1.0, 0.95, 0.88)
so = bpy.data.objects.new("Sun", sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(62), 0, math.radians(-115))
area_light("Sky", (0.4, -0.8, 0.9), (0, 0, 0.05), size=1.5, energy=30, color=(0.9, 0.94, 1.0))
area_light("TileGlow", (0.0, 0.2, 0.4), (0, 0.35, 0.3), size=0.8, energy=12, color=BRAND["petal"][:3])

anim(cam, "location", [(1, (0.07, -0.66, 0.14)), (F, (0.03, -0.52, 0.12))])
anim(tgt, "location", [(1, (0.0, 0.0, 0.08)), (F, (0.0, 0.0, 0.075))])
cam.data.dof.focus_object = hero

finish(sc, args, "05_Skincare_Lifestyle")
