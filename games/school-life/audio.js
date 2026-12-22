// Bütün sesler tarayıcıda üretilir; ses dosyası indirilmez. Müzik bu oyun için yazılmıştır.
let ctx,out,fx,music,motor,noise
let mode=2 // 2: müzik + efekt, 1: yalnız efekt, 0: sessiz
let talking=false
const hz=n=>440*2**((n-69)/12)

export function unlock(){
 const C=window.AudioContext||window.webkitAudioContext
 if(!C)return
 if(!ctx){
  ctx=new C()
  const comp=ctx.createDynamicsCompressor()
  comp.threshold.value=-16;comp.ratio.value=5
  out=ctx.createGain();out.connect(comp).connect(ctx.destination)
  const bus=()=>{const g=ctx.createGain();g.connect(out);return g}
  fx=bus();fx.gain.value=.9;music=bus();music.gain.value=0
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const d=noise.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  // Motor: hafif akortsuz iki testere dişi, hızla açılan filtre
  const g=bus(),f=ctx.createBiquadFilter(),a=ctx.createOscillator(),b=ctx.createOscillator()
  g.gain.value=0;f.type='lowpass';f.frequency.value=260
  a.type=b.type='sawtooth';b.detune.value=14
  a.connect(f);b.connect(f);f.connect(g);a.start();b.start()
  motor={g,f,a,b}
  setInterval(schedule,50)
 }
 ctx.resume()?.catch(()=>{})
 volume()
}
function volume(){
 if(!ctx)return
 out.gain.setTargetAtTime(mode?1.35:0,ctx.currentTime,.02)
 music.gain.setTargetAtTime(mode<2?0:talking?.13:.42,ctx.currentTime,.09)
}
export function cycle(){mode=(mode+2)%3;volume();return mode}
export const audible=()=>mode>0
/** İngilizce seslendirme sırasında müziği kıs. */
export function duck(on){talking=on;volume()}

function tone(f,at,len,{type='sine',vol=.16,to=0,bus=fx,attack=.005}={}){
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+at
 o.type=type;o.frequency.setValueAtTime(f,t)
 if(to)o.frequency.exponentialRampToValueAtTime(to,t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack)
 g.gain.exponentialRampToValueAtTime(vol*.012,t+len);g.gain.linearRampToValueAtTime(0,t+len+.02)
 o.connect(g).connect(bus);o.start(t);o.stop(t+len+.03)
}
function hiss(at,len,{from=2000,to=from,vol=.2,type='bandpass',q=.8,bus=fx,attack=.004}={}){
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+at
 s.buffer=noise;s.loop=true;f.type=type;f.Q.value=q
 f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(vol*.012,t+len);g.gain.linearRampToValueAtTime(0,t+len+.02)
 s.connect(f).connect(g).connect(bus);s.start(t,Math.random()*.4);s.stop(t+len+.03)
}
const bell=(n,at=0,vol=.13,len=.32)=>{tone(hz(n),at,len,{vol});tone(hz(n)*2.01,at,len*.6,{vol:vol*.4});tone(hz(n)*3.98,at,.08,{vol:vol*.2})}
const penta=[0,2,4,7,9]
const kit={
 click(){tone(620,0,.06,{type:'triangle',vol:.12,to:880})},
 // Üst üste toplanan yıldızların notası yükselir.
 star(n=0){const k=Math.min(n,14);bell(76+penta[k%5]+12*Math.floor(k/5),0,.1,.22)},
 gem(){[88,95,100].forEach((n,i)=>bell(n,i*.05,.09,.3))},
 correct(streak=1){const r=60+Math.min(streak,8);[0,4,7,12].forEach((n,i)=>{bell(r+12+n,i*.055,.12,.36);tone(hz(r+n),i*.055,.2,{type:'triangle',vol:.1})})},
 wrong(){tone(300,0,.16,{type:'triangle',vol:.2,to:190});tone(215,.13,.26,{type:'triangle',vol:.2,to:120})},
 dash(){hiss(0,.42,{from:500,to:5200,vol:.26,attack:.12});tone(150,0,.36,{type:'sawtooth',vol:.07,to:620})},
 gate(){hiss(0,.32,{from:5200,to:700,vol:.4});hiss(.03,.12,{from:8000,vol:.2,type:'highpass'});tone(170,0,.2,{vol:.35,to:52});[84,88,91,96].forEach((n,i)=>bell(n,.04+i*.035,.05,.4))},
 jump(){tone(280,0,.26,{vol:.17,to:920});hiss(0,.18,{from:900,to:3200,vol:.07})},
 ramp(){tone(240,0,.55,{vol:.17,to:1350});hiss(0,.6,{from:700,to:4600,vol:.15,attack:.15})},
 land(){tone(125,0,.13,{vol:.33,to:50});hiss(0,.09,{from:700,vol:.13})},
 lane(){hiss(0,.13,{from:1500,to:2900,vol:.2})},
 bump(){tone(190,0,.28,{type:'square',vol:.1,to:62});hiss(0,.22,{from:1400,to:260,vol:.4});tone(520,.05,.22,{vol:.1,to:180});tone(400,.18,.18,{vol:.07,to:150})},
 splash(){hiss(0,.42,{from:900,to:3000,vol:.33,attack:.03});for(let i=0;i<4;i++)tone(480+i*130,.05+i*.06,.09,{vol:.07,to:950+i*170})},
 smash(){hiss(0,.2,{from:2600,to:350,vol:.38});tone(230,0,.15,{type:'square',vol:.08,to:70});bell(91,.02,.06)},
 saved(){tone(980,0,.42,{vol:.12,to:410});hiss(0,.3,{from:6200,to:2200,vol:.14});bell(86,.03,.08)},
 pad(){tone(180,0,.4,{type:'sawtooth',vol:.1,to:880});hiss(0,.5,{from:900,to:6200,vol:.18,attack:.06})},
 magnet(){for(let i=0;i<5;i++)tone(220+i*85,i*.055,.14,{type:'square',vol:.08,to:440+i*120})},
 shield(){[67,74,79,86].forEach((n,i)=>tone(hz(n),i*.05,.5,{vol:.075}))},
 double(){[72,76,79,72,76,79,84].forEach((n,i)=>bell(n,i*.05,.09,.2))},
 jackpot(){for(let i=0;i<10;i++)bell(79+penta[i%5]+12*Math.floor(i/5),i*.05,.09,.25)},
 tile(k=0){[72,76,79,84][k]&&[0,7,12].forEach((n,i)=>bell([72,76,79,84][k]+n,i*.045,.11,.28))},
 perfect(){[76,79,84,88].forEach((n,i)=>bell(n,i*.07,.12,.4));hiss(.2,.5,{from:7000,vol:.05,type:'highpass'})},
 mission(){[67,72,76,79].forEach((n,i)=>tone(hz(n),i*.09,i===3?.5:.14,{type:'square',vol:.085}))},
 turbo(){tone(110,0,.85,{type:'sawtooth',vol:.12,to:880});hiss(0,.95,{from:300,to:7500,vol:.24,attack:.5});[72,79,84,91].forEach((n,i)=>tone(hz(n),.55+i*.06,.3,{type:'square',vol:.055}))},
 finish(){
  ;[[60,0],[64,.13],[67,.26],[72,.39],[67,.58],[72,.71]].forEach(([n,t])=>{tone(hz(n),t,.26,{type:'sawtooth',vol:.075});tone(hz(n+12),t,.26,{type:'triangle',vol:.12})})
  ;[60,64,67,72,76].forEach(n=>tone(hz(n),.86,1.3,{type:'triangle',vol:.085}))
  for(let i=0;i<9;i++)hiss(.86+i*.11,.09,{from:3000+Math.random()*3500,vol:.07})
 },
}
export function play(name,arg){if(ctx&&mode&&ctx.state==='running')kit[name](arg)}

