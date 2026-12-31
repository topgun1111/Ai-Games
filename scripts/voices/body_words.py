"""Body Words sesleri: yalnız Supertonic 2, ses 5 (öğretmenin seçimi, 2026-12-26).
 python body_words.py CALISMA record   sonra   python body_words.py CALISMA pack ../../games/body-words/voice   (kurulum: docs/SOUND.md; record kusurlu: yalnız düşük puanlılar)
Doğru duyulmayan kayıt başka hızla yeniden denenir; Kokoro'ya geçilmez ki ses değişmesin."""
import json, os, sys
import soundfile as sf
import subprocess
RULES = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../games/body-words/rules.ts')
LINES = json.loads(subprocess.run(['node', '--experimental-strip-types', '--no-warnings', '-e', f"import('{RULES}').then(m=>console.log(JSON.stringify(m.LINES)))"], capture_output=True, text=True, check=True).stdout)   # tek kaynak: oyunun kuralları
AS = {}   # okunuşu değiştirilecek söz
def longer(k, say, t, top, n=40):
    """İlk denemelerde kusurlu kalan söz: başka yazım ve hızlarla yeniden; baştaki yumuşak ses (h) de duyulmalıdır."""
    import itertools
    ways = [t] + ([t.replace("He's", 'Heez', 1), t.replace("He's", "Hee's", 1)] if t.startswith("He's") else [])
    for _, w, sp in zip(range(n), itertools.cycle(ways), itertools.cycle((.85, .9, .95, .8, 1.0, .88, .92))):
        a = k.tidy(say(w, sp)); h = k.heard(t, a); s = k.score(t, h) - (0 if k.onset(t, a) else .4)
        if s > top[1]: top = (a, s, h, 'c')
        if s == 1: break
    return top
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True); log = f'{work}/main.json'
    if job == 'record':
        from free_time import best5, supertonic; import voicekit as k
        done = json.load(open(log)) if os.path.exists(log) else {}; say = supertonic()
        for i, t in enumerate(LINES):
            if t in done and t not in sys.argv[3:] and not ('kusurlu' in sys.argv and done[t]['score'] < 1): continue
            top = best5(k, say, AS.get(t, t)); a, s, h, _ = longer(k, say, t, top) if top[1] < 1 else top; f = f"{t.lower().replace(' ', '-').replace(chr(39), '')[:60].strip('.!?')}.flac"; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(float(s), 2), heard=h); json.dump(done, open(log, 'w'), indent=0)
        print('bitti; kusurlu:', [(t, d['heard'], d['score']) for t, d in done.items() if d['score'] < 1], flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); done = json.load(open(log)); index, pos, buf = {}, 0, []
        for t in LINES: a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[t] = [round(pos / sr, 3), round(len(a) / sr, 3)]; g = np.zeros(int(.15 * sr), 'f4'); buf += [a, g]; pos += len(a) + len(g)
        sf.write(f'{work}/main.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/main.wav', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', f'{out}/main.mp3'], check=True); json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':')); print(len(index), round(pos / 24000), 'sn')
