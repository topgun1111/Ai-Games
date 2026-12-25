"""Etiketler, dil bilgisi, cümle kalıpları ve cümle-kelime bağları. build.py kullanır; biçim: docs/WORLD_WORDS.md"""
import hashlib, itertools, json, os, random, re
H = 'twelve one two three four five six seven eight nine ten eleven twelve'.split()
def phrase(t):
    h, m = t // 60 % 12, t % 60; h, n = H[h], H[h + 1]
    near = {5: 'five', 10: 'ten', 15: 'quarter', 20: 'twenty', 25: 'twenty-five'}
    return f"{h} o'clock" if m == 0 else f'half past {h}' if m == 30 else f'{near[m]} past {h}' if m < 30 else f'{near[60 - m]} to {n}'
# Kelime olmayan boşluklar: $side, $he, $she, $time 390-435/15
LISTS = {'side': [('left', 'left', 1), ('right', 'right', 1)], 'he': [('he', 'he', 1)], 'she': [('she', 'she', 1)]}
USES = {'order', 'like', 'where', 'place', 'direction', 'person', 'find', 'count', 'opposite', 'weather', 'day', 'can', 'now', 'story', 'travel', 'time'}
sid = lambda en, reply='': 's-' + hashlib.sha1((en.lower() + '|' + reply.lower()).encode()).hexdigest()[:8]
VOW = 'aeiou'

class Grammar:
    def __init__(self, words, here, fail):
        t = json.load(open(here + '/tags.json', encoding='utf8')); self.w, self.fail = words, fail; self.tags = {k: v.split() for k, v in t['tags'].items()}
        self.mass, self.plural, self.name = (set(t[k].split()) for k in ('mass', 'plural', 'name')); self.plurals, self.whose, self.a, self.generic = t['plurals'], t['whose'], set(t['a'].split()), set(t['generic'].split()); self.opp = {}
        for p in t['opposites'].split():
            a, b = p.split('/'); self.opp.setdefault(a, b); self.opp.setdefault(b, a)
        lost = {x for l in [*self.tags.values(), self.mass, self.plural, self.name, self.plurals, self.whose, self.opp] for x in l if x not in words}
        if lost: fail('tags.json içinde havuzda olmayan kelime: ' + ', '.join(sorted(lost)))
    def describe(self, i):
        """Kelime kaydına eklenen alanlar."""
        d = {}; tags = [k for k, v in self.tags.items() if i in v]
        if tags: d['tags'] = tags
        if self.w[i]['type'] == 'noun':
            form = 'mass' if i in self.mass else 'plural' if i in self.plural else 'name' if i in self.name else ''
            if form: d['form'] = form
            elif i in self.plurals: d['plural'] = self.plurals[i]
        if i in self.opp: d['opposite'] = self.opp[i]
        return d
    def many(self, i):
        e = self.w[i]['en']
        if i in self.mass | self.plural | self.name: return e
        if i in self.plurals: return self.plurals[i]
        if re.search(r'(s|x|ch|sh|z)$', e): return e + 'es'
        return e[:-1] + 'ies' if re.search(r'[^aeiou]y$', e) else e + 's'
    def art(self, i):
        e = self.w[i]['en']; return ('an ' if e[0].lower() in VOW and i not in self.a else 'a ') + e
    def ing(self, e):
        v, _, rest = e.partition(' ')
        v = v[:-2] + 'ying' if v.endswith('ie') else v[:-1] + 'ing' if re.search(r'[^eo]e$', v) else v + v[-1] + 'ing' if re.search(r'^[^aeiou]*[aeiou][bdgmnpt]$', v) else v + 'ing'
        return (v + ' ' + rest).strip()
    def say(self, form, x, first=''):
        i, text = x['id'], x['en']; up = form[0].isupper(); form = form.lower(); countable = not x.get('list') and x['type'] == 'noun' and i not in self.mass | self.plural | self.name
        bad = lambda: self.fail(f'"{i}" kelimesi {{{form}}} biçimine girmez')
        if form == 'en': r = text
        elif form == 'the': r = text if i in self.name or text.startswith('the ') else 'the ' + text
        elif form == 'place': r = text if i in self.name or i == 'school' else 'the ' + text
        elif form == 'a': r = self.art(i) if countable else bad()
        elif form == 'one': r = self.art(i) if countable else 'some ' + text
        elif form == 'own': r = self.art(i) if countable else text
        elif form == 'many': r = self.many(i) if x['type'] == 'noun' else bad()
        elif form == 'like': r = text if i in self.generic else self.many(i)  # "I like pizza", "I like apples"
        elif form == 'my': r = self.whose.get(i, text).replace('*', 'my')
        elif form == 'ask': r = 'is ' + text
        elif form == 'is': r = "'s"
        elif form == 'ing-whose': r = self.ing(self.whose.get(i, text).replace('*', 'his' if first == 'he' else 'her'))
        else: self.fail(f'bilinmeyen biçim {{{form}}}')
        return r[0].upper() + r[1:] if up else r

