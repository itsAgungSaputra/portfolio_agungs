"""Shared tools for building the room: settings, materials and shapes.

Positions use the web scene's axes (x right, y up, z towards the bed, metres), the same numbers as
src/room/stops.js. `at()` is the only place that converts to Blender's Z-up.
"""
import argparse
import math
import os
import random
import re
import sys
import time

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

parser = argparse.ArgumentParser()
parser.add_argument("--assets", required=True)
parser.add_argument("--work", required=True)
parser.add_argument("--size", type=int, default=2048)
parser.add_argument("--samples", type=int, default=96)
parser.add_argument("--lights", default="day,night")
parser.add_argument("--preview", default="", help="render these stills instead of baking, or all")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
os.makedirs(args.work, exist_ok=True)

random.seed(14)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Baked light is stored in 8 bits; anything brighter than this clips. Mirrored in lightmaps.js.
LIGHT_RANGE = {"day": 8.0, "night": 3.0}

# Which lightmap each part of the room uses. Parts named after an object in src/room/stops.js are clickable.
ATLASES = {
    "shell": ["shell"],
    "near": ["static", "curtain", "blades", "second-hand", "portfolio", "music", "cv"],
    "far": ["furniture", "skills", "experience", "education", "contact", "guitar"],
}

# These move in the web scene, so visitors see more of them than from where they stand still.
MOVING = ("curtain", "blades", "second-hand")

EXPORTED = {}  # group name -> objects that end up in the GLB


def at(x, y, z):
    return Vector((x, -z, y))


# ---------------------------------------------------------------- materials

def material(name, color=None, image=None, roughness=0.7, metallic=0.0, emission=None, alpha=1.0, relief=None, relief_strength=1.0, gloss=None):
    """`relief` is a normal map and `gloss` a roughness map, both in <assets>/prepared and laid out like `image`."""
    found = bpy.data.materials.get(name)
    if found:
        return found
    created = bpy.data.materials.new(name)
    created.use_nodes = True
    created.use_backface_culling = True
    shader = created.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Alpha"].default_value = alpha
    if color:
        shader.inputs["Base Color"].default_value = (*srgb(color), 1)
    nodes, links = created.node_tree.nodes, created.node_tree.links

    def picture(file, is_data):
        node = nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(os.path.join(args.assets, "prepared", file), check_existing=True)
        if is_data:
            node.image.colorspace_settings.name = "Non-Color"
        uv = nodes.new("ShaderNodeUVMap")
        uv.uv_map = "UVMap"
        links.new(uv.outputs["UV"], node.inputs["Vector"])
        return node.outputs["Color"]
    if image:
        links.new(picture(image, False), shader.inputs["Base Color"])
    if relief:
        bump = nodes.new("ShaderNodeNormalMap")
        bump.name = "relief"
        bump.uv_map = "UVMap"
        bump.inputs["Strength"].default_value = relief_strength
        links.new(picture(relief, True), bump.inputs["Color"])
        links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    if gloss:
        links.new(picture(gloss, True), shader.inputs["Roughness"])
    if emission:
        shader.inputs["Emission Color"].default_value = (*srgb(emission), 1)
        shader.inputs["Emission Strength"].default_value = 1
    return created


def srgb(hex_color):
    channels = [int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]


# ---------------------------------------------------------------- geometry

def register(obj, group):
    EXPORTED.setdefault(group, []).append(obj)
    return obj


def project_uvs(obj, scale, turn=False):
    """Box projection in metres, so grain and tiles keep their real size on every object."""
    mesh = obj.data
    layer = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
    world = obj.matrix_world
    for face in mesh.polygons:
        normal = world.to_3x3() @ face.normal
        axis = max(range(3), key=lambda i: abs(normal[i]))
        u_axis, v_axis = {0: (1, 2), 1: (0, 2), 2: (0, 1)}[axis]
        if turn:
            u_axis, v_axis = v_axis, u_axis
        for loop in face.loop_indices:
            point = world @ mesh.vertices[mesh.loops[loop].vertex_index].co
            layer.data[loop].uv = (point[u_axis] / scale, point[v_axis] / scale)


