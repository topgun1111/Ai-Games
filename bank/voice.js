/**
 * Ortak ses motoru: insan sesiyle okuma, tebrik sözleri ve efektler. Oyunlar (engine/sound.ts) ve panel aynı dosyayı kullanır.
 *
 * voices/index.json : hangi metin hangi dosyanın neresinde.  voices/<paket>.mp3 : bir ünitenin bütün kayıtları arka arkaya.
 * Kaydı olmayan metni (öğretmenin sonradan eklediği) cihazın kendi İngilizce sesi okur.
 */
export const voiceKey = text => text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '');

const PRAISE = ['Well done!', 'Great job!', 'Excellent!', 'Fantastic!', 'Brilliant!', "That's right!", 'Correct!', 'You did it!', 'Amazing!', 'Perfect!'];
const AGAIN = ['Not quite. Try again!', 'Try again!', 'Nearly! Have another go.', 'Listen again.'];
const EFFECTS = {
  correct: [[523, 0], [659, .07], [784, .14], [1047, .21]],
  wrong: [[300, 0, 'triangle'], [215, .13, 'triangle']],
  click: [[720, 0, 'triangle']],
  star: [[1319, 0], [1760, .06]],
  win: [[523, 0], [659, .12], [784, .24], [1047, .36], [784, .52], [1047, .64]],
};

export class SoundEngine {
  /** @param {{base?: string, fetch?: typeof fetch, context?: () => AudioContext, onspeak?: (on: boolean) => void}} o */
  constructor(o = {}) {
    this.base = (o.base ?? '../../bank/voices/').replace(/\/?$/, '/');
    this.get = o.fetch ?? ((...a) => fetch(...a));
    this.make = o.context ?? (() => new (window.AudioContext || window.webkitAudioContext)());
    this.onspeak = o.onspeak ?? (() => {});
    this.muted = false;
    this.level = { voice: 1, effects: .5 };
    this.packs = new Map();
    this.clips = new Map();
    this.turn = 0;
    this.last = '';
  }

  /** İlk dokunuşta çağrılır; tarayıcılar sesi ancak bundan sonra açar. */
  unlock() {
    try {
      this.ctx ??= this.make();
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    } catch { /* Ses isteğe bağlıdır; oyun sessiz de çalışır. */ }
  }
  mute(on) { this.muted = on; if (on) this.stop(); }

  index() {
    return this.list ??= this.get(this.base + 'index.json', { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); })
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
      }).catch(() => { this.list = undefined; return null; }); // Bağlantı gelince yeniden denenir.
  }
  /** Bir metnin insan sesiyle kaydı var mı? */
  async has(text, voice = 'main') { return (await this.index())?.where.has(voice + '|' + voiceKey(text)) ?? false; }

  /** Oyun başlamadan ünitelerin seslerini indirir. Verilmese de çalışır; ilk ses biraz geç gelir. */
  async prepare(units = []) {
    const list = await this.index();
    if (!list) return;
    await Promise.all(['feedback', ...units.map(u => typeof u === 'string' ? u : `g${u.grade}u${u.unit}`)]
      .filter(p => list.packs[p]).map(p => this.pack(list, p).catch(() => {})));
  }
  pack(list, name) {
    if (!this.packs.has(name)) this.packs.set(name, this.get(this.base + list.packs[name].file)
      .then(r => { if (!r.ok) throw Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .catch(e => { this.packs.delete(name); throw e; }));
    return this.packs.get(name);
  }
  async clip(text, voice) {
    const id = voice + '|' + voiceKey(text);
    if (this.clips.has(id)) return this.clips.get(id);
    const list = await this.index(), places = list?.where.get(id);
    if (!places) return null;
    // Aynı kelime birkaç ünitede olabilir; önce indirilmiş olanı kullan.
    const [name, from, size] = places.find(p => this.packs.has(p[0])) ?? places[0];
    const bytes = (await this.pack(list, name)).slice(from, from + size);
    const audio = await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(bytes, ok, no); p?.catch?.(no); });
    if (this.clips.size > 120) this.clips.delete(this.clips.keys().next().value);
    this.clips.set(id, audio);
    return audio;
  }

  /**
   * Metni okur; okuma bitince biter. Yeni bir say() öncekini susturur.
   * voice: 'main' (Amerikan erkek) ya da 'second' (Amerikan kadın; soruya verilen cevaplar için).
   * Dönen değer: 'recorded' kayıt, 'device' cihaz sesi, 'none' ses çıkmadı.
   * @param {string} text @param {{voice?: 'main'|'second', device?: boolean}} o
   */
  async say(text, o = {}) {
    this.stop();
    const turn = this.turn, mine = () => turn === this.turn;
    if (this.muted || !text?.trim()) return 'none';
    this.unlock();
    try {
      const voice = o.voice ?? 'main';
      const audio = this.ctx && (await this.clip(text, voice) ?? await this.clip(text, voice === 'main' ? 'second' : 'main'));
      if (!mine()) return 'none';
      if (audio) return await this.play(audio, this.level.voice, mine) ? 'recorded' : 'none';
    } catch { if (!mine()) return 'none'; }
    return o.device === false ? 'none' : this.device(text, mine);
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

  play(audio, volume, mine, speech = true) {
    return new Promise(done => {
      const ctx = this.ctx, s = ctx.createBufferSource(), g = ctx.createGain();
      let wait, ended = false;
      const end = ok => { if (ended) return; ended = true; clearTimeout(wait); if (speech && this.now === s) { this.now = null; this.onspeak(false); } done(ok); };
      g.gain.value = volume;
      s.buffer = audio;
      s.connect(g).connect(ctx.destination);
      s.onended = () => end(mine());
      // Ses kilitliyse (henüz dokunulmadı) oyun takılmasın.
      wait = setTimeout(() => { const ok = ctx.state === 'running'; try { s.stop(); } catch { /* bitti */ } end(ok && mine()); }, audio.duration * 1000 + 700);
      s.start();
      if (speech) { this.now = s; this.onspeak(true); }
    });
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
      const limit = setTimeout(end, 2500 + text.length * 110);
      u.onstart = () => { started = true; if (mine()) this.onspeak(true); };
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
