// Pinterest pinleri, RSS akışları ve büyük dosyaların adresi (site.json > media). Bkz. docs/PINTEREST.md
import {execFileSync,spawn} from 'node:child_process';
import {cpSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
type Pin={id:string;board:string;file:string;title:string;text:string;link:string;size:number;date:string};
const {pins}=JSON.parse(readFileSync('pins/pins.json','utf8')) as {pins:Pin[]};
const print=JSON.parse(readFileSync('print/print.json','utf8')) as Record<string,Record<string,{files:{file:string;pages:{picture:string}[]}[]}>>;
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
    if(p.board==='games'){expect(JSON.parse(readFileSync(p.link+'game.json','utf8')).world,p.link).toBeTruthy();continue;}
    const m=/^turkiye\/(\d)-sinif\/(\d+)-unite\/(kartlar|calisma-kagidi)\/(?:\?pin=([a-z-]+)-(\d+)#\4-\5)?$/.exec(p.link);
    expect(m,p.link).not.toBeNull();expect(p.board).toBe(`${m![1]}-sinif`);
    const files=print[`${m![1]}-${m![2]}`]![m![3]!]!.files;
    if(m![4])expect(files.find(f=>f.file===m![4])?.pages[Number(m![5])-1],p.link).toBeTruthy();
  }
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
  const store='https://files.example.com/depo';
  for(const [name,media,base] of [['kendi sunucusu','',site.url],['ayrı depo',store,store]] as const){
    it(`${name}: akış geçerli XML, resimler doğru adreste, bağlantılar hep sitede`,()=>{
      for(const board of new Set(pins.map(p=>p.board))){
        const xml=run(media,`require 'home/rss.php';rss_page('${board}');`),own=pins.filter(p=>p.board===board);
        const read=JSON.parse(execFileSync('php',['-r','$x=new SimpleXMLElement(stream_get_contents(STDIN));$o=[];foreach($x->channel->item as $i)$o[]=[(string)$i->title,(string)$i->link,(string)$i->description,(string)$i->enclosure["url"],(string)$i->enclosure["type"],strtotime((string)$i->pubDate)];echo json_encode([(string)$x["version"],$o]);'],{input:xml,encoding:'utf8'})) as [string,[string,string,string,string,string,number][]];
        expect(read[0]).toBe('2.0');expect(read[1]).toHaveLength(own.length);
        for(const [title,link,text,image,type] of read[1]){const p=own.find(x=>x.title===title)!;expect(link).toBe(`${site.url}/${p.link}`);expect(text).toBe(p.text);expect(image).toBe(`${base}/pins/${p.file}`);expect(type).toBe('image/jpeg');}
        const times=read[1].map(i=>i[5]);expect(times).toEqual([...times].sort((a,b)=>b-a));
      }
    });
    it(`${name}: kart sayfası, liste ve site haritası resimleri oradan gösterir`,()=>{
      const pack=run(media,`require 'home/turkiye.php';base('../');print_page(4,4,'kartlar');`),list=run(media,`require 'home/turkiye.php';print_index();`);
      for(const html of [pack,list]){const src=[...html.matchAll(/<img[^>]* src="([^"]*print\/[^"]+)"/g)].map(m=>m[1]!);expect(src.length).toBeGreaterThan(1);for(const s of src)expect(s).toMatch(media?/^https:\/\/files\.example\.com\/depo\/print\/g\du\d+\//:/^(\.\.\/)+print\/g\du\d+\//);}
      const map=run(media,`require 'sitemap.php';`),images=[...map.matchAll(/<image:loc>([^<]+)/g)].map(m=>m[1]!);
      expect(images.length).toBeGreaterThan(10);for(const i of images)expect(i.startsWith(`${base}/print/g`),i).toBe(true);
    });
  }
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
  it('bilinmeyen pano boş döner; bozuk media ayarı yok sayılır',()=>{
    expect(run('',`require 'home/rss.php';rss_page('yok');echo http_response_code();`)).toBe('404');
    expect(run('http://a b/',`require 'home/site.php';echo media('pins/x.jpg','/');`)).toBe('/pins/x.jpg');
  });
  it('pins/ klasörü küçük kalır',()=>{expect(pins.reduce((n,p)=>n+statSync('pins/'+p.file).size,0)/pins.length).toBeLessThan(270_000);});
});
