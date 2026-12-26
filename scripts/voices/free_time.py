"""Free Time Club sesleri: main = Supertonic 2, ses 5 (öğretmenin 2026-12-26 seçimi; doğru duyulmayan kayıt Kokoro ile), second = Kokoro.
 python free_time.py CALISMA record main|second   sonra   python free_time.py CALISMA pack ../../games/free-time/voice   (kurulum: docs/SOUND.md)
Oğlanlar "main", kızlar "second" sesiyle konuşur. Uzun cümle iki parçadan birleşir; virgülle biten parça sürer gibi okunur."""
import json, os, sys
import soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
ACTS = [a[0] for a in json.load(open(HERE + '/../../games/free-time/activities.json', encoding='utf8'))]
def supertonic():
    import sherpa_onnx as s, numpy as np
    from scipy.signal import resample_poly
    S = os.environ['VOICE_MODELS'] + '/sherpa-onnx-supertonic-tts-int8-2026-03-06/'
    m = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=2, supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=S + 'duration_predictor.int8.onnx', text_encoder=S + 'text_encoder.int8.onnx', vector_estimator=S + 'vector_estimator.int8.onnx', vocoder=S + 'vocoder.int8.onnx', tts_json=S + 'tts.json', unicode_indexer=S + 'unicode_indexer.bin', voice_style=S + 'voice.bin'))))
    def say(t, speed):
        g = s.GenerationConfig(); g.sid = 5; g.speed = speed; g.num_steps = 12; g.extra = {'lang': 'en'}; o = m.generate(t, g); return resample_poly(np.array(o.samples), 24000, o.sample_rate).astype(np.float32)
    return say
def best5(k, say, t):
    """Tek sözcükte ortadaki boşluk (iki kez söyleme) ve fazla uzunluk da yanlış sayılır."""
    one = ' ' not in t; top = (None, -9, '', 'b'); text = (t[0].upper() + t[1:]) if t[-1] in '.,!?' else t[0].upper() + t[1:] + '.'
    for sp in (.9, .9, .85, .95, .85, .8, .9, 1., .8, .85):
        a = k.tidy(say(text, sp)); h = k.heard(t, a); d = len(a) / k.SR; s = k.score(t, h) - (0 if k.onset(t, a) else .4) - (.3 if one and not .25 < d < 1.15 else 0) - (.3 if d > 1.2 + .11 * len(t) else 0)
        if one:
            l = k.level(a)[8:-8] > .012
            if len(l) and (~l).sum() > 14: s -= .3
        if s > top[1]: top = (a, s, h, 'b')
        if s == 1: break
    return top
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
        old = k.phonemes; say = supertonic() if v == 'main' else None
        k.phonemes = lambda t: k._g2p(t.replace('’', "'"))[0].strip() if t.endswith(',') else old(t)
        for i, t in enumerate(lines(v)):
            if t in done and t not in sys.argv[4:]: continue
            a, s, h, used = best5(k, say, t) if say else k.best(t, v)
            if s < 1 and say: b = k.best(t, v); a, s, h, used = b if b[1] > s else (a, s, h, used)
            f = f'{v}{i:03d}.flac'; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(s, 2), heard=h, used=str(used)); json.dump(done, open(log, 'w'), indent=0)
        print(v, 'bitti; kusurlu:', [(t, d['heard'], d['score'], d['used']) for t, d in done.items() if d['score'] < 1 or d['used'] not in (v, 'b')], 'Kokoro ile:', sum(d['used'] != 'b' for d in done.values()), flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); index = {}
        for v in ('main', 'second'):
            done = json.load(open(f'{work}/{v}.json')); pos, buf = 0, []; index[v] = {}
            for t in lines(v):
                a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[v][t] = [round(pos / sr, 3), round(len(a) / sr, 3)]; gap = np.zeros(int(.15 * sr), 'f4'); buf += [a, gap]; pos += len(a) + len(gap)
            sf.write(f'{work}/{v}.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/{v}.wav', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '1', f'{out}/{v}.mp3'], check=True)
        json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':')); print({v: len(x) for v, x in index.items()})
