"""SCENE 02 — THE BEAUTY LAB (4–8s, 96 frames).
A minimalist, sunlit skincare laboratory in Seoul: macro dolly along unbranded glass dropper
bottles of serum, window-blind light stripes across a porcelain bench, a single serum droplet
falls from a pipette and ripples the dish. (Generic glassware only — no invented product labels.)"""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aiub_lib import *

args = parse_args()
F = 96
sc = new_scene("02_Skincare_Laboratory", F, samples=24, res_y=900)
world_color(hex_rgb("#e9dde6"), 0.035)

bench = add_mesh("plane", "Bench", size=6)
assign(bench, mat_principled("BenchPorcelain", hex_rgb("#f6f1f4"), rough=0.16, coat=0.5))
wall = add_mesh("plane", "Wall", loc=(0, 0.9, 1.0), rot=(math.radians(90), 0, 0), size=6)
assign(wall, mat_principled("Wall", hex_rgb("#cdb4c4"), rough=0.85))

glass = mat_glass("Glass", (0.98, 0.98, 1.0, 1), rough=0.02, ior=1.5)
gold = mat_principled("Gold", hex_rgb("#e6c58f"), rough=0.22, metal=1.0)
rubber_w = mat_principled("BulbWhite", hex_rgb("#f7f3f2"), rough=0.45, sheen=0.3)
rubber_b = mat_principled("BulbPlum", BRAND["plum"], rough=0.4)
serums = [
    mat_glass("SerumPetal", hex_rgb("#f2c4d3"), rough=0.0, ior=1.36),
    mat_glass("SerumAmber", hex_rgb("#f3d2b0"), rough=0.05, ior=1.36),
    mat_glass("SerumClear", hex_rgb("#f4f6ff"), rough=0.0, ior=1.34),
    mat_glass("SerumRose", hex_rgb("#e99ab5"), rough=0.0, ior=1.36),
]

# row of bottles receding diagonally
random.seed(3)
xs = [-0.30, -0.20, -0.105, -0.01, 0.085, 0.18, 0.27]
for i, x in enumerate(xs):
    h = random.choice([0.085, 0.10, 0.115])
    y = 0.06 + (i % 2) * 0.05
    dropper_bottle(f"B{i}", (x, y, 0), height=h, radius=h * 0.22, liquid=serums[i % 4], glass=glass,
                   collar=gold, bulb=rubber_w if i % 3 else rubber_b, fill=random.uniform(0.55, 0.85))

# dish + serum pool with ripple (Wave modifier starts at impact frame)
IMPACT = 74
dish = lathe("Dish", [(0, 0), (0.05, 0), (0.058, 0.004), (0.06, 0.012), (0.057, 0.0125)], 96)
dish.location = (0.04, -0.09, 0); sol = dish.modifiers.new("S", "SOLIDIFY"); sol.thickness = 0.002
assign(dish, glass)
pool = add_mesh("cyl", "Pool", loc=(0.04, -0.09, 0.0045), vertices=128, radius=0.052, depth=0.006)
sub = pool.modifiers.new("Sub", "SUBSURF"); sub.levels = 0; sub.render_levels = 0
# grid top for ripple
bpy.ops.object.select_all(action="DESELECT")
rip = add_mesh("ico", "PoolTop", loc=(0.04, -0.09, 0.0076), subdivisions=1, radius=0.05)
bpy.data.objects.remove(rip)
import bmesh
me = bpy.data.meshes.new("PoolTop"); bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=128, radius=0.052)
bm.to_mesh(me); bm.free()
top = bpy.data.objects.new("PoolTop", me); bpy.context.collection.objects.link(top)
top.location = (0.04, -0.09, 0.0078)
bpy.context.view_layer.objects.active = top
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.poke(); bpy.ops.mesh.subdivide(number_cuts=10); bpy.ops.object.mode_set(mode="OBJECT")
smooth(top)
wv = top.modifiers.new("Ripple", "WAVE")
wv.use_normal = False; wv.use_x = True; wv.use_y = True
wv.height = 0.0012; wv.width = 0.006; wv.speed = 0.0012; wv.narrowness = 1.2
wv.time_offset = IMPACT; wv.falloff_radius = 0.05; wv.damping_time = 40; wv.lifetime = 0
serum_pool = mat_glass("PoolSerum", hex_rgb("#f2c4d3"), rough=0.0, ior=1.36)
assign(pool, serum_pool); assign(top, serum_pool)

