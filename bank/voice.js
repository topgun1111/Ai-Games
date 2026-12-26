/**
 * Ortak ses motoru: insan sesiyle okuma, tebrik sözleri ve efektler. Oyunlar (engine/sound.ts) ve panel aynı dosyayı kullanır.
 *
 * voices/index.json : hangi metin hangi dosyanın neresinde.  voices/<paket>.mp3 : bir ünitenin bütün kayıtları arka arkaya.
 * Kaydı olmayan metni (öğretmenin sonradan eklediği) cihazın kendi İngilizce sesi okur.
 */
export const voiceKey = text => text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '');

const PRAISE = ['Well done!', 'Great job!', 'Excellent!', 'Fantastic!', 'Brilliant!', "That's right!", 'Correct!', 'You did it!', 'Amazing!', 'Perfect!'];
const AGAIN = ['Not quite. Try again!', 'Try again!', 'Nearly! Have another go.', 'Listen again.'];
/** Hiç bitmeyen bir bekleme (takılan bağlantı, sesi açamayan telefon) oyunu durduramaz: süre dolunca 'late' hatası verir. İş arkada sürer. */
const LATE = 'late';
const within = (work, ms) => new Promise((ok, no) => {
  const t = setTimeout(() => no(Error(LATE)), ms);
  work.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); });
});
/** Süreler (ms): dosyalar, tek kelimelik parça, çözme; say() kaydı ilk kez ve gecikme yaşandıktan sonra bu kadar bekler; cihaz sesi bu sürede başlamalıdır. */
const LIMIT = { index: 20000, pack: 90000, part: 8000, decode: 5000, first: 4000, again: 2000, device: 2500, deviceAgain: 800, afterwards: 8000 };

const EFFECTS = {
  correct: [[523, 0], [659, .07], [784, .14], [1047, .21]],
  wrong: [[300, 0, 'triangle'], [215, .13, 'triangle']],
  click: [[720, 0, 'triangle']],
  star: [[1319, 0], [1760, .06]],
  win: [[523, 0], [659, .12], [784, .24], [1047, .36], [784, .52], [1047, .64]],
};

export class SoundEngine {
  /** @param {{base?: string, fetch?: typeof fetch, context?: () => AudioContext, onspeak?: (on: boolean) => void, output?: (ctx: AudioContext) => AudioNode}} o */
  constructor(o = {}) {
    this.base = (o.base ?? '../../bank/voices/').replace(/\/?$/, '/');
    this.get = o.fetch ?? ((...a) => fetch(...a));
    this.make = o.context ?? (() => new (window.AudioContext || window.webkitAudioContext)());
    this.onspeak = o.onspeak ?? (() => {});
    this.output = o.output ?? (ctx => ctx.destination);
    this.muted = false;
    this.level = { voice: 1, effects: .5 };
    this.packs = new Map();
    this.loaded = new Set();
    this.near = []; // Son hazırlanan üniteler: aynı kelime birkaç ünitede varsa bunların dosyası kullanılır.
    this.quietSince = -9;
    this.clips = new Map();
    this.turn = 0;
    this.slow = false; // Son kayıt zamanında gelmedi.
    this.dumb = false; // Cihaz sesi istendi ama başlamadı.
    this.last = '';
    /** Son say() neden kayıt çalmadı: '' | 'muted' | 'files' | 'missing' | 'locked' | 'decode'. Ayrıntı: detail. */
    this.problem = '';
    this.detail = '';
  }

  /** İlk dokunuşta çağrılır; tarayıcılar sesi ancak bundan sonra açar. */
  unlock() {
    try {
      this.ctx ??= this.make();
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    } catch { /* Ses isteğe bağlıdır; oyun sessiz de çalışır. */ }
  }
  /** Ses gerçekten açılana kadar bekler. Telefonda takılı kalan ses çıkışı bir kez yeniden kurulur. */
  async ready() {
    for (let i = 0; i < 2; i++) {
      this.unlock();
      const ctx = this.ctx;
      if (!ctx) return false;
      for (let t = 0; t < 12 && ctx.state !== 'running'; t++) await new Promise(r => setTimeout(r, 50));
      if (ctx.state === 'running') return true;
      if (ctx === this.ctx && !i) { this.ctx = undefined; void ctx.close?.().catch(() => {}); }
    }
    return false;
  }
  mute(on) { this.muted = on; if (on) this.stop(); }

