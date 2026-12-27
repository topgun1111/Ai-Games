"""Freeze! salon kayıtlarını toplar: python freeze_pack.py KAYIT ../../games/freeze/voice   Her klasör bir mp3 olur (more, hall2, hall3, hall4); yerleri halls.json yazar."""
import json, os, shutil, subprocess, sys, tempfile
src, out = sys.argv[1:3]; idx = {}
for d in ('more', 'hall2', 'hall3', 'hall4'):
    with tempfile.TemporaryDirectory() as t: subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'echo.py'), f'{src}/{d}', t], check=True); shutil.copy(t + '/voice.mp3', f'{out}/{d}.mp3'); idx[d] = json.load(open(t + '/voice.json'))
json.dump(idx, open(out + '/halls.json', 'w'))