# pipette above the dish and the falling droplet
pip = lathe("Pipette", [(0.0015, 0.0), (0.003, 0.01), (0.0035, 0.09), (0.0035, 0.16)], 32, cap_bottom=False)
pip.location = (0.04, -0.09, 0.085); pip.rotation_euler = (math.radians(-6), 0, 0)
sol = pip.modifiers.new("S", "SOLIDIFY"); sol.thickness = 0.0006
assign(pip, glass)
drop = droplet("Drop", (0.04, -0.0905, 0.083), r=0.0032, mat=mat_glass("DropSerum", hex_rgb("#f6d3df"), ior=1.36))
# hang, swell, fall (gravity ease-in), vanish into pool
anim(drop, "scale", [(1, (0.6, 0.6, 0.6)), (52, (1.0, 1.0, 1.15)), (60, (0.9, 0.9, 1.35))])
anim(drop, "location", [(1, (0.04, -0.0905, 0.083)), (60, (0.04, -0.0905, 0.081))])
fc_frames = list(range(61, IMPACT + 1))
for f in fc_frames:
    t = (f - 60) / (IMPACT - 60)
    drop.location = (0.04, -0.0905, 0.081 - (0.081 - 0.006) * t * t)
    drop.keyframe_insert("location", frame=f)
anim(drop, "hide_render", [(IMPACT, False), (IMPACT + 1, True)], interp="CONSTANT")

# light: soft daylight through window blinds (stripes), cool fill, warm bounce
sun_win = area_light("Window", (-1.9, 0.35, 1.05), (0, 0, 0.0), size=0.12, size_y=0.12, energy=650, color=(1.0, 0.93, 0.84))
for k in range(16):
    sl = add_mesh("cube", f"Slat{k}", loc=(-1.0, 0.2, 0.18 + k * 0.05), scale=(0.006, 1.2, 0.014))
    sl.visible_camera = False
    assign(sl, mat_principled("Slat", (0.9, 0.9, 0.9, 1), rough=0.8))
area_light("Fill", (0.8, -1.2, 0.6), (0, 0, 0.05), size=1.5, energy=12, color=(0.92, 0.95, 1.0))
area_light("Back", (0.5, 0.7, 0.35), (0, 0, 0.05), size=0.6, energy=18, color=BRAND["petal"][:3])
area_light("Sky", (0, -0.3, 1.6), (0, 0, 0), size=2.0, energy=14, color=(0.9, 0.93, 1.0))

# macro dolly along the bottles, then settle on the dish with a rack focus to the droplet
cam, tgt = camera(loc=(-0.34, -0.36, 0.11), target=(-0.22, 0.05, 0.06), lens=85, fstop=2.0)
anim(cam, "location", [(1, (-0.36, -0.36, 0.12)), (58, (-0.02, -0.36, 0.095)), (F, (0.06, -0.33, 0.06))])
anim(tgt, "location", [(1, (-0.24, 0.06, 0.06)), (58, (0.0, -0.02, 0.05)), (F, (0.04, -0.09, 0.03))])
anim(cam.data, "dof.aperture_fstop", [(1, 2.2), (50, 2.4), (66, 5.0), (F, 5.6)])
focus = bpy.data.objects.new("Focus", None); bpy.context.collection.objects.link(focus)
cam.data.dof.focus_object = focus
anim(focus, "location", [(1, (-0.20, 0.06, 0.06)), (40, (-0.01, 0.08, 0.06)), (62, (0.04, -0.09, 0.03)), (F, (0.04, -0.09, 0.01))])

finish(sc, args, "02_Skincare_Laboratory")
