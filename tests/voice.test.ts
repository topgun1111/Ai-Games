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
    expect(readdirSync(dir).reduce((n,f)=>n+statSync(dir+f).size,0)).toBeLessThan(40e6);
  });
});
describe('sound engine',()=>{
  it('plays the recording, whatever the capitals, apostrophe or full stop',async()=>{
    const {sound,ctx,asked,spoke}=setup();
    for(const t of ['Teacher','teacher.',' TEACHER! '])expect(await sound.say(t)).toBe('recorded');
    expect(new Set(ctx.played).size).toBe(1);expect(ctx.decoded).toHaveLength(1);expect(asked).toHaveLength(2);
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
});
