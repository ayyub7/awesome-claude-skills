"""AIUB commercial — shared Blender helpers (materials, lights, rigs, product cards).

Every scene script imports this module. Run scenes with:
    /opt/bvenv/bin/python scripts/scene_0X_*.py [--preview] [--frames a:b] [--still N]

Brand tokens come from the live aiub.uz stylesheet (app.css):
    milk #f7f3f6  porcelain #efe8f1  plum #2c2333  petal #ebc6d3
    dew #cfe3eb   jade #8fb3a0      rose #d2447a  rose-ink #a82d5d
"""
import bpy, math, os, sys, json
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")
PRODUCTS = os.path.join(ASSETS, "products")
BUILD = os.environ.get("AIUB_BUILD", "/home/user/aiub_build")
FPS = 24


def hex_rgb(h, a=1.0):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, a)


BRAND = {k: hex_rgb(v) for k, v in dict(
    milk="#f7f3f6", porcelain="#efe8f1", plum="#2c2333", plum2="#54475d", petal="#ebc6d3",
    dew="#cfe3eb", jade="#8fb3a0", rose="#d2447a", rose_ink="#a82d5d", white="#ffffff").items()}


# ----------------------------------------------------------------------------- args
def parse_args():
    argv = sys.argv[1:]
    a = dict(preview=False, frames=None, still=None, res=None, samples=None, out=None, save=True)
    i = 0
    while i < len(argv):
        k = argv[i]
        if k == "--preview": a["preview"] = True
        elif k == "--frames": s, e = argv[i + 1].split(":"); a["frames"] = (int(s), int(e)); i += 1
        elif k == "--still": a["still"] = int(argv[i + 1]); i += 1
        elif k == "--res": a["res"] = int(argv[i + 1]); i += 1
        elif k == "--samples": a["samples"] = int(argv[i + 1]); i += 1
        elif k == "--out": a["out"] = argv[i + 1]; i += 1
        elif k == "--nosave": a["save"] = False
        i += 1
    return a


