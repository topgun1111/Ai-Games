"""Animal Champions kayıtları (Supertonic 2, ses 5; kurulum docs/FIVE_GAMES.md): VOICE_MODELS=... python champions_record.py KAYIT_KLASORU   Var olan kaydı atlar. Paket: echo.py KAYIT games/champions/voice"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(HERE + '/echo_record.py').read().split('PAIRS=')[0]; exec(src)
import json
# Soru ve cevap listesi games/champions/rules.ts içindeki everyRound ile aynıdır (testi eksik kaydı söyler)
T = json.load(open(HERE + '/champions.json'))
T.update({'intro': 'Welcome, animal champions!', 'go': 'Ready, steady, go!', 'well1': "That's right!", 'well2': 'You are right! Well done!', 'well3': 'Yes! Great job!', 'oops': 'Oh, what a surprise!', 'end': 'What a day! See you next time!'})
os.makedirs(sys.argv[1], exist_ok=True)
for k, t in T.items():
    f = f'{sys.argv[1]}/{k}.wav'
    if os.path.exists(f): continue
    best = None
    for i, sp in enumerate((1.03, 1.0, 1.08, .97, 1.05, 1.0, 1.1, .95, 1.03, 1.08)):
        a = v.tidy(supert(5, sp)(t)); h = ' '.join('knight' if x == 'night' else x for x in v.hear(a).split()); d = len(a) / v.SR; w = max(1.0, .42 + .068 * len(t)); q = v.score(t, h) - max(0, d - w) * .3 - (.5 if d < .035 * len(t) else 0)   # çok uzun ya da yutulmuş okuma
        if best is None or q > best[0]: best = (q, a, h, i)
        if q >= .93: break
    sf.write(f, best[1], v.SR); print(k, round(best[0], 2), 'try', best[3] + 1, best[2], round(len(best[1]) / v.SR, 2), flush=True)
