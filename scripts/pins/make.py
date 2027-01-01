# Pinterest için dikey pin resimleri (1000x1500). TASLAK: yalnız onaylanan üç örneği çizer (AG-101, COORDINATION.md).
# Kullanım: python3 scripts/pins/make.py çıktı-klasörü
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(sys.argv[1]).resolve();OUT.mkdir(parents=True,exist_ok=True)
A=Path(__file__).resolve().parents[2].as_uri()+'/'
P=A+'print/g4u4/4-sinif-ingilizce-free-time-'
css=f'''@font-face{{font-family:G;src:url({A}home/fonts/grandstander-latin-ext-800-normal.woff2);unicode-range:U+0100-02BA,U+1E00-1EFF}}
@font-face{{font-family:G;src:url({A}home/fonts/grandstander-latin-800-normal.woff2);unicode-range:U+0000-00FF,U+0131,U+2000-206F}}
@font-face{{font-family:N;font-weight:700;src:url({A}bank/fonts/andika-latin-ext-700-normal.woff2);unicode-range:U+0100-02BA,U+1E00-1EFF}}
@font-face{{font-family:N;font-weight:700;src:url({A}bank/fonts/andika-latin-700-normal.woff2);unicode-range:U+0000-00FF,U+0131,U+2000-206F}}
*{{box-sizing:border-box;margin:0}}body{{width:1000px;height:1500px;position:relative;overflow:hidden;color:#14213d;font-family:N;font-weight:700}}
h1{{font:800 104px/1 G;position:absolute;left:60px;top:64px;width:880px}}
p{{position:absolute;left:60px;width:880px;font-size:38px;line-height:1.3}}
img{{position:absolute;display:block}}.s{{box-shadow:0 10px 34px rgba(20,33,61,.28);background:#fff}}
footer{{position:absolute;left:0;right:0;bottom:0;height:126px;background:#14213d;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:8px 60px 0;font:800 50px/1 G}}footer span{{font:700 32px N;color:#ffd166}}
.crop{{position:absolute;overflow:hidden;background:#fff;border-radius:18px}}'''
pins={
'pin-1-kelime-kartlari':('#ffd166',f'''<h1>Free Time<br>Kelime Kartları</h1><p style="top:292px">4. sınıf İngilizce, 4. ünite. 33 resimli kart</p>
<div class="crop s" style="left:60px;top:372px;width:880px;height:968px"><img src="{P}kelime-kartlari-1.webp" style="width:960px;left:-40px;top:-34px"></div><footer>playtownenglish.com<span>Ücretsiz PDF</span></footer>'''),
'pin-2-calisma-kagitlari':('#a5e0a0',f'''<h1 style="font-size:96px">Free Time<br>Çalışma Kâğıtları</h1><p style="top:292px">4. sınıf İngilizce, 4. ünite. 9 etkinlik, cevaplı</p>
<img class="s" src="{P}calisma-kagidi-2.webp" style="width:500px;left:60px;top:400px"><img class="s" src="{P}calisma-kagidi-8.webp" style="width:560px;left:380px;top:540px"><footer>playtownenglish.com<span>Ücretsiz PDF</span></footer>'''),
'pin-3-word-snake':('#dfebf6',f'''<div class="crop" style="left:0;top:0;width:1000px;height:900px;border-radius:0"><img src="{A}games/snake/preview-world.webp" style="height:900px;left:-300px;top:0"></div>
<h1 style="top:950px">Word Snake</h1><p style="top:1076px;font-size:46px;line-height:1.3">A free English vocabulary game. Hear the word, find the right fruit, eat it!</p><p style="top:1284px;color:#1a55ab">Play in the browser. No sign-up.</p><footer>playtownenglish.com<span>Free ESL game</span></footer>''')}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');g=b.new_page(viewport={'width':1000,'height':1500})
    for n,(c,h) in pins.items():
        open(OUT/(n+'.html'),'w').write(f'<meta charset=utf-8><style>{css}body{{background:{c}}}</style><body>{h}')
        g.goto((OUT/(n+'.html')).as_uri());g.evaluate('document.fonts.ready');g.wait_for_timeout(300);g.screenshot(path=OUT/(n+'.png'))
