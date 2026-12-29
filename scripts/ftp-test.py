import importlib.util, io, os, socket, subprocess
s = importlib.util.spec_from_file_location('d', 'scripts/ftp-deploy.py'); d = importlib.util.module_from_spec(s); s.loader.exec_module(d)
ftp = d.connect(); print('Giris tamam. Klasor:', ftp.pwd()); print('Icindekiler:', ftp.nlst())
put = lambda n, t: ftp.storbinary('STOR ' + n, io.BytesIO(t.encode()))
put('deneme.html', '<!doctype html><meta charset="utf-8"><title>Deneme</title><h1>Merhaba! Yükleme çalışıyor.</h1>\n')
put('deneme-surum.php', '<?php echo "PHP ", PHP_VERSION;')
ip = socket.gethostbyname(os.environ['FTP_HOST'])
for n in ('deneme.html', 'deneme-surum.php'):
    for scheme, port in (('http', 80), ('https', 443)):
        r = subprocess.run(['curl', '-sSk', '--max-time', '30', '--resolve', f'playtownenglish.com:{port}:{ip}', '-w', '\n[%{http_code}]', f'{scheme}://playtownenglish.com/{n}'], capture_output=True, text=True)
        print(scheme, n, '->', r.stdout[:300], r.stderr[:200])
ftp.delete('deneme-surum.php'); print('Surum dosyasi silindi; deneme.html duruyor.'); ftp.quit()
