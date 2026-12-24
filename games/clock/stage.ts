/** Kasabanın çizimi (WebGL 1). Işık katmanları saate göre karıştırılır; sonuç kamera ve saat değişmedikçe önbellekten çizilir. */
import {arc,lightAt,skyAt} from './light';
import {hourAngle,minuteAngle,mod} from './time';
export interface Meta{w:number;h:number;scale:Record<string,number>;events:Record<string,{x:number;y:number;w:number;h:number;cols:number;rows:number;n:number;scale:number;hour:number}>;proj:{m:number[][];rooms:Record<string,[number,number,number,number]>}}
export type Files=Record<string,string>;
type Tex={t:WebGLTexture;w:number;h:number};
const LAYERS=['sky','s1','s2','s3','s4','rooms','street'];
const VS=`attribute vec2 p;uniform vec4 u_r;uniform vec2 u_s;uniform vec2 u_rot;varying vec2 v;void main(){v=p;vec2 q=(p-.5)*2.*u_r.zw;q=vec2(q.x*u_rot.x-q.y*u_rot.y,q.x*u_rot.y+q.y*u_rot.x)+u_r.xy;gl_Position=vec4(q/u_s*2.-1.,0,1);gl_Position.y=-gl_Position.y;}`;
const TONE=`
vec3 dec(vec3 c,float s){return pow(c,vec3(2.2))*s;}
vec3 tone(vec3 c){c*=1.1;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p>.76){float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);c=mix(c,vec3(n),g);}
 c=pow(max(c,0.),vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));return mix(vec3(l),c,1.08);}
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
const F_TOWN=`precision highp float;varying vec2 v;uniform sampler2D t0,t1,t2,t3,t4,t5,t6;uniform vec4 u_view;uniform vec3 w[5];uniform float sc[7];uniform vec4 rr[6];uniform float rw[6];uniform float u_street,u_def;${TONE}
void main(){vec2 u=u_view.xy+v*u_view.zw;if(u.y<0.||u.x<0.||u.x>1.){gl_FragColor=vec4(0);return;}u.y=min(u.y,.9995);vec4 a=texture2D(t0,u);
 vec3 c=dec(a.rgb,sc[0])*w[0]+dec(texture2D(t1,u).rgb,sc[1])*w[1]+dec(texture2D(t2,u).rgb,sc[2])*w[2]+dec(texture2D(t3,u).rgb,sc[3])*w[3]+dec(texture2D(t4,u).rgb,sc[4])*w[4]+dec(texture2D(t6,u).rgb,sc[6])*u_street;
 float k=u_def;for(int i=0;i<6;i++){vec2 e=smoothstep(rr[i].xy-.004,rr[i].xy+.004,u)*(1.-smoothstep(rr[i].zw-.004,rr[i].zw+.004,u));k=mix(k,rw[i],e.x*e.y);}
 c+=dec(texture2D(t5,u).rgb,sc[5])*k;c=tone(c)+(rnd(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c*a.a,a.a);}`;
const F_EVENT=`precision highp float;varying vec2 v;uniform sampler2D t0;uniform vec4 f0,f1;uniform float u_mix,u_a,u_scale;uniform vec3 u_gain;uniform vec2 u_px;${TONE}
void main(){vec2 e=clamp(v,u_px*.75,1.-u_px*.75);vec4 a=texture2D(t0,f0.xy+e*f0.zw),b=texture2D(t0,f1.xy+e*f1.zw);vec4 m=mix(vec4(dec(a.rgb,u_scale),a.a),vec4(dec(b.rgb,u_scale),b.a),u_mix);
 vec2 d=min(v,1.-v)/u_px;float k=u_a*smoothstep(0.,7.,min(d.x,d.y));gl_FragColor=vec4(tone(m.rgb*u_gain)*m.a*k,m.a*k);}`;
const F_SKY=`precision highp float;varying vec2 v;uniform vec3 u_top,u_low,u_glow;uniform vec4 u_view;uniform vec2 u_sun;uniform float u_star,u_t,u_asp;${TONE}
void main(){vec2 u=u_view.xy+v*u_view.zw;float g=smoothstep(-.25,.62,u.y);vec3 c=mix(u_top,u_low,g*g*(3.-2.*g));vec2 d=(u-u_sun)*vec2(u_asp,1.);float r=length(d);c+=u_glow*(exp(-r*r*14.)*.55+exp(-r*3.2)*.22);
 if(u_star>.01){vec2 q=u*vec2(u_asp,1.)*46.,i=floor(q),f=fract(q)-.5;float n=rnd(i);if(n>.86){vec2 o=(vec2(rnd(i+3.),rnd(i+7.))-.5)*.6;float s=length(f-o),z=.035+.06*rnd(i+11.);c+=vec3(1.,.95,.8)*u_star*smoothstep(z,z*.2,s)*(.55+.45*sin(u_t*(1.+n*3.)+n*90.))*(1.-g*.9);}}
 gl_FragColor=vec4(pow(c,vec3(1./2.2))+(rnd(gl_FragCoord.xy)-.5)/200.,1.);}`;
const F_SPRITE=`precision mediump float;varying vec2 v;uniform sampler2D t0;uniform vec4 u_tint;uniform float u_pre;uniform vec2 u_rep;void main(){vec4 c=texture2D(t0,v*u_rep);if(u_pre<.5)c.rgb*=c.a;gl_FragColor=vec4(c.rgb*u_tint.rgb,c.a)*u_tint.a;}`;
export interface Shown{id:string;a:number;p:number}
export interface DialView{x:number;y:number;r:number}
export interface Particle{tex:string;x:number;y:number;vx:number;vy:number;g:number;s:number;rot:number;vr:number;life:number;age:number;ui:boolean;fade:number;grow:number;tint:[number,number,number]}
export class Stage{
  readonly gl:WebGLRenderingContext;meta!:Meta;private tex:Record<string,Tex>={};private prog:Record<string,{p:WebGLProgram;u:(n:string)=>WebGLUniformLocation|null}>={};
  private cache?:{f:WebGLFramebuffer;t:WebGLTexture;w:number;h:number;key:string};
  W=1;H=1;dpr=1;/** Kasabanın ekrandaki alanı (cihaz pikseli) */ view={x:0,y:0,w:1,h:1};cam={x:.5,y:.5,s:1};
  dial:DialView={x:0,y:0,r:1};docked=false;marks=false;quality:'high'|'low'='high';particles:Particle[]=[];lost=false;private rev=0;
  constructor(readonly canvas:HTMLCanvasElement,private files:Files){
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)throw Error('webgl');this.gl=gl;this.init();
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;});canvas.addEventListener('webglcontextrestored',()=>{this.lost=false;this.cache=undefined;this.tex={};this.init();void this.loadAll(()=>{});});
  }
  private init(){
    const gl=this.gl,sh=(t:number,s:string)=>{const o=gl.createShader(t)!;gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o)||'shader');return o;};
    for(const [n,f] of Object.entries({town:F_TOWN,event:F_EVENT,sky:F_SKY,sprite:F_SPRITE})){
      const p=gl.createProgram()!;gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);const c:Record<string,WebGLUniformLocation|null>={};this.prog[n]={p,u:k=>k in c?c[k]:c[k]=gl.getUniformLocation(p,k)};
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    this.make('soft',64,(c,n)=>{const g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,n,n);});
    this.make('ring',128,(c,n)=>{c.strokeStyle='#fff';c.lineWidth=n*.09;c.beginPath();c.arc(n/2,n/2,n*.42,0,7);c.stroke();});
    this.make('dot',32,(c,n)=>{c.fillStyle='#fff';c.beginPath();c.arc(n/2,n/2,n*.44,0,7);c.fill();});
    this.make('z',96,(c,n)=>{c.fillStyle='#fff';c.strokeStyle='#1b2f52';c.lineWidth=n*.16;c.lineJoin='round';c.font=`700 ${n*.8}px Corben,serif`;c.textAlign='center';c.textBaseline='middle';c.strokeText('z',n/2,n*.45);c.fillText('z',n/2,n*.45);});
  }
  private make(name:string,n:number,draw:(c:CanvasRenderingContext2D,n:number)=>void){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d')!,n);this.upload(name,c,n,n);}
  redrawText(){this.make('z',96,(c,n)=>{c.fillStyle='#fff';c.strokeStyle='#1b2f52';c.lineWidth=n*.16;c.lineJoin='round';c.font=`700 ${n*.8}px Corben,serif`;c.textAlign='center';c.textBaseline='middle';c.strokeText('z',n/2,n*.45);c.fillText('z',n/2,n*.45);});}
  private upload(name:string,src:TexImageSource,w:number,h:number){
    const gl=this.gl,old=this.tex[name],t=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);const pot=(n:number)=>(n&(n-1))===0;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const mip=pot(w)&&pot(h);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    this.tex[name]={t,w,h};if(old)gl.deleteTexture(old.t);this.rev++;
  }
  /** file: img klasöründeki ad; as: dokunun adı. Kadran gibi küçültülen görseller önce ikinin katına ölçeklenir (kenarlar pürüzsüz kalsın). */
  async load(file:string,as=file,pow2=0){
    const url=this.files[file];if(!url)return false;
    // Önce fetch ile alınır: başka kökten gelen resim dokuya yüklenemez, blob yüklenir. Olmazsa doğrudan denenir.
    let src=url,blob='';try{const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);src=blob=URL.createObjectURL(await r.blob());}catch{src=url;}
    const im=new Image();await new Promise<void>((ok,no)=>{im.onload=()=>ok();im.onerror=()=>no(Error(file));im.src=src;});try{await im.decode?.();}catch{/* onload yeterli */}
    const free=()=>{if(blob)URL.revokeObjectURL(blob);};
    if(this.lost){free();return false;}
    if(pow2){const c=document.createElement('canvas');c.width=c.height=pow2;const x=c.getContext('2d')!;x.imageSmoothingQuality='high';x.drawImage(im,0,0,pow2,pow2);this.upload(as,c,pow2,pow2);this.tex[as].w=im.naturalWidth;this.tex[as].h=im.naturalHeight;}
    else this.upload(as,im,im.naturalWidth,im.naturalHeight);free();return true;
  }
  /** Önce küçük sürümler (hızlı açılış), sonra arkada tam boy. */
  async loadAll(progress:(k:number)=>void){
    const ev=Object.keys(this.meta.events),small=[...LAYERS.map(l=>[l+'_low',l,0]),...['face_a','face_b','hour','minute'].map(n=>[n,n,1024]),['hub','hub',256],...['sun','moon'].map(n=>[n,n,512]),...['cloud_a','cloud_b'].map(n=>[n,n,512]),...['gear_a','star'].map(n=>[n,n,128]),['board','board',1024],...ev.map(e=>[`ev_${e}_low`,'ev_'+e,0])] as [string,string,number][];
    let n=0;await Promise.all(small.map(async([f,a,p])=>{await this.load(f,a,p);progress(++n/small.length);}));
  }
  async sharpen(first:string[]=[]){
    if(this.quality!=='high')return;const max=this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number;if(max<this.meta.w)return;
    for(const l of LAYERS){if(this.quality!=='high')return;await this.load(l,l).catch(()=>false);await new Promise(r=>setTimeout(r,60));}
    for(const e of [...new Set([...first,...Object.keys(this.meta.events)])]){if(this.quality!=='high')return;await this.load('ev_'+e,'ev_'+e).catch(()=>false);await new Promise(r=>setTimeout(r,60));}
  }
  has(id:string){return !!this.tex['ev_'+id];}
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.W=Math.round(w*dpr);this.H=Math.round(h*dpr);if(this.canvas.width!==this.W||this.canvas.height!==this.H){this.canvas.width=this.W;this.canvas.height=this.H;}}
  /** Dünya (x, y, z) -> görüntü 0..1 */
  world(x:number,z:number,y=0){const m=this.meta.proj.m,q=m.map(r=>r[0]*x+r[1]*y+r[2]*z+r[3]);return{x:q[0]/q[2],y:q[1]/q[2]};}
  /** Görüntü 0..1 -> ekran (cihaz pikseli) */
  screen(u:{x:number;y:number}){const a=this.meta.w/this.meta.h,s=this.cam.s;return{x:this.view.x+this.view.w/2+(u.x-this.cam.x)*s,y:this.view.y+this.view.h/2+(u.y-this.cam.y)*s/a};}
  room(id:string){const R=this.meta.proj.rooms[id];if(!R)return{x:.5,y:.8,w:.24,h:.25};const a=this.world(R[0],R[3],-.2),b=this.world(R[1],R[2],-.2);return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,w:b.x-a.x,h:b.y-a.y};}
  private use(n:string){const p=this.prog[n];this.gl.useProgram(p.p);return p.u;}
  private quad(u:(n:string)=>WebGLUniformLocation|null,x:number,y:number,hw:number,hh:number,rot=0,W=this.W,H=this.H){const gl=this.gl;gl.uniform4f(u('u_r'),x,y,hw,hh);gl.uniform2f(u('u_s'),W,H);gl.uniform2f(u('u_rot'),Math.cos(rot),Math.sin(rot));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
  sprite(name:string,x:number,y:number,hw:number,hh:number,rot=0,tint:[number,number,number]=[1,1,1],a=1,add=false){
    const t=this.tex[name];if(!t||a<=0)return;const gl=this.gl,u=this.use('sprite');gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u('t0'),0);gl.uniform4f(u('u_tint'),tint[0],tint[1],tint[2],a);gl.uniform1f(u('u_pre'),0);gl.uniform2f(u('u_rep'),1,1);
    if(add)gl.blendFunc(gl.ONE,gl.ONE);this.quad(u,x,y,hw,hh,rot);if(add)gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }
  private town(t:number){
    const gl=this.gl,v=this.view,c=this.cam,a=this.meta.w/this.meta.h,L=lightAt(t),key=[t.toFixed(2),c.x.toFixed(5),c.y.toFixed(5),c.s.toFixed(2),v.w,v.h,this.rev].join();
    if(!this.cache||this.cache.w!==v.w||this.cache.h!==v.h){
      if(this.cache){gl.deleteTexture(this.cache.t);gl.deleteFramebuffer(this.cache.f);}
      const tx=gl.createTexture()!,f=gl.createFramebuffer()!;gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,v.w,v.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,q] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,q);
      gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);this.cache={f,t:tx,w:v.w,h:v.h,key:''};
    }
    if(this.cache.key!==key){
      this.cache.key=key;gl.bindFramebuffer(gl.FRAMEBUFFER,this.cache.f);gl.viewport(0,0,v.w,v.h);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);const u=this.use('town');
      LAYERS.forEach((l,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.tex[l]?.t??null);gl.uniform1i(u('t'+i),i);});
      const vw=v.w/c.s,vh=v.h/c.s*a;gl.uniform4f(u('u_view'),c.x-vw/2,c.y-vh/2,vw,vh);
      gl.uniform3fv(u('w[0]'),new Float32Array([...L.sky,...L.s1,...L.s2,...L.s3,...L.s4]));gl.uniform1fv(u('sc[0]'),new Float32Array(LAYERS.map(l=>this.meta.scale[l]??1)));
      const names=['bedroom','bathroom','kitchen','living','classroom','lunch'],R:number[]=[],Q:number[]=[];for(const n of names){const r=this.room(n);R.push(r.x-r.w/2,r.y-r.h/2,r.x+r.w/2,r.y+r.h/2);Q.push(n==='classroom'||n==='lunch'?L.other:L.house);}
      gl.uniform4fv(u('rr[0]'),new Float32Array(R));gl.uniform1fv(u('rw[0]'),new Float32Array(Q));gl.uniform1f(u('u_street'),L.street);gl.uniform1f(u('u_def'),L.house);
      gl.uniform4f(u('u_r'),v.w/2,v.h/2,v.w/2,v.h/2);gl.uniform2f(u("u_s"),v.w,v.h);gl.uniform2f(u('u_rot'),1,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.W,this.H);
    }
  }
  /** Resim kendi saatinin ışığıyla çekildi; saat biraz farklıysa renk oranı kadar düzeltilir. */
  private gain(t:number,hour:number){const f=(x:number)=>{const L=lightAt(x);return[0,1,2].map(i=>L.sky[i]*.6+(L.s1[i]+L.s2[i]+L.s3[i]+L.s4[i])*.45+L.house*[.34,.2,.1][i]);},a=f(t),b=f(hour*60);return a.map((v,i)=>Math.min(1.7,Math.max(.55,v/b[i])));}
  private event(e:Shown,time:number){
    const m=this.meta.events[e.id],t=this.tex['ev_'+e.id];if(!m||!t||e.a<=0)return;const gl=this.gl,u=this.use('event'),k=this.cam.s/this.meta.w,p=this.screen({x:(m.x+m.w/2)/this.meta.w,y:(m.y+m.h/2)/this.meta.h});
    // p: 0..1..0 ileri geri; iki komşu kare karıştırılır
    const f=Math.min(m.n-1.001,Math.max(0,e.p)*(m.n-1)),i=Math.floor(f),fr=(j:number)=>[(j%m.cols)/m.cols,Math.floor(j/m.cols)/m.rows,1/m.cols,1/m.rows] as const;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u('t0'),0);gl.uniform4f(u('f0'),...fr(i));gl.uniform4f(u('f1'),...fr(i+1));const x=f-i;gl.uniform1f(u('u_mix'),m.n>8?Math.round(x):x*x*(3-2*x));gl.uniform1f(u('u_a'),e.a);gl.uniform1f(u('u_scale'),m.scale);gl.uniform3fv(u('u_gain'),new Float32Array(this.gain(time,m.hour)));gl.uniform2f(u('u_px'),1/m.w,1/m.h);
    this.quad(u,p.x,p.y,m.w*k/2,m.h*k/2);
  }
  /** Kadran; r = pirinç çemberin yarıçapı */
  clock(d:DialView,t:number,o:{lit?:number;grab?:'hour'|'minute'|'';hint?:number|null;now?:number;tint?:[number,number,number]}={}){
    const {x,y,r}=d,h=r*3.45/3.26,T=o.tint??[1,1,1],ha=hourAngle(t),ma=minuteAngle(t),dark:[number,number,number]=[.05,.05,.12];
    this.sprite('soft',x+r*.03,y+r*.1,r*1.28,r*1.28,0,dark,.5);if(o.lit)this.sprite('soft',x,y,r*1.9,r*1.9,0,[1,.72,.38],o.lit*.5,true);
    this.sprite(this.marks?'face_b':'face_a',x,y,h,h,0,T);
    if(o.hint!=null){const n=o.now??0,q=.5+.5*Math.sin(n*5),a1=Math.round(hourAngle(o.hint-mod(o.hint,60)+(mod(o.hint,60)>30?60:0))/(Math.PI/6))*Math.PI/6,a2=minuteAngle(o.hint);this.sprite('ring',x+Math.sin(a1)*r*.607,y-Math.cos(a1)*r*.607,r*(.17+q*.02),r*(.17+q*.02),0,[.91,.27,.24],.95);this.sprite('ring',x+Math.sin(a2)*r*.77,y-Math.cos(a2)*r*.77,r*(.075+q*.015),r*(.075+q*.015),0,[.12,.44,.76],.95);}
    for(const [n,a,g] of [['hour',ha,'hour'],['minute',ma,'minute']] as const){const k=o.grab===g?1.045:1,l=o.grab===g?1.6:1;this.sprite(n,x+r*.016*l,y+r*.03*l,h*k,h*k,a,dark,.3);this.sprite(n,x,y,h*k,h*k,a,o.grab===g?[1.1,1.1,1.1]:T);}
    this.sprite('hub',x,y,r*.145,r*.145,0,T);
  }
  emit(p:Partial<Particle>&{tex:string;x:number;y:number}){if(this.particles.length<160)this.particles.push({vx:0,vy:0,g:0,s:10,rot:0,vr:0,life:1,age:0,ui:true,fade:.4,grow:0,tint:[1,1,1],...p});}
  draw(t:number,now:number,dt:number,events:Shown[],o:{grab?:'hour'|'minute'|'';hint?:number|null;clouds?:boolean;shake?:number;pulse?:number}={}){
    if(this.lost)return;const gl=this.gl,v=this.view,c=this.cam,a=this.meta.w/this.meta.h,sky=skyAt(t);this.town(t);
    gl.viewport(0,0,this.W,this.H);gl.disable(gl.SCISSOR_TEST);gl.clearColor(.08,.1,.2,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.SCISSOR_TEST);gl.scissor(v.x,this.H-v.y-v.h,v.w,v.h);
    const vw=v.w/c.s,vh=v.h/c.s*a,path=(f:number)=>this.world(-12.6*Math.cos(Math.PI*f),2.2+11.0*Math.sin(Math.PI*f),0),day=arc(t),night=arc(t,true),sp=day!==undefined?path(day):{x:-1,y:2};
    const u=this.use('sky');gl.uniform3fv(u('u_top'),sky.top);gl.uniform3fv(u('u_low'),sky.low);const low=day===undefined?0:Math.sin(Math.PI*day);gl.uniform3f(u('u_glow'),day===undefined?0:.55,day===undefined?0:.2+.3*low,day===undefined?0:.06+.3*low);gl.uniform4f(u('u_view'),c.x-vw/2,c.y-vh/2,vw,vh);gl.uniform2f(u('u_sun'),sp.x,sp.y);gl.uniform1f(u('u_star'),sky.stars);gl.uniform1f(u('u_t'),now);gl.uniform1f(u('u_asp'),a);this.quad(u,v.x+v.w/2,v.y+v.h/2,v.w/2,v.h/2);
    const k=c.s/28.6; // bir dünya birimi kaç piksel
    // güneş ve ayın yolu: küçük pirinç noktalar
    for(let i=0;i<=24;i++){const q=this.screen(path(i/24));this.sprite('dot',q.x,q.y,k*.045,k*.045,0,[1,.86,.5],.3);}
    if(day!==undefined){const q=this.screen(path(day));this.sprite('sun',q.x,q.y,k*1.75,k*1.75,Math.sin(now*.5)*.09);}
    if(night!==undefined){const q=this.screen(path(night));this.sprite('soft',q.x,q.y,k*3.6,k*3.6,0,[.5,.55,.8],.4,true);this.sprite('moon',q.x,q.y,k*1.5,k*1.5,-.25+Math.sin(now*.4)*.05);}
    const lum=(x:number[])=>Math.min(1,.16+Math.pow(Math.max(...x),1/2.2)*.92),n=lum(sky.top.map((x,i)=>(x+sky.low[i])/1.5)),ct:[number,number,number]=[Math.min(1,n*(.8+sky.low[0]*.5)),Math.min(1,n*(.84+sky.low[1]*.25)),Math.min(1,n*1.02)];
    for(const [tex,z,s,sp2,off,al] of [['cloud_a',11.9,1.35,.16,3,.96],['cloud_b',9.6,1.05,.1,16,.9],['cloud_b',12.9,.8,.13,26,.88],['cloud_a',10.6,.85,.08,34,.85]] as const){const x=mod(now*sp2+off,42)-21,q=this.screen(this.world(x,z,0)),as=tex==='cloud_a'?1.9:2.1;this.sprite(tex,q.x,q.y+Math.sin(now*.5+off)*k*.06,k*s*as*.8,k*s*.8,0,ct,al);}
    // kasaba
    {const s=this.use('sprite');gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.cache!.t);gl.uniform1i(s('t0'),0);gl.uniform4f(s('u_tint'),1,1,1,1);gl.uniform1f(s('u_pre'),1);gl.uniform2f(s('u_rep'),1,1);this.quad(s,v.x+v.w/2,v.y+v.h/2,v.w/2,-v.h/2);}
    for(const e of events)this.event(e,t);
    const L=lightAt(t),amb=(i:number)=>Math.min(1,Math.pow(L.sky[i]*.75+(L.s1[i]+L.s2[i]+L.s3[i]+L.s4[i])*.42,1/2.2)*1.02+.03),tint:[number,number,number]=[amb(0),amb(1),amb(2)];
    for(const sx of [-1,1])for(const z of [2.35,8.3]){const q=this.screen(this.world(sx*2.62,z,-.3));this.sprite('gear_a',q.x,q.y,k*.555,k*.555,sx*(z>5?1:-1)*t*.05,tint);}
    const w=this.screen(this.world(0,5.35,-.33)),wd={x:w.x,y:w.y,r:k*3.2};
    if(!this.docked){this.dial={x:wd.x+(o.shake??0),y:wd.y,r:wd.r*(1+(o.pulse??0)*.025)};}
    const dayl=Math.max(...tint),dt2:[number,number,number]=[.84+.16*dayl,.82+.18*dayl,.86+.14*dayl];
    if(this.docked)this.clock(wd,t,{lit:1-dayl,tint:dt2});else this.clock(this.dial,t,{...o,now,lit:1-dayl,tint:dt2});
    this.parts(dt,false);
    gl.disable(gl.SCISSOR_TEST);
    if(this.docked){
      const y=v.y+v.h,h=this.H-y,b=this.W*.5;for(let i=0,yy=y;yy<this.H;yy+=this.W,i++)this.sprite('board',b,yy+b,b,i%2?-b:b,0,dt2);
      this.sprite('soft',this.W/2,y,this.W*.9,h*.09,0,[.05,.03,.1],.55);
      this.clock({x:this.dial.x+(o.shake??0),y:this.dial.y,r:this.dial.r*(1+(o.pulse??0)*.025)},t,{...o,now,lit:0});
    }
    this.parts(dt,true);
  }
  private parts(dt:number,ui:boolean){
    for(const p of this.particles){if(p.ui!==ui)continue;p.age+=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;p.s+=p.grow*dt;const a=Math.min(1,(p.life-p.age)/p.fade)*Math.min(1,p.age/.12);if(p.age>=p.life||a<=0)continue;
      if(ui)this.sprite(p.tex,p.x,p.y,p.s,p.s,p.rot,p.tint,a);else{const q=this.screen(p),k=this.cam.s/28.6;this.sprite(p.tex,q.x,q.y,p.s*k,p.s*k,p.rot,p.tint,a);}}
    if(ui)this.particles=this.particles.filter(p=>p.age<p.life);
  }
}
