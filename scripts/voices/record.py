"""Bankadaki her kelime, cümle ve cevabı bir kez kaydeder. Yarıda kesilirse kaldığı yerden sürer.
Kullanım: python record.py CALISMA_KLASORU [PARCA/PARCA_SAYISI]   Örnek: iki çekirdek için 0/2 ve 1/2.   Ek metinler: extra.json
Bankada kaydı olan metin yeniden söyletilmez; yenilemek için: tekrar="metin" (birden çok yazılabilir)."""
import glob, hashlib, json, os, sys
import soundfile as sf
from voicekit import *
here = os.path.dirname(os.path.abspath(__file__)); work = sys.argv[1]; os.makedirs(work, exist_ok=True)

def key(t): return re.sub(r'\s+', ' ', t.lower().replace('’', "'")).strip().rstrip('.!')
VERBS = {'close': 'klˈOz'}  # fiil olunca başka okunan kelimeler (close: kapatmak /z/, yakın /s/)
def jobs():
    """[paket, metin, ses, okunuş]; okunuş yalnız aynı yazılıp farklı okunan kelimede dolu."""
    for f in sorted(glob.glob(here + '/../../bank/seed/grade-*.json')):
        d = json.load(open(f, encoding='utf8'))
        for u in d['units']:
            pack = f"g{d['grade']}u{u['unit']}"
            for w in u['words']: yield pack, w['en'], 'main', VERBS.get(w['en'], '') if w['type'] == 'verb' else ''
            for s in u['sentences']:
                yield pack, s['en'], 'main', ''
                if 'reply' in s: yield pack, s['reply'], 'second', ''
    pool = here + '/../../bank/world/words.json'  # dünya kelime havuzu: konu başına bir paket (w-animals)
    if os.path.exists(pool):
        d = json.load(open(pool, encoding='utf8'))
        for w in d['words']: yield 'w-' + w['topic'], w['en'], 'main', VERBS.get(w['en'], '') if w['type'] == 'verb' else ''
        for s in d['sentences']:
            yield 'w-' + s['topic'], s['en'], 'main', ''
            if 'reply' in s: yield 'w-' + s['topic'], s['reply'], 'second', ''
    made = here + '/../../bank/world/patterns.json'  # havuzun kalıplarından kurulan cümleler: konu başına bir paket (p-food)
    if os.path.exists(made):
        for p in json.load(open(made, encoding='utf8'))['patterns']:
            pack = 'p-' + p['topic']
            if 'ask' in p: yield pack, p['ask'], 'main', ''
            for s in p['lines']:
                yield pack, s['en'], 'main', ''
                if 'reply' in s: yield pack, s['reply'], 'second', ''
    for pack, by in json.load(open(here + '/extra.json', encoding='utf8')).items():
        for voice, list_ in by.items():
            for t in list_: yield pack, t, voice, ''
def name(t, voice, say=''): return hashlib.sha1((f'{voice}|{key(t)}' + (f'|{say}' if say else '')).encode()).hexdigest()[:16]

def packed():
    """Bankadaki hazır kayıtlar: ad -> (dosya, başlangıç, uzunluk). pack.py bunları aynen kullanır."""
    f = here + '/../../bank/voices/index.json'; out = {}; says = {(p, key(t), v): s for p, t, v, s in jobs() if s}
    if os.path.exists(f):
        for u, p in json.load(open(f, encoding='utf8'))['packs'].items():
            for v, clips in p['clips'].items():
                for k, (a, n) in clips.items(): out.setdefault(name(k, v, says.get((u, k, v), '')), (p['file'], a, n))
    return out

if __name__ == '__main__':
    again = {key(a[7:]) for a in sys.argv if a.startswith('tekrar=')}; sys.argv = [a for a in sys.argv if not a.startswith('tekrar=')]
    part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/')); ready = packed()
    log = f'{work}/log-{part}-{parts}.json'; done = json.load(open(log)) if os.path.exists(log) else {}
    known = {k for f in glob.glob(work + '/log*.json') for k in json.load(open(f))}
    todo = {name(t, v, s): (t, v, s) for _, t, v, s in jobs() if name(t, v, s) not in ready or key(t) in again}; left = [k for k in todo if (key(todo[k][0]) in again or k not in known and not os.path.exists(f'{work}/{k}.flac')) and int(k, 16) % parts == part]
    print(len(todo), 'kayıt,', len(left), 'kaldı', flush=True)
    for i, k in enumerate(left):
        t, v, say = todo[k]; old = SAY.pop(t, None); SAY.update({t: say} if say else {t: old} if old else {}); a, s, h, used = best(t, v); say and SAY.pop(t)
        sf.write(f'{work}/{k}.flac', a, SR); done[k] = dict(text=t, voice=v, used=used, score=round(s, 2), heard=h, sec=round(len(a) / SR, 2))
        if i % 20 == 19 or i == len(left) - 1:
            json.dump(done, open(log + '.tmp', 'w'), ensure_ascii=False); os.replace(log + '.tmp', log)
            print(i + 1, '/', len(left), 'tam doğru:', sum(d['score'] == 1 for d in done.values()), '/', len(done), flush=True)
