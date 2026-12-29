import os, re, socket, subprocess
def dig(at): return [x for x in subprocess.run(['dig','+short','+time=5','+tries=3',at,'playtownenglish.com','A'],capture_output=True,text=True).stdout.split() if re.match(r'^[\d.]+$', x)]
ips = []
for ns in ('@ns1.alastyr.com','@ns2.alastyr.com','@ns3.alastyr.com','@demeter.alastyr.com'):
    ips = dig(ns)
    if ips: print('BAK adres', ns); break
own = socket.gethostbyname(os.environ['FTP_HOST'])
for ip in dict.fromkeys(ips + [own]):
    print('BAK ---', 'site adresi' if ip in ips else 'sunucu adresi', ip)
    for p in ('','games/taxi/','sitemap.php','topics/','bank/','bank/api.php','data/word-bank/','olmayan-sayfa','games/taxi/preview.webp'):
        c = subprocess.run(['curl','-sSk','--max-time','25','--resolve',f'playtownenglish.com:443:{ip}','-w','\n%{http_code} %{size_download} %{content_type} %{time_total}s','https://playtownenglish.com/'+p],capture_output=True)
        o = c.stdout.decode('utf-8','replace'); t = re.search(r'<title>(.*?)</title>', o, re.S)
        print('BAK', '/'+p, o.rsplit('\n',1)[-1], '|', t.group(1).strip()[:80] if t else '', c.stderr.decode()[:100], flush=True)
        if c.returncode: break
