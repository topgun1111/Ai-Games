"""Free Time Club sesleri: python free_time.py CALISMA record main|second   sonra   python free_time.py CALISMA pack ../../games/free-time/voice   (kurulum: docs/SOUND.md)
Oğlanlar "main", kızlar "second" sesiyle konuşur. Uzun cümle iki parçadan birleşir; virgülle biten parça sürer gibi okunur."""
import json, os, sys
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ACTS = [a[0] for a in json.load(open(HERE + '/../../games/free-time/activities.json', encoding='utf8'))]
SMALL = ["I", "like", "don't", "but"]
def lines(v):
    for a in ACTS: yield from (f'I like {a}.', f'I like {a},', f"but I don't like {a}.", f"I don't like {a},", f'but I like {a}.')
    if v == 'second': return
    yield from ACTS
    yield from sorted({w for a in ACTS for w in a.split()} - set(ACTS)); yield from SMALL
    yield from ['Put the words in order.', 'Try again!', 'Well done!', 'Red team, your turn!', 'Blue team, your turn!', 'Red team wins!', 'Blue team wins!', "It's a draw!"]
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True)
    if job == 'record':
        v = sys.argv[3]; log = f'{work}/{v}.json'; done = json.load(open(log)) if os.path.exists(log) else {}; import voicekit as k
        old = k.phonemes
        k.phonemes = lambda t: k._g2p(t.replace('’', "'"))[0].strip() if t.endswith(',') else old(t)
        for i, t in enumerate(lines(v)):
            if t in done and t not in sys.argv[4:]: continue
            a, s, h, used = k.best(t, v); f = f'{v}{i:03d}.flac'; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(s, 2), heard=h, used=str(used)); json.dump(done, open(log, 'w'), indent=0)
        print(v, 'bitti; kusurlu:', [(t, d['heard'], d['score'], d['used']) for t, d in done.items() if d['score'] < 1 or d['used'] != v], flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); index = {}
        for v in ('main', 'second'):
            done = json.load(open(f'{work}/{v}.json')); pos, buf = 0, []; index[v] = {}
            for t in lines(v):
                a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[v][t] = [round(pos / sr, 3), round(len(a) / sr, 3)]; gap = np.zeros(int(.15 * sr), 'f4'); buf += [a, gap]; pos += len(a) + len(gap)
            sf.write(f'{work}/{v}.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/{v}.wav', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '1', f'{out}/{v}.mp3'], check=True)
        json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':')); print({v: len(x) for v, x in index.items()})
