"""Lights the room and turns that light into textures."""
from furnish import BULB_SPOT, HALF_X, LAPTOP, WINDOW
from bpy_extras.mesh_utils import mesh_linked_uv_islands

from kit import *


def area_light(name, position, target, size, power, color):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.size, data.size_y = size
    data.energy = power
    data.color = srgb(color)
    obj = bpy.data.objects.new(name, data)
    obj.location = at(*position)
    direction = at(*target) - at(*position)
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(obj)
    return obj


def point_light(name, position, power, color, radius=0.03):
    data = bpy.data.lights.new(name, "POINT")
    data.energy = power
    data.color = srgb(color)
    data.shadow_soft_size = radius
    obj = bpy.data.objects.new(name, data)
    obj.location = position
    scene.collection.objects.link(obj)
    return obj


def build_lights():
    middle = (WINDOW["near"] + WINDOW["far"]) / 2
    height = (WINDOW["bottom"] + WINDOW["top"]) / 2
    outside = -HALF_X - 0.75
    size = (1.3, 1.6)
    sky = area_light("sky", (outside, height + 0.25, middle - 0.1), (0, 0.9, middle), size, 125, "#E6F0F7")
    data = bpy.data.lights.new("sun", "SUN")
    data.energy = 62
    data.color = srgb("#FFE4BC")
    data.angle = math.radians(0.9)
    sun = bpy.data.objects.new("sun", data)
    sun.rotation_euler = at(1.3, -1.05, -0.42).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(sun)

    ceiling = point_light("ceiling", at(BULB_SPOT[0], BULB_SPOT[1] - 0.06, BULB_SPOT[2]), 26, "#FFCB92", 0.05)
    screen = area_light("screen-glow", (LAPTOP[0], LAPTOP[1] + 0.16, LAPTOP[2] - 0.155), (LAPTOP[0], LAPTOP[1] + 0.4, 1), (0.33, 0.19), 3.2, "#CFE0FF")
    moon = area_light("moon", (outside, height + 0.25, middle - 0.1), (0, 0.6, middle), size, 5, "#86A2DA")
    return {"day": [sky, sun], "night": [ceiling, screen, moon]}


def use_fastest_device():
    preferences = bpy.context.preferences.addons["cycles"].preferences
    preferences.compute_device_type = "CUDA"
    preferences.get_devices()
    for device in preferences.devices:
        device.use = device.type == "CUDA"
    scene.cycles.device = "GPU" if any(d.type == "CUDA" for d in preferences.devices) else "CPU"


def join_part(name, objects):
    for obj in objects:
        if "Lightmap" not in obj.data.uv_layers:
            obj.data.uv_layers.new(name="Lightmap")
        if "own_unwrap" not in obj.data.attributes:
            obj.data.attributes.new("own_unwrap", "BOOLEAN", "FACE")
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    part = bpy.context.view_layer.objects.active
    part.name = part.data.name = name
    for extra in [layer.name for layer in part.data.uv_layers if layer.name not in ("UVMap", "Lightmap")]:
        part.data.uv_layers.remove(part.data.uv_layers[extra])
    if [layer.name for layer in part.data.uv_layers] != ["UVMap", "Lightmap"]:
        raise RuntimeError(f"{name}: texture coordinates are in the wrong order")
    return part


def read_eye_positions():
    """Every place the camera can be, read from the web scene, plus the way between them."""
    with open(os.path.join("src", "room", "stops.js"), encoding="utf8") as source:
        script = source.read().replace("EYE_HEIGHT", "1.45")
    spots = [Vector([float(n) for n in match.split(",")]) for match in re.findall(r"position: \[([^\]]+)\]", script)]
    middles = [(a + b) / 2 for i, a in enumerate(spots) for b in spots[i + 1:]]
    return [at(*spot) for spot in spots + random.sample(middles, 24)]


def hide_unseen_faces(parts):
    """Marks faces no visitor can ever see, so they take no lightmap space and are not shipped."""
    eyes = read_eye_positions()
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for name, part in parts.items():
        mesh, world = part.data, part.matrix_world
        two_sided = {i for i, mat in enumerate(mesh.materials) if not mat.use_backface_culling}
        seen = [name in MOVING or is_seen(face, mesh, world, eyes, depsgraph, face.material_index in two_sided)
                for face in mesh.polygons]
        mesh.attributes.new("seen", "BOOLEAN", "FACE").data.foreach_set("value", seen)
        print(f"SEEN {name}: {sum(seen)} of {len(seen)} faces")


