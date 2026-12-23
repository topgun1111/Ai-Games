"""Ses kayıtlarını üreten ve dinleyip denetleyen ortak kod. Kurulum: README.md"""
import os, re, warnings
import numpy as np
warnings.filterwarnings('ignore')
from misaki import en, espeak
from kokoro_onnx import Kokoro
import sherpa_onnx, onnxruntime
from num2words import num2words

SR = 24000
M = os.environ.get('VOICE_MODELS', '.') + '/'
# Türkçe adlar ve sözlüğün yanlış okuduğu sözcükler (misaki alfabesi: A=eɪ I=aɪ Q=əʊ W=aʊ)
SAY = {'Efe': 'ˈɛfA', 'Elif': 'ɛlˈiːf', 'Zeynep': 'zˈAnɛp', 'Bilir': 'bɪlˈɪə', 'Türkiye': 'tˈɜːkijˌA', 'Atatürk': 'ˈatətˌɜːk', 'ayran': 'ˌIɹˈan',
       'Samsun': 'sˌamsˈuːn', 'Antalya': 'antˈaljə', 'İzmir': 'ɪzmˈɪə', 'IT': 'ˌItˈiː', 'Yuna': 'jˈuːnə', 'al-Fitr': 'ˌalfˈɪtə'}
DAYS = {'15 July': 'the fifteenth of July', '19 May': 'the nineteenth of May', '23 April': 'the twenty-third of April', '29 October': 'the twenty-ninth of October', '30 August': 'the thirtieth of August'}
NAMES = {'efe', 'elif', 'zeynep', 'can', 'cans', 'yuna', 'bilir', 'türkiye', 'atatürk', 'samsun', 'antalya', 'izmir', 'ayran', 'alfitr', 'clara', 'hopkins'}
SOUND_ALIKE = [set(s.split()) for s in ['flour flower', 'gym jim gem', 'plane plain', 'two to too', 'week weak', 'sea see', 'meat meet', 'eight ate', 'four for', 'one won',
    'hair hare', 'son sun', 'aunt arent', 'pear pair', 'whale wale', 'tail tale', 'hi high', 'by buy bye', 'read red', 'no know', 'write right', 'bow bo', 'paw poor pour', 'seal ceil',
    'board bored', 'mum mom', 'grey gray', 'colour color', 'kerb curb', 'tyre tire', 'pyjamas pajamas', 'yoghurt yogurt', 'theatre theater', 'cheque check', 'court caught', 'roll role', 'cent scent', 'wood would', 'hour our', 'wear where', 'cereal serial', 'quay key', 'oar or', 'bean been', 'draw drawer', 'ok okay']]
_gb = en.G2P(trf=False, british=True, fallback=espeak.EspeakFallback(british=True))
_opt = onnxruntime.SessionOptions(); _opt.intra_op_num_threads = 1  # her işlem bir çekirdek
_tts = Kokoro.from_session(onnxruntime.InferenceSession(M + 'kokoro-v1.0.onnx', _opt, providers=['CPUExecutionProvider']), M + 'voices-v1.0.bin')
VOICES = {'main': 'af_heart', 'second': 'bm_fable'}
P = M + 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/'
_ear = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=P + 'encoder.int8.onnx', decoder=P + 'decoder.int8.onnx', joiner=P + 'joiner.int8.onnx', tokens=P + 'tokens.txt', num_threads=1, model_type='nemo_transducer')

def phonemes(text, end=None):
    t = text.replace('’', "'")
    for k, v in DAYS.items(): t = t.replace(k, v)
    t = re.sub(r"\bCan(?='s\b| has\b)", '[Can](/ʤˈan/)', t)
    for k, v in SAY.items(): t = re.sub(rf"(?<![\w\[/]){re.escape(k)}(?![\w\]])", f'[{k}](/{v}/)', t)
    if end: t = t.rstrip('.!') + end
    elif t[-1] not in '.!?': t += '.'
    return _gb(t)[0]

def synth(text, voice, speed, end=None):
    a, _ = _tts.create(phonemes(text, end), voice=VOICES[voice], speed=speed, is_phonemes=True, trim=False)
    return tidy(a.astype(np.float32))

def level(a, n=240): return np.array([np.sqrt((a[i:i + n] ** 2).mean()) for i in range(0, max(1, len(a) - n), n)])
def tidy(a):
    """Baştaki ve sondaki boşluğu keser, ses düzeyini eşitler."""
    e = level(a); k = np.where(e > max(.012, e.max() * .03))[0]
    if len(k) == 0: return a
    # Sondan 0,12 sn'den uzun boşlukla ayrılmış çok kısa cızırtıyı at.
    while len(k) > 12 and k[-1] - k[-6] > 16: k = k[:-1]
    a = a[max(0, k[0] * 240 - int(.03 * SR)):min(len(a), (k[-1] + 1) * 240 + int(.1 * SR))].copy()
    f = int(.04 * SR); a[-f:] *= np.linspace(1, 0, f); a[:60] *= np.linspace(0, 1, 60)
    e = level(a); a *= .11 / np.sqrt((e[e > e.max() * .15] ** 2).mean())
    p = np.abs(a).max(); return a * min(1, .95 / p)

def norm(s):
    s = s.lower().replace('’', "'")
    for k, v in DAYS.items(): s = s.replace(k.lower(), v)
    s = re.sub(r'(\d+)(?:st|nd|rd|th)\b', lambda m: num2words(int(m[1]), to='ordinal'), s)
    s = re.sub(r'\d+', lambda m: ' ' + num2words(int(m[0])) + ' ', s)
    return ' '.join(re.sub(r"[^a-zçğıöşü ]", '', s.replace('-', ' ')).split())
def hear(a):
    a = np.concatenate([np.zeros(12000, np.float32), a, np.zeros(16000, np.float32)]); n = int(len(a) * 16000 / SR)
    s = _ear.create_stream(); s.accept_waveform(16000, np.interp(np.arange(n) * SR / 16000, np.arange(len(a)), a).astype(np.float32)); _ear.decode_stream(s)
    return norm(s.result.text)
_lead = np.concatenate([synth('My favourite word is', 'second', .9), np.zeros(int(.18 * SR), np.float32)])
def heard(text, a):
    """Tek sözcüğü tanıyıcı bağlamsız yanlış tamamlar; önüne kısa bir cümle konur."""
    return re.sub(r'^.*?word is ?', '', hear(np.concatenate([_lead, a]))) if len(text.split()) < 4 else hear(a)
def score(text, h):
    """1 = aynı. Sesteş sözcükler ve özel adlar hata sayılmaz."""
    a, b = norm(text).split(), h.split()
    if ''.join(a) == ''.join(b): return 1.
    same = lambda x, y: x == y or x in NAMES or any(x in s and y in s for s in SOUND_ALIKE)
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (not same(x, y)))
    return max(0., 1 - d[-1] / max(1, len(a)))

def best(text, voice):
    """Doğru duyulan ilk kaydı, yoksa en yakınını döndürür: (ses, puan, duyulan, kullanılan ses)."""
    top = (None, -1, '', voice); short = len(text.split()) < 4
    other = 'second' if voice == 'main' else 'main'
    tries = [(voice, .88, None), (voice, .8, None), (voice, .95, None), (voice, .85, '!'), (voice, .75, '!')] + ([(other, .88, None), (other, .8, None), (other, .85, '!')] if short else [(voice, 1., None)])
    for v, sp, end in tries:
        if end and text.endswith('?'): continue
        a = synth(text, v, sp, end); h = heard(text, a); s = score(text, h)
        if s > top[1]: top = (a, s, h, v)
        if s == 1: break
    return top