def slot(g, spec):
    """"@food pear -cake" ya da "$time 390-435/15" -> kayıtlar"""
    out, off = [], set(); parts = spec.split(); k = 0
    while k < len(parts):
        p = parts[k]; k += 1
        if p == '$time':
            a, b, s = map(int, re.fullmatch(r'(\d+)-(\d+)/(\d+)', parts[k]).groups()); k += 1
            out += [{'id': f'time:{t}', 'en': phrase(t), 'type': 'time', 'level': {0: 1, 30: 2}.get(t % 60, 3), 'list': 1} for t in range(a, b + 1, s)]
        elif p[0] == '$': out += [{'id': i, 'en': e, 'type': 'list', 'level': l, 'list': 1} for i, e, l in LISTS[p[1:]]]
        elif p[0] == '-': off.add(p[1:])
        else:
            for i in g.tags[p[1:]] if p[0] == '@' else [p]:
                if i not in g.w: g.fail(f'kalıpta bilinmeyen kelime: {i}')
                out.append(g.w[i])
    seen = {}; [seen.setdefault(x['id'], x) for x in out if x['id'] not in off]; return list(seen.values())

def lines(g, p):
    """Bir kalıbın bütün cümleleri; "take" varsa her kelime elden geldiğince eşit kullanılarak seçilir.
    "always" gruplarının cümleleri "take" sayısına bakılmadan hepsi girer."""
    every, fixed = [], []
    for where, group in [(every, x) for x in p['fill']] + [(fixed, x) for x in p.get('always', [])]: where += [c for c in itertools.product(*(slot(g, s) for s in group)) if len({x['id'] for x in c}) == len(c)]
    take = p.get('take', len(every))
    if take < len(every):
        r = random.Random(p['id']); r.shuffle(every); used, chosen = {}, []
        while len(chosen) < take:
            best = min(range(len(every)), key=lambda i: sum(used.get((n, x['id']), 0) ** 2 for n, x in enumerate(every[i]))); c = every.pop(best); chosen.append(c)
            for n, x in enumerate(c): used[(n, x['id'])] = used.get((n, x['id']), 0) + 1
        every = chosen
    every = every + fixed
    def one(form, n, c):
        x = c[n]
        if form == 'count': return x['en'] if n and c[n - 1]['id'] == 'one' else g.many(x['id'])  # one eye, three eyes, two teeth
        if form == 'adj':  # sıfatın önündeki a/an, arkasındaki isme bakar: a long tail, an orange hat, green trousers
            noun = next((y for y in c[n + 1:] if y['type'] == 'noun'), None) or g.fail(f'{p["id"]}: {{adj}} boşluğundan sonra isim yok')
            return ('' if noun['id'] in g.mass | g.plural | g.name else 'an ' if x['en'][0].lower() in VOW else 'a ') + x['en']
        return g.say(form, x, c[0]['id'])
    def fill(text, c):
        return re.sub(r'\{([A-Za-z-]+):(\d)\}', lambda m: one(m[1], int(m[2]) - 1, c), text)
    out = {}
    for c in every:
        en, reply = fill(p['en'], c), fill(p.get('reply', ''), c); reply = reply[:1].upper() + reply[1:]; i = sid(en, reply)
        out.setdefault(i, {'id': i, 'en': en, **({'reply': reply} if reply else {}), 'level': max([p['level'], *(x['level'] for x in c)]), 'fill': [x['id'] for x in c]})
    return sorted(out.values(), key=lambda x: x['level'])

