"""Orman sahnesini Blender'da kurar ve çevre görüntülerini üretir.
python stage.py MODELLER ZEMIN CIKTI pano <gunduz|aksam|gece> [genislik] [ornek]   -> <tema>.hdr (küresel)
python stage.py MODELLER ZEMIN CIKTI view x y z tx ty tz <tema> [w h ornek]          -> view.png (deneme)"""
import sys, os
import numpy as np
from kit import *
import bpy
from mathutils import Vector, Matrix

MOD, GND, OUT, MODE = sys.argv[1:5]
s = reset()
D = np.load(f'{MOD}/models.npy', allow_pickle=True).item()
L = np.load(f'{MOD}/layout.npy', allow_pickle=True)


def img(k, path, uv, data=False):
    t = k.n('TexImage')
    t.image = bpy.data.images.load(path)
    if data:
        t.image.colorspace_settings.name = 'Non-Color'
    k.t.links.new(uv, t.inputs[0])
    return t


def flipped(k):
    sep = k.n('SeparateXYZ', {'Vector': k.n('UVMap').outputs[0]})
    y = k.n('Math', {0: 1., 1: sep.outputs[1]}, operation='SUBTRACT').outputs[0]
    return k.n('CombineXYZ', {'X': sep.outputs[0], 'Y': y}).outputs[0]


def solid(name, tex=None, nor=None, rough=.8, alpha=None, trans=0., tint=True):
    k = Nodes(name)
    uv = flipped(k)
    c = k.n('VertexColor', layer_name='Col').outputs[0]
    if tex:
        t = img(k, f'{MOD}/{tex}', uv)
        c = k.mixc(1., t.outputs[0], c, 'MULTIPLY') if tint else t.outputs[0]
    p = {'Base Color': c, 'Roughness': rough}
    if nor:
        p['Normal'] = k.n('NormalMap', {'Color': img(k, f'{MOD}/{nor}', uv, True).outputs[0], 'Strength': 1.}).outputs[0]
    b = k.n('BsdfPrincipled', p).outputs[0]
    if trans:
        q = k.n('BsdfTranslucent', {'Color': k.mixc(1., c, (1., 1.05, .55), 'MULTIPLY')}).outputs[0]
        b = k.n('MixShader', {0: trans, 1: b, 2: q}).outputs[0]
    if alpha:
        a = img(k, f'{MOD}/{alpha}', uv, True).outputs[0]
        b = k.n('MixShader', {0: k.n('Math', {0: a, 1: .5}, operation='GREATER_THAN').outputs[0], 1: k.n('BsdfTransparent').outputs[0], 2: b}).outputs[0]
    return k.out(b)


stone, bark = solid('stone', 'stone.png', 'stone_n.png'), solid('bark', 'bark.png', 'bark_n.png', .9)
leaf, plain = solid('leaf', 'leaf_rgb.png', 'leaf_n.png', .5, 'leaf_a.png', .45), solid('plain', rough=.4)


def mat(n):
    if n.startswith(('plant', 'foliage')):
        return leaf
    if n.startswith('tree'):
        return bark
    if n.startswith(('wall', 'gate', 'bowl', 'rock')):
        return stone
    if n.startswith('fruit_') and n[6:] in ('orange', 'apple', 'plum', 'peach', 'melon', 'lemon'):
        return solid(n, n + '.png', n + '_n.png', .35, tint=False)
    return plain


meshes = {}


def place(n, x, y, z, a, k):
    if n not in meshes:
        q = D[n]
        o = add(Mesh(q['v'], q['f'], q['c'], q['uv']), n, mat(n))
        meshes[n] = o.data
        bpy.data.objects.remove(o)
    o = bpy.data.objects.new(n, meshes[n])
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Scale(k, 4)
    s.collection.objects.link(o)
    return o


for n, x, y, z, a, k in L:
    place(n, x, y, z, a, k)
import models
for x, y, r, i, k, a in models.ROCKS:
    place(f'rock_{i}', x, y, .5, a, k)

k = Nodes('ground')
p = k.n('NewGeometry').outputs['Position']
uv = k.n('VectorMath', {0: k.n('VectorMath', {0: p, 1: (1 / 64, 1 / 64, 0)}, operation='MULTIPLY').outputs[0], 1: (.5, .5, 0)}, operation='ADD').outputs[0]
t = img(k, f'{GND}/color.png', uv); t.extension = 'MIRROR' if hasattr(t, 'extension') else t.extension
add(grid(2, 2, lambda u, v: ((u - .5) * 200, (v - .5) * 200, 0 * u)), 'g', k.out(k.n('BsdfDiffuse', {'Color': t.outputs[0]}).outputs[0]))