  index() {
    return this.list ??= within(this.get(this.base + 'index.json', { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }), LIMIT.index)
      .then(d => {
        if (d?.v !== 1) throw Error('Unknown voice index');
        const where = new Map();
        for (const [pack, p] of Object.entries(d.packs)) for (const [voice, clips] of Object.entries(p.clips))
          for (const [key, at] of Object.entries(clips)) {
            const k = voice + '|' + key;
            if (!where.has(k)) where.set(k, []);
            where.get(k).push([pack, at[0], at[1]]);
          }
        return { packs: d.packs, where };
      }).catch(e => { this.list = undefined; this.detail = e.message; return null; }); // Bağlantı gelince yeniden denenir.
  }
  /** Bir metnin insan sesiyle kaydı var mı? */
  async has(text, voice = 'main') { return (await this.index())?.where.has(voice + '|' + voiceKey(text)) ?? false; }

  /** Oyun başlamadan ünitelerin seslerini indirir. Verilmese de çalışır; ilk ses biraz geç gelir. */
  async prepare(units = []) {
    this.near = units.map(u => typeof u === 'string' ? u : u.pack ?? `g${u.grade}u${u.unit}`);
    const list = await this.index();
    if (!list) return;
    const load = names => Promise.all(names.filter(p => list.packs[p]).map(p => this.pack(list, p).catch(() => {})));
    await load(this.near); // Önce kelimeler, sonra tebrik sözleri.
    await load(['feedback']);
  }
  pack(list, name) {
    const load = () => within(this.get(this.base + list.packs[name].file)
      .then(r => { if (!r.ok) throw Error('HTTP ' + r.status); return r.arrayBuffer(); }), LIMIT.pack);
    // Bağlantı bir an koparsa bir kez daha dene.
    if (!this.packs.has(name)) this.packs.set(name, load().catch(load).then(b => { this.loaded.add(name); return b; })
      .catch(e => { this.packs.delete(name); throw e; }));
    return this.packs.get(name);
  }
  /** [paket, başlangıç, boy]. Aynı kelime birkaç ünitede olabilir; önce açık ünitenin, sonra inmiş olanın dosyası kullanılır. */
  place(list, text, voice) {
    const places = list.where.get(voice + '|' + voiceKey(text));
    return places && (places.find(p => this.near.includes(p[0])) ?? places.find(p => this.packs.has(p[0])) ?? places[0]);
  }
  /** Bir kaydın baytları. Ünite dosyası henüz inmediyse yalnız o kelimenin parçası (birkaç KB) istenir. */
  async bytes(list, [name, from, size]) {
    if (!this.loaded.has(name) && !this.wholeOnly) try {
      const r = await within(this.get(this.base + list.packs[name].file, { headers: { Range: `bytes=${from}-${from + size - 1}` }, cache: 'no-store' }), LIMIT.part);
      if (r.status === 206) { const b = await within(r.arrayBuffer(), LIMIT.part); if (b.byteLength === size) return b; }
      else if (r.ok) { this.wholeOnly = true; void r.body?.cancel().catch(() => {}); } // Sunucu parça göndermiyor.
    } catch { /* bütün dosyayla denenir */ }
    return (await this.pack(list, name)).slice(from, from + size);
  }
  async clip(text, voice, got) {
    const id = voice + '|' + voiceKey(text);
    if (this.clips.has(id)) return this.clips.get(id);
    const list = await this.index(), place = list && this.place(list, text, voice);
    if (!place) return null;
    const bytes = got ?? await this.bytes(list, place);
    const audio = await within(new Promise((ok, no) => { const p = this.ctx.decodeAudioData(bytes, ok, no); p?.catch?.(no); }), LIMIT.decode);
    if (this.clips.size > 120) this.clips.delete(this.clips.keys().next().value);
    this.clips.set(id, audio);
    return audio;
  }

