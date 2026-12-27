"""Echo Cave kayıtlarını tek dosyada toplar: python echo.py KAYIT_KLASORU ../../games/echo/voice   Kayıtlar: Supertonic 2, ses 5 (docs/FIVE_GAMES.md)."""
import glob, json, os, subprocess, sys
import numpy as np, soundfile as sf
src, out = sys.argv[1:3]; at, buf, idx = 0.0, [], {}
for f in sorted(glob.glob(src + '/*.wav')):
    a, sr = sf.read(f, dtype='float32'); idx[os.path.basename(f)[:-4]] = [round(at, 3), round(len(a) / sr, 3)]; g = np.zeros(int(.25 * sr), 'float32'); buf += [a, g]; at += (len(a) + len(g)) / sr
sf.write('/tmp/echo.wav', np.concatenate(buf), sr); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/echo.wav', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', out + '/voice.mp3'], check=True)
json.dump(idx, open(out + '/voice.json', 'w'))
