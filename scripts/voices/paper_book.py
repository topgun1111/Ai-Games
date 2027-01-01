"""The Paper Book cümleleri (Supertonic 2, ses 5; öğretmenin seçimi). Metinler games/paper-book/story.json içindedir.
 VOICE_MODELS=... python scripts/voices/paper_book.py KAYIT_KLASORU [record|pack]     VOICE_MODELS: sherpa-onnx-supertonic-tts-int8-2026-03-06 ve sherpa-onnx-whisper-base.en
Her cümle ayrı söyletilir, konuşma tanımayla dinlenir; metinle birebir aynı duyulmazsa yeniden denenir. Cümlenin ortasında uzun duraklama da yanlıştır:
"Don't ... open the blue door" tam tersi anlaşılır. Var olan kaydı atlar. Sonunda tam doğru olmayanları yazar."""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = HERE + '/../../games/paper-book'; SR = 24000
story = json.load(open(GAME + '/story.json', encoding='utf8'))
BOOK = {'title': ['The Paper Book.'], 'end1': ['You finished chapter one!'], 'end2': ['You finished the book!']}
def clips():
    for k, t in BOOK.items(): yield 'book', k, t
    for page, d in story.items():
        for i, t in enumerate(d['say']): yield page, str(i + 1), t
        for k, t in d['end'].items(): yield page, k, [t]
words = lambda t: re.sub(r'[^a-z0-9 ]', '', t.lower().replace('’', "'").replace('1', 'one').replace('2', 'two').replace('okay', 'ok').replace('of the c.', 'of the sea.')).split()
def record(out):
    import sherpa_onnx as s
    from scipy.signal import resample_poly
    M = os.environ['VOICE_MODELS']; S = M + '/sherpa-onnx-supertonic-tts-int8-2026-03-06/'; W = M + '/sherpa-onnx-whisper-base.en/base.en-'
    tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=2, supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=S + 'duration_predictor.int8.onnx', text_encoder=S + 'text_encoder.int8.onnx', vector_estimator=S + 'vector_estimator.int8.onnx', vocoder=S + 'vocoder.int8.onnx', tts_json=S + 'tts.json', unicode_indexer=S + 'unicode_indexer.bin', voice_style=S + 'voice.bin'))))
    ear = s.OfflineRecognizer.from_whisper(encoder=W + 'encoder.int8.onnx', decoder=W + 'decoder.int8.onnx', tokens=W + 'tokens.txt')
    def gen(t, speed):
        g = s.GenerationConfig(); g.sid = 5; g.speed = speed; g.num_steps = 14; g.extra = {'lang': 'en'}; o = tts.generate(t, g); a = resample_poly(np.array(o.samples), SR, o.sample_rate).astype('f4')
        i = np.where(np.abs(a) > .01)[0]; a = a[max(0, i[0] - 700):i[-1] + 2400]; a[:200] *= np.linspace(0, 1, 200); a[-1200:] *= np.linspace(1, 0, 1200); return a * .13 / np.sqrt(np.mean(a[np.abs(a) > .02] ** 2))
    def heard(a): x = ear.create_stream(); x.accept_waveform(16000, resample_poly(np.pad(a, (6000, 9000)), 2, 3)); ear.decode_stream(x); return x.result.text
    def gap(a):  # ortadaki en uzun sessizlik, saniye
        e = np.array([np.sqrt(np.mean(a[i:i + 240] ** 2)) for i in range(2400, len(a) - 4800, 240)]) < .012; best = c = 0
        for x in e: c = c + 1 if x else 0; best = max(best, c)
        return best / 100
    def squeeze(a, keep=.08):  # ses modeli kısa cümlenin ortasında durabiliyor: uzun sessizlik kısaltılır, kesilen yer yumuşak birleşir
        n = 240; e = np.array([np.sqrt(np.mean(a[i:i + n] ** 2)) for i in range(0, len(a), n)]) < .006; out_, i = [], 0; k = int(keep * 100)
        while i < len(e):
            j = i
            while j < len(e) and e[j] == e[i]: j += 1
            x = a[i * n:j * n]
            if e[i] and i and j < len(e) and j - i > k + 2:
                h = k * n // 2; l, r = x[:h].copy(), x[-h:].copy(); l[-120:] *= np.linspace(1, 0, 120); r[:120] *= np.linspace(0, 1, 120); x = np.concatenate([l, r])
            out_.append(x); i = j
        return np.concatenate(out_)
    log = json.load(open(out + '/log.json')) if os.path.exists(out + '/log.json') else {}
    for t in dict.fromkeys(x for _, _, L in clips() for x in L):
        f = out + '/' + re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '.flac'
        if os.path.exists(f): continue
        best = None; flow = not re.search(r'[.!?,].*\w', t)  # ortasında nokta ya da virgül yoksa duraklama da olmamalı
        for sp in (.9, .94, .88, .97, .92, 1., .86, .95, 1.03, .9, .98, .93, 1.06, .96):
            a = gen(t.replace('’', "'"), sp); a = squeeze(a) if flow else a; h = heard(a); A, B = words(t), words(h); q = 1 - .25 * sum(x not in B for x in A) - .1 * abs(len(A) - len(B)) - (.2 if A != B else 0) - (.3 * min(1, max(0, gap(a) - .2) / .15) if flow else 0) - (.3 if flow and re.search(r'[.!?,] \w', h) else 0)
            if best is None or q > best[0]: best = (q, a, h)
            if '-v' in sys.argv: print('  ', sp, round(q, 2), round(len(a) / SR, 2), h)
            if q > .97: break
        sf.write(f, np.clip(best[1], -.98, .98), SR); log[t] = [round(best[0], 2), best[2]]; json.dump(log, open(out + '/log.json', 'w'), indent=0); print(round(best[0], 2), t, '|', best[2], flush=True)
    print('BAKILACAK:', [(t, v) for t, v in log.items() if v[0] < .9])
def pack(out):
    idx = {}; bufs = {}
    for page, k, L in clips():
        a = np.concatenate([x for t in L for x in (sf.read(out + '/' + re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') + '.flac', dtype='float32')[0], np.zeros(9600, 'f4'))][:-1])
        b = bufs.setdefault(page, []); at = sum(map(len, b)) / SR; idx.setdefault(page, {})[k] = [round(at, 3), round(len(a) / SR + .05, 3)]; b += [a, np.zeros(SR // 4, 'f4')]
    os.makedirs(GAME + '/voice', exist_ok=True)
    for page, b in bufs.items():
        sf.write('/tmp/p.wav', np.concatenate(b), SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/p.wav', '-c:a', 'libmp3lame', '-b:a', '56k', '-write_xing', '1', f'{GAME}/voice/{page}.mp3'], check=True)
    json.dump(idx, open(GAME + '/voice/voice.json', 'w')); print(sum(len(v) for v in idx.values()), 'kayıt')
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); job = sys.argv[2] if len(sys.argv) > 2 else 'record'; record(out) if job == 'record' else pack(out)
