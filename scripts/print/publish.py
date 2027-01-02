"""python3 publish.py g2u1 g2u2 ... : /tmp/print içindeki PDF'leri, sayfa resimlerini ve print.json kayıtlarını siteye hazırlar."""
import json, os, re, shutil, subprocess, sys, glob, tempfile
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); J = R + '/print/print.json'; D = json.load(open(J))
def shots(src, out, base, keep=lambda i: True):
    """PDF sayfalarını 1000x1414 ve 360x509 WebP yapar; dosya adlarını döndürür."""
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['pdftoppm', '-r', '150', '-png', src, t + '/p'], check=True); names = []
        for i, f in enumerate(sorted(glob.glob(t + '/*.png')), 1):
            if not keep(i): continue
            n = f'{base}-{len(names) + 1}'; p = Image.open(f).convert('RGB'); p.resize((1000, 1414), Image.LANCZOS).save(f'{out}/{n}.webp', quality=82, method=6); p.resize((360, 509), Image.LANCZOS).save(f'{out}/{n}-kucuk.webp', quality=80, method=6); names.append(n + '.webp')
    return names
for k in sys.argv[1:]:
    g, u = map(int, re.match(r'g(\d+)u(\d+)', k).groups()); src = f'/tmp/print/{k}'; out = f'{R}/print/{k}'; m = json.load(open(src + '/meta.json')); shutil.rmtree(out, True); os.makedirs(out)
    base = f'{g}-sinif-ingilizce-' + re.sub(r'[^a-z]+', '-', m['name'].lower()).strip('-')
    for f in ('calisma-kagidi', 'kelime-kartlari', 'kelime-kartlari-arkali', 'cumle-kartlari'): shutil.copy(f'{src}/{f}.pdf', out)
    sheet = shots(f'{src}/calisma-kagidi.pdf', out, base + '-calisma-kagidi'); front = shots(f'{src}/kelime-kartlari.pdf', out, base + '-kelime-kartlari'); back = shots(f'{src}/kelime-kartlari-arkali.pdf', out, base + '-kelime-kartlari-turkce', lambda i: i % 2 == 0); talk = shots(f'{src}/cumle-kartlari.pdf', out, base + '-cumle-kartlari')
    w, N = m['words'], len(front); last = w - 9 * (N - 1); who = f"{g}. sınıf İngilizce {u}. ünite {m['name']}"
    cards = [dict(title=f'{i + 1}. sayfa', text='9 kart' if i < N - 1 or last == 9 else f'{last} kart, {9 - last} boş', picture=p) for i, p in enumerate(front)]
    full = m.get('acts'); acts = f'{full or 11} etkinlik'; intro = 'Her sayfada birkaç bölüm (A, B, C) vardır' if full else 'Her sayfada tek bir iş vardır'
    D[f'{g}-{u}'] = {
        'kartlar': dict(about=f"{who} kartları: {w} resimli kelime kartı ve {m['pairs']} çift cümle kartı, ücretsiz PDF.", intro=f"Ünitenin {w} kelimesi için resimli kartlar, soru ve cevap için cümle kartları. Kesik çizgilerden kesin; boş kartları siz doldurun.",
            files=[dict(file='kelime-kartlari', title='Kelime kartları', text=f'{N} sayfa, {w} kart', pages=cards), dict(file='cumle-kartlari', title='Cümle kartları', text=f"{len(talk)} sayfa, {m['pairs']} soru ve cevap", pages=[dict(title=f'{i + 1}. sayfa', text='soru ve cevap', picture=p) for i, p in enumerate(talk)]),
                dict(file='kelime-kartlari-arkali', title='Arkası Türkçe kartlar', text=f'{2 * N} sayfa, çift taraflı baskı', pages=[dict(title=f'{i // 2 + 1}. sayfa', text='arka' if i % 2 else 'ön', picture=p) for i, p in enumerate(x for q in zip(front, back) for x in q)])],
            tips=['Cümle kartları: mavi soru kartlarını bir gruba, yeşil cevap kartlarını öbür gruba dağıtın; eşini bulan birlikte okusun.', 'Hafıza oyunu: kelime kartlarından iki takım basın, ters çevirip eşlerini bulsunlar.', 'Neresi eksik: beş kartı tahtaya asın, sınıf gözünü kapatsın, birini alın; eksik olanı söylesinler.', 'Sessiz sinema: bir öğrenci kart çeker ve canlandırır, sınıf tahmin eder.', 'Kalın kâğıda basıp kaplarsanız yıllarca kullanırsınız.', 'Arkası Türkçe kartlarda yazıcıda “çift taraflı, uzun kenardan çevir” seçeneğini işaretleyin.']),
        'calisma-kagidi': dict(about=f"{who} çalışma kâğıdı: okuma, dinleme, diyalog, kes yapıştır, zar oyunu. {acts}, cevap anahtarı, ücretsiz PDF.", intro=intro + ': hepsini basın ya da o günkü dersin sayfasını seçin. Süreler ve dinleme metni öğretmen sayfasında.',
            files=[dict(file='calisma-kagidi', title=f"{m['name']} çalışma paketi", text=('11 sayfa, ' if full else '') + acts + ', cevap anahtarı', pages=[dict(title=f'{i + 1}. {a}', text=f'{c} ({b})', picture=sheet[i]) for i, (a, b, c) in enumerate(m['pages'])] + [dict(title='Öğretmen sayfası', text='Süreler, kullanım ve dinleme metni', picture=sheet[11]), dict(title='Cevap anahtarı', text='Bütün sayfaların cevapları', picture=sheet[12])])],
            tips=['Sayfalar ünitenin sırasına uygundur; 11. sayfa ünite sonu görevidir.', 'Dinleme sayfasında metni öğretmen okur; metin 12. sayfadadır.', 'Kes yapıştır sayfasını arkasına başka sayfa gelmeyecek şekilde tek taraflı basın.', 'Zar oyunu için 3-4 kişilik gruplar kurun. Zar yoksa telefondaki bir zar uygulaması yeter.', 'Sayfaların altındaki karekod bu ünitenin oyunlarını açar; öğrenci evde telefonundan oynayabilir.'])}
    print(k, w, len(sheet), N, len(talk), sum(os.path.getsize(f) for f in glob.glob(out + '/*')) // 1024, 'KB')
open(J, 'w').write(json.dumps(dict(sorted(D.items(), key=lambda x: [int(n) for n in x[0].split('-')])), ensure_ascii=False, indent=1))
