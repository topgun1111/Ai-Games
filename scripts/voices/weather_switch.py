"""Weather Switch sesleri: Supertonic 2, ses 5 (öğretmenin seçimi).
 python weather_switch.py CALISMA record   sonra   python weather_switch.py CALISMA pack ../../games/weather-switch/voice   (kurulum: docs/SOUND.md)
Crazy Weather'ın henüz çizilmemiş kıyafetleri de kayıtlıdır; resmi gelen kıyafet oyuna kendiliğinden girer."""
import json, os, sys
import soundfile as sf
WEATHER = 'sunny hot warm cold raining snowing windy cloudy foggy stormy'.split()
BOTH = 'gloves coat scarf hat jumper swimsuit shorts sandals sunglasses T-shirt jeans raincoat boots jacket sweatshirt'.split(); HERS = ['skirt', 'dress']
LINES = [*(f"It's {w}!" for w in WEATHER), *(f'Put on your {c}!' for c in BOTH + HERS), *(f"He's wearing his {c}." for c in BOTH), *(f"She's wearing her {c}." for c in BOTH + HERS), 'How is the weather today?', 'Oh no!', 'Try again!', 'Well done!', 'You look great!', 'Choose the weather!']
def clear(k, say, t):
    """Model "wearing" sözcüğünü sık sık yutar: doğru duyulana kadar başka hız ve kesme işaretiyle denenir."""
    top = (None, -9, '', '')
    for i in range(30):
        a = k.tidy(say(t.replace("'", '’') if i % 3 else t, (.9, .92, .95, .88, .85, 1.)[i % 6])); h = k.hear(a); d = len(a) / k.SR; s = k.score(t, h) - (.3 if not 1.1 < d < 2.9 else 0)
        if s > top[1]: top = (a, s, h, '')
        if s == 1: break
    return top
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True); log = f'{work}/main.json'
    if job == 'record':
        from free_time import best5, supertonic; import voicekit as k
        done = json.load(open(log)) if os.path.exists(log) else {}; say = supertonic()
        for i, t in enumerate(LINES):
            if t in done and t not in sys.argv[3:]: continue
            a, s, h, _ = best5(k, say, t) if 'wearing' not in t else clear(k, say, t); f = f'{i:03d}.flac'; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(float(s), 2), heard=h); json.dump(done, open(log, 'w'), indent=0)
        print('bitti; kusurlu:', [(t, d['heard'], d['score']) for t, d in done.items() if d['score'] < 1], flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); done = json.load(open(log)); index, pos, buf = {}, 0, []
        for t in LINES: a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[t] = [round(pos / sr, 3), round(len(a) / sr, 3)]; g = np.zeros(int(.15 * sr), 'f4'); buf += [a, g]; pos += len(a) + len(g)
        sf.write(f'{work}/main.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/main.wav', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', f'{out}/main.mp3'], check=True); json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':')); print(len(index), round(pos / 24000), 'sn')