THEME = {
    'gunduz': dict(sky=[(0, '#7fae8a'), (.08, '#cfe8c8'), (.3, '#bfe3f2'), (1, '#5fa8e6')], power=1.15, sun=('#fff0cf', 5.2, 50, 215)),
    'aksam': dict(sky=[(0, '#d9733a'), (.10, '#ffb45e'), (.32, '#ff9a86'), (1, '#6f74c4')], power=.85, sun=('#ffa04d', 6.2, 20, 235)),
    'gece': dict(sky=[(0, '#0f2a44'), (.12, '#1d4a6e'), (.4, '#142f5c'), (1, '#070f2c')], power=.55, sun=('#8fb8ff', .85, 48, 150)),
}


def light(name):
    th = THEME[name]
    w = s.world; w.use_nodes = True; t = w.node_tree; t.nodes.clear()
    N = Nodes.__new__(Nodes); N.t = t
    d = N.n('TexCoord').outputs['Generated']
    z = N.n('SeparateXYZ', {'Vector': d}).outputs[2]
    c = N.ramp(z, [(a, rgb(h)) for a, h in th['sky']])
    cl = N.n('TexNoise', {'Vector': N.n('VectorMath', {0: d, 1: (1, 1, 3.)}, operation='MULTIPLY').outputs[0], 'Scale': 2.4, 'Detail': 7., 'Roughness': .6}).outputs[0]
    if name == 'gece':
        st = N.n('TexVoronoi', {'Vector': d, 'Scale': 70.}).outputs[0]
        c = N.mixc(N.ramp(st, [(0, 1.), (.045, 0.)]), c, (3., 3.2, 4.))
    else:
        c = N.mixc(N.ramp(cl, [(.5, 0.), (.72, .8)]), c, tuple(rgb('#ffffff' if name == 'gunduz' else '#ffd2b0') * 1.25))
    o = t.nodes.new('ShaderNodeOutputWorld')
    t.links.new(N.n('Background', {'Color': c, 'Strength': th['power']}).outputs[0], o.inputs[0])
    col, e, el, az = th['sun']
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.color = rgb(col); l.angle = .02
    b = bpy.data.objects.new('sun', l); s.collection.objects.link(b)
    el, az = math.radians(el), math.radians(az)     # az: güneşin bulunduğu yön (0 doğu, 90 kuzey)
    v = Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
    b.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
    if name != 'gunduz':
        for n, x, y, z, a, q in L:
            if n == 'bowl':
                f = bpy.data.lights.new('f', 'POINT'); f.energy = 260 if name == 'gece' else 60; f.color = (1, .45, .12); f.shadow_soft_size = .4
                fo = bpy.data.objects.new('f', f); fo.location = (x, y, 2.7); s.collection.objects.link(fo)


cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
s.cycles.use_denoising = True
s.cycles.max_bounces, s.cycles.transparent_max_bounces, s.cycles.diffuse_bounces = 5, 12, 3
s.cycles.sample_clamp_indirect = 6
a = sys.argv[5:]
if MODE == 'pano':
    light(a[0])
    W = int(a[1]) if len(a) > 1 else 3072
    s.cycles.samples = int(a[2]) if len(a) > 2 else 48
    cam.type = 'PANO'
    cam.panorama_type = 'EQUIRECTANGULAR'
    co.location = (0, 0, 2.2)
    co.rotation_euler = (math.pi / 2, 0, 0)     # ortası kuzey
    s.render.resolution_x, s.render.resolution_y = W, W // 2
    s.render.image_settings.file_format = 'HDR'
    s.render.filepath = f'{OUT}/{a[0]}.hdr'
else:
    x, y, z, tx, ty, tz = map(float, a[:6])
    light(a[6])
    co.location = (x, y, z); co.rotation_euler = (Vector((tx, ty, tz)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    cam.lens = 35
    w, h, n = [int(q) for q in a[7:10]] if len(a) > 7 else (1280, 720, 24)
    if len(a) > 10:
        F = models.FRUIT
        for i, f in enumerate(F):
            for q in ('fruit_', 'stem_', 'sticker_'):
                place(q + f, -7.5 + 3 * i, 1, 1.1, 0, 1.2)
        for i in range(4):
            place(f'berry_{i}', -3 + 2 * i, -2, .35, 0, .4)
        place('worm_head', 4, -2, .4, 2.6, .4); place('worm_eyes', 4, -2, .4, 2.6, .4); place('magnet', 6, -2, 1, 0, .6)
        for i, q in enumerate(('shroom_a', 'shroom_b', 'grass_a', 'daisy_a', 'plant_flower', 'plant_monstera', 'plant_calathea', 'plant_fern')):
            place(q, -8 + 2.3 * i, 5, 0, 0, 1)
    s.render.resolution_x, s.render.resolution_y = w, h
    s.cycles.samples = n
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.render.filepath = f'{OUT}/view.png'
bpy.ops.render.render(write_still=True)