def finish(obj, mat, uv_scale=1.0, turn=False, bevel=0.0, smooth=False):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    bpy.context.view_layer.update()
    if bevel:
        modifier = obj.modifiers.new("bevel", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
        modifier.limit_method = "ANGLE"
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    project_uvs(obj, uv_scale, turn)
    for face in obj.data.polygons:
        face.use_smooth = smooth
    return obj


def box(group, size, position, mat, bevel=0.0, turn_y=0.0, uv_scale=1.0, turn=False, tilt_x=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.matrix_world = (
        Matrix.Translation(at(*position))
        @ Matrix.Rotation(turn_y, 4, "Z")
        @ Matrix.Rotation(tilt_x, 4, "X")
        @ Matrix.Diagonal((size[0], size[2], size[1], 1))
    )
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(obj, mat, uv_scale, turn, bevel)
    return register(obj, group) if group else obj


def cylinder(group, radius, height, position, mat, radius_top=None, segments=24, axis="y", bevel=0.0):
    bpy.ops.mesh.primitive_cone_add(
        vertices=segments, radius1=radius, radius2=radius if radius_top is None else radius_top, depth=height)
    obj = bpy.context.object
    turn = {"y": Matrix(), "z": Matrix.Rotation(math.pi / 2, 4, "X"), "x": Matrix.Rotation(math.pi / 2, 4, "Y")}[axis]
    obj.matrix_world = Matrix.Translation(at(*position)) @ turn
    finish(obj, mat, bevel=bevel, smooth=True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    return register(obj, group)


def quad(group, corners, mat, uvs=None, uv_scale=1.0):
    """Corners run bottom-left, bottom-right, top-right, top-left as seen from the front."""
    mesh = bpy.data.meshes.new("quad")
    mesh.from_pydata([at(*corner) for corner in corners], [], [(0, 1, 2, 3)])
    obj = bpy.data.objects.new("quad", mesh)
    scene.collection.objects.link(obj)
    finish(obj, mat, uv_scale)
    if uvs:
        for loop, uv in zip(mesh.uv_layers["UVMap"].data, uvs):
            loop.uv = uv
    return register(obj, group)


def cell(column, row, columns, rows, inset=0.0):
    """UV corners of one picture in a sheet, counting rows from the top."""
    left, right = (column + inset) / columns, (column + 1 - inset) / columns
    bottom, top = 1 - (row + 1 - inset) / rows, 1 - (row + inset) / rows
    return [(left, bottom), (right, bottom), (right, top), (left, top)]


def build_grid(name, columns, rows, spots, closed=False):
    """A mesh of quads over rows of points. Its lightmap is one unbroken sheet, so light flows across it without seams."""
    across = columns if closed else columns + 1
    faces, sheet = [], []
    for row in range(rows):
        for column in range(columns):
            right = (column + 1) % across
            near, far = (row * across + column, row * across + right), ((row + 1) * across + right, (row + 1) * across + column)
            # Where a ring closes to a point, a quad would hide a zero-size triangle that bakes to black
            if (spots[near[0]] - spots[near[1]]).length < 1e-7:
                faces.append((near[0], *far))
                sheet += [(column + 0.5, row), (column + 1, row + 1), (column, row + 1)]
            elif (spots[far[0]] - spots[far[1]]).length < 1e-7:
                faces.append((*near, far[0]))
                sheet += [(column, row), (column + 1, row), (column + 0.5, row + 1)]
            else:
                faces.append((*near, *far))
                sheet += [(column, row), (column + 1, row), (column + 1, row + 1), (column, row + 1)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(spots, [], faces)
    # Square up the sheet with the real proportions, or the light would be sharp one way and smeared the other
    wide = max(sum((spots[row * across + (c + 1) % across] - spots[row * across + c]).length for c in range(columns)) for row in range(rows + 1))
    tall = max(sum((spots[(r + 1) * across + c] - spots[r * across + c]).length for r in range(rows)) for c in (0, across // 2, across - 1))
    # The web scene expects picture coordinates first and light second, and the exporter keeps this order.
    mesh.uv_layers.new(name="UVMap")
    layer = mesh.uv_layers.new(name="Lightmap")
    for loop, (u, v) in zip(layer.data, sheet):
        loop.uv = (u / columns * wide * 0.1, v / rows * tall * 0.1)
    mark = mesh.attributes.new("own_unwrap", "BOOLEAN", "FACE")
    mark.data.foreach_set("value", [True] * len(faces))
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


WEB_TO_BLENDER = Matrix.Rotation(math.pi / 2, 4, "X")


def place(group, first, position, turn_y=0.0, lean_x=0.0, tilt_z=0.0):
    """Moves everything added to a group since `first` from the origin to its spot in the room."""
    web = Matrix.Translation(position) @ Matrix.Rotation(turn_y, 4, "Y") @ Matrix.Rotation(lean_x, 4, "X") @ Matrix.Rotation(tilt_z, 4, "Z")
    transform = WEB_TO_BLENDER @ web @ WEB_TO_BLENDER.inverted()
    for obj in EXPORTED[group][first:]:
        obj.matrix_world = transform @ obj.matrix_world


def count(group):
    return len(EXPORTED.get(group, []))


def tube(group, points, radius, mat, segments=8):
    """A round bar along a smooth curve through the neighbourhood of the points, starting and ending on them."""
    knots = [Vector(point) for point in points]
    path = [knots[0]]
    for index in range(1, len(knots) - 1):
        start = knots[0] if index == 1 else (knots[index - 1] + knots[index]) / 2
        end = knots[-1] if index == len(knots) - 2 else (knots[index] + knots[index + 1]) / 2
        steps = 6 if len(knots) < 20 else 3
        for step in range(1, steps + 1):
            t = step / steps
            path.append(start * (1 - t) ** 2 + knots[index] * 2 * t * (1 - t) + end * t ** 2)
    if len(knots) == 2:
        path.append(knots[1])

    spots, side = [], None
    for index, spot in enumerate(path):
        ahead = (path[min(index + 1, len(path) - 1)] - path[max(index - 1, 0)]).normalized()
        if side is None:
            side = ahead.cross(Vector((0, 1, 0)) if abs(ahead.y) < 0.9 else Vector((1, 0, 0))).normalized()
        side = (side - ahead * side.dot(ahead)).normalized()
        other = ahead.cross(side)
        for s in range(segments):
            angle = 2 * math.pi * s / segments
            spots.append(at(*(spot + (side * math.cos(angle) + other * math.sin(angle)) * radius)))
    return register(finish(build_grid("tube", segments, len(path) - 1, spots, closed=True), mat, smooth=True), group)


def lathe_up(group, profile, position, mat, segments=36):
    """Spins (radius, height) points around an upright axis."""
    spun = lathe(group, [(radius, height) for radius, height in profile], (0, 0, 0), mat, segments)
    place(group, count(group) - 1, position, lean_x=-math.pi / 2)
    return spun


def lathe(group, profile, position, mat, segments=40):
    """Spins (radius, forward) points around the axis that faces the viewer."""
    profile = list(profile)
    spread, rise = profile[-1][0] - profile[0][0], profile[-1][1] - profile[0][1]
    # Flat shapes face the viewer, tall ones face outwards, whichever way the profile was drawn.
    if spread > 0 if abs(spread) >= abs(rise) else rise < 0:
        profile.reverse()
    spots = [at(position[0] + math.cos(a) * r, position[1] + math.sin(a) * r, position[2] + depth)
             for r, depth in profile for a in (2 * math.pi * s / segments for s in range(segments))]
    return register(finish(build_grid("lathe", segments, len(profile) - 1, spots, closed=True), mat, smooth=True), group)


def soft_box(group, size, position, mat, power=4.0, turn_y=0.0, lean_x=0.0):
    """A stuffed shape: a sphere pushed towards a box."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=1)
    obj = bpy.context.object
    for vertex in obj.data.vertices:
        co = vertex.co
        reach = (abs(co.x) ** power + abs(co.y) ** power + abs(co.z) ** power) ** (-1 / power)
        bulge = 1 + 0.02 * math.sin(co.x * 7 + co.z * 9)
        vertex.co = Vector((co.x * reach * size[0] / 2, co.y * reach * size[2] / 2, co.z * reach * size[1] / 2)) * bulge
    register(finish(obj, mat, uv_scale=0.3, smooth=True), group)
    place(group, count(group) - 1, position, turn_y=turn_y, lean_x=lean_x)
    return obj


# ---------------------------------------------------------------- pictures

def render_still(name, position, target, width, height, fov=58, panorama=False):
    data = bpy.data.cameras.new(name)
    camera = bpy.data.objects.new(name, data)
    scene.collection.objects.link(camera)
    camera.location = at(*position)
    if panorama:
        data.type = "PANO"
        data.panorama_type = "EQUIRECTANGULAR"
        camera.rotation_euler = (math.pi / 2, 0, 0)
    else:
        camera.rotation_euler = (at(*target) - at(*position)).to_track_quat("-Z", "Y").to_euler()
        data.sensor_fit = "VERTICAL"
        data.angle = math.radians(fov)
    data.clip_start = 0.02
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.filepath = os.path.join(args.work, f"{name}.exr" if panorama else f"{name}.png")
    scene.cycles.use_denoising = True
    bpy.ops.render.render(write_still=True)
