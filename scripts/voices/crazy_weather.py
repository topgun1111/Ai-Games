"""Crazy Weather sesleri: yalnız Supertonic 2, ses 5 (öğretmenin seçimi, 2026-12-26 ve 2026-12-31).
 python crazy_weather.py CALISMA record   sonra   python crazy_weather.py CALISMA pack ../../games/crazy-weather/voice   (kurulum: docs/SOUND.md)
Doğru duyulmayan kayıt başka hızla yeniden denenir; Kokoro'ya geçilmez ki ses değişmesin."""
import json, os, sys
import soundfile as sf
import subprocess
G2 = 'grade2' in sys.argv; G2 and sys.argv.remove('grade2'); NAME = 'grade2' if G2 else 'main'   # sona grade2 yazılırsa 2. sınıfın cümleleri
RULES = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../games/crazy-weather/rules.ts')
LINES = json.loads(subprocess.run(['node', '--experimental-strip-types', '--no-warnings', '-e', f"import('{RULES if not G2 else RULES.replace('rules.ts', 'grade2.ts')}').then(m=>console.log(JSON.stringify(m.LINES2||m.LINES)))"], capture_output=True, text=True, check=True).stdout)   # tek kaynak: oyunun kuralları
AS = {"This is Can's jacket.": "This is Jahn's jacket.", "This is Elif's jacket.": "This is Eleef's jacket."}   # Türkçe adların okunuşu; tanıyıcı adı tanımaz, yalnız gerisi denetlenir
def clear(k, say, t, top):
    """Yutulan küçük sözcük (is, got): doğru duyulana kadar başka hız, kesme işareti ve sonla denenir."""
    for i in range(48):
        x = (t, t.replace("'", '’'), t.rstrip('.?') + '!', t + ' ')[i % 4]; a = k.tidy(say(x, (.8, .85, .75, .9, .95, 1., .7)[i % 7])); h = k.hear(a); d = len(a) / k.SR; s = k.score(t, h) - (0 if .5 < d < .9 + .11 * len(t) else .3)
        if s > top[1]: top = (a, s, h)
        if s == 1: break
    return top
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True); log = f'{work}/main.json'
    if job == 'record':
        from free_time import best5, supertonic; import voicekit as k
        done = json.load(open(log)) if os.path.exists(log) else {}; say = supertonic()
        for i, t in enumerate(LINES):
            if t in done and t not in sys.argv[3:]: continue
            a, s, h, _ = best5(k, say, AS.get(t, t)); a, s, h = clear(k, say, t, (a, s, h)) if s < 1 and t not in AS else (a, s, h); s = 1 if t in AS and h.startswith('this is') and h.endswith('jacket') else s; f = f"{t.lower().replace(' ', '-').replace(chr(39), '')[:60].strip('.!?')}.flac"; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(float(s), 2), heard=h); json.dump(done, open(log, 'w'), indent=0)
        print('bitti; kusurlu:', [(t, d['heard'], d['score']) for t, d in done.items() if d['score'] < 1], flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); done = json.load(open(log)); index, pos, buf = {}, 0, []
        for t in LINES: a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[t] = [round(pos / sr, 3), round(len(a) / sr, 3)]; g = np.zeros(int(.15 * sr), 'f4'); buf += [a, g]; pos += len(a) + len(g)
        sf.write(f'{work}/main.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/main.wav', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', f'{out}/{NAME}.mp3'], check=True); json.dump(index, open(f'{out}/{"grade2" if G2 else "voice"}.json', 'w'), separators=(',', ':')); print(len(index), round(pos / 24000), 'sn')
