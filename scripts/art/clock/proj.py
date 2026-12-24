"""Dünya -> görüntü (0..1, sol üst) izdüşüm matrisi: python proj.py CIKTI/proj.json"""
import json
from render import *
s = scene(2880, 1); d = (Vector(CAM) - Vector(TGT)).length; c = kit.camera(CAM, TGT, lens=36 * d / W_); bpy.context.view_layer.update()
P = c.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=2880, y=1620) @ c.matrix_world.inverted()
r = [[(P[0][j] + P[3][j]) / 2 for j in range(4)], [(P[3][j] - P[1][j]) / 2 for j in range(4)], [P[3][j] for j in range(4)]]
from bpy_extras.object_utils import world_to_camera_view as wcv
v = Vector((3, 0, 5, 1)); q = [sum(a * b for a, b in zip(k, v)) for k in r]; w = wcv(s, c, Vector((3, 0, 5))); print(q[0] / q[2], q[1] / q[2], w.x, 1 - w.y)
rooms = dict(bedroom=(-13.2, -8.8, 3.95, 7.2), bathroom=(-8.5, -4.1, 3.95, 7.2), kitchen=(-13.2, -8.8, .35, 3.6), living=(-8.5, -4.1, .35, 3.6), classroom=(4.1, 9.7, 3.95, 7.2), lunch=(4.1, 9.7, .35, 3.4))
json.dump(dict(m=[[round(x, 7) for x in k] for k in r], rooms=rooms), open(sys.argv[1], 'w'))
