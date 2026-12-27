"""Everything in the room, measured from photos of the real one.

The window wall is at -x, the desk wall at -z, the guitar and the head of the bed at +z, the door at +x.
"""
from mathutils import noise

from kit import *

HALF_X, HALF_Z, HEIGHT = 1.55, 1.75, 2.8

WALL = material("wall", image="wall.jpg", roughness=0.8, relief="wall-relief.jpg", relief_strength=0.25)
CEILING = material("ceiling", "#E9E7E6", roughness=0.95)
TILES = material("tiles", image="tiles.png", gloss="tiles-gloss.jpg")
SKIRTING = material("skirting", "#C9C7BE", roughness=0.12)
WHITE = material("white-plastic", "#EDEBE4", roughness=0.35)
FRAME = material("window-frame", "#DAD9D4", roughness=0.4)
DARK_METAL = material("dark-metal", "#2B2623", roughness=0.4, metallic=0.3)
STEEL = material("steel", "#1C1C1D", roughness=0.42, metallic=0.3)
CHROME = material("chrome", "#C6C5C1", roughness=0.18, metallic=0.7)
PLASTIC = material("plastic", "#19191A", roughness=0.45)
OAK = material("oak", image="oak.jpg", roughness=0.45, relief="wood-relief.jpg", relief_strength=0.6)
DARK_WOOD = material("dark-wood", image="dark-wood.jpg", roughness=0.4, relief="wood-relief.jpg", relief_strength=0.6)
CARVED_WOOD = material("carved-wood", image="carved-wood.jpg", roughness=0.22)
MAPLE = material("maple", image="maple.jpg", roughness=0.3)
PAPER = material("paper", "#F4F1EA", roughness=0.85)
IVORY = material("ivory", "#E9E3D2", roughness=0.4)
SCREEN = material("screen", "#0B0B0B", roughness=0.2)
BULB = material("bulb", "#FFFFFF", roughness=0.4)

DESK_TOP = material("desk-top", "#CFCDC6", roughness=0.25)
LAPTOP_BLACK = material("laptop", "#222224", roughness=0.5)
LAPTOP_DARK = material("laptop-dark", "#141415", roughness=0.42)
KEY = material("key", "#1E1E20", roughness=0.6)
CABINET = material("cabinet", "#B5662A", roughness=0.38)
CABINET_LIGHT = material("cabinet-handle", "#D9A45F", roughness=0.3)
CABINET_TRIM = material("cabinet-trim", "#241D1B", roughness=0.4)
FOLDER = material("folder", "#1D8A4A", roughness=0.32)
TUMBLER = material("tumbler", "#D9CBDD", roughness=0.18)
PINK = material("pink", "#EE93AE", roughness=0.3)
FAN_BLUE = material("fan-blue", "#58B4D6", roughness=0.25)
GLOW_BLUE = material("sticker-blue", "#1F5E8C", roughness=0.35)

SHEET = material("sheet", image="sheet.jpg", roughness=0.78, relief="weave-relief.jpg", relief_strength=2.0)
FLEECE = material("fleece", image="fleece.png", roughness=0.98, relief="fleece-relief.jpg", relief_strength=0.22)
CURTAIN = material("curtain", image="curtain.png", roughness=0.55)
LINING = material("curtain-lining", "#EDEBE6", roughness=0.8)
SHUTTER = material("shutter", image="shutter.png", roughness=0.3)
BLACK_CLOTH = material("black-cloth", image="black-cloth.jpg", roughness=0.9, relief="weave-relief.jpg", relief_strength=2.4)
TOWEL = material("towel", image="towel.jpg", roughness=0.98, relief="fleece-relief.jpg", relief_strength=0.25)
TOTE = material("tote", image="tote.png", roughness=0.9)
CANVAS = material("canvas", "#E3DBC8", roughness=0.9)

CV_PAGE = material("cv-page", image="cv.jpg", roughness=0.8)
PICTURES = material("pictures", image="pictures.png", roughness=0.35)
BADGES = material("badges", image="badges.png", roughness=0.25)
STICKERS = material("stickers", image="stickers.png", roughness=0.35)
CLOCK_FACE = material("clock-face", image="clock.png", roughness=0.3)
TAPE = material("tape", "#DDD2AE", roughness=0.4)
GUITAR_BLACK = material("guitar-black", "#0D0D0E", roughness=0.13)
PHONE = material("phone", "#0E0F11", roughness=0.08)

for cloth in (CURTAIN, LINING, BLACK_CLOTH, TOWEL, TOTE, CANVAS, SHUTTER):
    cloth.use_backface_culling = False


