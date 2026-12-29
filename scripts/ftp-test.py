import ftplib, importlib.util, io, os, pathlib, subprocess, time
s = importlib.util.spec_from_file_location('d', 'scripts/ftp-deploy.py'); d = importlib.util.module_from_spec(s); s.loader.exec_module(d)
ftp = d.connect(); print('BAK ftp girdi', flush=True)
home = pathlib.Path('/tmp/h'); root = home/'public_html'; root.mkdir(parents=True, exist_ok=True)
subprocess.run(['php','hosting/update.php'], env={**os.environ,'PLAYTOWN_HOME':str(home)}, check=True)
def listing(ftp):
    have = {}
    def walk(p):
        for name, f in ftp.mlsd(p or '.', ['type','size']):
            if name in ('.','..'): continue
            q = f'{p}/{name}' if p else name
            if f['type'] == 'dir': walk(q)
            elif f['type'] == 'file': have[q] = int(f.get('size',0))
    walk(''); return have
want = {p.relative_to(root).as_posix(): p.stat().st_size for p in root.rglob('*') if p.is_file() and p.name != '.htaccess'}
have = listing(ftp); todo = [n for n in want if have.get(n) != want[n]]
print('BAK once: tamam', len(want)-len(todo), '/', len(want), 'gonderilecek', len(todo), round(sum(want[n] for n in todo)/1048576), 'MB', flush=True)
buf = io.BytesIO()
try: ftp.retrbinary('RETR .htaccess', buf.write)
except ftplib.error_perm: pass
if b'# BEGIN PlayTown' not in buf.getvalue():
    ftp.storbinary('STOR .htaccess', io.BytesIO((root/'.htaccess').read_bytes() + b'\n' + buf.getvalue())); print('BAK kurallar eklendi', flush=True)
d.make_dirs(ftp, todo); ftp.close()
for r in (1, 2):
    g = [n for n in todo if d.rank(n) == r]
    if g: d.upload(root, g)
ftp = d.connect(); have = listing(ftp); left = [n for n in want if have.get(n) != want[n]]
print('BAK sonra: tamam', len(want)-len(left), '/', len(want), 'eksik', left[:5], flush=True); ftp.quit()
if left: raise SystemExit(1)
