#!/usr/bin/env python3
"""Yayınlanan siteyi FTPS ile barındırmaya (Alastyr) gönderir; yalnız değişen dosyalar gider (AG-079).

Kullanım: FTP_HOST=... FTP_USER=... FTP_PASSWORD=... python3 scripts/ftp-deploy.py <site klasörü>
Klasörü hosting/update.php son yayından hazırlar (bkz. .github/workflows/hosting.yml).
Sunucudaki .deploy-manifest.json son gönderilenlerin listesidir. Yalnız o listede olup artık sitede
olmayan dosyalar silinir; data/ klasörüne ve barındırmanın kendi dosyalarına dokunulmaz.
"""
import ftplib, hashlib, io, json, os, re, ssl, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

MANIFEST = '.deploy-manifest.json'
WORKERS = 4
ERRORS = (*ftplib.all_errors, EOFError)
TEXT = ('.php', '.html', '.js', '.mjs', '.css', '.json', '.txt', '.svg')
BLOCK = re.compile(rb'# BEGIN PlayTown\n.*?# END PlayTown\n', re.S)


class FTPS(ftplib.FTP_TLS):
    """Bazı sunucular veri bağlantısında aynı TLS oturumunu ister."""
    def ntransfercmd(self, cmd, rest=None):
        conn, size = ftplib.FTP.ntransfercmd(self, cmd, rest)
        if self._prot_p:
            conn = self.context.wrap_socket(conn, server_hostname=self.host, session=self.sock.session)
        return conn, size


def connect():
    for attempt in range(8):  # sunucu GitHub'dan gelen bağlantıya bazen hiç cevap vermiyor
        ftp = FTPS(context=ssl.create_default_context(), timeout=20)
        try:
            ftp.connect(os.environ['FTP_HOST'], int(os.environ.get('FTP_PORT') or 21))
            break
        except (OSError, EOFError) as e:
            if attempt == 7:
                raise SystemExit(f'Sunucuya bağlanılamadı ({type(e).__name__}). İşi yeniden çalıştırın: başka bir makineden denenir.')
            print(f'Bağlanılamadı ({type(e).__name__}), yeniden deneniyor.', flush=True)
            time.sleep(10)
    ftp.timeout = 60
    ftp.sock.settimeout(60)
    ftp.login(os.environ['FTP_USER'], os.environ['FTP_PASSWORD'])
    ftp.prot_p()
    try:  # Ana hesapta site public_html içindedir; ayrı FTP hesabı doğrudan oraya açılır.
        ftp.cwd('public_html')
    except ftplib.error_perm:
        pass
    return ftp


def protected(path):
    parts = path.split('/')
    return path == MANIFEST or parts[0] in ('data', '.well-known', 'cgi-bin') or '..' in parts


def local_files(root):
    files = {}
    for p in sorted(root.rglob('*')):
        if p.is_file() and p.name != '.htaccess':
            name = p.relative_to(root).as_posix()
            if protected(name):
                raise SystemExit(f'Bu yol gönderilemez: {name}')
            files[name] = hashlib.sha256(p.read_bytes()).hexdigest()
    if 'index.php' not in files:
        raise SystemExit('Site klasöründe index.php yok.')
    return files


def read(ftp, name):
    buf = io.BytesIO()
    try:
        ftp.retrbinary(f'RETR {name}', buf.write)
    except ftplib.error_perm as e:
        if str(e).startswith('550'):
            return b''
        raise
    return buf.getvalue()


def sizes(ftp):
    """Sunucudaki dosyalar ve boyutları."""
    have = {}

    def walk(folder):
        for name, facts in list(ftp.mlsd(folder or '.', ['type', 'size'])):
            path = f'{folder}/{name}' if folder else name
            if name in ('.', '..') or protected(path):
                continue
            if facts['type'] == 'dir':
                walk(path)
            elif facts['type'] == 'file':
                have[path] = int(facts.get('size', -1))
    walk('')
    return have


def make_dirs(ftp, names):
    for d in sorted({'/'.join(n.split('/')[:i]) for n in names for i in range(1, n.count('/') + 1)}):
        try:
            ftp.mkd(d)
        except ftplib.error_perm:
            pass  # zaten var


def put(ftp, name, data):
    ftp.storbinary(f'STOR {name}.yukleniyor', data, 65536)
    ftp.rename(f'{name}.yukleniyor', name)


def put_rules(ftp, root):
    """.htaccess içinde yalnız kendi bölümümüzü yeniler; cPanel'in satırları kalır."""
    for p in sorted(root.rglob('.htaccess')):
        name = p.relative_to(root).as_posix()
        block = BLOCK.search(p.read_bytes())
        if not block:
            raise SystemExit(f'{name} içinde PlayTown bölümü yok.')
        old = read(ftp, name)
        rest = BLOCK.sub(b'', old).strip()
        new = block.group(0) + (b'\n' + rest + b'\n' if rest else b'')
        if new != old:
            make_dirs(ftp, [name])
            put(ftp, name, io.BytesIO(new))
            print(f'Kurallar yenilendi: {name}', flush=True)


def rank(name):
    """Önce resim, ses ve kod; sayfalar sonra: yeni sayfa henüz gelmemiş dosyayı istemesin."""
    return 2 if name.endswith(('.php', '.html', '.json')) else 1


def upload(root, names):
    local, opened, lock, done = threading.local(), [], threading.Lock(), [0]

    def one(name):
        for attempt in range(4):
            try:
                if getattr(local, 'ftp', None) is None:
                    local.ftp = connect()
                    with lock:
                        opened.append(local.ftp)
                with open(root / name, 'rb') as f:
                    put(local.ftp, name, f)
                break
            except ERRORS:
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
        except ERRORS:
            pass


def main():
    root = Path(sys.argv[1])
    files = local_files(root)
    ftp = connect()
    old, have = json.loads(read(ftp, MANIFEST) or b'{}'), sizes(ftp)
    changed = []
    for name, sha in files.items():
        # İlk gönderimde liste yoktur: yazı dosyaları hep gider, boyutu aynı olan resim ve ses aynı sayılır.
        same = old[name] == sha if name in old else not name.endswith(TEXT)
        if not same or have.get(name) != (root / name).stat().st_size:
            changed.append(name)
    gone = [n for n in old if n not in files and not protected(n)]
    print(f'Sitede {len(files)} dosya; {len(changed)} gönderilecek, {len(gone)} silinecek.', flush=True)
    put_rules(ftp, root)
    make_dirs(ftp, changed)
    ftp.close()
    for r in (1, 2):
        group = [n for n in changed if rank(n) == r]
        if group:
            upload(root, group)
    ftp = connect()  # uzun yüklemede ilk bağlantı kapanmış olabilir
    for name in gone:
        try:
            ftp.delete(name)
        except ftplib.error_perm:
            pass
    have = sizes(ftp)
    bad = [n for n in files if have.get(n) != (root / n).stat().st_size]
    if bad:
        raise SystemExit(f'{len(bad)} dosya sunucuda eksik ya da farklı: {bad[:5]}')
    ftp.storbinary('STOR ' + MANIFEST, io.BytesIO(json.dumps(files).encode()))
    ftp.quit()
    print(f'Bitti: {len(files)} dosyanın hepsi sunucuda.')
    if os.environ.get('GITHUB_OUTPUT'):  # sonraki adım (scripts/indexnow.mjs) değişiklik yoksa çalışmaz
        with open(os.environ['GITHUB_OUTPUT'], 'a') as out:
            print(f'sent={len(changed)}', file=out)


if __name__ == '__main__':
    main()