def surface(name, columns, rows, point, mat, group, uv_scale=1.0, unit_uvs=False):
    """A sheet of quads through point(u, v), with u and v running from 0 to 1. Faces look along +normal of (u, v)."""
    spots = [at(*point(column / columns, row / rows)) for row in range(rows + 1) for column in range(columns + 1)]
    obj = build_grid(name, columns, rows, spots)
    mesh = obj.data
    finish(obj, mat, uv_scale=uv_scale, smooth=True)
    if unit_uvs:
        layer = mesh.uv_layers["UVMap"].data
        for face in mesh.polygons:
            for loop in face.loop_indices:
                index = mesh.loops[loop].vertex_index
                layer[loop].uv = ((index % (columns + 1)) / columns, (index // (columns + 1)) / rows)
    return register(obj, group)


def ease(value):
    value = min(1.0, max(0.0, value))
    return value * value * (3 - 2 * value)


def moulded_panel(group, name, size, panels, depth, mat, position, turn_y=0.0):
    """A front pressed from one sheet, with raised mouldings, so there are no joints for light to leak into.

    Panels are (x, y, width, height) measured from the middle of the sheet.
    """
    width, height = size

    def relief(x, y):
        level = 0.0
        for px, py, w, h in panels:
            inside = min(w / 2 - abs(x - px), h / 2 - abs(y - py))
            level = max(level, ease(inside / 0.008) * 0.55 - ease((inside - 0.014) / 0.007) * 0.45 + ease((inside - 0.026) / 0.009) * 0.75)
        edge = min(width / 2 - abs(x), height / 2 - abs(y))
        return depth * level - 0.006 * (1 - ease(edge / 0.006))

    def point(u, v):
        x, y = (u - 0.5) * width, (v - 0.5) * height
        return (x, y, relief(x, y))
    first = count(group)
    surface(name, max(8, round(width / 0.0042)), max(8, round(height / 0.0042)), point, mat, group)
    place(group, first, position, turn_y=turn_y)


def wrinkle(x, y, scale=1.0, seed=0.0):
    """Ridged noise: long sharp creases with calm cloth in between, roughly -1 to 1."""
    value, weight = 0.0, 1.0
    for octave in range(4):
        size = scale * 2 ** octave
        value += weight * (1 - 2.4 * abs(noise.noise(Vector((x * size, y * size * 0.55, seed + octave * 7.3)))))
        weight *= 0.5
    return value / 1.875


def scatter_folds(clusters, seed):
    """Creases as single strokes: each one runs a little way, bends, and dies out.

    A cluster is (x, y, spread, amount, (shortest, longest), height, direction); without a direction its folds
    fan out from the middle, the way cloth radiates from whatever presses on it.
    """
    dice = random.Random(seed)
    strokes = []
    for cx, cy, spread, amount, (shortest, longest), height, direction in clusters:
        for _ in range(amount):
            around = dice.uniform(0, 2 * math.pi)
            reach = spread * math.sqrt(dice.random())
            heading = around + dice.gauss(0, 0.25) if direction is None else direction + dice.gauss(0, 0.32)
            size = dice.uniform(0.45, 1.0)
            strokes.append((cx + math.cos(around) * reach, cy + math.sin(around) * reach, math.cos(heading), math.sin(heading),
                            dice.uniform(shortest, longest), 0.007 + 0.012 * size, height * size, dice.uniform(-1.1, 1.1)))

    def lift(x, y):
        total = 0.0
        for px, py, dx, dy, length, width, height, bend in strokes:
            s = (x - px) * dx + (y - py) * dy
            if not 0 < s < length:
                continue
            t = (y - py) * dx - (x - px) * dy - bend * s * s
            if abs(t) > 4 * width:
                continue
            fade = math.sin(math.pi * (s / length) ** 0.7) ** 0.8
            # A sharp crest with a shallow dip on its lee side
            total += height * fade * (math.exp(-(t / width) ** 2) - 0.4 * math.exp(-((t - 1.9 * width) / (1.3 * width)) ** 2))
        return total
    return lift


def ring_surface(name, columns, rows, point, mat, group, uv_scale=1.0):
    """Like surface(), but u goes all the way round and meets itself."""
    spots = [at(*point(column / columns, row / rows)) for row in range(rows + 1) for column in range(columns)]
    return register(finish(build_grid(name, columns, rows, spots, closed=True), mat, uv_scale=uv_scale, smooth=True), group)


def follow(knots, t):
    """Smoothly reads a table of (t, value, value, ...) rows."""
    for low, high in zip(knots, knots[1:]):
        if t <= high[0]:
            blend = ease((t - low[0]) / (high[0] - low[0]))
            return [a + (b - a) * blend for a, b in zip(low[1:], high[1:])]
    return list(knots[-1][1:])


# ---------------------------------------------------------------- shell

WINDOW = {"near": 0.0, "far": 0.8, "bottom": 0.72, "top": 2.06}


def build_shell():
    x, z, h = HALF_X, HALF_Z, HEIGHT
    quad("shell", [(-x, 0, z), (x, 0, z), (x, 0, -z), (-x, 0, -z)], TILES, uv_scale=1.0)
    quad("shell", [(-x, h, -z), (x, h, -z), (x, h, z), (-x, h, z)], CEILING)
    quad("shell", [(-x, 0, -z), (x, 0, -z), (x, h, -z), (-x, h, -z)], WALL, uv_scale=2)
    quad("shell", [(x, 0, -z), (x, 0, z), (x, h, z), (x, h, -z)], WALL, uv_scale=2)
    quad("shell", [(x, 0, z), (-x, 0, z), (-x, h, z), (x, h, z)], WALL, uv_scale=2)

    near, far, bottom, top = WINDOW.values()
    for z0, z1, y0, y1 in ((far, z, 0, h), (-z, near, 0, h), (near, far, 0, bottom), (near, far, top, h)):
        quad("shell", [(-x, y0, z1), (-x, y0, z0), (-x, y1, z0), (-x, y1, z1)], WALL, uv_scale=2)
    deep = -x - 0.14
    quad("shell", [(-x, bottom, far), (deep, bottom, far), (deep, top, far), (-x, top, far)], WHITE)
    quad("shell", [(-x, bottom, near), (deep, bottom, near), (deep, top, near), (-x, top, near)][::-1], WHITE)
    quad("shell", [(-x, top, near), (deep, top, near), (deep, top, far), (-x, top, far)][::-1], WHITE)
    quad("shell", [(-x, bottom, far), (deep, bottom, far), (deep, bottom, near), (-x, bottom, near)][::-1], WHITE)

    tall, thick = 0.1, 0.009
    box("shell", (2 * x, tall, thick), (0, tall / 2, -z + thick / 2), SKIRTING)
    box("shell", (2 * x, tall, thick), (0, tall / 2, z - thick / 2), SKIRTING)
    box("shell", (thick, tall, 2 * z), (-x + thick / 2, tall / 2, 0), SKIRTING)
    box("shell", (thick, tall, 2 * z), (x - thick / 2, tall / 2, 0), SKIRTING)


def build_window():
    """A shutter of PVC panels in a dark frame, swung open to the outside."""
    near, far, bottom, top = WINDOW.values()
    height, middle = top - bottom, (near + far) / 2
    edge = -HALF_X - 0.1
    for z in (near + 0.015, far - 0.015):
        box("static", (0.05, height, 0.03), (edge, bottom + height / 2, z), FRAME, bevel=0.003)
    for y in (bottom + 0.015, top - 0.015):
        box("static", (0.05, 0.03, far - near - 0.06), (edge, y, middle), FRAME, bevel=0.003)

    first = count("static")
    width, tall = 0.7, height - 0.08
    quad("static", [(0, 0, 0.012), (width, 0, 0.012), (width, tall, 0.012), (0, tall, 0.012)], SHUTTER, cell(0, 0, 1, 1))
    quad("static", [(width, 0, -0.012), (0, 0, -0.012), (0, tall, -0.012), (width, tall, -0.012)], SHUTTER, cell(0, 0, 1, 1))
    for x in (0.018, width - 0.018):
        box("static", (0.036, tall, 0.034), (x, tall / 2, 0), DARK_METAL, bevel=0.003)
    for y in (0.018, tall - 0.018):
        box("static", (width - 0.074, 0.036, 0.034), (width / 2, y, 0), DARK_METAL, bevel=0.003)
    box("static", (0.05, 0.016, 0.014), (width - 0.03, tall * 0.54, 0.024), CHROME, bevel=0.003)
    tube("static", [(width - 0.06, tall * 0.4, 0.02), (width - 0.06, tall * 0.41, 0.05), (width - 0.06, tall * 0.47, 0.05), (width - 0.06, tall * 0.48, 0.02)],
         0.007, CABINET_LIGHT)
    # Hinged on the side towards the bed, about two thirds open
    place("static", first, (edge - 0.03, bottom + 0.04, far - 0.03), turn_y=math.radians(152))

    # Curtain rail, and the curtain pushed all the way to one side
    box("static", (0.03, 0.035, far - near + 0.3), (-HALF_X + 0.05, top + 0.1, middle + 0.05), WHITE, bevel=0.004)

    def drape(z0, z1, depth, folds, sway):
        def point(u, v):
            drop = 1 - v
            gather = 0.72 + 0.28 * min(1, drop * 2.2)
            center = (z0 + z1) / 2
            fold = math.sin(u * math.pi * folds) * depth * (0.55 + 0.6 * drop) + math.sin(u * 17 + drop * 3) * 0.004
            return (-HALF_X + 0.075 + fold, 0.42 + v * (top + 0.085 - 0.42), center + (u - 0.5) * (z1 - z0) * gather + math.sin(drop * 3 + u * 2) * sway)
        return point

    surface("curtain", 120, 24, drape(far + 0.14, far - 0.1, 0.03, 11, 0.012), CURTAIN, "curtain", unit_uvs=True)
    surface("lining", 40, 24, drape(far - 0.09, far - 0.16, 0.014, 5, 0.01), LINING, "curtain", uv_scale=0.4)


def build_air_conditioner():
    first = count("static")
    width, height, depth = 0.8, 0.28, 0.2
    profile = [(0, 0.02), (0, height), (depth * 0.78, height), (depth * 0.93, height * 0.95), (depth, height * 0.8), (depth, height * 0.34), (depth * 0.84, height * 0.12),
               (depth * 0.5, 0.0), (0.03, 0.0)]
    n = len(profile)
    mesh = bpy.data.meshes.new("ac")
    mesh.from_pydata([at(-width / 2, y, z) for z, y in profile] + [at(width / 2, y, z) for z, y in profile], [],
                     [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    body = bpy.data.objects.new("ac", mesh)
    scene.collection.objects.link(body)
    bpy.context.view_layer.objects.active = body
    body.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    register(finish(body, WHITE, bevel=0.008), "static")
    box("static", (width - 0.09, 0.012, 0.075), (-0.02, 0.026, depth * 0.72), PLASTIC, tilt_x=math.radians(28))
    for blade in range(2):
        box("static", ((width - 0.12) / 2, 0.006, 0.055), (-0.02 + (blade - 0.5) * (width - 0.1) / 2, 0.014, depth * 0.8), WHITE, tilt_x=math.radians(40), bevel=0.001)
    box("static", (width - 0.004, 0.003, 0.004), (0, height * 0.36, depth - 0.0005), FRAME)
    box("static", (0.17, 0.085, 0.001), (-0.26, height * 0.62, depth + 0.0005), GLOW_BLUE)
    box("static", (0.15, 0.03, 0.0012), (-0.26, height * 0.66, depth + 0.0008), PAPER)
    box("static", (0.05, 0.016, 0.001), (width / 2 - 0.09, height * 0.24, depth * 0.95), PLASTIC, tilt_x=math.radians(-18))
    place("static", first, (-HALF_X + 0.001, 2.26, 0.86), turn_y=math.pi / 2)
    pipe = -HALF_X + 0.018
    tube("static", [(pipe, 2.36, 0.46), (pipe, 2.38, 0.3), (pipe, 2.34, 0.02), (pipe, 2.2, -0.05), (pipe, 1.96, -0.05)], 0.011, WHITE)
    tube("static", [(pipe, 2.8, -0.075), (pipe, 2.4, -0.075), (pipe, 1.96, -0.075)], 0.007, WHITE)
    box("static", (0.05, 0.12, 0.075), (-HALF_X + 0.026, 1.92, -0.06), WHITE, bevel=0.006)


# ---------------------------------------------------------------- desk wall

def build_desk():
    cx, z0, z1, top = -1.07, -1.72, -1.2, 0.72
    width = 0.84
    middle, depth = (z0 + z1) / 2, z1 - z0
    box("static", (width, 0.03, depth), (cx, top - 0.015, middle), STEEL, bevel=0.003)
    box("static", (width - 0.05, 0.0025, depth - 0.05), (cx, top + 0.0008, middle), DESK_TOP, bevel=0.0008)
    for side in (-1, 1):
        x = cx + side * (width / 2 - 0.025)
        # Z-shaped side frames
        box("static", (0.03, 0.03, depth - 0.02), (x, top - 0.05, middle), STEEL, bevel=0.002)
        box("static", (0.03, 0.03, depth), (x, 0.015, middle), STEEL, bevel=0.002)
        slope = math.atan2(depth - 0.06, top - 0.08)
        box("static", (0.028, math.hypot(depth - 0.06, top - 0.08), 0.03), (x, (top - 0.05) / 2 + 0.008, middle), STEEL, tilt_x=-slope, bevel=0.002)
    box("static", (width - 0.08, 0.03, 0.022), (cx, top - 0.1, z0 + 0.03), STEEL)

    # Mouse on its mat
    box("static", (0.2, 0.002, 0.17), (cx + 0.29, top + 0.003, z1 - 0.11), BLACK_CLOTH)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1)
    mouse = bpy.context.object
    for vertex in mouse.data.vertices:
        vertex.co = Vector((vertex.co.x * 0.029, vertex.co.y * 0.05, max(0, vertex.co.z) * 0.034))
    mouse.matrix_world = Matrix.Translation(at(cx + 0.26, top + 0.004, z1 - 0.1)) @ Matrix.Rotation(0.2, 4, "Z")
    register(finish(mouse, PLASTIC, smooth=True), "static")

    # Tumbler with a pink lid
    spot = (cx + 0.345, top + 0.002, z0 + 0.2)
    lathe_up("static", [(0.0, 0.0), (0.029, 0.0), (0.031, 0.004), (0.038, 0.15), (0.0385, 0.158)], spot, TUMBLER)
    lathe_up("static", [(0.041, 0.15), (0.0425, 0.153), (0.0425, 0.168), (0.04, 0.171), (0.02, 0.173), (0.0, 0.173)], spot, PINK)

    # Webcam
    first = count("static")
    box("static", (0.034, 0.04, 0.03), (0, 0.02, 0), IVORY, bevel=0.005)
    cylinder("static", 0.007, 0.03, (0, 0.05, 0), IVORY, segments=14)
    lathe("static", [(0.0, 0.016), (0.012, 0.016), (0.014, 0.018), (0.025, 0.018), (0.029, 0.012), (0.029, -0.008), (0.022, -0.016)], (0, 0.085, 0), IVORY)
    lathe("static", [(0.0, 0.021), (0.007, 0.0195), (0.012, 0.0165)], (0, 0.085, 0), PLASTIC)
    place("static", first, (cx - 0.33, top + 0.002, z1 - 0.13), turn_y=0.35)

    # Earphones, coiled
    points = []
    for step in range(46):
        angle = step * 0.52
        radius = 0.03 + 0.007 * math.sin(step * 1.7)
        points.append((cx + 0.33 + math.cos(angle) * radius * 1.35, top + 0.006 + 0.004 * (step / 46) + 0.002 * math.sin(step * 2.3), z1 - 0.045 + math.sin(angle) * radius * 0.62))
    tube("static", points, 0.0011, IVORY, segments=6)
    for bud in ((cx + 0.27, top + 0.009, z1 - 0.035), (cx + 0.285, top + 0.009, z1 - 0.06)):
        tube("static", [points[-1], ((points[-1][0] + bud[0]) / 2, top + 0.012, bud[2]), bud], 0.001, IVORY, segments=6)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.007)
        obj = bpy.context.object
        obj.matrix_world = Matrix.Translation(at(*bud)) @ Matrix.Diagonal((1.3, 1, 0.9, 1))
        register(finish(obj, IVORY, smooth=True), "static")

    # Cables, tied up under the desk
    tube("static", [(cx + 0.2, top + 0.012, -1.5), (cx + 0.24, top + 0.006, -1.62), (cx + 0.2, top + 0.004, -1.71), (cx + 0.2, 0.6, -1.735), (cx + 0.1, 0.5, -1.735), (cx + 0.36, 0.42, -1.735),
                    (cx + 0.42, 0.7, -1.735)], 0.0026, PLASTIC)
    tube("static", [(cx - 0.33, top + 0.02, -1.67), (cx - 0.33, 0.6, -1.735), (cx - 0.1, 0.52, -1.735), (cx + 0.1, 0.5, -1.732), (cx + 0.33, 0.58, -1.735), (cx + 0.33, top + 0.01, -1.72)], 0.0022, PLASTIC)


# Mirrored in RoomScene.jsx, where the project screenshots are laid over the display.
LAPTOP = (-1.08, 0.723, -1.42)
LID_LEAN = math.radians(-20)


def build_laptop():
    """Proportions of an Ideapad 320: 378 x 260 mm, thick bezels, number pad, wide touchpad."""
    first = count("portfolio")
    box("portfolio", (0.378, 0.017, 0.26), (0, 0.0105, 0), LAPTOP_BLACK, bevel=0.004)
    box("portfolio", (0.35, 0.0008, 0.112), (0, 0.0192, -0.052), LAPTOP_DARK)
    pitch, key_z = 0.0183, -0.1
    for row in range(6):
        for column in range(19):
            if row == 5 and 4 <= column <= 8:
                continue
            depth = 0.0105 if row == 0 else 0.0158
            box("portfolio", (0.0158, 0.0022, depth), ((column - 9) * pitch, 0.0206, key_z + row * pitch + (0.002 if row == 0 else 0)), KEY)
    box("portfolio", (pitch * 5 - 0.0025, 0.0022, 0.0158), ((6 - 9) * pitch, 0.0206, key_z + 5 * pitch), KEY)
    box("portfolio", (0.106, 0.0006, 0.062), (-0.03, 0.0192, 0.066), LAPTOP_DARK, bevel=0.0002)
    # Two stickers on the palm rest: a corner cut from the drawer's sticker sheet each
    for center, width, height, (u0, v0, u1, v1) in (((0.135, 0.079), 0.062, 0.022, (288, 128, 508, 224)), ((-0.145, 0.082), 0.05, 0.022, (26, 34, 212, 120))):
        a, b, y = width / 2, height / 2, 0.01945
        uvs = [(u0 / 1024, 1 - v1 / 384), (u1 / 1024, 1 - v1 / 384), (u1 / 1024, 1 - v0 / 384), (u0 / 1024, 1 - v0 / 384)]
        quad("portfolio", [(center[0] - a, y, center[1] + b), (center[0] + a, y, center[1] + b), (center[0] + a, y, center[1] - b), (center[0] - a, y, center[1] - b)], STICKERS, uvs)
    place("portfolio", first, LAPTOP)

    lid = count("portfolio")
    box("portfolio", (0.378, 0.252, 0.0075), (0, 0.126, -0.004), LAPTOP_BLACK, bevel=0.003)
    box("portfolio", (0.37, 0.243, 0.0012), (0, 0.127, 0.0002), LAPTOP_DARK)
    quad("portfolio", [(-0.1725, 0.034, 0.0011), (0.1725, 0.034, 0.0011), (0.1725, 0.228, 0.0011), (-0.1725, 0.228, 0.0011)], SCREEN)
    lathe("portfolio", [(0.0, 0.0012), (0.0025, 0.0011)], (0, 0.2385, 0), CHROME, segments=14)
    cylinder("portfolio", 0.0055, 0.3, (0, 0.002, -0.004), LAPTOP_DARK, axis="x", segments=14)
    place("portfolio", lid, (LAPTOP[0], LAPTOP[1] + 0.021, LAPTOP[2] - 0.124), lean_x=LID_LEAN)


def build_speakers():
    for spot, turn in (((-1.42, 0.722, -1.6), 0.12), ((-0.76, 0.722, -1.62), -0.1)):
        first = count("music")
        box("music", (0.11, 0.255, 0.15), (0, 0.1295, 0), PLASTIC, bevel=0.005)
        box("music", (0.098, 0.238, 0.006), (0, 0.13, 0.076), BLACK_CLOTH, bevel=0.0025)
        lathe("music", [(0.038, 0.0), (0.0375, 0.0016), (0.034, 0.0012), (0.018, 0.0006), (0.0, 0.0008)], (0, 0.09, 0.0795), LAPTOP_DARK)
        lathe("music", [(0.018, 0.0), (0.0175, 0.0014), (0.0, 0.001)], (0, 0.185, 0.0795), LAPTOP_DARK)
        cylinder("music", 0.0045, 0.004, (0.034, 0.024, 0.08), CHROME, axis="z", segments=14)
        for foot in (-0.04, 0.04):
            box("music", (0.02, 0.003, 0.12), (foot, 0.0015, 0), LAPTOP_DARK)
        place("music", first, spot, turn_y=turn)
    # The charger that always ends up on top of the right speaker
    box("static", (0.075, 0.026, 0.042), (-0.755, 0.722 + 0.271, -1.625), PLASTIC, bevel=0.005, turn_y=0.12)


def build_cabinet():
    """Plastic drawer cabinet in caramel and black, with moulded panels."""
    x, width, z0, z1 = -0.41, 0.42, -1.735, -1.34
    front, middle, depth = z1, (z0 + z1) / 2, z1 - z0
    levels = [(0.03, 0.3), (0.325, 0.75), (0.775, 0.93)]
    for bottom, top in levels:
        height, center = top - bottom, (top + bottom) / 2
        box("static", (width, height, depth), (x, center, middle), CABINET, bevel=0.006)
        if height < 0.3:
            panels = [(0, 0, width - 0.06, height - 0.05)]
        else:
            panels = [(0, height / 2 - 0.075, width - 0.06, 0.11), (0, 0, width - 0.06, 0.1), (0, 0.075 - height / 2, width - 0.06, 0.11)]
        moulded_panel("static", "cabinet front", (width, height), panels, 0.008, CABINET, (x, center, front + 0.0062))
    for y in (0.015, 0.3125, 0.7625, 0.945):
        box("static", (width + 0.012, 0.03 if y < 0.9 else 0.034, depth + 0.012), (x, y, middle), CABINET_TRIM, bevel=0.005)
    box("static", (0.22, 0.026, 0.006), (x + 0.02, 0.5375, front + 0.015), CABINET_TRIM, bevel=0.002)
    lathe("static", [(0.0, 0.007), (0.02, 0.0065), (0.028, 0.004), (0.031, 0.0)], (x + 0.01, 0.5375, front + 0.0165), CABINET_TRIM)
    for y in (0.8525, 0.165):
        tube("static", [(x - 0.045, y, front + 0.008), (x - 0.04, y - 0.003, front + 0.034), (x + 0.04, y - 0.003, front + 0.034), (x + 0.045, y, front + 0.008)], 0.0055, CABINET_LIGHT)
    tube("static", [(x - 0.145, 0.585, front + 0.004), (x - 0.145, 0.58, front + 0.034), (x - 0.145, 0.495, front + 0.034), (x - 0.145, 0.49, front + 0.004)], 0.007, CABINET_LIGHT)
    for spot in ((x + 0.0, 0.897), (x - 0.178, 0.545)):
        lathe("static", [(0.0, 0.003), (0.006, 0.003), (0.008, 0.0)], (*spot, front + 0.0135), CHROME, segments=18)

    # Power strip and phone charger at the back
    top = 0.963
    box("static", (0.25, 0.03, 0.05), (x + 0.02, top + 0.015, z0 + 0.05), PLASTIC, bevel=0.004)
    box("static", (0.04, 0.05, 0.028), (x - 0.07, top + 0.055, z0 + 0.05), WHITE, bevel=0.005)
    tube("static", [(x - 0.07, top + 0.082, z0 + 0.05), (x - 0.05, top + 0.12, z0 + 0.06), (x + 0.03, top + 0.09, z0 + 0.09), (x + 0.09, top + 0.03, z0 + 0.1), (x + 0.16, top + 0.028, z0 + 0.08),
                    (x + 0.15, top + 0.06, z0 + 0.05)], 0.0018, WHITE)


def build_cv():
    x, top, z = -0.41, 0.963, -1.5
    box("cv", (0.37, 0.012, 0.25), (x, top + 0.006, z), FOLDER, bevel=0.003, turn_y=math.radians(1.5))
    box("cv", (0.365, 0.003, 0.245), (x + 0.004, top + 0.0142, z + 0.002), FOLDER, bevel=0.001, turn_y=math.radians(-2))
    # Landscape on the folder: the page is turned so it reads from the front
    angle = math.radians(4)
    corners = []
    for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1)):
        px, pz = sx * 0.0848, sz * 0.12
        corners.append((x + 0.03 + px * math.cos(angle) + pz * math.sin(angle), top + 0.0175, z + 0.002 - px * math.sin(angle) + pz * math.cos(angle)))
    quad("cv", corners, CV_PAGE, cell(0, 0, 1, 1))
    quad("cv", [(a - 0.004, y - 0.0009, b + 0.003) for a, y, b in corners], PAPER)


