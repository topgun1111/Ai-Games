"""Achoo! oyununun sesleri: python achoo.py CALISMA record|pack ../../games/achoo/voice   (kurulum: docs/SOUND.md)
Oyuncak oğlanlar "main", kızlar "second" sesiyle konuşur; her cümle iki sesle kaydedilir."""
import json, os, sys
import soundfile as sf
KINDS = ['head', 'hair', 'eye', 'ear', 'nose', 'mouth', 'arm', 'hand', 'leg', 'foot']
MANY = dict(eye='eyes', ear='ears', arm='arms', hand='hands', leg='legs', foot='feet')
WORDS = KINDS + ['face', 'body', 'finger', 'tooth']
def lines():
    yield from WORDS
    for k in KINDS:
        yield f'Where is my {k}?'
        yield f"I've got two {MANY[k]}!" if k in MANY else "I've got hair!" if k == 'hair' else f"I've got a {k}!"
        yield f"Oops! That's my {k}!"
    for k in WORDS[-4:]: yield f'Touch my {k}!'; yield f"Yes! That's my {k}!"
    yield from ['Hello!', 'Oh no! Help me, please!', 'Thank you very much!', 'Look at me!', 'Try again!', 'Red team, your turn!', 'Blue team, your turn!', 'Red team wins!', 'Blue team wins!', "It's a draw!", 'Well done!']
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True)
    if job == 'record':
        v = sys.argv[3]; log = f'{work}/{v}.json'; done = json.load(open(log)) if os.path.exists(log) else {}; import voicekit as k
        for i, t in enumerate(lines()):
            if t in done and t not in sys.argv[4:]: continue
            a, s, h, used = k.best(t, v); f = f'{v}{i:03d}.flac'; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(s, 2), heard=h, used=str(used)); json.dump(done, open(log, 'w'), indent=0)
        print(v, 'bitti; kusurlu:', [(t, d['heard'], d['score'], d['used']) for t, d in done.items() if d['score'] < 1 or d['used'] != v], flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); index = {}
        for v in ('main', 'second'):
            done = json.load(open(f'{work}/{v}.json')); pos, buf = 0, []; index[v] = {}
            for t in lines():
                a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[v][t] = [round(pos / sr, 3), round(len(a) / sr, 3)]; gap = np.zeros(int(.15 * sr), 'f4'); buf += [a, gap]; pos += len(a) + len(gap)
            sf.write(f'{work}/{v}.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/{v}.wav', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '1', f'{out}/{v}.mp3'], check=True)
        json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':')); print({v: len(x) for v, x in index.items()})
