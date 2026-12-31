"""Secret Friend sesleri: main = Supertonic 2, ses 5 (öğretmenin seçimi, 2026-12-26); second = Kokoro kadın sesi (Free Time Club'daki gibi), yalnız kapı açılınca kızlar.
 python secret_friend.py CALISMA record main|second   sonra   python secret_friend.py CALISMA pack ../../games/secret-friend/voice   (kurulum: docs/SOUND.md; record main kusurlu: yalnız düşük puanlılar)
Hızlı ve kısık cevap ayrı kayıt değildir: oyun aynı kaydı hızlandırır ya da ters çevirip boğar (audio.ts)."""
import json, os, sys
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ACTS = [a[0] for a in json.load(open(HERE + '/../../games/free-time/activities.json', encoding='utf8'))]
def lines(v):
    """games/secret-friend/rules.ts içindeki LINES ile aynı olmalıdır; test denetler."""
    if v == 'main': yield from (f'Do you like {a}?' for a in ACTS)
    yield from (f'I like {a}.' for a in ACTS); yield "It's me!"
    if v == 'main': yield from ['Yes, I do.', "No, I don't.", 'Slowly, please.', 'Can you say that again, please?', 'Who is it?', 'Well done!', 'Red team, your turn!', 'Blue team, your turn!', 'Red team wins!', 'Blue team wins!', "It's a draw!"]
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True)
    if job == 'record':
        from free_time import best5, supertonic; from body_words import longer; import voicekit as k
        v = sys.argv[3]; log = f'{work}/{v}.json'; done = json.load(open(log)) if os.path.exists(log) else {}; say = supertonic() if v == 'main' else None
        for i, t in enumerate(lines(v)):
            if t in done and not ('kusurlu' in sys.argv and done[t]['score'] < 1): continue
            if say: top = best5(k, say, t); a, s, h, _ = longer(k, say, t, top) if top[1] < 1 else top
            else: a, s, h, _ = k.best(t, v)
            f = f'{v}{i:03d}.flac'; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(float(s), 2), heard=h); json.dump(done, open(log, 'w'), indent=0)
        print(v, 'bitti; kusurlu:', [(t, d['heard'], d['score']) for t, d in done.items() if d['score'] < 1], flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); index = {}
        for v in ('main', 'second'):
            done = json.load(open(f'{work}/{v}.json')); pos, buf = 0, []; index[v] = {}
            for t in lines(v): a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[v][t] = [round(pos / sr, 3), round(len(a) / sr, 3)]; g = np.zeros(int(.15 * sr), 'f4'); buf += [a, g]; pos += len(a) + len(g)
            sf.write(f'{work}/{v}.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/{v}.wav', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', f'{out}/{v}.mp3'], check=True); print(v, len(index[v]), round(pos / 24000), 'sn')
        json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':'))
