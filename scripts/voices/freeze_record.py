"""Freeze! kayıtları (Supertonic 2, ses 5; kurulum docs/FIVE_GAMES.md): VOICE_MODELS=... python freeze_record.py KAYIT_KLASORU   Var olan kaydı atlar. Paket: echo.py KAYIT games/freeze/voice
Birinci salon: python freeze_record.py KAYIT   ·   öteki salonlar (4. sınıf Free Time) ve "Two statues are ...": python freeze_record.py KAYIT salonlar   Paket: freeze_pack.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(HERE + '/echo_record.py').read().split('PAIRS=')[0]; exec(src)
WHO = 'knight queen mummy dinosaur pirate robot'.split(); ACT = 'dancing reading eating sleeping jumping singing painting cooking'.split()
T = {f'{w}-{a}{x}': f'The {w} {b} {a}.' for x, b in (('', 'is'), ('-not', "isn't"), ('-was', 'was')) for w in WHO for a in ACT}
T.update({'intro': 'Shh! The guard is leaving. Now watch the statues!', 'freeze1': 'Freeze!', 'freeze2': 'Freeze! Good catch!', 'freeze3': 'Freeze! You are fast!', 'watch': 'Watch carefully and remember!', 'turn0': 'Red team, your turn!', 'turn1': 'Blue team, your turn!', 'win0': 'The red team wins!', 'win1': 'The blue team wins!', 'draw': "It's a draw!", 'late': 'Too late! The guard is back.', 'again': 'Listen again.', 'end': 'Good morning! The museum is open.'})
# Salon 2-4: ünitenin etkinlikleri; söylenişler ünitedeki gibidir. Sıra ve adlar rules.ts ile aynıdır.
HALLS = {2: {'drawing': 'drawing', 'colouring': 'colouring books', 'comics': 'reading comics', 'cartoons': 'watching cartoons', 'english': 'learning English', 'chess': 'playing chess', 'marbles': 'playing with marbles', 'puzzles': 'doing puzzles'},
         3: {'football': 'playing football', 'tabletennis': 'playing table tennis', 'volleyball': 'playing volleyball', 'swimming': 'swimming', 'cycling': 'riding a bike', 'skateboarding': 'skateboarding', 'karate': 'doing karate', 'skipping': 'skipping rope'},
         4: {'kite': 'flying a kite', 'fishing': 'fishing', 'camping': 'camping', 'origami': 'doing origami', 'hiding': 'playing hide and seek', 'music': 'listening to music', 'piano': 'playing the piano', 'guitar': 'playing the guitar'}}
if sys.argv[2:] == ['salonlar']:
    T = {'more/both': 'Two statues! Find them both!', 'more/one': 'One more!', 'more/done': 'Well done! This hall is safe.', 'more/hall1': 'Welcome to the Main Hall!', 'more/hall2': 'Welcome to the Toy Room!', 'more/hall3': 'Welcome to the Sports Hall!', 'more/hall4': 'Welcome to the Garden Hall!', 'more/champion': 'Amazing! You saved the museum!'}
    T.update({f'more/two-{a}-{b}': f'Two statues {b} {a}.' for a in ACT for b in ('are', 'were')})
    for n, h in HALLS.items():
        T.update({f'hall{n}/{w}-{a}{x}': f'The {w} {b} {t}.' for a, t in h.items() for x, b in (('', 'is'), ('-not', "isn't"), ('-was', 'was')) for w in WHO}); T.update({f'hall{n}/two-{a}-{b}': f'Two statues {b} {t}.' for a, t in h.items() for b in ('are', 'were')})
    [os.makedirs(f'{sys.argv[1]}/{d}', exist_ok=True) for d in ('more', 'hall2', 'hall3', 'hall4')]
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
