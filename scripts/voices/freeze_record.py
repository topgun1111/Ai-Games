"""Freeze! kayıtları (Supertonic 2, ses 5; kurulum docs/FIVE_GAMES.md): VOICE_MODELS=... python freeze_record.py KAYIT_KLASORU   Var olan kaydı atlar. Paket: echo.py KAYIT games/freeze/voice"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(HERE + '/echo_record.py').read().split('PAIRS=')[0]; exec(src)
WHO = 'knight queen mummy dinosaur pirate robot'.split(); ACT = 'dancing reading eating sleeping jumping singing painting cooking'.split()
T = {f'{w}-{a}{x}': f'The {w} {b} {a}.' for x, b in (('', 'is'), ('-not', "isn't"), ('-was', 'was')) for w in WHO for a in ACT}
T.update({'intro': 'Shh! The guard is leaving. Now watch the statues!', 'freeze1': 'Freeze!', 'freeze2': 'Freeze! Good catch!', 'freeze3': 'Freeze! You are fast!', 'watch': 'Watch carefully and remember!', 'turn0': 'Red team, your turn!', 'turn1': 'Blue team, your turn!', 'win0': 'The red team wins!', 'win1': 'The blue team wins!', 'draw': "It's a draw!", 'late': 'Too late! The guard is back.', 'again': 'Listen again.', 'end': 'Good morning! The museum is open.'})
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