/** level 0: kapalı. speed: birim/sn */
export function engine(speed,level){
 if(!ctx)return
 const t=ctx.currentTime,f=46+speed*3.1
 motor.a.frequency.setTargetAtTime(f,t,.07);motor.b.frequency.setTargetAtTime(f*1.5,t,.07)
 motor.f.frequency.setTargetAtTime(200+speed*21,t,.07)
 motor.g.gain.setTargetAtTime(level*(talking?.4:1)*.026,t,.08)
}

// ---- Müzik: 8 ölçülük döngü. mood 0: kapalı, 1: sakin (soru), 2: sürüş, 3: turbo ----
let mood=0,step=0,next=0
export function setMood(m){if(m&&!mood&&ctx){step=0;next=ctx.currentTime+.05}mood=m}
const chords=[[48,64,67,72],[43,62,67,71],[45,64,69,72],[41,65,69,72],[48,64,67,72],[43,62,67,71],[41,65,69,72],[43,65,67,71]]
const tune=[76,,79,,84,,83,79, 74,,79,,83,,79,, 72,,76,,81,,79,76, 77,,76,,74,,72,, 76,,79,,84,,88,84, 83,,79,,74,,79,, 81,,84,,81,,77,, 79,,83,,86,,,,]
function schedule(){
 if(!ctx)return
 if(!mood||ctx.state!=='running'||document.hidden){next=ctx.currentTime+.05;return}
 if(next<ctx.currentTime-.2)next=ctx.currentTime+.05
 while(next<ctx.currentTime+.16){
  const at=Math.max(0,next-ctx.currentTime),s=step%64,[root,...ch]=chords[s>>3],beat=s%8,b=music
  if(mode===2){
   if(beat===0||beat===3||beat===6)tone(hz(root),at,.2,{type:'triangle',vol:.34,bus:b})
   if(beat===4)tone(hz(root+7),at,.18,{type:'triangle',vol:.26,bus:b})
   if(beat%2)hiss(at,.04,{from:8500,type:'highpass',vol:.07,bus:b})
   if(mood===1){if(beat%4===2)ch.forEach(n=>tone(hz(n),at,.16,{vol:.055,bus:b}))}
   else{
    if(beat%2)ch.forEach(n=>tone(hz(n),at,.1,{type:'square',vol:.027,bus:b}))
    if(beat%4===0)tone(135,at,.14,{vol:.5,to:44,bus:b})
    if(beat%4===2)hiss(at,.12,{from:1900,vol:.22,bus:b})
    if(tune[s]){tone(hz(tune[s]),at,.19,{type:'square',vol:.055,bus:b});if(mood===3)tone(hz(tune[s]+12),at,.14,{type:'square',vol:.03,bus:b})}
    if(mood===3)hiss(at,.03,{from:9500,type:'highpass',vol:.07,bus:b})
   }
  }
  step++
  next+=30/[0,112,144,172][mood]
 }
}
