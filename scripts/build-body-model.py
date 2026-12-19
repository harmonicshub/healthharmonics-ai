"""Build MARVIE's clothed mannequin from MakeHuman's CC0 base.obj using Blender.

Usage: blender -b --python scripts/build-body-model.py -- path/to/base.obj path/to/shape.target public/body-model.glb
Source: https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/3dobjs
"""
import math
import sys
from collections import defaultdict

import bpy


source, target, destination = sys.argv[sys.argv.index("--") + 1:]
vertices = []
groups = defaultdict(list)
group = ""
with open(source, encoding="utf-8") as obj:
    for line in obj:
        fields = line.split()
        if not fields:
            continue
        if fields[0] == "v":
            vertices.append(tuple(map(float, fields[1:4])))
        elif fields[0] == "g":
            group = fields[1]
        elif fields[0] == "f":
            groups[group].append(tuple(int(item.split("/")[0]) - 1 for item in fields[1:]))

unshaped = vertices.copy()
with open(target, encoding="utf-8") as shape:
    for line in shape:
        fields = line.split()
        if len(fields) != 4 or not fields[0].isdigit():
            continue
        index = int(fields[0])
        vertices[index] = tuple(value + float(delta) for value, delta in zip(vertices[index], fields[1:]))
body_points = [vertices[index] for faces in (groups["body"], groups["helper-tights"]) for face in faces for index in face]
ground = min(vertex[1] for vertex in body_points)
height = max(vertex[1] for vertex in body_points) - ground
scale = 3.66 / height

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def pose(vertex, reference):
    x, y, z = vertex
    # Relax the arm pose around the shoulder, keeping hands and sleeves aligned.
    if reference[1] > 0.9 and abs(reference[0]) > 1.65:
        angle = math.radians(13) * min((abs(reference[0]) - 1.65) / 1.25, 1)
        a, b = abs(x) - 1.65, y - 5.0
        x = math.copysign(1.65 + a * math.cos(angle) + b * math.sin(angle), x)
        y = 5.0 - a * math.sin(angle) + b * math.cos(angle)
    # Blender Z-up and glTF Y-up, with model front towards positive glTF Z.
    return (x * scale, -(z - .35) * scale, (y - ground) * scale)


def mesh(name, faces, color, roughness):
    indices = sorted({index for face in faces for index in face})
    lookup = {index: local for local, index in enumerate(indices)}
    data = bpy.data.meshes.new(name)
    data.from_pydata([pose(vertices[index], unshaped[index]) for index in indices], [],
                     [tuple(lookup[index] for index in face) for face in faces])
    data.update()
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.)
    shader.inputs["Roughness"].default_value = roughness
    data.materials.append(material)
    for face in data.polygons:
        face.use_smooth = True
    asset = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(asset)


def exposed(vertex):
    x, y, _ = vertex
    return y > 5.75 or (abs(x) > 4.04 and y < 3.35) or y < -7.52


mesh("Matte fitted bodysuit", groups["helper-tights"], (.33, .35, .37), .82)
mesh("Neutral head hands and feet",
     [face for face in groups["body"] if all(exposed(unshaped[index]) for index in face)],
     (.46, .46, .45), .78)
mesh("Mannequin eyes", groups["helper-l-eye"] + groups["helper-r-eye"], (.36, .36, .35), .68)
bpy.ops.export_scene.gltf(filepath=destination, export_format="GLB", export_yup=True)