  /**
   * Metni okur; okuma bitince biter. Yeni bir say() öncekini susturur.
   * Kayıt birkaç saniyede hazır olmazsa beklemez, cihaz sesini dener ve biter; kayıt sonradan gelirse, araya başka söz girmediyse o zaman çalar.
   * voice: 'main' (Amerikan erkek) ya da 'second' (Amerikan kadın; soruya verilen cevaplar için).
   * Dönen değer: 'recorded' kayıt, 'device' cihaz sesi, 'none' ses çıkmadı.
   * @param {string} text @param {{voice?: 'main'|'second', device?: boolean}} o
   */
  async say(text, o = {}) {
    this.stop();
    const turn = this.turn, mine = () => turn === this.turn;
    this.problem = this.muted ? 'muted' : '';
    this.detail = '';
    if (this.muted || !text?.trim()) return 'none';
    this.unlock();
    let step = 'files', load, late = false;
    try {
      load = this.find(text, o.voice ?? 'main', s => { step = s; });
      load.then(() => { this.slow = false; }, () => {});
      const audio = await within(load, this.slow ? LIMIT.again : LIMIT.first);
      if (!mine()) return 'none';
      if (audio) {
        step = 'locked';
        if (await this.play(audio, this.level.voice, mine)) return 'recorded';
      }
    } catch (e) { this.detail = e?.message ?? ''; late = this.detail === LATE; }
    if (!mine()) return 'none';
    this.problem = step;
    if (late) this.slow = true;
    const got = o.device === false ? 'none' : await this.device(text, mine);
    if (late && got === 'none' && mine()) void within(load, LIMIT.afterwards).then(audio => {
      if (!audio || !mine()) return;
      globalThis.speechSynthesis?.cancel();
      return this.play(audio, this.level.voice, mine);
    }).catch(() => {});
    return got;
  }
  /** Metnin çalmaya hazır kaydı; yoksa null. at: hangi adımda olduğunu bildirir. */
  async find(text, voice, at) {
    const open = this.ready(), list = await this.index();
    if (!list) return null;
    const who = [voice, voice === 'main' ? 'second' : 'main'].find(v => list.where.has(v + '|' + voiceKey(text)));
    if (!who) { at('missing'); return null; }
    const got = this.clips.has(who + '|' + voiceKey(text)) ? undefined : await this.bytes(list, this.place(list, text, who));
    at('locked');
    if (!await open) return null;
    at('decode');
    return this.clip(text, who, got);
  }
  /** Konuşma: [['How are you?'], ["I'm fine, thanks!", 'second']] */
  async dialogue(lines) {
    for (const [text, voice] of lines) {
      const turn = this.turn + 1; // say() sırayı bir artırır; araya başka ses girerse konuşma biter.
      await this.say(text, { voice });
      if (this.turn !== turn) return;
      await new Promise(r => setTimeout(r, 250));
      if (this.turn !== turn) return;
    }
  }
  pick(list) { let t; do t = list[Math.floor(Math.random() * list.length)]; while (t === this.last && list.length > 1); return this.last = t; }
  praise() { return this.say(this.pick(PRAISE), { voice: Math.random() < .7 ? 'main' : 'second' }); }
  encourage() { return this.say(this.pick(AGAIN)); }
  /** Çocuk kalabalığı: tezahürat ve alkış. Konuşmayı kesmez. */
  async cheer() {
    if (this.muted) return;
    this.unlock();
    try { const a = this.ctx && await this.clip('cheer', 'crowd'); if (a && !this.muted) await this.play(a, this.level.voice * .8, () => true, false); } catch { /* isteğe bağlı */ }
  }

