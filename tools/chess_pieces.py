"""The chess set of Dessert Chess: real chess shapes cast like candles, vanilla and dark chocolate, with melted glaze running down.
Renders src/img/ch-<side><piece>.webp. Needs Blender's Python package:  pip install bpy;  then  python tools/chess_pieces.py [pieces] [out folder]"""
import math, os, random, sys
import bpy
from mathutils import Vector, noise

WHAT = sys.argv[1].split(",") if len(sys.argv) > 1 else [s + p for s in "wb" for p in "PNBRQK"]
OUT = sys.argv[2] if len(sys.argv) > 2 else "src/img"
SAMPLES = int(os.environ.get("SAMPLES", 96))

# colours (linear light is worked out by Blender from these sRGB values)
LOOK = {"w": {"wax": "#FBE6CD", "deep": "#F0A05A", "glaze": "#C9742B", "pearl": "#D9A441", "cream": "#FFF6E6"},
        "b": {"wax": "#5A2E1C", "deep": "#B0421E", "glaze": "#F2DFC6", "pearl": "#D9A441", "cream": "#F6E8D6"}}

def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]

def wax(name, colour, deep, depth=0.12, rough=0.3, bump=0.05, metal=0, through=.6):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links; p = n["Principled BSDF"]
    p.inputs["Base Color"].default_value = rgb(colour); p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal
    if not metal:
        d = rgb(deep); p.inputs["Subsurface Weight"].default_value = through; p.inputs["Subsurface Radius"].default_value = [.5 + d[0] * .5, .28 + d[1] * .5, .16 + d[2] * .5]; p.inputs["Subsurface Scale"].default_value = depth
        p.inputs["Coat Weight"].default_value = 0.35; p.inputs["Coat Roughness"].default_value = 0.22
        t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = 5; t.inputs["Detail"].default_value = 3
        b = n.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump * 4; b.inputs["Distance"].default_value = 0.03
        l.new(t.outputs["Fac"], b.inputs["Height"]); l.new(b.outputs["Normal"], p.inputs["Normal"])
    return m

def mesh(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(mat)
    for f in me.polygons: f.use_smooth = smooth
    return o

def spline(points, per=8):
    """smooth curve through (r, z) points; a point given twice stays a sharp corner"""
    out = []
    P = [points[0]] + points + [points[-1]]
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        if b == c: continue
        for k in range(per):
            t = k / per
            out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return out + [points[-1]]

RING = 180
def lathe(name, curve, mat, grow=None):
    v, f = [], []
    for i, (r, z) in enumerate(curve):
        for k in range(RING):
            a = 2 * math.pi * k / RING; q = max(0, r) + (grow(i, a) if grow else 0)
            v.append((q * math.cos(a), q * math.sin(a), z))
    for i in range(len(curve) - 1):
        for k in range(RING):
            j = (k + 1) % RING; f.append((i * RING + k, i * RING + j, (i + 1) * RING + j, (i + 1) * RING + k))
    return mesh(name, v, f, mat)

def glaze(curve, start, base, reach, mat, seed, thick=0.035):
    """melted glaze: a skin over the curve from `start` down to a different height at every angle, thicker at its tips"""
    rnd = random.Random(seed); n = rnd.randint(7, 9)
    runs = [((i + rnd.uniform(-.25, .25)) * 2 * math.pi / n, base + reach * rnd.random() ** 1.3, rnd.uniform(.13, .2)) for i in range(n)]
    line = [p for p in curve if p[1] <= start][::-1] if curve[0][1] < curve[-1][1] else [p for p in curve if p[1] <= start]
    # length along the curve
    s = [0]
    for a, b in zip(line, line[1:]): s.append(s[-1] + math.dist(a, b))
    def low(a):
        best = base * 0.55
        for c, length, w in runs:
            d = abs((a - c + math.pi) % (2 * math.pi) - math.pi)
            best = max(best, base * 0.55 + (length - base * 0.55) * max(0, 1 - (d / (w * 1.9)) ** 2) ** 0.5)
        return best
    def grow(i, a):
        left = low(a) - s[i]
        if left <= 0: return -0.02
        k = min(1, left / 0.07)
        return thick * math.sqrt(1 - (1 - k) ** 2) * (1 + 0.55 * math.exp(-((left - 0.09) / 0.07) ** 2)) - 0.004
    # finer steps, so the tips are round
    fine = []
    for a, b in zip(line, line[1:]):
        m = max(1, int(math.dist(a, b) / 0.012)); fine += [(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m) for k in range(m)]
    line = fine; s = [0]
    for a, b in zip(line, line[1:]): s.append(s[-1] + math.dist(a, b))
    o = lathe("glaze", line, mat, grow); m = o.modifiers.new("s", "SMOOTH"); m.iterations = 10; m.factor = .5
    return o

def ball(r, at, mat, squash=1, name="ball"):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=at); o = bpy.context.object; o.name = name; o.scale.z = squash
    o.data.materials.append(mat); bpy.ops.object.shade_smooth(); return o

