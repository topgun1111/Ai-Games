"""Taslak: python try.py CIKTI.png genişlik örnek [eşya:yer,eşya:yer ...]"""
from room import *
out, w, n = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); s = setup(w, round(w * 9 / 16), n); outside(); shell(); furniture(); daylight(); camera_at(0, 0)
for p in (sys.argv[4].split(',') if len(sys.argv) > 4 else []): place(*p.split(':'))
s.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
