// Pinterest pinleri, RSS akışları ve büyük dosyaların adresi (site.json > media). Bkz. docs/PINTEREST.md
import {execFileSync,spawn} from 'node:child_process';
import {cpSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
type Scene={topic?:string;unit?:string;group:string;game:string;file:string;name:string;say:string;alt:string};
type Pin={id:string;board:string;file:string;title:string;text:string;link:string;size:number;date:string};
const {pins,scenes}=JSON.parse(readFileSync('pins/pins.json','utf8')) as {pins:Pin[];scenes:Scene[]};
const print=JSON.parse(readFileSync('print/print.json','utf8')) as Record<string,Record<string,{files:{file:string;pages:{picture:string}[]}[]}>>;
type Sheet={skill:string;level:number;text:string;about:string;intro:string;tips:string[];files:{file:string;title:string;text:string;pages:{title:string;text:string;picture:string}[]}[]};
const world=JSON.parse(readFileSync('print/world.json','utf8')) as Record<string,Sheet>;
/** JPEG'in genişliği ve yüksekliği. */
function size(b:Buffer){for(let i=2;i<b.length;){const m=b[i+1]!;if(m>=0xc0&&m<=0xc2)return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+b.readUInt16BE(i+2);}return [];}

it('her pinin resmi, kendine ait adı ve bağlantısı vardır; yazılar Pinterest sınırına sığar',()=>{
  for(const k of ['id','file','title','link'] as const)expect(new Set(pins.map(p=>p[k])).size,k).toBe(pins.length);
  for(const p of pins){
    const b=readFileSync('pins/'+p.file);
    expect(size(b),p.file).toEqual([1000,1500]);expect(p.size,p.file).toBe(b.length);expect(b.length).toBeLessThan(300_000);
    expect(p.title.length,p.title).toBeLessThanOrEqual(100);expect(p.text.length,p.id).toBeLessThanOrEqual(500);expect(p.date).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  }
  const files=readdirSync('pins',{recursive:true}).map(String).filter(f=>f.endsWith('.jpg')).map(f=>f.replaceAll('\\','/'));
  expect(files.sort()).toEqual(pins.map(p=>p.file).sort());
});
it('bağlantılar sitede gerçekten olan oyuna, sayfaya ve resme gider',()=>{
  for(const p of pins){
    const shown=/^(?:topics\/([a-z0-9-]+)|turkiye\/(\d)-sinif\/(\d+)-unite)\/\?pin=[a-z0-9-]+#([a-z0-9-]+)$/.exec(p.link); // sahnenin durduğu sayfa
    if(shown){expect(scenes.some(s=>s.name===shown[4]&&(shown[1]?s.topic===shown[1]:s.unit===`${shown[2]}-${shown[3]}`)),p.link).toBe(true);continue;}
    const played=/^(games\/[a-z-]+\/)\?(?:grade=(\d)&unit=(\d+)&)?pin=[a-z0-9-]+$/.exec(p.link); // sahnenin oyunu
    if(played){const m=JSON.parse(readFileSync(played[1]+'game.json','utf8'));if(played[2]){expect(m.units).toContainEqual({grade:Number(played[2]),unit:Number(played[3])});expect(p.board).toBe(played[2]+'-sinif');}else expect(m.world,p.link).toBeTruthy();continue;}
    if(p.board==='worksheets'){const m=/^worksheets\/([a-z0-9-]+)\/\?pin=([a-z0-9-]+)-(\d+)#\2-\3$/.exec(p.link);expect(world[m![1]!]?.files.find(f=>f.file===m![2])?.pages[Number(m![3])-1],p.link).toBeTruthy();continue;}
    if(p.board==='games'){expect(JSON.parse(readFileSync(p.link+'game.json','utf8')).world,p.link).toBeTruthy();continue;}
    const m=/^turkiye\/(\d)-sinif\/(\d+)-unite\/(kartlar|calisma-kagidi)\/(?:\?pin=([a-z-]+)-(\d+)#\4-\5)?$/.exec(p.link);
    expect(m,p.link).not.toBeNull();expect(p.board).toBe(`${m![1]}-sinif`);
    const files=print[`${m![1]}-${m![2]}`]![m![3]!]!.files;
    if(m![4])expect(files.find(f=>f.file===m![4])?.pages[Number(m![5])-1],p.link).toBeTruthy();
  }
});

it('her oyunun ve her yazdırılabilir ünitenin pini vardır; yeni oyunun sahneleri de seçilmiştir (docs/PINTEREST.md)',()=>{
  const plan=JSON.parse(readFileSync('scripts/pins/scenes.json','utf8')),ids=new Set(pins.map(p=>p.id));
  for(const g of readdirSync('games')){expect(ids.has('games/'+g),g+': npm run pins').toBe(!!JSON.parse(readFileSync(`games/${g}/game.json`,'utf8')).world);
    expect(plan[g]?.scenes?.length,g+': npm run pins').toBeGreaterThanOrEqual(3);for(const s of plan[g].scenes)expect(ids.has(`${g}/${s.id}`),g+': npm run pins').toBe(true);}
  for(const d of Object.values(world))for(const f of d.files)for(const i of f.pages.keys())expect(ids.has(`worksheets/${f.file}-${i+1}`),f.file+': scripts/pins/make.py').toBe(true);
  for(const unit of Object.keys(print))expect(pins.some(p=>p.id.startsWith(unit+'/')),unit).toBe(true);
});
it('sahnelerin cümlesi oyundakiyle aynıdır, açıklaması ve resmi vardır',()=>{
  const story=Object.values(JSON.parse(readFileSync('games/paper-book/story.json','utf8')) as Record<string,{say:string[][]}>).map(p=>p.say[0]![0]);
  expect(scenes.filter(s=>s.game==='paper-book').map(s=>s.say)).toEqual(story);
  expect(new Set(scenes.map(s=>s.name)).size).toBe(scenes.length);for(const s of scenes){expect(s.alt.length,s.name).toBeGreaterThan(25);expect(statSync('pins/'+s.file).size,s.name).toBeLessThan(220_000);}
});

describe('RSS ve media ayarı gerçek PHP ile',()=>{
  const dir=mkdtempSync(join(tmpdir(),'pins-')),site=JSON.parse(readFileSync('site.json','utf8'));
  beforeAll(()=>{
    for(const d of ['home','bank','print','pins'])cpSync(d,join(dir,d),{recursive:true});
    for(const f of ['sitemap.php'])cpSync(f,join(dir,f));mkdirSync(join(dir,'games/free-time'),{recursive:true});cpSync('games/free-time/game.json',join(dir,'games/free-time/game.json'));
  });
  afterAll(()=>rmSync(dir,{recursive:true,force:true}));
  const run=(media:string,code:string)=>{
    writeFileSync(join(dir,'site.json'),JSON.stringify({...site,media}));
    return execFileSync('php',['-d','display_errors=1','-d','error_reporting=-1','-r',code],{cwd:dir,encoding:'utf8',env:{...process.env,WORD_BANK_DIR:join(dir,'data')}});
  };
  const reset=()=>rmSync(join(dir,'data/pins.php'),{force:true});
  const give=(at:string)=>`require 'home/pins.php';$all=[];foreach(pins_all() as $id=>$p)$all[$id]=${at};bank_secret_write('pins.php',['on'=>[],'out'=>$all,'skip'=>[],'first'=>[]]);`;
  const store='https://files.example.com/depo';
  for(const [name,media,base] of [['kendi sunucusu','',site.url],['ayrı depo',store,store]] as const){
    it(`${name}: akış geçerli XML, resimler doğru adreste, bağlantılar hep sitede`,()=>{
      run(media,give("strtotime($p['date'])"));
      for(const board of new Set(pins.map(p=>p.board))){
        const xml=run(media,`require 'home/rss.php';rss_page('${board}');`),own=pins.filter(p=>p.board===board);
        const read=JSON.parse(execFileSync('php',['-r','$x=new SimpleXMLElement(stream_get_contents(STDIN));$o=[];foreach($x->channel->item as $i)$o[]=[(string)$i->title,(string)$i->link,(string)$i->description,(string)$i->enclosure["url"],(string)$i->enclosure["type"],strtotime((string)$i->pubDate)];echo json_encode([(string)$x["version"],$o]);'],{input:xml,encoding:'utf8'})) as [string,[string,string,string,string,string,number][]];
        expect(read[0]).toBe('2.0');expect(read[1]).toHaveLength(own.length);
        for(const [title,link,text,image,type] of read[1]){const p=own.find(x=>x.title===title)!;expect(link).toBe(`${site.url}/${p.link}`);expect(text).toBe(p.text);expect(image).toBe(`${base}/pins/${p.file}`);expect(type).toBe('image/jpeg');}
        const times=read[1].map(i=>i[5]);expect(times).toEqual([...times].sort((a,b)=>b-a));
      }
      reset();
    });
    it(`${name}: kart sayfası, liste ve site haritası resimleri oradan gösterir`,()=>{
      const pack=run(media,`require 'home/turkiye.php';base('../');print_page(4,4,'kartlar');`),list=run(media,`require 'home/turkiye.php';print_index();`);
      for(const html of [pack,list]){const src=[...html.matchAll(/<img[^>]* src="([^"]*print\/[^"]+)"/g)].map(m=>m[1]!);expect(src.length).toBeGreaterThan(1);for(const s of src)expect(s).toMatch(media?/^https:\/\/files\.example\.com\/depo\/print\/g\du\d+\//:/^(\.\.\/)+print\/g\du\d+\//);}
      const map=run(media,`require 'sitemap.php';`),images=[...map.matchAll(/<image:loc>([^<]+)/g)].map(m=>m[1]!);
      expect(images.length).toBeGreaterThan(10);for(const i of images)expect(i.startsWith(`${base}/print/g`)||i.startsWith(`${base}/pins/`),i).toBe(true);
    });
  }
  it('konu sayfası sahneleri cümlesi ve açıklamasıyla gösterir; site haritası hepsini yazar',()=>{
    mkdirSync(join(dir,'topics'),{recursive:true});writeFileSync(join(dir,'topics/index.php'),'');
    const html=run('',`require 'home/topics.php';topic_page('reading-sentences');`),map=run('',`require 'sitemap.php';`);
    for(const s of scenes.filter(s=>s.game==='paper-book')){expect(html).toContain(`id="${s.name}"><img src="../../pins/${s.file}" alt="${s.alt}"`);expect(html).toContain(`<figcaption lang="en">${s.say}</figcaption>`);expect(map).toContain(`<image:loc>${site.url}/pins/${s.file}</image:loc>`);}
const clock=run('',`require 'home/topics.php';topic_page('telling-the-time');`);expect(clock.match(/<figure/g)).toHaveLength(3);expect(clock).toContain('Pictures from the games');
    const class_=run('',`require 'home/turkiye.php';unit_page(4,4);`),own=scenes.filter(s=>s.unit==='4-4');expect(own).toHaveLength(6);for(const s of own){expect(class_).toContain(`id="${s.name}"`);expect(map).toContain(`/pins/${s.file}</image:loc>`);}expect(class_.match(/<figure id/g)).toHaveLength(6);
  });
  it.each([1,3,5])('sıra, günde %i: başlamadan tek pin görünür; başlayınca günlük sınır aşılmaz, aynı sayfa arka arkaya gelmez, hiçbir pin iki kez verilmez',speed=>{
    const boards=[...new Set(pins.map(p=>p.board))],php=`['${boards.join("','")}']`,days=pins.length+60;expect(boards).toContain('2-sinif');
    reset();const items=(b:string)=>(run('',`require 'home/rss.php';rss_page('${b}');`).match(/<item>/g)??[]).length;
    for(const b of boards)for(let i=0;i<3;i++)expect(items(b)).toBe(1);
    const out=JSON.parse(run('',`require 'home/pins.php';$t=1800000000;pins_change('speed','${speed}');foreach(${php} as $b)pins_change('start',$b,$t);$plan=pins_plan(pins_all(),pins_state(),$t);
      $log=[];for($h=0;$h<24*${days};$h++){$n=count(pins_state()['out']);$s=pins_tick($t+$h*3600);$log[]=count($s['out'])-$n;}echo json_encode([$log,pins_state()['out'],$plan]);`)) as [number[],Record<string,number>,Record<string,number>];
    expect(Math.max(...out[0])).toBe(speed);const order=Object.entries(out[1]).sort((a,b)=>a[1]-b[1]);expect(order).toHaveLength(pins.length);if(speed===3)expect((order.at(-1)![1]-order[0]![1])/86400).toBeLessThan(pins.length/3);
    for(let i=Math.max(boards.length,speed);i<order.length;i++)expect(order[i]![1]-order[i-speed]![1]).toBeGreaterThanOrEqual(82800);
    const page=(id:string)=>pins.find(p=>p.id===id)!.link.split(/[?#]/)[0];
    for(const [i,[id,t]] of order.entries())for(const [other,u] of order.slice(0,i))if(page(id)===page(other))expect(t-u,`${id} ${other}`).toBeGreaterThan(2.8*86400);
    // Pinterest günde bir gelirse panelde görünen sıra gerçekte verilen sıradır.
    reset();const [plan,real]=JSON.parse(run('',`require 'home/pins.php';$t=1800000000;pins_change('speed','${speed}');foreach(${php} as $b)pins_change('start',$b,$t);$plan=pins_plan(pins_all(),pins_state(),$t);for($i=0;$i<${days};$i++)pins_tick($t+$i*86400);echo json_encode([$plan,array_slice(pins_state()['out'],${boards.length})]);`));
    expect(Object.entries(plan)).toEqual(Object.entries(real));
    expect(new Set(order.slice(boards.length,boards.length*4).map(([id])=>pins.find(p=>p.id===id)!.board)).size).toBe(boards.length);
  });
  it('sıra: uzun aradan sonra birikenler birden verilmez; durdurma, atlama ve öne alma çalışır',()=>{
    reset();const r=JSON.parse(run('',`require 'home/pins.php';$t=1800000000;$D=86400;$n=fn()=>count(pins_state()['out']);
      pins_change('start','games',$t);$a=[$n()];pins_change('speed','1');pins_tick($t+40*$D);pins_tick($t+40*$D+60);$a[]=$n();
      pins_change('stop','all',$t);pins_tick($t+50*$D);$a[]=$n();pins_change('start','games',$t+50*$D);$a[]=$n();
      pins_change('skip','games/wheel');pins_change('first','games/echo');pins_tick($t+51*$D);$a[]=array_key_last(pins_state()['out']);
      for($i=52;$i<120;$i++)pins_tick($t+$i*$D);$s=pins_state();$a[]=isset($s['out']['games/wheel']);$a[]=count($s['out']);
      try{pins_change('skip','games/echo');$a[]='oldu';}catch(BankError){$a[]='hata';}pins_change('back','games/wheel');$a[]=pins_state()['skip'];try{pins_change('speed','50');$a[]='oldu';}catch(BankError){$a[]='hata';}echo json_encode($a);`));
    const games=pins.filter(p=>p.board==='games').length;expect(r).toEqual([1,2,2,2,'games/echo',false,games-1,'hata',[],'hata']);expect(run('',`require 'home/pins.php';echo pins_state()['day'];`)).toBe('1');reset();expect(run('',`require 'home/pins.php';echo pins_state()['day'];`)).toBe('3');
  });
  it('media ayarı PDF adresini ve sayfanın güvenlik kuralını değiştirir, sayfa adresi aynı kalır',async()=>{
    writeFileSync(join(dir,'kart.php'),`<?php require 'home/turkiye.php';print_page(4,4,'kartlar');`);cpSync('print/g4u4/kelime-kartlari.pdf',join(dir,'print/g4u4/kelime-kartlari.bin'));
    const port=42000+Math.floor(Math.random()*9000),url=`http://127.0.0.1:${port}/kart.php`,php=spawn('php',['-S',`127.0.0.1:${port}`,'-t',dir],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:join(dir,'data')}});
    const set=(media:string)=>writeFileSync(join(dir,'site.json'),JSON.stringify({...site,media}));
    try{
      set('');for(let i=0;;i++){try{await fetch(url);break;}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100));}}
      const own=await fetch(url);expect(own.headers.get('content-security-policy')).toContain("img-src 'self';");
      const pdf=await fetch(url+'?pdf=kelime-kartlari',{redirect:'manual'});expect(pdf.status).toBe(200);expect(pdf.headers.get('content-type')).toBe('application/pdf');await pdf.arrayBuffer();
      set(store);
      expect((await fetch(url)).headers.get('content-security-policy')).toContain("img-src 'self' https://files.example.com;");
      const away=await fetch(url+'?pdf=kelime-kartlari',{redirect:'manual'});expect(away.status).toBe(302);expect(away.headers.get('location')).toBe(store+'/print/g4u4/kelime-kartlari.pdf');
      expect((await fetch(url+'?pdf=../../print',{redirect:'manual'})).status).toBe(200);
    }finally{php.kill();}
  });
  it('dünya kâğıtları: liste boşken hiçbir yerde görünmez; dolunca menüde, sayfasında ve site haritasında PDF ve resimleriyle çıkar; Türkiye kartlarına gitmez',()=>{
    const file=join(dir,'print/world.json'),real=readFileSync(file,'utf8'),index=join(dir,'worksheets/index.php');cpSync('index.php',join(dir,'index.php'));
    const home=()=>run('',`require 'index.php';`);
    try{
      writeFileSync(file,'{}');const empty=home();expect(empty).not.toMatch(/worksheets\/|turkiye\/kartlar/);expect(empty).toContain('class="side"');expect(run('',`require 'sitemap.php';`)).not.toContain('/worksheets/');
      const pages=[{title:'Page 1',text:'9 cards',picture:'body-parts-flashcards-1.webp'}];
      writeFileSync(file,JSON.stringify({'body-parts':{skill:'vocabulary',level:1,text:'9 cards',about:'About.',intro:'Intro.',tips:['Tip.'],files:[{file:'body-parts-flashcards',title:'Flashcards',text:'1 page',pages}]}}));
      mkdirSync(join(dir,'worksheets'),{recursive:true});writeFileSync(index,'');
      expect(home()).toContain('href="worksheets/"');expect(home()).not.toContain('turkiye/kartlar');
      expect(run('',`require 'home/worksheets.php';sheets_index();`)).toContain('href="../worksheets/body-parts/"');
      const page=run('',`require 'home/worksheets.php';sheets_page('body-parts');`);for(const x of ['Open PDF','print/world/body-parts/body-parts-flashcards-1.webp','aria-label="Close"'])expect(page).toContain(x);expect(page.slice(page.indexOf('<body'))).not.toMatch(/büyüt|Kapat|sayfa/);
      const map=run('',`require 'sitemap.php';`);for(const x of ['worksheets/</loc>','worksheets/body-parts/</loc>','worksheets/body-parts/?pdf=body-parts-flashcards</loc>','print/world/body-parts/body-parts-flashcards-1.webp</image:loc>'])expect(map).toContain(`${site.url}/${x}`);
      expect(map).toContain(`${site.url}/turkiye/4-sinif/4-unite/kartlar/?pdf=kelime-kartlari</loc>`);
    }finally{writeFileSync(file,real);rmSync(join(dir,'worksheets'),{recursive:true,force:true});}
  });
  it('bilinmeyen pano boş döner; bozuk media ayarı yok sayılır',()=>{
    expect(run('',`require 'home/rss.php';rss_page('yok');echo http_response_code();`)).toBe('404');
    expect(run('http://a b/',`require 'home/site.php';echo media('pins/x.jpg','/');`)).toBe('/pins/x.jpg');
  });
  it('pins/ klasörü küçük kalır',()=>{expect(pins.reduce((n,p)=>n+statSync('pins/'+p.file).size,0)/pins.length).toBeLessThan(270_000);});
});