def swirl(r, h, at, mat, lobes=7, turn=2.2):
    """a piped cream rosette"""
    v, f, rows, ring = [], [], 40, 84
    for i in range(rows + 1):
        t = i / rows; q = r * (1 - t) ** 0.75 * (1 + 0.25 * math.sin(math.pi * t))
        for k in range(ring):
            a = 2 * math.pi * k / ring; w = 1 + 0.2 * math.cos(lobes * a + turn * t * math.pi * 2) * (1 - t * .5)
            v.append((at[0] + q * w * math.cos(a), at[1] + q * w * math.sin(a), at[2] + h * t))
    for i in range(rows):
        for k in range(ring): j = (k + 1) % ring; f.append((i * ring + k, i * ring + j, (i + 1) * ring + j, (i + 1) * ring + k))
    return mesh("swirl", v, f, mat)

def soften(o, size=0.02, steps=8):
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new("r", "REMESH"); m.mode = "VOXEL"; m.voxel_size = size; m.use_smooth_shade = True
    m = o.modifiers.new("s", "SMOOTH"); m.iterations = steps; m.factor = 0.5

def join(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]; bpy.ops.object.join(); return bpy.context.object

# the turned foot every piece stands on, r and z; wide and heavy, as in a tournament set
FOOT = [(0, 0), (0.40, 0), (0.455, .02), (.47, .07), (.455, .125), (.42, .15), (.42, .15), (.40, .165), (.405, .20), (.385, .24), (.34, .265), (.34, .265)]

def pool(mat, seed):
    """wax that ran down and set around the foot"""
    r0 = [0.0, .40, .47, .5, .5]; z = [.045, .045, .038, .016, 0]
    def grow(i, a): return 0 if i == 0 else 0.055 * noise.noise(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, seed))) * (i / 4) * 2
    return lathe("pool", list(zip(r0, z)), mat, grow)

def horse(mat, cream, eye):
    side = [(-.13, 0), (-.20, .16), (-.17, .34), (-.09, .47), (-.16, .50), (-.31, .44), (-.40, .43), (-.455, .49), (-.45, .57), (-.36, .67), (-.28, .79), (-.20, .90), (-.115, .965), (-.09, 1.06), (-.02, .985), (.08, .95), (.20, .83), (.28, .66), (.305, .46), (.28, .24), (.27, 0)]
    pts = side + side[:1]; ring = []
    P = [side[-1]] + side + side[:2]
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(6):
            t = k / 6; ring.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    cu = bpy.data.curves.new("h", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = .085; cu.bevel_depth = .07; cu.bevel_resolution = 5; cu.offset = -.055
    s = cu.splines.new("POLY"); s.points.add(len(ring) - 1); s.use_cyclic_u = True
    for q, (x, y) in zip(s.points, ring): q.co = (x, y, 0, 1)
    o = bpy.data.objects.new("horse", cu); bpy.context.collection.objects.link(o); o.rotation_euler.x = math.pi / 2
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH"); bpy.ops.object.transform_apply(rotation=True); o = bpy.context.object
    for v in o.data.vertices: # wide neck, narrow nose
        x, z = v.co.x, v.co.z; v.co.y *= 1.55 - .75 * min(1, max(0, z / .55)) + (.25 if -.22 < x < .12 and .58 < z < .84 else 0) - (.12 if x < -.3 else 0)
    parts = [o]
    for y in (-1, 1):
        parts.append(ball(.13, (-.035, y * .085, .66), mat, 1.15)); parts.append(ball(.06, (-.38, y * .075, .56), mat, .9))
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=.055, radius2=.008, depth=.2, location=(-.045, y * .085, 1.02), rotation=(y * -.18, -.15, 0)); e = bpy.context.object; e.data.materials.append(mat); parts.append(e)
        parts.append(ball(.045, (-.2, y * .125, .80), mat, .7))
    o = join(parts); o.data.materials.clear(); o.data.materials.append(mat); soften(o, .016, 5)
    for y in (-1, 1):
        ball(.032, (-.185, y * .146, .765), eye); ball(.017, (-.425, y * .118, .545), eye)
    # the mane: piped cream, from the ears down the neck
    for i in range(8):
        t = i / 7; a = 1.35 - t * 1.75; x = .02 + .33 * math.sin(.15 + t * 1.5); z = 1.0 - .74 * t
        c = ball(.098, (x, 0, z), cream, .72); c.scale = (1.15, 1.25, .66); c.rotation_euler = (0, -a + .5, 0)
        for y in (-1, 1): d = ball(.06, (x - .02, y * .075, z - .02), cream); d.scale = (1.2, 1, .7); d.rotation_euler = (0, -a + .5, 0)
    return o

