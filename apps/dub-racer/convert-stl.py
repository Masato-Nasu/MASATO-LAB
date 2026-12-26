# Blender 4.3+: blender -b --python convert-stl.py -- car2.STL mazz.bin
import bpy, struct, sys
source, output = sys.argv[sys.argv.index('--')+1:]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.wm.stl_import(filepath=source)
obj = bpy.context.object
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=.00005)
bpy.ops.object.mode_set(mode='OBJECT')
dec = obj.modifiers.new('Game detail', 'DECIMATE')
dec.ratio = .045
bpy.ops.object.modifier_apply(modifier=dec.name)
mesh = obj.data
mesh.calc_loop_triangles()
assert len(mesh.vertices) < 65536
bounds = [(min(v.co[i] for v in mesh.vertices), max(v.co[i] for v in mesh.vertices)) for i in range(3)]
cx, cy, floor = sum(bounds[0])/2, sum(bounds[1])/2, bounds[2][0]
with open(output, 'wb') as f:
    f.write(struct.pack('<II', len(mesh.vertices), len(mesh.loop_triangles)))
    for v in mesh.vertices:
        x, y, z = v.co
        f.write(struct.pack('<hhh', round((x-cx)*45), round((z-floor)*45), round(-(y-cy)*45)))
    for tri in mesh.loop_triangles:
        f.write(struct.pack('<HHH', *tri.vertices))
print(len(mesh.vertices), len(mesh.loop_triangles))
