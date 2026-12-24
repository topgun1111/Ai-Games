"""Clock Town sesleri: python clock.py CALISMA_KLASORU record|pack CIKTI   (kurulum: docs/SOUND.md)
Her iş kendi saat aralığında beş dakikada bir söylenir; "It's …" bütün saatler için vardır."""
import json, os, sys
import soundfile as sf
H = 'twelve one two three four five six seven eight nine ten eleven twelve'.split()
def phrase(t):
    """t: gece yarısından dakika -> 'twenty past seven'"""
    h, m = t // 60 % 12, t % 60; n = H[(h + 1) % 12]; h = H[h]
    return {0: f"{h} o'clock", 5: f'five past {h}', 10: f'ten past {h}', 15: f'quarter past {h}', 20: f'twenty past {h}', 25: f'twenty-five past {h}', 30: f'half past {h}',
            35: f'twenty-five to {n}', 40: f'twenty to {n}', 45: f'quarter to {n}', 50: f'ten to {n}', 55: f'five to {n}'}[m]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
EV = json.load(open(ROOT + '/games/clock/events.json')); POOL = {p['id']: p for p in json.load(open(ROOT + '/scripts/world/packs/clock.json'))['patterns']}
for e in EV: p = POOL['clock-' + e['id']]; e['say'], e['ask'] = p['en'].replace(' at {en:1}.', ''), p['ask']  # cümleler dünya havuzundadır
SAY = ["Great!", "Well done!", "Perfect!", "That's right!", "Try again.", "Listen, and set the clock.", "Look, and find the time.", "Good morning, Clock Town!", "Good night, Clock Town!", "Watch your day!", "In the morning.", "In the evening.",
       "What time is it?", "Red team, your turn!", "Blue team, your turn!", "Red team wins!", "Blue team wins!", "It's a draw!"]
def jobs():
    for e in EV:
        for t in range(e['from'], e['to'] + 1, 5): yield f"{e['say']} at {phrase(t)}.", e['voice']
        yield e['ask'], 'main'
    for t in range(0, 720, 5): yield f"It's {phrase(t)}.", 'main'
    for s in SAY: yield s, 'main'
if __name__ == '__main__':
    work, job = sys.argv[1:3]; os.makedirs(work, exist_ok=True); log = work + '/log.json'; done = json.load(open(log)) if os.path.exists(log) else {}
    if job == 'record':
        import voicekit as k; k.VOICES.update(elif_='af_heart', efe='am_puck', grandpa='am_fenrir', mum='af_bella'); todo = [j for j in dict.fromkeys(jobs()) if j[1] + '|' + j[0] not in done]; print(len(todo), flush=True)
        for i, (t, v) in enumerate(todo):
            a, s, h, used = k.best(t, v); n = f'{len(done):04d}.flac'; sf.write(f'{work}/{n}', a, k.SR); done[v + '|' + t] = dict(file=n, score=round(s, 2), heard=h, used=str(used)); json.dump(done, open(log, 'w'), indent=0)
            if i % 20 == 0: print(i, t, s, flush=True)
    else:
        import numpy as np, subprocess
        out = sys.argv[3]; os.makedirs(out, exist_ok=True); packs = {}
        for e in EV:  # iş başına bir dosya: oyun yalnız gerekeni çözer (telefon belleği)
            for t in range(e['from'], e['to'] + 1, 5): packs.setdefault(e['id'], []).append((f"{e['say']} at {phrase(t)}.", e['voice']))
            packs[e['id']].append((e['ask'], 'main'))
        for t in range(0, 720, 5): packs.setdefault(f't{t // 60}', []).append((f"It's {phrase(t)}.", 'main'))
        for t in SAY: packs.setdefault('say', []).append((t, 'main'))
        index = {}
        for p, items in packs.items():
            pos, buf = 0, []
            for t, v in items:
                a, sr = sf.read(f"{work}/{done[v + '|' + t]['file']}", dtype='float32'); index[t] = [p, round(pos / sr, 3), round(len(a) / sr, 3)]; gap = np.zeros(int(.15 * sr), 'f4'); buf += [a, gap]; pos += len(a) + len(gap)
            sf.write(f'{work}/{p}.wav', np.concatenate(buf), 24000); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{work}/{p}.wav', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', f'{out}/{p}.mp3'], check=True)
        json.dump(index, open(out + '/voice.json', 'w'), separators=(',', ':'))
