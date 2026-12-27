"""Builds the room, bakes its light and exports it for the web.

blender -b -P tools/room/build.py -- --assets DIR --work DIR [--size 2048] [--samples 96]
        [--lights day,night] [--preview all | bed,desk]
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from bake import *  # noqa: E402
from furnish import BULB, furnish, render_view_outside  # noqa: E402

PREVIEWS = {
    "bed": ((0.72, 0.98, 1.2), (-0.32, 0.98, -1.75)),
    "desk": ((-0.82, 1.24, -0.58), (-0.96, 0.9, -1.6)),
    "window": ((0.0, 1.35, 0.2), (-1.55, 1.05, 0.62)),
    "guitar": ((-0.3, 1.4, -0.3), (-0.5, 1.35, 1.75)),
    "door": ((-0.7, 1.45, 0.3), (1.5, 1.1, -0.35)),
}

scene.world = bpy.data.worlds.new("world")
scene.world.use_nodes = True
scene.render.engine = "CYCLES"
scene.cycles.samples = args.samples
scene.cycles.max_bounces = 7
scene.cycles.diffuse_bounces = 6
scene.cycles.sample_clamp_indirect = 6
scene.cycles.use_auto_tile = False
use_fastest_device()
scene.view_settings.view_transform = "AgX"

furnish()
render_view_outside()
lights = build_lights()
# The bulb would otherwise block the light it stands for.
for obj in EXPORTED["furniture"]:
    if obj.data.materials[0] == BULB:
        obj.visible_shadow = False

if args.preview:
    names = PREVIEWS if args.preview == "all" else args.preview.split(",")
    for light in args.lights.split(","):
        switch_light(lights, light)
        for name in names:
            render_still(f"preview-{name}-{light}", *PREVIEWS[name], 800, 500)
    sys.exit()

parts = {name: join_part(name, objects) for name, objects in EXPORTED.items()}
hide_unseen_faces(parts)
for atlas, names in ATLASES.items():
    unwrap([parts[name] for name in names])
export(parts)

# The web scene shades the relief itself; baked in, it would only be noise.
for mat in bpy.data.materials:
    if mat.use_nodes and "relief" in mat.node_tree.nodes:
        mat.node_tree.nodes["relief"].inputs["Strength"].default_value = 0

for light in args.lights.split(","):
    switch_light(lights, light)
    for atlas, names in ATLASES.items():
        bake(atlas, [parts[name] for name in names], light)
    render_reflection(light)