  /**
   * Kayıtlar yaklaşık -22 LUFS; telefon ve akıllı tahtada kısık kalıyordu (öğretmen, 2026-12-24).
   * Sıkıştırıp yükseltir, tepeyi sınırlar: yaklaşık -14 LUFS, tepe -1 dBFS (tarayıcıda ölçüldü).
   */
  loud() {
    const ctx = this.ctx, out = this.output(ctx);
    if (!ctx.createDynamicsCompressor) return out;
    if (this.chain?.ctx === ctx) return this.chain.node;
    const comp = (threshold, knee, ratio, attack, release) => {
      const c = ctx.createDynamicsCompressor();
      Object.entries({ threshold, knee, ratio, attack, release }).forEach(([k, v]) => { c[k].value = v; });
      return c;
    };
    const node = comp(-26, 10, 3.5, .004, .18), up = ctx.createGain(), end = ctx.createGain();
    up.gain.value = 2.2;
    end.gain.value = .92;
    node.connect(up).connect(comp(-5, 4, 20, .001, .12)).connect(end).connect(out);
    this.chain = { ctx, node };
    return node;
  }
  play(audio, volume, mine, speech = true) {
    return new Promise(done => {
      const ctx = this.ctx, s = ctx.createBufferSource(), g = ctx.createGain();
      // Telefon hoparlörü ve Bluetooth sessizlikte uyur, uyanırken ilk anı yutar; kısa kelime duyulmaz. Önce uyandır.
      const lead = speech && ctx.currentTime - this.quietSince > 2 ? this.wake() : 0;
      let wait, ended = false;
      const end = ok => { if (ended) return; ended = true; this.quietSince = ctx.currentTime; clearTimeout(wait); if (speech && this.now === s) { this.now = null; this.onspeak(false); } done(ok); };
      g.gain.value = volume;
      s.buffer = audio;
      s.connect(g).connect(this.loud());
      s.onended = () => end(mine());
      // Ses kilitliyse (henüz dokunulmadı) oyun takılmasın.
      wait = setTimeout(() => { const ok = ctx.state === 'running'; try { s.stop(); } catch { /* bitti */ } end(ok && mine()); }, (lead + audio.duration) * 1000 + 700);
      s.start(ctx.currentTime + lead);
      if (speech) { this.now = s; this.onspeak(true); }
    });
  }
  /** Çıkışı uyandıran, duyulmayacak kadar kısık hışırtı. Konuşmadan önce beklenecek süreyi (sn) verir. */
  wake() {
    const ctx = this.ctx, b = ctx.createBuffer?.(1, Math.ceil(ctx.sampleRate / 4), ctx.sampleRate);
    if (!b) return 0;
    const d = b.getChannelData(0), s = ctx.createBufferSource();
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() - .5) * 4e-4;
    s.buffer = b;
    s.connect(ctx.destination);
    s.start();
    return .25;
  }
  device(text, mine) {
    const synth = globalThis.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return Promise.resolve('none');
    return new Promise(done => {
      const u = new SpeechSynthesisUtterance(text), all = synth.getVoices().filter(v => /^en/i.test(v.lang));
      const rank = v => (/natural|online|neural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/en[-_]US/i.test(v.lang) ? 1 : 0);
      const best = all.sort((a, b) => rank(b) - rank(a))[0];
      if (best) u.voice = best;
      u.lang = best?.lang ?? 'en-US';
      u.rate = .85;
      u.volume = this.level.voice;
      let started = false, ended = false;
      const end = () => { if (ended) return; ended = true; clearTimeout(limit); if (started && mine()) this.onspeak(false); done(started && mine() ? 'device' : 'none'); };
      // Bazı Android tarayıcılar bitiş olayını göndermez.
      let limit = setTimeout(() => { this.dumb = true; end(); }, this.dumb ? LIMIT.deviceAgain : LIMIT.device); // Sesi olmayan cihaz hiç başlamaz.
      u.onstart = () => {
        this.dumb = false;
        if (ended) return;
        started = true;
        clearTimeout(limit);
        limit = setTimeout(end, 2500 + text.length * 110);
        if (mine()) this.onspeak(true);
      };
      u.onend = u.onerror = end;
      synth.speak(u);
    });
  }
  /** Konuşmayı susturur. */
  stop() {
    this.turn++;
    const s = this.now;
    this.now = null;
    if (s) { try { s.stop(); } catch { /* bitti */ } }
    globalThis.speechSynthesis?.cancel();
    this.onspeak(false);
  }

  /** Kısa efekt: correct, wrong, click, star, win. */
  effect(name) {
    if (this.muted || !EFFECTS[name]) return;
    this.unlock();
    const ctx = this.ctx;
    if (ctx?.state !== 'running') return;
    for (const [hz, at, type = 'sine'] of EFFECTS[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = type;
      o.frequency.value = hz;
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(.3 * this.level.effects, t + .008);
      g.gain.exponentialRampToValueAtTime(.0008, t + .3);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + .32);
    }
  }
}