# Cümlede başka anlamda geçen yazılışlar: bu kelimeler ancak yanındaki kalıba uyarsa bağlanır.
CAREFUL = {'watch': r'\b(a|my|your|his|her|the) watch\b(?! \w+ing)', 'back': r'\b(my|your|his|her) back\b', 'light': r'\blights?\b', 'letter': r'\bletters?\b', 'kind': r'\bkind\b(?! of)', 'open': r'\bopen\b',
           'may': r'\bin May\b', 'march': r'\bin March\b', 'on': r'\b(is|are|it\'s|they\'re|book|books|pen|pencils?|rulers|cat|jam|hat|plates|bird|eggs|table|farmhouse|cows) (carefully )?on (the|my|your|our) (?!left|right|weekend|farm\b|coast)',
           'in': r'\bin (the|my|your|our|his|her) (?!morning|afternoon|evening|lesson)', 'orange': r'\borange\b', 'fish': r'\bfish\b', 'fly': r'\bfl(y|ies|ying)\b', 'paint': r'\b(can|and|to|I) paint\b', 'cook': r'\bcooks?\b|cooking', 'rock': r'\brocks?\b', 'type': r'^$', 'point-to': r'\bpoint to\b',
           'close': r'\bclose\b(?! to)', 'clean': r'(?<!is )\bcleans?\b', 'hand': r'(?<!me a )\bhands?\b', 'old': r'(?<![Hh]ow )(?<!years )\bold\b', 'good': r'\b[Gg]ood\b(?! (morning|afternoon|evening|night|luck|job|idea|trip))', 'nice': r'\b[Nn]ice\b(?! to )', 'morning': r'(?<!ood )\bmorning\b', 'afternoon': r'(?<!ood )\bafternoon\b', 'share': r'\bshare your\b', 'second2': r'^$', 'hot': r'\bhot\b', 'cool': r'^$', 'mix': r'\bmix\b', 'cold': r'\bcold\b', 'play': r'\bplay\b', 'need': r'\bneeds?\b', 'right': r'^$', 'turn-on': r'\bturn on\b', 'fast': r'\bfast\b', 'under': r'\bunder\b'}
def linker(g):
    """Cümlenin içinde geçen havuz kelimelerini bulur; uzun olan önce ("ice cream" varken "ice" bağlanmaz)."""
    rules = []
    for i, w in g.w.items():
        for e in [w['en'], *w.get('alt', [])]:
            if w['type'] == 'verb':
                v, _, rest = e.partition(' '); v = '(?:' + '|'.join(map(re.escape, {v, v + 's', v + 'es', re.sub('y$', 'ies', v), g.ing(v)})) + ')'
                rest = re.sub(r'^(the|a) ', '', rest); body = v + (r' (?:(?:my|your|his|her|our|their|the|a|some) )?' + re.escape(rest) if rest else '')
            else: body = '(?:' + '|'.join(sorted({re.escape(e), *( [re.escape(g.many(i))] if w['type'] == 'noun' else [])}, key=len, reverse=True)) + ')'
            rules.append((len(e), i, re.compile(CAREFUL[i] if i in CAREFUL else r"(?<![\w'-])" + body + r"(?![\w-])", 0 if e[0].isupper() or i in ('may', 'march') else re.I)))
    rules.sort(key=lambda r: -r[0])
    def find(text):
        text = text.replace('’', "'"); hits = []
        for _, i, r in rules:
            m = r.search(text)
            if m and m.group().strip(): hits.append((m.start(), i)); text = text[:m.start()] + '\x00' * (m.end() - m.start()) + text[m.end():]
        return [i for _, i in sorted(hits)]
    return lambda *texts: list(dict.fromkeys(i for t in texts if t for i in find(t)))