def build_side_table():
    x, z = 0.03, -1.52
    top = 0.44
    box("static", (0.4, 0.02, 0.36), (x, top - 0.01, z), CARVED_WOOD, bevel=0.007)
    box("static", (0.37, 0.018, 0.33), (x, top - 0.029, z), CARVED_WOOD, bevel=0.006)
    box("static", (0.33, 0.07, 0.29), (x, top - 0.072, z), CARVED_WOOD, bevel=0.004)
    for petal in range(9):
        lathe("static", [(0.0, 0.004), (0.01, 0.003), (0.016, 0.0)], (x - 0.12 + petal * 0.03, top - 0.072 + 0.008 * math.cos(petal * 1.57), z + 0.146), CARVED_WOOD, segments=14)
    for dx in (-1, 1):
        for dz in (-1, 1):
            tube("static", [(x + dx * 0.14, top - 0.09, z + dz * 0.12), (x + dx * 0.175, top - 0.17, z + dz * 0.155), (x + dx * 0.15, 0.16, z + dz * 0.13), (x + dx * 0.15, 0.06, z + dz * 0.13),
                            (x + dx * 0.18, 0.012, z + dz * 0.16)], 0.02, CARVED_WOOD, segments=12)


def build_fan():
    """A little desk fan shaped like an egg with a face."""
    first, first_blade = count("static"), count("blades")
    profile = [(0.0, 0.015), (0.07, 0.015), (0.105, 0.04), (0.122, 0.09), (0.12, 0.14), (0.105, 0.19), (0.082, 0.24), (0.063, 0.28), (0.048, 0.305), (0.026, 0.322), (0.0, 0.328)]
    body = lathe_up("static", profile, (0, 0, 0), FAN_BLUE, segments=48)
    for vertex in body.data.vertices:
        world = body.matrix_world @ vertex.co
        world.y *= 0.72
        vertex.co = body.matrix_world.inverted() @ world
    for side in (-1, 1):
        soft_box("static", (0.085, 0.024, 0.09), (side * 0.062, 0.012, 0.035), FAN_BLUE, power=2.6)
        lathe("static", [(0.0, 0.007), (0.012, 0.0055), (0.0165, 0.0)], (side * 0.02, 0.284, 0.044), WHITE, segments=22)
        lathe("static", [(0.0, 0.0095), (0.005, 0.0085), (0.0062, 0.006)], (side * 0.016, 0.281, 0.044), PLASTIC, segments=16)
    tube("static", [(-0.028, 0.258, 0.052), (-0.012, 0.249, 0.057), (0.012, 0.249, 0.057), (0.028, 0.258, 0.052)], 0.0016, PLASTIC, segments=6)

    hub, front = (0, 0.125), 0.082
    lathe("static", [(0.098, 0.004), (0.103, 0.0), (0.103, -0.02)], (*hub, front), WHITE)
    lathe("static", [(0.0, -0.03), (0.096, -0.03)], (*hub, front), LAPTOP_DARK)
    for blade in range(5):
        angle = blade * 2 * math.pi / 5
        points = [(0.018, angle), (0.088, angle - 0.25), (0.088, angle + 0.5), (0.05, angle + 0.75), (0.02, angle + 0.6)]
        mesh = bpy.data.meshes.new("blade")
        mesh.from_pydata([at(hub[0] + math.cos(a) * r, hub[1] + math.sin(a) * r, front - 0.018 - 0.01 * (i in (2, 3))) for i, (r, a) in enumerate(points)], [], [tuple(range(5))])
        obj = bpy.data.objects.new("blade", mesh)
        scene.collection.objects.link(obj)
        register(finish(obj, FRAME, smooth=True), "blades")
    for spoke in range(30):
        angle = spoke * 2 * math.pi / 30
        tube("static", [(hub[0] + math.cos(angle) * 0.017, hub[1] + math.sin(angle) * 0.017, front + 0.012),
                        (hub[0] + math.cos(angle + 0.22) * 0.06, hub[1] + math.sin(angle + 0.22) * 0.06, front + 0.012),
                        (hub[0] + math.cos(angle + 0.32) * 0.1, hub[1] + math.sin(angle + 0.32) * 0.1, front + 0.003)], 0.0012, WHITE, segments=4)
    lathe("static", [(0.0, 0.017), (0.012, 0.0165), (0.019, 0.013), (0.02, 0.008)], (*hub, front), WHITE)
    # Mirrored in src/room/ambient/turning.js, which spins the blades and the clock's second hand
    place("static", first, (0.03, 0.44, -1.5), turn_y=0.12)
    place("blades", first_blade, (0.03, 0.44, -1.5), turn_y=0.12)


