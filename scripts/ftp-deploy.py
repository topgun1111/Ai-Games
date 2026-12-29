#!/usr/bin/env python3
"""Derlenmiş siteyi (dist/) FTPS ile barındırmaya yükler; yalnız değişen dosyalar gider.

Kullanım: FTP_HOST=... FTP_USER=... FTP_PASSWORD=... python3 scripts/ftp-deploy.py dist
Sunucudaki .deploy-manifest.json son yüklemenin listesidir. Yalnız o listede olup artık sitede
olmayan dosyalar silinir; bu yüzden data/ ve barındırmanın kendi dosyalarına dokunulmaz.
"""
import ftplib, hashlib, io, json, os, ssl, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

MANIFEST = '.deploy-manifest.json'
WORKERS = 4


class FTPS(ftplib.FTP_TLS):
    """Bazı sunucular veri bağlantısında aynı TLS oturumunu ister."""
    def ntransfercmd(self, cmd, rest=None):
        conn, size = ftplib.FTP.ntransfercmd(self, cmd, rest)
        if self._prot_p:
            conn = self.context.wrap_socket(conn, server_hostname=self.host, session=self.sock.session)
        return conn, size


def connect():
    for attempt in range(6):  # sunucu ilk bağlantıya bazen hiç cevap vermiyor
        ftp = FTPS(context=ssl.create_default_context(), timeout=20)
        try:
            ftp.connect(os.environ['FTP_HOST'], int(os.environ.get('FTP_PORT') or 21))
            break
        except (OSError, EOFError) as e:
            if attempt == 5:
                raise
            print(f'Bağlanılamadı ({type(e).__name__}), yeniden deneniyor.', flush=True)
            time.sleep(10)
    ftp.sock.settimeout(60)
    ftp.timeout = 60
    ftp.login(os.environ['FTP_USER'], os.environ['FTP_PASSWORD'])
    ftp.prot_p()
    try:  # Ana hesapta site public_html içindedir; ayrı FTP hesabı doğrudan oraya açılır.
        ftp.cwd('public_html')
    except ftplib.error_perm:
        pass
    return ftp


def protected(path):
    return path == MANIFEST or path.split('/')[0] in ('data', '.well-known', 'cgi-bin') or '..' in path.split('/')


def local_files(root):
    files = {}
    for p in sorted(root.rglob('*')):
        if p.is_file():
            name = p.relative_to(root).as_posix()
            if protected(name):
                raise SystemExit(f'Bu yol yüklenemez: {name}')
            files[name] = hashlib.sha256(p.read_bytes()).hexdigest()
    if 'index.php' not in files or '.htaccess' not in files:
        raise SystemExit('dist eksik: önce "npm run build && node scripts/host.mjs" çalıştırın.')
    return files


def remote_manifest(ftp):
    buf = io.BytesIO()
    try:
        ftp.retrbinary(f'RETR {MANIFEST}', buf.write)
    except ftplib.error_perm as e:
        if str(e).startswith('550'):
            return {}
        raise
    return json.loads(buf.getvalue())


def rank(name):
    """Önce resim, ses ve kod; sayfalar sonra: yeni sayfa henüz gelmemiş dosyayı istemesin."""
    if name == '.htaccess':
        return 0
    return 2 if name.endswith(('.php', '.html', '.json')) else 1


def make_dirs(ftp, names):
    dirs = {'/'.join(n.split('/')[:i]) for n in names for i in range(1, n.count('/') + 1)}
    for d in sorted(dirs):
        try:
            ftp.mkd(d)
        except ftplib.error_perm:
            pass  # zaten var


def upload(root, names):
    local, opened, lock, done = threading.local(), [], threading.Lock(), [0]

    def put(ftp, name):
        tmp = name + '.yukleniyor'
        with open(root / name, 'rb') as f:
            ftp.storbinary('STOR ' + tmp, f, 65536)
        ftp.rename(tmp, name)

    def one(name):
        for attempt in range(4):
            try:
                if getattr(local, 'ftp', None) is None:
                    local.ftp = connect()
                    with lock:
                        opened.append(local.ftp)
                put(local.ftp, name)
                break
            except (*ftplib.all_errors, EOFError):
                local.ftp = None
                if attempt == 3:
                    raise
        with lock:
            done[0] += 1
            if done[0] % 100 == 0 or done[0] == len(names):
                print(f'  {done[0]}/{len(names)}', flush=True)

    with ThreadPoolExecutor(WORKERS) as pool:
        list(pool.map(one, names))
    for ftp in opened:
        try:
            ftp.quit()
        except (*ftplib.all_errors, EOFError):
            pass


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist')
    files = local_files(root)
    ftp = connect()
    old = remote_manifest(ftp)
    changed = [n for n, h in files.items() if old.get(n) != h]
    gone = [n for n in old if n not in files and not protected(n)]
    print(f'Sitede {len(files)} dosya; {len(changed)} yüklenecek, {len(gone)} silinecek.', flush=True)
    make_dirs(ftp, changed)
    ftp.close()
    for r in (0, 1, 2):
        group = [n for n in changed if rank(n) == r]
        if group:
            upload(root, group)
    ftp = connect()  # uzun yüklemede ilk bağlantı kapanmış olabilir
    for name in gone:
        try:
            ftp.delete(name)
        except ftplib.error_perm:
            pass
    ftp.storbinary('STOR ' + MANIFEST, io.BytesIO(json.dumps(files).encode()))
    ftp.quit()
    print('Yükleme bitti.')


if __name__ == '__main__':
    main()
