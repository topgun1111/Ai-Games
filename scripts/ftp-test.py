import importlib.util, os, re, socket, subprocess
s = importlib.util.spec_from_file_location('d', 'scripts/ftp-deploy.py'); d = importlib.util.module_from_spec(s); s.loader.exec_module(d)
def get(ip, url):
    host = url.split('/')[2]; port = 443 if url.startswith('https') else 80
    r = subprocess.run(['curl','-sSk','--max-time','25','--resolve',f'{host}:{port}:{ip}','-D','-',url],capture_output=True,text=True).stdout
    t = re.sub(r'<style.*?</style>|<script.*?</script>|<[^>]+>',' ',r.split('\r\n\r\n',1)[-1],flags=re.S)
    return r.split('\r\n')[0]+' | '+' '.join(re.findall(r'(?im)^(?:server|location|x-powered-by):.*',r))+' | '+' '.join(t.split())[:350]
ip = socket.gethostbyname(os.environ['FTP_HOST'])
print('BAK A', get(ip,'http://playtownenglish.com/deneme.html'))
print('BAK B', get(ip,'http://www.playtownenglish.com/deneme.html'))
r = subprocess.run(['dig','+short','@ns1.alastyr.com','playtownenglish.com','A'],capture_output=True,text=True).stdout.split()
print('BAK ayni sunucu mu:', r == [ip], 'kayit var mi:', bool(r))
for x in r:
    if x != ip and re.match(r'^[\d.]+$', x): print('BAK C', get(x,'http://playtownenglish.com/deneme.html'))
ftp = d.connect(); print('BAK dosyalar', ftp.pwd(), sorted(ftp.nlst())); ftp.quit()