def build_wall_fittings():
    wall = -HALF_Z
    # Socket fed by a surface conduit, with the fan's plug in it
    x = 0.12
    box("static", (0.085, 0.085, 0.035), (x, 1.25, wall + 0.0175), WHITE, bevel=0.005)
    lathe("static", [(0.0, 0.036), (0.022, 0.036), (0.024, 0.04), (0.026, 0.036)], (x, 1.25, wall), WHITE)
    cylinder("static", 0.018, 0.04, (x, 1.25, wall + 0.056), PLASTIC, axis="z", segments=20)
    tube("static", [(x - 0.004, 1.29, wall + 0.014), (x + 0.003, 1.8, wall + 0.014), (x - 0.002, 2.3, wall + 0.014), (x, 2.8, wall + 0.014)], 0.006, WHITE)
    for y in (1.45, 1.75, 2.05, 2.35, 2.65):
        box("static", (0.026, 0.01, 0.014), (x, y, wall + 0.012), WHITE, bevel=0.002)
    tube("static", [(x, 1.235, wall + 0.075), (x - 0.01, 1.15, wall + 0.06), (x - 0.05, 0.9, wall + 0.03), (x - 0.1, 0.62, wall + 0.03), (x - 0.12, 0.47, wall + 0.08), (0.03, 0.5, -1.58)], 0.0032, PLASTIC)

    # Clock, ten past eight
    first = count("static")
    radius = 0.15
    disc = lathe("static", [(0.0, 0.022), (radius - 0.012, 0.022)], (0, 0, 0), CLOCK_FACE, segments=64)
    for face in disc.data.polygons:
        for loop in face.loop_indices:
            co = disc.data.vertices[disc.data.loops[loop].vertex_index].co
            disc.data.uv_layers["UVMap"].data[loop].uv = (0.5 + co.x / (2 * radius) * 1.05, 0.5 + co.z / (2 * radius) * 1.05)
    lathe("static", [(radius - 0.013, 0.022), (radius - 0.01, 0.034), (radius, 0.034), (radius + 0.006, 0.024), (radius + 0.006, 0.0)], (0, 0, 0), WHITE, segments=64)
    for angle, length, width in ((math.radians(245), 0.075, 0.007), (math.radians(60), 0.108, 0.005)):
        hand = box("static", (width, length, 0.0015), (0, 0, 0), PLASTIC)
        hand.matrix_world = Matrix.Translation(at(math.sin(angle) * length * 0.4, math.cos(angle) * length * 0.4, 0.0255)) @ Matrix.Rotation(angle, 4, "Y")
    lathe("static", [(0.0, 0.031), (0.006, 0.0305), (0.007, 0.024)], (0, 0, 0), PLASTIC, segments=18)
    place("static", first, (-0.2, 2.2, wall + 0.001))
    box("second-hand", (0.0022, 0.135, 0.001), (0, 0.045, 0.028), material("second-hand", "#B3261E", roughness=0.4))
    place("second-hand", 0, (-0.2, 2.2, wall + 0.001))

    # Diamond-shaped air vent
    first = count("static")
    for side in range(4):
        turn = Matrix.Rotation(side * math.pi / 2, 4, "Y")
        bar = box("static", (0.25, 0.03, 0.02), (0, 0, 0), WHITE, bevel=0.003)
        bar.matrix_world = turn @ Matrix.Translation(at(0.015, 0.125, 0.01))
    box("static", (0.22, 0.22, 0.002), (0, 0, 0.002), LAPTOP_DARK)
    for bar in range(7):
        box("static", (0.22, 0.004, 0.005), (0, -0.09 + bar * 0.03, 0.006), DARK_METAL)
    place("static", first, (0.5, 2.34, wall + 0.001), tilt_z=math.pi / 4)


# ---------------------------------------------------------------- window wall

