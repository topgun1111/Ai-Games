import importlib.util, os, re, subprocess, json, urllib.request
s = importlib.util.spec_from_file_location('d', 'scripts/ftp-deploy.py'); d = importlib.util.module_from_spec(s); s.loader.exec_module(d)
r = subprocess.run(['dig','+short','@ns1.alastyr.com','playtownenglish.com','A'],capture_output=True,text=True).stdout.split()
for x in [x for x in r if re.match(r'^[\d.]+$', x)]:
    for p in ('','games/taxi/','sitemap.php','bank/','data/word-bank/','deneme.html'):
        c = subprocess.run(['curl','-sSk','--max-time','25','--resolve',f'playtownenglish.com:443:{x}','-w','\n%{http_code} %{size_download}',f'https://playtownenglish.com/{p}'],capture_output=True,text=True)
        t = re.search(r'<title>(.*?)</title>', c.stdout, re.S)
        print('BAK web', p or '/', c.stdout.rsplit('\n',1)[-1], (t.group(1).strip()[:80] if t else ''), c.stderr[:120], flush=True)
ftp = d.connect(); print('BAK ftp girdi', flush=True)
have = {}
def walk(p):
    for name, f in ftp.mlsd(p or '.', ['type','size','modify']):
        if name in ('.','..'): continue
        q = f'{p}/{name}' if p else name
        if f['type'] == 'dir': walk(q)
        elif f['type'] == 'file': have[q] = (int(f.get('size',0)), f.get('modify',''))
walk('')
m = json.load(urllib.request.urlopen('https://github.com/topgun1111/Ai-Games/releases/latest/download/game-manifest.json'))
want = {f['path']: f['size'] for f in m['files']}
ok = [p for p in want if p in have and have[p][0] == want[p]]
print('BAK surum', m['releaseId'][:7], 'olmasi gereken', len(want), 'tamam', len(ok), 'eksik', sum(p not in have for p in want), 'boyutu farkli', [p for p in want if p in have and have[p][0]!=want[p]][:5])
print('BAK ilk eksikler', [p for p in want if p not in have][:6]); print('BAK yarim', [p for p in have if p.endswith('.yeni')][:5])
last = sorted(have.items(), key=lambda k: k[1][1])[-3:]; print('BAK en son yazilan', last); print('BAK ust klasor', sorted({p.split('/')[0] for p in have})); ftp.quit()
