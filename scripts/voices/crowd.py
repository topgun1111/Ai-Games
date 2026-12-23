"""Çocuk kalabalığı: aynı sözü farklı ses ve perdelerle üst üste bindirir, altına alkış ekler. Gerçek kayıt kullanılmaz."""
import sys
import soundfile as sf
from voicekit import *
from voicekit import _kokoro
rnd = np.random.default_rng(7)
out = np.zeros(int(3.6 * SR), np.float32)
def put(a, at, gain):
    i = int(at * SR); n = min(len(a), len(out) - i); out[i:i + n] += a[:n] * gain
kids = ['af_heart', 'af_bella', 'af_nova', 'af_sky', 'bf_lily', 'bf_isabella', 'am_puck', 'bm_fable']
for r, text in enumerate(['Hooray!', 'Yay!']):
    for i, v in enumerate(kids):
        a, _ = _kokoro.create(phonemes(text), voice=v, speed=rnd.uniform(.72, .9), is_phonemes=True, trim=False)
        a = tidy(a.astype(np.float32)); up = rnd.uniform(1.18, 1.42)  # perdeyi çocuk sesine yaklaştır
        a = np.interp(np.arange(0, len(a) - 1, up), np.arange(len(a)), a).astype(np.float32)
        put(a, r * .75 + rnd.uniform(0, .22), rnd.uniform(.35, .7))
# Alkış: çok sayıda kısa, farklı renkte şaplak
n = int(.05 * SR); t = np.arange(n) / SR
for k in range(26):
    beat, f, q = rnd.uniform(.17, .26), rnd.uniform(900, 2300), rnd.uniform(.25, 1)
    at = rnd.uniform(.1, .5)
    while at < 3.2:
        noise = np.fft.irfft(np.fft.rfft(rnd.standard_normal(n)) * np.exp(-((np.fft.rfftfreq(n, 1 / SR) - f) / 700) ** 2), n)
        put((noise / np.abs(noise).max() * np.exp(-t / rnd.uniform(.004, .009))).astype(np.float32), at, .09 * q * min(1, (3.4 - at) / 1.2))
        at += beat * rnd.uniform(.88, 1.12)
out *= np.minimum(1, (3.6 - np.arange(len(out)) / SR) / .8)
sf.write(sys.argv[1], out / np.abs(out).max() * .8, SR)
