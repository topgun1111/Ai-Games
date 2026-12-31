"""Crazy Weather sesleri: yalnız Supertonic 2, ses 5 (öğretmenin seçimi, 2026-12-26 ve 2026-12-31).
 python crazy_weather.py CALISMA record   sonra   python crazy_weather.py CALISMA pack ../../games/crazy-weather/voice   (kurulum: docs/SOUND.md)
Doğru duyulmayan kayıt başka hızla yeniden denenir; Kokoro'ya geçilmez ki ses değişmesin."""
import json, os, sys
import soundfile as sf
ONE = dict(coat='a coat', jumper='a jumper', scarf='a scarf', hat='a hat', gloves='gloves')
WORDS = [*ONE, 'swimsuit', 'shorts', 'sandals', 'sunglasses']
LINES = [*(f'Put on your {w}!' for w in ONE), *(f"Don't forget to wear your {w}!" for w in ONE), 'My hands are cold!', *(f'{w[0].upper()}{w[1:]}.' for w in WORDS),
         "It's windy!", "It's snowing! It's cold!", 'Oh no! He is cold!', 'Oh no! She is cold!', 'What is he wearing?', 'What is she wearing?', "He's wearing a jumper, a coat, a scarf, a hat and gloves.", "She's wearing a jumper, a coat, a scarf, a hat and gloves.",
         'Is he happy or sad?', 'Is she happy or sad?', "He's happy.", "He's sad.", "She's happy.", "She's sad.", 'You look great!', 'Well done!', 'Try again!']
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True); log = f'{work}/main.json'
    if job == 'record':
        from free_time import best5, supertonic; import voicekit as k
        done = json.load(open(log)) if os.path.exists(log) else {}; say = supertonic()
        for i, t in enumerate(LINES):
            if t in done and t not in sys.argv[3:]: continue
            a, s, h, _ = best5(k, say, t); f = f'{i:03d}.flac'; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(float(s), 2), heard=h); json.dump(done, open(log, 'w'), indent=0)
        print('bitti; kusurlu:', [(t, d['heard'], d['score']) for t, d in done.items() if d['score'] < 1], flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); done = json.load(open(log)); index, pos, buf = {}, 0, []
        for t in LINES: a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[t] = [round(pos / sr, 3), round(len(a) / sr, 3)]; g = np.zeros(int(.15 * sr), 'f4'); buf += [a, g]; pos += len(a) + len(g)
        sf.write(f'{work}/main.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/main.wav', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', f'{out}/main.mp3'], check=True); json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':')); print(len(index), round(pos / 24000), 'sn')
