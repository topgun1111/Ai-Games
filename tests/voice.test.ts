// Ortak ses motoru: kayıt bulma, yedek ses, sıra ve susturma. Gerçek ses kartı gerekmez.
import {describe,expect,it,vi} from 'vitest';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {SoundEngine,voiceKey} from '../engine/sound';

const dir='bank/voices/',index=JSON.parse(readFileSync(dir+'index.json','utf8')) as {v:number;packs:Record<string,{file:string;clips:Record<string,Record<string,[number,number]>>}>};
class FakeContext {
  state='running';currentTime=0;destination={};played:number[]=[];decoded:number[]=[];
  resume(){return Promise.resolve();}
  decodeAudioData(b:ArrayBuffer,ok:(x:unknown)=>void){this.decoded.push(b.byteLength);const a={duration:.01,size:b.byteLength};ok(a);return Promise.resolve(a);}
  createGain(){return {gain:{value:1,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect:(x:unknown)=>x};}
  createOscillator(){return {frequency:{value:0},type:'',connect:(x:unknown)=>x,start(){},stop(){}};}
  createBufferSource(){const c=this,s={buffer:null as null|{size:number},onended:()=>{},connect:(x:unknown)=>x,start(){c.played.push(s.buffer!.size);setTimeout(()=>s.onended(),5);},stop(){s.onended();}};return s;}
}
const setup=(fail=false)=>{
  const ctx=new FakeContext(),asked:string[]=[],spoke:boolean[]=[];
  const get=(async(u:string)=>{asked.push(u);if(fail)throw Error('offline');const f=dir+u.replace('v/','');return new Response(existsSync(f)?readFileSync(f):null,{status:existsSync(f)?200:404});}) as unknown as typeof fetch;
  return {ctx,asked,spoke,sound:new SoundEngine({base:'v',fetch:get,context:()=>ctx as unknown as AudioContext,onspeak:on=>spoke.push(on)})};
};
describe('loudness',()=>{
  it('raises the quiet recordings through one compressor and limiter into the given output',async()=>{
    const made:string[]=[],param=()=>({value:0}),out={name:'out'},ends:unknown[]=[];
    const node=(kind:string)=>{made.push(kind);const n={gain:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),connect:(x:unknown)=>{if(x===out)ends.push(kind);return x;}};return n;};
    const ctx=Object.assign(new FakeContext(),{createDynamicsCompressor:()=>node('compressor'),createGain:()=>node('gain')});
    const get=(async(u:string)=>new Response(readFileSync(dir+u.replace('v/','')))) as unknown as typeof fetch;
    const s=new SoundEngine({base:'v',fetch:get,context:()=>ctx as unknown as AudioContext,output:()=>out as unknown as AudioNode});
    expect(await s.say('teacher')).toBe('recorded');expect(await s.say('teacher')).toBe('recorded');
    expect(made.filter(x=>x==='compressor')).toHaveLength(2);expect(ends).toEqual(['gain']);
  });
});
describe('recordings',()=>{
  const seeds=readdirSync('bank/seed').map(f=>JSON.parse(readFileSync('bank/seed/'+f,'utf8')));
  it('exist for every word, sentence and reply of the starter bank',()=>{
    const missing:string[]=[];
    for(const d of seeds)for(const u of d.units){
      const c=index.packs[`g${d.grade}u${u.unit}`].clips;
      for(const x of [...u.words,...u.sentences])if(!c.main[voiceKey(x.en)])missing.push(x.id);
      for(const x of u.sentences)if(x.reply&&!c.second[voiceKey(x.reply)])missing.push(x.id+' reply');
    }
    expect(missing).toEqual([]);
  });
  it('are whole MP3 clips inside their pack',()=>{
    for(const p of Object.values(index.packs)){
      const bytes=readFileSync(dir+p.file);let end=0;
      for(const clips of Object.values(p.clips))for(const [from,size] of Object.values(clips)){
        expect(bytes[from]).toBe(0xff);expect(bytes[from+1]&0xe0).toBe(0xe0);expect(size).toBeGreaterThan(1000);end=Math.max(end,from+size);
      }
      expect(end).toBe(bytes.length);
    }
    expect(readdirSync(dir).filter(f=>f.endsWith('.mp3')).sort()).toEqual(Object.values(index.packs).map(p=>p.file).sort());
    expect(readdirSync(dir).reduce((n,f)=>n+statSync(dir+f).size,0)).toBeLessThan(80e6);
  });
});
describe('sound engine',()=>{
  it('plays the recording, whatever the capitals, apostrophe or full stop',async()=>{
    const {sound,ctx,asked,spoke}=setup();
    for(const t of ['Teacher','teacher.',' TEACHER! '])expect(await sound.say(t)).toBe('recorded');
    expect(new Set(ctx.played).size).toBe(1);expect(ctx.decoded).toHaveLength(1);expect(asked).toHaveLength(3);
    expect(await sound.has('teacher’s room')).toBe(true);expect(await sound.has('zzz')).toBe(false);
    expect(spoke.slice(-2)).toEqual([true,false]);
  });
  it('uses packs that are already loaded',async()=>{
    const {sound,asked}=setup();
    await sound.prepare([{grade:3,unit:4},'nothing']);const n=asked.length;
    expect(n).toBe(3);await sound.say('cousin');await sound.praise();await sound.encourage();expect(asked).toHaveLength(n);
  });
  it('a new sentence silences the one before',async()=>{
    const {sound}=setup();await sound.prepare(['g2u1']);
    const first=sound.say('teacher'),second=sound.say('friend');
    expect(await first).toBe('none');expect(await second).toBe('recorded');
  });
  it('dialogue uses both voices and stops when something else speaks',async()=>{
    const {sound,ctx}=setup();
    await sound.dialogue([['How are you?'],["I'm fine, thanks! And you?",'second']]);expect(ctx.played).toHaveLength(2);
    const d=sound.dialogue([['How are you?'],['How are you?'],['How are you?']]);
    await vi.waitFor(()=>expect(ctx.played).toHaveLength(3));sound.stop();await d;expect(ctx.played).toHaveLength(3);
  });
  it('stays silent when muted, and never blocks the game without sound or network',async()=>{
    const a=setup();a.sound.mute(true);expect(await a.sound.say('teacher')).toBe('none');a.sound.effect('correct');await a.sound.cheer();expect(a.asked).toEqual([]);
    const b=setup(true);expect(await b.sound.say('teacher')).toBe('none');await b.sound.prepare(['g2u1']);await b.sound.cheer();
    const c=new SoundEngine({context:()=>{throw Error('no audio');}});expect(await c.say('teacher')).toBe('none');c.effect('win');
  });
  it('tries the network again after a failure',async()=>{
    const {sound,ctx}=setup();const real=(sound as unknown as {get:typeof fetch}).get;let down=true;
    (sound as unknown as {get:unknown}).get=(...a:Parameters<typeof fetch>)=>down?Promise.reject(Error('offline')):real(...a);
    expect(await sound.say('teacher')).toBe('none');down=false;
    expect(await sound.say('teacher')).toBe('recorded');expect(ctx.played).toHaveLength(1);
  });
  it('says why there was no sound',async()=>{
    const off=setup(true);expect(await off.sound.say('teacher')).toBe('none');expect(off.sound.problem).toBe('files');expect(off.sound.detail).toBe('offline');
    const blocked=new SoundEngine({fetch:(async()=>new Response('Not found',{status:404})) as unknown as typeof fetch,context:()=>new FakeContext() as unknown as AudioContext});
    expect(await blocked.say('teacher')).toBe('none');expect([blocked.problem,blocked.detail]).toEqual(['files','HTTP 404']);
    const {sound,ctx}=setup();expect(await sound.say('zzz')).toBe('none');expect(sound.problem).toBe('missing');
    expect(await sound.say('teacher')).toBe('recorded');expect(sound.problem).toBe('');
    ctx.decodeAudioData=()=>{throw Error('bad mp3');};expect(await sound.say('friend')).toBe('none');expect(sound.problem).toBe('decode');
  });
  it('waits for a slow phone to open its sound, and rebuilds an output that is stuck',async()=>{
    const slow=setup();slow.ctx.state='suspended';slow.ctx.resume=()=>new Promise(r=>setTimeout(()=>{slow.ctx.state='running';r();},150));
    expect(await slow.sound.say('teacher')).toBe('recorded');
    const made:FakeContext[]=[],{sound}=setup();
    (sound as unknown as {make:unknown}).make=()=>{const c=new FakeContext();if(!made.length)c.state='suspended';made.push(c);return c;};
    expect(await sound.say('teacher')).toBe('recorded');expect(made).toHaveLength(2);expect(made[1].played).toHaveLength(1);
    (sound as unknown as {ctx:unknown}).ctx=undefined;(sound as unknown as {make:unknown}).make=()=>{const c=new FakeContext();c.state='suspended';return c;};
    expect(await sound.say('friend')).toBe('none');expect(sound.problem).toBe('locked');
  });
  it('takes a shared word from the unit that is open, so no other file is downloaded',async()=>{
    const {sound,asked}=setup(),units=(JSON.parse(readFileSync('bank/seed/grade-5.json','utf8')) as {units:{unit:number;words:{en:string}[]}[]}).units;
    await sound.prepare([{grade:5,unit:3}]);const n=asked.length;expect(n).toBe(3);
    for(const x of units.find(u=>u.unit===3)!.words)expect(await sound.say(x.en)).toBe('recorded');
    expect(asked).toHaveLength(n);
  });
  it('tries a broken download once more',async()=>{
    const {sound}=setup();const real=(sound as unknown as {get:typeof fetch}).get;let cut=1;
    (sound as unknown as {get:unknown}).get=(u:string)=>u.endsWith('.mp3')&&cut-->0?Promise.reject(Error('cut')):real(u);
    expect(await sound.say('teacher')).toBe('recorded');
  });
  it('gets one word on its own when the unit file has not arrived yet',async()=>{
    const {sound,ctx}=setup(),got:string[]=[];const real=(sound as unknown as {get:typeof fetch}).get;
    (sound as unknown as {get:unknown}).get=async(u:string,o?:RequestInit)=>{
      const range=(o?.headers as {Range?:string}|undefined)?.Range;
      if(!u.endsWith('.mp3'))return real(u);
      if(!range)return new Promise(()=>{}); // the whole file never arrives
      const [a,b]=range.slice(6).split('-').map(Number);got.push(range);
      return new Response(readFileSync(dir+u.replace('v/','')).subarray(a,b+1),{status:206});
    };
    void sound.prepare(['g2u1']);
    expect(await sound.say('teacher')).toBe('recorded');expect(await sound.say('friend')).toBe('recorded');
    expect(got).toHaveLength(2);expect(ctx.played).toHaveLength(2);
  });
  it('never waits for ever: files, decoding or an output that hang end the sentence, and it is heard if it comes a little later',async()=>{
    vi.useFakeTimers();try{
      const never=()=>new Promise<never>(()=>{}),timed=async(s:SoundEngine)=>{const from=Date.now();let end=0;const p=s.say('teacher').then(r=>{end=Date.now()-from;return r;});await vi.advanceTimersByTimeAsync(60000);expect(end).toBeGreaterThan(0);return {got:await p,end};};
      const files=setup();(files.sound as unknown as {get:unknown}).get=never;let r=await timed(files.sound);expect(r.got).toBe('none');expect(r.end).toBeLessThan(5000);expect([files.sound.problem,files.sound.detail]).toEqual(['files','late']);
      const mp3=setup(),real=(mp3.sound as unknown as {get:typeof fetch}).get;(mp3.sound as unknown as {get:unknown}).get=(u:string)=>u.endsWith('.mp3')?never():real(u);expect((await timed(mp3.sound)).end).toBeLessThan(5000);r=await timed(mp3.sound);expect(r.end).toBeLessThan(2500);
      const dec=setup();dec.ctx.decodeAudioData=never;r=await timed(dec.sound);expect(r.end).toBeLessThan(5500);expect(dec.sound.problem).toBe('decode');
      const slow=setup(),get=(slow.sound as unknown as {get:typeof fetch}).get;(slow.sound as unknown as {get:unknown}).get=(u:string)=>new Promise(ok=>setTimeout(ok,3000)).then(()=>get(u));
      const p=slow.sound.say('teacher');await vi.advanceTimersByTimeAsync(4500);expect(await p).toBe('none');expect(slow.ctx.played).toHaveLength(0);await vi.advanceTimersByTimeAsync(6000);expect(slow.ctx.played).toHaveLength(1);
    }finally{vi.useRealTimers();}
  });
});
