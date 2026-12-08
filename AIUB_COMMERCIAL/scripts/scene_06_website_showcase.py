"""SCENE 06 — THE DIGITAL EXPERIENCE (25–30s, 120 frames).
A smartphone floats in a soft petal studio, playing a real browser capture of aiub.uz
(home → top products → serums catalog → Wellage product sheet). Real catalog products drift
in depth around it."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aiub_lib import *

args = parse_args()
F = 120
sc = new_scene("06_Website_Showcase", F, samples=20, res_y=900)
world_color(BRAND["petal"], 0.10)
cyc = cyclorama("Cyc", mat_principled("Backdrop", hex_rgb("#efd3de"), rough=0.6, sheen=0.3), width=12, depth=6, height=6, radius=1.5, y_back=1.2)
cyc.location.z = -0.28

# --- phone (generic modern smartphone, no brand marks)
W, H, D = 0.0716, 0.1470, 0.0080
phone = bpy.data.objects.new("PhoneRig", None); bpy.context.collection.objects.link(phone)
def applied_cube(name, loc, scale):
    ob = add_mesh("cube", name, loc=loc, scale=scale)
    bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return ob
body = applied_cube("PhoneBody", (0, 0, 0), (W / 2, D / 2, H / 2))
bevel(body, 0.0035, 6); smooth(body)
# round the four vertical corners strongly (screen-corner radius)
cr = body.modifiers.new("Corners", "BEVEL"); cr.width = 0.009; cr.segments = 12; cr.limit_method = "WEIGHT"
import bmesh
bm = bmesh.new(); bm.from_mesh(body.data)
bw = bm.edges.layers.float.get("bevel_weight_edge") or bm.edges.layers.float.new("bevel_weight_edge")
for e in bm.edges:
    v = e.verts[1].co - e.verts[0].co
    if abs(v.y) > 1e-6 and abs(v.x) < 1e-6 and abs(v.z) < 1e-6:
        e[bw] = 1.0
bm.to_mesh(body.data); bm.free()
body.modifiers.move(1, 0)
assign(body, mat_principled("Titanium", hex_rgb("#d9cfd4"), rough=0.28, metal=1.0))
glassf = applied_cube("FrontGlass", (0, -D / 2 - 0.0002, 0), (W / 2 - 0.0006, 0.0003, H / 2 - 0.0006))
gb = glassf.modifiers.new("Corners", "BEVEL"); gb.width = 0.0085; gb.segments = 12; gb.limit_method = "ANGLE"; gb.angle_limit = math.radians(80)
gb.affect = "EDGES"; smooth(glassf)
assign(glassf, mat_principled("BlackGlass", hex_rgb("#050407"), rough=0.05, coat=1.0, spec=0.8))
SW, SH = 0.0668, 0.0668 / (1170 / 2532)
scr = plane_xz("Screen", SW, SH, origin_bottom=False)
scr.location = (0, -D / 2 - 0.0007, 0)
first = os.path.join(ASSETS, "website", "aiub_mobile_browse_capture.mp4")
mask_path = os.path.join(ASSETS, "website", "screen_mask.png")
if not os.path.exists(mask_path):
    from PIL import Image, ImageDraw
    mk = Image.new("L", (585, 1266), 0); ImageDraw.Draw(mk).rounded_rectangle((0, 0, 584, 1265), radius=70, fill=255); mk.save(mask_path)
m = bpy.data.materials.new("ScreenMat"); m.use_nodes = True; nt = m.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
uv = nt.nodes.new("ShaderNodeTexCoord")
tex = nt.nodes.new("ShaderNodeTexImage"); img = bpy.data.images.load(first); img.source = "MOVIE"; tex.image = img
tex.image_user.frame_duration = F; tex.image_user.frame_start = 1; tex.image_user.use_auto_refresh = True
tex.extension = "CLIP"; tex.interpolation = "Cubic"
mt = nt.nodes.new("ShaderNodeTexImage"); mt.image = bpy.data.images.load(mask_path); mt.image.colorspace_settings.name = "Non-Color"
nt.links.new(uv.outputs["UV"], tex.inputs["Vector"]); nt.links.new(uv.outputs["UV"], mt.inputs["Vector"])
em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = 1.55
nt.links.new(tex.outputs["Color"], em.inputs["Color"])
gl = nt.nodes.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = 0.04
fr = nt.nodes.new("ShaderNodeFresnel"); fr.inputs["IOR"].default_value = 1.5
mix_g = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(fr.outputs[0], mix_g.inputs[0])
nt.links.new(em.outputs[0], mix_g.inputs[1]); nt.links.new(gl.outputs[0], mix_g.inputs[2])
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
mix_a = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(mt.outputs["Color"], mix_a.inputs[0])
nt.links.new(tr.outputs[0], mix_a.inputs[1]); nt.links.new(mix_g.outputs[0], mix_a.inputs[2])
out = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(mix_a.outputs[0], out.inputs["Surface"])
assign(scr, m)
tex.image_user.frame_offset = 0
for o in (body, glassf, scr):
    o.parent = phone
phone.location = (0.035, 0, 0.0)

cam, tgt = camera(loc=(0, -0.52, 0.02), target=(0.0, 0, 0.0), lens=55, fstop=2.8, focus=phone)
# phone turns to face camera and floats
anim(phone, "rotation_euler", [(1, (math.radians(8), math.radians(-6), math.radians(28))), (46, (math.radians(2), math.radians(-1), math.radians(6))),
                                 (F, (math.radians(0), 0, math.radians(-4)))])
anim(phone, "location", [(1, (0.05, 0.02, -0.012)), (F, (0.035, -0.04, 0.004))])
anim(cam, "location", [(1, (-0.025, -0.43, 0.025)), (F, (0.0, -0.385, 0.01))])

# real products drifting in depth around the phone (bokeh foreground/background)
float_items = [("dalba_truffle_serum", 0.16, (-0.16, 0.25, -0.07)), ("illiyoon_hyaluronic_cream", 0.07, (0.20, 0.18, -0.09)),
               ("aestura_atobarrier365", 0.15, (0.26, 0.38, -0.02)), ("wellage_blue_ampoule", 0.10, (-0.135, -0.18, -0.075)),
               ("dermafactory_niacinamide", 0.08, (0.135, -0.16, 0.035))]
for i, (k, h, loc) in enumerate(float_items):
    ob = product_card(k, h, loc=loc, track=cam, emit=0.25)
    anim(ob, "location", [(1, loc), (F, (loc[0] + (0.01 if i % 2 else -0.01), loc[1], loc[2] + 0.025))], interp="LINEAR")

area_light("Key", (-0.6, -0.6, 0.6), (0, 0, 0), size=0.8, energy=22, color=(1.0, 0.96, 0.94))
area_light("Rim", (0.5, 0.4, 0.3), (0, 0, 0), size=0.4, energy=14, color=BRAND["dew"][:3])
area_light("RimL", (-0.5, 0.4, 0.2), (0, 0, 0), size=0.4, energy=10, color=BRAND["petal"][:3])
# moving reflection strip across the glass
strip = area_light("Glint", (-0.5, -0.45, 0.25), (0, 0, 0), size=0.02, size_y=0.6, energy=20)
anim(strip, "location", [(20, (-0.45, -0.45, 0.25)), (80, (0.45, -0.45, 0.25))])

finish(sc, args, "06_Website_Showcase")
