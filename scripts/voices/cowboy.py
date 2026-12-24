"""Kovboy oyununun sesleri: python cowboy.py CALISMA_KLASORU record|pack CIKTI   (kurulum: docs/SOUND.md)
Sayıların kendisi (one ... one hundred) dünya kelime havuzundadır (bank/world); burada yalnız soru ve tepki cümleleri vardır."""
import json, os, sys
import soundfile as sf
from num2words import num2words
here = os.path.dirname(os.path.abspath(__file__)); GAME = here + '/../../games/cowboy'
def n(x): return 'one hundred' if x == 100 else num2words(x)
THINGS = ['horseshoes', 'cowboy hats', 'barrels', 'cactuses', 'sheriff badges', 'lanterns', 'gold coins', 'guitars', 'cowboy boots', 'wagon wheels', 'bandanas', 'hay bales']
SAY = ['Howdy, partner!', 'Yee-haw!', 'Great shot!', 'Bullseye!', 'Nice shooting!', 'You got it!', 'Sharp eyes!', 'Way to go!', 'Oops!', 'Try again!', 'Look again!', 'Listen again!',
       'Welcome to Main Street!', 'Next stop, Red Canyon!', 'Last stop, Starlight Ranch!', 'Read the number.', 'What number is this?', 'What number is missing?', 'Which number is the biggest?', 'Which number is the smallest?',
       'Which number is even?', 'Which number is odd?', 'Red team, your turn!', 'Blue team, your turn!', 'Red team wins!', 'Blue team wins!', "It's a draw!", 'You are a deputy!', 'You are a sheriff!', 'You are a sharpshooter!', 'Here is the answer.', 'Get ready!']
def jobs():
    """(paket, metin)"""
    for i in range(101): yield f'hit{i // 26}', f'Hit {n(i)}!'
    for i in range(101): yield f'thats{i // 26}', f"That's {n(i)}."
    for i in range(1, 100): yield f'after{(i - 1) // 25}', f'What comes after {n(i)}?'
    for i in range(1, 101): yield f'before{(i - 1) // 25}', f'What comes before {n(i)}?'
    for i in range(2, 100): yield f'between{(i - 1) // 25}', f'What comes between {n(i - 1)} and {n(i + 1)}?'
    s = json.load(open(GAME + '/sums.json'))
    for op in ('plus', 'minus'):
        for level, pairs in s[op].items():
            for a, b in pairs: yield f'{op}{level}', f'What is {n(a)} {op} {n(b)}?'
    for t in THINGS: yield 'say', f'How many {t} can you see?'
    for t in SAY: yield 'say', t
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True); log = work + '/log.json'; done = json.load(open(log)) if os.path.exists(log) else {}
    if job == 'record':
        import voicekit as k; todo = [t for t in dict.fromkeys(t for _, t in jobs()) if t not in done or t in sys.argv[3:]]; print(len(todo), flush=True)
        for i, t in enumerate(todo):
            a, s, h, used = k.best(t, 'main'); f = done.get(t, {}).get('file') or f'{len(done):04d}.flac'; sf.write(f'{work}/{f}', a, k.SR); done[t] = dict(file=f, score=round(s, 2), heard=h, used=str(used)); json.dump(done, open(log, 'w'), indent=0)
            if i % 40 == 0: print(i, t, s, flush=True)
        print('bitti; kusurlu:', [(t, d['heard']) for t, d in done.items() if d['score'] < 1])
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); packs, index = {}, {}
        for p, t in jobs(): packs.setdefault(p, []).append(t)
        for p, items in packs.items():
            pos, buf = 0, []
            for t in items:
                a, sr = sf.read(f"{work}/{done[t]['file']}", dtype='float32'); index[t] = [p, round(pos / sr, 3), round(len(a) / sr, 3)]; gap = np.zeros(int(.15 * sr), 'f4'); buf += [a, gap]; pos += len(a) + len(gap)
            sf.write(f'{work}/{p}.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/{p}.wav', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '1', f'{out}/{p}.mp3'], check=True)
        json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':')); print(len(packs), 'paket', len(index), 'kayıt')