# ----------------------------------------------------------------------------- scene
def new_scene(name, frames, res_y=1080, samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.name = name
    sc.frame_start, sc.frame_end = 1, frames
    sc.render.fps = FPS
    sc.render.engine = "CYCLES"
    cy = sc.cycles
    cy.device = "CPU"
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.04
    cy.use_light_tree = True
    cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    cy.denoising_prefilter = "ACCURATE"
    cy.diffuse_bounces = 3
    cy.use_denoising = True
    cy.denoiser = "OPENIMAGEDENOISE"
    cy.max_bounces = 6
    cy.glossy_bounces = 3
    cy.transmission_bounces = 6
    cy.transparent_max_bounces = 12
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.blur_glossy = 1.0
    sc.render.use_persistent_data = True
    sc.cycles.texture_limit_render = "2048"
    sc.render.resolution_x = int(res_y * 16 / 9)
    sc.render.resolution_y = res_y
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.4
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.compression = 15
    w = bpy.data.worlds.new("World"); sc.world = w
    if ENGINE == "EEVEE":
        use_eevee(sc)
    return sc


ENGINE = os.environ.get("AIUB_ENGINE", "CYCLES").upper()


def use_eevee(sc, samples=48):
    """EEVEE (runs on Mesa llvmpipe here): ray-traced reflections/refraction, soft shadows."""
    sc.render.engine = "BLENDER_EEVEE"
    ee = sc.eevee
    ee.taa_render_samples = samples
    for k, v in dict(use_raytracing=True, use_shadows=True, shadow_ray_count=2, shadow_step_count=8,
                     use_gtao=True, gtao_distance=0.2, use_volumetric_shadows=True,
                     volumetric_tile_size="8", volumetric_samples=48, use_bloom=False,
                     fast_gi_method="GLOBAL_ILLUMINATION", use_fast_gi=True).items():
        if hasattr(ee, k):
            try: setattr(ee, k, v)
            except Exception as e: print("eevee opt", k, e)
    ro = getattr(ee, "ray_tracing_options", None)
    if ro is not None:
        for k, v in dict(resolution_scale="1", use_denoise=True, screen_trace_quality=0.6).items():
            try: setattr(ro, k, v)
            except Exception as e: print("rt opt", k, e)
    if hasattr(ee, "ray_tracing_method"):
        ee.ray_tracing_method = "SCREEN"


def world_color(color, strength=1.0):
    w = bpy.context.scene.world
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes.get("Background") or nt.nodes.new("ShaderNodeBackground")
    out = nt.nodes.get("World Output") or nt.nodes.new("ShaderNodeOutputWorld")
    bg.inputs[0].default_value = color
    bg.inputs[1].default_value = strength
    nt.links.new(bg.outputs[0], out.inputs[0])
    return bg


def world_volume(density=0.02, color=(1, 1, 1, 1), anisotropy=0.3):
    """Thin global fog so light beams read as volumetric shafts."""
    w = bpy.context.scene.world
    nt = w.node_tree
    out = nt.nodes.get("World Output")
    v = nt.nodes.new("ShaderNodeVolumePrincipled")
    v.inputs["Density"].default_value = density
    v.inputs["Color"].default_value = color
    v.inputs["Anisotropy"].default_value = anisotropy
    nt.links.new(v.outputs[0], out.inputs["Volume"])
    bpy.context.scene.cycles.volume_bounces = 1
    return v


# ----------------------------------------------------------------------------- materials
def _mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree


def mat_principled(name, color, rough=0.4, metal=0.0, spec=0.5, coat=0.0, sheen=0.0, emission=None, estr=0.0):
    m, nt = _mat(name)
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Specular IOR Level"].default_value = spec
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Sheen Weight"].default_value = sheen
    if emission is not None:
        p.inputs["Emission Color"].default_value = emission
        p.inputs["Emission Strength"].default_value = estr
    return m


def mat_glass(name, color=(1, 1, 1, 1), rough=0.0, ior=1.45):
    m, nt = _mat(name)
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = rough
    p.inputs["Transmission Weight"].default_value = 1.0
    p.inputs["IOR"].default_value = ior
    for k, v in (("use_raytrace_refraction", True), ("surface_render_method", "DITHERED")):
        if hasattr(m, k): setattr(m, k, v)
    if hasattr(m, "use_screen_refraction"): m.use_screen_refraction = True
    return m


def mat_water(name="Water", tint=(1, 1, 1, 1)):
    return mat_glass(name, tint, rough=0.0, ior=1.333)


def mat_emission(name, color, strength=5.0):
    m, nt = _mat(name)
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = color; e.inputs[1].default_value = strength
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(e.outputs[0], o.inputs[0])
    return m


def mat_image(name, path, rough=0.35, emit=0.0, spec=0.5, alpha=True, extension="CLIP", seq_frames=None, coat=0.0):
    """Image-textured material. emit>0 adds a little self-illumination so photographed
    labels stay readable regardless of scene lighting. seq_frames -> image sequence."""
    m, nt = _mat(name)
    p = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(path, check_existing=True)
    if seq_frames:
        img.source = "MOVIE" if path.lower().endswith((".mp4", ".mov")) else "SEQUENCE"
        t.image_user.frame_duration = seq_frames
        t.image_user.frame_start = 1
        t.image_user.use_auto_refresh = True
        t.image_user.use_cyclic = False
    t.image = img
    t.extension = extension
    t.interpolation = "Cubic"
    nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rough
    p.inputs["Specular IOR Level"].default_value = spec
    p.inputs["Coat Weight"].default_value = coat
    if emit > 0:
        nt.links.new(t.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = emit
    if alpha:
        nt.links.new(t.outputs["Alpha"], p.inputs["Alpha"])
        if hasattr(m, "surface_render_method"): m.surface_render_method = "DITHERED"
    return m, t


def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


# ----------------------------------------------------------------------------- geometry
def smooth(obj, subdiv=0):
    for f in obj.data.polygons:
        f.use_smooth = True
    if subdiv:
        md = obj.modifiers.new("Subd", "SUBSURF"); md.levels = subdiv; md.render_levels = subdiv
    return obj


def plane_xz(name, w, h, origin_bottom=True):
    """Vertical quad in the XZ plane facing -Y (towards a camera placed at -Y)."""
    z0 = 0 if origin_bottom else -h / 2
    verts = [(-w / 2, 0, z0), (w / 2, 0, z0), (w / 2, 0, z0 + h), (-w / 2, 0, z0 + h)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, l in enumerate(me.loops):
        uv.data[i].uv = [(0, 0), (1, 0), (1, 1), (0, 1)][l.vertex_index]
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def product_card(key, height, loc=(0, 0, 0), track=None, emit=0.55, rough=0.3, name=None):
    """A real AIUB catalog photo (alpha cut-out) on a vertical card, scaled to `height` metres.
    Optional `track` object keeps it facing the camera (Z-locked) so it never reveals its edge."""
    path = os.path.join(PRODUCTS, key + ".png")
    img = bpy.data.images.load(path, check_existing=True)
    w = height * img.size[0] / img.size[1]
    ob = plane_xz(name or ("P_" + key), w, height)
    # cut-outs carry ~2% transparent padding: sink the card so the product sits on its surface
    for v in ob.data.vertices:
        v.co.z -= height * 0.019
    mat, _ = mat_image("M_" + key, path, rough=rough, emit=emit, spec=0.6, coat=0.15)
    assign(ob, mat)
    ob.location = loc
    ob.visible_shadow = True
    if track is not None:
        c = ob.constraints.new("LOCKED_TRACK")
        c.target = track; c.track_axis = "TRACK_NEGATIVE_Y"; c.lock_axis = "LOCK_Z"
    return ob


def add_mesh(kind, name, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    fn = dict(cube=bpy.ops.mesh.primitive_cube_add, sphere=bpy.ops.mesh.primitive_uv_sphere_add,
              ico=bpy.ops.mesh.primitive_ico_sphere_add, cyl=bpy.ops.mesh.primitive_cylinder_add,
              plane=bpy.ops.mesh.primitive_plane_add, torus=bpy.ops.mesh.primitive_torus_add)[kind]
    fn(location=loc, rotation=rot, **kw)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = scale
    return ob


def bevel(ob, width=0.02, seg=4):
    md = ob.modifiers.new("Bevel", "BEVEL"); md.width = width; md.segments = seg; md.limit_method = "ANGLE"
    return ob


def plinth(name, radius, height, loc, mat, bev=0.01):
    ob = add_mesh("cyl", name, loc=(loc[0], loc[1], loc[2] + height / 2), vertices=96, radius=radius, depth=height)
    bevel(ob, bev, 4); smooth(ob)
    ob.modifiers.new("WN", "WEIGHTED_NORMAL")
    return assign(ob, mat)


def cyclorama(name, mat, width=30, depth=20, height=12, radius=3.0, y_back=6.0):
    """Seamless studio backdrop: floor sweeping up into a back wall."""
    import bmesh
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    seg = 16
    # profile in (y, z): flat floor, quarter-circle sweep, vertical wall
    prof = [(-depth, 0.0), (y_back - radius, 0.0)]
    for i in range(1, seg + 1):
        a = (math.pi / 2) * i / seg
        prof.append((y_back - radius + radius * math.sin(a), radius - radius * math.cos(a)))
    prof.append((y_back, height))
    rows = []
    for x in (-width / 2, width / 2):
        rows.append([bm.verts.new((x, y, z)) for (y, z) in prof])
    for i in range(len(prof) - 1):
        bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    smooth(ob)
    return assign(ob, mat)


def droplet(name, loc, r=0.02, mat=None, squash=0.92):
    ob = add_mesh("sphere", name, loc=loc, segments=32, ring_count=16, radius=r)
    smooth(ob); ob.scale = (1, 1, squash)
    if mat: assign(ob, mat)
    return ob


# ----------------------------------------------------------------------------- lights & camera
def area_light(name, loc, target=(0, 0, 0), size=2.0, size_y=None, energy=500, color=(1, 1, 1), shape="RECTANGLE", spread=None):
    ld = bpy.data.lights.new(name, "AREA"); ld.energy = energy; ld.color = color; ld.shape = shape
    ld.size = size
    if size_y: ld.size_y = size_y
    if spread is not None: ld.spread = spread
    ob = bpy.data.objects.new(name, ld); bpy.context.collection.objects.link(ob); ob.location = loc
    look_at(ob, target)
    return ob


def spot_light(name, loc, target, energy=1000, angle=30, blend=0.4, color=(1, 1, 1), radius=0.05):
    ld = bpy.data.lights.new(name, "SPOT"); ld.energy = energy; ld.spot_size = math.radians(angle)
    ld.spot_blend = blend; ld.color = color; ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld); bpy.context.collection.objects.link(ob); ob.location = loc
    look_at(ob, target)
    return ob


def point_light(name, loc, energy=100, color=(1, 1, 1), radius=0.1):
    ld = bpy.data.lights.new(name, "POINT"); ld.energy = energy; ld.color = color; ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld); bpy.context.collection.objects.link(ob); ob.location = loc
    return ob


def look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(name="Cam", loc=(0, -5, 1), target=(0, 0, 0.5), lens=50, fstop=2.8, focus=None, sensor=36):
    cd = bpy.data.cameras.new(name); cd.lens = lens; cd.sensor_width = sensor
    cam = bpy.data.objects.new(name, cd); bpy.context.collection.objects.link(cam)
    cam.location = loc
    bpy.context.scene.camera = cam
    tgt = bpy.data.objects.new(name + "_Target", None); bpy.context.collection.objects.link(tgt)
    tgt.location = target
    c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    cd.dof.use_dof = fstop is not None
    if fstop:
        cd.dof.aperture_fstop = fstop
        cd.dof.focus_object = focus if focus is not None else tgt
    return cam, tgt


# ----------------------------------------------------------------------------- animation
def key(ob, path, frame, value, interp="BEZIER", ease="AUTO", index=-1):
    if isinstance(value, (tuple, list)):
        setattr(ob, path, value) if not path.startswith("[") else None
    attr = ob
    parts = path.split(".")
    for p in parts[:-1]:
        attr = getattr(attr, p)
    setattr(attr, parts[-1], value)
    attr.keyframe_insert(parts[-1], frame=frame, index=index)
    ad = ob.animation_data if hasattr(ob, "animation_data") else None
    return ad


def set_interp(idblock, interp="BEZIER", easing="AUTO", handle="AUTO_CLAMPED"):
    ad = idblock.animation_data
    if not ad or not ad.action:
        return
    for fc in _fcurves(ad.action):
        for kp in fc.keyframe_points:
            kp.interpolation = interp
            kp.easing = easing
            kp.handle_left_type = handle; kp.handle_right_type = handle


def _fcurves(action):
    """Blender 5 uses layered actions; collect F-curves from all channelbags."""
    out = []
    if hasattr(action, "fcurves") and len(getattr(action, "fcurves", [])):
        return list(action.fcurves)
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for cb in getattr(strip, "channelbags", []):
                out.extend(cb.fcurves)
    return out


def linear(idblock):
    set_interp(idblock, "LINEAR")


def anim(ob, path, keys, interp="BEZIER"):
    """keys: list of (frame, value). Sets property and inserts keyframes (smooth by default)."""
    parts = path.split(".")
    tgt = ob
    for p in parts[:-1]:
        tgt = getattr(tgt, p)
    for f, v in keys:
        setattr(tgt, parts[-1], v)
        tgt.keyframe_insert(parts[-1], frame=f)
    owner = ob if hasattr(ob, "animation_data") else None
    if owner is not None:
        set_interp(owner, interp)


# ----------------------------------------------------------------------------- render
def finish(sc, args, scene_dir_name):
    if args.get("samples"): sc.cycles.samples = args["samples"]
    if args.get("res"):
        sc.render.resolution_y = args["res"]; sc.render.resolution_x = int(args["res"] * 16 / 9)
    if args.get("samples") and ENGINE == "EEVEE": sc.eevee.taa_render_samples = args["samples"]
    if args["preview"]:
        sc.cycles.samples = min(sc.cycles.samples, 16)
        sc.eevee.taa_render_samples = min(sc.eevee.taa_render_samples, 16)
        sc.render.resolution_percentage = 50
    blend_dir = os.path.join(ROOT, "blender"); os.makedirs(blend_dir, exist_ok=True)
    if args["save"]:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(blend_dir, scene_dir_name + ".blend"), compress=True,
                                    relative_remap=True)
    out = args["out"] or os.path.join(BUILD, "renders", scene_dir_name)
    os.makedirs(out, exist_ok=True)
    if args["still"] is not None:
        sc.frame_set(args["still"])
        sc.render.filepath = os.path.join(out, "still_%04d.png" % args["still"])
        bpy.ops.render.render(write_still=True)
        print("WROTE", sc.render.filepath)
        return
    if args["frames"]:
        sc.frame_start, sc.frame_end = args["frames"]
    sc.render.filepath = os.path.join(out, "f_")
    sc.render.use_overwrite = False
    sc.render.use_placeholder = True
    bpy.ops.render.render(animation=True)


# ----------------------------------------------------------------------------- lathe / glassware
def lathe(name, profile, segments=64, cap_top=False, cap_bottom=True):
    """Revolve a (radius, z) profile around Z. Returns a smooth-shaded object."""
    import bmesh
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    rings = []
    for (r, z) in profile:
        ring = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(segments):
            a, b = rings[j][i], rings[j][(i + 1) % segments]
            c, d = rings[j + 1][(i + 1) % segments], rings[j + 1][i]
            bm.faces.new((a, b, c, d))
    if cap_bottom and profile[0][0] > 0:
        bm.faces.new(list(reversed(rings[0])))
    if cap_top and profile[-1][0] > 0:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    return smooth(ob)


def dropper_bottle(name, loc, height=0.10, radius=0.022, liquid=None, glass=None, collar=None, bulb=None, fill=0.7):
    """Generic unbranded laboratory dropper bottle (glass body, serum, gold collar, rubber bulb)."""
    h, r = height, radius
    body_h = h * 0.62
    prof = [(0.0, 0), (r * 0.92, 0), (r, r * 0.12), (r, body_h * 0.82), (r * 0.86, body_h * 0.95),
            (r * 0.45, body_h * 1.03), (r * 0.36, body_h * 1.08), (r * 0.36, body_h * 1.13)]
    body = lathe(name + "_glass", prof, 64, cap_top=False)
    sol = body.modifiers.new("Solid", "SOLIDIFY"); sol.thickness = r * 0.07
    if glass: assign(body, glass)
    parts = [body]
    if liquid:
        lh = body_h * 0.82 * fill
        lp = [(0.0, r * 0.06), (r * 0.9, r * 0.08), (r * 0.9, lh), (0.0, lh)]
        liq = lathe(name + "_serum", lp, 64, cap_top=False, cap_bottom=False)
        assign(liq, liquid); parts.append(liq)
    c0 = body_h * 1.09
    if collar:
        col = lathe(name + "_collar", [(0, c0), (r * 0.5, c0), (r * 0.5, c0 + h * 0.10), (r * 0.42, c0 + h * 0.105), (0, c0 + h * 0.105)], 64)
        bevel(col, r * 0.03, 3); assign(col, collar); parts.append(col)
    if bulb:
        b0 = c0 + h * 0.10
        bp = [(0, b0), (r * 0.34, b0), (r * 0.34, b0 + h * 0.08), (r * 0.30, b0 + h * 0.14), (r * 0.22, b0 + h * 0.20),
              (r * 0.10, b0 + h * 0.235), (0, b0 + h * 0.24)]
        bu = lathe(name + "_bulb", bp, 48); assign(bu, bulb); parts.append(bu)
    for p in parts:
        p.location = loc
    return parts


# ----------------------------------------------------------------------------- AIUB parcel
def mat_kraft(name="Kraft"):
    m, nt = _mat(name)
    p = nt.nodes["Principled BSDF"]
    n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 180; n.inputs["Detail"].default_value = 8
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = hex_rgb("#9c7550"); ramp.color_ramp.elements[1].color = hex_rgb("#b89069")
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    b = nt.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = 0.08
    nt.links.new(n.outputs["Fac"], b.inputs["Height"]); nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    p.inputs["Roughness"].default_value = 0.78
    return m


def open_box(name, w, d, h, mat, t=0.004):
    """Open-top box (base) built from a cube with the top face removed + solidify."""
    import bmesh
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= w; v.co.y *= d; v.co.z = (v.co.z + 0.5) * h
    top = [f for f in bm.faces if f.normal.z > 0.9]
    bmesh.ops.delete(bm, geom=top, context="FACES")
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    s = ob.modifiers.new("Solid", "SOLIDIFY"); s.thickness = t; s.offset = -1
    bevel(ob, t * 0.4, 2)
    return assign(ob, mat)


def tissue(name, w, d, z, color, seed=1):
    """Crumpled tissue paper sheet (subdivided plane + clouds displacement)."""
    ob = add_mesh("plane", name, loc=(0, 0, z))
    ob.scale = (w / 2, d / 2, 1)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.subdivide(number_cuts=60); bpy.ops.object.mode_set(mode="OBJECT")
    tex = bpy.data.textures.new(name + "_tx", "CLOUDS"); tex.noise_scale = 0.11; tex.noise_depth = 2
    tex.noise_basis = "VORONOI_F2" if seed % 2 else "BLENDER_ORIGINAL"
    dm = ob.modifiers.new("Crumple", "DISPLACE"); dm.texture = tex; dm.strength = 0.011; dm.mid_level = 0.5
    smooth(ob)
    m = mat_principled(name + "_m", color, rough=0.55, sheen=0.6)
    m.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.15
    return assign(ob, m)


def flat_product(key, length, loc, rot_z=0.0, emit=0.12, lift=0.008):
    """Real product photo lying flat (face up) — flat-lay style. `length` = product height in metres."""
    ob = product_card(key, length, loc=(0, 0, 0), emit=emit, rough=0.3)
    for v in ob.data.vertices:          # centre the card on its origin
        v.co.z -= length / 2
    ob.rotation_euler = (math.radians(-90), 0, rot_z)   # card normal -Y -> +Z
    ob.location = (loc[0], loc[1], loc[2] + lift)
    return ob


def aiub_parcel(w=0.34, d=0.25, h=0.11, lid_h=0.045):
    kraft = mat_kraft()
    base = open_box("BoxBase", w, d, h, kraft)
    lid = open_box("BoxLid", w + 0.012, d + 0.012, lid_h, kraft)
    lid.rotation_euler = (math.pi, 0, 0)          # flip: open side down
    lid_root = bpy.data.objects.new("LidRoot", None); bpy.context.collection.objects.link(lid_root)
    lid.parent = lid_root; lid.location = (0, 0, lid_h)
    stick = plane_xz("Sticker", 0.13, 0.13, origin_bottom=False)
    sm, _ = mat_image("StickerMat", os.path.join(ASSETS, "brand", "aiub_sticker.png"), rough=0.35, emit=0.08, coat=0.4)
    assign(stick, sm)
    stick.rotation_euler = (math.radians(-90), 0, 0); stick.parent = lid_root; stick.location = (0, 0, lid_h + 0.0012)
    return base, lid_root, kraft