def build_drawers():
    """White five-drawer tower; the stickers on its top drawer are the skills."""
    first = count("skills")
    width, depth, height = 0.5, 0.42, 1.02
    box("skills", (width - 0.012, height, depth - 0.02), (0, height / 2, -0.008), WHITE, bevel=0.006)
    for side in (-1, 1):
        def ribs(u, v, side=side):
            y = 0.05 + v * (height - 0.1)
            wave = 0.0035 * ease(math.sin(y * 2 * math.pi / 0.04) * 1.6 + 0.5) * ease(min(u, 1 - u) * 14)
            return (side * (width / 2 - 0.0055 + wave), y, side * (0.5 - u) * (depth - 0.05) - 0.01)
        surface("ribs", 30, 230, ribs, WHITE, "skills")
    tall = 0.196
    for drawer in range(5):
        y = 0.018 + drawer * 0.2 + tall / 2
        box("skills", (width, tall - 0.006, 0.02), (0, y, depth / 2 - 0.004), WHITE, bevel=0.005)
        if drawer < 4:
            box("skills", (width - 0.04, 0.01, 0.007), (0, y + tall / 2 - 0.013, depth / 2 + 0.008), WHITE)
    a, b, y, z = width / 2 - 0.006, tall / 2 - 0.008, 0.018 + 0.8 + tall / 2, depth / 2 + 0.0065
    quad("skills", [(-a, y - b, z), (a, y - b, z), (a, y + b, z), (-a, y + b, z)], STICKERS, cell(0, 0, 1, 1))
    box("skills", (width + 0.016, 0.022, depth + 0.012), (0, height + 0.011, 0), DARK_WOOD, bevel=0.004)

    # Toiletries, lined up
    top = height + 0.022
    bottles = [
        (-0.19, [(0.0, 0.0), (0.019, 0.0), (0.02, 0.01), (0.021, 0.1), (0.018, 0.118), (0.0, 0.12)], material("mint", "#7FD0B8", roughness=0.35)),
        (-0.125, [(0.0, 0.0), (0.018, 0.0), (0.022, 0.03), (0.02, 0.075), (0.014, 0.105), (0.0, 0.11)], PLASTIC),
        (-0.05, [(0.0, 0.0), (0.028, 0.0), (0.03, 0.02), (0.03, 0.11), (0.014, 0.15), (0.014, 0.172), (0.0, 0.174)], WHITE),
        (0.02, [(0.0, 0.0), (0.028, 0.0), (0.03, 0.02), (0.029, 0.12), (0.013, 0.155), (0.013, 0.178), (0.0, 0.18)], material("gold-cap", "#E8B64A", roughness=0.35)),
        (0.085, [(0.0, 0.0), (0.016, 0.0), (0.017, 0.1), (0.007, 0.115), (0.007, 0.14), (0.011, 0.142), (0.011, 0.155), (0.0, 0.156)], TUMBLER),
        (0.145, [(0.0, 0.0), (0.03, 0.0), (0.031, 0.03), (0.032, 0.032), (0.032, 0.045), (0.0, 0.046)], IVORY),
    ]
    for x, profile, mat in bottles:
        lathe_up("skills", profile, (x, top, -0.03 + 0.02 * math.sin(x * 40)), mat, segments=28)
    place("skills", first, (-HALF_X + depth / 2 + 0.02, 0, HALF_Z - width / 2 - 0.03), turn_y=math.pi / 2)


STAND = (-1.2, 0.95)


def build_coat_stand():
    x, z = STAND
    cylinder("static", 0.014, 1.68, (x, 0.9, z), STEEL, segments=18)
    lathe_up("static", [(0.014, 1.74), (0.02, 1.75), (0.016, 1.775), (0.0, 1.785)], (x, 0, z), STEEL, segments=18)
    for leg in range(3):
        angle = leg * 2 * math.pi / 3 + 0.4
        tube("static", [(x, 0.3, z), (x + math.cos(angle) * 0.12, 0.2, z + math.sin(angle) * 0.12), (x + math.cos(angle) * 0.25, 0.012, z + math.sin(angle) * 0.25)], 0.011, STEEL)
    for ring, (height, arms) in enumerate(((1.66, 4), (1.3, 4))):
        for arm in range(arms):
            angle = arm * 2 * math.pi / arms + ring * 0.785 + 0.2
            dx, dz = math.cos(angle), math.sin(angle)
            tube("static", [(x, height - 0.03, z), (x + dx * 0.06, height - 0.02, z + dz * 0.06), (x + dx * 0.11, height + 0.05, z + dz * 0.11)], 0.007, STEEL)

    # Hoodie over the top hooks, facing the room
    first = count("static")
    build_hoodie("static")
    place("static", first, (x + 0.03, 1.66, z + 0.04), turn_y=math.pi / 2 + 0.25)

    # Backpack behind it, tote in front
    first = count("static")
    soft_box("static", (0.3, 0.42, 0.17), (0, 0.21, 0), BLACK_CLOTH)
    soft_box("static", (0.23, 0.19, 0.07), (0, 0.13, 0.085), BLACK_CLOTH)
    for side in (-1, 1):
        tube("static", [(side * 0.05, 0.4, -0.05), (side * 0.12, 0.35, -0.11), (side * 0.14, 0.2, -0.11), (side * 0.11, 0.05, -0.06)], 0.01, BLACK_CLOTH)
    place("static", first, (x - 0.1, 0.92, z + 0.12), turn_y=2.5)

    first = count("static")

    def tote_side(facing):
        def point(u, v):
            belly = math.sin(u * math.pi) * (0.012 + 0.03 * (1 - v)) + 0.004 * wrinkle(u * 2, v * 2, 1.4, facing * 5)
            across = u if facing > 0 else 1 - u
            return ((across - 0.5) * 0.3, v * 0.36, facing * belly)
        return point
    surface("tote front", 30, 36, tote_side(1), TOTE, "static", unit_uvs=True)
    surface("tote back", 30, 36, tote_side(-1), TOTE, "static", unit_uvs=True)
    for side in (-1, 1):
        tube("static", [(-0.07, 0.35, side * 0.006), (-0.055, 0.55, side * 0.01), (0, 0.68, 0), (0.055, 0.55, side * 0.01), (0.07, 0.35, side * 0.006)], 0.006, CANVAS)
    place("static", first, (x + 0.12, 0.63, z - 0.13), turn_y=math.pi / 2 - 0.35)


HOODIE_BODY = [  # distance down from the hook, half width, half depth, forward
    (0.0, 0.012, 0.01, 0.0), (0.05, 0.062, 0.045, 0.006), (0.12, 0.098, 0.068, 0.014), (0.19, 0.104, 0.07, 0.016), (0.25, 0.09, 0.056, 0.008),
    (0.29, 0.125, 0.052, 0.004), (0.345, 0.188, 0.058, 0.004), (0.42, 0.21, 0.068, 0.006), (0.58, 0.212, 0.078, 0.01), (0.74, 0.216, 0.08, 0.01),
    (0.79, 0.205, 0.072, 0.01), (0.81, 0.19, 0.066, 0.01), (0.86, 0.19, 0.066, 0.01)]
HOODIE_SLEEVE = [  # distance down from the shoulder, sideways, forward, radius
    (0.0, 0.0, 0.0, 0.006), (0.03, 0.012, 0.0, 0.043), (0.09, 0.034, 0.002, 0.055), (0.25, 0.052, 0.008, 0.053), (0.4, 0.056, 0.02, 0.05),
    (0.52, 0.052, 0.028, 0.048), (0.55, 0.05, 0.03, 0.034), (0.61, 0.049, 0.031, 0.033)]


def build_hoodie(group):
    """Hung up by its hood, facing +z, with the hook at the origin."""
    # Most folds hang straight down from the shoulders; a few pull across from the pocket
    front = scatter_folds([(0.0, 0.33, 0.2, 26, (0.18, 0.42), 0.011, math.pi / 2), (-0.12, 0.62, 0.12, 10, (0.08, 0.2), 0.007, None), (0.13, 0.55, 0.12, 9, (0.08, 0.2), 0.007, None)], 11)

    def body(u, v):
        down = 0.86 * v
        half, deep, forward = follow(HOODIE_BODY, down)
        angle = 2 * math.pi * u
        cos, sin = math.cos(angle), math.sin(angle)
        across = math.copysign(abs(cos) ** 0.8, cos)
        # Bunched tight at the hook, looser towards the neck
        bunch = 0.2 * max(0.0, 1 - down / 0.3) * math.sin(angle * 9 + 6 * down) + 0.05 * math.sin(angle * 7 + down * 5) * min(1, down * 3)
        x, z = half * across * (1 + bunch * 0.5), forward + deep * sin * (1 + bunch)
        if sin > 0:
            z += front(x, down) * min(1, sin * 3)
            # The opening of the hood, seen as a hollow
            hollow = ((x / 0.058) ** 2 + ((down - 0.15) / 0.075) ** 2)
            z -= 0.05 * ease((1.25 - hollow) / 0.5)
            # Zip
            z -= 0.006 * math.exp(-(x / 0.007) ** 2) * ease((down - 0.27) / 0.03)
        return (x, 0.012 - down - 0.05 * across ** 2 * ease((down - 0.27) / 0.08) * (1 - ease((down - 0.4) / 0.35)), max(z, -0.047))
    ring_surface("hoodie body", 150, 130, body, BLACK_CLOTH, group, uv_scale=0.35)

    for side in (-1, 1):
        def sleeve(u, v, side=side):
            down = 0.61 * v
            out, forward, radius = follow(HOODIE_SLEEVE, down)
            angle = 2 * math.pi * u
            # Cloth slides down the arm and stacks up in rings above the cuff
            stack = ease((down - 0.12) / 0.32) * (1 - ease((down - 0.535) / 0.015))
            ring = 1 - 2.2 * abs(noise.noise(Vector((math.cos(angle) * 0.9 + side, math.sin(angle) * 0.9, down * 26 + math.sin(angle + side) * 0.8))))
            rib = 0.025 * math.sin(angle * 26) if down > 0.55 else 0
            radius *= 1 + (0.05 + 0.19 * stack) * ring * (down < 0.55) + rib
            return (side * (0.17 + out) + math.cos(angle) * radius, -0.325 - down, 0.004 + forward + math.sin(angle) * radius * 0.82)
        ring_surface("sleeve", 48, 130, sleeve, BLACK_CLOTH, group, uv_scale=0.35)
        tube(group, [(side * 0.03, -0.235, 0.066), (side * 0.034, -0.33, 0.078), (side * 0.03, -0.46, 0.094)], 0.0022, IVORY, segments=6)
    tube(group, [(0, -0.285, 0.056), (0.001, -0.5, 0.082), (0, -0.83, 0.076)], 0.0026, CHROME, segments=6)