def is_seen(face, mesh, world, eyes, depsgraph, two_sided):
    normal = (world.to_3x3() @ face.normal).normalized()
    center = world @ face.center
    corners = [world @ mesh.vertices[v].co for v in face.vertices]
    if len(corners) > 8:
        corners = corners[::len(corners) // 8]
    points = [center] + [corner.lerp(center, 0.08) for corner in corners]
    for eye in eyes:
        facing = (eye - center).dot(normal)
        if facing <= 0 and not two_sided:
            continue
        lift = normal * (0.0006 if facing > 0 else -0.0006)
        for point in points:
            start = point + lift
            path = eye - start
            if not scene.ray_cast(depsgraph, start, path.normalized(), distance=path.length)[0]:
                return True
    return False


def read_marks(mesh, name):
    values = np.zeros(len(mesh.polygons), dtype=bool)
    mesh.attributes[name].data.foreach_get("value", values)
    return values

def select_faces(parts, choose):
    scene.tool_settings.mesh_select_mode = (False, False, True)
    for part in parts:
        mesh = part.data
        mesh.vertices.foreach_set("select", [False] * len(mesh.vertices))
        mesh.edges.foreach_set("select", [False] * len(mesh.edges))
        mesh.polygons.foreach_set("select", choose(mesh))


def pack_islands():
    bpy.ops.uv.pack_islands(margin=4 / args.size, margin_method="FRACTION", rotate=True, shape_method="AABB")


def widen_slivers(parts, least=4.0):
    """Bevels are a few millimetres wide, less than one texel, and would show their neighbours' light. Gives them room."""
    for part in parts:
        mesh = part.data
        layer = mesh.uv_layers["Lightmap"].data
        seen = read_marks(mesh, "seen")
        for island in mesh_linked_uv_islands(mesh):
            loops = [loop for face in island if seen[face] for loop in mesh.polygons[face].loop_indices]
            if not loops:
                continue
            for axis in (0, 1):
                values = [layer[loop].uv[axis] for loop in loops]
                low, high = min(values), max(values)
                size = (high - low) * args.size
                if 0 < size < least:
                    for loop in loops:
                        layer[loop].uv[axis] = low + (layer[loop].uv[axis] - low) * least / size


def unwrap(parts):
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.data.uv_layers["Lightmap"].active = True
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    scene.tool_settings.use_uv_select_sync = True

    select_faces(parts, lambda mesh: read_marks(mesh, "seen") & ~read_marks(mesh, "own_unwrap"))
    bpy.ops.object.mode_set(mode="EDIT")
    # Wide enough that a bevel stays on the same sheet as the face it rounds off. As a strip of its own it is so
    # thin that the denoiser smears its neighbours into it.
    bpy.ops.uv.smart_project(angle_limit=math.radians(76), island_margin=0)
    bpy.ops.object.mode_set(mode="OBJECT")

    select_faces(parts, lambda mesh: read_marks(mesh, "seen"))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.average_islands_scale()
    pack_islands()
    bpy.ops.object.mode_set(mode="OBJECT")
    widen_slivers(parts)
    bpy.ops.object.mode_set(mode="EDIT")
    pack_islands()
    bpy.ops.object.mode_set(mode="OBJECT")

    for part in parts:
        layer = part.data.uv_layers["Lightmap"].data
        for face, seen in zip(part.data.polygons, read_marks(part.data, "seen")):
            if not seen:
                for loop in face.loop_indices:
                    layer[loop].uv = (0, 0)


def bake(atlas, parts, light):
    image = bpy.data.images.new(f"{atlas}-{light}", args.size, args.size, alpha=False, float_buffer=True)
    for part in parts:
        for slot in part.material_slots:
            nodes = slot.material.node_tree.nodes
            node = nodes.get("bake target") or nodes.new("ShaderNodeTexImage")
            node.name = "bake target"
            node.image = image
            nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.data.uv_layers["Lightmap"].active = True
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    started = time.time()
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=8, use_clear=True)
    print(f"BAKED {atlas} {light} in {time.time() - started:.0f}s")
    save_light(denoise(image), f"{atlas}-{light}", light)


