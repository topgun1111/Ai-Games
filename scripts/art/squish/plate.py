"""Boş sahne (duvar ve masa), 2.6 kat geniş açı: dar ve geniş ekranlarda karenin çevresini doldurur. python plate.py straight|strong CIKTI.png"""
import sys
who, out = sys.argv[1:3]
if who == 'strong': s = open('strong.py' if __import__('os').path.exists('strong.py') else 'squish2.py').read(); a = ['x', '[]', '75', '24', 'x']
else: s = open('var.py').read(); a = ['x', who, '75', '24', 'x']
sys.argv = a; exec(s[:s.index('\nfor f in FR:')])
for o in S.collection.all_objects: o.hide_render = not (o.name == 'bg' or o.type in ('LIGHT', 'CAMERA'))
cd.lens /= 2.6; S.render.filepath = __import__('os').path.abspath(out); bpy.ops.render.render(write_still=True)
