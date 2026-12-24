"""Kayıtları ünite paketlerine (mp3) çevirir ve bank/voices/index.json dosyasını yazar.
Kullanım: python pack.py CALISMA_KLASORU
Çalışma klasöründe kaydı olmayan metin için bankadaki hazır kayıt aynen kullanılır; yeni kelime eklerken eskileri yeniden üretmek gerekmez."""
import hashlib, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import json, os, glob
import re
here = os.path.dirname(os.path.abspath(__file__)); work = sys.argv[1]; out = here + '/../../bank/voices'
src = open(here + '/record.py', encoding='utf8').read().replace('from voicekit import *', 'import re'); ns = {'__file__': here + '/record.py', '__name__': 'x'}
exec(compile(src, 'record.py', 'exec'), ns)   # jobs, key ve name: ses modeli yüklenmeden
def mp3(f):
    # Parçalar uç uca eklenince de geçerli mp3 olsun diye başlık yazılmaz.
    return subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', '-f', 'mp3', '-'], check=True, capture_output=True).stdout
jobs = list(ns['jobs']()); files = {ns['name'](t, v, s) for _, t, v, s in jobs}
old = {}
for f, (file, a, n) in ns['packed']().items():
    if f in files or f == ns['name']('cheer', 'crowd'): old[f] = open(f'{out}/{file}', 'rb').read()[a:a + n]
fresh = {f for f in files if os.path.exists(f'{work}/{f}.flac')}; missing = files - fresh - set(old)
if missing: sys.exit(f'{len(missing)} kayıt eksik; önce record.py bitmeli')
with ThreadPoolExecutor(4) as pool: data = {**old, **dict(zip(fresh, pool.map(lambda f: mp3(f'{work}/{f}.flac'), fresh)))}
packs = {}
for pack, t, v, s in jobs: packs.setdefault(pack, {}).setdefault(v, {})[ns['key'](t)] = data[ns['name'](t, v, s)]
packs['feedback'].setdefault('crowd', {})['cheer'] = mp3(work + '/cheer.flac') if os.path.exists(work + '/cheer.flac') else old[ns['name']('cheer', 'crowd')]
os.makedirs(out, exist_ok=True)
for f in glob.glob(out + '/*.mp3'): os.remove(f)
index = {'v': 1, 'packs': {}}
for pack, by in packs.items():
    blob = b''; clips = {}
    for v, items in by.items():
        for k, b in items.items(): clips.setdefault(v, {})[k] = [len(blob), len(b)]; blob += b
    file = f'{pack}-{hashlib.sha256(blob).hexdigest()[:10]}.mp3'
    open(f'{out}/{file}', 'wb').write(blob); index['packs'][pack] = {'file': file, 'clips': clips}
json.dump(index, open(out + '/index.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(packs), 'paket,', sum(os.path.getsize(f) for f in glob.glob(out + '/*')) // 1024, 'KB')