def build_badges():
    """One lanyard for every job, on the hook that faces the room."""
    x, z = STAND[0] + 0.2, STAND[1] + 0.02
    colors = ["#1F3D6B", "#C4502C", "#1E6E63", "#7A2F5B", "#2B2A28", "#2F6EA8"]
    for badge, color in enumerate(colors):
        strap = material(f"lanyard {color}", color, roughness=0.6)
        row, column = divmod(badge, 3)
        spot_z = z + 0.105 - column * 0.105
        spot_y = 1.33 - row * 0.2 - column * 0.022
        spot_x = x + 0.012 * (1 - row) + 0.004 * column
        for side in (-1, 1):
            tube("experience", [(x - 0.075, 1.72, z + side * 0.008), (x - 0.02 + 0.01 * column, 1.6, (z + spot_z) / 2 + side * 0.02), (spot_x, spot_y + 0.085, spot_z + side * 0.004)], 0.0036, strap, segments=6)
        box("experience", (0.006, 0.02, 0.012), (spot_x, spot_y + 0.075, spot_z), CHROME, bevel=0.002)
        first = count("experience")
        box("experience", (0.082, 0.124, 0.003), (0, 0, -0.0018), IVORY, bevel=0.0012)
        quad("experience", [(-0.039, -0.0585, 0), (0.039, -0.0585, 0), (0.039, 0.0585, 0), (-0.039, 0.0585, 0)], BADGES, cell(badge % 3, badge // 3, 3, 2))
        place("experience", first, (spot_x, spot_y, spot_z), turn_y=math.pi / 2 + 0.12 * math.sin(badge * 2.1), tilt_z=0.05 * math.sin(badge * 3.7))


def build_drying_rack():
    """Folded down to what is still drying: one towel and one pair of trousers."""
    x0, x1, z0, z1, top = -1.47, -1.05, 0.02, 0.66, 0.66
    for z in (z0, z1):
        tube("static", [(x0, top, z), (x1, top, z)], 0.007, CHROME)
        tube("static", [(x0 + 0.02, 0.01, z), (x1 - 0.02, top - 0.02, z)], 0.007, CHROME)
        tube("static", [(x1 - 0.02, 0.01, z), (x0 + 0.02, top - 0.02, z)], 0.007, CHROME)
        for x in (x0 + 0.02, x1 - 0.02):
            box("static", (0.05, 0.02, 0.025), (x, 0.011, z), PLASTIC, bevel=0.005)
    rods = [x0 + (x1 - x0) * (i + 0.5) / 5 for i in range(5)]
    for x in rods:
        tube("static", [(x, top, z0), (x, top, z1)], 0.0045, CHROME)

    def hang(rod, za, zb, front, back, thickness, seed):
        total = front + back

        def point(u, v):
            along = v * total
            z = za + (zb - za) * (1 - u) + 0.006 * wrinkle(u, v * 2, 1.3, seed)
            swell = 0.018 * wrinkle(u * 1.6, v * 1.2, 1.5, seed + 4)
            if along < front:
                return (rod + thickness + swell * (1 - along / front), top + 0.006 - (front - along), z)
            return (rod - thickness - swell * min(1, (along - front) * 5), top + 0.006 - (along - front), z)
        return point
    surface("towel", 34, 60, hang(rods[4], 0.4, 0.62, 0.4, 0.3, 0.007, 2), TOWEL, "static", uv_scale=0.3)
    surface("trousers", 34, 60, hang(rods[3], 0.08, 0.34, 0.46, 0.34, 0.009, 11), BLACK_CLOTH, "static", uv_scale=0.35)


def build_chair():
    """Woven armchair on a tube frame."""
    first = count("furniture")
    rope = material("rope", "#C9C4B8", roughness=0.75)
    worn = material("worn-tube", "#8C8983", roughness=0.4, metallic=0.2)
    seat, w, d = 0.41, 0.25, 0.22
    ring = [(w * (abs(math.cos(a)) ** 0.6) * math.copysign(1, math.cos(a)), seat, d * (abs(math.sin(a)) ** 0.6) * math.copysign(1, math.sin(a)))
            for a in (2 * math.pi * i / 28 for i in range(29))]
    tube("furniture", ring, 0.012, worn)
    for dx in (-1, 1):
        tube("furniture", [(dx * 0.22, seat, d * 0.8), (dx * 0.235, 0.2, d * 0.9), (dx * 0.25, 0.008, d)], 0.012, worn)
        tube("furniture", [(dx * 0.2, seat, -d * 0.8), (dx * 0.215, 0.2, -d * 0.95), (dx * 0.235, 0.008, -d * 1.15)], 0.012, worn)
        tube("furniture", [(dx * 0.235, seat, d * 0.75), (dx * 0.275, 0.52, d * 0.85), (dx * 0.29, 0.62, d * 0.5)], 0.012, worn)

    def hoop(t):
        angle = math.pi * t
        return (0.29 * math.cos(angle), 0.62 + 0.19 * math.sin(angle) ** 1.6, d * 0.5 - (d * 1.75) * math.sin(angle) ** 0.8)
    tube("furniture", [hoop(i / 24) for i in range(25)], 0.013, rope)
    for strand in range(31):
        t = 0.09 + 0.82 * strand / 30
        x, y, z = hoop(t)
        angle = math.pi * t
        foot = (0.235 * math.cos(angle), seat, d * 0.25 - d * 1.22 * math.sin(angle) ** 0.8)
        tube("furniture", [foot, ((foot[0] + x) / 2 * 1.03, (seat + y) / 2, (foot[2] + z) / 2 - 0.012), (x, y, z)], 0.0036, rope, segments=5)
    for strip in range(13):
        offset = -0.2 + strip * 0.4 / 12
        reach = d * 0.97 * (1 - abs(offset / 0.25) ** 5) ** 0.3
        points = [(offset, seat + 0.008 * (1 if (strip + i) % 2 else -1) - 0.012 * math.sin(math.pi * i / 12), -reach + 2 * reach * i / 12) for i in range(13)]
        tube("furniture", points, 0.0062, rope, segments=5)
        reach = w * 0.95
        offset *= 0.88
        points = [(-reach + 2 * reach * i / 12, seat - 0.008 * (1 if (strip + i) % 2 else -1) - 0.012 * math.sin(math.pi * i / 12), offset) for i in range(13)]
        tube("furniture", points, 0.0062, rope, segments=5)
    place("furniture", first, (-1.14, 0, -0.62), turn_y=math.radians(105))


# Frame size, position on the wall, and (left, top, width, height) in the sheet drawn by prepare-textures.mjs
PICTURE_FRAMES = [
    ((0.44, 0.44), (0.0, 0.0), (0, 0, 640, 640)),
    ((0.26, 0.32), (0.41, 0.17), (640, 0, 416, 512)),
    ((0.26, 0.32), (0.41, -0.19), (1056, 0, 416, 512)),
    ((0.26, 0.32), (-0.41, 0.12), (1472, 0, 416, 512)),
    ((0.32, 0.22), (-0.44, -0.2), (0, 640, 512, 352)),
]


def build_pictures():
    first = count("education")
    for (width, height), (x, y), (left, top, w, h) in PICTURE_FRAMES:
        wood = OAK if w == h else STEEL
        for size, dx, dy in (((width, 0.018), 0, height / 2 - 0.009), ((width, 0.018), 0, 0.009 - height / 2),
                             ((0.018, height - 0.036), width / 2 - 0.009, 0), ((0.018, height - 0.036), 0.009 - width / 2, 0)):
            box("education", (*size, 0.02), (x + dx, y + dy, 0.01), wood, bevel=0.002, turn=size[1] > size[0])
        a, b = width / 2 - 0.018, height / 2 - 0.018
        uvs = [(u / 2048, 1 - v / 1024) for u, v in ((left, top + h), (left + w, top + h), (left + w, top), (left, top))]
        quad("education", [(x - a, y - b, 0.007), (x + a, y - b, 0.007), (x + a, y + b, 0.007), (x - a, y + b, 0.007)], PICTURES, uvs)
    place("education", first, (-HALF_X + 0.001, 1.6, -0.88), turn_y=math.pi / 2)


# ---------------------------------------------------------------- bed and guitar

PHONE_SPOT = (0.4, 0.02)
BED = {"x0": -0.03, "x1": 1.53, "z0": -0.27, "z1": 1.72, "top": 0.4}


def build_bed():
    x0, x1, z0, z1, top = BED.values()
    cx, cz, width, length = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    box("furniture", (width - 0.05, 0.13, length - 0.05), (cx, 0.07, cz), IVORY, bevel=0.02)

    # Where the pillow lies, where someone slept, the edge they get up over, and the foot end
    folds = scatter_folds([(-0.03, -0.62, 0.24, 34, (0.12, 0.4), 0.012, None), (0.05, -0.05, 0.34, 40, (0.15, 0.55), 0.011, None),
                           (-0.62, 0.15, 0.3, 22, (0.15, 0.5), 0.012, 0.15), (-0.35, 0.62, 0.3, 26, (0.12, 0.45), 0.01, None), (0.2, 0.3, 0.6, 14, (0.4, 0.8), 0.009, 0.9)], 5)

    def mattress(u, v):
        """Unrolled fitted sheet: the outer rim of the grid folds down the sides."""
        def unroll(t, half):
            s = (t * 2 - 1) * (half + 0.25)
            flat, corner = half - 0.05, 0.05
            distance = abs(s) - flat
            if distance <= 0:
                return s, 0.0
            arc = corner * math.pi / 2
            if distance < arc:
                turn = distance / corner
                return math.copysign(flat + corner * math.sin(turn), s), corner * (1 - math.cos(turn))
            return math.copysign(half, s), corner + distance - arc
        px, drop_x = unroll(u, width / 2)
        pz, drop_z = unroll(v, length / 2)
        drop = min(0.27, max(drop_x, drop_z) + min(drop_x, drop_z) * 0.2)
        flatness = max(0.0, 1 - drop * 9)
        crease = 0.007 * noise.noise(Vector((px * 2.2, pz * 2.2, 4.0))) + 0.0016 * noise.noise(Vector((px * 14, pz * 14, 9.0))) + folds(px, pz)
        dip = 0.018 * math.exp(-((px - 0.1) ** 2 * 7 + (pz + 0.1) ** 2 * 1.6))
        side = 0.008 * wrinkle((px + pz) * 2.4, drop * 2, 1.6, 3.0) * min(1, drop * 8)
        return (cx + px + math.copysign(side, px) * (drop_x > 0.05), top + (crease - dip) * flatness - drop, cz - pz - math.copysign(side, pz) * (drop_z > 0.05))
    surface("sheet", 210, 260, mattress, SHEET, "furniture", uv_scale=0.5)

    build_pillow((0.72, top + 0.075, 1.42), 0.12)
    build_bolster((1.2, top + 0.105, 1.18), 0.5)
    build_folded_blanket((1.18, rest_on_bed(1.18, 0.08, 0.16) - 0.006, 0.08))


def build_pillow(position, turn):
    """A cushion whose corners pinch in and whose cover creases towards them."""
    first = count("furniture")

    def side(facing):
        def point(u, v):
            a, b = (u if facing > 0 else 1 - u) * 2 - 1, v * 2 - 1
            puff = max(0.0, 1 - abs(a) ** 3) ** 0.55 * max(0.0, 1 - abs(b) ** 3) ** 0.55
            pinch = 1 - 0.1 * (a * a * b * b)
            crease = (0.008 * wrinkle(a * 1.2, b * 1.4, 1.5, facing * 8) + 0.0045 * wrinkle(a + 0.4 * b, b, 4.2, facing * 5)) * puff
            dent = 0.018 * math.exp(-(a * a + b * b) * 4) if facing > 0 else 0
            return (a * 0.34 * pinch * (1 - 0.05 * b * b), facing * (0.075 * puff + 0.002) + crease - dent, -b * 0.22 * pinch * (1 - 0.06 * a * a))
        return point
    surface("pillow top", 60, 44, side(1), SHEET, "furniture", uv_scale=0.5)
    surface("pillow bottom", 40, 30, side(-1), SHEET, "furniture", uv_scale=0.5)
    place("furniture", first, position, turn_y=turn)


def build_bolster(position, turn):
    """Guling, with its cover gathered and tied at the end."""
    first = count("furniture")

    def skin(u, v):
        s, angle = v * 2 - 1, -u * 2 * math.pi
        cap = max(0.0, (abs(s) - 0.86) / 0.14)
        radius = 0.108 * math.sqrt(max(0.0, 1 - cap ** 2.4)) + 0.012 * (cap > 0.97)
        gather = 0.09 * math.sin(angle * 17) * min(1, cap * 1.6)
        crease = 0.045 * wrinkle(u * 3, s * 2.2, 1.2, 4.0) + 0.03 * wrinkle(u * 6, s * 5, 2.0, 2.0)
        radius *= 1 + gather + crease
        reach = 0.42 * math.copysign(min(abs(s), 0.86) + 0.07 * math.sin(min(cap, 1) * math.pi / 2), s)
        return (math.cos(angle) * radius, math.sin(angle) * radius, reach)
    surface("bolster", 110, 90, skin, SHEET, "furniture", uv_scale=0.5)
    for end in (-1, 1):
        soft_box("furniture", (0.045, 0.045, 0.02), (0, 0, end * 0.392), IVORY, power=2.4)
    tube("furniture", [(0, 0, -0.4), (0.01, -0.03, -0.42), (-0.004, -0.07, -0.425), (0.02, -0.1, -0.44)], 0.0024, IVORY, segments=6)
    place("furniture", first, position, turn_y=turn)


def build_folded_blanket(position):
    first = count("furniture")
    for layer in range(5):
        def fold(u, v, layer=layer):
            a, b = u * 2 - 1, v * 2 * math.pi
            half_z, half_y = 0.19 - 0.004 * layer, 0.0185
            z = half_z * math.copysign(abs(math.cos(b)) ** 0.35, math.cos(b))
            y = half_y * math.copysign(abs(math.sin(b)) ** 0.7, math.sin(b))
            # Both ends round off, the way thick fleece folds
            closing = max(0.0, 1 - abs(a) ** 26) ** 0.5
            y, z = y * closing, z * (0.96 + 0.04 * closing)
            soft = 0.007 * wrinkle(a * 1.3 + layer, z * 5, 1.5, layer * 3.0)
            sag = 0.004 * math.cos(a * 2.2)
            return (a * (0.24 - 0.003 * layer) + 0.006 * math.sin(layer * 2.4), 0.022 + layer * 0.034 + y + soft - sag, z + 0.007 * math.sin(layer * 1.7))
        surface("fold", 90, 44, fold, FLEECE, "furniture", uv_scale=0.4)
    place("furniture", first, position, turn_y=0.1)


def rest_on_bed(x, z, reach):
    """The highest point of the rumpled sheet around a spot, so things lie on it instead of in it."""
    bpy.context.view_layer.update()
    sheet = next(obj for obj in EXPORTED["furniture"] if obj.name.startswith("sheet"))
    heights = []
    for dx in (-reach, 0, reach):
        for dz in (-reach, 0, reach):
            hit, spot, _, _ = sheet.ray_cast(sheet.matrix_world.inverted() @ at(x + dx, 1, z + dz), Vector((0, 0, -1)))
            if hit:
                heights.append((sheet.matrix_world @ spot).z)
    return max(heights)


def build_phone():
    first = count("contact")
    box("contact", (0.074, 0.008, 0.156), (0, 0.004, 0), PLASTIC, bevel=0.003)
    quad("contact", [(-0.0345, 0.0083, 0.0755), (0.0345, 0.0083, 0.0755), (0.0345, 0.0083, -0.0755), (-0.0345, 0.0083, -0.0755)], PHONE)
    place("contact", first, (PHONE_SPOT[0], rest_on_bed(*PHONE_SPOT, 0.05), PHONE_SPOT[1]), turn_y=0.4)


# Half the width of a jumbo body, from the bottom up, in metres
GUITAR_BODY = [(0.0, 0.0), (0.003, 0.07), (0.018, 0.132), (0.055, 0.186), (0.105, 0.21), (0.15, 0.212), (0.2, 0.198), (0.245, 0.168),
               (0.285, 0.138), (0.32, 0.127), (0.355, 0.131), (0.395, 0.149), (0.43, 0.153), (0.462, 0.142), (0.488, 0.112),
               (0.505, 0.06), (0.508, 0.0)]


def guitar_outline(steps=6):
    points = [Vector((width, y)) for y, width in GUITAR_BODY]
    last = len(points) - 1
    smooth = []
    for index in range(last):
        p0, p1, p2, p3 = (points[max(0, min(last, index + k))] for k in (-1, 0, 1, 2))
        for step in range(steps):
            t = step / steps
            smooth.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                                 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    right = [(max(0.0, p.x), p.y) for p in smooth] + [(0.0, GUITAR_BODY[-1][0])]
    return right + [(-x, y) for x, y in right[-2:0:-1]]


def build_guitar():
    """Black jumbo with a maple neck, on a wall hanger."""
    first = count("guitar")
    depth, outline = 0.115, guitar_outline()
    n = len(outline)

    def body_piece(name, mat, faces, smooth=False):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([at(x, y, 0) for x, y in outline] + [at(x, y, -depth) for x, y in outline], [], faces)
        obj = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(obj)
        register(finish(obj, mat, uv_scale=0.5, smooth=smooth), "guitar")

    body_piece("top", GUITAR_BLACK, [tuple(range(n))])
    body_piece("sides", GUITAR_BLACK, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], smooth=True)
    closed = outline + outline[:2]
    tube("guitar", [(x, y, 0.0) for x, y in closed], 0.0022, IVORY)
    tube("guitar", [(x, y, -depth) for x, y in closed], 0.0022, IVORY)

    hole = (0, 0.345, 0)
    for outer, inner, mat in ((0.066, 0.0645, IVORY), (0.061, 0.0595, IVORY), (0.055, 0.0535, IVORY)):
        lathe("guitar", [(outer, 0.0012), (inner, 0.0012)], hole, mat, segments=56)
    lathe("guitar", [(0.05, 0.0008), (0.0, 0.0008)], hole, LAPTOP_DARK, segments=48)
    # Moustache bridge
    wood = material("rosewood", "#4A2417", roughness=0.35)
    box("guitar", (0.115, 0.03, 0.009), (0, 0.182, 0.0045), wood, bevel=0.003)
    for side in (-1, 1):
        soft_box("guitar", (0.05, 0.036, 0.011), (side * 0.072, 0.179, 0.004), wood, power=2.4)
    box("guitar", (0.074, 0.003, 0.006), (0, 0.188, 0.011), IVORY)
    for pin in range(6):
        cylinder("guitar", 0.0024, 0.006, ((pin - 2.5) * 0.0108, 0.175, 0.0105), IVORY, axis="z", segments=10)
    # A pick tucked against the neck
    mesh = bpy.data.meshes.new("pick")
    mesh.from_pydata([at(-0.052 + dx, 0.447 + dy, 0.002) for dx, dy in ((0, -0.014), (0.008, -0.006), (0.012, 0.007), (0.006, 0.012), (-0.006, 0.012), (-0.012, 0.007), (-0.008, -0.006))], [], [tuple(range(7))])
    pick = bpy.data.objects.new("pick", mesh)
    scene.collection.objects.link(pick)
    register(finish(pick, material("pick", "#8CD62A", roughness=0.3)), "guitar")

    box("guitar", (0.05, 0.42, 0.02), (0, 0.62, 0.0), GUITAR_BLACK, bevel=0.006)
    box("guitar", (0.053, 0.435, 0.006), (0, 0.6125, 0.012), MAPLE, bevel=0.001, uv_scale=0.4, turn=True)
    scale = 0.645
    fret_height = [0.83 - scale * (1 - 2 ** (-fret / 12)) for fret in range(20)]
    for y in fret_height[1:]:
        if y > 0.4:
            box("guitar", (0.052, 0.0016, 0.0016), (0, y, 0.0156), CHROME)
    for fret in (3, 5, 7, 9, 12):
        lathe("guitar", [(0.0032, 0.0003), (0.0, 0.0003)], (0, (fret_height[fret] + fret_height[fret - 1]) / 2, 0.0152), PLASTIC, segments=12)
    box("guitar", (0.053, 0.005, 0.008), (0, 0.832, 0.013), IVORY, bevel=0.001)
    box("guitar", (0.076, 0.175, 0.016), (0, 0.92, -0.004), GUITAR_BLACK, bevel=0.004, tilt_x=math.radians(9))
    for side in (-1, 1):
        for peg in range(3):
            y = 0.872 + peg * 0.044
            cylinder("guitar", 0.0035, 0.03, (side * 0.047, y, -0.008), CHROME, axis="x", segments=10)
            soft_box("guitar", (0.012, 0.02, 0.01), (side * 0.066, y, -0.008), PLASTIC, power=2.6)
            cylinder("guitar", 0.0032, 0.01, (side * 0.024, y, 0.01), CHROME, axis="z", segments=10)
    for string in range(6):
        across = (string - 2.5) / 2.5
        tube("guitar", [(across * 0.027, 0.187, 0.0145), (across * 0.0255, 0.5, 0.0185), (across * 0.021, 0.833, 0.0175)],
             0.0011 - string * 0.0001, CABINET_LIGHT if string < 4 else CHROME, segments=4)
    # Hanger
    for side in (-1, 1):
        tube("guitar", [(0, 0.868, -0.1), (side * 0.03, 0.862, -0.05), (side * 0.034, 0.856, 0.0), (side * 0.034, 0.866, 0.022)], 0.006, PLASTIC)
    box("guitar", (0.06, 0.07, 0.02), (0, 0.872, -0.11), PLASTIC, bevel=0.004)
    place("guitar", first, (-0.62, 1.12, HALF_Z - 0.122), turn_y=math.pi, tilt_z=math.radians(-1.5))


# ---------------------------------------------------------------- door wall

def build_door():
    x, z0, z1, height = HALF_X, -1.62, -0.84, 2.03
    middle, width = (z0 + z1) / 2, z1 - z0
    brown = material("door-frame", "#6E4A35", roughness=0.4)
    leaf = material("door-leaf", "#7A5A46", roughness=0.38)
    for z in (z0 - 0.035, z1 + 0.035):
        box("furniture", (0.05, height + 0.01, 0.07), (x - 0.025, (height + 0.01) / 2, z), brown, bevel=0.004)
    box("furniture", (0.05, 0.07, width + 0.14), (x - 0.025, height + 0.045, middle), brown, bevel=0.004)
    box("furniture", (0.02, height, width), (x - 0.012, height / 2, middle), leaf, bevel=0.003)
    moulded_panel("furniture", "door front", (width, height), [(0, -0.48, width - 0.2, 0.78), (0, 0.44, width - 0.2, 0.86)], 0.011, leaf, (x - 0.029, height / 2, middle), turn_y=-math.pi / 2)
    cylinder("furniture", 0.022, 0.014, (x - 0.036, 1.0, z1 - 0.07), CHROME, axis="x")
    cylinder("furniture", 0.008, 0.045, (x - 0.055, 1.0, z1 - 0.07), CHROME, axis="x", segments=14)
    tube("furniture", [(x - 0.07, 1.0, z1 - 0.066), (x - 0.072, 1.0, z1 - 0.1), (x - 0.07, 0.998, z1 - 0.18)], 0.008, CHROME)

    # Jacket on the door
    box("furniture", (0.014, 0.045, 0.3), (x - 0.036, 1.74, middle), DARK_WOOD, bevel=0.004)
    for dz in (-0.1, 0, 0.1):
        tube("furniture", [(x - 0.04, 1.735, middle + dz), (x - 0.075, 1.725, middle + dz), (x - 0.085, 1.755, middle + dz)], 0.005, CHROME)
    first = count("furniture")
    build_hoodie("furniture")
    place("furniture", first, (x - 0.09, 1.73, middle), turn_y=-math.pi / 2)


def build_tape_marks():
    """What is left on the wall after posters come down."""
    west = -math.pi / 2
    for center, facing, corners in (((0.62, 1.52, -HALF_Z + 0.001), 0, ((-0.2, 0.29, 0.7), (0.21, 0.3, -0.8), (0.2, -0.29, 0.6))),
                                    ((HALF_X - 0.001, 1.5, 0.42), west, ((-0.21, 0.28, 0.9), (0.2, -0.3, 0.75)))):
        first = count("furniture")
        for x, y, turn in corners:
            tape = box("furniture", (0.034, 0.018, 0.0005), (0, 0, 0), TAPE)
            tape.matrix_world = Matrix.Translation(at(x, y, 0.0006)) @ Matrix.Rotation(turn, 4, "Y")
        place("furniture", first, center, turn_y=facing)


BULB_SPOT = (0.0, HEIGHT - 0.1, 0.1)


def build_ceiling_light():
    x, y, z = BULB_SPOT
    cylinder("furniture", 0.045, 0.03, (x, HEIGHT - 0.015, z), WHITE, segments=28, bevel=0.004)
    lathe_up("furniture", [(0.0, -0.045), (0.022, -0.041), (0.036, -0.022), (0.038, 0.0), (0.028, 0.03), (0.02, 0.05), (0.018, 0.072)], (x, y, z), BULB, segments=32)


def render_view_outside():
    """What shows past the open shutter: the neighbour's cement wall and zinc roof, in hard morning sun."""
    before = set(bpy.data.objects)
    group = "outside"
    wall = material("neighbour-wall", image="neighbour.jpg", roughness=0.95)
    zinc = material("zinc", image="zinc.jpg", roughness=0.6)
    zinc.use_backface_culling = False
    z = -4.2
    box(group, (12, 4.95, 0.12), (0, -0.52, z), wall, uv_scale=1.6)
    box(group, (12, 0.08, 0.2), (0, 1.99, z), wall, uv_scale=1.6)

    def sheet(y0, y1, z0, z1):
        return lambda u, v: (-4.6 + 9.2 * u, y0 + (y1 - y0) * v + 0.022 * math.sin(u * 9.2 * 2 * math.pi / 0.076), z0 + (z1 - z0) * v)
    surface("roof", 1300, 1, sheet(2.55, 3.5, z - 0.9, z - 3.2), zinc, group, uv_scale=2.0)
    box(group, (9.2, 0.14, 0.03), (0, 2.47, z - 0.92), material("fascia", "#D9662B", roughness=0.7))
    box(group, (9.2, 1.4, 0.1), (0, 1.75, z - 1.6), material("neighbour-paint", "#D8D2C0", roughness=0.9))
    for lift, sag in ((3.9, 0.25), (3.75, 0.2)):
        tube(group, [(-5, lift + 0.2, z - 2), (0, lift - sag, z - 1.8), (5, lift + 0.3, z - 2)], 0.012, PLASTIC)

    background = scene.world.node_tree.nodes["Background"].inputs
    background["Color"].default_value = (*srgb("#D7E8F2"), 1)
    background["Strength"].default_value = 1.3
    data = bpy.data.lights.new("street sun", "SUN")
    data.energy, data.color, data.angle = 8, srgb("#FFE9C8"), math.radians(1)
    sun = bpy.data.objects.new("street sun", data)
    sun.rotation_euler = at(0.55, -0.9, -0.6).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(sun)
    # The room's own walls are in the way of this camera, so they step aside for one picture
    hidden = [obj for objects in EXPORTED.values() for obj in objects if obj not in EXPORTED[group]]
    for obj in hidden:
        obj.hide_render = True
    render_still("outside", (0, 1.5, 0), (0, 1.75, z), 1280, 960, fov=64)
    for obj in hidden:
        obj.hide_render = False
    del EXPORTED[group]
    for obj in set(bpy.data.objects) - before:
        bpy.data.objects.remove(obj)


def furnish():
    build_shell()
    build_window()
    build_air_conditioner()
    build_desk()
    build_laptop()
    build_speakers()
    build_cabinet()
    build_cv()
    build_side_table()
    build_fan()
    build_wall_fittings()
    build_drawers()
    build_coat_stand()
    build_badges()
    build_drying_rack()
    build_chair()
    build_pictures()
    build_bed()
    build_phone()
    build_guitar()
    build_door()
    build_tape_marks()
    build_ceiling_light()