def build(code):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    side, kind = code[0], code[1]; look = LOOK[side]
    body = wax("wax", look["wax"], look["deep"], .14 if side == "w" else .06, .3 if side == "w" else .24)
    skin = wax("skin", look["wax"], look["deep"], .05, .3 if side == "w" else .24, through=.15) # thin layers of the same wax
    drip = wax("glaze", look["glaze"], look["deep"] if side == "w" else "#E8B77A", .05, .14, .015, through=.25)
    cream = wax("cream", look["cream"], "#F0A05A", .05, .3, .01, through=.25); pearl = wax("pearl", look["pearl"], "", rough=.2, metal=1)
    berry = wax("berry", "#A8182F" if side == "w" else "#C4264A", "#C4264A", .06, .15, .02)
    seed = ord(kind) + (7 if side == "b" else 0)
    pool(skin, seed)
    top = {"P": .92, "R": 1.18, "N": 1.38, "B": 1.46, "Q": 1.62, "K": 1.78}[kind]
    if kind == "P":
        c = spline(FOOT + [(.25, .33), (.185, .45), (.165, .55), (.165, .55), (.25, .575), (.265, .60), (.24, .625), (.16, .64), (.16, .64), (.235, .70), (.262, .79), (.235, .89), (.15, .965), (.0, 1.0)]); lathe("body", c, body)
        glaze(c, 1.0, .30, .22, drip, seed); swirl(.10, .15, (0, 0, .99), cream); top = 1.14
    if kind == "R":
        c = spline(FOOT + [(.31, .36), (.275, .55), (.27, .72), (.27, .72), (.34, .76), (.355, .80), (.33, .83), (.33, .83), (.335, .86), (.37, .93), (.375, 1.0), (.375, 1.0), (.375, 1.03), (.36, 1.045), (.36, 1.045), (.0, 1.045)]); lathe("body", c, body)
        glaze(c, .80, .16, .30, drip, seed)
        for i in range(6): # battlements
            a = i * math.pi / 3 + .26; bpy.ops.mesh.primitive_cube_add(size=1, location=(.305 * math.cos(a), .305 * math.sin(a), 1.09), rotation=(0, 0, a)); b = bpy.context.object; b.scale = (.13, .215, .19); b.data.materials.append(body); m = b.modifiers.new("b", "BEVEL"); m.width = .035; m.segments = 5; bpy.ops.object.shade_smooth()
        swirl(.21, .2, (0, 0, 1.03), cream, 8); ball(.055, (0, 0, 1.245), berry); top = 1.30
    if kind == "B":
        c = spline(FOOT + [(.26, .36), (.19, .52), (.155, .70), (.15, .78), (.15, .78), (.26, .805), (.275, .835), (.25, .865), (.17, .88), (.17, .88), (.20, .90), (.205, .92), (.16, .94), (.16, .94), (.235, 1.02), (.255, 1.11), (.225, 1.23), (.14, 1.35), (.06, 1.41), (0, 1.42)]); b = lathe("body", c, body)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(-.17, -.12, 1.27), rotation=(0, .72, .6)); k = bpy.context.object; k.scale = (.5, .9, .035); k.hide_render = True
        m = b.modifiers.new("cut", "BOOLEAN"); m.object = k; m.operation = "DIFFERENCE"
        glaze(c, .875, .36, .32, drip, seed); ball(.062, (0, 0, 1.46), pearl); top = 1.52
    if kind in "QK":
        h = 0 if kind == "Q" else .1
        c = spline(FOOT + [(.275, .38), (.205, .56), (.165, .78), (.16, .90 + h), (.16, .90 + h), (.275, .925 + h), (.295, .955 + h), (.27, .985 + h), (.18, 1.0 + h), (.18, 1.0 + h), (.215, 1.02 + h), (.22, 1.045 + h), (.17, 1.065 + h), (.17, 1.065 + h), (.20, 1.17 + h), (.285, 1.34 + h), (.285, 1.34 + h), (.27, 1.36 + h), (.22, 1.35 + h), (.22, 1.35 + h), (.18, 1.39 + h), (.0, 1.42 + h)]); lathe("body", c, body)
        glaze(c, 1.0 + h, .42, .40, drip, seed)
        if kind == "Q": # a coronet of piped points with a berry in the middle
            for i in range(9): a = i * 2 * math.pi / 9; swirl(.066, .15, (.245 * math.cos(a), .245 * math.sin(a), 1.33), cream, 6); 
            for i in range(9): a = i * 2 * math.pi / 9; ball(.021, (.245 * math.cos(a), .245 * math.sin(a), 1.485), pearl)
            swirl(.15, .12, (0, 0, 1.38), cream, 8); ball(.1, (0, 0, 1.53), berry); top = 1.64
        else: # the cross, on a dome of glaze
            ball(.215, (0, 0, 1.45), drip, .62)
            for i in range(12): a = i * 2 * math.pi / 12; ball(.032, (.275 * math.cos(a), .275 * math.sin(a), 1.455), pearl)
            half = [(.075, 0), (.045, .115), (.05, .13), (.145, .095), (.145, .245), (.05, .21), (.045, .225), (.075, .335)]
            cu = bpy.data.curves.new("x", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = .03; cu.bevel_depth = .022; cu.bevel_resolution = 4; pts = half + [(-x, y) for x, y in half[::-1]]
            q = cu.splines.new("POLY"); q.points.add(len(pts) - 1); q.use_cyclic_u = True
            for a, (x, y) in zip(q.points, pts): a.co = (x, y, 0, 1)
            cu.materials.append(pearl); k = bpy.data.objects.new("x", cu); bpy.context.collection.objects.link(k); k.rotation_euler.x = math.pi / 2; k.location.z = 1.56; top = 1.88
    if kind == "N":
        c = spline(FOOT + [(.335, .30), (.335, .33), (.30, .365), (.0, .40)]); lathe("body", c, body)
        o = horse(body, cream, pearl)
        for q in list(bpy.context.scene.objects):
            if q.name.startswith(("horse", "ball")): q.location.z += .30
        glaze(c, .355, .16, .24, drip, seed); top = 1.42
    if kind != "N": glaze(c, {"P": .55, "R": .70, "B": .76}.get(kind, .88), .34, .75, skin, seed + 50, .02)
    # camera, a little from above, and the light of a window with a warm lamp behind for the glow through the wax
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 2.16; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    tilt = math.radians(57); aim = Vector((0, 0, .80)); co.location = aim + Vector((0, -math.sin(tilt), math.cos(tilt))) * 8; co.rotation_euler = (tilt, 0, 0)
    def lamp(at, size, power, colour):
        l = bpy.data.lights.new("l", "AREA"); l.size = size; l.energy = power; l.color = rgb(colour)[:3]; o = bpy.data.objects.new("l", l); sc.collection.objects.link(o); o.location = at; o.rotation_euler = (aim - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    lamp((-3.2, -3.0, 4.6), 2.6, 270, "#FFF6EA"); lamp((3.4, -1.6, 2.2), 2.2, 80, "#FFE9D2"); lamp((1.8, 3.2, 2.6), 1.8, 300, "#FFD9A6")
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = rgb("#F7EBDD"); w.node_tree.nodes["Background"].inputs[1].default_value = .55
    sc.render.engine = "CYCLES"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"; sc.render.resolution_x = 340; sc.render.resolution_y = 480; sc.render.image_settings.file_format = "WEBP"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.quality = 88
    sc.render.filepath = os.path.join(OUT, f"ch-{code}.webp"); bpy.ops.render.render(write_still=True)

for code in WHAT: build(code)