def denoise(image):
    """Runs the bake through Open Image Denoise with a compositor-only render."""
    path = os.path.join(args.work, f"{image.name}-raw.exr")
    image.filepath_raw = path
    image.file_format = "OPEN_EXR"
    image.save()
    lab = bpy.data.scenes.new("denoise")
    lab.use_nodes = True
    tree = lab.node_tree
    tree.nodes.clear()
    source = tree.nodes.new("CompositorNodeImage")
    source.image = bpy.data.images.load(path)
    cleaner = tree.nodes.new("CompositorNodeDenoise")
    cleaner.use_hdr = True
    output = tree.nodes.new("CompositorNodeComposite")
    tree.links.new(source.outputs[0], cleaner.inputs[0])
    tree.links.new(cleaner.outputs[0], output.inputs[0])
    lab.render.resolution_x = lab.render.resolution_y = args.size
    lab.render.resolution_percentage = 100
    lab.render.image_settings.file_format = "OPEN_EXR"
    lab.view_settings.view_transform = "Raw"
    lab.render.filepath = path.replace("-raw", "-clean")
    # A compositor-only scene still wants a camera.
    camera = bpy.data.objects.new("lab camera", bpy.data.cameras.new("lab camera"))
    lab.collection.objects.link(camera)
    lab.camera = camera
    bpy.ops.render.render(write_still=True, scene=lab.name)
    clean = bpy.data.images.load(lab.render.filepath)
    pixels = np.array(clean.pixels[:], dtype=np.float32).reshape(args.size, args.size, -1)[..., :3]
    bpy.data.scenes.remove(lab)
    return pixels


def save_light(linear, name, light):
    print(f"RANGE {name} median {np.median(linear):.3f} p99 {np.percentile(linear, 99):.2f} max {linear.max():.2f}")
    scaled = np.clip(linear / LIGHT_RANGE[light], 0, 1)
    encoded = np.where(scaled <= 0.0031308, scaled * 12.92, 1.055 * np.power(scaled, 1 / 2.4) - 0.055)
    output = bpy.data.images.new(f"{name}-8bit", linear.shape[1], linear.shape[0], alpha=False)
    output.colorspace_settings.name = "Non-Color"
    rgba = np.ones((*linear.shape[:2], 4), dtype=np.float32)
    rgba[..., :3] = encoded
    output.pixels.foreach_set(rgba.ravel())
    output.filepath_raw = os.path.join(args.work, f"{name}.png")
    output.file_format = "PNG"
    output.save()


def render_reflection(light):
    """What shiny surfaces mirror, seen from the middle of the room and kept in linear light."""
    scene.render.image_settings.file_format = "OPEN_EXR"
    render_still(f"reflection-{light}", (0, 1.3, 0), None, 2048, 1024, panorama=True)
    image = bpy.data.images.load(os.path.join(args.work, f"reflection-{light}.exr"))
    save_light(np.array(image.pixels[:], dtype=np.float32).reshape(1024, 2048, -1)[..., :3], f"reflection-{light}", light)

def switch_light(lights, active):
    for name, objects in lights.items():
        for obj in objects:
            obj.hide_render = name != active
    strength = scene.world.node_tree.nodes["Background"].inputs
    strength["Color"].default_value = (*srgb("#DCEAF2" if active == "day" else "#1B2438"), 1)
    strength["Strength"].default_value = 1.2 if active == "day" else 0.12

def export(parts):
    """Ships only what visitors can see. The full meshes stay in place, because unseen sides still cast shadows."""
    atlas_of = {name: atlas for atlas, names in ATLASES.items() for name in names}
    full = {name: part.data for name, part in parts.items()}
    bpy.ops.object.select_all(action="DESELECT")
    for name, part in parts.items():
        part.data = part.data.copy()
        seen = read_marks(part.data, "seen")
        mesh = bmesh.new()
        mesh.from_mesh(part.data)
        bmesh.ops.delete(mesh, geom=[face for face, keep in zip(list(mesh.faces), seen) if not keep], context="FACES")
        mesh.to_mesh(part.data)
        mesh.free()
        part["atlas"] = atlas_of.get(name, "")
        part.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(args.work, "room.glb"), use_selection=True, export_yup=True, export_extras=True,
        export_attributes=False, export_image_format="AUTO", export_apply=True)
    for name, part in parts.items():
        part.data = full[name]
