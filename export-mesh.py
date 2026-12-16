"""Run from Blender's Text Editor on one selected, trusted mesh."""
import json
import math
from pathlib import Path

import bpy


def export_mesh():
    selected = bpy.context.selected_objects
    if not bpy.data.filepath or bpy.context.mode != 'OBJECT':
        raise ValueError('Save the local .blend file and enter Object Mode first.')
    if len(selected) != 1 or selected[0].type != 'MESH':
        raise ValueError('Select exactly one mesh.')
    obj = selected[0]
    mesh = obj.data
    if obj.library or mesh.library:
        raise ValueError('Only local meshes are supported.')
    if not 3 <= len(mesh.vertices) <= 1024 or not 1 <= len(mesh.loops) <= 4608:
        raise ValueError('Use a smaller mesh with faces and at most 1024 vertices.')
    mesh.calc_loop_triangles()
    if not 1 <= len(mesh.loop_triangles) <= 1536:
        raise ValueError('Use 1 to 1536 triangles.')
    transform = obj.matrix_world.to_3x3()
    det = transform.determinant()
    if not math.isfinite(det) or abs(det) < 1e-12:
        raise ValueError('Check the object scale.')
    vertices = []
    for vertex in mesh.vertices:
        x, y, z = transform @ vertex.co
        if not all(math.isfinite(n) and abs(n) <= 100000 for n in (x, y, z)):
            raise ValueError('Out-of-range vertex.')
        vertices.append([round(x, 5), round(z, 5), round(-y, 5)])
    triangles, colors = [], []
    for tri in mesh.loop_triangles:
        a, b, c = tri.vertices
        triangles.append([a, c, b] if det < 0 else [a, b, c])
        index = mesh.polygons[tri.polygon_index].material_index
        slot = obj.material_slots[index] if index < len(obj.material_slots) else None
        mat = slot.material if slot else None
        rgb = mat.diffuse_color[:3] if mat else (0.7, 0.7, 0.7)
        if not all(math.isfinite(n) for n in rgb):
            raise ValueError('Invalid material color.')
        colors.append([round(max(0.0, min(1.0, n)), 4) for n in rgb])
    data = json.dumps(dict(vertices=vertices, triangles=triangles, colors=colors),
                      separators=(',', ':'), allow_nan=False)
    if len(data) > 32000:
        raise ValueError('Mesh exceeds 32000 characters. Simplify the mesh first.')
    target = Path(bpy.data.filepath).with_name('jatpop-mesh.json')
    with target.open('x', encoding='utf-8') as output:
        output.write(data)
    print('Jatpop mesh exported:', len(vertices), 'vertices,', len(triangles), 'triangles')


export_mesh()
